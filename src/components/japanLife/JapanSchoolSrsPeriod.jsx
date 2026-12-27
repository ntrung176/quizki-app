import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Volume2, RotateCw, Loader2, CheckCircle2, Sparkles, Repeat2, BookOpen,
    Languages, GraduationCap, Layers, Keyboard, ListChecks
} from 'lucide-react';
import { doc, setDoc, increment } from 'firebase/firestore';
import { db, appId } from '../../config/firebase';
import { cleanFirestoreData } from '../../utils/firestoreHelpers';
import {
    getSharedKanjiList,
    getSharedKanjiSrs,
    updateCachedUserSrs,
} from '../../utils/kanjiService';
import {
    getSharedGrammarPointsList,
    getSharedGrammarSrs,
    updateCachedUserGrammarSrs,
} from '../../utils/grammarService';
import { mergeSavedGrammarOverride } from '../../utils/grammarNotebookService';
import {
    calculateAnkiSRS,
    getCardPreviewIntervals,
    isSrsCardDue,
    getLearnAheadLimitMs,
} from '../../utils/srs';
import { orderReviewQueueReviewedFirst } from '../../utils/srsReviewQueue';
import { loadVocabCardSettings, saveVocabCardSettings } from '../../utils/vocabCardSettings';
import Flashcard from '../ui/Flashcard';
import SrsTypingInput from '../srs/SrsTypingInput';
import SrsMultipleChoicePanel from '../srs/SrsMultipleChoicePanel';
import FuriganaText, { stripOnlyFuriganaBrackets } from '../ui/FuriganaText';
import { playGameAiVoice } from '../../services/japanLifeAudioEngine';
import { sfxComboHit, sfxFailThud, sfxVictoryFanfare } from '../vocabGames/gameAudioEngine';

const PERIOD_TARGET_CARDS = 5;

const SCHOOL_SRS_MODES = [
    { id: 'flashcard', label: 'Flashcard', icon: Layers },
    { id: 'typing', label: 'Gõ tự luận', icon: Keyboard },
    { id: 'multiple_choice', label: 'Trắc nghiệm', icon: ListChecks },
];

const formatSrsMinutes = (minutes) => {
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins <= 0) return 'ngay';
    if (mins < 60) return `${Math.round(mins)} phút`;
    if (mins < 1440) return `${Math.round(mins / 60)} giờ`;
    const days = mins / 1440;
    if (mins < 43200) return `${days < 2 ? Number(days.toFixed(1)) : Math.round(days)} ngày`;
    const months = days / 30;
    if (months < 12) return `${Number(months.toFixed(1))} tháng`;
    return `${Number((days / 365).toFixed(1))} năm`;
};

const getTodayDateKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * Period 4 inside Trường Nhật Ngữ Hikari: Unified Real QuizKi SRS Review Class!
 * - Real Từ vựng SRS + Real Kanji SRS (`kanjiSRS`) + Real Ngữ pháp SRS (`grammarSRS`)
 * - All 3 QuizKi Review Modes: Flashcard, Gõ tự luận (Telex + Diff), Trắc nghiệm (4 đáp án)
 * - Zero answer-flash transition (double-RAF transitionEnabled reset + snapshotted session queues)
 * - Re-queues 'again' cards into the short session just like real Anki!
 * Strictly zero purple/violet/indigo palette.
 */
