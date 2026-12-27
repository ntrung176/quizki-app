/**
 * Tadaima Tokyo — Persistence & Real QuizKi Card/SRS Bridge Service
 * Connects Japan Life gameplay seamlessly with QuizKi's Vocabulary Cards, Folders, and Anki SRS.
 */
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { getActiveSrsVocabCards } from '../utils/vocabFilter';
import { isVocabCardDue, getLearnAheadLimitMs } from '../utils/srs';
import { orderReviewQueueReviewedFirst } from '../utils/srsReviewQueue';
import { isEnglishCard } from '../utils/englishVocab';
import { getSafeLocalDateString } from '../utils/streakHelper';
import { ALL_3D_VOCAB } from '../data/japanLife3DData';
import { INITIAL_JAPAN_YEN, rollRandomRainyDay } from '../data/japanLifeEconomyData';

export const MAX_ENERGY = 10;
const ENERGY_REGEN_MS = 8 * 60 * 1000; // +1 energy every 8 minutes

export const createFreshDailyShift = (day = 1) => ({
    day,
    isRainy: rollRandomRainyDay(), // Random Osaka weather per day: ONLY rainy days require plastic rain-wrap (ビニール袋) at shop!
    clockMinutes: day === 1 ? 540 : 135, // Day 1: 09:00 (KIX Arrival); Day 2+: 02:15 (Morning Asahi Shift!)
    clockedInAt: null,       // Step 1 (02:15): Morning Shift Punch-In (出勤)
    busuPrepared: false,     // Step 2 (02:25): 7-brand Order Sheet (部数表)
    preppedPapers: false,    // Step 3 (02:40): Folding Machine (丁合機) + rain-wrap ONLY if isRainy
    loadedOntoCub: false,    // Step 4 (02:55): Loaded stack onto Honda Super Cub
    deliveredAll: false,     // Step 5 (03:00–04:45): Finished 12/12 stops on route
    postShiftChoice: null,
    wasCaughtMilking: false,
    clockedOutAt: null,      // Step 6 (05:15–05:30): Returned to Asahi shop & Punched Out (退勤)
    lastPayroll: null,
    nappedMorning: false,    // Step 7 (06:00–08:00): 2-Hour Morning Power Nap back at Apartment!
    attendedSchool: false,   // Step 8 (09:00–12:30): Morning classes at Hikari Language School
    schoolLessonsToday: 0,
    ateLunchToday: false,    // Step 9 (12:30–13:50): Returned home to cook/eat lunch
    cookedToday: false,
    // Step 10 (14:00–16:00): Afternoon Newspaper Shift (夕刊) -> unlocks 16:00+ Free Time!
    yukanClockedInAt: null,
    yukanClockedOutAt: null,
    yukanPayroll: null,
    trashDoneToday: false,
});

export const getDefaultJapanLifeState = () => ({
    economyVersion: 2,
    day: 1,
    timeOfDay: 'morning',
    yen: INITIAL_JAPAN_YEN, // 10 man (¥100,000) brought from home before arrival!
    stars: 0,
    energy: MAX_ENERGY,
    lastEnergyAt: Date.now(),
    fluency: 0,
    saitoTrust: 50,
    character: null,
    activeZoneId: 'airport',
    completedHotspots: {},
    documents: [],
    dailyShift: createFreshDailyShift(1),
    payrollHistory: [],
    utilityBillsPaid: {}, // { electricity: cycleNum, water: cycleNum, gas: cycleNum, mobile: cycleNum, rent: cycleNum }
    lineFriends: [],      // [{ uid, name, day, addedAt }]
    ownedDecor: [],       // ['smart_tv', 'sakura_tree', 'study_pc', 'guitar', 'tea_set']
    claimedDailyPlanDays: {}, // { [day]: true }
    npcBonds: {
        tanaka: 10,
        sato: 0,
        station_staff: 0,
        kenji: 0,
        haruka: 0,
        aoi: 0,
        yamada: 0,
        yuna: 0,
    },
    completedLocations: {},
    inventory: {},
    discoveredVocab: [],
    srsShiftStats: {
        totalReviewed: 0,
        totalCorrect: 0,
        bestCombo: 0,
        todayReviewed: 0,
        todayDate: getSafeLocalDateString(),
    },
    updatedAt: Date.now(),
});

const getLocalStorageKey = (userId) => `quizki_japan_life_v1_${userId || 'guest'}`;

