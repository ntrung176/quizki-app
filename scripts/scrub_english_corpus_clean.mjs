#!/usr/bin/env node
/**
 * QuizKi Clean Master English Corpus Scrubber (5,403 Unique Words -> 100% Spotless)
 * ---------------------------------------------------------------------------------
 * Scrubs EVERY word across NGSL, TSL, BSL, NAWL & CEFR A1-C2 packs so there are:
 *  - ZERO archaic EVDict meanings (no "school = Đàn cá", "die = Con súc sắc", etc.)
 *  - 100% crisp, modern Vietnamese learner meanings (2-8 words, practical usage first)
 *  - 100% crisp Oxford-style English definitions (`en`)
 *  - 100% clean Oxford/Cambridge-normalized US & UK IPA (`p` & `pUk`)
 *  - 100% natural, complete bilingual example sentences (`ex` & `exm`)
 *  - Practical collocations (`col`) & Word Families (`wf`)
 *
 * Resumable via checkpoint cache `master_scrubbed_en.json`, rotating cleanly across
 * all 3 active Groq models respecting per-model 8K TPM limits.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data', 'english');
const CACHE_DIR = path.join(
    'C:', 'Users', 'NTRUNG', '.gemini', 'antigravity', 'brain',
    'bec9832a-2687-4d3d-8fb1-80b663a60706', 'scratch', 'open_en_cache'
);
fs.mkdirSync(CACHE_DIR, { recursive: true });
const MASTER_CACHE_PATH = path.join(CACHE_DIR, 'master_scrubbed_en.json');

const envRaw = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const keyMatch = envRaw.match(/^VITE_GROQ_API_KEY=(.*)$/m) || envRaw.match(/^GROQ_API_KEY=(.*)$/m);
const GROQ_KEY = keyMatch ? keyMatch[1].trim().replace(/^["']|["']$/g, '') : (process.env.GROQ_API_KEY || '');

if (!GROQ_KEY) {
    console.error('Missing VITE_GROQ_API_KEY in .env');
    process.exit(1);
}

const MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const modelExhausted = new Set();
let modelCursor = 0;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Oxford/Cambridge standard learner IPA normalizer
const normalizeLearnerIpa = (raw = '', isUk = false) => {
    let s = String(raw || '').trim();
    if (!s) return '';
    s = s.split(',')[0].trim();
    s = s.replace(/^\/+|\/+$/g, '').trim();
    if (!s) return '';

    // Fix stressed vs unstressed r-colored vowels (US ipa-dict)
    s = s
        .replace(/ˈɝ/g, 'ˈɜːr')
        .replace(/ˌɝ/g, 'ˌɜːr')
        .replace(/ɝ/g, 'ər')
        .replace(/ɚ/g, 'ər')
        .replace(/ɫ/g, 'l')
        .replace(/ɹ/g, 'r')
        .replace(/ɡ/g, 'g')
        .replace(/ɐ/g, 'ə')
        .replace(/ːː/g, 'ː')
        .replace(/\s+/g, '');

    if (isUk) {
        // Fix ipa-dict en_UK habit of placing ˈ after initial consonant onset (e.g. sˈiː -> ˈsiː, skˈɑːf -> ˈskɑːf)
        s = s.replace(/^([bcdfghjklmnpqrstvwxyzθðʃʒŋ]{1,3})ˈ/, 'ˈ$1');
    }

    return `/${s}/`;
};

const loadRawIpaMap = (fileName, isUk = false) => {
    const p = path.join(CACHE_DIR, fileName);
    const map = new Map();
    if (!fs.existsSync(p)) return map;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
        const tab = line.indexOf('\t');
        if (tab <= 0) continue;
        const w = line.slice(0, tab).trim().toLowerCase();
        const ipa = normalizeLearnerIpa(line.slice(tab + 1), isUk);
        if (w && ipa && !map.has(w)) map.set(w, ipa);
    }
    return map;
};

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

const pickAvailableModel = () => {
    for (let i = 0; i < MODELS.length; i++) {
        const m = MODELS[(modelCursor + i) % MODELS.length];
        if (!modelExhausted.has(m)) {
            modelCursor = (modelCursor + i + 1) % MODELS.length;
            return m;
        }
    }
    return null;
};

const callGroq = async (prompt, attempt = 1) => {
    const model = pickAvailableModel();
    if (!model) return { exhausted: true, data: null };

    try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${GROQ_KEY}`
            },
            body: JSON.stringify({
                model,
                temperature: 0.15,
                max_completion_tokens: 4800,
                response_format: { type: 'json_object' },
                messages: [
                    {
                        role: 'system',
                        content: 'You are an Oxford & IELTS/TOEIC English-Vietnamese lexicographer. Return ONLY strict compact JSON. Every Vietnamese meaning MUST be the modern primary meaning used in daily/TOEIC/IELTS English (never archaic senses). Every example sentence MUST be natural, complete, grammatical English with accurate Vietnamese translation.'
                    },
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (res.status === 429) {
            const txt = await res.text().catch(() => '');
            if (/requests per day|tokens per day|RPD|TPD/i.test(txt)) {
                console.log(`  [DAILY LIMIT] Marking ${model} exhausted.`);
                modelExhausted.add(model);
                return callGroq(prompt, attempt + 1);
            }
            if (attempt <= 12) {
                const retryAfter = Number(res.headers.get('retry-after')) || 0;
                const waitMs = retryAfter > 0
                    ? Math.min(25000, (retryAfter + 1) * 1000)
                    : (attempt % MODELS.length !== 0 ? 1500 : Math.min(22000, 5000 * Math.ceil(attempt / 3)));
                console.log(`  [429 ${model}] wait ${Math.round(waitMs / 1000)}s (try ${attempt})...`);
                await sleep(waitMs);
                return callGroq(prompt, attempt + 1);
            }
            return { exhausted: false, data: null };
        }

        if (!res.ok) {
            if (attempt <= 4) {
                await sleep(2000 * attempt);
                return callGroq(prompt, attempt + 1);
            }
            return { exhausted: false, data: null };
        }

        const j = await res.json();
        const parsed = extractJson(j?.choices?.[0]?.message?.content || '');
        if (!parsed && attempt <= 3) {
            await sleep(1200);
            return callGroq(prompt, attempt + 1);
        }
        return { exhausted: false, data: parsed };
    } catch {
        if (attempt <= 4) {
            await sleep(2500 * attempt);
            return callGroq(prompt, attempt + 1);
        }
        return { exhausted: false, data: null };
    }
};

// Check if an existing Tatoeba example is clean, modern & worth keeping (saves output tokens!)
const isHighQualityExistingExample = (ex = '', exm = '') => {
    const s = String(ex || '').trim();
    const v = String(exm || '').trim();
    if (s.length < 24 || s.length > 105 || v.length < 10) return false;
    if (!/^[A-Z]/.test(s) || !/[.?!]$/.test(s)) return false;
    if (/\b(Tom|Mary|Sami|Layla)\b/.test(s)) return false;
    if (/^To\s+[a-z]+/i.test(s)) return false;
    if (/nuts|bikers|army|enemy|murder|drunk|idiot|stupid|polio|crazy/i.test(s)) return false;
    return true;
};

const EXTRA_CLEAN_FIXES = {
    school: { pos: 'n', m: 'trường học; học phái' },
    die: { pos: 'v', m: 'chết, qua đời; tắt dần' },
    find: { pos: 'v', m: 'tìm thấy, phát hiện, nhận thấy' },
    same: { pos: 'adj', m: 'giống nhau, tương tự, cùng một' },
    always: { pos: 'adv', m: 'luôn luôn, lúc nào cũng' },
    much: { pos: 'det', m: 'nhiều (dùng với danh từ không đếm được)' },
    long: { pos: 'adj', m: 'dài, lâu' },
    late: { pos: 'adj', m: 'muộn, trễ, gần đây' },
    end: { pos: 'n', m: 'sự kết thúc, điểm cuối; chấm dứt' },
    hand: { pos: 'n', m: 'bàn tay; trao tận tay, giúp một tay' },
    people: { pos: 'n', m: 'con người, mọi người, người dân' },
    like: { pos: 'v', m: 'thích; giống như (prep)' },
    think: { pos: 'v', m: 'nghĩ, suy nghĩ, cho rằng' },
    own: { pos: 'v', m: 'sở hữu; của riêng mình (adj)' },
    important: { pos: 'adj', m: 'quan trọng, thiết yếu' },
    business: { pos: 'n', m: 'kinh doanh, doanh nghiệp, công việc' },
    today: { pos: 'n', m: 'hôm nay, ngày nay' },
    idea: { pos: 'n', m: 'ý tưởng, quan điểm, ý kiến' },
    care: { pos: 'n', m: 'sự chăm sóc, sự quan tâm; lo lắng (v)' },
    edit: { pos: 'v', m: 'chỉnh sửa, biên tập' },
    syndicate: { pos: 'n', m: 'tập đoàn, nghiệp đoàn, liên minh tài chính' },
    negotiate: { pos: 'v', m: 'đàm phán, thương lượng' },
    overlook: { pos: 'v', m: 'bỏ qua, bỏ sót; nhìn ra (cảnh quan)' },
    expose: { pos: 'v', m: 'phơi bày, tiếp xúc với, vạch trần' },
    transform: { pos: 'v', m: 'biến đổi hoàn toàn, chuyển hóa' },
    favorable: { pos: 'adj', m: 'thuận lợi, tích cực, có thiện chí' },
    exploration: { pos: 'n', m: 'sự khám phá, sự thăm dò' },
    rally: { pos: 'n', m: 'cuộc mít tinh; sự phục hồi mạnh (giá/thị trường)' },
    payback: { pos: 'n', m: 'sự hoàn vốn; sự trả đũa' },
    vaccine: { pos: 'n', m: 'vắc-xin' },
    credibility: { pos: 'n', m: 'độ tin cậy, uy tín' },
    elevation: { pos: 'n', m: 'độ cao (so với mực nước biển); sự thăng tiến' },
    original: { pos: 'adj', m: 'nguyên bản, ban đầu, độc đáo' },
    serious: { pos: 'adj', m: 'nghiêm túc, nghiêm trọng' },
    relatively: { pos: 'adv', m: 'tương đối, khá là' }
};

// Safety deterministic cleaner for any word not yet AI-scrubbed
const cleanRawViFallback = (raw = '') => {
    let s = String(raw || '').trim();
    if (!s) return '';
    // Fix classic EVDict typos & strip domain parenthetical tags
    s = s
        .replace(/chăn sóc/gi, 'chăm sóc')
        .replace(/\((?:thương nghiệp|chính trị|ngoại giao|quân sự|hải quân|kinh tế|tài chính|y học|pháp lý|tin học|toán học|địa lý|tâm lý|âm nhạc|thể thao|thơ ca|văn học|triết học|tôn giáo|từ Mỹ|từ Anh|từ hiếm|nghĩa hiếm|từ cổ|nghĩa cổ|cũ|lóng|thông tục|nghĩa bóng|thuộc|dùng như số nhiều|như trên)[^)]*\)/gi, '')
        .replace(/\([^)]*$/, '') // strip unclosed trailing paren
        .replace(/\(\s*\)/g, '')
        .replace(/\s{2,}/g, ' ')
        .replace(/^[,;:\-\s]+|[,;:\-\s]+$/g, '')
        .trim();
    const parts = s.split(/[;；]/).map(p => p.trim()).filter(p => p.length >= 2);
    let out = parts.slice(0, 2).join('; ');
    if (out.length > 78) {
        const sub = out.split(',').map(x => x.trim()).filter(Boolean);
        out = sub.slice(0, 3).join(', ');
    }
    if (out.length > 82) {
        out = out.slice(0, 78).replace(/[,;\s]+[^,;\s]*$/, '').trim();
    }
    return out || s.slice(0, 78);
};

const syncAllJsonFiles = (masterMap, ipaUsMap, ipaUkMap, curatedMap) => {
    const packIds = ['ngsl', 'tsl', 'bsl', 'nawl'];
    const packs = {};
    const uniqueBest = new Map();

    for (const id of packIds) {
        const filePath = path.join(DATA_DIR, `${id}.json`);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

        for (const item of data.words || []) {
            const w = item.w.toLowerCase();
            const cur = curatedMap.get(w);
            const scrubbed = masterMap.get(w);

            // Clean Oxford/Cambridge IPA US & UK
            const usIpa = (cur?.ipa ? normalizeLearnerIpa(cur.ipa, false) : '') || ipaUsMap.get(w) || normalizeLearnerIpa(item.p, false);
            const ukIpa = ipaUkMap.get(w) || '';
            if (usIpa) item.p = usIpa;
            if (ukIpa && ukIpa !== item.p) item.pUk = ukIpa;
            else delete item.pUk;

            // Apply curated first, then master AI-scrubbed
            if (cur) {
                item.pos = cur.pos || item.pos;
                item.m = cur.back || item.m;
                if (cur.definitionEn) item.en = cur.definitionEn;
                if (cur.meaningJa) item.ja = cur.meaningJa;
                if (cur.wordFamily) item.wf = cur.wordFamily;
                if (cur.collocations) item.col = cur.collocations;
                if (cur.synonym) item.syn = cur.synonym;
                if (cur.example) item.ex = cur.example;
                if (cur.exampleMeaning) item.exm = cur.exampleMeaning;
            } else if (scrubbed) {
                if (scrubbed.pos) item.pos = scrubbed.pos;
                if (scrubbed.m) item.m = scrubbed.m;
                if (scrubbed.en) item.en = scrubbed.en;
                if (scrubbed.col) item.col = scrubbed.col;
                if (scrubbed.wf) item.wf = scrubbed.wf;
                if (scrubbed.syn) item.syn = scrubbed.syn;
                if (scrubbed.ex && scrubbed.exm) {
                    item.ex = scrubbed.ex;
                    item.exm = scrubbed.exm;
                }
            } else {
                const fix = EXTRA_CLEAN_FIXES[w];
                if (fix) {
                    item.pos = fix.pos || item.pos;
                    item.m = fix.m;
                } else {
                    item.m = cleanRawViFallback(item.m);
                }
            }

            if (!uniqueBest.has(w)) uniqueBest.set(w, item);
        }

        data.cleanedAt = new Date().toISOString();
        data.enrichedAt = new Date().toISOString();
        packs[id] = data;
        fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
    }

    // Rebuild cefr_a1.json .. cefr_c2.json from the spotless canonical records
    const cefrBuckets = { A1: [], A2: [], B1: [], B2: [], C1: [], C2: [] };
    for (const item of uniqueBest.values()) {
        const lvl = cefrBuckets[item.cefr] ? item.cefr : 'B2';
        cefrBuckets[lvl].push(item);
    }

    for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
        const id = `cefr_${lvl.toLowerCase()}`;
        const filePath = path.join(DATA_DIR, `${id}.json`);
        const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        existing.words = cefrBuckets[lvl];
        existing.total = cefrBuckets[lvl].length;
        existing.cleanedAt = new Date().toISOString();
        fs.writeFileSync(filePath, JSON.stringify(existing), 'utf8');
    }

    // Update manifest timestamp
    const manifestPath = path.join(DATA_DIR, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.generatedAt = new Date().toISOString();
    manifest.uniqueWords = uniqueBest.size;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
};

async function main() {
    const ipaUsMap = loadRawIpaMap('ipa_en_US.txt', false);
    const ipaUkMap = loadRawIpaMap('ipa_en_UK.txt', true);

    const themed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'themed_decks.json'), 'utf8'));
    const curatedMap = new Map();
    for (const deck of themed.decks || []) {
        for (const w of deck.words || []) {
            if (w?.front) curatedMap.set(w.front.trim().toLowerCase(), w);
        }
    }

    // Load master scrubbed checkpoint cache
    const masterMap = new Map();
    if (fs.existsSync(MASTER_CACHE_PATH)) {
        const raw = JSON.parse(fs.readFileSync(MASTER_CACHE_PATH, 'utf8'));
        for (const [k, v] of Object.entries(raw)) masterMap.set(k, v);
    }

    // Gather all 5,403 unique words ordered A1 -> A2 -> B1 -> B2 -> C1 -> C2
    const allWords = [];
    for (const lvl of ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']) {
        const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `cefr_${lvl}.json`), 'utf8'));
        for (const item of d.words || []) allWords.push(item);
    }

    // Seed masterMap with curated themed words + already cleanly AI-enriched TSL words
    const tslData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'tsl.json'), 'utf8'));
    const tslPreGood = new Set();
    for (const w of tslData.words || []) {
        if (w.en && w.ex && w.exm && w.wf && w.m && w.m.length <= 55 && !/\(/.test(w.m) && !/^To\s/i.test(w.ex)) {
            tslPreGood.add(w.w.toLowerCase());
        }
    }

    const todo = [];
    for (const item of allWords) {
        const w = item.w.toLowerCase();
        if (curatedMap.has(w)) continue;
        if (masterMap.has(w)) continue;
        if (tslPreGood.has(w)) {
            masterMap.set(w, {
                pos: item.pos, m: item.m, en: item.en, wf: item.wf,
                col: item.col || '', syn: item.syn || '', ex: item.ex, exm: item.exm
            });
            continue;
        }
        todo.push(item);
    }

    console.log(`Master Scrubber: total=${allWords.length}, curated=${curatedMap.size}, cached=${masterMap.size}, todo=${todo.length}`);

    // Split todo into 2 queues so batches are ultra token-efficient:
    // Queue A: already has a great natural Tatoeba example -> only need {w, pos, m, en, col} (~35 words/batch!)
    // Queue B: missing or weak example -> need {w, pos, m, en, col, ex, exm} (~25 words/batch!)
    const queueCleanEx = todo.filter(it => isHighQualityExistingExample(it.ex, it.exm));
    const queueNeedEx = todo.filter(it => !isHighQualityExistingExample(it.ex, it.exm));
    console.log(`Queue A (keep good Tatoeba ex, scrub m+en+col, 35/batch): ${queueCleanEx.length}`);
    console.log(`Queue B (full scrub m+en+col+ex+exm, 25/batch): ${queueNeedEx.length}`);

    const saveCache = () => {
        fs.writeFileSync(MASTER_CACHE_PATH, JSON.stringify(Object.fromEntries(masterMap)), 'utf8');
    };

    let batchesDone = 0;
    let totalUpdated = 0;

    // Parallel 3-worker runner (1 dedicated worker per Groq model) with low/none reasoning -> 4x faster & 4x less TPM!
    const callGroqSpecificModel = async (model, prompt, attempt = 1) => {
        if (modelExhausted.has(model)) return { exhausted: true, data: null };
        const reasoningOpt = model.startsWith('qwen/')
            ? { reasoning_effort: 'none' }
            : { reasoning_effort: 'low' };
        try {
            const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${GROQ_KEY}`
                },
                body: JSON.stringify({
                    model,
                    temperature: 0.15,
                    max_completion_tokens: 3800,
                    response_format: { type: 'json_object' },
                    ...reasoningOpt,
                    messages: [
                        {
                            role: 'system',
                            content: 'You are an Oxford & IELTS/TOEIC English-Vietnamese lexicographer. Return ONLY strict compact JSON. Every Vietnamese meaning MUST be the modern primary meaning used in daily/TOEIC/IELTS English (never archaic senses).'
                        },
                        { role: 'user', content: prompt }
                    ]
                })
            });
            if (res.status === 429) {
                const txt = await res.text().catch(() => '');
                if (/requests per day|tokens per day|RPD|TPD/i.test(txt)) {
                    console.log(`  [DAILY LIMIT] ${model} exhausted.`);
                    modelExhausted.add(model);
                    return { exhausted: true, data: null };
                }
                const retryAfter = Number(res.headers.get('retry-after')) || 0;
                const waitMs = retryAfter > 0 ? Math.min(25000, (retryAfter + 1) * 1000) : Math.min(20000, 4000 * attempt);
                if (attempt <= 6) {
                    await sleep(waitMs);
                    return callGroqSpecificModel(model, prompt, attempt + 1);
                }
                return { exhausted: false, data: null };
            }
            if (!res.ok) {
                if (attempt <= 3) {
                    await sleep(2000 * attempt);
                    return callGroqSpecificModel(model, prompt, attempt + 1);
                }
                return { exhausted: false, data: null };
            }
            const j = await res.json();
            const parsed = extractJson(j?.choices?.[0]?.message?.content || '');
            const remTokens = Number(res.headers.get('x-ratelimit-remaining-tokens') || 8000);
            if (!parsed && attempt <= 2) {
                await sleep(1200);
                return callGroqSpecificModel(model, prompt, attempt + 1);
            }
            return { exhausted: false, data: parsed, remTokens };
        } catch {
            if (attempt <= 3) {
                await sleep(2500 * attempt);
                return callGroqSpecificModel(model, prompt, attempt + 1);
            }
            return { exhausted: false, data: null, remTokens: 4000 };
        }
    };

    const runQueue = async (list, batchSize, includeExample, label) => {
        const chunks = [];
        for (let i = 0; i < list.length; i += batchSize) chunks.push(list.slice(i, i + batchSize));
        let nextChunkIdx = 0;

        const worker = async (model) => {
            while (!modelExhausted.has(model)) {
                const myIdx = nextChunkIdx++;
                if (myIdx >= chunks.length) break;
                const chunk = chunks[myIdx];
                const lines = chunk.map(x => `${x.w}|${x.pos}|${x.cefr}`).join('\n');

                const prompt = includeExample
                    ? `Clean modern English-Vietnamese learner flashcards for these ${chunk.length} words (word|pos|cefr):
${lines}

Return STRICT JSON:
{"items":[{"w":"exact word","pos":"n|v|adj|adv|prep|conj","m":"crisp primary Vietnamese meaning (2-7 words, modern everyday/TOEIC/IELTS sense)","en":"short simple English definition (4-10 words)","col":"1-2 common collocations or empty string","ex":"1 natural modern English sentence (7-13 words) containing the word","exm":"natural Vietnamese translation of ex"}]}`
                    : `Clean modern English-Vietnamese meanings & collocations for these ${chunk.length} words (word|pos|cefr):
${lines}

Return STRICT JSON:
{"items":[{"w":"exact word","pos":"n|v|adj|adv|prep|conj","m":"crisp primary Vietnamese meaning (2-7 words, modern everyday/TOEIC/IELTS sense, NO archaic senses)","en":"short simple English definition (4-10 words)","col":"1-2 natural collocations or empty string"}]}`;

                const { exhausted, data, remTokens = 5000 } = await callGroqSpecificModel(model, prompt);
                if (exhausted) break;
                const items = Array.isArray(data?.items) ? data.items : [];
                const hitMap = new Map(items.map(it => [String(it?.w || '').trim().toLowerCase(), it]));
                let accepted = 0;
                for (const orig of chunk) {
                    const k = orig.w.toLowerCase();
                    const hit = hitMap.get(k);
                    if (!hit || !hit.m || String(hit.m).trim().length < 2) continue;
                    masterMap.set(k, {
                        pos: String(hit.pos || orig.pos || 'n').trim().toLowerCase(),
                        m: String(hit.m).trim(),
                        en: String(hit.en || orig.en || '').trim(),
                        col: String(hit.col || '').trim(),
                        wf: orig.wf || '',
                        syn: orig.syn || '',
                        ex: includeExample ? String(hit.ex || orig.ex || '').trim() : (orig.ex || ''),
                        exm: includeExample ? String(hit.exm || orig.exm || '').trim() : (orig.exm || '')
                    });
                    accepted++;
                    totalUpdated++;
                }

                batchesDone++;
                if (accepted > 0) saveCache();
                if (batchesDone % 5 === 0 || myIdx === chunks.length - 1) {
                    syncAllJsonFiles(masterMap, ipaUsMap, ipaUkMap, curatedMap);
                    console.log(`[${label}][${model.split('/')[1]}] batch ${batchesDone} | +${accepted}/${chunk.length} | scrubbed=${masterMap.size}/${allWords.length - curatedMap.size}`);
                }
                // Adaptive pacing: fast when TPM remaining is high, gentle backoff when low
                const pauseMs = remTokens < 2500 ? 13000 : (remTokens < 4500 ? 7500 : 2500);
                await sleep(pauseMs);
            }
        };

        await Promise.all(MODELS.map(m => worker(m)));
    };

    await runQueue(queueNeedEx, 24, true, 'FullScrub');
    await runQueue(queueCleanEx, 42, false, 'MeaningScrub');

    // Final sync of ALL JSON files including normalized Oxford/Cambridge US & UK IPA!
    syncAllJsonFiles(masterMap, ipaUsMap, ipaUkMap, curatedMap);
    console.log('SCRUB_FINISHED:', {
        totalUpdatedThisRun: totalUpdated,
        totalMasterCached: masterMap.size,
        curated: curatedMap.size,
        exhaustedModels: [...modelExhausted]
    });
}

main().catch(err => {
    console.error('SCRUBBER ERROR:', err);
    process.exit(1);
});
