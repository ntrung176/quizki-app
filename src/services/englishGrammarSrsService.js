/**
 * English Grammar SRS & Lazy Data Loader Service
 * - Loads 60 structured English grammar points from `public/data/english/grammar_60.json`
 * - Persists per-user Anki SRS review state (localStorage + Firestore sync)
 */

import { doc, getDoc, setDoc, increment } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { calculateAnkiSRS, isSrsCardDue, getLearnAheadLimitMs } from '../utils/srs';
import { getSafeLocalDateString } from '../utils/streakHelper';

const STORAGE_PREFIX = 'quizki_en_grammar_srs_v1_';
const DATA_CACHE_VERSION = 'v20261217_v3';
let grammarDbCache = null;

const getBaseDataUrl = () => {
    const base = (import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
    return `${base.replace(/\/$/, '')}/data/english`;
};

export const loadEnglishGrammar60 = async () => {
    if (grammarDbCache && (grammarDbCache.totalPoints || 0) >= 60) return grammarDbCache;
    const res = await fetch(`${getBaseDataUrl()}/grammar_60.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if ((data?.totalPoints || 0) >= 60) {
        grammarDbCache = data;
    }
    return data;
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
    return Object.entries(srsMap)
        .filter(([, item]) => item && isSrsCardDue(item, threshold))
        .map(([id]) => id);
};
