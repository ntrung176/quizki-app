import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { showToast } from '../../utils/toast';
import { isDevToolsShortcut, isEditableElement } from '../../utils/devToolsGuardHelper';

/**
 * DevToolsGuard
 * Restricts F12 / Developer Tools shortcuts, non-input context menu, and docked DevTools
 * for regular users. Admins & Moderators (`isAdmin === true`) retain unrestricted DevTools access.
 */
const DevToolsGuard = ({ authReady = false, isAdmin = false }) => {
    const [devToolsDetected, setDevToolsDetected] = useState(false);
    const lastToastAtRef = useRef(0);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        // Admins always have full DevTools access
        if (!authReady || isAdmin) {
            return undefined;
        }

        const notifyRestricted = () => {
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
            // Allow standard copy/paste context menu inside inputs and textareas
            if (isEditableElement(e.target)) return undefined;
            e.preventDefault();
            return false;
        };

        const checkDockedDevTools = () => {
            try {
                // Only check docked DevTools delta on desktop fine-pointer devices so mobile keyboards never false-trigger
                const isDesktopPointer = typeof window.matchMedia === 'function'
                    ? window.matchMedia('(pointer: fine)').matches
                    : true;
                if (!isDesktopPointer || window.innerWidth < 768) {
                    setDevToolsDetected(false);
                    return;
                }

                const widthDelta = Math.abs((window.outerWidth || 0) - (window.innerWidth || 0));
                const heightDelta = Math.abs((window.outerHeight || 0) - (window.innerHeight || 0));
                const threshold = 180;
                const isOpen = widthDelta > threshold || heightDelta > threshold;
                setDevToolsDetected(isOpen);
            } catch {
                setDevToolsDetected(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown, true);
        window.addEventListener('contextmenu', handleContextMenu, true);
        window.addEventListener('resize', checkDockedDevTools, { passive: true });
        const initTimer = window.setTimeout(checkDockedDevTools, 250);
        const interval = window.setInterval(checkDockedDevTools, 1500);

        return () => {
            window.removeEventListener('keydown', handleKeyDown, true);
            window.removeEventListener('contextmenu', handleContextMenu, true);
            window.removeEventListener('resize', checkDockedDevTools);
            window.clearTimeout(initTimer);
            window.clearInterval(interval);
        };
    }, [authReady, isAdmin]);

    if (!authReady || isAdmin || !devToolsDetected) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-[100000] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-6 select-none">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-700 rounded-3xl p-6 text-center shadow-2xl space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <ShieldAlert className="w-7 h-7 stroke-[2.2]" />
                </div>
                <div className="space-y-1.5">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                        Developer Tools bị giới hạn
                    </h2>
                    <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                        Tính năng kiểm tra mã nguồn (F12 / DevTools) chỉ dành cho tài khoản Quản trị viên. Vui lòng đóng Developer Tools để tiếp tục học tập trên QuizKi.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default DevToolsGuard;
