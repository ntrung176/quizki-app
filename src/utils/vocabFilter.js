/**
 * Single Source of Truth for filtering active Vocabulary SRS cards.
 * Ensures HomeScreen, EnglishGuidedDailyCard, Sidebar badge, and SRSVocabScreen
 * ALWAYS compute the exact same active card set and due count.
 */

export const resolveCardTargetLanguage = (card) => {
    if (!card || typeof card !== 'object') return 'ja';
    if (card.targetLanguage === 'en' || card.targetLanguage === 'ja') {
        return card.targetLanguage;
    }
    // Legacy English cards created before targetLanguage was stamped carry IPA
    if (card.ipa && typeof card.ipa === 'string' && card.ipa.trim() !== '') {
        return 'en';
    }
    return 'ja';
};

/**
 * Returns vocabulary cards belonging to `targetLanguage` that are eligible for SRS.
 * - Filters out cards with `srsEnabled === false`.
 * - Filters out orphan cards whose folder was deleted ONLY after `folders` has loaded
 *   from Firestore (`isFoldersLoaded === true`) so valid foldered cards never vanish during load.
 */
export const getActiveSrsVocabCards = ({
    allCards = [],
    folders = [],
    cardFolders = {},
    targetLanguage = 'ja',
    isFoldersLoaded = true
}) => {
    const existingFolderIds = new Set((folders || []).map(f => f.id));
    existingFolderIds.add('unfiled');

    return (allCards || []).filter(c => {
        if (!c || c.srsEnabled === false) return false;
        if (resolveCardTargetLanguage(c) !== targetLanguage) return false;

        if (isFoldersLoaded) {
            const fId = cardFolders[c.id] || c.folderId || 'unfiled';
            if (fId !== 'unfiled' && !existingFolderIds.has(fId)) {
                return false;
            }
        }
        return true;
    });
};
