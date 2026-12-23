import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Trophy, Crown, Medal, Star, Flame, BookOpen, Languages, Search, Users, Zap, Cpu, ChevronDown, ChevronUp, FileText, CheckCircle2, RotateCcw, X, Sparkles, Layers } from 'lucide-react';
import { collection, query, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, appId } from '../../config/firebase';
import LoadingIndicator from '../ui/LoadingIndicator';
import { SafeAvatarImage } from '../ui';
import { isKanjiMastered, isSrsCardDue, isVocabCardMastered, getLearnAheadLimitMs } from '../../utils/srs';
import { getSharedKanjiList, subscribeKanjiSrs, computeKanjiSrsStats } from '../../utils/kanjiService';
import { readLocalEnglishGrammarSrs, syncEnglishGrammarSrsFromCloud } from '../../services/englishGrammarSrsService';
import {
    splitCardsByLanguage,
    computeEnglishGrammarStats,
    computeEnglishActivityStats,
    getEffectivePublicEnglishStreak
} from '../../utils/englishLeaderboardHelper';
import { getLevelFromXp, getLevelTitle, formatScore } from '../../utils/scoring';
import { formatLastActive, isUserOnline } from '../../utils/userActivityHelper';
import { useLanguage } from '../../context/LanguageContext';
import { useTargetLanguage } from '../../context/TargetLanguageContext';
import { showToast } from '../../utils/toast';
import { calculateAccurateStreak, restoreUserStreak, getEffectivePublicStreak, getLatestActiveStudyDate } from '../../utils/streakHelper';

// Avatar emoji lookup
const AVATAR_EMOJIS = {
    fox: '🦊', cat: '🐱', dog: '🐶', rabbit: '🐰', bear: '🐻', panda: '🐼', koala: '🐨', tiger: '🐯', lion: '🦁', cow: '🐮',
    pig: '🐷', mouse: '🐭', hamster: '🐹', penguin: '🐧', chicken: '🐔', duck: '🦆', owl: '🦉', eagle: '🦅', parrot: '🦜', flamingo: '🦩',
    frog: '🐸', turtle: '🐢', snake: '🐍', dragon: '🐉', whale: '🐳', dolphin: '🐬', octopus: '🐙', fish: '🐠', shark: '🦈', butterfly: '🦋',
    bee: '🐝', ladybug: '🐞', snail: '🐌', monkey: '🐵', gorilla: '🦍', horse: '🐴', unicorn: '🦄', zebra: '🦓', giraffe: '🦒', elephant: '🐘',
    rhino: '🦏', hippo: '🦛', camel: '🐫', deer: '🦌', wolf: '🐺', bat: '🦇', raccoon: '🦝', sloth: '🦥', hedgehog: '🦔', shrimp: '🦐',
};
const getAvatarEmoji = (id) => AVATAR_EMOJIS[id] || null;

// Helpers cho avatar ảnh / URL
const isPhotoUrl = (avatarValue) => typeof avatarValue === 'string' && (avatarValue.startsWith('data:image/') || avatarValue.startsWith('http://') || avatarValue.startsWith('https://'));

const getAvatarDisplayNode = (avatarValue, textFallback = 'U', isMe = false) => {
    let resolvedAvatar = avatarValue;
    if ((!resolvedAvatar || resolvedAvatar === 'default') && isMe && auth?.currentUser?.photoURL) {
        resolvedAvatar = auth.currentUser.photoURL;
    }

    const emoji = (resolvedAvatar && resolvedAvatar !== 'default') ? getAvatarEmoji(resolvedAvatar) : null;
    const fallbackNode = emoji ? <span>{emoji}</span> : <span>{(textFallback || 'U')[0].toUpperCase()}</span>;

    if (isPhotoUrl(resolvedAvatar)) {
        return (
            <SafeAvatarImage
                src={resolvedAvatar}
                alt="avatar"
                className="w-full h-full object-cover"
                fallback={fallbackNode}
            />
        );
    }
    return fallbackNode;
};



// Helper kiểm tra trạng thái Premium
const isUserPremiumActive = (u) => {
    if (!u) return false;
    const hasPremiumFlag = !!(
        u.isPremium || 
        u.isPremiumUnlocked || 
        (Array.isArray(u.unlockedSpecializedPackages) && u.unlockedSpecializedPackages.some(p => typeof p === 'string' && p.startsWith('premium')))
    );
    if (!hasPremiumFlag) return false;

    if (u.premiumExpiresAt) {
        const expiryTime = u.premiumExpiresAt.toDate ? u.premiumExpiresAt.toDate().getTime() : Number(u.premiumExpiresAt || 0);
        if (expiryTime && expiryTime < Date.now()) {
            return false;
        }
    }
    return true;
};

