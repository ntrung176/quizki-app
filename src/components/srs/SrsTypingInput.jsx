import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Check, X, CornerDownLeft } from 'lucide-react';
import { calculateAnkiDiff, transformVietnameseTelex } from '../../utils/ankiDiff';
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

    // Kích hoạt con trỏ chuột đa tầng (0ms, 40ms, 120ms, 250ms) đảm bảo 100% con trỏ luôn nhấp nháy trong ô nhập
    useLayoutEffect(() => {
        setInput('');
        setHasChecked(false);
        setDiffResult(null);
        if (inputRef.current) {
            inputRef.current.value = '';
            inputRef.current.focus({ preventScroll: true });
        }
    }, [card?.id, card?.character, card?.front, resetKey]);

    useEffect(() => {
        const focusInput = () => {
            if (inputRef.current && !hasChecked) {
                inputRef.current.focus({ preventScroll: true });
            }
        };
        focusInput();
        const t1 = setTimeout(focusInput, 40);
        const t2 = setTimeout(focusInput, 120);
        const t3 = setTimeout(focusInput, 250);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
        };
    }, [card?.id, card?.character, card?.front, hasChecked]);

    // Xử lý nộp câu trả lời
    const handleSubmit = useCallback((e) => {
        if (e) e.preventDefault();
        if (hasChecked) return;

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
    }, [input, card, isReversed, expectedLanguage, hasChecked, onFlip, onCheck]);

    // Khi thẻ được lật / hiện đáp án ra từ bên ngoài (Space hoặc click thẻ), tự động tính diff và hiện đáp án
    useEffect(() => {
        if (isFlipped && !hasChecked) {
            const result = calculateAnkiDiff(input, card, { isReversed, expectedLanguage });
            setDiffResult(result);
            setHasChecked(true);
            if (onCheck) {
                onCheck(result);
            }
        }
    }, [isFlipped, hasChecked, input, card, isReversed, expectedLanguage, onCheck]);

    const isComposingRef = useRef(false);

    // Xử lý thay đổi input với bộ chuyển đổi Telex thời gian thực (Realtime Telex Engine)
    const handleChange = (e) => {
        const rawVal = e.target.value;
        const isVietnameseTarget = expectedLanguage === 'sino' || expectedLanguage === 'vi' || (!isReversed && expectedLanguage === 'auto');

        if (isVietnameseTarget && !isComposingRef.current) {
            const transformed = transformVietnameseTelex(rawVal);
            setInput(transformed);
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
        <div className="w-full space-y-2.5 sm:space-y-3.5 animate-fade-in" data-tour-id="SRS_TYPING_PANEL">
            {/* Form nhập liệu: Luôn duy trì trong DOM (không dùng display:none) để giữ focus & tự mở bàn phím mobile mượt giữa các thẻ */}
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
                        onFocus={() => {
                            if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                window.scrollTo(0, 0);
                                setTimeout(() => window.scrollTo(0, 0), 80);
                            }
                        }}
                        onCompositionStart={() => { isComposingRef.current = true; }}
                        onCompositionEnd={(e) => {
                            isComposingRef.current = false;
                            const isVietnameseTarget = expectedLanguage === 'sino' || expectedLanguage === 'vi' || (!isReversed && expectedLanguage === 'auto');
                            if (isVietnameseTarget) {
                                const transformed = transformVietnameseTelex(e.target.value);
                                setInput(transformed);
                            }
                        }}
                        placeholder={placeholder}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        className={`w-full ${compactMobile ? 'py-2.5 pl-3.5 pr-28 text-[16px]' : 'py-3 sm:py-4 pl-4 sm:pl-5 pr-28 sm:pr-36 text-[16px] sm:text-base md:text-lg'} rounded-2xl bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-bold focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 focus:ring-4 focus:ring-emerald-500/15 shadow-md shadow-slate-200/40 dark:shadow-none transition-all cursor-text caret-emerald-600 dark:caret-emerald-400`}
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
                        className={`w-full py-3 px-4 rounded-2xl border-2 border-b-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3.5 shadow-md animate-fade-in ${
                            diffResult?.isMatch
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
                                    <span className={`font-medium text-[11px] sm:text-xs shrink-0 ${
                                        diffResult?.isMatch
                                            ? 'text-emerald-700/80 dark:text-emerald-300/80'
                                            : 'text-rose-700/80 dark:text-rose-300/80'
                                    }`}>
                                        Bạn gõ:
                                    </span>
                                    <span
                                        className={`font-bold font-japanese px-2 py-0.5 rounded max-w-[180px] sm:max-w-none truncate border ${
                                            diffResult?.isMatch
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
