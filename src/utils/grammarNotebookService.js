import { collection, doc, getDocs, getDoc, setDoc, deleteDoc, writeBatch, increment, serverTimestamp } from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { db, appId } from '../config/firebase';
import { callAI } from './aiProvider';
import { updateCachedUserGrammarSrs, getCachedUserGrammarSrsData } from './grammarService';
import { getSafeLocalDateString } from './streakHelper';
import { isEnglishExplanation } from './explanationLanguage.js';

const stripHtml = (str) => {
    if (!str || typeof str !== 'string') return '';
    return str.replace(/<[^>]*>/g, '').trim();
};

const LOCAL_STORAGE_KEY_PREFIX = 'quizki_grammar_notebooks_';

/**
 * Get local storage cache key for a user
 */
const getCacheKey = (userId) => `${LOCAL_STORAGE_KEY_PREFIX}${userId || 'guest'}`;

/**
 * Scan all localStorage entries for any grammar notebooks
 */
export const findNotebookInAnyLocalStorage = (notebookId) => {
    if (!notebookId) return null;
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(LOCAL_STORAGE_KEY_PREFIX)) {
                try {
                    const list = JSON.parse(localStorage.getItem(key) || '[]');
                    if (Array.isArray(list)) {
                        const match = list.find(nb => nb && nb.id === notebookId);
                        if (match) return match;
                    }
                } catch (_) {}
            }
        }
    } catch (e) {
        console.warn('Error searching localStorage notebooks:', e);
    }
    return null;
};

/**
 * Helper to get currently authenticated user, waiting briefly if auth is initializing (e.g. on F5)
 */
export const resolveCurrentUserId = (passedUserId) => {
    if (passedUserId) return Promise.resolve(passedUserId);
    const auth = getAuth();
    if (auth?.currentUser?.uid) return Promise.resolve(auth.currentUser.uid);

    return new Promise((resolve) => {
        let isDone = false;
        const timer = setTimeout(() => {
            if (!isDone) {
                isDone = true;
                resolve(auth?.currentUser?.uid || null);
            }
        }, 1500);

        const unsub = onAuthStateChanged(auth, (user) => {
            if (!isDone) {
                isDone = true;
                clearTimeout(timer);
                try { unsub(); } catch (_) {}
                resolve(user?.uid || null);
            }
        });
    });
};

/**
 * Read cached notebooks from LocalStorage
 */
export const getCachedGrammarNotebooks = (userId) => {
    try {
        if (userId) {
            const raw = localStorage.getItem(getCacheKey(userId));
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        }

        // Fallback: If no userId or specific cache empty, check any notebook cache in localStorage
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(LOCAL_STORAGE_KEY_PREFIX)) {
                try {
                    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                } catch (_) {}
            }
        }

        const guestRaw = localStorage.getItem(getCacheKey('guest'));
        return guestRaw ? JSON.parse(guestRaw) : [];
    } catch (e) {
        console.warn('Error reading cached grammar notebooks:', e);
        return [];
    }
};

/**
 * Write notebooks to LocalStorage cache
 */
export const setCachedGrammarNotebooks = (userId, notebooks) => {
    try {
        localStorage.setItem(getCacheKey(userId), JSON.stringify(notebooks || []));
    } catch (e) {
        console.warn('Error saving cached grammar notebooks:', e);
    }
};

/**
 * Fetch all grammar notebooks for a user (LocalStorage first, then Firestore)
 */
export const getGrammarNotebooks = async (userId) => {
    const cached = getCachedGrammarNotebooks(userId);
    const effectiveUserId = await resolveCurrentUserId(userId);
    if (!effectiveUserId) return cached;

    try {
        const colPath = `artifacts/${appId}/users/${effectiveUserId}/grammarNotebooks`;
        const snap = await getDocs(collection(db, colPath));
        const list = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toMillis?.() || d.data().createdAt || Date.now(),
            updatedAt: d.data().updatedAt?.toMillis?.() || d.data().updatedAt || Date.now()
        }));

        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setCachedGrammarNotebooks(effectiveUserId, list);
        return list;
    } catch (err) {
        if (err?.code !== 'permission-denied') {
            console.warn('Error fetching grammar notebooks from Firestore, using cache:', err);
        }
        return cached;
    }
};

/**
 * Fetch a single notebook by ID (resilient to F5 page reload)
 */
