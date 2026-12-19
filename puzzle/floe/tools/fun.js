#!/usr/bin/env node
/* ペンギンすべり — the fun score (0–100) of a board (claude/puzzle-fun-score.md): engine.metrics' q, from the whole graph of shoves —
   crates that travel more than once, wrong shoves that are tempting and lead to dead ends, crates that stop on one another, one or few
   fewest ways, holes plugged to walk across. Base line 70; only LEVEL 1's five teaching boards (one idea each, on purpose) are below it.
   node puzzle/floe/tools/fun.js        (checks stages.json, variants.json, daily.json, daily-var.json) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const BASE = 70;
function score(J) { const m = E.metrics(E.parse(J), { max: 2e6 }); return m ? m.q : 0; }
module.exports = { score, BASE };
if (require.main === module) {
  const rd = f => { const p = path.join(__dirname, '..', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  let bad = 0, n = 0;
  const chk = (lab, J, floor) => { n++; const q = score(J); if (q < floor) { bad++; console.log('low', lab, q); } };
  const S = rd('stages.json'); if (S) S.levels.forEach((L, l) => L.s.forEach((J, s) => chk(`L${l + 1}-${s + 1}`, J, l === 0 && s < 5 ? 0 : BASE)));
  const V = rd('variants.json'); if (V) V.sets.forEach(st => st.s.forEach((J, s) => chk(`${st.k}-${s + 1}`, J, BASE)));
  const D = rd('daily.json'); if (D) ['e', 'm', 'h'].forEach(k => (D[k] || []).forEach((J, i) => chk(`daily ${k}${i}`, J, BASE)));
  const DV = rd('daily-var.json'); if (DV) ['m', 'h'].forEach(t => Object.keys(DV[t] || {}).forEach(r => DV[t][r].forEach((J, i) => chk(`dvar ${t} ${r}${i}`, J, BASE))));
  console.log(`${n} puzzles, ${bad} below ${BASE}`); process.exit(bad ? 1 : 0);
}
