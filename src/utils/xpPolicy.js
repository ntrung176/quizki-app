/**
 * Pure Authoritative Anti-Cheat XP Policy & Math (zero Firebase imports)
 * Mirrored verbatim in `firestore.rules`:
 * - Hard server cap: max 150 XP per write, 2s server cooldown, max 3,000 XP per rolling 24h window.
 * - Public leaderboard `userStats.xp/score/totalXp` MUST match `settings/profile.xp` via `getAfter()`.
 * - Never trusts stale client `Math.max(...)` so Admin XP resets take effect permanently.
 */
export const XP_POLICY = {
    MAX_XP_PER_WRITE: 150,
    MAX_XP_PER_24H: 3000,
    MAX_WEEKLY_SCORE: 21000,
    WRITE_COOLDOWN_MS: 2300,
    WINDOW_MS: 24 * 60 * 60 * 1000,
};

export const XP_SOURCE_LIMITS = {
    srs_vocab: { maxPerCall: 150, cooldownMs: 0 },
    srs_kanji: { maxPerCall: 150, cooldownMs: 0 },
    srs_grammar: { maxPerCall: 150, cooldownMs: 0 },
    vocab_study: { maxPerCall: 35, cooldownMs: 800 },
    review_mode: { maxPerCall: 20, cooldownMs: 2500 },
    book_reveal: { maxPerCall: 5, cooldownMs: 400 },
    book_complete: { maxPerCall: 30, cooldownMs: 5000 },
    kanji_lesson_srs: { maxPerCall: 100, cooldownMs: 3000 },
    kanji_lesson_complete: { maxPerCall: 25, cooldownMs: 5000 },
    kanji_add_single: { maxPerCall: 15, cooldownMs: 1200 },
    kanji_save_vocab: { maxPerCall: 20, cooldownMs: 2500 },
    daily_quest: { maxPerCall: 50, cooldownMs: 1000 },
    jlpt_test: { maxPerCall: 150, cooldownMs: 30000 },
    kaiwa: { maxPerCall: 20, cooldownMs: 10000 },
    quiz_modal: { maxPerCall: 40, cooldownMs: 10000 },
    roadmap_lesson: { maxPerCall: 50, cooldownMs: 5000 },
    general: { maxPerCall: 50, cooldownMs: 1000 },
};

/**
 * Pure helper: clamps raw XP input to a safe integer within both source limit and hard server limit.
 */
export const sanitizeXpAward = (rawAmount, source = 'general') => {
    const num = Math.floor(Number(rawAmount));
    if (!Number.isFinite(num) || num <= 0) return 0;
    const srcCfg = XP_SOURCE_LIMITS[source] || XP_SOURCE_LIMITS.general;
    return Math.min(num, srcCfg.maxPerCall, XP_POLICY.MAX_XP_PER_WRITE);
};

/**
 * Pure helper: calculates the rolling 24h server window transition for XP awards.
 */
export const computeXpWindowTransition = ({
    prevWindowStartMs = 0,
    prevWindowEarned = 0,
    nowMs = Date.now(),
    requestedDelta = 0,
}) => {
    const cleanDelta = Math.max(0, Math.min(Math.floor(Number(requestedDelta) || 0), XP_POLICY.MAX_XP_PER_WRITE));
    if (cleanDelta <= 0) {
        return {
            effectiveDelta: 0,
            nextWindowEarned: Math.max(0, Math.floor(prevWindowEarned || 0)),
            startsNewWindow: false,
            cappedByDailyLimit: false,
        };
    }

    const windowStillActive = prevWindowStartMs > 0 && (nowMs - prevWindowStartMs) < XP_POLICY.WINDOW_MS;
    if (!windowStillActive) {
        return {
            effectiveDelta: cleanDelta,
            nextWindowEarned: cleanDelta,
            startsNewWindow: true,
            cappedByDailyLimit: false,
        };
    }

    const safePrevEarned = Math.max(0, Math.floor(Number(prevWindowEarned) || 0));
    const remaining = Math.max(0, XP_POLICY.MAX_XP_PER_24H - safePrevEarned);
    const effectiveDelta = Math.min(cleanDelta, remaining);

    return {
        effectiveDelta,
        nextWindowEarned: safePrevEarned + effectiveDelta,
        startsNewWindow: false,
        cappedByDailyLimit: effectiveDelta < cleanDelta,
    };
};

/**
 * Pure helper: estimates a fair, realistic XP baseline from verified user study metrics
 * so Admins can reset cheated accounts cleanly instead of guessing.
 */
export const estimateFairUserXp = ({
    totalCards = 0,
    masteredVocab = 0,
    kanjiTotal = 0,
    kanjiMastered = 0,
    streak = 0,
    activeDays = 0,
} = {}) => {
    const cards = Math.max(0, Number(totalCards) || 0);
    const mVocab = Math.max(0, Number(masteredVocab) || 0);
    const kTotal = Math.max(0, Number(kanjiTotal) || 0);
    const kMast = Math.max(0, Number(kanjiMastered) || 0);
    const st = Math.max(0, Number(streak) || 0);
    const days = Math.max(0, Number(activeDays) || 0);

    return Math.round(
        (cards * 10) +
        (mVocab * 25) +
        (kTotal * 20) +
        (kMast * 40) +
        (st * 30) +
        (days * 40)
    );
};

/**
 * Pure helper: flags accounts whose XP is implausibly disproportionate to real study data.
 */
export const isSuspiciousXpAccount = ({
    xp = 0,
    totalCards = 0,
    kanjiTotal = 0,
} = {}) => {
    const cleanXp = Math.max(0, Number(xp) || 0);
    if (cleanXp >= 250000) return true;
    const studyUnits = Math.max(0, Number(totalCards) || 0) + Math.max(0, Number(kanjiTotal) || 0);
    if (cleanXp >= 50000 && cleanXp > (studyUnits + 50) * 120) return true;
    return false;
};
