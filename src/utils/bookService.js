import { db, storage, appId } from '../config/firebase';
import { collection, getDocs, doc, setDoc, query, where, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getCacheConfig } from './cacheConfigService';
import { buildBookPatchId, stripHeavyBookFields, applyBookLivePatches } from './bookPatchHelper';

// In-memory module cache
let baseBookGroupsSnapshot = null;
let cachedBookGroups = null;
let lastLoadedExportedAt = null;
let liveBookPatchesMap = new Map();
let bookPatchesUnsub = null;
let currentBooksDeltaSince = 0;

// Loading promise to coordinate concurrent requests
let bookGroupsPromise = null;

const getBookPatchesCollection = () => collection(db, `artifacts/${appId}/bookVocabUpdates`);

const getActiveBookPatches = (sinceTs = currentBooksDeltaSince) => {
    const threshold = Number(sinceTs || 0);
    const list = [];
    liveBookPatchesMap.forEach((patch) => {
        if (patch && patch.isBookPatch && Number(patch.updatedAt || 0) > threshold) {
            list.push(patch);
        }
    });
    return list;
};

const rebuildPatchedBookGroups = (dispatchEvent = false) => {
    if (!baseBookGroupsSnapshot) return cachedBookGroups;
    cachedBookGroups = applyBookLivePatches(baseBookGroupsSnapshot, getActiveBookPatches());
    if (dispatchEvent && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('books-cache-updated', { detail: cachedBookGroups }));
    }
    return cachedBookGroups;
};

async function fetchBookLivePatches(sinceTs = 0) {
    if (!db || !appId) return [];
    try {
        const q = query(getBookPatchesCollection(), where('isBookPatch', '==', true));
        const snap = await getDocs(q);
        liveBookPatchesMap = new Map();
        snap.docs.forEach((d) => {
            liveBookPatchesMap.set(d.id, { id: d.id, ...d.data() });
        });
        return getActiveBookPatches(sinceTs);
    } catch (err) {
        console.warn('[bookService] Live patches fetch warning:', err?.message || err);
        return [];
    }
}

function startBookPatchesListener() {
    if (bookPatchesUnsub || !db || !appId) return;
    try {
        const q = query(getBookPatchesCollection(), where('isBookPatch', '==', true));
        let initialized = false;
        bookPatchesUnsub = onSnapshot(q, (snap) => {
            let changed = false;
            snap.docChanges().forEach((change) => {
                if (change.type === 'removed') {
                    if (liveBookPatchesMap.delete(change.doc.id)) changed = true;
                } else {
                    liveBookPatchesMap.set(change.doc.id, { id: change.doc.id, ...change.doc.data() });
                    changed = true;
                }
            });
            if (!initialized) {
                initialized = true;
                if (baseBookGroupsSnapshot && changed) {
                    rebuildPatchedBookGroups(true);
                }
                return;
            }
            if (changed && baseBookGroupsSnapshot) {
                rebuildPatchedBookGroups(true);
            }
        }, (err) => {
            console.warn('[bookService] Live patches listener warning:', err?.message || err);
        });
    } catch (_) {}
}

/**
 * Publishes an atomic live Firestore patch for any Admin edit/addition/deletion
 * across Book Groups, Books, Chapters, Lessons, or Lesson Vocabulary.
 * All users immediately receive this patch over their cached base snapshot.
 */
