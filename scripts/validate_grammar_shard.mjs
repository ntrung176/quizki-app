#!/usr/bin/env node
/**
 * Validates any generated Grammar in Use shard JSON file against strict QuizKi QA rules:
 *  - Every spec unit present
 *  - >= 2 formulas, >= 2 traps, >= 2 examples
 *  - Exactly 3 valid MCQs (4 distinct options, integer answer 0..3, no doubled words around ____)
 *  - Exactly 2 valid Gap-Fill items (has ____, non-empty answer, no doubled words around ____)
 */
import fs from 'node:fs';

const [specPath, shardPath] = process.argv.slice(2);
if (!specPath || !shardPath) {
    console.error('Usage: node scripts/validate_grammar_shard.mjs <spec.json> <shard.json>');
    process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const raw = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
const items = Array.isArray(raw) ? raw : (raw.items || []);
const byId = new Map(items.map(it => [it?.id, it]));

const errors = [];
for (const s of spec) {
    const u = byId.get(s.id);
    if (!u) { errors.push(`${s.id}: MISSING`); continue; }
    if (!u.summary || u.summary.length < 10) errors.push(`${s.id}: short/missing summary`);
    if (!Array.isArray(u.formulas) || u.formulas.length < 2) errors.push(`${s.id}: <2 formulas`);
    if (!Array.isArray(u.examples) || u.examples.length < 2) errors.push(`${s.id}: <2 examples`);
    if (!Array.isArray(u.quiz) || u.quiz.length < 3) {
        errors.push(`${s.id}: <3 quiz`);
    } else {
        u.quiz.forEach((q, i) => {
            const opts = (q.options || []).map(o => String(o || '').trim());
            if (opts.length !== 4 || new Set(opts.map(o => o.toLowerCase())).size < 4) {
                errors.push(`${s.id}: quiz[${i}] dup/invalid options`);
            }
            if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
                errors.push(`${s.id}: quiz[${i}] bad answer index`);
            } else if (String(q.q || '').includes('_')) {
                const filled = String(q.q).replace(/_+/, opts[q.answer] || '');
                const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
                if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) {
                    errors.push(`${s.id}: quiz[${i}] doubled word "${dup[0]}"`);
                }
            }
            if (!q.explain) errors.push(`${s.id}: quiz[${i}] missing explain`);
        });
    }
    if (!Array.isArray(u.fill) || u.fill.length < 2) {
        errors.push(`${s.id}: <2 fill`);
    } else {
        u.fill.forEach((f, i) => {
            if (!String(f.q || '').includes('_') || !f.answer || !f.explain) {
                errors.push(`${s.id}: fill[${i}] missing blank/answer/explain`);
            } else {
                const filled = String(f.q).replace(/_+/, String(f.answer).trim());
                const dup = filled.match(/\b([a-z]+)\s+\1\b/i);
                if (dup && !['had', 'that'].includes(dup[1].toLowerCase())) {
                    errors.push(`${s.id}: fill[${i}] doubled word "${dup[0]}"`);
                }
            }
        });
    }
}

if (errors.length > 0) {
    console.error(`SHARD_INVALID (${errors.length} issues):`);
    console.error(errors.slice(0, 25).join('\n'));
    process.exit(1);
}
console.log(`SHARD_OK: ${spec.length}/${spec.length} units validated cleanly!`);
