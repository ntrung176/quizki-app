// --- Audio utility functions ---
// Hỗ trợ Microsoft Azure Speech TTS với fallback Web Speech API

// Convert base64 to ArrayBuffer
import { isEnglishText } from '../languages/en/ipa';
const base64ToArrayBuffer = (base64) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
};

// Convert PCM to WAV format
const pcmToWav = (pcm16, sampleRate = 24000) => {
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = pcm16.length * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    for (let i = 0; i < pcm16.length; i++) {
        view.setInt16(44 + i * 2, pcm16[i], true);
    }

    return buffer;
};

// Global audio object reference
let currentAudioObj = null;

// Helper: Fast promise timeout
const withTimeout = (promise, ms, fallbackValue = null) => {
    return Promise.race([
        promise,
        new Promise(resolve => setTimeout(() => resolve(fallbackValue), ms))
    ]);
};

// ============== VOICE SETTINGS ==============

const VOICE_STORAGE_KEY = 'quizki-tts-voice';

// Available voices (Microsoft Azure & WebSpeech voices)
export const TTS_VOICES = {
    female: { id: 'female', label: 'Nữ (Nanami - Chuẩn NHK)', gender: 'Female' },
    male: { id: 'male', label: 'Nam (Keita - Chuẩn Tokyo)', gender: 'Male' },
};

// Get current voice preference
export const getTTSVoice = () => {
    try {
        const saved = localStorage.getItem(VOICE_STORAGE_KEY) || 'female';
        if (saved === 'mayu') return 'female';
        if (saved === 'ryota') return 'male';
        return saved === 'male' ? 'male' : 'female';
    } catch {
        return 'female';
    }
};

// Set voice preference
export const setTTSVoice = (voiceId) => {
    try {
        const normalized = voiceId === 'mayu' ? 'female' : (voiceId === 'ryota' ? 'male' : voiceId);
        localStorage.setItem(VOICE_STORAGE_KEY, normalized);
    } catch { /* ignore */ }
};

// ============== AZURE TTS AND CACHE ==============

// In-memory Session Cache for generated audio Blob URLs
const ttsCache = new Map();
const MAX_CACHE_SIZE = 500;

// Fast In-Memory Cache for Shared Audio from Firestore
const sharedAudioMemCache = new Map();
// Deduplicate concurrent in-flight Azure TTS calls for the exact same cache key
const pendingAzureRequests = new Map();
// Never send paragraphs / long sentences to paid Azure word TTS (fallback to free TTS instead)
const MAX_AZURE_WORD_LENGTH = 50;

// --- Shared Vocab Audio Cache (Firestore) ---
// Cho phép inject Firestore dependencies từ App.jsx
let _sharedAudioDeps = null;

/**
 * Inject Firestore dependencies cho shared audio cache
 * Gọi 1 lần từ App.jsx khi component mount
 */
export const initSharedAudioCache = (deps) => {
    _sharedAudioDeps = deps;
};

const getSharedAudioKey = (text, reading = '') => {
    const { word, reading: kanaReading } = getWordAndReading(text, reading);
    const main = word || kanaReading || String(text || '').trim();
    if (kanaReading && kanaReading !== main) {
        return `${main}_${kanaReading}`.trim().replace(/\s+/g, ' ');
    }
    return main.trim().replace(/\s+/g, ' ');
};

/**
 * Tra cứu audio trong shared vocab (theo giọng nam/nữ) với in-memory cache & fast timeout
 * @param {string} text - Text tiếng Nhật
 * @param {string} gender - 'male' hoặc 'female'
 * @param {string} reading - Phiên âm kana (nếu có)
 * @returns {Promise<string|null>} base64 audio hoặc null
 */
const lookupSharedAudio = async (text, gender, reading = '') => {
    if (!text) return null;
    const key = getSharedAudioKey(text, reading);
    const memKey = `${gender}:${key}`;
    if (sharedAudioMemCache.has(memKey)) {
        return sharedAudioMemCache.get(memKey);
    }
    if (!_sharedAudioDeps) return null;
    try {
        const { db, sharedVocabPath, getDoc, doc, disabled } = _sharedAudioDeps;
        if (disabled?.current) return null;
        const isEng = isEnglishText(text || reading);
        const encodedKey = encodeURIComponent(key);
        const targetPath = isEng ? sharedVocabPath.replace(/shared_vocab$/, 'shared_vocab_en') : sharedVocabPath;
        const vocabRef = doc(db, targetPath, encodedKey);
        
        const fetchSnap = async () => {
            const snap = await getDoc(vocabRef);
            if (snap && snap.exists()) {
                const data = snap.data();
                const audioField = isEng
                    ? (gender === 'male' ? 'audioBase64_en_male' : 'audioBase64_en_female')
                    : (gender === 'male' ? 'audioBase64_male' : 'audioBase64_female');
                if (data[audioField]) {
                    sharedAudioMemCache.set(memKey, data[audioField]);
                    return data[audioField];
                }
            }
            sharedAudioMemCache.set(memKey, null);
            return null;
        };

        return await withTimeout(fetchSnap(), 600, null);
    } catch (e) {
        if (e?.code === 'permission-denied' || e?.message?.includes('permissions')) {
            if (_sharedAudioDeps?.disabled) _sharedAudioDeps.disabled.current = true;
        }
        return null;
    }
};

/**
 * Lưu audio vào shared vocab (theo giọng nam/nữ)
 * @param {string} text - Text tiếng Nhật / Tiếng Anh
 * @param {string} base64 - Audio base64
 * @param {string} gender - 'male' hoặc 'female'
 * @param {string} reading - Phiên âm kana (nếu có)
 */
export const saveSharedAudio = async (text, base64, gender, reading = '') => {
    if (!_sharedAudioDeps || !text || !base64) return;
    try {
        const { db, sharedVocabPath, setDoc, doc, disabled } = _sharedAudioDeps;
        if (disabled?.current) return;
        const isEng = isEnglishText(text || reading);
        const key = getSharedAudioKey(text, reading);
        const encodedKey = encodeURIComponent(key);
        const targetPath = isEng ? sharedVocabPath.replace(/shared_vocab$/, 'shared_vocab_en') : sharedVocabPath;
        const vocabRef = doc(db, targetPath, encodedKey);
        const audioField = isEng
            ? (gender === 'male' ? 'audioBase64_en_male' : 'audioBase64_en_female')
            : (gender === 'male' ? 'audioBase64_male' : 'audioBase64_female');
        await setDoc(vocabRef, { [audioField]: base64 }, { merge: true });
        console.log(`💾 Saved shared audio (${isEng ? 'EN' : 'JA'} ${gender}): "${key}"`);
    } catch (e) {
        if (e?.code === 'permission-denied' || e?.message?.includes('permissions')) {
            if (_sharedAudioDeps?.disabled) _sharedAudioDeps.disabled.current = true;
        }
    }
};

