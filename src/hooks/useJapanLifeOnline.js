import { useState, useEffect, useRef, useCallback } from 'react';
import { createJapanLifeOnlineRoom } from '../services/japanLifeMultiplayerService';
import { createZoneVoiceChatSession } from '../services/japanLifeVoiceChatService';
import { subscribeIncomingSocialEvents } from '../services/japanLifeDuelService';
import { showToast } from '../utils/toast';

/**
 * Modular Hook managing Tadaima Kansai 3D Live Online Systems:
 * - Global 13-Zone Online Presence & Same-Zone 3D Avatar Sync
 * - Real-Time WebRTC Spatial Mic Voice Chat
 * - Incoming Real-Time Coffee Gifts (+3 Energy) & 1v1 SRS Duel Invites
 */
export const useJapanLifeOnline = ({
    screenMode,
    activeZone,
    userId,
    localMpUid,
    character,
    day,
    onGiftReceived,
    onDuelInvite,
}) => {
    const onlineRoomRef = useRef(null);
    const voiceSessionRef = useRef(null);
    const onGiftRef = useRef(onGiftReceived);
    const onDuelInviteRef = useRef(onDuelInvite);

    useEffect(() => { onGiftRef.current = onGiftReceived; }, [onGiftReceived]);
    useEffect(() => { onDuelInviteRef.current = onDuelInvite; }, [onDuelInvite]);

    const [onlineStatus, setOnlineStatus] = useState('live');
    const [allOnlinePlayers, setAllOnlinePlayers] = useState([]);
    const [sameZonePlayers, setSameZonePlayers] = useState([]);
    const [onlineMessages, setOnlineMessages] = useState([]);
    const [localEmote, setLocalEmote] = useState(null);
    const [micEnabled, setMicEnabled] = useState(false);
    const [isMicSpeaking, setIsMicSpeaking] = useState(false);
    const [voicePeersCount, setVoicePeersCount] = useState(0);

    // 1. Real-Time Global Online Multiplayer Room Subscription (All 13 Osaka zones!)
    useEffect(() => {
        if (screenMode !== 'world') {
            onlineRoomRef.current?.destroy();
            onlineRoomRef.current = null;
            setAllOnlinePlayers([]);
            setSameZonePlayers([]);
            setOnlineMessages([]);
            return undefined;
        }
        const room = createJapanLifeOnlineRoom({
            zoneId: activeZone.id,
            zoneName: activeZone.name,
            userId,
            character,
            day: day || 1,
            onAllPlayersChange: setAllOnlinePlayers,
            onSameZonePlayersChange: setSameZonePlayers,
            onMessagesChange: setOnlineMessages,
            onStatusChange: setOnlineStatus,
        });
        onlineRoomRef.current = room;
        if (micEnabled) room.setMicActive(true);
        return () => {
            room.destroy();
            if (onlineRoomRef.current === room) onlineRoomRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [screenMode, activeZone.id, activeZone.name, userId, character, day]);

    // 2. Real-Time Incoming Social Events (Boss Coffee Gifts + 1v1 SRS Duel Invites)
    useEffect(() => {
        if (screenMode !== 'world' || !localMpUid) return undefined;
        return subscribeIncomingSocialEvents({
            localUid: localMpUid,
            onGiftReceived: (ev) => onGiftRef.current?.(ev),
            onDuelInvite: (ev) => onDuelInviteRef.current?.(ev),
        });
    }, [screenMode, localMpUid]);

    // 3. Real-Time WebRTC Live Voice Chat Session per Zone
    useEffect(() => {
        if (screenMode !== 'world' || !micEnabled) {
            voiceSessionRef.current?.destroy();
            voiceSessionRef.current = null;
            setIsMicSpeaking(false);
            setVoicePeersCount(0);
            return undefined;
        }
        let cancelled = false;
        createZoneVoiceChatSession({
            zoneId: activeZone.id,
            userId,
            onSpeakingChange: setIsMicSpeaking,
            onConnectedPeersChange: setVoicePeersCount,
            onError: (msg) => {
                showToast(msg, 'warning');
                setMicEnabled(false);
                onlineRoomRef.current?.setMicActive(false);
            },
        }).then((session) => {
            if (cancelled) {
                session?.destroy();
                return;
            }
            if (session) {
                voiceSessionRef.current = session;
                onlineRoomRef.current?.setMicActive(true);
            } else {
                setMicEnabled(false);
                onlineRoomRef.current?.setMicActive(false);
            }
        });
        return () => {
            cancelled = true;
            voiceSessionRef.current?.destroy();
            voiceSessionRef.current = null;
        };
    }, [screenMode, activeZone.id, userId, micEnabled]);

    // Clean teardown on unmount
    useEffect(() => () => {
        voiceSessionRef.current?.destroy();
        voiceSessionRef.current = null;
    }, []);

    const teardownVoice = useCallback(() => {
        voiceSessionRef.current?.destroy();
        voiceSessionRef.current = null;
        setMicEnabled(false);
        setIsMicSpeaking(false);
        setVoicePeersCount(0);
    }, []);

    const updateOnlineTransform = useCallback((tele) => {
        onlineRoomRef.current?.updateTransform(tele);
    }, []);

    const handleToggleMic = useCallback(() => {
        const next = !micEnabled;
        setMicEnabled(next);
        onlineRoomRef.current?.setMicActive(next);
        showToast(
            next
                ? `🎙️ Đang bật Micro Voice Chat tại ${activeZone.name}! Bạn có thể nói chuyện trực tiếp với người chơi cùng khu!`
                : '🔇 Đã tắt Micro Voice Chat.',
            next ? 'success' : 'info'
        );
    }, [micEnabled, activeZone.name]);

    const handleSendOnlineEmote = useCallback((emoteObj) => {
        if (!emoteObj) return;
        setLocalEmote({ text: `${emoteObj.emoji} ${emoteObj.text}`, at: Date.now() });
        onlineRoomRef.current?.sendEmote(emoteObj);
    }, []);

    const handleSendOnlineChat = useCallback((text, targetName = null) => {
        const clean = String(text || '').trim();
        if (!clean) return;
        setLocalEmote({ text: (targetName ? `@${targetName} ` : '') + clean.slice(0, 32), at: Date.now() });
        onlineRoomRef.current?.sendChat(clean, targetName);
    }, []);

    const handleGreetRemotePlayer = useCallback((rp) => {
        if (!rp?.name) return;
        handleSendOnlineChat('おはよう！一緒に頑張ろうね！👋', rp.name);
        showToast(`👋 Đã gửi lời chào tới ${rp.name} (Ngày ${rp.day || 1})!`, 'success');
    }, [handleSendOnlineChat]);

    return {
        onlineStatus,
        allOnlinePlayers,
        sameZonePlayers,
        onlineMessages,
        localEmote,
        micEnabled,
        isMicSpeaking,
        voicePeersCount,
        teardownVoice,
        updateOnlineTransform,
        handleToggleMic,
        handleSendOnlineEmote,
        handleSendOnlineChat,
        handleGreetRemotePlayer,
    };
};