export const getGrammarNotebookById = async (userId, notebookId) => {
    if (!notebookId) return null;

    // 1. Check user cache first
    const cached = getCachedGrammarNotebooks(userId);
    let fromCache = cached.find(nb => nb && nb.id === notebookId);

    // 2. If not found in user cache, scan across all localStorage keys
    if (!fromCache) {
        fromCache = findNotebookInAnyLocalStorage(notebookId);
    }

    if (fromCache) return fromCache;

    // 3. If not in localStorage, resolve user ID (waiting up to 1.5s for auth state to restore on F5)
    const effectiveUserId = await resolveCurrentUserId(userId);
    if (!effectiveUserId) return null;

    try {
        const docRef = doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarNotebooks`, notebookId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
            const data = {
                id: snap.id,
                ...snap.data(),
                createdAt: snap.data().createdAt?.toMillis?.() || snap.data().createdAt || Date.now(),
                updatedAt: snap.data().updatedAt?.toMillis?.() || snap.data().updatedAt || Date.now()
            };
            // Cache it
            const currentCache = getCachedGrammarNotebooks(effectiveUserId);
            const exists = currentCache.some(n => n.id === data.id);
            if (!exists) {
                setCachedGrammarNotebooks(effectiveUserId, [data, ...currentCache]);
            }
            return data;
        }
    } catch (e) {
        if (e?.code !== 'permission-denied') {
            console.warn('Error fetching notebook by ID from Firestore:', e);
        }
    }

    return null;
};

/**
 * Pure helper: merges user-customized grammar fields stored in `grammarSRS[id]`
 * on top of a base standard/curriculum grammar point so edits made in "Đã lưu"
 * or "Sổ tay ngữ pháp" show consistently across Saved, Detail, and SRS Review.
 */
export const mergeSavedGrammarOverride = (basePoint, srsItem) => {
    if (!srsItem || typeof srsItem !== 'object') return basePoint;
    const hasCustomFields = Boolean(srsItem.isUserCustomized || srsItem.isNotebookPoint || srsItem.pattern);
    if (!basePoint) {
        if (!srsItem.pattern) return null;
        return {
            id: String(srsItem.id || ''),
            pattern: srsItem.pattern,
            meaning: srsItem.meaning || '',
            meaningShort: srsItem.meaningShort || srsItem.meaning || '',
            meaningFull: srsItem.meaning || '',
            connection: srsItem.connection || srsItem.structure || srsItem.structureRaw || '',
            structure: srsItem.connection || srsItem.structure || srsItem.structureRaw || '',
            structureRaw: srsItem.structureRaw || srsItem.connection || srsItem.structure || '',
            usageScope: srsItem.usageScope || '',
            notes: srsItem.notes || '',
            examples: Array.isArray(srsItem.examples) ? srsItem.examples : [],
            textbookTitle: srsItem.textbookTitle || 'Sổ tay ngữ pháp',
            lessonTitle: srsItem.lessonTitle || 'Sổ tay',
            level: srsItem.level || 'Custom',
            notebookId: srsItem.notebookId || null,
            isNotebookPoint: Boolean(srsItem.isNotebookPoint || srsItem.notebookId),
            isUserCustomized: Boolean(srsItem.isUserCustomized)
        };
    }
    if (!hasCustomFields) return basePoint;

    const mergedConn = srsItem.connection ?? srsItem.structure ?? srsItem.structureRaw;
    const mergedMeaning = srsItem.meaning !== undefined ? srsItem.meaning : basePoint.meaning;
    return {
        ...basePoint,
        pattern: srsItem.pattern || basePoint.pattern,
        meaning: mergedMeaning,
        meaningShort: srsItem.meaningShort || mergedMeaning || basePoint.meaningShort,
        meaningFull: srsItem.meaning !== undefined ? srsItem.meaning : (basePoint.meaningFull || mergedMeaning),
        ...(mergedConn !== undefined ? {
            connection: mergedConn,
            structure: mergedConn,
            structureRaw: mergedConn
        } : {}),
        ...(srsItem.usageScope !== undefined ? { usageScope: srsItem.usageScope } : {}),
        ...(srsItem.notes !== undefined ? { notes: srsItem.notes } : {}),
        ...(Array.isArray(srsItem.examples) ? { examples: srsItem.examples } : {}),
        ...(srsItem.level ? { level: srsItem.level } : {}),
        ...(srsItem.notebookId ? { notebookId: srsItem.notebookId } : {}),
        isNotebookPoint: Boolean(basePoint.isNotebookPoint || srsItem.isNotebookPoint),
        isUserCustomized: Boolean(srsItem.isUserCustomized)
    };
};

/**
 * Syncs all items of a grammar notebook into user's `grammarSRS` collection:
 * - Upserts every valid item while STRICTLY preserving existing SRS intervals/reps/review schedules.
 * - Deletes any previously-synced items that were removed from the notebook.
 */
export const syncNotebookItemsToSrs = async (userId, notebook, previousItems = []) => {
    const effectiveUserId = await resolveCurrentUserId(userId);
    if (!effectiveUserId || !notebook) return { total: 0, newlyAdded: 0, removed: 0 };

    const items = Array.isArray(notebook.items) ? notebook.items : [];
    const currentSrsMap = getCachedUserGrammarSrsData(effectiveUserId) || {};
    const now = Date.now();
    const nextItemIds = new Set(items.filter((it) => it?.id && it?.pattern && it?.meaning).map((it) => it.id));

    const removedIds = (previousItems || [])
        .map((it) => it?.id)
        .filter((id) => id && !nextItemIds.has(id));

    const ops = [];
    let newlyAddedCount = 0;

    items.forEach((item) => {
        if (!item?.id || !item?.pattern || !item?.meaning) return;
        const existing = currentSrsMap[item.id];
        const payload = {
            id: item.id,
            notebookId: notebook.id,
            pattern: item.pattern,
            meaning: item.meaning,
            meaningShort: item.meaning,
            connection: item.connection || '',
            structure: item.connection || '',
            structureRaw: item.connection || '',
            usageScope: item.usageScope || '',
            notes: item.notes || '',
            examples: item.examples || [],
            textbookTitle: notebook.title || existing?.textbookTitle || 'Sổ tay ngữ pháp',
            lessonTitle: 'Sổ tay',
            level: existing?.level && existing.level !== 'Custom' ? existing.level : 'Custom',
            isNotebookPoint: true,
            // Preserve existing SRS review cycle & progress
            interval: existing?.interval !== undefined ? existing.interval : 0,
            ease: existing?.ease !== undefined ? existing.ease : 2.5,
            nextReview: existing?.nextReview !== undefined ? existing.nextReview : now,
            lastReview: existing?.lastReview !== undefined ? existing.lastReview : now,
            reps: existing?.reps !== undefined ? existing.reps : 0,
            learningStep: existing?.learningStep !== undefined ? existing.learningStep : null,
            isLapsed: existing?.isLapsed !== undefined ? existing.isLapsed : false,
            lapseCount: existing?.lapseCount !== undefined ? existing.lapseCount : 0,
            prelapseInterval: existing?.prelapseInterval !== undefined ? existing.prelapseInterval : null,
            state: existing?.state || 'NEW'
        };
        ops.push({ type: 'set', id: item.id, payload });
        updateCachedUserGrammarSrs(effectiveUserId, item.id, payload);
        if (!existing) newlyAddedCount++;
    });

    removedIds.forEach((remId) => {
        ops.push({ type: 'delete', id: remId });
        updateCachedUserGrammarSrs(effectiveUserId, remId, null);
    });

    // Commit in Firestore writeBatch chunks (<= 450 ops per batch)
    const BATCH_LIMIT = 450;
    for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
        const chunk = ops.slice(i, i + BATCH_LIMIT);
        const batch = writeBatch(db);
        chunk.forEach((op) => {
            const ref = doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarSRS`, op.id);
            if (op.type === 'set') batch.set(ref, op.payload, { merge: true });
            else batch.delete(ref);
        });
        try {
            await batch.commit();
        } catch (err) {
            console.warn('[syncNotebookItemsToSrs] Batch commit fallback:', err?.message || err);
        }
    }

    if (newlyAddedCount > 0) {
        const today = getSafeLocalDateString();
        setDoc(doc(db, `artifacts/${appId}/users/${effectiveUserId}/dailyActivity`, today), {
            newGrammarAdded: increment(newlyAddedCount)
        }, { merge: true }).catch(() => {});
    }

    return { total: nextItemIds.size, newlyAdded: newlyAddedCount, removed: removedIds.length };
};

