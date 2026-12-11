#!/usr/bin/env node
/* パールめぐり — the fun score (0–100) of a puzzle (claude/puzzle-fun-score.md): engine.metrics' q, from the logic solver's steps —
   how many different techniques a person uses, how the steps spread over the board (not all in one corner), how few cells are free
   gifts at the start, how many real choices there are, and a hard step or two near the end. Base line 70 (LEVEL 1–2 66–68: the small 6 × 6 boards); LEVEL 1’s five
   teaching boards (one technique, on purpose) are below it.
   node pearl/tools/fun.js        (checks stages.json, variants.json, daily.json, daily-var.json) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const BASE = 70;
function score(J) { const P = E.parse(J), L = E.solveLogic(P); if (!L.ok) return 0; return E.metrics(P, L).q; }
module.exports = { score, BASE };
if (require.main === module) {
  const rd = f => { const p = path.join(__dirname, '..', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  let bad = 0, n = 0;
  const chk = (lab, J, floor) => { n++; const q = score(J); if (q < floor) { bad++; console.log('low', lab, q); } };
  const S = rd('stages.json'); if (S) S.levels.forEach((L, l) => L.s.forEach((J, s) => chk(`L${l + 1}-${s + 1}`, J, l === 0 && s < 5 ? 0 : l === 0 ? 66 : l === 1 ? 68 : BASE)));
  const V = rd('variants.json'); if (V) V.sets.forEach(st => st.s.forEach((J, s) => chk(`${st.k}-${s + 1}`, J, BASE)));
  const D = rd('daily.json'); if (D) ['e', 'm', 'h'].forEach(k => (D[k] || []).forEach((J, i) => chk(`daily ${k}${i}`, J, k === 'e' ? 66 : BASE)));
  const DV = rd('daily-var.json'); if (DV) ['m', 'h'].forEach(t => Object.keys(DV[t] || {}).forEach(r => DV[t][r].forEach((J, i) => chk(`dvar ${t} ${r}${i}`, J, BASE))));
  console.log(`${n} puzzles, ${bad} below ${BASE}`); process.exit(bad ? 1 : 0);
}
