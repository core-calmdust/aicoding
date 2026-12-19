#!/usr/bin/env node
/* まぜまぜポーション — 今日の問題の変わり種 (daily-var.json). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and which
   (engine.js DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule comes takes
   puzzle j). The tier's own colours (engine.js DAILY, a little fewer for the harder rules) with the rule on (tools/vrules.js), q ≥ 70.
   node puzzle/potion/tools/gen-daily-var.js */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const V = require(path.join(__dirname, 'vrules.js'));
const G = require(path.join(__dirname, 'gen-stages.js'));
const PER = 32, POOL = 2, MINQ = 70;
const KOF = { m: { lim: 7, size: 6, one: 6 }, h: { lim: 9, size: 7, one: 7, mix: 7 } };
function build(tier, rule) {
  const cfg = V.RULE[rule](KOF[tier][rule]), pool = [], seen = new Set(), step = tier === 'm' ? 1 : 2;
  for (let k = 0; pool.length < PER * POOL && k < 20000; k++) {
    const J = E.generate(E.hash('potion-dvar:1:' + tier + ':' + rule + ':' + k), cfg, 4); if (!J || J.q < MINQ) continue;
    const kk = G.key(J); if (seen.has(kk) || !V.uses(rule, J)) continue;
    delete J.M; seen.add(kk); pool.push(J);
  }
  if (pool.length < PER) throw new Error('not enough puzzles ' + tier + ' ' + rule + ': ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const Rn = E.rng(E.hash('potion-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Rn() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'pool', pool.length, 'q≥', Math.min(...pick.map(J => J.q)));
  return pick.map(J => { J.kk = E.LET[J.kk] || 'm'; return V.finish(rule, J, step); });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
['m', 'h'].forEach(t => PLAN[t].forEach(r => JOBS.push([t, r])));
const out = { v: 1, m: {}, h: {} }, cpu = 2;
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  const file = path.join(__dirname, '..', 'daily-var.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', fs.statSync(file).size, 'bytes');
});
