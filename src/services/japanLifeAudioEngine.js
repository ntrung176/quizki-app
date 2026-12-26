/**
 * Tadaima Tokyo 3D — Dedicated AI-Only Cached Voice + Authentic Japanese Ambient/BGM/SFX Engine
 *
 * 1. AI Voice Playback (STRICTLY NO Google Translate, NO overlapping voices):
 *    - Single serialized audio channel (immediately stops previous voice before starting next)
 *    - 3-tier permanent cache: RAM -> IndexedDB -> Shared Firestore (sharedJapanLifeAudio)
 *    - Generates once via Microsoft Azure Neural TTS (Nanami / Keita) or OpenAI TTS,
 *      then caches forever so neither you nor other players ever regenerate the same line!
 *
 * 2. Lightweight Procedural Japanese Soundscapes & SFX (Web Audio API — 0 KB downloads):
 *    - Airport: soft hall ambience + iconic Japanese 4-note chime (ピンポンパンポーン)
 *    - Apartment: gentle warm Tokyo room ambience + soft pentatonic lo-fi BGM
 *    - Konbini: iconic Japanese convenience store entry melody + soft cooler hum
 *    - Station: Yamanote Line departure melody (発車メロディ) + subtle rail hum + Suica ピッ!
 *    - Night Street: warm Izakaya alley ambience + gentle Japanese pentatonic night melody
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, appId } from '../config/firebase';
import { safeCancelSpeechSynthesis } from '../utils/audio';

// =========================================================================
// 1. AI-ONLY CACHED JAPANESE VOICE ENGINE (ZERO GOOGLE TRANSLATE / ZERO OVERLAP)
// =========================================================================

const ramVoiceCache = new Map(); // cacheKey -> blobUrl
const pendingVoiceFetch = new Map(); // cacheKey -> Promise<string|null>
let activeVoiceAudio = null;
let voicePlaybackSeq = 0;

const IDB_NAME = 'quizki_tadaima_ai_audio_db';
const IDB_STORE = 'voices';

const openVoiceDb = () =>
    new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') return resolve(null);
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => {
                const d = req.result;
                if (!d.objectStoreNames.contains(IDB_STORE)) {
                    d.createObjectStore(IDB_STORE);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });

const idbGetVoice = async (key) => {
    const database = await openVoiceDb();
    if (!database) return null;
    return new Promise((resolve) => {
        try {
            const tx = database.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(key);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
};

const idbPutVoice = async (key, base64) => {
    const database = await openVoiceDb();
    if (!database || !base64) return;
    try {
        const tx = database.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(base64, key);
    } catch { /* ignore quota */ }
};

// Fast deterministic hash for Firestore doc ID
const hashTextKey = (voiceGender, text) => {
    const input = `${voiceGender}:${text}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
        const ch = input.charCodeAt(i);
        h1 ^= ch;
        h1 = Math.imul(h1, 0x01000193);
        h2 ^= ch;
        h2 = Math.imul(h2, 0x85ebca6b);
    }
    return `jp_${voiceGender}_${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
};

const cleanJapaneseSpeechText = (raw) =>
    String(raw || '')
        .replace(/（\s*　+\s*）|\(\s+\)/g, '、')
        .replace(/[（(\[\{][^）)\]\}]*[）)\]\}]/g, '')
        .replace(/[_＿]{2,}/g, '、')
        .replace(/\s+/g, ' ')
        .trim();

const base64ToBlobUrl = (base64) => {
    const clean = String(base64 || '').replace(/^data:audio\/[^;]+;base64,/, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'audio/mpeg' });
    return URL.createObjectURL(blob);
};

const blobToBase64 = (blob) =>
    new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const res = String(reader.result || '');
            resolve(res.includes(',') ? res.split(',')[1] : res);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
    });

const escapeXml = (str) =>
    String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

/**
 * Generates AI Japanese Voice ONLY via Azure Neural Speech (Nanami/Keita) or OpenAI TTS.
 * NEVER calls Google Translate or browser SpeechSynthesis.
 */