export const publishBookLivePatch = async ({
    patchType,
    groupId,
    bookId = null,
    chapterId = null,
    lessonId = null,
    data = null,
    isDeleted = false
}) => {
    if (!patchType || !groupId) return;
    const patchId = buildBookPatchId({ patchType, groupId, bookId, chapterId, lessonId });
    const cleanData = data ? stripHeavyBookFields(data) : null;
    const payload = {
        isBookPatch: true,
        patchType,
        groupId,
        bookId: bookId || null,
        chapterId: chapterId || null,
        lessonId: lessonId || null,
        data: cleanData,
        isDeleted: Boolean(isDeleted),
        updatedAt: Date.now()
    };

    // Clear any stale localStorage group cache for this group so authoritative live patches always win
    try {
        const stored = localStorage.getItem(EDITED_BOOKS_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed && parsed[groupId]) {
                delete parsed[groupId];
                localStorage.setItem(EDITED_BOOKS_KEY, JSON.stringify(parsed));
            }
        }
    } catch (_) {}

    // Update RAM immediately so local navigation sees the latest state without waiting
    liveBookPatchesMap.set(patchId, { id: patchId, ...payload });
    if (baseBookGroupsSnapshot) {
        rebuildPatchedBookGroups(true);
    }

    if (!db || !appId) return;
    try {
        await setDoc(doc(db, `artifacts/${appId}/bookVocabUpdates`, patchId), payload, { merge: false });
    } catch (err) {
        console.warn('[bookService] Failed to publish live book patch:', err?.message || err);
    }
};

