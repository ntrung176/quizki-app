// grammarService.js — Firestore CRUD for Grammar module
import { doc, getDoc, updateDoc, deleteDoc, collection, addDoc, getDocs, onSnapshot, serverTimestamp, writeBatch, setDoc, query, where } from 'firebase/firestore'
import { db, appId } from '../config/firebase';
import { getCacheConfig } from './cacheConfigService';
import { cleanFirestoreData } from './firestoreHelpers';
import { safeSetLocalStorage } from './storageCleanup';
import { isSrsCardDue, isKanjiMastered, getLearnAheadLimitMs, parseNextReviewMs } from './srs';
import { applyGrammarLiveDeltas, mergeGrammarPointRecord } from './grammarDeltaHelper';

const sanitizeGrammarPointForFirestore = (data) => {
    if (!data || typeof data !== 'object') return {};
    const copy = { ...data };
    // Remove UI-only join/breadcrumb metadata that should not be persisted in Firestore doc
    delete copy.textbook;
    delete copy.lesson;
    delete copy.textbookTitle;
    delete copy.lessonTitle;
    delete copy.docPath;
    return cleanFirestoreData(copy) || {};
};

// ============== PATHS ==============
const textbooksPath = () => `artifacts/${appId}/grammarTextbooks`;
const lessonsPath = (textbookId) => `artifacts/${appId}/grammarTextbooks/${textbookId}/lessons`;
const grammarPointsPath = (textbookId, lessonId) => `artifacts/${appId}/grammarTextbooks/${textbookId}/lessons/${lessonId}/points`;
const masterGrammarPath = () => grammarPointsPath('master_bank', 'master_lesson');

// ============== CDN CACHE + LIVE FIRESTORE DELTA OVERLAY ==============
let baseGrammarDataSnapshot = null;
let cachedGrammarData = null;
let grammarPromise = null;
let lastLoadedExportedAt = null;
let liveGrammarDeltasMap = new Map();
let grammarDeltaUnsub = null;

let cachedSharedGrammarPointsList = null;
let grammarPointsListPromise = null;

export const clearSharedGrammarPointsListCache = () => {
    cachedSharedGrammarPointsList = null;
    grammarPointsListPromise = null;
};

// SWR / Firestore fallback caches
let textbooksCache = null;
let textbooksListeners = new Set();
let textbooksUnsub = null;

const lessonsCache = {}; // textbookId -> lessons array
const lessonsListeners = {}; // textbookId -> Set of callbacks
const lessonsUnsubs = {}; // textbookId -> unsub function

const pointsCache = {}; // "textbookId/lessonId" -> points array
const pointsListeners = {}; // "textbookId/lessonId" -> Set of callbacks
const pointsUnsubs = {}; // "textbookId/lessonId" -> unsub function

const rebuildGrammarDataWithDeltas = (dispatchEvent = false) => {
    if (!baseGrammarDataSnapshot) return cachedGrammarData;
    const merged = applyGrammarLiveDeltas(baseGrammarDataSnapshot, Array.from(liveGrammarDeltasMap.values()));

    // Apply any fresher localStorage edits on top (skipped if Firestore delta is newer or tombstoned)
    const editedMap = getEditedGrammarMap();
    const deletedSet = getDeletedGrammarIds();
    if (Array.isArray(merged) && (Object.keys(editedMap).length > 0 || deletedSet.size > 0)) {
        merged.forEach(textbook => {
            (textbook.lessons || []).forEach(lesson => {
                if (Array.isArray(lesson.points)) {
                    lesson.points = lesson.points
                        .filter(p => p && !deletedSet.has(p.id) && !p._deleted && !p.isDeleted)
                        .map(p => {
                            const localEd = editedMap[p.id];
                            if (!localEd) return p;
                            const fsTs = Number(p.updatedAtMs || 0);
                            const localTs = Number(localEd.updatedAt || 0);
                            return fsTs > localTs ? p : mergeGrammarPointRecord(p, localEd);
                        });
                }
                if (Array.isArray(lesson.grammarPoints)) {
                    lesson.grammarPoints = lesson.grammarPoints
                        .filter(p => p && !deletedSet.has(p.id) && !p._deleted && !p.isDeleted)
                        .map(p => {
                            const localEd = editedMap[p.id];
                            if (!localEd) return p;
                            const fsTs = Number(p.updatedAtMs || 0);
                            const localTs = Number(localEd.updatedAt || 0);
                            return fsTs > localTs ? p : mergeGrammarPointRecord(p, localEd);
                        });
                }
            });
            if (Array.isArray(textbook.grammarPoints)) {
                textbook.grammarPoints = textbook.grammarPoints
                    .filter(p => p && !deletedSet.has(p.id) && !p._deleted && !p.isDeleted)
                    .map(p => {
                        const localEd = editedMap[p.id];
                        if (!localEd) return p;
                        const fsTs = Number(p.updatedAtMs || 0);
                        const localTs = Number(localEd.updatedAt || 0);
                        return fsTs > localTs ? p : mergeGrammarPointRecord(p, localEd);
                    });
            }
        });
    }

    cachedGrammarData = merged;
    clearSharedGrammarPointsListCache();

    // Propagate updates to any active lesson grammar subscribers immediately
    if (dispatchEvent && Array.isArray(cachedGrammarData)) {
        Object.keys(pointsListeners).forEach((key) => {
            const [tbId, lsId] = key.split('/');
            const tb = cachedGrammarData.find(t => t.id === tbId);
            const ls = tb?.lessons?.find(l => l.id === lsId);
            if (ls && Array.isArray(ls.points)) {
                const sorted = sortGrammarPointsByCreationTime(ls.points);
                pointsCache[key] = sorted;
                pointsListeners[key]?.forEach(cb => { try { cb(sorted); } catch (_) {} });
            }
        });
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('grammar-cache-updated'));
        }
    }
    return cachedGrammarData;
};

async function fetchGrammarDeltasFromFirestore(sinceMs = 0) {
    if (!db || !appId) return [];
    try {
        const threshold = Math.max(0, Number(sinceMs || 0));
        const q = query(collection(db, masterGrammarPath()), where('updatedAtMs', '>', threshold));
        const snap = await getDocs(q);
        snap.docs.forEach((d) => {
            liveGrammarDeltasMap.set(d.id, { id: d.id, ...d.data() });
        });
        return Array.from(liveGrammarDeltasMap.values());
    } catch (err) {
        console.warn('[grammarService] Live delta fetch warning:', err?.message || err);
        return [];
    }
}

function startGrammarDeltaListener(sinceMs = 0) {
    if (grammarDeltaUnsub || !db || !appId) return;
    try {
        const threshold = Math.max(0, Number(sinceMs || 0));
        const q = query(collection(db, masterGrammarPath()), where('updatedAtMs', '>', threshold));
        let initialized = false;
        grammarDeltaUnsub = onSnapshot(q, (snap) => {
            let changed = false;
            snap.docChanges().forEach((change) => {
                if (change.type === 'removed') {
                    if (liveGrammarDeltasMap.delete(change.doc.id)) changed = true;
                } else {
                    liveGrammarDeltasMap.set(change.doc.id, { id: change.doc.id, ...change.doc.data() });
                    changed = true;
                }
            });
            if (!initialized) {
                initialized = true;
                if (changed && baseGrammarDataSnapshot) {
                    rebuildGrammarDataWithDeltas(true);
                }
                return;
            }
            if (changed && baseGrammarDataSnapshot) {
                rebuildGrammarDataWithDeltas(true);
            }
        }, (err) => {
            console.warn('[grammarService] Live delta listener warning:', err?.message || err);
        });
    } catch (_) {}
}

export const invalidateGrammarCache = () => {
    baseGrammarDataSnapshot = null;
    cachedGrammarData = null;
    grammarPromise = null;
    lastLoadedExportedAt = null;
    if (grammarDeltaUnsub) {
        try { grammarDeltaUnsub(); } catch (_) {}
        grammarDeltaUnsub = null;
    }
    clearSharedGrammarPointsListCache();
};

if (typeof window !== 'undefined') {
    window.addEventListener('cache-config-updated', invalidateGrammarCache);
}