/**
 * Xóa cache âm thanh trong session memory và shared memory
 * Gọi khi người dùng sửa cách đọc hoặc bấm tạo lại audio
 */
export const clearAudioCache = (text = '', reading = '') => {
    try {
        if (text) {
            const { word, reading: kanaReading } = getWordAndReading(text, reading);
            const searchWord = word || text;
            const searchKana = kanaReading || reading;

            for (const k of Array.from(ttsCache.keys())) {
                if (k.includes(searchWord) || (searchKana && k.includes(searchKana))) {
                    const old = ttsCache.get(k);
                    if (old?.blobUrl) URL.revokeObjectURL(old.blobUrl);
                    ttsCache.delete(k);
                }
            }
            for (const k of Array.from(sharedAudioMemCache.keys())) {
                if (k.includes(searchWord) || (searchKana && k.includes(searchKana))) {
                    sharedAudioMemCache.delete(k);
                }
            }
        } else {
            for (const old of ttsCache.values()) {
                if (old?.blobUrl) URL.revokeObjectURL(old.blobUrl);
            }
            ttsCache.clear();
            sharedAudioMemCache.clear();
        }
    } catch (_) {}
};

const getSettings = () => {
    try {
        const saved = localStorage.getItem('quizki-settings');
        return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
};

/**
 * TTS Engine Google Translate miễn phí 100% cho các câu văn dài / ví dụ (Zero Cost, No API Key needed)
 */
export const googleTTS = async (text, lang = null) => {
    if (!text) return null;
    const cleanText = cleanTextForTTS(text);
    if (!cleanText) return null;

    const isEng = isEnglishText(cleanText);
    const targetLang = lang || (isEng ? 'en' : 'ja');
    const cacheKey = `google:${targetLang}:${cleanText}`;

    if (ttsCache.has(cacheKey)) {
        return ttsCache.get(cacheKey);
    }

    try {
        const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${targetLang}&client=tw-ob&q=${encodeURIComponent(cleanText)}`;
        const response = await fetch(googleUrl);
        if (!response.ok) return null;

        const audioBlob = await response.blob();
        const blobUrl = URL.createObjectURL(audioBlob);

        const base64 = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result;
                const base64Data = result.split(',')[1] || result;
                resolve(base64Data);
            };
            reader.readAsDataURL(audioBlob);
        });

        const result = { blobUrl, base64, voiceId: 'google' };

        if (ttsCache.size >= MAX_CACHE_SIZE) {
            const firstKey = ttsCache.keys().next().value;
            const oldResult = ttsCache.get(firstKey);
            if (oldResult?.blobUrl) URL.revokeObjectURL(oldResult.blobUrl);
            ttsCache.delete(firstKey);
        }
        ttsCache.set(cacheKey, result);
        return result;
    } catch (e) {
        console.warn('Google TTS fetch error:', e.message);
        return null;
    }
};

const escapeXml = (unsafe) => {
    return String(unsafe || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
};

/**
 * Tra cứu file âm thanh thu âm từ người Nhật bản xứ (Native Speaker Audio)
 * Nguồn: Jotoba / Wadoku / Forvo (Chuẩn Tokyo Pitch Accent 100%)
 */
export const fetchNativeJapaneseAudio = async (text, reading = '') => {
    if (!text && !reading) return null;
    const { word, reading: cleanReading } = getWordAndReading(text, reading);
    const rawWord = word || cleanReading;
    if (!rawWord || !/[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9faf]/.test(rawWord)) return null;

    try {
        const fetchNativePromise = (async () => {
            const { fetchJotobaWordData } = await import('./pitchAccent');
            const data = await fetchJotobaWordData(rawWord);
            if (data && data.audioUrl) {
                // VERIFICATION: Nếu có cleanReading và Jotoba có reading, kiểm tra khớp cách đọc
                if (cleanReading && data.reading) {
                    const normClean = cleanReading.replace(/[\s・]/g, '');
                    const normData = data.reading.replace(/[\s・]/g, '');
                    if (normClean !== normData) {
                        return null;
                    }
                }
                const res = await fetch(data.audioUrl);
                if (res.ok) {
                    const audioBlob = await res.blob();
                    const blobUrl = URL.createObjectURL(audioBlob);
                    const base64 = await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            const result = reader.result;
                            const base64Data = result.split(',')[1] || result;
                            resolve(base64Data);
                        };
                        reader.readAsDataURL(audioBlob);
                    });
                    return {
                        blobUrl,
                        base64,
                        voiceId: 'native',
                        fromNative: true,
                        pitch: data.pitch || []
                    };
                }
            }
            return null;
        })();

        // Fast 700ms timeout for native audio so we never lag UI
        return await withTimeout(fetchNativePromise, 700, null);
    } catch (e) {
        return null;
    }
};

/**
 * Bóc tách chữ viết (Word / Kanji) và phiên âm (Reading / Kana)
 * Xóa bỏ các ký tự thừa (～, ~, 【名】, bullet, STT, chú thích trong ngoặc) để TTS đọc chuẩn xác 100%
 */
export const getWordAndReading = (text, reading = '') => {
    if (!text && !reading) return { word: '', reading: '' };
    let rawText = String(text || '').trim();
    let rawReading = String(reading || '').trim();

    // 1. Remove leading/trailing symbols like ～, ~, 〜, ・, 1., 2., -, _
    rawText = rawText.replace(/^[～~〜・\s\d\.\-—_]+/, '').replace(/[～~〜・\s\-—_]+$/, '');
    rawReading = rawReading.replace(/^[～~〜・\s\d\.\-—_]+/, '').replace(/[～~〜・\s\-—_]+$/, '');

    // 2. Remove classification tags like 【名】, 【動】, 〔名〕, [n], [v], (n), (v), (adj)
    rawText = rawText.replace(/^[【〔［\[(（][^】〕］\])）]{1,8}[】〕］\])）]\s*/, '');
    rawReading = rawReading.replace(/^[【〔［\[(（][^】〕］\])）]{1,8}[】〕］\])）]\s*/, '');

    // 3. Extract bracketed reading: e.g. "募集（ぼしゅう）" hoặc "雨 (あめ)" hoặc "食べる[たべる]" hoặc "新(あたら)しい"
    // Nếu reading được truyền rõ ràng, ƯU TIÊN reading làm chuẩn dữ liệu phát âm
    let candidateReading = rawReading;
    if (!candidateReading) {
        // Thử lấy ngoặc phiên âm ở cuối từ
        const trailingMatch = rawText.match(/[（(\[\{]([\u3040-\u309F\u30A0-\u30FF\s]+)[）)\]\}]$/);
        if (trailingMatch) {
            candidateReading = trailingMatch[1].trim();
        } else {
            // Hoặc bóc tách toàn bộ kana trong các ngoặc ghép lại
            const allBracketKana = Array.from(rawText.matchAll(/[（(\[\{]([\u3040-\u309F\u30A0-\u30FF]+)[）)\]\}]/g)).map(m => m[1]).join('');
            if (allBracketKana) {
                candidateReading = allBracketKana.trim();
            }
        }
    }

    // Bóc tách toàn bộ ngoặc furigana ra khỏi từ vựng để giữ nguyên vẹn từ gốc và okurigana (Ví dụ: 浸(つ)ける -> 浸ける, 新(あたら)しい -> 新しい)
    const cleanWord = rawText.replace(/[（(\[\{][^）)\]\}]*[）)\]\}]/g, '').trim() || rawText || rawReading;
    return {
        word: cleanWord,
        reading: candidateReading || ''
    };
};

/**
 * Microsoft Azure Speech API cho từ vựng (chất lượng cao, chuẩn pitch accent Tokyo)
 * Sử dụng thẻ SSML <sub> để truyền cả chữ Hán (cho ngữ cảnh trọng âm) và Furigana (cho cách đọc chính xác)
 */
export const azureTTS = async (text, reading = '', forceVoice = null, options = {}) => {
    const { forceRegenerate = false } = options;
    const key = import.meta.env.VITE_AZURE_SPEECH_KEY;
    const region = import.meta.env.VITE_AZURE_SPEECH_REGION || 'eastasia';
    const proxyUrl = import.meta.env.VITE_AZURE_SPEECH_PROXY_URL;

    if (!text && !reading) return null;

    const voiceId = forceVoice || getTTSVoice();
    const speed = 1.0;
    const volume = 'default';

    const { word, reading: kanaReading } = getWordAndReading(text, reading);
    const textToSpeak = word || kanaReading || String(text || '').trim();
    if (!textToSpeak) return null;
    if (textToSpeak.length > MAX_AZURE_WORD_LENGTH) return null;

    const isEng = isEnglishText(textToSpeak);
    const langKey = isEng ? 'en' : 'ja';
    const cacheKey = `azure:${voiceId}:${langKey}:${speed}:${volume}:${word}:${kanaReading}`;
    if (!forceRegenerate && ttsCache.has(cacheKey)) {
        return ttsCache.get(cacheKey);
    }
    if (!forceRegenerate && pendingAzureRequests.has(cacheKey)) {
        return await pendingAzureRequests.get(cacheKey);
    }

    const gender = voiceId === 'male' ? 'male' : 'female';

    // 1. In-memory & Shared Audio Cache (instant 0ms if hit, skip if forceRegenerate)
    let cachedAudio = null;
    if (!forceRegenerate && volume === 'default') {
        cachedAudio = await lookupSharedAudio(word || kanaReading || textToSpeak, gender, kanaReading);
    }
    if (cachedAudio) {
        const audioSrc = cachedAudio.startsWith('data:audio')
            ? cachedAudio
            : `data:audio/mp3;base64,${cachedAudio}`;
        const audioBlob = await fetch(audioSrc).then(r => r.blob());
        const blobUrl = URL.createObjectURL(audioBlob);
        const result = { blobUrl, base64: cachedAudio, voiceId, fromSharedCache: true };

        if (ttsCache.size >= MAX_CACHE_SIZE) {
            const firstKey = ttsCache.keys().next().value;
            const oldResult = ttsCache.get(firstKey);
            if (oldResult?.blobUrl) URL.revokeObjectURL(oldResult.blobUrl);
            ttsCache.delete(firstKey);
        }
        ttsCache.set(cacheKey, result);
        return result;
    }

    if (!proxyUrl && !key) return null;

    const voiceMap = {
        ja: {
            female: 'ja-JP-NanamiNeural', // Giọng Nữ chuẩn giáo dục NHK của Microsoft (Tokyo pitch accent)
            male: 'ja-JP-KeitaNeural'     // Giọng Nam Tokyo chuẩn
        },
        en: {
            female: 'en-US-JennyNeural',
            male: 'en-US-GuyNeural'
        }
    };

    const azureVoiceName = (voiceMap[langKey] && voiceMap[langKey][voiceId]) || (isEng ? 'en-US-JennyNeural' : 'ja-JP-NanamiNeural');

    try {
        const fetchAzurePromise = (async () => {
            const xmlLang = isEng ? 'en-US' : 'ja-JP';
            const hasKanji = /[\u4E00-\u9FAF\u3400-\u4DBF\u3005]/.test(word);

            let ssmlBody = escapeXml(word);
            // So sánh từ vựng với trường reading để ép Azure TTS phát âm chính xác tuyệt đối theo reading
            if (kanaReading && kanaReading !== word) {
                if (hasKanji) {
                    ssmlBody = `<sub alias="${escapeXml(kanaReading)}">${escapeXml(word)}</sub>`;
                } else {
                    ssmlBody = escapeXml(kanaReading);
                }
            }

            const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${xmlLang}"><voice xml:lang="${xmlLang}" name="${azureVoiceName}"><prosody rate="1.0">${ssmlBody}</prosody></voice></speak>`;

            let response;
            if (proxyUrl) {
                const baseProxy = proxyUrl.replace(/\/+$/, '');
                response = await fetch(baseProxy, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text: word,
                        reading: kanaReading,
                        voiceName: azureVoiceName,
                        ssml: ssml
                    })
                });
            } else {
                const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
                response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Ocp-Apim-Subscription-Key': key,
                        'Content-Type': 'application/ssml+xml',
                        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
                        'User-Agent': 'quizki-app'
                    },
                    body: ssml
                });
            }

            if (!response || !response.ok) return null;

            const audioBlob = await response.blob();
            const blobUrl = URL.createObjectURL(audioBlob);

            const base64 = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const result = reader.result;
                    const base64Data = result.split(',')[1] || result;
                    resolve(base64Data);
                };
                reader.readAsDataURL(audioBlob);
            });

            const result = { blobUrl, base64, voiceId };

            if (ttsCache.size >= MAX_CACHE_SIZE) {
                const firstKey = ttsCache.keys().next().value;
                const oldResult = ttsCache.get(firstKey);
                if (oldResult?.blobUrl) URL.revokeObjectURL(oldResult.blobUrl);
                ttsCache.delete(firstKey);
            }
            ttsCache.set(cacheKey, result);

            if (volume === 'default') {
                saveSharedAudio(word || kanaReading || textToSpeak, base64, gender, kanaReading);
            }

            return result;
        })();

        // Dynamic timeout: 8000ms when user manually forces regenerate, 2500ms for background pre-fetching
        const timeoutMs = forceRegenerate ? 8000 : 2500;
        const racedPromise = withTimeout(fetchAzurePromise, timeoutMs, null);
        if (!forceRegenerate) {
            pendingAzureRequests.set(cacheKey, racedPromise);
        }
        try {
            return await racedPromise;
        } finally {
            if (!forceRegenerate) {
                pendingAzureRequests.delete(cacheKey);
            }
        }
    } catch (e) {
        return null;
    }
};

