import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BookOpen, Languages, FolderPlus, MessageSquare, FileCheck,
    GraduationCap, Headphones, PenTool
} from 'lucide-react';
import { ROUTES } from '../../router';
import { appId } from '../../config/firebase';
import BookVocabSyncChecker from '../ui/BookVocabSyncChecker';
import StreakCelebration from '../ui/StreakCelebration';
import SrsModeSelectModal from '../srs/SrsModeSelectModal';
import { loadVocabCardSettings, saveVocabCardSettings } from '../../utils/vocabCardSettings';
import { isVocabCardDue, isKanjiMastered, isVocabCardMastered, getLearnAheadLimitMs, parseNextReviewMs } from '../../utils/srs';
import { subscribeKanjiSrs, computeKanjiSrsStats } from '../../utils/kanjiService';
import { subscribeGrammarSrs, computeGrammarSrsStats } from '../../utils/grammarService';
import { readLocalEnglishGrammarSrs, getDueEnglishGrammarIds } from '../../services/englishGrammarSrsService';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { isEnglishCard } from '../../utils/englishVocab';
import { getCachedUserStreak } from '../../utils/streakHelper';

// Modular Home Screen Components
import HomeUnifiedSearchBar from '../home/HomeUnifiedSearchBar';
import HomeSrsBentoGrid from '../home/HomeSrsBentoGrid';
import HomeStudyHub from '../home/HomeStudyHub';
import HomeDailyQuests from '../home/HomeDailyQuests';
import HomeQuickLaunchpad from '../home/HomeQuickLaunchpad';
import HomeAddVocabModal from '../home/HomeAddVocabModal';
import HomeTelemetryBar from '../home/HomeTelemetryBar';
import EnglishQuickStartCard from '../home/EnglishQuickStartCard';
import EnglishGuidedDailyCard from '../home/EnglishGuidedDailyCard';
import HomeEnglishSearchBar from '../home/HomeEnglishSearchBar';
import LandingScreen from '../landing/LandingScreen';

const KanaHomeIcon = () => (
    <span className="flex items-center justify-center font-japanese font-black text-sm leading-none select-none text-rose-500 shrink-0">
        あ
    </span>
);

const IpaHomeIcon = () => (
    <span className="flex items-center justify-center font-serif font-black text-xs leading-none select-none text-cyan-500 shrink-0 tracking-tighter">
        /ə/
    </span>
);

const getCachedJson = (key) => {
    if (!key || typeof window === 'undefined' || !window.localStorage) return null;
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch (_) {
        return null;
    }
};

/**
 * HomeScreen Component - Modern Pro-Study Dashboard Edition
 * Combines Linear-inspired Bento Grid with WaniKani SRS progress & Duolingo daily habit hooks
 */
