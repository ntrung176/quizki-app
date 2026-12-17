/**
 * Lazy-loading cached loader for QuizKi's Open English Corpus
 * (NGSL 2,787 + TSL 1,187 + BSL 1,701 + NAWL 946 = 6,621 cards under public/data/english/)
 */

const DATA_CACHE_VERSION = 'v20261217_v3';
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

    // Normalize compact keys (w, p, pos, m, en, ja, wf, ex, exm) into full QuizKi card objects
    const normalizedWords = (data.words || []).map((item) => ({
        front: item.w,
        ipa: item.p || '',
        pos: item.pos || '',
        level: data.level || 'B2',
        back: item.m || '',
        definitionEn: item.en || '',
        meaningJa: item.ja || '',
        wordFamily: item.wf || '',
        synonym: '',
        collocations: '',
        example: item.ex || '',
        exampleMeaning: item.exm || '',
        nuance: data.source ? `Nguồn: ${data.source}` : ''
    }));

    const result = { ...data, words: normalizedWords };
    packCache.set(packId, result);
    return result;
};