// ============== FALLBACK: Web Speech API ==============

const JAP_HOMOGRAPHS = {
    '来る': { default: 'くる', alternatives: ['きたる', 'きた'] },
    '行く': { default: 'いく', alternatives: ['おこなう', 'ゆく'] },
    '開く': { default: 'ひらく', alternatives: ['あく'] },
    '一日': { default: 'いちにち', alternatives: ['ついたち'] },
    '中': { default: 'なか', alternatives: ['ちゅう', 'じゅう'] },
    '下': { default: 'した', alternatives: ['もと', 'しも', 'くだ'] },
    '本': { default: 'ほん', alternatives: ['もと'] },
    '人気': { default: 'にんき', alternatives: ['ひとけ'] },
    '上手': { default: 'じょうず', alternatives: ['うわte', 'かみて'] },
    '下手': { default: 'へた', alternatives: ['したて', 'しもて'] },
    '十分': { default: 'じゅうぶん', alternatives: ['じゅっぷん'] },
    '生': { default: 'なま', alternatives: ['せい', 'しょう', 'き'] },
    '昨日': { default: 'きのう', alternatives: ['さくじつ'] },
    '明日': { default: 'あした', alternatives: ['あす', 'みょうにち'] },
    '今日': { default: 'きょう', alternatives: ['こんにち'] },
    '最中': { default: 'さいちゅう', alternatives: ['もなか'] },
    '辛い': { default: 'からい', alternatives: ['つらい'] },
    '汚れ': { default: 'よごれ', alternatives: ['けがれ'] },
};

