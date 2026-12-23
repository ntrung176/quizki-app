#!/usr/bin/env node
/**
 * QuizKi 3-Book 365-Unit Grammar in Use Original Content Builder
 * --------------------------------------------------------------
 * Authors 100% original QuizKi grammar lessons & multi-format exercises
 * following the canonical 365-Unit progression (Red 115 + Blue 145 + Green 105).
 *
 * Output under `public/data/english/`:
 *   - grammar_manifest.json (compact fast index for Book Lobby & instant search)
 *   - grammar_red.json      (115 Units A1-B1, 575 exercises)
 *   - grammar_blue.json     (145 Units B1-B2, 725 exercises)
 *   - grammar_green.json    (105 Units C1-C2 + 4th Ed Academic, 525 exercises)
 *
 * Features:
 *   - 3 parallel Groq workers with low/none reasoning + adaptive TPM pacing
 *   - Strict inline QA validator (zero dup options, zero doubled blank words)
 *   - Checkpoint resume after every batch
 */

import fs from 'node:fs';
import path from 'node:path';
import { BOOKS_SYLLABUS } from './grammar_in_use_syllabus.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
fs.mkdirSync(DATA_DIR, { recursive: true });

const envRaw = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const keyMatch = envRaw.match(/^VITE_GROQ_API_KEY=(.*)$/m) || envRaw.match(/^GROQ_API_KEY=(.*)$/m);
const GROQ_KEY = keyMatch ? keyMatch[1].trim().replace(/^["']|["']$/g, '') : (process.env.GROQ_API_KEY || '');

if (!GROQ_KEY) {
    console.error('Missing VITE_GROQ_API_KEY in .env');
    process.exit(1);
}

const MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const modelExhausted = new Set();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const pad3 = (n) => String(n).padStart(3, '0');
const makeUnitId = (bookId, unitNum) => `${bookId}_u${pad3(unitNum)}`;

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

const isCleanMcq = (q) => {
    if (!q?.q || !Array.isArray(q.options) || q.options.length !== 4) return false;
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return false;
    if (!q.explain || String(q.explain).trim().length < 6) return false;
    const opts = q.options.map(o => String(o || '').trim());
    if (opts.some(o => !o)) return false;
    if (new Set(opts.map(o => o.toLowerCase())).size < 4) return false;
    const text = String(q.q).trim();
    if (!text.includes('_') && !/^Which\s/i.test(text)) return false;
    if (text.includes('_')) {
        const filled = text.replace(/_+/, opts[q.answer]);
        const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
        if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) return false;
    }
    return true;
};

const isCleanFill = (f) => {
    if (!f?.q || !f?.answer || !f?.explain) return false;
    const text = String(f.q).trim();
    const ans = String(f.answer).trim();
    if (!text.includes('_') || ans.length < 1 || ans.length > 55) return false;
    const filled = text.replace(/_+/, ans);
    const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
    if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) return false;
    return true;
};

const validateUnit = (item) => {
    if (!item?.id || !item?.summary || String(item.summary).trim().length < 10) return false;
    if (!Array.isArray(item.formulas) || item.formulas.length < 2) return false;
    if (!Array.isArray(item.examples) || item.examples.length < 2) return false;
    const goodQuiz = (item.quiz || []).filter(isCleanMcq);
    const goodFill = (item.fill || []).filter(isCleanFill);
    if (goodQuiz.length < 3 || goodFill.length < 2) return false;
    return true;
};

const sanitizeUnit = (rawItem, meta) => {
    const cleanQuiz = (rawItem.quiz || []).filter(isCleanMcq).slice(0, 3).map(q => ({
        q: String(q.q).trim(),
        options: q.options.map(o => String(o).trim()),
        answer: q.answer,
        explain: String(q.explain).trim(),
        explainEn: String(q.explainEn || '').trim()
    }));
    const cleanFill = (rawItem.fill || []).filter(isCleanFill).slice(0, 2).map(f => ({
        q: String(f.q).trim(),
        answer: String(f.answer).trim(),
        alts: Array.isArray(f.alts)
            ? f.alts.map(a => String(a || '').trim()).filter(a => a && a.toLowerCase() !== String(f.answer).trim().toLowerCase()).slice(0, 3)
            : [],
        explain: String(f.explain).trim()
    }));
    return {
        id: meta.id,
        bookId: meta.bookId,
        sectionId: meta.sectionId,
        unit: meta.unit,
        title: meta.title,
        titleVi: meta.titleVi,
        level: meta.level,
        badge: `${meta.bookCode} • Unit ${meta.unit}`,
        summary: String(rawItem.summary).trim(),
        summaryEn: String(rawItem.summaryEn || '').trim(),
        formulas: (rawItem.formulas || []).slice(0, 3).map(f => ({
            name: String(f.name || '').trim(),
            pattern: String(f.pattern || '').trim(),
            signal: String(f.signal || '').trim()
        })).filter(f => f.pattern),
        traps: (rawItem.traps || []).slice(0, 2).map(t => String(t || '').trim()).filter(Boolean),
        examples: (rawItem.examples || []).slice(0, 2).map(e => ({
            en: String(e.en || '').trim(),
            vi: String(e.vi || '').trim()
        })).filter(e => e.en && e.vi),
        quiz: cleanQuiz,
        fill: cleanFill
    };
};

