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

// the 20 LEVELs: [w, h, tier (the solver's highest technique allowed), grade wanted (min..max), D band hint, name key]
// tiers: 1 counting · 2 no small loop + corner patterns · 3 inside / outside colours · 4 supposing (trial)
const LEVELS = [
  { w: 5, h: 5, tier: 2, g: [1, 2], intro: 4 },        // 1 はじめの一歩 (4 counting-only teaching stages first)
  { w: 6, h: 6, tier: 2, g: [2, 2] },                  // 2
  { w: 6, h: 6, tier: 2, g: [2, 2], sparse: 1 },       // 3
  { w: 7, h: 7, tier: 2, g: [2, 2] },                  // 4
  { w: 7, h: 7, tier: 2, g: [2, 2], sparse: 1 },       // 5
  { w: 8, h: 8, tier: 2, g: [2, 2] },                  // 6
  { w: 8, h: 8, tier: 2, g: [2, 2], sparse: 1 },       // 7
  { w: 7, h: 7, tier: 3, g: [3, 3] },                  // 8 colours come in
  { w: 9, h: 9, tier: 2, g: [2, 2] },                  // 9
  { w: 8, h: 8, tier: 3, g: [3, 3] },                  // 10
  { w: 9, h: 9, tier: 3, g: [2, 3], sparse: 1 },       // 11
  { w: 10, h: 10, tier: 2, g: [2, 2] },                // 12
  { w: 9, h: 9, tier: 3, g: [2, 3], pref: 3 },         // 13
  { w: 10, h: 10, tier: 3, g: [2, 3], pref: 3 },       // 14
  { w: 7, h: 7, tier: 4, g: [4, 4] },                  // 15 supposing comes in
  { w: 10, h: 10, tier: 3, g: [2, 3], sparse: 1 },     // 16
  { w: 9, h: 10, tier: 3, g: [2, 3], pref: 3, sparse: 1 }, // 17
  { w: 8, h: 8, tier: 4, g: [3, 4], pref: 4 },         // 18
  { w: 9, h: 11, tier: 3, g: [2, 3], pref: 3, sparse: 1 }, // 19
  { w: 10, h: 12, tier: 3, g: [2, 3], pref: 3, sparse: 1 }, // 20
];
const PER = 30;
const DAILY = { e: { w: 6, h: 6, tier: 2, g: [2, 2] }, m: { w: 8, h: 8, tier: 2, g: [2, 2], sparse: 1 }, h: { w: 10, h: 10, tier: 3, g: [2, 3], sparse: 1 } };
const DAILY_N = { e: 120, m: 120, h: 60 };
// variants: shaped boards (cells outside the shape are not part of the board), a time limit, very few numbers
const SHAPES = require('./shapes.js');
const VARS = {
  shape: { n: 30 },
  time: { n: 30, w: 6, h: 6, tier: 2, g: [2, 2] },
  few: { n: 30, w: 7, h: 7, tier: 4, g: [3, 4], sparse: 2 },
};

function oneCand(spec, R, mask) {
  const w = spec.w, h = spec.h;
  const sym = mask ? 0 : (R() < .75 ? 2 : (w === h && R() < .4 ? 4 : 1));
  const frac = spec.sparse ? .48 + R() * .17 : .42 + R() * .2;
  const p = E.generate(w, h, R, { tier: spec.tier, sym, frac, wig: spec.sparse ? 4 : 3, mask });
  if (!p) return null;
  if (p.g < spec.g[0] || p.g > spec.g[1]) return null;
  const P = E.parse(p);
  const cnt = E.count(P, 2, 1);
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
function sim(a, b) { if (a.w !== b.w || a.h !== b.h) return 0; let k = 0; for (let i = 0; i < a.c.length; i++) if (a.c[i] === b.c[i]) k++; return k / a.c.length; }
// how alike two answers' loops are (same size): Jaccard of their line sets, also against the mirror / 180° turn of the other
const loopSet = c => { if (c._ls) return c._ls; const P = E.parse(c), sol = E.solution(P), set = new Set(); sol.forEach((v, e) => { if (v) set.add(e); }); return (c._ls = set); };
function simLoop(a, b) { if (a.w !== b.w || a.h !== b.h) return 0; const A = loopSet(a), B = loopSet(b); let k = 0; A.forEach(e => { if (B.has(e)) k++; }); return k / (A.size + B.size - k); }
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
  LEVELS.forEach((L, i) => { if (!arg || arg === String(i + 1)) jobs.push(() => candidates('L' + (i + 1), L, Math.ceil(PER * mult), 1000 * (i + 1))); });
  for (const k of 'emh') if (!arg || arg === 'daily-' + k) jobs.push(() => candidates('D' + k, DAILY[k], Math.ceil(DAILY_N[k] * 1.4), 50000 + k.charCodeAt(0)));
  for (const k in VARS) if (!arg || arg === 'var-' + k) {
    const V = VARS[k];
    if (k === 'shape') jobs.push(() => candidates('Vshape', { tier: 3, g: [2, 3] }, Math.ceil(V.n * 2), 70000, R => SHAPES.pick(R)));
    else jobs.push(() => candidates('V' + k, V, Math.ceil(V.n * 2.2), 80000 + k.length));
  }
  for (const j of jobs) j();
} else if (cmd === 'pick') {
  const levels = [];
  LEVELS.forEach((L, i) => {
    let cs = load('L' + (i + 1));
    if (process.env.SLW_DEV) for (let j = i; cs.length < PER && j >= 0; j--) cs = cs.concat(load('L' + j));
    let picked;
    if (i === 0) {
      const tc = load('teach').sort((a, b) => b.cl - a.cl).slice(0, L.intro);
      picked = tc.concat(pickLevel(cs, PER - L.intro, 40, { keepStart: true }));
    } else picked = pickLevel(cs, PER, i < 4 ? 45 : 50, { pref: L.pref });
    picked = picked.map(c => c.fun0 != null ? Object.assign({}, c, { fun: c.fun0 }) : c);
    if (picked.length < PER) console.error('LEVEL', i + 1, 'short', picked.length);
    levels.push({ s: picked.map(c => slim(c)), g: L.g[1], w: L.w, h: L.h, r: i === 7 ? 'c' : i === 14 ? 't' : '' });
  });
  // within a group (by the highest technique), the levels' sets go in order of their median D, so each group climbs steadily
  // (the slots — and the levels that bring a new technique, 8 and 15 — stay; only which set sits in which slot changes)
  { const med = L => { const d = L.s.map(x => x.d).sort((a, b) => a - b); return d[d.length >> 1]; }, grp = L => (L.g >= 4 ? 't' : L.g >= 3 ? 'c' : 'p');
    for (const g of ['p', 'c', 't']) { const idx = levels.map((L, i) => i).filter(i => grp(levels[i]) === g), sets = idx.map(i => levels[i]).sort((a, b) => med(a) - med(b));
      idx.forEach((i, k) => { levels[i] = Object.assign({}, sets[k], { r: i === 7 ? 'c' : i === 14 ? 't' : '' }); }); } }
  fs.writeFileSync(path.join(OUT, 'stages.json'), JSON.stringify({ v: 1, levels }));
  const daily = {};
  for (const k of 'emh') { const cs = load('D' + k).filter(c => c.fun >= 45).sort((a, b) => a.D - b.D); daily[k] = (cs.length > DAILY_N[k] ? cs.filter((_, i) => i % (cs.length / DAILY_N[k]) < 1).slice(0, DAILY_N[k]) : cs).map(c => slim(c)); console.log('daily', k, daily[k].length); }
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
