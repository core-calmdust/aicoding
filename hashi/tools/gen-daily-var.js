#!/usr/bin/env node
/* 橋をかけろ — 今日の問題の変わり種 (hashi/daily-var.json; 2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーの
   ふつう〜難しいに取り入れて欲しい」). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which one (engine.js
   DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule comes takes puzzle j).
   The rules of the 変わり種 sets that change how a puzzle is read — mb3 三本橋 · nl ループなし · q はてな島 · mix 三本橋＋はてな (the
   time-limit set is a way of playing, not a rule, and stays out). Each puzzle is the tier's own daily (the same sea, islands and
   techniques: engine.js DAILY) with the rule on, kept to the same checks as the sets (one solution, solved by engine.solveLogic, quality,
   the rule really there: a triple bridge for mb3 / mix, a hidden number for q / mix) and to the D band of the ordinary daily of the tier
   (ふつう 4.4〜7.4, むずかしい 7〜9). Own seeds: none of them is a set's puzzle. Spread over the band, then shuffled.
   node hashi/tools/gen-daily-var.js */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 32, POOL = 3;
const RULE = {
  mb3: { mb: 3, p2: .5, extra: .45 },
  nl: { nl: 1, p2: .45, extra: 0 },
  q: { p2: .42, extra: .45, hide: n => 2 + Math.round(n / 8) },
  mix: { mb: 3, p2: .5, extra: .45, hide: n => 1 + Math.round(n / 9) },
};
const BAND = { m: [4.4, 7.4], h: [7, 9] };
const key = J => J.w + 'x' + J.h + ':' + J.i.map(p => p.join(',')).sort().join(';');
function build(tier, rule) {
  const T = E.DAILY[tier], R = RULE[rule], cfg = Object.assign({}, T, { p2: R.p2, extra: R.extra, budget: 120000 });
  if (R.mb) cfg.mb = R.mb; if (R.nl) cfg.nl = 1; if (R.hide) cfg.hide = R.hide(T.n[0]);
  const pool = [], seen = new Set(), [lo, hi] = BAND[tier];
  for (let k = 0; pool.length < PER * POOL && k < 20000; k++) {
    const J = E.generate(E.hash('hashi-dvar:1:' + tier + ':' + rule + ':' + k), cfg, 30); if (!J) continue;
    const kk = key(J); if (seen.has(kk)) continue;
    if (J.d < lo || J.d > hi || J.q < 55) continue;
    if (R.hide && !J.i.some(p => p[2] === 0)) continue;
    if (R.mb) { const P = E.parse(J), sol = E.solve(P); if (!sol || !sol.some(v => v === 3)) continue; }
    seen.add(kk); pool.push(J);
  }
  if (pool.length < PER) throw new Error('not enough puzzles ' + tier + ' ' + rule + ': ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const Rn = E.rng(E.hash('hashi-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Rn() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'pool', pool.length, 'D', pick.map(J => J.d).sort((a, b) => a - b).join(' '));
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P), o = { w: J.w, h: J.h, i: J.i, d: J.d, q: J.q, k: J.k }; if (J.mb) o.mb = J.mb; if (J.nl) o.nl = 1; o.tm = Q.target(P, L); return o; });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
['m', 'h'].forEach(t => PLAN[t].forEach(r => JOBS.push([t, r])));
const out = { v: 1, m: {}, h: {} }, cpu = Math.max(1, require('os').cpus().length - 1);
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  const file = path.join(__dirname, '..', 'daily-var.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', fs.statSync(file).size, 'bytes');
});
