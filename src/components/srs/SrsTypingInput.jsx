import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Check, X, CornerDownLeft } from 'lucide-react';
import { calculateAnkiDiff, applyRealtimeTelexInput } from '../../utils/ankiDiff';
import { getExplanationLanguage } from '../../utils/explanationLanguage';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import FuriganaText from '../ui/FuriganaText';

const SrsTypingInput = ({
    card,
    isFlipped,
    onCheck,
    onFlip,
    isReversed = false,
    expectedLanguage = 'auto',
    onQuickRate,
    placeholder = 'Nhập câu trả lời (cách đọc / nghĩa)...',
    compactMobile = false,
    resetKey = ''
}) => {
    const [input, setInput] = useState('');
    const [hasChecked, setHasChecked] = useState(false);
    const [diffResult, setDiffResult] = useState(null);
    const inputRef = useRef(null);

    // Kích hoạt con trỏ chuột khi chuyển sang thẻ mới (chưa lật / chưa chấm)
    useLayoutEffect(() => {
        setInput('');
        setHasChecked(false);
        setDiffResult(null);
        if (inputRef.current && !isFlipped) {
            inputRef.current.value = '';
            inputRef.current.focus({ preventScroll: true });
        }
    }, [card?.id, card?.character, card?.front, resetKey]);

    useEffect(() => {
        if (hasChecked || isFlipped) return;
        const focusInput = () => {
            if (inputRef.current && !hasChecked && !isFlipped) {
                inputRef.current.focus({ preventScroll: true });
            }
        };
        focusInput();
        const t1 = setTimeout(focusInput, 50);
        const t2 = setTimeout(focusInput, 140);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [card?.id, card?.character, card?.front, resetKey, hasChecked, isFlipped]);

    // Tự động hạ bàn phím trên mobile ngay khi hoàn tất nhập đáp án để hiển thị trọn vẹn nội dung & 4 nút đánh giá
    const dismissMobileKeyboard = useCallback(() => {
        try {
            inputRef.current?.blur();
            if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
        } catch (_) { }
    }, []);

    // Xử lý nộp câu trả lời
    const handleSubmit = useCallback((e) => {
        if (e) e.preventDefault();
        if (hasChecked) return;

        dismissMobileKeyboard();

        const result = calculateAnkiDiff(input, card, { isReversed, expectedLanguage });
        setDiffResult(result);
        setHasChecked(true);

        if (result.isMatch) {
            try { playCorrectSound(); } catch (_) { }
        } else {
            try { playIncorrectSound(); } catch (_) { }
        }

        if (onCheck) {
            onCheck(result);
        }

        // Tự động lật thẻ để xem toàn bộ thông tin chi tiết
        if (onFlip) {
            onFlip();
        }
    }, [input, card, isReversed, expectedLanguage, hasChecked, onFlip, onCheck, dismissMobileKeyboard]);

    // Khi thẻ được lật / hiện đáp án ra từ bên ngoài (Space hoặc click thẻ), tự động hạ bàn phím + tính diff
    useEffect(() => {
        if (isFlipped && !hasChecked) {
            dismissMobileKeyboard();
            const result = calculateAnkiDiff(input, card, { isReversed, expectedLanguage });
            setDiffResult(result);
            setHasChecked(true);
            if (onCheck) {
                onCheck(result);
            }
        }
    }, [isFlipped, hasChecked, input, card, isReversed, expectedLanguage, onCheck, dismissMobileKeyboard]);

    const isComposingRef = useRef(false);

    const shouldUseVietnameseTelex = useCallback(() => {
        if (expectedLanguage === 'sino') return true;
        if (expectedLanguage === 'ja' || expectedLanguage === 'en' || expectedLanguage === 'kanji') return false;
        const isViLang = getExplanationLanguage() === 'vi';
        if (!isViLang) return false;
        return expectedLanguage === 'vi' || (!isReversed && expectedLanguage === 'auto');
    }, [expectedLanguage, isReversed]);

    // Xử lý thay đổi input với bộ gõ Telex chuẩn Unikey/EVKey (giữ nguyên vị trí con trỏ, không xung đột OS IME / Backspace)
    const handleChange = (e) => {
        const rawVal = e.target.value;
        const rawCaret = e.target.selectionStart;

        if (shouldUseVietnameseTelex() && !isComposingRef.current) {
            const { value: nextVal, cursor } = applyRealtimeTelexInput(input, rawVal, rawCaret);
            setInput(nextVal);
            if (typeof cursor === 'number' && nextVal !== rawVal && inputRef.current) {
                requestAnimationFrame(() => {
                    try {
                        inputRef.current?.setSelectionRange(cursor, cursor);
                    } catch (_) { }
                });
            }
        } else {
            setInput(rawVal);
        }
    };

    // Lắng nghe phím Enter khi đang gõ (tránh nuốt phím khi đang gõ tiếng Việt Telex/VNI IME)
    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            if (e.nativeEvent?.isComposing || e.isComposing || isComposingRef.current || e.keyCode === 229) {
                return;
            }
            e.preventDefault();
            if (!hasChecked) {
                handleSubmit();
            }
        }
    };

    // Chuẩn bị định dạng đáp án đúng chính xác nhất kèm Furigana
    const getFormattedCorrectAnswer = () => {
        if (expectedLanguage === 'ja' || (isReversed && expectedLanguage === 'auto')) {
            const rawFront = (card?.front || card?.vocabulary || card?.word || '').split('（')[0].split('(')[0].split('[')[0].trim();
            const reading = (card?.reading || card?.kana || card?.reading_hiragana || '').trim();
            if (rawFront && reading) {
                return `${rawFront}（${reading}）`;
            }
            return card?.frontWithFurigana || card?.front || card?.reading || diffResult?.primaryTarget || '';
        }
        if (expectedLanguage === 'sino') {
            return card?.sinoVietnamese || card?.sinoViet || diffResult?.primaryTarget || '';
        }
        if (expectedLanguage === 'kanji') {
            return card?.character || card?.front || diffResult?.primaryTarget || '';
        }
        return diffResult?.primaryTarget || card?.back || card?.meaning || card?.reading || card?.front || card?.character || '';
    };

    return (
        <div className={`w-full ${compactMobile ? 'space-y-1.5' : 'space-y-2.5 sm:space-y-3.5'} animate-fade-in`} data-tour-id="SRS_TYPING_PANEL">
            {/* Form nhập liệu: Luôn duy trì trong DOM (không dùng display:none) để giữ khả năng focus trực tiếp trên iOS khi qua thẻ mới */}
            <form onSubmit={handleSubmit} className={`relative w-full ${hasChecked ? 'h-0 overflow-hidden opacity-0 pointer-events-none m-0' : 'block'}`}>
                <div className="relative flex items-center group">
                    <input
                        ref={inputRef}
                        type="text"
                        autoFocus
                        enterKeyHint="done"
                        value={input}
                        onChange={handleChange}
                        onKeyDown={handleKeyDown}
                        onCompositionStart={() => { isComposingRef.current = true; }}
                        onCompositionEnd={(e) => {
                            isComposingRef.current = false;
                            setInput(e.target.value);
                        }}
                        placeholder={placeholder}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        className={`w-full ${compactMobile ? 'py-2.5 pl-3.5 pr-28 text-[16px]' : 'py-3 sm:py-4 pl-4 sm:pl-5 pr-28 sm:pr-36 text-[16px] sm:text-base md:text-lg'} rounded-2xl bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-bold focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15 shadow-sm dark:shadow-none transition-colors cursor-text caret-emerald-600 dark:caret-emerald-400`}
                    />
                    <div className="absolute right-2 sm:right-2.5 flex items-center gap-1.5">
                        <button
                            type="submit"
                            className="px-3.5 sm:px-4.5 py-2 sm:py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer select-none"
                        >
                            <span>Kiểm tra</span>
                            <CornerDownLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                    </div>
                </div>
                {!compactMobile && (
                    <p className="hidden sm:block text-center text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                        ⌨️ Gõ đáp án và nhấn <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Enter</kbd> để kiểm tra
                    </p>
                )}
            </form>

            {/* Hiển thị kết quả Đúng / Sai & Đáp án đúng trên cùng 1 hàng gọn gàng, hiển thị trọn vẹn 2 đáp án */}
            {hasChecked && (() => {
                const displayCorrectAnswer = getFormattedCorrectAnswer();
                return (
                    <div
                        className={`w-full py-3 px-4 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3.5 shadow-md animate-fade-in ${diffResult?.isMatch
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-100'
                            : 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 dark:border-rose-600 text-rose-900 dark:text-rose-100'
                            }`}
                    >
                        {/* Bên trái: Trạng thái Đúng / Sai */}
                        <div className="flex items-center gap-2 shrink-0">
                            {diffResult?.isMatch ? (
                                <>
                                    <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                                        <Check className="w-4 h-4 stroke-[3]" />
                                    </div>
                                    <span className="font-black text-sm sm:text-base text-emerald-700 dark:text-emerald-300 whitespace-nowrap">Chính xác! 🎉</span>
                                </>
                            ) : (
                                <>
                                    <div className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                                        <X className="w-4 h-4 stroke-[3]" />
                                    </div>
                                    <span className="font-black text-sm sm:text-base text-rose-700 dark:text-rose-300 whitespace-nowrap">Chưa chính xác!</span>
                                </>
                            )}
                        </div>

                        {/* Ở giữa: So sánh Bạn gõ vs Đáp án */}
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                            {input ? (
                                <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                    <span className={`font-medium text-[11px] sm:text-xs shrink-0 ${diffResult?.isMatch
                                        ? 'text-emerald-700/80 dark:text-emerald-300/80'
                                        : 'text-rose-700/80 dark:text-rose-300/80'
                                        }`}>
                                        Bạn gõ:
                                    </span>
                                    <span
                                        className={`font-bold font-japanese px-2 py-0.5 rounded max-w-[180px] sm:max-w-none truncate border ${diffResult?.isMatch
                                            ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/20'
                                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border-rose-500/25'
                                            }`}
                                        title={input}
                                    >
                                        {input}
                                    </span>
                                    <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                    <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">
                                        Bạn gõ:
                                    </span>
                                    <span
                                        className="font-bold font-japanese px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/25"
                                        title="(trống)"
                                    >
                                        (trống)
                                    </span>
                                    <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                </div>
                            )}
                            {displayCorrectAnswer && (
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">
                                        Đáp án:
                                    </span>
                                    <span
                                        className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs"
                                        title={typeof displayCorrectAnswer === 'string' ? displayCorrectAnswer : ''}
                                    >
                                        <FuriganaText text={displayCorrectAnswer} knownReading={card?.reading} compact={true} />
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default React.memo(SrsTypingInput);
