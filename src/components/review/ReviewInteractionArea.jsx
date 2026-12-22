import React, { useRef } from 'react';
import { Check, X, Lightbulb, ChevronRight } from 'lucide-react';
import FuriganaText from '../ui/FuriganaText';
import { applyRealtimeTelexInput } from '../../utils/ankiDiff';
import { getExplanationLanguage } from '../../utils/explanationLanguage';

const ReviewInteractionArea = ({
    currentCard,
    reviewMode,
    cardReviewType,
    isMultipleChoice,
    multipleChoiceOptions,
    selectedAnswer,
    handleMultipleChoiceClick,
    feedback,
    isRevealed,
    isProcessing,
    displayFront,
    cards,
    currentIndex,
    moveToPreviousCard,
    slideDirection,
    setIsFlipped,
    setIsAnimatingFlip,
    setCurrentIndex,
    setSlideDirection,
    handleCompleteReview,
    inputMode,
    hintCount,
    setHintCount,
    inputRef,
    inputValue,
    setInputValue,
    needsRetype,
    lastWrongInput = '',
    wrongAttemptCount = 0,
    handleRetypeSubmit,
    handleSkipRetype,
    checkAnswer,
    handleNext,
    message,
    synonymFuriganaEnabled,
    exampleFuriganaEnabled
}) => {
    const isComposingRef = useRef(false);
    const isMeaningTypingMode = inputMode === 'meaning' && cardReviewType === 'back' && !isMultipleChoice;
    const renderCorrectAnswerBadge = () => {
        if (cardReviewType === 'synonym') {
            return <FuriganaText text={currentCard.synonym} forceHide={!synonymFuriganaEnabled} compact={true} />;
        }
        if (isMeaningTypingMode) {
            return <span>{currentCard.back}</span>;
        }
        return <FuriganaText text={currentCard.frontWithFurigana || currentCard.front} knownReading={currentCard.reading} compact={true} />;
    };
    return (
        <div className="w-full space-y-2 flex-shrink-0">
            {/* Multiple Choice Options */}
            {isMultipleChoice && (!isRevealed || feedback === 'incorrect') && multipleChoiceOptions.length > 0 && (() => {
                const maxOptLen = Math.max(...multipleChoiceOptions.map(o => (typeof o === 'string' ? o : (o?.front || '')).length || 0), 0);
                let optionTextSize = 'text-xl sm:text-2xl md:text-3xl font-bold';
                let optionPadding = 'px-4 sm:px-6 py-4 sm:py-5 min-h-[80px] sm:min-h-[92px]';
                if (maxOptLen > 24) {
                    optionTextSize = 'text-sm sm:text-base md:text-lg font-semibold';
                    optionPadding = 'px-3.5 sm:px-4 py-3 sm:py-3.5 min-h-[68px] sm:min-h-[76px]';
                } else if (maxOptLen > 14) {
                    optionTextSize = 'text-base sm:text-lg md:text-xl font-bold';
                    optionPadding = 'px-4 sm:px-4.5 py-3.5 sm:py-4 min-h-[74px] sm:min-h-[84px]';
                }

                return (
                    <div className="space-y-3">
                        <p className="text-sm sm:text-base font-bold text-gray-600 dark:text-gray-300 text-center mb-1">
                            {cardReviewType === 'synonym'
                                ? <span>Từ đồng nghĩa của "<FuriganaText text={currentCard.synonym} forceHide={!synonymFuriganaEnabled} />" là gì?</span>
                                : `Điền từ còn thiếu`
                            }
                        </p>
                        {/* Options - 2x2 Grid: 1 2 on top, 3 4 on bottom */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            {multipleChoiceOptions.map((option, index) => {
                                const isSelected = selectedAnswer === option;
                                let buttonClass = `${optionPadding} rounded-2xl transition-all border-2 border-b-4 text-left flex items-center gap-3.5 shadow-xs `;

                                if (feedback && isSelected && feedback === 'correct') {
                                    buttonClass += "bg-emerald-500 text-white border-emerald-700 shadow-xs";
                                } else if (feedback && isSelected && feedback === 'incorrect') {
                                    buttonClass += "bg-rose-500 text-white border-rose-700 shadow-xs";
                                } else if (feedback && (option === (currentCard.frontWithFurigana || currentCard.front) || option === `${(currentCard.frontWithFurigana || currentCard.front || '').split('（')[0].trim()}（${(currentCard.reading || '').trim()}）`)) {
                                    buttonClass += "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-500 border-b-4";
                                } else if (isSelected) {
                                    buttonClass += "bg-emerald-600 text-white border-emerald-800 shadow-xs";
                                } else {
                                    buttonClass += "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:border-emerald-400 active:translate-y-0.5 active:border-b-2";
                                }

                                if (isRevealed || isProcessing || !!feedback) {
                                    buttonClass += " cursor-default";
                                } else {
                                    buttonClass += " cursor-pointer";
                                }

                                return (
                                    <div
                                        key={index}
                                        data-mc-option={index}
                                        onClick={() => handleMultipleChoiceClick(option)}
                                        className={buttonClass}
                                    >
                                        <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-black flex-shrink-0 select-none border border-slate-200/60 dark:border-slate-700">{index + 1}</span>
                                        <span className={`font-japanese break-words flex-1 leading-snug ${optionTextSize}`}><FuriganaText text={option} forceHide={cardReviewType === 'synonym' ? !synonymFuriganaEnabled : (cardReviewType === 'example' ? !exampleFuriganaEnabled : false)} /></span>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 text-center mt-1 opacity-70">⌨️ Nhấn phím 1-4 để chọn nhanh</p>
                    </div>
                );
            })()}

            {/* Flashcard Mode Navigation */}
            {reviewMode === 'flashcard' && (
                <div className="space-y-2 w-full">
                    <div className="flex gap-2 md:gap-4">
                        <button
                            onClick={moveToPreviousCard}
                            disabled={isProcessing || currentIndex === 0}
                            className={`px-4 md:px-5 py-2.5 md:py-3.5 text-sm md:text-base font-bold rounded-2xl transition-all shadow-xs cursor-pointer border-2 border-b-4 active:translate-y-0.5 active:border-b-2 select-none ${isProcessing || currentIndex === 0
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                                : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                            title="Thẻ trước (←)"
                        >
                            ←
                        </button>
                        <button
                            onClick={() => {
                                if (currentIndex < cards.length - 1) {
                                    setSlideDirection('left');
                                    setTimeout(() => {
                                        setIsFlipped(false);
                                        setIsAnimatingFlip(false);
                                        setCurrentIndex(currentIndex + 1);
                                        setSlideDirection('right');
                                        setTimeout(() => {
                                            setSlideDirection('');
                                            setTimeout(() => {
                                                setIsAnimatingFlip(true);
                                            }, 110);
                                        }, 20);
                                    }, 70);
                                } else {
                                    handleCompleteReview();
                                }
                            }}
                            disabled={isProcessing}
                            className={`flex-1 px-4 md:px-6 py-2.5 md:py-3.5 text-sm md:text-base font-black uppercase tracking-wider rounded-2xl transition-all shadow-xs cursor-pointer border-b-4 active:translate-y-0.5 active:border-b-0 select-none ${isProcessing
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 border-slate-300 dark:border-slate-700 cursor-not-allowed'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-700'
                                }`}
                            title="Thẻ tiếp theo (→)"
                        >
                            {currentIndex < cards.length - 1 ? 'Thẻ tiếp theo →' : 'Hoàn thành'}
                        </button>
                    </div>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center opacity-70">
                        ⌨️ Phím tắt: Space (Lật thẻ) | ← (Trước) | → (Tiếp theo)
                    </p>
                </div>
            )}

            {/* Typing Mode UI */}
            {(cardReviewType === 'back' || cardReviewType === 'dictation' || cardReviewType === 'example') && reviewMode !== 'flashcard' && !isMultipleChoice && (
                <div className="space-y-2.5">
                    {/* Hint Display */}
                    {!isRevealed && inputMode === 'reading' && cardReviewType === 'back' && (
                        <div className="flex justify-center gap-1.5">
                            {(() => {
                                const hiraganaMatch = currentCard.front.match(/[（(]([^）)]+)[）)]/);
                                const reading = hiraganaMatch ? hiraganaMatch[1] : currentCard.front.split('（')[0].split('(')[0];
                                const maxHint = Math.ceil(reading.length / 2);
                                return reading.split('').map((char, idx) => (
                                    <span
                                        key={idx}
                                        className={`inline-block w-6 h-7 leading-7 text-center text-sm font-bold border-b-2 font-japanese ${idx < hintCount && idx < maxHint
                                            ? 'text-blue-600 dark:text-cyan-300 border-blue-500 dark:border-cyan-400'
                                            : 'text-gray-400 dark:text-gray-500 border-gray-300 dark:border-gray-600'
                                            }`}
                                    >
                                        {idx < hintCount && idx < maxHint ? char : '_'}
                                    </span>
                                ));
                            })()}
                        </div>
                    )}

                    {/* Wrong answer banner placed ABOVE input during retype so mobile keyboard never covers the correct answer */}
                    {needsRetype && (
                        <div
                            key={`review-wrong-${wrongAttemptCount}`}
                            className="w-full py-2.5 px-3 sm:px-4 rounded-2xl border-2 shadow-sm animate-fade-in bg-rose-50/95 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700/70 text-rose-800 dark:text-rose-200 space-y-1.5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                                        <X className="w-3.5 h-3.5 stroke-[3]" />
                                    </div>
                                    <span className="font-black text-xs sm:text-sm text-rose-700 dark:text-rose-300 whitespace-nowrap">
                                        Chưa đúng{wrongAttemptCount > 1 ? ` (lần ${wrongAttemptCount})` : ''}
                                    </span>
                                </div>
                                <span className="text-[11px] sm:text-xs font-semibold text-rose-600/90 dark:text-rose-300/90">
                                    ✏️ Gõ lại đáp án đúng bên dưới rồi bấm Kiểm tra
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
                                {lastWrongInput && (
                                    <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                        <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">Bạn gõ:</span>
                                        <span className="font-bold font-japanese px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/30 max-w-[180px] sm:max-w-none truncate" title={lastWrongInput}>
                                            {lastWrongInput}
                                        </span>
                                        <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">Đáp án:</span>
                                    <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/35 text-xs sm:text-sm shadow-xs">
                                        {renderCorrectAnswerBadge()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Input Section */}
                    <input
                        ref={inputRef}
                        type="text"
                        inputMode="text"
                        enterKeyHint="done"
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck="false"
                        value={inputValue}
                        onChange={(e) => {
                            const rawVal = e.target.value;
                            const rawCaret = e.target.selectionStart;
                            if (isMeaningTypingMode && getExplanationLanguage() === 'vi' && !isComposingRef.current) {
                                const { value: nextVal, cursor } = applyRealtimeTelexInput(inputValue, rawVal, rawCaret);
                                setInputValue(nextVal);
                                if (typeof cursor === 'number' && nextVal !== rawVal && inputRef?.current) {
                                    requestAnimationFrame(() => {
                                        try {
                                            inputRef.current?.setSelectionRange(cursor, cursor);
                                        } catch (_) { }
                                    });
                                }
                            } else {
                                setInputValue(rawVal);
                            }
                        }}
                        onCompositionStart={() => { isComposingRef.current = true; }}
                        onCompositionEnd={(e) => {
                            isComposingRef.current = false;
                            setInputValue(e.target.value);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                if (e.nativeEvent?.isComposing || e.isComposing || isComposingRef.current || e.keyCode === 229) return;
                                e.preventDefault();
                                needsRetype ? handleRetypeSubmit() : (isRevealed ? handleNext() : checkAnswer());
                            }
                        }}
                        onFocus={(e) => {
                            if (window.innerWidth <= 768) {
                                setTimeout(() => {
                                    e.target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
                                }, 300);
                            }
                        }}
                        disabled={feedback === 'correct' && !needsRetype}
                        className={`w-full px-4 sm:px-5 py-3 text-[16px] sm:text-lg rounded-2xl border-2 border-b-4 transition-all outline-none shadow-xs focus:ring-4 focus:ring-emerald-500/15 caret-emerald-600
                    ${(inputMode === 'reading' || cardReviewType === 'dictation' || cardReviewType === 'example') ? 'font-japanese font-bold' : 'font-semibold'}
                    ${needsRetype
                                ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100 focus:border-rose-500'
                                : feedback === 'correct'
                                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                                    : feedback === 'incorrect'
                                        ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100'
                                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-850 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-emerald-500 dark:focus:border-emerald-400'}`}
                        placeholder={needsRetype ? 'Nhập lại đáp án đúng để tiếp tục...' : (cardReviewType === 'example' ? 'Nhập từ còn thiếu bằng tiếng Nhật...' : (cardReviewType === 'dictation' ? 'Nhập từ vựng bạn nghe được...' : (inputMode === 'reading' ? 'Nhập từ vựng tiếng Nhật...' : 'Nhập ý nghĩa tiếng Việt...')))}
                    />

                    {/* Hint button and Check button row */}
                    {needsRetype ? (
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleRetypeSubmit}
                                    disabled={!inputValue.trim() || isProcessing}
                                    className="flex-1 py-3 flex items-center justify-center gap-2 px-5 text-sm sm:text-base bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white rounded-2xl font-black uppercase tracking-wider shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all active:translate-y-0.5 active:border-b-0 cursor-pointer select-none"
                                >
                                    <Check className="w-4 h-4 stroke-[3]" />
                                    <span>Kiểm tra</span>
                                </button>
                                {handleSkipRetype && (
                                    <button
                                        type="button"
                                        onClick={handleSkipRetype}
                                        disabled={isProcessing}
                                        className="px-4 py-3 flex items-center justify-center gap-1 text-xs sm:text-sm bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-2 border-b-4 border-slate-200 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 rounded-2xl font-black uppercase tracking-wider transition-all cursor-pointer select-none shrink-0"
                                        title="Bỏ qua và qua câu tiếp theo"
                                    >
                                        <span>Bỏ qua</span>
                                        <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                                    </button>
                                )}
                            </div>
                            <p className="hidden sm:block text-[10px] text-gray-400 dark:text-gray-500 text-center opacity-70">⌨️ Nhấn Enter để kiểm tra nhanh</p>
                        </div>
                    ) : !isRevealed && (
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                {inputMode === 'reading' && cardReviewType === 'back' && (
                                    <button
                                        onClick={() => {
                                            const hiraganaMatch = currentCard.front.match(/[（(]([^）)]+)[）)]/);
                                            const reading = hiraganaMatch ? hiraganaMatch[1] : currentCard.front.split('（')[0].split('(')[0];
                                            const maxHint = Math.ceil(reading.length / 2);
                                            if (hintCount < maxHint) {
                                                setHintCount(prev => prev + 1);
                                            }
                                        }}
                                        disabled={(() => {
                                            const hiraganaMatch = currentCard.front.match(/[（(]([^）)]+)[）)]/);
                                            const reading = hiraganaMatch ? hiraganaMatch[1] : currentCard.front.split('（')[0].split('(')[0];
                                            const maxHint = Math.ceil(reading.length / 2);
                                            return hintCount >= maxHint;
                                        })()}
                                        className="py-3 px-3.5 sm:px-4 flex items-center justify-center gap-1.5 text-xs sm:text-sm bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-2 border-b-4 border-slate-200 dark:border-slate-700 rounded-2xl font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer whitespace-nowrap shadow-xs select-none"
                                        title="Hiển thị thêm chữ cái gợi ý"
                                    >
                                        <Lightbulb className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                                        <span>Gợi ý ({hintCount}/{(() => {
                                            const hiraganaMatch = currentCard.front.match(/[（(]([^）)]+)[）)]/);
                                            const reading = hiraganaMatch ? hiraganaMatch[1] : currentCard.front.split('（')[0].split('(')[0];
                                            return Math.ceil(reading.length / 2);
                                        })()})</span>
                                    </button>
                                )}
                                <button
                                    onClick={checkAnswer}
                                    disabled={!inputValue.trim() || isProcessing}
                                    className="flex-1 py-3 px-5 flex items-center justify-center gap-2 rounded-2xl font-black text-sm sm:text-base uppercase tracking-wider text-white bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 shadow-xs disabled:opacity-40 disabled:cursor-not-allowed disabled:active:translate-y-0 disabled:border-b-4 transition-all cursor-pointer select-none"
                                >
                                    <Check className="w-4 h-4 stroke-[3]" />
                                    <span>Kiểm tra</span>
                                </button>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center opacity-70">⌨️ Nhấn Enter để kiểm tra nhanh</p>
                        </div>
                    )}
                </div>
            )}

            {/* Feedback & Actions (Hidden when needsRetype already renders the banner above the input) */}
            {reviewMode !== 'flashcard' && isRevealed && !needsRetype && (
                <div className="w-full animate-fade-in mt-1">
                    {feedback === 'incorrect' ? (
                        <div className="w-full py-2.5 px-3 sm:px-4 rounded-xl sm:rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 shadow-sm bg-rose-50/90 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-200">
                            {/* Trạng thái Chưa đúng */}
                            <div className="flex items-center gap-1.5 shrink-0">
                                <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center shrink-0">
                                    <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[2.5]" />
                                </div>
                                <span className="font-extrabold text-xs sm:text-sm text-rose-700 dark:text-rose-300 whitespace-nowrap">Chưa đúng</span>
                            </div>

                            {/* So sánh Bạn gõ / đã chọn vs Đáp án đúng */}
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                                {(lastWrongInput || selectedAnswer) && (
                                    <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                        <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">
                                            {lastWrongInput ? 'Bạn gõ:' : 'Đã chọn:'}
                                        </span>
                                        <span className="font-bold font-japanese px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/25 max-w-[180px] sm:max-w-none truncate" title={lastWrongInput || selectedAnswer}>
                                            {lastWrongInput || selectedAnswer}
                                        </span>
                                        <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">
                                        {cardReviewType === 'synonym' ? 'Đồng nghĩa:' : 'Đáp án:'}
                                    </span>
                                    <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs">
                                        {renderCorrectAnswerBadge()}
                                    </span>
                                </div>
                            </div>

                            {/* Nút Tiếp tục */}
                            <button
                                type="button"
                                onClick={handleNext}
                                disabled={isProcessing}
                                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-black uppercase tracking-wider text-xs sm:text-sm shadow-xs transition-all active:translate-y-0.5 active:border-b-0 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer select-none"
                            >
                                <span>Tiếp tục</span>
                                <span className="hidden sm:inline opacity-75 font-normal text-[10px]">(Enter)</span>
                                <span className="text-xs">→</span>
                            </button>
                        </div>
                    ) : (
                        <div className="w-full py-2.5 px-3 sm:px-4 rounded-xl sm:rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 shadow-sm bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200">
                            <div className="flex items-center gap-1.5 shrink-0">
                                <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                                </div>
                                <span className="font-extrabold text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 whitespace-nowrap">Chính xác!</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                                {(inputValue || selectedAnswer) && (
                                    <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                        <span className="text-emerald-700/80 dark:text-emerald-300/80 font-medium text-[11px] sm:text-xs shrink-0">
                                            {inputValue ? 'Bạn gõ:' : 'Đã chọn:'}
                                        </span>
                                        <span className="font-bold font-japanese px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/20 max-w-[180px] sm:max-w-none truncate" title={inputValue || selectedAnswer}>
                                            {inputValue || selectedAnswer}
                                        </span>
                                        <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-emerald-700/80 dark:text-emerald-300/80 font-medium text-[11px] sm:text-xs shrink-0">
                                        {cardReviewType === 'synonym' ? 'Đồng nghĩa:' : 'Đáp án:'}
                                    </span>
                                    <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs">
                                        {cardReviewType === 'synonym' ? (
                                            <FuriganaText text={currentCard.synonym} forceHide={!synonymFuriganaEnabled} compact={true} />
                                        ) : (
                                            <FuriganaText text={currentCard.frontWithFurigana || currentCard.front} knownReading={currentCard.reading} compact={true} />
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ReviewInteractionArea;
