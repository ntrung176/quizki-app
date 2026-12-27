import React, { useState, useEffect, useMemo } from 'react';
import {
    ArrowLeft, Volume2, Repeat2, Flame, CheckCircle2, XCircle,
    Sparkles, Headphones, Eye, RotateCw, Award
} from 'lucide-react';
import Flashcard from '../ui/Flashcard';
import FuriganaText, { stripOnlyFuriganaBrackets } from '../ui/FuriganaText';
import { buildSrsQuestOptions } from '../../services/japanLifeService';
import { getCardPreviewIntervals } from '../../utils/srs';
import { playGameAiVoice, stopGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxGoldClink, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const SRS_RATING_BUTTONS = [
    {
        id: 'again',
        label: 'Quên',
        keyHint: '1',
        color: 'bg-rose-500 hover:bg-rose-400 border-rose-700 text-white',
    },
    {
        id: 'hard',
        label: 'Khó',
        keyHint: '2',
        color: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-white',
    },
    {
        id: 'good',
        label: 'Tốt',
        keyHint: '3',
        color: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white',
    },
    {
        id: 'easy',
        label: 'Dễ',
        keyHint: '4',
        color: 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white',
    },
];

/**
 * Formats raw Anki SRS preview minutes into clean Vietnamese duration labels
 * matching QuizKi's main ReviewScreen (e.g., "1 phút", "10 phút", "1 ngày", "3.8 tháng", "1.2 năm")
 */
const formatSrsPreviewMinutes = (minutes) => {
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins <= 0) return '1 phút';
    if (mins < 60) return `${Math.round(mins)} phút`;
    if (mins < 1440) {
        const hrs = Math.round(mins / 60);
        return `${hrs} giờ`;
    }
    const days = Math.round(mins / 1440);
    if (days < 30) return `${days} ngày`;
    if (days < 365) {
        const months = days / 30;
        return `${months >= 10 ? Math.round(months) : months.toFixed(1).replace(/\.0$/, '')} tháng`;
    }
    const years = days / 365;
    return `${years.toFixed(1).replace(/\.0$/, '')} năm`;
};

const DEFAULT_REVIEW_CARD_SETTINGS = {
    showFront: true,
    showBack: true,
    showReading: true,
    showSinoVietnamese: true,
    showExample: true,
    showExampleMeaning: true,
    showExampleOnFront: false,
    showFuriganaOnFront: false,
    showFuriganaOnBack: true,
    showPos: true,
    showImage: true,
    showSynonym: true,
    showNuance: true,
    showPitchAccent: true,
    swapSides: false,
};

