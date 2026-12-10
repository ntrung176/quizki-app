/**
 * SRS Review Queue Ordering Helper (Long-Interval First, Short-Interval Next, New Cards Last)
 *
 * Ensures that during every SRS review session (Vocabulary, Kanji, Grammar):
 * 1. Mature / long-interval cards (>= 21 days) are randomly shuffled and presented FIRST.
 * 2. Established medium-long interval cards (7–20 days) are randomly shuffled and presented NEXT.
 * 3. Short-interval reviewed cards (1–6 days — e.g. 1d, 3d, 4d) are randomly shuffled and presented AFTER long intervals.
 * 4. Active minute-step LEARNING / RELEARNING cards (< 1 day) are randomly shuffled right before brand-new cards.
 * 5. Brand-new cards that have NEVER been studied or reviewed once are placed AT THE VERY END of the queue.
 */

const LONG_MATURE_MIN_DAYS = 21;
const LONG_ESTABLISHED_MIN_DAYS = 7;

const fisherYatesShuffle = (list, rng = Math.random) => {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

/**
 * Determine whether an SRS item (Vocab card, Kanji card, or Grammar point) has NEVER been reviewed once.
 *
 * Note: Intentionally does NOT treat `lastReview` alone as reviewed when `state === 'NEW'` with 0 reps/interval,
 * because Kanji & Grammar bookmark creation initializes `{ state: 'NEW', reps: 0, interval: 0, lastReview: now }`.
 */
export const isSrsItemNeverReviewed = (item, srsOverride = null) => {
    const src = srsOverride || item?.srsData || item;
    if (!src || typeof src !== 'object') return true;

    const rawState = src.srsState ?? src.state ?? item?.srsState ?? item?.state ?? null;
    const upperState = rawState ? String(rawState).toUpperCase() : null;

    // Any explicit active SRS cycle state (LEARNING, RELEARNING, REVIEW) means already reviewed
    if (upperState && upperState !== 'NEW') {
        return false;
    }

    // Check numerical SM-2 / Anki SRS progress fields (supports both Vocab `srs*` and Kanji/Grammar standard fields)
    const reps = Number(src.srsReps ?? src.reps ?? item?.srsReps ?? item?.reps ?? 0);
    const totalReps = Number(src.totalReps ?? item?.totalReps ?? 0);
    const interval = Number(
        src.srsInterval ??
        src.interval ??
        src.currentInterval ??
        src.currentInterval_back ??
        item?.srsInterval ??
        item?.interval ??
        0
    );
    const learningStep = src.srsLearningStep ?? src.learningStep ?? item?.srsLearningStep ?? item?.learningStep ?? null;
    const lapseCount = Number(src.srsLapseCount ?? src.lapseCount ?? item?.srsLapseCount ?? item?.lapseCount ?? 0);
    const isLapsed = Boolean(src.srsIsLapsed ?? src.isLapsed ?? item?.srsIsLapsed ?? item?.isLapsed);

    if (
        reps > 0 ||
        totalReps > 0 ||
        interval > 0 ||
        (learningStep !== null && learningStep !== undefined) ||
        lapseCount > 0 ||
        isLapsed
    ) {
        return false;
    }

    // Check legacy Vocab Leitner / review tracking fields (only set after actual review, never on creation)
    const intervalIndexBack = src.intervalIndex_back ?? item?.intervalIndex_back;
    const correctStreakBack = Number(src.correctStreak_back ?? item?.correctStreak_back ?? 0);
    const hasVocabReviewTimestamp = Boolean(
        src.lastReviewed_back ||
        src.lastReviewed ||
        item?.lastReviewed_back ||
        item?.lastReviewed
    );
    const seenCount = Number(src.seenCount ?? item?.seenCount ?? 0);

    if (
        (typeof intervalIndexBack === 'number' && intervalIndexBack >= 0) ||
        correctStreakBack > 0 ||
        hasVocabReviewTimestamp ||
        seenCount > 0
    ) {
        return false;
    }

    return true;
};

/**
 * Resolve an SRS item's effective review interval in DAYS for queue prioritization.
 * - Returns `-1` for brand-new never-reviewed items.
 * - Returns `0` for minute-based LEARNING / RELEARNING items (never confuses 10 mins with 10 days!).
 * - Returns positive days (>= 1) for day-based REVIEW cards (converting legacy minute-stored intervals >= 1000).
 */
export const getSrsEffectiveIntervalDays = (item, srsOverride = null) => {
    if (isSrsItemNeverReviewed(item, srsOverride)) return -1;

    const src = srsOverride || item?.srsData || item || {};
    const rawState = src.srsState ?? src.state ?? item?.srsState ?? item?.state ?? null;
    const upperState = rawState ? String(rawState).toUpperCase() : null;

    // Active minute-step learning/relearning cards are always short-cycle (< 1 day)
    if (upperState === 'LEARNING' || upperState === 'RELEARNING') {
        return 0;
    }

    const rawInterval = Number(
        src.srsInterval ??
        src.interval ??
        src.currentInterval ??
        src.currentInterval_back ??
        item?.srsInterval ??
        item?.interval ??
        0
    );

    if (Number.isFinite(rawInterval) && rawInterval > 0) {
        // Legacy minute-stored REVIEW intervals (>= 1000 mins) -> convert to days
        if (rawInterval >= 1000) {
            return Math.max(1, Math.round(rawInterval / 1440));
        }
        return rawInterval;
    }

    // Legacy Leitner intervalIndex_back fallback (matches SRS_INTERVALS & normalizeSRSState)
    const legacyIndex = src.intervalIndex_back ?? item?.intervalIndex_back;
    if (typeof legacyIndex === 'number' && legacyIndex >= 0) {
        if (legacyIndex >= 4) return 30;
        if (legacyIndex === 3) return 7;
        if (legacyIndex === 2) return 3;
        if (legacyIndex === 1) return 1;
        return 0;
    }

    return 0;
};

/**
 * Split a list of due SRS items into stratified priority buckets:
 * - `matureLong`: reviewed cards with very long intervals (>= 21 days)
 * - `establishedLong`: reviewed cards with medium-long intervals (7–20 days)
 * - `shortReviewed`: reviewed cards with short day intervals (1–6 days, e.g. 1d, 3d, 4d)
 * - `learningShort`: active LEARNING / RELEARNING minute-step cards (< 1 day)
 * - `reviewed`: combined array of all already-reviewed cards (kept for backward compatibility)
 * - `neverReviewed`: brand-new items that have never been reviewed once
 */
export const partitionReviewQueue = (items = [], { getSrs = null } = {}) => {
    const matureLong = [];
    const establishedLong = [];
    const shortReviewed = [];
    const learningShort = [];
    const reviewed = [];
    const neverReviewed = [];

    for (const item of items || []) {
        const srs = typeof getSrs === 'function' ? getSrs(item) : null;
        const intervalDays = getSrsEffectiveIntervalDays(item, srs);

        if (intervalDays < 0) {
            neverReviewed.push(item);
        } else {
            reviewed.push(item);
            if (intervalDays >= LONG_MATURE_MIN_DAYS) {
                matureLong.push(item);
            } else if (intervalDays >= LONG_ESTABLISHED_MIN_DAYS) {
                establishedLong.push(item);
            } else if (intervalDays >= 1) {
                shortReviewed.push(item);
            } else {
                learningShort.push(item);
            }
        }
    }

    return {
        matureLong,
        establishedLong,
        shortReviewed,
        learningShort,
        reviewed,
        neverReviewed,
    };
};

/**
 * Build an SRS review queue where:
 * 1. Long-interval cards come FIRST (>= 21 days shuffled, then 7–20 days shuffled)
 * 2. Short-interval cards come AFTER (1–6 days shuffled, then LEARNING/RELEARNING < 1 day shuffled)
 * 3. Brand-new never-reviewed cards come VERY LAST (preserving natural order unless `shuffleNewCards` is true)
 */
export const orderReviewQueueReviewedFirst = (
    items = [],
    { getSrs = null, shuffleNewCards = false, rng = Math.random } = {}
) => {
    if (!Array.isArray(items) || items.length <= 1) {
        return Array.isArray(items) ? [...items] : [];
    }

    const {
        matureLong,
        establishedLong,
        shortReviewed,
        learningShort,
        neverReviewed,
    } = partitionReviewQueue(items, { getSrs });

    const orderedMature = fisherYatesShuffle(matureLong, rng);
    const orderedEstablished = fisherYatesShuffle(establishedLong, rng);
    const orderedShort = fisherYatesShuffle(shortReviewed, rng);
    const orderedLearning = fisherYatesShuffle(learningShort, rng);
    const orderedNew = shuffleNewCards ? fisherYatesShuffle(neverReviewed, rng) : neverReviewed;

    return [
        ...orderedMature,
        ...orderedEstablished,
        ...orderedShort,
        ...orderedLearning,
        ...orderedNew,
    ];
};