export const applyEnergyRegen = (state) => {
    if (!state) return getDefaultJapanLifeState();
    const now = Date.now();
    const currentEnergy = typeof state.energy === 'number' ? state.energy : MAX_ENERGY;
    if (currentEnergy >= MAX_ENERGY) {
        return { ...state, energy: MAX_ENERGY, lastEnergyAt: now };
    }
    const elapsed = Math.max(0, now - (state.lastEnergyAt || now));
    const gained = Math.floor(elapsed / ENERGY_REGEN_MS);
    if (gained <= 0) return state;
    const nextEnergy = Math.min(MAX_ENERGY, currentEnergy + gained);
    return {
        ...state,
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= MAX_ENERGY ? now : (state.lastEnergyAt || now) + gained * ENERGY_REGEN_MS,
    };
};

export const normalizeTodayStats = (state) => {
    const today = getSafeLocalDateString();
    const stats = state?.srsShiftStats || {};
    if (stats.todayDate !== today) {
        return {
            ...state,
            srsShiftStats: {
                totalReviewed: stats.totalReviewed || 0,
                totalCorrect: stats.totalCorrect || 0,
                bestCombo: stats.bestCombo || 0,
                todayReviewed: 0,
                todayDate: today,
            },
        };
    }
    return state;
};

export const loadLocalJapanLifeState = (userId) => {
    try {
        const raw = localStorage.getItem(getLocalStorageKey(userId));
        if (!raw) return getDefaultJapanLifeState();
        const parsed = JSON.parse(raw);
        const migratedYen = !parsed.economyVersion
            ? Math.max(INITIAL_JAPAN_YEN, Number(parsed.yen) || 0)
            : (Number(parsed.yen) ?? INITIAL_JAPAN_YEN);
        const merged = {
            ...getDefaultJapanLifeState(),
            ...parsed,
            economyVersion: 2,
            yen: migratedYen,
            dailyShift: { ...createFreshDailyShift(parsed.day || 1), ...(parsed.dailyShift || {}) },
            payrollHistory: Array.isArray(parsed.payrollHistory) ? parsed.payrollHistory : [],
            utilityBillsPaid: { ...(parsed.utilityBillsPaid || {}) },
            lineFriends: Array.isArray(parsed.lineFriends) ? parsed.lineFriends : [],
            ownedDecor: Array.isArray(parsed.ownedDecor) ? parsed.ownedDecor : [],
            claimedDailyPlanDays: { ...(parsed.claimedDailyPlanDays || {}) },
            npcBonds: { ...getDefaultJapanLifeState().npcBonds, ...(parsed.npcBonds || {}) },
            completedLocations: { ...(parsed.completedLocations || {}) },
            completedHotspots: { ...(parsed.completedHotspots || {}) },
            documents: Array.isArray(parsed.documents) ? parsed.documents : [],
            inventory: { ...(parsed.inventory || {}) },
            discoveredVocab: Array.isArray(parsed.discoveredVocab) ? parsed.discoveredVocab : [],
            srsShiftStats: { ...getDefaultJapanLifeState().srsShiftStats, ...(parsed.srsShiftStats || {}) },
        };
        return normalizeTodayStats(applyEnergyRegen(merged));
    } catch {
        return getDefaultJapanLifeState();
    }
};

