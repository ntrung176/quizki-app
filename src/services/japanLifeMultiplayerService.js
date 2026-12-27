/**
 * Tadaima Kansai 3D — Global Real-Time Online Presence (Across ALL 12 Osaka Zones!),
 * Zone Chat, Emotes & Voice/Seated State Sync.
 *
 * - Stores ALL live players in ONE global collection `artifacts/{appId}/japanLifePresence/{uid}`
 *   so the HUD ALWAYS shows the true total number of players online across the entire game!
 * - Filters `sameZonePlayers` for 3D rendering while exposing `allOnlinePlayers` for the Global Online & LINE Friends lists.
 * - Mirrors updates over BroadcastChannel for instant local multi-tab testing.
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
    { id: 'starbucks', emoji: '☕', text: 'スタバで話そう！', vi: 'Vào Starbucks nói chuyện!' },
    { id: 'school', emoji: '🏫', text: '一緒に勉強しよう！', vi: 'Cùng học bài nhé!' },
    { id: 'kanpai', emoji: '🎉', text: '完配したよ！', vi: 'Phát xong hết rồi!' },
    { id: 'otsukare', emoji: '🙇', text: 'お疲れ様！', vi: 'Vất vả rồi nhé!' },
];

const STALE_PLAYER_MS = 45000;
const WRITE_MIN_INTERVAL_MS = 650;
const KEEPALIVE_MS = 14000;
const BC_NAME = 'quizki_japan_life_global_online_v2';

export const getLocalMultiplayerId = (userId) => {
    if (userId) return userId;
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
 * Creates a global live multiplayer controller for the active 3D world session.
 */