const HomeScreen = ({
    displayName,
    totalCards,
    allCards = [],
    userId,
    aiCreditsRemaining = null,
    isLoading: isVocabLoading = false,
    isProfileLoading = false,
    vocabCollectionPath,
    dailyActivityLogs = [],
    isReviewActive = false,
    calculatedStreak = 0,
    awardXP,
    folders = [],
    parentFolders = [],
    onSaveCard,
    onAddFolder,
    onGeminiAssist,
    canUserUseAI = true,
    profile = null,
    isAdmin = false,
    hasPremium = false,
}) => {
    const { t, language } = useLanguage();
    const { isJapaneseMode, isEnglishMode, targetLanguage } = useTargetLanguage();
    const navigate = useNavigate();

    // 1. Instant Summary Cache for Kanji Stats (0ms first paint)
    const [kanjiSrsStats, setKanjiSrsStats] = useState(() => {
        const cached = getCachedJson(userId ? `quizki_cached_kanji_srs_stats_${userId}` : null)
            || getCachedJson('quizki_cached_kanji_srs_stats');
        if (cached && typeof cached.total === 'number') {
            return { ...cached, isInitialLoading: false };
        }
        if (userId) {
            const rawSrs = getCachedJson(`quizki_cached_kanji_srs_${userId}`);
            if (rawSrs) {
                const computed = computeKanjiSrsStats(rawSrs);
                return { ...computed, isInitialLoading: false };
            }
        }
        return { total: null, learning: null, mastered: null, dueCount: null, isInitialLoading: true };
    });

    // 2. Instant Summary Cache for Vocab Stats & Streak (0ms first paint)
    const [cachedVocabStats, setCachedVocabStats] = useState(() => {
        const cached = getCachedJson(userId ? `quizki_cached_home_vocab_stats_${userId}` : null)
            || getCachedJson('quizki_cached_home_vocab_stats');
        if (cached && typeof cached.totalCards === 'number') {
            return cached;
        }
        return null;
    });

    // 3. Instant Summary Cache for Grammar Stats (0ms first paint)
    const [grammarSrsStats, setGrammarSrsStats] = useState(() => {
        const cached = getCachedJson(userId ? `quizki_cached_grammar_srs_stats_${userId}` : null)
            || getCachedJson('quizki_cached_grammar_srs_stats');
        if (cached && typeof cached.total === 'number') {
            return { ...cached, isInitialLoading: false };
        }
        if (userId) {
            const rawSrs = getCachedJson(`quizki_cached_grammar_srs_${userId}`);
            if (rawSrs) {
                const computed = computeGrammarSrsStats(rawSrs);
                return { ...computed, isInitialLoading: false };
            }
        }
        return { total: null, learning: null, mastered: null, dueCount: null, isInitialLoading: true };
    });

    // Scoped per-user cached streak ONLY for 0ms first paint while loading; NEVER leaks across accounts or latches over calculatedStreak
    const [cachedStreak, setCachedStreak] = useState(() => (userId ? getCachedUserStreak(userId).streak : 0));

    useEffect(() => {
        if (!userId) {
            setCachedStreak(0);
            return;
        }
        setCachedStreak(getCachedUserStreak(userId).streak);
    }, [userId]);

    useEffect(() => {
        if (userId && !isVocabLoading) {
            setCachedStreak(Math.max(0, Math.floor(Number(calculatedStreak) || 0)));
        }
    }, [userId, calculatedStreak, isVocabLoading]);

    // Keep cached vocab stats permanently in sync whenever allCards updates
    useEffect(() => {
        if (!allCards || allCards.length === 0 || !userId) return;
        const langCards = allCards.filter(card => {
            if (isEnglishMode) return isEnglishCard(card, true);
            return !isEnglishCard(card, false);
        });
        const threshold = Date.now() + getLearnAheadLimitMs();
        const dueCards = langCards.filter(card => isVocabCardDue(card, threshold)).length;
        const newCards = langCards.filter(card => !card.srsEnabled).length;
        const masteredCards = langCards.filter(card => isVocabCardMastered(card)).length;
        const currentStreak = isVocabLoading ? (cachedStreak || 0) : Math.max(0, Math.floor(Number(calculatedStreak) || 0));
        const payload = {
            dueCards,
            newCards,
            masteredCards,
            streak: currentStreak,
            totalCards: langCards.length
        };
        setCachedVocabStats(payload);
        try {
            localStorage.setItem(`quizki_cached_home_vocab_stats_${userId}`, JSON.stringify(payload));
        } catch (_) { }
    }, [allCards, userId, isEnglishMode, calculatedStreak, cachedStreak, isVocabLoading]);

    const [homeTick, setHomeTick] = useState(Date.now());
    useEffect(() => {
        const handleSrsUpdate = () => {
            setHomeTick(Date.now());
            if (userId) {
                try {
                    const rawKanji = localStorage.getItem(`quizki_cached_kanji_srs_${userId}`);
                    if (rawKanji) {
                        const computed = computeKanjiSrsStats(JSON.parse(rawKanji));
                        setKanjiSrsStats({ ...computed, isInitialLoading: false });
                    }
                } catch (_) { }
                try {
                    const rawGrammar = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
                    if (rawGrammar) {
                        const computed = computeGrammarSrsStats(JSON.parse(rawGrammar));
                        setGrammarSrsStats({ ...computed, isInitialLoading: false });
                    }
                } catch (_) { }
            }
        };
        const handleLogoutReset = () => {
            setCachedStreak(0);
            setCachedVocabStats({ dueCards: 0, newCards: 0, masteredCards: 0, streak: 0, totalCards: 0 });
            setKanjiSrsStats({ total: 0, dueCount: 0, mastered: 0, learning: 0, isInitialLoading: false });
            setGrammarSrsStats({ total: 0, dueCount: 0, mastered: 0, learning: 0, isInitialLoading: false });
            setHomeTick(Date.now());
        };
        const handleStreakSynced = (e) => {
            const detail = e?.detail;
            if (detail && typeof detail === 'object') {
                if (detail.userId && userId && detail.userId !== userId) return;
                if (typeof detail.streak === 'number') {
                    setCachedStreak(Math.max(0, Math.floor(detail.streak)));
                }
            } else if (typeof detail === 'number') {
                setCachedStreak(Math.max(0, Math.floor(detail)));
            }
        };
        window.addEventListener('quizki-streak-synced', handleStreakSynced);
        window.addEventListener('quizki-streak-restored', handleStreakSynced);
        window.addEventListener('srs-updated', handleSrsUpdate);
        window.addEventListener('quizki-user-logged-out', handleLogoutReset);
        return () => {
            window.removeEventListener('quizki-streak-synced', handleStreakSynced);
            window.removeEventListener('quizki-streak-restored', handleStreakSynced);
            window.removeEventListener('srs-updated', handleSrsUpdate);
            window.removeEventListener('quizki-user-logged-out', handleLogoutReset);
        };
    }, [userId]);

    const [showAddOptions, setShowAddOptions] = useState(false);

    // SRS Mode Select Modal Configuration directly on Home Screen
    const [modeModalConfig, setModeModalConfig] = useState({
        isOpen: false,
        type: null,
        title: '',
        cardCount: 0,
        route: '',
        hasDue: false,
    });

    // Real-time subscriptions for Kanji & Grammar
    useEffect(() => {
        if (!userId) {
            setKanjiSrsStats({ total: 0, learning: 0, mastered: 0, dueCount: 0, isInitialLoading: false });
            return;
        }
        let isMounted = true;
        const unsub = subscribeKanjiSrs(userId, (freshSrs) => {
            if (!isMounted) return;
            const computed = computeKanjiSrsStats(freshSrs);
            setKanjiSrsStats({ ...computed, isInitialLoading: false });
            try {
                const serialized = JSON.stringify(computed);
                localStorage.setItem(`quizki_cached_kanji_srs_stats_${userId}`, serialized);
                localStorage.setItem('quizki_cached_kanji_srs_stats', serialized);
            } catch (_) { }
        });
        return () => {
            isMounted = false;
            unsub();
        };
    }, [userId, homeTick]);

    useEffect(() => {
        if (!userId) {
            setGrammarSrsStats({ total: 0, learning: 0, mastered: 0, dueCount: 0, isInitialLoading: false });
            return;
        }
        let isMounted = true;
        const unsub = subscribeGrammarSrs(userId, (freshSrs) => {
            if (!isMounted) return;
            const computed = computeGrammarSrsStats(freshSrs);
            setGrammarSrsStats({ ...computed, isInitialLoading: false });
            try {
                const serialized = JSON.stringify(computed);
                localStorage.setItem(`quizki_cached_grammar_srs_stats_${userId}`, serialized);
                localStorage.setItem('quizki_cached_grammar_srs_stats', serialized);
            } catch (_) { }
        });
        return () => {
            isMounted = false;
            unsub();
        };
    }, [userId, homeTick]);

    // Calculate vocab stats with instant fallback cache
    const stats = useMemo(() => {
        if (!userId) {
            return {
                dueCards: 0,
                newCards: 0,
                masteredCards: 0,
                streak: 0,
                totalCards: 0,
                isInitialLoading: false
            };
        }

        const hasLoadedCards = allCards && allCards.length > 0;
        const currentStreak = isVocabLoading ? (cachedStreak || 0) : Math.max(0, Math.floor(Number(calculatedStreak) || 0));

        if (!hasLoadedCards && cachedVocabStats) {
            return {
                dueCards: cachedVocabStats.dueCards ?? 0,
                newCards: cachedVocabStats.newCards ?? 0,
                masteredCards: cachedVocabStats.masteredCards ?? 0,
                streak: currentStreak,
                totalCards: cachedVocabStats.totalCards ?? 0,
                isInitialLoading: false
            };
        }

        if (!hasLoadedCards && !cachedVocabStats) {
            return {
                dueCards: isVocabLoading ? null : 0,
                newCards: isVocabLoading ? null : 0,
                masteredCards: isVocabLoading ? null : 0,
                streak: currentStreak,
                totalCards: isVocabLoading ? null : 0,
                isInitialLoading: isVocabLoading
            };
        }

        const langCards = allCards.filter(card => {
            if (isEnglishMode) return isEnglishCard(card, true);
            return !isEnglishCard(card, false);
        });
        const threshold = Date.now() + getLearnAheadLimitMs();
        const dueCards = langCards.filter(card => isVocabCardDue(card, threshold)).length;
        const newCards = langCards.filter(card => !card.srsEnabled).length;
        const masteredCards = langCards.filter(card => isVocabCardMastered(card)).length;

        // Tính thời điểm thẻ tiếp theo đến hạn (nếu hiện tại đã hoàn thành)
        let nextDueTime = null;
        const now = Date.now();
        langCards.forEach(c => {
            if (c.srsEnabled !== false) {
                const nextVal = c.nextReview_back !== undefined ? c.nextReview_back : (c.nextReview !== undefined ? c.nextReview : (c.srsData?.nextReview || c.srsData?.nextReview_back));
                const rev = parseNextReviewMs(nextVal);
                if (rev > now && (nextDueTime === null || rev < nextDueTime)) {
                    nextDueTime = rev;
                }
            }
        });

        const result = {
            dueCards,
            newCards,
            masteredCards,
            nextDueTime,
            streak: currentStreak,
            totalCards: langCards.length,
            isInitialLoading: false
        };

        try {
            if (userId) {
                localStorage.setItem(`quizki_cached_home_vocab_stats_${userId}`, JSON.stringify({
                    dueCards,
                    newCards,
                    masteredCards,
                    streak: currentStreak,
                    totalCards: langCards.length
                }));
            }
        } catch (_) { }

        return result;
    }, [userId, allCards, calculatedStreak, cachedStreak, isVocabLoading, isEnglishMode, cachedVocabStats, homeTick]);

    const handleTriggerReview = (type) => {
        if (type === 'vocab') {
            const dueCount = stats.dueCards ?? 0;
            setModeModalConfig({
                isOpen: true,
                type: 'vocab',
                title: t('home.selectVocabMode', 'Chọn chế độ ôn tập Từ vựng'),
                cardCount: dueCount,
                route: ROUTES.VOCAB_REVIEW,
                hasDue: dueCount > 0,
            });
        } else if (type === 'kanji') {
            const dueCount = kanjiSrsStats.dueCount ?? 0;
            setModeModalConfig({
                isOpen: true,
                type: 'kanji',
                title: t('home.selectKanjiMode', 'Chọn chế độ ôn tập Kanji'),
                cardCount: dueCount,
                route: ROUTES.KANJI_REVIEW,
                hasDue: dueCount > 0,
            });
        } else if (type === 'english_grammar') {
            navigate(ROUTES.ENGLISH_GRAMMAR);
        } else if (type === 'grammar') {
            const dueCount = grammarSrsStats.dueCount ?? 0;
            setModeModalConfig({
                isOpen: true,
                type: 'grammar',
                title: t('home.selectGrammarMode', 'Chọn chế độ ôn tập Ngữ pháp'),
                cardCount: dueCount,
                route: ROUTES.GRAMMAR_REVIEW,
                hasDue: dueCount > 0,
            });
        }
    };

    const handleSelectSrsMode = (mode) => {
        const { type, route, hasDue } = modeModalConfig;
        setModeModalConfig(prev => ({ ...prev, isOpen: false }));

        if (type === 'vocab') {
            try {
                const current = loadVocabCardSettings();
                saveVocabCardSettings({
                    ...current,
                    reviewType: mode
                });
            } catch (_) { }
        } else if (type === 'kanji') {
            try {
                localStorage.setItem('quizki_kanji_review_type', mode);
            } catch (_) { }
        } else if (type === 'english_grammar') {
            navigate(ROUTES.ENGLISH_GRAMMAR);
        } else if (type === 'grammar') {
            try {
                const saved = localStorage.getItem('quizki_grammar_flashcard_settings_v1');
                const parsed = saved ? JSON.parse(saved) : {};
                localStorage.setItem('quizki_grammar_flashcard_settings_v1', JSON.stringify({
                    ...parsed,
                    reviewType: mode
                }));
            } catch (_) { }
        }

        navigate(route, hasDue ? { state: { autoStart: true, reviewType: mode } } : { state: { reviewType: mode } });
    };

    // Quick action cards adjusted for target language
    const quickActions = useMemo(() => {
        if (isEnglishMode) {
            return [
                {
                    id: 'english-hub',
                    title: 'Kho TOEIC & IELTS',
                    subtitle: 'Bộ từ chuẩn mở NGSL, TSL, BSL & NAWL kèm Word Family',
                    badge: 'NGSL • TSL • NAWL',
                    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
                    icon: GraduationCap,
                    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25',
                    glowBg: 'bg-emerald-500',
                    route: ROUTES.ENGLISH_VOCAB,
                },
                {
                    id: 'ipa-study',
                    title: 'Bảng Phiên Âm IPA',
                    subtitle: 'Luyện chuẩn 44 âm nguyên âm, phụ âm Anh - Mỹ',
                    badge: '44 Âm IPA',
                    badgeClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20',
                    icon: IpaHomeIcon,
                    iconBg: 'bg-gradient-to-br from-cyan-500 to-sky-600 shadow-cyan-500/25',
                    glowBg: 'bg-cyan-500',
                    route: ROUTES.IPA,
                },
                {
                    id: 'english-dictation',
                    title: 'Nghe Chép Dictation',
                    subtitle: 'Luyện nghe 4 giọng US, UK, AU, CA chống trượt Listening',
                    badge: 'US / UK / AU / CA',
                    badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20',
                    icon: Headphones,
                    iconBg: 'bg-gradient-to-br from-sky-500 to-cyan-600 shadow-sky-500/25',
                    glowBg: 'bg-sky-500',
                    route: `${ROUTES.ENGLISH_EXAM}?tab=listening`,
                },
                {
                    id: 'english-writing',
                    title: 'Chấm Writing AI',
                    subtitle: 'Chấm Band IELTS Task 1/2 & TOEIC Email theo 4 tiêu chí',
                    badge: 'Band 0–9.0',
                    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
                    icon: PenTool,
                    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/25',
                    glowBg: 'bg-amber-500',
                    route: `${ROUTES.ENGLISH_EXAM}?tab=writing`,
                },
            ];
        }

        // Japanese Mode (4 focused cards for balanced elegance)
        return [
            {
                id: 'kana-study',
                title: t('home.kanaTitle', 'Bảng Chữ Kana'),
                subtitle: t('home.kanaSub', 'Luyện 46 chữ Hiragana, Katakana & tập viết nét'),
                badge: 'Hiragana & Katakana',
                badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
                icon: KanaHomeIcon,
                iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/25',
                glowBg: 'bg-rose-500',
                route: ROUTES.KANA,
            },
            {
                id: 'kaiwa-ai',
                title: t('home.kaiwaTitle', 'Phòng Kaiwa AI'),
                subtitle: t('home.kaiwaSub', 'Luyện đối thoại giọng nói 1-1 theo tình huống thực tế'),
                badge: 'Voice AI 1-1',
                badgeClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20',
                icon: MessageSquare,
                iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600 shadow-teal-500/25',
                glowBg: 'bg-teal-500',
                route: ROUTES.JLPT_KAIWA,
            },
            {
                id: 'jlpt-test',
                title: t('home.jlptTestTitle', 'Luyện Đề JLPT'),
                subtitle: t('home.jlptTestSub', 'Bộ đề thi trắc nghiệm chuẩn kỳ thi JLPT N5 đến N1'),
                badge: t('home.jlptTestBadge', 'Thi thử bấm giờ'),
                badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
                icon: FileCheck,
                iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/25',
                glowBg: 'bg-amber-500',
                route: ROUTES.JLPT_TEST,
            },
            {
                id: 'add',
                title: t('home.addVocabTitle', 'Thêm Từ Vựng'),
                subtitle: t('home.addVocabSub', 'Tạo sổ tay mới hoặc nhập nhanh danh sách từ vựng'),
                badge: t('home.addVocabBadge', 'Mở rộng kho từ'),
                badgeClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20',
                icon: FolderPlus,
                iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600 shadow-teal-500/25',
                glowBg: 'bg-teal-500',
                route: ROUTES.VOCAB_ADD,
            },
        ];
    }, [t, isEnglishMode]);

    // Motivational quotes
    const isUiEnglish = language === 'en';
    const quotes = isEnglishMode ? [
        'Every day is a new step forward.',
        'Consistency is the key to mastery.',
        'Learn something new every day.',
        'Practice makes perfect.',
        'Small daily improvements lead to long term results.',
        'Believe in yourself and keep pushing forward.',
        'Success is the sum of small efforts repeated day in and day out.',
    ] : isUiEnglish ? [
        '継続は力なり — Keizoku wa chikara nari — Perseverance is strength',
        '千里の道も一歩から — A journey of a thousand miles begins with a single step',
        '七転び八起き — Fall down seven times, stand up eight',
        '石の上にも三年 — Three years on a rock (Patience leads to success)',
        '努力は必ず報われる — Hard work always pays off',
        '一日一歩 — One step every day',
        '夢を追いかけろ — Chase your dreams',
        '失敗は成功のもと — Failure is the mother of success',
        '自分を信じろ — Believe in yourself',
        '一期一会 — Once-in-a-lifetime encounter (Treasure every moment)',
    ] : [
        '継続は力なり — Kế Tục Thị Lực Dã — Kiên trì là sức mạnh',
        '千里の道も一歩から — Đường dài vạn dẫm khởi đầu từ một bước',
        '七転び八起き — Bảy lần vấp ngã, tám lần đứng lên',
        '石の上にも三年 — Ngồi trên đá ba năm cũng ấm (Kiên nhẫn sẽ thành công)',
        '努力は必ず報われる — Nỗ lực nhất định sẽ được đền đáp',
        '一日一歩 — Mỗi ngày tiến một bước',
        '夢を追いかけろ — Hãy theo đuổi ước mơ',
        '失敗は成功のもと — Thất bại là mẹ thành công',
        '自分を信じろ — Hãy tin tưởng vào bản thân',
        '一期一会 — Đời người chỉ gặp một lần (Trân quý cơ duyên)',
    ];
    const todayQuote = quotes[new Date().getDate() % quotes.length];

    // Sum of all due cards
    const totalDue = (stats?.dueCards ?? 0) + (isJapaneseMode ? (kanjiSrsStats?.dueCount ?? 0) + (grammarSrsStats?.dueCount ?? 0) : 0);

    const handleActionClick = (action) => {
        if (action.id === 'add') {
            setShowAddOptions(true);
        } else if (action.id === 'vocab-review') {
            handleTriggerReview('vocab');
        } else if (action.id === 'kanji-review') {
            handleTriggerReview('kanji');
        } else if (action.id === 'grammar-review') {
            handleTriggerReview('grammar');
        } else if (action.route) {
            navigate(action.route);
        }
    };

    // Show full public LandingScreen whenever user is not authenticated (Auth-only flow, no survey/guest mode)
    if (!userId) {
        return <LandingScreen />;
    }

    const totalMastered = (stats?.masteredCards ?? 0) + (isJapaneseMode ? (kanjiSrsStats?.mastered ?? 0) + (grammarSrsStats?.mastered ?? 0) : 0);
    const isCloudSyncing = Boolean(userId) && (isProfileLoading || isVocabLoading || kanjiSrsStats?.isInitialLoading || grammarSrsStats?.isInitialLoading);

    return (
        <div className="flex flex-col w-full min-w-0 max-w-7xl mx-auto gap-3.5 sm:gap-5 lg:gap-6 px-3 pt-2.5 pb-2 sm:px-5 sm:pt-5 sm:pb-2 md:px-8 md:pt-6 md:pb-2 animate-fade-in relative z-10 font-sans selection:bg-emerald-500/20 overflow-x-clip">
            {isCloudSyncing && (
                <div className="w-full max-w-full min-w-0 overflow-hidden flex items-center justify-between gap-2.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-sky-700 dark:text-sky-300 text-xs font-bold shadow-xs animate-fade-in">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping shrink-0" />
                        <span className="block truncate">
                            {t('home.cloudSyncing', 'Đang đồng bộ tài khoản, từ vựng & tiến trình ôn tập từ đám mây...')}
                        </span>
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 shrink-0 whitespace-nowrap">
                        {t('common.syncingShort', 'ĐANG TẢI')}
                    </span>
                </div>
            )}

            {/* Mobile Top Native Telemetry Strip (Language · Streak · Mastered · AI Credits) */}
            <div className="lg:hidden">
                <HomeTelemetryBar
                    streak={stats.streak ?? 0}
                    totalMastered={totalMastered}
                    aiCreditsRemaining={aiCreditsRemaining}
                    targetLanguage={targetLanguage}
                />
            </div>

            {/* Book Vocab Sync Notification */}
            <BookVocabSyncChecker
                userId={userId}
                appId={appId}
                allCards={allCards}
                vocabCollectionPath={vocabCollectionPath}
            />

            {/* Duolingo-styled 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 lg:gap-6 relative min-w-0 w-full">
                {/* LEFT / CENTER COLUMN: Primary Focus & Study Pillars (8 cols) */}
                <div className="lg:col-span-8 min-w-0 space-y-3.5 sm:space-y-5 lg:space-y-6">
                    {/* Unified Multi-Pillar Search Bar (Japanese OR English) */}
                    {isJapaneseMode ? (
                        <HomeUnifiedSearchBar
                            userId={userId}
                            allCards={allCards}
                            folders={folders}
                            parentFolders={parentFolders}
                            onSaveCard={onSaveCard}
                            onGeminiAssist={onGeminiAssist}
                            canUserUseAI={canUserUseAI}
                            awardXP={awardXP}
                            profile={profile}
                            isAdmin={isAdmin}
                            hasPremium={hasPremium}
                        />
                    ) : (
                        <HomeEnglishSearchBar
                            allCards={allCards}
                            onSaveCard={onSaveCard}
                            awardXP={awardXP}
                        />
                    )}

                    {/* 1a. Today's Guided English Path (Vocab + Grammar + SRS in 1 click) */}
                    {isEnglishMode && (
                        <EnglishGuidedDailyCard
                            userId={userId}
                            vocabDueCount={stats?.dueCards ?? 0}
                            onTriggerReview={handleTriggerReview}
                        />
                    )}

                    {/* 1b. One-Click English Quick-Start Onboarding (when English SRS deck is empty) */}
                    {isEnglishMode && !isVocabLoading && (stats?.totalCards ?? 0) === 0 && (
                        <EnglishQuickStartCard
                            userId={userId}
                            onSaveCard={onSaveCard}
                            onAddFolder={onAddFolder}
                            awardXP={awardXP}
                            onStartReview={() => handleTriggerReview('vocab')}
                        />
                    )}

                    {/* 2. Unified Study Pillars (Vocab, Kanji, Grammar) */}
                    <HomeSrsBentoGrid
                        stats={stats}
                        kanjiSrsStats={kanjiSrsStats}
                        grammarSrsStats={isJapaneseMode ? grammarSrsStats : (() => {
                            const enSrs = readLocalEnglishGrammarSrs(userId);
                            const vals = Object.values(enSrs || {});
                            const mastered = vals.filter(v => (v.reps || 0) >= 4 || (v.interval || 0) >= 1440 * 14).length;
                            return {
                                total: vals.length || 365,
                                mastered,
                                dueCount: getDueEnglishGrammarIds(enSrs).length,
                                isInitialLoading: false,
                                nextDueTime: null
                            };
                        })()}
                        isJapaneseMode={isJapaneseMode}
                        onTriggerReview={handleTriggerReview}
                    />

                    {/* 3. Native Study Space Hub (Books, Kanji, Grammar, Shadowing, JLPT, Kaiwa AI) */}
                    <HomeStudyHub isJapaneseMode={isJapaneseMode} />
                </div>

                {/* RIGHT COLUMN: Telemetry, Habit Loop & Shortcuts (4 cols - Fixed & Sticky on Desktop) */}
                <div className="lg:col-span-4 min-w-0 space-y-3.5 sm:space-y-5 lg:sticky lg:top-4 self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto custom-scrollbar">
                    {/* 1. Telemetry Bar (Desktop Sticky Right Column) */}
                    <div className="hidden lg:block">
                        <HomeTelemetryBar
                            streak={stats.streak ?? 0}
                            totalMastered={totalMastered}
                            aiCreditsRemaining={aiCreditsRemaining}
                            targetLanguage={targetLanguage}
                        />
                    </div>

                    {/* 2. Daily Quests */}
                    <HomeDailyQuests
                        userId={userId}
                        totalDue={totalDue}
                        dailyActivityLogs={dailyActivityLogs}
                        isJapaneseMode={isJapaneseMode}
                        awardXP={awardXP}
                        allCards={allCards}
                        kanjiSrsStats={kanjiSrsStats}
                        grammarSrsStats={grammarSrsStats}
                        stats={stats}
                    />

                    {/* 3. Quick Launchpad */}
                    <HomeQuickLaunchpad
                        actions={quickActions}
                        onActionClick={handleActionClick}
                    />
                </div>
            </div>

            {/* Add Vocab Modal */}
            <HomeAddVocabModal
                isOpen={showAddOptions}
                onClose={() => setShowAddOptions(false)}
            />

            {/* Streak celebration popup */}
            <StreakCelebration
                userId={userId}
                dailyActivityLogs={dailyActivityLogs}
                currentCalculatedStreak={calculatedStreak}
            />

            {/* SRS Mode Selection Modal directly on Home Screen */}
            <SrsModeSelectModal
                isOpen={modeModalConfig.isOpen}
                onClose={() => setModeModalConfig(prev => ({ ...prev, isOpen: false }))}
                title={modeModalConfig.title}
                cardCount={modeModalConfig.cardCount}
                onSelectMode={handleSelectSrsMode}
            />
        </div>
    );
};

export default HomeScreen;
