/**
 * SRS Review Queue Ordering Helper (Anki "Review First, New Cards Last" Discipline)
 *
 * Ensures that during any SRS review session (Vocabulary, Kanji, Grammar):
 * 1. All cards that already have an SRS cycle (previously studied/reviewed — both short & long intervals)
 *    are randomly shuffled among themselves and presented FIRST for uninterrupted review flow.
 * 2. Brand-new cards that have NEVER been studied or reviewed once are placed AT THE END of the queue.
 */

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
    const src = srsOverride || item;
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
 * Split a list of due SRS items into:
 * - `reviewed`: items that already have an SRS review cycle
 * - `neverReviewed`: brand-new items that have never been reviewed once
 */
export const partitionReviewQueue = (items = [], { getSrs = null } = {}) => {
    const reviewed = [];
    const neverReviewed = [];

    for (const item of items || []) {
        const srs = typeof getSrs === 'function' ? getSrs(item) : null;
        if (isSrsItemNeverReviewed(item, srs)) {
            neverReviewed.push(item);
        } else {
            reviewed.push(item);
        }
    }

    return { reviewed, neverReviewed };
};

/**
 * Build an SRS review queue where:
 * - Reviewed / in-cycle cards come FIRST (randomly shuffled so short & long intervals mix naturally)
 * - Brand-new never-reviewed cards come LAST (preserving their natural study/added order by default)
 */
export const orderReviewQueueReviewedFirst = (
    items = [],
    { getSrs = null, shuffleNewCards = false, rng = Math.random } = {}
) => {
    if (!Array.isArray(items) || items.length <= 1) {
        return Array.isArray(items) ? [...items] : [];
    }

    const { reviewed, neverReviewed } = partitionReviewQueue(items, { getSrs });
    const orderedReviewed = fisherYatesShuffle(reviewed, rng);
    const orderedNew = shuffleNewCards ? fisherYatesShuffle(neverReviewed, rng) : neverReviewed;

    return [...orderedReviewed, ...orderedNew];
};
