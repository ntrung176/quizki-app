import React, { useEffect } from 'react';

/**
 * MobileDebugConsole - Automatic Eruda DevTools for Admin on Mobile
 * Displays full Chrome/Safari console, network & storage inspector on mobile screens.
 */
const MobileDebugConsole = ({ isAdmin = false }) => {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        try {
            // Strictly restrict Mobile Eruda DevTools to Admin accounts only
            if (!isAdmin) {
                if (window.eruda) {
                    try { window.eruda.destroy(); } catch { /* ignore */ }
                }
                return;
            }

            const urlParams = new URLSearchParams(window.location.search);
            const urlDebug = urlParams.get('debug');
            const storedDebug = localStorage.getItem('quizki_debug');

            // Force disable if explicit debug=false in URL
            if (urlDebug === 'false') {
                localStorage.setItem('quizki_debug', 'false');
                if (window.eruda) {
                    try { window.eruda.destroy(); } catch { /* ignore */ }
                }
                return;
            }

            // Only enable for Admin when explicitly requested via URL ?debug=true or localStorage flags
            const shouldEnable =
                urlDebug === 'true' ||
                storedDebug === 'true' ||
                localStorage.getItem('debug_mobile') === 'true';

            if (shouldEnable) {
                if (window.eruda) {
                    try { window.eruda.init(); } catch { /* ignore */ }
                } else {
                    const script = document.createElement('script');
                    script.src = 'https://cdn.jsdelivr.net/npm/eruda';
                    script.async = true;
                    script.onload = () => {
                        if (window.eruda) {
                            try {
                                window.eruda.init({
                                    defaults: {
                                        displaySize: 45,
                                        transparency: 90,
                                        theme: 'Dark'
                                    }
                                });
                            } catch { /* ignore */ }
                        }
                    };
                    document.head.appendChild(script);
                }
            }
        } catch (e) {
            console.warn('MobileDebugConsole init failed:', e);
        }
    }, [isAdmin]);

    return null;
};

export default MobileDebugConsole;