export const extractReadingText = (text, reading = '') => {
    if (!text && !reading) return '';
    const { word, reading: kanaReading } = getWordAndReading(text, reading);
    return kanaReading || word || String(text || '').trim();
};

const loadWebVoice = (langKey, voiceId) => {
    const langPrefix = langKey === 'en' ? 'en' : 'ja';
    const langCode = langKey === 'en' ? 'en-US' : 'ja-JP';
    const voices = window.speechSynthesis?.getVoices() || [];

    let matchedVoice = voices.find(v => (v.lang === langCode || v.lang.startsWith(langPrefix)) && (
        voiceId === 'male'
            ? (v.name.includes('Male') || v.name.includes('Guy') || v.name.includes('David') || v.name.includes('George') || v.name.includes('Keita'))
            : (v.name.includes('Female') || v.name.includes('Jenny') || v.name.includes('Zira') || v.name.includes('Mayu') || v.name.includes('Google US English'))
    ));

    if (!matchedVoice) {
        matchedVoice = voices.find(v => v.lang === langCode || v.lang.startsWith(langPrefix));
    }
    return matchedVoice;
};

const speakWithWebSpeech = (text, reading = '') => {
    return new Promise((resolve) => {
        let isResolved = false;
        const safeResolve = () => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(safetyTimeout);
                resolve();
            }
        };

        const safetyTimeout = setTimeout(() => {
            safeResolve();
        }, 3000);

        if (!text && !reading) return safeResolve();
        if (typeof window === 'undefined' || !window.speechSynthesis) return safeResolve();

        try {
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }
            window.speechSynthesis.cancel();
        } catch (_) {}

        let cleanText = reading ? extractReadingText(text, reading) : cleanTextForTTS(text);
        if (!cleanText) cleanText = String(text || '').trim();
        cleanText = cleanText.replace(/^[～~〜・\s\d\.\-—_]+/, '').replace(/[～~〜・\s\-—_]+$/, '');
        if (!cleanText) cleanText = String(text || '').trim();
        if (!cleanText) return safeResolve();

        if (cleanText.includes('<sub alias=')) {
            const match = cleanText.match(/alias="([^"]+)"/);
            if (match) cleanText = match[1];
        }

        const isEng = isEnglishText(cleanText);
        const langKey = isEng ? 'en' : 'ja';
        const voiceId = getTTSVoice();

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = isEng ? 'en-US' : 'ja-JP';
        utterance.rate = isEng ? 1.0 : 0.92;
        utterance.pitch = 1;

        const webVoice = loadWebVoice(langKey, voiceId);
        if (webVoice) utterance.voice = webVoice;

        // GC Prevention: Keep an active reference so browser doesn't garbage collect and abort audio
        window._activeUtterances = window._activeUtterances || [];
        window._activeUtterances.push(utterance);

        utterance.onend = () => {
            window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utterance);
            safeResolve();
        };
        utterance.onerror = () => {
            window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utterance);
            safeResolve();
        };

        try {
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }
            window.speechSynthesis.speak(utterance);
        } catch (_) {
            safeResolve();
        }
    });
};

// ============== MAIN TTS FUNCTION ==============

export const safeCancelSpeechSynthesis = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            }
            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
                setTimeout(() => {
                    try { window.speechSynthesis.cancel(); } catch (e) {}
                }, 0);
            }
        } catch (e) {}
    }
};

const speakWithTTS = (text, onAudioGenerated = null, sessionId = null, reading = '') => {
    return new Promise(async (resolve) => {
        let isResolved = false;
        const safeResolve = () => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(safetyTimeout);
                resolve();
            }
        };

        const safetyTimeout = setTimeout(() => {
            safeResolve();
        }, 3500);

        if (!text && !reading) return safeResolve();

        if (currentAudioObj) {
            try {
                currentAudioObj.pause();
                currentAudioObj.currentTime = 0;
            } catch (_) {}
            currentAudioObj = null;
        }
        safeCancelSpeechSynthesis();

        // 1. Fast In-Memory Cache Check (0ms)
        const voiceId = getTTSVoice();
        const { word, reading: kanaReading } = getWordAndReading(text, reading);
        const isEng = isEnglishText(word || kanaReading);
        const langKey = isEng ? 'en' : 'ja';
        const cacheKey = `azure:${voiceId}:${langKey}:1.0:default:${word}:${kanaReading}`;

        let result = ttsCache.get(cacheKey) || null;

        // 2. Fetch Azure TTS first (matching user selected voice), then fallback to Native Audio
        if (!result) {
            try {
                result = await azureTTS(text, reading);
            } catch (e) {}
            if (!result && !isEng) {
                try {
                    result = await fetchNativeJapaneseAudio(text, reading);
                } catch (e) {}
            }
        }

        if (sessionId !== null && globalAudioSessionId !== sessionId) return safeResolve();

        if (result && result.blobUrl) {
            currentAudioObj = new Audio(result.blobUrl);
            currentAudioObj.onended = () => {
                currentAudioObj = null;
                safeResolve();
            };
            currentAudioObj.onerror = async () => {
                currentAudioObj = null;
                await speakWithWebSpeech(text, reading);
                safeResolve();
            };
            try {
                const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
                if (AudioCtxClass && AudioCtxClass.state === 'suspended') {
                    AudioCtxClass.resume?.().catch(() => {});
                }
                await currentAudioObj.play();
            } catch (e) {
                await speakWithWebSpeech(text, reading);
                safeResolve();
            }

            if (onAudioGenerated && result.base64) {
                onAudioGenerated(result.base64 + '|cleaned', result.voiceId);
            }
            return;
        }

        // 3. Fast Fallback to Web Speech API (instant)
        await speakWithWebSpeech(text, reading);
        safeResolve();
    });
};

