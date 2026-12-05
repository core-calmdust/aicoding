#!/usr/bin/env node
/* すうじループ — make the stages, the daily pools and the variant sets.
   node slither/tools/gen-stages.js cand [level|daily-e|…]   make candidates (saved in /tmp/slw/cand/<key>.jsonl, resumable)
   node slither/tools/gen-stages.js pick                    choose from the candidates → slither/stages.json, daily.json, variants.json
   Every candidate is solved to the end by the tiered solver (engine.js) and its solution count is checked by the plain search
   with tier-1 rules only (count(P, 2, 1) === 1). Quality: claude/slither-puzzle-quality.md. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const OUT = path.join(__dirname, '..');
const CAND = process.env.SLW_CAND || '/tmp/slw/cand';
fs.mkdirSync(CAND, { recursive: true });

// the 20 LEVELs (2026-12-04 レビュー: the median D climbs every LEVEL, no two LEVELs of the same design, the colours come in at
// LEVEL 4 and supposing at 14). Each LEVEL draws from candidate pools of one size and one grade (the pools of the first design,
// /tmp/slw/cand/L1…L20, and the new ones N…), inside a band of the pool's D order (win: from..to as fractions of the sorted pool).
// tiers: 1 counting · 2 no small loop + corner patterns · 3 inside / outside colours · 4 supposing (trial)
const POOLS = {   // the new pools (cand N6c …): [w, h, tier, grade]
  N6c: { w: 6, h: 6, tier: 3, g: [3, 3] }, N67: { w: 6, h: 7, tier: 2, g: [2, 2] }, N78: { w: 7, h: 8, tier: 2, g: [2, 2] }, N9t: { w: 9, h: 9, tier: 4, g: [4, 4], sparse: 1 }, N10t: { w: 10, h: 10, tier: 4, g: [4, 4], sparse: 1 },
  N911t: { w: 9, h: 11, tier: 4, g: [4, 4], sparse: 1 }, N1012t: { w: 10, h: 12, tier: 4, g: [4, 4], sparse: 1 },
};
const LEVELS = [   // (2026-12-05 ユーザー「もっと難易度を下げてもよい」: two more gentle grade-2 LEVELs early, the colours at 6, supposing at 16,
  // the last LEVELs no bigger than 9×11)
  { w: 5, h: 5, g: 2, from: ['L1'], intro: 4 },                         // 1 はじめの一歩 (4 counting-only teaching stages first)
  { w: 6, h: 6, g: 2, from: ['L2', 'L3'] },                             // 2
  { w: 6, h: 7, g: 2, from: ['N67'] },                                  // 3
  { w: 7, h: 7, g: 2, from: ['L4', 'L5'] },                             // 4
  { w: 7, h: 8, g: 2, from: ['N78'] },                                  // 5
  { w: 6, h: 6, g: 3, from: ['N6c'], r: 'c' },                          // 6 colours come in (a small board for the new idea)
  { w: 8, h: 8, g: 2, from: ['L6', 'L7'] },                             // 7
  { w: 7, h: 7, g: 3, from: ['L8'] },                                   // 8
  { w: 9, h: 9, g: 2, from: ['L9', 'L11', 'L13'], gf: 2 },              // 9
  { w: 8, h: 8, g: 3, from: ['L10'] },                                  // 10
  { w: 10, h: 10, g: 2, from: ['L12', 'L14', 'L16'], gf: 2 },           // 11
  { w: 9, h: 10, g: 3, from: ['L17'] },                                 // 12 (a mix of 2 and 3)
  { w: 9, h: 11, g: 3, from: ['L19'] },                                 // 13 (a mix of 2 and 3)
  { w: 9, h: 9, g: 3, from: ['L11', 'L13'], gf: 3 },                    // 14
  { w: 10, h: 10, g: 3, from: ['L14', 'L16'], gf: 3 },                  // 15
  { w: 7, h: 7, g: 4, from: ['L15'], r: 't' },                          // 16 supposing comes in (a small board)
  { w: 10, h: 12, g: 3, from: ['L20'] },                                // 17
  { w: 8, h: 8, g: 4, from: ['L18'] },                                  // 18
  { w: 9, h: 9, g: 4, from: ['N9t'] },                                  // 19
  { w: 9, h: 11, g: 4, from: ['N911t'] },                               // 20   (N10t, N1012t: made on 2026-12-04, no longer dealt)
];
// (the first design's specs, kept for `cand L<n>`: the pools above were made from them)
const OLD = [[5, 5, 2, [1, 2]], [6, 6, 2, [2, 2]], [6, 6, 2, [2, 2], 1], [7, 7, 2, [2, 2]], [7, 7, 2, [2, 2], 1], [8, 8, 2, [2, 2]], [8, 8, 2, [2, 2], 1], [7, 7, 3, [3, 3]], [9, 9, 2, [2, 2]], [8, 8, 3, [3, 3]],
  [9, 9, 3, [2, 3], 1], [10, 10, 2, [2, 2]], [9, 9, 3, [2, 3]], [10, 10, 3, [2, 3]], [7, 7, 4, [4, 4]], [10, 10, 3, [2, 3], 1], [9, 10, 3, [2, 3], 1], [8, 8, 4, [3, 4]], [9, 11, 3, [2, 3], 1], [10, 12, 3, [2, 3], 1]]
  .map(([w, h, tier, g, sparse]) => ({ w, h, tier, g, sparse }));
const PER = 30;
// today's puzzles (2026-12-05 ユーザー「デイリーが全体的に難しすぎ。今の『かんたん』が『ふつう』くらいでよい」): every tier one step
// down — かんたん a 5×5 (new pool D5), ふつう the former かんたん (6×6, pool De), むずかしい the former ふつう (8×8 with few numbers, pool Dm)
const DAILY = { e: { w: 5, h: 5, tier: 2, g: [2, 2] }, m: { w: 6, h: 6, tier: 2, g: [2, 2] }, h: { w: 8, h: 8, tier: 2, g: [2, 2], sparse: 1 } };
const DAILY_KEY = { e: 'D5', m: 'De', h: 'Dm' };   // (Dh: the 10×10 grade-3 pool of 2026-12-04, no longer dealt)
const DAILY_N = { e: 120, m: 120, h: 60 };
// variants: shaped boards (cells outside the shape are not part of the board), a time limit, very few numbers
const SHAPES = require('./shapes.js');
const VARS = {
  shape: { n: 30 },
  time: { n: 30, w: 6, h: 6, tier: 2, g: [2, 2] },
  few: { n: 30, w: 7, h: 7, tier: 4, g: [3, 4], sparse: 2 },
};

// the uniqueness check, independent of the tiered solver (as tools/uniq.js): a plain search with the counting rules; a search that
// grows past 4000 branches is counted again with tier 2 (corner pairs, no small loop: both sound), which keeps 10×10 boards quick
function uniqCount(P) {
  const count = (tier, budget) => {
    let found = 0, nodes = 0, over = false;
    const rec = S0 => { if (found >= 2 || over) return; if (++nodes > budget) { over = true; return; }
      const r = E.run(P, S0, tier); if (r === 'x') return; if (r === 'solved') { found++; return; }
      let e = -1; for (let i = 0; i < S0.E.length; i++) if (S0.E[i] === 0) { e = i; break; }
      for (const v of [1, 2]) { const T = E.cloneState(S0); T.E[e] = v; rec(T); } };
    rec(E.newState(P)); return { n: over ? -1 : found };
  };
  const c = count(1, 4000); return c.n >= 0 ? c : count(2, 200000);
}
function oneCand(spec, R, mask) {
  const w = spec.w, h = spec.h;
  const sym = mask ? 0 : (R() < .75 ? 2 : (w === h && R() < .4 ? 4 : 1));
  const frac = spec.sparse ? .48 + R() * .17 : .42 + R() * .2;
  const p = E.generate(w, h, R, { tier: spec.tier, sym, frac, wig: spec.sparse ? 4 : 3, mask });
  if (!p) return null;
  if (p.g < spec.g[0] || p.g > spec.g[1]) return null;
  const P = E.parse(p);
  const cnt = uniqCount(P);
  if (cnt.n !== 1) { console.error('NOT UNIQUE', JSON.stringify(p)); return null; }
  const m = E.metrics(P, p.st);
  return { w, h, c: p.c, s: p.s, g: p.g, D: m.D, fun: m.fun, cl: m.clues, n: m.n, e: m.e, sym };
}
function teach(R) {   // LEVEL 1 openers: counting only, many numbers, a loop that is easy to see
  for (;;) { const p = E.generate(5, 5, R, { tier: 1, sym: 2, frac: .4 + R() * .15, wig: 2 }); if (p && p.g === 1) { const P = E.parse(p); if (E.count(P, 2, 1).n === 1) { const m = E.metrics(P, p.st); return { w: 5, h: 5, c: p.c, s: p.s, g: 1, D: m.D, fun: m.fun, cl: m.clues, n: m.n, e: m.e, sym: 2 }; } } }
}

function candidates(key, spec, want, seed0, maskOf) {
  const file = path.join(CAND, key + '.jsonl');
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).length : 0;
  let seed = seed0 + have * 7919 + 1 + (+process.env.SLW_SEED || 0) * 1000003, made = have, t0 = Date.now(), tries = 0;
  while (made < want) {
    const R = E.rng(E.hash(key + ':' + (seed++)));
    const mask = maskOf ? maskOf(R) : '';
    tries++;
    const c = key === 'teach' ? teach(R) : oneCand(mask ? Object.assign({}, spec, { w: mask.w, h: mask.h }) : spec, R, mask ? mask.m : '');
    if (!c) continue;
    if (mask) c.t = mask.t;
    fs.appendFileSync(file, JSON.stringify(c) + '\n'); made++;
    if (made % 10 === 0) console.log(key, made + '/' + want, ((Date.now() - t0) / 1000).toFixed(0) + 's', 'tries', tries);
  }
}

function load(key) { const f = path.join(CAND, key + '.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []; }

// ★3 target time (seconds) from the work: reading, tracing the loop, and the thinking each technique needs
function par(c) {
  const P = E.parse(c), sol = E.solution(P); let L = 0; for (const v of sol) L += v;
  const n = c.n || [0, 0, 0, 0, 0];
  const s = 4 + L * .95 + (n[1] || 0) * .25 + (n[2] || 0) * 1.6 + (n[3] || 0) * 5 + (n[4] || 0) * 13;
  return Math.round(s * 10);   // tenths
}
// similarity of two puzzles (same size): the share of cells whose number (or blank) agrees
// how alike two puzzles are — their numbers and their answers' loops, also turned and mirrored (tools/sim.js)
const SIMF = require('./sim.js'), sim = SIMF.clue, simLoop = SIMF.loop;
const SIM = { clue: .72, loop: .5 };   // the limits for two stages in a row (tools/test.js checks the same)
const tooAlike = (a, b) => a && b && (sim(a, b) > SIM.clue || simLoop(a, b) > SIM.loop);

// pick N from candidates: fun ≥ floor, D rising over the level with a saw-tooth (every 5th a little harder, then a breath)
function pickLevel(cands, N, floor, opts = {}) {
  if (opts.pref) cands = cands.map(c => Object.assign({}, c, { fun0: c.fun, fun: c.fun + (c.g === opts.pref ? 12 : 0) }));
  let pool = cands.filter(c => c.fun >= floor);
  if (pool.length < N) pool = cands.slice().sort((a, b) => b.fun - a.fun).slice(0, Math.max(N, pool.length));
  // unique by clue string
  const seen = new Set(); pool = pool.filter(c => { if (seen.has(c.c)) return false; seen.add(c.c); return true; });
  pool.sort((a, b) => a.D - b.D);
  // take N spread over the D range, preferring the most fun in each slice
  const out = [], used = new Set();
  for (let i = 0; i < N; i++) {
    const lo = Math.floor(i * pool.length / N), hi = Math.max(lo + 1, Math.floor((i + 1) * pool.length / N));
    let best = -1, bs = -1;
    for (let j = lo; j < hi; j++) { if (used.has(j)) continue; const c = pool[j]; const prev = out[out.length - 1], s = c.fun - (prev ? sim(prev, c) * 30 + simLoop(prev, c) * 40 : 0); if (s > bs) { bs = s; best = j; } }
    if (best < 0) for (let j = 0; j < pool.length; j++) if (!used.has(j)) { best = j; break; }
    used.add(best); out.push(pool[best]);
  }
  out.sort((a, b) => a.D - b.D);
  // saw-tooth: in each block of five, put the hardest of the block 4th (a small peak) and the easiest 5th (a breath)
  if (opts.saw !== false) for (let b = 0; b + 5 <= out.length; b += 5) {
    if (b === 0 && opts.keepStart) continue;
    const blk = out.slice(b, b + 5); const s = blk.slice().sort((x, y) => x.D - y.D);
    const order = [s[0], s[1], s[2], s[4], s[3]]; for (let k = 0; k < 5; k++) out[b + k] = order[k];
  }
  // no two in a row too alike: swap a stage with a later one of the same block of five (or the next block) until it fits
  for (let i = 1; i < out.length; i++) {
    if (!tooAlike(out[i - 1], out[i])) continue;
    for (let j = i + 1; j < Math.min(out.length, i + 6); j++) {
      const A = out.slice(); [A[i], A[j]] = [A[j], A[i]];
      if (!tooAlike(A[i - 1], A[i]) && !tooAlike(A[i], A[i + 1]) && !tooAlike(A[j - 1], A[j]) && !tooAlike(A[j], A[j + 1])) { out.splice(0, out.length, ...A); break; }
    }
  }
  return out;
}
const slim = (c, extra) => Object.assign({ w: c.w, h: c.h, c: c.c, s: c.s, g: c.g, d: +c.D.toFixed(1), q: c.fun, tm: par(c) }, c.t ? { t: c.t } : {}, extra || {});

const cmd = process.argv[2] || 'cand', arg = process.argv[3];
if (cmd === 'cand') {
  const mult = +(process.env.SLW_MULT || 3);
  const jobs = [];
  if (!arg || arg === 'teach') jobs.push(() => candidates('teach', null, 6, 11));
  OLD.forEach((L, i) => { if (arg === String(i + 1)) jobs.push(() => candidates('L' + (i + 1), L, Math.ceil(PER * mult), 1000 * (i + 1))); });
  Object.keys(POOLS).forEach((k, i) => { if (!arg || arg === k) jobs.push(() => candidates(k, POOLS[k], +process.env.SLW_WANT || 45, 90000 + i * 1000)); });
  for (const k of 'emh') if (!arg || arg === 'daily-' + k) jobs.push(() => candidates(DAILY_KEY[k], DAILY[k], +process.env.SLW_WANT || Math.ceil(DAILY_N[k] * 1.4), 50000 + k.charCodeAt(0) + (k === 'e' ? 7000 : 0)));
  for (const k in VARS) if (!arg || arg === 'var-' + k) {
    const V = VARS[k];
    if (k === 'shape') jobs.push(() => candidates('Vshape', { tier: 3, g: [2, 3] }, Math.ceil(V.n * 2), 70000, R => SHAPES.pick(R)));
    else jobs.push(() => candidates('V' + k, V, Math.ceil(V.n * 2.2), 80000 + k.length));
  }
  for (const j of jobs) j();
} else if (cmd === 'pick') {
  const levels = [];
  let prevMed = 0;
  LEVELS.forEach((L, i) => {
    // the pool: its candidates of the LEVEL's grade (or the grades the pool holds), in D order; the band moves up when the LEVEL
    // before ended higher, so the medians climb
    let cs = L.from.flatMap(load).filter(c => (L.gf ? c.g === L.gf : true) && c.fun >= 45);
    const seen = new Set(); cs = cs.filter(c => !seen.has(c.c) && seen.add(c.c)).sort((a, b) => a.D - b.D);
    const need = PER - (L.intro || 0);
    // the band: the lowest stretch of the pool whose median is above the LEVEL before (by at least .15), a little wider than
    // needed so that the most fun can be chosen inside it
    const med = a => a[a.length >> 1].D, bw = n => Math.min(cs.length - n, Math.max(need, Math.round(need * 1.6)));
    let from = 0; while (from + need < cs.length && med(cs.slice(from, from + bw(from))) <= prevMed + .15) from++;
    const band = cs.slice(from, from + bw(from));
    let picked;
    if (i === 0) {
      const tc = load('teach').sort((a, b) => b.cl - a.cl).slice(0, L.intro);
      picked = tc.concat(pickLevel(band, need, 40, { keepStart: true }));
    } else picked = pickLevel(band, need, 45, {});
    picked = picked.filter(Boolean).map(c => c.fun0 != null ? Object.assign({}, c, { fun: c.fun0 }) : c);
    if (picked.length < PER) console.error('LEVEL', i + 1, 'short', picked.length);
    const D = picked.map(c => c.D).sort((a, b) => a - b); prevMed = D[D.length >> 1];
    levels.push({ s: picked.map(c => slim(c)), g: L.g, w: L.w, h: L.h, r: L.r || '' });
  });
  fs.writeFileSync(path.join(OUT, 'stages.json'), JSON.stringify({ v: 1, levels }));
  const daily = {};
  for (const k of 'emh') {
    let cs = load(DAILY_KEY[k]).filter(c => c.fun >= 45); const seen = new Set(); cs = cs.filter(c => !seen.has(c.c) && seen.add(c.c));
    cs.sort((a, b) => a.D - b.D);
    let L = cs.length > DAILY_N[k] ? cs.filter((_, i) => i % (cs.length / DAILY_N[k]) < 1).slice(0, DAILY_N[k]) : cs;
    // the days in a row (dailyIndex: day d plays index (d·step + off) mod n) never bring two alike puzzles: swap until none
    const n = L.length, order = [];
    for (let d = 0; d < n; d++) order.push(E.dailyIndex(new Date(Date.UTC(2026, 0, 1) + d * 864e5).toISOString().slice(0, 10), k, n));
    for (let pass = 0; pass < 6; pass++) {
      let bad = 0;
      for (let d = 1; d < n; d++) {
        const a = L[order[d - 1]], b = L[order[d]]; if (!tooAlike(a, b)) continue; bad++;
        for (let t = 2; t < n; t++) { const d2 = (d + t) % n; if (d2 === 0) continue; const A = L.slice(); [A[order[d]], A[order[d2]]] = [A[order[d2]], A[order[d]]];
          const ok = dd => !tooAlike(A[order[(dd - 1 + n) % n]], A[order[dd]]) && !tooAlike(A[order[dd]], A[order[(dd + 1) % n]]);
          if (ok(d) && ok(d2)) { L = A; break; } }
      }
      if (!bad) break;
    }
    daily[k] = L.map(c => slim(c)); console.log('daily', k, daily[k].length, 'grade', JSON.stringify(daily[k].reduce((o, c) => (o[c.g] = (o[c.g] || 0) + 1, o), {})));
  }
  fs.writeFileSync(path.join(OUT, 'daily.json'), JSON.stringify({ v: E.DAILY_V, ...daily }));
  const sets = [];
  for (const k in VARS) {
    const cs = load('V' + k); if (!cs.length) { console.error('var', k, 'no candidates'); continue; }
    const picked = pickLevel(cs, VARS[k].n, 45, { saw: true });
    sets.push({ k, s: picked.map(c => slim(c, k === 'time' ? { tl: Math.round(par(c) / 10 * 1.25) } : null)) });
    console.log('var', k, picked.length);
  }
  fs.writeFileSync(path.join(OUT, 'variants.json'), JSON.stringify({ v: 1, sets }));
  // a summary
  levels.forEach((L, i) => { const D = L.s.map(x => x.d), q = L.s.map(x => x.q), g = L.s.map(x => x.g); console.log(`L${i + 1} ${L.w}x${L.h} n${L.s.length} D ${Math.min(...D)}–${Math.max(...D)} med ${D.slice().sort((a, b) => a - b)[D.length >> 1]} fun≥${Math.min(...q)} g ${[1, 2, 3, 4].map(t => g.filter(x => x === t).length).join('/')}`); });
}
