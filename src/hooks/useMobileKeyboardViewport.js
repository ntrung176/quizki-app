import { useState, useEffect } from 'react';

/**
 * Keeps mobile typing-mode review screens pinned inside `window.visualViewport`
 * (just like native iOS/Android apps such as Quizlet) so opening the software
 * keyboard NEVER scrolls the header or flashcard off the top of the screen.
 */
export const useMobileKeyboardViewport = (enabled = false) => {
    const [vpState, setVpState] = useState(() => {
        if (typeof window === 'undefined') {
            return { isMobile: false, isKeyboardOpen: false, top: 0, height: 0 };
        }
        const vv = window.visualViewport;
        const width = window.innerWidth;
        const height = vv ? Math.round(vv.height) : window.innerHeight;
        const top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
        return {
            isMobile: width < 768,
            isKeyboardOpen: width < 768 && vv ? vv.height < window.innerHeight * 0.85 : false,
            top,
            height,
        };
    });

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;

        const updateViewport = () => {
            const vv = window.visualViewport;
            const width = window.innerWidth;
            const isMobile = width < 768;
            const height = vv ? Math.round(vv.height) : window.innerHeight;
            const top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
            const isKeyboardOpen = isMobile && vv ? vv.height < window.innerHeight * 0.85 : false;

            setVpState({ isMobile, isKeyboardOpen, top, height });

            // Counteract iOS Safari pushing the document body upward on input focus
            if (isMobile && window.scrollY > 0) {
                window.scrollTo(0, 0);
            }
        };

        updateViewport();

        const prevBodyOverflow = document.body.style.overflow;
        const prevHtmlOverflow = document.documentElement.style.overflow;
        if (window.innerWidth < 768) {
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
        }

        const vv = window.visualViewport;
        if (vv) {
            vv.addEventListener('resize', updateViewport);
            vv.addEventListener('scroll', updateViewport);
        }
        window.addEventListener('resize', updateViewport);

        return () => {
            if (vv) {
                vv.removeEventListener('resize', updateViewport);
                vv.removeEventListener('scroll', updateViewport);
            }
            window.removeEventListener('resize', updateViewport);
            document.body.style.overflow = prevBodyOverflow;
            document.documentElement.style.overflow = prevHtmlOverflow;
        };
    }, [enabled]);

    const isMobileTyping = Boolean(enabled && vpState.isMobile);
    const containerStyle = isMobileTyping && vpState.height > 0
        ? {
            position: 'fixed',
            left: 0,
            right: 0,
            top: `${vpState.top}px`,
            height: `${vpState.height}px`,
            zIndex: 65,
            overflow: 'hidden',
        }
        : undefined;

    return {
        isMobileTyping,
        isKeyboardOpen: Boolean(isMobileTyping && vpState.isKeyboardOpen),
        containerStyle,
    };
};

export default useMobileKeyboardViewport;