let globalAudioSessionId = 0;

// ============== PRELOAD AUDIO (ULTRA FAST) ==============

/**
 * Tải trước âm thanh vào bộ nhớ cache trong nền để khi lật thẻ âm thanh phát ra ngay lập tức (0ms)
 */
export const preloadAudio = async (cardOrText, reading = '', forceVoice = null) => {
    if (!cardOrText) return null;
    try {
        let text = '';
        let base64 = null;
        let cardReading = reading;
        let voiceId = forceVoice || getTTSVoice();

        if (typeof cardOrText === 'object' && cardOrText !== null) {
            text = cardOrText.front || cardOrText.word || cardOrText.character || '';
            base64 = cardOrText.audioBase64 || null;
            cardReading = cardOrText.reading || reading;
            if (cardOrText.audioVoiceId) voiceId = cardOrText.audioVoiceId;
        } else {
            text = String(cardOrText || '');
        }

        if (!text && !base64) return null;

        const { word, reading: kanaReading } = getWordAndReading(text, cardReading);
        const textToSpeak = word || kanaReading || text;
        if (!textToSpeak) return null;

        const isEng = isEnglishText(textToSpeak);
        const langKey = isEng ? 'en' : 'ja';
        const cacheKey = `azure:${voiceId}:${langKey}:1.0:default:${word}:${kanaReading}`;

        // If already in memory, instant return
        if (ttsCache.has(cacheKey)) {
            return ttsCache.get(cacheKey);
        }

        // If base64 exists directly on card, create Blob URL and store in cache
        if (base64) {
            const cleanB64 = base64.replace('|cleaned', '');
            const audioSrc = cleanB64.startsWith('data:audio') ? cleanB64 : `data:audio/mp3;base64,${cleanB64}`;
            const res = await fetch(audioSrc);
            const audioBlob = await res.blob();
            const blobUrl = URL.createObjectURL(audioBlob);
            const result = { blobUrl, base64: cleanB64, voiceId };
            ttsCache.set(cacheKey, result);
            return result;
        }

        // Otherwise prefetch in background via azureTTS with fallback to native
        let result = await azureTTS(text, cardReading, voiceId);
        if (!result && !isEng) {
            result = await fetchNativeJapaneseAudio(text, cardReading);
        }
        return result;
    } catch (e) {
        return null;
    }
};

// ============== PLAY AUDIO ==============

export const playAudio = (base64Data, text = '', onAudioGenerated = null, cardVoiceId = null, reading = '') => {
    globalAudioSessionId++;
    const currentSessionId = globalAudioSessionId;

    let effectiveBase64 = base64Data;
    let effectiveText = text;
    let effectiveReading = reading;
    let effectiveVoiceId = cardVoiceId;

    // Hỗ trợ truyền thẳng card object vào param 1 hoặc param 2
    if (typeof base64Data === 'object' && base64Data !== null) {
        const card = base64Data;
        effectiveBase64 = card.audioBase64 || null;
        effectiveText = card.front || card.word || card.character || '';
        effectiveReading = card.reading || reading || '';
        effectiveVoiceId = card.audioVoiceId || cardVoiceId || null;
    } else if (typeof text === 'object' && text !== null) {
        const card = text;
        effectiveText = card.front || card.word || card.character || '';
        effectiveReading = card.reading || reading || '';
        effectiveBase64 = effectiveBase64 || card.audioBase64 || null;
        effectiveVoiceId = effectiveVoiceId || card.audioVoiceId || null;
    }

    let isAudioCleaned = false;
    if (effectiveBase64 && typeof effectiveBase64 === 'string' && effectiveBase64.includes('|cleaned')) {
        isAudioCleaned = true;
        effectiveBase64 = effectiveBase64.replace('|cleaned', '');
    }

    return new Promise((resolve) => {
        let isResolved = false;
        const safeResolve = () => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(safetyTimeout);
                resolve();
            }
        };

        const safetyTimeout = setTimeout(() => {
            safeResolve();
        }, 4000);

        if (currentAudioObj) {
            try {
                currentAudioObj.pause();
                currentAudioObj.currentTime = 0;
            } catch (e) {}
            currentAudioObj = null;
        }
        safeCancelSpeechSynthesis();

        if (effectiveBase64 && effectiveText && !isAudioCleaned && typeof effectiveText === 'string') {
            const match = effectiveText.match(/[（(]([^）)]+)[）)]/);
            if (match && /[a-zA-Z]/.test(match[1])) {
                effectiveBase64 = null;
            }
        }

        if (effectiveBase64 && typeof effectiveBase64 === 'string') {
            const audioSrc = effectiveBase64.startsWith('data:audio') ? effectiveBase64 : `data:audio/mp3;base64,${effectiveBase64}`;
            currentAudioObj = new Audio(audioSrc);
            currentAudioObj.onended = () => {
                currentAudioObj = null;
                safeResolve();
            };
            currentAudioObj.onerror = async () => {
                if (globalAudioSessionId !== currentSessionId) return safeResolve();
                await speakWithTTS(effectiveText, onAudioGenerated, currentSessionId, effectiveReading);
                safeResolve();
            };
            currentAudioObj.play().catch(async () => {
                if (globalAudioSessionId !== currentSessionId) return safeResolve();
                await speakWithTTS(effectiveText, onAudioGenerated, currentSessionId, effectiveReading);
                safeResolve();
            });
        } else if (effectiveText || effectiveReading) {
            if (globalAudioSessionId !== currentSessionId) return safeResolve();
            speakWithTTS(effectiveText, onAudioGenerated, currentSessionId, effectiveReading).then(safeResolve);
        } else {
            safeResolve();
        }
    });
};