const JapanSchoolSrsPeriod = ({
    userId,
    vocabDueCards = [],
    vocabAllCards = [],
    initialTab = 'vocab',
    hideTabBar = false,
    soundEnabled = true,
    onRateVocabSrs,
    awardXP,
    onCompletePeriod,
}) => {
    const [srsTab, setSrsTab] = useState(initialTab); // 'vocab' | 'kanji' | 'grammar'
    const [loadingExtra, setLoadingExtra] = useState(true);

    useEffect(() => {
        if (initialTab) setSrsTab(initialTab);
    }, [initialTab]);

    const [cardSettings, setCardSettings] = useState(() => {
        const loaded = loadVocabCardSettings({ reviewType: 'flashcard' });
        const validMode = ['flashcard', 'typing', 'multiple_choice'].includes(loaded.reviewType)
            ? loaded.reviewType
            : 'flashcard';
        return { ...loaded, reviewType: validMode };
    });

    const reviewType = cardSettings.reviewType || 'flashcard';
    const isInteractiveMode = reviewType === 'typing' || reviewType === 'multiple_choice';

    // Snapshotted session queues so background Firestore updates never shift active cards!
    const [vocabQueue, setVocabQueue] = useState(() => (
        vocabDueCards.length > 0 ? [...vocabDueCards] : [...vocabAllCards].slice(0, 15)
    ));
    const vocabIsDue = vocabDueCards.length > 0;

    const [kanjiAllPool, setKanjiAllPool] = useState([]);
    const [kanjiQueue, setKanjiQueue] = useState([]);
    const [kanjiSrsMap, setKanjiSrsMap] = useState({});
    const [grammarAllPool, setGrammarAllPool] = useState([]);
    const [grammarQueue, setGrammarQueue] = useState([]);
    const [grammarSrsMap, setGrammarSrsMap] = useState({});

    const [indices, setIndices] = useState({ vocab: 0, kanji: 0, grammar: 0 });
    const [isFlipped, setIsFlipped] = useState(false);
    const [hasChecked, setHasChecked] = useState(false);
    const [wasCorrect, setWasCorrect] = useState(null);
    const [isAnimatingFlip, setIsAnimatingFlip] = useState(true);
    const [modeNonce, setModeNonce] = useState(0);
    const [reviewedTotal, setReviewedTotal] = useState(0);
    const [periodAwarded, setPeriodAwarded] = useState(false);

    const resetCardRevealSmooth = useCallback(() => {
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        setHasChecked(false);
        setWasCorrect(null);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setIsAnimatingFlip(true));
        });
    }, []);

    const handleChangeMode = useCallback((nextMode) => {
        setCardSettings((prev) => {
            const next = { ...prev, reviewType: nextMode };
            saveVocabCardSettings(next);
            return next;
        });
        setModeNonce((n) => n + 1);
        resetCardRevealSmooth();
    }, [resetCardRevealSmooth]);

    // Load REAL Kanji SRS & Grammar SRS from QuizKi services
    useEffect(() => {
        let mounted = true;
        setLoadingExtra(true);
        const threshold = Date.now() + getLearnAheadLimitMs();

        Promise.all([
            getSharedKanjiList().catch(() => []),
            userId ? getSharedKanjiSrs(userId).catch(() => ({})) : Promise.resolve({}),
            getSharedGrammarPointsList().catch(() => []),
            userId ? getSharedGrammarSrs(userId).catch(() => ({})) : Promise.resolve({}),
        ])
            .then(([kList, kSrs, gList, gSrs]) => {
                if (!mounted) return;
                const safeKSrs = kSrs || {};
                const safeGSrs = gSrs || {};
                setKanjiSrsMap(safeKSrs);
                setGrammarSrsMap(safeGSrs);
                setKanjiAllPool(kList || []);

                const dueK = (kList || []).filter((k) => {
                    const ch = k.character || k.literal;
                    const s = safeKSrs[k.id] || (ch ? safeKSrs[ch] : null) || (ch ? safeKSrs[`kanji_${ch}`] : null);
                    return s && isSrsCardDue(s, threshold);
                });
                const orderedK = orderReviewQueueReviewedFirst(dueK, {
                    getSrs: (k) => safeKSrs[k.id] || safeKSrs[k.character] || safeKSrs[`kanji_${k.character}`],
                });
                setKanjiQueue(orderedK.length > 0 ? orderedK : (kList || []).slice(0, 12));

                const mergedGrammar = (gList || []).map((g) => {
                    const s = safeGSrs[String(g.id)];
                    return s ? mergeSavedGrammarOverride(g, s) : g;
                });
                setGrammarAllPool(mergedGrammar);
                const dueG = mergedGrammar.filter((g) => {
                    const s = safeGSrs[String(g.id)];
                    return s && isSrsCardDue(s, threshold);
                });
                const orderedG = orderReviewQueueReviewedFirst(dueG, {
                    getSrs: (g) => safeGSrs[String(g.id)],
                });
                setGrammarQueue(orderedG.length > 0 ? orderedG : mergedGrammar.slice(0, 12));
            })
            .finally(() => {
                if (mounted) setLoadingExtra(false);
            });

        return () => { mounted = false; };
    }, [userId]);

    const kanjiDueCount = useMemo(() => {
        const threshold = Date.now() + getLearnAheadLimitMs();
        return kanjiQueue.filter((k) => {
            const ch = k.character || k.literal;
            const s = kanjiSrsMap[k.id] || (ch ? kanjiSrsMap[ch] : null);
            return s && isSrsCardDue(s, threshold);
        }).length;
    }, [kanjiQueue, kanjiSrsMap]);

    const grammarDueCount = useMemo(() => {
        const threshold = Date.now() + getLearnAheadLimitMs();
        return grammarQueue.filter((g) => {
            const s = grammarSrsMap[String(g.id)];
            return s && isSrsCardDue(s, threshold);
        }).length;
    }, [grammarQueue, grammarSrsMap]);

    const activeQueue = srsTab === 'vocab' ? vocabQueue : srsTab === 'kanji' ? kanjiQueue : grammarQueue;
    const activeIdx = indices[srsTab] || 0;
    const currentItem = activeQueue[activeIdx] || null;

    const normalizedVocabCard = useMemo(() => {
        if (srsTab !== 'vocab' || !currentItem) return null;
        return {
            ...currentItem,
            reading: currentItem.reading || currentItem.hiragana || '',
            hiragana: currentItem.hiragana || currentItem.reading || '',
            sinoVietnamese: currentItem.sinoVietnamese || currentItem.sinoViet || '',
        };
    }, [srsTab, currentItem]);

    // Normalized item for SrsTypingInput across Vocab / Kanji / Grammar
    const typingTargetCard = useMemo(() => {
        if (!currentItem) return null;
        if (srsTab === 'vocab') return normalizedVocabCard;
        if (srsTab === 'kanji') {
            return {
                ...currentItem,
                sinoVietnamese: currentItem.sinoVietnamese || currentItem.sinoViet || currentItem.hanViet || '',
                back: currentItem.meaningVi || currentItem.meaning || '',
            };
        }
        return {
            ...currentItem,
            front: currentItem.pattern || currentItem.title || '',
            back: currentItem.meaningShort || currentItem.meaning || currentItem.meaningFull || '',
        };
    }, [srsTab, currentItem, normalizedVocabCard]);

    const currentSrsObj = useMemo(() => {
        if (!currentItem) return null;
        if (srsTab === 'vocab') return currentItem;
        if (srsTab === 'kanji') {
            const ch = currentItem.character || currentItem.literal;
            return kanjiSrsMap[currentItem.id] || (ch ? kanjiSrsMap[ch] : null) || currentItem;
        }
        return grammarSrsMap[String(currentItem.id)] || currentItem;
    }, [srsTab, currentItem, kanjiSrsMap, grammarSrsMap]);

    const previews = useMemo(
        () => (currentSrsObj ? getCardPreviewIntervals(currentSrsObj, currentItem?.id) : { again: 1, hard: 10, good: 1440, easy: 5760 }),
        [currentSrsObj, currentItem?.id]
    );

    useEffect(() => {
        if (!soundEnabled || !currentItem) return;
        if (srsTab === 'vocab' && currentItem.front && !cardSettings.swapSides) {
            playGameAiVoice(stripOnlyFuriganaBrackets(currentItem.front), 'female');
        } else if (srsTab === 'kanji' && (currentItem.character || currentItem.literal)) {
            playGameAiVoice(currentItem.character || currentItem.literal, 'female');
        }
    }, [srsTab, activeIdx, currentItem?.id, currentItem?._requeuedAt, soundEnabled, cardSettings.swapSides]);

    const recordPeriodProgress = useCallback((nextTotal) => {
        if (!periodAwarded && nextTotal >= PERIOD_TARGET_CARDS) {
            setPeriodAwarded(true);
            if (soundEnabled) {
                sfxVictoryFanfare();
                playGameAiVoice('SRS復習の授業お疲れ様！記憶がしっかり定着しましたよ！', 'female');
            }
            onCompletePeriod?.({ reviewedCount: nextTotal });
        }
    }, [periodAwarded, soundEnabled, onCompletePeriod]);

    const handleInteractiveCheck = useCallback((res) => {
        const ok = Boolean(res?.isMatch);
        setHasChecked(true);
        setWasCorrect(ok);
        setIsAnimatingFlip(true);
        setIsFlipped(true);
    }, []);

    const handleRate = useCallback((rating) => {
        if (!currentItem) return;
        const ratedItem = currentItem;
        if (!isInteractiveMode && soundEnabled) {
            if (rating === 'again') sfxFailThud();
            else sfxComboHit(reviewedTotal + 2);
        }

        const now = Date.now();
        const xpGain = rating === 'again' ? 1 : rating === 'hard' ? 3 : rating === 'good' ? 6 : 10;

        // ZERO-FLASH ADVANCE: reset flip without transition + advance index FIRST!
        const nextTotal = reviewedTotal + 1;
        setReviewedTotal(nextTotal);
        resetCardRevealSmooth();
        setIndices((prev) => ({ ...prev, [srsTab]: (prev[srsTab] || 0) + 1 }));

        if (srsTab === 'vocab') {
            const res = calculateAnkiSRS(ratedItem, rating);
            const offsetMs = res.nextReviewOffsetMs !== undefined ? res.nextReviewOffsetMs : (res.interval * 60000);
            const fullVocabSrs = {
                srsInterval: res.interval,
                srsEase: res.ease,
                srsLearningStep: res.learningStep,
                srsIsLapsed: res.isLapsed,
                srsReps: res.reps,
                srsLapseCount: res.lapseCount,
                srsPrelapseInterval: res.prelapseInterval,
                srsState: res.state,
                interval: res.interval,
                ease: res.ease,
                learningStep: res.learningStep,
                isLapsed: res.isLapsed,
                reps: res.reps,
                lapseCount: res.lapseCount,
                prelapseInterval: res.prelapseInterval,
                state: res.state,
                nextReview: now + offsetMs,
                nextReview_back: now + offsetMs,
                lastReviewed: now,
                lastReviewed_back: now,
                seenCount: (ratedItem.seenCount || 0) + 1,
                masteryState: res.state === 'REVIEW' ? 'memorized' : 'learning',
                rating,
            };
            if (rating === 'again') {
                setVocabQueue((q) => [...q, { ...ratedItem, ...fullVocabSrs, _requeuedAt: now }]);
            }
            if (onRateVocabSrs && ratedItem.id) {
                Promise.resolve(onRateVocabSrs(ratedItem.id, fullVocabSrs)).catch(() => {});
            }
        } else if (srsTab === 'kanji') {
            const char = ratedItem.character || ratedItem.literal || '';
            const prevSrs = kanjiSrsMap[ratedItem.id] || (char ? kanjiSrsMap[char] : null) || ratedItem;
            const res = calculateAnkiSRS(prevSrs, rating);
            const offsetMs = res.nextReviewOffsetMs !== undefined ? res.nextReviewOffsetMs : (res.interval * 60000);
            const newSrs = cleanFirestoreData({
                id: ratedItem.id,
                character: char,
                interval: res.interval,
                ease: res.ease,
                nextReview: now + offsetMs,
                lastReview: now,
                reps: res.reps,
                learningStep: res.learningStep,
                isLapsed: res.isLapsed,
                lapseCount: res.lapseCount,
                prelapseInterval: res.prelapseInterval,
                state: res.state,
            });
            setKanjiSrsMap((prev) => ({ ...prev, [ratedItem.id]: newSrs, ...(char ? { [char]: newSrs } : {}) }));
            if (rating === 'again') {
                setKanjiQueue((q) => [...q, { ...ratedItem, _requeuedAt: now }]);
            }
            if (userId) {
                updateCachedUserSrs(userId, ratedItem.id, newSrs, char);
                if (db && appId) {
                    setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, String(ratedItem.id)), newSrs, { merge: true }).catch(() => {});
                    if (char && char !== String(ratedItem.id)) {
                        setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, char), newSrs, { merge: true }).catch(() => {});
                    }
                    setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, getTodayDateKey()), {
                        reviewsDone: increment(1),
                        cardsReviewed: increment(1),
                        jaReviewsDone: increment(1),
                        kanjiReviewsDone: increment(1),
                        lastUpdated: now,
                    }, { merge: true }).catch(() => {});
                }
                if (awardXP) awardXP(xpGain, 'srs_kanji');
                window.dispatchEvent(new Event('srs-updated'));
            }
        } else if (srsTab === 'grammar') {
            const gid = String(ratedItem.id);
            const prevSrs = grammarSrsMap[gid] || ratedItem;
            const res = calculateAnkiSRS(prevSrs, rating);
            const offsetMs = res.nextReviewOffsetMs !== undefined ? res.nextReviewOffsetMs : (res.interval * 60000);
            const newSrs = cleanFirestoreData({
                ...(prevSrs && typeof prevSrs === 'object' ? prevSrs : {}),
                interval: res.interval,
                ease: res.ease,
                nextReview: now + offsetMs,
                lastReview: now,
                reps: res.reps,
                learningStep: res.learningStep,
                isLapsed: res.isLapsed,
                lapseCount: res.lapseCount,
                prelapseInterval: res.prelapseInterval,
                state: res.state,
            });
            setGrammarSrsMap((prev) => ({ ...prev, [gid]: newSrs }));
            if (rating === 'again') {
                setGrammarQueue((q) => [...q, { ...ratedItem, _requeuedAt: now }]);
            }
            if (userId) {
                updateCachedUserGrammarSrs(userId, gid, newSrs);
                if (db && appId) {
                    setDoc(doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, gid), newSrs, { merge: true }).catch(() => {});
                    setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, getTodayDateKey()), {
                        grammarReviewsDone: increment(1),
                        reviewsDone: increment(1),
                        cardsReviewed: increment(1),
                        jaReviewsDone: increment(1),
                        lastUpdated: now,
                    }, { merge: true }).catch(() => {});
                }
                if (awardXP) awardXP(xpGain, 'srs_grammar');
                window.dispatchEvent(new Event('srs-updated'));
            }
        }

        recordPeriodProgress(nextTotal);
    }, [
        currentItem,
        isInteractiveMode,
        soundEnabled,
        reviewedTotal,
        resetCardRevealSmooth,
        srsTab,
        onRateVocabSrs,
        kanjiSrsMap,
        grammarSrsMap,
        userId,
        awardXP,
        recordPeriodProgress,
    ]);

    const canRateNow = isInteractiveMode ? hasChecked : isFlipped;

    // Keyboard Shortcuts: Space (Flip) & 1/2/3/4 (Rate once revealed/checked)
    useEffect(() => {
        const onKey = (e) => {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable || e.repeat || !currentItem) return;
            if (isInteractiveMode && !hasChecked) return;
            if (e.code === 'Space') {
                e.preventDefault();
                setIsAnimatingFlip(true);
                setIsFlipped((f) => !f);
            } else if (canRateNow) {
                if (e.key === '1') { e.preventDefault(); handleRate('again'); }
                else if (e.key === '2') { e.preventDefault(); handleRate('hard'); }
                else if (e.key === '3') { e.preventDefault(); handleRate('good'); }
                else if (e.key === '4') { e.preventDefault(); handleRate('easy'); }
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [currentItem, isInteractiveMode, hasChecked, canRateNow, handleRate]);

    const recommendedRating = wasCorrect === true ? 'good' : wasCorrect === false ? 'again' : null;
    const ratingButtons = [
        { id: 'again', keyHint: '1', label: 'Quên', sub: formatSrsMinutes(previews.again), cls: 'bg-rose-500 hover:bg-rose-400 border-rose-700 text-white' },
        { id: 'hard', keyHint: '2', label: 'Khó', sub: formatSrsMinutes(previews.hard), cls: 'bg-amber-500 hover:bg-amber-400 border-amber-700 text-white' },
        { id: 'good', keyHint: '3', label: 'Tốt', sub: formatSrsMinutes(previews.good), cls: 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 text-white' },
        { id: 'easy', keyHint: '4', label: 'Dễ', sub: formatSrsMinutes(previews.easy), cls: 'bg-sky-500 hover:bg-sky-400 border-sky-700 text-white' },
    ];

    const mcPool = srsTab === 'vocab'
        ? (vocabAllCards.length > 0 ? vocabAllCards : vocabQueue)
        : srsTab === 'kanji'
            ? (kanjiAllPool.length > 0 ? kanjiAllPool : kanjiQueue)
            : (grammarAllPool.length > 0 ? grammarAllPool : grammarQueue);

    return (
        <div className="space-y-3 animate-fade-in">
            {/* Top Bar: 3 SRS Pillars + 3 Review Modes + Period Progress */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                {!hideTabBar ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {[
                            { id: 'vocab', icon: BookOpen, label: 'Từ vựng', due: vocabIsDue ? vocabDueCards.length : 0 },
                            { id: 'kanji', icon: Languages, label: 'Kanji', due: kanjiDueCount },
                            { id: 'grammar', icon: GraduationCap, label: 'Ngữ pháp', due: grammarDueCount },
                        ].map((tb) => {
                            const Icon = tb.icon;
                            const active = srsTab === tb.id;
                            return (
                                <button
                                    key={tb.id}
                                    type="button"
                                    onClick={() => { setSrsTab(tb.id); resetCardRevealSmooth(); }}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                        active
                                            ? 'bg-sky-600 text-white shadow'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <Icon className="w-3.5 h-3.5" />
                                    <span>{tb.label}</span>
                                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                                        active ? 'bg-white/25 text-white' : tb.due > 0 ? 'bg-rose-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                                    }`}>
                                        {tb.due}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <span className="text-xs font-black text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5">
                        {srsTab === 'kanji' ? '🈳 Kanji SRS thật (đồng bộ kanjiSRS)' : '📐 Ngữ pháp SRS thật (đồng bộ grammarSRS)'}
                    </span>
                )}

                <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {SCHOOL_SRS_MODES.map((m) => {
                            const Icon = m.icon;
                            const active = reviewType === m.id;
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => handleChangeMode(m.id)}
                                    className={`px-2 py-1 rounded-lg text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition-all ${
                                        active
                                            ? 'bg-emerald-500 text-white shadow-xs'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <Icon className="w-3 h-3" />
                                    <span>{m.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                        periodAwarded
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-400'
                            : 'bg-amber-50 dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-slate-700'
                    }`}>
                        <Repeat2 className="w-3.5 h-3.5" />
                        {periodAwarded ? `✓ Xong (${reviewedTotal})` : `${reviewedTotal}/${PERIOD_TARGET_CARDS}`}
                    </span>
                </div>
            </div>

            {loadingExtra && srsTab !== 'vocab' ? (
                <div className="py-12 text-center space-y-2 text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-500" />
                    <p className="text-xs font-bold">Đang đồng bộ bộ thẻ SRS thật từ QuizKi...</p>
                </div>
            ) : !currentItem ? (
                <div className="py-10 text-center space-y-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 p-4">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                    <h4 className="text-sm font-black text-emerald-800 dark:text-emerald-200">
                        Tuyệt vời! Bạn đã ôn hết hàng đợi {srsTab === 'vocab' ? 'Từ vựng' : srsTab === 'kanji' ? 'Kanji' : 'Ngữ pháp'} SRS!
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                        Chuyển sang mục SRS còn lại ở phía trên hoặc hoàn thành tiết học nhé!
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {srsTab === 'vocab' && normalizedVocabCard ? (
                        <div className="max-w-xl mx-auto">
                            <Flashcard
                                key={`${normalizedVocabCard.id || activeIdx}_${normalizedVocabCard._requeuedAt || 0}_${reviewType}_${modeNonce}`}
                                card={normalizedVocabCard}
                                cardSettings={cardSettings}
                                isFlipped={isFlipped}
                                hasCheckedTyping={isInteractiveMode ? hasChecked : undefined}
                                onFlip={() => {
                                    if (isInteractiveMode && !hasChecked) return;
                                    setIsAnimatingFlip(true);
                                    setIsFlipped((f) => !f);
                                }}
                                variant="default"
                                transitionEnabled={isAnimatingFlip}
                                showFlipHint={!isInteractiveMode && !isFlipped}
                            />
                        </div>
                    ) : srsTab === 'kanji' ? (
                        <div
                            key={`${currentItem.id || activeIdx}_${currentItem._requeuedAt || 0}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => { if (!isInteractiveMode || hasChecked) setIsFlipped((f) => !f); }}
                            onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && (!isInteractiveMode || hasChecked)) { e.preventDefault(); setIsFlipped((f) => !f); } }}
                            className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 hover:border-sky-400 cursor-pointer text-center space-y-3 transition-all min-h-[190px] flex flex-col justify-center"
                        >
                            <div className="flex items-center justify-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-black">
                                    {currentItem.level || 'KANJI'}
                                </span>
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); playGameAiVoice(currentItem.character || currentItem.literal, 'female'); }}
                                    className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 cursor-pointer"
                                >
                                    <Volume2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <p className="text-6xl font-japanese font-black text-slate-900 dark:text-white leading-none">
                                {currentItem.character || currentItem.literal}
                            </p>
                            {!isFlipped ? (
                                !isInteractiveMode && (
                                    <p className="text-xs font-bold text-slate-400 inline-flex items-center justify-center gap-1">
                                        <RotateCw className="w-3.5 h-3.5" /> Chạm thẻ (hoặc Space) để lật xem Hán Việt, Âm On/Kun & Nghĩa
                                    </p>
                                )
                            ) : (
                                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5 animate-fade-in">
                                    <p className="text-sm font-black text-amber-600 dark:text-amber-300 uppercase">
                                        {currentItem.sinoViet || currentItem.hanViet || ''} • <span className="text-emerald-700 dark:text-emerald-300 normal-case">{currentItem.meaningVi || currentItem.meaning}</span>
                                    </p>
                                    <p className="text-xs font-japanese font-bold text-sky-700 dark:text-sky-300">
                                        {currentItem.onyomi ? `音: ${currentItem.onyomi}` : ''} {currentItem.kunyomi ? `• 訓: ${currentItem.kunyomi}` : ''}
                                    </p>
                                    {(currentItem.userMnemonic || currentItem.mnemonic) && (
                                        <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                                            💡 {currentItem.userMnemonic || currentItem.mnemonic}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div
                            key={`${currentItem.id || activeIdx}_${currentItem._requeuedAt || 0}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => { if (!isInteractiveMode || hasChecked) setIsFlipped((f) => !f); }}
                            onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && (!isInteractiveMode || hasChecked)) { e.preventDefault(); setIsFlipped((f) => !f); } }}
                            className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer text-center space-y-3 transition-all min-h-[190px] flex flex-col justify-center"
                        >
                            <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black mx-auto">
                                {currentItem.level || 'JLPT'} • NGỮ PHÁP SRS
                            </span>
                            <p className="text-2xl sm:text-3xl font-japanese font-black text-slate-900 dark:text-white">
                                {currentItem.pattern || currentItem.title}
                            </p>
                            {!isFlipped ? (
                                !isInteractiveMode && (
                                    <p className="text-xs font-bold text-slate-400 inline-flex items-center justify-center gap-1">
                                        <RotateCw className="w-3.5 h-3.5" /> Chạm thẻ (hoặc Space) để lật xem Cấu trúc, Ý nghĩa & Ví dụ
                                    </p>
                                )
                            ) : (
                                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-left max-w-lg mx-auto animate-fade-in">
                                    <p className="text-sm font-black text-emerald-700 dark:text-emerald-300 text-center">
                                        {currentItem.meaningShort || currentItem.meaning || currentItem.meaningFull}
                                    </p>
                                    {(currentItem.structure || currentItem.structureText) && (
                                        <p className="text-xs font-japanese font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-slate-900 px-2.5 py-1 rounded-lg text-center">
                                            {typeof currentItem.structure === 'string' ? currentItem.structure : currentItem.structureText}
                                        </p>
                                    )}
                                    {Array.isArray(currentItem.examples) && currentItem.examples[0] && (
                                        <div className="text-xs pt-1 flex items-start justify-between gap-2">
                                            <div>
                                                <p className="font-japanese font-bold text-slate-800 dark:text-slate-100">
                                                    <FuriganaText text={currentItem.examples[0].ja || currentItem.examples[0].jp || ''} compact />
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {currentItem.examples[0].vi || currentItem.examples[0].meaning || ''}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    const raw = currentItem.examples[0].ja || currentItem.examples[0].jp || '';
                                                    playGameAiVoice(stripOnlyFuriganaBrackets(raw), 'female');
                                                }}
                                                className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 cursor-pointer shrink-0"
                                            >
                                                <Volume2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Interactive Mode Panels: Typing OR Multiple Choice */}
                    {reviewType === 'typing' && typingTargetCard && (
                        <SrsTypingInput
                            resetKey={`${srsTab}_${currentItem.id}_${activeIdx}_${currentItem._requeuedAt || 0}_${modeNonce}`}
                            card={typingTargetCard}
                            isFlipped={isFlipped}
                            isReversed={srsTab === 'vocab' && Boolean(cardSettings.swapSides)}
                            expectedLanguage={srsTab === 'kanji' ? 'sino' : (srsTab === 'vocab' && cardSettings.swapSides ? 'ja' : 'vi')}
                            onCheck={handleInteractiveCheck}
                            onFlip={() => { setIsAnimatingFlip(true); setIsFlipped(true); }}
                            placeholder={
                                srsTab === 'kanji'
                                    ? 'Nhập âm Hán Việt hoặc nghĩa chữ Kanji (hỗ trợ Telex)...'
                                    : (srsTab === 'vocab' && cardSettings.swapSides
                                        ? 'Nhập từ tiếng Nhật (Kanji / Hiragana)...'
                                        : 'Nhập nghĩa tiếng Việt (hỗ trợ Telex)...')
                            }
                        />
                    )}

                    {reviewType === 'multiple_choice' && (
                        <SrsMultipleChoicePanel
                            type={srsTab}
                            card={srsTab === 'vocab' ? normalizedVocabCard : currentItem}
                            pool={mcPool}
                            swapSides={srsTab === 'vocab' && Boolean(cardSettings.swapSides)}
                            cardIndex={activeIdx}
                            undoNonce={modeNonce + (currentItem._requeuedAt ? 1 : 0)}
                            isFlipped={isFlipped}
                            showFurigana={cardSettings.front?.furigana !== false}
                            onCheck={handleInteractiveCheck}
                        />
                    )}

                    {/* Reveal button (Flashcard mode) OR 4-Button SRS Rating Bar */}
                    {!canRateNow ? (
                        reviewType === 'flashcard' && (
                            <button
                                type="button"
                                onClick={() => { setIsAnimatingFlip(true); setIsFlipped(true); }}
                                className="w-full py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 border-b-4 border-sky-800 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <RotateCw className="w-4 h-4" /> Lật đáp án & Chấm SRS (Phím Space)
                            </button>
                        )
                    ) : (
                        <div className="grid grid-cols-4 gap-2 animate-fade-in">
                            {ratingButtons.map((btn) => (
                                <button
                                    key={btn.id}
                                    type="button"
                                    onClick={() => handleRate(btn.id)}
                                    className={`py-2 px-1 rounded-xl border-b-4 active:translate-y-0.5 font-black text-xs flex flex-col items-center justify-center cursor-pointer transition-all ${btn.cls} ${
                                        recommendedRating === btn.id ? 'ring-2 ring-offset-2 ring-amber-400 dark:ring-offset-slate-900 scale-[1.03]' : ''
                                    }`}
                                >
                                    <span><span className="hidden sm:inline opacity-75 mr-1 font-mono">[{btn.keyHint}]</span>{btn.label}</span>
                                    <span className="text-[10px] opacity-90 font-semibold">{btn.sub}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {periodAwarded && (
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 text-center flex items-center justify-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> Đã hoàn thành mục tiêu tiết Ôn SRS! Bạn có thể ôn thêm thoải mái hoặc đóng lớp bất cứ lúc nào.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default JapanSchoolSrsPeriod;
