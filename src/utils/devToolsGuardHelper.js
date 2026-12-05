/**
 * Pure, unit-testable helpers for Admin-only Developer Tools protection.
 *
 * IMPORTANT: Never use generic desktop `outerWidth - innerWidth` heuristics here!
 * Browser page zoom (e.g. Chrome 125%-200% on macOS/Windows) and browser side panels
 * (Chrome Gemini, Bookmarks, Edge Copilot) legitimately shrink `innerWidth` relative to
 * `outerWidth` and would falsely lock out regular learners.
 *
 * Instead, detection relies on zero-false-positive signals:
 * 1. DevTools keyboard shortcuts & non-input context menu blocking.
 * 2. Strict Desktop Mobile-Emulation signature (pointer: coarse inside a huge desktop window
 *    with extreme horizontal aspect asymmetry — impossible on real phones, zoomed iPads, or zoomed desktops).
 * 3. Dedicated Web Worker + main-thread `debugger` timing/heartbeat probes (only pause when
 *    real browser DevTools is attached).
 */

export const DEVTOOLS_EMULATION_MIN_OUTER_WIDTH = 900;
export const DEVTOOLS_EMULATION_MAX_INNER_WIDTH = 550;
export const DEVTOOLS_EMULATION_WIDTH_DELTA = 350;
export const DEVTOOLS_EMULATION_ASYMMETRY_RATIO = 1.8;
export const DEVTOOLS_DEBUGGER_TIME_THRESHOLD_MS = 120;
export const DEVTOOLS_MAX_SMOOTH_TICK_GAP_MS = 350;

export const isDevToolsShortcut = (event) => {
    if (!event) return false;
    const key = String(event.key || '').toUpperCase();
    const code = String(event.code || '').toUpperCase();
    const keyCode = Number(event.keyCode || event.which || 0);
    const ctrlOrMeta = Boolean(event.ctrlKey || event.metaKey);
    const shift = Boolean(event.shiftKey);
    const alt = Boolean(event.altKey);

    // F12
    if (key === 'F12' || code === 'F12' || keyCode === 123) {
        return true;
    }

    // Ctrl+Shift+I / J / C / K (Windows/Linux) or Cmd+Option+I / J / C / K (macOS)
    if (['I', 'J', 'C', 'K'].includes(key) && ((event.ctrlKey && shift) || (event.metaKey && (alt || shift)))) {
        return true;
    }

    // Ctrl+U / Cmd+U (View Source)
    if (key === 'U' && ctrlOrMeta && !shift) {
        return true;
    }

    return false;
};

export const isEditableElement = (target) => {
    if (!target || typeof target !== 'object') return false;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    if (typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return true;
    }
    return false;
};

/**
 * Strictly detects Desktop DevTools Device Toolbar Mobile Emulation (e.g. iPhone 16 · 393x852
 * rendered inside a 1920x1040 desktop Chrome/Brave window).
 *
 * Guaranteed FALSE (zero false positives) for:
 * - Desktop Chrome/Brave/Safari at ANY zoom level (50% - 300%) -> isDesktopPointer === true
 * - Desktop Chrome with Gemini / Bookmarks / Edge Copilot side panel -> isDesktopPointer === true
 * - Real iPhones / Android phones (portrait/landscape, with/without virtual keyboard) -> outerWidth < 900 or widthDelta <= 20
 * - Real iPad / Tablet at 200% zoom -> ratioW and ratioH scale symmetrically (ratioW / ratioH ≈ 1.0 < 1.8)
 */
export const isDesktopMobileEmulation = ({
    outerWidth = 0,
    innerWidth = 0,
    outerHeight = 0,
    innerHeight = 0,
    isDesktopPointer = true,
} = {}) => {
    if (isDesktopPointer) return false;

    if (
        !Number.isFinite(outerWidth) ||
        !Number.isFinite(innerWidth) ||
        !Number.isFinite(outerHeight) ||
        !Number.isFinite(innerHeight) ||
        outerWidth <= 0 ||
        innerWidth <= 0 ||
        outerHeight <= 0 ||
        innerHeight <= 0
    ) {
        return false;
    }

    const widthDelta = outerWidth - innerWidth;
    if (
        outerWidth < DEVTOOLS_EMULATION_MIN_OUTER_WIDTH ||
        innerWidth > DEVTOOLS_EMULATION_MAX_INNER_WIDTH ||
        widthDelta <= DEVTOOLS_EMULATION_WIDTH_DELTA
    ) {
        return false;
    }

    const ratioW = outerWidth / innerWidth;
    const ratioH = outerHeight / innerHeight;
    if (!Number.isFinite(ratioW) || !Number.isFinite(ratioH) || ratioH <= 0) {
        return false;
    }

    return ratioW / ratioH > DEVTOOLS_EMULATION_ASYMMETRY_RATIO;
};

/**
 * Evaluates whether a main-thread tick interval ran smoothly (not stalled by OS sleep or CPU freeze).
 */
export const isMainThreadTickSmooth = (tickGapMs, maxAllowedGapMs = DEVTOOLS_MAX_SMOOTH_TICK_GAP_MS) => {
    return Number.isFinite(tickGapMs) && tickGapMs >= 0 && tickGapMs <= maxAllowedGapMs;
};

/**
 * Evaluates whether a debugger execution elapsed time indicates DevTools paused execution.
 */
export const shouldTriggerDebuggerTiming = (
    elapsedMs,
    { isDocumentHidden = false, mainThreadStalled = false, thresholdMs = DEVTOOLS_DEBUGGER_TIME_THRESHOLD_MS } = {}
) => {
    if (isDocumentHidden || mainThreadStalled) return false;
    return Number.isFinite(elapsedMs) && elapsedMs >= thresholdMs;
};