export const speakJapanese = (cardOrText, audioBase64 = null, onAudioGenerated = null, cardVoiceId = null, reading = '') => {
    if (!cardOrText && !audioBase64) return Promise.resolve();

    // Support receiving card object directly
    if (typeof cardOrText === 'object' && cardOrText !== null) {
        const card = cardOrText;
        const text = card.front || card.word || card.character || '';
        const effectiveAudioBase64 = card.audioBase64 || audioBase64;
        const effectiveVoiceId = card.audioVoiceId || cardVoiceId;
        const effectiveReading = card.reading || reading;
        return speakJapanese(text, effectiveAudioBase64, onAudioGenerated, effectiveVoiceId, effectiveReading);
    }

    const text = String(cardOrText || '');
    const currentVoiceId = getTTSVoice();
    let effectiveBase64 = audioBase64;

    if (audioBase64) {
        const savedVoiceId = cardVoiceId || 'female';
        const normSaved = savedVoiceId === 'mayu' ? 'female' : (savedVoiceId === 'ryota' ? 'male' : savedVoiceId);
        if (normSaved !== currentVoiceId && normSaved !== 'native') {
            effectiveBase64 = null;
        }
    }

    if (effectiveBase64) return playAudio(effectiveBase64, text || '', onAudioGenerated, cardVoiceId, reading);
    const textToSpeak = extractReadingText(text, reading) || text;
    return textToSpeak ? playAudio(null, textToSpeak, onAudioGenerated, cardVoiceId, reading) : Promise.resolve();
};

export const generateAudioSilent = async (text, reading = '', forceVoice = null, options = {}) => {
    if (!text && !reading) return null;
    const { forceRegenerate = false, preferNative = false } = options;

    const { word, reading: kanaReading } = getWordAndReading(text, reading);
    const isEng = isEnglishText(text || reading);

    // 1. Nếu preferNative = true, thử lấy native audio trước
    if (preferNative && !isEng && !forceRegenerate) {
        try {
            const nativeResult = await fetchNativeJapaneseAudio(text, reading);
            if (nativeResult && nativeResult.base64) {
                const gender = (forceVoice || getTTSVoice()) === 'male' ? 'male' : 'female';
                saveSharedAudio(word || kanaReading, nativeResult.base64, gender, kanaReading);
                return {
                    base64: nativeResult.base64,
                    voiceId: 'native',
                    fromNative: true
                };
            }
        } catch (e) {
            console.warn('Native audio lookup in generateAudioSilent failed, proceeding to Azure TTS:', e);
        }
    }

    // 2. Gọi Microsoft Azure Neural TTS (Nanami/Keita kèm SSML chữ Hán Tokyo Pitch theo reading)
    const azureKey = import.meta.env.VITE_AZURE_SPEECH_KEY;
    const proxyUrl = import.meta.env.VITE_AZURE_SPEECH_PROXY_URL;
    try {
        if (azureKey || proxyUrl) {
            const result = await azureTTS(text, reading, forceVoice, { forceRegenerate });
            if (result && result.base64) return { base64: result.base64, voiceId: result.voiceId };
        }
    } catch (e) {
        console.warn('generateAudioSilent error:', e.message);
    }

    // 3. Fallback to Native Japanese Audio (Jotoba/Wadoku) if Azure was unavailable or failed
    if (!isEng) {
        try {
            const nativeResult = await fetchNativeJapaneseAudio(text, reading);
            if (nativeResult && nativeResult.base64) {
                const gender = (forceVoice || getTTSVoice()) === 'male' ? 'male' : 'female';
                saveSharedAudio(word || kanaReading, nativeResult.base64, gender, kanaReading);
                return {
                    base64: nativeResult.base64,
                    voiceId: 'native',
                    fromNative: true
                };
            }
        } catch (e) {
            console.warn('Fallback native audio lookup failed:', e);
        }
    }

    // 4. Ultimate Fallback to Google TTS (Instant, zero cost, 100% reliable)
    try {
        const textForGoogle = kanaReading || word || text;
        if (textForGoogle) {
            const targetLang = isEng ? 'en' : 'ja';
            const googleResult = await googleTTS(textForGoogle, targetLang);
            if (googleResult && googleResult.base64) {
                return {
                    base64: googleResult.base64,
                    voiceId: 'google',
                    fromGoogle: true
                };
            }
        }
    } catch (e) {
        console.warn('Ultimate Google TTS fallback failed:', e);
    }

    return null;
};

export const generateAudioSilentWithVoice = async (text, voiceId, reading = '', options = {}) => {
    return generateAudioSilent(text, reading, voiceId, options);
};

/**
 * Chuẩn hóa và làm sạch câu văn tiếng Nhật trước khi đọc TTS:
 * - Bóc tách toàn bộ ngoặc Furigana gắn sau Kanji: 漢字[かんじ], 漢字(かんじ), 漢字（かんじ）, 漢字{かんじ} -> 漢字
 * - Bóc tách ngoặc phiên âm đứng độc lập: (かんじ), [かんじ], {かんじ}
 * - Loại bỏ các ký tự gạch chân điền từ như "________", "＿＿", "---" để tránh đọc "gạch dưới"
 * - Loại bỏ tag HTML/XML
 */
export const cleanTextForTTS = (text) => {
    if (!text) return '';
    let clean = String(text).trim();

    // 1. Remove bracketed readings attached to Kanji:
    clean = clean.replace(/([\u4E00-\u9FAF\u3400-\u4DBF\u3005]+)\s*[（\(\[\{][\u3040-\u309F\u30A0-\u30FF\s]+[）\)\]\}]/g, '$1');

    // 2. Remove any remaining isolated phonetic brackets:
    clean = clean.replace(/[（\(\[\{][\u3040-\u309F\u30A0-\u30FF\s]+[）\)\]\}]/g, '');

    // 3. Clean blanks / underscores: e.g. "________", "＿＿", "---" -> replace with space
    clean = clean.replace(/[_＿—\-]{2,}/g, ' ');

    // 4. Remove leftover XML or HTML tags if any (like <sub>, <ruby>, <rt>, etc.)
    clean = clean.replace(/<rt>[^<]*<\/rt>/gi, '');
    clean = clean.replace(/<[^>]+>/g, '');

    // 5. Clean extra spaces
    clean = clean.replace(/\s+/g, ' ').trim();

    return clean;
};

/**
 * Phát âm câu ví dụ bằng giọng đọc Google Translate chuẩn (tự nhiên, tròn vành rõ chữ)
 * Tự động làm sạch ngoặc furigana, thử lần lượt các endpoint Google TTS và chỉ fallback sang Web Speech API miễn phí (Tuyệt đối không gọi Azure)
 */
