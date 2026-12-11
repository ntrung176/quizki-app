/**
 * Shared Vocabulary Flashcard Settings Loader & Persistence (v3)
 * Enables Dungmori-style front Japanese examples + back Vietnamese-only highlighted translations by default,
 * while seamlessly migrating user preferences from v2.
 */

export const VOCAB_CARD_SETTINGS_KEY = 'quizki_flashcard_settings_v3';
const LEGACY_V2_KEY = 'quizki_flashcard_settings_v2';

export const DEFAULT_VOCAB_CARD_SETTINGS = {
    front: {
        word: true,
        furigana: false,
        hanviet: false,
        example: true,
        exampleFurigana: false,
    },
    back: {
        meaning: true,
        hanviet: true,
        synonym: false,
        example: true,
        image: true,
        word: false,
        furigana: false,
        reading: false,
        exampleFurigana: true,
        exampleMeaning: true,
        synonymFurigana: true,
        pitchAccent: true,
        nuance: false,
    },
    swapSides: false,
    autoPlayAudio: true,
    audioEnabled: true,
    reviewType: 'flashcard',
};

export const loadVocabCardSettings = (overrides = {}) => {
    const defaults = {
        ...DEFAULT_VOCAB_CARD_SETTINGS,
        ...overrides,
        front: { ...DEFAULT_VOCAB_CARD_SETTINGS.front, ...(overrides.front || {}) },
        back: { ...DEFAULT_VOCAB_CARD_SETTINGS.back, ...(overrides.back || {}) },
    };

    try {
        const savedV3 = localStorage.getItem(VOCAB_CARD_SETTINGS_KEY);
        if (savedV3) {
            const parsed = JSON.parse(savedV3);
            return {
                ...defaults,
                ...parsed,
                front: {
                    ...defaults.front,
                    ...(parsed.front || {}),
                    word: true, // Mandatory: word/kanji is always shown on front
                },
                back: {
                    ...defaults.back,
                    ...(parsed.back || {}),
                    meaning: true, // Mandatory: Vietnamese meaning is always shown on back
                    image: true,   // Mandatory: illustration image is always shown when present
                },
                autoPlayAudio: parsed.autoPlayAudio !== undefined ? parsed.autoPlayAudio : true,
                audioEnabled: parsed.audioEnabled !== undefined ? parsed.audioEnabled : true,
                reviewType: parsed.reviewType || defaults.reviewType || 'flashcard',
            };
        }

        // One-time migration from v2: preserve user preferences while enabling the new front/back example layout
        const savedV2 = localStorage.getItem(LEGACY_V2_KEY);
        if (savedV2) {
            const parsed = JSON.parse(savedV2);
            const migrated = {
                ...defaults,
                ...parsed,
                front: {
                    ...defaults.front,
                    ...(parsed.front || {}),
                    example: true,
                },
                back: {
                    ...defaults.back,
                    ...(parsed.back || {}),
                    example: true,
                    exampleMeaning: true,
                },
                autoPlayAudio: parsed.autoPlayAudio !== undefined ? parsed.autoPlayAudio : true,
                audioEnabled: parsed.audioEnabled !== undefined ? parsed.audioEnabled : true,
                reviewType: parsed.reviewType || defaults.reviewType || 'flashcard',
            };
            localStorage.setItem(VOCAB_CARD_SETTINGS_KEY, JSON.stringify(migrated));
            return migrated;
        }
    } catch {
        // Ignore storage errors (private browsing / quota)
    }

    return defaults;
};

export const saveVocabCardSettings = (settings) => {
    try {
        localStorage.setItem(VOCAB_CARD_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Ignore storage errors
    }
};