export const getSharedGrammarData = async (forceRefresh = false) => {
    let cacheConfig = null;
    try {
        cacheConfig = await getCacheConfig();
    } catch (e) {
        console.warn('Cache config fetch error in grammarService:', e);
    }
    const currentExport = cacheConfig?.exportedAt || 0;
    const needsRefresh = forceRefresh || (currentExport && (!lastLoadedExportedAt || currentExport > lastLoadedExportedAt));

    if (needsRefresh) {
        cachedGrammarData = null;
        grammarPromise = null;
        clearSharedGrammarPointsListCache();
    }

    if (cachedGrammarData && !needsRefresh) return cachedGrammarData;
    if (grammarPromise && !needsRefresh) return grammarPromise;

    grammarPromise = (async () => {
        try {
            console.log('Fetching shared grammar data...');
            let data = null;
            let usedCdn = false;

            // 1. Try Firebase Storage CDN first if available in cacheConfig
            if (cacheConfig && cacheConfig.grammarUrl) {
                try {
                    console.log('Using Firebase Storage CDN for Grammar cache');
                    const urlWithBuster = cacheConfig.grammarUrl.includes('?')
                        ? `${cacheConfig.grammarUrl}&t=${cacheConfig.exportedAt || Date.now()}`
                        : `${cacheConfig.grammarUrl}?t=${cacheConfig.exportedAt || Date.now()}`;
                    const res = await fetch(urlWithBuster);
                    if (res && res.ok) {
                        const json = await res.json();
                        const pointCount = Array.isArray(json)
                            ? json.reduce((sum, tb) => sum + (tb.lessons || []).reduce((lSum, ls) => lSum + (ls.points?.length || ls.grammarPoints?.length || 0), 0) + (tb.grammarPoints?.length || 0), 0)
                            : 0;
                        if (pointCount >= 500) {
                            data = json;
                            usedCdn = true;
                        }
                    }
                } catch (cdnErr) {
                    console.warn('CDN grammar fetch failed, falling back to local bundle:', cdnErr);
                }
            }

            // 2. Try local bundle files /data/grammar_data.json fallback
            if (!data) {
                try {
                    const dataRes = await fetch(`/data/grammar_data.json?t=${Date.now()}`);
                    if (dataRes && dataRes.ok) {
                        const json = await dataRes.json();
                        const pointCount = Array.isArray(json)
                            ? json.reduce((sum, tb) => sum + (tb.lessons || []).reduce((lSum, ls) => lSum + (ls.points?.length || ls.grammarPoints?.length || 0), 0) + (tb.grammarPoints?.length || 0), 0)
                            : 0;
                        if (pointCount >= 500) {
                            data = json;
                        }
                    }
                } catch (localErr) {
                    console.warn('Local bundle grammar fetch failed:', localErr);
                }
            }

            // 3. Fallback to live Firestore if both CDN and local bundle fail
            if (!data) {
                console.log('Falling back to Firestore for grammar textbooks...');
                const textbooksSnap = await getDocs(collection(db, textbooksPath()));
                data = await Promise.all(textbooksSnap.docs.map(async (tbDoc) => {
                    const tb = { id: tbDoc.id, ...tbDoc.data(), lessons: [] };
                    const lessonsSnap = await getDocs(collection(db, lessonsPath(tbDoc.id)));
                    tb.lessons = await Promise.all(lessonsSnap.docs.map(async (lessonDoc) => {
                        const lesson = { id: lessonDoc.id, ...lessonDoc.data(), points: [] };
                        const pointsSnap = await getDocs(collection(db, grammarPointsPath(tbDoc.id, lessonDoc.id)));
                        lesson.points = pointsSnap.docs.map(pDoc => ({ id: pDoc.id, ...pDoc.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
                        return lesson;
                    }));
                    tb.lessons.sort((a, b) => (a.order || 0) - (b.order || 0));
                    return tb;
                }));
            }

            if (!data) throw new Error('No grammar data available from CDN, local bundle, or Firestore');

            baseGrammarDataSnapshot = data;
            lastLoadedExportedAt = currentExport || null;
            const grammarDeltaSince = usedCdn && cacheConfig?.grammarExportedAt
                ? Math.max(0, Number(cacheConfig.grammarExportedAt) - 60000)
                : 0;
            await fetchGrammarDeltasFromFirestore(grammarDeltaSince);
            rebuildGrammarDataWithDeltas(false);
            startGrammarDeltaListener(grammarDeltaSince);
            return cachedGrammarData;
        } catch (e) {
            console.error('Grammar load failed:', e);
            grammarPromise = null;
            return null;
        }
    })();

    return grammarPromise;
};

// ============== TEXTBOOKS ==============

export const subscribeTextbooks = (callback, isAdmin = false) => {
    // Try CDN / local bundle first
    (async () => {
        try {
            const data = await getSharedGrammarData();
            if (data && data.length > 0) {
                if (!textbooksCache || textbooksCache.length === 0) {
                    callback(data);
                }
            }
        } catch (e) {
            console.warn('CDN subscribeTextbooks failed:', e);
        }
    })();

    // Return cached textbooks immediately if available (instant page transition)
    if (textbooksCache && textbooksCache.length > 0) {
        callback(textbooksCache);
    }

    textbooksListeners.add(callback);

    if (!textbooksUnsub) {
        const colRef = collection(db, textbooksPath());
        textbooksUnsub = onSnapshot(colRef, async (snapshot) => {
            const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            items.sort((a, b) => (a.order || 0) - (b.order || 0));

            const cdnData = await getSharedGrammarData().catch(() => null);
            let finalItems = items;
            if ((!items || items.length === 0 || (items.length === 1 && items[0].id === 'master_bank')) && cdnData && cdnData.length > 0) {
                finalItems = cdnData;
            } else if (items.length > 0 && cdnData && cdnData.length > 0) {
                const seen = new Set(items.map(i => i.id));
                const extras = cdnData.filter(tb => !seen.has(tb.id));
                finalItems = [...items, ...extras];
            }

            textbooksCache = finalItems;
            textbooksListeners.forEach(cb => cb(finalItems));
        }, async (err) => {
            console.error('Subscribe textbooks error, using CDN fallback:', err);
            const cdnData = await getSharedGrammarData().catch(() => null);
            textbooksListeners.forEach(cb => cb(cdnData || []));
        });
    }

    return () => {
        textbooksListeners.delete(callback);
        if (textbooksListeners.size === 0 && textbooksUnsub) {
            textbooksUnsub();
            textbooksUnsub = null;
            textbooksCache = null;
        }
    };
};

export const addTextbook = async (data, adminUserId) => {
    try {
        clearSharedGrammarPointsListCache();
        const colRef = collection(db, textbooksPath());
        const snap = await getDocs(colRef);
        const cleaned = cleanFirestoreData(data) || {};
        const docRef = await addDoc(colRef, {
            ...cleaned,
            order: snap.size,
            createdAt: serverTimestamp(),
            createdBy: adminUserId,
        });
        return { success: true, id: docRef.id };
    } catch (e) {
        console.error('Add textbook error:', e);
        return { success: false, error: e.message };
    }
};

export const updateTextbook = async (textbookId, data) => {
    try {
        clearSharedGrammarPointsListCache();
        const cleaned = cleanFirestoreData(data) || {};
        await updateDoc(doc(db, textbooksPath(), textbookId), { ...cleaned, updatedAt: serverTimestamp() });
        return true;
    } catch (e) {
        console.error('Update textbook error:', e);
        return false;
    }
};

export const deleteTextbook = async (textbookId) => {
    try {
        clearSharedGrammarPointsListCache();
        // Delete all lessons + grammar points first
        const lessonsSnap = await getDocs(collection(db, lessonsPath(textbookId)));
        const deleteRefs = [];
        for (const lessonDoc of lessonsSnap.docs) {
            const gpSnap = await getDocs(collection(db, grammarPointsPath(textbookId, lessonDoc.id)));
            gpSnap.docs.forEach(gpDoc => deleteRefs.push(gpDoc.ref));
            deleteRefs.push(lessonDoc.ref);
        }
        deleteRefs.push(doc(db, textbooksPath(), textbookId));

        const batchSize = 500;
        for (let i = 0; i < deleteRefs.length; i += batchSize) {
            const batch = writeBatch(db);
            const chunk = deleteRefs.slice(i, i + batchSize);
            chunk.forEach(ref => batch.delete(ref));
            await batch.commit();
        }
        return true;
    } catch (e) {
        console.error('Delete textbook error:', e);
        return false;
    }
};

// ============== LESSONS ==============

export const subscribeLessons = (textbookId, callback, isAdmin = false) => {
    if (!textbookId) {
        callback([]);
        return () => { };
    }

    // Try CDN / local bundle first
    (async () => {
        try {
            const data = await getSharedGrammarData();
            if (data) {
                const tb = data.find(t => t.id === textbookId);
                if (tb && tb.lessons?.length > 0) {
                    if (!lessonsCache[textbookId] || lessonsCache[textbookId].length === 0) {
                        callback(tb.lessons);
                    }
                }
            }
        } catch (e) {
            console.warn('CDN subscribeLessons failed:', e);
        }
    })();

    // Return cached lessons immediately if available (instant page transition)
    if (lessonsCache[textbookId] && lessonsCache[textbookId].length > 0) {
        callback(lessonsCache[textbookId]);
    }

    if (!lessonsListeners[textbookId]) {
        lessonsListeners[textbookId] = new Set();
    }
    lessonsListeners[textbookId].add(callback);

    if (!lessonsUnsubs[textbookId]) {
        const colRef = collection(db, lessonsPath(textbookId));
        lessonsUnsubs[textbookId] = onSnapshot(colRef, async (snapshot) => {
            const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            items.sort((a, b) => (a.order || 0) - (b.order || 0));

            let finalItems = items;
            if ((!items || items.length === 0) && textbookId) {
                const cdnData = await getSharedGrammarData().catch(() => null);
                const tb = cdnData?.find(t => t.id === textbookId);
                if (tb && tb.lessons?.length > 0) {
                    finalItems = tb.lessons;
                }
            }

            lessonsCache[textbookId] = finalItems;
            if (lessonsListeners[textbookId]) {
                lessonsListeners[textbookId].forEach(cb => cb(finalItems));
            }
        }, async (err) => {
            console.error('Subscribe lessons error, using CDN fallback:', err);
            const cdnData = await getSharedGrammarData().catch(() => null);
            const tb = cdnData?.find(t => t.id === textbookId);
            if (lessonsListeners[textbookId]) {
                lessonsListeners[textbookId].forEach(cb => cb(tb?.lessons || []));
            }
        });
    }

    return () => {
        if (lessonsListeners[textbookId]) {
            lessonsListeners[textbookId].delete(callback);
            if (lessonsListeners[textbookId].size === 0) {
                if (lessonsUnsubs[textbookId]) {
                    lessonsUnsubs[textbookId]();
                    delete lessonsUnsubs[textbookId];
                }
                delete lessonsListeners[textbookId];
            }
        }
    };
};

export const addLesson = async (textbookId, data, adminUserId) => {
    try {
        clearSharedGrammarPointsListCache();
        const colRef = collection(db, lessonsPath(textbookId));
        const snap = await getDocs(colRef);
        const cleaned = cleanFirestoreData(data) || {};
        const docRef = await addDoc(colRef, {
            ...cleaned,
            order: snap.size,
            createdAt: serverTimestamp(),
            createdBy: adminUserId,
        });
        return { success: true, id: docRef.id };
    } catch (e) {
        console.error('Add lesson error:', e);
        return { success: false, error: e.message };
    }
};

export const updateLesson = async (textbookId, lessonId, data) => {
    try {
        clearSharedGrammarPointsListCache();
        const cleaned = cleanFirestoreData(data) || {};
        await updateDoc(doc(db, lessonsPath(textbookId), lessonId), { ...cleaned, updatedAt: serverTimestamp() });
        return true;
    } catch (e) {
        console.error('Update lesson error:', e);
        return false;
    }
};

export const deleteLesson = async (textbookId, lessonId) => {
    try {
        clearSharedGrammarPointsListCache();
        const gpSnap = await getDocs(collection(db, grammarPointsPath(textbookId, lessonId)));
        const batch = writeBatch(db);
        gpSnap.docs.forEach(gpDoc => {
            batch.delete(gpDoc.ref);
        });
        batch.delete(doc(db, lessonsPath(textbookId), lessonId));
        await batch.commit();
        return true;
    } catch (e) {
        console.error('Delete lesson error:', e);
        return false;
    }
};

// ============== GRAMMAR POINTS ==============

export const subscribeGrammarPoints = (textbookId, lessonId, callback, isAdmin = false) => {
    if (!textbookId || !lessonId) {
        callback([]);
        return () => { };
    }

    const key = `${textbookId}/${lessonId}`;

    // Try CDN / local bundle first
    (async () => {
        try {
            const data = await getSharedGrammarData();
            if (data) {
                const tb = data.find(t => t.id === textbookId);
                if (tb) {
                    const ls = (tb.lessons || []).find(l => l.id === lessonId);
                    if (ls && ls.points?.length > 0) {
                        const editedMap = getEditedGrammarMap();
                        const deletedSet = getDeletedGrammarIds();
                        const points = sortGrammarPointsByCreationTime(
                            (ls.points || [])
                                .map(p => editedMap[p.id] ? { ...p, ...editedMap[p.id] } : p)
                                .filter(p => !deletedSet.has(p.id))
                        );
                        if (!pointsCache[key] || pointsCache[key].length === 0) {
                            callback(points);
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('CDN subscribeGrammarPoints failed:', e);
        }
    })();

    // Return cached points immediately if available (instant page transition)
    if (pointsCache[key] && pointsCache[key].length > 0) {
        callback(pointsCache[key]);
    }

    if (!pointsListeners[key]) {
        pointsListeners[key] = new Set();
    }
    pointsListeners[key].add(callback);

    if (!pointsUnsubs[key]) {
        const colRef = collection(db, grammarPointsPath(textbookId, lessonId));
        pointsUnsubs[key] = onSnapshot(colRef, async (snapshot) => {
            const deletedSet = getDeletedGrammarIds();
            const editedMap = getEditedGrammarMap();
            let items = snapshot.docs
                .map(d => {
                    const itemData = { id: d.id, ...d.data() };
                    return editedMap[d.id] ? { ...itemData, ...editedMap[d.id] } : itemData;
                })
                .filter(pt => !deletedSet.has(pt.id));

            if ((!items || items.length === 0) && textbookId && lessonId) {
                const cdnData = await getSharedGrammarData().catch(() => null);
                const tb = cdnData?.find(t => t.id === textbookId);
                const ls = tb?.lessons?.find(l => l.id === lessonId);
                if (ls && ls.points?.length > 0) {
                    items = (ls.points || [])
                        .map(p => editedMap[p.id] ? { ...p, ...editedMap[p.id] } : p)
                        .filter(p => !deletedSet.has(p.id));
                }
            }

            const sortedItems = sortGrammarPointsByCreationTime(items);
            pointsCache[key] = sortedItems;
            if (pointsListeners[key]) {
                pointsListeners[key].forEach(cb => cb(sortedItems));
            }
        }, async (err) => {
            console.error('Subscribe grammar points error, using CDN fallback:', err);
            const cdnData = await getSharedGrammarData().catch(() => null);
            const tb = cdnData?.find(t => t.id === textbookId);
            const ls = tb?.lessons?.find(l => l.id === lessonId);
            const fallbackPoints = sortGrammarPointsByCreationTime(ls?.points || []);
            if (pointsListeners[key]) {
                pointsListeners[key].forEach(cb => cb(fallbackPoints));
            }
        });
    }

    return () => {
        if (pointsListeners[key]) {
            pointsListeners[key].delete(callback);
            if (pointsListeners[key].size === 0) {
                if (pointsUnsubs[key]) {
                    pointsUnsubs[key]();
                    delete pointsUnsubs[key];
                }
                delete pointsListeners[key];
            }
        }
    };
};

export const addGrammarPoint = async (textbookId, lessonId, data, adminUserId) => {
    try {
        clearSharedGrammarPointsListCache();
        const colRef = collection(db, grammarPointsPath(textbookId, lessonId));
        const snap = await getDocs(colRef);
        const cleanPayload = sanitizeGrammarPointForFirestore(data);
        const now = Date.now();
        const docPayload = {
            ...cleanPayload,
            order: snap.size,
            textbookId,
            lessonId,
            _deleted: false,
            isDeleted: false,
            updatedAtMs: now,
            updatedAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            createdBy: adminUserId,
        };
        const docRef = await addDoc(colRef, docPayload);
        // Mirror to master_bank so live delta overlay immediately propagates to ALL users
        await setDoc(doc(db, masterGrammarPath(), docRef.id), { ...docPayload, id: docRef.id }, { merge: true }).catch(err => {
            console.warn('[grammarService] Mirror new grammar point to master_bank warning:', err?.message || err);
        });
        liveGrammarDeltasMap.set(docRef.id, { ...cleanPayload, id: docRef.id, order: snap.size, textbookId, lessonId, _deleted: false, isDeleted: false, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return { success: true, id: docRef.id };
    } catch (e) {
        console.error('Add grammar point error:', e);
        return { success: false, error: e.message };
    }
};

const EDITED_GRAMMAR_KEY = 'quizki_edited_grammar_points';

export const getEditedGrammarMap = () => {
    try {
        const stored = localStorage.getItem(EDITED_GRAMMAR_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        return {};
    }
};

export const updateEditedGrammarLocalCache = (pointId, data) => {
    try {
        const currentMap = getEditedGrammarMap();
        currentMap[pointId] = {
            ...(currentMap[pointId] || {}),
            ...data,
            id: pointId,
            updatedAt: Date.now()
        };
        safeSetLocalStorage(EDITED_GRAMMAR_KEY, JSON.stringify(currentMap));
    } catch (e) {
        console.error('Error saving edited grammar local cache:', e);
    }
};

export const clearEditedGrammarLocalCache = () => {
    try {
        localStorage.removeItem(EDITED_GRAMMAR_KEY);
    } catch (_) { }
};

const STANDARDIZED_GRAMMAR_KEY = 'quizki_standardized_grammar_ids';

export const getStandardizedGrammarIds = () => {
    try {
        const stored = localStorage.getItem(STANDARDIZED_GRAMMAR_KEY);
        return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (e) {
        return new Set();
    }
};

export const addStandardizedGrammarIds = (ids) => {
    try {
        const current = getStandardizedGrammarIds();
        ids.forEach(id => {
            if (id) current.add(id);
        });
        safeSetLocalStorage(STANDARDIZED_GRAMMAR_KEY, JSON.stringify(Array.from(current)));
    } catch (e) {
        console.error('Error saving standardized grammar IDs:', e);
    }
};

export const clearStandardizedGrammarIds = () => {
    try {
        localStorage.removeItem(STANDARDIZED_GRAMMAR_KEY);
    } catch (_) { }
};

export const updateGrammarPoint = async (textbookId, lessonId, grammarId, data) => {
    try {
        clearSharedGrammarPointsListCache();
        const now = Date.now();
        const updatedDoc = { ...data, id: grammarId, textbookId, lessonId, _deleted: false, isDeleted: false, updatedAtMs: now, updatedAt: now };
        if (data.isStandardized) {
            addStandardizedGrammarIds([grammarId]);
        }
        updateEditedGrammarLocalCache(grammarId, updatedDoc);

        const cleanPayload = sanitizeGrammarPointForFirestore(data);
        const firestoreWrite = {
            ...cleanPayload,
            id: grammarId,
            ...(textbookId && textbookId !== 'master_bank' && textbookId !== 'master' ? { textbookId } : {}),
            ...(lessonId && lessonId !== 'master_lesson' && lessonId !== 'master' ? { lessonId } : {}),
            _deleted: false,
            isDeleted: false,
            updatedAtMs: now,
            updatedAt: serverTimestamp()
        };

        const promises = [];
        if (textbookId && lessonId && textbookId !== 'master_bank' && textbookId !== 'master') {
            promises.push(setDoc(doc(db, grammarPointsPath(textbookId, lessonId), grammarId), firestoreWrite, { merge: true }));
        }
        promises.push(setDoc(doc(db, masterGrammarPath(), grammarId), firestoreWrite, { merge: true }));

        await Promise.all(promises);
        liveGrammarDeltasMap.set(grammarId, { ...cleanPayload, id: grammarId, textbookId, lessonId, _deleted: false, isDeleted: false, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return true;
    } catch (e) {
        console.error('Update grammar point error:', e);
        return false;
    }
};

const DELETED_GRAMMAR_KEY = 'quizki_deleted_grammar_ids';

export const getDeletedGrammarIds = () => {
    try {
        const stored = localStorage.getItem(DELETED_GRAMMAR_KEY);
        return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch (e) {
        return new Set();
    }
};

export const addDeletedGrammarIds = (ids) => {
    try {
        const current = getDeletedGrammarIds();
        ids.forEach(id => {
            if (id) current.add(id);
        });
        const arr = Array.from(current);
        safeSetLocalStorage(DELETED_GRAMMAR_KEY, JSON.stringify(arr));
    } catch (e) {
        console.error('Error saving deleted grammar IDs:', e);
    }
};

export const deleteGrammarPoint = async (textbookId, lessonId, grammarId) => {
    try {
        const now = Date.now();
        addDeletedGrammarIds([grammarId]);
        clearSharedGrammarPointsListCache();
        if (textbookId && lessonId && textbookId !== 'master' && textbookId !== 'master_bank') {
            await deleteDoc(doc(db, grammarPointsPath(textbookId, lessonId), grammarId)).catch(() => { });
        }
        // Write tombstone in master_bank (public-read / admin-write) so ALL users hide static/CDN deleted points immediately
        const tombstone = { id: grammarId, _deleted: true, isDeleted: true, updatedAtMs: now, updatedAt: serverTimestamp() };
        await setDoc(doc(db, masterGrammarPath(), grammarId), tombstone, { merge: true });
        liveGrammarDeltasMap.set(grammarId, { id: grammarId, _deleted: true, isDeleted: true, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return true;
    } catch (e) {
        console.error('Delete grammar point error:', e);
        addDeletedGrammarIds([grammarId]);
        return true;
    }
};

export const deleteGrammarPointsBatch = async (items) => {
    try {
        const now = Date.now();
        const ids = items.map(item => typeof item === 'string' ? item : item.id).filter(Boolean);
        addDeletedGrammarIds(ids);
        clearSharedGrammarPointsListCache();

        await Promise.all(items.map(item => {
            const gid = typeof item === 'string' ? item : item.id;
            const tb = typeof item === 'string' ? null : item.textbookId;
            const ls = typeof item === 'string' ? null : item.lessonId;
            const promises = [];
            if (tb && ls && tb !== 'master' && tb !== 'master_bank') {
                promises.push(deleteDoc(doc(db, grammarPointsPath(tb, ls), gid)).catch(() => { }));
            }
            promises.push(setDoc(doc(db, masterGrammarPath(), gid), {
                id: gid,
                _deleted: true,
                isDeleted: true,
                updatedAtMs: now,
                updatedAt: serverTimestamp()
            }, { merge: true }).catch(() => { }));
            liveGrammarDeltasMap.set(gid, { id: gid, _deleted: true, isDeleted: true, updatedAtMs: now });
            return Promise.all(promises);
        }));
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return true;
    } catch (e) {
        console.error('Batch delete grammar points error:', e);
        return false;
    }
};

// ============== FETCH SINGLE GRAMMAR POINT (for detail/practice) ==============

export const fetchGrammarPointById = async (grammarId, textbookId, lessonId) => {
    if (!grammarId) return null;
    const editedMap = getEditedGrammarMap();
    const localEdited = editedMap[grammarId];

    // 0. Instant in-memory check from cachedSharedGrammarPointsList (0ms latency!)
    if (cachedSharedGrammarPointsList && cachedSharedGrammarPointsList.length > 0) {
        const memFound = cachedSharedGrammarPointsList.find(pt => pt.id === grammarId);
        if (memFound) {
            const merged = localEdited ? { ...memFound, ...localEdited } : memFound;
            return {
                ...merged,
                textbookId: textbookId || memFound.textbookId || 'master',
                lessonId: lessonId || memFound.lessonId || 'master',
                textbook: memFound.textbook || { id: textbookId || 'master', title: memFound.textbookTitle || `Kho Ngữ Pháp (${memFound.level || 'N4'})`, titleVi: memFound.textbookTitle || `Kho Ngữ Pháp (${memFound.level || 'N4'})` },
                lesson: memFound.lesson || { id: lessonId || 'master', title: memFound.lessonTitle || 'Kho Ngữ Pháp Trung Tâm', meaning: 'Kho Ngữ Pháp Gốc' }
            };
        }
    }

    // 1. Try CDN / local bundle first (has canonical Mazii structure, connection, furigana)
    let cdnFound = null;
    try {
        const data = await getSharedGrammarData();
        if (data && Array.isArray(data)) {
            for (const textbook of data) {
                if (textbookId && textbook.id !== textbookId) continue;
                for (const lesson of textbook.lessons || []) {
                    if (lessonId && lesson.id !== lessonId) continue;
                    const found = (lesson.points || []).find(pt => pt.id === grammarId);
                    if (found) {
                        cdnFound = {
                            ...found,
                            textbookId: textbook.id,
                            lessonId: lesson.id,
                            textbook: { id: textbook.id, title: textbook.title, titleVi: textbook.titleVi, levels: textbook.levels, category: textbook.category, color: textbook.color },
                            lesson: { id: lesson.id, title: lesson.title, meaning: lesson.meaning, sectionLabel: lesson.sectionLabel, isPremium: lesson.isPremium }
                        };
                        break;
                    }
                }
                if (cdnFound) break;
            }
        }
    } catch (err) {
        console.warn("CDN lookup for grammar point failed:", err);
    }

    // 2. Try Master Bank query from Firestore with fast timeout
    try {
        const masterRef = doc(db, masterGrammarPath(), grammarId);
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 2500));
        const masterSnap = await Promise.race([getDoc(masterRef), timeoutPromise]);
        if (masterSnap && masterSnap.exists()) {
            const data = masterSnap.data();
            if (data?._deleted || data?.isDeleted) {
                return null;
            }
            const baseData = cdnFound ? mergeGrammarPointRecord(cdnFound, data) : data;
            const merged = localEdited && Number(data.updatedAtMs || 0) <= Number(localEdited.updatedAt || 0)
                ? mergeGrammarPointRecord(baseData, localEdited)
                : baseData;
            return {
                ...merged,
                id: masterSnap.id,
                textbookId: textbookId || cdnFound?.textbookId || 'master',
                lessonId: lessonId || cdnFound?.lessonId || 'master',
                textbook: cdnFound?.textbook || { id: 'master', title: `Kho Ngữ Pháp (${merged.level || 'N4'})`, titleVi: `Kho Ngữ Pháp (${merged.level || 'N4'})` },
                lesson: cdnFound?.lesson || { id: 'master', title: 'Kho Ngữ Pháp Trung Tâm', meaning: 'Kho Ngữ Pháp Gốc' }
            };
        }
    } catch (e) {
        // Fallback silently if master bank doc not found or timeout
    }

    if (cdnFound) {
        return localEdited ? { ...cdnFound, ...localEdited } : cdnFound;
    }

    // 3. Try points from full shared grammar list
    try {
        const sharedList = await getSharedGrammarPointsList();
        if (sharedList && sharedList.length > 0) {
            const found = sharedList.find(pt => pt.id === grammarId);
            if (found) {
                const merged = localEdited ? { ...found, ...localEdited } : found;
                return {
                    ...merged,
                    textbookId: textbookId || found.textbookId || 'master',
                    lessonId: lessonId || found.lessonId || 'master',
                    textbook: found.textbook || { id: textbookId || 'master', title: found.textbookTitle || `Kho Ngữ Pháp (${found.level || 'N4'})`, titleVi: found.textbookTitle || `Kho Ngữ Pháp (${found.level || 'N4'})` },
                    lesson: found.lesson || { id: lessonId || 'master', title: found.lessonTitle || 'Kho Ngữ Pháp Trung Tâm', meaning: 'Kho Ngữ Pháp Gốc' }
                };
            }
        }
    } catch (e) {
        console.warn("Shared list lookup failed:", e);
    }

    // 4. Try in-memory SWR pointsCache
    if (textbookId && lessonId) {
        const key = `${textbookId}/${lessonId}`;
        if (pointsCache[key]) {
            const found = pointsCache[key].find(pt => pt.id === grammarId);
            if (found) {
                const tbData = textbooksCache?.find(t => t.id === textbookId) || { id: textbookId };
                const lsData = lessonsCache[textbookId]?.find(l => l.id === lessonId) || { id: lessonId };
                return {
                    ...found,
                    textbookId,
                    lessonId,
                    textbook: tbData,
                    lesson: lsData
                };
            }
        }
    }

    // 5. Direct Firestore lookup if textbookId & lessonId are present with fast timeout
    try {
        if (textbookId && lessonId) {
            const gpRef = doc(db, grammarPointsPath(textbookId, lessonId), grammarId);
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 2500));
            const gpSnap = await Promise.race([getDoc(gpRef), timeoutPromise]);
            if (gpSnap && gpSnap.exists()) {
                let tbData = { id: textbookId };
                let lsData = { id: lessonId };
                try {
                    const tbSnap = await getDoc(doc(db, textbooksPath(), textbookId));
                    if (tbSnap.exists()) tbData = { id: textbookId, ...tbSnap.data() };
                    const lsSnap = await getDoc(doc(db, lessonsPath(textbookId), lessonId));
                    if (lsSnap.exists()) lsData = { id: lessonId, ...lsSnap.data() };
                } catch (_) {}
                return {
                    ...gpSnap.data(),
                    id: gpSnap.id,
                    textbookId,
                    lessonId,
                    textbook: tbData,
                    lesson: lsData
                };
            }
        }
    } catch (err) {
        console.warn("Direct Firestore fetch failed:", err);
    }

    // 6. Check user SRS cache for custom/notebook points
    if (cachedUserGrammarSrsData && cachedUserGrammarSrsData[grammarId] && cachedUserGrammarSrsData[grammarId].pattern) {
        const item = cachedUserGrammarSrsData[grammarId];
        return {
            id: grammarId,
            pattern: item.pattern,
            meaning: item.meaning || '',
            meaningShort: item.meaningShort || item.meaning || '',
            meaningFull: item.meaning || '',
            structureRaw: item.connection || item.structure || '',
            connection: item.connection || item.structure || '',
            structure: item.connection || item.structure || '',
            usageScope: item.usageScope || '',
            notes: item.notes || '',
            examples: Array.isArray(item.examples) ? item.examples : [],
            level: item.level || 'Custom',
            textbookTitle: item.textbookTitle || 'Sổ tay ngữ pháp',
            lessonTitle: item.lessonTitle || 'Sổ tay',
            textbookId: 'custom',
            lessonId: 'custom',
            textbook: { id: 'custom', title: item.textbookTitle || 'Sổ tay ngữ pháp', titleVi: item.textbookTitle || 'Sổ tay ngữ pháp' },
            lesson: { id: 'custom', title: item.lessonTitle || 'Sổ tay', meaning: 'Ngữ pháp sổ tay' },
            isNotebookPoint: true
        };
    }

    return null;
};

// ============== BULK JSON IMPORT ==============

export const importTextbooksFromJson = async (jsonArray, adminUserId) => {
    try {
        let count = 0;
        for (const tb of jsonArray) {
            const tbData = {
                title: tb.title || '',
                titleVi: tb.titleVi || '',
                description: tb.description || '',
                levels: Array.isArray(tb.levels) ? tb.levels : (tb.levels || '').split(',').map(s => s.trim()).filter(Boolean),
                category: tb.category || 'jlpt',
                featured: !!tb.featured,
                color: tb.color || '#10b981'
            };
            const res = await addTextbook(tbData, adminUserId);
            if (!res.success) throw new Error(`Lỗi giáo trình "${tbData.titleVi}": ${res.error}`);
            count++;
        }
        return { success: true, count };
    } catch (e) {
        console.error('Import textbooks error:', e);
        return { success: false, error: e.message };
    }
};

export const importLessonsFromJson = async (textbookId, jsonArray, adminUserId) => {
    try {
        let count = 0;
        for (const lesson of jsonArray) {
            const lessonData = {
                sectionLabel: lesson.sectionLabel || '',
                title: lesson.title || '',
                meaning: lesson.meaning || '',
                isReview: !!lesson.isReview,
                exercises: Array.isArray(lesson.exercises) ? lesson.exercises : [],
                quizzes: Array.isArray(lesson.quizzes) ? lesson.quizzes : []
            };
            const res = await addLesson(textbookId, lessonData, adminUserId);
            if (!res.success) throw new Error(`Lỗi bài học "${lessonData.title}": ${res.error}`);
            count++;
        }
        return { success: true, count };
    } catch (e) {
        console.error('Import lessons error:', e);
        return { success: false, error: e.message };
    }
};

export const importGrammarPointsFromJson = async (textbookId, lessonId, jsonArray, adminUserId) => {
    try {
        clearSharedGrammarPointsListCache();
        let count = 0;
        for (const gp of jsonArray) {
            // Helper parsing logic
            const parseStructure = (raw) => {
                if (!raw) return [];
                return raw.split('+').map(s => {
                    const t = s.trim();
                    if (t.startsWith('*')) return { text: t.slice(1), type: 'highlight' };
                    if (t.startsWith('V')) return { text: t, type: 'verb' };
                    if (t.startsWith('N') || t.startsWith('A')) return { text: t, type: 'noun' };
                    return { text: t, type: 'connector' };
                });
            };
            const parseTips = (raw) => raw ? raw.split('\n').filter(Boolean).map(l => ({ icon: '💡', text: l.trim() })) : [];
            const parseExamples = (raw) => {
                if (!raw) return [];
                const isJp = (t) => /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(t);
                if (Array.isArray(raw)) {
                    const result = [];
                    for (let i = 0; i < raw.length; i++) {
                        const item = raw[i];
                        if (typeof item === 'object' && item !== null) {
                            const ja = (item.ja || '').trim();
                            const vi = (item.vi || '').trim();
                            if (ja && !vi && isJp(ja) && i + 1 < raw.length) {
                                const next = raw[i + 1];
                                const nextJa = (typeof next === 'object' ? next?.ja : String(next || '')).trim();
                                if (nextJa && !isJp(nextJa)) {
                                    result.push({ ja, vi: nextJa });
                                    i++;
                                    continue;
                                }
                            }
                            result.push({ ja, vi });
                        } else if (typeof item === 'string') {
                            const lines = item.split('\n').map(l => l.trim()).filter(Boolean);
                            if (lines.length >= 2) {
                                result.push({ ja: lines[0], vi: lines[1] });
                            } else if (lines.length === 1) {
                                if (i + 1 < raw.length && typeof raw[i + 1] === 'string' && !isJp(raw[i + 1])) {
                                    result.push({ ja: lines[0], vi: raw[i + 1].trim() });
                                    i++;
                                } else {
                                    result.push({ ja: lines[0], vi: '' });
                                }
                            }
                        }
                    }
                    return result;
                }
                const lines = typeof raw === 'string' ? raw.split('\n').filter(Boolean) : [];
                const exs = [];
                for (let i = 0; i < lines.length; i += 2) {
                    exs.push({ ja: lines[i]?.trim() || '', vi: lines[i + 1]?.trim() || '' });
                }
                return exs;
            };
            const parseExercises = (raw) => {
                if (!raw) return [];
                const blocks = raw.split('---').filter(Boolean);
                return blocks.map((block, idx) => {
                    const lines = block.trim().split('\n').filter(Boolean);
                    const questionVi = lines[0] || '';
                    const hint = lines[1] || '';
                    const answers = lines.slice(2);
                    return { id: `ex-${idx}`, type: 'translate-vi-to-ja', questionVi, hint, answers };
                });
            };

            const gpData = {
                pattern: gp.pattern || '',
                meaningShort: gp.meaningShort || '',
                meaning: gp.meaning || '',
                meaningFull: gp.meaningFull || '',
                structure: Array.isArray(gp.structure) ? gp.structure : parseStructure(gp.structureRaw || gp.structure || ''),
                tips: Array.isArray(gp.tips) ? gp.tips : parseTips(gp.tipsRaw || gp.tips || ''),
                examples: Array.isArray(gp.examples) ? gp.examples : parseExamples(gp.examplesRaw || gp.examples || ''),
                exercises: Array.isArray(gp.exercises) ? gp.exercises : parseExercises(gp.exercisesRaw || gp.exercises || ''),
                quizzes: Array.isArray(gp.quizzes) ? gp.quizzes : [],
                visual: {
                    active: gp.visual?.active !== undefined ? gp.visual.active : !!(gp.visual?.image || gp.image || gp.visual?.sentenceJa || gp.sentenceJa),
                    title: gp.visual?.title || gp.visualTitle || "Học Ngữ pháp Trực quan Zen",
                    image: gp.visual?.image || gp.image || "",
                    sentenceJa: gp.visual?.sentenceJa || gp.sentenceJa || "",
                    descriptionVi: gp.visual?.descriptionVi || gp.descriptionVi || ""
                }
            };

            const res = await addGrammarPoint(textbookId, lessonId, gpData, adminUserId);
            if (!res.success) throw new Error(`Lỗi ngữ pháp "${gpData.pattern}": ${res.error}`);
            count++;
        }
        return { success: true, count };
    } catch (e) {
        console.error('Import grammar points error:', e);
        return { success: false, error: e.message };
    }
};

export const importDirectGrammarPointsFromJson = async (jsonInput, defaultLevel = 'N4', adminUserId = 'admin') => {
    try {
        let jsonArray = [];
        if (typeof jsonInput === 'string') {
            jsonArray = JSON.parse(jsonInput);
        } else {
            jsonArray = jsonInput;
        }
        if (!Array.isArray(jsonArray)) {
            jsonArray = [jsonArray]; // Allow single object import
        }

        clearSharedGrammarPointsListCache();
        cachedGrammarData = null;

        // 1. Fetch existing textbooks to map levels
        const tbSnap = await getDocs(collection(db, textbooksPath()));
        const existingTextbooks = tbSnap.docs.map(d => ({ id: d.id, ...d.data() }));

        const levelTbMap = {};
        for (const tb of existingTextbooks) {
            if (Array.isArray(tb.levels)) {
                tb.levels.forEach(lvl => {
                    const normLvl = String(lvl).trim().toUpperCase();
                    if (!levelTbMap[normLvl]) {
                        levelTbMap[normLvl] = tb.id;
                    }
                });
            }
        }

        let importedCount = 0;
        const importedItems = [];

        for (const rawGp of jsonArray) {
            const level = String(defaultLevel || rawGp.level || 'N4').trim().toUpperCase();

            // Helper parsing logic
            const parseStructure = (raw) => {
                if (!raw) return [];
                return raw.split('+').map(s => {
                    const t = s.trim();
                    if (t.startsWith('*')) return { text: t.slice(1), type: 'highlight' };
                    if (t.startsWith('V')) return { text: t, type: 'verb' };
                    if (t.startsWith('N') || t.startsWith('A')) return { text: t, type: 'noun' };
                    return { text: t, type: 'connector' };
                });
            };

            const structureParsed = Array.isArray(rawGp.structure)
                ? rawGp.structure
                : parseStructure(rawGp.structureRaw || rawGp.structure || '');

            const tipsParsed = Array.isArray(rawGp.tips)
                ? rawGp.tips
                : (rawGp.tipsRaw ? rawGp.tipsRaw.split('\n').filter(Boolean).map(t => ({ icon: '💡', text: t.trim() })) : []);

            const examplesParsed = Array.isArray(rawGp.examples)
                ? rawGp.examples
                : (rawGp.examplesRaw ? rawGp.examplesRaw.split('\n').filter(Boolean).map(ex => {
                    const parts = ex.split('\\n').join('\n').split('\n');
                    return { ja: parts[0] || '', vi: parts[1] || '' };
                }) : []);

            const gpData = {
                pattern: rawGp.pattern || '',
                meaningShort: rawGp.meaningShort || rawGp.meaning || '',
                meaning: rawGp.meaning || rawGp.meaningShort || '',
                meaningFull: rawGp.meaningFull || '',
                level: level,
                structure: structureParsed,
                tips: tipsParsed,
                examples: examplesParsed,
                exercises: Array.isArray(rawGp.exercises) ? rawGp.exercises : [],
                quizzes: Array.isArray(rawGp.quizzes) ? rawGp.quizzes : [],
                dialogues: Array.isArray(rawGp.dialogues) ? rawGp.dialogues : [],
                visual: rawGp.visual || {
                    title: rawGp.visualTitle || "Học Ngữ pháp Trực quan Zen",
                    imageLabel: rawGp.visualLabel || "",
                    image: rawGp.visualImage || "",
                    sentenceJa: rawGp.sentenceJa || "",
                    sentenceJaUnderline: rawGp.sentenceJaUnderline || "",
                    descriptionVi: rawGp.descriptionVi || ""
                }
            };

            // Save ONLY to Master Bank (artifacts/${appId}/masterGrammarPoints)
            const res = await addMasterGrammarPoint(gpData, adminUserId);

            if (res.success) {
                importedCount++;
                importedItems.push({
                    id: res.id,
                    ...gpData,
                    textbookId: 'master',
                    lessonId: 'master',
                    textbookTitle: `Kho Ngữ Pháp (${level})`
                });
            }
        }

        return { success: true, count: importedCount, items: importedItems };
    } catch (e) {
        console.error('Import direct grammar points error:', e);
        return { success: false, error: e.message };
    }
};

export const sortGrammarPointsByCreationTime = (points) => {
    if (!Array.isArray(points)) return [];
    return [...points].sort((a, b) => {
        const getTimestamp = (pt) => {
            if (!pt) return 0;
            if (pt.createdAt) {
                if (typeof pt.createdAt === 'number') return pt.createdAt;
                if (typeof pt.createdAt === 'string') {
                    const t = Date.parse(pt.createdAt);
                    if (!isNaN(t)) return t;
                }
                if (typeof pt.createdAt.toMillis === 'function') return pt.createdAt.toMillis();
                if (pt.createdAt.seconds) return pt.createdAt.seconds * 1000;
            }
            if (pt.updatedAt) {
                if (typeof pt.updatedAt === 'number') return pt.updatedAt;
                if (typeof pt.updatedAt.toMillis === 'function') return pt.updatedAt.toMillis();
                if (pt.updatedAt.seconds) return pt.updatedAt.seconds * 1000;
            }
            if (typeof pt.order === 'number') return pt.order;
            return 0;
        };

        const timeA = getTimestamp(a);
        const timeB = getTimestamp(b);
        if (timeA !== timeB) return timeA - timeB;
        return (a.order || 0) - (b.order || 0);
    });
};

export const getMasterGrammarPoints = async () => {
    try {
        const deletedSet = getDeletedGrammarIds();
        const snap = await getDocs(collection(db, masterGrammarPath()));
        let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        if (list.length === 0) {
            const cdnData = await getSharedGrammarData().catch(() => null);
            if (cdnData) {
                const seen = new Set();
                for (const tb of cdnData) {
                    for (const ls of tb.lessons || []) {
                        for (const pt of ls.points || []) {
                            if (pt?.id && !seen.has(pt.id)) {
                                seen.add(pt.id);
                                list.push(pt);
                            }
                        }
                    }
                }
            }
        }

        const filtered = list.filter(pt => !deletedSet.has(pt.id) && !pt._deleted && !pt.isDeleted);
        return sortGrammarPointsByCreationTime(filtered);
    } catch (e) {
        console.error('Fetch master grammar points error:', e);
        return [];
    }
};

export const addMasterGrammarPoint = async (gpData, adminUserId = 'admin') => {
    try {
        clearSharedGrammarPointsListCache();
        cachedGrammarData = null;

        // Ensure parent master_bank textbook & master_lesson docs exist so Firestore Security Rules pass
        try {
            await setDoc(doc(db, textbooksPath(), 'master_bank'), {
                title: 'Kho Ngữ Pháp Gốc',
                titleVi: 'Kho Ngữ Pháp Trung Tâm',
                levels: ['N5', 'N4', 'N3', 'N2', 'N1'],
                category: 'system'
            }, { merge: true });

            await setDoc(doc(db, lessonsPath('master_bank'), 'master_lesson'), {
                title: 'Kho Ngữ Pháp Gốc',
                sectionLabel: 'Master'
            }, { merge: true });
        } catch (err) {
            // Ignore if parent docs exist or warning
        }

        const now = Date.now();
        const cleanPayload = sanitizeGrammarPointForFirestore(gpData);
        const docRef = await addDoc(collection(db, masterGrammarPath()), {
            ...cleanPayload,
            textbookId: 'master_bank',
            lessonId: 'master_lesson',
            _deleted: false,
            isDeleted: false,
            updatedAtMs: now,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            createdBy: adminUserId
        });
        liveGrammarDeltasMap.set(docRef.id, { ...cleanPayload, id: docRef.id, textbookId: 'master_bank', lessonId: 'master_lesson', _deleted: false, isDeleted: false, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return { success: true, id: docRef.id };
    } catch (e) {
        console.error('Add master grammar point error:', e);
        return { success: false, error: e.message };
    }
};

export const updateMasterGrammarPoint = async (id, gpData) => {
    try {
        clearSharedGrammarPointsListCache();
        const now = Date.now();
        const cleanPayload = sanitizeGrammarPointForFirestore(gpData);
        const docRef = doc(db, masterGrammarPath(), id);
        await setDoc(docRef, {
            ...cleanPayload,
            id,
            _deleted: false,
            isDeleted: false,
            updatedAtMs: now,
            updatedAt: serverTimestamp()
        }, { merge: true });
        liveGrammarDeltasMap.set(id, { ...cleanPayload, id, _deleted: false, isDeleted: false, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return { success: true };
    } catch (e) {
        console.error('Update master grammar point error:', e);
        return { success: false, error: e.message };
    }
};

export const deleteMasterGrammarPoint = async (id) => {
    try {
        const now = Date.now();
        clearSharedGrammarPointsListCache();
        addDeletedGrammarIds([id]);
        await setDoc(doc(db, masterGrammarPath(), id), {
            id,
            _deleted: true,
            isDeleted: true,
            updatedAtMs: now,
            updatedAt: serverTimestamp()
        }, { merge: true });
        liveGrammarDeltasMap.set(id, { id, _deleted: true, isDeleted: true, updatedAtMs: now });
        if (baseGrammarDataSnapshot) rebuildGrammarDataWithDeltas(true);
        return { success: true };
    } catch (e) {
        console.error('Delete master grammar point error:', e);
        return { success: false, error: e.message };
    }
};

export const assignGrammarPointsToLesson = async (textbookId, lessonId, selectedGrammarPoints) => {
    try {
        clearSharedGrammarPointsListCache();
        cachedGrammarData = null;

        const grammarIds = selectedGrammarPoints.map(gp => gp.id);
        const lessonRef = doc(db, lessonsPath(textbookId), lessonId);
        await updateDoc(lessonRef, {
            grammarIds: grammarIds,
            updatedAt: serverTimestamp()
        });

        // Copy/Sync documents into grammarPointsPath for backward compatibility & instant listener triggers
        const colRef = collection(db, grammarPointsPath(textbookId, lessonId));
        for (let i = 0; i < selectedGrammarPoints.length; i++) {
            const gp = selectedGrammarPoints[i];
            const targetDocRef = doc(colRef, gp.id);
            const cleanPayload = sanitizeGrammarPointForFirestore(gp);
            await setDoc(targetDocRef, {
                ...cleanPayload,
                order: i,
                updatedAt: serverTimestamp()
            }, { merge: true });
        }

        return { success: true };
    } catch (e) {
        console.error('Assign grammar points error:', e);
        return { success: false, error: e.message };
    }
};

export const getSharedGrammarPointsList = async () => {
    if (cachedSharedGrammarPointsList && cachedSharedGrammarPointsList.length > 0) {
        return cachedSharedGrammarPointsList;
    }
    if (grammarPointsListPromise) {
        return grammarPointsListPromise;
    }

    grammarPointsListPromise = (async () => {
        try {
            const deletedSet = getDeletedGrammarIds();
            const allPoints = [];
            const seenIds = new Set();

            // 1. Fetch points from CDN / Shared Textbook Data first (faster & reliable)
            try {
                const data = await getSharedGrammarData();
                if (data) {
                    for (const textbook of data) {
                        for (const lesson of textbook.lessons || []) {
                            for (const point of lesson.points || []) {
                                if (!deletedSet.has(point.id) && !seenIds.has(point.id)) {
                                    seenIds.add(point.id);
                                    allPoints.push({
                                        ...point,
                                        textbookId: textbook.id,
                                        lessonId: lesson.id,
                                        textbookTitle: textbook.title || textbook.titleVi || '',
                                        lessonTitle: lesson.title || '',
                                    });
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn("CDN getSharedGrammarPointsList failed:", e);
            }

            // 2. Fetch points directly from Master Grammar Bank and OVERLAY authoritative Firestore edits & tombstones
            try {
                const pointIndexById = new Map();
                allPoints.forEach((p, idx) => {
                    if (p?.id) pointIndexById.set(p.id, idx);
                });
                const masterSnap = await getDocs(collection(db, masterGrammarPath()));
                const tombstonedIds = new Set();
                for (const d of masterSnap.docs) {
                    const mp = { id: d.id, ...d.data() };
                    if (mp._deleted || mp.isDeleted) {
                        tombstonedIds.add(mp.id);
                        deletedSet.add(mp.id);
                        continue;
                    }
                    if (deletedSet.has(mp.id)) continue;
                    if (pointIndexById.has(mp.id)) {
                        const idx = pointIndexById.get(mp.id);
                        allPoints[idx] = mergeGrammarPointRecord(allPoints[idx], mp);
                    } else if (!seenIds.has(mp.id)) {
                        seenIds.add(mp.id);
                        pointIndexById.set(mp.id, allPoints.length);
                        allPoints.push({
                            ...mp,
                            textbookId: mp.textbookId || 'master',
                            lessonId: mp.lessonId || 'master',
                            textbookTitle: mp.textbookTitle || `Kho Ngữ Pháp (${mp.level || 'N4'})`,
                            lessonTitle: mp.lessonTitle || 'Kho Ngữ Pháp Trung Tâm',
                        });
                    }
                }
                if (tombstonedIds.size > 0) {
                    for (let i = allPoints.length - 1; i >= 0; i--) {
                        if (tombstonedIds.has(allPoints[i]?.id)) {
                            allPoints.splice(i, 1);
                        }
                    }
                }
            } catch (e) {
                console.warn("Fetch masterGrammarPoints in getSharedGrammarPointsList failed:", e);
            }

            // 3. Fallback: Fetch points from Firestore textbooks subcollections if empty
            if (allPoints.length === 0) {
                try {
                    const textbooksSnap = await getDocs(collection(db, textbooksPath()));
                    for (const tbDoc of textbooksSnap.docs) {
                        const lessonsSnap = await getDocs(collection(db, lessonsPath(tbDoc.id)));
                        for (const lessonDoc of lessonsSnap.docs) {
                            const pointsSnap = await getDocs(collection(db, grammarPointsPath(tbDoc.id, lessonDoc.id)));
                            pointsSnap.docs.forEach(pDoc => {
                                if (!deletedSet.has(pDoc.id) && !seenIds.has(pDoc.id)) {
                                    seenIds.add(pDoc.id);
                                    allPoints.push({
                                        ...pDoc.data(),
                                        id: pDoc.id,
                                        textbookId: tbDoc.id,
                                        lessonId: lessonDoc.id,
                                        textbookTitle: tbDoc.data().title || tbDoc.data().titleVi || '',
                                        lessonTitle: lessonDoc.data().title || '',
                                    });
                                }
                            });
                        }
                    }
                } catch (e) {
                    console.warn("Firestore fallback getSharedGrammarPointsList failed:", e);
                }
            }

            // 4. Merge locally edited grammar points (skip stale local cache if Firestore delta is fresher)
            const editedMap = getEditedGrammarMap();
            if (Object.keys(editedMap).length > 0) {
                for (let i = 0; i < allPoints.length; i++) {
                    const p = allPoints[i];
                    const localEd = editedMap[p.id];
                    if (localEd && Number(p.updatedAtMs || 0) <= Number(localEd.updatedAt || 0)) {
                        allPoints[i] = mergeGrammarPointRecord(p, localEd);
                    }
                }
            }

            // 5. Merge notebook/custom grammar points from user's SRS data
            if (cachedUserGrammarSrsData) {
                Object.entries(cachedUserGrammarSrsData).forEach(([id, srsItem]) => {
                    if (srsItem && srsItem.pattern && !seenIds.has(id)) {
                        seenIds.add(id);
                        allPoints.push({
                            id,
                            pattern: srsItem.pattern,
                            meaning: srsItem.meaning || '',
                            meaningShort: srsItem.meaningShort || srsItem.meaning || '',
                            connection: srsItem.connection || '',
                            structure: srsItem.connection || srsItem.structure || '',
                            usageScope: srsItem.usageScope || '',
                            notes: srsItem.notes || '',
                            examples: srsItem.examples || [],
                            textbookTitle: srsItem.textbookTitle || 'Sổ tay ngữ pháp',
                            lessonTitle: srsItem.lessonTitle || 'Sổ tay',
                            level: srsItem.level || 'Custom',
                            isNotebookPoint: true
                        });
                    }
                });
            }

            const sorted = sortGrammarPointsByCreationTime(allPoints);
            cachedSharedGrammarPointsList = sorted;
            return sorted;
        } catch (err) {
            grammarPointsListPromise = null;
            throw err;
        }
    })();

    return grammarPointsListPromise;
};

// ============== GRAMMAR SRS SYSTEM ==============
let cachedUserGrammarSrsData = null;
let cachedUserIdForGrammarSrs = null;
let userGrammarSrsPromise = null;
// Multi-subscriber pattern — one Firestore listener shared by all components
let grammarSrsUnsubscribe = null;
let grammarSrsListeners = new Set();

export const getCachedUserGrammarSrsData = (userId) => {
    if (cachedUserGrammarSrsData && (!userId || cachedUserIdForGrammarSrs === userId)) {
        return cachedUserGrammarSrsData;
    }
    if (userId && typeof window !== 'undefined' && window.localStorage) {
        try {
            const raw = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
            if (raw) {
                cachedUserGrammarSrsData = JSON.parse(raw);
                cachedUserIdForGrammarSrs = userId;
                return cachedUserGrammarSrsData;
            }
        } catch (_) {}
    }
    return cachedUserGrammarSrsData || {};
};

export const getPendingGrammarSyncMap = (userId) => {
    if (!userId || typeof window === 'undefined' || !window.localStorage) return {};
    try {
        const raw = localStorage.getItem(`quizki_pending_grammar_sync_${userId}`);
        return raw ? JSON.parse(raw) : {};
    } catch (_) {
        return {};
    }
};

export const recordPendingGrammarSync = (userId, grammarId, srsData, isRevert = false) => {
    if (!userId || !grammarId || (!srsData && !isRevert) || typeof window === 'undefined' || !window.localStorage) return;
    try {
        const key = `quizki_pending_grammar_sync_${userId}`;
        const map = getPendingGrammarSyncMap(userId);
        const safeId = String(grammarId);
        if (isRevert && !srsData) {
            map[safeId] = {
                _revertedDelete: true,
                _forceRevert: true,
                _pendingTime: Date.now()
            };
        } else {
            const nextEntry = {
                ...(isRevert ? {} : (map[safeId] || {})),
                ...srsData,
                _pendingTime: Date.now()
            };
            if (isRevert) {
                nextEntry._forceRevert = true;
                delete nextEntry._revertedDelete;
            } else {
                delete nextEntry._forceRevert;
                delete nextEntry._revertedDelete;
            }
            map[safeId] = nextEntry;
        }
        safeSetLocalStorage(key, JSON.stringify(map));
    } catch (e) {
        console.warn('⚠️ Failed to record pending grammar sync:', e);
    }
};

export const removePendingGrammarSync = (userId, grammarId) => {
    if (!userId || !grammarId || typeof window === 'undefined' || !window.localStorage) return;
    try {
        const key = `quizki_pending_grammar_sync_${userId}`;
        const map = getPendingGrammarSyncMap(userId);
        const safeId = String(grammarId);
        if (map[safeId]) {
            delete map[safeId];
            if (Object.keys(map).length === 0) {
                localStorage.removeItem(key);
            } else {
                safeSetLocalStorage(key, JSON.stringify(map));
            }
        }
    } catch (e) {
        console.warn('⚠️ Failed to remove pending grammar sync:', e);
    }
};

let isSyncingGrammar = false;

export const syncPendingGrammarSrs = async (userId) => {
    if (!userId || isSyncingGrammar || typeof window === 'undefined' || !db || !appId) return;
    const pendingMap = getPendingGrammarSyncMap(userId);
    const entries = Object.entries(pendingMap);
    if (entries.length === 0) return;

    isSyncingGrammar = true;
    try {
        for (const [id, srs] of entries) {
            try {
                if (srs && srs._revertedDelete) {
                    const { deleteDoc } = await import('firebase/firestore');
                    await deleteDoc(doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, id));
                    removePendingGrammarSync(userId, id);
                    continue;
                }
                const cleanSrs = { ...srs };
                delete cleanSrs._pendingTime;
                delete cleanSrs._forceRevert;
                delete cleanSrs._revertedDelete;
                await setDoc(doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, id), cleanSrs, srs?._forceRevert ? {} : { merge: true });
                removePendingGrammarSync(userId, id);
            } catch (err) {
                console.warn(`⚠️ Retrying pending grammar SRS sync failed for ${id}:`, err);
            }
        }
    } finally {
        isSyncingGrammar = false;
    }
};

const mergeServerWithLocalGrammarSrs = (userId, serverSrsMap) => {
    const pendingMap = getPendingGrammarSyncMap(userId);
    const merged = { ...serverSrsMap };
    const now = Date.now();

    // 1. Pending sync items: only take priority if genuinely newer than server and not expired (>24h),
    // or when explicitly marked _forceRevert during an in-flight Undo operation
    for (const [id, pendingItem] of Object.entries(pendingMap || {})) {
        if (!pendingItem || typeof pendingItem !== 'object') continue;
        const pendingTime = pendingItem._pendingTime || pendingItem.lastReview || 0;
        // Auto-expire zombie writes older than 24 hours
        if (pendingTime > 0 && now - pendingTime > 86400000) {
            removePendingGrammarSync(userId, id);
            continue;
        }

        if (pendingItem._forceRevert) {
            if (pendingItem._revertedDelete) {
                delete merged[id];
            } else {
                const cleanItem = { ...pendingItem };
                delete cleanItem._pendingTime;
                delete cleanItem._forceRevert;
                delete cleanItem._revertedDelete;
                merged[id] = cleanItem;
            }
            continue;
        }

        const serverItem = merged[id];
        const serverReviewTime = Math.max(
            serverItem?.lastReview || 0,
            serverItem?.lastReviewed || 0,
            serverItem?.nextReview || 0
        );
        const pendingReviewTime = Math.max(
            pendingItem.lastReview || 0,
            pendingItem.lastReviewed || 0,
            pendingItem.nextReview || 0
        );

        // If server already has a newer or equal review from another device, server wins
        if (serverItem && serverReviewTime >= pendingReviewTime) {
            removePendingGrammarSync(userId, id);
            continue;
        }

        const cleanItem = { ...pendingItem };
        delete cleanItem._pendingTime;
        delete cleanItem._forceRevert;
        delete cleanItem._revertedDelete;
        merged[id] = { ...(serverItem || {}), ...cleanItem };
    }

    return merged;
};

let hasFetchedServerGrammarSrs = false;

let grammarSrsFirstSnapshotWaiters = [];

const resolveGrammarSrsWaiters = (data) => {
    if (grammarSrsFirstSnapshotWaiters.length === 0) return;
    const waiters = grammarSrsFirstSnapshotWaiters;
    grammarSrsFirstSnapshotWaiters = [];
    waiters.forEach(resolve => { try { resolve(data); } catch (_) {} });
};

export const getSharedGrammarSrs = async (userId, forceRefresh = false) => {
    if (!userId) return {};
    if (cachedUserIdForGrammarSrs !== userId) {
        clearUserGrammarSrsCache();
    }
    if (!cachedUserGrammarSrsData) {
        try {
            const localCached = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
            if (localCached) {
                cachedUserGrammarSrsData = JSON.parse(localCached);
                cachedUserIdForGrammarSrs = userId;
            }
        } catch (_) {}
    }
    if (!forceRefresh && hasFetchedServerGrammarSrs && cachedUserGrammarSrsData) {
        return cachedUserGrammarSrsData;
    }
    // Reuse active onSnapshot listener instead of firing a duplicate full-collection getDocs scan
    if (!forceRefresh && grammarSrsUnsubscribe && cachedUserIdForGrammarSrs === userId && !hasFetchedServerGrammarSrs) {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => resolve(cachedUserGrammarSrsData || {}), 15000);
            grammarSrsFirstSnapshotWaiters.push((data) => {
                clearTimeout(timeout);
                resolve(data || cachedUserGrammarSrsData || {});
            });
        });
    }
    if (userGrammarSrsPromise && !forceRefresh) return userGrammarSrsPromise;

    userGrammarSrsPromise = (async () => {
        try {
            console.log('Fetching user Grammar SRS data from Firestore...');
            const fetchPromise = getDocs(collection(db, `artifacts/${appId}/users/${userId}/grammarSRS`));
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Grammar SRS fetch timeout')), 15000));
            const srsSnap = await Promise.race([fetchPromise, timeoutPromise]);
            const srs = {};
            srsSnap.docs.forEach(d => { srs[d.id] = d.data(); });
            const mergedSrs = mergeServerWithLocalGrammarSrs(userId, srs);
            cachedUserGrammarSrsData = mergedSrs;
            cachedUserIdForGrammarSrs = userId;
            hasFetchedServerGrammarSrs = true;
            userGrammarSrsPromise = null;
            safeSetLocalStorage(`quizki_cached_grammar_srs_${userId}`, JSON.stringify(mergedSrs));
            try {
                const computed = computeGrammarSrsStats(mergedSrs);
                const serialized = JSON.stringify(computed);
                localStorage.setItem(`quizki_cached_grammar_srs_stats_${userId}`, serialized);
                localStorage.setItem('quizki_cached_grammar_srs_stats', serialized);
            } catch (_) {}
            grammarSrsListeners.forEach(cb => { try { cb(mergedSrs); } catch (_) {} });
            try {
                window.dispatchEvent(new Event('srs-updated'));
            } catch (_) {}
            return cachedUserGrammarSrsData;
        } catch (e) {
            console.warn('Grammar SRS fetch notice:', e.message);
            userGrammarSrsPromise = null;
            return cachedUserGrammarSrsData || {};
        }
    })();

    return userGrammarSrsPromise;
};

/**
 * Subscribe to real-time Grammar SRS data updates via onSnapshot.
 * Uses a multi-subscriber pattern: one shared Firestore listener, many callbacks.
 * Returns an unsubscribe function for the caller's callback only.
 */
export const subscribeGrammarSrs = (userId, callback) => {
    if (!userId) return () => { };

    // If user changed, tear down the old listener entirely
    if (cachedUserIdForGrammarSrs && cachedUserIdForGrammarSrs !== userId) {
        if (grammarSrsUnsubscribe) {
            grammarSrsUnsubscribe();
            grammarSrsUnsubscribe = null;
        }
        grammarSrsListeners.clear();
        cachedUserGrammarSrsData = null;
        cachedUserIdForGrammarSrs = null;
        userGrammarSrsPromise = null;
        hasFetchedServerGrammarSrs = false;
    }

    // Register this callback
    grammarSrsListeners.add(callback);

    // If no active Firestore listener yet, create one
    if (!grammarSrsUnsubscribe) {
        cachedUserIdForGrammarSrs = userId;
        const colRef = collection(db, `artifacts/${appId}/users/${userId}/grammarSRS`);
        let settled = false;
        const safetyTimer = setTimeout(() => {
            if (!settled && cachedUserIdForGrammarSrs === userId) {
                settled = true;
                const fallbackSrs = mergeServerWithLocalGrammarSrs(userId, {});
                cachedUserGrammarSrsData = fallbackSrs;
                hasFetchedServerGrammarSrs = true;
                resolveGrammarSrsWaiters(fallbackSrs);
                grammarSrsListeners.forEach(cb => { try { cb(fallbackSrs); } catch (_) {} });
            }
        }, 12000);

        const rawUnsub = onSnapshot(colRef, { includeMetadataChanges: true }, (snapshot) => {
            // Ignore initial empty IndexedDB cache snapshot on fresh login until server confirms
            const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
            if (snapshot.metadata?.fromCache && snapshot.empty && isOnline && !settled) {
                return;
            }
            settled = true;
            clearTimeout(safetyTimer);
            // Build fresh snapshot from server docs to eliminate ghost/phantom cards across devices
            const srs = {};
            snapshot.docs.forEach(d => { srs[d.id] = d.data(); });
            const mergedSrs = mergeServerWithLocalGrammarSrs(userId, srs);
            cachedUserGrammarSrsData = mergedSrs;
            cachedUserIdForGrammarSrs = userId;
            hasFetchedServerGrammarSrs = true;
            userGrammarSrsPromise = null;
            resolveGrammarSrsWaiters(mergedSrs);
            safeSetLocalStorage(`quizki_cached_grammar_srs_${userId}`, JSON.stringify(mergedSrs));
            try {
                const computed = computeGrammarSrsStats(mergedSrs);
                const serialized = JSON.stringify(computed);
                localStorage.setItem(`quizki_cached_grammar_srs_stats_${userId}`, serialized);
                localStorage.setItem('quizki_cached_grammar_srs_stats', serialized);
            } catch (_) {}
            grammarSrsListeners.forEach(cb => { try { cb(mergedSrs); } catch (_) {} });
            try {
                window.dispatchEvent(new Event('srs-updated'));
            } catch (_) {}
        }, (error) => {
            settled = true;
            clearTimeout(safetyTimer);
            console.warn('Grammar SRS onSnapshot error (channel might be restricted):', error);
            // Automatic fallback: poll directly via getSharedGrammarSrs
            getSharedGrammarSrs(userId, true).catch(() => {});
        });
        grammarSrsUnsubscribe = () => {
            clearTimeout(safetyTimer);
            rawUnsub();
        };
    } else if (cachedUserGrammarSrsData) {
        // Immediately deliver cached data to the new subscriber
        callback(cachedUserGrammarSrsData);
    }

    // Return an unsubscribe function that only removes THIS callback
    return () => {
        grammarSrsListeners.delete(callback);
        // If nobody is listening anymore, tear down the Firestore connection
        if (grammarSrsListeners.size === 0 && grammarSrsUnsubscribe) {
            grammarSrsUnsubscribe();
            grammarSrsUnsubscribe = null;
            cachedUserGrammarSrsData = null;
            userGrammarSrsPromise = null;
            hasFetchedServerGrammarSrs = false;
        }
    };
};

export const computeGrammarSrsStats = (srsMap) => {
    let total = 0, learning = 0, mastered = 0, dueCount = 0;
    const now = Date.now();
    const threshold = now + getLearnAheadLimitMs();
    const seenIds = new Set();
    let nextDueTime = null;

    if (srsMap && typeof srsMap === 'object') {
        Object.entries(srsMap).forEach(([key, data]) => {
            if (!data || typeof data !== 'object') return;
            const itemKey = data.id || key;
            if (seenIds.has(itemKey)) return;
            seenIds.add(itemKey);

            total++;
            if (isKanjiMastered(data)) mastered++;
            else learning++;
            if (isSrsCardDue(data, threshold)) dueCount++;

            const rev = parseNextReviewMs(data.nextReview || data.nextReview_back);
            if (rev > now && (nextDueTime === null || rev < nextDueTime)) {
                nextDueTime = rev;
            }
        });
    }
    return { total, learning, mastered, dueCount, nextDueTime };
};

export const updateCachedUserGrammarSrs = (userId, grammarId, newSrs) => {
    if (!userId) return;
    if (!cachedUserGrammarSrsData || cachedUserIdForGrammarSrs !== userId) {
        try {
            const localCached = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
            if (localCached) {
                cachedUserGrammarSrsData = JSON.parse(localCached);
                cachedUserIdForGrammarSrs = userId;
            }
        } catch (_) {}
    }
    if (!cachedUserGrammarSrsData) {
        cachedUserGrammarSrsData = {};
        cachedUserIdForGrammarSrs = userId;
    }
    if (newSrs === null) {
        delete cachedUserGrammarSrsData[grammarId];
        removePendingGrammarSync(userId, grammarId);
    } else {
        cachedUserGrammarSrsData[grammarId] = newSrs;
        recordPendingGrammarSync(userId, grammarId, newSrs);
    }
    safeSetLocalStorage(`quizki_cached_grammar_srs_${userId}`, JSON.stringify(cachedUserGrammarSrsData));

    // Instant summary stats cache update so HomeScreen always sees fresh data
    try {
        const computed = computeGrammarSrsStats(cachedUserGrammarSrsData);
        const serialized = JSON.stringify(computed);
        localStorage.setItem(`quizki_cached_grammar_srs_stats_${userId}`, serialized);
        localStorage.setItem('quizki_cached_grammar_srs_stats', serialized);
    } catch (_) {}

    // Immediately notify all in-memory subscribers
    grammarSrsListeners.forEach(cb => {
        try { cb(cachedUserGrammarSrsData); } catch (_) {}
    });
    // Dispatch global srs-updated event for instant 0ms badge sync
    try {
        window.dispatchEvent(new Event('srs-updated'));
    } catch (_) {}
};

export const revertCachedUserGrammarSrs = (userId, grammarId, prevSrs) => {
    if (!userId || !grammarId) return;
    if (!cachedUserGrammarSrsData || cachedUserIdForGrammarSrs !== userId) {
        try {
            const localCached = localStorage.getItem(`quizki_cached_grammar_srs_${userId}`);
            if (localCached) {
                cachedUserGrammarSrsData = JSON.parse(localCached);
                cachedUserIdForGrammarSrs = userId;
            }
        } catch (_) {}
    }
    if (!cachedUserGrammarSrsData) {
        cachedUserGrammarSrsData = {};
        cachedUserIdForGrammarSrs = userId;
    }

    if (!prevSrs) {
        delete cachedUserGrammarSrsData[grammarId];
        recordPendingGrammarSync(userId, grammarId, null, true);
    } else {
        cachedUserGrammarSrsData[grammarId] = { ...prevSrs };
        recordPendingGrammarSync(userId, grammarId, { ...prevSrs }, true);
    }
    safeSetLocalStorage(`quizki_cached_grammar_srs_${userId}`, JSON.stringify(cachedUserGrammarSrsData));

    try {
        const computed = computeGrammarSrsStats(cachedUserGrammarSrsData);
        const serialized = JSON.stringify(computed);
        localStorage.setItem(`quizki_cached_grammar_srs_stats_${userId}`, serialized);
        localStorage.setItem('quizki_cached_grammar_srs_stats', serialized);
    } catch (_) {}

    grammarSrsListeners.forEach(cb => {
        try { cb(cachedUserGrammarSrsData); } catch (_) {}
    });
    try {
        window.dispatchEvent(new Event('srs-updated'));
    } catch (_) {}
};

export const clearUserGrammarSrsCache = () => {
    if (grammarSrsUnsubscribe) {
        grammarSrsUnsubscribe();
        grammarSrsUnsubscribe = null;
    }
    grammarSrsListeners.clear();
    cachedUserGrammarSrsData = null;
    cachedUserIdForGrammarSrs = null;
    userGrammarSrsPromise = null;
};

