import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { flushSync } from 'react-dom';
import LoadingIndicator from '../ui/LoadingIndicator';
import { useNavigate, useLocation } from 'react-router-dom';
import { Calendar, Clock, Target, ChevronLeft, RotateCcw, RotateCw, BarChart3, Cpu, Play, Zap } from 'lucide-react'
import useMobileKeyboardViewport from '../../hooks/useMobileKeyboardViewport';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import SrsTypingInput from '../srs/SrsTypingInput';
import SrsMultipleChoicePanel from '../srs/SrsMultipleChoicePanel';
import SrsModeSelectModal from '../srs/SrsModeSelectModal';
import { db, appId } from '../../config/firebase';
import { collection, getDocs, doc, setDoc, increment, deleteDoc } from 'firebase/firestore'
import { getAuth } from 'firebase/auth';
import { getSharedKanjiList, getSharedKanjiSrs, getCachedKanjiList, getCachedUserSrsData, updateCachedUserSrs, revertCachedUserSrs, subscribeKanjiSrs, removePendingKanjiSync, syncPendingKanjiSrs } from '../../utils/kanjiService';
import { cleanFirestoreData } from '../../utils/firestoreHelpers';
import { getJotobaKanjiData } from '../../data/jotobaKanjiData';

import { logKanjiActivity } from '../../utils/kanjiHistory';
import { formatCountdown, getCardState, calculateAnkiSRS, getCardPreviewIntervals, parseNextReviewMs, isSrsCardDue, isLeechCard, getLearnAheadLimitMs, DEFAULT_LEARN_AHEAD_MINS } from '../../utils/srs';
import { orderReviewQueueReviewedFirst } from '../../utils/srsReviewQueue';
import SRSForecastChart from '../ui/SRSForecastChart';
import LeechManagerModal from '../ui/LeechManagerModal';
import { flashCorrect, launchFanfare } from '../../utils/celebrations'
import { playFlipSound } from '../../utils/soundEffects';
import { TopTabBar, SrsPrewarmLoader, InlineMnemonicEditor, SrsCountdownTimer } from '../ui';
import { KANJI_TABS } from '../../config/tabs';
import useMenuTransition from '../../hooks/useMenuTransition';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Lấy interval preview cho mỗi nút đánh giá (hiển thị cho user)
 */
const getPreviewIntervals = (srs, cardId = null) => {
    return getCardPreviewIntervals(srs, cardId);
};

const formatInterval = (minutes, t = (k, f) => f) => {
    if (!t) return `${minutes}m`;
    if (minutes === 0) return t('intervals.now', t('intervals.rightNow', 'ngay lập tức'));
    if (minutes < 60) {
        const pattern = t('intervals.minutes', '{n} phút', { n: minutes });
        const res = typeof pattern === 'string' && pattern.includes('{n}') ? pattern.replace('{n}', minutes) : (typeof pattern === 'string' ? pattern : `${minutes} phút`);
        return res.replace(/\{n\}/g, '').trim();
    }
    if (minutes < 1440) {
        const hrs = Math.round(minutes / 60);
        const pattern = t('intervals.hours', '{n} giờ', { n: hrs });
        const res = typeof pattern === 'string' && pattern.includes('{n}') ? pattern.replace('{n}', hrs) : (typeof pattern === 'string' ? pattern : `${hrs} giờ`);
        return res.replace(/\{n\}/g, '').trim();
    }
    const days = minutes / 1440;
    if (minutes < 43200) {
        const dStr = days < 2 ? Number(days.toFixed(1)) : Math.round(days);
        const pattern = t('intervals.days', '{n} ngày', { n: dStr });
        const res = typeof pattern === 'string' && pattern.includes('{n}') ? pattern.replace('{n}', dStr) : (typeof pattern === 'string' ? pattern : `${dStr} ngày`);
        return res.replace(/\{n\}/g, '').trim();
    }
    const months = days / 30;
    if (months < 12) {
        const mStr = Number(months.toFixed(1));
        const pattern = t('intervals.months', '{n} tháng', { n: mStr });
        const res = typeof pattern === 'string' && pattern.includes('{n}') ? pattern.replace('{n}', mStr) : (typeof pattern === 'string' ? pattern : `${mStr} tháng`);
        return res.replace(/\{n\}/g, '').trim();
    }
    const yStr = Number((days / 365).toFixed(1));
    const pattern = t('intervals.years', '{n} năm', { n: yStr });
    const res = typeof pattern === 'string' && pattern.includes('{n}') ? pattern.replace('{n}', yStr) : (typeof pattern === 'string' ? pattern : `${yStr} năm`);
    return res.replace(/\{n\}/g, '').trim();
};

