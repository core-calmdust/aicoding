#!/usr/bin/env node
/* ゼロイチならべ — 今日の問題の変わり種 (zeroone/daily-var.json; the puzzle portals' rule: ふつう / むずかしい take a variant rule some days
   of the week). shared/dailyvar.js decides which days and which rule (engine.js DVAR_PLAN); this builds the puzzles those days draw
   from: per tier and rule a pool of PER (the j-th time a rule comes takes puzzle j). The rules that change how a puzzle is read — eq
   イコール・ノット · bx ブロック · rg いびつブロック · mix ブロック＋記号 (the time limit is a way of playing and stays out). Each puzzle is
   the tier's own daily (the same size and techniques: engine.js DAILY) with the rule on, kept to the same checks as the sets and to the
   D band of the ordinary daily of the tier (measured on 40 days: ふつう 8.2〜10.4, むずかしい 10.4〜12). Own seeds. Spread over the
   band, then shuffled.   node zeroone/tools/gen-daily-var.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 32, POOL = 3;
const BX = { 8: [4, 2], 10: [5, 2] };
const RULE = {
  eq: w => ({ mk: .45, needMk: 3 }),
  bx: w => ({ bx: BX[w] }),
  rg: w => ({ bx: BX[w], rg: 1 }),
  mix: w => ({ bx: BX[w], mk: .3, needMk: 2 }),
};
const BAND = { m: [8.2, 10.4], h: [10.4, 12] };
const key = J => J.p + ':' + (J.m || []).join(',') + ':' + (J.rg || '');
function build(tier, rule) {
  const T = E.DAILY[tier], cfg = Object.assign({}, T, { maxDepth: 14, minQ: 60 }, RULE[rule](T.w));
  const pool = [], seen = new Set(), [lo, hi] = BAND[tier];
  for (let k = 0; pool.length < PER * POOL && k < 6000; k++) {
    const J = E.generate(E.hash('zeroone-dvar:1:' + tier + ':' + rule + ':' + k), Object.assign({ sym: k % 3 === 0 }, cfg), 4); if (!J) continue;
    const kk = key(J); if (seen.has(kk)) continue;
    if (J.d < lo || J.d > hi) continue;
    seen.add(kk); pool.push(J);
  }
  if (pool.length < PER) throw new Error('not enough puzzles ' + tier + ' ' + rule + ': ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const Rn = E.rng(E.hash('zeroone-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Rn() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'pool', pool.length, 'D', pick.map(J => J.d).sort((a, b) => a - b).map(d => d.toFixed(1)).join(' '));
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P, { maxT: 5, maxDepth: 14 }), o = Object.assign({}, J); o.tm = Q.target(P, L); return o; });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
['m', 'h'].forEach(t => PLAN[t].forEach(r => JOBS.push([t, r])));
const out = { v: 1, m: {}, h: {} }, cpu = Math.max(1, require('os').cpus().length - 1);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => b += d); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  const file = path.join(__dirname, '..', 'daily-var.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', fs.statSync(file).size, 'bytes');
});
