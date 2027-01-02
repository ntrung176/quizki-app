import { useState, useEffect, useRef } from 'react';

/**
 * Option 1 (Native App-style Mobile Typing Viewport):
 * - Locks `document.body` (`position: fixed; inset: 0; overflow: hidden`) so the
 *   underlying page and theme background NEVER scroll or shift behind the keyboard.
 * - Updates `--srs-kb-top` and `--srs-kb-height` via `requestAnimationFrame` CSS
 *   variables instead of rapid React re-renders to eliminate iOS Safari jitter when
 *   opening the keyboard or switching between Japanese and Vietnamese keyboards.
 * - Provides a fixed `cardAreaStyle` height while typing (`!isAnswerRevealed`) so
 *   the flashcard never resizes/bounces when the iOS candidate bar changes height,
 *   then expands smoothly once the answer is checked and the keyboard retracts.
 */
export const useMobileKeyboardViewport = (enabled = false, options = {}) => {
    const { isAnswerRevealed = false } = options || {};

    const [isMobile, setIsMobile] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.innerWidth < 768;
    });

    const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

    const calcStableCardHeight = (baseH) => Math.max(220, Math.min(365, Math.round(baseH * 0.42)));

    const [stableCardHeight, setStableCardHeight] = useState(() => {
        if (typeof window === 'undefined') return 280;
        const baseH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0) || 740;
        return calcStableCardHeight(baseH);
    });

    const initialHeightRef = useRef(
        typeof window !== 'undefined'
            ? Math.max(window.innerHeight || 0, window.visualViewport?.height || 0) || 740
            : 740
    );
    const lastWidthRef = useRef(typeof window !== 'undefined' ? window.innerWidth : 390);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;

        const root = document.documentElement;
        const body = document.body;
        let rafId = null;

        const checkMobile = () => window.innerWidth < 768;

        const applyViewportVars = () => {
            rafId = null;
            const mobileNow = checkMobile();
            setIsMobile(mobileNow);

            if (!mobileNow) {
                setIsKeyboardOpen(false);
                root.style.removeProperty('--srs-kb-top');
                root.style.removeProperty('--srs-kb-height');
                return;
            }

            const vv = window.visualViewport;
            const widthNow = window.innerWidth;
            const height = vv ? Math.round(vv.height) : window.innerHeight;
            const top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;

            if (Math.abs(widthNow - lastWidthRef.current) > 80) {
                lastWidthRef.current = widthNow;
                const resetH = Math.max(window.innerHeight || 0, height) || 740;
                initialHeightRef.current = resetH;
                setStableCardHeight(calcStableCardHeight(resetH));
            } else if (height > initialHeightRef.current) {
                initialHeightRef.current = height;
                setStableCardHeight(calcStableCardHeight(height));
            }

            const kbOpen = (initialHeightRef.current - height) > 120;
            setIsKeyboardOpen(prev => (prev !== kbOpen ? kbOpen : prev));

            root.style.setProperty('--srs-kb-top', `${top}px`);
            root.style.setProperty('--srs-kb-height', `${height}px`);
        };

        const scheduleUpdate = () => {
            if (rafId !== null) return;
            rafId = window.requestAnimationFrame(applyViewportVars);
        };

        const prevScrollY = window.scrollY;
        const prevBodyPosition = body.style.position;
        const prevBodyTop = body.style.top;
        const prevBodyLeft = body.style.left;
        const prevBodyRight = body.style.right;
        const prevBodyWidth = body.style.width;
        const prevBodyOverflow = body.style.overflow;
        const prevHtmlOverflow = root.style.overflow;
        const prevOverscroll = root.style.overscrollBehavior;

        const mobileAtStart = checkMobile();
        if (mobileAtStart) {
            const fullH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0) || 740;
            initialHeightRef.current = fullH;
            setStableCardHeight(calcStableCardHeight(fullH));

            root.style.overflow = 'hidden';
            root.style.overscrollBehavior = 'none';
            body.style.position = 'fixed';
            body.style.top = '0px';
            body.style.left = '0px';
            body.style.right = '0px';
            body.style.width = '100%';
            body.style.overflow = 'hidden';
        }

        applyViewportVars();

        const vv = window.visualViewport;
        if (vv) {
            vv.addEventListener('resize', scheduleUpdate);
            vv.addEventListener('scroll', scheduleUpdate);
        }
        window.addEventListener('resize', scheduleUpdate);
        window.addEventListener('orientationchange', scheduleUpdate);

        return () => {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            if (vv) {
                vv.removeEventListener('resize', scheduleUpdate);
                vv.removeEventListener('scroll', scheduleUpdate);
            }
            window.removeEventListener('resize', scheduleUpdate);
            window.removeEventListener('orientationchange', scheduleUpdate);

            root.style.removeProperty('--srs-kb-top');
            root.style.removeProperty('--srs-kb-height');

            if (mobileAtStart) {
                body.style.position = prevBodyPosition;
                body.style.top = prevBodyTop;
                body.style.left = prevBodyLeft;
                body.style.right = prevBodyRight;
                body.style.width = prevBodyWidth;
                body.style.overflow = prevBodyOverflow;
                root.style.overflow = prevHtmlOverflow;
                root.style.overscrollBehavior = prevOverscroll;
                if (prevScrollY > 0) {
                    window.scrollTo(0, prevScrollY);
                }
            }
        };
    }, [enabled]);

    const isMobileTyping = Boolean(enabled && isMobile);

    const containerStyle = isMobileTyping
        ? {
            position: 'fixed',
            left: 0,
            right: 0,
            top: 'var(--srs-kb-top, 0px)',
            height: 'var(--srs-kb-height, 100dvh)',
            zIndex: 65,
            overflow: 'hidden',
            overscrollBehavior: 'none',
        }
        : undefined;

    // Lock flashcard box height ONLY while the soft keyboard is actually open so switching JP <-> VN
    // keyboard never shakes the card. When keyboard is closed or answer is checked, let the card
    // expand smoothly to fill the screen (so vocab example sentences have generous space and zero dead void).
    const cardAreaStyle = isMobileTyping
        ? (isAnswerRevealed || !isKeyboardOpen
            ? { flex: '1 1 0%', minHeight: 0 }
            : { height: `${stableCardHeight}px`, maxHeight: 'calc(100% - 122px)', flexShrink: 0 })
        : undefined;

    return {
        isMobileTyping,
        isKeyboardOpen,
        containerStyle,
        cardAreaStyle,
    };
};

export default useMobileKeyboardViewport;