export const deepMergeBookGroups = (baseGroups, overrideGroups) => {
    const groupMap = new Map();

    // 1. Index base groups (which have all pre-compiled rich chapters and vocabulary)
    if (Array.isArray(baseGroups)) {
        baseGroups.forEach(g => {
            if (g) {
                const key = g.id || (g.name || '').trim().toLowerCase();
                groupMap.set(key, JSON.parse(JSON.stringify(g)));
            }
        });
    }

    // 2. Merge overrides (Firestore / CDN)
    if (Array.isArray(overrideGroups)) {
        overrideGroups.forEach(oGroup => {
            if (!oGroup) return;
            const key = oGroup.id || (oGroup.name || '').trim().toLowerCase();
            if (!groupMap.has(key)) {
                groupMap.set(key, JSON.parse(JSON.stringify(oGroup)));
            } else {
                const existing = groupMap.get(key);
                // Merge group-level fields
                const { books: oBooks, ...groupMeta } = oGroup;
                Object.assign(existing, groupMeta);

                // Merge books inside this group
                if (Array.isArray(oBooks) && oBooks.length > 0) {
                    const bookMap = new Map();
                    (existing.books || []).forEach(b => {
                        const bKey = b.id || (b.name || '').trim().toLowerCase();
                        bookMap.set(bKey, b);
                    });

                    oBooks.forEach(oBook => {
                        if (!oBook) return;
                        const bKey = oBook.id || (oBook.name || '').trim().toLowerCase();
                        if (!bookMap.has(bKey)) {
                            bookMap.set(bKey, oBook);
                        } else {
                            const existingBook = bookMap.get(bKey);
                            const { chapters: oChapters, ...bookMeta } = oBook;
                            Object.assign(existingBook, bookMeta);

                            if (Array.isArray(oChapters) && oChapters.length > 0) {
                                const chapterMap = new Map();
                                (existingBook.chapters || []).forEach(ch => {
                                    const chKey = ch.id || (ch.name || '').trim().toLowerCase();
                                    chapterMap.set(chKey, ch);
                                });

                                oChapters.forEach(oChapter => {
                                    if (!oChapter) return;
                                    const chKey = oChapter.id || (oChapter.name || '').trim().toLowerCase();
                                    if (!chapterMap.has(chKey)) {
                                        chapterMap.set(chKey, oChapter);
                                    } else {
                                        const existingChapter = chapterMap.get(chKey);
                                        const { lessons: oLessons, ...chapterMeta } = oChapter;
                                        Object.assign(existingChapter, chapterMeta);

                                        if (Array.isArray(oLessons) && oLessons.length > 0) {
                                            const lessonMap = new Map();
                                            (existingChapter.lessons || []).forEach(ls => {
                                                const lsKey = ls.id || (ls.name || '').trim().toLowerCase();
                                                lessonMap.set(lsKey, ls);
                                            });

                                            oLessons.forEach(oLesson => {
                                                if (!oLesson) return;
                                                const lsKey = oLesson.id || (oLesson.name || '').trim().toLowerCase();
                                                if (!lessonMap.has(lsKey)) {
                                                    lessonMap.set(lsKey, oLesson);
                                                } else {
                                                    const existingLesson = lessonMap.get(lsKey);
                                                    Object.assign(existingLesson, oLesson);
                                                    if (Array.isArray(oLesson.vocab) && oLesson.vocab.length > 0) {
                                                        existingLesson.vocab = oLesson.vocab;
                                                    }
                                                }
                                            });

                                            existingChapter.lessons = Array.from(lessonMap.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
                                        }
                                    }
                                });

                                existingBook.chapters = Array.from(chapterMap.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
                            }
                        }
                    });

                    existing.books = Array.from(bookMap.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
                }
            }
        });
    }

    return Array.from(groupMap.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
};

const BOOK_BUNDLE_VERSION = '20261217_v1';
let localBooksBundlePromise = null;

const fetchLocalBooksBundle = async (forceRefresh = false) => {
    if (!forceRefresh && localBooksBundlePromise) return localBooksBundlePromise;
    const url = forceRefresh
        ? `/data/books_data.json?v=${BOOK_BUNDLE_VERSION}&r=${Date.now()}`
        : `/data/books_data.json?v=${BOOK_BUNDLE_VERSION}`;
    const promise = fetch(url)
        .then(res => (res && res.ok ? res.json() : null))
        .catch(() => null);
    if (!forceRefresh) localBooksBundlePromise = promise;
    const data = await promise;
    if (!Array.isArray(data) || data.length === 0) {
        if (!forceRefresh) localBooksBundlePromise = null;
        return null;
    }
    return data;
};

const mergeWithLocalBundle = async (groups) => {
    try {
        const localData = await fetchLocalBooksBundle(false);
        if (Array.isArray(localData) && localData.length > 0) {
            return deepMergeBookGroups(localData, groups);
        }
    } catch (err) {
        console.warn('Could not merge local books bundle:', err);
    }
    return groups || [];
};

if (typeof window !== 'undefined') {
    window.addEventListener('cache-config-updated', () => {
        invalidateBookGroupsCache();
    });
}

/**
 * Fetches all book groups with books, chapters, and lessons.
 * Hierarchy: In-Memory RAM -> Firebase Storage CDN -> Local Bundled JSON -> Firestore Live DB
 * @param {boolean} forceRefresh - If true, bypasses cache and forces a fresh query.
 */
export const getSharedBookGroups = async (forceRefresh = false, forceLiveFirestore = false) => {
    let cacheConfig = null;
    try {
        cacheConfig = await getCacheConfig();
    } catch (e) {
        console.warn('Cache config fetch error in bookService:', e);
    }

    const currentExport = cacheConfig?.exportedAt || 0;
    const needsRefresh = forceRefresh || (currentExport && (!lastLoadedExportedAt || currentExport > lastLoadedExportedAt));

    if (needsRefresh) {
        baseBookGroupsSnapshot = null;
        cachedBookGroups = null;
        bookGroupsPromise = null;
    }

    if (cachedBookGroups && !needsRefresh && !forceLiveFirestore) return mergeEditedBookGroups(cachedBookGroups);
    if (bookGroupsPromise && !needsRefresh && !forceLiveFirestore) return bookGroupsPromise;

    const finalizeWithLivePatches = async (baseGroups, deltaSince) => {
        baseBookGroupsSnapshot = baseGroups;
        currentBooksDeltaSince = Math.max(0, Number(deltaSince || 0));
        await fetchBookLivePatches(currentBooksDeltaSince);
        rebuildPatchedBookGroups(false);
        startBookPatchesListener();
        return mergeEditedBookGroups(cachedBookGroups);
    };

    bookGroupsPromise = (async () => {
        const fetchFromFirestoreFallback = async () => {
            try {
                console.log('Fetching shared book groups from Firestore live database...');
                const COLLECTION = 'bookGroups';
                const groupsSnap = await getDocs(collection(db, COLLECTION));

                const groups = await Promise.all(groupsSnap.docs.map(async (groupDoc) => {
                    const group = { id: groupDoc.id, ...groupDoc.data(), books: [] };

                    // Fetch books inside this group
                    const booksSnap = await getDocs(collection(db, COLLECTION, groupDoc.id, 'books'));

                    group.books = await Promise.all(booksSnap.docs.map(async (bookDoc) => {
                        const book = { id: bookDoc.id, ...bookDoc.data(), chapters: [] };

                        // Fetch chapters inside this book
                        const chaptersSnap = await getDocs(collection(db, COLLECTION, groupDoc.id, 'books', bookDoc.id, 'chapters'));

                        book.chapters = await Promise.all(chaptersSnap.docs.map(async (chapterDoc) => {
                            const chapter = { id: chapterDoc.id, ...chapterDoc.data(), lessons: [] };

                            // Fetch lessons inside this chapter
                            const lessonsSnap = await getDocs(
                                collection(db, COLLECTION, groupDoc.id, 'books', bookDoc.id, 'chapters', chapterDoc.id, 'lessons')
                            );

                            chapter.lessons = lessonsSnap.docs.map(lessonDoc => ({
                                id: lessonDoc.id,
                                _docPath: lessonDoc.ref.path,
                                ...lessonDoc.data()
                            })).sort((a, b) => (a.order || 0) - (b.order || 0));

                            return chapter;
                        }));

                        book.chapters.sort((a, b) => (a.order || 0) - (b.order || 0));
                        return book;
                    }));

                    group.books.sort((a, b) => (a.order || 0) - (b.order || 0));
                    return group;
                }));

                groups.sort((a, b) => (a.order || 0) - (b.order || 0));
                const merged = await mergeWithLocalBundle(groups);
                cachedBookGroups = merged;
                lastLoadedExportedAt = currentExport || null;
                return cachedBookGroups;
            } catch (fsErr) {
                console.error('Error loading shared book groups from Firestore fallback:', fsErr);
                try {
                    const localOnly = await mergeWithLocalBundle([]);
                    if (localOnly && localOnly.length > 0) {
                        cachedBookGroups = localOnly;
                        return cachedBookGroups;
                    }
                } catch (_) { }
                bookGroupsPromise = null;
                throw fsErr;
            }
        };

        const checkIsAdmin = () => {
            try {
                if (typeof window !== 'undefined' && window.__QUIZKI_IS_ADMIN__) return true;
                if (import.meta.env.DEV) return true;
                const adminCache = sessionStorage.getItem('quizki_is_admin');
                if (adminCache === 'true') return true;
                const profile = JSON.parse(localStorage.getItem('quizki-profile') || '{}');
                if (profile?.isAdmin || profile?.role === 'admin') return true;
            } catch (_) { }
            return false;
        };

        if (forceLiveFirestore) {
            const fsResult = await fetchFromFirestoreFallback();
            return finalizeWithLivePatches(fsResult, 0);
        }

        // 1. Try Firebase Storage CDN if available
        if (cacheConfig && cacheConfig.booksUrl) {
            try {
                console.log('Fetching shared book groups from Firebase Storage CDN...');
                const urlWithBuster = cacheConfig.booksUrl.includes('?')
                    ? `${cacheConfig.booksUrl}&t=${cacheConfig.exportedAt || Date.now()}`
                    : `${cacheConfig.booksUrl}?t=${cacheConfig.exportedAt || Date.now()}`;
                const dataRes = await fetch(urlWithBuster);
                if (dataRes && dataRes.ok) {
                    const data = await dataRes.json();
                    if (Array.isArray(data) && data.length > 0) {
                        const merged = await mergeWithLocalBundle(data);
                        lastLoadedExportedAt = currentExport || null;
                        // Only skip patches older than dedicated booksExportedAt (legacy cacheConfig uses 0 so no patch is ever missed)
                        const booksDeltaSince = cacheConfig?.booksExportedAt
                            ? Math.max(0, Number(cacheConfig.booksExportedAt) - 60000)
                            : 0;
                        return finalizeWithLivePatches(merged, booksDeltaSince);
                    }
                }
            } catch (cdnErr) {
                console.warn('CDN fetch for books failed, falling back to local bundle / Firestore...', cdnErr);
            }
        }

        // 2. Try Local Bundle file /data/books_data.json (browser-cached by version!)
        try {
            console.log('Fetching shared book groups from local bundle (/data/books_data.json)...');
            const data = await fetchLocalBooksBundle(Boolean(forceRefresh));
            if (Array.isArray(data) && data.length > 0) {
                lastLoadedExportedAt = null;
                return finalizeWithLivePatches(data, 0);
            }
        } catch (localErr) {
            console.warn('Local bundle fetch for books failed, falling back to Firestore...', localErr);
        }

        // 3. Last Resort Fallback: Firestore live database query
        try {
            console.log('Fetching shared book groups from Firestore live database fallback...');
            const fsResult = await fetchFromFirestoreFallback();
            return finalizeWithLivePatches(fsResult, 0);
        } catch (fsErr) {
            console.warn('Firestore fallback failed:', fsErr);
        }

        throw new Error('All data sources for books failed');
    })();

    const result = await bookGroupsPromise;
    return mergeEditedBookGroups(result);
};

const EDITED_BOOKS_KEY = 'quizki_edited_book_groups';

export const getEditedBookGroupsMap = () => {
    try {
        const stored = localStorage.getItem(EDITED_BOOKS_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        return {};
    }
};

const stripHeavyFields = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(stripHeavyFields);

    const clean = {};
    for (const key in obj) {
        if (key === 'audioBase64' || key === 'imageBase64') {
            continue; // Skip heavy base64 data to save localStorage quota
        }
        clean[key] = stripHeavyFields(obj[key]);
    }
    return clean;
};

export const updateEditedBookGroupLocalCache = (groupData) => {
    try {
        if (!groupData || !groupData.id) return;
        const currentMap = getEditedBookGroupsMap();

        // Strip heavy base64 audio/images before saving to localStorage
        const cleanGroup = stripHeavyFields(groupData);

        currentMap[cleanGroup.id] = {
            ...(currentMap[cleanGroup.id] || {}),
            ...cleanGroup,
            updatedAt: Date.now()
        };

        // Prune older cached groups if map exceeds 2 entries
        const groupIds = Object.keys(currentMap);
        if (groupIds.length > 2) {
            groupIds.sort((a, b) => (currentMap[b]?.updatedAt || 0) - (currentMap[a]?.updatedAt || 0));
            const toKeep = groupIds.slice(0, 2);
            Object.keys(currentMap).forEach(id => {
                if (!toKeep.includes(id)) delete currentMap[id];
            });
        }

        try {
            localStorage.setItem(EDITED_BOOKS_KEY, JSON.stringify(currentMap));
        } catch (_) {
            // Silently clear item if browser quota is strictly full.
            // Admin reads directly from live Firestore DB so no data is ever lost.
            try { localStorage.removeItem(EDITED_BOOKS_KEY); } catch (__) { }
        }
    } catch (_) {
        // Ignore cache errors silently: Firestore remains authoritative
    }
};

export const mergeEditedBookGroups = (groups) => {
    if (!Array.isArray(groups)) return groups;
    const editedMap = getEditedBookGroupsMap();
    if (Object.keys(editedMap).length === 0) return groups;

    let hasCleaned = false;
    const result = groups
        .filter(group => !editedMap[group.id]?.isDeleted)
        .map(group => {
            const editedGroup = editedMap[group.id];
            if (editedGroup) {
                // If incoming group from Firestore/CDN is fresher, discard stale local cache
                if (group.updatedAt && editedGroup.updatedAt && group.updatedAt >= editedGroup.updatedAt) {
                    delete editedMap[group.id];
                    hasCleaned = true;
                    return group;
                }
                const [merged] = deepMergeBookGroups([group], [editedGroup]);
                return merged || group;
            }
            return group;
        });

    if (hasCleaned) {
        try { localStorage.setItem(EDITED_BOOKS_KEY, JSON.stringify(editedMap)); } catch (_) { }
    }

    return result;
};

/**
 * Returns the currently cached book groups synchronously, or null if not yet loaded.
 */
export const getCachedBookGroups = () => {
    if (!cachedBookGroups) return null;
    return mergeEditedBookGroups(cachedBookGroups);
};

/**
 * Invalidates the in-memory cache.
 */
export const invalidateBookGroupsCache = () => {
    baseBookGroupsSnapshot = null;
    cachedBookGroups = null;
    bookGroupsPromise = null;
    lastLoadedExportedAt = null;
    if (bookPatchesUnsub) {
        try { bookPatchesUnsub(); } catch (_) {}
        bookPatchesUnsub = null;
    }
};

/**
 * Updates a specific lesson's vocabulary in the in-memory cache directly.
 */
export const updateBookLessonVocabInMemory = (groupId, bookId, chapterId, lessonId, newVocab) => {
    if (!cachedBookGroups || !Array.isArray(cachedBookGroups)) return;
    for (const g of cachedBookGroups) {
        if (g.id === groupId) {
            for (const b of (g.books || [])) {
                if (b.id === bookId) {
                    for (const c of (b.chapters || [])) {
                        if (c.id === chapterId) {
                            for (const l of (c.lessons || [])) {
                                if (l.id === lessonId) {
                                    l.vocab = newVocab;
                                    return;
                                }
                            }
                        }
                    }
                }
            }
        }
    }
};

export const syncBooksToCDN = async () => {
    const COLLECTION = 'bookGroups';
    const groupsSnap = await getDocs(collection(db, COLLECTION));
    const groups = await Promise.all(groupsSnap.docs.map(async (groupDoc) => {
        const group = { id: groupDoc.id, ...groupDoc.data(), books: [] };
        const booksSnap = await getDocs(collection(db, COLLECTION, groupDoc.id, 'books'));
        group.books = await Promise.all(booksSnap.docs.map(async (bookDoc) => {
            const book = { id: bookDoc.id, ...bookDoc.data(), chapters: [] };
            const chaptersSnap = await getDocs(collection(db, COLLECTION, groupDoc.id, 'books', bookDoc.id, 'chapters'));
            book.chapters = await Promise.all(chaptersSnap.docs.map(async (chapterDoc) => {
                const chapter = { id: chapterDoc.id, ...chapterDoc.data(), lessons: [] };
                const lessonsSnap = await getDocs(collection(db, COLLECTION, groupDoc.id, 'books', bookDoc.id, 'chapters', chapterDoc.id, 'lessons'));
                chapter.lessons = lessonsSnap.docs.map(lessonDoc => ({ id: lessonDoc.id, _docPath: lessonDoc.ref.path, ...lessonDoc.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
                return chapter;
            }));
            book.chapters.sort((a, b) => (a.order || 0) - (b.order || 0));
            return book;
        }));
        group.books.sort((a, b) => (a.order || 0) - (b.order || 0));
        return group;
    }));
    groups.sort((a, b) => (a.order || 0) - (b.order || 0));
    const mergedRaw = await mergeWithLocalBundle(groups);
    const activePatches = await fetchBookLivePatches(0);
    const mergedGroups = applyBookLivePatches(mergedRaw, activePatches);

    const blob = new Blob([JSON.stringify(mergedGroups)], { type: 'application/json' });
    const fileRef = ref(storage, `cache/${appId}/books_data.json`);
    await uploadBytes(fileRef, blob);
    const booksUrl = await getDownloadURL(fileRef);
    const exportedAt = Date.now();

    await setDoc(doc(db, `artifacts/${appId}/settings/cacheConfig`), { booksUrl, booksExportedAt: exportedAt, exportedAt }, { merge: true });
    baseBookGroupsSnapshot = mergedGroups;
    currentBooksDeltaSince = exportedAt;
    cachedBookGroups = mergedGroups;
    lastLoadedExportedAt = exportedAt;
    window.dispatchEvent(new CustomEvent('cache-config-updated'));
    return { booksUrl, exportedAt };
};
