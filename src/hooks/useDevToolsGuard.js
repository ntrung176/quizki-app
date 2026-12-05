import { useCallback, useEffect, useRef, useState } from 'react';
import { showToast } from '../utils/toast';
import {
    isDesktopMobileEmulation,
    isDevToolsShortcut,
    isEditableElement,
    isMainThreadTickSmooth,
    shouldTriggerDebuggerTiming,
} from '../utils/devToolsGuardHelper';

const WORKER_PROBE_SOURCE = `
self.onmessage = function(e) {
    var id = e.data && e.data.id;
    var start = performance.now();
    debugger;
    var elapsed = performance.now() - start;
    self.postMessage({ type: 'pong', id: id, elapsed: elapsed });
};
self.postMessage({ type: 'ready' });
`;

const safeClearConsole = () => {
    try {
        if (typeof console !== 'undefined' && typeof console.clear === 'function') {
            console.clear();
        }
    } catch {
        // Ignore console clear errors in restricted environments
    }
};

/**
 * useDevToolsGuard
 * Multi-layer, zero-false-positive Developer Tools guard for non-admin users:
 * - Blocks F12 / DevTools shortcuts & non-input context menus.
 * - Detects Desktop DevTools Mobile Emulation (e.g. iPhone 16 Device Toolbar) instantly.
 * - Runs a Dedicated Web Worker `debugger` heartbeat (with 'ready' handshake, smooth-tick
 *   sleep/CPU-freeze guard, and visibility grace period) + main-thread 2-hit confirm probe
 *   to catch Browser-Menu DevTools (docked or undocked) without false-triggering on
 *   browser zoom (125%-200%), Chrome/Edge side panels, or real mobile devices.
 */
