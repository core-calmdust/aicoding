#!/usr/bin/env node
/* ほたるのよる — builds every puzzle file: stages.json (20 LEVEL × 80), variants.json (5 rules × 80), daily.json (366 a tier) and
   daily-var.json (the 変わり種の日: 32 a tier and rule). node puzzle/hotaru/tools/gen.js [stages|variants|daily|dvar|all]
   A puzzle is made by tapping random leaves of a dark meadow (engine.generate); kept when the fewest taps (J.m), the technique a person
   needs (J.kk: f cross · d overlap · c chase · t trial) and the quality fit the level. Picked spread over the level's difficulty, the
   best of each slice, in blocks of five that rise to a tougher fifth. Own seeds for each file: no board appears twice. */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const OUT = f => path.join(__dirname, '..', f);
const key = J => [J.n, J.b, J.k || '+', J.q || 2].join('|');
const SEEN = new Set();
// g: group (入門 a, 初級 b, 中級 c, 上級 d, 達人 e); sizes (n, its share); k: taps; T: the technique wanted; r: the level's techniques
const LV = [
  { g: 'a', r: 'f', sz: [[3, .1], [4, .34], [5, .56]], k: [1, 3], T: [1, 1] },
  { g: 'a', r: 'f', sz: [[5, .5], [6, .5]], k: [2, 4], T: [1, 1] },
  { g: 'a', r: 'fd', sz: [[4, .3], [5, .7]], k: [2, 5], T: [2, 2] },
  { g: 'a', r: 'fd', sz: [[5, .5], [6, .5]], k: [3, 6], T: [2, 2] },
  { g: 'b', r: 'fd', sz: [[6, 1]], k: [4, 7], T: [1, 2], D: [4, 99] },
  { g: 'b', r: 'fd', sz: [[7, 1]], k: [4, 7], T: [1, 2] },
  { g: 'b', r: 'fdc', sz: [[4, .4], [5, .6]], k: [3, 6], T: [3, 3] },
  { g: 'b', r: 'fdc', sz: [[5, 1]], k: [5, 8], T: [3, 3] },
  { g: 'c', r: 'fdc', sz: [[6, 1]], k: [6, 9], T: [3, 3] },
  { g: 'c', r: 'fdc', sz: [[6, 1]], k: [8, 11], T: [3, 3] },
  { g: 'c', r: 'fdc', sz: [[7, 1]], k: [8, 12], T: [3, 3] },
  { g: 'c', r: 'fdc', sz: [[7, 1]], k: [10, 14], T: [3, 3] },
  { g: 'd', r: 'fdct', sz: [[6, 1]], k: [6, 9], T: [4, 4] },
  { g: 'd', r: 'fdct', sz: [[6, 1]], k: [8, 12], T: [4, 4] },
  { g: 'd', r: 'fdct', sz: [[7, 1]], k: [8, 12], T: [4, 4] },
  { g: 'd', r: 'fdct', sz: [[7, 1]], k: [11, 15], T: [4, 4] },
  { g: 'e', r: 'fdct', sz: [[7, 1]], k: [14, 18], T: [4, 4] },
  { g: 'e', r: 'fdct', sz: [[8, 1]], k: [12, 16], T: [4, 4] },
  { g: 'e', r: 'fdct', sz: [[8, 1]], k: [16, 22], T: [4, 4] },
  { g: 'e', r: 'fdct', sz: [[8, 1]], k: [20, 28], T: [4, 4] },
];
// LEVEL 1's first five: one cross in the middle, at a corner, at an edge, two apart (corners), two apart (an edge and a corner) (3 × 3)
const TEACH = ['010111010', '110100000', '111010000', '110101011', '111011011'];
function pool(cfg, want, tag) {
  const out = [];
  for (let s = 0; out.length < want && s < want * 300; s++) {
    const J = E.generate(E.hash(tag + ':' + s), cfg, 3); if (!J) continue;
    const kk = key(J); if (SEEN.has(kk)) continue;
    if (cfg.minQ && J.M.q < cfg.minQ) continue;
    SEEN.add(kk); out.push(J);
  }
  return out;
}
const sim = (a, b) => (a.n === b.n ? 1 : 0) + (a.m === b.m ? .7 : 0) + (Math.abs(a.d - b.d) < .2 ? .5 : 0);
function reorder(pick) {
  pick = pick.slice().sort((a, b) => a.d - b.d);
  const out = [];
  for (let b = 0; b < pick.length; b += 5) {
    const B = pick.slice(b, b + 5), top = B[B.length - 1], rest = B.slice(0, -1);
    let best = null; const perm = (arr, done) => { if (!arr.length) { const seq = out.slice(-1).concat(done, [top]); let c = 0; for (let i = 1; i < seq.length; i++) c += sim(seq[i - 1], seq[i]); if (!best || c < best.c) best = { c, s: done.slice() }; return; }
      arr.forEach((x, i) => perm(arr.filter((_, j) => j !== i), done.concat([x]))); };
    perm(rest, []); out.push(...best.s, top);
  }
  return out;
}
function choose(P, n) {
  P = P.slice().sort((a, b) => a.d - b.d); const pick = [];
  for (let i = 0; i < n; i++) { const lo = Math.floor(i * P.length / n), hi = Math.max(lo + 1, Math.floor((i + 1) * P.length / n));
    const seg = P.slice(lo, hi).filter(x => !pick.includes(x)).sort((a, b) => b.M.q - a.M.q); pick.push(seg[0] || P.find(y => !pick.includes(y))); }
  return pick;
}
const slim = J => { const o = { n: J.n, b: J.b, m: J.m, d: J.d, kk: J.kk }; if (J.k) o.k = J.k; if (J.q) o.q = J.q; if (J.tl) o.tl = J.tl; return o; };
function stages() {
  TEACH.forEach(b => SEEN.add(key({ n: 3, b })));
  const levels = LV.map((L, l) => {
    const want = l === 0 ? 75 : 80, per = [];
    L.sz.forEach(([n, sh], z) => { const c = Math.round(want * sh) - (z === L.sz.length - 1 ? 0 : 0); const cfg = { n, k: L.k, T: L.T, D: L.D, minQ: l < 2 ? 0 : 35, maxKer: 8 };
      const P = pool(cfg, Math.max(c * 3, c + 10), 'hotaru-st:1:' + l + ':' + n); if (P.length < c) throw new Error(`L${l + 1} n${n}: ${P.length}/${c}`); per.push(...choose(P, c)); });
    while (per.length > want) per.pop();
    let s = reorder(per);
    if (l === 0) s = TEACH.map(b => { const J = { n: 3, b }, P = E.parse(J), S = E.solveFrom(P), T = E.tech(P, S), M = E.metrics(P, S, T); return { n: 3, b, m: S.w, d: M.D, kk: E.TNAME[T] }; }).concat(s);
    const ds = s.map(x => x.d).sort((a, b) => a - b), ms = s.map(x => x.m).sort((a, b) => a - b);
    console.log(`L${l + 1} ${L.r} D ${ds[0]}–${ds[ds.length - 1]} taps ${ms[0]}–${ms[ms.length - 1]}`);
    return { g: L.g, r: L.r, s: s.map(slim) };
  });
  fs.writeFileSync(OUT('stages.json'), JSON.stringify({ v: 1, levels }));
}
// 変わり種: five rules × four steps of twenty, each step bigger and with more taps
const VR = {
  pond: [[5, [3, 5]], [6, [4, 7]], [6, [6, 9]], [7, [8, 12]]].map(([n, k]) => ({ n, k, pond: .14 })),
  dia: [[4, [2, 4]], [5, [3, 6]], [6, [5, 8]], [7, [7, 11]]].map(([n, k]) => ({ n, k, kx: 1 })),
  col3: [[3, [2, 3]], [4, [3, 5]], [5, [4, 7]], [6, [6, 9]]].map(([n, k]) => ({ n, k, q3: 1 })),
  time: [[4, [2, 4]], [5, [3, 5]], [5, [4, 7]], [6, [5, 8]]].map(([n, k]) => ({ n, k, T: [1, 3] })),
  mix: [[5, [3, 4]], [5, [4, 6]], [6, [5, 7]], [6, [6, 9]]].map(([n, k]) => ({ n, k, q3: 1, pond: .14 })),
};
const VKEYS = ['pond', 'dia', 'col3', 'time', 'mix'];
// time attack: seconds to beat — a few for each tap and for the size
const TL = J => Math.round(10 + J.m * 3 + J.n * 2);
function variants() {
  const sets = VKEYS.map(k => { const s = [];
    VR[k].forEach((cfg, t) => { const P = pool(Object.assign({ minQ: 30, maxKer: 8 }, cfg), 60, 'hotaru-v:1:' + k + ':' + t); if (P.length < 20) throw new Error(k + t + ' ' + P.length); s.push(...reorder(choose(P, 20))); });
    const out = s.map(slim); if (k === 'time') out.forEach(J => { J.tl = TL(J); });
    console.log(k, 'taps', Math.min(...out.map(x => x.m)) + '–' + Math.max(...out.map(x => x.m)));
    return { k, s: out }; });
  fs.writeFileSync(OUT('variants.json'), JSON.stringify({ v: 1, sets }));
}
function spread(P, n, tag) {   // n spread over the pool's difficulty (the middle), shuffled
  P.sort((a, b) => a.d - b.d); const lo = Math.floor(P.length * .06), hi = Math.ceil(P.length * .94), mid = P.slice(lo, hi), pick = [];
  for (let q = 0; q < n; q++) { const a = Math.floor(q * mid.length / n), b = Math.max(a + 1, Math.floor((q + 1) * mid.length / n)); pick.push(mid.slice(a, b).sort((x, y) => y.M.q - x.M.q)[0]); }
  const R = E.rng(E.hash(tag)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  return pick.map(slim);
}
function daily() {
  const out = { v: 1 };
  ['e', 'm', 'h'].forEach(t => { const P = pool(E.DAILY[t], 366 * 2, 'hotaru-daily:1:' + t); if (P.length < 366) throw new Error('daily ' + t + ' ' + P.length); out[t] = spread(P, 366, 'hotaru-daily:sh:' + t); console.log('daily', t, P.length); });
  fs.writeFileSync(OUT('daily.json'), JSON.stringify(out));
}
// a rule day: the tier's own daily (size, taps, technique) with the rule on (the time limit is a way of playing, not a rule: left out)
const DR = { pond: { pond: .14 }, dia: { kx: 1, T: null }, col3: { q3: 1, T: null }, mix: { q3: 1, pond: .14, T: null } };
function dvar() {
  const out = { v: 1, m: {}, h: {} }, PL = E.DVAR_PLAN[E.DVAR_PLAN.length - 1];
  ['m', 'h'].forEach(t => PL[t].forEach(r => { const cfg = Object.assign({}, E.DAILY[t], DR[r], { minQ: 30 }); if (r !== 'pond') cfg.T = null; else cfg.T = null;
    const P = pool(cfg, 32 * 3, 'hotaru-dvar:1:' + t + ':' + r); if (P.length < 32) throw new Error('dvar ' + t + r + ' ' + P.length); out[t][r] = spread(P, 32, 'hotaru-dvar:sh:' + t + r); console.log('dvar', t, r, P.length); }));
  fs.writeFileSync(OUT('daily-var.json'), JSON.stringify(out));
}
const what = process.argv[2] || 'all';
// the order fixes the seen-set: stages first, then the variants, the dailies, the rule days
if (what === 'all' || what === 'stages') stages();
else { const S = JSON.parse(fs.readFileSync(OUT('stages.json'), 'utf8')); S.levels.forEach(L => L.s.forEach(J => SEEN.add(key(J)))); }
if (what === 'all' || what === 'variants') variants();
else if (fs.existsSync(OUT('variants.json'))) JSON.parse(fs.readFileSync(OUT('variants.json'), 'utf8')).sets.forEach(S => S.s.forEach(J => SEEN.add(key(J))));
if (what === 'all' || what === 'daily') daily();
if (what === 'all' || what === 'dvar') dvar();
