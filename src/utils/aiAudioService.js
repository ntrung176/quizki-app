/**
 * Whisper Speech-to-Text & OpenAI / Azure Neural Text-to-Speech Helpers
 * Extracted cleanly from aiProvider.js for strict modularization.
 */

import { assertCanAffordAi, canAffordFeature, consumeAiCredits } from './aiCreditManager';

export const getWhisperApiConfig = async () => {
    let groqKey = import.meta.env.VITE_GROQ_API_KEY;
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;

    if (!groqKey && !openaiKey) {
        try {
            const { loadAdminConfig } = await import('./adminSettings');
            const config = await loadAdminConfig();
            if (config?.groqApiKey) {
                groqKey = config.groqApiKey;
            }
        } catch (e) {
            console.warn('Failed to load admin config for Groq key:', e);
        }
    }

    if (!groqKey && !openaiKey) {
        throw new Error('Thiếu API Key cho Whisper STT. Vui lòng cấu hình VITE_GROQ_API_KEY trong file .env hoặc tab Quản trị Admin (nhận key miễn phí tại https://console.groq.com/keys)');
    }

    if (openaiKey) {
        return {
            provider: 'openai',
            url: 'https://api.openai.com/v1/audio/transcriptions',
            apiKey: openaiKey,
            model: 'whisper-1'
        };
    }

    return {
        provider: 'groq',
        url: 'https://api.groq.com/openai/v1/audio/transcriptions',
        apiKey: groqKey,
        model: 'whisper-large-v3'
    };
};

export const callWhisperSTT = async (audioBlob, langCode = 'ja', options = {}) => {
    const { skipCreditCharge = false } = options || {};
    if (!skipCreditCharge) {
        assertCanAffordAi('whisper_stt');
    }

    const { provider, url, apiKey, model } = await getWhisperApiConfig();

    const formData = new FormData();
    const file = new File([audioBlob], 'audio.webm', { type: audioBlob.type || 'audio/webm' });
    formData.append('file', file);
    formData.append('model', model);
    formData.append('language', langCode || 'ja');
    formData.append('prompt', langCode === 'en' ? 'Natural conversational English speech.' : '日本語の日常会話。です、ます、ひらがな、漢字、カタカナ。');

    console.log(`🎙️ Sending speech to Whisper STT (${langCode || 'ja'}) via ${provider}...`);

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`
        },
        body: formData
    });

    if (!response.ok) {
        const errText = await response.text();
        console.error('Whisper STT Error:', errText);
        throw new Error(`Whisper API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    console.log('🎙️ Whisper STT result:', data.text);
    const transcribed = data.text || '';
    if (!skipCreditCharge && transcribed.trim()) {
        await consumeAiCredits('whisper_stt');
    }
    return transcribed;
};

const kaiwaNeuralTtsCache = new Map();
const MAX_KAIWA_TTS_CACHE = 120;

export const callOpenAITTS = async (text, gender = 'female', langCode = 'ja', teacherId = null, options = {}) => {
    const { fromPaidTurn = false } = options || {};
    const cleanInput = String(text || '').trim();
    if (!cleanInput) return null;

    const cacheKey = `${langCode || 'ja'}:${teacherId || gender}:${cleanInput}`;
    if (kaiwaNeuralTtsCache.has(cacheKey)) {
        return kaiwaNeuralTtsCache.get(cacheKey);
    }

    const azureProxyUrl = import.meta.env.VITE_AZURE_SPEECH_PROXY_URL;
    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;

    const creditStatus = canAffordFeature('audio_regen');
    const allowPaidNeuralTts = fromPaidTurn || creditStatus.isUnlimited || creditStatus.allowed;

    const storeInCache = (url) => {
        if (!url) return url;
        if (kaiwaNeuralTtsCache.size >= MAX_KAIWA_TTS_CACHE) {
            const oldestKey = kaiwaNeuralTtsCache.keys().next().value;
            const oldestUrl = kaiwaNeuralTtsCache.get(oldestKey);
            if (typeof oldestUrl === 'string' && oldestUrl.startsWith('blob:')) {
                try { URL.revokeObjectURL(oldestUrl); } catch (_) {}
            }
            kaiwaNeuralTtsCache.delete(oldestKey);
        }
        kaiwaNeuralTtsCache.set(cacheKey, url);
        return url;
    };

    const AZURE_VOICE_MAP = {
        sakura: 'ja-JP-ShioriNeural',
        kenji: 'ja-JP-NaokiNeural',
        tama: 'ja-JP-MayuNeural',
        tanaka: 'ja-JP-DaichiNeural',
        yuki: 'ja-JP-AoiNeural',
        alex: 'en-US-GuyNeural',
        emma: 'en-GB-SoniaNeural',
        liam: 'en-AU-WilliamNeural',
        maya: 'en-CA-ClaraNeural'
    };

    const OPENAI_VOICE_MAP = {
        sakura: 'nova',
        kenji: 'onyx',
        tama: 'fable',
        tanaka: 'echo',
        yuki: 'shimmer',
        alex: 'echo',
        emma: 'shimmer',
        liam: 'onyx',
        maya: 'nova'
    };

    if (allowPaidNeuralTts && azureProxyUrl) {
        try {
            const baseProxy = azureProxyUrl.replace(/\/+$/, '');
            const azureVoiceName = (teacherId && AZURE_VOICE_MAP[teacherId])
                ? AZURE_VOICE_MAP[teacherId]
                : (langCode === 'en'
                    ? (gender === 'female' ? 'en-US-JennyNeural' : 'en-US-GuyNeural')
                    : (gender === 'male' ? 'ja-JP-DaichiNeural' : 'ja-JP-ShioriNeural'));

            const response = await fetch(baseProxy, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: cleanInput,
                    voiceName: azureVoiceName
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                return storeInCache(URL.createObjectURL(blob));
            } else {
                console.warn(`Azure TTS Proxy error status: ${response.status}`);
            }
        } catch (error) {
            console.error('Azure TTS via Proxy failed, trying fallback:', error);
        }
    }

    if (allowPaidNeuralTts && openaiKey) {
        const voice = (teacherId && OPENAI_VOICE_MAP[teacherId])
            ? OPENAI_VOICE_MAP[teacherId]
            : (gender === 'female' ? 'nova' : 'onyx');

        try {
            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${openaiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: cleanInput,
                    voice: voice
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                return storeInCache(URL.createObjectURL(blob));
            } else {
                throw new Error(`TTS API error: ${response.status}`);
            }
        } catch (error) {
            console.error('OpenAI TTS failed:', error);
        }
    }

    if (cleanInput) {
        const lang = langCode || 'ja';
        return `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(cleanInput)}`;
    }

    return null;
};
