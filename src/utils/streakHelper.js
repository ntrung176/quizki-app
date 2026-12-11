/**
 * QuizKi Streak Engine (Strict, Honest & Account-Scoped)
 * - Strictly requires genuine daily study activity (reviews, lessons, XP, or newly learned cards).
 * - Never leaks cached streak across accounts in the same browser.
 * - Never creates phantom activity from login, card metadata edits (updatedAt), or Admin updates.
 * - Automatically decays expired streaks to 0 when the user misses a full calendar day.
 */

import { doc, setDoc } from 'firebase/firestore';
import { extractUserLastActive } from './userActivityHelper.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const getStreakCacheKey = (userId) => (userId ? `quizki_user_streak_v2_${userId}` : null);

/**
 * Convert any Date, timestamp (ms or seconds), or Firestore Timestamp to local 'YYYY-MM-DD'
 */
export const getSafeLocalDateString = (input = new Date()) => {
    if (!input) return null;
    let d;
    if (input instanceof Date) {
        d = input;
    } else if (typeof input === 'number') {
        if (input <= 0) return null;
        d = new Date(input < 10000000000 ? input * 1000 : input);
    } else if (typeof input === 'string') {
        if (ISO_DATE_RE.test(input)) return input;
        d = new Date(input);
    } else if (typeof input?.toMillis === 'function') {
        d = new Date(input.toMillis());
    } else if (typeof input?.toDate === 'function') {
        d = input.toDate();
    } else if (typeof input?.seconds === 'number') {
        d = new Date(input.seconds * 1000);
    } else {
        return null;
    }

    if (isNaN(d.getTime())) return null;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Read user-scoped streak cache safely (NEVER reads global unscoped keys).
 */
export const getCachedUserStreak = (userId) => {
    if (!userId || typeof window === 'undefined' || !window.localStorage) {
        return { streak: 0, lastStudyDate: null };
    }
    try {
        const raw = localStorage.getItem(getStreakCacheKey(userId));
        if (!raw) return { streak: 0, lastStudyDate: null };
        const parsed = JSON.parse(raw);
        const streak = Math.max(0, Math.floor(Number(parsed?.streak) || 0));
        const lastStudyDate = (typeof parsed?.lastStudyDate === 'string' && ISO_DATE_RE.test(parsed.lastStudyDate))
            ? parsed.lastStudyDate
            : null;
        return { streak, lastStudyDate };
    } catch (_) {
        return { streak: 0, lastStudyDate: null };
    }
};

/**
 * Persist user-scoped streak cache safely (NEVER writes global unscoped keys).
 */
export const saveCachedUserStreak = (userId, streak, lastStudyDate = null) => {
    if (!userId || typeof window === 'undefined' || !window.localStorage) return;
    try {
        const cleanStreak = Math.max(0, Math.floor(Number(streak) || 0));
        const cleanDate = (typeof lastStudyDate === 'string' && ISO_DATE_RE.test(lastStudyDate))
            ? lastStudyDate
            : null;
        localStorage.setItem(
            getStreakCacheKey(userId),
            JSON.stringify({ streak: cleanStreak, lastStudyDate: cleanDate })
        );
    } catch (_) {}
};

/**
 * Clear all legacy unscoped and per-user streak caches on sign-out.
 */
export const clearAllLocalStreakCaches = () => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        localStorage.removeItem('quizki_cached_user_streak');
        localStorage.removeItem('quizki_last_streak_date');
        localStorage.removeItem('streak_last_celebrated');
        localStorage.removeItem('streak_count_backup');
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && (
                key.startsWith('quizki_cached_user_streak_') ||
                key.startsWith('quizki_user_streak_v2_') ||
                key.startsWith('streak_last_celebrated_')
            )) {
                localStorage.removeItem(key);
            }
        }
    } catch (_) {}
};

/**
 * Check if a dailyActivity document represents genuine study activity
 * (never counts empty docs or non-study metadata updates).
 */
export const hasGenuineDailyStudyActivity = (log) => {
    if (!log || typeof log !== 'object') return false;
    return (
        (Number(log.cardsReviewed) || 0) > 0 ||
        (Number(log.reviewsDone) || 0) > 0 ||
        (Number(log.grammarReviewsDone) || 0) > 0 ||
        (Number(log.xpGained) || 0) > 0 ||
        (Number(log.newWordsAdded) || 0) > 0 ||
        (Number(log.newKanjiAdded) || 0) > 0 ||
        (Number(log.newGrammarAdded) || 0) > 0 ||
        (Number(log.count) || 0) > 0
    );
};

