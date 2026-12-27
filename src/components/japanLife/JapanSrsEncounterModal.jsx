import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
    ArrowLeft, Repeat2, Flame, Sparkles, Eye, RotateCw, RotateCcw, Award,
    Keyboard, ListChecks, Layers, Settings, BookOpen, Languages, GraduationCap
} from 'lucide-react';
import Flashcard from '../ui/Flashcard';
import SrsTypingInput from '../srs/SrsTypingInput';
import SrsMultipleChoicePanel from '../srs/SrsMultipleChoicePanel';
import VocabCardSettingsModal from '../srs/VocabCardSettingsModal';
import JapanSchoolSrsPeriod from './JapanSchoolSrsPeriod';
import { loadVocabCardSettings, saveVocabCardSettings } from '../../utils/vocabCardSettings';
import { calculateAnkiSRS, getCardPreviewIntervals, isLeechCard, DEFAULT_EASE } from '../../utils/srs';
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

const SRS_MODES = [
    { id: 'flashcard', label: 'Flashcard', icon: Layers },
    { id: 'typing', label: 'Gõ tự luận', icon: Keyboard },
    { id: 'multiple_choice', label: 'Trắc nghiệm', icon: ListChecks },
];

const formatSrsPreviewMinutes = (minutes) => {
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins <= 0) return '1 phút';
    if (mins < 60) return `${Math.round(mins)} phút`;
    if (mins < 1440) return `${Math.round(mins / 60)} giờ`;
    const days = mins / 1440;
    if (mins < 43200) return `${days < 2 ? Number(days.toFixed(1)) : Math.round(days)} ngày`;
    const months = days / 30;
    if (months < 12) return `${months >= 10 ? Math.round(months) : Number(months.toFixed(1))} tháng`;
    return `${Number((days / 365).toFixed(1))} năm`;
};

const normalizeCardForFlashcard = (card) => {
    if (!card) return null;
    return {
        ...card,
        reading: card.reading || card.hiragana || '',
        hiragana: card.hiragana || card.reading || '',
        sinoVietnamese: card.sinoVietnamese || card.sinoViet || '',
    };
};

/**
 * In-Game SRS Terminal Modal (Synced directly with QuizKi's Real Anki SRS Engine!)
 * - Snapshots session queue ONCE on mount so background Firestore/allCards updates NEVER shift cards or flash the back side!
 * - Synchronously disables flip transition on card change (double-RAF pattern identical to external SRSVocabScreen).
 * - Supports ALL 3 external QuizKi SRS Modes: Flashcard, Gõ tự luận (Telex + Japanese diff), Trắc nghiệm (4 choices) + JP↔VN swap!
 * Strictly zero purple/violet/indigo palette.
 */
const buildPrevSrsSnapshot = (card, priorSessionSrs = null) => {
    const src = priorSessionSrs || card || {};
    const interval = src.srsInterval !== undefined ? src.srsInterval : (src.interval !== undefined ? src.interval : (src.currentInterval_back || 0));
    const ease = src.srsEase !== undefined ? src.srsEase : (src.ease !== undefined ? src.ease : DEFAULT_EASE);
    const learningStep = src.srsLearningStep !== undefined ? src.srsLearningStep : (src.learningStep !== undefined ? src.learningStep : null);
    const isLapsed = src.srsIsLapsed !== undefined ? src.srsIsLapsed : (src.isLapsed || false);
    const reps = src.srsReps !== undefined ? src.srsReps : (src.reps || 0);
    const lapseCount = src.srsLapseCount !== undefined ? src.srsLapseCount : (src.lapseCount || 0);
    const prelapseInterval = src.srsPrelapseInterval !== undefined ? src.srsPrelapseInterval : (src.prelapseInterval !== undefined ? src.prelapseInterval : null);
    const state = src.srsState || src.state || null;
    return {
        srsInterval: interval,
        srsEase: ease,
        srsLearningStep: learningStep,
        srsIsLapsed: isLapsed,
        srsReps: reps,
        srsLapseCount: lapseCount,
        srsPrelapseInterval: prelapseInterval,
        srsState: state,
        interval,
        ease,
        learningStep,
        isLapsed,
        reps,
        lapseCount,
        prelapseInterval,
        state,
        intervalIndex_back: typeof src.intervalIndex_back === 'number' ? src.intervalIndex_back : (typeof card?.intervalIndex_back === 'number' ? card.intervalIndex_back : -1),
        nextReview_back: src.nextReview_back ?? card?.nextReview_back ?? null,
        nextReview: src.nextReview ?? src.nextReview_back ?? card?.nextReview ?? card?.nextReview_back ?? null,
        lastReviewed: src.lastReviewed ?? card?.lastReviewed ?? null,
        lastReviewed_back: src.lastReviewed_back ?? src.lastReviewed ?? card?.lastReviewed_back ?? card?.lastReviewed ?? null,
        masteryState: src.masteryState || card?.masteryState || 'not_learned',
        seenCount: typeof src.seenCount === 'number' ? src.seenCount : (typeof card?.seenCount === 'number' ? card.seenCount : 0),
        rating: src.rating ?? card?.rating ?? null,
    };
};