// ==================== MAIN COMPONENT ====================
const KanjiReviewScreen = ({ awardXP, setIsReviewActive, isAdmin = false }) => {
    const userId = getAuth().currentUser?.uid;
    const fadeWholePage = useMenuTransition();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const [isEditingInlineMnemonic, setIsEditingInlineMnemonic] = useState(false);
    const [kanjiList, setKanjiList] = useState(() => getCachedKanjiList() || []);
    const [srsData, setSrsData] = useState(() => (userId ? getCachedUserSrsData(userId) || {} : {}));
    const [loading, setLoading] = useState(() => {
        const hasKanji = !!getCachedKanjiList();
        const hasSrs = userId ? !!getCachedUserSrsData(userId) : true;
        return !(hasKanji && hasSrs);
    });
    const [reviewMode, setReviewMode] = useState(false);
    const [reviewQueue, setReviewQueue] = useState([]);
    const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [hasCheckedTyping, setHasCheckedTyping] = useState(false);
    const [reviewHistory, setReviewHistory] = useState([]);
    const [isAnimatingFlip, setIsAnimatingFlip] = useState(true);
    const [slideDirection, setSlideDirection] = useState('');
    const [reviewUndoNonce, setReviewUndoNonce] = useState(0);
    const [showModeModal, setShowModeModal] = useState(false);
    const pendingModeCardsRef = useRef(null);

    useEffect(() => {
        if (setIsReviewActive) {
            setIsReviewActive(reviewMode);
        }
        return () => {
            if (setIsReviewActive) {
                setIsReviewActive(false);
            }
        };
    }, [reviewMode, setIsReviewActive]);
    const [kanjiSwapSides, setKanjiSwapSides] = useState(() => {
        try {
            return localStorage.getItem('quizki_kanji_swap_sides') === 'true';
        } catch (_) {
            return false;
        }
    });
    const normalizeKanjiReviewType = (val) => {
        if (val === 'typing' || val === 'multiple_choice' || val === 'flashcard') return val;
        return 'flashcard';
    };

    const [reviewModeType, setReviewModeType] = useState(() => {
        try {
            return normalizeKanjiReviewType(localStorage.getItem('quizki_kanji_review_type'));
        } catch (_) {
            return 'flashcard';
        }
    });

    const typingMode = reviewModeType === 'typing';
    const multipleChoiceMode = reviewModeType === 'multiple_choice';
    const isQuizOrTyping = typingMode || multipleChoiceMode;
    const { isMobileTyping, containerStyle: mobileTypingStyle, cardAreaStyle: mobileTypingCardStyle } = useMobileKeyboardViewport(
        reviewMode && typingMode,
        { isAnswerRevealed: isFlipped || hasCheckedTyping }
    );

    useEffect(() => {
        setHasCheckedTyping(false);
    }, [currentReviewIndex, reviewMode, reviewModeType]);

    const toggleKanjiSwapSides = () => {
        setKanjiSwapSides(prev => {
            const next = !prev;
            try {
                localStorage.setItem('quizki_kanji_swap_sides', String(next));
            } catch (_) { }
            return next;
        });
    };

    useEffect(() => {
        try {
            localStorage.setItem('quizki_kanji_review_type', reviewModeType);
        } catch (_) { }
    }, [reviewModeType]);

    // Đồng bộ lập tức chế độ ôn tập Kanji (Flashcard / Trắc nghiệm / Typing) vào state và localStorage
    const applyReviewModeType = useCallback((mode) => {
        const normalized = typeof mode === 'boolean'
            ? (mode ? 'typing' : 'flashcard')
            : normalizeKanjiReviewType(mode);
        try {
            localStorage.setItem('quizki_kanji_review_type', normalized);
        } catch (_) {}
        setReviewModeType(normalized);
    }, []);

    const sessionXpRef = useRef(0);
    const completedCardIds = useRef(new Set());
    const activeReviewCardIds = useRef(new Set());

    // Flush session XP and sync when user leaves app or switches tabs on mobile
    useEffect(() => {
        const handleFlushOnLeave = () => {
            if (sessionXpRef.current > 0 && awardXP) {
                const xp = sessionXpRef.current;
                sessionXpRef.current = 0;
                try {
                    const p = awardXP(xp);
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                } catch (_) {}
            }
        };

        window.addEventListener('pagehide', handleFlushOnLeave);
        const handleVisChange = () => {
            if (document.visibilityState === 'hidden') {
                handleFlushOnLeave();
            } else if (document.visibilityState === 'visible') {
                setDashboardTick(Date.now());
            }
        };
        document.addEventListener('visibilitychange', handleVisChange);

        return () => {
            window.removeEventListener('pagehide', handleFlushOnLeave);
            document.removeEventListener('visibilitychange', handleVisChange);
        };
    }, [awardXP]);

    const [dashboardTick, setDashboardTick] = useState(Date.now());
    useEffect(() => {
        // Refresh due status on client timer; cloud sync runs live via subscribeKanjiSrs onSnapshot
        if (reviewMode) return;
        const interval = setInterval(() => {
            setDashboardTick(Date.now());
        }, 30000);
        return () => clearInterval(interval);
    }, [reviewMode]);

    const reviewModeRef = useRef(false);
    // Track cards with pending Firestore writes to prevent onSnapshot from overwriting optimistic updates
    const pendingWriteIds = useRef(new Set());
    const intervalCacheRef = useRef({});
    const isRatingProcessingRef = useRef(false);
    const lastRatedCardIdRef = useRef(null);
    const lastRatedTimeRef = useRef(0);
    const writeSeqRef = useRef({});
    const writeChainRef = useRef({});

    useEffect(() => {
        reviewModeRef.current = reviewMode;
    }, [reviewMode]);

    const [showLeechManager, setShowLeechManager] = useState(false);
    const leechKanjiItems = useMemo(() => kanjiList.filter(k => isLeechCard(srsData[k.id]) || isLeechCard(k)), [kanjiList, srsData]);

    const handleResetKanjiLeech = (item) => {
        if (!item || !item.id) return;
        setSrsData(prev => ({
            ...prev,
            [item.id]: {
                ...(prev[item.id] || {}),
                lapseCount: 0,
                srsLapseCount: 0
            }
        }));
    };

    useEffect(() => {
        let isMounted = true;
        const safetyTimer = setTimeout(() => {
            if (isMounted) setLoading(false);
        }, 15000);

        // Set up real-time listener for SRS data FIRST so getSharedKanjiSrs reuses its active snapshot stream
        let unsubSrs = () => { };
        if (userId) {
            syncPendingKanjiSrs(userId);
            unsubSrs = subscribeKanjiSrs(userId, (freshSrs) => {
                if (!isMounted) return;
                if (reviewModeRef.current) {
                    // During review: merge fresh data but PRESERVE optimistic updates
                    // for cards that have pending Firestore writes
                    setSrsData(prev => {
                        const merged = { ...freshSrs };
                        pendingWriteIds.current.forEach(id => {
                            if (prev[id]) {
                                merged[id] = prev[id]; // keep our optimistic value
                            }
                        });
                        return merged;
                    });
                } else {
                    setSrsData(freshSrs);
                }
            });
        }

        const load = async () => {
            try {
                const [kanjiData, srs] = await Promise.all([
                    getSharedKanjiList(),
                    userId ? getSharedKanjiSrs(userId) : Promise.resolve({})
                ]);
                if (isMounted) {
                    setKanjiList(kanjiData);
                    if (userId && srs) {
                        setSrsData(srs);
                    }
                }
            } catch (e) {
                console.error('Error loading data:', e);
            } finally {
                clearTimeout(safetyTimer);
                if (isMounted) setLoading(false);
            }
        };

        load();

        return () => {
            isMounted = false;
            clearTimeout(safetyTimer);
            unsubSrs();
        };
    }, [userId]);

    const kanjiMap = useMemo(() => {
        const map = new Map();
        (kanjiList || []).forEach(k => {
            if (k.id) map.set(k.id, k);
            if (k.character) map.set(k.character, k);
        });
        return map;
    }, [kanjiList]);

    // Canonicalize SRS data: group all aliases by kanji character and resolve the latest review
    const canonicalSrsMap = useMemo(() => {
        const charMap = new Map();
        Object.entries(srsData || {}).forEach(([key, srs]) => {
            if (!srs || typeof srs !== 'object') return;
            const doc = kanjiMap.get(key) || (srs.id ? kanjiMap.get(srs.id) : null);
            const char = srs.character 
                || doc?.character 
                || (key.length === 1 ? key : (key.startsWith('kanji_') ? key.replace('kanji_', '') : null));
            if (!char) return;

            const existing = charMap.get(char);
            if (!existing) {
                charMap.set(char, { ...srs, character: char, _sourceKey: key, _docId: doc?.id || srs.id || key });
            } else {
                const nextReview = Math.max(existing.nextReview || 0, srs.nextReview || 0, existing.nextReview_back || 0, srs.nextReview_back || 0);
                const lastReview = Math.max(existing.lastReview || 0, srs.lastReview || 0, existing.lastReviewed || 0, srs.lastReviewed || 0);
                const reps = Math.max(existing.reps || 0, srs.reps || 0);
                const state = (existing.state === 'REVIEW' || srs.state === 'REVIEW') ? 'REVIEW' : (srs.state || existing.state);
                const primary = (srs.lastReview || 0) >= (existing.lastReview || 0) ? srs : existing;
                charMap.set(char, {
                    ...existing,
                    ...primary,
                    character: char,
                    nextReview,
                    lastReview,
                    reps,
                    state,
                    _sourceKey: primary._sourceKey || key,
                    _docId: doc?.id || existing._docId || srs.id || key
                });
            }
        });
        return charMap;
    }, [srsData, kanjiMap]);

    const dueKanji = useMemo(() => {
        const now = dashboardTick;
        const threshold = now + getLearnAheadLimitMs();
        const dueList = [];
        const seenChars = new Set();

        canonicalSrsMap.forEach((srs, char) => {
            if (!srs || !isSrsCardDue(srs, threshold)) return;
            if (seenChars.has(char)) return;
            seenChars.add(char);

            const doc = kanjiMap.get(char) || kanjiMap.get(srs._sourceKey) || kanjiMap.get(srs._docId);
            const jData = getJotobaKanjiData(char);
            const cardItem = {
                id: doc?.id || srs._docId || srs._sourceKey || char,
                character: char,
                sinoViet: doc?.sinoViet || jData?.sinoViet || '',
                meaning: doc?.meaning || jData?.meaningVi || (jData?.meanings || []).join(', ') || '',
                meaningVi: doc?.meaningVi || jData?.meaningVi || '',
                onyomi: doc?.onyomi || (jData?.onyomi || []).join('、') || '',
                kunyomi: doc?.kunyomi || (jData?.kunyomi || []).join('、') || '',
                level: doc?.level || jData?.level || 'N5',
                strokeCount: doc?.strokeCount || jData?.stroke_count || 0,
                ...(doc || {})
            };
            dueList.push(cardItem);
        });

        (kanjiList || []).forEach(k => {
            const char = k.character || k.literal;
            if (!char || seenChars.has(char)) return;
            const srs = canonicalSrsMap.get(char) || canonicalSrsMap.get(k.id);
            if (!srs || !isSrsCardDue(srs, threshold)) return;
            seenChars.add(char);
            dueList.push(k);
        });

        return dueList;
    }, [kanjiList, kanjiMap, canonicalSrsMap, dashboardTick]);

    const nextDueKanjiInfo = useMemo(() => {
        let earliest = Infinity;
        const now = dashboardTick;
        canonicalSrsMap.forEach(srs => {
            if (!srs) return;
            const next = parseNextReviewMs(srs.nextReview || srs.nextReview_back || srs.lastReviewed);
            if (next > now && next < earliest) {
                earliest = next;
            }
        });
        return earliest === Infinity ? 0 : earliest;
    }, [canonicalSrsMap, dashboardTick]);

    const savedSessionInfo = null;

    const stats = useMemo(() => {
        let hasNoSRS = 0, learning = 0, shortTerm = 0, longTerm = 0, expert = 0;
        let totalReps = 0;
        const reviewDays = new Set();

        canonicalSrsMap.forEach(srs => {
            if (!srs) return;
            const interval = srs.interval || 0;
            const reps = srs.reps || 0;
            const state = getCardState(srs);
            totalReps += reps;

            if (state === 'learning' || state === 'LEARNING' || state === 'relearning' || state === 'RELEARNING') {
                if (reps > 0 || srs.lastReview) {
                    learning++;
                } else {
                    hasNoSRS++;
                }
            } else if (state === 'new' || state === 'NEW') {
                if (reps > 0 || srs.lastReview) {
                    learning++;
                } else {
                    hasNoSRS++;
                }
            } else {
                const isLegacyMinute = interval >= 1440;
                const daysInterval = isLegacyMinute ? (interval / 1440) : interval;
                if (daysInterval >= 21) expert++;
                else if (daysInterval >= 7) longTerm++;
                else shortTerm++;
            }
            if (srs.lastReview) {
                const d = new Date(srs.lastReview);
                reviewDays.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
            }
        });

        let streak = 0;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        let checkDate = new Date(today);
        const todayKey = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
        if (!reviewDays.has(todayKey)) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayKey = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
            if (reviewDays.has(yesterdayKey)) { streak = 1; checkDate.setDate(checkDate.getDate() - 1); }
        } else { streak = 1; checkDate.setDate(checkDate.getDate() - 1); }
        if (streak > 0) {
            while (true) {
                const key = `${checkDate.getFullYear()}-${checkDate.getMonth()}-${checkDate.getDate()}`;
                if (reviewDays.has(key)) { streak++; checkDate.setDate(checkDate.getDate() - 1); } else break;
            }
        }

        return {
            dueToday: dueKanji.length, newCards: hasNoSRS, learning, shortTerm, longTerm, expert,
            totalReps, totalReviewed: canonicalSrsMap.size - hasNoSRS,
            daysStudied: reviewDays.size, kanjiLearned: canonicalSrsMap.size, streak,
        };
    }, [canonicalSrsMap, dueKanji]);

    const forecastItems = useMemo(() => {
        return (kanjiList || []).map(k => {
            const char = k.character || k.literal;
            const srs = canonicalSrsMap.get(char) || canonicalSrsMap.get(k.id) || srsData[k.id];
            return {
                id: k.id,
                state: srs?.state,
                nextReview: srs?.nextReview || srs?.nextReview_back || 0,
                nextReview_back: srs?.nextReview_back || srs?.nextReview || 0,
                reps: srs?.reps || 0,
                interval: srs?.interval || 0,
                learningStep: srs?.learningStep,
                isDue: srs ? isSrsCardDue(srs, dashboardTick + getLearnAheadLimitMs()) : false
            };
        });
    }, [kanjiList, canonicalSrsMap, srsData, dashboardTick]);

    const [nextReviewText, setNextReviewText] = useState(null);
    const [isNextReviewCountdown, setIsNextReviewCountdown] = useState(false);
    const [nextRoundCount, setNextRoundCount] = useState(0);

    useEffect(() => {
        const getNextReviewInfo = () => {
            const now = Date.now();
            let earliest = Infinity;
            const futureEntries = [];
            Object.values(srsData || {}).forEach(srs => {
                if (!srs) return;
                const next = parseNextReviewMs(srs.nextReview || srs.nextReview_back || srs.lastReviewed);
                if (next > now) { futureEntries.push(next); if (next < earliest) earliest = next; }
            });
            if (earliest === Infinity) return null;
            const earliestMinute = new Date(earliest); earliestMinute.setSeconds(59, 999);
            return { timestamp: earliest, count: futureEntries.filter(t => t <= earliestMinute.getTime()).length };
        };
        const updateCountdown = () => {
            const info = getNextReviewInfo();
            if (!info) { setNextReviewText(null); setIsNextReviewCountdown(false); setNextRoundCount(0); return; }
            const result = formatCountdown(info.timestamp);
            if (!result) { setNextReviewText(null); setIsNextReviewCountdown(false); setNextRoundCount(0); return; }
            setNextReviewText(result.text); setIsNextReviewCountdown(result.isCountdown); setNextRoundCount(info.count);
        };
        updateCountdown();
        const interval = setInterval(updateCountdown, 10000);
        return () => clearInterval(interval);
    }, [srsData]);

    const [lastTick, setLastTick] = useState(Date.now());

    const getLearningCardsWaiting = useCallback(() => {
        const now = Date.now();
        const learnAheadMs = getLearnAheadLimitMs();
        const seenChars = new Set();
        const waitingList = [];

        // Identify all cards currently present in the queue from currentReviewIndex onwards
        const upcomingKeys = new Set();
        (reviewQueue || []).slice(currentReviewIndex).forEach(c => {
            if (c.character) upcomingKeys.add(c.character);
            if (c.id) upcomingKeys.add(String(c.id));
        });

        Object.entries(srsData || {}).forEach(([key, srs]) => {
            if (!srs) return;

            const doc = kanjiMap.get(key);
            const char = doc?.character || (key.length === 1 ? key : (key.startsWith('kanji_') ? key.replace('kanji_', '') : null));
            if (!char) return;

            // Canonical character deduplication: each Kanji character can only appear once in waiting list
            if (seenChars.has(char)) return;
            seenChars.add(char);

            const stateStr = (srs.state || srs.srsState || '').toUpperCase();
            if (stateStr === 'REVIEW') return;

            // Check completed cards by char, doc id, or key
            if (completedCardIds.current.has(char) || (doc?.id && completedCardIds.current.has(String(doc.id))) || completedCardIds.current.has(key)) {
                return;
            }

            // Exclude cards already in the upcoming review queue!
            if (upcomingKeys.has(char) || (doc?.id && upcomingKeys.has(String(doc.id))) || upcomingKeys.has(key)) {
                return;
            }

            const nextReviewVal = srs.nextReview || srs.nextReview_back;
            if (!nextReviewVal) return;
            const reviewTime = parseNextReviewMs(nextReviewVal);
            if (reviewTime === 0) return;

            const diff = reviewTime - now;
            // Cards due now (diff <= 0) or within learn ahead window
            if (diff <= learnAheadMs && diff >= -7 * 24 * 60 * 60 * 1000) {
                waitingList.push({
                    id: doc?.id || key,
                    character: char,
                    nextReview: reviewTime
                });
            }
        });

        return waitingList;
    }, [srsData, kanjiMap, reviewQueue, currentReviewIndex]);

    const createKanjiCardFromWaiting = useCallback((itemId) => {
        const fullCard = kanjiMap.get(itemId);
        if (!fullCard) return null;
        const localSrs = srsData[itemId] || (fullCard.character ? srsData[fullCard.character] : null) || (fullCard.id ? srsData[fullCard.id] : null);
        return {
            ...fullCard,
            userMnemonic: localSrs?.userMnemonic || localSrs?.mnemonic || fullCard.userMnemonic || fullCard.mnemonic || '',
            mnemonic: localSrs?.mnemonic || localSrs?.userMnemonic || fullCard.mnemonic || fullCard.userMnemonic || '',
            srsInterval: localSrs ? localSrs.interval : fullCard.srsInterval,
            srsEase: localSrs ? localSrs.ease : fullCard.srsEase,
            srsLearningStep: localSrs ? localSrs.learningStep : fullCard.srsLearningStep,
            srsIsLapsed: localSrs ? localSrs.isLapsed : fullCard.srsIsLapsed,
            srsReps: localSrs ? localSrs.reps : fullCard.srsReps,
            srsLapseCount: localSrs ? localSrs.lapseCount : fullCard.srsLapseCount,
            srsPrelapseInterval: localSrs ? localSrs.prelapseInterval : fullCard.srsPrelapseInterval,
            srsState: localSrs ? localSrs.state : fullCard.srsState,
            nextReview_back: localSrs ? (localSrs.nextReview_back instanceof Date ? localSrs.nextReview_back : new Date(localSrs.nextReview_back)) : fullCard.nextReview_back,
            lastReviewed: localSrs ? localSrs.lastReviewed : fullCard.lastReviewed
        };
    }, [kanjiMap, srsData]);

    const handleStudyAhead = useCallback(() => {
        const waiting = getLearningCardsWaiting();
        if (waiting.length === 0) return;
        const sortedWaiting = [...waiting].sort((a, b) => a.nextReview - b.nextReview);
        const cardsToPull = sortedWaiting
            .map(w => createKanjiCardFromWaiting(w.id || w.character))
            .filter(Boolean);

        if (cardsToPull.length === 0) return;

        setReviewQueue(prevQueue => {
            const upcomingKeys = new Set();
            prevQueue.slice(currentReviewIndex).forEach(c => {
                if (c.id) upcomingKeys.add(String(c.id));
                if (c.character) upcomingKeys.add(c.character);
            });
            const newCards = cardsToPull.filter(c => !upcomingKeys.has(String(c.id)) && !upcomingKeys.has(c.character));
            if (newCards.length === 0) return prevQueue;
            newCards.forEach(c => {
                if (c.id) activeReviewCardIds.current.add(String(c.id));
                if (c.character) activeReviewCardIds.current.add(c.character);
            });
            return [...prevQueue, ...newCards];
        });

        setHasCheckedTyping(false);
        setIsAnimatingFlip(false);
        setIsFlipped(false);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                setIsAnimatingFlip(true);
            });
        });
    }, [createKanjiCardFromWaiting, currentReviewIndex, getLearningCardsWaiting]);

    // Inject due learning cards into review queue ONLY when their actual due time has elapsed (nextReview <= now)
    useEffect(() => {
        if (!reviewMode) return;
        const intervalId = setInterval(() => {
            const now = Date.now();
            setLastTick(now);
            const waiting = getLearningCardsWaiting();
            if (waiting.length === 0) return;

            // Only cards whose countdown timer has genuinely reached 0 are due to be re-injected!
            // Future cards (nextReview > now) must NOT be automatically injected in the background.
            const dueNow = waiting.filter(w => w.nextReview <= now);
            if (dueNow.length > 0) {
                setReviewQueue(prevQueue => {
                    const nextQueue = [...prevQueue];
                    const upcomingKeys = new Set();
                    nextQueue.slice(currentReviewIndex).forEach(c => {
                        if (c.id) upcomingKeys.add(String(c.id));
                        if (c.character) upcomingKeys.add(c.character);
                    });

                    const cardsToInject = [];
                    dueNow.forEach(item => {
                        const charKey = item.character;
                        const idKey = String(item.id);
                        if (!upcomingKeys.has(charKey) && !upcomingKeys.has(idKey)) {
                            const cardObj = createKanjiCardFromWaiting(item.id || item.character);
                            if (cardObj) {
                                const cardChar = cardObj.character || charKey;
                                const cardId = String(cardObj.id || idKey);
                                upcomingKeys.add(cardChar);
                                upcomingKeys.add(cardId);
                                activeReviewCardIds.current.add(cardId);
                                if (cardChar) activeReviewCardIds.current.add(cardChar);
                                cardsToInject.push(cardObj);
                            }
                        }
                    });

                    if (cardsToInject.length > 0) {
                        const insertIndex = Math.min(currentReviewIndex + 1, nextQueue.length);
                        nextQueue.splice(insertIndex, 0, ...cardsToInject);
                        return nextQueue;
                    }
                    return prevQueue;
                });
            }
        }, 1000);
        return () => clearInterval(intervalId);
    }, [reviewMode, currentReviewIndex, reviewQueue.length, createKanjiCardFromWaiting, getLearningCardsWaiting]);

    const [isPreparingSession, setIsPreparingSession] = useState(false);

    const runStartReview = (customList = null, explicitMode = null) => {
        const list = customList || dueKanji;
        if (list.length === 0) return;
        if (explicitMode !== null) {
            const normalized = typeof explicitMode === 'boolean'
                ? (explicitMode ? 'typing' : 'flashcard')
                : normalizeKanjiReviewType(explicitMode);
            setReviewModeType(normalized);
            try {
                localStorage.setItem('quizki_kanji_review_type', normalized);
            } catch (_) { }
        }
        setHasCheckedTyping(false);
        sessionXpRef.current = 0;
        completedCardIds.current.clear();
        const mappedList = list.map(c => {
            const srs = srsData[c.id || c.character];
            return {
                ...c,
                userMnemonic: srs?.userMnemonic || srs?.mnemonic || c.userMnemonic || c.mnemonic || '',
                mnemonic: srs?.mnemonic || srs?.userMnemonic || c.mnemonic || c.userMnemonic || '',
                lapseCount: srs?.lapseCount || c.lapseCount || 0
            };
        });
        const uniqueDueKanji = Array.from(
            new Map(mappedList.map(c => [String(c.id || c.character), c])).values()
        );
        const orderedDueKanji = orderReviewQueueReviewedFirst(uniqueDueKanji, {
            getSrs: (c) => canonicalSrsMap.get(c.character || c.literal) || canonicalSrsMap.get(c.id) || srsData[c.id] || srsData[c.character]
        });
        activeReviewCardIds.current = new Set(orderedDueKanji.map(c => String(c.id || c.character)));
        setReviewQueue(orderedDueKanji);
        setCurrentReviewIndex(0);
        setIsFlipped(false);
        setReviewHistory([]);

        const effectiveMode = explicitMode ? normalizeKanjiReviewType(explicitMode) : reviewModeType;

        // Pre-warm audio asynchronously in background
        try {
            if (typeof window !== 'undefined') {
                if (window.speechSynthesis) window.speechSynthesis.getVoices();
                const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
                if (AudioCtxClass) {
                    const tempCtx = new AudioCtxClass();
                    if (tempCtx.state === 'suspended') tempCtx.resume().catch(() => { });
                }
            }
        } catch (_) { }

        if (effectiveMode === 'typing') {
            flushSync(() => {
                setIsPreparingSession(false);
                setReviewMode(true);
            });
            if (setIsReviewActive) {
                setIsReviewActive(true);
            }
            const inputEl = document.querySelector('[data-tour-id="SRS_TYPING_PANEL"] input');
            if (inputEl) inputEl.focus({ preventScroll: true });
            return;
        }

        // Show calculating & prewarming screen before Card #1
        setIsPreparingSession(true);

        setTimeout(() => {
            setIsPreparingSession(false);
            setReviewMode(true);
            if (setIsReviewActive) {
                setIsReviewActive(true);
            }
        }, 400);
    };

    const startReview = (customList = null) => {
        const list = customList || dueKanji;
        if (list.length === 0) return;
        pendingModeCardsRef.current = Array.isArray(customList) && customList.length > 0 ? customList : null;
        setShowModeModal(true);
    };

    const hasAutoStartedRef = useRef(false);

    // Tự động khởi chạy hoặc đồng bộ reviewType khi chuyển hướng từ Trang chủ
    useEffect(() => {
        if (location.state?.reviewType) {
            applyReviewModeType(location.state.reviewType);
        }

        if (location.state?.autoStart && !hasAutoStartedRef.current && !loading && !reviewMode) {
            if (dueKanji.length > 0) {
                hasAutoStartedRef.current = true;
                const chosenMode = location.state?.reviewType || null;
                runStartReview(null, chosenMode);
            } else {
                hasAutoStartedRef.current = true; // No due kanji, stay on overview tab
            }
        }
    }, [location.state, loading, reviewMode, dueKanji.length, applyReviewModeType]);



    // 60fps keep-alive ticker for Mobile Safari to prevent timer throttling on mobile browsers
    useEffect(() => {
        if (!reviewMode) return;
        let animId;
        const keepAlive = () => {
            animId = requestAnimationFrame(keepAlive);
        };
        animId = requestAnimationFrame(keepAlive);
        return () => cancelAnimationFrame(animId);
    }, [reviewMode]);

    const currentCard = reviewQueue[currentReviewIndex] || null;

    const handleRating = (rating) => {
        console.time('⚡ SRS_RATING_KANJI');
        if (!currentCard || !userId) return;

        const now = Date.now();
        // Guard against duplicate double-click / rapid requests on the same card during network lag
        if (isRatingProcessingRef.current) return;
        if (lastRatedCardIdRef.current === currentCard.id && (now - lastRatedTimeRef.current < 400)) {
            return;
        }

        isRatingProcessingRef.current = true;
        lastRatedCardIdRef.current = currentCard.id;
        lastRatedTimeRef.current = now;

        setTimeout(() => {
            isRatingProcessingRef.current = false;
        }, 350);

        const char = currentCard.character || currentCard.kanji || currentCard.literal || (currentCard.id?.length === 1 ? currentCard.id : '');
        const prevSrsRaw = srsData[currentCard.id] || (char ? srsData[char] : null) || (char ? srsData[`kanji_${char}`] : null) || currentCard.srsData || null;
        const srs = prevSrsRaw || currentCard;
        const result = calculateAnkiSRS(srs, rating);
        const nextReviewOffset = result.nextReviewOffsetMs !== undefined ? result.nextReviewOffsetMs : (result.interval * 60000);
        const newSrs = {
            id: currentCard.id,
            character: char,
            interval: result.interval,
            ease: result.ease,
            nextReview: now + nextReviewOffset,
            lastReview: now,
            reps: result.reps,
            learningStep: result.learningStep,
            isLapsed: result.isLapsed,
            lapseCount: result.lapseCount,
            prelapseInterval: result.prelapseInterval,
            state: result.state,
        };

        // Calculate realistic, fair Kanji SRS XP aligned with Leaderboard Honor Rules (no 256 XP/card inflation)
        let basePoints = 0;
        if (rating === 'again') basePoints = 1;
        else if (rating === 'hard') basePoints = 3;
        else if (rating === 'good') basePoints = 6;
        else if (rating === 'easy') basePoints = 10;

        let promotionBonus = 0;
        const oldState = prevSrsRaw?.state || 'NEW';
        const newState = result.state;
        if ((oldState === 'LEARNING' || oldState === 'RELEARNING') && newState === 'REVIEW') {
            promotionBonus = 6;
        }
        const totalXp = basePoints + promotionBonus;

        // Save current card's state to history stack for Undo, including totalXp and clean pre-rating srs snapshot
        setReviewHistory(prev => [...prev, {
            cardIndex: currentReviewIndex,
            cardId: currentCard.id,
            char,
            srs: prevSrsRaw ? { ...prevSrsRaw } : null,
            isFlipped: isFlipped,
            xpAwarded: totalXp,
            queue: [...reviewQueue]
        }]);

        // 1. Determine if card graduated/completed in this session or needs waiting for next review
        let updatedQueue = [...reviewQueue];
        if (result.state === 'REVIEW') {
            completedCardIds.current.add(String(currentCard.id));
            if (char) {
                completedCardIds.current.add(char);
                completedCardIds.current.add(`kanji_${char}`);
            }
        }
        // Thẻ Kanji có chu kỳ ngắn (1, 5, 10 phút) sẽ ở trạng thái chờ và được tự động chèn ngay sau thẻ hiện tại khi đúng thời gian hẹn

        setReviewQueue(updatedQueue);

        // Update local states immediately (optimistic UI)
        if (intervalCacheRef.current) {
            delete intervalCacheRef.current[currentCard.id];
            if (char) {
                delete intervalCacheRef.current[char];
                delete intervalCacheRef.current[`kanji_${char}`];
            }
        }
        setSrsData(prev => {
            const next = { ...prev, [currentCard.id]: newSrs };
            if (char) {
                next[char] = newSrs;
                next[`kanji_${char}`] = newSrs;
            }
            return next;
        });
        updateCachedUserSrs(userId, currentCard.id, newSrs, char);
        if (currentReviewIndex + 1 < updatedQueue.length) {
            saveSessionState(updatedQueue, currentReviewIndex + 1);

            setHasCheckedTyping(false);
            setIsAnimatingFlip(false);
            setIsFlipped(false);
            setCurrentReviewIndex(prev => prev + 1);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setIsAnimatingFlip(true);
                });
            });
        } else {
            // End of current review queue reached!
            const nowTime = Date.now();
            const waiting = getLearningCardsWaiting();
            const learnAheadMs = getLearnAheadLimitMs();

            // 1. When Learn Ahead Limit is ON (learnAheadMs > 0), all cards in waiting (diff <= learnAheadMs) are eligible!
            // When Learn Ahead Limit is OFF (learnAheadMs === 0), only cards whose actual time has expired (<= nowTime) are eligible.
            const eligibleWaiting = learnAheadMs > 0
                ? waiting
                : waiting.filter(w => w.nextReview <= nowTime);

            if (eligibleWaiting.length > 0) {
                const upcomingKeys = new Set();
                updatedQueue.slice(currentReviewIndex + 1).forEach(c => {
                    if (c.id) upcomingKeys.add(String(c.id));
                    if (c.character) upcomingKeys.add(c.character);
                });

                const cardsToInject = [];
                const sortedWaiting = [...eligibleWaiting].sort((a, b) => a.nextReview - b.nextReview);
                sortedWaiting.forEach(item => {
                    const charKey = item.character;
                    const idKey = String(item.id);
                    if (!upcomingKeys.has(charKey) && !upcomingKeys.has(idKey)) {
                        const cardObj = createKanjiCardFromWaiting(item.id || item.character);
                        if (cardObj) {
                            const cardChar = cardObj.character || charKey;
                            const cardId = String(cardObj.id || idKey);
                            upcomingKeys.add(cardChar);
                            upcomingKeys.add(cardId);
                            activeReviewCardIds.current.add(cardId);
                            if (cardChar) activeReviewCardIds.current.add(cardChar);
                            cardsToInject.push(cardObj);
                        }
                    }
                });

                if (cardsToInject.length > 0) {
                    updatedQueue.push(...cardsToInject);
                    setReviewQueue(updatedQueue);
                    saveSessionState(updatedQueue, currentReviewIndex + 1);
                    setHasCheckedTyping(false);
                    setIsAnimatingFlip(false);
                    setIsFlipped(false);
                    setCurrentReviewIndex(prev => prev + 1);
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            setIsAnimatingFlip(true);
                        });
                    });
                    return;
                }
            }

            // 2. If Learn Ahead Limit is OFF and cards are waiting for their countdown timer:
            // Show WAITING SCREEN with the countdown timer and manual options!
            if (waiting.length > 0) {
                setReviewQueue(updatedQueue);
                setHasCheckedTyping(false);
                setIsAnimatingFlip(false);
                setIsFlipped(false);
                setCurrentReviewIndex(updatedQueue.length);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        setIsAnimatingFlip(true);
                    });
                });
                return;
            }

            // 3. When 0 learning cards are waiting: check if any other Kanji became newly due/learn-ahead
            const newlyDueKanji = (kanjiList || []).filter(k => {
                const srs = srsData[k.id] || k.srsData;
                if (!srs) return false;
                if (completedCardIds.current.has(k.id) || (k.character && completedCardIds.current.has(k.character))) return false;
                const nextReviewVal = srs.nextReview || srs.nextReview_back;
                if (!nextReviewVal) return false;
                const reviewTime = parseNextReviewMs(nextReviewVal);
                return reviewTime > 0 && reviewTime <= (nowTime + learnAheadMs);
            });

            if (learnAheadMs > 0 && newlyDueKanji.length > 0) {
                const mappedNew = newlyDueKanji.map(c => {
                    const srs = srsData[c.id || c.character];
                    return {
                        ...c,
                        userMnemonic: srs?.userMnemonic || srs?.mnemonic || c.userMnemonic || c.mnemonic || '',
                        mnemonic: srs?.mnemonic || srs?.userMnemonic || c.mnemonic || c.userMnemonic || '',
                        lapseCount: srs?.lapseCount || c.lapseCount || 0
                    };
                });
                const uniqueNew = orderReviewQueueReviewedFirst(
                    Array.from(new Map(mappedNew.map(c => [String(c.id || c.character), c])).values()),
                    { getSrs: (c) => canonicalSrsMap.get(c.character || c.literal) || canonicalSrsMap.get(c.id) || srsData[c.id] || srsData[c.character] }
                );
                uniqueNew.forEach(c => {
                    if (c.id) activeReviewCardIds.current.add(String(c.id));
                    if (c.character) activeReviewCardIds.current.add(c.character);
                });
                updatedQueue.push(...uniqueNew);
                setReviewQueue(updatedQueue);
                saveSessionState(updatedQueue, currentReviewIndex + 1);
                setHasCheckedTyping(false);
                setIsAnimatingFlip(false);
                setIsFlipped(false);
                setCurrentReviewIndex(prev => prev + 1);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        setIsAnimatingFlip(true);
                    });
                });
                return;
            }

            // 4. Truly completed session!
            launchFanfare();
            logKanjiActivity(userId, {
                type: 'review',
                title: (t('kanji.reviewedKanjiCount', 'Đã ôn tập {count} chữ Kanji') || '').replace('{count}', updatedQueue.length),
                details: t('kanji.completedSessionDetails', 'Hoàn thành phiên ôn tập SRS')
            });
            setIsAnimatingFlip(false);
            setIsFlipped(false);
            setCurrentReviewIndex(updatedQueue.length);
        }

        // Accumulate session XP
        sessionXpRef.current += totalXp;

        // 2. Perform Firestore writes asynchronously in the background serialized per card
        const opKey = String(currentCard.id);
        const opSeq = (writeSeqRef.current[opKey] || 0) + 1;
        writeSeqRef.current[opKey] = opSeq;

        pendingWriteIds.current.add(currentCard.id);
        if (char) {
            pendingWriteIds.current.add(char);
            pendingWriteIds.current.add(`kanji_${char}`);
        }
        const targetCardId = currentCard.id;
        const prevHadPrefixedDoc = Boolean(char && `kanji_${char}` !== targetCardId && srsData[`kanji_${char}`]);
        const prevChain = writeChainRef.current[opKey] || Promise.resolve();
        writeChainRef.current[opKey] = prevChain.catch(() => {}).then(async () => {
            let attempts = 0;
            let success = false;
            while (attempts < 3 && !success) {
                if (writeSeqRef.current[opKey] !== opSeq) return;
                try {
                    await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, targetCardId), newSrs, { merge: true });
                    if (writeSeqRef.current[opKey] !== opSeq) return;
                    // Keep shadow/alias documents in sync unconditionally so stale keys don't linger in Firestore
                    if (char && char !== targetCardId) {
                        await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, char), newSrs, { merge: true }).catch(() => {});
                    }
                    if (writeSeqRef.current[opKey] !== opSeq) return;
                    if (prevHadPrefixedDoc) {
                        await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, `kanji_${char}`)).catch(() => {});
                    }
                    const nowDate = new Date();
                    const todayDateString = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
                    const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayDateString);
                    await setDoc(activityRef, {
                        reviewsDone: increment(1)
                    }, { merge: true }).catch(err => console.warn('Lỗi ghi activity Kanji:', err));
                    success = true;
                    if (writeSeqRef.current[opKey] === opSeq) {
                        removePendingKanjiSync(userId, targetCardId);
                        if (char) {
                            removePendingKanjiSync(userId, char);
                            removePendingKanjiSync(userId, `kanji_${char}`);
                        }
                    }
                } catch (e) {
                    attempts++;
                    console.error(`Error updating Kanji SRS in background (attempt ${attempts}):`, e);
                    if (attempts < 3) {
                        await new Promise(r => setTimeout(r, 400 * attempts));
                    }
                } finally {
                    if ((success || attempts >= 3) && writeSeqRef.current[opKey] === opSeq) {
                        pendingWriteIds.current.delete(targetCardId);
                        if (char) {
                            pendingWriteIds.current.delete(char);
                            pendingWriteIds.current.delete(`kanji_${char}`);
                        }
                    }
                }
            }
        });
        console.timeEnd('⚡ SRS_RATING_KANJI');
    };

    const saveSessionState = () => { };
    const handleResumeSavedSession = () => { };
    const handleDiscardSavedSession = () => { };

    const isExitingRef = useRef(false);

    const exitReview = (shouldAwardXp = true) => {
        if (isExitingRef.current) return;
        isExitingRef.current = true;

        if (typeof shouldAwardXp !== 'boolean') shouldAwardXp = true;
        if (shouldAwardXp && sessionXpRef.current > 0 && awardXP) {
            try {
                const p = awardXP(sessionXpRef.current, 'srs_kanji');
                if (p && typeof p.catch === 'function') p.catch(e => console.warn('AwardXP catch:', e));
            } catch (e) {
                console.warn('AwardXP error:', e);
            }
        }
        sessionXpRef.current = 0;
        let exitAttempts = 0;
        const waitForWrites = () => {
            if (pendingWriteIds.current.size > 0 && exitAttempts < 5) {
                exitAttempts++;
                setTimeout(waitForWrites, 100);
            } else {
                pendingWriteIds.current.clear();
                setReviewMode(false);
                setDashboardTick(Date.now());
                try {
                    window.dispatchEvent(new Event('srs-updated'));
                } catch (e) { }
                if (setIsReviewActive) {
                    try { setIsReviewActive(false); } catch (e) { }
                }
                isExitingRef.current = false;
            }
        };
        setTimeout(waitForWrites, 50);
    };

    const handleUndo = () => {
        if (reviewHistory.length === 0) return;
        const lastAction = reviewHistory[reviewHistory.length - 1];
        setReviewHistory(prev => prev.slice(0, -1));

        const { cardIndex, cardId, char: savedChar, srs, isFlipped: wasFlipped, xpAwarded, queue: savedQueue } = lastAction;
        const resolvedChar = savedChar || srs?.character || (String(cardId).length === 1 ? String(cardId) : '');

        isRatingProcessingRef.current = false;
        lastRatedCardIdRef.current = null;
        lastRatedTimeRef.current = 0;

        const opKey = String(cardId);
        const opSeq = (writeSeqRef.current[opKey] || 0) + 1;
        writeSeqRef.current[opKey] = opSeq;

        if (intervalCacheRef.current) {
            delete intervalCacheRef.current[cardId];
            if (resolvedChar) {
                delete intervalCacheRef.current[resolvedChar];
                delete intervalCacheRef.current[`kanji_${resolvedChar}`];
            }
        }

        completedCardIds.current.delete(String(cardId));
        activeReviewCardIds.current.add(String(cardId));
        if (resolvedChar) {
            completedCardIds.current.delete(resolvedChar);
            completedCardIds.current.delete(`kanji_${resolvedChar}`);
            activeReviewCardIds.current.add(resolvedChar);
        }

        // Guard pending writes across all alias keys so onSnapshot cannot overwrite optimistic undo
        pendingWriteIds.current.add(cardId);
        if (resolvedChar) {
            pendingWriteIds.current.add(resolvedChar);
            pendingWriteIds.current.add(`kanji_${resolvedChar}`);
        }

        if (savedQueue) {
            setReviewQueue(savedQueue);
        }

        // 1. Revert local states immediately across all alias keys
        setSrsData(prev => {
            const next = { ...prev };
            if (srs) {
                const restored = { ...srs };
                next[cardId] = restored;
                if (resolvedChar) {
                    next[resolvedChar] = restored;
                    if (next[`kanji_${resolvedChar}`] !== undefined) {
                        next[`kanji_${resolvedChar}`] = restored;
                    }
                }
            } else {
                delete next[cardId];
                if (resolvedChar) {
                    delete next[resolvedChar];
                    delete next[`kanji_${resolvedChar}`];
                }
            }
            return next;
        });
        revertCachedUserSrs(userId, cardId, srs || null, resolvedChar || null);

        setIsAnimatingFlip(false);
        setSlideDirection('right');
        setTimeout(() => {
            setCurrentReviewIndex(cardIndex);
            if (isQuizOrTyping) {
                setIsFlipped(false);
                setHasCheckedTyping(false);
            } else {
                setIsFlipped(wasFlipped !== undefined ? wasFlipped : true);
            }
            setReviewUndoNonce(n => n + 1);
            setSlideDirection('left');
            setTimeout(() => {
                setSlideDirection('');
                setTimeout(() => {
                    setIsAnimatingFlip(true);
                }, 110);
            }, 20);
        }, 70);

        // Revert session XP safely
        sessionXpRef.current = Math.max(0, (sessionXpRef.current || 0) - (xpAwarded || 0));

        // 2. Revert Firestore writes serialized after any in-flight Rating write
        const prevChain = writeChainRef.current[opKey] || Promise.resolve();
        writeChainRef.current[opKey] = prevChain.catch(() => {}).then(async () => {
            try {
                if (writeSeqRef.current[opKey] !== opSeq) return;
                if (srs) {
                    const cleanSrs = cleanFirestoreData(srs);
                    await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, cardId), cleanSrs);
                    if (resolvedChar && resolvedChar !== cardId) {
                        await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, resolvedChar), cleanSrs).catch(() => {});
                    }
                } else {
                    await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, cardId));
                    if (resolvedChar && resolvedChar !== cardId) {
                        await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, resolvedChar)).catch(() => {});
                    }
                    if (resolvedChar && `kanji_${resolvedChar}` !== cardId) {
                        await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, `kanji_${resolvedChar}`)).catch(() => {});
                    }
                }

                // Giảm lượt ôn tập trong ngày
                const nowDate = new Date();
                const todayDateString = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
                const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayDateString);
                await setDoc(activityRef, {
                    reviewsDone: increment(-1)
                }, { merge: true }).catch(err => console.warn('Lỗi revert activity Kanji:', err));
            } catch (e) {
                console.error('Error reverting SRS in background:', e);
            } finally {
                if (writeSeqRef.current[opKey] === opSeq) {
                    removePendingKanjiSync(userId, cardId);
                    if (resolvedChar) {
                        removePendingKanjiSync(userId, resolvedChar);
                        removePendingKanjiSync(userId, `kanji_${resolvedChar}`);
                    }
                    pendingWriteIds.current.delete(cardId);
                    if (resolvedChar) {
                        pendingWriteIds.current.delete(resolvedChar);
                        pendingWriteIds.current.delete(`kanji_${resolvedChar}`);
                    }
                }
            }
        });
    };

    useEffect(() => {
        if (!reviewMode) return;
        const handler = (e) => {
            if (e.repeat) return;
            const activeTag = e.target ? e.target.tagName : '';
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || e.target?.isContentEditable) {
                return;
            }
            // Khi đang ở chế độ gõ hoặc trắc nghiệm và chưa nộp đáp án: khóa phím tắt và auto focus input nếu là chế độ gõ
            if (isQuizOrTyping && !hasCheckedTyping) {
                if (typingMode && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
                    const inputEl = document.querySelector('[data-tour-id="SRS_TYPING_PANEL"] input');
                    if (inputEl && document.activeElement !== inputEl) {
                        inputEl.focus();
                    }
                }
                return;
            }
            if (e.key === ' ') {
                e.preventDefault();
                setIsFlipped(f => !f);
                playFlipSound();
            }
            if (!isQuizOrTyping || hasCheckedTyping) {
                if (e.key === '1') { e.preventDefault(); handleRating('again'); }
                if (e.key === '2') { e.preventDefault(); handleRating('hard'); }
                if (e.key === '3') { e.preventDefault(); handleRating('good'); }
                if (e.key === '4') { e.preventDefault(); handleRating('easy'); }
            }
            if (e.key === 'Backspace' || e.key === 'z' || (e.key === 'z' && e.ctrlKey)) {
                e.preventDefault();
                handleUndo();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [reviewMode, currentCard, currentReviewIndex, reviewHistory, typingMode, isQuizOrTyping, hasCheckedTyping]);

    if (loading) {
        return (
            <div className="w-full pb-8">
                <TopTabBar tabs={KANJI_TABS} />
                <div className="animate-fade-in">
                    <LoadingIndicator text={t('kanji.loadingData', 'Đang tải dữ liệu ôn tập...')} />
                </div>
            </div>
        );
    }

    if (isPreparingSession) {
        return <SrsPrewarmLoader title="Kanji" count={reviewQueue.length} />;
    }

    if (reviewMode && currentCard) {
        const srs = srsData[currentCard.id] || { interval: 0, ease: 2.5, reps: 0 };
        if (!intervalCacheRef.current[currentCard.id]) {
            intervalCacheRef.current[currentCard.id] = getPreviewIntervals(srs);
        }
        const previewIntv = intervalCacheRef.current[currentCard.id];
        const intervals = {
            again: formatInterval(previewIntv.again, t),
            hard: formatInterval(previewIntv.hard, t),
            good: formatInterval(previewIntv.good, t),
            easy: formatInterval(previewIntv.easy, t),
        };
        const isTypingRevealed = isFlipped || hasCheckedTyping;
        const progress = reviewQueue.length > 0 ? Math.min(100, Math.round((currentReviewIndex / reviewQueue.length) * 100)) : 100;

        const stageSizeClass = isMobileTyping
            ? (isTypingRevealed ? 'h-full min-h-[200px]' : 'h-full min-h-[150px]')
            : isQuizOrTyping
                ? 'h-[330px] sm:h-[385px] md:h-[415px]'
                : 'aspect-[1.04/1] min-h-[395px] sm:min-h-[500px] max-h-[min(580px,calc(100dvh-185px))]';

        return (
            <div
                style={mobileTypingStyle}
                className={isMobileTyping
                    ? `w-full flex flex-col items-center px-3 pt-1.5 ${isTypingRevealed ? 'pb-[max(0.75rem,env(safe-area-inset-bottom))]' : 'pb-1'} bg-slate-50 dark:bg-slate-950`
                    : 'w-full flex-1 min-h-0 flex flex-col justify-center items-center px-3 sm:px-4 py-2 sm:py-3 animate-fade-in overflow-y-auto'
                }
            >
                <div className={isMobileTyping
                    ? 'w-full max-w-[600px] mx-auto flex-1 min-h-0 flex flex-col gap-2'
                    : 'w-full max-w-[600px] mx-auto my-auto flex flex-col justify-center items-center space-y-2.5 sm:space-y-3 transition-all duration-300'
                }>
                    {/* Single Minimal Dungmori-style Top Header Bar */}
                    <div className="w-full space-y-1.5 sm:space-y-2 shrink-0">
                        <div className="w-full flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={exitReview}
                                    className="w-9 h-9 sm:w-auto sm:px-3 rounded-full bg-white/90 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                                    title={t('common.back', 'Trở lại')}
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    <span className="hidden sm:inline">{t('common.exit', 'Thoát')}</span>
                                </button>
                                {reviewHistory.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleUndo}
                                        className="w-9 h-9 rounded-full bg-white/90 dark:bg-slate-800/90 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-2xs"
                                        title={t('vocab.previousCard', 'Quay lại thẻ trước')}
                                    >
                                        <RotateCcw className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            {/* Center Counter */}
                            <div className="flex items-center gap-1.5 font-mono font-black text-sm sm:text-base tabular-nums text-slate-800 dark:text-white select-none">
                                <span className="text-emerald-600 dark:text-emerald-400">{Math.min(currentReviewIndex + 1, reviewQueue.length)}</span>
                                <span className="text-slate-400 dark:text-slate-500 text-xs font-bold">/</span>
                                <span className="text-slate-500 dark:text-slate-400 text-sm">{reviewQueue.length}</span>
                            </div>

                            {/* Right: Swap Sides */}
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleKanjiSwapSides();
                                    }}
                                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 border cursor-pointer shadow-2xs ${kanjiSwapSides
                                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-400/80 dark:border-amber-600'
                                        : 'bg-white/90 dark:bg-slate-800/90 border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                        }`}
                                    title={kanjiSwapSides ? t('kanji.swapSidesActive', 'Đang hiện Hán Việt/Nghĩa trước — nhấn để đổi') : t('kanji.swapSidesInactive', 'Đổi mặt trước / sau')}
                                >
                                    <RotateCw className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Sleek Hairline Progress Bar */}
                        <div className="h-1.5 w-full bg-slate-200/70 dark:bg-slate-800/80 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
                        </div>
                    </div>

                    {/* Flashcard — Big Square Deck Style with Slow Glitch-Free 3D Flip */}
                    <div
                        style={isMobileTyping ? mobileTypingCardStyle : undefined}
                        className={`w-full max-w-[600px] mx-auto relative select-none ${isMobileTyping ? 'pb-0.5 flex flex-col justify-center' : 'pb-3.5'}`}
                    >
                        {/* Stacked Deck Layers */}
                        {!isMobileTyping && (
                            <>
                                <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-6 right-6 h-10 rounded-b-[28px] bg-slate-100/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/60 shadow-sm" />
                                <div aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-3 right-3 h-10 rounded-b-[28px] bg-white/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-md" />
                            </>
                        )}
                        <div
                            className={`relative z-10 w-full ${stageSizeClass} ${slideDirection === 'left' ? 'slide-out-left' : slideDirection === 'right' ? 'slide-out-right' : ''}`}
                            style={{
                                perspective: '1600px',
                                WebkitPerspective: '1600px',
                                transition: slideDirection ? 'transform 0.16s cubic-bezier(0.4, 0.0, 0.2, 1), opacity 0.16s ease' : undefined,
                            }}
                        >
                            <div
                                onClick={() => {
                                    if (isQuizOrTyping && !hasCheckedTyping) return;
                                    setIsFlipped(f => !f);
                                    playFlipSound();
                                }}
                                className={isQuizOrTyping && !hasCheckedTyping ? 'cursor-default' : 'cursor-pointer'}
                                style={{
                                    position: 'relative',
                                    width: '100%',
                                    height: '100%',
                                    transformStyle: 'preserve-3d',
                                    WebkitTransformStyle: 'preserve-3d',
                                    transition: isAnimatingFlip ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
                                    WebkitTransition: isAnimatingFlip ? '-webkit-transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
                                    transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                    WebkitTransform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                    willChange: 'transform',
                                }}
                            >
                                {/* Front Side */}
                                <div className="absolute inset-0 bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] border border-slate-200/90 dark:border-slate-700/90 shadow-lg dark:shadow-black/30 w-full h-full"
                                    style={{
                                        backfaceVisibility: 'hidden',
                                        WebkitBackfaceVisibility: 'hidden',
                                        transform: 'rotateY(0deg)',
                                        WebkitTransform: 'rotateY(0deg)',
                                        pointerEvents: isFlipped ? 'none' : 'auto',
                                    }}>
                                    <div className={`relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden flex flex-col items-center justify-center ${isMobileTyping ? 'p-3' : 'p-6'}`}>
                                        {!kanjiSwapSides ? (
                                            <div className={`${isMobileTyping ? 'text-[92px]' : 'text-[160px] sm:text-[196px]'} leading-none font-bold text-slate-800 dark:text-white select-none font-japanese`}>{currentCard.character}</div>
                                        ) : (
                                            <div className="text-center space-y-2 sm:space-y-3 w-full px-4">
                                                <div className={`${isMobileTyping ? 'text-2xl' : 'text-4xl sm:text-5xl'} font-extrabold text-emerald-600 dark:text-emerald-400`}>
                                                    {currentCard.sinoViet || '—'}
                                                </div>
                                                <div className={`${isMobileTyping ? 'text-base' : 'text-xl sm:text-2xl'} text-cyan-600 dark:text-cyan-400 font-semibold`}>
                                                    {currentCard.meaning || '—'}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {/* Back Side */}
                                <div className="absolute inset-0 bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] border border-slate-200/90 dark:border-slate-700/90 shadow-lg dark:shadow-black/30 w-full h-full"
                                    style={{
                                        backfaceVisibility: 'hidden',
                                        WebkitBackfaceVisibility: 'hidden',
                                        transform: 'rotateY(180deg)',
                                        WebkitTransform: 'rotateY(180deg)',
                                        pointerEvents: isFlipped ? 'auto' : 'none',
                                    }}>
                                    <div className="relative w-full h-full rounded-[28px] sm:rounded-[32px] overflow-y-auto flex flex-col items-center justify-center p-6 sm:p-8">
                                    <div className="text-center space-y-4 w-full">
                                        {!kanjiSwapSides ? (
                                            <>
                                                <div className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{currentCard.sinoViet || '—'}</div>
                                                <div className="text-xl text-cyan-600 dark:text-cyan-400 font-semibold">{currentCard.meaning || '—'}</div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="text-6xl font-bold text-gray-800 dark:text-white font-japanese">{currentCard.character}</div>
                                                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{currentCard.sinoViet || '—'}</div>
                                                <div className="text-base text-cyan-600 dark:text-cyan-400 font-semibold">{currentCard.meaning || '—'}</div>
                                            </>
                                        )}
                                        {isEditingInlineMnemonic ? (
                                            <InlineMnemonicEditor
                                                initialText={currentCard.userMnemonic || currentCard.mnemonic || ''}
                                                card={currentCard}
                                                onSave={async (newText) => {
                                                    currentCard.userMnemonic = newText;
                                                    currentCard.mnemonic = newText;
                                                    setIsEditingInlineMnemonic(false);
                                                    const targetId = currentCard.id || currentCard.kanji || currentCard.character;
                                                    setSrsData(prev => ({
                                                        ...prev,
                                                        [targetId]: {
                                                            ...(prev[targetId] || {}),
                                                            userMnemonic: newText,
                                                            mnemonic: newText
                                                        }
                                                    }));
                                                    setKanjiList(prev => prev.map(k => ((k.id === targetId || k.character === targetId) ? { ...k, userMnemonic: newText, mnemonic: newText } : k)));
                                                    setReviewQueue(prev => prev.map(c => {
                                                        if ((c.id && c.id === targetId) || c.kanji === targetId || c.character === targetId) {
                                                            return { ...c, userMnemonic: newText, mnemonic: newText };
                                                        }
                                                        return c;
                                                    }));
                                                    if (userId) {
                                                        try {
                                                            await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, String(targetId)), { userMnemonic: newText, mnemonic: newText }, { merge: true });
                                                        } catch (e) {
                                                            console.warn('Error persisting kanji mnemonic:', e);
                                                        }
                                                    }
                                                }}
                                                onCancel={() => setIsEditingInlineMnemonic(false)}
                                            />
                                        ) : (
                                            (() => {
                                                const isLeech = isLeechCard(currentCard) || currentCard.isLeech || (currentCard.srsLapseCount >= 3) || (currentCard.lapseCount >= 3);
                                                if (isLeech) {
                                                    return (
                                                        <div className="w-full text-left">
                                                            {(currentCard.userMnemonic || currentCard.mnemonic) ? (
                                                                <div className="text-sm text-slate-650 dark:text-slate-350 bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 leading-relaxed border border-slate-100 dark:border-slate-800 text-left w-full flex items-start justify-between gap-2 shadow-sm">
                                                                    <div className="flex-1">
                                                                        <span className="font-bold text-amber-600 dark:text-amber-400 block mb-0.5">💡 {t('kanji.personalMnemonic', 'Mẹo nhớ cá nhân')}:</span>
                                                                        <span className="whitespace-pre-line">{currentCard.userMnemonic || currentCard.mnemonic}</span>
                                                                    </div>
                                                                    <button onClick={(e) => { e.stopPropagation(); setIsEditingInlineMnemonic(true); }} className="text-xs text-amber-600 dark:text-amber-400 font-bold underline shrink-0 cursor-pointer">{t('kanji.editMnemonic', 'Sửa')}</button>
                                                                </div>
                                                            ) : (
                                                                <button onClick={(e) => { e.stopPropagation(); setIsEditingInlineMnemonic(true); }} className="w-full py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                                                                    💡 {t('kanji.addPersonalMnemonic', '+ Thêm mẹo nhớ cá nhân')}
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                }
                                                // Normal Kanji card -> render standard system mnemonic as before
                                                return currentCard.userMnemonic ? (
                                                    <div className="text-sm text-slate-650 dark:text-slate-350 bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 leading-relaxed border border-slate-100 dark:border-slate-800 text-left w-full flex items-start justify-between gap-2 shadow-sm">
                                                        <div className="flex-1">
                                                            <span className="font-bold text-amber-600 dark:text-amber-400 block mb-0.5">💡 {t('kanji.mnemonic', 'Mẹo nhớ')}:</span>
                                                            <span className="whitespace-pre-line">{currentCard.userMnemonic}</span>
                                                        </div>
                                                        <button onClick={(e) => { e.stopPropagation(); setIsEditingInlineMnemonic(true); }} className="text-xs text-amber-600 dark:text-amber-400 font-bold underline shrink-0 cursor-pointer">{t('kanji.editMnemonic', 'Sửa')}</button>
                                                    </div>
                                                ) : (
                                                    currentCard.mnemonic && (
                                                        <div className="text-sm text-slate-650 dark:text-slate-350 bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 leading-relaxed border border-slate-100 dark:border-slate-800 text-left w-full">
                                                            💡 {currentCard.mnemonic}
                                                        </div>
                                                    )
                                                );
                                            })()
                                        )}
                                        {(currentCard.imageUrl || currentCard.imageBase64) && (
                                            <div className="w-28 h-28 sm:w-36 sm:h-36 mx-auto shrink-0 bg-slate-50 dark:bg-slate-900/40 rounded-2xl overflow-hidden border border-gray-150 dark:border-slate-700 flex items-center justify-center p-1.5 shadow-inner">
                                                <img src={currentCard.imageUrl || currentCard.imageBase64} alt="illustration" className="max-w-full max-h-full object-contain rounded-xl" />
                                            </div>
                                        )}
                                    </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Typing Input Component for Kanji */}
                    {typingMode && (
                        <div className={`w-full shrink-0 ${isMobileTyping ? (isTypingRevealed ? 'mt-0' : 'mt-auto') : 'mt-2'}`}>
                            <SrsTypingInput
                                resetKey={`${currentCard.id}_${currentReviewIndex}_${reviewUndoNonce}`}
                                compactMobile={isMobileTyping}
                                card={currentCard}
                                isFlipped={isFlipped}
                                isReversed={kanjiSwapSides}
                                expectedLanguage={kanjiSwapSides ? 'kanji' : 'sino'}
                                onFlip={() => {
                                    setIsAnimatingFlip(true);
                                    setIsFlipped(true);
                                    playFlipSound();
                                }}
                                onCheck={() => {
                                    setHasCheckedTyping(true);
                                    setIsAnimatingFlip(true);
                                    setIsFlipped(true);
                                    playFlipSound();
                                }}
                                onQuickRate={(rating) => handleRating(rating)}
                                placeholder={kanjiSwapSides ? t('kanji.typePrompt', 'Nhập chữ Hán Kanji hoặc cách đọc...') : t('kanji.typeSinoPrompt', 'Nhập âm Hán Việt (ví dụ: HỌC)...')}
                            />
                        </div>
                    )}

                    {/* Multiple Choice Panel Component for Kanji */}
                    {multipleChoiceMode && (
                        <div className="w-full mt-2">
                            <SrsMultipleChoicePanel
                                type="kanji"
                                card={currentCard}
                                pool={kanjiList}
                                swapSides={kanjiSwapSides}
                                cardIndex={currentReviewIndex}
                                undoNonce={reviewUndoNonce}
                                isFlipped={isFlipped}
                                onCheck={() => {
                                    setHasCheckedTyping(true);
                                    setIsAnimatingFlip(true);
                                    setIsFlipped(true);
                                }}
                            />
                        </div>
                    )}

                    {/* Rating buttons: Hidden in typing / multiple_choice mode until user checks answer */}
                    {(!isQuizOrTyping || hasCheckedTyping) && (
                        <div className="w-full space-y-1.5 animate-fade-in shrink-0">
                            <div className="grid grid-cols-4 gap-2 sm:gap-3 w-full">
                                {[
                                    { key: 'again', num: '1', label: t('studyModes.again', 'Quên rồi'), interval: intervals.again, bg: 'bg-rose-500 hover:bg-rose-400 active:bg-rose-600 border-b-4 border-rose-700 shadow-md shadow-rose-500/25' },
                                    { key: 'hard', num: '2', label: t('studyModes.hard', 'Khó'), interval: intervals.hard, bg: 'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 border-b-4 border-amber-700 shadow-md shadow-amber-500/25' },
                                    { key: 'good', num: '3', label: t('studyModes.good', 'Tốt'), interval: intervals.good, bg: 'bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 border-b-4 border-emerald-700 shadow-md shadow-emerald-500/25' },
                                    { key: 'easy', num: '4', label: t('studyModes.easy', 'Dễ'), interval: intervals.easy, bg: 'bg-sky-500 hover:bg-sky-400 active:bg-sky-600 border-b-4 border-sky-700 shadow-md shadow-sky-500/25' },
                                ].map(btn => (
                                    <button key={btn.key} onClick={(e) => {
                                        e.stopPropagation();
                                        const willContinue = btn.key === 'again' || currentReviewIndex + 1 < reviewQueue.length;
                                        if (typingMode && willContinue) {
                                            const inputEl = document.querySelector('[data-tour-id="SRS_TYPING_PANEL"] input');
                                            if (inputEl) inputEl.focus({ preventScroll: true });
                                        }
                                        handleRating(btn.key);
                                    }}
                                        className={`relative flex flex-col justify-center items-center py-2.5 sm:py-3 px-1.5 sm:px-2 min-h-[52px] sm:min-h-[58px] rounded-2xl text-white ${btn.bg} text-center transition-all active:translate-y-0.5 active:border-b-0 cursor-pointer select-none`}>
                                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-md bg-black/20 text-white/95 text-[9px] font-mono font-bold hidden sm:block">
                                            {btn.num}
                                        </span>
                                        <div className="font-black text-[11px] sm:text-sm md:text-base leading-tight drop-shadow-2xs">{btn.label}</div>
                                        <div className="text-[9.5px] sm:text-[10.5px] md:text-xs font-bold text-white/90 mt-0.5 leading-none font-mono">{btn.interval}</div>
                                    </button>
                                ))}
                            </div>

                            {/* Subtle Desktop Keyboard Hint */}
                            <div className="hidden sm:block text-center text-[10px] text-slate-400/80 dark:text-slate-500/80">
                                <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800/80 rounded text-[10px] mx-0.5 font-mono">Space</kbd> lật thẻ •
                                <kbd className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800/80 rounded text-[10px] mx-0.5 font-mono">1-4</kbd> đánh giá
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (reviewMode && !currentCard) {
        const waiting = getLearningCardsWaiting();
        if (waiting.length > 0) {
            const now = lastTick;
            const earliestNextReview = Math.min(...waiting.map(w => w.nextReview));
            const secondsLeft = Math.max(0, Math.ceil((earliestNextReview - now) / 1000));

            const pad = (n) => String(n).padStart(2, '0');
            const hours = Math.floor(secondsLeft / 3600);
            const mins = Math.floor((secondsLeft % 3600) / 60);
            const secs = secondsLeft % 60;
            const formattedCountdown = hours > 0
                ? `${pad(hours)}:${pad(mins)}:${pad(secs)}`
                : `${pad(mins)}:${pad(secs)}`;

            return (
                <div className="min-h-[calc(100vh-120px)] flex items-center justify-center px-4 animate-fade-in">
                    <div className="w-[600px] max-w-full flex flex-col justify-center items-center space-y-6 bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-xl border border-gray-150 dark:border-slate-700/85">
                        <div className="flex flex-col items-center space-y-4 text-center">
                            <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl flex items-center justify-center animate-bounce">
                                <Clock className="w-8 h-8 text-emerald-500 animate-spin-slow" />
                            </div>
                            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                                {t('kanji.waitingTitle', 'Đang đợi thẻ Kanji tiếp theo...')}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                                {t('kanji.waitingDesc', 'Bạn đã hoàn thành các thẻ Kanji đến hạn hiện tại. Có {count} thẻ đang chờ ôn lại theo chu kỳ.').replace('{count}', waiting.length)}
                            </p>
                        </div>

                        <div className="px-6 py-3 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl border-2 border-slate-700 flex items-center gap-2.5 font-mono">
                            <Clock className="w-4 h-4 animate-spin-slow shrink-0 text-amber-400" />
                            <span className="text-xs font-semibold uppercase tracking-wider">{t('common.nextAfter', 'TIẾP SAU:')}</span>
                            <span className="text-xl font-black tracking-widest">{formattedCountdown}</span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                            <button
                                onClick={(e) => { e.stopPropagation(); handleStudyAhead(); }}
                                className="flex-1 w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer text-center flex items-center justify-center gap-2 touch-manipulation select-none"
                            >
                                <Zap className="w-4 h-4 fill-current text-white" />
                                <span>{t('kanji.studyAheadNow', 'Học trước ngay ({count} chữ)').replace('{count}', waiting.length)}</span>
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); exitReview(true); }}
                                className="w-full sm:w-auto py-3.5 px-6 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 active:translate-y-0.5 active:border-b-2 border-b-4 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer text-center relative z-30 touch-manipulation select-none"
                            >
                                {t('kanji.finishReviewSession', 'Kết thúc phiên ôn tập')}
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        // Check for any newly due or learn-ahead kanji while staying on the completion screen
        const learnAheadMs = getLearnAheadLimitMs();
        const checkWindow = learnAheadMs > 0 ? learnAheadMs : (20 * 60 * 1000);
        const newlyDueKanji = (kanjiList || []).filter(k => {
            const srs = srsData[k.id] || k.srsData;
            if (!srs) return false;
            if (completedCardIds.current.has(k.id) || (k.character && completedCardIds.current.has(k.character))) return false;
            const nextReviewVal = srs.nextReview || srs.nextReview_back;
            if (!nextReviewVal) return false;
            const reviewTime = parseNextReviewMs(nextReviewVal);
            return reviewTime > 0 && reviewTime <= (lastTick + checkWindow);
        });

        // When 0 cards are waiting -> Render Completion Screen
        return (
            <div className="min-h-screen flex flex-col justify-center items-center px-4 bg-transparent py-8 animate-fade-in">
                <div className="w-[600px] max-w-[95vw] mx-auto flex flex-col justify-center items-center space-y-6 bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-2xl border border-slate-200 dark:border-emerald-500/30">
                    <div className="flex flex-col items-center space-y-4 text-center">
                        <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-3xl flex items-center justify-center text-4xl animate-bounce">
                            🎉
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                            {t('kanji.completedTitle', 'Hoàn thành phiên ôn tập Kanji!')}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm">
                            {newlyDueKanji.length > 0
                                ? t('kanji.completedPromptDue', 'Hiện tại có thêm {count} chữ Kanji đến hạn / sắp đến hạn (trong vòng {mins} phút). Bạn có muốn ôn tiếp dứt điểm không?').replace('{count}', newlyDueKanji.length).replace('{mins}', Math.round(learnAheadMs / 60000))
                                : t('kanji.completedDesc', 'Chúc mừng! Bạn đã hoàn thành tất cả các thẻ Kanji trong phiên ôn tập này.')}
                        </p>
                    </div>

                    <div className="w-full pt-4">
                        {newlyDueKanji.length > 0 ? (
                            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        runStartReview(newlyDueKanji);
                                    }}
                                    className="flex-1 w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer text-center flex items-center justify-center gap-2 select-none"
                                >
                                    <RotateCw className="w-4 h-4" />
                                    <span>{t('kanji.continueReviewNow', 'Tiếp tục ôn tập ({count} thẻ)').replace('{count}', newlyDueKanji.length)}</span>
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); exitReview(true); }}
                                    className="w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider transition-all border-b-4 border-slate-300 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 cursor-pointer text-center select-none"
                                >
                                    {t('common.finish', 'Kết thúc')}
                                </button>
                            </div>
                        ) : (
                            <div className="flex justify-center w-full">
                                <button
                                    onClick={(e) => { e.stopPropagation(); exitReview(true); }}
                                    className="w-full py-3.5 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer text-center relative z-30 touch-manipulation select-none"
                                >
                                    {t('kanji.finishReviewSession', 'Kết thúc phiên ôn tập')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // ==================== STATS SCREEN ====================
    return (
        <div className="w-full pb-28 sm:pb-16 transition-colors duration-300">
            <TopTabBar tabs={KANJI_TABS} />
            <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-8 space-y-3.5 sm:space-y-6 mt-2.5 sm:mt-5 animate-fade-in">

                {/* Unified Hero Review Card (Single sleek native surface on mobile, classic 2-pane on desktop) */}
                <div className="relative overflow-hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-slate-800 dark:text-slate-100 shadow-xs group">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-6">
                        <div className="space-y-1 text-left w-full md:w-auto flex-1">
                            <div className="flex items-center justify-between md:justify-start gap-2">
                                <h1 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                                    {t('kanji.title', 'Ôn tập Kanji')}
                                </h1>
                                {leechKanjiItems.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setShowLeechManager(true)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 active:scale-95 transition-all cursor-pointer shrink-0 tabular-nums"
                                    >
                                        <span>{t('kanji.leechCards', 'Thẻ Khó')} ({leechKanjiItems.length})</span>
                                    </button>
                                )}
                            </div>
                            <p className="hidden sm:block text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md font-medium leading-relaxed">
                                {t('kanji.subtitle', 'Củng cố trí nhớ dài hạn bằng phương pháp lặp lại ngắt quãng thông minh.')}
                            </p>
                        </div>

                        <div className="flex flex-row md:flex-col items-center justify-between pt-3 md:pt-4 md:p-4 border-t border-slate-100 dark:border-slate-800/80 md:border md:border-slate-200 md:dark:border-slate-800 md:bg-slate-50 md:dark:bg-slate-950/80 md:rounded-2xl text-center w-full md:w-64 shrink-0 gap-3">
                            <div className="flex flex-col items-start md:items-center text-left md:text-center min-w-0">
                                <span className="text-3xl sm:text-4xl font-black font-mono tabular-nums text-slate-900 dark:text-white tracking-tight leading-none">
                                    {(savedSessionInfo ? savedSessionInfo.remaining : stats.dueToday).toLocaleString()}
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-1">{t('kanji.dueKanjiLabel', 'Kanji đến hạn ôn')}</span>
                            </div>
                            {savedSessionInfo ? (
                                <button
                                    type="button"
                                    onClick={handleResumeSavedSession}
                                    className="md:mt-2 px-4 sm:px-5 py-2.5 sm:py-3 md:w-full rounded-xl sm:rounded-2xl text-xs font-black tracking-wider uppercase transition-all bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-amber-700 text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0 min-h-[44px] select-none shadow-sm"
                                >
                                    <Play className="w-4 h-4 fill-white text-white shrink-0" />
                                    <span>{t('vocab.resumeReviewBtn', 'Tiếp tục ôn')}</span>
                                </button>
                            ) : stats.dueToday > 0 ? (
                                <button
                                    type="button"
                                    onClick={startReview}
                                    className="md:mt-2 px-4 sm:px-5 py-2.5 sm:py-3 md:w-full rounded-xl sm:rounded-2xl text-xs font-black tracking-wider uppercase transition-all bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-amber-700 text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0 min-h-[44px] select-none shadow-sm"
                                >
                                    <Play className="w-4 h-4 fill-white text-white shrink-0" />
                                    <span>{t('vocab.startReviewBtn', 'Bắt đầu ôn tập')}</span>
                                </button>
                            ) : nextDueKanjiInfo > 0 ? (
                                <SrsCountdownTimer targetMs={nextDueKanjiInfo} onExpire={() => setDashboardTick(Date.now())} />
                            ) : (
                                <button
                                    type="button"
                                    disabled
                                    className="md:mt-2 px-4 sm:px-5 py-2.5 sm:py-3 md:w-full rounded-xl sm:rounded-2xl text-xs font-black tracking-wider uppercase transition-all bg-slate-100 dark:bg-slate-800 border-b-4 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed flex items-center justify-center gap-2 shrink-0 min-h-[44px] select-none"
                                >
                                    <span>{t('vocab.allReviewed', 'Hết thẻ ôn tập')}</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Compact 3-Metric Strip on Mobile (Single native card with dividers) / 3 Cards on Desktop */}
                <div className="bg-white/95 dark:bg-slate-900/95 sm:bg-transparent sm:dark:bg-transparent backdrop-blur-md sm:backdrop-blur-none border sm:border-0 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-none grid grid-cols-3 divide-x sm:divide-x-0 divide-slate-100 dark:divide-slate-800 sm:gap-4 shadow-xs sm:shadow-none">
                    <div className="sm:bg-white sm:dark:bg-slate-900 sm:border-2 sm:border-slate-200 sm:dark:border-slate-800 sm:rounded-3xl p-2.5 sm:p-5 sm:shadow-sm transition-all">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1 sm:gap-3">
                            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-sky-500/12 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                                <Calendar className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[9.5px] sm:text-[10px] font-extrabold font-mono text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">{t('kanji.newCards', 'Học mới')}</p>
                                <h4 className="text-xs sm:text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">{stats.newCards} {t('kanji.charactersUnit', 'chữ')}</h4>
                            </div>
                        </div>
                    </div>

                    <div className="sm:bg-white sm:dark:bg-slate-900 sm:border-2 sm:border-slate-200 sm:dark:border-slate-800 sm:rounded-3xl p-2.5 sm:p-5 sm:shadow-sm transition-all">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1 sm:gap-3">
                            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-500/12 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                                <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[9.5px] sm:text-[10px] font-extrabold font-mono text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">{t('kanji.timeSpent', 'Thời gian')}</p>
                                <h4 className="text-xs sm:text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">{(stats.totalReps > 0 ? Math.round(stats.totalReps * 0.5) : 15).toLocaleString()} {t('common.minutes', 'phút')}</h4>
                            </div>
                        </div>
                    </div>

                    <div className="sm:bg-white sm:dark:bg-slate-900 sm:border-2 sm:border-slate-200 sm:dark:border-slate-800 sm:rounded-3xl p-2.5 sm:p-5 sm:shadow-sm transition-all">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1 sm:gap-3">
                            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                                <Target className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[9.5px] sm:text-[10px] font-extrabold font-mono text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">{t('kanji.retentionRate', 'Tỷ lệ nhớ')}</p>
                                <h4 className="text-xs sm:text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                                    {stats.kanjiLearned > 0 ? Math.min(100, Math.round(85 + (stats.longTerm / stats.kanjiLearned) * 15)) : 90}%
                                </h4>
                            </div>
                        </div>
                    </div>
                </div>

                {/* SRS Forecast Chart */}
                {kanjiList.length > 0 && (
                    <SRSForecastChart
                        items={forecastItems}
                        daysCount={14}
                        title={t('kanji.forecastTitle', 'Dự Báo Kanji Đến Hạn (14 Ngày Tới)')}
                    />
                )}

                {/* 4 SRS Stage Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col justify-between gap-1.5 sm:h-32 shadow-xs">
                        <span className="text-[10px] font-mono font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider truncate">{t('kanji.stageApprentice', 'Sơ cấp')}</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white">{stats.learning}</span>
                            <span className="text-[11px] sm:text-xs text-slate-400 font-mono">{t('kanji.charactersUnit', 'chữ')}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 sm:h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-sky-500 rounded-full" style={{ width: `${stats.kanjiLearned > 0 ? (stats.learning / stats.kanjiLearned) * 100 : 0}%` }} />
                        </div>
                    </div>

                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col justify-between gap-1.5 sm:h-32 shadow-xs">
                        <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider truncate">{t('kanji.stageGuru', 'Trung cấp')}</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white">{stats.shortTerm}</span>
                            <span className="text-[11px] sm:text-xs text-slate-400 font-mono">{t('kanji.charactersUnit', 'chữ')}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 sm:h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${stats.kanjiLearned > 0 ? (stats.shortTerm / stats.kanjiLearned) * 100 : 0}%` }} />
                        </div>
                    </div>

                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col justify-between gap-1.5 sm:h-32 shadow-xs">
                        <span className="text-[10px] font-mono font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider truncate">{t('kanji.stageMaster', 'Cao cấp')}</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white">{stats.longTerm}</span>
                            <span className="text-[11px] sm:text-xs text-slate-400 font-mono">{t('kanji.charactersUnit', 'chữ')}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 sm:h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-teal-500 rounded-full" style={{ width: `${stats.kanjiLearned > 0 ? (stats.longTerm / stats.kanjiLearned) * 100 : 0}%` }} />
                        </div>
                    </div>

                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border sm:border-2 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-5 flex flex-col justify-between gap-1.5 sm:h-32 shadow-xs">
                        <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">{t('kanji.stageExpert', 'Chuyên gia')}</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl sm:text-3xl font-black font-mono tabular-nums text-slate-900 dark:text-white">{stats.expert}</span>
                            <span className="text-[11px] sm:text-xs text-slate-400 font-mono">{t('kanji.charactersUnit', 'chữ')}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 sm:h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${stats.kanjiLearned > 0 ? (stats.expert / stats.kanjiLearned) * 100 : 0}%` }} />
                        </div>
                    </div>
                </div>

            </div>

            {/* Leech Manager Modal */}
            <LeechManagerModal
                isOpen={showLeechManager}
                onClose={() => setShowLeechManager(false)}
                kanjiItems={showLeechManager ? kanjiList.map(k => ({
                    ...k,
                    userMnemonic: srsData[k.id]?.userMnemonic || srsData[k.id]?.mnemonic || k.userMnemonic || k.mnemonic || '',
                    mnemonic: srsData[k.id]?.mnemonic || srsData[k.id]?.userMnemonic || k.mnemonic || k.userMnemonic || '',
                    lapseCount: srsData[k.id]?.lapseCount || 0
                })) : []}
                scopeType="kanji"
                onResetLeechCount={handleResetKanjiLeech}
                onSaveMnemonic={async (item, newText) => {
                    const targetId = item.id || item.character || item.kanji;
                    if (!targetId) return;
                    setSrsData(prev => ({
                        ...prev,
                        [targetId]: {
                            ...(prev[targetId] || {}),
                            userMnemonic: newText,
                            mnemonic: newText
                        }
                    }));
                    setKanjiList(prev => prev.map(k => ((k.id === targetId || k.character === targetId) ? { ...k, userMnemonic: newText, mnemonic: newText } : k)));
                    if (userId) {
                        try {
                            await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, String(targetId)), { userMnemonic: newText, mnemonic: newText }, { merge: true });
                        } catch (e) {
                            console.warn('Error saving kanji mnemonic from leech manager:', e);
                        }
                    }
                }}
            />

            {/* SRS Mode Selection Modal (Flashcard / Quiz / Typing) */}
            <SrsModeSelectModal
                isOpen={showModeModal}
                onClose={() => {
                    pendingModeCardsRef.current = null;
                    setShowModeModal(false);
                }}
                title={t('kanji.selectReviewMode', 'Chọn chế độ ôn tập Kanji')}
                cardCount={pendingModeCardsRef.current?.length || dueKanji.length}
                onSelectMode={(mode) => {
                    const cardsToRun = pendingModeCardsRef.current;
                    pendingModeCardsRef.current = null;
                    applyReviewModeType(mode);
                    runStartReview(cardsToRun, mode);
                }}
            />
        </div>
    );
};

export default KanjiReviewScreen;
