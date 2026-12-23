/**
 * Lazy-loading cached loader for QuizKi's Clean Open English Corpus
 * (5,403 unique CEFR A1-C2 words across NGSL, TSL, BSL, NAWL + 24 curated themed decks)
 */

const DATA_CACHE_VERSION = 'v20261223_v4';
let manifestCache = null;
let themedDecksCache = null;
const packCache = new Map();

const getBaseDataUrl = () => {
    const base = (import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
    return `${base.replace(/\/$/, '')}/data/english`;
};

export const loadEnglishThemedDecks = async () => {
    if (themedDecksCache && (themedDecksCache.decks?.length || 0) >= 24) return themedDecksCache;
    const res = await fetch(`${getBaseDataUrl()}/themed_decks.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if ((data?.decks?.length || 0) >= 24) {
        themedDecksCache = data;
    }
    return data;
};

export const loadEnglishCorpusManifest = async () => {
    if (manifestCache) return manifestCache;
    const res = await fetch(`${getBaseDataUrl()}/manifest.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    manifestCache = await res.json();
    return manifestCache;
};

export const loadEnglishCorpusPack = async (packId) => {
    if (!packId) return null;
    if (packCache.has(packId)) return packCache.get(packId);

    const res = await fetch(`${getBaseDataUrl()}/${packId}.json?v=${DATA_CACHE_VERSION}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Normalize compact keys (w, p, pUk, pos, cefr, m, en, ja, wf, syn, col, ex, exm) into full QuizKi SRS cards
    const normalizedWords = (data.words || []).map((item) => ({
        front: item.w,
        ipa: item.p || '',
        ipaUk: item.pUk || '',
        pos: item.pos || '',
        cefr: item.cefr || data.cefr || '',
        level: item.cefr || data.level || 'B2',
        back: item.m || '',
        definitionEn: item.en || '',
        meaningJa: item.ja || '',
        wordFamily: item.wf || '',
        synonym: item.syn || '',
        collocations: item.col || '',
        example: item.ex || '',
        exampleMeaning: item.exm || '',
        nuance: ''
    }));

    const result = { ...data, words: normalizedWords };
    packCache.set(packId, result);
    return result;
};
