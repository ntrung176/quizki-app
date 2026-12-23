/**
 * 0ms Local English Dictionary Lookup & Lemmatizer
 * Backed by QuizKi's clean 5,403-word CEFR A1-C2 corpus + 24 curated themed decks.
 * Warms lazily once on first word tap, then resolves inflected forms in <1ms with 0 AI cost.
 */

import { loadEnglishThemedDecks, loadEnglishCorpusPack } from './englishCorpusService';

let dictMap = null;
let loadPromise = null;

// High-frequency irregular verb/noun/adjective inflections -> base lemma
const IRREGULAR_LEMMAS = {
    am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
    became: 'become', began: 'begin', begun: 'begin', bent: 'bend', bit: 'bite', bitten: 'bite',
    blew: 'blow', blown: 'blow', broke: 'break', broken: 'break', brought: 'bring', built: 'build',
    burnt: 'burn', bought: 'buy', caught: 'catch', chose: 'choose', chosen: 'choose', came: 'come',
    dealt: 'deal', did: 'do', done: 'do', drew: 'draw', drawn: 'draw', drank: 'drink', drunk: 'drink',
    drove: 'drive', driven: 'drive', ate: 'eat', eaten: 'eat', fell: 'fall', fallen: 'fall',
    fed: 'feed', felt: 'feel', fought: 'fight', found: 'find', flew: 'fly', flown: 'fly',
    forgot: 'forget', forgotten: 'forget', forgave: 'forgive', forgiven: 'forgive', froze: 'freeze', frozen: 'freeze',
    got: 'get', gotten: 'get', gave: 'give', given: 'give', went: 'go', gone: 'go',
    grew: 'grow', grown: 'grow', had: 'have', has: 'have', heard: 'hear', hid: 'hide', hidden: 'hide',
    held: 'hold', kept: 'keep', knew: 'know', known: 'know', laid: 'lay', led: 'lead',
    left: 'leave', lent: 'lend', lit: 'light', lost: 'lose', made: 'make', meant: 'mean',
    met: 'meet', paid: 'pay', ran: 'run', said: 'say', saw: 'see', seen: 'see',
    sought: 'seek', sold: 'sell', sent: 'send', shook: 'shake', shaken: 'shake', shone: 'shine',
    shot: 'shoot', shown: 'show', shrank: 'shrink', shrunk: 'shrink', sang: 'sing', sung: 'sing',
    sank: 'sink', sunk: 'sink', sat: 'sit', slept: 'sleep', slid: 'slide', spoke: 'speak', spoken: 'speak',
    spent: 'spend', stood: 'stand', stole: 'steal', stolen: 'steal', stuck: 'stick', struck: 'strike',
    swore: 'swear', sworn: 'swear', swam: 'swim', swum: 'swim', took: 'take', taken: 'take',
    taught: 'teach', tore: 'tear', torn: 'tear', told: 'tell', thought: 'think', threw: 'throw', thrown: 'throw',
    understood: 'understand', woke: 'wake', woken: 'wake', wore: 'wear', worn: 'wear',
    won: 'win', withdrew: 'withdraw', withdrawn: 'withdraw', wrote: 'write', written: 'write',
    better: 'good', best: 'good', worse: 'bad', worst: 'bad',
    children: 'child', men: 'man', women: 'woman', feet: 'foot', teeth: 'tooth', mice: 'mouse', people: 'person'
};

