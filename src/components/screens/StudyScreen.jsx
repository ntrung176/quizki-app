import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Check, X, BookOpen, RotateCcw, Zap, ChevronRight, Settings, Maximize2, Minimize2 } from 'lucide-react'
import { speakJapanese, preloadAudio } from '../../utils/audio';
import { playCorrectSound, playIncorrectSound } from '../../utils/soundEffects';
import { launchFanfare } from '../../utils/celebrations';
import { getAuth } from 'firebase/auth';
import { saveStudyProgress, resetStudyProgress } from '../../utils/studyProgressService';
import FuriganaText from '../ui/FuriganaText';
import { shuffleArray } from '../../utils/textProcessing';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { useLanguage } from '../../context/LanguageContext';
import { normalize, toHiragana, extractReadings } from '../../utils/ankiDiff';
import UnifiedStudyCompleteModal from '../review/UnifiedStudyCompleteModal';
import { safeSetLocalStorage } from '../../utils/storageCleanup';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const checkJapaneseAnswer = (userInput, cardOrFront, pos) => {
    if (!userInput || !userInput.trim()) return false;
    const card = typeof cardOrFront === 'object' && cardOrFront !== null ? cardOrFront : { front: cardOrFront, pos };
    const rawFront = card.front || card.vocabulary || card.word || '';
    const actualPos = pos || card.pos;

    const kanjiPart = rawFront.split('（')[0].split('(')[0].trim();
    const kanaPartMatch = rawFront.match(/（([^）]+)）/) || rawFront.match(/\(([^)]+)\)/);
    const kanaPart = kanaPartMatch ? kanaPartMatch[1].trim() : '';

    const readings = extractReadings(card);
    const normalizedReadings = readings.map(r => toHiragana(normalize(r))).filter(Boolean);

    const normalizedKanji = toHiragana(normalize(kanjiPart));
    const normalizedKana = toHiragana(normalize(kanaPart));
    const normalizedFull = toHiragana(normalize(rawFront));
    const normalizedInput = toHiragana(normalize(userInput));

    let isCorrect = normalizedInput === normalizedKanji || 
                    (kanaPart && normalizedInput === normalizedKana) || 
                    normalizedInput === normalizedFull ||
                    normalizedReadings.includes(normalizedInput);

    if (!isCorrect && actualPos === 'adj_na') {
        const buildAdjNa = (val) => {
            if (!val) return [];
            if (val.endsWith('な')) {
                return [val, val.slice(0, -1)];
            } else {
                return [val, val + 'な'];
            }
        };
        const accepted = new Set([
            ...buildAdjNa(normalizedKanji),
            ...(kanaPart ? buildAdjNa(normalizedKana) : []),
            ...buildAdjNa(normalizedFull),
            ...normalizedReadings.flatMap(r => buildAdjNa(r))
        ]);
        isCorrect = accepted.has(normalizedInput);
    }
    return isCorrect;
};

// Helper to format card with its authoritative reading so Furigana aligns accurately
const formatCardForOption = (c) => {
    if (!c) return '';
    const rawFront = (c.front || c.vocabulary || c.word || '').split('（')[0].split('(')[0].split('[')[0].trim();
    const reading = (c.reading || c.kana || c.reading_hiragana || '').trim();
    if (rawFront && reading && reading !== rawFront) {
        return `${rawFront}（${reading}）`;
    }
    return c.frontWithFurigana || c.front || '';
};

// Build 4 MC options: 1 correct + 3 distractors
// ƯU TIÊN: Gom từ vựng từ sổ tay hiện tại trước (currentSetCards), nếu không đủ mới lấy từ sổ tay khác (allCards)
const buildOptions = (correctCard, currentSetCards = [], allCards = []) => {
    if (!correctCard) return [];
    const targetLang = correctCard.targetLanguage || 'ja';
    const correct = formatCardForOption(correctCard);
    const normalizedCorrect = normalize(correct);
    const normalizedCorrectFront = normalize(correctCard.front || '');
    const normalizedCorrectBack = normalize(correctCard.back || '');

    const isValidDistractor = (c) => {
        if (!c || c.id === correctCard.id) return false;
        if ((c.targetLanguage || 'ja') !== targetLang) return false;
        const optText = formatCardForOption(c);
        if (!optText || !optText.trim()) return false;
        if (normalize(optText) === normalizedCorrect) return false;
        if (c.front && normalize(c.front) === normalizedCorrectFront) return false;
        // Tránh chọn các từ có nghĩa tiếng Việt giống hệt đáp án đúng
        if (c.back && normalizedCorrectBack && normalize(c.back) === normalizedCorrectBack) return false;
        return true;
    };

    const distractorOptions = [];
    const seenTexts = new Set([normalizedCorrect]);

    const tryAddCard = (c) => {
        const text = formatCardForOption(c);
        const norm = normalize(text);
        if (!norm || seenTexts.has(norm)) return false;
        seenTexts.add(norm);
        distractorOptions.push(text);
        return true;
    };

    // 1. Ưu tiên 1: Lấy từ các thẻ trong sổ tay hiện đang học (currentSetCards)
    const validCurrentSet = (currentSetCards || []).filter(isValidDistractor);
    const samePosInSet = correctCard.pos
        ? validCurrentSet.filter(c => c.pos === correctCard.pos)
        : [];
    const diffPosInSet = correctCard.pos
        ? validCurrentSet.filter(c => c.pos !== correctCard.pos)
        : validCurrentSet;

    const setCandidates = [
        ...shuffleArray(samePosInSet),
        ...shuffleArray(diffPosInSet)
    ];

    for (const c of setCandidates) {
        tryAddCard(c);
        if (distractorOptions.length >= 3) break;
    }

    // 2. Ưu tiên 2: Nếu sổ tay hiện tại không đủ 3 lựa chọn sai, gom thêm từ allCards (sổ tay khác)
    if (distractorOptions.length < 3 && allCards && allCards.length > 0) {
        const currentSetIds = new Set((currentSetCards || []).map(c => c.id));
        const validGlobal = allCards.filter(c => isValidDistractor(c) && !currentSetIds.has(c.id));

        const samePosGlobal = correctCard.pos
            ? validGlobal.filter(c => c.pos === correctCard.pos)
            : [];
        const diffPosGlobal = correctCard.pos
            ? validGlobal.filter(c => c.pos !== correctCard.pos)
            : validGlobal;

        const globalCandidates = [
            ...shuffleArray(samePosGlobal),
            ...shuffleArray(diffPosGlobal)
        ];

        for (const c of globalCandidates) {
            tryAddCard(c);
            if (distractorOptions.length >= 3) break;
        }
    }

    // 3. Fallback nếu vẫn không đủ 3 lựa chọn sai
    while (distractorOptions.length < 3) {
        distractorOptions.push(`(option ${distractorOptions.length + 1})`);
    }

    return shuffleArray([correct, ...distractorOptions]);
};