const fetchFreshAiJapaneseVoice = async (cleanText, gender = 'female') => {
    const voiceName = gender === 'male' ? 'ja-JP-KeitaNeural' : 'ja-JP-NanamiNeural';
    const proxyUrl = import.meta.env.VITE_AZURE_SPEECH_PROXY_URL;
    const azureKey = import.meta.env.VITE_AZURE_SPEECH_KEY;
    const azureRegion = import.meta.env.VITE_AZURE_SPEECH_REGION || 'eastasia';
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;

    // 1. Azure Speech Proxy (Preferred — matches QuizKi production setup)
    if (proxyUrl) {
        try {
            const res = await fetch(proxyUrl.replace(/\/+$/, ''), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: cleanText, voiceName }),
            });
            if (res.ok) {
                const blob = await res.blob();
                if (blob && blob.size > 400) {
                    const b64 = await blobToBase64(blob);
                    if (b64) return b64;
                }
            }
        } catch (err) {
            console.warn('Tadaima Azure proxy TTS warning:', err?.message);
        }
    }

    // 2. Direct Azure Cognitive Services TTS
    if (azureKey) {
        try {
            const ssml = `<speak version='1.0' xml:lang='ja-JP'><voice xml:lang='ja-JP' name='${voiceName}'><prosody rate='0.96'>${escapeXml(cleanText)}</prosody></voice></speak>`;
            const res = await fetch(`https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
                method: 'POST',
                headers: {
                    'Ocp-Apim-Subscription-Key': azureKey,
                    'Content-Type': 'application/ssml+xml',
                    'X-Microsoft-OutputFormat': 'audio-16khz-64kbitrate-mono-mp3',
                },
                body: ssml,
            });
            if (res.ok) {
                const blob = await res.blob();
                if (blob && blob.size > 400) {
                    const b64 = await blobToBase64(blob);
                    if (b64) return b64;
                }
            }
        } catch (err) {
            console.warn('Tadaima Azure direct TTS warning:', err?.message);
        }
    }

    // 3. OpenAI Neural TTS (if configured)
    if (openaiKey) {
        try {
            const res = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${openaiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    voice: gender === 'male' ? 'onyx' : 'nova',
                    input: cleanText,
                    response_format: 'mp3',
                }),
            });
            if (res.ok) {
                const blob = await res.blob();
                if (blob && blob.size > 400) {
                    const b64 = await blobToBase64(blob);
                    if (b64) return b64;
                }
            }
        } catch (err) {
            console.warn('Tadaima OpenAI TTS warning:', err?.message);
        }
    }

    return null;
};

const resolveCachedAiVoiceUrl = async (cleanText, gender = 'female') => {
    const key = hashTextKey(gender, cleanText);

    // Tier 1: RAM cache (0ms)
    if (ramVoiceCache.has(key)) return ramVoiceCache.get(key);
    if (pendingVoiceFetch.has(key)) return await pendingVoiceFetch.get(key);

    const task = (async () => {
        // Tier 2: IndexedDB local browser cache (instant across reloads)
        const localB64 = await idbGetVoice(key);
        if (localB64) {
            const url = base64ToBlobUrl(localB64);
            ramVoiceCache.set(key, url);
            return url;
        }

        // Tier 3: Shared Firestore permanent cache (reused across all sessions & devices)
        if (db && appId) {
            try {
                const ref = doc(db, `artifacts/${appId}/sharedJapanLifeAudio`, key);
                const snap = await getDoc(ref);
                if (snap.exists() && snap.data()?.audioBase64) {
                    const cloudB64 = snap.data().audioBase64;
                    idbPutVoice(key, cloudB64);
                    const url = base64ToBlobUrl(cloudB64);
                    ramVoiceCache.set(key, url);
                    return url;
                }
            } catch { /* ignore offline read */ }
        }

        // Tier 4: Generate ONCE via AI Neural TTS, then persist permanently to IDB + Firestore
        const freshB64 = await fetchFreshAiJapaneseVoice(cleanText, gender);
        if (!freshB64) return null;

        idbPutVoice(key, freshB64);
        if (db && appId && freshB64.length < 700000) {
            try {
                const ref = doc(db, `artifacts/${appId}/sharedJapanLifeAudio`, key);
                setDoc(ref, {
                    audioBase64: freshB64,
                    text: cleanText,
                    gender,
                    createdAt: Date.now(),
                }).catch(() => {});
            } catch { /* ignore */ }
        }

        const url = base64ToBlobUrl(freshB64);
        ramVoiceCache.set(key, url);
        return url;
    })();

    pendingVoiceFetch.set(key, task);
    try {
        return await task;
    } finally {
        pendingVoiceFetch.delete(key);
    }
};

export const stopGameAiVoice = () => {
    voicePlaybackSeq++;
    if (activeVoiceAudio) {
        try {
            activeVoiceAudio.pause();
            activeVoiceAudio.currentTime = 0;
        } catch { /* ignore */ }
        activeVoiceAudio = null;
    }
    try {
        safeCancelSpeechSynthesis();
    } catch { /* ignore */ }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
            window.speechSynthesis.cancel();
        } catch { /* ignore */ }
    }
};

/**
 * Plays Japanese AI Voice ONLY (cached permanently, zero Google Translate, zero overlapping).
 * If a card object with saved `audioBase64` is passed, plays that directly for $0!
 */
export const playGameAiVoice = async (textOrCard, gender = 'female') => {
    const seq = ++voicePlaybackSeq;

    // Immediately stop any active audio or legacy speechSynthesis so voices NEVER overlap
    if (activeVoiceAudio) {
        try {
            activeVoiceAudio.pause();
            activeVoiceAudio.currentTime = 0;
        } catch { /* ignore */ }
        activeVoiceAudio = null;
    }
    try { safeCancelSpeechSynthesis(); } catch { /* ignore */ }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }

    let directB64 = null;
    let rawText = '';
    if (typeof textOrCard === 'object' && textOrCard !== null) {
        directB64 = textOrCard.audioBase64 ? String(textOrCard.audioBase64).replace('|cleaned', '') : null;
        rawText = textOrCard.front || textOrCard.word || '';
    } else {
        rawText = String(textOrCard || '');
    }

    let playUrl = null;
    if (directB64 && directB64.length > 100) {
        playUrl = directB64.startsWith('data:audio') ? directB64 : `data:audio/mp3;base64,${directB64}`;
    } else {
        const cleanText = cleanJapaneseSpeechText(rawText);
        if (!cleanText) return;
        playUrl = await resolveCachedAiVoiceUrl(cleanText, gender === 'male' ? 'male' : 'female');
    }

    // Abort if a newer voice line was requested while fetching
    if (seq !== voicePlaybackSeq || !playUrl) return;

    const audio = new Audio(playUrl);
    audio.volume = 0.96;
    activeVoiceAudio = audio;
    audio.onended = () => {
        if (activeVoiceAudio === audio) activeVoiceAudio = null;
    };
    audio.onerror = () => {
        if (activeVoiceAudio === audio) activeVoiceAudio = null;
    };
    try {
        await audio.play();
    } catch { /* autoplay gesture restriction */ }
};

// =========================================================================
// 2. AUTHENTIC JAPANESE AMBIENT SOUNDSCAPE, SOFT BGM & INTERACTIVE SFX
// =========================================================================

let audioCtx = null;
const getCtx = () => {
    if (typeof window === 'undefined') return null;
    try {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    } catch {
        return null;
    }
};

const playNote = (freq, dur = 0.2, type = 'sine', vol = 0.08, delay = 0, slideTo = null) => {
    const ctx = getCtx();
    if (!ctx) return;
    try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);

        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
    } catch { /* ignore */ }
};

// Signature Japanese Interactive Sound Effects
export const playKonbiniDoorChime = () => {
    // Classic Japanese convenience store entry jingle (F#5-D5-A4-D5-E5-A5 ... E5-F#5-E5-A4-D5)
    const seq = [
        [739.99, 0.0, 0.16], [587.33, 0.17, 0.16], [440.0, 0.34, 0.16],
        [587.33, 0.51, 0.16], [659.25, 0.68, 0.16], [880.0, 0.85, 0.32],
        [659.25, 1.24, 0.16], [739.99, 1.41, 0.16], [659.25, 1.58, 0.16],
        [440.0, 1.75, 0.16], [587.33, 1.92, 0.36],
    ];
    seq.forEach(([f, d, len]) => playNote(f, len, 'triangle', 0.09, d));
};

export const playAirportChime = () => {
    // Japanese terminal announcement 4-tone bell (ピンポンパンポーン)
    const seq = [[523.25, 0], [659.25, 0.24], [783.99, 0.48], [1046.5, 0.72]];
    seq.forEach(([f, d], i) => playNote(f, i === 3 ? 0.65 : 0.28, 'sine', 0.07, d));
};

export const playYamanoteMelody = () => {
    // Shimmering Tokyo Yamanote Line departure melody (発車メロディ)
    const seq = [
        [659.25, 0.0], [783.99, 0.13], [987.77, 0.26], [1318.5, 0.39],
        [1174.66, 0.54], [987.77, 0.68], [1046.5, 0.84],
    ];
    seq.forEach(([f, d], i) => playNote(f, i === seq.length - 1 ? 0.55 : 0.2, 'triangle', 0.075, d));
};

export const playSuicaBeep = () => {
    // Crisp Japanese IC gate touch beep (ピッ!)
    playNote(2349.3, 0.08, 'sine', 0.11, 0);
    playNote(2793.8, 0.11, 'sine', 0.09, 0.07);
};

export const playAcRemoteBeep = () => {
    playNote(2093, 0.09, 'sine', 0.1, 0);
};

export const playVendingDropSfx = () => {
    playNote(1760, 0.06, 'sine', 0.08, 0);
    playNote(150, 0.16, 'triangle', 0.14, 0.18, 65);
    playNote(220, 0.1, 'triangle', 0.09, 0.32, 95);
};

export const playCafeDoorBell = () => {
    // Cozy Japanese kissaten wooden shop door bell chime
    playNote(880, 0.25, 'sine', 0.08, 0);
    playNote(1108.73, 0.35, 'sine', 0.07, 0.14);
    playNote(1318.5, 0.5, 'triangle', 0.06, 0.28);
};

export const playClinicChime = () => {
    // Calm Japanese ward-office / clinic ticket call chime
    playNote(659.25, 0.32, 'sine', 0.07, 0);
    playNote(523.25, 0.48, 'sine', 0.07, 0.28);
};

export const playMatsuriFestivalChime = () => {
    // Festive Japanese shrine suzu bell + warm taiko drum thump
    playNote(110, 0.28, 'sine', 0.16, 0, 58);
    playNote(1318.5, 0.24, 'triangle', 0.08, 0.06);
    playNote(1567.98, 0.3, 'triangle', 0.08, 0.2);
    playNote(110, 0.24, 'sine', 0.14, 0.34, 62);
    playNote(1760, 0.45, 'sine', 0.075, 0.38);
};

export const playNewspaperRustleSfx = () => {
    // Crisp paper fold / Orikomi flyer insertion rustle
    playNote(620, 0.06, 'triangle', 0.045, 0, 310);
    playNote(840, 0.055, 'sine', 0.035, 0.045, 420);
};

export const playMailboxDropSfx = () => {
    // Authentic metallic Japanese mailbox flap open + soft paper drop + gentle close
    playNote(480, 0.08, 'triangle', 0.08, 0, 290);
    playNote(220, 0.12, 'sine', 0.07, 0.09, 140);
    playNote(660, 0.07, 'triangle', 0.06, 0.2, 420);
};

export const playScooterStartSfx = () => {
    // Gentle early-morning Honda Super Cub putt-putt start
    playNote(95, 0.12, 'sawtooth', 0.045, 0, 145);
    playNote(140, 0.18, 'triangle', 0.06, 0.11, 210);
    playNote(175, 0.25, 'triangle', 0.05, 0.26, 130);
};

let lastEnginePulseAt = 0;
export const playScooterDrivePulse = (speed = 0) => {
    const absS = Math.abs(speed);
    if (absS < 0.4) return;
    const now = performance.now();
    const interval = Math.max(85, 220 - absS * 14);
    if (now - lastEnginePulseAt < interval) return;
    lastEnginePulseAt = now;
    const pitch = 78 + absS * 11 + (Math.random() * 6 - 3);
    playNote(pitch, 0.075, 'triangle', 0.028, 0, pitch * 0.88);
};

export const playScooterHornSfx = () => {
    // Crisp Japanese Super Cub commuter beep-beep!
    playNote(740, 0.09, 'square', 0.045, 0);
    playNote(740, 0.11, 'square', 0.045, 0.13);
};

export const playDogBarkSfx = () => {
    // Playful distant Shiba Inu "Wan-Wan!" near 猛犬注意 house
    playNote(390, 0.08, 'sawtooth', 0.055, 0, 210);
    playNote(430, 0.09, 'sawtooth', 0.055, 0.15, 230);
};

let lastStepAt = 0;
export const playFootstepSfx = (zoneId = 'apartment') => {
    const now = performance.now();
    if (now - lastStepAt < 310) return;
    lastStepAt = now;
    if (zoneId === 'apartment') {
        playNote(180 + Math.random() * 25, 0.055, 'triangle', 0.035, 0, 90);
    } else if (zoneId === 'street') {
        playNote(240 + Math.random() * 40, 0.045, 'sine', 0.03, 0, 110);
    } else {
        playNote(320 + Math.random() * 35, 0.04, 'triangle', 0.028, 0, 150);
    }
};

// Continuous Lightweight Japanese Ambient & Gentle BGM Controller
class JapanAmbientController {
    constructor() {
        this.activeZone = null;
        this.enabled = false;
        this.noiseNode = null;
        this.noiseGain = null;
        this.bgmTimer = null;
        this.chimeTimer = null;
        this.stepIdx = 0;
    }

    stop() {
        if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
        if (this.chimeTimer) { clearInterval(this.chimeTimer); this.chimeTimer = null; }
        if (this.noiseNode) {
            try { this.noiseNode.stop(); } catch { /* ignore */ }
            this.noiseNode = null;
        }
        if (this.noiseGain) {
            try { this.noiseGain.disconnect(); } catch { /* ignore */ }
            this.noiseGain = null;
        }
    }

    startZone(zoneId, enabled = true) {
        this.enabled = enabled;
        this.activeZone = zoneId;
        this.stop();
        if (!enabled || !zoneId) return;

        const ctx = getCtx();
        if (!ctx) return;

        // 1. Soft filtered room-tone / street ambient bed (very gentle volume)
        try {
            const len = ctx.sampleRate * 2;
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            let b0 = 0;
            for (let i = 0; i < len; i++) {
                b0 = 0.96 * b0 + (Math.random() * 2 - 1) * 0.04;
                data[i] = b0;
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            src.loop = true;

            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            const zoneFreq = {
                airport: 420,
                apartment: 260,
                asahi_shop: 310,
                asahi_route: 980,
                konbini: 340,
                station: 520,
                street: 380,
                cafe: 310,
                clinic: 240,
                office: 270,
                matsuri: 420,
            }[zoneId] || 320;
            filter.frequency.setValueAtTime(zoneFreq, ctx.currentTime);

            const gain = ctx.createGain();
            const zoneVol = {
                airport: 0.045,
                apartment: 0.022,
                asahi_shop: 0.028,
                asahi_route: 0.052,
                konbini: 0.028,
                station: 0.055,
                street: 0.038,
                cafe: 0.03,
                clinic: 0.02,
                office: 0.024,
                matsuri: 0.04,
            }[zoneId] || 0.03;
            gain.gain.setValueAtTime(zoneVol, ctx.currentTime);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            src.start();
            this.noiseNode = src;
            this.noiseGain = gain;
        } catch { /* ignore */ }

        // 2. Signature entry sound when stepping into iconic Japanese spaces
        if (zoneId === 'konbini') setTimeout(() => this.enabled && playKonbiniDoorChime(), 160);
        else if (zoneId === 'asahi_shop') setTimeout(() => this.enabled && playNewspaperRustleSfx(), 180);
        else if (zoneId === 'asahi_route') setTimeout(() => this.enabled && playScooterStartSfx(), 180);
        else if (zoneId === 'station') setTimeout(() => this.enabled && playYamanoteMelody(), 220);
        else if (zoneId === 'airport') setTimeout(() => this.enabled && playAirportChime(), 350);
        else if (zoneId === 'cafe') setTimeout(() => this.enabled && playCafeDoorBell(), 180);
        else if (zoneId === 'clinic') setTimeout(() => this.enabled && playClinicChime(), 240);
        else if (zoneId === 'matsuri') setTimeout(() => this.enabled && playMatsuriFestivalChime(), 220);

        // 3. Soft Japanese Pentatonic Ambient BGM Loop (In-Sen / Hirajoshi / Matsuri Fue)
        const melodies = {
            apartment: [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66],
            asahi_shop: [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0],
            asahi_route: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66],
            street: [293.66, 329.63, 440.0, 493.88, 587.33, 493.88, 440.0, 329.63],
            konbini: [392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63],
            airport: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63],
            station: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0],
            cafe: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0],
            clinic: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66],
            office: [329.63, 392.0, 493.88, 587.33, 493.88, 440.0, 392.0, 329.63],
            matsuri: [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 440.0],
        };
        const scale = melodies[zoneId] || melodies.apartment;
        this.stepIdx = 0;

        this.bgmTimer = setInterval(() => {
            if (!this.enabled) return;
            const freq = scale[this.stepIdx % scale.length];
            this.stepIdx++;
            // Skip occasional notes for airy, relaxing Japanese lo-fi phrasing
            if (this.stepIdx % 4 !== 0) {
                playNote(freq, 0.85, 'sine', 0.024, 0);
                if (this.stepIdx % 2 === 0) {
                    playNote(freq * 0.5, 1.1, 'triangle', 0.015, 0.04);
                }
            }
        }, 950);

        // 4. Periodic signature environmental accents (Airport bell / Station melody)
        if (zoneId === 'airport' || zoneId === 'station') {
            this.chimeTimer = setInterval(() => {
                if (!this.enabled) return;
                if (zoneId === 'airport') playAirportChime();
                else if (zoneId === 'station') playYamanoteMelody();
            }, 22000);
        }
    }
}

export const japanAmbient = new JapanAmbientController();
