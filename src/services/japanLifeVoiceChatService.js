/**
 * Tadaima Kansai 3D — Peer-to-Peer WebRTC Live Voice Chat Engine (🎙️ Mic)
 * - Uses browser RTCPeerConnection + public STUN servers (0 extra backend servers required!)
 * - Signals SDP offers/answers/ICE candidates over Firestore `artifacts/{appId}/japanLifeVoiceSignals/{zoneId}/signals`
 *   AND mirrors over BroadcastChannel for instant multi-tab local testing!
 * - Includes lightweight local Mic audio-level detector (isSpeaking) + clean track/peer teardown.
 */
import {
    collection,
    addDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    where,
} from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { getLocalMultiplayerId } from './japanLifeMultiplayerService';

const RTC_CONFIG = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
    ],
};

const VOICE_BC_NAME = 'quizki_japan_life_voice_v1';

export const createZoneVoiceChatSession = async ({
    zoneId,
    userId,
    onSpeakingChange,
    onConnectedPeersChange,
    onError,
}) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        onError?.('Trình duyệt của bạn không hỗ trợ Micro (WebRTC Voice Chat).');
        return null;
    }

    let localStream = null;
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: false,
        });
    } catch {
        onError?.('Không bật được Micro! Hãy cấp quyền Micro trong trình duyệt để trò chuyện giọng nói nhé.');
        return null;
    }

    const localId = getLocalMultiplayerId(userId);
    const isAuthed = Boolean(userId && db && appId);
    let disposed = false;
    let muted = false;

    const peers = new Map(); // remoteUid -> { pc, audioEl }
    const unsubs = [];

    // Voice Activity Detection (AnalyserNode) so user sees live mic waveform/speaking state!
    let vadCtx = null;
    let vadTimer = null;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
            vadCtx = new AudioCtx();
            const src = vadCtx.createMediaStreamSource(localStream);
            const analyser = vadCtx.createAnalyser();
            analyser.fftSize = 256;
            src.connect(analyser);
            const buf = new Uint8Array(analyser.frequencyBinCount);
            let prevSpeaking = false;
            vadTimer = setInterval(() => {
                if (disposed || muted) {
                    if (prevSpeaking) { prevSpeaking = false; onSpeakingChange?.(false); }
                    return;
                }
                analyser.getByteFrequencyData(buf);
                let sum = 0;
                for (let i = 0; i < buf.length; i++) sum += buf[i];
                const speaking = (sum / buf.length) > 16;
                if (speaking !== prevSpeaking) {
                    prevSpeaking = speaking;
                    onSpeakingChange?.(speaking);
                }
            }, 140);
        }
    } catch { /* ignore VAD error */ }

    let bc = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') bc = new BroadcastChannel(VOICE_BC_NAME);
    } catch { /* ignore */ }

    const emitConnectedCount = () => {
        if (disposed) return;
        onConnectedPeersChange?.(peers.size);
    };

    const sendSignal = (toUid, kind, payload) => {
        if (disposed) return;
        const msg = {
            zoneId,
            fromUid: localId,
            toUid,
            kind,
            payload: JSON.stringify(payload || {}),
            createdAt: Date.now(),
        };
        try { bc?.postMessage(msg); } catch { /* ignore */ }
        if (isAuthed && userId && db && appId) {
            addDoc(collection(db, `artifacts/${appId}/japanLifeVoiceSignals/${zoneId}/signals`), msg).catch(() => {});
        }
    };

    const closePeer = (remoteUid) => {
        const entry = peers.get(remoteUid);
        if (!entry) return;
        try { entry.pc.close(); } catch { /* ignore */ }
        try {
            entry.audioEl.pause();
            entry.audioEl.srcObject = null;
            entry.audioEl.remove();
        } catch { /* ignore */ }
        peers.delete(remoteUid);
        emitConnectedCount();
    };

    const ensurePeer = (remoteUid) => {
        if (peers.has(remoteUid)) return peers.get(remoteUid).pc;
        const pc = new RTCPeerConnection(RTC_CONFIG);
        const audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.playsInline = true;
        audioEl.style.display = 'none';
        document.body.appendChild(audioEl);

        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

        pc.onicecandidate = (ev) => {
            if (ev.candidate) sendSignal(remoteUid, 'ice', ev.candidate.toJSON());
        };
        pc.ontrack = (ev) => {
            if (ev.streams?.[0]) {
                audioEl.srcObject = ev.streams[0];
                audioEl.play().catch(() => {});
            }
        };
        pc.onconnectionstatechange = () => {
            if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
                closePeer(remoteUid);
            }
        };

        peers.set(remoteUid, { pc, audioEl });
        emitConnectedCount();
        return pc;
    };

    const handleSignal = async (sig) => {
        if (disposed || !sig || sig.zoneId !== zoneId || sig.fromUid === localId) return;
        if (sig.toUid !== 'all' && sig.toUid !== localId) return;
        let data = {};
        try { data = JSON.parse(sig.payload || '{}'); } catch { data = {}; }

        try {
            if (sig.kind === 'join') {
                // Deterministic tie-breaker: higher UID initiates SDP Offer to avoid glare!
                if (localId > sig.fromUid) {
                    const pc = ensurePeer(sig.fromUid);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    sendSignal(sig.fromUid, 'offer', offer);
                }
            } else if (sig.kind === 'offer') {
                const pc = ensurePeer(sig.fromUid);
                await pc.setRemoteDescription(new RTCSessionDescription(data));
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                sendSignal(sig.fromUid, 'answer', answer);
            } else if (sig.kind === 'answer') {
                const entry = peers.get(sig.fromUid);
                if (entry && entry.pc.signalingState === 'have-local-offer') {
                    await entry.pc.setRemoteDescription(new RTCSessionDescription(data));
                }
            } else if (sig.kind === 'ice') {
                const entry = peers.get(sig.fromUid);
                if (entry && data.candidate) {
                    await entry.pc.addIceCandidate(new RTCIceCandidate(data)).catch(() => {});
                }
            } else if (sig.kind === 'leave') {
                closePeer(sig.fromUid);
            }
        } catch { /* ignore transient WebRTC negotiation races */ }
    };

    if (bc) {
        bc.onmessage = (ev) => handleSignal(ev.data);
    }

    if (isAuthed && db && appId) {
        try {
            const joinedAt = Date.now() - 2500;
            const sigCol = collection(db, `artifacts/${appId}/japanLifeVoiceSignals/${zoneId}/signals`);
            const q = query(sigCol, where('createdAt', '>=', joinedAt));
            unsubs.push(
                onSnapshot(
                    q,
                    (snap) => {
                        snap.docChanges().forEach((chg) => {
                            if (chg.type !== 'added') return;
                            const d = chg.doc.data();
                            handleSignal(d);
                            if (d.toUid === localId) {
                                deleteDoc(doc(db, `artifacts/${appId}/japanLifeVoiceSignals/${zoneId}/signals`, chg.doc.id)).catch(() => {});
                            }
                        });
                    },
                    () => {}
                )
            );
        } catch { /* ignore */ }
    }

    // Announce voice join to everyone in this 3D zone
    sendSignal('all', 'join', {});

    return {
        setMuted: (nextMuted) => {
            muted = Boolean(nextMuted);
            localStream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
            if (muted) onSpeakingChange?.(false);
        },
        destroy: () => {
            if (disposed) return;
            disposed = true;
            sendSignal('all', 'leave', {});
            if (vadTimer) clearInterval(vadTimer);
            if (vadCtx) vadCtx.close().catch(() => {});
            unsubs.forEach((u) => { try { u(); } catch { /* ignore */ } });
            Array.from(peers.keys()).forEach((uid) => closePeer(uid));
            localStream.getTracks().forEach((t) => { try { t.stop(); } catch { /* ignore */ } });
            try { bc?.close(); } catch { /* ignore */ }
            onSpeakingChange?.(false);
            onConnectedPeersChange?.(0);
        },
    };
};