// ─── Phase: Multiple Choice ────────────────────────────────────────────────

const MCPhase = ({ card, currentSetCards, allCards, onCorrect, onWrong, onSaveCardAudio, furiganaEnabled, audioEnabled }) => {
    if (!card) return null;
    const { t, language } = useLanguage();
    const [options] = useState(() => buildOptions(card, currentSetCards, allCards));
    const [selected, setSelected] = useState(null);
    const [answered, setAnswered] = useState(false);
    const correct = formatCardForOption(card);

    useEffect(() => {
        if (card) preloadAudio(card).catch(() => {});
    }, [card]);

    const handleSelect = (opt) => {
        if (answered) return;
        setSelected(opt);
        setAnswered(true);
        const isCorrect = normalize(opt) === normalize(correct);
        if (isCorrect) {
            playCorrectSound();
            if (audioEnabled) {
                setTimeout(() => {
                    speakJapanese(card, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null);
                }, 500);
            }
            setTimeout(() => onCorrect(), 1200);
        } else {
            playIncorrectSound();
            if (audioEnabled) {
                setTimeout(() => {
                    speakJapanese(card, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null);
                }, 500);
            }
        }
    };
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.repeat) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            if (!answered) {
                const key = parseInt(e.key);
                if (key >= 1 && key <= 4 && options[key - 1]) {
                    e.preventDefault();
                    handleSelect(options[key - 1]);
                }
            } else if (normalize(selected) !== normalize(correct)) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    onWrong();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [answered, options, selected, correct, onWrong]);

    const promptLen = (card.back || '').length;
    let promptSize = 'text-2xl sm:text-3xl md:text-4xl font-bold';
    if (promptLen > 70) promptSize = 'text-base sm:text-lg md:text-xl font-semibold';
    else if (promptLen > 35) promptSize = 'text-xl sm:text-2xl md:text-3xl font-bold';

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
        <div className="space-y-4 sm:space-y-5 animate-fade-in">
            {/* Prompt: show Vietnamese meaning */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-7 md:p-8 text-center border border-slate-200 dark:border-slate-800 shadow-md min-h-[130px] sm:min-h-[160px] flex flex-col items-center justify-center">
                <p className="text-xs sm:text-sm font-bold text-blue-500 uppercase tracking-widest mb-2.5">{t('studyModes.meaningLabel')}</p>
                <p className={`text-gray-800 dark:text-white break-words ${promptSize}`}>{card.back}</p>
            </div>

            {/* Options - 2x2 Grid: 1 2 on top, 3 4 on bottom */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {options.map((opt, i) => {
                    const isCorrectOpt = normalize(opt) === normalize(correct);
                    const isSelected = selected === opt;
                    let cls = `w-full text-left ${optPadding} rounded-2xl border-2 border-b-4 font-bold transition-all flex items-center gap-3.5 shadow-xs `;
                    if (!answered) {
                        cls += 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 text-slate-800 dark:text-slate-100 cursor-pointer active:translate-y-0.5 active:border-b-2';
                    } else if (isCorrectOpt) {
                        cls += 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-300 cursor-default shadow-xs';
                    } else if (isSelected && !isCorrectOpt) {
                        cls += 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-300 cursor-default shadow-xs';
                    } else {
                        cls += 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60 cursor-default';
                    }
                    return (
                        <div key={i} onClick={() => { if (!answered) handleSelect(opt); }} className={cls}>
                            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-black flex items-center justify-center flex-shrink-0 text-slate-500 dark:text-slate-400 select-none border border-slate-200/60 dark:border-slate-700">
                                {i + 1}
                            </span>
                            <span className={`font-japanese break-words flex-1 leading-snug ${optTextSize}`}>
                                <FuriganaText text={opt} forceHide={!furiganaEnabled} />
                            </span>
                            {answered && isCorrectOpt && <Check className="ml-2 w-5 h-5 text-emerald-500 flex-shrink-0 stroke-[3]" />}
                            {answered && isSelected && !isCorrectOpt && <X className="ml-2 w-5 h-5 text-rose-500 flex-shrink-0 stroke-[3]" />}
                        </div>
                    );
                })}
            </div>
            {!answered && (
                <p className="text-center text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 mt-1 opacity-70">
                    {t('studyModes.press14ToSelect')}
                </p>
            )}
            {answered && normalize(selected) !== normalize(correct) && (
                <p className="text-center text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 mt-1 opacity-70">
                    {t('studyModes.pressEnterToContinue')}
                </p>
            )}

            {/* Wrong answer: Single row compact status bar with correct answer and Continue button */}
            {answered && normalize(selected) !== normalize(correct) && (
                <div className="w-full py-2.5 px-3 sm:px-4 rounded-xl sm:rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 shadow-sm animate-fade-in bg-rose-50/90 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 mt-2">
                    <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center shrink-0">
                            <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 stroke-[2.5]" />
                        </div>
                        <span className="font-extrabold text-xs sm:text-sm text-rose-700 dark:text-rose-300 whitespace-nowrap">{t('studyModes.notQuiteRight')}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                        {selected && (
                            <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.selected')}</span>
                                <span className="font-bold font-japanese px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/25 max-w-[180px] sm:max-w-none truncate" title={selected}>
                                    {selected}
                                </span>
                                <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.correctAnswer')}</span>
                            <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs" title={correct}>
                                <FuriganaText text={correct} knownReading={card.reading} forceHide={!furiganaEnabled} compact={true} />
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={() => onWrong()}
                        className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-sky-700 text-white font-black text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer select-none"
                    >
                        <span>{t('studyModes.continue')}</span>
                        <span className="hidden sm:inline opacity-75 font-normal text-[10px]">(Enter)</span>
                        <span className="text-xs">→</span>
                    </button>
                </div>
            )}
        </div>
    );
};

// ─── Phase: Written (type the answer) ────────────────────────────────────────

const WrittenPhase = ({ card, onCorrect, onWrong, onSaveCardAudio, furiganaEnabled, audioEnabled }) => {
    if (!card) return null;
    const { isEnglishMode } = useTargetLanguage();
    const { t, language } = useLanguage();
    const [input, setInput] = useState('');
    const [feedback, setFeedback] = useState(null); // null | 'correct' | 'incorrect'
    const [needsRetype, setNeedsRetype] = useState(false);
    const [lastWrongInput, setLastWrongInput] = useState('');
    const [wrongAttemptCount, setWrongAttemptCount] = useState(0);
    const inputRef = useRef(null);
    const isComposingRef = useRef(false);
    const correct = formatCardForOption(card);

    useEffect(() => {
        setTimeout(() => inputRef.current?.focus(), 100);
        if (card) preloadAudio(card).catch(() => {});
    }, [card]);

    const check = () => {
        const trimmed = input.trim();
        if (!trimmed) return;
        const isCorrect = checkJapaneseAnswer(trimmed, card, card.pos);
        if (isCorrect) {
            setFeedback('correct');
            playCorrectSound();
            if (audioEnabled) {
                setTimeout(() => {
                    speakJapanese(card, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null);
                }, 500);
            }
            setTimeout(() => onCorrect(), 1200);
        } else {
            setFeedback('incorrect');
            setNeedsRetype(true);
            setLastWrongInput(trimmed);
            setWrongAttemptCount(1);
            setInput('');
            playIncorrectSound();
            if (audioEnabled) {
                setTimeout(() => {
                    speakJapanese(card, null, onSaveCardAudio ? (b64, vid) => onSaveCardAudio(card.id, b64, vid) : null);
                }, 500);
            }
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    };

    const handleRetypeCheck = () => {
        const trimmed = input.trim();
        if (!trimmed) return;
        const isCorrect = checkJapaneseAnswer(trimmed, card, card.pos);
        if (isCorrect) {
            playCorrectSound();
            setNeedsRetype(false);
            setFeedback(null);
            setInput('');
            setLastWrongInput('');
            setWrongAttemptCount(0);
            onWrong();
        } else {
            setLastWrongInput(trimmed);
            setWrongAttemptCount(c => c + 1);
            setInput('');
            playIncorrectSound();
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    };

    const promptLen = (card.back || '').length;
    let promptSize = 'text-2xl sm:text-3xl md:text-4xl font-bold';
    if (promptLen > 70) promptSize = 'text-base sm:text-lg md:text-xl font-semibold';
    else if (promptLen > 35) promptSize = 'text-xl sm:text-2xl md:text-3xl font-bold';

    return (
        <div className="space-y-3.5 sm:space-y-4 animate-fade-in">
            {/* Prompt */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-7 md:p-8 text-center border border-slate-200 dark:border-slate-800 shadow-md min-h-[120px] sm:min-h-[150px] flex flex-col items-center justify-center">
                <p className="text-xs sm:text-sm font-bold text-sky-500 uppercase tracking-widest mb-2">{isEnglishMode ? (language === 'vi' ? 'Nhập từ tiếng Anh' : 'Type English word') : (language === 'vi' ? 'Nhập từ tiếng Nhật' : 'Type Japanese word')}</p>
                <p className={`text-gray-800 dark:text-white break-words ${promptSize}`}>{card.back}</p>
                {card.sinoVietnamese && (
                    <p className="text-xs sm:text-sm text-amber-600 dark:text-amber-400 mt-2 font-medium">{language === 'vi' ? 'Hán Việt: ' : 'Sino-Vietnamese: '}{card.sinoVietnamese}</p>
                )}
            </div>

            {/* Wrong Answer Banner — placed ABOVE input so mobile keyboard never covers the correct answer */}
            {needsRetype && (
                <div
                    key={`wrong-${wrongAttemptCount}`}
                    className="w-full py-3 px-3.5 sm:px-4 rounded-2xl border-2 shadow-sm animate-fade-in bg-rose-50/95 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700/70 text-rose-800 dark:text-rose-200 space-y-2"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 shrink-0">
                            <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                                <X className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                            <span className="font-black text-xs sm:text-sm text-rose-700 dark:text-rose-300 whitespace-nowrap">
                                {t('studyModes.notQuiteRight')}
                                {wrongAttemptCount > 1 ? ` (${language === 'vi' ? `lần ${wrongAttemptCount}` : `try #${wrongAttemptCount}`})` : ''}
                            </span>
                        </div>
                        <span className="text-[11px] sm:text-xs font-semibold text-rose-600/90 dark:text-rose-300/90">
                            {language === 'vi' ? '✏️ Gõ lại đáp án đúng bên dưới rồi bấm Kiểm tra' : '✏️ Retype the answer below and tap Check'}
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 text-xs sm:text-sm">
                        {lastWrongInput && (
                            <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                <span className="text-rose-700/80 dark:text-rose-300/80 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.youTyped')}</span>
                                <span className="font-bold font-japanese px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through border border-rose-500/30 max-w-[180px] sm:max-w-none truncate" title={lastWrongInput}>
                                    {lastWrongInput}
                                </span>
                                <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-slate-500 dark:text-slate-400 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.correctAnswer')}</span>
                            <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/35 text-xs sm:text-sm shadow-xs" title={correct}>
                                <FuriganaText text={correct} knownReading={card.reading} forceHide={!furiganaEnabled} compact={true} />
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Input */}
            <input
                ref={inputRef}
                type="text"
                enterKeyHint="done"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                value={input}
                onChange={e => setInput(e.target.value)}
                onCompositionStart={() => { isComposingRef.current = true; }}
                onCompositionEnd={() => { isComposingRef.current = false; }}
                onKeyDown={e => {
                    if (e.key === 'Enter') {
                        if (e.nativeEvent?.isComposing || e.isComposing || isComposingRef.current || e.keyCode === 229) return;
                        e.preventDefault();
                        if (needsRetype) {
                            handleRetypeCheck();
                        } else if (!feedback) {
                            check();
                        }
                    }
                }}
                disabled={feedback === 'correct'}
                placeholder={needsRetype ? t('studyModes.retypeToContinue') : t('studyModes.typeTargetWord')}
                className={`w-full px-5 sm:px-6 py-3.5 sm:py-4 text-[16px] sm:text-xl font-japanese font-bold rounded-2xl border-2 outline-none transition-all shadow-sm focus:ring-4 focus:ring-sky-500/15
                    ${feedback === 'correct' ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                        : needsRetype ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-100 focus:border-rose-500'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-sky-500'}`}
            />

            {/* Primary Check button — visible BOTH on initial attempt AND during retype so user always knows what to tap */}
            {feedback !== 'correct' && (
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={needsRetype ? handleRetypeCheck : check}
                            disabled={!input.trim()}
                            className={`flex-1 py-3.5 sm:py-4 text-sm sm:text-base border-b-4 text-white font-black uppercase tracking-wider rounded-2xl transition-all active:translate-y-0.5 active:border-b-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer select-none flex items-center justify-center gap-2 ${
                                needsRetype
                                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 shadow-sm'
                                    : 'bg-sky-500 hover:bg-sky-400 border-sky-700 shadow-sm'
                            }`}
                        >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>{t('studyModes.check')}</span>
                        </button>
                        {needsRetype && (
                            <button
                                type="button"
                                onClick={() => onWrong()}
                                className="px-4 py-3.5 sm:py-4 text-xs sm:text-sm bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-2 border-b-4 border-slate-200 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 font-black uppercase tracking-wider rounded-2xl transition-all cursor-pointer select-none shrink-0 flex items-center gap-1"
                                title={language === 'vi' ? 'Bỏ qua và ôn lại từ này sau' : 'Skip and review this word later'}
                            >
                                <span>{language === 'vi' ? 'Bỏ qua' : 'Skip'}</span>
                                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                            </button>
                        )}
                    </div>
                    <p className="hidden sm:block text-center text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 opacity-70">
                        {t('studyModes.pressEnterToCheck')}
                    </p>
                </div>
            )}

            {feedback === 'correct' && (
                <div className="w-full py-2.5 px-3 sm:px-4 rounded-xl sm:rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 shadow-sm animate-fade-in bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200">
                    <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                        </div>
                        <span className="font-extrabold text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 whitespace-nowrap">{t('studyModes.correctExclamation')}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1 text-xs sm:text-sm">
                        {input && (
                            <div className="flex items-center gap-1.5 shrink-0 max-w-full">
                                <span className="text-emerald-700/80 dark:text-emerald-300/80 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.youTyped')}</span>
                                <span className="font-bold font-japanese px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/20 max-w-[180px] sm:max-w-none truncate" title={input}>
                                    {input}
                                </span>
                                <span className="text-slate-400 dark:text-slate-500 shrink-0 font-bold text-xs mx-0.5">→</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span className="text-emerald-700/80 dark:text-emerald-300/80 font-medium text-[11px] sm:text-xs shrink-0">{t('studyModes.correctAnswer')}</span>
                            <span className="inline-flex items-center font-bold font-japanese px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 text-xs sm:text-sm shadow-xs" title={correct}>
                                <FuriganaText text={correct} knownReading={card.reading} forceHide={!furiganaEnabled} compact={true} />
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── Batch Complete Screen ──────────────────────────────────────────────────
const BatchComplete = ({ batchNum, totalBatches, wordCount, onNext }) => {
    const { t } = useLanguage();
    return (
    <div className="flex flex-col items-center justify-center text-center space-y-6 py-10 animate-fade-in">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/50">
            <Check className="w-10 h-10 text-white stroke-[3px]" />
        </div>
        <div>
            <h2 className="text-2xl font-black text-gray-800 dark:text-white mb-2">{t('studyModes.batchCompleted', { current: batchNum, total: totalBatches })}</h2>
            <p className="text-gray-500 dark:text-gray-400 text-base">
                {t('studyModes.batchCompletedSub', { count: wordCount })}
            </p>
        </div>
        <button
            onClick={onNext}
            className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black uppercase tracking-wider rounded-2xl transition-all cursor-pointer select-none"
        >
            {batchNum < totalBatches ? t('studyModes.nextBatch') : t('studyModes.viewResults')}
        </button>
    </div>
    );
};

// ─── Session Complete ──────────────────────────────────────────────────────
const SessionComplete = ({ totalCards, onBack, onRestart }) => {
    const { t, language } = useLanguage();
    useEffect(() => {
        launchFanfare();
        const timer = setTimeout(() => {
            onBack();
        }, 3000);
        return () => clearTimeout(timer);
    }, [onBack]);
    return (
        <div className="flex flex-col items-center justify-center text-center space-y-6 py-8 animate-fade-in">
            <div className="text-6xl mb-2">🎉</div>
            <div>
                <h2 className="text-3xl font-black text-gray-800 dark:text-white mb-2">{t('studyModes.excellent')}</h2>
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                    {language === 'vi' ? <>Bạn đã thuần thục <span className="font-black text-emerald-600 dark:text-emerald-400">{totalCards}</span> từ vựng</> : <>You mastered all <span className="font-black text-emerald-600 dark:text-emerald-400">{totalCards}</span> vocabulary cards</>}
                </p>
            </div>
            <div className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-md">
                <div className="flex items-center justify-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-lg">
                    <Zap className="w-5 h-5" />
                    <span>{t('studyModes.masteredPercent')}</span>
                </div>
            </div>
            <div className="flex gap-3 w-full max-w-xs">
                <button onClick={onRestart} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl border-b-4 border-slate-300 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-1 cursor-pointer select-none">
                    <RotateCcw className="w-4 h-4" /> {t('studyModes.studyAgain')}
                </button>
                <button onClick={onBack} className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-2xl border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 uppercase tracking-wider text-xs transition-all flex items-center justify-center gap-1 cursor-pointer select-none">
                    Xong <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

// ─── Main StudyScreen ──────────────────────────────────────────────────────
const StudyScreen = ({ studySessionData, setStudySessionData, allCards, onUpdateCard, onSaveCardAudio, onCompleteStudy, onBack, awardXP }) => {
    const { isEnglishMode } = useTargetLanguage();
    const { t, language } = useLanguage();
    const originalCards = useMemo(() => studySessionData?.cards || [], [studySessionData]);
    const [furiganaEnabled, setFuriganaEnabled] = useState(() => localStorage.getItem('study_furigana_enabled') !== 'false');
    const [audioEnabled, setAudioEnabled] = useState(() => localStorage.getItem('study_audio_enabled') !== 'false');
    const [showSettings, setShowSettings] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const toggleFullscreen = useCallback(() => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
            setIsFullscreen(true);
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
            setIsFullscreen(false);
        }
    }, []);

    useEffect(() => {
        const handleFSChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFSChange);
        return () => document.removeEventListener('fullscreenchange', handleFSChange);
    }, []);

    const [batches, setBatches] = useState([]);
    const [currentBatchIndex, setCurrentBatchIndex] = useState(0);
    const [currentBatch, setCurrentBatch] = useState([]);

    // Sub-phases: 'mc', 'written', 'batchComplete'
    const [batchPhase, setBatchPhase] = useState('mc');

    // MC queue for current batch
    const [mcQueue, setMcQueue] = useState([]);
    const [mcIdx, setMcIdx] = useState(0);
    const [mcWrong, setMcWrong] = useState([]);

    // Written queue for current batch (including wrong ones)
    const [writtenQueue, setWrittenQueue] = useState([]);
    const [writtenIdx, setWrittenIdx] = useState(0);
    const [writtenWrong, setWrittenWrong] = useState([]);

    const [done, setDone] = useState(false);
    const sessionWrongCardIdsRef = useRef(new Set());
    const initialMasteryRef = useRef(new Map());

    // Track the initial masteryState of each card when this session starts
    useEffect(() => {
        if (originalCards.length > 0 && initialMasteryRef.current.size === 0) {
            originalCards.forEach(c => {
                initialMasteryRef.current.set(c.id, c.masteryState || 'not_learned');
            });
        }
    }, [originalCards]);

    // Auto-recovery if page refreshed or studySessionData in memory was lost
    useEffect(() => {
        if ((!originalCards || originalCards.length === 0) && allCards && allCards.length > 0) {
            try {
                const saved = sessionStorage.getItem('quizki_active_study_session');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed?.setId) {
                        const cardMap = new Map(allCards.map(c => [c.id, c]));
                        let restoredCards = [];
                        if (parsed.cardIds && Array.isArray(parsed.cardIds)) {
                            restoredCards = parsed.cardIds.map(id => cardMap.get(id)).filter(Boolean);
                        }
                        if (restoredCards.length === 0 && parsed.setId) {
                            restoredCards = allCards.filter(c => c.folderId === parsed.setId || c.deckId === parsed.setId);
                        }
                        if (restoredCards.length > 0 && setStudySessionData) {
                            setStudySessionData({
                                mode: 'learn',
                                cards: restoredCards,
                                setId: parsed.setId,
                                isCustomSubset: Boolean(parsed.isCustomSubset),
                                customType: parsed.customType || null
                            });
                        }
                    }
                }
            } catch (_) {}
        }
    }, [originalCards, allCards, setStudySessionData]);

    const getSavedProgress = useCallback(() => {
        if (!studySessionData?.setId) return null;
        // Never use or restore full set progress for a custom subset (e.g. studying 3 'Đang học' words)
        if (studySessionData?.isCustomSubset) return null;
        try {
            const key = `study_progress_${studySessionData.setId}_study`;
            const saved = localStorage.getItem(key);
            if (saved) {
                const data = JSON.parse(saved);
                if (data && (data.batches || data.cardIds)) {
                    // Validate that saved progress belongs to current cards!
                    if (Array.isArray(data.cardIds) && originalCards.length > 0) {
                        const originalIds = new Set(originalCards.map(c => c.id));
                        const matchedCount = data.cardIds.filter(id => originalIds.has(id)).length;
                        // If cardIds don't match originalCards, discard corrupted/stale progress!
                        if (matchedCount < originalCards.length * 0.7 || data.cardIds.length !== originalCards.length) {
                            console.warn('[StudyScreen] Discarding mismatched saved progress for set:', studySessionData.setId);
                            localStorage.removeItem(key);
                            return null;
                        }
                    }
                    return data;
                }
            }
        } catch (e) { /* ignore */ }
        return null;
    }, [studySessionData?.setId, studySessionData?.isCustomSubset, originalCards]);

    // Initialize/Restart batches
    const initializeBatches = useCallback(() => {
        if (!originalCards.length) return;

        const saved = getSavedProgress();
        if (saved) {
            const cardMap = new Map(originalCards.map(c => [c.id, c]));

            const restoreCards = (savedList) => {
                if (!savedList) return [];
                return savedList.map(item => {
                    if (typeof item === 'string') return cardMap.get(item);
                    if (item && item.id) return cardMap.get(item.id) || item;
                    return null;
                }).filter(Boolean);
            };

            const restoreBatches = (savedBatches) => {
                if (!savedBatches) return [];
                return savedBatches
                    .map(batch => restoreCards(batch))
                    .filter(b => b && b.length > 0); // MUST filter empty batches!
            };

            let restoredBatches = restoreBatches(saved.batches);
            const trackedCardIds = new Set();
            restoredBatches.forEach(batch => batch.forEach(c => trackedCardIds.add(c.id)));

            const brandNewCards = originalCards.filter(c => !trackedCardIds.has(c.id));
            if (brandNewCards.length > 0) {
                const shuffledNew = shuffleArray([...brandNewCards]);
                for (let i = 0; i < shuffledNew.length; i += 5) {
                    restoredBatches.push(shuffledNew.slice(i, i + 5));
                }
            }

            // Fallback if all batches ended up empty
            if (restoredBatches.length === 0) {
                const shuffled = shuffleArray([...originalCards]);
                for (let i = 0; i < shuffled.length; i += 5) {
                    restoredBatches.push(shuffled.slice(i, i + 5));
                }
            }

            setBatches(restoredBatches);

            // If saved progress had done: true, reset to beginning so user can study instead of seeing congratulations screen immediately
            if (saved.done && brandNewCards.length === 0) {
                setCurrentBatchIndex(0);
                const firstBatch = restoredBatches[0] || [];
                setCurrentBatch(firstBatch);
                setBatchPhase('mc');
                setMcQueue(shuffleArray([...firstBatch]));
                setMcIdx(0);
                setMcWrong([]);
                setWrittenQueue([]);
                setWrittenIdx(0);
                setWrittenWrong([]);
                setDone(false);
                return;
            }

            if (Array.isArray(saved.sessionWrongCardIds)) {
                sessionWrongCardIdsRef.current = new Set(saved.sessionWrongCardIds);
            }

            const savedBatchIdx = Math.max(0, Math.min(saved.currentBatchIndex || 0, restoredBatches.length - 1));
            setCurrentBatchIndex(savedBatchIdx);

            let curBatch = restoreCards(saved.currentBatch);
            if (!curBatch || curBatch.length === 0) {
                curBatch = restoredBatches[savedBatchIdx] || [];
            }
            setCurrentBatch(curBatch);

            const phase = saved.batchPhase || 'mc';
            setBatchPhase(phase);

            if (phase === 'mc') {
                let q = restoreCards(saved.mcQueue);
                if (!q || q.length === 0) {
                    q = shuffleArray([...curBatch]);
                }
                setMcQueue(q);
                setMcIdx(Math.max(0, Math.min(saved.mcIdx || 0, q.length - 1)));
                setMcWrong(restoreCards(saved.mcWrong));
                setWrittenQueue([]);
                setWrittenIdx(0);
                setWrittenWrong([]);
            } else if (phase === 'written') {
                setMcQueue([]);
                setMcIdx(0);
                setMcWrong([]);
                let wq = restoreCards(saved.writtenQueue);
                if (!wq || wq.length === 0) {
                    wq = shuffleArray([...curBatch]);
                }
                setWrittenQueue(wq);
                setWrittenIdx(Math.max(0, Math.min(saved.writtenIdx || 0, wq.length - 1)));
                setWrittenWrong(restoreCards(saved.writtenWrong));
            } else {
                setMcQueue([]);
                setWrittenQueue([]);
            }
            setDone(false);
            return;
        }

        const shuffled = shuffleArray([...originalCards]);
        const b = [];
        for (let i = 0; i < shuffled.length; i += 5) {
            b.push(shuffled.slice(i, i + 5));
        }
        setBatches(b);
        setCurrentBatchIndex(0);
        setDone(false);
        if (b.length > 0) {
            setCurrentBatch(b[0]);
            setBatchPhase('mc');
            setMcQueue(shuffleArray([...b[0]]));
            setMcIdx(0);
            setMcWrong([]);
            setWrittenQueue([]);
            setWrittenIdx(0);
            setWrittenWrong([]);
        }
    }, [originalCards, getSavedProgress]);

    useEffect(() => {
        if (originalCards.length > 0 && batches.length === 0) {
            initializeBatches();
        }
    }, [originalCards, batches.length, initializeBatches]);

    // Safety auto-recovery: If currentCard or queue is empty while in active phase, re-populate immediately
    useEffect(() => {
        if (!done && batches.length > 0) {
            if (batchPhase === 'mc' && mcQueue.length === 0) {
                const targetBatch = batches[currentBatchIndex] || batches[0];
                if (targetBatch && targetBatch.length > 0) {
                    setCurrentBatch(targetBatch);
                    setMcQueue(shuffleArray([...targetBatch]));
                    setMcIdx(0);
                }
            } else if (batchPhase === 'written' && writtenQueue.length === 0) {
                const targetBatch = batches[currentBatchIndex] || batches[0];
                if (targetBatch && targetBatch.length > 0) {
                    setCurrentBatch(targetBatch);
                    setWrittenQueue(shuffleArray([...targetBatch]));
                    setWrittenIdx(0);
                }
            }
        }
    }, [done, batches, batchPhase, mcQueue.length, writtenQueue.length, currentBatchIndex]);

    // Save progress to localStorage whenever state changes (NEVER overwrite when studying custom subset)
    useEffect(() => {
        if (!studySessionData?.setId || studySessionData?.isCustomSubset || batches.length === 0 || done) return;
        const progressData = {
            cardIds: originalCards.map(c => c.id),
            batches: (batches || []).map(batch => (batch || []).map(c => c?.id).filter(Boolean)).filter(b => b.length > 0),
            currentBatchIndex,
            currentBatch: (currentBatch || []).map(c => c?.id).filter(Boolean),
            batchPhase,
            mcQueue: (mcQueue || []).map(c => c?.id).filter(Boolean),
            mcIdx,
            mcWrong: (mcWrong || []).map(c => c?.id).filter(Boolean),
            writtenQueue: (writtenQueue || []).map(c => c?.id).filter(Boolean),
            writtenIdx,
            writtenWrong: (writtenWrong || []).map(c => c?.id).filter(Boolean),
            sessionWrongCardIds: Array.from(sessionWrongCardIdsRef.current),
            done: false,
            timestamp: Date.now(),
        };
        const key = `study_progress_${studySessionData.setId}_study`;
        safeSetLocalStorage(key, JSON.stringify(progressData));
        if (studySessionData?.setId) {
            const userId = getAuth().currentUser?.uid;
            saveStudyProgress(userId, studySessionData.setId, 'study', progressData);
        }
    }, [
        studySessionData?.setId,
        studySessionData?.isCustomSubset,
        originalCards,
        batches,
        currentBatchIndex,
        currentBatch,
        batchPhase,
        mcQueue,
        mcIdx,
        mcWrong,
        writtenQueue,
        writtenIdx,
        writtenWrong,
        done
    ]);

    const currentCard = batchPhase === 'mc' ? mcQueue[mcIdx]
        : batchPhase === 'written' ? writtenQueue[writtenIdx]
            : null;

    // Overall Progress Calculation
    const progress = useMemo(() => {
        if (!batches.length) return 0;
        const totalSteps = originalCards.length * 2;

        // Steps from completed batches
        let completedSteps = 0;
        for (let i = 0; i < currentBatchIndex; i++) {
            completedSteps += batches[i].length * 2;
        }

        // Steps in current batch
        if (batchPhase === 'mc') {
            completedSteps += mcIdx;
        } else if (batchPhase === 'written') {
            completedSteps += currentBatch.length;
            completedSteps += Math.min(writtenIdx, currentBatch.length);
        } else if (batchPhase === 'batchComplete') {
            completedSteps += currentBatch.length * 2;
        }

        return Math.min(100, Math.round((completedSteps / totalSteps) * 100));
    }, [batches, currentBatchIndex, batchPhase, mcIdx, writtenIdx, currentBatch.length, originalCards.length]);

    // ── MC handlers ──────────────────────────────────────────────────────────

    const handleMCCorrect = useCallback(() => {
        if (awardXP) awardXP(4, 'vocab_study');
        const cCard = mcQueue[mcIdx];
        if (onUpdateCard && cCard?.id && !sessionWrongCardIdsRef.current.has(cCard.id)) {
            onUpdateCard(cCard.id, true, 'back', 'study_mc');
        }
        const nextIdx = mcIdx + 1;
        if (nextIdx >= mcQueue.length) {
            if (mcWrong.length === 0) {
                setBatchPhase('written');
                setWrittenQueue(shuffleArray([...(currentBatch || [])]));
                setWrittenIdx(0);
                setWrittenWrong([]);
            } else {
                setMcQueue(shuffleArray([...(mcWrong || [])]));
                setMcIdx(0);
                setMcWrong([]);
            }
        } else {
            setMcIdx(nextIdx);
        }
    }, [mcIdx, mcQueue, currentBatch, onUpdateCard, mcWrong, awardXP]);

    const handleMCWrong = useCallback(() => {
        const cCard = mcQueue[mcIdx];
        if (cCard?.id) {
            sessionWrongCardIdsRef.current.add(cCard.id);
            if (onUpdateCard) {
                onUpdateCard(cCard.id, false, 'back', 'study_mc');
            }
        }
        setMcWrong(prev => {
            if (prev.some(c => c?.id === cCard?.id)) return prev;
            return cCard ? [...prev, cCard] : prev;
        });

        const nextIdx = mcIdx + 1;
        if (nextIdx >= mcQueue.length) {
            const updated = [...mcWrong];
            if (cCard?.id && !updated.some(c => c?.id === cCard.id)) {
                updated.push(cCard);
            }
            setMcQueue(shuffleArray(updated));
            setMcIdx(0);
            setMcWrong([]);
        } else {
            setMcIdx(nextIdx);
        }
    }, [mcIdx, mcQueue, mcWrong, onUpdateCard]);

    // ── Written handlers ─────────────────────────────────────────────────────

    const handleWrittenCorrect = useCallback(() => {
        if (awardXP) awardXP(6, 'vocab_study');
        const cCard = writtenQueue[writtenIdx];
        if (onUpdateCard && cCard?.id) {
            const hasMistake = sessionWrongCardIdsRef.current.has(cCard.id);
            if (!hasMistake) {
                // Hoàn thành đúng cả trắc nghiệm và tự luận không sai -> nhảy 2 bậc từ chưa học lên đã nhớ
                onUpdateCard(cCard.id, true, 'back', 'study_written_promote');
            } else {
                // Có 1 trong 2 bị sai -> ở mức đang học
                onUpdateCard(cCard.id, true, 'back', 'study_written');
            }
        }
        const nextIdx = writtenIdx + 1;
        if (nextIdx >= writtenQueue.length) {
            // Current round of written finished
            if (writtenWrong.length === 0) {
                setBatchPhase('batchComplete');
            } else {
                setWrittenQueue(shuffleArray([...(writtenWrong || [])]));
                setWrittenIdx(0);
                setWrittenWrong([]);
            }
        } else {
            setWrittenIdx(nextIdx);
        }
    }, [writtenIdx, writtenQueue, writtenWrong, onUpdateCard, awardXP]);

    const handleWrittenWrong = useCallback(() => {
        const cCard = writtenQueue[writtenIdx];
        if (cCard?.id) {
            sessionWrongCardIdsRef.current.add(cCard.id);
            if (onUpdateCard) {
                onUpdateCard(cCard.id, false, 'back', 'study_written');
            }
        }
        setWrittenWrong(prev => {
            if (prev.some(c => c?.id === cCard?.id)) return prev;
            return cCard ? [...prev, cCard] : prev;
        });

        const nextIdx = writtenIdx + 1;
        if (nextIdx >= writtenQueue.length) {
            // Include current wrong card if not already added
            const updated = [...writtenWrong];
            if (cCard?.id && !updated.some(c => c?.id === cCard.id)) {
                updated.push(cCard);
            }
            setWrittenQueue(shuffleArray(updated));
            setWrittenIdx(0);
            setWrittenWrong([]);
        } else {
            setWrittenIdx(nextIdx);
        }
    }, [writtenIdx, writtenQueue, writtenWrong, onUpdateCard]);

    const handleNextBatch = useCallback(() => {
        const nextBatchIdx = currentBatchIndex + 1;
        if (nextBatchIdx >= batches.length) {
            setDone(true);
        } else {
            setCurrentBatchIndex(nextBatchIdx);
            const nextBatch = batches[nextBatchIdx] || [];
            setCurrentBatch(nextBatch);
            setBatchPhase('mc');
            setMcQueue(shuffleArray([...(nextBatch || [])]));
            setMcIdx(0);
            setMcWrong([]);
            setWrittenQueue([]);
            setWrittenIdx(0);
            setWrittenWrong([]);
        }
    }, [currentBatchIndex, batches]);

    const handleRestart = useCallback(() => {
        sessionWrongCardIdsRef.current = new Set();
        if (studySessionData?.setId && !studySessionData?.isCustomSubset) {
            const userId = getAuth().currentUser?.uid;
            resetStudyProgress(userId, studySessionData.setId, 'study');
        }
        const shuffled = shuffleArray([...originalCards]);
        const b = [];
        for (let i = 0; i < shuffled.length; i += 5) {
            b.push(shuffled.slice(i, i + 5));
        }
        setBatches(b);
        setCurrentBatchIndex(0);
        setDone(false);
        if (b.length > 0) {
            setCurrentBatch(b[0]);
            setBatchPhase('mc');
            setMcQueue(shuffleArray([...(b[0] || [])]));
            setMcIdx(0);
            setMcWrong([]);
            setWrittenQueue([]);
            setWrittenIdx(0);
            setWrittenWrong([]);
        }
    }, [originalCards, studySessionData?.setId, studySessionData?.isCustomSubset]);

    // Handle Enter key for BatchComplete and SessionComplete screens
    useEffect(() => {
        const handleGlobalKeyDown = (e) => {
            const activeTag = e.target ? e.target.tagName : '';
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || e.target?.isContentEditable) {
                return;
            }
            if (e.key === 'Enter') {
                if (done) {
                    e.preventDefault();
                    if (onCompleteStudy) {
                        onCompleteStudy();
                    } else if (onBack) {
                        onBack();
                    }
                } else if (batchPhase === 'batchComplete') {
                    e.preventDefault();
                    handleNextBatch();
                }
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => {
            window.removeEventListener('keydown', handleGlobalKeyDown);
        };
    }, [done, batchPhase, onCompleteStudy, onBack, handleNextBatch]);

    const hasActiveSession = useMemo(() => {
        try {
            return Boolean(sessionStorage.getItem('quizki_active_study_session'));
        } catch (_) {
            return false;
        }
    }, []);

    if (!originalCards.length) {
        if (hasActiveSession && (!allCards || allCards.length === 0)) {
            return (
                <div className="flex flex-col items-center justify-center h-full gap-4 py-12">
                    <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-500 dark:text-gray-400 font-medium">{t('common.loading', 'Đang tải dữ liệu...')}</p>
                </div>
            );
        }
        return (
            <div className="flex flex-col items-center justify-center h-full gap-4">
                <BookOpen className="w-16 h-16 text-gray-300 dark:text-gray-600" />
                <p className="text-gray-500 dark:text-gray-400 font-medium">{t('studyModes.noCardsToShow')}</p>
                <button onClick={onBack} className="px-6 py-3 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-sky-700 text-white font-black uppercase tracking-wider rounded-2xl text-xs transition-all cursor-pointer">{t('common.back')}</button>
            </div>
        );
    }

    const phaseLabel = batchPhase === 'mc' 
        ? `${language === 'vi' ? '🟦 Trắc nghiệm' : '🟦 Quiz'} (${language === 'vi' ? 'Nhóm' : 'Batch'} ${currentBatchIndex + 1}/${batches.length})` 
        : `${language === 'vi' ? '✏️ Tự luận' : '✏️ Written'} (${language === 'vi' ? 'Nhóm' : 'Batch'} ${currentBatchIndex + 1}/${batches.length})`;

    const phaseDesc = batchPhase === 'mc'
        ? `${mcIdx + 1} / ${mcQueue.length}`
        : `${writtenIdx + 1} / ${writtenQueue.length}`;

    if (done) {
        return (
            <UnifiedStudyCompleteModal
                totalCards={originalCards.length}
                onBack={onBack}
                onComplete={onCompleteStudy || onBack}
                onRestart={handleRestart}
            />
        );
    }

    return (
        <div className={isFullscreen 
            ? "fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto w-screen h-screen" 
            : "relative w-full flex-1 min-h-0 flex flex-col items-center justify-center px-3 sm:px-4 py-2 sm:py-3.5 overflow-y-auto animate-fade-in"
        }>
            <div className="w-full max-w-4xl lg:max-w-5xl mx-auto my-auto flex flex-col justify-center items-center space-y-3 sm:space-y-4">
                {/* Back Button - outside frame */}
                {onBack && (
                    <div className="w-full flex justify-start mb-1">
                        <button
                            onClick={onBack}
                            className="px-3.5 py-2 flex items-center gap-1.5 justify-center rounded-2xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-xs border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 active:translate-y-0.5 active:border-b-2 transition-all font-bold cursor-pointer select-none"
                            title={t('common.back')}
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-xs sm:text-sm font-bold">{t('common.back')}</span>
                        </button>
                    </div>
                )}

                <div className="w-full flex flex-col space-y-4 sm:space-y-5 p-5 sm:p-7 md:p-8 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
                    {/* Progress bar inside the box */}
                    {!done && batchPhase !== 'batchComplete' && (
                        <div className="space-y-2 w-full flex-shrink-0">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-400">
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wide">{phaseLabel}</span>
                                <div className="flex items-center gap-2">
                                    <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full font-mono font-black text-xs">{phaseDesc}</span>
                                    <button
                                        type="button"
                                        onClick={toggleFullscreen}
                                        className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                        title={isFullscreen ? t('common.exitFullscreen') : t('common.fullscreen')}
                                    >
                                        {isFullscreen ? <Minimize2 className="w-4 h-4 text-emerald-500" /> : <Maximize2 className="w-4 h-4" />}
                                    </button>
                                    <button
                                        onClick={() => setShowSettings(true)}
                                        className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                                        title={t('settings.title')}
                                    >
                                        <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                    </button>
                                </div>
                            </div>
                            <div className="h-3.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-300/40 dark:border-slate-700">
                                <div
                                    className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out shadow-xs"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Content */}
                    <div className="w-full">
                        {done ? (
                            <SessionComplete
                                totalCards={originalCards.length}
                                onBack={onCompleteStudy || onBack}
                                onRestart={handleRestart}
                            />
                        ) : batchPhase === 'batchComplete' ? (
                            <BatchComplete
                                batchNum={currentBatchIndex + 1}
                                totalBatches={batches.length}
                                wordCount={currentBatch.length}
                                onNext={handleNextBatch}
                            />
                        ) : batchPhase === 'mc' && currentCard ? (
                            <>
                                <div className="mb-4 flex items-center gap-2">
                                    <span className="text-xs font-bold uppercase tracking-widest text-blue-500 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full">{t('studyModes.batchQuiz', { num: currentBatchIndex + 1 })}</span>
                                </div>
                                <MCPhase
                                    key={(currentCard?.id || 'card') + '-mc-' + mcIdx}
                                    card={currentCard}
                                    currentSetCards={originalCards}
                                    allCards={allCards}
                                    onCorrect={handleMCCorrect}
                                    onWrong={handleMCWrong}
                                    onSaveCardAudio={onSaveCardAudio}
                                    furiganaEnabled={furiganaEnabled}
                                    audioEnabled={audioEnabled}
                                />
                            </>
                        ) : batchPhase === 'written' && currentCard ? (
                            <>
                                <div className="mb-4 flex items-center gap-2">
                                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full">{t('studyModes.batchWritten', { num: currentBatchIndex + 1 })}</span>
                                </div>
                                <WrittenPhase
                                    key={(currentCard?.id || 'card') + '-written-' + writtenIdx + '-b' + currentBatchIndex}
                                    card={currentCard}
                                    onCorrect={handleWrittenCorrect}
                                    onWrong={handleWrittenWrong}
                                    onSaveCardAudio={onSaveCardAudio}
                                    furiganaEnabled={furiganaEnabled}
                                    audioEnabled={audioEnabled}
                                />
                            </>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Settings Modal Popup */}
            {showSettings && createPortal(
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
                    <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-5 border border-gray-200 dark:border-slate-700"
                        onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Settings className="w-5 h-5 text-blue-500" />
                                <h3 className="font-bold text-lg text-gray-800 dark:text-white">{t('studyModes.studySettings')}</h3>
                            </div>
                            <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-all cursor-pointer">
                                <X className="w-5 h-5 text-gray-400" />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-gray-700 dark:text-gray-350">{isEnglishMode ? t('studyModes.showIpa') : t('studyModes.showFurigana')}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={furiganaEnabled}
                                        onChange={(e) => {
                                            setFuriganaEnabled(e.target.checked);
                                            localStorage.setItem('study_furigana_enabled', String(e.target.checked));
                                        }}
                                        className="sr-only peer"
                                    />
                                    <div className="w-9 h-5 bg-gray-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                </label>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 dark:border-slate-700 pt-3">
                                <span className="text-sm font-bold text-gray-700 dark:text-gray-350">{t('studyModes.playVocabAudio')}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={audioEnabled}
                                        onChange={(e) => {
                                            setAudioEnabled(e.target.checked);
                                            localStorage.setItem('study_audio_enabled', String(e.target.checked));
                                        }}
                                        className="sr-only peer"
                                    />
                                    <div className="w-9 h-5 bg-gray-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                        </div>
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

export default StudyScreen;
