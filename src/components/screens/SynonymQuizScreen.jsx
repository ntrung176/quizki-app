import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Users, CheckCircle, XCircle, RotateCcw, ChevronRight, Zap, Settings, X } from 'lucide-react'
import { getAuth } from 'firebase/auth';
import { saveStudyProgress, resetStudyProgress } from '../../utils/studyProgressService';
import FuriganaText from '../ui/FuriganaText';
import { playCorrectSound, playIncorrectSound, playCompletionFanfare } from '../../utils/soundEffects';
import { speakJapanese } from '../../utils/audio';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { useLanguage } from '../../context/LanguageContext';

const shuffleArr = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
    return a;
};

const SynonymQuizScreen = ({ cards, setId, isCustomSubset = false, onUpdateCard, onBack, onComplete }) => {
    const { t } = useLanguage();
    const { isEnglishMode } = useTargetLanguage();
    // Load saved progress from localStorage
    const getSavedProgress = () => {
        if (isCustomSubset || !setId) return null;
        try {
            const key = `study_progress_${setId}_synonym`;
            const saved = localStorage.getItem(key);
            if (saved) {
                const data = JSON.parse(saved);
                if (data && data.quizQueue) {
                    if (cards && cards.length > 0 && data.quizQueue.length > 0) {
                        if (data.quizQueue.length !== cards.length) {
                            return null;
                        }
                    }
                    return data;
                }
            }
        } catch (e) { /* ignore */ }
        return null;
    };

    const savedProgress = getSavedProgress();
    // Filter cards that have synonyms
    const quizCards = useMemo(() => shuffleArr(cards.filter(c => c.synonym && c.synonym.trim())), [cards]);
    const [quizQueue, setQuizQueue] = useState(() => savedProgress?.quizQueue || quizCards);
    const [currentIndex, setCurrentIndex] = useState(savedProgress?.currentIndex || 0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [isRevealed, setIsRevealed] = useState(false);
    const [score, setScore] = useState(savedProgress?.score || { correct: 0, incorrect: 0 });
    const [isComplete, setIsComplete] = useState(() => {
        if (isCustomSubset) return false;
        return savedProgress?.isComplete || false;
    });
    const [isTransitioning, setIsTransitioning] = useState(false);

    const [showSettings, setShowSettings] = useState(false);
    const [synonymFuriganaEnabled, setSynonymFuriganaEnabled] = useState(() => {
        return localStorage.getItem('synonym_furigana_enabled') !== 'false';
    });
    const [synonymVietnameseEnabled, setSynonymVietnameseEnabled] = useState(() => {
        return localStorage.getItem('synonym_vietnamese_enabled') !== 'false';
    });
    const [synonymAudioEnabled, setSynonymAudioEnabled] = useState(() => {
        return localStorage.getItem('synonym_audio_enabled') !== 'false';
    });

    const currentCard = quizQueue[currentIndex];
    const failedCardsRef = useRef(new Set(savedProgress?.failedCardIdsList || []));
    const sessionWrongCardIdsRef = useRef(new Set(savedProgress?.sessionWrongCardIdsList || []));
    const autoAdvanceTimerRef = useRef(null);

    // Clean up timer on unmount
    useEffect(() => {
        return () => {
            if (autoAdvanceTimerRef.current) {
                clearTimeout(autoAdvanceTimerRef.current);
            }
        };
    }, []);

    // Save progress to localStorage whenever state changes
    useEffect(() => {
        if (isCustomSubset || !setId || isComplete) return;
        const progressData = {
            currentIndex,
            score,
            timestamp: Date.now(),
            quizQueue,
            failedCardIdsList: Array.from(failedCardsRef.current),
            sessionWrongCardIdsList: Array.from(sessionWrongCardIdsRef.current)
        };
        const key = `study_progress_${setId}_synonym`;
        localStorage.setItem(key, JSON.stringify(progressData));
        if (setId) {
            const userId = getAuth().currentUser?.uid;
            saveStudyProgress(userId, setId, 'synonym', progressData);
        }
    }, [currentIndex, score, isComplete, quizQueue, setId, isCustomSubset]);

    // Generate multiple choice options
    const options = useMemo(() => {
        if (!currentCard) return [];
        const correctAnswer = currentCard.synonym;

        // Get all unique synonyms from other cards
        let synonymPool = Array.from(new Set(
            cards
                .filter(c => c.synonym && c.synonym.trim() && c.synonym !== correctAnswer)
                .map(c => c.synonym)
        ));

        // If we don't have enough synonyms in the deck, we can pad with other cards' Japanese fronts
        let paddingPool = [];
        if (synonymPool.length < 3) {
            paddingPool = Array.from(new Set(
                cards
                    .filter(c => c.front && c.front.trim() && c.front !== currentCard.front && c.synonym !== c.front)
                    .map(c => c.front)
            ));
        }

        const wrongAnswers = shuffleArr(synonymPool).slice(0, 3);
        const allOptions = [correctAnswer, ...wrongAnswers];

        // Pad with padding pool if still less than 4 options
        if (allOptions.length < 4) {
            const extraWrong = shuffleArr(paddingPool);
            for (const item of extraWrong) {
                if (!allOptions.includes(item)) {
                    allOptions.push(item);
                }
                if (allOptions.length >= 4) break;
            }
        }

        // Just in case we still don't have 4 options, create dummy ones or duplicate
        while (allOptions.length < 4) {
            allOptions.push(t('studyModes.optionPlaceholder', 'Option {number}').replace('{number}', allOptions.length + 1));
        }

        return shuffleArr(allOptions);
    }, [currentCard, cards, currentIndex]);

    const handleNext = useCallback((isAuto = false) => {
        if (autoAdvanceTimerRef.current) {
            clearTimeout(autoAdvanceTimerRef.current);
            autoAdvanceTimerRef.current = null;
        }

        if (currentIndex < quizQueue.length - 1) {
            setCurrentIndex(i => i + 1);
            setSelectedAnswer(null);
            setIsRevealed(false);
        } else {
            // Reached the end of the current queue
            const finalFailedIds = Array.from(failedCardsRef.current);
            const finalFailed = finalFailedIds
                .map(id => quizCards.find(c => c.id === id))
                .filter(Boolean);

            if (finalFailed.length > 0) {
                // There are failed cards, restart queue with them!
                setIsTransitioning(true);
                const delay = isAuto ? 100 : 500;
                setTimeout(() => {
                    setQuizQueue(shuffleArr(finalFailed));
                    setCurrentIndex(0);
                    setSelectedAnswer(null);
                    setIsRevealed(false);
                    setIsTransitioning(false);
                }, delay);
            } else {
                // No failed cards, complete the quiz!
                setIsTransitioning(true);
                const delay = isAuto ? 100 : 800;
                setTimeout(() => {
                    setIsComplete(true);
                    playCompletionFanfare();
                    setIsTransitioning(false);
                }, delay);
            }
        }
    }, [currentIndex, quizQueue, quizCards]);

    const handleSelect = useCallback((option) => {
        if (isRevealed || !currentCard) return;
        setSelectedAnswer(option);
        setIsRevealed(true);
        const isCorrect = option === currentCard.synonym;
        const isFirstTry = !sessionWrongCardIdsRef.current.has(currentCard.id);

        if (isCorrect) {
            playCorrectSound();
            
            // Remove from failed list if answered correctly
            failedCardsRef.current.delete(currentCard.id);

            if (isFirstTry) {
                setScore(s => ({ ...s, correct: s.correct + 1 }));
                if (onUpdateCard && currentCard?.id) {
                    onUpdateCard(currentCard.id, true, 'synonym', 'synonym_quiz');
                }
            }
            if (autoAdvanceTimerRef.current) {
                clearTimeout(autoAdvanceTimerRef.current);
            }
            autoAdvanceTimerRef.current = setTimeout(() => {
                handleNext(true);
            }, 1500);
        } else {
            playIncorrectSound();

            // Add to failed list
            failedCardsRef.current.add(currentCard.id);

            if (isFirstTry) {
                setScore(s => ({ ...s, incorrect: s.incorrect + 1 }));
                sessionWrongCardIdsRef.current.add(currentCard.id);
                if (onUpdateCard && currentCard?.id) {
                    onUpdateCard(currentCard.id, false, 'synonym', 'synonym_quiz');
                }
            }
        }

        if (synonymAudioEnabled) {
            setTimeout(() => {
                speakJapanese(currentCard).catch(e => console.warn(e));
            }, 500);
        }
    }, [isRevealed, currentCard, onUpdateCard, handleNext, synonymAudioEnabled]);

    const handleReset = () => {
        if (setId) {
            const userId = getAuth().currentUser?.uid;
            resetStudyProgress(userId, setId, 'synonym');
        }
        setQuizQueue(quizCards);
        failedCardsRef.current = new Set();
        sessionWrongCardIdsRef.current = new Set();
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setIsRevealed(false);
        setScore({ correct: 0, incorrect: 0 });
        setIsComplete(false);
    };

    // Auto-exit when completed
    useEffect(() => {
        if (isComplete) {
            const timer = setTimeout(() => {
                if (onComplete) onComplete();
                else if (onBack) onBack();
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [isComplete, onComplete, onBack]);

    // Keyboard
    useEffect(() => {
        const handler = (e) => {
            if (e.repeat) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (isComplete) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (onComplete) onComplete();
                    else if (onBack) onBack();
                }
                return;
            }
            if (!isRevealed && ['1', '2', '3', '4'].includes(e.key)) {
                const idx = parseInt(e.key) - 1;
                if (options[idx]) handleSelect(options[idx]);
            }
            if (isRevealed && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); handleNext(false); }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isRevealed, options, handleSelect, handleNext, isComplete, onComplete, onBack]);

    if (quizCards.length === 0) {
        return (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-8">
                <Users className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
                <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{t('studyModes.notEnoughData', 'Không đủ dữ liệu')}</h2>
                <p className="text-gray-500 dark:text-gray-400 text-center mb-6">{t('studyModes.notEnoughSynonymsDesc', 'Các từ vựng trong sổ tay này chưa có trường đồng nghĩa (synonym). Hãy thêm synonym cho từ vựng trước.')}</p>
                <button onClick={onBack} className="px-6 py-3 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-sky-700 text-white font-black uppercase tracking-wider rounded-2xl text-xs transition-all cursor-pointer">{t('common.back', 'Trở lại')}</button>
            </div>
        );
    }

    if (isComplete) {
        const pct = Math.round((score.correct / quizCards.length) * 100);
        return (
            <div className="relative w-full flex-1 min-h-0 flex flex-col justify-center px-3 sm:px-4 py-2 sm:py-3.5 overflow-y-auto animate-fade-in">
                <div className="w-[600px] max-w-[95vw] mx-auto my-auto flex flex-col items-center space-y-6 p-6 sm:p-8 bg-white dark:bg-slate-900 border-2 border-blue-400/30 rounded-3xl shadow-xl">
                    <div className="text-6xl mb-2">🎉</div>
                    <div>
                        <h2 className="text-3xl font-black text-gray-800 dark:text-white mb-2">{t('studyModes.excellent', 'Xuất sắc!')}</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-lg">
                            {t('studyModes.synonymQuizFinished', 'Bạn đã hoàn thành trò chơi đồng nghĩa.')}
                        </p>
                    </div>
                    <div className="w-full max-w-xs bg-slate-50 dark:bg-slate-950 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-md">
                        <div className="flex flex-col items-center justify-center gap-1">
                            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-lg">
                                <Zap className="w-5 h-5" />
                                <span>{t('studyModes.accuracy', 'Chính xác: {percent}%').replace('{percent}', pct)}</span>
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{t('studyModes.correctCount', 'Đúng {correct} / {total} câu').replace('{correct}', score.correct).replace('{total}', quizCards.length)}</span>
                        </div>
                    </div>
                    <div className="flex gap-3 w-full max-w-xs pt-2">
                        <button
                            onClick={handleReset}
                            className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl border-b-4 border-slate-300 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-1 cursor-pointer select-none"
                        >
                            <RotateCcw className="w-4 h-4" /> {t('studyModes.tryAgain', 'Làm lại')}
                        </button>
                        <button
                            onClick={() => {
                                if (onComplete) onComplete();
                                else if (onBack) onBack();
                            }}
                            className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-2xl border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-1 cursor-pointer select-none"
                        >
                            Xong <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const progress = (currentIndex / quizCards.length) * 100;

    return (
        <div className="relative w-full flex-1 min-h-0 flex flex-col items-center justify-center px-3 sm:px-4 py-2 sm:py-3.5 overflow-y-auto">
            <div className="w-full max-w-4xl lg:max-w-5xl mx-auto my-auto flex flex-col items-center space-y-3 sm:space-y-4">
                {onBack && (
                    <div className="w-full flex justify-start mb-1">
                        <button
                            onClick={onBack}
                            className="p-2.5 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 shadow-md border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all hover:scale-105"
                            title={t('common.back', 'Trở lại')}
                        >
                            <ArrowLeft className="w-5 h-5" />
                            <span className="text-sm font-medium ml-1">{t('common.back', 'Trở lại')}</span>
                        </button>
                    </div>
                )}
                <div className="w-full flex flex-col space-y-4 sm:space-y-5 p-5 sm:p-7 md:p-8 bg-white dark:bg-slate-900 border-2 border-blue-400/30 rounded-3xl shadow-xl">
                    {/* Progress */}
                    <div className="space-y-1">
                        <div className="flex justify-between items-center text-sm font-bold text-sky-500 dark:text-sky-400">
                            <span className="flex items-center gap-2"><Users className="w-4 h-4" /> {t('studyModes.synonymQuiz', 'ĐỒNG NGHĨA')}</span>
                            <div className="flex items-center gap-2">
                                <span className="text-gray-500">{currentIndex + 1} / {quizQueue.length}</span>
                                <button onClick={() => setShowSettings(true)} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-all text-gray-500 hover:text-sky-600" title={t('common.settings', 'Cài đặt')}>
                                    <Settings className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div className="h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-sky-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                        </div>
                    </div>

                    {/* Question */}
                    {(() => {
                        const wordLen = (currentCard.front || '').length;
                        let wordSize = 'text-3xl sm:text-4xl md:text-5xl font-bold';
                        if (wordLen > 16) wordSize = 'text-xl sm:text-2xl md:text-3xl font-bold';
                        else if (wordLen > 8) wordSize = 'text-2xl sm:text-3xl md:text-4xl font-bold';

                        const meaningLen = (currentCard.back || '').length;
                        let meaningSize = 'text-sm sm:text-base md:text-lg';
                        if (meaningLen > 60) meaningSize = 'text-xs sm:text-sm';

                        const maxOptLen = Math.max(...options.map(o => (typeof o === 'string' ? o : (o?.front || '')).length || 0), 0);
                        let optTextSize = 'text-xl sm:text-2xl md:text-3xl font-bold';
                        let optPadding = 'px-4 sm:px-6 py-4 sm:py-5 min-h-[80px] sm:min-h-[92px]';
                        if (maxOptLen > 24) {
                            optTextSize = 'text-sm sm:text-base md:text-lg font-semibold';
                            optPadding = 'px-3.5 sm:px-4 py-3 sm:py-3.5 min-h-[68px] sm:min-h-[76px]';
                        } else if (maxOptLen > 14) {
                            optTextSize = 'text-base sm:text-lg md:text-xl font-bold';
                            optPadding = 'px-4 sm:px-4.5 py-3.5 sm:py-4 min-h-[74px] sm:min-h-[84px]';
                        }

                        return (
                            <>
                                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 sm:p-7 text-center border border-slate-200/80 dark:border-slate-800 shadow-sm min-h-[130px] sm:min-h-[160px] flex flex-col items-center justify-center">
                                    <p className="text-xs sm:text-sm font-bold text-sky-500 uppercase tracking-widest mb-2">{t('studyModes.synonymOf', 'Từ đồng nghĩa của')}</p>
                                    <h2 className={`text-gray-800 dark:text-white font-japanese break-words ${wordSize}`}>
                                        <FuriganaText text={currentCard.frontWithFurigana || currentCard.front} knownReading={currentCard.reading} forceHide={!synonymFuriganaEnabled} />
                                    </h2>
                                    {synonymVietnameseEnabled && <p className={`text-gray-500 dark:text-gray-400 mt-2 break-words ${meaningSize}`}>{currentCard.back}</p>}
                                </div>

                                {/* Options - 2x2 Grid: 1 2 on top, 3 4 on bottom */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                    {options.map((option, i) => {
                                        const isCorrect = option === currentCard.synonym;
                                        const isSelected = selectedAnswer === option;
                                        let cls = `w-full ${optPadding} rounded-2xl font-bold text-left border-2 border-b-4 transition-all select-none `;
                                        if (!isRevealed) {
                                            cls += 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 active:translate-y-0.5 active:border-b-2 text-slate-800 dark:text-slate-100 cursor-pointer';
                                        } else if (isCorrect) {
                                            cls += 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300 cursor-default';
                                        } else if (isSelected && !isCorrect) {
                                            cls += 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 text-rose-700 dark:text-rose-300 cursor-default';
                                        } else {
                                            cls += 'bg-slate-50 dark:bg-slate-850 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60 cursor-default';
                                        }
                                        return (
                                            <div key={i} onClick={() => { if (!isRevealed) handleSelect(option); }} className={cls}>
                                                <div className="flex items-center gap-3.5 w-full">
                                                    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gray-200 dark:bg-slate-700 flex items-center justify-center text-xs sm:text-sm font-black text-gray-500 dark:text-gray-400 flex-shrink-0 select-none border border-gray-300/60 dark:border-slate-600">{i + 1}</span>
                                                    <span className={`font-japanese break-words flex-1 leading-snug ${optTextSize}`}><FuriganaText text={option} forceHide={!synonymFuriganaEnabled} /></span>
                                                    {isRevealed && isCorrect && <CheckCircle className="w-6 h-6 text-green-500 ml-2 flex-shrink-0" />}
                                                    {isRevealed && isSelected && !isCorrect && <XCircle className="w-6 h-6 text-red-500 ml-2 flex-shrink-0" />}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                {!isRevealed && (
                                    <p className="text-center text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 mt-1 opacity-70">
                                        {t('studyModes.press14ToSelect', '⌨️ Nhấn phím 1-4 để chọn nhanh')}
                                    </p>
                                )}
                            </>
                        );
                    })()}

                    {/* Next */}
                    {isRevealed && selectedAnswer !== currentCard?.synonym && (
                        <div className="w-full py-2.5 px-3 sm:px-4 rounded-xl sm:rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 shadow-sm animate-fade-in bg-rose-50/90 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 mt-2">
                            <div className="flex items-center gap-1.5 shrink-0">
                                <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center shrink-0">
                                    <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[2.5]" />
                                </div>
                                <span className="font-extrabold text-xs sm:text-sm text-rose-700 dark:text-rose-300 whitespace-nowrap">{t('studyModes.notQuiteRight', 'Chưa đúng')}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                                {selectedAnswer && (
                                    <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                        <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">
                                            {t('studyModes.selected', 'Đã chọn:')}
                                        </span>
                                        <span className="font-bold font-japanese px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/25 max-w-[180px] sm:max-w-none truncate" title={selectedAnswer}>
                                            {selectedAnswer}
                                        </span>
                                        <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">
                                        {t('common.synonyms', 'Đồng nghĩa:')}
                                    </span>
                                    <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs" title={currentCard?.synonym}>
                                        <FuriganaText text={currentCard?.synonym} forceHide={!synonymFuriganaEnabled} compact={true} />
                                    </span>
                                </div>
                            </div>

                            <button 
                                onClick={() => handleNext(false)} 
                                disabled={isTransitioning}
                                className={`w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-2 border-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer select-none ${isTransitioning ? 'opacity-70 cursor-not-allowed' : ''}`}
                            >
                                {isTransitioning ? t('common.loading', 'Đang tải...') : (currentIndex < quizQueue.length - 1 ? <><span>{t('studyModes.continue', 'Tiếp tục')}</span><ChevronRight className="w-3.5 h-3.5" /></> : <span>{t('common.done', 'Xong 🎉')}</span>)}
                            </button>
                        </div>
                    )}

                    <p className="text-center text-[10px] text-gray-400 dark:text-gray-500 mt-1 opacity-70">
                        {t('studyModes.shortcutsHelp', '⌨️ Phím tắt: Phím 1-4 để chọn | Enter để tiếp tục')}
                    </p>
                </div>
            </div>

            {/* Settings Modal Popup */}
            {showSettings && createPortal(
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
                    <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-5 border border-gray-200 dark:border-slate-700"
                        onClick={e => e.stopPropagation()}>
                        {/* Header */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Settings className="w-5 h-5 text-blue-500" />
                                <h3 className="font-bold text-lg text-gray-800 dark:text-white">{t('studyModes.studySettings', 'Cài đặt ôn tập')}</h3>
                            </div>
                            <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-all cursor-pointer">
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-gray-600 dark:text-gray-300">{isEnglishMode ? t('studyModes.showIpa', 'Hiện phiên âm IPA') : t('studyModes.showFurigana', 'Bật Furigana')}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={synonymFuriganaEnabled}
                                        onChange={(e) => {
                                            setSynonymFuriganaEnabled(e.target.checked);
                                            localStorage.setItem('synonym_furigana_enabled', e.target.checked);
                                        }}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-650 peer-checked:bg-blue-600"></div>
                                </label>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-700 pt-3">
                                <span className="text-sm font-bold text-gray-600 dark:text-gray-300">{t('studyModes.showMeaning', 'Hiện nghĩa')}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={synonymVietnameseEnabled}
                                        onChange={(e) => {
                                            setSynonymVietnameseEnabled(e.target.checked);
                                            localStorage.setItem('synonym_vietnamese_enabled', e.target.checked);
                                        }}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-650 peer-checked:bg-blue-600"></div>
                                </label>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-700 pt-3">
                                <span className="text-sm font-bold text-gray-600 dark:text-gray-300">{t('studyModes.playVocabAudio', 'Phát âm thanh từ vựng')}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={synonymAudioEnabled}
                                        onChange={(e) => {
                                            setSynonymAudioEnabled(e.target.checked);
                                            localStorage.setItem('synonym_audio_enabled', String(e.target.checked));
                                        }}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-650 peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                        </div>

                        {/* Close button */}
                        <button
                            onClick={() => setShowSettings(false)}
                            className="w-full py-3 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-sky-700 text-white font-black uppercase tracking-wider rounded-2xl transition-all text-xs cursor-pointer"
                        >
                            Xong
                        </button>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default SynonymQuizScreen;
