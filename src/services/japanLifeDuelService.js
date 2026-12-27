/**
 * Tadaima Kansai 3D — Live Online Player Gifts (+3 Energy Boss Coffee!)
 * & Real-Time 5-Question Japanese SRS 1v1 Speed Duel Service!
 * Works seamlessly across devices via Firestore AND across browser tabs via BroadcastChannel.
 */
import {
    collection,
    doc,
    addDoc,
    setDoc,
    getDoc,
    deleteDoc,
    onSnapshot,
    query,
    where,
} from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { ALL_3D_VOCAB } from '../data/japanLife3DData';
import { stripOnlyFuriganaBrackets } from '../components/ui/FuriganaText';

const SOCIAL_BC_NAME = 'quizki_japan_life_social_events_v1';
const DUEL_BC_NAME = 'quizki_japan_life_duels_v1';

/**
 * Build 5 clean Japanese multiple-choice SRS Duel questions shared identically between both duelists!
 */
export const buildSrsDuelQuestions = (userJaCards = []) => {
    const cleanUser = (userJaCards || [])
        .filter((c) => c?.front && c?.back)
        .map((c) => ({
            front: stripOnlyFuriganaBrackets(c.front),
            hiragana: c.hiragana || c.reading || '',
            back: String(c.back).trim(),
        }));
    const fallbackPool = (ALL_3D_VOCAB || [])
        .filter((v) => v?.front && v?.back)
        .map((v) => ({
            front: stripOnlyFuriganaBrackets(v.front),
            hiragana: v.hiragana || '',
            back: String(v.back).trim(),
        }));

    const combined = [...cleanUser.sort(() => Math.random() - 0.5).slice(0, 12), ...fallbackPool];
    const seen = new Set();
    const unique = [];
    for (const item of combined) {
        const key = item.front.toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        unique.push(item);
    }

    const picked = unique.sort(() => Math.random() - 0.5).slice(0, 5);
    return picked.map((q) => {
        const wrongSet = new Set([q.back]);
        const wrongs = [];
        for (const cand of [...unique].sort(() => Math.random() - 0.5)) {
            if (wrongs.length >= 3) break;
            if (!wrongSet.has(cand.back)) {
                wrongSet.add(cand.back);
                wrongs.push(cand.back);
            }
        }
        const options = [
            { label: q.back, isCorrect: true },
            ...wrongs.map((w) => ({ label: w, isCorrect: false })),
        ].sort(() => Math.random() - 0.5);
        return {
            front: q.front,
            hiragana: q.hiragana,
            correctLabel: q.back,
            options,
        };
    });
};

/**
 * Deliver a REAL online gift (e.g. Hot Boss Coffee +3 Energy) to another player!
 */
export const sendPlayerGiftEvent = async ({ fromUid, fromName, toUid, itemName = 'Cà phê nóng Boss', energyGain = 3 }) => {
    if (!fromUid || !toUid || fromUid === toUid) return false;
    const payload = {
        id: `gift_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'coffee_gift',
        fromUid,
        fromName: fromName || 'Học viên',
        toUid,
        itemName,
        energyGain,
        createdAt: Date.now(),
    };
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel(SOCIAL_BC_NAME);
            bc.postMessage(payload);
            bc.close();
        }
    } catch { /* ignore */ }

    if (db && appId && !String(fromUid).startsWith('guest_') && !String(toUid).startsWith('guest_')) {
        try {
            await addDoc(collection(db, `artifacts/${appId}/japanLifeSocialEvents/${toUid}/events`), payload);
        } catch { /* broadcast still works */ }
    }
    return true;
};

/**
 * Create a live 1v1 SRS Duel Room and send an instant invite to the opponent!
 */
export const createSrsDuelChallenge = async ({
    challengerUid,
    challengerName,
    opponentUid,
    opponentName,
    questions,
}) => {
    const duelId = `duel_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const duelDoc = {
        id: duelId,
        status: 'open', // 'open' | 'active' | 'finished'
        createdAt: Date.now(),
        questions,
        players: {
            [challengerUid]: { uid: challengerUid, name: challengerName || 'Bạn', score: 0, answered: 0, finished: false },
            [opponentUid]: { uid: opponentUid, name: opponentName || 'Đối thủ', score: 0, answered: 0, finished: false },
        },
        challengerUid,
        opponentUid,
    };

    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const bcD = new BroadcastChannel(DUEL_BC_NAME);
            bcD.postMessage({ kind: 'state', duel: duelDoc });
            bcD.close();
            const bcS = new BroadcastChannel(SOCIAL_BC_NAME);
            bcS.postMessage({
                id: `inv_${duelId}`,
                type: 'duel_invite',
                duelId,
                fromUid: challengerUid,
                fromName: challengerName || 'Học viên',
                toUid: opponentUid,
                duel: duelDoc,
                createdAt: Date.now(),
            });
            bcS.close();
        }
    } catch { /* ignore */ }

    if (db && appId && !String(challengerUid).startsWith('guest_') && !String(opponentUid).startsWith('guest_')) {
        try {
            await setDoc(doc(db, `artifacts/${appId}/japanLifeDuels/${duelId}`), duelDoc);
            await addDoc(collection(db, `artifacts/${appId}/japanLifeSocialEvents/${opponentUid}/events`), {
                type: 'duel_invite',
                duelId,
                fromUid: challengerUid,
                fromName: challengerName || 'Học viên',
                toUid: opponentUid,
                createdAt: Date.now(),
            });
        } catch { /* fallback local/BC */ }
    }

    return duelDoc;
};

