/**
 * Centralized Kanji JLPT access-control helpers.
 * Free users may save/study N5 Kanji; N4, N3, N2, N1, and extended Kanji require Premium / Kanji Zen / Admin.
 */

export const normalizeKanjiJlptLevel = (kanjiOrLevel) => {
    if (!kanjiOrLevel) return '';
    const raw = typeof kanjiOrLevel === 'object'
        ? (kanjiOrLevel.level ?? kanjiOrLevel.jlpt ?? '')
        : kanjiOrLevel;
    if (raw === null || raw === undefined) return '';
    const str = String(raw).trim().toUpperCase();
    if (!str || str === 'NULL' || str === 'UNDEFINED') return '';
    const match = str.match(/(?:N+)?([1-5])/);
    if (match) return `N${match[1]}`;
    return str;
};

/**
 * Returns true if the given Kanji / level is restricted for Free users (N4 and above, or extended/unknown).
 * Only explicit N5 Kanji are unlocked for Free users.
 */
export const isKanjiLevelLockedForFree = (kanjiOrLevel) => {
    const level = normalizeKanjiJlptLevel(kanjiOrLevel);
    return level !== 'N5';
};

/**
 * Checks whether the current user has full Kanji access (Admin / Moderator / Premium / Kanji Zen).
 */
export const hasKanjiPremiumAccess = ({
    isAdmin = false,
    isUserAdmin = false,
    hasPremium = false,
    profile = null
} = {}) => {
    if (isAdmin || isUserAdmin || hasPremium) return true;
    if (!profile) return false;
    if (profile.isPremiumUnlocked || profile.isPremium) return true;
    const pkgs = Array.isArray(profile.unlockedSpecializedPackages)
        ? profile.unlockedSpecializedPackages
        : [];
    return (
        pkgs.includes('kanji_zen') ||
        pkgs.includes('premium') ||
        pkgs.includes('premium_1m') ||
        pkgs.includes('premium_1y') ||
        pkgs.includes('premium_3y')
    );
};

/**
 * Determines whether a user is allowed to add/save the specified Kanji into SRS.
 */
export const canSaveKanjiItem = (kanjiOrLevel, accessContext = {}) => {
    if (hasKanjiPremiumAccess(accessContext)) return true;
    return !isKanjiLevelLockedForFree(kanjiOrLevel);
};