/**
 * Create or update a grammar notebook and automatically sync its items into SRS.
 */
export const saveGrammarNotebook = async (userId, notebookData, { syncToSrs = true } = {}) => {
    const id = notebookData.id || `nb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();

    const cleanedItems = (notebookData.items || []).map((item, idx) => ({
        id: item.id || `item_${Date.now()}_${idx}`,
        pattern: (item.pattern || '').trim(),
        meaning: (item.meaning || '').trim(),
        connection: (item.connection || '').trim(),
        usageScope: (item.usageScope || '').trim(),
        notes: (item.notes || '').trim(),
        examples: (item.examples || []).map(ex => ({
            ja: (ex.ja || '').trim(),
            vi: (ex.vi || '').trim()
        })).filter(ex => ex.ja || ex.vi)
    }));

    // Capture previous items so removed items can be cleaned up from SRS too
    const cached = getCachedGrammarNotebooks(userId);
    const existingIdx = cached.findIndex(nb => nb.id === id);
    const previousItems = existingIdx >= 0 ? (cached[existingIdx]?.items || []) : [];

    const finalNotebook = {
        ...notebookData,
        id,
        title: (notebookData.title || 'Sổ tay chưa đặt tên').trim(),
        description: (notebookData.description || '').trim(),
        items: cleanedItems,
        updatedAt: now,
        createdAt: notebookData.createdAt || now
    };

    // Update LocalStorage cache immediately for snappy UI
    let nextList = [];
    if (existingIdx >= 0) {
        nextList = [...cached];
        nextList[existingIdx] = finalNotebook;
    } else {
        nextList = [finalNotebook, ...cached];
    }
    setCachedGrammarNotebooks(userId, nextList);

    // Sync to Firestore
    const effectiveUserId = await resolveCurrentUserId(userId);
    if (effectiveUserId) {
        try {
            const docRef = doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarNotebooks`, id);
            await setDoc(docRef, {
                ...finalNotebook,
                updatedAt: serverTimestamp(),
                createdAt: notebookData.createdAt ? notebookData.createdAt : serverTimestamp()
            }, { merge: true });
        } catch (e) {
            if (e?.code !== 'permission-denied') {
                console.warn('Error saving notebook to Firestore:', e);
            }
        }

        if (syncToSrs) {
            await syncNotebookItemsToSrs(effectiveUserId, finalNotebook, previousItems);
        }
    }

    return finalNotebook;
};

/**
 * Delete a grammar notebook and remove its items from user's SRS list.
 */
export const deleteGrammarNotebook = async (userId, notebookId) => {
    // Capture items before removing from local cache
    const cached = getCachedGrammarNotebooks(userId);
    const targetNb = cached.find(nb => nb.id === notebookId) || findNotebookInAnyLocalStorage(notebookId);
    const nextList = cached.filter(nb => nb.id !== notebookId);
    setCachedGrammarNotebooks(userId, nextList);

    const effectiveUserId = await resolveCurrentUserId(userId);
    if (effectiveUserId) {
        try {
            const docRef = doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarNotebooks`, notebookId);
            await deleteDoc(docRef);
        } catch (e) {
            if (e?.code !== 'permission-denied') {
                console.warn('Error deleting notebook from Firestore:', e);
            }
        }

        // Remove deleted notebook's items from grammarSRS
        const itemIds = (targetNb?.items || []).map((it) => it?.id).filter(Boolean);
        if (itemIds.length > 0) {
            const BATCH_LIMIT = 450;
            for (let i = 0; i < itemIds.length; i += BATCH_LIMIT) {
                const chunk = itemIds.slice(i, i + BATCH_LIMIT);
                const batch = writeBatch(db);
                chunk.forEach((itemId) => {
                    batch.delete(doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarSRS`, itemId));
                    updateCachedUserGrammarSrs(effectiveUserId, itemId, null);
                });
                await batch.commit().catch(() => {});
            }
        }
    }
    return true;
};

/**
 * Update ANY saved grammar item directly from "Ngữ pháp đã lưu" (works for both
 * standard curriculum/lookup grammar AND custom Grammar Notebook items).
 * - Preserves SRS scheduling/review history.
 * - Syncs changes back to the source Grammar Notebook when applicable.
 */