export const createJapanLifeOnlineRoom = ({
    zoneId,
    zoneName = '',
    userId,
    character,
    day = 1,
    onAllPlayersChange,
    onSameZonePlayersChange,
    onMessagesChange,
    onStatusChange,
}) => {
    const isAuthed = Boolean(userId && db && appId);
    const localId = getLocalMultiplayerId(userId);
    const displayName = String(character?.name || 'Học viên').slice(0, 24);
    const compactChar = {
        name: displayName,
        roleId: 'student',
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
    let lastSent = { x: 999, z: 999, yaw: 0, isRiding: false, isSeated: false, micActive: false };
    let currentPos = { x: 0, z: 3, yaw: Math.PI, isRiding: false, isSeated: false, micActive: false, speed: 0 };
    let latestEmote = '';
    let latestEmoteAt = 0;

    const remoteMap = new Map();
    let cloudMessages = [];
    const localMessages = [];

    const emitPlayers = () => {
        if (disposed) return;
        const now = Date.now();
        const allActive = [];
        const sameZone = [];
        remoteMap.forEach((p, id) => {
            if (id === localId) return;
            if (now - (p.lastSeen || 0) <= STALE_PLAYER_MS) {
                allActive.push(p);
                if (p.zoneId === zoneId) sameZone.push(p);
            } else {
                remoteMap.delete(id);
            }
        });
        onAllPlayersChange?.(allActive);
        onSameZonePlayersChange?.(sameZone);
    };

    const emitMessages = () => {
        if (disposed) return;
        const merged = [...cloudMessages, ...localMessages]
            .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
            .slice(-28);
        onMessagesChange?.(merged);
    };

    // 1. BroadcastChannel for instant multi-tab local sync across ALL zones!
    let bc = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            bc = new BroadcastChannel(BC_NAME);
            bc.onmessage = (ev) => {
                const msg = ev.data;
                if (!msg || msg.senderId === localId) return;
                if (msg.type === 'presence') {
                    remoteMap.set(msg.payload.uid, { ...msg.payload, lastSeen: Date.now() });
                    emitPlayers();
                } else if (msg.type === 'leave') {
                    remoteMap.delete(msg.senderId);
                    emitPlayers();
                } else if (msg.type === 'chat' && msg.zoneId === zoneId) {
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
        zoneName,
        name: displayName,
        day: Number(day) || 1,
        x: Number((currentPos.x || 0).toFixed(2)),
        z: Number((currentPos.z || 0).toFixed(2)),
        yaw: Number((currentPos.yaw || 0).toFixed(2)),
        speed: Number((currentPos.speed || 0).toFixed(2)),
        isRiding: Boolean(currentPos.isRiding),
        isSeated: Boolean(currentPos.isSeated),
        micActive: Boolean(currentPos.micActive),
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
            || currentPos.isRiding !== lastSent.isRiding
            || currentPos.isSeated !== lastSent.isSeated
            || currentPos.micActive !== lastSent.micActive;

        if (!force && !moved && (now - lastWriteAt) < KEEPALIVE_MS) return;
        if (!force && (now - lastWriteAt) < WRITE_MIN_INTERVAL_MS) return;

        lastWriteAt = now;
        lastSent = {
            x: currentPos.x,
            z: currentPos.z,
            yaw: currentPos.yaw,
            isRiding: currentPos.isRiding,
            isSeated: currentPos.isSeated,
            micActive: currentPos.micActive,
        };
        const payload = buildPresencePayload();

        try {
            bc?.postMessage({ type: 'presence', zoneId, senderId: localId, payload });
        } catch { /* ignore */ }

        if (cloudEnabled && userId && db && appId) {
            const pRef = doc(db, `artifacts/${appId}/japanLifePresence/${userId}`);
            setDoc(pRef, payload, { merge: true }).catch((err) => {
                if (err?.code === 'permission-denied') {
                    cloudEnabled = false;
                    onStatusChange?.('needs_rules');
                }
            });
        }
    };

    // 2. Global Firestore Presence Subscription (ALL zones simultaneously!) + Current Zone Chat
    const unsubs = [];
    if (cloudEnabled && db && appId) {
        onStatusChange?.('live');
        try {
            const globalPlayersCol = collection(db, `artifacts/${appId}/japanLifePresence`);
            unsubs.push(
                onSnapshot(
                    globalPlayersCol,
                    (snap) => {
                        if (disposed) return;
                        const seenCloud = new Set();
                        snap.forEach((docSnap) => {
                            const d = docSnap.data();
                            if (!d?.uid || d.uid === localId) return;
                            seenCloud.add(d.uid);
                            remoteMap.set(d.uid, d);
                        });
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
                    () => {}
                )
            );
        } catch {
            cloudEnabled = false;
            onStatusChange?.('local_only');
        }
    } else {
        onStatusChange?.(userId ? 'local_only' : 'guest');
    }

    pushPresence(true);
    const intervalId = setInterval(() => {
        pushPresence(false);
        emitPlayers();
    }, 4500);

    const handleBeforeUnload = () => {
        try {
            bc?.postMessage({ type: 'leave', zoneId, senderId: localId });
        } catch { /* ignore */ }
        if (cloudEnabled && userId && db && appId) {
            deleteDoc(doc(db, `artifacts/${appId}/japanLifePresence/${userId}`)).catch(() => {});
        }
    };
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', handleBeforeUnload);
    }

    return {
        updateTransform: (pos) => {
            currentPos = {
                ...currentPos,
                x: pos.x ?? currentPos.x,
                z: pos.z ?? currentPos.z,
                yaw: pos.yaw ?? currentPos.yaw,
                speed: pos.speed ?? 0,
                isRiding: pos.isRiding !== undefined ? Boolean(pos.isRiding) : currentPos.isRiding,
                isSeated: pos.isSeated !== undefined ? Boolean(pos.isSeated) : currentPos.isSeated,
            };
            pushPresence(false);
        },
        setMicActive: (active) => {
            currentPos.micActive = Boolean(active);
            pushPresence(true);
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
                } catch { /* fallback local */ }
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
                deleteDoc(doc(db, `artifacts/${appId}/japanLifePresence/${userId}`)).catch(() => {});
            }
        },
    };
};
