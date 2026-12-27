/**
 * Tadaima Kansai 3D — Real-Time Online Multiplayer Presence, Emotes & Zone Chat Engine
 * - Uses Firestore `artifacts/{appId}/japanLifeOnline/{zoneId}/players/{uid}` & `messages` for true cross-device online play!
 * - Mirrors updates over BroadcastChannel for instant local multi-tab testing and graceful offline fallback.
 * - Throttles writes (~650ms while moving + 15s keepalive) so Firestore usage stays ultra-light while 3D rendering interpolates at 60fps.
 */
import {
    collection,
    doc,
    setDoc,
    deleteDoc,
    addDoc,
    onSnapshot,
    query,
    orderBy,
    limit,
} from 'firebase/firestore';
import { db, appId } from '../config/firebase';

export const QUICK_JAPAN_EMOTES = [
    { id: 'ohayo', emoji: '👋', text: 'おはよう！', vi: 'Chào buổi sáng!' },
    { id: 'fight', emoji: '🛵', text: '配達ファイト！', vi: 'Cố lên phát báo!' },
    { id: 'starbucks', emoji: '☕', text: 'スタバ行こう！', vi: 'Đi Starbucks không?' },
    { id: 'kanpai', emoji: '🎉', text: '完配したよ！', vi: 'Phát xong hết rồi!' },
    { id: 'otsukare', emoji: '🙇', text: 'お疲れ様！', vi: 'Vất vả rồi nhé!' },
    { id: 'srs', emoji: '📚', text: 'SRS勉強中！', vi: 'Đang ôn SRS!' },
];

const STALE_PLAYER_MS = 45000;
const WRITE_MIN_INTERVAL_MS = 650;
const KEEPALIVE_MS = 14000;
const BC_NAME = 'quizki_japan_life_online_v1';

const getTabSessionId = () => {
    try {
        let sid = sessionStorage.getItem('quizki_jl_mp_sid');
        if (!sid) {
            sid = `guest_${Math.random().toString(36).slice(2, 10)}`;
            sessionStorage.setItem('quizki_jl_mp_sid', sid);
        }
        return sid;
    } catch {
        return `guest_${Math.random().toString(36).slice(2, 10)}`;
    }
};

/**
 * Creates a live multiplayer room controller for a single 3D zone.
 */