export const updateSavedGrammarItem = async (userId, baseItem, updatedFields, existingSrs = null) => {
    const effectiveUserId = await resolveCurrentUserId(userId);
    if (!effectiveUserId || !baseItem?.id) {
        throw new Error('Không xác định được mẫu ngữ pháp cần cập nhật.');
    }

    const itemId = String(baseItem.id);
    const currentSrsMap = getCachedUserGrammarSrsData(effectiveUserId) || {};
    const existing = existingSrs || currentSrsMap[itemId] || {};
    const now = Date.now();

    const cleanedExamples = (updatedFields.examples || [])
        .map((ex) => ({
            ja: String(ex?.ja || ex?.japanese || ex?.sentence || '').trim(),
            vi: String(ex?.vi || ex?.meaning || ex?.vietnamese || '').trim()
        }))
        .filter((ex) => ex.ja || ex.vi);

    const pattern = String(updatedFields.pattern || baseItem.pattern || '').trim();
    const meaning = String(updatedFields.meaning || baseItem.meaning || '').trim();
    const connection = String(updatedFields.connection ?? '').trim();
    const usageScope = String(updatedFields.usageScope ?? '').trim();
    const notes = String(updatedFields.notes ?? '').trim();
    const level = String(updatedFields.level || existing.level || baseItem.level || 'Custom').trim();

    const payload = {
        ...existing,
        id: itemId,
        pattern,
        meaning,
        meaningShort: meaning,
        connection,
        structure: connection,
        structureRaw: connection,
        usageScope,
        notes,
        examples: cleanedExamples,
        level,
        isUserCustomized: true,
        isNotebookPoint: Boolean(baseItem.isNotebookPoint || existing.isNotebookPoint),
        ...(existing.notebookId || baseItem.notebookId ? { notebookId: existing.notebookId || baseItem.notebookId } : {}),
        ...(existing.textbookTitle || baseItem.textbookTitle ? { textbookTitle: existing.textbookTitle || baseItem.textbookTitle } : {}),
        ...(existing.lessonTitle || baseItem.lessonTitle ? { lessonTitle: existing.lessonTitle || baseItem.lessonTitle } : {}),
        // Preserve SRS scheduling fields strictly
        interval: existing.interval !== undefined ? existing.interval : 0,
        ease: existing.ease !== undefined ? existing.ease : 2.5,
        nextReview: existing.nextReview !== undefined ? existing.nextReview : now,
        lastReview: existing.lastReview !== undefined ? existing.lastReview : now,
        reps: existing.reps !== undefined ? existing.reps : 0,
        learningStep: existing.learningStep !== undefined ? existing.learningStep : null,
        isLapsed: existing.isLapsed !== undefined ? existing.isLapsed : false,
        lapseCount: existing.lapseCount !== undefined ? existing.lapseCount : 0,
        prelapseInterval: existing.prelapseInterval !== undefined ? existing.prelapseInterval : null,
        state: existing.state || 'NEW',
        updatedAt: now
    };

    // 1. Optimistic local cache + Firestore update on grammarSRS
    updateCachedUserGrammarSrs(effectiveUserId, itemId, payload);
    const srsDocRef = doc(db, `artifacts/${appId}/users/${effectiveUserId}/grammarSRS`, itemId);
    await setDoc(srsDocRef, payload, { merge: true });

    // 2. If this item came from a user's Grammar Notebook, keep the notebook in sync too
    const targetNbId = existing.notebookId || baseItem.notebookId || null;
    if (baseItem.isNotebookPoint || existing.isNotebookPoint || targetNbId) {
        try {
            const notebooks = await getGrammarNotebooks(effectiveUserId);
            const matchedNb = targetNbId
                ? notebooks.find((nb) => nb.id === targetNbId)
                : notebooks.find((nb) => Array.isArray(nb.items) && nb.items.some((it) => String(it.id) === itemId));
            if (matchedNb && Array.isArray(matchedNb.items)) {
                const updatedItems = matchedNb.items.map((it) => (
                    String(it.id) === itemId
                        ? {
                            ...it,
                            pattern,
                            meaning,
                            connection,
                            usageScope,
                            notes,
                            examples: cleanedExamples
                        }
                        : it
                ));
                await saveGrammarNotebook(
                    effectiveUserId,
                    { ...matchedNb, items: updatedItems },
                    { syncToSrs: false }
                );
            }
        } catch (err) {
            console.warn('[updateSavedGrammarItem] Notebook back-sync warning:', err?.message || err);
        }
    }

    return payload;
};

/**
 * AI Assistant for a single grammar pattern
 * Returns auto-generated { meaning, connection, usageScope, notes, examples }
 * If meaningHint is provided, strictly matches that exact usage/meaning of the pattern
 * Strictly concise, non-verbose, clean formatted
 */
