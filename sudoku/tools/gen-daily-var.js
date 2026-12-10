#!/usr/bin/env node
/* まいにち数独 — 今日の問題の変わり種 (sudoku/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーの
   ふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a variant and which one (app.js
   DVAR_PLAN); this builds the puzzles those days draw from: per tier and variant a pool of PER (the j-th time a variant comes takes
   puzzle j, round the pool again after PER). ふつう = level 2 and むずかしい = level 3 of engine.grade, the levels of the ordinary daily
   (puzzles.json daily.medium / daily.hard). Made like the 変わり種 sets (build_variants.js / build_variants2.js: the same makers and
   grading, a single solution), with their own seeds (none is a set's puzzle), and the variant has to matter: a puzzle that is already
   unique as a standard sudoku is dropped (jigsaw and killer change the board itself). Spread over the level's score, then shuffled.
   node sudoku/tools/gen-daily-var.js [type…]  (one process per type) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), V = require('./variant_gen.js'), G = require('./variant_gen2.js');
const PER = 20, ENOUGH = 2;
const TYPES = ['x', 'hyper', 'jigsaw', 'oddeven', 'killer', 'ineq', 'antiknight', 'kropki', 'thermo', 'arrow'];
const CAP = { x: 4000, hyper: 4000, jigsaw: 4000, oddeven: 4000, killer: 1500, ineq: 3000, antiknight: 6000, kropki: 20000, thermo: 6000, arrow: 12000 };
// clue floors aimed at level 2 / level 3 (as the sets' builders)
const FLOOR = { 2: [26, 24, 22], 3: [22, 0, 0] };
const FLOOR2 = { ineq: { 2: [0, 4], 3: [0, 2] }, antiknight: { 2: [21, 25], 3: [17, 22] }, kropki: { 2: [8, 20], 3: [0, 8] }, thermo: { 2: [17, 22], 3: [0, 18] }, arrow: { 2: [18, 26], 3: [0, 20] } };
function build(type) {
  const rng = E.mulberry32(E.hashStr('sudoku-dvar:1:' + type)), b = { 2: [], 3: [] }, seen = new Set(), t0 = Date.now();
  const want = l => b[l].length < PER * ENOUGH;
  const minFor = () => { const miss = [2, 3].filter(want), l = miss[(rng() * miss.length) | 0] || 3; if (FLOOR2[type]) { const [lo, hi] = FLOOR2[type][l]; return lo + ((rng() * (hi - lo + 1)) | 0); } const f = FLOOR[l]; return f[(rng() * f.length) | 0]; };
  let n = 0;
  for (; (want(2) || want(3)) && n < CAP[type]; n++) {
    E.setVariant(null);
    const item = {}; let p, spec = { type };
    if (type === 'killer') {
      const big = [[2, 0.2], [3, 0.3], [4, 0.3], [5, 0.2]], { cages } = V.killerPuzzle(rng, rng() < 0.5 ? big : undefined);
      spec.cages = cages; item.c = cages; E.setVariant(spec); p = new Array(81).fill(0);
    } else if (type === 'oddeven') {
      const fullG = E.randomFull(rng), nPar = 20 + ((rng() * 16) | 0), par = new Array(81).fill(0);
      for (const i of E.shuffle([...Array(81).keys()], rng).slice(0, nPar)) par[i] = fullG[i] % 2 ? 1 : 2;
      spec.parity = par; item.e = par.join(''); E.setVariant(spec); p = V.dig(fullG, rng, { minClues: minFor(), symmetric: true });
    } else if (type === 'jigsaw') {
      const j = V.jigsawRegions(rng); spec.regions = j.regions; item.r = j.regions.join(''); E.setVariant(spec); p = V.dig(j.full, rng, { minClues: minFor(), symmetric: true, nodeLimit: 200000 });
    } else if (type === 'x' || type === 'hyper') {
      E.setVariant(spec); p = V.dig(E.randomFull(rng), rng, { minClues: minFor(), symmetric: true, nodeLimit: 200000 });
    } else {
      let sol = E.randomFull(rng);
      if (type === 'ineq') spec.ineq = item.g = G.ineqSigns(sol);
      else if (type === 'kropki') spec.dots = item.w = G.kropkiDots(sol);
      else if (type === 'thermo') spec.thermos = item.t = G.thermos(sol, rng);
      else if (type === 'arrow') spec.arrows = item.a = G.arrows(sol, rng);
      E.setVariant(spec); if (type === 'antiknight') sol = V.randomSolution(rng);
      p = V.dig(sol, rng, { minClues: minFor(), symmetric: true, nodeLimit: 30000 });
    }
    item.p = p.join('');
    const key = item.p + JSON.stringify([item.r, item.e, item.c, item.g, item.w, item.t, item.a]); if (seen.has(key)) continue; seen.add(key);
    if (E.solve(p, 2).count !== 1) continue;
    if (type !== 'jigsaw' && type !== 'killer') { E.setVariant(null); const std = E.solve(p, 2).count === 1; E.setVariant(spec); if (std) continue; }
    const g = E.grade(p); if (!g.solved || (g.level !== 2 && g.level !== 3) || !want(g.level)) continue;
    item.lv = g.level; item.score = g.score; b[g.level].push(item);
    if (n % 500 === 499) console.error(type, n + 1, b[2].length + '/' + b[3].length, ((Date.now() - t0) / 1000) | 0, 's');
  }
  E.setVariant(null);
  console.error(type, 'attempts', n, 'lv2', b[2].length, 'lv3', b[3].length, ((Date.now() - t0) / 1000) | 0, 's');
  const out = {};
  [[2, 'm'], [3, 'h']].forEach(([l, k]) => {
    const a = b[l].sort((x, y) => x.score - y.score); if (a.length < PER) throw new Error(`not enough ${type} lv${l}: ${a.length}`);
    const pick = Array.from({ length: PER }, (_, i) => a[Math.round(i * (a.length - 1) / (PER - 1))]);
    const R = E.mulberry32(E.hashStr('sudoku-dvar:shuffle:' + type + ':' + k)); for (let i = pick.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
    out[k] = pick.map(x => { const o = { p: x.p, lv: x.lv }; for (const q of ['r', 'e', 'c', 'g', 'w', 't', 'a']) if (x[q]) o[q] = x[q]; return o; });
  });
  return out;
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3]))); return; }
const only = process.argv.slice(2), JOBS = TYPES.filter(t => !only.length || only.includes(t));
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} }, cpu = Math.max(1, require('os').cpus().length);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const t = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) { console.error('FAILED', t); return ok(); } const r = JSON.parse(b); out.m[t] = r.m; out.h[t] = r.h; fs.writeFileSync(file, JSON.stringify(out) + '\n'); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => { console.log('daily-var.json', Object.keys(out.m).join(','), fs.statSync(file).size, 'bytes'); });
