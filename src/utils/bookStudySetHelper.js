/**
 * Pure helpers for explicit Book Lesson <-> Study Set linking
 * and duplicate vocabulary detection before creating a Study Set from a Book Lesson.
 */

export const normalizeBookVocabWord = (rawWord) => {
    if (!rawWord) return '';
    return String(rawWord).split('（')[0].split('(')[0].trim().toLowerCase();
};

/**
 * Resolve linked Study Set ONLY by explicit link metadata (`sourceLesson`)
 * or exact default legacy name (`"${bookName} - ${lessonName}"` when not explicitly linked elsewhere).
 * Never guesses by fuzzy word overlap across unrelated study sets.
 */
export const findExplicitLinkedStudySet = ({
    groupId,
    bookId,
    chapterId,
    lessonId,
    folders = [],
    currentBook = null,
    currentLesson = null,
}) => {
    if (!groupId || !bookId || !chapterId || !lessonId || !Array.isArray(folders)) {
        return null;
    }

    // 1. Exact match via explicit sourceLesson link
    const bySource = folders.find((f) => {
        if (!f || f.type === 'folder') return false;
        const sl = f.sourceLesson;
        return Boolean(
            sl &&
            sl.groupId === groupId &&
            sl.bookId === bookId &&
            sl.chapterId === chapterId &&
            sl.lessonId === lessonId
        );
    });
    if (bySource) return bySource;

    // 2. Legacy fallback: exact default name "Book Name - Lesson Name" ONLY if not linked to another lesson
    const bookName = String(currentBook?.name || '').trim();
    const lessonName = String(currentLesson?.name || '').trim();
    if (!bookName || !lessonName) return null;

    const expectedName = `${bookName} - ${lessonName}`.toLowerCase();
    const byExactName = folders.find((f) => {
        if (!f || f.type === 'folder') return false;
        if (f.sourceLesson) return false;
        return String(f.name || '').toLowerCase().trim() === expectedName;
    });

    return byExactName || null;
};

/**
 * Scan selected lesson vocabulary items for:
 * 1) Internal duplicates within the selected lesson list (keeps first occurrence, flags subsequent copies)
 * 2) External duplicates already existing in the user's SRS vocabulary (`allUserCards`)
 */
export const detectBookLessonDuplicates = ({
    selectedVocabs = [],
    allUserCards = [],
    folders = [],
}) => {
    const folderNameById = new Map();
    (folders || []).forEach((f) => {
        if (f?.id) folderNameById.set(f.id, f.name || 'Học phần khác');
    });

    // Build lookup map of existing user SRS cards by normalized base word
    const existingByWord = new Map();
    (allUserCards || []).forEach((card) => {
        if (!card?.front) return;
        const key = normalizeBookVocabWord(card.front);
        if (key && !existingByWord.has(key)) {
            existingByWord.set(key, card);
        }
    });

    const seenInSelection = new Map();
    const internalDuplicateIndices = new Set();
    const internalDuplicatesMap = new Map();
    const externalDuplicateIndices = new Set();
    const externalDuplicates = [];

    selectedVocabs.forEach((v, idx) => {
        const rawWord = (v?.word || v?.front || '').trim();
        const displayWord = rawWord.split('（')[0].split('(')[0].trim();
        const key = normalizeBookVocabWord(rawWord);
        if (!key) return;

        // 1. Internal duplicate within the same selection
        if (seenInSelection.has(key)) {
            internalDuplicateIndices.add(idx);
            const entry = internalDuplicatesMap.get(key) || {
                front: displayWord || rawWord,
                count: 1,
                removeCount: 0,
            };
            entry.count += 1;
            entry.removeCount += 1;
            internalDuplicatesMap.set(key, entry);
            return;
        }
        seenInSelection.set(key, idx);

        // 2. External duplicate against user's existing vocabulary
        const existingCard = existingByWord.get(key);
        if (existingCard) {
            externalDuplicateIndices.add(idx);
            const otherSetName = existingCard.folderId
                ? (folderNameById.get(existingCard.folderId) || 'Học phần khác')
                : 'Chưa phân loại';
            externalDuplicates.push({
                index: idx,
                front: displayWord || rawWord,
                meaning: (v?.meaning || v?.back || '').trim(),
                otherSetName,
            });
        }
    });

    const allExcludeIndices = new Set([
        ...internalDuplicateIndices,
        ...externalDuplicateIndices,
    ]);
    const internalDuplicates = Array.from(internalDuplicatesMap.values());
    const remainingNewCount = Math.max(0, selectedVocabs.length - allExcludeIndices.size);

    return {
        hasDuplicates: allExcludeIndices.size > 0,
        totalSelectedCount: selectedVocabs.length,
        totalExcludedCount: allExcludeIndices.size,
        remainingNewCount,
        allExcludeIndices: Array.from(allExcludeIndices),
        internalDuplicates,
        externalDuplicates,
    };
};