export const aiAssistGrammarPoint = async (pattern, meaningHint = '') => {
    if (!pattern || !pattern.trim()) {
        throw new Error('Vui lòng nhập mẫu ngữ pháp trước khi gọi AI.');
    }

    const trimmedPattern = pattern.trim();
    const trimmedMeaning = (meaningHint || '').trim();
    const useEnglish = isEnglishExplanation();

    // 1. Search local curriculum database for reference if available (Vietnamese mode only)
    let dbMatchInfo = '';
    if (!useEnglish) {
    try {
        const { getSharedGrammarData } = await import('./grammarService');
        const allData = await getSharedGrammarData().catch(() => null);
        if (Array.isArray(allData)) {
            const cleanPat = trimmedPattern.replace(/[〜~～]/g, '').trim().toLowerCase();
            const matches = [];
            for (const tb of allData) {
                for (const ls of tb.lessons || []) {
                    for (const pt of ls.points || []) {
                        const ptClean = (pt.title || pt.pattern || '').replace(/[〜~～]/g, '').trim().toLowerCase();
                        if (ptClean === cleanPat || ptClean.includes(cleanPat) || cleanPat.includes(ptClean)) {
                            matches.push(pt);
                        }
                    }
                }
            }

            if (matches.length > 0) {
                let bestMatch = null;
                if (trimmedMeaning) {
                    const mClean = trimmedMeaning.toLowerCase();
                    bestMatch = matches.find(m => 
                        (m.meaning || '').toLowerCase().includes(mClean) || 
                        (m.meaningShort || '').toLowerCase().includes(mClean) ||
                        mClean.split(/\s+/).some(w => w.length > 2 && (m.meaning || '').toLowerCase().includes(w))
                    );
                }
                const targetMatch = bestMatch || matches[0];
                if (targetMatch) {
                    dbMatchInfo = `\n[TÀI LIỆU GIÁO TRÌNH CHUẨN ĐÃ LƯU]:
- Mẫu: ${targetMatch.title || targetMatch.pattern || ''}
- Ý nghĩa: ${targetMatch.meaningShort || targetMatch.meaning || ''}
- Cấu trúc/Kết nối: ${targetMatch.structureRaw || (Array.isArray(targetMatch.connection) ? targetMatch.connection.join(' / ') : targetMatch.connection || '')}
- Giải thích/Cách dùng: ${targetMatch.meaningFull || targetMatch.explanation || ''}
`;
                }
            }
        }
    } catch (_) {}
    }

    const meaningInstruction = useEnglish
        ? (trimmedMeaning ? `
⚠️ CRITICAL: THE USER SPECIFIED THE EXACT TARGET MEANING: "${trimmedMeaning}"
A Japanese grammar pattern may have multiple usages. You MUST:
1. "meaning": Keep or refine concisely to match "${trimmedMeaning}" (2-8 English words).
2. "connection": Give the connection formula specifically for THIS usage.
3. "usageScope": Explain scope, nuance, and restrictions for THIS usage in concise English (1-2 sentences).
4. "notes": Practical tips or comparison with similar patterns for THIS usage in concise English (1 short sentence, or "").
5. "examples": Exactly 2 natural Japanese examples and English translations strictly illustrating "${trimmedMeaning}".
` : `
If no specific meaning is given, choose the most common and JLPT-essential usage of "${trimmedPattern}".
`)
        : (trimmedMeaning ? `
⚠️ QUAN TRỌNG NHẤT: NGƯỜI DÙNG ĐÃ CHỈ ĐỊNH Ý NGHĨA CỤ THỂ MUỐN TẠO LÀ: "${trimmedMeaning}"
Một mẫu ngữ pháp tiếng Nhật có thể có nhiều cách sử dụng hoặc sắc thái khác nhau. Vì người dùng đã nhập ý nghĩa cụ thể, bạn BẮT BUỘC phải:
1. "meaning": Giữ hoặc trau chuốt chuẩn xác theo đúng ý nghĩa "${trimmedMeaning}" mà người dùng yêu cầu (dưới 15 từ, ngắn gọn).
2. "connection": Đưa ra công thức kết nối (cách chia động từ/tính từ/danh từ) CỦA ĐÚNG CÁCH DÙNG NÀY.
3. "usageScope": Nêu rõ phạm vi và sắc thái sử dụng CỦA ĐÚNG CÁCH DÙNG NÀY (khi nào dùng, hạn chế vế sau, sắc thái cảm xúc...).
4. "notes": Ghi chú, mẹo nhớ hoặc phân biệt với mẫu tương đồng cho ĐÚNG CÁCH DÙNG NÀY.
5. "examples": BẮT BUỘC 2 câu ví dụ tiếng Nhật và bản dịch tiếng Việt PHẢI MINH HOẠ ĐÚNG Ý NGHĨA "${trimmedMeaning}" (TUYỆT ĐỐI không lấy ví dụ của cách dùng khác).
` : `
Nếu không có ý nghĩa cụ thể đi kèm, hãy chọn cách dùng phổ biến và trọng tâm nhất trong kỳ thi JLPT của mẫu ngữ pháp "${trimmedPattern}".
`);

    const prompt = useEnglish
        ? `You are a professional Japanese JLPT grammar teacher.
Create clean, concise, textbook-quality English study notes for the Japanese grammar pattern: "${trimmedPattern}".
${trimmedMeaning ? `- Requested meaning: "${trimmedMeaning}"` : ''}
${meaningInstruction}

MANDATORY STANDARDIZATION RULES (ALL EXPLANATIONS & TRANSLATIONS MUST BE IN ENGLISH):
0. pattern (Grammar Pattern):
   - Standardize cleanly.
   - STRICT FURIGANA RULE: Attach Hiragana readings ONLY immediately after Kanji as 漢字(かんじ) (NEVER wrap okurigana/particles inside the reading). CORRECT: '〜並(な)み', '〜込(こ)む', '〜際(さい)に', '〜上(うえ)は', '〜以上(いじょう)', '〜気味(ぎみ)', '〜次第(しだい)', '〜通(とお)り'.
   - NEVER put optional particles in parentheses directly after Kanji like '際(に)' or '上(で)'; write naturally as '〜際(さい)に' or '〜上(うえ)で'.
1. meaning (Super Short English Gloss):
   - MUST be a super concise English gloss/translation (2-8 words) so learners recall it at a glance.
   - GOOD examples: "〜るばかりだ" → "More and more...; Only keeps...", "〜上(うえ)は" → "Now that...; Once...", "〜並(な)み" → "On par with...", "〜わけがない" → "There is no way that...".
   - NEVER put long explanations inside "meaning" — put all explanations in "usageScope" and "notes".
2. connection (Connection Formula):
   - Minimalist textbook formula grouped with '/'. NEVER repeat the pattern multiple times.
   - Example: 'V-る / V-ない / Nの + うちに', 'V-る + ばかりだ', 'V-る / V-た / Nである + 上(うえ)は'.
3. usageScope (Usage & Detailed Explanation in English):
   - Explain the core nuance, register (spoken/written, positive/negative), and usage context in 1-2 crisp English sentences.
4. notes (Notes & Comparisons in English):
   - Key restrictions, common collocations, or distinction from similar grammar in 1 short English sentence (or "" if none).
5. examples (Example Sentences):
   - Exactly 2 short, practical everyday examples.
   - 'ja': Contextual furigana as 漢字(かんじ) strictly on Kanji (NO wrong On/Kun readings, NO wrapped particles, NO HTML tags <b>/<i>).
   - 'vi': Natural ENGLISH translation (keep the JSON key name "vi" for schema compatibility!) matching "meaning".

RETURN FORMAT:
Output ONLY a single valid JSON object, NO markdown code fences (\`\`\`json):
{
  "pattern": "...",
  "meaning": "...",
  "connection": "...",
  "usageScope": "...",
  "notes": "...",
  "examples": [
    { "ja": "...", "vi": "..." }
  ]
}`
        : `Bạn là giáo viên sư phạm tiếng Nhật JLPT chuyên nghiệp.
Hãy soạn nội dung chuẩn, ngắn gọn, súc tích cho mẫu ngữ pháp: "${trimmedPattern}".
${trimmedMeaning ? `- Ý nghĩa người dùng yêu cầu: "${trimmedMeaning}"` : ''}
${dbMatchInfo}
${meaningInstruction}

QUY TẮC CHUẨN HÓA BẮT BUỘC (CỰC KỲ QUAN TRỌNG):
0. pattern (Mẫu ngữ pháp):
   - Chuẩn hóa mẫu ngữ pháp gọn gàng.
   - QUY TẮC FURIGANA CHÍNH XÁC: Chỉ gắn phiên âm Hiragana dạng 漢字(かんじ) NGAY SAU cụm chữ Hán (KHÔNG bọc okurigana/trợ từ vào trong cách đọc). Ví dụ ĐÚNG: '〜並(な)み', '〜込(こ)む', '〜際(さい)に', '〜上(うえ)は', '〜以上(いじょう)', '〜気味(ぎみ)', '〜次第(しだい)', '〜通(とお)り'.
   - TUYỆT ĐỐI KHÔNG dùng ngoặc đơn cho trợ từ tùy chọn ngay sau chữ Hán như '際(に)' hay '上(で)' (sẽ bị hiển thị nhầm thành furigana); hãy viết liền tự nhiên như '〜際(さい)に' hoặc '〜上(うえ)で'.
1. meaning (Ý nghĩa — ƯU TIÊN TẠM DỊCH SIÊU NGẮN):
   - BẮT BUỘC chỉ là cụm TẠM DỊCH tiếng Việt ngắn gọn, tự nhiên nhất (từ 2 đến 8 từ), giúp người học liếc mắt là nhớ ngay.
   - Ví dụ ĐÚNG: "〜るばかりだ" → "Ngày càng...", "〜上(うえ)は" → "Một khi đã... thì phải...", "〜並(な)み" → "Ngang bằng với...", "〜わけがない" → "Làm gì có chuyện...".
   - TUYỆT ĐỐI KHÔNG viết câu giải thích dài dòng, không đưa ngữ cảnh hay sắc thái vào trường "meaning" — toàn bộ giải thích hãy chuyển sang "usageScope" và "notes". ${trimmedMeaning ? `Bám sát ý nghĩa: "${trimmedMeaning}".` : ''}
2. connection (Cách kết hợp):
   - Công thức kết nối TỐI GIẢN, gom thể từ loại bằng dấu '/'. TUYỆT ĐỐI KHÔNG lặp lại tên mẫu nhiều lần.
   - Chỉ gắn furigana chuẩn cho chữ Hán thực sự có trong mẫu (ví dụ: 'V-る / V-ない / Nの + うちに', 'V-る + ばかりだ', 'V-る / V-た / Nである + 上(うえ)は').
3. usageScope (Cách dùng & giải thích chi tiết):
   - Đưa TOÀN BỘ phần giải thích bản chất ngữ pháp, sắc thái (tích cực/tiêu cực, văn nói/văn viết) và bối cảnh dùng vào đây (1-2 câu súc tích, dễ hiểu). Ví dụ với "〜るばかりだ": "Diễn tả trạng thái biến đổi liên tục theo một chiều hướng, thường mang sắc thái tiêu cực (giá tăng, bệnh nặng thêm...)."
4. notes (Chú ý & phân biệt):
   - Ghi lưu ý quan trọng về hạn chế vế sau, từ đi kèm quen thuộc hoặc phân biệt với mẫu dễ nhầm (1 câu ngắn gọn, để "" nếu không có).
5. examples (Ví dụ minh họa):
   - Đúng 2 câu ví dụ ngắn, thực tế đời sống.
   - 'ja': Gắn furigana chuẩn xác theo đúng ngữ cảnh đọc của từng từ Kanji dạng 漢字(かんじ) (KHÔNG gắn sai âm On/Kun, KHÔNG bọc trợ từ, KHÔNG chứa thẻ HTML <b>/<i>). Ví dụ ĐÚNG: '物価(ぶっか)は上(あ)がるばかりだ。', '彼(かれ)は素人(しろうと)だが、料理(りょうり)の腕(うで)はプロ並(な)みだ。'.
   - 'vi': Dịch tiếng Việt tự nhiên, khớp chính xác với tạm dịch trong "meaning".

ĐỊNH DẠNG TRẢ VỀ:
Chỉ trả về DUY NHẤT một chuỗi JSON hợp lệ, KHÔNG có thẻ markdown bọc ngoài (\`\`\`json):
{
  "pattern": "...",
  "meaning": "...",
  "connection": "...",
  "usageScope": "...",
  "notes": "...",
  "examples": [
    { "ja": "...", "vi": "..." }
  ]
}`;

    const res = await callAI(prompt, null, 'grammar-notebook-ai');
    if (!res) throw new Error('Không nhận được phản hồi từ AI.');

    let clean = res.trim();
    if (clean.startsWith('```json')) clean = clean.slice(7);
    if (clean.startsWith('```')) clean = clean.slice(3);
    if (clean.endsWith('```')) clean = clean.slice(0, -3);
    clean = clean.trim();

    try {
        const parsed = JSON.parse(clean);
        return {
            pattern: stripHtml(parsed.pattern || ''),
            meaning: stripHtml(parsed.meaning || ''),
            connection: stripHtml(parsed.connection || ''),
            usageScope: stripHtml(parsed.usageScope || ''),
            notes: stripHtml(parsed.notes || ''),
            examples: Array.isArray(parsed.examples)
                ? parsed.examples.map(ex => ({
                    ja: stripHtml(ex.ja || ''),
                    vi: stripHtml(ex.vi || ex.en || ex.english || ex.translation || '')
                })).filter(ex => ex.ja || ex.vi)
                : []
        };
    } catch (e) {
        console.error('Failed to parse AI grammar response:', clean, e);
        throw new Error('Không thể phân tích phản hồi từ AI. Vui lòng thử lại.');
    }
};

