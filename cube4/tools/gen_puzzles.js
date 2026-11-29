// 立体四目並べ — 詰め四目 (puzzles) generator: node cube4/tools/gen_puzzles.js [out]
// Positions from AI games (random levels, seeded) where the side to move wins by a chain of threats in exactly L of its own
// moves (2L−1 plies: 3手 · 5手 · 7手 · 9手 · 11手以上) and not faster; the gravity cube gets its own chapter. Kept when the
// winning first moves are few (1–2: a real puzzle) and there are decoys (other moves that also make a threat). Each puzzle:
// { m: the moves so far, l: L, s: the solution chain [a1, d1, a2, …] }. Duplicates under the cube's symmetries are dropped.
'use strict';
const fs = require('fs');
const E = require('../engine.js');
const OUT = process.argv[2] || __dirname + '/../puzzles.json';
const WANT = { 2: 30, 3: 30, 4: 30, 5: 30, 6: 30 }, GW = 30;
const r = E.rng('cube4-puzzles-v1');
function minLen(pos, a, max) { for (let d = 2; d <= max; d++) { const v = E.vcf(pos, a, d, 40000); if (v) return v; } return 0; }
function winningFirst(pos, a, L) {   // the first moves that still win within L of a's moves
  const out = [], d = 3 - a; let decoys = 0;
  for (const m of pos.moves()) {
    pos.play(m); const T = pos.threats(a, true); let ok = false;
    if (pos.win === a) ok = true;
    else if (T.length >= 2) ok = L >= 2;
    else if (T.length === 1) { decoys++; pos.play(T[0]); if (pos.win !== d && L >= 2) ok = E.vcf(pos, a, L - 1, 40000) > 0 && E.vcf(pos, a, L - 1, 40000) <= L - 1; pos.undo(); }
    pos.undo(); if (ok) out.push(m);
  }
  return { out, decoys };
}
function gen(z, want, maxL) {
  const got = {}, seen = new Set(); for (const k in want) got[k] = [];
  let games = 0; const t0 = Date.now();
  const done = () => Object.keys(want).every(k => got[k].length >= want[k]);
  while (!done() && games < 6000 && Date.now() - t0 < 20 * 60000) {
    games++;
    const pos = new E.Pos(z), la = 3 + Math.floor(r() * 7), lb = 3 + Math.floor(r() * 7);
    // a few random opening moves for variety
    const nr = 1 + Math.floor(r() * 3);
    for (let i = 0; i < nr; i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
    while (!pos.over()) {
      const a = pos.side(), q = 3 - a;
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(q, true).length) {
        const L = minLen(pos, a, maxL);
        if (L >= 2) {
          const key = L >= 6 ? 6 : L;
          if (got[key] && got[key].length < want[key]) {
            const k = E.canon(pos).key;
            if (!seen.has(k)) {
              const w = winningFirst(pos, a, L);
              if (w.out.length >= 1 && w.out.length <= (L >= 4 ? 3 : 2) && w.decoys >= 3) {
                const s = E.vcfPath(pos, a, L, 60000);
                if (s && w.out.includes(s[0])) { seen.add(k); got[key].push({ m: pos.mv.slice(), l: L, s, w: w.out.length, d: w.decoys }); }
              }
            }
          }
        }
      }
      const lv = a === 1 ? la : lb, m = E.think(pos, { level: lv, rnd: r }).move; pos.play(m);
    }
    if (games % 50 === 0) process.stdout.write(`\rz${z} games ${games} ` + Object.keys(want).map(k => k + ':' + got[k].length).join(' ') + '   ');
  }
  console.log();
  // easier first: fewer pieces, more winning first moves, fewer decoys
  for (const k in got) got[k].sort((x, y) => (x.l - y.l) || (y.w - x.w) || (x.m.length - y.m.length) || (x.d - y.d));
  return got;
}
const A = gen(1, WANT, 7);
const G = gen(2, { 2: 12, 3: 10, 4: 8 }, 4);
const sets = [2, 3, 4, 5, 6].map(L => ({ id: 'l' + L, z: 1, list: A[L].map(p => ({ m: p.m, l: p.l, s: p.s })) }));
sets.push({ id: 'grav', z: 2, list: [].concat(G[2], G[3], G[4]).map(p => ({ m: p.m, l: p.l, s: p.s })) });
fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets }));
console.log(sets.map(s => s.id + ' ' + s.list.length).join(' · '), '→', OUT);
