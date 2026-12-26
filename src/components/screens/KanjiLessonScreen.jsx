import React, { useState, useEffect, useMemo, useRef } from 'react'
import LoadingIndicator from '../ui/LoadingIndicator';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate, useSearchParams } from 'react-router-dom'
import HanziWriter from 'hanzi-writer';
import { ChevronLeft, ChevronRight, Plus, BookOpen, PenTool, Award, Volume2, Check, X, Lightbulb, RotateCcw, Keyboard, Layers, RefreshCw, ArrowLeft, Search, User, Heart, Bookmark } from 'lucide-react'
import { db, appId } from '../../config/firebase';
import { collection, getDocs, doc, setDoc, getDoc, deleteDoc, increment, addDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { ROUTES } from '../../router';
import { playCorrectSound, playIncorrectSound, playCompletionFanfare, playFlipSound } from '../../utils/soundEffects';
import { speakJapanese } from '../../utils/audio';
import { getJotobaKanjiData, JOTOBA_KANJI_DATA } from '../../data/jotobaKanjiData';
import { logKanjiActivity } from '../../utils/kanjiHistory';
import { fetchJotobaWordData, accentNumberToPitchParts } from '../../utils/pitchAccent';
import { showToast } from '../../utils/toast';
import { getSafeLocalDateString } from '../../utils/streakHelper';
import { renderMaziiStyleKanji, fetchKanjiSvg } from '../../utils/kanjiStroke';
import { getSharedKanjiList, getSharedVocabList, getSharedKanjiSrs, updateCachedUserSrs, updateCachedKanjiProgress, getCachedKanjiList, getCachedVocabList, getCachedUserSrsData, getCachedKanjiMap } from '../../utils/kanjiService';
import { normalize, toHiragana, normalizeVietnamese, decodeTelex, applyRealtimeTelexInput } from '../../utils/ankiDiff';
import { useKanjiMeaningResolver } from '../../utils/kanjiEnglishMeanings';
import KanjiGamesSection from '../kanjiGames/KanjiGamesSection';
// ── Module-level data cache ────────────────────────────────────────────────
// Survives component unmount/remount (e.g. Back from KanjiScreen detail).
// Cleared only when the browser tab is closed or hard-refreshed.
const _lessonDataCache = {
    kanjiList: null,
    vocabList: null,
    // UI state — persisted so back-navigation restores exact position
    currentIndex: 0,
    viewedSet: new Set([0]),
    isCompleted: false,
    level: null,
    day: null,
};

// Instant fallback from pre-compiled static OpenJLPT dataset (2,443 kanji)
const getInitialKanjiList = () => {
    if (_lessonDataCache.kanjiList && _lessonDataCache.kanjiList.length > 0) {
        return _lessonDataCache.kanjiList;
    }
    const memCached = getCachedKanjiList();
    if (memCached && memCached.length > 0) {
        return memCached;
    }
    const baseList = Object.values(JOTOBA_KANJI_DATA || {}).map(k => ({
        id: k.literal,
        character: k.literal,
        meaning: k.meaningVi || (k.meanings ? k.meanings.join(', ') : ''),
        meaningVi: k.meaningVi || '',
        sinoViet: k.sinoViet || '',
        onyomi: k.onyomi ? (Array.isArray(k.onyomi) ? k.onyomi.join('、') : k.onyomi) : '',
        kunyomi: k.kunyomi ? (Array.isArray(k.kunyomi) ? k.kunyomi.join('、') : k.kunyomi) : '',
        level: k.level,
        strokeCount: k.stroke_count,
        openJlptOrder: k.openJlptOrder,
        frequency: k.frequency
    }));
    try {
        const localEditedMap = typeof getCachedKanjiMap === 'function' ? getCachedKanjiMap() : {};
        if (localEditedMap && Object.keys(localEditedMap).length > 0) {
            const map = new Map(baseList.map(k => [k.id || k.character, k]));
            Object.values(localEditedMap).forEach(ed => {
                const key = ed.id || ed.character;
                if (key) map.set(key, { ...(map.get(key) || {}), ...ed });
            });
            return Array.from(map.values());
        }
    } catch (_) {}
    return baseList;
};

const getInitialVocabList = () => {
    if (_lessonDataCache.vocabList && _lessonDataCache.vocabList.length > 0) {
        return _lessonDataCache.vocabList;
    }
    const memCached = getCachedVocabList();
    if (memCached && memCached.length > 0) {
        return memCached;
    }
    return [];
};

// ==================== MAIN COMPONENT ====================
const KanjiLessonScreen = ({ awardXP, isAdmin = false, profile: propProfile = null }) => {
    const { t } = useLanguage();
    const { resolveKanjiMeaning, isEnglishExplanation } = useKanjiMeaningResolver();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const level = searchParams.get('level') || 'N5';
    const day = parseInt(searchParams.get('day') || '1');
    // Data — instant seed from cache or static dictionary
    const [kanjiList, setKanjiList] = useState(getInitialKanjiList);
    const [vocabList, setVocabList] = useState(getInitialVocabList);
    const [loading, setLoading] = useState(false);
    // UI State
    const [activeMode, setActiveMode] = useState('flashcard');
    const [flashcardType, setFlashcardType] = useState('kanji');
    const [testMode, setTestMode] = useState(null);
    // Kanji Flip Mode State
    const [showKanjiFlipMode, setShowKanjiFlipMode] = useState(false);
    const [kanjiFlipCards, setKanjiFlipCards] = useState([]);
    const [kanjiFlipIndex, setKanjiFlipIndex] = useState(0);
    const [kanjiFlipFlipped, setKanjiFlipFlipped] = useState(false);
    const [kanjiFlipKnownSet, setKanjiFlipKnownSet] = useState(new Set());
    const [kanjiFlipUnknownSet, setKanjiFlipUnknownSet] = useState(new Set());
    const [kanjiFlipComplete, setKanjiFlipComplete] = useState(false);
    const [kanjiFlipRound, setKanjiFlipRound] = useState(1);
    const [kanjiFlipAllDone, setKanjiFlipAllDone] = useState(false);
    // Restore UI state from cache if same lesson (same level+day), else start fresh
    const sameLesson = _lessonDataCache.level === (searchParams.get('level') || 'N5') &&
        _lessonDataCache.day === parseInt(searchParams.get('day') || '1');
    const [currentIndex, setCurrentIndex] = useState(() => sameLesson ? _lessonDataCache.currentIndex : 0);
    const [viewedSet, setViewedSet] = useState(() => sameLesson ? _lessonDataCache.viewedSet : new Set([0]));
    const [isCompleted, setIsCompleted] = useState(() => sameLesson ? _lessonDataCache.isCompleted : false);
    const [showCelebration, setShowCelebration] = useState(false);
    const [srsAddedSet, setSrsAddedSet] = useState(() => {
        const cached = getCachedUserSrsData();
        return cached ? new Set(Object.keys(cached)) : new Set();
    });
    const [srsDataMap, setSrsDataMap] = useState(() => {
        const cached = getCachedUserSrsData();
        return cached ? new Map(Object.entries(cached)) : new Map();
    });
    const [toastMessage, setToastMessage] = useState(null);
    const [showSrsConfirm, setShowSrsConfirm] = useState(false); // SRS confirmation modal
    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 2000);
    };
    // User Profile, Dark Mode, Search and Notifications
    const [profile, setProfile] = useState(() => {
        if (propProfile) return propProfile;
        try {
            return JSON.parse(localStorage.getItem('quizki-profile') || 'null');
        } catch (_) {
            return null;
        }
    });

    useEffect(() => {
        if (propProfile) setProfile(propProfile);
    }, [propProfile]);

    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
    const [searchTerm, setSearchTerm] = useState('');
    const [showNotifications, setShowNotifications] = useState(false);
    // Writer ref
    const writerRef = useRef(null);
    const writerContainerRef = useRef(null);
    const userId = getAuth().currentUser?.uid;
    useEffect(() => {
        if (!userId) return;
        const loadProfile = async () => {
            try {
                const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
                const snap = await getDoc(profileRef);
                if (snap.exists()) {
                    setProfile(snap.data());
                }
            } catch (e) {
                console.error('Error loading profile:', e);
            }
        };
        loadProfile();
    }, [userId]);
    useEffect(() => {
        if (level !== 'N5') {
            const userIsAdmin = isAdmin || (profile?.email && ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'].includes(profile.email));
            const hasKanjiAccess = userIsAdmin || profile?.isPremiumUnlocked || profile?.isPremium || (profile?.unlockedSpecializedPackages || []).includes('kanji_zen') || (profile?.unlockedSpecializedPackages || []).includes('premium');
            if (!hasKanjiAccess) {
                navigate(ROUTES.KANJI_STUDY);
            }
        }
    }, [profile, level, navigate, isAdmin]);
    useEffect(() => {
        if (!userId) return;
        const loadSrs = async () => {
            try {
                const srs = await getSharedKanjiSrs(userId);
                const map = new Map(Object.entries(srs));
                setSrsDataMap(map);
                setSrsAddedSet(new Set(Object.keys(srs)));
            } catch (e) {
                console.error('Error loading kanjiSRS:', e);
            }
        };
        loadSrs();
    }, [userId]);
    // Asynchronous background data loading & prefetching without blocking screen render
    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            try {
                const [kanjiData, vocabData] = await Promise.all([
                    getSharedKanjiList(),
                    getSharedVocabList()
                ]);
                if (!isMounted) return;
                // Populate module-level cache so back-navigation is instant
                _lessonDataCache.kanjiList = kanjiData;
                _lessonDataCache.vocabList = vocabData;
                setKanjiList(kanjiData);
                setVocabList(vocabData);
                // ── INLINE PREFETCH ────────────────────────────────────────────────
                const level_ = new URLSearchParams(window.location.search).get('level') || 'N5';
                const day_ = parseInt(new URLSearchParams(window.location.search).get('day') || '1');
                const filtered = kanjiData.filter(k => k.level === level_);
                filtered.sort((a, b) => {
                    const jA = getJotobaKanjiData(a.character);
                    const jB = getJotobaKanjiData(b.character);
                    const orderA = a.openJlptOrder || jA?.openJlptOrder || 9999;
                    const orderB = b.openJlptOrder || jB?.openJlptOrder || 9999;
                    if (orderA !== orderB) return orderA - orderB;
                    const sA = jA?.stroke_count || parseInt(a.strokeCount) || 999;
                    const sB = jB?.stroke_count || parseInt(b.strokeCount) || 999;
                    if (sA !== sB) return sA - sB;
                    return (jA?.frequency || 9999) - (jB?.frequency || 9999);
                });
                const start = (day_ - 1) * 10;
                const todayK = filtered.slice(start, start + 10);
                const todayChars = todayK.map(k => k.character);
                const todayV = vocabData.filter(v => v.word && todayChars.some(c => v.word.includes(c)));
                // Fire-and-forget background prefetch — don't block UI
                (async () => {
                    for (const k of todayK) {
                        try { await fetchKanjiSvg(k.character); } catch (_) { }
                    }
                    for (const v of todayV) {
                        try { await fetchJotobaWordData(v.word); } catch (_) { }
                    }
                })();
            } catch (e) {
                console.warn('Background sync error:', e);
            }
        };
        load();
        return () => { isMounted = false; };
    }, []);
    // Listen to cache updates and sync state across all screens
    useEffect(() => {
        const handleCacheUpdate = (e) => {
            const { type, data } = e.detail;
            if (type === 'kanji') {
                setKanjiList(prev => {
                    const idx = prev.findIndex(k => k.id === data.id);
                    if (idx !== -1) {
                        return prev.map(k => k.id === data.id ? { ...k, ...data } : k);
                    } else {
                        return [...prev, data];
                    }
                });
            } else if (type === 'kanji-delete') {
                setKanjiList(prev => prev.filter(k => k.id !== data));
            } else if (type === 'vocab') {
                setVocabList(prev => {
                    const idx = prev.findIndex(v => v.id === data.id);
                    if (idx !== -1) {
                        return prev.map(v => v.id === data.id ? { ...v, ...data } : v);
                    } else {
                        return [...prev, data];
                    }
                });
            } else if (type === 'vocab-delete') {
                setVocabList(prev => prev.filter(v => v.id !== data));
            }
        };

        const handleCacheReloaded = (e) => {
            const { kanjiList, vocabList } = e.detail;
            if (kanjiList) setKanjiList(kanjiList);
            if (vocabList) setVocabList(vocabList);
        };

        window.addEventListener('kanji-cache-updated', handleCacheUpdate);
        window.addEventListener('kanji-cache-reloaded', handleCacheReloaded);
        return () => {
            window.removeEventListener('kanji-cache-updated', handleCacheUpdate);
            window.removeEventListener('kanji-cache-reloaded', handleCacheReloaded);
        };
    }, []);
    // Keep module cache in sync with UI state so back-navigation restores correctly
    useEffect(() => {
        _lessonDataCache.currentIndex = currentIndex;
        _lessonDataCache.viewedSet = viewedSet;
        _lessonDataCache.isCompleted = isCompleted;
        _lessonDataCache.level = level;
        _lessonDataCache.day = day;
    }, [currentIndex, viewedSet, isCompleted, level, day]);

    // Track last active lesson in localStorage for tab redirect
    useEffect(() => {
        if (level && day) {
            localStorage.setItem('last_kanji_lesson', `/kanji/study/lesson?level=${level}&day=${day}`);
        }
    }, [level, day]);

    const handleBackToRoadmap = () => {
        localStorage.removeItem('last_kanji_lesson');
        navigate(ROUTES.KANJI_STUDY);
    };
    // Reset when day/level changes (new lesson)
    useEffect(() => {
        if (sameLesson) return; // skip reset if restoring from cache
        setCurrentIndex(0);
        setViewedSet(new Set([0]));
        setIsCompleted(false);
        setShowCelebration(false);
        setActiveMode('flashcard');
        setFlashcardType('kanji');
        setTestMode(null);
    }, [day, level]);
    // Today's 10 kanji — MUST use same sorting as KanjiStudyScreen
    const todayKanji = useMemo(() => {
        const filtered = kanjiList.filter(k => k.level === level);
        // Sort matching Tra cứu Kanji (OpenJLPT order → stroke count → frequency)
        filtered.sort((a, b) => {
            const jA = getJotobaKanjiData(a.character);
            const jB = getJotobaKanjiData(b.character);
            const orderA = a.openJlptOrder || jA?.openJlptOrder || 9999;
            const orderB = b.openJlptOrder || jB?.openJlptOrder || 9999;
            if (orderA !== orderB) return orderA - orderB;
            const strokeA = jA?.stroke_count || parseInt(a.strokeCount) || 999;
            const strokeB = jB?.stroke_count || parseInt(b.strokeCount) || 999;
            if (strokeA !== strokeB) return strokeA - strokeB;
            const freqA = jA?.frequency || 9999;
            const freqB = jB?.frequency || 9999;
            return freqA - freqB;
        });
        const start = (day - 1) * 10;
        return filtered.slice(start, start + 10);
    }, [kanjiList, level, day]);
    // Vocab for today's kanji (deduplicated by cleanWord)
    const todayVocab = useMemo(() => {
        const chars = todayKanji.map(k => k.character);
        const seen = new Set();
        const result = [];
        for (const v of vocabList) {
            if (!v.word || !v.meaning) continue;
            const cleanWord = v.word.replace(/\s*\([^)]*\)/g, '').trim();
            if (cleanWord && chars.some(c => v.word.includes(c)) && !seen.has(cleanWord)) {
                seen.add(cleanWord);
                result.push(v);
            }
        }
        return result;
    }, [todayKanji, vocabList]);
    // (Prefetch is now handled inline inside the load() above)
    const currentKanji = todayKanji[currentIndex] || null;
    // Vocab for current kanji (deduplicated by cleanWord)
    const currentVocab = useMemo(() => {
        if (!currentKanji) return [];
        const list = vocabList.filter(v => v.word?.includes(currentKanji.character));
        const levelOrder = { 'N5': 1, 'N4': 2, 'N3': 3, 'N2': 4, 'N1': 5 };
        list.sort((a, b) => {
            const orderA = levelOrder[a.level] || 99;
            const orderB = levelOrder[b.level] || 99;
            if (orderA !== orderB) return orderA - orderB;
            return (a.word || '').length - (b.word || '').length;
        });
        const seen = new Set();
        const result = [];
        for (const v of list) {
            const cleanWord = v.word ? v.word.replace(/\s*\([^)]*\)/g, '').trim() : '';
            if (cleanWord && !seen.has(cleanWord)) {
                seen.add(cleanWord);
                result.push(v);
            }
        }
        return result;
    }, [currentKanji, vocabList]);
    // HanziWriter stroke animation
    useEffect(() => {
        if (!currentKanji || !writerContainerRef.current || activeMode !== 'flashcard' || flashcardType !== 'kanji') return;
        let cancelled = false;
        let animTimer = null;
        // Cancel previous writer animation
        if (writerRef.current) {
            try { writerRef.current.cancelQuiz?.(); } catch (_) { }
            try { writerRef.current.hideCharacter?.(); } catch (_) { }
            writerRef.current = null;
        }
        writerContainerRef.current.innerHTML = '';
        const showFallback = () => {
            if (!cancelled && writerContainerRef.current) {
                writerContainerRef.current.innerHTML = `<span class="fallback-char" style="font-size:120px;color:#0891b2;font-family:'BIZ UDPMincho', 'MS Mincho', 'ＭＳ 明朝', 'Hiragino Mincho ProN', 'Yu Mincho', serif;line-height:1">${currentKanji.character}</span>`;
            }
        };
        renderMaziiStyleKanji(writerContainerRef.current, currentKanji.character, {
            animDuration: 0.5,
            delayBetween: 0.2,
            strokeWidth: 5,
        }).then((ctrl) => {
            if (cancelled) {
                ctrl.stop();
            } else {
                writerRef.current = ctrl;
            }
        }).catch((err) => {
            console.error('Mazii style render error:', err);
            showFallback();
        });
        return () => {
            cancelled = true;
            if (writerRef.current) writerRef.current.stop();
            writerRef.current = null;
        };
    }, [currentKanji, activeMode, flashcardType, showKanjiFlipMode]);
    // Navigation
    const goTo = (idx) => {
        if (idx < 0 || idx >= todayKanji.length) return;
        setCurrentIndex(idx);
        setViewedSet(prev => new Set([...prev, idx]));
    };
    // Check all viewed
    useEffect(() => {
        if (todayKanji.length > 0 && viewedSet.size >= todayKanji.length) {
            setIsCompleted(true);
        }
    }, [viewedSet, todayKanji]);
    // Initialize SRS for studied kanji
    const initializeSRS = async (kanjiIds) => {
        if (!userId) return;
        const now = Date.now();
        try {
            const newKanjiIds = kanjiIds.filter(id => !srsAddedSet.has(id));

            for (const kanjiId of kanjiIds) {
                const kanjiObj = todayKanji.find(k => k.id === kanjiId);
                const char = kanjiObj?.character || kanjiObj?.literal || '';
                const newSrs = {
                    character: char,
                    interval: 0,
                    ease: 2.5,
                    nextReview: now, // Due immediately for first review
                    lastReview: now,
                    reps: 0,
                    learningStep: null,
                    isLapsed: false,
                    lapseCount: 0,
                    prelapseInterval: null,
                    state: 'NEW'
                };
                await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, kanjiId), newSrs, { merge: true });
                updateCachedUserSrs(userId, kanjiId, newSrs, char);
            }

            if (newKanjiIds.length > 0) {
                const totalXp = Math.min(100, newKanjiIds.length * 10);
                if (totalXp > 0 && awardXP) {
                    awardXP(totalXp, 'kanji_lesson_srs', { eventKey: `kanji_srs_batch_${level}_${day}_${newKanjiIds.length}` });
                }

                // Cập nhật hoạt động Kanji mới hàng ngày
                const todayDateString = getSafeLocalDateString();
                const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayDateString);
                await setDoc(activityRef, {
                    newKanjiAdded: increment(newKanjiIds.length)
                }, { merge: true }).catch(err => console.warn('Lỗi ghi activity Kanji mới:', err));

                setSrsAddedSet(prev => new Set([...prev, ...newKanjiIds]));
            }
        } catch (e) {
            console.error('Error initializing SRS:', e);
        }
    };
    // Handle the "Complete day" button click
    const handleCompleteClick = () => {
        // If user has manually added some (but not all) kanji, ask for confirmation
        const allKanjiIds = todayKanji.map(k => k.id).filter(Boolean);
        const addedCount = allKanjiIds.filter(id => srsAddedSet.has(id)).length;
        if (addedCount > 0 && addedCount < allKanjiIds.length) {
            // Some kanji were manually added, ask what to do
            setShowSrsConfirm(true);
        } else {
            // No manual additions or all already added -> add all
            handleComplete('all');
        }
    };
    // Celebration
    const handleComplete = async (srsMode = 'all') => {
        setShowSrsConfirm(false);
        setShowCelebration(true);
        // Determine which kanji to add to SRS
        const allKanjiIds = todayKanji.map(k => k.id).filter(Boolean);
        let kanjiIdsToAdd;
        if (srsMode === 'added-only') {
            // Only add the ones user already manually added
            kanjiIdsToAdd = allKanjiIds.filter(id => srsAddedSet.has(id));
        } else {
            // Add all kanji
            kanjiIdsToAdd = allKanjiIds;
        }
        if (kanjiIdsToAdd.length > 0) {
            await initializeSRS(kanjiIdsToAdd);
        }
        // Save day completion progress (award +25 XP ONLY the first time this day is completed!)
        let alreadyCompletedDay = false;
        if (userId) {
            try {
                const progressDocRef = doc(db, `artifacts/${appId}/users/${userId}/kanjiProgress`, `${level}_day${day}`);
                const existingSnap = await getDoc(progressDocRef);
                alreadyCompletedDay = existingSnap.exists();
                await setDoc(progressDocRef, {
                    level,
                    day,
                    completedAt: Date.now(),
                    kanjiCount: todayKanji.length,
                    srsCount: kanjiIdsToAdd.length,
                }, { merge: true });
                updateCachedKanjiProgress(userId, level, day, {
                    level,
                    day,
                    completedAt: Date.now(),
                    kanjiCount: todayKanji.length,
                    srsCount: kanjiIdsToAdd.length,
                });
            } catch (e) { console.error('Error saving progress:', e); }
        }
        // Log study history activities
        logKanjiActivity(userId, {
            type: 'lesson',
            title: t('kanji.completedDayActivity', 'Completed {level}: Day {day}').replace('{level}', level).replace('{day}', day),
            details: t('kanji.finishedKanjiDetails', 'Studied {count} Kanji characters').replace('{count}', todayKanji.length)
        });
        if (kanjiIdsToAdd.length > 0) {
            logKanjiActivity(userId, {
                type: 'save',
                title: t('kanji.savedKanjiActivity', 'Saved {count} {level} Kanji characters').replace('{count}', kanjiIdsToAdd.length).replace('{level}', level),
                details: t('kanji.savedToReviewDetails', 'Saved to SRS review list')
            });
        }
        // Play celebration sound
        playCompletionFanfare();
        if (awardXP && !alreadyCompletedDay) {
            awardXP(25, 'kanji_lesson_complete', { eventKey: `kanji_day_done_${level}_${day}` });
        }
    };
    // Navigate to next day
    const goToNextDay = () => {
        setSearchParams({ level, day: String(day + 1) });
    };
    // Enter key handler for celebration overlay
    useEffect(() => {
        const handleCelebrationKeyDown = (e) => {
            if (showCelebration && e.key === 'Enter') {
                e.preventDefault();
                goToNextDay();
            }
        };
        window.addEventListener('keydown', handleCelebrationKeyDown);
        return () => window.removeEventListener('keydown', handleCelebrationKeyDown);
    }, [showCelebration, goToNextDay]);

    // Keyboard navigation (Left / Right arrows) for lesson mode
    useEffect(() => {
        if (activeMode !== 'flashcard' && activeMode !== 'lesson') return;
        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.key === 'ArrowLeft') {
                if (currentIndex > 0) goTo(currentIndex - 1);
            } else if (e.key === 'ArrowRight') {
                if (currentIndex === todayKanji.length - 1) {
                    handleCompleteClick();
                } else {
                    goTo(currentIndex + 1);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeMode, currentIndex, todayKanji.length, handleCompleteClick, goTo]);
    if (loading) {
        return <LoadingIndicator text={t('kanji.loadingLessonData', 'Đang tải dữ liệu bài học...')} />;
    }
    if (todayKanji.length === 0) {
        return (
            <div className="max-w-4xl mx-auto text-center py-20">
                <p className="text-gray-400 text-lg">{t('kanji.noKanjiForDay', 'Không có kanji cho ngày {day} cấp {level}').replace('{day}', day).replace('{level}', level)}</p>
                <button onClick={handleBackToRoadmap} className="mt-4 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors">
                    {t('kanji.backToRoadmap', 'Quay lại lộ trình')}
                </button>
            </div>
        );
    }
    // ==================== CELEBRATION OVERLAY ====================
    if (showCelebration) {
        return (
            <div className="fixed inset-0 bg-slate-900/95 z-50 flex items-center justify-center">
                <div className="text-center space-y-6 animate-bounce-in">
                    <div className="relative">
                        {Array.from({ length: 30 }).map((_, i) => (
                            <div key={i} className="absolute animate-confetti" style={{
                                left: `${Math.random() * 300 - 150}px`,
                                top: `${Math.random() * -200 - 50}px`,
                                width: '8px', height: '8px', borderRadius: '2px',
                                backgroundColor: ['#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#14b8a6', '#ec4899'][i % 6],
                                animationDelay: `${Math.random() * 2}s`,
                                animationDuration: `${2 + Math.random() * 2}s`,
                            }} />
                        ))}
                        <Award className="w-24 h-24 text-yellow-400 mx-auto" />
                    </div>
                    <h1 className="text-4xl font-bold text-white">{t('kanji.congratulations', '🎉 Chúc mừng!')}</h1>
                    <p className="text-xl text-cyan-400">{t('kanji.completedDay', 'Hoàn thành ngày {day} - {level}').replace('{day}', day).replace('{level}', level)}</p>
                    <p className="text-gray-400">{t('kanji.learnedKanjiToday', 'Bạn đã học {count} chữ Kanji hôm nay!').replace('{count}', todayKanji.length)}</p>
                    <p className="text-gray-500 text-sm">{t('kanji.kanjiAddedToSrs', 'Các chữ Kanji đã được thêm vào hệ thống ôn tập SRS')}</p>
                    <div className="flex flex-col gap-3 justify-center mt-8 w-full max-w-sm mx-auto">
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => { setShowCelebration(false); setActiveMode('test'); }}
                                className="w-full px-4 py-3 bg-sky-500 hover:bg-sky-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-sky-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-1.5 focus:outline-none cursor-pointer">
                                <PenTool className="w-5 h-5" /><span>{t('kanji.advancedStudy', 'Học nâng cao')}</span>
                            </button>
                            <button onClick={() => navigate(ROUTES.KANJI_REVIEW)}
                                className="w-full px-4 py-3 bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-amber-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex flex-col items-center justify-center gap-1.5 focus:outline-none cursor-pointer">
                                <RefreshCw className="w-5 h-5" /><span>{t('kanji.review', 'Ôn tập')}</span>
                            </button>
                        </div>
                        <div className="flex gap-2 mt-1">
                            <button onClick={handleBackToRoadmap} className="px-4 py-3 flex items-center justify-center rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 active:translate-y-0.5 active:border-b-2 border-b-4 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase transition-all cursor-pointer">
                                <ArrowLeft className="w-4 h-4 mr-1" /> {t('kanji.roadmap', 'Lộ trình')}
                            </button>
                            <button onClick={goToNextDay}
                                className="flex-1 px-4 py-3 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer">
                                <span>{t('kanji.nextDay', 'Ngày {day}').replace('{day}', day + 1)}</span> <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
                <style>{`
                    @keyframes confetti { 0%{transform:translateY(0) rotate(0);opacity:1} 100%{transform:translateY(400px) rotate(720deg);opacity:0} }
                    .animate-confetti{animation:confetti 3s ease-in infinite}
                    @keyframes bounce-in{0%{transform:scale(0.3);opacity:0}50%{transform:scale(1.05)}70%{transform:scale(0.95)}100%{transform:scale(1);opacity:1}}
                    .animate-bounce-in{animation:bounce-in 0.6s ease-out}
                `}</style>
            </div>
        );
    }
    // ==================== TEST MODES ====================
    if (testMode) {
        return <TestModeView
            testMode={testMode}
            todayKanji={todayKanji}
            todayVocab={todayVocab}
            vocabList={vocabList}
            onBack={() => setTestMode(null)}
            level={level}
            speakJapanese={speakJapanese}
        />;
    }
    if (activeMode === 'test') {
        const MODES = [
            { id: 'hanviet', label: t('kanji.hanvietQuiz', 'Hán Việt'), fullLabel: t('kanji.hanvietQuiz', 'Trắc nghiệm Hán Việt'), icon: BookOpen, desc: t('kanji.hanvietQuizDesc', 'Chọn đúng âm Hán Việt'), bg: 'bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white' },
            { id: 'vocab', label: t('kanji.vocabQuiz', 'Từ vựng'), fullLabel: t('kanji.vocabQuiz', 'Trắc nghiệm Từ vựng'), icon: Layers, desc: t('kanji.vocabQuizDesc', 'Chọn cách đọc Hiragana'), bg: 'bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white' },
            { id: 'typing', label: t('kanji.typingQuiz', 'Tự luận'), fullLabel: t('kanji.typingQuiz', 'Tự luận (Âm đọc)'), icon: Keyboard, desc: t('kanji.typingQuizDesc', 'Gõ âm On hoặc Hán Việt'), bg: 'bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-white' },
            { id: 'writing', label: t('kanji.writingCanvas', 'Vẽ viết'), fullLabel: t('kanji.writingCanvas', 'Vẽ viết Kanji'), icon: PenTool, desc: t('kanji.writingCanvasDesc', 'Luyện viết nét Hán tự'), bg: 'bg-teal-600 hover:bg-teal-500 border-b-4 border-teal-800 text-white' },
        ];
        return (
            <div className="max-w-4xl mx-auto pt-3 sm:pt-6 pb-2 px-3 sm:px-4 space-y-5 sm:space-y-7 animate-fade-in">
                <div className="flex items-center gap-3">
                    <button onClick={() => setActiveMode('flashcard')}
                        className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 active:translate-y-0.5 active:border-b-2 transition-all cursor-pointer shrink-0">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="min-w-0">
                        <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-tight truncate">
                            {t('kanji.practiceModes', 'Luyện tập')} • {level} - Ngày {day}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                            {todayKanji.length} chữ Kanji ({todayKanji.map(k => k.character).join(' ')})
                        </p>
                    </div>
                </div>

                {/* 4 Core Kanji Practice Modes — Compact 2x2 on Mobile */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                    {MODES.map(m => (
                        <button key={m.id} onClick={() => setTestMode(m.id)}
                            className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl ${m.bg} shadow-sm active:translate-y-0.5 active:border-b-0 transition-all flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 group cursor-pointer text-left`}>
                            <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                                <m.icon className="w-5 h-5 sm:w-7 sm:h-7 drop-shadow-sm text-white" />
                            </div>
                            <div className="text-left flex-1 min-w-0">
                                <h3 className="text-sm sm:text-lg font-black leading-tight tracking-wide">
                                    <span className="sm:hidden">{m.label}</span>
                                    <span className="hidden sm:inline">{m.fullLabel}</span>
                                </h3>
                                <p className="text-white/85 text-[11px] sm:text-xs leading-snug mt-0.5 line-clamp-2">{m.desc}</p>
                            </div>
                        </button>
                    ))}
                </div>

                {/* 10 Mobile-First Kanji Arcade Games for This Lesson */}
                <KanjiGamesSection
                    todayKanji={todayKanji}
                    allKanji={kanjiList}
                    level={level}
                    day={day}
                />
            </div>
        );
    }
    // ==================== KANJI FLIP MODE HANDLERS ====================
    const startKanjiFlipMode = () => {
        const cards = [...todayKanji];
        setKanjiFlipCards(cards);
        setKanjiFlipIndex(0);
        setKanjiFlipFlipped(false);
        setKanjiFlipKnownSet(new Set());
        setKanjiFlipUnknownSet(new Set());
        setKanjiFlipComplete(false);
        setKanjiFlipRound(1);
        setKanjiFlipAllDone(false);
        setShowKanjiFlipMode(true);
    };
    const handleKanjiFlipCard = () => {
        setKanjiFlipFlipped(!kanjiFlipFlipped);
        playFlipSound();
    };
    const handleKanjiFlipKnown = () => {
        if (!kanjiFlipFlipped) return;
        const currentCard = kanjiFlipCards[kanjiFlipIndex];
        setKanjiFlipKnownSet(prev => new Set([...prev, currentCard.id]));
        setTimeout(() => {
            if (kanjiFlipIndex < kanjiFlipCards.length - 1) {
                setKanjiFlipIndex(kanjiFlipIndex + 1);
                setKanjiFlipFlipped(false);
            } else {
                checkKanjiFlipCompletion();
            }
        }, 300);
    };
    const handleKanjiFlipUnknown = () => {
        if (!kanjiFlipFlipped) return;
        const currentCard = kanjiFlipCards[kanjiFlipIndex];
        setKanjiFlipUnknownSet(prev => new Set([...prev, currentCard.id]));
        setTimeout(() => {
            if (kanjiFlipIndex < kanjiFlipCards.length - 1) {
                setKanjiFlipIndex(kanjiFlipIndex + 1);
                setKanjiFlipFlipped(false);
            } else {
                checkKanjiFlipCompletion();
            }
        }, 300);
    };
    const checkKanjiFlipCompletion = () => {
        setKanjiFlipComplete(true);
    };
    const continueKanjiFlipUnknown = () => {
        // Filter cards that were marked unknown
        const remainingCards = kanjiFlipCards.filter(k => kanjiFlipUnknownSet.has(k.id));
        if (remainingCards.length === 0) {
            setKanjiFlipAllDone(true);
            return;
        }
        setKanjiFlipCards(remainingCards);
        setKanjiFlipIndex(0);
        setKanjiFlipFlipped(false);
        setKanjiFlipKnownSet(new Set());
        setKanjiFlipUnknownSet(new Set());
        setKanjiFlipComplete(false);
        setKanjiFlipRound(prev => prev + 1);
    };
    const resetKanjiFlip = () => {
        const cards = [...todayKanji];
        setKanjiFlipCards(cards);
        setKanjiFlipIndex(0);
        setKanjiFlipFlipped(false);
        setKanjiFlipKnownSet(new Set());
        setKanjiFlipUnknownSet(new Set());
        setKanjiFlipComplete(false);
        setKanjiFlipRound(1);
        setKanjiFlipAllDone(false);
    };
    // Count of remaining unknown kanji from last flip session
    const kanjiFlipUnknownCount = kanjiFlipUnknownSet.size;
    // ==================== KANJI FLIP MODE (INLINE) ====================
    if (showKanjiFlipMode) {
        const flipCard = kanjiFlipCards[kanjiFlipIndex];
        const flipProgress = kanjiFlipCards.length > 0 ? Math.round(((kanjiFlipIndex) / kanjiFlipCards.length) * 100) : 100;
        // Completion screen within flip mode
        if (kanjiFlipComplete || kanjiFlipAllDone) {
            const unknownCount = kanjiFlipUnknownSet.size;
            const knownCount = kanjiFlipKnownSet.size;
            const allDone = unknownCount === 0 || kanjiFlipAllDone;
            return (
                <div className="relative w-full h-full flex flex-col justify-center">
                    <div className="w-[800px] max-w-[95vw] mx-auto my-auto flex flex-col justify-center items-center space-y-3">
                        {/* Back button */}
                        <div className="w-full flex justify-start mb-1">
                            <button onClick={() => setShowKanjiFlipMode(false)}
                                className="p-2.5 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 shadow-md border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 transition-all hover:scale-105">
                                <ArrowLeft className="w-5 h-5" />
                                <span className="text-sm font-medium">{t('common.back', 'Trở lại')}</span>
                            </button>
                        </div>
                        {/* Completion card */}
                        <div className="w-full rounded-2xl p-6 space-y-5 text-center">
                            {allDone ? (
                                <>
                                    <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto shadow-lg animate-bounce">
                                        <Award className="w-8 h-8 text-white" />
                                    </div>
                                    <h2 className="text-xl font-bold text-white">{t('studyModes.excellent', '🎉 Xuất sắc!')}</h2>
                                    <p className="text-gray-400 text-sm">{t('kanji.masteredAllCards', 'Bạn đã thuộc hết {count} chữ Kanji!').replace('{count}', todayKanji.length)}</p>
                                </>
                            ) : (
                                <>
                                    <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center mx-auto shadow-lg">
                                        <RefreshCw className="w-8 h-8 text-white" />
                                    </div>
                                    <h2 className="text-xl font-bold text-white">{t('kanji.flipRoundFinished', 'Hoàn thành vòng {round}!').replace('{round}', kanjiFlipRound)}</h2>
                                    <p className="text-gray-400 text-sm">{t('kanji.cardsRemaining', 'Còn {count} thẻ chưa thuộc').replace('{count}', unknownCount)}</p>
                                </>
                            )}
                            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                                <div className="p-3 bg-emerald-900/30 rounded-xl border border-emerald-700">
                                    <div className="text-2xl font-bold text-emerald-400">{knownCount}</div>
                                    <div className="text-xs text-emerald-400/70">{t('kanji.memorized', 'Đã thuộc')}</div>
                                </div>
                                <div className="p-3 bg-red-900/30 rounded-xl border border-red-700">
                                    <div className="text-2xl font-bold text-red-400">{unknownCount}</div>
                                    <div className="text-xs text-red-400/70">{t('kanji.notMemorized', 'Chưa thuộc')}</div>
                                </div>
                            </div>
                            <div className="space-y-2 max-w-sm mx-auto">
                                {!allDone && unknownCount > 0 && (
                                    <button onClick={continueKanjiFlipUnknown}
                                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer">
                                        <RefreshCw className="w-4 h-4" />
                                        {t('kanji.flipNextCards', 'Lật tiếp {count} thẻ chưa thuộc').replace('{count}', unknownCount)}
                                    </button>
                                )}
                                {allDone && (
                                    <button onClick={resetKanjiFlip}
                                        className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 active:translate-y-0.5 active:border-b-0 border-b-4 border-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer">
                                        <RotateCcw className="w-4 h-4" />
                                        {t('kanji.resetCards', 'Đặt lại thẻ')}
                                    </button>
                                )}
                                <button onClick={() => setShowKanjiFlipMode(false)}
                                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 active:translate-y-0.5 active:border-b-2 border-b-4 border-slate-900 text-slate-200 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer">
                                    {t('common.back', 'Trở lại')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }
        if (!flipCard) {
            setShowKanjiFlipMode(false);
            return null;
        }
        return (
            <div className="relative w-full h-full flex flex-col justify-center px-3 sm:px-4 py-2.5">
                <div className="w-full max-w-[600px] mx-auto my-auto flex flex-col justify-center items-center space-y-2.5 sm:space-y-3">
                    {/* Single Minimal Top Header Bar */}
                    <div className="w-full space-y-2">
                        <div className="w-full flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => setShowKanjiFlipMode(false)}
                                className="w-9 h-9 sm:w-auto sm:px-3 rounded-full bg-white/90 dark:bg-slate-800/90 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1 text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span className="hidden sm:inline">{t('common.back', 'Trở lại')}</span>
                            </button>

                            <div className="flex items-center gap-2.5 font-mono font-black text-sm sm:text-base tabular-nums select-none">
                                <span className="text-amber-500 dark:text-amber-400">{kanjiFlipUnknownSet.size}</span>
                                <span className="text-slate-400 dark:text-slate-500 text-xs">←</span>
                                <span className="text-slate-800 dark:text-white">{kanjiFlipIndex + 1}<span className="text-slate-400 dark:text-slate-500 text-xs font-bold">/{kanjiFlipCards.length}</span></span>
                                <span className="text-slate-400 dark:text-slate-500 text-xs">→</span>
                                <span className="text-emerald-500 dark:text-emerald-400">{kanjiFlipKnownSet.size}</span>
                            </div>

                            <span className="px-2.5 py-1 bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-400/30 text-[11px] font-black rounded-full">
                                {t('kanji.roundBadge', 'Vòng {round}').replace('{round}', kanjiFlipRound)}
                            </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200/70 dark:bg-slate-800/80 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out" style={{ width: `${flipProgress}%` }} />
                        </div>
                    </div>

                    {/* Flip card — Big Square Deck Style with Slow Glitch-Free 3D Flip */}
                    <div className="w-full flex flex-col gap-3">
                        <div className="w-full relative pb-3.5 select-none">
                            <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-6 right-6 h-10 rounded-b-[28px] bg-slate-100/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/60 shadow-sm" />
                            <div aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-3 right-3 h-10 rounded-b-[28px] bg-white/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-md" />
                            <div
                                className="relative z-10 w-full aspect-[1.04/1] min-h-[395px] sm:min-h-[500px] max-h-[min(580px,calc(100dvh-185px))]"
                                style={{ perspective: '1600px', WebkitPerspective: '1600px' }}
                            >
                                <div
                                    className="relative w-full h-full cursor-pointer"
                                    onClick={handleKanjiFlipCard}
                                    style={{
                                        transformStyle: 'preserve-3d',
                                        WebkitTransformStyle: 'preserve-3d',
                                        transform: kanjiFlipFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                        WebkitTransform: kanjiFlipFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                        transition: 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                                        WebkitTransition: '-webkit-transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                                        willChange: 'transform',
                                    }}
                                >
                                    {/* Front: Kanji character */}
                                    <div
                                        className="absolute inset-0 w-full h-full bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 border border-slate-200/90 dark:border-slate-700/90"
                                        style={{
                                            backfaceVisibility: 'hidden',
                                            WebkitBackfaceVisibility: 'hidden',
                                            transform: 'rotateY(0deg)',
                                            WebkitTransform: 'rotateY(0deg)',
                                            pointerEvents: kanjiFlipFlipped ? 'none' : 'auto',
                                        }}
                                    >
                                        <div className="w-full h-full rounded-[28px] sm:rounded-[32px] overflow-hidden p-6 flex flex-col items-center justify-center">
                                            <div className="text-[160px] sm:text-[196px] leading-none text-emerald-600 dark:text-cyan-400 font-japanese font-bold" style={{ fontFamily: "'Noto Serif JP','Yu Mincho','Hiragino Mincho ProN',serif" }}>
                                                {flipCard.character}
                                            </div>
                                        </div>
                                    </div>
                                    {/* Back: Hán Việt + Mnemonic + Image */}
                                    <div
                                        className="absolute inset-0 w-full h-full bg-white dark:bg-slate-800 rounded-[28px] sm:rounded-[32px] shadow-lg dark:shadow-black/30 border border-emerald-500/40"
                                        style={{
                                            backfaceVisibility: 'hidden',
                                            WebkitBackfaceVisibility: 'hidden',
                                            transform: 'rotateY(180deg)',
                                            WebkitTransform: 'rotateY(180deg)',
                                            pointerEvents: kanjiFlipFlipped ? 'auto' : 'none',
                                        }}
                                    >
                                        <div className="w-full h-full rounded-[28px] sm:rounded-[32px] p-6 flex flex-col items-center justify-center overflow-y-auto text-center">
                                            {flipCard.imageBase64 && (
                                                <img src={flipCard.imageBase64} alt={flipCard.character} className="w-28 h-28 rounded-2xl object-cover border-2 border-slate-200 dark:border-slate-700 mb-3 flex-shrink-0" />
                                            )}
                                            <div className="text-4xl sm:text-5xl font-black text-emerald-600 dark:text-emerald-400 mb-2">
                                                {isEnglishExplanation
                                                    ? (resolveKanjiMeaning(flipCard.character, flipCard.meaning) || flipCard.sinoViet || '')
                                                    : (flipCard.sinoViet || flipCard.meaning || '')}
                                            </div>
                                            {(isEnglishExplanation ? (flipCard.sinoViet || flipCard.meaning) : flipCard.meaning) && (
                                                <div className="text-lg sm:text-xl text-slate-700 dark:text-slate-200 font-semibold mb-4">
                                                    {isEnglishExplanation
                                                        ? [flipCard.sinoViet, flipCard.meaning].filter(Boolean).join(' • ')
                                                        : flipCard.meaning}
                                                </div>
                                            )}
                                            {flipCard.mnemonic && (
                                                <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 max-w-md w-full mx-auto text-left">
                                                    <div className="flex items-center justify-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                                                        <Lightbulb className="w-3.5 h-3.5" /> {t('kanji.mnemonicHeading', 'CÁCH NHỚ')}
                                                    </div>
                                                    <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed text-center">{flipCard.mnemonic}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* Action buttons - positioned below the card with z-index */}
                        <div className="flex items-center justify-center gap-3 relative z-10 flex-shrink-0">
                            <button onClick={handleKanjiFlipUnknown} disabled={!kanjiFlipFlipped}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${!kanjiFlipFlipped
                                    ? 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-gray-500 cursor-not-allowed border border-gray-200 dark:border-slate-700'
                                    : 'bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-800/60 border border-red-200 dark:border-red-700 hover:scale-[1.02] shadow-md'}`}>
                                <X className="w-4 h-4" /> {t('kanji.notMemorized', 'Chưa thuộc')}
                            </button>
                            <button onClick={handleKanjiFlipKnown} disabled={!kanjiFlipFlipped}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${!kanjiFlipFlipped
                                    ? 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-gray-500 cursor-not-allowed border border-gray-200 dark:border-slate-700'
                                    : 'bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-800/60 border border-emerald-200 dark:border-emerald-700 hover:scale-[1.02] shadow-md'}`}>
                                <Check className="w-4 h-4" /> {t('kanji.memorized', 'Đã thuộc')}
                            </button>
                            <button onClick={resetKanjiFlip}
                                className="p-3 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-gray-500 hover:bg-gray-200 dark:hover:bg-slate-700 hover:text-gray-600 dark:hover:text-gray-300 transition-all border border-gray-200 dark:border-slate-700" title={t('kanji.resetCards', 'Đặt lại')}>
                                <RotateCcw className="w-4 h-4" />
                            </button>
                        </div>
                        {/* Keyboard shortcuts hint */}
                        <p className="text-center text-[10px] text-gray-500 flex items-center justify-center gap-1 flex-shrink-0">
                            {t('kanji.flipShortcutsHelp', 'Space: Lật | ←: Chưa thuộc | →: Đã thuộc | Ctrl+Z: Hoàn tác')}
                        </p>
                    </div>
                </div>
            </div>
        );
    }
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`${ROUTES.KANJI_LIST}?search=${encodeURIComponent(searchTerm.trim())}`);
        }
    };
    const toggleDarkMode = () => {
        const nextMode = !isDarkMode;
        setIsDarkMode(nextMode);
        localStorage.setItem('darkMode', String(nextMode));
        if (nextMode) {
            document.documentElement.classList.add('dark');
            document.body.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
            document.body.classList.remove('dark');
        }
    };

    // ==================== MAIN RENDER ====================
    return (
        <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-2.5 sm:pt-5 pb-[4.5rem] lg:pb-2 space-y-3 sm:space-y-4 animate-fade-in">
            {/* Compact Mobile-First Header + Integrated Hairline Progress */}
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            onClick={handleBackToRoadmap}
                            className="w-9 h-9 sm:w-auto sm:px-3.5 sm:py-2 rounded-2xl bg-white dark:bg-slate-800 border-2 border-b-3 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:translate-y-0.5 transition-all font-black text-xs uppercase tracking-wider shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                            title={t('kanji.backToRoadmap', 'Quay lại lộ trình Kanji')}
                        >
                            <ArrowLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 stroke-[2.5] shrink-0" />
                            <span className="hidden sm:inline">{t('common.back', 'Quay lại')}</span>
                        </button>

                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-black shrink-0">
                                {level}
                            </span>
                            <span className="text-sm sm:text-base font-black text-slate-800 dark:text-white truncate">
                                {t('kanji.dayNumber', 'Ngày {day}').replace('{day}', day)}
                            </span>
                            <span className="text-xs font-mono font-black text-slate-400 dark:text-slate-500 shrink-0">
                                ({currentIndex + 1}/{todayKanji.length})
                            </span>
                        </div>
                    </div>

                    {/* Practice Mode Button */}
                    <button
                        onClick={() => setActiveMode('test')}
                        className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white transition-all shadow-sm cursor-pointer shrink-0"
                    >
                        <Award className="w-4 h-4 text-amber-300 stroke-[2.5]" />
                        <span>{t('kanji.practiceModeBtnShort', 'Luyện tập')}</span>
                    </button>
                </div>

                {/* Slim Progress Bar + Tap-to-Jump Kanji Strip */}
                <div className="space-y-1.5">
                    <div className="w-full h-1.5 sm:h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                            style={{ width: `${((currentIndex + 1) / todayKanji.length) * 100}%` }}
                        />
                    </div>
                    <div className="flex items-center justify-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                        {todayKanji.map((k, i) => (
                            <button
                                key={k.id || i}
                                onClick={() => goTo(i)}
                                className={`h-7 min-w-[28px] sm:h-8 sm:min-w-[32px] px-1.5 rounded-xl font-japanese font-black text-xs sm:text-sm transition-all cursor-pointer shrink-0 ${
                                    i === currentIndex
                                        ? 'bg-emerald-500 text-white shadow-xs scale-105'
                                        : viewedSet.has(i)
                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                                            : 'bg-white/90 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700/80'
                                }`}
                                title={`${i + 1}. ${k.character} (${k.sinoViet || ''})`}
                            >
                                {k.character}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            {/* Kanji Flashcard content - always show kanji flashcard */}
            <KanjiFlashcard
                kanji={currentKanji}
                vocab={currentVocab}
                writerContainerRef={writerContainerRef}
                writerRef={writerRef}
                speakJapanese={speakJapanese}
                navigate={navigate}
                userId={userId}
                awardXP={awardXP}
                srsAddedSet={srsAddedSet}
                setSrsAddedSet={setSrsAddedSet}
                srsDataMap={srsDataMap}
                showToast={showToast}
                kanjiList={kanjiList}
                vocabList={vocabList}
                currentIndex={currentIndex}
                totalKanjiCount={todayKanji.length}
                onPrev={() => goTo(currentIndex - 1)}
                onNext={() => goTo(currentIndex + 1)}
                onComplete={handleCompleteClick}
                isLastKanji={currentIndex === todayKanji.length - 1}
                level={level}
                day={day}
            />

            {/* SRS Confirmation Modal */}
            {showSrsConfirm && (() => {
                const allKanjiIds = todayKanji.map(k => k.id).filter(Boolean);
                const addedCount = allKanjiIds.filter(id => srsAddedSet.has(id)).length;
                const notAddedCount = allKanjiIds.length - addedCount;
                const addedKanjiChars = todayKanji.filter(k => srsAddedSet.has(k.id)).map(k => k.character);
                const notAddedKanjiChars = todayKanji.filter(k => k.id && !srsAddedSet.has(k.id)).map(k => k.character);
                return (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 p-6 max-w-md w-full shadow-2xl animate-bounce-in">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">{t('kanji.addKanjiToSrsModalTitle', 'Thêm Kanji vào ôn tập SRS')}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                {t('kanji.addedCountDesc', 'Bạn đã thêm {added}/{total} chữ Kanji vào danh sách ôn tập.').replace('{added}', addedCount).replace('{total}', allKanjiIds.length)}
                            </p>
                            {/* Show which kanji were added */}
                            <div className="mb-3">
                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{t('kanji.addedLabel', 'Đã thêm:')}</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {addedKanjiChars.map(c => (
                                        <span key={c} className="w-9 h-9 flex items-center justify-center bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 rounded-lg text-lg font-bold font-japanese">{c}</span>
                                    ))}
                                </div>
                            </div>
                            <div className="mb-5">
                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{t('kanji.notAddedLabel', 'Chưa thêm:')}</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {notAddedKanjiChars.map(c => (
                                        <span key={c} className="w-9 h-9 flex items-center justify-center bg-gray-100 dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-500 dark:text-gray-400 rounded-lg text-lg font-bold font-japanese">{c}</span>
                                    ))}
                                </div>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 font-medium">{t('kanji.whichKanjiToAddToSrs', 'Bạn muốn thêm những Kanji nào vào hệ thống ôn tập?')}</p>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => handleComplete('all')}
                                    className="w-full px-4 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                                >
                                    <BookOpen className="w-4 h-4" />
                                    {t('kanji.addAllKanjiToSrs', 'Thêm tất cả {count} chữ Kanji').replace('{count}', allKanjiIds.length)}
                                </button>
                                <button
                                    onClick={() => handleComplete('added-only')}
                                    className="w-full px-4 py-3 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-300 rounded-xl font-bold text-sm transition-all border border-gray-200 dark:border-slate-600 flex items-center justify-center gap-2"
                                >
                                    <Check className="w-4 h-4" />
                                    {t('kanji.addSelectedOnly', 'Chỉ thêm {count} chữ đã chọn').replace('{count}', addedCount)}
                                </button>
                                <button
                                    onClick={() => setShowSrsConfirm(false)}
                                    className="w-full px-4 py-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xs transition-colors"
                                >
                                    {t('common.cancel', 'Hủy')}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
            {/* Toast notification */}
            {toastMessage && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-bounce-in">
                    <div className="px-5 py-3 bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/30 flex items-center gap-2">
                        <Check className="w-4 h-4" /> {toastMessage}
                    </div>
                </div>
            )}
        </div>
    );
};
// ==================== KANJI FLASHCARD ====================
const KanjiFlashcard = ({
    kanji,
    vocab,
    writerContainerRef,
    writerRef,
    speakJapanese,
    navigate,
    userId,
    awardXP,
    srsAddedSet,
    setSrsAddedSet,
    srsDataMap,
    showToast,
    kanjiList,
    vocabList,
    currentIndex,
    totalKanjiCount,
    onPrev,
    onNext,
    onComplete,
    isLastKanji,
    level,
    day
}) => {
    const { t } = useLanguage();
    const { resolveKanjiMeaning, isEnglishExplanation } = useKanjiMeaningResolver();
    const getReadingType = (v, kanjiObj) => {
        if (!kanjiObj || !v.reading) return null;
        
        const toHiragana = (str) => str.replace(/[\u30A1-\u30F6]/g, ch =>
            String.fromCharCode(ch.charCodeAt(0) - 0x60)
        );

        const onyomiReadings = [];
        if (kanjiObj.onyomi) {
            const onyomiStr = Array.isArray(kanjiObj.onyomi) ? kanjiObj.onyomi.join('、') : kanjiObj.onyomi;
            onyomiStr.split(/[、,]/).forEach(r => {
                const clean = r.trim().replace(/[-\.。]/g, '');
                if (clean) onyomiReadings.push(toHiragana(clean));
            });
        }

        const kunyomiReadings = [];
        if (kanjiObj.kunyomi) {
            const kunyomiStr = Array.isArray(kanjiObj.kunyomi) ? kanjiObj.kunyomi.join('、') : kanjiObj.kunyomi;
            kunyomiStr.split(/[、,]/).forEach(r => {
                const clean = r.trim().split('.')[0].replace(/[-]./g, '');
                if (clean) kunyomiReadings.push(toHiragana(clean));
            });
        }

        const hiraReading = toHiragana(v.reading);
        const wordClean = (v.word || '').split('（')[0].split('(')[0].trim();
        const targetChar = kanjiObj.character;

        if (wordClean.startsWith(targetChar)) {
            const okurigana = wordClean.slice(targetChar.length);
            if (okurigana && hiraReading.endsWith(toHiragana(okurigana))) {
                const kanjiPart = hiraReading.slice(0, hiraReading.length - toHiragana(okurigana).length);
                if (kunyomiReadings.includes(kanjiPart)) return 'Kunyomi';
                if (onyomiReadings.includes(kanjiPart)) return 'Onyomi';
            }
            if (wordClean === targetChar) {
                if (kunyomiReadings.includes(hiraReading)) return 'Kunyomi';
                if (onyomiReadings.includes(hiraReading)) return 'Onyomi';
            }
        }

        const hasKun = kunyomiReadings.some(kr => hiraReading.includes(kr));
        const hasOn = onyomiReadings.some(or => hiraReading.includes(or));
        
        if (hasKun && !hasOn) return 'Kunyomi';
        if (hasOn && !hasKun) return 'Onyomi';
        
        if (wordClean.length === 1) return 'Kunyomi';
        return 'Onyomi';
    };

    const [pitchAccentData, setPitchAccentData] = useState({});

    useEffect(() => {
        if (!vocab || vocab.length === 0) return;
        let isMounted = true;

        const fetchAll = async () => {
            const newData = {};
            for (const v of vocab) {
                if (!v.word) continue;
                try {
                    const data = await fetchJotobaWordData(v.word);
                    if (data && isMounted) {
                        newData[v.word] = data;
                    }
                } catch (_) {}
            }
            if (isMounted) {
                setPitchAccentData(prev => ({ ...prev, ...newData }));
            }
        };
        fetchAll();

        return () => { isMounted = false; };
    }, [kanji?.character, vocab.length]);

    const renderVocabPitch = (v) => {
        const jotobaData = pitchAccentData[v.word];
        const reading = v.reading || jotobaData?.reading || null;
        if (!reading) return null;

        const storedPitch = v.accent !== undefined && v.accent !== '' && v.accent !== null
            ? accentNumberToPitchParts(reading, v.accent)
            : null;
        const pitchParts = v.pitch || storedPitch || jotobaData?.pitch || null;

        if (!pitchParts || pitchParts.length === 0) return null;

        const readingChars = [...reading];
        const charPitchMap = [];
        for (const pp of pitchParts) {
            for (const c of [...pp.part]) {
                charPitchMap.push({ char: c, high: pp.high });
            }
        }

        const lineColor = '#ef4444';
        return (
            <span className="font-japanese inline-flex items-end gap-0 ml-1.5" title="Pitch Accent">
                {readingChars.map((char, ci) => {
                    const pm = charPitchMap[ci];
                    const isHigh = pm ? pm.high : false;
                    const nextHigh = ci + 1 < charPitchMap.length ? charPitchMap[ci + 1]?.high : isHigh;
                    const showTransition = ci + 1 < charPitchMap.length && isHigh !== nextHigh;
                    return (
                        <span key={ci} className="relative inline-block">
                            <span
                                className="block text-gray-500 dark:text-gray-400"
                                style={{
                                    borderTop: `2px solid ${isHigh ? lineColor : 'transparent'}`,
                                    borderBottom: `2px solid ${!isHigh ? lineColor : 'transparent'}`,
                                    paddingLeft: '1px',
                                    paddingRight: '1px',
                                    lineHeight: '1.2',
                                    fontSize: '0.75rem',
                                }}
                            >
                                {char}
                            </span>
                            {showTransition && (
                                <span className="absolute -right-[0.75px] top-0 bottom-0 w-[2px]" style={{ backgroundColor: lineColor }}></span>
                            )}
                        </span>
                    );
                })}
            </span>
        );
    };

    const handleAddVocabToSRS = async (vocabItem) => {
        if (!vocabItem) return;
        const wordClean = (vocabItem.word || '').split('（')[0].split('(')[0].trim();
        if (!userId) {
            showToast('Vui lòng đăng nhập để lưu từ vựng vào sổ tay!', 'warning');
            return;
        }
        try {
            const cardData = {
                front: wordClean,
                reading: vocabItem.reading || '',
                back: vocabItem.meaning || '',
                sinoVietnamese: vocabItem.sinoViet || '',
                createdAt: new Date().toISOString()
            };
            const cardsRef = collection(db, `artifacts/${appId}/users/${userId}/cards`);
            await addDoc(cardsRef, cardData);
            showToast(t('kanji.vocabAddedToSet', 'Đã thêm từ vựng "{word}" vào danh sách sổ tay của bạn!').replace('{word}', wordClean), 'success');
        } catch (err) {
            console.error('Error saving vocab to user cards:', err);
            showToast(t('common.error', 'Lỗi') + ': ' + err.message, 'error');
        }
    };

    const isBookmarked = kanji?.id && srsAddedSet.has(kanji.id);
    const handleBookmarkToggle = async () => {
        if (!kanji?.id || !userId) return;
        if (isBookmarked) {
            // No cancel function needed here, users will manage removal from the saved Kanji screen.
            return;
        }

        // Optimistic UI Update: add the Kanji ID immediately
        setSrsAddedSet(prev => new Set([...prev, kanji.id]));
        showToast(`Đã thêm ${kanji.character} vào danh sách ôn tập`);

        try {
            const now = Date.now();
            const char = kanji.character || kanji.literal || '';
            const newSrs = {
                character: char,
                interval: 0, ease: 2.5, nextReview: now, lastReview: now, reps: 0,
                learningStep: null, isLapsed: false, lapseCount: 0, prelapseInterval: null,
                state: 'NEW'
            };
            await setDoc(doc(db, `artifacts/${appId}/users/${userId}/kanjiSRS`, kanji.id), newSrs, { merge: true });
            updateCachedUserSrs(userId, kanji.id, newSrs, char);

            logKanjiActivity(userId, {
                type: 'save',
                title: t('kanji.savedSingleKanjiActivity', 'Saved Kanji {char}').replace('{char}', kanji.character),
                details: t('kanji.savedToReviewDetails', 'Saved to SRS review list')
            });

            // Award XP for Kanji manual addition
            let multiplier = 1.0;
            const kLevel = kanji.level || level || 'N5';
            if (kLevel) {
                const lvlUpper = String(kLevel).toUpperCase();
                if (lvlUpper.includes('N3')) multiplier = 1.2;
                else if (lvlUpper.includes('N2')) multiplier = 1.4;
                else if (lvlUpper.includes('N1')) multiplier = 1.6;
            }
            const xpAmount = 10;
            if (xpAmount > 0 && awardXP) {
                awardXP(xpAmount, 'kanji_add_single', { eventKey: `kanji_add_${kanji.id}` });
            }

            // Cập nhật hoạt động Kanji mới hàng ngày
            const todayDateString = getSafeLocalDateString();
            const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayDateString);
            await setDoc(activityRef, {
                newKanjiAdded: increment(1)
            }, { merge: true }).catch(err => console.warn('Lỗi ghi activity Kanji mới:', err));
        } catch (e) {
            console.error('Error adding to SRS:', e);
            // Revert state update if firestore write failed
            setSrsAddedSet(prev => {
                const n = new Set(prev);
                n.delete(kanji.id);
                return n;
            });
        }
    };
    if (!kanji) return null;
    const jotobaData = getJotobaKanjiData(kanji.character);
    const isHighFreq = (jotobaData?.frequency && jotobaData.frequency <= 1000) || (kanji.frequency && parseInt(kanji.frequency) <= 1000);
    const parseReadings = (str) => {
        if (!str) return [];
        if (Array.isArray(str)) {
            return str.map(s => typeof s === 'string' ? s.trim() : '').filter(Boolean);
        }
        if (typeof str !== 'string') {
            return [];
        }
        return str.split(/[,，、\s]+/).map(s => s.trim()).filter(Boolean);
    };
    const onyomiList = parseReadings(kanji.onyomi || jotobaData?.onyomi);
    const kunyomiList = parseReadings(kanji.kunyomi || jotobaData?.kunyomi);
    const srsCard = srsDataMap ? srsDataMap.get(kanji.id) : null;
    const seenCount = srsCard ? (srsCard.reps || 1) : isBookmarked ? 1 : 0;
    const srsIntervalText = srsCard
        ? (srsCard.interval === 0 ? t('kanji.srsReady', 'Sẵn sàng') : t('kanji.srsDays', '{days} ngày').replace('{days}', srsCard.interval))
        : isBookmarked ? t('kanji.srsReady', 'Sẵn sàng') : t('kanji.notLearned', 'Chưa bắt đầu');
    const masteryPercent = srsCard
        ? Math.min(100, Math.round((srsCard.interval || 0) * 15 + 20))
        : isBookmarked ? 20 : 0;
    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-3 sm:gap-5 items-start">
            {/* Left Column: Hero Stroke + Readings (+ Mobile Inline Meaning) & Vocabulary */}
            <div className="contents lg:block lg:space-y-5">
                {/* Main Hero Kanji Card (Clean, zero bloat on mobile!) */}
                <div className="order-1 lg:order-none bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs relative">
                    {/* Top Row: Stroke count chip + Bookmark Heart */}
                    <div className="flex justify-between items-center mb-2.5 sm:mb-3">
                        <div className="flex items-center gap-1.5">
                            {(jotobaData?.stroke_count || kanji.strokeCount) && (
                                <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-extrabold rounded-lg">
                                    {jotobaData?.stroke_count || kanji.strokeCount} nét
                                </span>
                            )}
                            <span className="hidden sm:inline-flex px-2.5 py-0.5 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black uppercase rounded-lg">
                                {level}
                            </span>
                        </div>
                        <button
                            onClick={(e) => !isBookmarked && handleBookmarkToggle()}
                            disabled={isBookmarked}
                            className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center transition-all cursor-pointer ${isBookmarked
                                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-500 cursor-default'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-500 hover:border-rose-300 active:scale-95'
                                }`}
                            title={isBookmarked ? t('kanji.savedToStudyList', "Đã lưu vào danh sách học") : t('kanji.saveKanjiFavorite', "Lưu Kanji (Yêu thích)")}
                        >
                            <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        </button>
                    </div>

                    {/* Mobile: Side-by-side compact Hero (Stroke Box + Hán Việt + Meaning!) | Desktop: Centered large stroke box */}
                    <div className="flex flex-row lg:flex-col items-center justify-center gap-4 my-1 sm:my-3">
                        <div className="relative w-36 h-36 sm:w-48 sm:h-48 lg:w-52 lg:h-52 shrink-0 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-inner overflow-hidden">
                            {/* Plus pattern grid guidelines */}
                            <div className="absolute inset-0 pointer-events-none">
                                <div className="w-full h-full border-b border-dashed border-slate-200 dark:border-slate-800 absolute top-1/2 left-0 -translate-y-1/2" />
                                <div className="w-full h-full border-r border-dashed border-slate-200 dark:border-slate-800 absolute left-1/2 top-0 -translate-x-1/2" />
                            </div>
                            {/* Target for HanziWriter */}
                            <div ref={writerContainerRef} className="z-10 flex items-center justify-center scale-[0.82] sm:scale-100" />
                            {/* Replay stroke button */}
                            <button
                                onClick={() => writerRef.current?.replay?.()}
                                className="absolute bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-2.5 z-20 p-1.5 sm:p-2 bg-white/95 dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl shadow-xs transition-all active:scale-90 cursor-pointer"
                                title={t('kanji.replayStrokes', 'Xem lại nét viết')}
                            >
                                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                            </button>
                        </div>

                        {/* Mobile-only Inline Hán Việt + Ý nghĩa right next to the Kanji box so everything fits above the fold! */}
                        <div className="flex-1 min-w-0 text-left space-y-1 lg:hidden">
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block">
                                {isEnglishExplanation ? 'Meaning (EN) • Hán Việt' : t('kanji.sinoVietLabel', 'Âm Hán Việt')}
                            </span>
                            <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-wide leading-tight break-words">
                                {isEnglishExplanation ? (resolveKanjiMeaning(kanji.character, kanji.meaning) || kanji.sinoViet || '—') : (kanji.sinoViet || '—')}
                            </h3>
                            <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 font-bold leading-snug break-words">
                                {isEnglishExplanation ? [kanji.sinoViet, kanji.meaning].filter(Boolean).join(' • ') || '-' : (kanji.meaning || '-')}
                            </p>
                        </div>
                    </div>

                    {/* Onyomi & Kunyomi Badges */}
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 border-t border-slate-100 dark:border-slate-800 pt-3 mt-3">
                        <div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block mb-1">{t('kanji.onyomiLabel', 'Âm On')}</span>
                            <div className="flex flex-wrap gap-1.5">
                                {onyomiList.length > 0 ? onyomiList.map((o, idx) => (
                                    <span key={`${o}-${idx}`} className="px-2 py-0.5 sm:px-2.5 sm:py-1 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-lg sm:rounded-xl text-xs text-sky-700 dark:text-sky-300 font-black font-japanese">{o}</span>
                                )) : <span className="text-xs text-slate-400">-</span>}
                            </div>
                        </div>
                        <div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block mb-1">{t('kanji.kunyomiLabel', 'Âm Kun')}</span>
                            <div className="flex flex-wrap gap-1.5">
                                {kunyomiList.length > 0 ? kunyomiList.map((k, idx) => (
                                    <span key={`${k}-${idx}`} className="px-2 py-0.5 sm:px-2.5 sm:py-1 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg sm:rounded-xl text-xs text-rose-700 dark:text-rose-300 font-black font-japanese">{k}</span>
                                )) : <span className="text-xs text-slate-400">-</span>}
                            </div>
                        </div>
                    </div>
                </div>
                {/* Usage Examples Section */}
                <div className="order-5 lg:order-none bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                    <span className="text-[10px] text-gray-400 dark:text-slate-500 font-bold uppercase tracking-wider block mb-4">{t('kanji.usageExamples', 'Ví dụ sử dụng')}</span>
                    {(() => {
                        if (vocab.length === 0) {
                            return (
                                <div className="text-center py-6 text-gray-400 text-sm">
                                    {t('kanji.noVocabForKanji', 'Chưa có từ vựng cho chữ Kanji này')}
                                </div>
                            );
                        }

                        const kunyomiVocab = [];
                        const onyomiVocab = [];
                        for (const v of vocab) {
                            const rType = getReadingType(v, kanji);
                            if (rType === 'Kunyomi') {
                                kunyomiVocab.push(v);
                            } else {
                                onyomiVocab.push(v);
                            }
                        }

                        const renderHighlightedReading = (v, rType) => {
                            if (!v.reading) return null;
                            const toHiragana = (str) => str.replace(/[\u30A1-\u30F6]/g, ch =>
                                String.fromCharCode(ch.charCodeAt(0) - 0x60)
                            );

                            const kanjiReadings = [];
                            onyomiList.forEach(r => {
                                const clean = r.replace(/[-\.。]/g, '').trim();
                                if (clean) kanjiReadings.push(clean);
                            });
                            kunyomiList.forEach(r => {
                                const clean = r.split('.')[0].replace(/[-。]/g, '').trim();
                                if (clean) kanjiReadings.push(clean);
                            });

                            let highlightStart = -1;
                            let highlightEnd = -1;
                            const readingChars = [...v.reading];
                            
                            for (const kr of kanjiReadings) {
                                const hiraReading = toHiragana(kr);
                                const readingStr = v.reading;
                                const idx = readingStr.indexOf(hiraReading);
                                if (idx !== -1) {
                                    const beforeStr = readingStr.substring(0, idx);
                                    highlightStart = [...beforeStr].length;
                                    highlightEnd = highlightStart + [...hiraReading].length;
                                    break;
                                }
                            }

                            return (
                                <div className="text-xs font-medium">
                                    {readingChars.map((char, ci) => {
                                        const isHighlighted = highlightStart >= 0 && ci >= highlightStart && ci < highlightEnd;
                                        if (isHighlighted) {
                                            return (
                                                <span key={ci} className={rType === 'Kunyomi' ? 'text-red-500 dark:text-red-400 font-bold' : 'text-cyan-600 dark:text-cyan-400 font-bold'}>
                                                    {char}
                                                </span>
                                            );
                                        }
                                        return (
                                            <span key={ci} className="text-gray-400 dark:text-slate-400">
                                                {char}
                                            </span>
                                        );
                                    })}
                                </div>
                            );
                        };

                        const renderVocabCard = (v, i, rType) => {
                            const wordClean = (v.word || '').split('（')[0].split('(')[0].trim();
                            return (
                                <div key={v.id || i} className="flex justify-between items-start pb-4 border-b border-gray-50 dark:border-slate-700/30 last:border-0 last:pb-0">
                                    <div className="space-y-1 pr-4 text-left">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`text-lg font-bold font-japanese ${rType === 'Kunyomi' ? 'text-red-500 dark:text-red-400' : 'text-cyan-600 dark:text-cyan-400'}`}>
                                                {wordClean}
                                            </span>
                                            {renderVocabPitch(v)}
                                            {v.sinoViet && (
                                                <span className="px-1.5 py-0.5 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400 text-[10px] font-bold uppercase rounded">{v.sinoViet}</span>
                                            )}
                                            {v.category && (
                                                <span className="text-[9px] text-gray-400 dark:text-slate-500 border border-gray-100 dark:border-slate-700 px-1 rounded ml-auto">
                                                    {v.category.replace('📚', '').trim()}
                                                </span>
                                            )}
                                        </div>
                                        {!pitchAccentData[v.word] && renderHighlightedReading(v, rType)}
                                        <div className="text-sm text-gray-600 dark:text-slate-300 font-medium mt-1">{v.meaning}</div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            onClick={() => speakJapanese(v.word, v.audioBase64)}
                                            className="p-2 bg-gray-50 dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white transition-all shadow-sm cursor-pointer"
                                            title={t('kanji.playPronunciation', 'Nghe phát âm')}
                                        >
                                            <Volume2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleAddVocabToSRS(v)}
                                            className="p-2 bg-gray-50 dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 rounded-xl text-gray-400 hover:text-sky-500 dark:hover:text-sky-400 transition-all shadow-sm cursor-pointer"
                                            title={t('kanji.addVocabToSet', 'Thêm từ vựng vào sổ tay')}
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        };

                        return (
                            <div className="space-y-6 max-h-[300px] overflow-y-auto pr-1">
                                {kunyomiVocab.length > 0 && (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-xl sticky top-0 bg-white dark:bg-slate-800 z-10">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                                Kun yomi ({t('kanji.kunyomiLabel', 'Âm Kun')})
                                            </span>
                                            <span className="text-[10px] font-bold text-red-600 dark:text-red-500/80 ml-auto">({kunyomiVocab.length})</span>
                                        </div>
                                        <div className="space-y-3 pl-1">
                                            {kunyomiVocab.map((v, i) => renderVocabCard(v, i, 'Kunyomi'))}
                                        </div>
                                    </div>
                                )}

                                {onyomiVocab.length > 0 && (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 px-3 py-1.5 bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-900/30 rounded-xl sticky top-0 bg-white dark:bg-slate-800 z-10">
                                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                                                On yomi ({t('kanji.onyomiLabel', 'Âm On')})
                                              </span>
                                            <span className="text-[10px] font-bold text-cyan-500 dark:text-cyan-500/80 ml-auto">({onyomiVocab.length})</span>
                                        </div>
                                        <div className="space-y-3 pl-1">
                                            {onyomiVocab.map((v, i) => renderVocabCard(v, i, 'Onyomi'))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })()}
                </div>
            </div>
            {/* Right Column: Widgets */}
            <div className="contents lg:block lg:space-y-5 lg:sticky lg:top-6 text-left">
                {/* Meaning Card (Desktop only — shown inline inside Hero card on mobile!) */}
                <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                    <div className="space-y-1.5 sm:space-y-2">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block mb-1">
                            {isEnglishExplanation ? 'Meaning (EN)' : t('kanji.meaningLabel', 'Ý nghĩa')}
                        </span>
                        <h3 className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-wide">
                            {isEnglishExplanation ? (resolveKanjiMeaning(kanji.character, kanji.meaning) || kanji.sinoViet || '') : (kanji.sinoViet || '')}
                        </h3>
                        <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 font-bold leading-relaxed">
                            {isEnglishExplanation ? [kanji.sinoViet, kanji.meaning].filter(Boolean).join(' • ') || '-' : (kanji.meaning || '-')}
                        </p>
                    </div>
                </div>
                {/* Mnemonics Card (Compact on mobile; hide empty placeholder on mobile if no mnemonic & no image) */}
                {(kanji.mnemonic || kanji.imageUrl || kanji.imageBase64) && (
                    <div className="order-2 lg:order-none bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 font-black uppercase tracking-wider block mb-1.5">💡 {t('kanji.mnemonicLabel', 'Mẹo ghi nhớ')}</span>
                        {kanji.mnemonic && (
                            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed font-semibold">{kanji.mnemonic}</p>
                        )}
                        {(kanji.imageUrl || kanji.imageBase64) && (
                            <div className="mt-2.5 sm:mt-3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 p-2">
                                <img src={kanji.imageUrl || kanji.imageBase64} alt="illustration" className="w-full max-h-36 sm:max-h-48 object-contain mx-auto" />
                            </div>
                        )}
                    </div>
                )}
                {/* Learning Status Card — Desktop only to eliminate clutter on mobile */}
                <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block mb-2 sm:mb-3">{t('kanji.learningStatusHeading', 'Trạng thái học tập')}</span>
                    {/* Mastery bar */}
                    <div className="space-y-1.5 sm:space-y-2">
                        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 font-black">
                            <span className="uppercase tracking-wider">{t('kanji.masteryLabel', 'Độ thành thục')}</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">{masteryPercent}%</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/60 dark:border-slate-700 p-0.5">
                            <div
                                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                                style={{ width: `${masteryPercent}%` }}
                            />
                        </div>
                    </div>
                    {/* Status details */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 mt-4 border-t-2 border-slate-100 dark:border-slate-800 pt-3 sm:pt-4 text-xs">
                        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
                            <span className="text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block text-[10px]">{t('kanji.studyCountLabel', 'Số lần học')}</span>
                            <span className="text-slate-800 dark:text-slate-100 font-black text-sm sm:text-base mt-0.5 block">{t('kanji.studyCountTimes', '{count} lần').replace('{count}', seenCount)}</span>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200/60 dark:border-slate-700/60">
                            <span className="text-slate-400 dark:text-slate-500 font-black uppercase tracking-wider block text-[10px]">{t('kanji.reviewIntervalLabel', 'Chu kỳ ôn tập')}</span>
                            <span className="text-slate-800 dark:text-slate-100 font-black text-sm sm:text-base mt-0.5 block">{srsIntervalText}</span>
                        </div>
                    </div>
                </div>
                {/* Bottom Action buttons */}
                <div className="order-6 lg:order-none fixed lg:static bottom-[calc(4.15rem+env(safe-area-inset-bottom))] lg:bottom-auto left-0 right-0 px-3 py-2.5 sm:p-4 bg-white/95 dark:bg-slate-900/95 lg:bg-transparent backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800 lg:border-0 shadow-lg lg:shadow-none flex items-center justify-between gap-2.5 sm:gap-4 z-30">
                    <button
                        onClick={onPrev}
                        disabled={currentIndex === 0}
                        className="flex-1 max-w-[130px] sm:max-w-[150px] px-3.5 py-2.5 sm:py-3 bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 font-black text-xs sm:text-sm uppercase tracking-wider rounded-2xl active:translate-y-0.5 active:border-b-2 transition-all shadow-xs flex items-center justify-center gap-1 min-h-[42px] cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4 stroke-[2.5]" /> {t('kanji.prevChar', 'Trước')}
                    </button>

                    {/* Centered counter indicator for mobile */}
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono lg:hidden">
                        {currentIndex + 1} / {totalKanjiCount}
                    </span>

                    <button
                        onClick={isLastKanji ? onComplete : onNext}
                        className={`flex-1 ${isLastKanji ? 'max-w-[200px]' : 'max-w-[135px] sm:max-w-[160px]'} px-4 py-2.5 sm:py-3 bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white font-black text-xs sm:text-sm uppercase tracking-wider rounded-2xl shadow-sm flex items-center justify-center gap-1 min-h-[42px] transition-all cursor-pointer`}
                    >
                        {isLastKanji ? t('kanji.finishDay', '🎉 Hoàn thành') : t('kanji.nextChar', 'Tiếp theo')} {!isLastKanji && <ChevronRight className="w-4 h-4 stroke-[2.5]" />}
                    </button>
                </div>
            </div>
        </div>
    );
};
// ==================== VOCAB FLASHCARD LIST ====================
const VocabFlashcardList = ({ vocab, speakJapanese }) => {
    const { t } = useLanguage();
    const [flipped, setFlipped] = useState(new Set());
    const toggle = (i) => setFlipped(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
    return (
        <div className="space-y-2">
            <p className="text-xs text-gray-500">{t('kanji.clickToFlip', 'Bấm vào thẻ để lật xem nghĩa')}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {vocab.map((v, i) => (
                    <div key={v.id || i} onClick={() => toggle(i)}
                        className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-cyan-600 rounded-xl p-4 cursor-pointer transition-all">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-xl font-bold text-gray-900 dark:text-white font-japanese">{v.word}</span>
                                {flipped.has(i) && (
                                    <div className="mt-1 text-sm">
                                        <div className="text-orange-400 font-japanese">{v.reading}</div>
                                        <div className="text-gray-600 dark:text-gray-300">{v.meaning}</div>
                                        {v.sinoViet && <div className="text-gray-500 text-xs">{v.sinoViet}</div>}
                                    </div>
                                )}
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); speakJapanese(v.word, v.audioBase64); }}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                                <Volume2 className="w-4 h-4 text-gray-400" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
            {vocab.length === 0 && <p className="text-gray-500 text-center py-8">{t('kanji.noVocabForKanji', 'Chưa có từ vựng cho các kanji này')}</p>}
        </div>
    );
};
// ==================== TEST MODE VIEW (Styled like ReviewScreen) ====================
const TestModeView = ({ testMode, todayKanji, todayVocab, vocabList, onBack, level, speakJapanese }) => {
    const { t } = useLanguage();
    const [qIndex, setQIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [answered, setAnswered] = useState(false);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [typingInput, setTypingInput] = useState('');
    const [typingIsCorrect, setTypingIsCorrect] = useState(false);
    const [testDone, setTestDone] = useState(false);
    const [total, setTotal] = useState(0);
    const [failedCards, setFailedCards] = useState(new Set());
    // Writing test state
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [writingResult, setWritingResult] = useState(null);
    const [writingRecognized, setWritingRecognized] = useState(''); // what Google recognized
    const [writingChecking, setWritingChecking] = useState(false); // loading state
    const writingStrokesRef = useRef([]); // [[{xs,ys}], ...]
    const currentWritingStrokeRef = useRef({ xs: [], ys: [] });
    const inputRef = useRef(null);
    // Generate questions
    const questions = useMemo(() => {
        if (testMode === 'hanviet') {
            return todayKanji.filter(k => k.sinoViet).map(k => {
                const correct = typeof k.sinoViet === 'string' ? k.sinoViet.trim() : (Array.isArray(k.sinoViet) ? k.sinoViet.join(', ') : String(k.sinoViet));
                const others = [...new Set(todayKanji.filter(o => o.character !== k.character && o.sinoViet).map(o => typeof o.sinoViet === 'string' ? o.sinoViet.trim() : String(o.sinoViet)).filter(s => s && s !== correct))];
                const wrong = shuffle(others).slice(0, 3);
                return { kanji: k.character, question: t('kanji.hanvietQuestion', 'Âm Hán Việt của "{char}" là gì?').replace('{char}', k.character), correct, options: shuffle([correct, ...wrong]), type: 'mc' };
            });
        }
        if (testMode === 'vocab') {
            const extractHiraganaReading = (v) => {
                const raw = v?.reading ? String(v.reading).trim() : (v?.word?.match(/[\(\（]([^\)\）]+)[\)\）]/)?.[1]?.trim() || '');
                if (!raw) return '';
                const clean = raw.split(/[,，、/]/)[0].replace(/\s+/g, '').trim();
                return toHiragana(clean);
            };
            const allReadings = [...new Set(vocabList.map(extractHiraganaReading).filter(r => r && /[\u3040-\u309F]/.test(r)))];

            return todayVocab
                .map(v => {
                    const cleanWord = v.word ? v.word.replace(/\s*[\(\（][^\)\）]*[\)\）]/g, '').trim() : '';
                    const correct = extractHiraganaReading(v);
                    if (!cleanWord || !correct || !/[\u3040-\u309F]/.test(correct)) return null;
                    const similarLen = allReadings.filter(r => r !== correct && Math.abs(r.length - correct.length) <= 2);
                    const otherPool = similarLen.length >= 3 ? similarLen : allReadings.filter(r => r !== correct);
                    const wrong = shuffle(otherPool).slice(0, 3);
                    return {
                        kanji: cleanWord,
                        sub: '',
                        meaning: String(v.meaning || '').trim(),
                        correct,
                        options: shuffle([correct, ...wrong]),
                        type: 'mc'
                    };
                })
                .filter(Boolean)
                .slice(0, 10);
        }
        if (testMode === 'typing') {
            return todayKanji.filter(k => k.sinoViet || k.onyomi).map(k => {
                const answers = [];
                if (k.sinoViet) {
                    if (Array.isArray(k.sinoViet)) {
                        answers.push(...k.sinoViet.map(s => typeof s === 'string' ? s.trim().toLowerCase() : '').filter(Boolean));
                    } else if (typeof k.sinoViet === 'string') {
                        answers.push(...k.sinoViet.split(/[,，、\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean));
                    }
                }
                if (k.onyomi) {
                    if (Array.isArray(k.onyomi)) {
                        answers.push(...k.onyomi.map(s => typeof s === 'string' ? s.trim().toLowerCase() : '').filter(Boolean));
                    } else if (typeof k.onyomi === 'string') {
                        answers.push(...k.onyomi.split(/[,，、\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean));
                    }
                }
                return {
                    kanji: k.character,
                    question: t('kanji.typingPromptQuestion', 'Gõ âm Hán Việt hoặc cách đọc On của "{char}"').replace('{char}', k.character),
                    answers: [...new Set(answers)],
                    type: 'typing'
                };
            });
        }
        if (testMode === 'writing') {
            return todayKanji.filter(k => k.sinoViet).map(k => ({
                kanji: k.sinoViet, actualChar: k.character,
                question: t('kanji.writingPromptQuestion', 'Viết chữ Kanji có âm Hán Việt "{meaning}"').replace('{meaning}', k.sinoViet),
                meaning: k.meaning || '', type: 'writing'
            }));
        }
        return [];
    }, [testMode, todayKanji, todayVocab, vocabList]);
    useEffect(() => { setTotal(questions.length); }, [questions]);
    // Auto-focus input for typing mode
    useEffect(() => {
        if (testMode === 'typing' && inputRef.current && !answered) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [qIndex, answered, testMode]);
    const currentQ = questions[qIndex];
    // Canvas drawing
    useEffect(() => {
        if (testMode !== 'writing' || !canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = 360; canvas.height = 360;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 360, 360);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(180, 0); ctx.lineTo(180, 360); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(360, 180); ctx.stroke();
    }, [testMode, qIndex]);
    const getCanvasCoords = (e) => {
        if (!canvasRef.current) return { x: 0, y: 0 };
        const rect = canvasRef.current.getBoundingClientRect();
        const clientX = e.clientX || e.touches?.[0]?.clientX || 0;
        const clientY = e.clientY || e.touches?.[0]?.clientY || 0;
        const scaleX = canvasRef.current.width / rect.width;
        const scaleY = canvasRef.current.height / rect.height;
        return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
    };
    const startDraw = (e) => {
        if (!canvasRef.current || writingChecking) return;
        if (e.touches) e.preventDefault();
        setIsDrawing(true);
        const { x, y } = getCanvasCoords(e);
        const ctx = canvasRef.current.getContext('2d');
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        currentWritingStrokeRef.current = { xs: [Math.round(x)], ys: [Math.round(y)] };
    };
    const draw = (e) => {
        if (!isDrawing || !canvasRef.current) return;
        if (e.touches) e.preventDefault();
        const { x, y } = getCanvasCoords(e);
        const ctx = canvasRef.current.getContext('2d');
        ctx.lineTo(x, y); ctx.stroke();
        currentWritingStrokeRef.current.xs.push(Math.round(x));
        currentWritingStrokeRef.current.ys.push(Math.round(y));
    };
    const endDraw = () => {
        if (!isDrawing) return;
        setIsDrawing(false);
        if (currentWritingStrokeRef.current.xs.length > 1) {
            writingStrokesRef.current = [...writingStrokesRef.current, { ...currentWritingStrokeRef.current }];
            currentWritingStrokeRef.current = { xs: [], ys: [] };
        }
    };
    const clearCanvas = () => {
        if (!canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 360, 360);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(180, 0); ctx.lineTo(180, 360); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(360, 180); ctx.stroke();
        writingStrokesRef.current = [];
        currentWritingStrokeRef.current = { xs: [], ys: [] };
        setWritingResult(null);
        setWritingRecognized('');
        setWritingChecking(false);
    };
    // Google Handwriting Recognition check
    const checkWriting = async () => {
        if (!canvasRef.current || writingStrokesRef.current.length === 0) {
            setWritingResult(0); setWritingRecognized(''); return;
        }
        setWritingChecking(true);
        const canvas = canvasRef.current;
        const W = canvas.width, H = canvas.height;
        const target = currentQ.actualChar;
        try {
            const ink = writingStrokesRef.current.map(s => [s.xs, s.ys]);
            const payload = JSON.stringify({
                options: 'enable_pre_space',
                requests: [{
                    writing_guide: { writing_area_width: W, writing_area_height: H },
                    ink: ink,
                    language: 'ja'
                }]
            });
            const resp = await fetch('https://inputtools.google.com/request?itc=ja-t-i0-handwrit&app=translate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: payload
            });
            const data = await resp.json();
            if (data && data[0] === 'SUCCESS' && data[1] && data[1][0]) {
                const candidates = (data[1][0][1] || []).filter(c => c.length === 1);
                const topChar = candidates[0] || '';
                setWritingRecognized(topChar);
                const rank = candidates.indexOf(target);
                let similarity = 0;
                if (rank === 0) similarity = 100;
                else if (rank === 1) similarity = 85;
                else if (rank === 2) similarity = 70;
                else if (rank >= 3 && rank <= 5) similarity = 55;
                else if (rank >= 6 && rank <= 9) similarity = 40;
                else similarity = 0; // not found in top candidates
                console.log(`Writing check: target=${target}, top=${topChar}, rank=${rank}, score=${similarity}%, candidates=${candidates.slice(0, 10).join('')}`);
                setWritingResult(similarity);
                // Pass threshold: 70%
                if (similarity >= 70) {
                    playCorrectSound();
                    setAnswered(true);
                    setScore(s => s + 1);
                } else {
                    // Don't setAnswered - let user retry
                    if (similarity === 0) {
                        playIncorrectSound();
                        setFailedCards(prev => new Set([...prev, qIndex]));
                    }
                }
            } else {
                setWritingResult(0); setWritingRecognized('');
            }
        } catch (err) {
            console.warn('Google handwriting API failed:', err.message);
            setWritingResult(null); setWritingRecognized('⚠');
        }
        setWritingChecking(false);
        // Show the correct kanji faintly on canvas
        const overlayCtx = canvas.getContext('2d');
        overlayCtx.globalAlpha = 0.15;
        overlayCtx.fillStyle = '#10b981';
        overlayCtx.font = `bold ${Math.floor(W * 0.72)}px 'BIZ UDPMincho', 'MS Mincho', 'Noto Sans JP', 'Yu Gothic', serif`;
        overlayCtx.textAlign = 'center';
        overlayCtx.textBaseline = 'middle';
        overlayCtx.fillText(target, W / 2, H / 2 + 5);
        overlayCtx.globalAlpha = 1.0;
    };
    const handleMCAnswer = (opt) => {
        if (answered) return;
        setSelectedAnswer(opt);
        setAnswered(true);
        const isCorrect = opt === currentQ.correct;
        if (isCorrect) {
            playCorrectSound();
            setScore(s => s + 1);
            setTimeout(() => {
                nextQuestion();
            }, 1100);
        } else {
            playIncorrectSound();
            setFailedCards(prev => new Set([...prev, qIndex]));
        }
    };
    const handleTypingSubmit = () => {
        if (answered || !typingInput.trim()) return;
        try {
            inputRef.current?.blur();
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        } catch (_) { }
        setAnswered(true);
        const inputNorm = toHiragana(normalize(typingInput));
        const inputViNorm = normalizeVietnamese(typingInput);
        const decodedViNorm = normalizeVietnamese(decodeTelex(typingInput));
        const isCorrect = Boolean(inputNorm || inputViNorm) && currentQ.answers.some(a => {
            const aNorm = toHiragana(normalize(a));
            const aViNorm = normalizeVietnamese(a);
            return (
                aNorm === inputNorm ||
                normalize(a) === normalize(typingInput) ||
                (aViNorm && (aViNorm === inputViNorm || aViNorm === decodedViNorm))
            );
        });
        setTypingIsCorrect(isCorrect);
        if (isCorrect) {
            playCorrectSound();
            setScore(s => s + 1);
            setTimeout(() => {
                nextQuestion();
            }, 1100);
        } else {
            playIncorrectSound();
            setFailedCards(prev => new Set([...prev, qIndex]));
        }
    };
    const nextQuestion = () => {
        if (qIndex + 1 >= questions.length) { setTestDone(true); return; }
        setQIndex(q => q + 1);
        setAnswered(false);
        setSelectedAnswer(null);
        setTypingInput('');
        setTypingIsCorrect(false);
        setWritingResult(null);
        setWritingRecognized('');
        setWritingChecking(false);
        writingStrokesRef.current = [];
        currentWritingStrokeRef.current = { xs: [], ys: [] };
    };
    // Keyboard shortcut: Enter to advance after answering (wrong in MC/typing, or after writing)
    useEffect(() => {
        const handler = (e) => {
            if (!answered || e.key !== 'Enter') return;
            if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return;
            if (currentQ?.type === 'writing' || (currentQ?.type === 'mc' && selectedAnswer !== currentQ.correct) || (currentQ?.type === 'typing' && !typingIsCorrect)) {
                e.preventDefault();
                nextQuestion();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [answered, qIndex, questions.length, currentQ, selectedAnswer, typingIsCorrect]);
    // Keyboard shortcut: Enter to go back when test is done
    useEffect(() => {
        const handler = (e) => {
            if (testDone && e.key === 'Enter') {
                e.preventDefault();
                onBack();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [testDone, onBack]);

    if (testDone) {
        const pct = total > 0 ? Math.round((score / total) * 100) : 0;
        return (
            <div className="w-full flex-1 flex items-center justify-center p-4 sm:p-8 animate-fade-in min-h-[calc(100vh-100px)]">
                <div className="w-full max-w-xl text-center space-y-6 flex flex-col items-center justify-center bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-10 shadow-xs">
                    <div className="w-24 h-24 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border-2 border-b-4 border-amber-300 dark:border-amber-700 flex items-center justify-center shadow-xs">
                        <Award className={`w-14 h-14 ${pct >= 80 ? 'text-amber-500' : pct >= 50 ? 'text-sky-500' : 'text-slate-400'}`} />
                    </div>
                    <div>
                        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{t('kanji.quizResults', 'Kết quả kiểm tra')}</h2>
                        <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1">{t('kanji.accuracyPct', '{pct}% chính xác').replace('{pct}', pct)}</p>
                    </div>
                    <div className="text-5xl sm:text-6xl font-black text-emerald-500 font-mono tracking-tight">{score}/{total}</div>
                    {failedCards.size > 0 && <div className="text-sm font-black text-rose-500 bg-rose-50 dark:bg-rose-950/30 px-4 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900">{t('kanji.failedQuestionsCount', '({count} câu sai)').replace('{count}', failedCards.size)}</div>}
                    <div className="flex gap-3 justify-center w-full max-w-sm pt-2">
                        <button onClick={onBack} className="flex-1 py-3.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-2 border-b-4 border-slate-200 dark:border-slate-700 active:translate-y-0.5 active:border-b-2 rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-xs">{t('common.back', 'Quay lại')}</button>
                        <button onClick={() => { setQIndex(0); setScore(0); setAnswered(false); setSelectedAnswer(null); setTypingInput(''); setTestDone(false); setFailedCards(new Set()); }}
                            className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm">{t('studyModes.studyAgain', 'Làm lại')}</button>
                    </div>
                </div>
            </div>
        );
    }
    if (!currentQ) return <div className="text-gray-400 text-center py-12">{t('kanji.noQuestions', 'Không có câu hỏi')}</div>;
    const modeLabels = {
        hanviet: t('kanji.hanvietQuiz', 'Trắc nghiệm Hán Việt'),
        vocab: t('kanji.vocabQuiz', 'Trắc nghiệm Từ vựng'),
        typing: t('kanji.typingQuiz', 'Tự luận (Âm đọc)'),
        writing: t('kanji.writingCanvas', 'Vẽ viết Kanji'),
    };
    const progress = Math.round(((qIndex + 1) / total) * 100);
    return (
        <div className="w-full flex-1 flex flex-col items-center pt-2.5 sm:pt-6 pb-2 px-3 sm:px-6 animate-fade-in">
            <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 sm:gap-5">
                {/* Clean 2-Row Mobile-First Progress Header (No squished bar!) */}
                <div className="w-full space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <button
                            onClick={onBack}
                            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer shadow-2xs shrink-0"
                            title={t('common.back', 'Quay lại')}
                        >
                            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                        </button>
                        <span className="text-slate-800 dark:text-white font-black text-sm sm:text-base tracking-wide truncate">
                            {modeLabels[testMode]}
                        </span>
                        <span className="font-mono font-black text-xs sm:text-sm text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 shrink-0 tabular-nums">
                            {qIndex + 1}/{total}
                        </span>
                    </div>
                    <div className="h-1.5 sm:h-2 w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>

                {/* Main Practice Card — Clean, Compact & Zero Redundant Prompt Text */}
                <div className="w-full bg-white dark:bg-slate-900 border-2 border-b-4 border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-7 shadow-xs flex flex-col items-center justify-center gap-4 sm:gap-5">
                    {currentQ.type === 'writing' ? (
                        <div className="w-full flex flex-col md:grid md:grid-cols-[1fr_auto] gap-4 sm:gap-8 items-center">
                            {/* Target Sino-Viet & Meaning (Prompt line & pill removed) */}
                            <div className="flex flex-col items-center md:items-start text-center md:text-left gap-1.5 w-full">
                                <div className="flex flex-wrap items-baseline justify-center md:justify-start gap-x-2.5 gap-y-0.5">
                                    <h2 className="text-3xl sm:text-5xl font-black text-emerald-600 dark:text-emerald-400 tracking-wide leading-none">
                                        {currentQ.kanji}
                                    </h2>
                                    {currentQ.meaning && (
                                        <p className="text-base sm:text-xl font-bold text-slate-700 dark:text-slate-200">
                                            {currentQ.meaning}
                                        </p>
                                    )}
                                </div>

                                {/* Recognition feedback message */}
                                {writingResult !== null && (
                                    <div className={`mt-1.5 p-3 sm:p-4 rounded-2xl font-bold w-full border-2 border-b-4 transition-all animate-fade-in ${writingResult >= 70
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                                        : writingResult >= 40
                                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                            : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                                        }`}>
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl sm:text-3xl font-japanese font-black shrink-0">{writingRecognized || '?'}</span>
                                            <div className="text-left">
                                                <div className="text-xs sm:text-sm font-black">{t('kanji.canvasAccuracy', 'Độ chính xác: {accuracy}%').replace('{accuracy}', writingResult)}</div>
                                                <div className="text-[11px] sm:text-xs font-medium mt-0.5 opacity-85">
                                                    {writingResult >= 70
                                                        ? t('kanji.canvasCorrect', '✅ Chính xác! Bạn viết rất tốt')
                                                        : writingResult >= 40
                                                            ? t('kanji.canvasNear', '⚠️ Gần đúng — nhận dạng: "{recognized}", đáp án: "{expected}"').replace('{recognized}', writingRecognized).replace('{expected}', currentQ.actualChar)
                                                            : t('kanji.canvasWrong', '❌ Chưa đúng — nhận dạng: "{recognized}", đáp án: "{expected}"').replace('{recognized}', writingRecognized).replace('{expected}', currentQ.actualChar)
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Skip button when failed */}
                                {!answered && writingResult !== null && writingResult < 70 && (
                                    <button onClick={() => { setAnswered(true); setFailedCards(prev => new Set([...prev, qIndex])); }}
                                        className="mt-1 py-2.5 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 active:translate-y-0.5 cursor-pointer shadow-xs">
                                        {t('kanji.skipThisQuestion', 'Bỏ qua câu này →')}
                                    </button>
                                )}

                                {/* Next button after answering correctly in writing mode */}
                                {answered && (
                                    <button onClick={nextQuestion}
                                        className="mt-1 w-full py-3 bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 text-white rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm">
                                        {qIndex + 1 >= questions.length ? t('kanji.seeResultsBtn', 'Xem kết quả') : t('kanji.nextQuestionBtn', 'Câu tiếp theo')}
                                        <ChevronRight className="w-4 h-4 stroke-[3]" />
                                    </button>
                                )}
                            </div>

                            {/* Responsive Square Drawing Canvas & Action Buttons */}
                            <div className="flex flex-col items-center gap-3 w-full md:w-auto">
                                <canvas
                                    ref={canvasRef}
                                    className="w-[min(275px,76vw)] h-[min(275px,76vw)] sm:w-[340px] sm:h-[340px] rounded-2xl sm:rounded-3xl border-2 border-b-4 border-slate-700 dark:border-slate-600 cursor-crosshair touch-none shadow-lg bg-slate-950"
                                    style={{ touchAction: 'none' }}
                                    onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw}
                                    onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={endDraw}
                                />
                                <div className="flex gap-2.5 w-full max-w-[340px] justify-center">
                                    <button onClick={clearCanvas} className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 active:translate-y-0.5 cursor-pointer shadow-xs">
                                        <RotateCcw className="w-4 h-4 stroke-[2.5]" /> {t('kanji.clearCanvas', 'Xoá')}
                                    </button>
                                    {!answered && (
                                        <button onClick={checkWriting} disabled={writingChecking}
                                            className={`flex-1 px-6 py-2.5 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 border-b-4 shadow-sm ${writingChecking ? 'bg-emerald-400 border-emerald-600 cursor-wait' : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700 active:translate-y-0.5 active:border-b-0 cursor-pointer'}`}>
                                            {writingChecking ? (
                                                <React.Fragment>
                                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {t('kanji.evaluatingScore', 'Đang chấm...')}
                                                </React.Fragment>
                                            ) : (
                                                <React.Fragment>
                                                    <Check className="w-4 h-4 stroke-[3]" /> {writingResult !== null && writingResult < 70 ? t('kanji.recheckAnswer', 'Kiểm tra lại') : t('kanji.checkAnswer', 'Kiểm tra')}
                                                </React.Fragment>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* MCQ & Typing Modes — Clean visual focus, zero verbose instructions */
                        <>
                            {/* Question display card */}
                            <div className="w-full bg-slate-50 dark:bg-slate-800/60 rounded-2xl sm:rounded-3xl py-6 px-4 sm:py-10 sm:px-8 flex flex-col items-center justify-center text-center relative overflow-hidden border border-slate-200/80 dark:border-slate-700/60 min-h-[145px] sm:min-h-[210px]">
                                {testMode === 'vocab' ? (
                                    <>
                                        <div className="flex items-center justify-center gap-2.5">
                                            <div className="text-5xl sm:text-6xl font-black text-slate-900 dark:text-white font-japanese leading-tight">
                                                {currentQ.kanji}
                                            </div>
                                            {answered && speakJapanese && (
                                                <button
                                                    type="button"
                                                    onClick={() => speakJapanese(currentQ.kanji)}
                                                    className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0 active:scale-90 cursor-pointer animate-fade-in"
                                                    title="Nghe phát âm"
                                                >
                                                    <Volume2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                        {answered && currentQ.meaning && (
                                            <div className="text-sm sm:text-base text-slate-600 dark:text-slate-300 font-bold mt-2 animate-fade-in">
                                                {currentQ.meaning}
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <div className="text-7xl sm:text-8xl md:text-9xl font-black text-slate-900 dark:text-white font-japanese leading-none drop-shadow-xs">
                                            {currentQ.kanji}
                                        </div>
                                        {currentQ.sub && (
                                            <div className="text-base sm:text-lg text-amber-500 font-japanese mt-2 font-black">
                                                ({currentQ.sub})
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* MC Options — Crisp 2x2 grid for both Hán Việt and Hiragana Reading */}
                            {currentQ.type === 'mc' && (
                                <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-3.5">
                                    {currentQ.options.map((opt, i) => {
                                        let cls = 'bg-white dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 active:translate-y-0.5 active:border-b-2 shadow-2xs';
                                        if (answered) {
                                            if (opt === currentQ.correct) cls = 'bg-emerald-500 text-white border-b-4 border-emerald-700 shadow-md scale-[1.01]';
                                            else if (opt === selectedAnswer) cls = 'bg-rose-500 text-white border-b-4 border-rose-700 shadow-md';
                                            else cls = 'bg-slate-100 dark:bg-slate-800/40 border-2 border-slate-200 dark:border-slate-800 text-slate-400 opacity-50';
                                        }
                                        return (
                                            <button
                                                key={i}
                                                onClick={() => handleMCAnswer(opt)}
                                                disabled={answered}
                                                className={`p-3.5 sm:p-4 rounded-2xl font-black transition-all text-left flex items-center justify-between gap-2 cursor-pointer select-none min-h-[56px] ${testMode === 'vocab' ? 'font-japanese text-base sm:text-xl' : 'text-sm sm:text-base'} ${cls}`}
                                            >
                                                <span className="line-clamp-2 leading-snug">{opt}</span>
                                                <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0 border ${
                                                    answered && opt === currentQ.correct
                                                        ? 'bg-emerald-600 border-emerald-400 text-white'
                                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600'
                                                }`}>
                                                    {i + 1}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Typing input */}
                            {currentQ.type === 'typing' && (
                                <div className="w-full max-w-xl mx-auto space-y-3">
                                    <div className="relative">
                                        <input
                                            ref={inputRef}
                                            type="text"
                                            enterKeyHint="done"
                                            value={typingInput}
                                            onChange={e => {
                                                const rawVal = e.target.value;
                                                const rawCaret = e.target.selectionStart;
                                                if (e.nativeEvent?.isComposing) {
                                                    setTypingInput(rawVal);
                                                    return;
                                                }
                                                const { value: nextVal, cursor } = applyRealtimeTelexInput(typingInput, rawVal, rawCaret);
                                                setTypingInput(nextVal);
                                                if (typeof cursor === 'number' && nextVal !== rawVal && inputRef.current) {
                                                    requestAnimationFrame(() => {
                                                        try {
                                                            inputRef.current?.setSelectionRange(cursor, cursor);
                                                        } catch (_) { }
                                                    });
                                                }
                                            }}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter' && !answered) {
                                                    if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return;
                                                    e.preventDefault();
                                                    handleTypingSubmit();
                                                }
                                            }}
                                            placeholder={t('kanji.typeAnswerPlaceholder', 'Hán Việt hoặc âm On...')}
                                            className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-850 rounded-2xl text-slate-900 dark:text-white text-center text-[16px] sm:text-xl font-black focus:outline-none transition-colors shadow-inner"
                                            disabled={answered}
                                        />
                                    </div>
                                    {!answered && (
                                        <button
                                            type="button"
                                            onClick={handleTypingSubmit}
                                            disabled={!typingInput.trim()}
                                            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 active:translate-y-0.5 active:border-b-0 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                                        >
                                            <Check className="w-5 h-5 stroke-[3]" /> {t('kanji.checkAnswer', 'Kiểm tra')}
                                        </button>
                                    )}
                                    {answered && (
                                        <div className={`p-3.5 rounded-2xl border-2 border-b-4 animate-fade-in space-y-2.5 ${typingIsCorrect
                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                                            : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-700 dark:text-rose-300'}`}>
                                            {typingIsCorrect ? (
                                                <div className="text-center font-black text-sm sm:text-base">
                                                    {t('kanji.correctAnswerMsg', '✅ Chính xác!')}
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold">
                                                        <span className="font-black text-rose-700 dark:text-rose-300">❌ Chưa đúng</span>
                                                        <span className="text-rose-600/80 dark:text-rose-300/80">Bạn gõ:</span>
                                                        <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 line-through font-japanese">{typingInput}</span>
                                                        <span className="text-slate-400">→</span>
                                                        <span className="text-slate-500 dark:text-slate-400">Đáp án:</span>
                                                        <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/35 font-black font-japanese">{currentQ.answers.join(' / ')}</span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={nextQuestion}
                                                        className="w-full py-3 bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-sm"
                                                    >
                                                        <span>{qIndex + 1 >= questions.length ? t('kanji.seeResultsBtn', 'Xem kết quả') : t('kanji.nextQuestionBtn', 'Tiếp tục')}</span>
                                                        <ChevronRight className="w-4 h-4 stroke-[3]" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Feedback message for MCQ */}
                            {answered && currentQ.type === 'mc' && (
                                <div className={`w-full p-3.5 rounded-2xl border-2 border-b-4 transition-all animate-fade-in space-y-2.5 ${selectedAnswer === currentQ.correct
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-400 dark:border-emerald-700'
                                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-400 dark:border-rose-700'}`}>
                                    {selectedAnswer === currentQ.correct ? (
                                        <div className="text-center text-sm sm:text-base font-black">
                                            {`${t('kanji.correctAnswerMsg', '✅ Chính xác!')}${testMode === 'vocab' && currentQ.meaning ? ` (${currentQ.correct} — ${currentQ.meaning})` : ''}`}
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold">
                                                <span className="font-black text-rose-700 dark:text-rose-300">❌ Chưa đúng</span>
                                                <span className="text-rose-600/80 dark:text-rose-300/80">Đã chọn:</span>
                                                <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 line-through font-japanese">{selectedAnswer}</span>
                                                <span className="text-slate-400">→</span>
                                                <span className="text-slate-500 dark:text-slate-400">Đáp án:</span>
                                                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/35 font-black font-japanese">
                                                    {currentQ.correct}{testMode === 'vocab' && currentQ.meaning ? ` (${currentQ.meaning})` : ''}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={nextQuestion}
                                                className="w-full py-3 bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 text-white rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-sm"
                                            >
                                                <span>{qIndex + 1 >= questions.length ? t('kanji.seeResultsBtn', 'Xem kết quả') : t('kanji.nextQuestionBtn', 'Tiếp tục')}</span>
                                                <ChevronRight className="w-4 h-4 stroke-[3]" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
// Shuffle helper
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
export default KanjiLessonScreen;