/**
 * AI Batch Generator for a topic or raw list
 */
export const aiBatchGenerateGrammarNotebook = async (topicOrText, count = 5) => {
    if (!topicOrText || !topicOrText.trim()) {
        throw new Error('Vui lòng nhập chủ đề hoặc văn bản.');
    }

    const useEnglish = isEnglishExplanation();
    const prompt = useEnglish
        ? `You are a professional Japanese JLPT grammar teacher.
Generate a list of about ${count} Japanese grammar patterns based on the following topic or text:
"${topicOrText.trim()}"

MANDATORY STANDARDIZATION RULES (ALL EXPLANATIONS & TRANSLATIONS IN ENGLISH):
- pattern: Japanese grammar pattern. For Kanji, attach contextual furigana strictly as 漢字(かんじ) (e.g., '〜並(な)み', '〜込(こ)む', '〜際(さい)に', '〜上(うえ)は', '〜気味(ぎみ)'). NEVER wrap optional particles in parentheses like '際(に)'.
- meaning: MUST be a super concise English gloss (2-8 words, e.g., '〜るばかりだ' → 'More and more...', '〜上(うえ)は' → 'Now that...; Once...'). NEVER put long explanations in meaning — put details in usageScope and notes.
- connection: Minimalist formula grouped with '/' (e.g., "V-る / V-ない / Nの + うちに", "V-る + ばかりだ"), with accurate Kanji furigana.
- usageScope: Concise English explanation of nuance, register, and usage context (1-2 sentences).
- notes: Short English tip on restrictions, collocations, or distinctions (1 short sentence or "").
- examples: 1-2 short everyday examples. 'ja' with accurate contextual Kanji furigana as 漢字(かんじ) (NO HTML tags). 'vi' MUST contain the natural ENGLISH translation (keep key name "vi" for schema compatibility!).

RETURN FORMAT:
Output ONLY a valid JSON array [] of objects, NO markdown fences:
[
  {
    "pattern": "...",
    "meaning": "...",
    "connection": "...",
    "usageScope": "...",
    "notes": "...",
    "examples": [
      { "ja": "...", "vi": "..." }
    ]
  }
]`
        : `Bạn là giáo viên sư phạm tiếng Nhật JLPT chuyên nghiệp.
Hãy tạo danh sách khoảng ${count} mẫu ngữ pháp tiếng Nhật dựa trên chủ đề hoặc văn bản sau:
"${topicOrText.trim()}"

QUY TẮC CHUẨN HÓA BẮT BUỘC:
- pattern: Mẫu ngữ pháp. Nếu có chữ Hán Kanji, chỉ gắn furigana đúng cụm Kanji dạng 漢字(かんじ) (VD: '〜並(な)み', '〜込(こ)む', '〜際(さい)に', '〜上(うえ)は', '〜気味(ぎみ)'). TUYỆT ĐỐI KHÔNG viết trợ từ tùy chọn trong ngoặc sau Kanji như '際(に)'.
- meaning: BẮT BUỘC là cụm TẠM DỊCH tiếng Việt siêu ngắn gọn (2–8 từ, VD: '〜るばかりだ' → 'Ngày càng...', '〜上(うえ)は' → 'Một khi đã... thì phải...'). TUYỆT ĐỐI KHÔNG viết giải thích dài dòng trong trường meaning — đưa giải thích sang usageScope và notes.
- connection: Công thức tối giản, gom thể bằng '/' (VD: "V-る / V-ない / Nの + うちに", "V-る + ばかりだ"), có Kanji thì kèm furigana chuẩn.
- usageScope: Đưa toàn bộ giải thích chi tiết ý nghĩa, sắc thái và hoàn cảnh dùng vào đây (1-2 câu súc tích).
- notes: Lưu ý hạn chế vế sau, từ đi kèm hoặc mẹo phân biệt ngắn (1 câu ngắn hoặc để "").
- examples: 1-2 câu ví dụ ngắn thực tế. 'ja' gắn furigana chuẩn xác đúng âm đọc theo ngữ cảnh dạng 漢字(かんじ) (KHÔNG bọc trợ từ, KHÔNG chứa thẻ HTML <b>/<i>). 'vi' dịch tự nhiên khớp với nghĩa tạm dịch.

ĐỊNH DẠNG TRẢ VỀ:
Chỉ trả về DUY NHẤT một chuỗi JSON hợp lệ là một mảng [] các object, KHÔNG có thẻ markdown:
[
  {
    "pattern": "...",
    "meaning": "...",
    "connection": "...",
    "usageScope": "...",
    "notes": "...",
    "examples": [
      { "ja": "...", "vi": "..." }
    ]
  }
]`;

    const res = await callAI(prompt, null, 'grammar-notebook-batch');
    if (!res) throw new Error('Không nhận được phản hồi từ AI.');

    let clean = res.trim();
    if (clean.startsWith('```json')) clean = clean.slice(7);
    if (clean.startsWith('```')) clean = clean.slice(3);
    if (clean.endsWith('```')) clean = clean.slice(0, -3);
    clean = clean.trim();

    try {
        const parsed = JSON.parse(clean);
        if (!Array.isArray(parsed)) throw new Error('Dữ liệu trả về không phải là mảng.');
        return parsed.map(item => ({
            pattern: stripHtml(item.pattern || ''),
            meaning: stripHtml(item.meaning || ''),
            connection: stripHtml(item.connection || ''),
            usageScope: stripHtml(item.usageScope || ''),
            notes: stripHtml(item.notes || ''),
            examples: Array.isArray(item.examples)
                ? item.examples.map(ex => ({
                    ja: stripHtml(ex.ja || ''),
                    vi: stripHtml(ex.vi || ex.en || ex.english || ex.translation || '')
                })).filter(ex => ex.ja || ex.vi)
                : []
        }));
    } catch (e) {
        console.error('Failed to parse batch AI response:', clean, e);
        throw new Error('Không thể phân tích danh sách từ AI. Vui lòng thử lại.');
    }
};