const snapshotQueueBatch = (cards = [], maxCount = 12) => {
    const seen = new Set();
    const picked = [];
    for (const c of (cards || [])) {
        if (!c) continue;
        const k = String(c.id || c.front || picked.length);
        if (seen.has(k)) continue;
        seen.add(k);
        picked.push(normalizeCardForFlashcard(c));
        if (picked.length >= maxCount) break;
    }
    return picked;
};

const JapanSrsEncounterModal = ({
    userId,
    awardXP,
    queueCards = [],
    allJaCards = [],
    isDueQueue = true,
    remainingDueCount = 0,
    soundEnabled = true,
    onRateCardSrs,
    onRevertCardSrs,
    onSaveCardAudio,
    onSaveCardMnemonic,
    onBack,
    onCompleteShift,
}) => {
    const [activePillar, setActivePillar] = useState('vocab'); // 'vocab' | 'leech' | 'kanji' | 'grammar'
    const [showCardSettingsModal, setShowCardSettingsModal] = useState(false);

    const leechCards = useMemo(
        () => (allJaCards || []).filter((c) => isLeechCard(c) || isLeechCard(c?.srsData) || (c?.srsLapseCount >= 3) || (c?.lapseCount >= 3)),
        [allJaCards]
    );

    // 1. Freeze a deduplicated session snapshot ONCE when modal opens so parent SRS state updates NEVER jump/shift cards!
    const [sessionCards, setSessionCards] = useState(() => snapshotQueueBatch(queueCards, 12));

    // Pool of Japanese cards for Multiple Choice distractors (snapshotted safely)
    const distractorPool = useMemo(
        () => (allJaCards && allJaCards.length > 0 ? allJaCards : sessionCards).map(normalizeCardForFlashcard).filter(Boolean),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [allJaCards.length]
    );

    // 2. Load real QuizKi v3 Flashcard settings (shares reviewType & swapSides cleanly with external SRS!)
    const [cardSettings, setCardSettings] = useState(() => {
        const loaded = loadVocabCardSettings({ reviewType: 'flashcard' });
        const validMode = ['flashcard', 'typing', 'multiple_choice'].includes(loaded.reviewType)
            ? loaded.reviewType
            : 'flashcard';
        return { ...loaded, reviewType: validMode };
    });

    const handleUpdateCardSettings = useCallback((updater) => {
        setCardSettings((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            saveVocabCardSettings(next);
            return next;
        });
    }, []);

    const handleSwitchPillar = useCallback((nextPillar) => {
        if (nextPillar === activePillar) return;
        stopGameAiVoice();
        setActivePillar(nextPillar);
        if (nextPillar === 'vocab' || nextPillar === 'leech') {
            const src = nextPillar === 'leech' ? leechCards : queueCards;
            sessionSrsRef.current = {};
            setSessionCards(snapshotQueueBatch(src, 12));
            setReviewHistory([]);
            setIndex(0);
            setFinished(false);
            setIsAnimatingFlip(false);
            setIsFlipped(false);
            setHasChecked(false);
            setWasCorrect(null);
            setModeNonce((n) => n + 1);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => setIsAnimatingFlip(true));
            });
        }
    }, [activePillar, leechCards, queueCards]);

    const reviewType = cardSettings.reviewType || 'flashcard';
    const swapSides = Boolean(cardSettings.swapSides);
    const isInteractiveMode = reviewType === 'typing' || reviewType === 'multiple_choice';

    const [index, setIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [hasChecked, setHasChecked] = useState(false);
    const [wasCorrect, setWasCorrect] = useState(null);
    const [isAnimatingFlip, setIsAnimatingFlip] = useState(true);
    const [modeNonce, setModeNonce] = useState(0);

    const [combo, setCombo] = useState(0);
    const [bestCombo, setBestCombo] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [reviewedCount, setReviewedCount] = useState(0);
    const [finished, setFinished] = useState(false);
    const [reviewHistory, setReviewHistory] = useState([]);

    // Track updated in-session SRS state (identical schema to external SRSVocabScreen!)
    const sessionSrsRef = useRef({});
    const ratingLockRef = useRef(false);

    const currentCard = !finished ? sessionCards[index] : null;

    const updateMode = useCallback((nextMode) => {
        setCardSettings((prev) => {
            const next = { ...prev, reviewType: nextMode };
            saveVocabCardSettings(next);
            return next;
        });
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);
        setModeNonce((n) => n + 1);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsAnimatingFlip(true));
        });
    }, []);

    const toggleSwapSides = useCallback(() => {
        setCardSettings((prev) => {
            const next = { ...prev, swapSides: !prev.swapSides };
            saveVocabCardSettings(next);
            return next;
        });
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);
        setModeNonce((n) => n + 1);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsAnimatingFlip(true));
        });
    }, []);

    const formattedPreviewIntervals = useMemo(() => {
        if (!currentCard) return { again: '1 phút', hard: '10 phút', good: '1 ngày', easy: '4 ngày' };
        try {
            const localSrs = sessionSrsRef.current[currentCard.id] || currentCard;
            const raw = getCardPreviewIntervals(localSrs, currentCard.id) || {};
            return {
                again: formatSrsPreviewMinutes(raw.again),
                hard: formatSrsPreviewMinutes(raw.hard),
                good: formatSrsPreviewMinutes(raw.good),
                easy: formatSrsPreviewMinutes(raw.easy),
            };
        } catch {
            return { again: '1 phút', hard: '10 phút', good: '1 ngày', easy: '4 ngày' };
        }
    }, [currentCard, index, reviewedCount]);

    // Smart AI Japanese audio playback (active ONLY on Vocab/Leech tabs; Kanji/Grammar tabs manage their own voice!)
    useEffect(() => {
        if ((activePillar !== 'vocab' && activePillar !== 'leech') || finished || !currentCard?.front || !soundEnabled) return undefined;
        if (!swapSides && !isFlipped) {
            playGameAiVoice(currentCard, 'female');
        } else if (swapSides && isFlipped) {
            playGameAiVoice(currentCard, 'female');
        }
        return () => { stopGameAiVoice(); };
    }, [activePillar, index, finished, currentCard?.id, currentCard?._requeuedAt, swapSides, isFlipped, soundEnabled]);

    const handleInteractiveCheck = useCallback((result) => {
        const ok = Boolean(result?.isMatch);
        setHasChecked(true);
        setWasCorrect(ok);
        setIsAnimatingFlip(true);
        setIsFlipped(true);
        if (ok) {
            setCombo((c) => {
                const next = c + 1;
                setBestCombo((b) => Math.max(b, next));
                return next;
            });
            setCorrectCount((c) => c + 1);
        } else {
            setCombo(0);
        }
    }, []);

    const handleFlashcardFlip = useCallback(() => {
        if (isInteractiveMode && !hasChecked) return;
        setIsAnimatingFlip(true);
        setIsFlipped((f) => {
            const next = !f;
            if (next && soundEnabled) sfxGoldClink();
            return next;
        });
    }, [isInteractiveMode, hasChecked, soundEnabled]);

    const handleCommitSrsRating = useCallback((rating) => {
        if (!currentCard || ratingLockRef.current) return;
        ratingLockRef.current = true;

        const ratedCard = currentCard;
        const now = Date.now();
        let nextCorrect = correctCount;
        let nextBest = bestCombo;

        if (!isInteractiveMode) {
            const ok = rating === 'good' || rating === 'easy';
            if (ok) {
                const nextCombo = combo + 1;
                setCombo(nextCombo);
                nextBest = Math.max(bestCombo, nextCombo);
                setBestCombo(nextBest);
                nextCorrect = correctCount + 1;
                setCorrectCount(nextCorrect);
                if (soundEnabled) sfxComboHit(nextCombo);
            } else {
                setCombo(0);
                if (soundEnabled) sfxFailThud();
            }
        }

        // Build COMPLETE Anki SRS payload (bit-for-bit identical to external SRSVocabScreen.jsx!)
        const priorSessionSrs = sessionSrsRef.current[ratedCard.id] || null;
        const prevSrsSnapshot = buildPrevSrsSnapshot(ratedCard, priorSessionSrs);
        const calc = calculateAnkiSRS(prevSrsSnapshot, rating);
        const nextReviewOffset = calc.nextReviewOffsetMs !== undefined ? calc.nextReviewOffsetMs : (calc.interval * 60000);
        const newSrsPayload = {
            ...prevSrsSnapshot,
            srsInterval: calc.interval,
            srsEase: calc.ease,
            srsLearningStep: calc.learningStep,
            srsIsLapsed: calc.isLapsed,
            srsReps: calc.reps,
            srsLapseCount: calc.lapseCount,
            srsPrelapseInterval: calc.prelapseInterval,
            srsState: calc.state,
            nextReview_back: now + nextReviewOffset,
            lastReviewed: now,
            lastReviewed_back: now,
            state: calc.state,
            interval: calc.interval,
            ease: calc.ease,
            learningStep: calc.learningStep,
            isLapsed: calc.isLapsed,
            reps: calc.reps,
            lapseCount: calc.lapseCount,
            prelapseInterval: calc.prelapseInterval,
            nextReview: now + nextReviewOffset,
            seenCount: (prevSrsSnapshot.seenCount || 0) + 1,
            masteryState: calc.state === 'REVIEW' ? 'memorized' : 'learning',
            rating,
        };
        sessionSrsRef.current[ratedCard.id] = newSrsPayload;

        setReviewHistory((prev) => [
            ...prev,
            {
                cardIndex: index,
                cardId: ratedCard.id,
                prevSrsFields: prevSrsSnapshot,
                hadSessionSrs: Boolean(priorSessionSrs),
                queueSnapshot: [...sessionCards],
            },
        ]);

        const nextReviewed = reviewedCount + 1;
        setReviewedCount(nextReviewed);

        // Compute next queue synchronously (re-queue 'again' card 3 steps later just like real Anki!)
        let nextLength = sessionCards.length;
        if (rating === 'again') {
            nextLength = sessionCards.length + 1;
            setSessionCards((prev) => {
                const copy = [...prev];
                const insertAt = Math.min(index + 4, copy.length);
                copy.splice(insertAt, 0, { ...ratedCard, ...newSrsPayload, _requeuedAt: now });
                return copy;
            });
        }

        // ZERO-FLASH TRANSITION: disable 3D flip animation, reset to front face, and advance index SYNCHRONOUSLY FIRST!
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);

        if (index + 1 < nextLength) {
            setIndex((i) => i + 1);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setIsAnimatingFlip(true);
                    ratingLockRef.current = false;
                });
            });
        } else {
            setFinished(true);
            ratingLockRef.current = false;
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

        // Persist FULL Anki SRS payload directly to Firestore + local cache + allCards + dailyActivity + XP!
        if (onRateCardSrs && ratedCard.id) {
            Promise.resolve(onRateCardSrs(ratedCard.id, newSrsPayload)).catch(() => {});
        }
    }, [
        currentCard,
        correctCount,
        bestCombo,
        isInteractiveMode,
        combo,
        soundEnabled,
        reviewedCount,
        sessionCards,
        index,
        onCompleteShift,
        onRateCardSrs,
    ]);

    const handleUndoLast = useCallback(() => {
        if (reviewHistory.length === 0) return;
        const last = reviewHistory[reviewHistory.length - 1];
        setReviewHistory((prev) => prev.slice(0, -1));

        if (last.hadSessionSrs && last.prevSrsFields) {
            sessionSrsRef.current[last.cardId] = { ...last.prevSrsFields };
        } else {
            delete sessionSrsRef.current[last.cardId];
        }

        setSessionCards(last.queueSnapshot);
        setFinished(false);
        setReviewedCount((c) => Math.max(0, c - 1));
        setIsAnimatingFlip(false);
        setIndex(last.cardIndex);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);
        setModeNonce((n) => n + 1);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsAnimatingFlip(true));
        });

        if (onRevertCardSrs && last.cardId && last.prevSrsFields) {
            Promise.resolve(onRevertCardSrs(last.cardId, last.prevSrsFields)).catch(() => {});
        }
    }, [reviewHistory, onRevertCardSrs]);

    const handleContinueNextDueBatch = useCallback(() => {
        const freshBatch = snapshotQueueBatch(queueCards, 12);
        if (freshBatch.length === 0) return;
        sessionSrsRef.current = {};
        setSessionCards(freshBatch);
        setReviewHistory([]);
        setIndex(0);
        setFinished(false);
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);
        setModeNonce((n) => n + 1);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsAnimatingFlip(true));
        });
    }, [queueCards]);

    // Keyboard shortcuts matching QuizKi main SRSVocabScreen:
    // - Flashcard mode: Space flips, 1-4 rates once flipped.
    // - Typing / Multiple Choice: Space & 1-4 rating stay locked until checked (1-4 picks MC option before check!).
    const canShowRatingBar = isInteractiveMode ? hasChecked : isFlipped;

    useEffect(() => {
        if ((activePillar !== 'vocab' && activePillar !== 'leech') || showCardSettingsModal || finished || !currentCard) return undefined;
        const onKey = (e) => {
            if (e.repeat || e.altKey) return;
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;

            if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace') {
                if (reviewHistory.length > 0) {
                    e.preventDefault();
                    handleUndoLast();
                }
                return;
            }
            if (e.ctrlKey || e.metaKey) return;

            if (isInteractiveMode && !hasChecked) {
                // Auto-focus typing input if user starts typing directly
                if (reviewType === 'typing' && e.key.length === 1) {
                    const inputEl = document.querySelector('[data-tour-id="SRS_TYPING_PANEL"] input');
                    if (inputEl && document.activeElement !== inputEl) inputEl.focus();
                }
                return;
            }

            if (e.code === 'Space') {
                e.preventDefault();
                handleFlashcardFlip();
            } else if (canShowRatingBar) {
                if (e.key === '1') { e.preventDefault(); handleCommitSrsRating('again'); }
                else if (e.key === '2') { e.preventDefault(); handleCommitSrsRating('hard'); }
                else if (e.key === '3') { e.preventDefault(); handleCommitSrsRating('good'); }
                else if (e.key === '4') { e.preventDefault(); handleCommitSrsRating('easy'); }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [activePillar, showCardSettingsModal, finished, currentCard, isInteractiveMode, hasChecked, reviewType, canShowRatingBar, reviewHistory.length, handleFlashcardFlip, handleCommitSrsRating, handleUndoLast]);

    const isVocabDeckTab = activePillar === 'vocab' || activePillar === 'leech';
    const recommendedRating = wasCorrect === true ? 'good' : wasCorrect === false ? 'again' : null;
    const progressPct = finished ? 100 : Math.round(((index + (canShowRatingBar ? 0.5 : 0)) / Math.max(1, sessionCards.length)) * 100);

    return (
        <div className="space-y-2.5 sm:space-y-3 animate-fade-in">
            {/* Compact Header Bar + Pillar Tabs + Authentic 3-Mode Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200 cursor-pointer active:translate-y-0.5 active:border-b-2"
                    >
                        <ArrowLeft className="w-4 h-4" /> Thoát
                    </button>
                    {isVocabDeckTab && reviewHistory.length > 0 && (
                        <button
                            type="button"
                            onClick={handleUndoLast}
                            className="p-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 cursor-pointer active:translate-y-0.5"
                            title="Hoàn tác thẻ vừa chấm (Backspace / Ctrl+Z)"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    )}
                    {isVocabDeckTab && sessionCards.length > 0 && (
                        <span
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[11px] font-black shadow-xs"
                            title="Mọi lượt chấm cập nhật trực tiếp lịch SRS, chuỗi ngày học (Streak) & XP của app QuizKi"
                        >
                            <Repeat2 className="w-3.5 h-3.5" />
                            {Math.min(index + 1, sessionCards.length)}/{sessionCards.length}
                            <span className="hidden sm:inline text-[9px] opacity-90 ml-0.5">
                                • {activePillar === 'leech' ? 'Trị thẻ hay quên' : (isDueQueue ? 'Đồng bộ SRS thật' : 'Luyện thêm')}
                            </span>
                        </span>
                    )}
                    {isVocabDeckTab && combo > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-orange-500 text-white text-[11px] font-black">
                            <Flame className="w-3.5 h-3.5 fill-current" /> x{combo}
                        </span>
                    )}
                </div>

                {/* 3 Modes (Flashcard | Gõ tự luận | Trắc nghiệm) + Direction Swap (JP ↔ VN) + Card Display Settings (⚙️) */}
                {isVocabDeckTab && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="inline-flex items-center p-0.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs">
                            {SRS_MODES.map((m) => {
                                const Icon = m.icon;
                                const active = reviewType === m.id;
                                return (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => updateMode(m.id)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                                            active
                                                ? 'bg-emerald-500 text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        <span>{m.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={toggleSwapSides}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-black cursor-pointer transition-colors ${
                                swapSides
                                    ? 'bg-amber-500 text-white border-amber-600'
                                    : 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                            }`}
                            title="Đổi chiều câu hỏi Nhật → Việt / Việt → Nhật"
                        >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>{swapSides ? 'VN → JP' : 'JP → VN'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowCardSettingsModal(true)}
                            className="p-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Cấu hình hiển thị thẻ Flashcard (Furigana, Hán Việt, Ví dụ...)"
                        >
                            <Settings className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
            </div>

            {/* 4-Pillar Terminal Switcher: Từ vựng | 🔥 Hay quên (Leech) | Kanji SRS | Ngữ pháp SRS */}
            <div className="flex items-center gap-1.5 flex-wrap">
                {[
                    { id: 'vocab', label: 'Từ vựng SRS', icon: BookOpen, badge: remainingDueCount > 0 ? remainingDueCount : null },
                    { id: 'leech', label: 'Hay quên (Leech)', icon: Flame, badge: leechCards.length > 0 ? leechCards.length : null, warn: true },
                    { id: 'kanji', label: 'Kanji SRS', icon: Languages },
                    { id: 'grammar', label: 'Ngữ pháp SRS', icon: GraduationCap },
                ].map((tb) => {
                    const Icon = tb.icon;
                    const active = activePillar === tb.id;
                    return (
                        <button
                            key={tb.id}
                            type="button"
                            onClick={() => handleSwitchPillar(tb.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-all border ${
                                active
                                    ? (tb.warn ? 'bg-rose-500 text-white border-rose-600 shadow-xs' : 'bg-sky-600 text-white border-sky-700 shadow-xs')
                                    : 'bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{tb.label}</span>
                            {tb.badge !== null && tb.badge !== undefined && (
                                <span className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-mono ${
                                    active ? 'bg-white/25 text-white' : (tb.warn ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white')
                                }`}>
                                    {tb.badge > 99 ? '99+' : tb.badge}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Progress Bar (Vocab/Leech decks) */}
            {isVocabDeckTab && sessionCards.length > 0 && (
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-500 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                    />
                </div>
            )}

            {/* Main Card & Interactive Area */}
            <div className="rounded-3xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-3.5 sm:p-5 space-y-3">
                {!isVocabDeckTab ? (
                    <JapanSchoolSrsPeriod
                        userId={userId}
                        vocabDueCards={queueCards}
                        vocabAllCards={allJaCards}
                        initialTab={activePillar}
                        hideTabBar={true}
                        soundEnabled={soundEnabled}
                        onRateVocabSrs={onRateCardSrs}
                        awardXP={awardXP}
                        onCompletePeriod={({ reviewedCount: rev }) => {
                            onCompleteShift?.({ reviewedCount: rev, correctCount: rev, bestCombo: rev, earnedYen: 0 });
                        }}
                    />
                ) : sessionCards.length === 0 ? (
                    <div className="py-6 text-center space-y-3">
                        <div className="text-4xl">{activePillar === 'leech' ? '🎉' : '🎴'}</div>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                            {activePillar === 'leech'
                                ? 'Tuyệt vời! Bạn chưa có thẻ khó nhớ (Leech) nào!'
                                : 'Chưa có thẻ từ vựng tiếng Nhật nào trong Sổ tay!'}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                            {activePillar === 'leech'
                                ? 'Các thẻ bị bấm Quên từ 3 lần trở lên sẽ tự động gom vào đây để bạn trị dứt điểm!'
                                : 'Hãy vào Trường Nhật Ngữ Hikari hoặc các khu phố Osaka bấm "Lưu vào SRS" để thêm từ vựng nhé!'}
                        </p>
                        <button
                            type="button"
                            onClick={() => activePillar === 'leech' ? handleSwitchPillar('vocab') : onBack()}
                            className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-xs font-black cursor-pointer"
                        >
                            {activePillar === 'leech' ? 'Quay lại Từ vựng SRS' : 'Quay lại thế giới 3D'}
                        </button>
                    </div>
                ) : !finished && currentCard ? (
                    <>
                        {/* Authentic QuizKi Flashcard (Zero-Flash key + transitionEnabled lock + real Mnemonic & Audio sync!) */}
                        <Flashcard
                            key={`${currentCard.id || index}_${currentCard._requeuedAt || 0}_${reviewType}_${swapSides ? 'rev' : 'fwd'}_${modeNonce}`}
                            card={currentCard}
                            cardSettings={cardSettings}
                            isFlipped={isFlipped}
                            hasCheckedTyping={isInteractiveMode ? hasChecked : undefined}
                            onFlip={handleFlashcardFlip}
                            onSaveCardAudio={onSaveCardAudio}
                            onSaveMnemonic={onSaveCardMnemonic}
                            variant="default"
                            transitionEnabled={isAnimatingFlip}
                            showFlipHint={!isInteractiveMode && !isFlipped}
                        />

                        {/* MODE 1: Flashcard Reveal Button */}
                        {reviewType === 'flashcard' && !isFlipped && (
                            <button
                                type="button"
                                onClick={handleFlashcardFlip}
                                className="w-full py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-2 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <Eye className="w-4 h-4" /> Lật đáp án & Chấm SRS (Phím Space)
                            </button>
                        )}

                        {/* MODE 2: Gõ tự luận (Exact External QuizKi SrsTypingInput with Telex & Japanese Diff!) */}
                        {reviewType === 'typing' && (
                            <SrsTypingInput
                                resetKey={`${currentCard.id}_${index}_${currentCard._requeuedAt || 0}_${swapSides}_${modeNonce}`}
                                card={currentCard}
                                isFlipped={isFlipped}
                                isReversed={swapSides}
                                expectedLanguage={swapSides ? 'ja' : 'vi'}
                                onCheck={handleInteractiveCheck}
                                onFlip={() => {
                                    setIsAnimatingFlip(true);
                                    setIsFlipped(true);
                                }}
                                onQuickRate={handleCommitSrsRating}
                                placeholder={
                                    swapSides
                                        ? 'Nhập từ tiếng Nhật (Kanji, Hiragana hoặc Romaji)...'
                                        : 'Nhập nghĩa tiếng Việt (hỗ trợ gõ dấu Telex)...'
                                }
                            />
                        )}

                        {/* MODE 3: Trắc nghiệm 4 đáp án (Exact External QuizKi SrsMultipleChoicePanel!) */}
                        {reviewType === 'multiple_choice' && (
                            <SrsMultipleChoicePanel
                                type="vocab"
                                card={currentCard}
                                pool={distractorPool}
                                swapSides={swapSides}
                                cardIndex={index}
                                undoNonce={modeNonce + (currentCard._requeuedAt ? 1 : 0)}
                                isFlipped={isFlipped}
                                showFurigana={cardSettings.front?.furigana !== false}
                                onCheck={handleInteractiveCheck}
                            />
                        )}

                        {/* AUTHENTIC 4-BUTTON QUIZKI ANKI SRS RATING BAR */}
                        {canShowRatingBar && (
                            <div className="space-y-1.5 pt-0.5 animate-fade-in">
                                <p className="text-[10.5px] font-black text-center text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                    Chấm mức nhớ (Phím 1–4) • Đồng bộ trực tiếp lịch SRS QuizKi
                                </p>
                                <div className="grid grid-cols-4 gap-2">
                                    {SRS_RATING_BUTTONS.map((btn) => {
                                        const isRecommended = recommendedRating === btn.id;
                                        return (
                                            <button
                                                key={btn.id}
                                                type="button"
                                                onClick={() => handleCommitSrsRating(btn.id)}
                                                className={`relative py-2.5 px-1.5 rounded-2xl border-b-4 active:translate-y-0.5 font-black text-xs transition-all cursor-pointer flex flex-col items-center gap-0.5 ${btn.color} ${
                                                    isRecommended ? 'ring-2 ring-offset-2 ring-amber-400 dark:ring-offset-slate-900 scale-[1.03]' : ''
                                                }`}
                                            >
                                                <span className="hidden sm:block absolute top-1 right-1.5 text-[9px] font-mono opacity-80">
                                                    {btn.keyHint}
                                                </span>
                                                <span>{btn.label}</span>
                                                <span className="text-[10px] opacity-95 font-bold font-mono">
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
                                Đã cập nhật chu kỳ lặp lại Anki SRS cho {reviewedCount} lượt ôn & cộng XP trực tiếp vào hồ sơ QuizKi.
                            </p>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                                <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">Lượt ôn</p>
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
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                            {remainingDueCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleContinueNextDueBatch}
                                    className="px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white text-sm font-black cursor-pointer inline-flex items-center justify-center gap-2"
                                >
                                    <Repeat2 className="w-4 h-4" /> Ôn tiếp ({remainingDueCount} thẻ đến hạn)
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onBack}
                                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white text-sm font-black cursor-pointer inline-flex items-center justify-center gap-2"
                            >
                                <Sparkles className="w-4 h-4" /> Quay lại thế giới 3D Osaka
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Authentic QuizKi Flashcard Display Settings Modal (syncs immediately with external SRS!) */}
            <VocabCardSettingsModal
                isOpen={showCardSettingsModal}
                onClose={() => setShowCardSettingsModal(false)}
                cardSettings={cardSettings}
                setCardSettings={handleUpdateCardSettings}
                isEnglishMode={false}
            />
        </div>
    );
};

export default JapanSrsEncounterModal;