/**
 * Collect all active study dates across genuine learning sources ONLY.
 * Explicitly excludes non-study metadata like `card.updatedAt` or login timestamps.
 */
export const collectAllActiveDates = ({
    dailyActivityLogs = [],
    allCards = [],
    kanjiSrsMap = null,
    grammarSrsMap = null
}) => {
    const activeDates = new Set();

    // 1. From dailyActivityLogs (prefer exact doc ID YYYY-MM-DD to avoid duplicating dates across timezones)
    (dailyActivityLogs || []).forEach(log => {
        if (!hasGenuineDailyStudyActivity(log)) return;
        if (typeof log.id === 'string' && ISO_DATE_RE.test(log.id)) {
            activeDates.add(log.id);
            return;
        }
        const fallbackDate = getSafeLocalDateString(log.date) ||
            getSafeLocalDateString(log.id) ||
            getSafeLocalDateString(log.lastUpdated) ||
            getSafeLocalDateString(log.createdAt);
        if (fallbackDate) activeDates.add(fallbackDate);
    });

    // 2. From allCards (STRICTLY study/review timestamps — NEVER card.updatedAt)
    (allCards || []).forEach(card => {
        if (!card) return;
        const timestamps = [
            card.lastStudied,
            card.lastReviewed,
            card.lastReviewed_back,
            card.lastReviewed_synonym,
            card.lastReviewed_example,
            card.lastReviewed_dictation,
        ];
        timestamps.forEach(ts => {
            if (ts && typeof ts === 'number' && ts > 1700000000000) {
                const k = getSafeLocalDateString(ts);
                if (k) activeDates.add(k);
            }
        });
    });

    // 3. From Kanji SRS (lastReview only)
    if (kanjiSrsMap && typeof kanjiSrsMap === 'object') {
        Object.values(kanjiSrsMap).forEach(k => {
            if (k?.lastReview) {
                const dateKey = getSafeLocalDateString(k.lastReview);
                if (dateKey) activeDates.add(dateKey);
            }
        });
    }

    // 4. From Grammar SRS (lastReview only)
    if (grammarSrsMap && typeof grammarSrsMap === 'object') {
        Object.values(grammarSrsMap).forEach(g => {
            if (g?.lastReview) {
                const dateKey = getSafeLocalDateString(g.lastReview);
                if (dateKey) activeDates.add(dateKey);
            }
        });
    }

    return activeDates;
};

/**
 * Load user-scoped Kanji/Grammar SRS maps from localStorage ONLY when userId is provided.
 */
const resolveScopedSrsMaps = ({ kanjiSrsMap, grammarSrsMap, userId }) => {
    let effectiveKanjiSrs = kanjiSrsMap;
    let effectiveGrammarSrs = grammarSrsMap;
    if (userId && typeof window !== 'undefined' && window.localStorage) {
        if (!effectiveKanjiSrs) {
            try {
                const raw = localStorage.getItem(`quizki_cached_kanji_srs_${userId}`);
                if (raw) effectiveKanjiSrs = JSON.parse(raw);
            } catch (_) {}
        }
        if (!effectiveGrammarSrs) {
            try {
                const raw = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
                if (raw) effectiveGrammarSrs = JSON.parse(raw);
            } catch (_) {}
        }
    }
    return { effectiveKanjiSrs, effectiveGrammarSrs };
};

/**
 * Return the latest genuine study date ('YYYY-MM-DD') from all real learning sources, or null.
 */
export const getLatestActiveStudyDate = ({
    dailyActivityLogs = [],
    allCards = [],
    kanjiSrsMap = null,
    grammarSrsMap = null,
    userId = null
}) => {
    const { effectiveKanjiSrs, effectiveGrammarSrs } = resolveScopedSrsMaps({ kanjiSrsMap, grammarSrsMap, userId });
    const activeDates = collectAllActiveDates({
        dailyActivityLogs,
        allCards,
        kanjiSrsMap: effectiveKanjiSrs,
        grammarSrsMap: effectiveGrammarSrs,
    });
    if (activeDates.size === 0) return null;
    let latest = null;
    activeDates.forEach(d => {
        if (!latest || d > latest) latest = d;
    });
    return latest;
};