/**
 * Subscribe to real-time incoming Coffee Gifts & SRS Duel Invites for the local player!
 */
export const subscribeIncomingSocialEvents = ({ localUid, onGiftReceived, onDuelInvite }) => {
    if (!localUid) return () => {};
    const seenIds = new Set();

    const handleEvent = (ev) => {
        if (!ev || ev.toUid !== localUid) return;
        const key = ev.id || `${ev.type}_${ev.createdAt}_${ev.fromUid}`;
        if (seenIds.has(key)) return;
        seenIds.add(key);
        if (ev.type === 'coffee_gift') onGiftReceived?.(ev);
        else if (ev.type === 'duel_invite') onDuelInvite?.(ev);
    };

    let bc = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            bc = new BroadcastChannel(SOCIAL_BC_NAME);
            bc.onmessage = (e) => handleEvent(e?.data);
        }
    } catch { bc = null; }

    let unsubFs = null;
    if (db && appId && !String(localUid).startsWith('guest_')) {
        try {
            const joinedAt = Date.now() - 4000;
            const colRef = collection(db, `artifacts/${appId}/japanLifeSocialEvents/${localUid}/events`);
            const q = query(colRef, where('createdAt', '>=', joinedAt));
            unsubFs = onSnapshot(q, (snap) => {
                snap.docChanges().forEach((chg) => {
                    if (chg.type !== 'added') return;
                    const data = chg.doc.data();
                    handleEvent({ id: chg.doc.id, ...data });
                    deleteDoc(doc(db, `artifacts/${appId}/japanLifeSocialEvents/${localUid}/events`, chg.doc.id)).catch(() => {});
                });
            }, () => {});
        } catch { /* ignore */ }
    }

    return () => {
        if (unsubFs) try { unsubFs(); } catch { /* ignore */ }
        if (bc) try { bc.close(); } catch { /* ignore */ }
    };
};

/**
 * Subscribe to live score updates inside an active SRS 1v1 Duel Room!
 */
export const subscribeSrsDuel = ({ duelId, initialDuel = null, onDuelUpdate }) => {
    if (!duelId) return () => {};
    let latest = initialDuel;

    let bc = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            bc = new BroadcastChannel(DUEL_BC_NAME);
            bc.onmessage = (e) => {
                const msg = e?.data;
                if (!msg) return;
                if (msg.kind === 'state' && msg.duel?.id === duelId) {
                    latest = msg.duel;
                    onDuelUpdate?.(latest);
                } else if (msg.kind === 'progress' && msg.duelId === duelId && latest) {
                    latest = {
                        ...latest,
                        status: 'active',
                        players: {
                            ...(latest.players || {}),
                            [msg.uid]: { ...(latest.players?.[msg.uid] || { uid: msg.uid }), ...msg.patch },
                        },
                    };
                    onDuelUpdate?.(latest);
                }
            };
        }
    } catch { bc = null; }

    let unsubFs = null;
    if (db && appId) {
        try {
            unsubFs = onSnapshot(doc(db, `artifacts/${appId}/japanLifeDuels/${duelId}`), (snap) => {
                if (!snap.exists()) return;
                latest = { id: snap.id, ...snap.data() };
                onDuelUpdate?.(latest);
            }, () => {});
        } catch { /* ignore */ }
    }

    return () => {
        if (unsubFs) try { unsubFs(); } catch { /* ignore */ }
        if (bc) try { bc.close(); } catch { /* ignore */ }
    };
};

/**
 * Broadcast a player's live answer score inside an SRS 1v1 Duel!
 */
export const pushSrsDuelProgress = async ({ duelId, uid, name, score, answered, finished = false }) => {
    if (!duelId || !uid) return;
    const patch = { uid, name, score, answered, finished, updatedAt: Date.now() };
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel(DUEL_BC_NAME);
            bc.postMessage({ kind: 'progress', duelId, uid, patch });
            bc.close();
        }
    } catch { /* ignore */ }

    if (db && appId && !String(uid).startsWith('guest_')) {
        try {
            await setDoc(
                doc(db, `artifacts/${appId}/japanLifeDuels/${duelId}`),
                { status: 'active', players: { [uid]: patch } },
                { merge: true }
            );
        } catch { /* ignore */ }
    }
};

/**
 * Fetch an active SRS 1v1 Duel Room document by ID (for cross-device Firestore invites!)
 */
export const fetchSrsDuelById = async (duelId) => {
    if (!duelId || !db || !appId) return null;
    try {
        const snap = await getDoc(doc(db, `artifacts/${appId}/japanLifeDuels/${duelId}`));
        if (!snap.exists()) return null;
        return { id: snap.id, ...snap.data() };
    } catch {
        return null;
    }
};