const buildPrompt = (batch) => {
    const list = batch.map(u =>
        `- ${u.id} | Book: ${u.bookTitle} | Unit ${u.unit}: ${u.title} (${u.titleVi}) | CEFR ${u.level}`
    ).join('\n');

    return `Author EXACTLY ${batch.length} original, crystal-clear English grammar units for Vietnamese learners (inspired by the clarity of Grammar in Use, 100% original examples & exercises).
Units:
${list}

Return STRICT JSON:
{
  "items": [
    {
      "id": "exact id e.g. red_u001",
      "summary": "1-2 concise Vietnamese sentences explaining exact usage & nuance",
      "summaryEn": "1 crisp English rule summary (<22 words)",
      "formulas": [
        { "name": "Short VI label", "pattern": "Clear formula", "signal": "Usage note or signal words in VI" }
      ],
      "traps": [
        "Concrete common mistake Vietnamese learners make (in VI)"
      ],
      "examples": [
        { "en": "Natural original English sentence appropriate for CEFR level", "vi": "Natural Vietnamese translation" }
      ],
      "quiz": [
        {
          "q": "Natural sentence with ____ blank",
          "options": ["opt0", "opt1", "opt2", "opt3"],
          "answer": 0,
          "explain": "Short clear Vietnamese explanation",
          "explainEn": "Short English explanation"
        }
      ],
      "fill": [
        {
          "q": "Sentence with ____ blank and clear cue in parentheses e.g. She ____ (work) here since 2021.",
          "answer": "has worked",
          "alts": ["'s worked"],
          "explain": "Short Vietnamese explanation"
        }
      ]
    }
  ]
}

STRICT RULES per unit:
- 2 to 3 formulas, 2 traps, 2 natural examples.
- EXACTLY 3 multiple-choice questions (quiz): 4 distinct options, integer answer 0..3, NO repeated words around ____ blank.
- EXACTLY 2 gap-fill typing questions (fill): must include ____ blank, concise unambiguous answer (1-4 words), optional alts array for contractions/valid equivalents.`;
};

const callGroq = async (model, prompt, attempt = 1) => {
    if (modelExhausted.has(model)) return { exhausted: true, data: null };
    const reasoningOpt = model.startsWith('qwen/')
        ? { reasoning_effort: 'none' }
        : { reasoning_effort: 'low' };
    try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
            body: JSON.stringify({
                model,
                temperature: 0.2,
                max_completion_tokens: 4600,
                response_format: { type: 'json_object' },
                ...reasoningOpt,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a senior Vietnamese IELTS 9.0 & Cambridge English grammar curriculum author. Return ONLY strictly valid JSON. Every quiz and gap-fill answer MUST be 100% grammatically accurate with NO doubled words around blanks.'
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
            const waitMs = retryAfter > 0 ? Math.min(28000, (retryAfter + 1) * 1000) : Math.min(24000, 5000 * attempt);
            if (attempt <= 6) {
                await sleep(waitMs);
                return callGroq(model, prompt, attempt + 1);
            }
            return { exhausted: false, data: null };
        }
        if (!res.ok) {
            if (attempt <= 3) {
                await sleep(2200 * attempt);
                return callGroq(model, prompt, attempt + 1);
            }
            return { exhausted: false, data: null };
        }
        const j = await res.json();
        const remTokens = Number(res.headers.get('x-ratelimit-remaining-tokens') || 5000);
        const parsed = extractJson(j?.choices?.[0]?.message?.content || '');
        if (!parsed && attempt <= 2) {
            await sleep(1500);
            return callGroq(model, prompt, attempt + 1);
        }
        return { exhausted: false, data: parsed, remTokens };
    } catch {
        if (attempt <= 3) {
            await sleep(2500 * attempt);
            return callGroq(model, prompt, attempt + 1);
        }
        return { exhausted: false, data: null, remTokens: 3000 };
    }
};

const loadExistingUnits = () => {
    const map = new Map();
    for (const book of BOOKS_SYLLABUS) {
        const p = path.join(DATA_DIR, book.file);
        if (!fs.existsSync(p)) continue;
        try {
            const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
            for (const sec of parsed.sections || []) {
                for (const u of sec.units || []) {
                    if (validateUnit(u)) map.set(u.id, u);
                }
            }
        } catch {}
    }
    return map;
};