/**
 * Calculate strict, honest consecutive study streak for the signed-in user.
 * - Requires real study today or yesterday to keep a streak alive; missing a full calendar day resets to 0.
 * - Preserves legitimate continuous cloud streaks (e.g. users whose streak predates dailyActivity logs or Admin-restored streaks)
 *   ONLY when anchored by today/yesterday activity or today/yesterday `savedLastStudyDate`.
 * - Never reads global/unscoped localStorage, eliminating cross-account leakage completely.
 */
export const calculateAccurateStreak = ({
    dailyActivityLogs = [],
    allCards = [],
    kanjiSrsMap = null,
    grammarSrsMap = null,
    savedStreak = 0,
    savedLastStudyDate = null,
    userId = null,
    nowDate = new Date()
}) => {
    const { effectiveKanjiSrs, effectiveGrammarSrs } = resolveScopedSrsMaps({ kanjiSrsMap, grammarSrsMap, userId });
    const activeDates = collectAllActiveDates({
        dailyActivityLogs,
        allCards,
        kanjiSrsMap: effectiveKanjiSrs,
        grammarSrsMap: effectiveGrammarSrs,
    });

    const now = nowDate instanceof Date ? new Date(nowDate.getTime()) : new Date(nowDate);
    const todayStr = getSafeLocalDateString(now);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getSafeLocalDateString(yesterday);

    const hasToday = activeDates.has(todayStr);
    const hasYesterday = activeDates.has(yesterdayStr);

    // Count strict consecutive study days backwards (no free skipped days)
    let rawStreak = 0;
    if (hasToday || hasYesterday) {
        const checkDate = new Date(hasToday ? now : yesterday);
        while (true) {
            const dateKey = getSafeLocalDateString(checkDate);
            if (activeDates.has(dateKey)) {
                rawStreak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
    }

    const cloudStreakNum = Math.max(0, Math.floor(Number(savedStreak) || 0));
    const validSavedDate = (typeof savedLastStudyDate === 'string' && ISO_DATE_RE.test(savedLastStudyDate))
        ? savedLastStudyDate
        : null;

    let finalStreak = rawStreak;

    if (!hasToday && !hasYesterday) {
        // No real study logs for today or yesterday:
        // Only honor cloudStreakNum if it was explicitly anchored to today/yesterday (e.g. Admin restore or in-flight sync)
        if (cloudStreakNum > 0 && (validSavedDate === todayStr || validSavedDate === yesterdayStr)) {
            finalStreak = cloudStreakNum;
        } else {
            finalStreak = 0;
        }
    } else if (hasYesterday && !hasToday) {
        // Studied yesterday, waiting for today's study: preserve continuous cloud streak only if valid
        if (cloudStreakNum > rawStreak && (validSavedDate === yesterdayStr || (!validSavedDate && activeDates.size >= 2))) {
            finalStreak = cloudStreakNum;
        } else {
            finalStreak = rawStreak;
        }
    } else if (hasToday) {
        // Studied today!
        if (validSavedDate === yesterdayStr && cloudStreakNum > 0) {
            // Cleanly advanced from yesterday's verified streak to today
            finalStreak = Math.max(rawStreak, cloudStreakNum + 1);
        } else if (validSavedDate === todayStr && cloudStreakNum > 0) {
            // Already credited for today — do not double-increment
            finalStreak = Math.max(rawStreak, cloudStreakNum);
        } else if (!validSavedDate && cloudStreakNum > 0 && hasYesterday) {
            // One-time legacy migration for active daily learners before lastStudyDate existed
            finalStreak = Math.max(rawStreak, cloudStreakNum);
        } else {
            // Returning after missing yesterday (or first day ever): fresh streak from real logs (typically 1)
            finalStreak = Math.max(rawStreak, 1);
        }
    }

    const safeFinal = Math.max(0, Math.floor(finalStreak));
    const effectiveLastStudyDate = hasToday
        ? todayStr
        : (hasYesterday ? yesterdayStr : (safeFinal > 0 ? validSavedDate : null));

    if (userId) {
        saveCachedUserStreak(userId, safeFinal, effectiveLastStudyDate);
    }

    return safeFinal;
};

/**
 * Compute the truthful live streak for any public Leaderboard / Admin user document.
 * Automatically returns 0 when the user has expired (> 1 full day without studying)
 * or has 0 real study progress (e.g. legacy leaked test accounts).
 */
export const getEffectivePublicStreak = (u, nowDate = new Date()) => {
    if (!u || typeof u !== 'object') return 0;
    const storedStreak = Math.max(0, Math.floor(Number(u.streak) || 0));
    if (storedStreak === 0) return 0;

    const now = nowDate instanceof Date ? new Date(nowDate.getTime()) : new Date(nowDate);
    const todayStr = getSafeLocalDateString(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getSafeLocalDateString(yesterday);

    // 1. Authoritative lastStudyDate present -> streak is alive ONLY if studied today or yesterday
    if (typeof u.lastStudyDate === 'string' && ISO_DATE_RE.test(u.lastStudyDate)) {
        return (u.lastStudyDate === todayStr || u.lastStudyDate === yesterdayStr) ? storedStreak : 0;
    }

    // 2. Legacy publicStats docs (before lastStudyDate was recorded):
    //    Must have genuine study footprint AND real recent activity within today/yesterday
    const hasStudyFootprint =
        (Number(u.totalCards) || 0) > 0 ||
        (Number(u.kanjiTotal) || 0) > 0 ||
        (Number(u.reviewsLast7Days) || 0) > 0 ||
        (Number(u.addedLast7Days) || 0) > 0 ||
        (Number(u.kanjiAddedLast7Days) || 0) > 0 ||
        (Number(u.activeDaysLast7Days) || 0) > 0;

    if (!hasStudyFootprint) {
        return 0;
    }

    const realLastActiveMs = extractUserLastActive(u);
    if (!realLastActiveMs) return 0;

    const lastDateStr = getSafeLocalDateString(realLastActiveMs);
    if (lastDateStr !== todayStr && lastDateStr !== yesterdayStr) {
        return 0;
    }

    return storedStreak;
};

/**
 * Admin-only utility: cleanly set or reset (0..999) a target user's Streak in Firestore.
 * - Never writes `lastActive` on the target user (no phantom online status).
 * - Never overwrites the Admin's own localStorage when editing a different user.
 */
export const restoreUserStreak = async ({
    userId,
    currentUserId = null,
    targetStreak,
    db,
    appId,
    publicStatsPath
}) => {
    const parsed = parseInt(targetStreak, 10);
    const safeStreak = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(3650, parsed));
    const todayStr = getSafeLocalDateString();
    const nextLastStudyDate = safeStreak > 0 ? todayStr : null;
    const isEditingSelf = Boolean(currentUserId && userId && String(currentUserId) === String(userId));

    // 1. Only update local cache when Admin is editing their OWN account
    if (isEditingSelf) {
        saveCachedUserStreak(userId, safeStreak, nextLastStudyDate);
    }

    // 2. Update Firestore publicStats (Leaderboard) WITHOUT touching lastActive
    if (db && appId && publicStatsPath && userId) {
        try {
            const statsRef = doc(db, publicStatsPath, userId);
            await setDoc(statsRef, {
                streak: safeStreak,
                lastStudyDate: nextLastStudyDate,
                streakRestoredAt: Date.now(),
                updatedAt: Date.now()
            }, { merge: true });
        } catch (e) {
            console.warn('⚠️ Lỗi cập nhật streak lên publicStats:', e);
        }
    }

    // 3. Update Firestore user profile settings
    if (db && appId && userId) {
        try {
            const profileRef = doc(db, `artifacts/${appId}/users/${userId}/settings/profile`);
            await setDoc(profileRef, {
                streak: safeStreak,
                lastStudyDate: nextLastStudyDate,
                streakRestoredAt: Date.now(),
                updatedAt: Date.now()
            }, { merge: true });
        } catch (_) {}
    }

    // 4. Notify app only when editing self
    if (isEditingSelf) {
        try {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('quizki-streak-restored', {
                    detail: { userId, streak: safeStreak, lastStudyDate: nextLastStudyDate }
                }));
                window.dispatchEvent(new Event('srs-updated'));
            }
        } catch (_) {}
    }

    return safeStreak;
};