export const speakExampleSentence = (text, lang = 'ja') => {
    globalAudioSessionId++;
    const currentSessionId = globalAudioSessionId;

    return new Promise((resolve) => {
        let isResolved = false;
        const safeResolve = () => {
            if (!isResolved) {
                isResolved = true;
                clearTimeout(safetyTimeout);
                resolve();
            }
        };

        const safetyTimeout = setTimeout(() => {
            safeResolve();
        }, 8000);

        if (!text) return safeResolve();

        const cleanText = cleanTextForTTS(text);
        if (!cleanText) return safeResolve();

        if (currentAudioObj) {
            try {
                currentAudioObj.pause();
                currentAudioObj.currentTime = 0;
            } catch (_) {}
            currentAudioObj = null;
        }
        safeCancelSpeechSynthesis();

        // 1. Prime / resume speech synthesis & audio context synchronously within user gesture
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try {
                if (window.speechSynthesis.paused) {
                    window.speechSynthesis.resume();
                }
            } catch (_) {}
        }
        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (AudioCtxClass && AudioCtxClass.state === 'suspended') {
                AudioCtxClass.resume?.().catch(() => {});
            }
        } catch (_) {}

        const isEng = isEnglishText(cleanText);
        const targetLang = isEng ? 'en' : (lang || 'ja');

        // Detect mobile / touch environment
        const isMobile = typeof navigator !== 'undefined' && (
            /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
            (navigator.maxTouchPoints && navigator.maxTouchPoints > 1)
        );

        // On mobile devices, Web Speech API provides instant, native, 100% reliable audio without CORS/403 blocks
        if (isMobile && typeof window !== 'undefined' && 'speechSynthesis' in window) {
            speakWithWebSpeech(cleanText).then(safeResolve).catch(safeResolve);
            return;
        }

        // On desktop, attempt Google TTS audio stream with immediate WebSpeech fallback
        const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${targetLang}&client=tw-ob&q=${encodeURIComponent(cleanText)}`;
        const audio = new Audio(googleUrl);
        currentAudioObj = audio;

        let hasFallbackTriggered = false;
        const triggerFallback = () => {
            if (hasFallbackTriggered) return;
            hasFallbackTriggered = true;
            if (globalAudioSessionId === currentSessionId) {
                speakWithWebSpeech(cleanText).then(safeResolve).catch(safeResolve);
            } else {
                safeResolve();
            }
        };

        audio.onended = () => {
            currentAudioObj = null;
            safeResolve();
        };

        audio.onerror = () => {
            triggerFallback();
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
            playPromise.catch(() => {
                triggerFallback();
            });
        }
    });
};

/**
 * Phát âm từ vựng tra cứu từ điển theo cơ chế 0 đồng (Anti-spam Azure TTS):
 * - Ưu tiên phát từ RAM / Shared Cache Firestore nếu hệ thống đã tạo trước đó ($0).
 * - Nếu chưa có trong cache, phát ngay bằng Google TTS / Web Speech miễn phí ($0) thay vì gọi mới Azure Speech API.
 */
export const speakDictionaryWord = async (text, reading = '') => {
    if (!text && !reading) return;
    const voiceId = getTTSVoice();
    const gender = voiceId === 'male' ? 'male' : 'female';
    const { word, reading: kanaReading } = getWordAndReading(text, reading);
    const lookupKeyText = word || kanaReading || String(text || '').trim();
    if (!lookupKeyText) return;

    const isEng = isEnglishText(lookupKeyText);
    const langKey = isEng ? 'en' : 'ja';
    const cacheKey = `azure:${voiceId}:${langKey}:1.0:default:${word}:${kanaReading}`;

    // 1. Play from in-memory session cache if already present
    const memCached = ttsCache.get(cacheKey);
    if (memCached?.base64) {
        return playAudio(memCached.base64, lookupKeyText, null, voiceId, kanaReading);
    }

    // 2. Check Firestore shared audio cache (0 API cost)
    try {
        const sharedB64 = await lookupSharedAudio(lookupKeyText, gender, kanaReading);
        if (sharedB64) {
            return playAudio(sharedB64, lookupKeyText, null, voiceId, kanaReading);
        }
    } catch (_) {}

    // 3. Zero-cost fallback via Google TTS / Web Speech API (never calls paid Azure API)
    const fallbackText = (!isEng && kanaReading) ? kanaReading : lookupKeyText;
    return speakExampleSentence(fallbackText, langKey);
};

/**
 * Multi-accent English pronunciation support (TOEIC & IELTS Listening: US / UK / AU / CA)
 */
export const ENGLISH_ACCENTS = [
    { id: 'en-US', label: 'Mỹ (US)', short: 'US', flag: '🇺🇸', googleTl: 'en-US' },
    { id: 'en-GB', label: 'Anh (UK)', short: 'UK', flag: '🇬🇧', googleTl: 'en-GB' },
    { id: 'en-AU', label: 'Úc (AU)', short: 'AU', flag: '🇦🇺', googleTl: 'en-AU' },
    { id: 'en-CA', label: 'Canada (CA)', short: 'CA', flag: '🇨🇦', googleTl: 'en-CA' },
];

const ENGLISH_ACCENT_STORAGE_KEY = 'quizki_en_accent';

export const getEnglishAccent = () => {
    try {
        const saved = localStorage.getItem(ENGLISH_ACCENT_STORAGE_KEY);
        if (saved === 'random' || ENGLISH_ACCENTS.some(a => a.id === saved)) {
            return saved;
        }
    } catch (_) {}
    return 'en-US';
};

export const setEnglishAccent = (accentId) => {
    const valid = accentId === 'random' || ENGLISH_ACCENTS.some(a => a.id === accentId) ? accentId : 'en-US';
    try {
        localStorage.setItem(ENGLISH_ACCENT_STORAGE_KEY, valid);
    } catch (_) {}
    return valid;
};

export const resolveEnglishAccent = (accentOverride = null) => {
    const pref = accentOverride || getEnglishAccent();
    if (pref === 'random') {
        const idx = Math.floor(Math.random() * ENGLISH_ACCENTS.length);
        return ENGLISH_ACCENTS[idx].id;
    }
    return ENGLISH_ACCENTS.some(a => a.id === pref) ? pref : 'en-US';
};

/**
 * Phát âm từ vựng hoặc câu tiếng Anh theo giọng vùng miền (US / UK / AU / CA) + tốc độ tuỳ chỉnh.
 * Trả về mã giọng thực tế đã phát (vd: 'en-GB') để UI hiển thị khi ở chế độ Random 4 giọng thi thật.
 */
export const speakEnglishWithAccent = (text, accentOverride = null, rate = 1.0) => {
    const resolvedAccent = resolveEnglishAccent(accentOverride);
    if (!text) return Promise.resolve(resolvedAccent);

    const cleanText = String(text).replace(/[\n\r]+/g, ' ').trim();
    if (!cleanText) return Promise.resolve(resolvedAccent);

    return new Promise((resolve) => {
        let settled = false;
        const done = () => {
            if (!settled) {
                settled = true;
                clearTimeout(safetyTimer);
                resolve(resolvedAccent);
            }
        };
        const safetyTimer = setTimeout(done, 12000);

        if (currentAudioObj) {
            try { currentAudioObj.pause(); currentAudioObj.currentTime = 0; } catch (_) {}
            currentAudioObj = null;
        }
        safeCancelSpeechSynthesis();

        const tryWebSpeech = () => {
            if (typeof window === 'undefined' || !window.speechSynthesis) {
                done();
                return;
            }
            try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                window.speechSynthesis.cancel();
            } catch (_) {}

            const voices = window.speechSynthesis.getVoices() || [];
            const gender = getTTSVoice();
            const exactLocale = resolvedAccent.toLowerCase();
            const matched =
                voices.find(v => v.lang.toLowerCase() === exactLocale && (
                    gender === 'male'
                        ? /male|guy|david|george|ryan|william|liam|daniel/i.test(v.name)
                        : /female|jenny|sonia|natasha|clara|samantha|zira|libby|karen/i.test(v.name)
                )) ||
                voices.find(v => v.lang.toLowerCase() === exactLocale) ||
                voices.find(v => v.lang.toLowerCase().startsWith('en'));

            const utt = new SpeechSynthesisUtterance(cleanText);
            utt.lang = resolvedAccent;
            utt.rate = Math.max(0.6, Math.min(1.4, Number(rate) || 1.0));
            if (matched) utt.voice = matched;
            window._activeUtterances = window._activeUtterances || [];
            window._activeUtterances.push(utt);
            utt.onend = () => {
                window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utt);
                done();
            };
            utt.onerror = () => {
                window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utt);
                done();
            };
            try {
                window.speechSynthesis.speak(utt);
            } catch (_) {
                done();
            }
        };

        const isMobile = typeof navigator !== 'undefined' && (
            /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
            (navigator.maxTouchPoints && navigator.maxTouchPoints > 1)
        );

        // Mobile or custom speed != 1.0: prefer Web Speech API for immediate regional voice & smooth rate control
        if (isMobile) {
            tryWebSpeech();
            return;
        }

        // Desktop: try Google TTS with regional locale (en-US / en-GB / en-AU / en-CA) + smooth playbackRate, fallback WebSpeech
        const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(resolvedAccent)}&client=tw-ob&q=${encodeURIComponent(cleanText)}`;
        const audio = new Audio(googleUrl);
        audio.playbackRate = Math.max(0.6, Math.min(1.4, Number(rate) || 1.0));
        currentAudioObj = audio;

        let fallbackStarted = false;
        const triggerFallback = () => {
            if (fallbackStarted) return;
            fallbackStarted = true;
            currentAudioObj = null;
            tryWebSpeech();
        };

        audio.onended = () => {
            currentAudioObj = null;
            done();
        };
        audio.onerror = triggerFallback;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
            p.catch(triggerFallback);
        }
    });
};

