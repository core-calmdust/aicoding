#!/usr/bin/env node
/* すうじループ — the small boards (5×4 and 6×4), 2026-12-06 ユーザー「簡単問題は4x4がいいかも（そう言うステージも作る）」→「4x4だとイージーすぎる
   かもななで5x4 6x4とかのちょっとコンパクトので良いかも」→「入門をLEVEL1にする」.
     node slither/tools/gen-small.js [--seed N]
   - LEVEL 1 「ちいさな輪」: 15 stages, 5×4 (stages 1–8: the first two by counting alone) then 6×4 (9–15), D rising, fun ≥ 45, no two in a
     row alike (tools/sim.js). It goes in FRONT of stages.json's levels (the LEVEL 1–20 before become 2–21; app.js moves the saves).
     A level made by this tool has intro: 1, and running it again replaces it (it never adds a second one).
   - today's puzzle かんたん from the release of the new puzzles (app.js NEW_FROM): daily.json e3 — 120 puzzles, 60 of each size,
     dealt so the days alternate 5×4 / 6×4 (dailyIndex(date, 'e3', 120): an even day of the cycle a 5×4, an odd day a 6×4), none of
     them a LEVEL 1 stage. (e2: the first small boards, 2026-12-07 until then, kept for those days.)
   (2026-12-07 ユーザー「最初からハードルが高い」) both are made from their entrances (tools/hooklib.js, band 'intro'); run this after
   tools/gen-hooks.js pick.
   Every puzzle: exactly one answer (a plain search with the counting rules, as tools/uniq.js) and solved by the tiered solver up to
   grade 2 (counting and corner shapes: no colouring, no supposing). gen-stages.js build writes stages.json / daily.json anew from its
   candidate boxes: run this tool after it. */
const E = require('../engine.js'), fs = require('fs'), path = require('path'), HL = require('./hooklib.js');
const SIMF = require('./sim.js'), tooAlike = (a, b) => a && b && (SIMF.clue(a, b) > .72 || SIMF.loop(a, b) > .5);
const DIR = path.join(__dirname, '..'), args = process.argv.slice(2), seed0 = +(args[args.indexOf('--seed') + 1] || 0) || 0;

function uniq(P) {
  const count = (tier, budget) => { let found = 0, nodes = 0, over = false;
    const rec = S0 => { if (found >= 2 || over) return; if (++nodes > budget) { over = true; return; }
      const r = E.run(P, S0, tier); if (r === 'x') return; if (r === 'solved') { found++; return; }
      let e = -1; for (let i = 0; i < S0.E.length; i++) if (S0.E[i] === 0) { e = i; break; }
      for (const v of [1, 2]) { const T = E.cloneState(S0); T.E[e] = v; rec(T); } };
    rec(E.newState(P)); return over ? -1 : found; };
  const n = count(1, 20000); return n >= 0 ? n : count(2, 400000);
}
// ★3 target time (tenths of a second), as gen-stages.js par()
function par(c) { const P = E.parse(c), sol = E.solution(P); let L = 0; for (const v of sol) L += v; const n = c.n || [0, 0, 0, 0, 0];
  return Math.round((4 + L * .95 + (n[1] || 0) * .25 + (n[2] || 0) * 1.6 + (n[3] || 0) * 5 + (n[4] || 0) * 13) * 10); }
const slim = c => ({ w: c.w, h: c.h, c: c.c, s: c.s, g: c.g, d: +c.D.toFixed(1), q: c.fun, tm: par(c) });

function cands(w, h, want, tag) {
  const cache = path.join(require('os').tmpdir(), `slither-small3-${tag}-${w}x${h}-${seed0}-${want}.json`);
  if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, 'utf8'));
  // (2026-12-07) made from their entrances (tools/hooklib.js, band 'intro': a 0 or a 0 beside a 3 / two 3s, entrances over the board)
  const out = [], seen = new Set(); let i = 0;
  while (out.length < want && i < want * 6) {
    const p = HL.make(w, h, 'intro', `small:${tag}:${seed0}:${i++}`, { g: [1, 2], tries: 200 });
    if (!p || seen.has(p.c) || (p.fun < 45 && p.g !== 1)) continue;
    seen.add(p.c); out.push(p);
  }
  fs.writeFileSync(cache, JSON.stringify(out)); return out;
}
// n from a pool, spread over a D band (lo..hi as shares of the pool sorted by D), the most fun in each slice, none alike the one before
function spread(pool, n, lo, hi, prev) {
  const P = pool.slice().sort((a, b) => a.D - b.D), a = Math.floor(P.length * lo), b = Math.floor(P.length * hi), band = P.slice(a, b), out = [];
  for (let i = 0; i < n; i++) {
    const s0 = Math.floor(i * band.length / n), s1 = Math.max(s0 + 1, Math.floor((i + 1) * band.length / n));
    let best = null; for (let j = s0; j < s1; j++) { const c = band[j]; if (c.used || tooAlike(out[out.length - 1] || prev, c)) continue; if (!best || c.fun > best.fun) best = c; }
    if (!best) best = band.find(c => !c.used && !tooAlike(out[out.length - 1] || prev, c)) || band.find(c => !c.used);
    best.used = true; out.push(best);
  }
  return out;
}

