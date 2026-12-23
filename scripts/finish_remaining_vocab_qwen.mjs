#!/usr/bin/env node
/**
 * Final Polish Pass for QuizKi English Corpus:
 * Scrubs the final ~395 uncached words + any remaining fragment examples ("...", no verb)
 * using qwen/qwen3.8-27b (reasoning_effort: 'none'), then syncs all 10 JSON files cleanly.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data', 'english');
const CACHE_DIR = path.join(
    'C:', 'Users', 'NTRUNG', '.gemini', 'antigravity', 'brain',
    'bec9832a-2687-4d3d-8fb1-80b663a60706', 'scratch', 'open_en_cache'
);
const MASTER_CACHE_PATH = path.join(CACHE_DIR, 'master_scrubbed_en.json');

const envRaw = fs.readFileSync('.env', 'utf8');
const GROQ_KEY = envRaw.match(/^VITE_GROQ_API_KEY=(.*)$/m)[1].trim().replace(/^["']|["']$/g, '');
const MODEL = 'qwen/qwen3.8-27b';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const extractJson = (raw) => {
    if (!raw) return null;
    let s = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try { return JSON.parse(s); } catch {}
    const a = s.indexOf('{');
    const b = s.lastIndexOf('}');
    if (a !== -1 && b > a) {
        try { return JSON.parse(s.slice(a, b + 1)); } catch {}
    }
    return null;
};

const callQwen = async (prompt, attempt = 1) => {
    try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
            body: JSON.stringify({
                model: MODEL,
                temperature: 0.15,
                max_completion_tokens: 4000,
                reasoning_effort: 'none',
                response_format: { type: 'json_object' },
                messages: [
                    { role: 'system', content: 'You are an Oxford & IELTS/TOEIC English-Vietnamese lexicographer. Return ONLY strict compact JSON.' },
                    { role: 'user', content: prompt }
                ]
            })
        });
        if (res.status === 429) {
            const txt = await res.text().catch(() => '');
            if (/requests per day|tokens per day|RPD|TPD/i.test(txt)) {
                console.log('Qwen daily limit reached.');
                return { exhausted: true, data: null };
            }
            const waitMs = (Number(res.headers.get('retry-after')) || 6) * 1000 + 1000;
            if (attempt <= 5) {
                console.log(`  [429] wait ${Math.round(waitMs / 1000)}s...`);
                await sleep(waitMs);
                return callQwen(prompt, attempt + 1);
            }
            return { exhausted: false, data: null };
        }
        if (!res.ok) {
            if (attempt <= 3) { await sleep(2000 * attempt); return callQwen(prompt, attempt + 1); }
            return { exhausted: false, data: null };
        }
        const j = await res.json();
        return { exhausted: false, data: extractJson(j?.choices?.[0]?.message?.content || '') };
    } catch {
        if (attempt <= 3) { await sleep(2500); return callQwen(prompt, attempt + 1); }
        return { exhausted: false, data: null };
    }
};

const isBadEx = (ex = '', exm = '') => {
    const s = String(ex || '').trim();
    const v = String(exm || '').trim();
    if (s.length < 20 || v.length < 8) return true;
    if (/\.\.\.|\(by\)|^The [a-z]+ of (an?|the) [a-z]+\.$|^Through \(by\)/i.test(s)) return true;
    return false;
};

const syncAll = (masterMap, curatedMap) => {
    const packIds = ['ngsl', 'tsl', 'bsl', 'nawl'];
    const uniqueBest = new Map();

    // Remove clearly mismatched WordNet homograph synonyms
    const BAD_SYNS = { school: 'shoal', die: 'break', edit: 'delete', find: 'get, receive, obtain' };

    for (const id of packIds) {
        const filePath = path.join(DATA_DIR, `${id}.json`);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        for (const item of data.words || []) {
            const w = item.w.toLowerCase();
            const cur = curatedMap.get(w);
            const sc = masterMap.get(w);
            if (!cur && sc) {
                if (sc.pos) item.pos = sc.pos;
                if (sc.m) item.m = sc.m;
                if (sc.en) item.en = sc.en;
                if (sc.col !== undefined) item.col = sc.col;
                if (sc.ex && sc.exm) { item.ex = sc.ex; item.exm = sc.exm; }
            }
            if (BAD_SYNS[w] && item.syn === BAD_SYNS[w]) delete item.syn;
            // Ensure clean Vietnamese capitalization/punctuation on exm
            if (item.exm && /^[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(item.exm)) {
                item.exm = item.exm.charAt(0).toUpperCase() + item.exm.slice(1);
            }
            if (item.exm && !/[.?!]$/.test(item.exm)) item.exm += '.';
            if (item.exm) item.exm = item.exm.replace(/\s+,/g, ',');
            if (!uniqueBest.has(w)) uniqueBest.set(w, item);
        }
        data.enrichedAt = new Date().toISOString();
        fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
    }

    const cefrBuckets = { A1: [], A2: [], B1: [], B2: [], C1: [], C2: [] };
    for (const item of uniqueBest.values()) {
        cefrBuckets[cefrBuckets[item.cefr] ? item.cefr : 'B2'].push(item);
    }
    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
        const filePath = path.join(DATA_DIR, `cefr_${lvl.toLowerCase()}.json`);
        const d = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        d.words = cefrBuckets[lvl];
        d.total = cefrBuckets[lvl].length;
        d.cleanedAt = new Date().toISOString();
        fs.writeFileSync(filePath, JSON.stringify(d), 'utf8');
    }
};

async function main() {
    const themed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'themed_decks.json'), 'utf8'));
    const curatedMap = new Map();
    for (const deck of themed.decks || []) {
        for (const w of deck.words || []) {
            if (w?.front) curatedMap.set(w.front.trim().toLowerCase(), w);
        }
    }

    const masterMap = new Map(Object.entries(JSON.parse(fs.readFileSync(MASTER_CACHE_PATH, 'utf8'))));
    const allWords = [];
    for (const lvl of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
        const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `cefr_${lvl}.json`), 'utf8'));
        for (const item of d.words || []) allWords.push(item);
    }

    // Target ONLY words not yet in curatedMap/masterMap OR missing/broken example
    const needFull = [];
    const needMeaningOnly = [];
    for (const item of allWords) {
        const w = item.w.toLowerCase();
        if (curatedMap.has(w)) continue;
        const badEx = isBadEx(item.ex, item.exm);
        if (!masterMap.has(w) || badEx) {
            if (badEx) needFull.push(item);
            else needMeaningOnly.push(item);
        }
    }

    console.log(`Final Qwen polish: needFull=${needFull.length}, needMeaningOnly=${needMeaningOnly.length}`);

    const run = async (list, batchSize, withEx, tag) => {
        for (let i = 0; i < list.length; i += batchSize) {
            const chunk = list.slice(i, i + batchSize);
            const lines = chunk.map(x => `${x.w}|${x.pos}|${x.cefr}`).join('\n');
            const prompt = withEx
                ? `Clean modern English-Vietnamese learner flashcards for these ${chunk.length} words (word|pos|cefr):
${lines}
Return STRICT JSON:
{"items":[{"w":"exact word","pos":"n|v|adj|adv|prep|conj","m":"crisp modern Vietnamese meaning (2-7 words)","en":"short simple English definition (4-10 words)","col":"1-2 natural collocations or empty string","ex":"1 complete natural English sentence (7-13 words) containing the word","exm":"natural Vietnamese translation of ex"}]}`
                : `Clean modern English-Vietnamese meanings & collocations for these ${chunk.length} words (word|pos|cefr):
${lines}
Return STRICT JSON:
{"items":[{"w":"exact word","pos":"n|v|adj|adv|prep|conj","m":"crisp modern Vietnamese meaning (2-7 words, NO archaic senses)","en":"short simple English definition (4-10 words)","col":"1-2 natural collocations or empty string"}]}`;

            const { exhausted, data } = await callQwen(prompt);
            if (exhausted) break;
            const hitMap = new Map((data?.items || []).map(it => [String(it?.w || '').trim().toLowerCase(), it]));
            let ok = 0;
            for (const orig of chunk) {
                const k = orig.w.toLowerCase();
                const hit = hitMap.get(k);
                if (!hit || !hit.m) continue;
                masterMap.set(k, {
                    pos: String(hit.pos || orig.pos || 'n').trim().toLowerCase(),
                    m: String(hit.m).trim(),
                    en: String(hit.en || orig.en || '').trim(),
                    col: String(hit.col || '').trim(),
                    ex: withEx ? String(hit.ex || orig.ex || '').trim() : (orig.ex || ''),
                    exm: withEx ? String(hit.exm || orig.exm || '').trim() : (orig.exm || '')
                });
                ok++;
            }
            fs.writeFileSync(MASTER_CACHE_PATH, JSON.stringify(Object.fromEntries(masterMap)), 'utf8');
            console.log(`[${tag}] ${Math.min(i + batchSize, list.length)}/${list.length} (+${ok}/${chunk.length})`);
            await sleep(7000);
        }
    };

    await run(needFull, 24, true, 'FinalFull');
    await run(needMeaningOnly, 42, false, 'FinalMeaning');

    syncAll(masterMap, curatedMap);
    console.log('FINAL_QWEN_POLISH_DONE! masterCached=', masterMap.size);
}

main().catch(err => { console.error(err); process.exit(1); });
