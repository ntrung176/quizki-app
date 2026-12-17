#!/usr/bin/env node
/**
 * Priority 1 Groq 3-Model Batch Enricher (Resumable & Checkpoint-Safe)
 * --------------------------------------------------------------------
 * Stage 1: Add crisp `definitionEn` (EN->EN) + `meaningJa` (EN->JA) to all 473 themed_decks.json words
 * Stage 2: Expand all 60 grammar_60.json points -> 4 quizzes/point (240 total) + `summaryEn` + `summaryJa`
 * Stage 3: Enrich open corpus packs (`tsl.json`, `nawl.json`, `bsl.json`, `ngsl.json`)
 *          fixing meanings & filling missing `wf` (Word Family), `ex` (Example), `exm` (VI trans), `en` (EN def)
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
const envRaw = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const keyMatch = envRaw.match(/^VITE_GROQ_API_KEY=(.*)$/m) || envRaw.match(/^GROQ_API_KEY=(.*)$/m);
const GROQ_KEY = keyMatch ? keyMatch[1].trim().replace(/^["']|["']$/g, '') : (process.env.GROQ_API_KEY || '');

if (!GROQ_KEY) {
  console.error('Missing VITE_GROQ_API_KEY in .env');
  process.exit(1);
}

const MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
let modelIdx = 0;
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

let dailyQuotaHit = false;
const callGroq = async (prompt, attempt = 1) => {
  if (dailyQuotaHit) return null;
  const model = MODELS[modelIdx % MODELS.length];
  modelIdx++;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_KEY}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_completion_tokens: 4500,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a senior TOEIC & IELTS lexicographer and curriculum author. Return strictly valid compact JSON only.'
          },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (res.status === 429) {
      const txt = await res.text().catch(() => '');
      if (attempt <= 9) {
        const waitMs = attempt % MODELS.length !== 0 ? 1500 : Math.min(25000, 5000 * Math.ceil(attempt / 3));
        console.log(`  [429 ${model}] rotating/waiting ${Math.round(waitMs / 1000)}s (try ${attempt})...`);
        await sleep(waitMs);
        return callGroq(prompt, attempt + 1);
      }
      if (/tokens per day|TPD/i.test(txt)) {
        dailyQuotaHit = true;
      }
      return null;
    }

    if (!res.ok) {
      if (attempt <= 4) {
        await sleep(2000 * attempt);
        return callGroq(prompt, attempt + 1);
      }
      return null;
    }

    const j = await res.json();
    const content = j?.choices?.[0]?.message?.content || '';
    const parsed = extractJson(content);
    if (!parsed && attempt <= 3) {
      await sleep(1000);
      return callGroq(prompt, attempt + 1);
    }
    return parsed;
  } catch (err) {
    if (attempt <= 4) {
      await sleep(2000 * attempt);
      return callGroq(prompt, attempt + 1);
    }
    return null;
  }
};

// ==================== STAGE 1: THEMED DECKS (EN->EN + EN->JA) ====================
async function enrichThemedDecks() {
  const filePath = path.join(DIR, 'themed_decks.json');
  const db = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let updated = 0;

  for (const deck of db.decks || []) {
    const todo = (deck.words || []).filter(w => !w.definitionEn || !w.meaningJa);
    if (todo.length === 0) continue;

    const listStr = todo.map(w => `${w.front} (${w.pos || 'n'}): ${w.back}`).join('\n');
    const prompt = `For each English TOEIC/IELTS word below, provide:
- "definitionEn": crisp Oxford learner's English definition (under 12 words)
- "meaningJa": accurate concise Japanese translation (日本語訳, 1-3 common meanings separated by "、")

Words:
${listStr}

Return JSON object strictly as:
{"items":[{"front":"word","definitionEn":"simple English definition","meaningJa":"日本語訳"}]}`;

    const res = await callGroq(prompt);
    const items = Array.isArray(res?.items) ? res.items : [];
    const map = new Map(items.map(it => [String(it.front || '').trim().toLowerCase(), it]));
    let deckUpdated = 0;
    for (const w of deck.words || []) {
      const hit = map.get(String(w.front || '').trim().toLowerCase());
      if (hit) {
        if (!w.definitionEn && hit.definitionEn) w.definitionEn = String(hit.definitionEn).trim();
        if (!w.meaningJa && hit.meaningJa) w.meaningJa = String(hit.meaningJa).trim();
        deckUpdated++;
        updated++;
      }
    }
    if (deckUpdated > 0) {
      db.updatedAt = new Date().toISOString();
      fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf8');
      console.log(`[Stage 1 Themed] ${deck.id}: +${deckUpdated}/${todo.length} words enriched`);
    }
    if (dailyQuotaHit) break;
    await sleep(600);
  }
  console.log(`[Stage 1 Complete] Updated ${updated} themed words.`);
}

// ==================== STAGE 2: GRAMMAR 60 -> 4 QUIZZES + EN/JA SUMMARIES ====================
async function enrichGrammar60() {
  const filePath = path.join(DIR, 'grammar_60.json');
  const db = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const allItems = [];
  for (const mod of db.modules || []) {
    for (const item of mod.items || []) {
      if ((item.quiz?.length || 0) < 4 || !item.summaryEn || !item.summaryJa) {
        allItems.push(item);
      }
    }
  }
  if (allItems.length === 0) {
    console.log('[Stage 2 Grammar] Already fully enriched (60/60 with 4 quizzes + EN/JA).');
    return;
  }

  let updated = 0;
  // Batch 3 grammar points per API call for speed & reliability
  for (let i = 0; i < allItems.length; i += 3) {
    const batch = allItems.slice(i, i + 3);
    const desc = batch.map(g =>
      `ID: ${g.id} | Title: ${g.title} | Level: ${g.level} | Current summary (VI): ${g.summary} | Existing Qs: ${(g.quiz || []).map(q => q.q).join(' / ')}`
    ).join('\n');

    const prompt = `For each English grammar point below, generate:
1. "summaryEn": 1 crisp English sentence summarizing the grammar rule (under 24 words)
2. "summaryJa": 1 concise natural Japanese sentence summarizing the grammar rule (やさしい日本語)
3. "extraQuiz": array of EXACTLY 2 brand-new, authentic TOEIC/IELTS multiple-choice questions (NOT duplicating existing questions), each with:
   {"q":"sentence with ____ blank","options":["A","B","C","D"],"answer":0,"explain":"concise Vietnamese explanation","explainEn":"concise English explanation"}

Grammar points:
${desc}

Return strict JSON:
{"items":[{"id":"en_g01","summaryEn":"...","summaryJa":"...","extraQuiz":[...]}]}`;

    const res = await callGroq(prompt);
    const items = Array.isArray(res?.items) ? res.items : [];
    const map = new Map(items.map(it => [String(it.id || '').trim(), it]));
    let batchOk = 0;
    for (const g of batch) {
      const hit = map.get(g.id);
      if (!hit) continue;
      if (hit.summaryEn && !g.summaryEn) g.summaryEn = String(hit.summaryEn).trim();
      if (hit.summaryJa && !g.summaryJa) g.summaryJa = String(hit.summaryJa).trim();
      if (Array.isArray(hit.extraQuiz) && (g.quiz?.length || 0) < 4) {
        g.quiz = g.quiz || [];
        for (const q of hit.extraQuiz) {
          if (g.quiz.length >= 4) break;
          if (q?.q && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3) {
            g.quiz.push({
              q: String(q.q).trim(),
              options: q.options.map(o => String(o).trim()),
              answer: q.answer,
              explain: String(q.explain || '').trim(),
              explainEn: String(q.explainEn || '').trim()
            });
          }
        }
      }
      batchOk++;
      updated++;
    }
    if (batchOk > 0) {
      db.updatedAt = new Date().toISOString();
      fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf8');
      console.log(`[Stage 2 Grammar] Batch ${Math.floor(i / 3) + 1}/${Math.ceil(allItems.length / 3)}: +${batchOk} points saved`);
    }
    if (dailyQuotaHit) break;
    await sleep(600);
  }
  console.log(`[Stage 2 Complete] Enriched ${updated} grammar points.`);
}

// ==================== STAGE 3: OPEN CORPUS PACKS (TSL -> NAWL -> BSL -> NGSL) ====================
async function enrichOpenPacks(maxBatchesPerPack = 65) {
  const packs = [
    { file: 'tsl.json', label: 'TOEIC TSL', maxBatches: 65 },
    { file: 'nawl.json', label: 'IELTS NAWL', maxBatches: 55 },
    { file: 'bsl.json', label: 'Business BSL', maxBatches: 90 },
    { file: 'ngsl.json', label: 'Core NGSL', maxBatches: maxBatchesPerPack }
  ];

  for (const cfg of packs) {
    if (dailyQuotaHit) break;
    const filePath = path.join(DIR, cfg.file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const needWork = (data.words || []).filter(item => !item.ex || !item.wf || !item.en || /từ hiếm|nghĩa hiếm|từ cổ/i.test(item.m || ''));
    console.log(`[Stage 3 ${cfg.file}] Needs enrichment: ${needWork.length}/${data.words.length}`);

    const BATCH = 20;
    let batchesDone = 0;
    let wordsUpdated = 0;

    for (let i = 0; i < needWork.length && batchesDone < cfg.maxBatches; i += BATCH) {
      if (dailyQuotaHit) break;
      const chunk = needWork.slice(i, i + BATCH);
      const wordList = chunk.map(x => `${x.w} (${x.pos || ''})`).join(', ');

      const prompt = `Enrich these ${cfg.label} English words for Vietnamese & international TOEIC/IELTS learners:
[${wordList}]

For EACH word return compact fields:
- "w": exact input word
- "m": crisp modern Vietnamese meaning (1-5 words, practical TOEIC/IELTS business/academic sense, NO rare/archaic tags)
- "en": short simple English learner definition (under 10 words)
- "wf": 2-3 related word forms with POS separated by " • " (e.g. "comply (v) • compliance (n)") or ""
- "ex": 1 short natural TOEIC/IELTS example sentence (7-13 words) containing the word
- "exm": concise Vietnamese translation of "ex"

Return strict JSON:
{"items":[{"w":"...","m":"...","en":"...","wf":"...","ex":"...","exm":"..."}]}`;

      const res = await callGroq(prompt);
      const items = Array.isArray(res?.items) ? res.items : [];
      const map = new Map(items.map(it => [String(it.w || '').trim().toLowerCase(), it]));
      let hitCount = 0;
      for (const target of chunk) {
        const hit = map.get(String(target.w || '').trim().toLowerCase());
        if (!hit) continue;
        if (hit.m && String(hit.m).trim().length >= 2) target.m = String(hit.m).trim();
        if (hit.en && String(hit.en).trim().length >= 3) target.en = String(hit.en).trim();
        if (hit.wf !== undefined) target.wf = String(hit.wf || '').trim();
        if (hit.ex && String(hit.ex).trim().length >= 8) target.ex = String(hit.ex).trim();
        if (hit.exm && String(hit.exm).trim().length >= 4) target.exm = String(hit.exm).trim();
        hitCount++;
        wordsUpdated++;
      }

      batchesDone++;
      if (hitCount > 0) {
        data.enrichedAt = new Date().toISOString();
        fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
      }
      if (batchesDone % 5 === 0 || i + BATCH >= needWork.length) {
        console.log(`  [${cfg.file}] batch ${batchesDone}: total enriched this run = ${wordsUpdated}`);
      }
      await sleep(750);
    }
    console.log(`[Stage 3 ${cfg.file} Done] Enriched ${wordsUpdated} words.`);
  }
}

const stageArg = process.argv[2] || 'all';
(async () => {
  if (stageArg === 'all' || stageArg === 'themed') await enrichThemedDecks();
  if (stageArg === 'all' || stageArg === 'grammar') await enrichGrammar60();
  if (stageArg === 'all' || stageArg === 'corpus') await enrichOpenPacks(140);
  console.log('ENRICH_PRIORITY1_FINISHED', { dailyQuotaHit });
})();
