/**
 * English Grammar SRS & Lazy Data Loader Service
 * - Loads 120 structured CEFR A1-C2 English grammar points (`grammar_120.json` with fallback to `grammar_60.json`)
 * - Persists per-user Anki SRS review state (localStorage + Firestore sync)
 */

import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { calculateAnkiSRS, isSrsCardDue, getLearnAheadLimitMs, getCardPreviewIntervals } from '../utils/srs';
import { getSafeLocalDateString } from '../utils/streakHelper';

const STORAGE_PREFIX = 'quizki_en_grammar_srs_v1_';
const DATA_CACHE_VERSION = 'v20261223_v5';
let grammarDbCache = null;
let grammarManifestCache = null;
let grammarAppendixCache = null;
const grammarBookCache = new Map();

const getBaseDataUrl = () => {
    const base = (import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
    return `${base.replace(/\/$/, '')}/data/english`;
};

export const loadEnglishGrammarManifest = async () => {
    if (grammarManifestCache) return grammarManifestCache;
    const res = await fetch(`${getBaseDataUrl()}/grammar_manifest.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    grammarManifestCache = await res.json();
    return grammarManifestCache;
};

export const loadEnglishGrammarBook = async (bookId) => {
    if (!bookId) return null;
    if (grammarBookCache.has(bookId)) return grammarBookCache.get(bookId);
    const res = await fetch(`${getBaseDataUrl()}/grammar_${bookId}.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    grammarBookCache.set(bookId, data);
    return data;
};

export const loadEnglishGrammarAppendix = async () => {
    if (grammarAppendixCache) return grammarAppendixCache;
    const res = await fetch(`${getBaseDataUrl()}/grammar_appendix.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    grammarAppendixCache = await res.json();
    return grammarAppendixCache;
};

export const loadEnglishGrammar60 = async () => {
    if (grammarDbCache && (grammarDbCache.totalPoints || 0) >= 60) return grammarDbCache;
    let res = await fetch(`${getBaseDataUrl()}/grammar_120.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) {
        res = await fetch(`${getBaseDataUrl()}/grammar_60.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if ((data?.totalPoints || 0) >= 60) {
        grammarDbCache = data;
    }
    return data;
};

export const loadEnglishGrammarDb = loadEnglishGrammar60;

/**
 * Resolve any list of saved English grammar SRS IDs across all 3 Books (red/blue/green)
 * AND legacy 120-point IDs (`en_g01`..`en_g120`) without eagerly fetching unneeded books.
 */
export const resolveEnglishGrammarPointsByIds = async (ids = []) => {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const needBooks = new Set();
    let needLegacy = false;
    for (const id of ids) {
        const s = String(id || '');
        if (s.startsWith('red_')) needBooks.add('red');
        else if (s.startsWith('blue_')) needBooks.add('blue');
        else if (s.startsWith('green_')) needBooks.add('green');
        else needLegacy = true;
    }

    const byId = new Map();
    const tasks = [];
    for (const bId of needBooks) {
        tasks.push(
            loadEnglishGrammarBook(bId)
                .then(book => {
                    for (const sec of book?.sections || []) {
                        for (const u of sec.units || []) {
                            byId.set(u.id, { ...u, _sectionTitle: sec.title, _bookTitle: book.title });
                        }
                    }
                })
                .catch(() => {})
        );
    }
    if (needLegacy) {
        tasks.push(
            loadEnglishGrammar60()
                .then(dbData => {
                    for (const mod of dbData?.modules || []) {
                        for (const it of mod.items || []) {
                            byId.set(it.id, { ...it, _sectionTitle: mod.title });
                        }
                    }
                })
                .catch(() => {})
        );
    }
    await Promise.all(tasks);
    return ids.map(id => byId.get(id)).filter(Boolean);
};

export const loadEnglishThemedDecks = async () => {
    const res = await fetch(`${getBaseDataUrl()}/themed_decks.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
};

const getStorageKey = (userId) => `${STORAGE_PREFIX}${userId || 'guest'}`;

export const readLocalEnglishGrammarSrs = (userId) => {
    try {
        const raw = localStorage.getItem(getStorageKey(userId));
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
};

export const writeLocalEnglishGrammarSrs = (userId, map) => {
    try {
        localStorage.setItem(getStorageKey(userId), JSON.stringify(map || {}));
    } catch (_) {}
};

export const syncEnglishGrammarSrsFromCloud = async (userId) => {
    const local = readLocalEnglishGrammarSrs(userId);
    if (!userId || !db || !appId) return local;
    try {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/englishGrammarSrs`);
        const snap = await getDoc(ref);
        if (snap.exists()) {
            const cloud = snap.data()?.items || {};
            const merged = { ...local };
            for (const [id, item] of Object.entries(cloud)) {
                if (!merged[id] || (item.updatedAt || 0) >= (merged[id].updatedAt || 0)) {
                    merged[id] = item;
                }
            }
            writeLocalEnglishGrammarSrs(userId, merged);
            return merged;
        }
    } catch (_) {}
    return local;
};

const persistCloudSrs = async (userId, map) => {
    if (!userId || !db || !appId) return;
    try {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/englishGrammarSrs`);
        await setDoc(ref, { items: map, updatedAt: Date.now() }, { merge: true });
    } catch (_) {}
};

export const saveGrammarPointToSrs = async (userId, pointId) => {
    const current = readLocalEnglishGrammarSrs(userId);
    if (current[pointId]) return current;
    const now = Date.now();
    const next = {
        ...current,
        [pointId]: {
            id: pointId,
            addedAt: now,
            updatedAt: now,
            nextReview: now,
            interval: 0,
            ease: 2.5,
            reps: 0,
            state: 'NEW'
        }
    };
    writeLocalEnglishGrammarSrs(userId, next);
    persistCloudSrs(userId, next);
    return next;
};

export const saveManyGrammarPointsToSrs = async (userId, pointIds = []) => {
    const current = readLocalEnglishGrammarSrs(userId);
    const now = Date.now();
    let added = 0;
    const next = { ...current };
    for (const pointId of pointIds) {
        if (!pointId || next[pointId]) continue;
        next[pointId] = {
            id: pointId,
            addedAt: now + added,
            updatedAt: now,
            nextReview: now,
            interval: 0,
            ease: 2.5,
            reps: 0,
            state: 'NEW'
        };
        added++;
    }
    if (added > 0) {
        writeLocalEnglishGrammarSrs(userId, next);
        persistCloudSrs(userId, next);
    }
    return { nextMap: next, added };
};

export const removeGrammarPointFromSrs = async (userId, pointId) => {
    const current = readLocalEnglishGrammarSrs(userId);
    if (!current[pointId]) return current;
    const next = { ...current };
    delete next[pointId];
    writeLocalEnglishGrammarSrs(userId, next);
    persistCloudSrs(userId, next);
    return next;
};

export const rateEnglishGrammarSrs = async (userId, pointId, rating) => {
    const current = readLocalEnglishGrammarSrs(userId);
    const existing = current[pointId] || { id: pointId, interval: 0, ease: 2.5, reps: 0, state: 'NEW' };
    const result = calculateAnkiSRS(existing, rating);
    const now = Date.now();
    const offsetMs = result.nextReviewOffsetMs !== undefined ? result.nextReviewOffsetMs : (result.interval * 60000);
    const updated = {
        ...existing,
        interval: result.interval,
        ease: result.ease,
        reps: result.reps,
        learningStep: result.learningStep,
        isLapsed: result.isLapsed,
        lapseCount: result.lapseCount,
        state: result.state,
        lastReviewed: now,
        nextReview: now + offsetMs,
        updatedAt: now
    };
    const next = { ...current, [pointId]: updated };
    writeLocalEnglishGrammarSrs(userId, next);
    persistCloudSrs(userId, next);
    if (userId && db && appId) {
        const todayStr = getSafeLocalDateString();
        const activityRef = doc(db, `artifacts/${appId}/users/${userId}/dailyActivity`, todayStr);
        setDoc(activityRef, {
            enGrammarReviewsDone: increment(1),
            enReviewsDone: increment(1),
            reviewsDone: increment(1),
            lastUpdated: now,
        }, { merge: true }).catch(() => {});
    }
    return { nextMap: next, result };
};

export const getDueEnglishGrammarIds = (srsMap = {}) => {
    const threshold = Date.now() + getLearnAheadLimitMs();
    const dueEntries = Object.entries(srsMap)
        .filter(([, item]) => item && isSrsCardDue(item, threshold));

    // Order reviewed cards (longer intervals first -> short intervals) before brand-new (reps === 0) cards
    const reviewed = dueEntries.filter(([, it]) => (it.reps || 0) > 0 && it.state !== 'NEW');
    const brandNew = dueEntries.filter(([, it]) => !((it.reps || 0) > 0 && it.state !== 'NEW'));

    reviewed.sort(([, a], [, b]) => (b.interval || 0) - (a.interval || 0));
    brandNew.sort(([, a], [, b]) => (a.addedAt || 0) - (b.addedAt || 0));

    return [...reviewed, ...brandNew].map(([id]) => id);
};

const formatMinutesLabel = (mins) => {
    const m = Math.max(1, Math.round(mins || 1));
    if (m < 60) return `${m} phút`;
    if (m < 1440) return `${Math.round(m / 60)} giờ`;
    const days = Math.round(m / 1440);
    if (days < 30) return `${days} ngày`;
    if (days < 365) return `${(days / 30).toFixed(1).replace(/\.0$/, '')} tháng`;
    return `${(days / 365).toFixed(1).replace(/\.0$/, '')} năm`;
};

export const getEnglishGrammarRatingLabels = (srsItem, pointId = null) => {
    const base = srsItem || { id: pointId, interval: 0, ease: 2.5, reps: 0, state: 'NEW' };
    const previews = getCardPreviewIntervals(base, pointId || base.id);
    return {
        again: formatMinutesLabel(previews.again),
        hard: formatMinutesLabel(previews.hard),
        good: formatMinutesLabel(previews.good),
        easy: formatMinutesLabel(previews.easy)
    };
};