/**
 * Phát âm 1 lượt nói Tiếng Anh phân biệt rõ giọng Nam (male) và giọng Nữ (female)
 * dùng cho hội thoại 2 vai TOEIC Part 3 & IELTS Listening Section 1/3.
 */
let activeDialogueSessionId = 0;

export const stopEnglishDialogue = () => {
    activeDialogueSessionId++;
    if (currentAudioObj) {
        try { currentAudioObj.pause(); currentAudioObj.currentTime = 0; } catch (_) {}
        currentAudioObj = null;
    }
    safeCancelSpeechSynthesis();
};

export const speakEnglishWithGender = (text, { accent = 'en-US', gender = 'female', rate = 1.0 } = {}) => {
    const resolvedAccent = resolveEnglishAccent(accent);
    const cleanText = String(text || '').replace(/[\n\r]+/g, ' ').trim();
    if (!cleanText) return Promise.resolve(resolvedAccent);

    return new Promise((resolve) => {
        if (typeof window === 'undefined' || !window.speechSynthesis) {
            speakEnglishWithAccent(cleanText, resolvedAccent, rate).then(() => resolve(resolvedAccent));
            return;
        }

        let settled = false;
        const done = () => {
            if (!settled) {
                settled = true;
                clearTimeout(safetyTimer);
                resolve(resolvedAccent);
            }
        };
        const safetyTimer = setTimeout(done, 15000);

        try {
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
            window.speechSynthesis.cancel();
        } catch (_) {}

        const voices = window.speechSynthesis.getVoices() || [];
        const exactLocale = resolvedAccent.toLowerCase();
        const isMale = gender === 'male';
        const genderRegex = isMale
            ? /male|guy|david|george|ryan|william|liam|daniel|mark|james|arthur|oliver/i
            : /female|jenny|sonia|natasha|clara|samantha|zira|libby|karen|hazel|susan|emma|ava|aria/i;

        const matched =
            voices.find(v => v.lang.toLowerCase() === exactLocale && genderRegex.test(v.name)) ||
            voices.find(v => v.lang.toLowerCase().startsWith('en') && genderRegex.test(v.name)) ||
            voices.find(v => v.lang.toLowerCase() === exactLocale) ||
            voices.find(v => v.lang.toLowerCase().startsWith('en'));

        const utt = new SpeechSynthesisUtterance(cleanText);
        utt.lang = resolvedAccent;
        utt.rate = Math.max(0.65, Math.min(1.35, Number(rate) || 0.98));
        // Distinct pitch separation guarantees unmistakable 2-voice dialogue even on devices with 1 English voice
        utt.pitch = isMale ? 0.88 : 1.12;
        if (matched) utt.voice = matched;

        window._activeUtterances = window._activeUtterances || [];
        window._activeUtterances.push(utt);
        utt.onend = () => {
            window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utt);
            done();
        };
        utt.onerror = () => {
            window._activeUtterances = (window._activeUtterances || []).filter(u => u !== utt);
            done();
        };
        try {
            window.speechSynthesis.speak(utt);
        } catch (_) {
            done();
        }
    });
};

/**
 * Phát hội thoại 2 vai Nam–Nữ liên tiếp (TOEIC Part 3 & IELTS Listening Section 1/3)
 * turns: Array<{ speaker: string, gender: 'male'|'female', accent?: string, text: string }>
 */
export const speakEnglishDialogue = async (turns = [], { rate = 0.98, onTurnChange = null } = {}) => {
    if (!Array.isArray(turns) || turns.length === 0) return;
    stopEnglishDialogue();
    const sessionId = activeDialogueSessionId;

    for (let i = 0; i < turns.length; i++) {
        if (sessionId !== activeDialogueSessionId) break;
        const turn = turns[i];
        if (!turn?.text) continue;
        onTurnChange?.(i, turn);
        await speakEnglishWithGender(turn.text, {
            accent: turn.accent || 'en-US',
            gender: turn.gender || (i % 2 === 0 ? 'male' : 'female'),
            rate
        });
        if (sessionId !== activeDialogueSessionId) break;
        // Natural conversational pause between speakers
        await new Promise(r => setTimeout(r, 320));
    }

    if (sessionId === activeDialogueSessionId) {
        onTurnChange?.(-1, null);
    }
};

/**
 * Phát âm từ vựng hoặc ngữ âm tiếng Anh chuẩn (en)
 */
export const speakEnglish = (text, accentOverride = null, rate = 1.0) => {
    if (!text) return Promise.resolve();
    if (accentOverride || rate !== 1.0) {
        return speakEnglishWithAccent(text, accentOverride, rate);
    }
    return speakExampleSentence(text, 'en');
};

