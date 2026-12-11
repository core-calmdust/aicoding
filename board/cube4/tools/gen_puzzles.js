// 立体四目並べ — パズル (N手で勝ち) generator: node cube4/tools/gen_puzzles.js [out]
// Positions from AI games (random levels, seeded) where the side to move wins by a chain of threats — each one the other must
// block at once, the last a double threat or two threats stacked on one post — in exactly L of its own moves (2L−1 plies:
// 3手 · 5手 · 7手 · 9手 · 11手以上) and not faster. Kept when the winning first moves are few (1–2, a real puzzle) and there are
// decoys (other moves that also make a threat). A chapter of its own: 重ねリーチ (the win is a threat right above the one the
// other had to block). Each puzzle: { m: the moves so far, l: L, s: the chain [a1, d1, a2, …] }. Duplicates (the 8 turns and
// mirror images of the base) are dropped.
'use strict';
const fs = require('fs');
const E = require('../engine.js');
const OUT = process.argv[2] || __dirname + '/../puzzles.json';
const WANT = { 2: 30, 3: 30, 4: 30, 5: 30, 6: 30 }, ST = 30;
const r = E.rng('cube4-grav-puzzles-v1');
function minLen(pos, a, max) { for (let d = 2; d <= max; d++) { const v = E.vcf(pos, a, d, 40000); if (v) return v; } return 0; }
function winningFirst(pos, a, L) {   // the first moves that still win within L of a's moves
  const out = [], d = 3 - a; let decoys = 0;
  for (const m of pos.moves()) {
    pos.play(m); let ok = false;
    if (pos.win === a) ok = true;
    else if (!pos.threats(d, true).length) {
      const T = pos.threats(a, true);
      if (T.length >= 2) ok = L >= 2;
      else if (T.length === 1) { decoys++; pos.play(T[0]); if (pos.win !== d && L >= 2) { const v = E.vcf(pos, a, L - 1, 40000); ok = v > 0 && v <= L - 1; } pos.undo(); }
    }
    pos.undo(); if (ok) out.push(m);
  }
  return { out, decoys };
}
// a stacked finish: the last winning bead lands right above the other's last block
const stacked = s => { const k = s.length - 1; return s.length >= 3 && s[k - 1] >= 0 && s[k] === s[k - 1] + 16; };
function gen() {
  const got = {}, st = [], seen = new Set(); for (const k in WANT) got[k] = [];
  let games = 0; const t0 = Date.now();
  const done = () => Object.keys(WANT).every(k => got[k].length >= WANT[k]) && st.length >= ST;
  while (!done() && games < 20000 && Date.now() - t0 < 40 * 60000) {
    games++;
    const pos = new E.Pos(), la = 3 + Math.floor(r() * 7), lb = 3 + Math.floor(r() * 7);
    const nr = 1 + Math.floor(r() * 4);
    for (let i = 0; i < nr; i++) { const L = pos.moves(); pos.play(L[Math.floor(r() * L.length)]); }
    while (!pos.over()) {
      const a = pos.side(), q = 3 - a;
      if (pos.ply >= 8 && !pos.threats(a, true).length && !pos.threats(q, true).length) {
        const L = minLen(pos, a, 7);
        if (L >= 2) {
          const key = L >= 6 ? 6 : L;
          const k = E.canon(pos).key;
          if (!seen.has(k)) {
            const w = winningFirst(pos, a, L);
            if (w.out.length >= 1 && w.out.length <= (L >= 4 ? 3 : 2) && w.decoys >= 2) {
              const s = E.vcfPath(pos, a, L, 60000);
              if (s && w.out.includes(s[0])) {
                const rec = { m: pos.mv.slice(), l: L, s, w: w.out.length, d: w.decoys };
                if (stacked(s) && L <= 4 && st.length < ST) { seen.add(k); st.push(rec); }
                else if (got[key].length < WANT[key]) { seen.add(k); got[key].push(rec); }
              }
            }
          }
        }
      }
      const lv = a === 1 ? la : lb, m = E.think(pos, { level: lv, rnd: r }).move; pos.play(m);
    }
    if (games % 50 === 0) process.stdout.write(`\rgames ${games} ` + Object.keys(WANT).map(k => k + ':' + got[k].length).join(' ') + ' st:' + st.length + '   ');
  }
  console.log();
  const ord = (x, y) => (x.l - y.l) || (y.w - x.w) || (x.m.length - y.m.length) || (x.d - y.d);
  for (const k in got) got[k].sort(ord); st.sort(ord);
  return { got, st };
}
const { got, st } = gen();
const sets = [2, 3, 4].map(L => ({ id: 'l' + L, list: got[L] }));
sets.push({ id: 'st', list: st });
sets.push({ id: 'l5', list: got[5] }, { id: 'l6', list: got[6] });
sets.forEach(S => { S.list = S.list.map(p => ({ m: p.m, l: p.l, s: p.s })); });
fs.writeFileSync(OUT, JSON.stringify({ v: 2, sets }));
console.log(sets.map(s => s.id + ' ' + s.list.length).join(' · '), '→', OUT);