export const createJapanLifeOnlineRoom = ({
    zoneId,
    userId,
    character,
    day = 1,
    onPlayersChange,
    onMessagesChange,
    onStatusChange,
}) => {
    const isAuthed = Boolean(userId && db && appId);
    const localId = userId || getTabSessionId();
    const displayName = String(character?.name || 'Học viên').slice(0, 24);
    const compactChar = {
        name: displayName,
        roleId: character?.roleId || 'student',
        gender: character?.gender || 'male',
        skinColor: character?.skinColor || '#f5cba7',
        hairColor: character?.hairColor || '#1e1b18',
        hairStyle: character?.hairStyle || 'short',
        outfitStyle: character?.outfitStyle || 'hikari_polo',
        topColor: character?.topColor || '#33b5f5',
        pantsColor: character?.pantsColor || '#1e293b',
        glasses: Boolean(character?.glasses),
    };

    let disposed = false;
    let cloudEnabled = isAuthed;
    let lastWriteAt = 0;
    let lastSent = { x: 999, z: 999, yaw: 0, isRiding: false };
    let currentPos = { x: 0, z: 3, yaw: Math.PI, isRiding: false, speed: 0 };
    let latestEmote = '';
    let latestEmoteAt = 0;

    const remoteMap = new Map();
    let cloudMessages = [];
    const localMessages = [];

    const emitPlayers = () => {
        if (disposed) return;
        const now = Date.now();
        const active = [];
        remoteMap.forEach((p, id) => {
            if (id === localId) return;
            if (now - (p.lastSeen || 0) <= STALE_PLAYER_MS) {
                active.push(p);
            } else {
                remoteMap.delete(id);
            }
        });
        onPlayersChange?.(active);
    };

    const emitMessages = () => {
        if (disposed) return;
        const merged = [...cloudMessages, ...localMessages]
            .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
            .slice(-28);
        onMessagesChange?.(merged);
    };

    // 1. BroadcastChannel for instant multi-tab local testing & fallback
    let bc = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            bc = new BroadcastChannel(BC_NAME);
            bc.onmessage = (ev) => {
                const msg = ev.data;
                if (!msg || msg.zoneId !== zoneId || msg.senderId === localId) return;
                if (msg.type === 'presence') {
                    remoteMap.set(msg.payload.uid, { ...msg.payload, lastSeen: Date.now() });
                    emitPlayers();
                } else if (msg.type === 'leave') {
                    remoteMap.delete(msg.senderId);
                    emitPlayers();
                } else if (msg.type === 'chat') {
                    localMessages.push(msg.payload);
                    if (localMessages.length > 30) localMessages.shift();
                    emitMessages();
                }
            };
        }
    } catch { /* ignore */ }

    const buildPresencePayload = () => ({
        uid: localId,
        zoneId,
        name: displayName,
        day: Number(day) || 1,
        x: Number((currentPos.x || 0).toFixed(2)),
        z: Number((currentPos.z || 0).toFixed(2)),
        yaw: Number((currentPos.yaw || 0).toFixed(2)),
        speed: Number((currentPos.speed || 0).toFixed(2)),
        isRiding: Boolean(currentPos.isRiding),
        emote: latestEmote,
        emoteAt: latestEmoteAt,
        character: compactChar,
        lastSeen: Date.now(),
    });

    const pushPresence = (force = false) => {
        if (disposed) return;
        const now = Date.now();
        const moved = Math.hypot(currentPos.x - lastSent.x, currentPos.z - lastSent.z) > 0.09
            || Math.abs(currentPos.yaw - lastSent.yaw) > 0.14
            || currentPos.isRiding !== lastSent.isRiding;

        if (!force && !moved && (now - lastWriteAt) < KEEPALIVE_MS) return;
        if (!force && (now - lastWriteAt) < WRITE_MIN_INTERVAL_MS) return;

        lastWriteAt = now;
        lastSent = { x: currentPos.x, z: currentPos.z, yaw: currentPos.yaw, isRiding: currentPos.isRiding };
        const payload = buildPresencePayload();

        try {
            bc?.postMessage({ type: 'presence', zoneId, senderId: localId, payload });
        } catch { /* ignore */ }

        if (cloudEnabled && userId && db && appId) {
            const pRef = doc(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/players/${userId}`);
            setDoc(pRef, payload, { merge: true }).catch((err) => {
                if (err?.code === 'permission-denied') {
                    cloudEnabled = false;
                    onStatusChange?.('needs_rules');
                }
            });
        }
    };

    // 2. Firestore real-time subscriptions (cross-device online players & live chat!)
    const unsubs = [];
    if (cloudEnabled && db && appId) {
        onStatusChange?.('live');
        try {
            const playersCol = collection(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/players`);
            unsubs.push(
                onSnapshot(
                    playersCol,
                    (snap) => {
                        if (disposed) return;
                        const seenCloud = new Set();
                        snap.forEach((docSnap) => {
                            const d = docSnap.data();
                            if (!d?.uid || d.uid === localId) return;
                            seenCloud.add(d.uid);
                            remoteMap.set(d.uid, d);
                        });
                        // Remove cloud-departed entries that are not fresh local BroadcastChannel tabs
                        remoteMap.forEach((val, key) => {
                            if (!seenCloud.has(key) && Date.now() - (val.lastSeen || 0) > 10000) {
                                remoteMap.delete(key);
                            }
                        });
                        emitPlayers();
                    },
                    (err) => {
                        if (err?.code === 'permission-denied') {
                            cloudEnabled = false;
                            onStatusChange?.('needs_rules');
                        }
                    }
                )
            );

            const msgCol = collection(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/messages`);
            const msgQ = query(msgCol, orderBy('createdAt', 'desc'), limit(25));
            unsubs.push(
                onSnapshot(
                    msgQ,
                    (snap) => {
                        if (disposed) return;
                        const list = [];
                        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
                        cloudMessages = list.reverse();
                        emitMessages();
                    },
                    () => { /* handled by players listener */ }
                )
            );
        } catch {
            cloudEnabled = false;
            onStatusChange?.('local_only');
        }
    } else {
        onStatusChange?.(userId ? 'local_only' : 'guest');
    }

    // Immediate join heartbeat + periodic stale prune & keepalive
    pushPresence(true);
    const intervalId = setInterval(() => {
        pushPresence(false);
        emitPlayers();
    }, 5000);

    const handleBeforeUnload = () => {
        try {
            bc?.postMessage({ type: 'leave', zoneId, senderId: localId });
        } catch { /* ignore */ }
        if (cloudEnabled && userId && db && appId) {
            deleteDoc(doc(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/players/${userId}`)).catch(() => {});
        }
    };
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', handleBeforeUnload);
    }

    return {
        updateTransform: (pos) => {
            currentPos = {
                x: pos.x ?? currentPos.x,
                z: pos.z ?? currentPos.z,
                yaw: pos.yaw ?? currentPos.yaw,
                speed: pos.speed ?? 0,
                isRiding: Boolean(pos.isRiding),
            };
            pushPresence(false);
        },
        sendEmote: (emoteObj) => {
            if (!emoteObj) return;
            latestEmote = `${emoteObj.emoji} ${emoteObj.text}`;
            latestEmoteAt = Date.now();
            pushPresence(true);
        },
        sendChat: async (rawText, targetPlayerName = null) => {
            const clean = String(rawText || '').trim().slice(0, 150);
            if (!clean) return false;
            const formatted = targetPlayerName ? `@${targetPlayerName} ${clean}` : clean;
            const msgPayload = {
                id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                uid: localId,
                name: displayName,
                day: Number(day) || 1,
                text: formatted,
                createdAt: Date.now(),
            };
            latestEmote = formatted.slice(0, 36);
            latestEmoteAt = Date.now();
            pushPresence(true);

            try {
                bc?.postMessage({ type: 'chat', zoneId, senderId: localId, payload: msgPayload });
            } catch { /* ignore */ }

            if (cloudEnabled && userId && db && appId) {
                try {
                    const msgCol = collection(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/messages`);
                    await addDoc(msgCol, {
                        uid: userId,
                        name: displayName,
                        day: Number(day) || 1,
                        text: formatted,
                        createdAt: Date.now(),
                    });
                    return true;
                } catch {
                    // Fallback to local feed if rules aren't deployed yet
                }
            }
            localMessages.push(msgPayload);
            if (localMessages.length > 30) localMessages.shift();
            emitMessages();
            return true;
        },
        destroy: () => {
            if (disposed) return;
            disposed = true;
            clearInterval(intervalId);
            if (typeof window !== 'undefined') {
                window.removeEventListener('beforeunload', handleBeforeUnload);
            }
            unsubs.forEach((u) => { try { u(); } catch { /* ignore */ } });
            try {
                bc?.postMessage({ type: 'leave', zoneId, senderId: localId });
                bc?.close();
            } catch { /* ignore */ }
            if (cloudEnabled && userId && db && appId) {
                deleteDoc(doc(db, `artifacts/${appId}/japanLifeOnline/${zoneId}/players/${userId}`)).catch(() => {});
            }
        },
    };
};