const t0 = Date.now();
const p54 = cands(5, 4, 500, 'a'), p64 = cands(6, 4, 300, 'b');
// two counting-only openers (grade 1, 5×4: rare — about 1 in 80 boards — so they come from the same pool; the most fun two)
const g1 = p54.filter(c => c.g === 1);
console.log('candidates 5x4', p54.length, '6x4', p64.length, 'grade 1', g1.length, 'fun', g1.map(c => c.fun).join(','), ((Date.now() - t0) / 1000).toFixed(0) + 's');
g1.sort((a, b) => b.fun - a.fun);
const open = [g1[0], g1.slice(1).find(c => !tooAlike(g1[0], c))];
const lv = open.concat(spread(p54.filter(c => c.g === 2), 6, .05, .45, open[1]));
lv.push(...spread(p64.filter(c => c.g === 2), 7, .05, .4, lv[lv.length - 1]));
// D rising inside each size (the openers stay first)
const mid = lv.slice(2, 8).sort((a, b) => a.D - b.D), end = lv.slice(8).sort((a, b) => a.D - b.D);
let L1 = [lv[0], lv[1], ...mid, ...end];
for (let i = 1; i < L1.length; i++) if (tooAlike(L1[i - 1], L1[i])) for (let j = i + 1; j < L1.length && L1[j].w === L1[i].w; j++) { const A = L1.slice(); [A[i], A[j]] = [A[j], A[i]]; if (!tooAlike(A[i - 1], A[i]) && !tooAlike(A[i], A[i + 1])) { L1 = A; break; } }
const inL1 = new Set(L1.map(c => c.c));

// today's かんたん from 12/07: 60 + 60, alternating by the day of the cycle
const N = 120, pick = (pool) => spread(pool.filter(c => !inL1.has(c.c) && c.g === 2), N / 2, .0, .7, null);
const A54 = pick(p54), A64 = pick(p64), order = [];
for (let d = 0; d < N; d++) order.push(E.dailyIndex(new Date(Date.UTC(2026, 0, 1) + d * 864e5).toISOString().slice(0, 10), 'e3', N));
const E2 = new Array(N); order.forEach((ix, d) => { E2[ix] = (d % 2 ? A64 : A54)[d >> 1]; });

const ST = JSON.parse(fs.readFileSync(path.join(DIR, 'stages.json'), 'utf8'));
if (ST.levels[0] && ST.levels[0].intro) ST.levels.shift();
ST.levels.unshift({ s: L1.map(c => HL.slim(c)), g: 2, w: 6, h: 4, r: '', intro: 1 });
fs.writeFileSync(path.join(DIR, 'stages.json'), JSON.stringify(ST));
const DL = JSON.parse(fs.readFileSync(path.join(DIR, 'daily.json'), 'utf8'));
DL.e3 = E2.map(c => HL.slim(c));
fs.writeFileSync(path.join(DIR, 'daily.json'), JSON.stringify(DL));
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
console.log('LEVEL 1', L1.map(c => `${c.w}x${c.h} g${c.g} D${c.D.toFixed(1)} q${c.fun}`).join(' | '));
console.log('LEVEL 1 median D', med(L1.map(c => c.D)).toFixed(2), '· old LEVEL 1 (now 2) median', med(ST.levels[1].s.map(x => x.d)));
console.log('daily e3', E2.length, 'median D', med(E2.map(c => c.D)).toFixed(2), '· e (5×5) median', med(DL.e.map(x => x.d)), '· m', med(DL.m.map(x => x.d)));