const saveAllBooksAndManifest = (unitMap) => {
    const manifestBooks = [];
    const searchIndex = [];
    let grandUnits = 0;
    let grandExercises = 0;

    for (const book of BOOKS_SYLLABUS) {
        let bookUnits = 0;
        let bookExercises = 0;
        const sectionsOut = book.sections.map(sec => {
            const unitsOut = sec.units.map(([num, title, titleVi, lvl]) => {
                const id = makeUnitId(book.id, num);
                const full = unitMap.get(id);
                if (!full) return null;
                bookUnits++;
                bookExercises += (full.quiz?.length || 0) + (full.fill?.length || 0);
                searchIndex.push({
                    id,
                    bookId: book.id,
                    unit: num,
                    title,
                    titleVi,
                    level: lvl,
                    summary: full.summary || ''
                });
                return full;
            }).filter(Boolean);
            return {
                id: sec.id,
                title: sec.title,
                level: sec.level,
                unitCount: unitsOut.length,
                units: unitsOut
            };
        });

        const payload = {
            version: 1,
            id: book.id,
            code: book.code,
            title: book.title,
            subtitle: book.subtitle,
            level: book.level,
            badge: book.badge,
            accent: book.accent,
            totalUnits: bookUnits,
            totalExercises: bookExercises,
            updatedAt: new Date().toISOString(),
            sections: sectionsOut
        };
        fs.writeFileSync(path.join(DATA_DIR, book.file), JSON.stringify(payload), 'utf8');

        manifestBooks.push({
            id: book.id,
            file: book.file,
            code: book.code,
            title: book.title,
            subtitle: book.subtitle,
            level: book.level,
            badge: book.badge,
            accent: book.accent,
            plannedUnits: book.sections.reduce((s, sec) => s + sec.units.length, 0),
            totalUnits: bookUnits,
            totalExercises: bookExercises,
            sectionCount: book.sections.length
        });

        grandUnits += bookUnits;
        grandExercises += bookExercises;
    }

    const manifest = {
        version: 1,
        generatedAt: new Date().toISOString(),
        totalBooks: manifestBooks.length,
        totalUnits: grandUnits,
        totalExercises: grandExercises,
        books: manifestBooks,
        index: searchIndex
    };
    fs.writeFileSync(path.join(DATA_DIR, 'grammar_manifest.json'), JSON.stringify(manifest), 'utf8');
    return { grandUnits, grandExercises, books: manifestBooks.map(b => `${b.id}:${b.totalUnits}/${b.plannedUnits}`) };
};

async function main() {
    const unitMap = loadExistingUnits();

    // Flatten all 365 planned units with full metadata
    const allPlanned = [];
    for (const book of BOOKS_SYLLABUS) {
        for (const sec of book.sections) {
            for (const [unit, title, titleVi, level] of sec.units) {
                allPlanned.push({
                    id: makeUnitId(book.id, unit),
                    bookId: book.id,
                    bookCode: book.code,
                    bookTitle: book.title,
                    sectionId: sec.id,
                    unit,
                    title,
                    titleVi,
                    level
                });
            }
        }
    }

    const metaById = new Map(allPlanned.map(u => [u.id, u]));
    const runPass = async (batchSize, passLabel) => {
        const todo = allPlanned.filter(u => !unitMap.has(u.id));
        if (todo.length === 0) return;
        console.log(`[${passLabel}] Remaining: ${todo.length}/${allPlanned.length} units (batchSize=${batchSize})`);

        const chunks = [];
        for (let i = 0; i < todo.length; i += batchSize) chunks.push(todo.slice(i, i + batchSize));
        let cursor = 0;
        let batchesDone = 0;

        const worker = async (model) => {
            while (!modelExhausted.has(model)) {
                const idx = cursor++;
                if (idx >= chunks.length) break;
                const chunk = chunks[idx];
                const { exhausted, data, remTokens = 4000 } = await callGroq(model, buildPrompt(chunk));
                if (exhausted) break;
                let ok = 0;
                for (const rawItem of data?.items || []) {
                    const meta = metaById.get(String(rawItem?.id || '').trim());
                    if (!meta) continue;
                    const sanitized = sanitizeUnit(rawItem, meta);
                    if (validateUnit(sanitized)) {
                        unitMap.set(meta.id, sanitized);
                        ok++;
                    }
                }
                batchesDone++;
                if (batchesDone % 3 === 0 || idx === chunks.length - 1) {
                    const st = saveAllBooksAndManifest(unitMap);
                    console.log(`[${passLabel}][${model.split('/')[1]}] b${batchesDone} (+${ok}/${chunk.length}) => ${st.grandUnits}/${allPlanned.length} units, ${st.grandExercises} ex [${st.books.join(' ')}]`);
                }
                const pauseMs = remTokens < 2500 ? 14000 : (remTokens < 4500 ? 8000 : 3000);
                await sleep(pauseMs);
            }
        };

        await Promise.all(MODELS.map(m => worker(m)));
        saveAllBooksAndManifest(unitMap);
    };

    console.log(`Starting 3-Book Grammar in Use Builder: ${unitMap.size}/${allPlanned.length} cached.`);
    await runPass(4, 'MainPass');
    // Retry pass for any unit that failed strict validation (smaller batch size = higher precision)
    await runPass(2, 'RetryPass1');
    await runPass(1, 'RetryPass2');

    const finalStats = saveAllBooksAndManifest(unitMap);
    console.log('GRAMMAR_3BOOKS_FINISHED:', finalStats, 'exhausted:', [...modelExhausted]);
}

main().catch(err => {
    console.error('GRAMMAR_3BOOKS_FATAL:', err);
    process.exit(1);
});