const JapanSrsEncounterModal = ({
    queueCards = [],
    allJaCards = [],
    isDueQueue = true,
    soundEnabled = true,
    onRateCardSrs,
    onBack,
    onCompleteShift,
}) => {
    const sessionCards = useMemo(() => queueCards.slice(0, 12), [queueCards]);

    const [index, setIndex] = useState(0);
    // Default to QuizKi's authentic Flashcard Review mode! User can switch to Quiz anytime.
    const [playStyle, setPlayStyle] = useState('flashcard'); // 'flashcard' | 'quiz'
    const [listeningMode, setListeningMode] = useState(false);
    const [quizDirection, setQuizDirection] = useState('jp_to_vi'); // 'jp_to_vi' | 'vi_to_jp'
    const [answered, setAnswered] = useState(false);
    const [wasCorrect, setWasCorrect] = useState(null);
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [isRatingSaving, setIsRatingSaving] = useState(false);

    const [combo, setCombo] = useState(0);
    const [bestCombo, setBestCombo] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [reviewedCount, setReviewedCount] = useState(0);
    const [finished, setFinished] = useState(false);

    const currentCard = sessionCards[index];

    // Load user's real QuizKi Flashcard display preferences from localStorage for 100% consistent look!
    const cardSettings = useMemo(() => {
        try {
            const raw = localStorage.getItem('quizki-card-settings') || localStorage.getItem('quizki_card_settings');
            if (raw) return { ...DEFAULT_REVIEW_CARD_SETTINGS, ...JSON.parse(raw) };
        } catch { /* ignore */ }
        return DEFAULT_REVIEW_CARD_SETTINGS;
    }, []);

    // Normalize card fields cleanly for <Flashcard /> (ensures reading/hiragana & clean display)
    const normalizedCard = useMemo(() => {
        if (!currentCard) return null;
        return {
            ...currentCard,
            reading: currentCard.reading || currentCard.hiragana || '',
            hiragana: currentCard.hiragana || currentCard.reading || '',
            sinoVietnamese: currentCard.sinoVietnamese || currentCard.sinoViet || '',
        };
    }, [currentCard]);

    const options = useMemo(() => {
        if (!currentCard) return [];
        return buildSrsQuestOptions(currentCard, allJaCards, quizDirection);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentCard?.id, index, quizDirection]);

    const formattedPreviewIntervals = useMemo(() => {
        if (!currentCard) return { again: '1 phút', hard: '10 phút', good: '1 ngày', easy: '4 ngày' };
        try {
            const raw = getCardPreviewIntervals(currentCard, currentCard.id) || {};
            return {
                again: formatSrsPreviewMinutes(raw.again),
                hard: formatSrsPreviewMinutes(raw.hard),
                good: formatSrsPreviewMinutes(raw.good),
                easy: formatSrsPreviewMinutes(raw.easy),
            };
        } catch {
            return { again: '1 phút', hard: '10 phút', good: '1 ngày', easy: '4 ngày' };
        }
    }, [currentCard]);

    useEffect(() => {
        if (!finished && currentCard?.front && soundEnabled && (playStyle === 'flashcard' || listeningMode || quizDirection === 'jp_to_vi')) {
            playGameAiVoice(currentCard, 'female');
        }
        return () => { stopGameAiVoice(); };
    }, [index, finished, currentCard, playStyle, listeningMode, quizDirection, soundEnabled]);

    // Keyboard shortcuts matching QuizKi main ReviewScreen (Space = Flip, 1/2/3/4 = Rate)
    useEffect(() => {
        if (finished || !currentCard) return undefined;
        const onKey = (e) => {
            if (e.target?.tagName === 'INPUT' || e.target?.tagName === 'TEXTAREA') return;
            if (e.code === 'Space' && playStyle === 'flashcard') {
                e.preventDefault();
                if (!answered) handleFlashcardReveal();
            } else if (answered) {
                if (e.key === '1') handleCommitSrsRating('again');
                else if (e.key === '2') handleCommitSrsRating('hard');
                else if (e.key === '3') handleCommitSrsRating('good');
                else if (e.key === '4') handleCommitSrsRating('easy');
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    if (sessionCards.length === 0) {
        return (
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 text-center space-y-4">
                <div className="text-5xl">🎴</div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Chưa có thẻ từ vựng tiếng Nhật nào trong Sổ tay!
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Hãy vào <b>🏫 Trường Nhật Ngữ Hikari</b> hoặc các khu phố Osaka bấm <b>"Lưu vào SRS"</b> để thêm từ vựng vào lịch ôn tập nhé!
                </p>
                <button
                    type="button"
                    onClick={onBack}
                    className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-xs font-black cursor-pointer"
                >
                    Quay lại thế giới 3D
                </button>
            </div>
        );
    }

    const handleQuizPick = (opt, idx) => {
        if (answered) return;
        setSelectedIdx(idx);
        setAnswered(true);
        const ok = Boolean(opt.isCorrect);
        setWasCorrect(ok);
        if (ok) {
            const nextCombo = combo + 1;
            setCombo(nextCombo);
            setBestCombo((b) => Math.max(b, nextCombo));
            setCorrectCount((c) => c + 1);
            if (soundEnabled) sfxComboHit(nextCombo);
        } else {
            setCombo(0);
            if (soundEnabled) sfxFailThud();
        }
        if (currentCard?.front && soundEnabled && quizDirection === 'vi_to_jp') {
            playGameAiVoice(currentCard, 'female');
        }
    };

    const handleFlashcardReveal = () => {
        if (answered) return;
        setAnswered(true);
        setWasCorrect(null);
        if (soundEnabled) sfxGoldClink();
    };

    const handleCommitSrsRating = async (rating) => {
        if (!currentCard || isRatingSaving) return;
        setIsRatingSaving(true);
        try {
            let nextCorrect = correctCount;
            let nextBest = bestCombo;
            if (playStyle === 'flashcard') {
                const ok = rating === 'good' || rating === 'easy';
                if (ok) {
                    const nextCombo = combo + 1;
                    setCombo(nextCombo);
                    nextBest = Math.max(bestCombo, nextCombo);
                    setBestCombo(nextBest);
                    nextCorrect = correctCount + 1;
                    setCorrectCount(nextCorrect);
                } else {
                    setCombo(0);
                }
            }

            if (onRateCardSrs) {
                await onRateCardSrs(currentCard.id, rating);
            }

            const nextReviewed = reviewedCount + 1;
            setReviewedCount(nextReviewed);

            if (index + 1 < sessionCards.length) {
                setIndex((i) => i + 1);
                setAnswered(false);
                setWasCorrect(null);
                setSelectedIdx(null);
            } else {
                setFinished(true);
                if (soundEnabled) sfxVictoryFanfare();
                if (onCompleteShift) {
                    onCompleteShift({
                        reviewedCount: nextReviewed,
                        correctCount: nextCorrect,
                        bestCombo: nextBest,
                        earnedYen: 0,
                    });
                }
            }
        } finally {
            setIsRatingSaving(false);
        }
    };

    const recommendedRating = wasCorrect === true ? 'good' : wasCorrect === false ? 'again' : null;
    const progressPct = finished ? 100 : Math.round(((index + (answered ? 0.5 : 0)) / sessionCards.length) * 100);
    const cleanFrontDisplay = stripOnlyFuriganaBrackets(currentCard?.front || '');

    return (
        <div className="space-y-3 animate-fade-in">
            {/* Compact Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:translate-y-0.5 active:border-b-2"
                >
                    <ArrowLeft className="w-4 h-4" /> Thoát ôn SRS
                </button>

                <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[11px] font-black shadow-xs">
                        <Repeat2 className="w-3.5 h-3.5" />
                        {Math.min(index + 1, sessionCards.length)}/{sessionCards.length}
                    </span>
                    {combo > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-500 text-white text-[11px] font-black">
                            <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            setPlayStyle((s) => (s === 'flashcard' ? 'quiz' : 'flashcard'));
                            setAnswered(false);
                            setSelectedIdx(null);
                            setWasCorrect(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-black text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <RotateCw className="w-3.5 h-3.5 text-emerald-500" />
                        {playStyle === 'flashcard' ? 'Chế độ: Thẻ Flashcard' : 'Chế độ: Trắc nghiệm'}
                    </button>
                    {playStyle === 'quiz' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setListeningMode((v) => !v)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                                    listeningMode
                                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                            >
                                <Headphones className="w-3.5 h-3.5" /> Nghe
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setQuizDirection((d) => (d === 'jp_to_vi' ? 'vi_to_jp' : 'jp_to_vi'));
                                    setAnswered(false);
                                    setSelectedIdx(null);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-[11px] font-black text-sky-700 dark:text-sky-300 cursor-pointer"
                            >
                                {quizDirection === 'jp_to_vi' ? 'JP → VN' : 'VN → JP'}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Progress Bar */}
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                />
            </div>

            {/* Body */}
            <div className="rounded-3xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 sm:p-5 space-y-4">
                {!finished && normalizedCard ? (
                    <>
                        {playStyle === 'flashcard' ? (
                            /* AUTHENTIC QUIZKI FLASHCARD COMPONENT (Exact same look & Furigana as main SRS Review!) */
                            <div className="space-y-3">
                                <Flashcard
                                    key={normalizedCard.id || index}
                                    card={normalizedCard}
                                    cardSettings={cardSettings}
                                    isFlipped={answered}
                                    onFlip={() => {
                                        if (!answered) handleFlashcardReveal();
                                        else setAnswered(false);
                                    }}
                                    variant="review"
                                    showFlipHint={!answered}
                                />

                                {!answered && (
                                    <button
                                        type="button"
                                        onClick={handleFlashcardReveal}
                                        className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                                    >
                                        <Eye className="w-4 h-4" /> Lật mặt sau & Chấm SRS (Phím Space)
                                    </button>
                                )}
                            </div>
                        ) : (
                            /* CLEAN QUIZ MODE WITH PROPER FURIGANA RENDERING (ZERO RAW BRACKETS!) */
                            <>
                                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700 text-center space-y-2.5">
                                    {quizDirection === 'vi_to_jp' ? (
                                        <>
                                            <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                                                Chọn từ tiếng Nhật đúng
                                            </span>
                                            <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                                                {normalizedCard.back}
                                            </p>
                                        </>
                                    ) : listeningMode && !answered ? (
                                        <div className="space-y-2 py-2">
                                            <button
                                                type="button"
                                                onClick={() => playGameAiVoice(normalizedCard, 'female')}
                                                className="w-16 h-16 mx-auto rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white flex items-center justify-center cursor-pointer shadow-md"
                                            >
                                                <Volume2 className="w-8 h-8" />
                                            </button>
                                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                                Bấm loa để nghe phát âm & chọn nghĩa đúng
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-center gap-2.5">
                                                <span className="text-3xl sm:text-4xl font-japanese font-black text-slate-900 dark:text-white">
                                                    {answered ? (
                                                        <FuriganaText text={cleanFrontDisplay} knownReading={normalizedCard.reading} />
                                                    ) : (
                                                        cleanFrontDisplay
                                                    )}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => playGameAiVoice(normalizedCard, 'female')}
                                                    className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 text-sky-600 dark:text-sky-400 flex items-center justify-center cursor-pointer"
                                                >
                                                    <Volume2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                            {normalizedCard.sinoVietnamese && answered && (
                                                <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-black">
                                                    {normalizedCard.sinoVietnamese}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {answered && (
                                        <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5 animate-fade-in">
                                            <p className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
                                                <FuriganaText text={cleanFrontDisplay} knownReading={normalizedCard.reading} /> — {normalizedCard.back}
                                            </p>
                                            {normalizedCard.example && (
                                                <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-0.5">
                                                    <p className="font-japanese font-semibold">
                                                        💬 <FuriganaText text={normalizedCard.example} />
                                                    </p>
                                                    {normalizedCard.exampleMeaning && (
                                                        <p className="text-slate-500 dark:text-slate-400">{normalizedCard.exampleMeaning}</p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {options.map((opt, idx) => {
                                        let cls = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 text-slate-800 dark:text-slate-100';
                                        if (answered) {
                                            if (opt.isCorrect) {
                                                cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                                            } else if (selectedIdx === idx) {
                                                cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-300';
                                            } else {
                                                cls = 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 opacity-55';
                                            }
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                disabled={answered}
                                                onClick={() => handleQuizPick(opt, idx)}
                                                className={`p-3.5 rounded-2xl border-2 border-b-4 text-left font-bold text-sm transition-all cursor-pointer active:translate-y-0.5 flex items-center justify-between gap-2 ${cls}`}
                                            >
                                                <div className="min-w-0">
                                                    <span className={`${quizDirection === 'vi_to_jp' ? 'font-japanese text-base' : ''} font-black block`}>
                                                        {quizDirection === 'vi_to_jp' ? stripOnlyFuriganaBrackets(opt.label) : opt.label}
                                                    </span>
                                                    {opt.sub && answered && (
                                                        <span className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 block">
                                                            {opt.sub}
                                                        </span>
                                                    )}
                                                </div>
                                                {answered && opt.isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                                                {answered && selectedIdx === idx && !opt.isCorrect && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {/* AUTHENTIC 4-BUTTON QUIZKI ANKI SRS RATING BAR (Properly formatted intervals!) */}
                        {answered && (
                            <div className="space-y-2 pt-1 animate-fade-in">
                                <p className="text-[11px] font-black text-center text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    Chấm mức nhớ (Phím 1–4) • Đồng bộ trực tiếp lịch SRS QuizKi
                                </p>
                                <div className="grid grid-cols-4 gap-2">
                                    {SRS_RATING_BUTTONS.map((btn) => {
                                        const isRecommended = recommendedRating === btn.id;
                                        return (
                                            <button
                                                key={btn.id}
                                                type="button"
                                                disabled={isRatingSaving}
                                                onClick={() => handleCommitSrsRating(btn.id)}
                                                className={`py-2.5 px-2 rounded-2xl border-b-4 active:translate-y-0.5 font-black text-xs transition-all cursor-pointer flex flex-col items-center gap-0.5 disabled:opacity-50 ${btn.color} ${
                                                    isRecommended ? 'ring-2 ring-offset-2 ring-amber-400 dark:ring-offset-slate-900 scale-[1.03]' : ''
                                                }`}
                                            >
                                                <span>{btn.label}</span>
                                                <span className="text-[10px] opacity-95 font-bold">
                                                    {formattedPreviewIntervals[btn.id]}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    /* Session Complete Summary */
                    <div className="text-center py-4 space-y-4 animate-fade-in">
                        <div className="w-16 h-16 mx-auto rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-300 dark:border-emerald-700 flex items-center justify-center">
                            <Award className="w-9 h-9 text-emerald-500" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                Hoàn thành phiên Ôn tập SRS!
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Đã cập nhật chu kỳ lặp lại Anki SRS cho {reviewedCount} thẻ & cộng XP trực tiếp vào hồ sơ QuizKi.
                            </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                                <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">Thẻ đã ôn</p>
                                <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">{reviewedCount}</p>
                            </div>
                            <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                                <p className="text-[10px] font-black text-sky-600 dark:text-sky-400 uppercase">Nhớ tốt</p>
                                <p className="text-lg font-black text-sky-700 dark:text-sky-300">{correctCount}/{reviewedCount}</p>
                            </div>
                            <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                                <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase">Max Combo</p>
                                <p className="text-lg font-black text-orange-600 dark:text-orange-300">x{bestCombo}</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onBack}
                            className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-sm font-black cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                            <Sparkles className="w-4 h-4" /> Quay lại thế giới 3D Osaka
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default JapanSrsEncounterModal;
