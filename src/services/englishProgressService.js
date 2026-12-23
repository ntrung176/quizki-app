/**
 * English Practice Progress & AI Scorecard History Cloud-Sync Service
 * - Offline-first via localStorage + seamless Firestore merge under:
 *   `artifacts/{appId}/users/{userId}/settings/englishProgress`
 * - Preserves Dictation progress, Part 5 stats, Grammar done flags,
 *   Mini-Test scores, and AI-graded Writing & Speaking history across devices.
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, appId } from '../config/firebase';

const STORAGE_PREFIX = 'quizki_en_progress_v1_';
const MAX_HISTORY = 15;

const DEFAULT_PROGRESS = () => ({
    dictationCompletedIds: [],
    grammarDoneIds: [],
    vocabUnitDoneIds: [],
    guidedGoal: '',
    part5AnsweredIds: [],
    part5CorrectIds: [],
    writingHistory: [],
    speakingHistory: [],
    miniTestHistory: [],
    updatedAt: 0
});

const getStorageKey = (userId) => `${STORAGE_PREFIX}${userId || 'guest'}`;

const uniqueList = (arr = []) => [...new Set((arr || []).filter(Boolean))];

const mergeHistoryById = (localArr = [], cloudArr = [], maxLen = MAX_HISTORY) => {
    const map = new Map();
    [...(cloudArr || []), ...(localArr || [])].forEach(item => {
        if (!item || !item.id) return;
        const existing = map.get(item.id);
        if (!existing || (item.createdAt || 0) >= (existing.createdAt || 0)) {
            map.set(item.id, item);
        }
    });
    return [...map.values()]
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, maxLen);
};

export const readLocalEnglishProgress = (userId) => {
    try {
        const raw = localStorage.getItem(getStorageKey(userId));
        if (!raw) {
            // Migrate any legacy localStorage keys gracefully on first load
            const base = DEFAULT_PROGRESS();
            try {
                const legacyGrammar = JSON.parse(localStorage.getItem('quizki_en_grammar_done') || '[]');
                if (Array.isArray(legacyGrammar)) base.grammarDoneIds = uniqueList(legacyGrammar);
            } catch (_) {}
            try {
                const legacyMini = JSON.parse(localStorage.getItem('quizki_en_minitest_history_v1') || '[]');
                if (Array.isArray(legacyMini)) {
                    base.miniTestHistory = legacyMini.slice(0, MAX_HISTORY).map((x, idx) => ({
                        ...x,
                        createdAt: x.createdAt || (Date.now() - idx * 1000)
                    }));
                }
            } catch (_) {}
            return base;
        }
        return { ...DEFAULT_PROGRESS(), ...JSON.parse(raw) };
    } catch {
        return DEFAULT_PROGRESS();
    }
};

export const writeLocalEnglishProgress = (userId, data) => {
    try {
        localStorage.setItem(getStorageKey(userId), JSON.stringify(data));
    } catch (_) {}
};

const persistCloudProgress = async (userId, data) => {
    if (!userId || !db || !appId) return;
    try {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/englishProgress`);
        await setDoc(ref, data, { merge: true });
    } catch (_) {}
};

export const syncEnglishProgressFromCloud = async (userId) => {
    const local = readLocalEnglishProgress(userId);
    if (!userId || !db || !appId) return local;
    try {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/englishProgress`);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
            // Push migrated local state up if non-empty
            const hasAny = local.dictationCompletedIds.length > 0
                || local.grammarDoneIds.length > 0
                || local.miniTestHistory.length > 0
                || local.writingHistory.length > 0
                || local.speakingHistory.length > 0;
            if (hasAny) {
                await persistCloudProgress(userId, { ...local, updatedAt: Date.now() });
            }
            return local;
        }
        const cloud = { ...DEFAULT_PROGRESS(), ...(snap.data() || {}) };
        const merged = {
            dictationCompletedIds: uniqueList([...local.dictationCompletedIds, ...cloud.dictationCompletedIds]),
            grammarDoneIds: uniqueList([...local.grammarDoneIds, ...cloud.grammarDoneIds]),
            vocabUnitDoneIds: uniqueList([...(local.vocabUnitDoneIds || []), ...(cloud.vocabUnitDoneIds || [])]),
            guidedGoal: (local.updatedAt || 0) >= (cloud.updatedAt || 0)
                ? (local.guidedGoal || cloud.guidedGoal || '')
                : (cloud.guidedGoal || local.guidedGoal || ''),
            part5AnsweredIds: uniqueList([...local.part5AnsweredIds, ...cloud.part5AnsweredIds]),
            part5CorrectIds: uniqueList([...local.part5CorrectIds, ...cloud.part5CorrectIds]),
            writingHistory: mergeHistoryById(local.writingHistory, cloud.writingHistory, MAX_HISTORY),
            speakingHistory: mergeHistoryById(local.speakingHistory, cloud.speakingHistory, 12),
            miniTestHistory: mergeHistoryById(local.miniTestHistory, cloud.miniTestHistory, MAX_HISTORY),
            updatedAt: Math.max(local.updatedAt || 0, cloud.updatedAt || 0)
        };
        writeLocalEnglishProgress(userId, merged);
        return merged;
    } catch (_) {
        return local;
    }
};

const mutateProgress = (userId, updater) => {
    const current = readLocalEnglishProgress(userId);
    const next = { ...updater(current), updatedAt: Date.now() };
    writeLocalEnglishProgress(userId, next);
    persistCloudProgress(userId, next);
    try {
        window.dispatchEvent(new CustomEvent('english-progress-updated'));
    } catch (_) {}
    return next;
};

export const markDictationCompleted = (userId, itemId) =>
    mutateProgress(userId, (cur) => ({
        ...cur,
        dictationCompletedIds: uniqueList([...cur.dictationCompletedIds, itemId])
    }));

export const markEnglishGrammarDone = (userId, pointId) =>
    mutateProgress(userId, (cur) => ({
        ...cur,
        grammarDoneIds: uniqueList([...cur.grammarDoneIds, pointId])
    }));

export const markEnglishVocabUnitDone = (userId, unitKey) =>
    mutateProgress(userId, (cur) => ({
        ...cur,
        vocabUnitDoneIds: uniqueList([...(cur.vocabUnitDoneIds || []), unitKey])
    }));

export const setEnglishGuidedGoal = (userId, goal) =>
    mutateProgress(userId, (cur) => ({
        ...cur,
        guidedGoal: goal || ''
    }));

export const recordPart5Answer = (userId, questionId, isCorrect) =>
    mutateProgress(userId, (cur) => ({
        ...cur,
        part5AnsweredIds: uniqueList([...cur.part5AnsweredIds, questionId]),
        part5CorrectIds: isCorrect
            ? uniqueList([...cur.part5CorrectIds, questionId])
            : cur.part5CorrectIds
    }));

export const saveWritingAttempt = (userId, entry) =>
    mutateProgress(userId, (cur) => {
        const cleanEntry = {
            id: entry.id || `w_${Date.now()}`,
            createdAt: entry.createdAt || Date.now(),
            date: entry.date || new Date().toLocaleDateString('vi-VN'),
            taskType: entry.taskType || '',
            promptId: entry.promptId || '',
            title: entry.title || 'Writing Essay',
            essay: String(entry.essay || '').slice(0, 6000),
            wordCount: Number(entry.wordCount) || 0,
            overallBand: entry.report?.overallBand ?? entry.report?.overallScore ?? null,
            cefr: entry.report?.cefr || '',
            report: entry.report || null
        };
        return {
            ...cur,
            writingHistory: mergeHistoryById([cleanEntry], cur.writingHistory, MAX_HISTORY)
        };
    });

export const saveSpeakingAttempt = (userId, entry) =>
    mutateProgress(userId, (cur) => {
        const cleanEntry = {
            id: entry.id || `sp_${Date.now()}`,
            createdAt: entry.createdAt || Date.now(),
            date: entry.date || new Date().toLocaleDateString('vi-VN'),
            setId: entry.setId || '',
            topic: entry.topic || '',
            title: entry.title || 'IELTS Speaking Mock',
            responses: (entry.responses || []).slice(0, 12),
            overallBand: entry.report?.overallBand ?? null,
            cefr: entry.report?.cefr || '',
            report: entry.report || null
        };
        return {
            ...cur,
            speakingHistory: mergeHistoryById([cleanEntry], cur.speakingHistory, 12)
        };
    });

export const saveMiniTestAttempt = (userId, entry) =>
    mutateProgress(userId, (cur) => {
        const cleanEntry = {
            ...entry,
            id: entry.id || `mt_${Date.now()}`,
            createdAt: entry.createdAt || Date.now()
        };
        return {
            ...cur,
            miniTestHistory: mergeHistoryById([cleanEntry], cur.miniTestHistory, MAX_HISTORY)
        };
    });
