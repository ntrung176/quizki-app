/**
 * Pure helper utilities for Books live Firestore patch overlays.
 * Allows Admin edits/additions/deletions to propagate immediately to ALL users
 * on top of static/CDN book snapshots without needing manual CDN re-exports.
 */

const sanitizeDocSegment = (value) => String(value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');

export const buildBookPatchId = ({ patchType, groupId, bookId, chapterId, lessonId }) => {
    const g = sanitizeDocSegment(groupId);
    const b = sanitizeDocSegment(bookId);
    const c = sanitizeDocSegment(chapterId);
    const l = sanitizeDocSegment(lessonId);
    switch (patchType) {
        case 'group':
            return `patch_g_${g}`;
        case 'book':
            return `patch_b_${g}__${b}`;
        case 'chapter':
            return `patch_c_${g}__${b}__${c}`;
        case 'lesson':
            return `patch_l_${g}__${b}__${c}__${l}`;
        default:
            return `patch_${sanitizeDocSegment(patchType)}_${g}_${b}_${c}_${l}`;
    }
};

export const stripHeavyBookFields = (obj) => {
    if (obj === undefined) return null;
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
        return obj
            .filter(item => item !== undefined)
            .map(stripHeavyBookFields);
    }

    const clean = {};
    for (const key of Object.keys(obj)) {
        if (key === 'audioBase64' || key === 'imageBase64' || key === 'exampleAudioBase64') {
            continue;
        }
        const value = obj[key];
        if (value === undefined) continue;
        clean[key] = stripHeavyBookFields(value);
    }
    return clean;
};

const sortByOrder = (arr) => {
    if (!Array.isArray(arr)) return [];
    return arr.sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));
};

/**
 * Applies an array of live Firestore book patches cleanly onto a base bookGroups tree.
 * Never mutates the input array.
 */
export const applyBookLivePatches = (baseGroups, patches = []) => {
    const cloned = Array.isArray(baseGroups) ? JSON.parse(JSON.stringify(baseGroups)) : [];
    if (!Array.isArray(patches) || patches.length === 0) return cloned;

    // Sort ascending by updatedAt so newer patches always win
    const orderedPatches = [...patches]
        .filter(p => p && p.patchType && p.groupId)
        .sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0));

    let groups = cloned;

    for (const patch of orderedPatches) {
        const { patchType, groupId, bookId, chapterId, lessonId, data, isDeleted } = patch;

        if (patchType === 'group') {
            if (isDeleted) {
                groups = groups.filter(g => g.id !== groupId);
            } else if (data && typeof data === 'object') {
                const idx = groups.findIndex(g => g.id === groupId);
                const { books: patchBooks, ...groupMeta } = data;
                if (idx >= 0) {
                    groups[idx] = {
                        ...groups[idx],
                        ...groupMeta,
                        id: groupId,
                        books: Array.isArray(patchBooks) ? patchBooks : (groups[idx].books || [])
                    };
                } else {
                    groups.push({
                        books: [],
                        ...groupMeta,
                        id: groupId,
                        ...(Array.isArray(patchBooks) ? { books: patchBooks } : {})
                    });
                }
                sortByOrder(groups);
            }
            continue;
        }

        const group = groups.find(g => g.id === groupId);
        if (!group) continue;
        if (!Array.isArray(group.books)) group.books = [];

        if (patchType === 'book' && bookId) {
            if (isDeleted) {
                group.books = group.books.filter(b => b.id !== bookId);
            } else if (data && typeof data === 'object') {
                const idx = group.books.findIndex(b => b.id === bookId);
                const { chapters: patchChapters, ...bookMeta } = data;
                if (idx >= 0) {
                    group.books[idx] = {
                        ...group.books[idx],
                        ...bookMeta,
                        id: bookId,
                        chapters: Array.isArray(patchChapters) ? patchChapters : (group.books[idx].chapters || [])
                    };
                } else {
                    group.books.push({
                        chapters: [],
                        ...bookMeta,
                        id: bookId,
                        ...(Array.isArray(patchChapters) ? { chapters: patchChapters } : {})
                    });
                }
                sortByOrder(group.books);
            }
            continue;
        }

        const book = group.books.find(b => b.id === bookId);
        if (!book) continue;
        if (!Array.isArray(book.chapters)) book.chapters = [];

        if (patchType === 'chapter' && chapterId) {
            if (isDeleted) {
                book.chapters = book.chapters.filter(c => c.id !== chapterId);
            } else if (data && typeof data === 'object') {
                const idx = book.chapters.findIndex(c => c.id === chapterId);
                const { lessons: patchLessons, ...chapterMeta } = data;
                if (idx >= 0) {
                    book.chapters[idx] = {
                        ...book.chapters[idx],
                        ...chapterMeta,
                        id: chapterId,
                        lessons: Array.isArray(patchLessons) ? patchLessons : (book.chapters[idx].lessons || [])
                    };
                } else {
                    book.chapters.push({
                        lessons: [],
                        ...chapterMeta,
                        id: chapterId,
                        ...(Array.isArray(patchLessons) ? { lessons: patchLessons } : {})
                    });
                }
                sortByOrder(book.chapters);
            }
            continue;
        }

        const chapter = book.chapters.find(c => c.id === chapterId);
        if (!chapter) continue;
        if (!Array.isArray(chapter.lessons)) chapter.lessons = [];

        if (patchType === 'lesson' && lessonId) {
            if (isDeleted) {
                chapter.lessons = chapter.lessons.filter(l => l.id !== lessonId);
            } else if (data && typeof data === 'object') {
                const idx = chapter.lessons.findIndex(l => l.id === lessonId);
                if (idx >= 0) {
                    const existing = chapter.lessons[idx];
                    chapter.lessons[idx] = {
                        ...existing,
                        ...data,
                        id: lessonId,
                        vocab: Array.isArray(data.vocab) ? data.vocab : (existing.vocab || [])
                    };
                } else {
                    chapter.lessons.push({
                        vocab: [],
                        isPremium: false,
                        ...data,
                        id: lessonId
                    });
                }
                sortByOrder(chapter.lessons);
            }
        }
    }

    return groups;
};
