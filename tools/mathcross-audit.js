/* さんすうクロス — uniqueness audit of puzzle files (2026-12-01 v3, the strict rule)
   node tools/mathcross-audit.js [daily.json] [stages.json]
   Each puzzle is judged over every whole number 0 or more (no upper limit in the rule, no help from the tiles):
     · chain : every blank is the last unknown of some equation at some point (no unknown keeps a degree of freedom)
     · brute : count answers with every blank in 0..(4 × the level's largest number); plain enumeration in a fixed order
               when there are 9 blanks or fewer, otherwise forced cells first; must be exactly 1
     · steps : every step of the chain is proved one-to-one by the operation rules (× by 0, ÷ by 0, 0 ÷ x are refused) and
               the single equation of the step has exactly one answer in 0..(4 × max)
   (2026-12-02) also puzzle/mathcross/stages/<chapter>.json (stages 1-100) and the 変わり種 files puzzle/mathcross/variants/<id>.json: a variant
   with a constraint of its own (tiles, primes, equal results, blank operators) is checked by puzzle/mathcross/variants.js audit() — the
   constraint is part of the written rule; every blank is first bounded soundly over 0, 1, 2, … and then counted exactly.
   Prints the number of puzzles with more than one answer (or a free unknown) per file; exit 1 if any. */
const fs = require('fs'), path = require('path');
const E = require('../puzzle/mathcross/engine.js'), V = require('../puzzle/mathcross/variants.js');
const MX = path.join(__dirname, '../puzzle/mathcross'), dir = d => { try { return fs.readdirSync(path.join(MX, d)).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => path.join(MX, d, f)); } catch (e) { return []; } };
const files = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(MX, 'daily.json'), path.join(MX, 'stages.json')].concat(dir('stages'), dir('variants'));
let total = 0;
for (const f of files) {
  const J = JSON.parse(fs.readFileSync(f, 'utf8')), list = [];
  if (J.days) J.days.forEach((d, k) => d.forEach((c, j) => list.push([new Date(Date.parse(J.from + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10) + ':' + 'emh'[j], c])));
  if (J.chapters) J.chapters.forEach((ch, c) => ch.forEach((x, i) => list.push([`stage ${c + 1}-${i + 1}`, x])));
  if (J.list && !J.list[0].c) J.list.forEach((x, i) => list.push([`${J.id} ${i + 1}`, x]));
  if (J.list && J.list[0].c) {   // 変わり種
    let bad = 0; const ex = [];
    J.list.forEach((it, i) => { const r = V.audit(V.decode(it, J.id)); if (r !== 'ok') { bad++; if (ex.length < 8) ex.push(`${J.id} ${i + 1} (${r})`); } });
    console.log(`${path.basename(f)}: ${J.list.length} puzzles (変わり種 ${J.id}) — not unique under the rule: ${bad}`); if (ex.length) console.log('  e.g. ' + ex.join(', '));
    total += bad; continue;
  }
  let bad = 0, free = 0, multi = 0, proofBad = 0; const ex = [];
  for (const [tag, code] of list) {
    const P = E.decode(code), cap = (E.DIFF[P.diff] || E.DIFF.hard).max * 4;
    const fr = E.freeCells(P).length, pr = E.proveAll(P, cap), n = E.countBrute(P, cap, P.meta.blanks <= 9 && !fr, 3e6);
    if (pr) { proofBad++; }
    if (fr) free++; if (n >= 2) multi++;
    if (fr || pr || n !== 1) { bad++; if (ex.length < 8) ex.push(tag + (n !== 1 ? ' (answers ≥' + n + ')' : '') + (fr ? ' free ' + fr : '')); }
  }
  console.log(`${path.basename(f)}: ${list.length} puzzles — not unique / free unknowns: ${bad} (more than one answer found: ${multi}, unknowns not fixed by the chain: ${free}, chain steps not proved one-to-one: ${proofBad})`);
  if (ex.length) console.log('  e.g. ' + ex.join(', '));
  total += bad;
}
process.exit(total ? 1 : 0);