/**
 * Toggle saving a notebook grammar item to SRS
 * Preserves existing review progress if item already had review data!
 */
export const toggleNotebookItemSrs = async (userId, item, notebookTitle, isCurrentlyBookmarked, existingSrs = null) => {
    if (!userId || !item || !item.id) return false;
    const srsDocRef = doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, item.id);
    const nextState = !isCurrentlyBookmarked;

    if (nextState) {
        const now = Date.now();
        const currentSrsMap = getCachedUserGrammarSrsData(userId) || {};
        const existing = existingSrs || currentSrsMap[item.id];

        const payload = {
            id: item.id,
            pattern: item.pattern,
            meaning: item.meaning,
            meaningShort: item.meaning,
            connection: item.connection || '',
            structure: item.connection || '',
            usageScope: item.usageScope || '',
            notes: item.notes || '',
            examples: item.examples || [],
            textbookTitle: notebookTitle || existing?.textbookTitle || 'Sổ tay ngữ pháp',
            lessonTitle: 'Sổ tay',
            level: 'Custom',
            isNotebookPoint: true,
            // CRITICAL: Preserve SRS progress and review cycle if already studied!
            interval: existing?.interval !== undefined ? existing.interval : 0,
            ease: existing?.ease !== undefined ? existing.ease : 2.5,
            nextReview: existing?.nextReview !== undefined ? existing.nextReview : now,
            lastReview: existing?.lastReview !== undefined ? existing.lastReview : now,
            reps: existing?.reps !== undefined ? existing.reps : 0,
            learningStep: existing?.learningStep !== undefined ? existing.learningStep : null,
            isLapsed: existing?.isLapsed !== undefined ? existing.isLapsed : false,
            lapseCount: existing?.lapseCount !== undefined ? existing.lapseCount : 0,
            prelapseInterval: existing?.prelapseInterval !== undefined ? existing.prelapseInterval : null,
            state: existing?.state || 'NEW'
        };

        // 1. Optimistic 0ms cache update so UI and review tabs react instantly
        updateCachedUserGrammarSrs(userId, item.id, payload);

        // 2. Background Firestore sync
        try {
            await setDoc(srsDocRef, payload, { merge: true });
        } catch (err) {
            console.warn('[toggleNotebookItemSrs] Cloud sync fallback:', err?.message || err);
        }

        if (!existing) {
            const today = getSafeLocalDateString();
            setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, today), {
                newGrammarAdded: increment(1)
            }, { merge: true }).catch(() => {});
        }
    } else {
        // 1. Optimistic removal
        updateCachedUserGrammarSrs(userId, item.id, null);

        // 2. Background deletion
        try {
            await deleteDoc(srsDocRef);
        } catch (err) {
            console.warn('[toggleNotebookItemSrs] Cloud delete fallback:', err?.message || err);
        }
    }

    return nextState;
};