export const useDevToolsGuard = ({ enabled = false } = {}) => {
    const [blocked, setBlocked] = useState(false);
    const lastToastAtRef = useRef(0);
    const isDevToolsBlocked = Boolean(enabled && blocked);

    useEffect(() => {
        if (typeof window === 'undefined' || !enabled) {
            return undefined;
        }

        let disposed = false;
        let isBlockedLocal = blocked;
        let worker = null;
        let workerUrl = null;
        let workerReady = false;
        let workerSupported = false;
        let pingSeq = 0;
        let pendingPing = null;
        let watchdogInterval = null;
        let probeInterval = null;
        let initTimer = null;
        let confirmTimer = null;
        let workerConfirmHits = 0;
        let mainConfirmHits = 0;
        let resumeProbeAfter = Date.now() + 400;

        const clearWatchdog = () => {
            if (watchdogInterval !== null) {
                window.clearInterval(watchdogInterval);
                watchdogInterval = null;
            }
        };

        const terminateWorker = () => {
            clearWatchdog();
            pendingPing = null;
            workerReady = false;
            if (worker) {
                try {
                    worker.terminate();
                } catch {
                    // Ignore worker terminate error
                }
                worker = null;
            }
            if (workerUrl) {
                try {
                    URL.revokeObjectURL(workerUrl);
                } catch {
                    // Ignore revoke error
                }
                workerUrl = null;
            }
        };

        const triggerBlock = () => {
            if (disposed || isBlockedLocal) return;
            isBlockedLocal = true;
            window.clearTimeout(confirmTimer);
            terminateWorker();
            safeClearConsole();
            setBlocked(true);
        };

        const notifyRestricted = () => {
            if (isBlockedLocal) return;
            const now = Date.now();
            if (now - lastToastAtRef.current < 2500) return;
            lastToastAtRef.current = now;
            showToast('Công cụ lập trình viên (F12 / DevTools) chỉ dành cho Quản trị viên.', 'warning');
        };

        const handleKeyDown = (e) => {
            if (isDevToolsShortcut(e)) {
                e.preventDefault();
                e.stopPropagation();
                if (typeof e.stopImmediatePropagation === 'function') {
                    e.stopImmediatePropagation();
                }
                notifyRestricted();
                return false;
            }
            return undefined;
        };

        const handleContextMenu = (e) => {
            if (!isBlockedLocal && isEditableElement(e.target)) return undefined;
            e.preventDefault();
            return false;
        };

        const checkMobileEmulation = () => {
            if (disposed || isBlockedLocal) return false;
            try {
                const isDesktopPointer = typeof window.matchMedia === 'function'
                    ? window.matchMedia('(pointer: fine)').matches
                    : true;
                const emulated = isDesktopMobileEmulation({
                    outerWidth: window.outerWidth || 0,
                    innerWidth: window.innerWidth || 0,
                    outerHeight: window.outerHeight || 0,
                    innerHeight: window.innerHeight || 0,
                    isDesktopPointer,
                });
                if (emulated) {
                    triggerBlock();
                    return true;
                }
            } catch {
                // Ignore matchMedia errors
            }
            return false;
        };

        const runMainThreadProbe = () => {
            if (disposed || isBlockedLocal || document.hidden || Date.now() < resumeProbeAfter) {
                return;
            }
            const startedHidden = document.hidden;
            const start = performance.now();
            try {
                (new Function('debugger'))();
            } catch {
                return;
            }
            const elapsed = performance.now() - start;
            if (disposed || isBlockedLocal || startedHidden || document.hidden) {
                mainConfirmHits = 0;
                return;
            }

            if (shouldTriggerDebuggerTiming(elapsed, { isDocumentHidden: false, mainThreadStalled: false })) {
                mainConfirmHits += 1;
                if (mainConfirmHits >= 2) {
                    triggerBlock();
                } else {
                    window.clearTimeout(confirmTimer);
                    confirmTimer = window.setTimeout(runMainThreadProbe, 220);
                }
            } else {
                mainConfirmHits = 0;
            }
        };

        const sendWorkerPing = () => {
            if (disposed || isBlockedLocal || !worker || !workerReady) return;
            if (document.hidden || Date.now() < resumeProbeAfter) return;
            if (pendingPing) return;

            const id = ++pingSeq;
            const now = performance.now();
            pendingPing = {
                id,
                lastTickAt: now,
                smoothTicks: 0,
                stalled: false,
                aborted: false,
            };

            clearWatchdog();
            watchdogInterval = window.setInterval(() => {
                if (disposed || isBlockedLocal || !pendingPing || pendingPing.id !== id) {
                    clearWatchdog();
                    return;
                }
                if (document.hidden) {
                    pendingPing.aborted = true;
                    pendingPing = null;
                    clearWatchdog();
                    return;
                }

                const tickNow = performance.now();
                const gap = tickNow - pendingPing.lastTickAt;
                pendingPing.lastTickAt = tickNow;

                if (!isMainThreadTickSmooth(gap)) {
                    // Main thread stalled (OS sleep / heavy CPU spike) — discard this sample cleanly
                    pendingPing.stalled = true;
                    pendingPing.aborted = true;
                    pendingPing = null;
                    clearWatchdog();
                    return;
                }

                pendingPing.smoothTicks += 1;
                // 4 smooth 160ms ticks (~640ms) on an active main thread while a ready worker
                // has not returned from `debugger;` confirms DevTools paused the worker thread.
                if (pendingPing.smoothTicks >= 4) {
                    triggerBlock();
                }
            }, 160);

            try {
                worker.postMessage({ id });
            } catch {
                pendingPing = null;
                clearWatchdog();
            }
        };

        const initWorkerProbe = () => {
            if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
                return;
            }
            try {
                const blob = new Blob([WORKER_PROBE_SOURCE], { type: 'application/javascript' });
                workerUrl = URL.createObjectURL(blob);
                worker = new Worker(workerUrl);
                workerSupported = true;

                worker.onmessage = (event) => {
                    if (disposed || isBlockedLocal) return;
                    const data = event?.data;
                    if (!data) return;

                    if (data.type === 'ready') {
                        workerReady = true;
                        sendWorkerPing();
                        return;
                    }

                    if (data.type === 'pong') {
                        const activePing = pendingPing;
                        if (activePing && activePing.id === data.id) {
                            clearWatchdog();
                            pendingPing = null;

                            if (activePing.aborted) return;

                            const paused = shouldTriggerDebuggerTiming(data.elapsed, {
                                isDocumentHidden: document.hidden,
                                mainThreadStalled: activePing.stalled,
                            });

                            if (paused) {
                                workerConfirmHits += 1;
                                if (workerConfirmHits >= 2) {
                                    triggerBlock();
                                } else {
                                    window.clearTimeout(confirmTimer);
                                    confirmTimer = window.setTimeout(sendWorkerPing, 220);
                                }
                            } else {
                                workerConfirmHits = 0;
                                // Fallback for browsers where DevTools does not auto-pause pre-existing workers
                                runMainThreadProbe();
                            }
                        }
                    }
                };

                worker.onerror = () => {
                    workerSupported = false;
                    terminateWorker();
                };
            } catch {
                workerSupported = false;
                terminateWorker();
            }
        };

        const handleVisibilityChange = () => {
            if (pendingPing) {
                pendingPing.aborted = true;
                pendingPing = null;
            }
            clearWatchdog();
            window.clearTimeout(confirmTimer);
            workerConfirmHits = 0;
            mainConfirmHits = 0;
            resumeProbeAfter = Date.now() + 1200;
        };

        window.addEventListener('keydown', handleKeyDown, true);
        window.addEventListener('contextmenu', handleContextMenu, true);
        window.addEventListener('resize', checkMobileEmulation, { passive: true });
        document.addEventListener('visibilitychange', handleVisibilityChange);

        if (!isBlockedLocal) {
            if (!checkMobileEmulation()) {
                initWorkerProbe();
                initTimer = window.setTimeout(() => {
                    if (disposed || isBlockedLocal) return;
                    if (checkMobileEmulation()) return;
                    if (workerSupported && workerReady) {
                        sendWorkerPing();
                    } else if (!workerSupported) {
                        runMainThreadProbe();
                    }
                }, 450);

                probeInterval = window.setInterval(() => {
                    if (disposed || isBlockedLocal) return;
                    if (checkMobileEmulation()) return;
                    if (workerSupported && workerReady) {
                        sendWorkerPing();
                    } else if (!workerSupported) {
                        runMainThreadProbe();
                    }
                }, 1400);
            }
        }

        return () => {
            disposed = true;
            window.removeEventListener('keydown', handleKeyDown, true);
            window.removeEventListener('contextmenu', handleContextMenu, true);
            window.removeEventListener('resize', checkMobileEmulation);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.clearTimeout(initTimer);
            window.clearTimeout(confirmTimer);
            window.clearInterval(probeInterval);
            terminateWorker();
        };
    }, [enabled, blocked]);

    // Keep console cleared and update tab title while blocked
    useEffect(() => {
        if (typeof window === 'undefined' || !isDevToolsBlocked) return undefined;

        const previousTitle = document.title;
        const host = window.location.host || 'quizki.space';
        document.title = host;
        safeClearConsole();

        const clearTimer = window.setInterval(safeClearConsole, 1500);
        return () => {
            window.clearInterval(clearTimer);
            document.title = previousTitle;
        };
    }, [isDevToolsBlocked]);

    const handleReload = useCallback(() => {
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    }, []);

    return {
        isDevToolsBlocked,
        handleReload,
    };
};