// ==================== MAIN LEADERBOARD SCREEN ====================
const StatsScreen = ({ totalCards = 0, profile: rawProfile, allCards = [], dailyActivityLogs = [], userId, publicStatsPath, isAdmin = false }) => {
    const profile = rawProfile || {};
    const { t } = useLanguage();
    const { isEnglishMode } = useTargetLanguage();

    // Quyền Admin: Kiểm tra qua prop isAdmin, window/sessionStorage, hoặc email admin/developer
    const isCurrentUserAdmin = useMemo(() => {
        if (isAdmin) return true;
        if (typeof window !== 'undefined' && window.__QUIZKI_IS_ADMIN__) return true;
        try {
            if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('quizki_is_admin') === 'true') return true;
        } catch (_) {}
        const email = (auth?.currentUser?.email || '').trim().toLowerCase();
        const developerEmails = ['ntrungforwork@gmail.com', 'lynguyennhattrung1706@gmail.com'];
        if (email && developerEmails.includes(email)) return true;
        return false;
    }, [isAdmin]);
    const LEADERBOARD_CACHE_KEY = 'quizki_cached_leaderboard';
    const [kanjiSrsStats, setKanjiSrsStats] = useState({ total: 0, learning: 0, mastered: 0, dueToday: 0 });
    const [enGrammarSrsMap, setEnGrammarSrsMap] = useState(() => readLocalEnglishGrammarSrs(userId));
    const [leaderboardData, setLeaderboardData] = useState(() => {
        try {
            const cached = localStorage.getItem(LEADERBOARD_CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (_) {}
        return [];
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('score'); // 'score' | 'vocab' | 'kanji' | 'grammar' | 'mastered' | 'streak'
    const [displayCount, setDisplayCount] = useState(20);
    const [expandedUser, setExpandedUser] = useState(null);

    // Reset incompatible sort pill when switching target language
    useEffect(() => {
        if (isEnglishMode && sortBy === 'kanji') setSortBy('score');
        if (!isEnglishMode && sortBy === 'grammar') setSortBy('score');
    }, [isEnglishMode, sortBy]);

    // Sync English Grammar SRS map when in English mode (or when userId changes)
    useEffect(() => {
        setEnGrammarSrsMap(readLocalEnglishGrammarSrs(userId));
        if (!userId) return;
        let active = true;
        syncEnglishGrammarSrsFromCloud(userId)
            .then((merged) => { if (active && merged) setEnGrammarSrsMap(merged); })
            .catch(() => {});
        return () => { active = false; };
    }, [userId]);
    const [loading, setLoading] = useState(() => {
        try {
            const cached = localStorage.getItem(LEADERBOARD_CACHE_KEY);
            if (cached && JSON.parse(cached).length > 0) return false;
        } catch (_) {}
        return true;
    });
    const [activeLeaderboardTab, setActiveLeaderboardTab] = useState('weekly'); // 'weekly' | 'allTime'
    const [timeLeft, setTimeLeft] = useState('');
    const [showRules, setShowRules] = useState(false);

    // Countdown timer cho Bảng xếp hạng tuần (chủ nhật 23:59:59)
    useEffect(() => {
        const updateTimer = () => {
            const now = new Date();
            const nextSunday = new Date();
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? 0 : 7);
            nextSunday.setDate(diff);
            nextSunday.setHours(23, 59, 59, 999);

            const diffMs = nextSunday.getTime() - now.getTime();
            if (diffMs <= 0) {
                setTimeLeft('Đang tổng kết...');
                return;
            }

            const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            const secs = Math.floor((diffMs % (1000 * 60)) / 1000);

            let timeStr = '';
            if (days > 0) timeStr += `${days}d `;
            timeStr += `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            setTimeLeft(timeStr);
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, []);

    // Đồng bộ thống kê Kanji từ service (chỉ chạy ở chế độ Tiếng Nhật)
    useEffect(() => {
        if (!userId || isEnglishMode) return;
        let isMounted = true;
        let unsub = () => {};

        getSharedKanjiList().then(kList => {
            if (!isMounted) return;

            unsub = subscribeKanjiSrs(userId, (freshSrs) => {
                if (!isMounted) return;
                const stats = computeKanjiSrsStats(freshSrs || {}, kList);
                setKanjiSrsStats({
                    total: stats.total,
                    learning: stats.learning,
                    mastered: stats.mastered,
                    dueToday: stats.dueCount
                });
            });
        }).catch(err => {
            console.error('Error fetching kanji list in StatsScreen:', err);
        });

        return () => {
            isMounted = false;
            unsub();
        };
    }, [userId, isEnglishMode]);

    // Tải dữ liệu toàn bộ người dùng từ Firestore publicStats
    useEffect(() => {
        if (!publicStatsPath || !db) {
            setLoading(false);
            return;
        }

        // Safety timeout: tối đa 1.8s, không bao giờ để người dùng bị kẹt vô tận ở loading spinner
        const safetyTimer = setTimeout(() => {
            setLoading(false);
        }, 1800);

        const q = query(collection(db, publicStatsPath));
        const unsub = onSnapshot(q, { includeMetadataChanges: true }, (snap) => {
            clearTimeout(safetyTimer);
            const users = [];
            snap.docs.forEach(d => {
                const data = d.data();
                users.push({ id: d.id, ...data });
            });
            if (users.length > 0) {
                setLeaderboardData(users);
                try {
                    localStorage.setItem(LEADERBOARD_CACHE_KEY, JSON.stringify(users));
                } catch (_) {}
            }
            setLoading(false);
        }, (err) => {
            clearTimeout(safetyTimer);
            console.error('Lỗi tải dữ liệu bảng xếp hạng:', err);
            setLoading(false);
        });

        return () => {
            clearTimeout(safetyTimer);
            unsub();
        };
    }, [publicStatsPath]);

    // Trạng thái modal khôi phục Streak thủ công (Chỉ dành cho Admin)
    const [showStreakRestoreModal, setShowStreakRestoreModal] = useState(false);
    const [targetStreakUser, setTargetStreakUser] = useState(null); // { id, displayName, streak }
    const [customStreakInput, setCustomStreakInput] = useState('');
    const [isRestoringStreak, setIsRestoringStreak] = useState(false);

    // Tính toán chuỗi ngày streak trung thực của người dùng hiện tại
    const streak = useMemo(() => {
        if (!userId) return 0;
        const myData = (leaderboardData || []).find(u => u.id === userId);
        const savedStreak = profile?.streak ?? myData?.streak ?? 0;
        const savedLastStudyDate = profile?.lastStudyDate ?? myData?.lastStudyDate ?? null;
        return calculateAccurateStreak({
            dailyActivityLogs,
            allCards,
            savedStreak,
            savedLastStudyDate,
            userId
        });
    }, [dailyActivityLogs, allCards, leaderboardData, userId, profile]);

    const latestStudyDate = useMemo(() => {
        if (!userId) return null;
        const myData = (leaderboardData || []).find(u => u.id === userId);
        const fromLogs = getLatestActiveStudyDate({ dailyActivityLogs, allCards, userId });
        return fromLogs || (streak > 0 ? (profile?.lastStudyDate || myData?.lastStudyDate || null) : null);
    }, [dailyActivityLogs, allCards, leaderboardData, userId, profile, streak]);

    // Xử lý khôi phục / đặt lại streak (Chỉ Admin mới có quyền thực hiện, hỗ trợ reset về 0)
    const handleRestoreStreak = async (targetStreakNum) => {
        if (!isCurrentUserAdmin) {
            showToast('Chỉ quản trị viên mới có quyền khôi phục hoặc chỉnh sửa Streak.', 'error');
            return;
        }
        const targetId = targetStreakUser?.id || userId;
        if (!targetId) return;

        const streakVal = parseInt(targetStreakNum, 10);
        if (isNaN(streakVal) || streakVal < 0 || streakVal > 3650) {
            showToast('Vui lòng nhập số ngày streak hợp lệ (từ 0 đến 3650 ngày).', 'warning');
            return;
        }

        setIsRestoringStreak(true);
        try {
            await restoreUserStreak({
                userId: targetId,
                currentUserId: userId,
                targetStreak: streakVal,
                db,
                appId,
                publicStatsPath
            });
            showToast(
                streakVal === 0
                    ? `Đã đặt lại chuỗi streak về 0 ngày cho ${targetStreakUser?.displayName || 'tài khoản'}!`
                    : `Đã cập nhật chuỗi streak ${streakVal} ngày cho ${targetStreakUser?.displayName || 'tài khoản'} thành công! 🔥`,
                'success'
            );
            setShowStreakRestoreModal(false);
            setTargetStreakUser(null);
        } catch (err) {
            showToast('Lỗi khi khôi phục streak: ' + err.message, 'error');
        } finally {
            setIsRestoringStreak(false);
        }
    };

    // Tách biệt hoàn toàn thẻ Tiếng Nhật vs Tiếng Anh cho Bảng xếp hạng
    const langCardSplit = useMemo(() => splitCardsByLanguage(allCards), [allCards]);
    const enGrammarStats = useMemo(() => computeEnglishGrammarStats(enGrammarSrsMap), [enGrammarSrsMap]);

    const myEnActivity = useMemo(() => {
        const myData = (leaderboardData || []).find(u => u.id === userId);
        return computeEnglishActivityStats({
            dailyActivityLogs,
            enCards: langCardSplit.enCards,
            enGrammarSrsMap,
            savedEnStreak: myData?.enStreak || 0,
            savedEnLastStudyDate: myData?.enLastStudyDate || null,
        });
    }, [dailyActivityLogs, langCardSplit.enCards, enGrammarSrsMap, leaderboardData, userId]);

    // Từ vựng đã thuộc (Mastered Vocab - tách riêng theo ngôn ngữ)
    const vocabMastery = useMemo(() => ({
        mastered: langCardSplit.jaMastered,
        jaTotal: langCardSplit.jaTotalCards,
        enTotal: langCardSplit.enTotalCards,
        enMastered: langCardSplit.enMastered,
    }), [langCardSplit]);

    // Hàm tính điểm XP chuẩn theo ngôn ngữ đang chọn
    const computeScore = useCallback((user) => {
        if (!user) return 0;
        if (isEnglishMode) {
            return Math.max(0, Math.floor(Number(user.enXp || 0)));
        }
        if (user.jaXp !== undefined && Number(user.jaXp) >= 0) {
            return Math.floor(Number(user.jaXp));
        }
        const score = Number(user.score || 0);
        const xp = Number(user.xp || 0);
        const totalXp = Number(user.totalXp || 0);
        return Math.max(score, xp, totalXp);
    }, [isEnglishMode]);

    // Điểm XP của người dùng hiện tại theo ngôn ngữ đang chọn
    const myScore = useMemo(() => {
        const me = leaderboardData.find(u => u.id === userId);
        if (isEnglishMode) {
            return Math.max(0, Math.floor(Number(me?.enXp || 0)), myEnActivity.enXpGainedLast7Days);
        }
        if (me && me.jaXp !== undefined && Number(me.jaXp) >= 0) {
            return Math.floor(Number(me.jaXp));
        }
        if (profile && (profile.xp !== undefined || profile.totalXp !== undefined)) {
            return Math.max(0, Math.floor(Number(profile.xp ?? profile.totalXp ?? 0)));
        }
        return computeScore(me);
    }, [leaderboardData, userId, profile, computeScore, isEnglishMode, myEnActivity.enXpGainedLast7Days]);

    // Thông tin cấp độ Level & XP progress
    const xpDetails = useMemo(() => {
        return getLevelFromXp(myScore);
    }, [myScore]);

    // Thống kê hoạt động tuần này của người dùng hiện tại (7 ngày qua)
    const myWeeklyStats = useMemo(() => {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        const cutoffStr = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;

        const last7DaysLogs = (dailyActivityLogs || []).filter(log => {
            if (!log || !log.id) return false;
            return String(log.id) >= cutoffStr;
        });

        const addedLast7Days = last7DaysLogs.reduce((s, l) => s + (l.newWordsAdded || 0), 0);
        const kanjiLast7Days = last7DaysLogs.reduce((s, l) => s + (l.newKanjiAdded || 0), 0);
        const reviewsLast7Days = last7DaysLogs.reduce((s, l) => s + (l.reviewsDone || 0) + (l.grammarReviewsDone || 0) + (l.cardsReviewed || 0), 0);
        const xpGainedLast7Days = last7DaysLogs.reduce((s, l) => s + (l.xpGained || 0), 0);
        const activeDaysLast7Days = last7DaysLogs.filter(l => 
            (l.newWordsAdded || 0) > 0 || 
            (l.newKanjiAdded || 0) > 0 || 
            (l.reviewsDone || 0) > 0 || 
            (l.grammarReviewsDone || 0) > 0 || 
            (l.cardsReviewed || 0) > 0 || 
            (l.xpGained || 0) > 0
        ).length;

        // Điểm tuần = max(tổng XP tích lũy 7 ngày qua, công thức ôn tập/chuyên cần), giới hạn tối đa 21,000 XP/tuần
        const formulaScore = (reviewsLast7Days * 4) + (addedLast7Days * 3) + (kanjiLast7Days * 5) + (activeDaysLast7Days * 15);
        const weeklyXp = Math.min(21000, Math.max(xpGainedLast7Days, formulaScore, reviewsLast7Days * 4));

        return {
            addedLast7Days,
            kanjiLast7Days,
            reviewsLast7Days,
            xpGainedLast7Days,
            activeDaysLast7Days,
            weeklyXp
        };
    }, [dailyActivityLogs]);

    // Tự động đồng bộ số liệu người dùng hiện tại vào Firestore publicStats (có kiểm tra chống lặp vòng vô tận)
    const lastSyncedPayloadRef = React.useRef('');

    useEffect(() => {
        if (!userId || !publicStatsPath || !db) return;
        const statsRef = doc(db, publicStatsPath, userId);
        // KHÔNG ghi đè xp/score/totalXp từ client cache ở StatsScreen — chỉ đồng bộ metadata/thống kê học tập
        // (xp/score/totalXp chỉ được ghi qua giao dịch bảo mật commitValidatedXpTransaction trong xpService.js)
        const payload = {
            displayName: profile?.displayName || t('leaderboard.learner', 'Học viên'),
            avatar: profile?.avatar || 'default',
            photoURL: profile?.photoURL || '',
            level: getLevelFromXp(Math.max(Number(profile?.xp || 0), Number(profile?.totalXp || 0))).level,
            title: getLevelTitle(getLevelFromXp(Math.max(Number(profile?.xp || 0), Number(profile?.totalXp || 0))).level, t),
            totalCards: vocabMastery.jaTotal || 0,
            mastered: vocabMastery.mastered || 0,
            kanjiTotal: kanjiSrsStats.total || 0,
            kanjiMastered: kanjiSrsStats.mastered || 0,
            streak: streak || 0,
            lastStudyDate: latestStudyDate || null,
            addedLast7Days: myWeeklyStats.addedLast7Days || 0,
            kanjiAddedLast7Days: myWeeklyStats.kanjiLast7Days || 0,
            reviewsLast7Days: myWeeklyStats.reviewsLast7Days || 0,
            activeDaysLast7Days: myWeeklyStats.activeDaysLast7Days || 0,
            weeklyScore: myWeeklyStats.weeklyXp || 0,
            // Tách riêng số liệu Tiếng Anh (TOEIC & IELTS)
            enTotalCards: vocabMastery.enTotal || 0,
            enMastered: vocabMastery.enMastered || 0,
            enGrammarTotal: enGrammarStats.total || 0,
            enGrammarMastered: enGrammarStats.mastered || 0,
            enWeeklyScore: myEnActivity.enWeeklyScore || 0,
            enStreak: myEnActivity.enStreak || 0,
            enLastStudyDate: myEnActivity.enLastStudyDate || null
        };

        const serialized = JSON.stringify(payload);
        if (lastSyncedPayloadRef.current === serialized) {
            return;
        }
        lastSyncedPayloadRef.current = serialized;

        setDoc(statsRef, {
            ...payload,
            updatedAt: Date.now()
        }, { merge: true }).catch(e => console.warn('Lỗi đồng bộ public stats:', e));
    }, [
        userId, publicStatsPath, profile?.displayName, profile?.avatar, profile?.photoURL,
        profile?.xp, profile?.totalXp, vocabMastery.jaTotal, vocabMastery.mastered,
        vocabMastery.enTotal, vocabMastery.enMastered, enGrammarStats.total, enGrammarStats.mastered,
        kanjiSrsStats.total, kanjiSrsStats.mastered, streak, latestStudyDate,
        myWeeklyStats.addedLast7Days, myWeeklyStats.kanjiLast7Days, myWeeklyStats.reviewsLast7Days,
        myWeeklyStats.activeDaysLast7Days, myWeeklyStats.weeklyXp,
        myEnActivity.enWeeklyScore, myEnActivity.enStreak, myEnActivity.enLastStudyDate, t
    ]);

    // ==================== TỔNG HỢP DANH SÁCH BẢNG XẾP HẠNG (TÁCH RIÊNG TIẾNG NHẬT & TIẾNG ANH) ====================
    // Helper chuẩn hoá một participant theo ngôn ngữ đang chọn
    const mapParticipant = useCallback((u, isWeeklyMode) => {
        const isMe = u.id === userId;
        if (isEnglishMode) {
            const enXpVal = isMe ? myScore : computeScore(u);
            const enLvl = getLevelFromXp(enXpVal).level;
            const enWeekly = isMe ? myEnActivity.enWeeklyScore : (Number(u.enWeeklyScore) || 0);
            const enCardsVal = isMe ? vocabMastery.enTotal : (Number(u.enTotalCards) || 0);
            const enMasteredVal = isMe ? vocabMastery.enMastered : (Number(u.enMastered) || 0);
            const enGramTotalVal = isMe ? enGrammarStats.total : (Number(u.enGrammarTotal) || 0);
            const enGramMasteredVal = isMe ? enGrammarStats.mastered : (Number(u.enGrammarMastered) || 0);
            const enStreakVal = isMe ? myEnActivity.enStreak : getEffectivePublicEnglishStreak(u);

            return {
                ...u,
                id: u.id,
                displayName: isMe ? (profile?.displayName || t('leaderboard.you', 'Bạn')) : (u.displayName || t('leaderboard.learner', 'Học viên')),
                avatar: isMe ? (profile?.avatar || 'default') : (u.avatar || 'default'),
                level: enLvl,
                title: getLevelTitle(enLvl, t),
                totalCards: enCardsVal,
                mastered: enMasteredVal,
                kanjiTotal: 0,
                kanjiMastered: 0,
                grammarTotal: enGramTotalVal,
                grammarMastered: enGramMasteredVal,
                streak: enStreakVal,
                rawStoredStreak: Number(u.enStreak) || 0,
                weeklyScore: Math.max(0, enWeekly),
                computedScore: enXpVal,
                _hasLangActivity: isMe || enXpVal > 0 || enWeekly > 0 || enCardsVal > 0 || enGramTotalVal > 0 || enStreakVal > 0,
                ...(isMe ? { lastActive: Date.now(), updatedAt: Date.now(), lastUpdated: Date.now() } : {})
            };
        }

        // Japanese mode (preserved cleanly)
        const computedScore = computeScore(u);
        const addedLast7Days = isMe ? myWeeklyStats.addedLast7Days : (Number(u.addedLast7Days) || 0);
        const kanjiLast7Days = isMe ? myWeeklyStats.kanjiLast7Days : (Number(u.kanjiAddedLast7Days) || 0);
        const reviewsLast7Days = isMe ? myWeeklyStats.reviewsLast7Days : (Number(u.reviewsLast7Days) || 0);
        const activeDaysLast7Days = isMe ? myWeeklyStats.activeDaysLast7Days : (Number(u.activeDaysLast7Days) || 0);

        let weeklyScore = Number(u.weeklyScore || 0);
        if (isMe) {
            weeklyScore = myWeeklyStats.weeklyXp;
        } else if (isWeeklyMode && weeklyScore === 0 && (reviewsLast7Days > 0 || addedLast7Days > 0 || kanjiLast7Days > 0)) {
            weeklyScore = (reviewsLast7Days * 4) + (addedLast7Days * 3) + (kanjiLast7Days * 5) + (activeDaysLast7Days * 15);
        }

        return {
            ...u,
            id: u.id,
            displayName: isMe ? (profile?.displayName || t('leaderboard.you', 'Bạn')) : (u.displayName || t('leaderboard.learner', 'Học viên')),
            avatar: isMe ? (profile?.avatar || 'default') : (u.avatar || 'default'),
            level: isMe ? xpDetails.level : (u.level || 1),
            title: isMe ? getLevelTitle(xpDetails.level, t) : (u.title || getLevelTitle(u.level || 1, t)),
            totalCards: isMe ? vocabMastery.jaTotal : (Number(u.totalCards) || 0),
            mastered: isMe ? vocabMastery.mastered : (Number(u.mastered) || 0),
            kanjiTotal: isMe ? kanjiSrsStats.total : (Number(u.kanjiTotal) || 0),
            kanjiMastered: isMe ? kanjiSrsStats.mastered : (Number(u.kanjiMastered) || 0),
            grammarTotal: 0,
            grammarMastered: 0,
            streak: isMe ? streak : getEffectivePublicStreak(u),
            rawStoredStreak: Number(u.streak) || 0,
            addedLast7Days,
            kanjiLast7Days,
            reviewsLast7Days,
            activeDaysLast7Days,
            weeklyScore: Math.max(0, weeklyScore),
            computedScore: isMe ? myScore : computedScore,
            _hasLangActivity: true,
            ...(isMe ? { lastActive: Date.now(), updatedAt: Date.now(), lastUpdated: Date.now() } : {})
        };
    }, [
        userId, isEnglishMode, myScore, computeScore, myEnActivity, vocabMastery,
        enGrammarStats, profile, t, myWeeklyStats, xpDetails.level, kanjiSrsStats, streak
    ]);

    const buildSortedParticipants = useCallback((isWeeklyMode) => {
        let list = leaderboardData.map(u => mapParticipant(u, isWeeklyMode));

        if (userId && !list.some(u => u.id === userId)) {
            list.push(mapParticipant({ id: userId }, isWeeklyMode));
        }

        // Trong chế độ Tiếng Anh: chỉ hiện học viên có dữ liệu học Tiếng Anh (không lẫn học viên chỉ học Tiếng Nhật)
        if (isEnglishMode) {
            list = list.filter(u => u._hasLangActivity);
        }

        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            list = list.filter(u => (u.displayName || '').toLowerCase().includes(term));
        }

        list.sort((a, b) => {
            if (sortBy === 'vocab') return (b.totalCards || 0) - (a.totalCards || 0);
            if (sortBy === 'kanji') return (b.kanjiTotal || 0) - (a.kanjiTotal || 0);
            if (sortBy === 'grammar') return (b.grammarTotal || 0) - (a.grammarTotal || 0);
            if (sortBy === 'mastered') {
                const totalMasteredA = (a.mastered || 0) + (isEnglishMode ? (a.grammarMastered || 0) : (a.kanjiMastered || 0));
                const totalMasteredB = (b.mastered || 0) + (isEnglishMode ? (b.grammarMastered || 0) : (b.kanjiMastered || 0));
                return totalMasteredB - totalMasteredA;
            }
            if (sortBy === 'streak') return (b.streak || 0) - (a.streak || 0);
            if (isWeeklyMode && b.weeklyScore !== a.weeklyScore) {
                return (b.weeklyScore || 0) - (a.weeklyScore || 0);
            }
            return (b.computedScore || 0) - (a.computedScore || 0);
        });

        return list;
    }, [leaderboardData, mapParticipant, userId, isEnglishMode, searchTerm, sortBy]);

    // 1. Danh sách người dùng Bảng xếp hạng tuần
    const weeklyParticipants = useMemo(() => buildSortedParticipants(true), [buildSortedParticipants]);

    // 2. Danh sách người dùng Bảng Vàng Cao Thủ (All-Time)
    const allTimeParticipants = useMemo(() => buildSortedParticipants(false), [buildSortedParticipants]);

    // Danh sách người dùng hiển thị theo tab đang chọn
    const activeParticipants = useMemo(() => {
        return activeLeaderboardTab === 'weekly' ? weeklyParticipants : allTimeParticipants;
    }, [activeLeaderboardTab, weeklyParticipants, allTimeParticipants]);

    // Top 3 Podium
    const podiumList = useMemo(() => {
        return activeParticipants.slice(0, 3);
    }, [activeParticipants]);

    // Vị trí thứ hạng của người dùng hiện tại
    const myRankInfo = useMemo(() => {
        const index = activeParticipants.findIndex(u => u.id === userId);
        return {
            rank: index !== -1 ? index + 1 : activeParticipants.length + 1,
            user: activeParticipants[index] || null
        };
    }, [activeParticipants, userId]);

    // Toggle xem chi tiết người dùng
    const handleToggleExpandUser = (targetUserId) => {
        setExpandedUser(prev => prev === targetUserId ? null : targetUserId);
    };

    if (loading) {
        return <LoadingIndicator text={t('leaderboard.loading', 'Đang tải bảng xếp hạng...')} />;
    }

    return (
        <div className="space-y-3.5 sm:space-y-5 w-full max-w-4xl mx-auto px-1 sm:px-4 pb-2 animate-fade-in overflow-x-clip">
            {/* ==================== 2 LEADERBOARD TABS SWITCHER (Duolingo 3D) ==================== */}
            <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border-2 border-b-4 border-slate-200 dark:border-slate-800 max-w-md mx-auto shadow-xs w-full">
                <button
                    type="button"
                    onClick={() => { setActiveLeaderboardTab('weekly'); setDisplayCount(20); }}
                    className={`py-2 sm:py-2.5 px-2.5 sm:px-4 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer min-w-0 select-none ${
                        activeLeaderboardTab === 'weekly'
                            ? 'bg-amber-500 text-white border-b-4 border-amber-700 active:translate-y-0.5 active:border-b-0 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <Trophy className={`w-4 h-4 shrink-0 ${activeLeaderboardTab === 'weekly' ? 'text-white fill-white' : 'text-amber-500 fill-amber-400/30'}`} />
                    <span className="sm:hidden whitespace-nowrap">{t('leaderboard.weeklyRaceTabShort', 'Top Tuần')}</span>
                    <span className="hidden sm:inline truncate">{t('leaderboard.weeklyRaceTab', 'Đua Top Tuần này')}</span>
                </button>

                <button
                    type="button"
                    onClick={() => { setActiveLeaderboardTab('allTime'); setDisplayCount(20); }}
                    className={`py-2 sm:py-2.5 px-2.5 sm:px-4 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wide transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer min-w-0 select-none ${
                        activeLeaderboardTab === 'allTime'
                            ? 'bg-sky-500 text-white border-b-4 border-sky-700 active:translate-y-0.5 active:border-b-0 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    <Crown className={`w-4 h-4 shrink-0 ${activeLeaderboardTab === 'allTime' ? 'text-white fill-white' : 'text-sky-500 fill-sky-400/30'}`} />
                    <span className="sm:hidden whitespace-nowrap">{t('leaderboard.allTimeTabShort', 'Bảng Vàng')}</span>
                    <span className="hidden sm:inline truncate">{t('leaderboard.allTimeTab', 'Bảng Vàng Cao Thủ')}</span>
                </button>
            </div>

            {/* ==================== COMPACT BANNER / COUNTDOWN INFO ==================== */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border-2 border-b-4 border-slate-200/90 dark:border-slate-800 shadow-xs p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
                <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-base min-w-0">
                            {activeLeaderboardTab === 'weekly' ? (
                                <>
                                    <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 fill-amber-400 shrink-0" />
                                    <span className="truncate">
                                        {isEnglishMode
                                            ? 'Bảng Xếp Hạng Tiếng Anh — Tuần Này'
                                            : t('leaderboard.weeklyRaceTitle', 'Bảng Xếp Hạng Tuần Này')}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 fill-amber-400 shrink-0" />
                                    <span className="truncate">
                                        {isEnglishMode
                                            ? 'Bảng Vàng Cao Thủ Tiếng Anh (TOEIC & IELTS)'
                                            : t('leaderboard.allTimeTitle', 'Bảng Vàng Cao Thủ')}
                                    </span>
                                </>
                            )}
                        </h3>
                        {activeLeaderboardTab === 'weekly' && timeLeft && (
                            <div className="sm:hidden inline-flex items-center gap-1 px-2 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200/80 dark:border-rose-900/50 font-mono text-[10px] font-black shrink-0 tabular-nums">
                                <Flame className="w-3 h-3 fill-rose-500 text-rose-500 animate-pulse shrink-0" />
                                <span>{timeLeft}</span>
                            </div>
                        )}
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug sm:leading-relaxed">
                        {isEnglishMode
                            ? (activeLeaderboardTab === 'weekly'
                                ? 'Chỉ tính riêng tiến độ học Tiếng Anh (Từ vựng, Ngữ pháp SRS, Dictation, Reading, Writing & Speaking) trong 7 ngày qua.'
                                : 'Vinh danh học viên Tiếng Anh (TOEIC & IELTS) có điểm XP, từ vựng & ngữ pháp xuất sắc nhất — tách biệt hoàn toàn với Tiếng Nhật.')
                            : (activeLeaderboardTab === 'weekly'
                                ? t('leaderboard.weeklyRaceSub', 'Xếp hạng học viên theo tiến độ học và điểm XP tích lũy trong 7 ngày qua.')
                                : t('leaderboard.allTimeSub', 'Vinh danh học viên có tổng điểm XP, từ vựng & chữ Hán xuất sắc nhất.'))}
                    </p>
                </div>

                {activeLeaderboardTab === 'weekly' && timeLeft && (
                    <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-200/70 dark:border-rose-900/40 font-mono text-xs font-black w-fit shrink-0 tabular-nums">
                        <Flame className="w-4 h-4 fill-rose-500 text-rose-500 animate-pulse shrink-0" />
                        <span>{t('leaderboard.resetsIn', 'Tổng kết sau: {time}').replace('{time}', timeLeft)}</span>
                    </div>
                )}
            </div>

            {/* ==================== TOP 3 PODIUM DISPLAY (Mobile-First 3D Tiers) ==================== */}
            {!searchTerm.trim() && podiumList.length > 0 && (
                <div className="w-full max-w-2xl mx-auto pt-4 sm:pt-6 pb-0.5">
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end w-full">
                        {[
                            { idx: 1, rank: 2 },
                            { idx: 0, rank: 1 },
                            { idx: 2, rank: 3 },
                        ].map(({ idx: podiumIdx, rank }) => {
                            const entry = podiumList[podiumIdx];
                            if (!entry) return <div key={rank} className="w-full" />;
                            const isEntryMe = entry.id === userId;
                            const isEntryPremium = isUserPremiumActive(isEntryMe ? profile : entry);
                            const entryXp = activeLeaderboardTab === 'weekly' ? (entry.weeklyScore || 0) : (entry.computedScore || 0);
                            const podiumMetric = sortBy === 'vocab'
                                ? `${formatScore(entry.totalCards || 0)} từ`
                                : sortBy === 'kanji'
                                    ? `${formatScore(entry.kanjiTotal || 0)} kanji`
                                    : sortBy === 'grammar'
                                        ? `${formatScore(entry.grammarTotal || 0)} bài`
                                        : sortBy === 'mastered'
                                            ? `${formatScore((entry.mastered || 0) + (isEnglishMode ? (entry.grammarMastered || 0) : (entry.kanjiMastered || 0)))} thuộc`
                                            : sortBy === 'streak'
                                                ? `${formatScore(entry.streak || 0)} ngày`
                                                : `${formatScore(entryXp)} XP`;
                            const isFirst = rank === 1;
                            const isSecond = rank === 2;

                            return (
                                <div
                                    key={entry.id || rank}
                                    onClick={() => handleToggleExpandUser(entry.id)}
                                    className={`flex flex-col items-center group cursor-pointer w-full min-w-0 select-none ${isFirst ? 'z-10' : ''}`}
                                >
                                    {/* Avatar + Rank Badge */}
                                    <div className={`relative ${isFirst ? 'mb-2 sm:mb-2.5' : 'mb-1.5 sm:mb-2'}`}>
                                        {isFirst && (
                                            <div className="absolute -top-4 sm:-top-5 left-1/2 -translate-x-1/2 text-amber-500 animate-bounce pointer-events-none">
                                                <Crown className="w-5 h-5 sm:w-7 sm:h-7 fill-amber-400 text-amber-500 drop-shadow-sm" />
                                            </div>
                                        )}
                                        <div className={`rounded-full overflow-hidden bg-white dark:bg-slate-800 shadow-md group-hover:scale-105 transition-transform ${
                                            isFirst
                                                ? 'w-14 h-14 sm:w-20 sm:h-20 border-[3px] sm:border-4 border-amber-400 ring-4 ring-amber-400/20'
                                                : isSecond
                                                    ? 'w-12 h-12 sm:w-16 sm:h-16 border-[2.5px] sm:border-4 border-slate-300 dark:border-slate-500'
                                                    : 'w-12 h-12 sm:w-16 sm:h-16 border-[2.5px] sm:border-4 border-amber-600/90'
                                        }`}>
                                            <div className={`w-full h-full flex items-center justify-center font-black ${
                                                isFirst ? 'text-lg sm:text-2xl bg-amber-50 dark:bg-amber-950/30'
                                                    : isSecond ? 'text-base sm:text-xl bg-slate-100 dark:bg-slate-800'
                                                        : 'text-base sm:text-xl bg-amber-50/70 dark:bg-amber-950/20'
                                            }`}>
                                                {getAvatarDisplayNode(entry.avatar, entry.displayName, isEntryMe)}
                                            </div>
                                        </div>
                                        <div className={`absolute -top-1 -right-1 rounded-full flex items-center justify-center font-black border-2 border-white dark:border-slate-900 shadow-xs ${
                                            isFirst
                                                ? 'w-5 h-5 sm:w-7 sm:h-7 bg-amber-400 text-amber-950 text-[10px] sm:text-sm'
                                                : isSecond
                                                    ? 'w-4.5 h-4.5 sm:w-6 sm:h-6 bg-slate-300 text-slate-800 text-[10px] sm:text-xs'
                                                    : 'w-4.5 h-4.5 sm:w-6 sm:h-6 bg-amber-600 text-white text-[10px] sm:text-xs'
                                        }`}>
                                            {rank}
                                        </div>
                                        {isEntryPremium && (
                                            <div
                                                className="absolute -bottom-0.5 -left-0.5 w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 rounded-full bg-amber-500 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-xs"
                                                title="PREMIUM"
                                            >
                                                <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white text-white" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Podium Pedestal Card (Name gets full width — never squished by badge!) */}
                                    <div className={`w-full min-w-0 text-center rounded-2xl transition-all active:translate-y-0.5 ${
                                        isFirst
                                            ? 'bg-gradient-to-b from-amber-50 via-white to-amber-50/40 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-600/60 border-b-4 border-b-amber-500 dark:border-b-amber-600 px-2 pt-2.5 pb-3 sm:p-4 shadow-sm'
                                            : isSecond
                                                ? 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-800 px-1.5 py-2 sm:p-3.5 shadow-2xs'
                                                : 'bg-white dark:bg-slate-900 border-2 border-amber-200/80 dark:border-slate-700 border-b-4 border-b-amber-400/80 dark:border-b-amber-700/70 px-1.5 py-2 sm:p-3.5 shadow-2xs'
                                    }`}>
                                        <p className={`truncate w-full leading-tight ${
                                            isFirst
                                                ? 'font-black text-xs sm:text-base text-amber-900 dark:text-amber-200'
                                                : 'font-extrabold text-[11px] sm:text-sm text-slate-800 dark:text-slate-100'
                                        }`}>
                                            {entry.displayName || t('leaderboard.learner', 'Học viên')}
                                        </p>

                                        {isEntryPremium && (
                                            <div className="mt-1 flex justify-center">
                                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[8.5px] sm:text-[9px] font-black text-amber-700 dark:text-amber-300 leading-none">
                                                    <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-500 shrink-0" />
                                                    <span>PRO</span>
                                                </span>
                                            </div>
                                        )}

                                        <div className={`mt-1.5 sm:mt-2 inline-flex items-center justify-center gap-0.5 sm:gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full font-black font-mono tabular-nums max-w-full ${
                                            isFirst
                                                ? 'bg-amber-400/20 text-amber-800 dark:text-amber-200 text-[11px] sm:text-sm'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] sm:text-xs'
                                        }`}>
                                            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                                            <span className="truncate">{podiumMetric}</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ==================== MAIN LEADERBOARD LIST TABLE ==================== */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border-2 border-b-4 border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
                {/* Search and Sort Toolbar */}
                <div className="p-3 sm:p-4 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5 sm:space-y-3">
                    {/* Search Box */}
                    <div className="relative w-full">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-slate-400" />
                        </span>
                        <input
                            type="text"
                            placeholder={t('leaderboard.searchLearnerPlaceholder', 'Tìm kiếm người học...')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="block w-full pl-9 pr-4 py-2 sm:py-2.5 border-2 border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 placeholder-slate-400 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-500 transition-colors"
                        />
                    </div>

                    {/* Sort Options: Clean 5-column mobile grid (zero right-edge cutoff) -> inline row on sm+ */}
                    <div className="grid grid-cols-5 gap-1.5 sm:flex sm:items-center sm:flex-wrap sm:gap-2">
                        <span className="hidden md:inline text-[11px] font-extrabold text-slate-400 dark:text-slate-500 whitespace-nowrap mr-0.5">{t('leaderboard.sortBy', 'Sắp xếp:')}</span>
                        {(isEnglishMode
                            ? [
                                { id: 'score', shortLabel: 'XP', label: 'XP Anh', icon: Star },
                                { id: 'vocab', shortLabel: 'Từ vựng', label: 'Từ vựng', icon: BookOpen },
                                { id: 'grammar', shortLabel: 'Ngữ pháp', label: 'Ngữ pháp', icon: Layers },
                                { id: 'mastered', shortLabel: 'Thuộc', label: 'Đã thuộc', icon: CheckCircle2 },
                                { id: 'streak', shortLabel: 'Streak', label: 'Streak', icon: Flame },
                            ]
                            : [
                                { id: 'score', shortLabel: 'XP', label: t('leaderboard.sortScore', 'Điểm XP'), icon: Star },
                                { id: 'vocab', shortLabel: 'Từ vựng', label: t('leaderboard.sortVocab', 'Từ vựng'), icon: BookOpen },
                                { id: 'kanji', shortLabel: 'Kanji', label: 'Kanji', icon: Languages },
                                { id: 'mastered', shortLabel: 'Thuộc', label: t('leaderboard.sortMastered', 'Đã thuộc'), icon: CheckCircle2 },
                                { id: 'streak', shortLabel: 'Streak', label: 'Streak', icon: Flame },
                            ]
                        ).map(opt => {
                            const Icon = opt.icon;
                            const isActive = sortBy === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => { setSortBy(opt.id); setDisplayCount(20); }}
                                    className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer whitespace-nowrap select-none min-w-0 ${
                                        isActive
                                            ? 'bg-emerald-500 text-white border-2 border-emerald-600 border-b-4 border-b-emerald-700 active:translate-y-0.5 active:border-b-2 shadow-xs'
                                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-900 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 active:translate-y-0.5 active:border-b-2'
                                    }`}
                                >
                                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                                    <span className="sm:hidden leading-tight truncate max-w-full">{opt.shortLabel}</span>
                                    <span className="hidden sm:inline">{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Unified User Rows */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {activeParticipants.length > 0 ? (
                        activeParticipants.slice(0, displayCount).map((user, idx) => {
                            const rank = idx + 1;
                            const isMe = user.id === userId;
                            const isExpanded = expandedUser === user.id;
                            const isPremium = isMe ? isUserPremiumActive(profile) : isUserPremiumActive(user);

                            const rankBadge = rank === 1 ? (
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-100 dark:bg-amber-900/40 border border-amber-300/80 dark:border-amber-700/60 flex items-center justify-center">
                                    <Crown className="w-4 h-4 text-amber-500 fill-amber-400" />
                                </div>
                            ) : rank === 2 ? (
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300/80 dark:border-slate-700 flex items-center justify-center">
                                    <Medal className="w-4 h-4 text-slate-500 dark:text-slate-300" />
                                </div>
                            ) : rank === 3 ? (
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/50 flex items-center justify-center">
                                    <Medal className="w-4 h-4 text-amber-600" />
                                </div>
                            ) : (
                                <span className="text-xs font-black text-slate-400 dark:text-slate-500 w-7 sm:w-8 text-center font-mono tabular-nums">#{rank}</span>
                            );

                            const scoreValue = activeLeaderboardTab === 'weekly'
                                ? (user.weeklyScore || 0)
                                : (user.computedScore || 0);

                            // Display the metric matching the active sort pill cleanly
                            const primaryMetric = sortBy === 'vocab'
                                ? { value: formatScore(user.totalCards || 0), unit: 'từ' }
                                : sortBy === 'kanji'
                                    ? { value: formatScore(user.kanjiTotal || 0), unit: 'kanji' }
                                    : sortBy === 'grammar'
                                        ? { value: formatScore(user.grammarTotal || 0), unit: 'bài' }
                                        : sortBy === 'mastered'
                                            ? { value: formatScore((user.mastered || 0) + (isEnglishMode ? (user.grammarMastered || 0) : (user.kanjiMastered || 0))), unit: 'thuộc' }
                                            : sortBy === 'streak'
                                                ? { value: formatScore(user.streak || 0), unit: 'ngày' }
                                                : { value: formatScore(scoreValue), unit: 'XP' };

                            return (
                                <div
                                    key={user.id || idx}
                                    className={`transition-colors duration-200 ${
                                        isMe
                                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 ring-2 ring-emerald-400/80 dark:ring-emerald-500/70 ring-inset'
                                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                                    }`}
                                >
                                    {/* Main Row */}
                                    <div
                                        onClick={() => handleToggleExpandUser(user.id)}
                                        className="flex items-center gap-2.5 sm:gap-3.5 px-3 py-2.5 sm:px-4 sm:py-3.5 cursor-pointer"
                                    >
                                        <div className="shrink-0 flex justify-center">{rankBadge}</div>

                                        <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 border-2 bg-slate-100 dark:bg-slate-800 text-sm sm:text-base font-black ${
                                            isMe ? 'border-emerald-400 dark:border-emerald-500' : 'border-slate-200 dark:border-slate-700'
                                        }`}>
                                            {getAvatarDisplayNode(user.avatar, user.displayName || 'U', isMe)}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            {/* Row Line 1: Full readable name + compact PRO/PREMIUM badge */}
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <p className={`text-[13px] sm:text-base font-extrabold truncate ${isMe ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                    {user.displayName || t('leaderboard.learner', 'Học viên')}
                                                </p>
                                                {isPremium && (
                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[9px] sm:text-[10px] font-black text-amber-700 dark:text-amber-300 shrink-0 leading-none">
                                                        <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-500 shrink-0" />
                                                        <span className="sm:hidden">PRO</span>
                                                        <span className="hidden sm:inline">PREMIUM</span>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Row Line 2: Compact Level + Streak chip */}
                                            {(user.streak > 0 || user.level > 1 || (!isEnglishMode && isCurrentUserAdmin && (isMe || (user.rawStoredStreak || 0) > 0))) && (
                                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                    <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500">
                                                        LV.{user.level || 1}
                                                    </span>
                                                    {user.streak > 0 && (
                                                        <span
                                                            onClick={(e) => {
                                                                if (!isEnglishMode && isCurrentUserAdmin) {
                                                                    e.stopPropagation();
                                                                    setTargetStreakUser(user);
                                                                    setCustomStreakInput(String(user.streak || 30));
                                                                    setShowStreakRestoreModal(true);
                                                                }
                                                            }}
                                                            title={!isEnglishMode && isCurrentUserAdmin ? (isMe ? "Admin: Nhấn để chỉnh sửa chuỗi Streak của bạn" : `Admin: Chỉnh sửa chuỗi Streak cho ${user.displayName || 'học viên'}`) : undefined}
                                                            className={`inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-600 dark:text-amber-400 shrink-0 ${
                                                                !isEnglishMode && isCurrentUserAdmin ? 'cursor-pointer hover:scale-105 active:scale-95 transition-transform bg-amber-500/12 hover:bg-amber-500/20 px-1.5 py-0.5 rounded-md border border-amber-500/30 leading-none' : ''
                                                            }`}
                                                        >
                                                            <Flame className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                                                            <span className="tabular-nums">{user.streak}</span>
                                                            {!isEnglishMode && isCurrentUserAdmin && <span className="text-[9px] text-amber-700 dark:text-amber-300 font-bold underline ml-0.5">Sửa</span>}
                                                        </span>
                                                    )}
                                                    {!isEnglishMode && isCurrentUserAdmin && (user.streak === 0 && (isMe || (user.rawStoredStreak || 0) > 0)) && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setTargetStreakUser(user);
                                                                setCustomStreakInput(isMe ? '30' : '0');
                                                                setShowStreakRestoreModal(true);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 transition-all cursor-pointer"
                                                            title={isMe ? "Admin: Nhấn để khôi phục lại chuỗi ngày học nếu bị reset nhầm" : `Admin: DB còn lưu streak cũ (${user.rawStoredStreak} ngày), nhấn để dọn về 0 hoặc chỉnh sửa`}
                                                        >
                                                            <RotateCcw className="w-2.5 h-2.5 text-amber-500" />
                                                            <span>{isMe ? 'Khôi phục' : `Dọn (${user.rawStoredStreak})`}</span>
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Right Metric Pill */}
                                        <div className="text-right shrink-0 pl-1">
                                            <div className="inline-flex items-baseline gap-1 px-2.5 py-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 font-mono tabular-nums">
                                                <span className={`text-xs sm:text-sm font-black ${isMe ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-100'}`}>
                                                    {primaryMetric.value}
                                                </span>
                                                <span className="text-[10px] sm:text-xs text-slate-400 font-bold">{primaryMetric.unit}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expanded User Details */}
                                    {isExpanded && (
                                        <div className="px-3 py-3 sm:px-5 sm:py-4 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 space-y-2.5 animate-fade-in text-xs">
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 font-mono">
                                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                                    <span className="text-slate-400 text-[9.5px] sm:text-[10px] block font-sans font-bold">
                                                        {isEnglishMode ? 'TỪ VỰNG TIẾNG ANH' : t('leaderboard.vocabStudyHeading', 'TỪ VỰNG HỌC TẬP')}
                                                    </span>
                                                    <span className="text-slate-800 dark:text-slate-100 font-black text-sm">
                                                        {t('leaderboard.wordsCount', '{count} từ').replace('{count}', formatScore(user.totalCards || 0))}
                                                    </span>
                                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
                                                        {t('leaderboard.masteredCount', '✓ {count} đã thuộc').replace('{count}', formatScore(user.mastered || 0))}
                                                    </span>
                                                </div>
                                                {isEnglishMode ? (
                                                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                                        <span className="text-slate-400 text-[9.5px] sm:text-[10px] block font-sans font-bold">NGỮ PHÁP ANH (SRS)</span>
                                                        <span className="text-slate-800 dark:text-slate-100 font-black text-sm">
                                                            {formatScore(user.grammarTotal || 0)} chuyên đề
                                                        </span>
                                                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
                                                            ✓ {formatScore(user.grammarMastered || 0)} đã thuộc
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                                        <span className="text-slate-400 text-[9.5px] sm:text-[10px] block font-sans font-bold">{t('leaderboard.kanjiStudyHeading', 'CHỮ HÁN (KANJI)')}</span>
                                                        <span className="text-slate-800 dark:text-slate-100 font-black text-sm">
                                                            {t('leaderboard.kanjiCount', '{count} tự').replace('{count}', formatScore(user.kanjiTotal || 0))}
                                                        </span>
                                                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
                                                            {t('leaderboard.masteredCount', '✓ {count} đã thuộc').replace('{count}', formatScore(user.kanjiMastered || 0))}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                                    <span className="text-slate-400 text-[9.5px] sm:text-[10px] block font-sans font-bold">{t('leaderboard.streakHeading', 'CHUỖI NGÀY')}</span>
                                                    <span className="text-amber-500 font-black text-sm flex items-center gap-1">
                                                        <Flame className="w-3.5 h-3.5 fill-amber-500" /> {t('leaderboard.streakCount', '{count} ngày').replace('{count}', formatScore(user.streak || 0))}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 block mt-0.5 font-sans">
                                                        {formatLastActive(user)}
                                                    </span>
                                                </div>
                                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                                    <span className="text-slate-400 text-[9.5px] sm:text-[10px] block font-sans font-bold">
                                                        {isEnglishMode ? 'XP TIẾNG ANH' : t('leaderboard.totalXpHeading', 'TỔNG ĐIỂM XP')}
                                                    </span>
                                                    <span className="text-amber-500 font-black text-sm flex items-center gap-1">
                                                        <Star className="w-3.5 h-3.5 fill-amber-400" /> {formatScore(user.computedScore || 0)} XP
                                                    </span>
                                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5 font-sans">
                                                        {t('leaderboard.userLevel', 'Cấp độ {level}').replace('{level}', user.level || 1)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div className="p-10 text-center text-slate-400 text-sm">
                            <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                            {t('leaderboard.noLearnerFound', 'Không tìm thấy người học nào phù hợp.')}
                        </div>
                    )}
                </div>

                {/* Show More Button */}
                {activeParticipants.length > displayCount && (
                    <div className="p-3 sm:p-4 text-center border-t border-slate-200 dark:border-slate-800">
                        <button
                            type="button"
                            onClick={() => setDisplayCount(prev => prev + 20)}
                            className="w-full sm:w-auto px-6 py-2.5 text-xs font-black uppercase tracking-wider bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-2 border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-900 active:translate-y-0.5 active:border-b-2 text-slate-700 dark:text-slate-200 rounded-2xl transition-all cursor-pointer select-none"
                        >
                            {t('leaderboard.showMoreLearners', 'Xem thêm ({count} người học)').replace('{count}', activeParticipants.length - displayCount)}
                        </button>
                    </div>
                )}
            </div>

            {/* ==================== STICKY BOTTOM BAR CHO USER (Clears Mobile Bottom Nav!) ==================== */}
            {myRankInfo.rank > displayCount && (
                <div className="fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom,0px))] lg:bottom-3 left-3 right-3 lg:left-48 lg:right-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-emerald-400/70 dark:border-emerald-500/60 border-b-4 border-b-emerald-600 p-3 sm:p-3.5 shadow-xl z-30 transition-all flex items-center justify-between gap-2 max-w-4xl mx-auto rounded-2xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="bg-emerald-500 text-white font-black text-xs sm:text-sm px-2.5 py-1 rounded-xl shadow-xs font-mono tabular-nums shrink-0">
                            #{myRankInfo.rank}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 min-w-0">
                                <span className="truncate">{profile?.displayName || t('leaderboard.you', 'Bạn')}</span>
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">({t('leaderboard.you', 'Bạn')})</span>
                            </p>
                            <p className="text-[10px] text-slate-400 font-medium truncate">{t('leaderboard.clickToTrackRank', 'Thứ hạng hiện tại của bạn')}</p>
                        </div>
                    </div>

                    <div className="flex items-baseline gap-1 shrink-0 font-mono tabular-nums">
                        <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{formatScore(myScore)}</span>
                        <span className="text-[10px] text-slate-400 font-bold">XP</span>
                    </div>
                </div>
            )}

            {/* ==================== RULES & GUIDELINES ACCORDION ==================== */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-2 border-b-4 border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-xs transition-all">
                <div
                    onClick={() => setShowRules(prev => !prev)}
                    className="flex items-center justify-between gap-2.5 cursor-pointer select-none group"
                >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
                            <FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[13px] sm:text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <span className="truncate">{t('leaderboard.rulesTitle', 'Quy chế & Thể lệ Bảng Xếp Hạng')}</span>
                                <span className="hidden sm:inline-flex text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 shrink-0">
                                    RULEBOOK
                                </span>
                            </h4>
                            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                                {isEnglishMode
                                    ? 'Cách tính điểm XP Tiếng Anh, từ vựng TOEIC/IELTS, ngữ pháp SRS & xếp hạng.'
                                    : t('leaderboard.rulesSub', 'Cách tính điểm XP, từ vựng, chữ Hán & xếp hạng.')}
                            </p>
                        </div>
                    </div>
                    <button type="button" className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950 group-hover:text-emerald-600 transition-all cursor-pointer shrink-0">
                        {showRules ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                </div>

                {showRules && (
                    <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4 animate-fade-in text-xs">
                        <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex items-center gap-2 font-bold text-xs text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-mono">
                                <Zap className="w-4 h-4 text-emerald-500" />
                                <span>{t('leaderboard.section1Title', '1. Cách Tính Thống Kê & Thứ Hạng ⭐')}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 font-mono">
                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <span className="text-slate-400 text-[10px] block font-sans">{t('leaderboard.vocabCardLabel', 'TỪ VỰNG')}</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-100">{t('leaderboard.totalCreatedWords', 'Tổng số từ tạo ra')}</span>
                                    <span className="text-[10px] text-emerald-600 block mt-0.5">{t('leaderboard.plusMasteredWords', '+ Số từ đã thuộc')}</span>
                                </div>
                                {isEnglishMode ? (
                                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-400 text-[10px] block font-sans">NGỮ PHÁP ANH</span>
                                        <span className="font-bold text-slate-800 dark:text-slate-100">365 Unit (3 Tập A1–C2)</span>
                                        <span className="text-[10px] text-emerald-600 block mt-0.5">+ Số bài đã thuộc SRS</span>
                                    </div>
                                ) : (
                                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                        <span className="text-slate-400 text-[10px] block font-sans">KANJI</span>
                                        <span className="font-bold text-slate-800 dark:text-slate-100">{t('leaderboard.totalLearnedKanji', 'Tổng chữ Hán học')}</span>
                                        <span className="text-[10px] text-emerald-600 block mt-0.5">{t('leaderboard.plusMasteredKanji', '+ Số Kanji đã thuộc')}</span>
                                    </div>
                                )}
                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <span className="text-slate-400 text-[10px] block font-sans">{t('leaderboard.weeklyXpLabel', 'ĐIỂM XP TUẦN')}</span>
                                    <span className="font-bold text-amber-600 dark:text-amber-400">{t('leaderboard.weeklyXpDesc', 'Hoạt động trong 7 ngày')}</span>
                                    <span className="text-[10px] text-slate-400 block mt-0.5">{t('leaderboard.weeklyXpReset', 'Reset mỗi tuần')}</span>
                                </div>
                                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                    <span className="text-slate-400 text-[10px] block font-sans">{t('leaderboard.hallOfFameLabel', 'BẢNG VÀNG CAO THỦ')}</span>
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{t('leaderboard.accumulatedXp', 'Tổng điểm tích lũy')}</span>
                                    <span className="text-[10px] text-slate-400 block mt-0.5">{t('leaderboard.noReset', 'Không bị reset')}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex items-center gap-2 font-bold text-xs text-amber-700 dark:text-amber-400 uppercase tracking-wider font-mono">
                                <Flame className="w-4 h-4 text-amber-500" />
                                <span>{t('leaderboard.section2Title', '2. Quy Định Thưởng XP Các Hoạt Động Học Tập ⚡')}</span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono">
                                {isEnglishMode ? (
                                    <>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">📚 TỪ VỰNG & NGỮ PHÁP SRS</span>
                                            <span className="text-slate-700 dark:text-slate-300">Tốt: +5 | Dễ: +8 XP</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">🎧 NGHE DICTATION</span>
                                            <span className="text-slate-700 dark:text-slate-300">Chuẩn ≥85%: +10 XP/câu</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">📖 ĐỌC HIỂU & PART 5</span>
                                            <span className="text-slate-700 dark:text-slate-300">+4 đến +8 XP/câu đúng</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">✍️ WRITING & SPEAKING AI</span>
                                            <span className="text-slate-700 dark:text-slate-300">Hoàn thành bài: +25 XP</span>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">{t('leaderboard.vocabSrsReward', '🔄 ÔN TỪ VỰNG (SRS)')}</span>
                                            <span className="text-slate-700 dark:text-slate-300">{t('leaderboard.vocabSrsRewardDetail', 'Tốt: +4 | Dễ: +6 XP')}</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">{t('leaderboard.kanjiSrsReward', '🏮 ÔN KANJI (SRS)')}</span>
                                            <span className="text-slate-700 dark:text-slate-300">{t('leaderboard.kanjiSrsRewardDetail', 'Tốt: +6 | Dễ: +10 XP')}</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">{t('leaderboard.flashcardReward', '🎴 FLASHCARD & BÀI HỌC')}</span>
                                            <span className="text-slate-700 dark:text-slate-300">{t('leaderboard.flashcardRewardDetail', 'Lật thẻ: +3 XP/thẻ')}</span>
                                        </div>
                                        <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                                            <span className="text-slate-400 text-[10px] block font-sans font-bold">{t('leaderboard.quizReward', '🎮 LUYỆN THI & QUIZ')}</span>
                                            <span className="text-slate-700 dark:text-slate-300">{t('leaderboard.quizRewardDetail', 'Trắc nghiệm: +2 XP/câu')}</span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal khôi phục chuỗi Streak Duolingo 3D (Chỉ dành riêng cho Admin) */}
            {isCurrentUserAdmin && showStreakRestoreModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
                    <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm p-6 border-2 border-b-[5px] border-slate-200 dark:border-slate-800 space-y-5 text-center">
                        <button
                            onClick={() => {
                                setShowStreakRestoreModal(false);
                                setTargetStreakUser(null);
                            }}
                            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center shadow-inner">
                            <Flame className="w-9 h-9 text-amber-500 fill-amber-500 animate-bounce" />
                        </div>

                        <div>
                            <div className="inline-block px-2.5 py-0.5 mb-1.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                Quyền Quản Trị Viên (Admin)
                            </div>
                            <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                {targetStreakUser?.id === userId ? 'Khôi phục Streak của bạn 🔥' : `Chỉnh Streak cho ${targetStreakUser?.displayName || 'học viên'} 🔥`}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium leading-relaxed">
                                Nhập số ngày streak học liên tục thực tế để hệ thống đồng bộ lại ngay lên Bảng xếp hạng.
                            </p>
                        </div>

                        <div className="space-y-3">
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    max="3650"
                                    value={customStreakInput}
                                    onChange={(e) => setCustomStreakInput(e.target.value)}
                                    placeholder="VD: 0, 15, 30..."
                                    className="w-full text-center text-2xl font-black py-3 px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-all font-mono"
                                    autoFocus
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                                    ngày
                                </span>
                            </div>

                            {/* Gợi ý nhanh */}
                            <div className="flex items-center justify-center gap-2 flex-wrap">
                                {[0, 15, 30, 45, 60, 90].map(days => (
                                    <button
                                        key={days}
                                        type="button"
                                        onClick={() => setCustomStreakInput(String(days))}
                                        className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                                            days === 0
                                                ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:border-rose-400'
                                                : 'border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500 hover:text-amber-500 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        {days === 0 ? '0 (Reset)' : `${days} ngày`}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowStreakRestoreModal(false);
                                    setTargetStreakUser(null);
                                }}
                                className="flex-1 py-3 px-4 rounded-2xl text-xs font-black text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-2 border-b-4 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 active:border-b-2 active:translate-y-0.5 transition-all cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={isRestoringStreak || customStreakInput === ''}
                                onClick={() => handleRestoreStreak(customStreakInput)}
                                className="flex-1 py-3 px-4 rounded-2xl text-xs font-black text-white bg-amber-500 border-2 border-amber-600 border-b-4 border-b-amber-700 hover:bg-amber-450 active:border-b-2 active:translate-y-0.5 transition-all cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                            >
                                <Sparkles className="w-4 h-4" />
                                <span>{isRestoringStreak ? 'Đang lưu...' : 'Lưu Streak'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Inline animation */}
            <style>{`
                .animate-fade-in {
                    animation: rowFadeIn 0.2s ease-out;
                }
                @keyframes rowFadeIn {
                    from { opacity: 0; transform: translateY(-4px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .scrollbar-none::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-none {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    );
};

export default StatsScreen;