export const ensureEnglishLookupIndex = async () => {
    if (dictMap) return dictMap;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
        const [themed, a1, a2, b1, b2, c1, c2] = await Promise.all([
            loadEnglishThemedDecks().catch(() => null),
            loadEnglishCorpusPack('cefr_a1').catch(() => null),
            loadEnglishCorpusPack('cefr_a2').catch(() => null),
            loadEnglishCorpusPack('cefr_b1').catch(() => null),
            loadEnglishCorpusPack('cefr_b2').catch(() => null),
            loadEnglishCorpusPack('cefr_c1').catch(() => null),
            loadEnglishCorpusPack('cefr_c2').catch(() => null)
        ]);

        const map = new Map();
        // Priority 1: Curated themed decks
        for (const deck of themed?.decks || []) {
            for (const w of deck.words || []) {
                const k = String(w?.front || '').trim().toLowerCase();
                if (!k || map.has(k)) continue;
                map.set(k, {
                    front: w.front,
                    ipa: w.ipa || '',
                    ipaUk: w.ipaUk || '',
                    pos: w.pos || '',
                    cefr: w.cefr || '',
                    level: w.cefr || w.level || deck.level || 'B2',
                    back: w.back || '',
                    definitionEn: w.definitionEn || '',
                    meaningJa: w.meaningJa || '',
                    wordFamily: w.wordFamily || '',
                    synonym: w.synonym || '',
                    collocations: w.collocations || '',
                    example: w.example || '',
                    exampleMeaning: w.exampleMeaning || ''
                });
            }
        }
        // Priority 2: Complete 5,403-word CEFR A1-C2 corpus
        for (const pack of [a1, a2, b1, b2, c1, c2]) {
            for (const w of pack?.words || []) {
                const k = String(w?.front || '').trim().toLowerCase();
                if (!k || map.has(k)) continue;
                map.set(k, w);
            }
        }
        dictMap = map;
        return dictMap;
    })();

    return loadPromise;
};

const getCandidateLemmas = (raw = '') => {
    const clean = String(raw || '').trim().toLowerCase().replace(/^[^a-z]+|[^a-z'-]+$/g, '');
    if (!clean) return [];
    const list = [clean];
    const noPoss = clean.replace(/'s$/, '');
    if (noPoss !== clean) list.push(noPoss);

    if (IRREGULAR_LEMMAS[noPoss]) list.push(IRREGULAR_LEMMAS[noPoss]);

    // Morphological fallback candidates
    if (noPoss.endsWith('ies') && noPoss.length > 4) list.push(noPoss.slice(0, -3) + 'y');
    if (noPoss.endsWith('ves') && noPoss.length > 4) list.push(noPoss.slice(0, -3) + 'f', noPoss.slice(0, -3) + 'fe');
    if (noPoss.endsWith('es') && noPoss.length > 3) list.push(noPoss.slice(0, -2), noPoss.slice(0, -1));
    if (noPoss.endsWith('s') && noPoss.length > 3 && !noPoss.endsWith('ss')) list.push(noPoss.slice(0, -1));

    if (noPoss.endsWith('ied') && noPoss.length > 4) list.push(noPoss.slice(0, -3) + 'y');
    if (noPoss.endsWith('ed') && noPoss.length > 4) {
        const stem = noPoss.slice(0, -2);
        list.push(stem, noPoss.slice(0, -1));
        if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
            list.push(stem.slice(0, -1));
        }
    }

    if (noPoss.endsWith('ing') && noPoss.length > 5) {
        const stem = noPoss.slice(0, -3);
        list.push(stem, stem + 'e');
        if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
            list.push(stem.slice(0, -1));
        }
        if (noPoss.endsWith('ying')) list.push(noPoss.slice(0, -4) + 'ie');
    }

    if (noPoss.endsWith('ier') && noPoss.length > 4) list.push(noPoss.slice(0, -3) + 'y');
    if (noPoss.endsWith('iest') && noPoss.length > 5) list.push(noPoss.slice(0, -4) + 'y');
    if (noPoss.endsWith('er') && noPoss.length > 4) list.push(noPoss.slice(0, -2), noPoss.slice(0, -1));
    if (noPoss.endsWith('est') && noPoss.length > 5) list.push(noPoss.slice(0, -3), noPoss.slice(0, -2));

    return [...new Set(list)];
};

export const lookupEnglishWord = async (rawToken) => {
    const cleanDisplay = String(rawToken || '').trim().replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, '');
    if (!cleanDisplay || cleanDisplay.length < 2) return null;
    const index = await ensureEnglishLookupIndex();
    const candidates = getCandidateLemmas(cleanDisplay);
    for (const cand of candidates) {
        const hit = index.get(cand);
        if (hit) {
            return {
                matched: true,
                tapped: cleanDisplay,
                entry: hit
            };
        }
    }
    return {
        matched: false,
        tapped: cleanDisplay,
        entry: null
    };
};
