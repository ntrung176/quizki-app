#!/usr/bin/env node
/**
 * QuizKi Open English Vocabulary Data Pipeline (TOEIC & IELTS)
 * -------------------------------------------------------------------------
 * Ingests open-license (CC BY-SA 4.0) wordlists:
 *   - NGSL (New General Service List)
 *   - TSL  (TOEIC Service List)
 *   - BSL  (Business Service List)
 *   - NAWL (New Academic Word List)
 * and optionally enriches each lemma with IPA (UK/US), POS, definitions,
 * and audio URLs from a Kaikki.org Wiktionary English JSONL dump.
 *
 * Output: Clean QuizKi JSON array ready to paste into JsonImportModal
 *         or seed into Firestore (`shared_books_en`).
 *
 * Usage:
 *   node scripts/import_open_english_vocab.mjs \
 *     --wordlist ./raw/TSL_1.2.csv \
 *     --track toeic \
 *     --level "TOEIC 700" \
 *     --kaikki ./raw/kaikki.org-dictionary-English.jsonl \
 *     --limit 200 \
 *     --out ./output/toeic_tsl_200.json
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
    const idx = args.indexOf(flag);
    if (idx === -1 || idx + 1 >= args.length) return fallback;
    return args[idx + 1];
};

if (args.includes('--help') || args.includes('-h') || args.length === 0) {
    console.log(`
QuizKi Open English Vocabulary Importer (NGSL / TSL / BSL / NAWL + Kaikki.org)

Options:
  --wordlist <path>   Path to CSV/TXT wordlist (first column = English lemma) [required]
  --kaikki <path>     Optional path to Kaikki.org English JSONL dump for IPA & definitions
  --track <name>      Exam track tag: toeic | ielts | general (default: toeic)
  --level <label>     Level badge, e.g. "TOEIC 700" or "IELTS 7.5" (default: B2)
  --limit <number>    Max words to export (default: 100)
  --out <path>        Output JSON file path (default: ./english_deck.json)

Recommended Free Open Sources (CC BY-SA 4.0):
  1. NGSL / TSL / BSL / NAWL CSVs: https://www.newgeneralservicelist.com/
  2. Kaikki.org Wiktionary JSONL:  https://kaikki.org/dictionary/English/
`);
    process.exit(0);
}

const wordlistPath = getArg('--wordlist');
const kaikkiPath = getArg('--kaikki');
const track = getArg('--track', 'toeic');
const level = getArg('--level', track === 'ielts' ? 'IELTS 7.0' : 'TOEIC 700');
const limit = Math.max(1, Number(getArg('--limit', '100')) || 100);
const outPath = getArg('--out', `./english_${track}_${limit}.json`);

if (!wordlistPath || !fs.existsSync(wordlistPath)) {
    console.error(`Error: Wordlist file not found: ${wordlistPath}`);
    process.exit(1);
}

const normalizePos = (rawPos = '') => {
    const p = String(rawPos).toLowerCase().trim();
    if (p === 'adj' || p === 'adjective') return 'adjective';
    if (p === 'adv' || p === 'adverb') return 'adverb';
    if (p === 'verb' || p === 'v') return 'verb';
    if (p === 'noun' || p === 'n') return 'noun';
    if (p === 'prep' || p === 'preposition') return 'preposition';
    if (p === 'conj' || p === 'conjunction') return 'conjunction';
    return 'other';
};

const parseWordlist = (filePath, maxCount) => {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const lines = raw.split(/\r?\n/).map(l => l.replace(/^\uFEFF/, '').trim()).filter(Boolean);
    const words = [];
    const seen = new Set();

    for (const line of lines) {
        const firstCol = line.split(/[,\t;]/)[0].replace(/^["']|["']$/g, '').trim().toLowerCase();
        if (!firstCol || firstCol === 'lemma' || firstCol === 'word' || firstCol === 'headword') continue;
        if (!/^[a-z][a-z\s'-]{1,35}$/i.test(firstCol)) continue;
        if (seen.has(firstCol)) continue;
        seen.add(firstCol);
        words.push(firstCol);
        if (words.length >= maxCount) break;
    }
    return words;
};

const loadKaikkiMetadata = async (jsonlPath, targetSet) => {
    const map = new Map();
    if (!jsonlPath || !fs.existsSync(jsonlPath)) return map;

    const rl = readline.createInterface({
        input: fs.createReadStream(jsonlPath, { encoding: 'utf8' }),
        crlfDelay: Infinity
    });

    for await (const rawLine of rl) {
        const line = rawLine.replace(/^\uFEFF/, '').trim();
        if (!line) continue;
        try {
            const entry = JSON.parse(line);
            const word = String(entry.word || '').toLowerCase().trim();
            if (!targetSet.has(word)) continue;

            const existing = map.get(word) || { ipa: '', pos: '', meaning: '', example: '', synonyms: new Set(), forms: new Set() };
            if (!existing.pos && entry.pos) existing.pos = normalizePos(entry.pos);

            if (!existing.ipa && Array.isArray(entry.sounds)) {
                const ipaSound = entry.sounds.find(s => s.ipa && (!s.tags || s.tags.some(t => /US|UK|GA|RP/i.test(t))))
                    || entry.sounds.find(s => s.ipa);
                if (ipaSound?.ipa) existing.ipa = ipaSound.ipa;
            }

            if (Array.isArray(entry.senses)) {
                for (const sense of entry.senses) {
                    if (!existing.meaning && Array.isArray(sense.glosses) && sense.glosses[0]) {
                        existing.meaning = String(sense.glosses[0]).trim();
                    }
                    if (!existing.example && Array.isArray(sense.examples) && sense.examples[0]?.text) {
                        existing.example = String(sense.examples[0].text).trim();
                    }
                    if (Array.isArray(sense.synonyms)) {
                        sense.synonyms.slice(0, 3).forEach(s => {
                            if (s?.word) existing.synonyms.add(s.word);
                        });
                    }
                }
            }

            if (Array.isArray(entry.derived)) {
                entry.derived.slice(0, 4).forEach(d => {
                    if (d?.word && /^[a-z]+$/i.test(d.word)) existing.forms.add(d.word);
                });
            }

            map.set(word, existing);
        } catch {
            // Skip malformed JSONL lines
        }
    }

    return map;
};

const run = async () => {
    const words = parseWordlist(wordlistPath, limit);
    const targetSet = new Set(words);
    console.log(`Loaded ${words.length} unique lemmas from ${wordlistPath}`);

    const kaikkiMap = await loadKaikkiMetadata(kaikkiPath, targetSet);
    if (kaikkiPath) {
        console.log(`Matched ${kaikkiMap.size}/${words.length} entries from Kaikki Wiktionary JSONL`);
    }

    const cards = words.map((word) => {
        const meta = kaikkiMap.get(word);
        return {
            word,
            ipa: meta?.ipa || '',
            meaning: meta?.meaning || '',
            pos: meta?.pos || 'other',
            level,
            wordFamily: meta?.forms?.size ? Array.from(meta.forms).slice(0, 4).join(' • ') : '',
            synonym: meta?.synonyms?.size ? Array.from(meta.synonyms).slice(0, 3).join(', ') : '',
            example: meta?.example || '',
            exampleMeaning: '',
            nuance: `Source: Open ${track.toUpperCase()} Corpus`,
            targetLanguage: 'en'
        };
    });

    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(cards, null, 2), 'utf8');
    console.log(`Wrote ${cards.length} QuizKi English cards to ${outPath}`);
};

run().catch((err) => {
    console.error('Import pipeline failed:', err);
    process.exit(1);
});