/**
 * Save all grammar items of a notebook to SRS in a single batch
 * CRITICAL: PRESERVES review history & intervals of already-learned items!
 * Only newly added items start at interval 0 and state NEW.
 */
export const saveAllNotebookItemsToSrs = async (userId, items, notebookTitle, existingSrsMap = null) => {
    if (!userId || !items || items.length === 0) return { total: 0, newlyAdded: 0 };
    const batch = writeBatch(db);
    const now = Date.now();
    const currentSrsMap = existingSrsMap || getCachedUserGrammarSrsData(userId) || {};
    let count = 0;
    let newlyAddedCount = 0;

    items.forEach(item => {
        if (!item || !item.pattern || !item.meaning) return;
        const ref = doc(db, `artifacts/${appId}/users/${userId}/grammarSRS`, item.id);
        const existing = currentSrsMap[item.id];

        const payload = {
            id: item.id,
            pattern: item.pattern,
            meaning: item.meaning,
            meaningShort: item.meaning,
            connection: item.connection || '',
            structure: item.connection || '',
            usageScope: item.usageScope || '',
            notes: item.notes || '',
            examples: item.examples || [],
            textbookTitle: notebookTitle || existing?.textbookTitle || 'Sổ tay ngữ pháp',
            lessonTitle: 'Sổ tay',
            level: 'Custom',
            isNotebookPoint: true,
            // CRITICAL: Preserve existing SRS progress if already studied/reviewed!
            interval: existing?.interval !== undefined ? existing.interval : 0,
            ease: existing?.ease !== undefined ? existing.ease : 2.5,
            nextReview: existing?.nextReview !== undefined ? existing.nextReview : now,
            lastReview: existing?.lastReview !== undefined ? existing.lastReview : now,
            reps: existing?.reps !== undefined ? existing.reps : 0,
            learningStep: existing?.learningStep !== undefined ? existing.learningStep : null,
            isLapsed: existing?.isLapsed !== undefined ? existing.isLapsed : false,
            lapseCount: existing?.lapseCount !== undefined ? existing.lapseCount : 0,
            prelapseInterval: existing?.prelapseInterval !== undefined ? existing.prelapseInterval : null,
            state: existing?.state || 'NEW'
        };
        batch.set(ref, payload, { merge: true });
        // Optimistic cache update immediately for each item
        updateCachedUserGrammarSrs(userId, item.id, payload);
        count++;
        if (!existing) {
            newlyAddedCount++;
        }
    });

    if (count > 0) {
        try {
            await batch.commit();
            if (newlyAddedCount > 0) {
                const today = getSafeLocalDateString();
                setDoc(doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, today), {
                    newGrammarAdded: increment(newlyAddedCount)
                }, { merge: true }).catch(() => {});
            }
        } catch (err) {
            console.warn('[saveAllNotebookItemsToSrs] Batch commit fallback:', err?.message || err);
        }
    }

    return { total: count, newlyAdded: newlyAddedCount };
};

