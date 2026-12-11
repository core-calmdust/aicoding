#!/usr/bin/env node
/* すうじループ — 今日の問題の変わり種 (slither/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーの
   ふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which one (engine.js
   DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule comes takes puzzle j).
   The rules of the 変わり種 sets (the time-limit set is a way of playing, not a rule, and stays out), made from their entrances like the
   sets (tools/hooklib.js make, the same bands and checks: one answer, solved by the tiered solver, the band's entrances):
     shape  かたち盤   a shaped board (tools/shapes.js) — ふつう grade 2 (D ≈ 6, as ふつう's 7×7), むずかしい grade 3 (D 6〜8)
     few    すくない数字 very few numbers — ふつう 6×6 grade 2〜3, むずかしい 7×7 grade 3 (D ≈ 8, a step over むずかしい's 8×8 at 7.3)
   Own seeds (none is a set's puzzle, nor a daily pool's), the most fun of each slice of the D order, then shuffled.
   node slither/tools/gen-daily-var.js [rule…]  (one process per tier·rule; むずかしい's few takes ~15 min) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), L = require('./hooklib.js'), SH = require('./shapes.js');
const PER = 32, WANT = 44;
const MK = {
  'm:shape': s => { const R = E.rng(E.hash('dvar-shape:m:' + s)), M = SH.pick(R); return L.make(M.w, M.h, 'shape', 'dvm:' + s, { mask: M, g: [2, 2], tries: 300 }); },
  'h:shape': s => { const R = E.rng(E.hash('dvar-shape:h:' + s)), M = SH.pick(R); return L.make(M.w, M.h, 'shape', 'dvh:' + s, { mask: M, g: [3, 3], tries: 300 }); },
  'm:few': s => L.make(6, 6, 'few', 'dvfm:' + s, { g: [2, 3], tries: 300 }),
  'h:few': s => L.make(7, 7, 'few', 'dvfh:' + s, { g: [3, 3], tries: 300 }),
};
const have = new Set();   // the clue strings already dealt elsewhere (stages, sets, daily pools)
{ const S = require('../stages.json'), V = require('../variants.json'), D = require('../daily.json');
  S.levels.forEach(l => l.s.forEach(x => have.add(x.c))); V.sets.forEach(s => s.s.forEach(x => have.add(x.c))); Object.values(D).forEach(a => Array.isArray(a) && a.forEach(x => have.add(x.c))); }
function build(tier, rule) {
  const mk = MK[tier + ':' + rule], cand = [], seen = new Set();
  for (let s = 0; cand.length < WANT && s < WANT * 12; s++) { const c = mk(s); if (!c || seen.has(c.c) || have.has(c.c) || c.fun < 50) continue; seen.add(c.c); cand.push(c); }
  if (cand.length < PER) throw new Error(`not enough puzzles ${tier} ${rule}: ${cand.length}`);
  cand.sort((a, b) => a.D - b.D);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * cand.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * cand.length / PER)); pick.push(cand.slice(a, b).sort((x, y) => y.fun - x.fun)[0]); }
  const R = E.rng(E.hash('slither-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'cand', cand.length, 'D', pick.map(c => c.D.toFixed(1)).sort().join(' '), 'g', pick.map(c => c.g).join(''));
  return pick.map(c => L.slim(c));
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const only = process.argv.slice(2), PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
['h', 'm'].forEach(t => PLAN[t].forEach(r => { if (!only.length || only.includes(r)) JOBS.push([t, r]); }));
const file = path.join(__dirname, '..', 'daily-var.json');
const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, m: {}, h: {} }, cpu = Math.max(1, require('os').cpus().length);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => { fs.writeFileSync(file, JSON.stringify(out) + '\n'); console.log('daily-var.json', fs.statSync(file).size, 'bytes'); });
