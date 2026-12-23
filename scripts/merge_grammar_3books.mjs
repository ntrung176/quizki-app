#!/usr/bin/env node
/**
 * Merges existing validated Units (116) + all 6 authored Shards (249) ->
 * Complete 365-Unit Grammar in Use 3-Book Dataset:
 *   - public/data/english/grammar_red.json      (115 Units, 575 exercises)
 *   - public/data/english/grammar_blue.json     (145 Units, 725 exercises)
 *   - public/data/english/grammar_green.json    (105 Units, 525 exercises)
 *   - public/data/english/grammar_manifest.json (365 Units global index)
 * Runs full 0-defect QA validation across ALL 365 Units & 1,825 exercises!
 */

import fs from 'node:fs';
import path from 'node:path';
import { BOOKS_SYLLABUS } from './grammar_in_use_syllabus.mjs';

const DATA_DIR = path.resolve(process.cwd(), 'public', 'data', 'english');
const SHARD_DIR = path.join(
    'C:', 'Users', 'NTRUNG', '.gemini', 'antigravity', 'brain',
    'bec9832a-2687-4d3d-8fb1-80b663a60706', 'scratch', 'grammar_shards'
);

const pad3 = (n) => String(n).padStart(3, '0');
const makeUnitId = (bookId, unitNum) => `${bookId}_u${pad3(unitNum)}`;

// 1. Load existing units from grammar_{red,blue,green}.json
const unitMap = new Map();
for (const book of BOOKS_SYLLABUS) {
    const p = path.join(DATA_DIR, book.file);
    if (!fs.existsSync(p)) continue;
    try {
        const d = JSON.parse(fs.readFileSync(p, 'utf8'));
        for (const s of d.sections || []) {
            for (const u of s.units || []) {
                if (u?.id) unitMap.set(u.id, u);
            }
        }
    } catch {}
}

// 2. Load all shard_*.json outputs (shards take precedence if overlapping)
for (let i = 1; i <= 6; i++) {
    const p = path.join(SHARD_DIR, `shard_${i}.json`);
    if (!fs.existsSync(p)) {
        console.warn(`Missing shard_${i}.json`);
        continue;
    }
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    const items = Array.isArray(raw) ? raw : (raw.items || []);
    for (const it of items) {
        if (it?.id) unitMap.set(it.id, it);
    }
    console.log(`Loaded shard_${i}.json: ${items.length} units`);
}

// 3. Build clean normalized 3 Books + Manifest + Full QA Check
const manifestBooks = [];
const searchIndex = [];
const qaErrors = [];
let grandUnits = 0;
let grandMcq = 0;
let grandFill = 0;

for (const book of BOOKS_SYLLABUS) {
    let bookUnits = 0;
    let bookExercises = 0;

    const sectionsOut = book.sections.map(sec => {
        const unitsOut = sec.units.map(([num, title, titleVi, level]) => {
            const id = makeUnitId(book.id, num);
            const raw = unitMap.get(id);
            if (!raw) {
                qaErrors.push(`${id}: MISSING`);
                return null;
            }
            const quiz = (raw.quiz || []).slice(0, 3).map((q, qi) => {
                const opts = (q.options || []).map(o => String(o || '').trim());
                if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size < 4) {
                    qaErrors.push(`${id}: quiz[${qi}] invalid/dup options`);
                }
                if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
                    qaErrors.push(`${id}: quiz[${qi}] bad answer`);
                } else if (String(q.q || '').includes('_')) {
                    const filled = String(q.q).replace(/_+/, opts[q.answer] || '');
                    const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
                    if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) {
                        qaErrors.push(`${id}: quiz[${qi}] doubled word "${dup[0]}"`);
                    }
                }
                return {
                    q: String(q.q || '').trim(),
                    options: opts,
                    answer: q.answer,
                    explain: String(q.explain || '').trim(),
                    explainEn: String(q.explainEn || '').trim()
                };
            });

            const fill = (raw.fill || []).slice(0, 2).map((f, fi) => {
                if (!String(f.q || '').includes('_') || !f.answer) {
                    qaErrors.push(`${id}: fill[${fi}] missing blank/answer`);
                } else {
                    const filled = String(f.q).replace(/_+/, String(f.answer).trim());
                    const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
                    if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) {
                        qaErrors.push(`${id}: fill[${fi}] doubled word "${dup[0]}"`);
                    }
                }
                return {
                    q: String(f.q || '').trim(),
                    answer: String(f.answer || '').trim(),
                    alts: Array.isArray(f.alts) ? f.alts.map(a => String(a || '').trim()).filter(Boolean) : [],
                    explain: String(f.explain || '').trim()
                };
            });

            if (quiz.length < 3) qaErrors.push(`${id}: <3 quiz`);
            if (fill.length < 2) qaErrors.push(`${id}: <2 fill`);

            const cleanUnit = {
                id,
                bookId: book.id,
                sectionId: sec.id,
                unit: num,
                title,
                titleVi,
                level,
                badge: `${book.code} • Unit ${num}`,
                summary: String(raw.summary || '').trim(),
                summaryEn: String(raw.summaryEn || '').trim(),
                formulas: (raw.formulas || []).slice(0, 3).map(f => ({
                    name: String(f.name || '').trim(),
                    pattern: String(f.pattern || '').trim(),
                    signal: String(f.signal || '').trim()
                })).filter(f => f.pattern),
                traps: (raw.traps || []).slice(0, 2).map(t => String(t || '').trim()).filter(Boolean),
                examples: (raw.examples || []).slice(0, 2).map(e => ({
                    en: String(e.en || '').trim(),
                    vi: String(e.vi || '').trim()
                })).filter(e => e.en && e.vi),
                quiz,
                fill
            };

            bookUnits++;
            bookExercises += quiz.length + fill.length;
            grandMcq += quiz.length;
            grandFill += fill.length;

            searchIndex.push({
                id,
                bookId: book.id,
                unit: num,
                title,
                titleVi,
                level,
                summary: cleanUnit.summary
            });

            return cleanUnit;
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
    const outFile = path.join(DATA_DIR, book.file);
    fs.writeFileSync(outFile, JSON.stringify(payload), 'utf8');
    const kb = (fs.statSync(outFile).size / 1024).toFixed(1);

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
        sectionCount: book.sections.length,
        sizeKb: Number(kb)
    });

    grandUnits += bookUnits;
}

const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    totalBooks: manifestBooks.length,
    totalUnits: grandUnits,
    totalExercises: grandMcq + grandFill,
    totalMcq: grandMcq,
    totalFill: grandFill,
    books: manifestBooks,
    index: searchIndex
};
fs.writeFileSync(path.join(DATA_DIR, 'grammar_manifest.json'), JSON.stringify(manifest), 'utf8');

console.log('\n=== 3-BOOK GRAMMAR MERGE & QA SUMMARY ===');
console.log({
    grandUnits,
    grandMcq,
    grandFill,
    grandExercises: grandMcq + grandFill,
    books: manifestBooks.map(b => `${b.id}: ${b.totalUnits}/${b.plannedUnits} (${b.sizeKb} KB)`),
    qaErrorCount: qaErrors.length
});
if (qaErrors.length > 0) {
    console.error('QA ERRORS:', qaErrors.slice(0, 30));
    process.exit(1);
}
console.log('ALL_365_UNITS_VERIFIED_ZERO_DEFECTS!');