export const saveJapanLifeState = (userId, nextState) => {
    const stamped = { ...nextState, updatedAt: Date.now() };
    try {
        localStorage.setItem(getLocalStorageKey(userId), JSON.stringify(stamped));
    } catch { /* ignore storage quota */ }

    if (userId && db && appId) {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/japanLifeProgress`);
        setDoc(ref, stamped, { merge: true }).catch(() => {});
    }
    return stamped;
};

export const fetchCloudJapanLifeState = async (userId) => {
    if (!userId || !db || !appId) return null;
    try {
        const ref = doc(db, `artifacts/${appId}/users/${userId}/settings/japanLifeProgress`);
        const snap = await getDoc(ref);
        if (!snap.exists()) return null;
        const data = snap.data();
        const migratedYen = !data.economyVersion
            ? Math.max(INITIAL_JAPAN_YEN, Number(data.yen) || 0)
            : (Number(data.yen) ?? INITIAL_JAPAN_YEN);
        const merged = {
            ...getDefaultJapanLifeState(),
            ...data,
            economyVersion: 2,
            yen: migratedYen,
            dailyShift: { ...createFreshDailyShift(data.day || 1), ...(data.dailyShift || {}) },
            payrollHistory: Array.isArray(data.payrollHistory) ? data.payrollHistory : [],
            utilityBillsPaid: { ...(data.utilityBillsPaid || {}) },
            lineFriends: Array.isArray(data.lineFriends) ? data.lineFriends : [],
            ownedDecor: Array.isArray(data.ownedDecor) ? data.ownedDecor : [],
            claimedDailyPlanDays: { ...(data.claimedDailyPlanDays || {}) },
            npcBonds: { ...getDefaultJapanLifeState().npcBonds, ...(data.npcBonds || {}) },
            completedLocations: { ...(data.completedLocations || {}) },
            completedHotspots: { ...(data.completedHotspots || {}) },
            documents: Array.isArray(data.documents) ? data.documents : [],
            inventory: { ...(data.inventory || {}) },
            discoveredVocab: Array.isArray(data.discoveredVocab) ? data.discoveredVocab : [],
            srsShiftStats: { ...getDefaultJapanLifeState().srsShiftStats, ...(data.srsShiftStats || {}) },
        };
        return normalizeTodayStats(applyEnergyRegen(merged));
    } catch {
        return null;
    }
};

// ======================== QUIZKI CARD & SRS BRIDGE ========================

export const normalizeJaKey = (text = '') =>
    String(text || '')
        .trim()
        .replace(/\s+/g, '')
        .toLowerCase();

export const getExistingJaFrontSet = (allCards = []) => {
    const set = new Set();
    for (const c of allCards) {
        if (!c?.front) continue;
        if (isEnglishCard(c, false)) continue;
        set.add(normalizeJaKey(c.front));
    }
    return set;
};

export const buildGameCardPayload = (vocabItem, folderId = null) => ({
    front: String(vocabItem.front || '').trim(),
    hiragana: String(vocabItem.hiragana || vocabItem.reading || '').trim(),
    back: String(vocabItem.back || vocabItem.meaning || '').trim(),
    sinoVietnamese: String(vocabItem.sinoVietnamese || '').trim(),
    pos: vocabItem.pos || 'N',
    level: vocabItem.level || 'N5',
    example: String(vocabItem.example || '').trim(),
    exampleMeaning: String(vocabItem.exampleMeaning || '').trim(),
    nuance: String(vocabItem.nuance || '').trim(),
    targetLanguage: 'ja',
    srsEnabled: true,
    ...(folderId ? { folderId } : {}),
});

/**
 * Pulls REAL Japanese SRS cards from QuizKi's live store.
 * Returns both due cards (ordered reviewed-first, new-last) and all active Japanese cards.
 */
export const buildJapaneseSrsQueues = ({ allCards = [], folders = [], cardFolders = {} }) => {
    const activeCards = getActiveSrsVocabCards({
        allCards,
        folders,
        cardFolders,
        targetLanguage: 'ja',
        isFoldersLoaded: true,
    });

    const threshold = Date.now() + getLearnAheadLimitMs();
    const rawDue = activeCards.filter((c) => isVocabCardDue(c, threshold));
    const dueCards = orderReviewQueueReviewedFirst(rawDue);

    const allJaCards = allCards.filter((c) => c?.front && c?.back && !isEnglishCard(c, false));

    return {
        dueCards,
        activeCards,
        allJaCards,
        dueCount: dueCards.length,
        totalJaCount: allJaCards.length,
    };
};

/**
 * Generates 4 multiple-choice options for a real SRS card inside Tadaima SRS Street Quests.
 * Supports two question styles:
 *  - 'jp_to_vi': Show Japanese (+ optional listening) -> pick Vietnamese meaning
 *  - 'vi_to_jp': Show Vietnamese meaning -> pick Japanese word
 */
export const buildSrsQuestOptions = (card, allJaCards = [], mode = 'jp_to_vi') => {
    const correctVal = mode === 'jp_to_vi' ? String(card.back || '').trim() : String(card.front || '').trim();
    const correctKey = normalizeJaKey(correctVal);

    const pool = [];
    const seen = new Set([correctKey]);

    const pushCandidate = (item) => {
        const val = mode === 'jp_to_vi' ? String(item.back || '').trim() : String(item.front || '').trim();
        const key = normalizeJaKey(val);
        if (!val || seen.has(key)) return;
        seen.add(key);
        pool.push({
            label: val,
            sub: mode === 'vi_to_jp' ? (item.hiragana || '') : '',
            isCorrect: false,
        });
    };

    // Prioritize distractors from user's own Japanese cards first, then Tadaima vocab bank
    const shuffledUser = [...allJaCards].sort(() => Math.random() - 0.5);
    for (const c of shuffledUser) {
        if (pool.length >= 12) break;
        pushCandidate(c);
    }
    const shuffledBuiltIn = [...ALL_3D_VOCAB].sort(() => Math.random() - 0.5);
    for (const v of shuffledBuiltIn) {
        if (pool.length >= 15) break;
        pushCandidate(v);
    }

    const distractors = pool.slice(0, 3);
    const options = [
        {
            label: correctVal,
            sub: mode === 'vi_to_jp' ? (card.hiragana || '') : '',
            isCorrect: true,
        },
        ...distractors,
    ];

    // Fisher-Yates shuffle
    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }
    return options;
};
