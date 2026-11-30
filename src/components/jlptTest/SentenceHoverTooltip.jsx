import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Languages } from 'lucide-react';

/**
 * Floating Vietnamese sentence translation tooltip anchored directly ABOVE the hovered Japanese sentence.
 * Rendered in a document.body portal with `pointer-events-none` so it never gets clipped by `overflow-x-auto`
 * containers and never causes mouse hover flicker.
 */
const SentenceHoverTooltip = ({
    hoverState,
    translation = '',
    totalSentences = 0
}) => {
    const tooltipRef = useRef(null);
    const topArrowRef = useRef(null);
    const bottomArrowRef = useRef(null);

    useLayoutEffect(() => {
        const el = tooltipRef.current;
        if (!el || !hoverState) return;

        const vw = window.innerWidth;
        const margin = 12;
        const gap = 10;
        const rect = el.getBoundingClientRect();

        // Clamp horizontally inside viewport
        const rawLeft = hoverState.anchorX - rect.width / 2;
        const clampedLeft = Math.max(margin, Math.min(vw - margin - rect.width, rawLeft));

        // Prefer placing ABOVE the hovered sentence line; flip below only if clipped near the top header
        const preferTop = hoverState.anchorTop - rect.height - gap;
        const placeBelow = preferTop < 56 && (hoverState.anchorBottom + gap + rect.height < window.innerHeight - 12);
        const finalTop = placeBelow
            ? hoverState.anchorBottom + gap
            : Math.max(margin, preferTop);

        el.style.left = `${Math.round(clampedLeft)}px`;
        el.style.top = `${Math.round(finalTop)}px`;
        el.style.opacity = '1';

        const arrowX = Math.max(18, Math.min(rect.width - 18, hoverState.anchorX - clampedLeft));
        if (bottomArrowRef.current) {
            bottomArrowRef.current.style.display = placeBelow ? 'none' : 'block';
            bottomArrowRef.current.style.left = `${Math.round(arrowX)}px`;
        }
        if (topArrowRef.current) {
            topArrowRef.current.style.display = placeBelow ? 'block' : 'none';
            topArrowRef.current.style.left = `${Math.round(arrowX)}px`;
        }
    }, [hoverState, translation]);

    if (!hoverState || typeof document === 'undefined') return null;

    const cleanVi = String(translation || '').normalize('NFC').trim();
    const sentNumber = (hoverState.idx ?? 0) + 1;

    return createPortal(
        <div
            ref={tooltipRef}
            role="tooltip"
            style={{ left: hoverState.anchorX, top: hoverState.anchorTop - 10, opacity: 0 }}
            className="fixed z-[9999] pointer-events-none w-max max-w-[min(460px,calc(100vw-24px))] transition-opacity duration-100"
        >
            {/* Top caret (shown only if flipped below sentence near top edge) */}
            <div
                ref={topArrowRef}
                style={{ display: 'none' }}
                className="absolute -top-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-white dark:bg-slate-900 border-l border-t border-emerald-300 dark:border-emerald-500/45"
            />

            <div className="relative rounded-2xl px-3.5 py-2.5 bg-white/98 dark:bg-slate-900/95 border border-emerald-300 dark:border-emerald-500/45 shadow-xl shadow-slate-900/15 dark:shadow-black/50 backdrop-blur-md">
                <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                        <Languages className="w-3 h-3" />
                        <span>Câu {sentNumber}{totalSentences > 0 ? `/${totalSentences}` : ''}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                        Bấm để phân tích chi tiết
                    </span>
                </div>

                {cleanVi ? (
                    <p className="text-[13px] sm:text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100 font-sans">
                        {cleanVi}
                    </p>
                ) : (
                    <p className="text-xs italic text-slate-500 dark:text-slate-400 font-sans">
                        Chưa có bản dịch câu này — bấm vào câu để xem phân tích chi tiết.
                    </p>
                )}
            </div>

            {/* Bottom caret pointing directly at the hovered sentence */}
            <div
                ref={bottomArrowRef}
                className="absolute -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-white dark:bg-slate-900 border-r border-b border-emerald-300 dark:border-emerald-500/45"
            />
        </div>,
        document.body
    );
};

export default SentenceHoverTooltip;
