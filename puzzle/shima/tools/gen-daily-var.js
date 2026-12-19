#!/usr/bin/env node
/* なみまのしまじま — 今日の問題の変わり種 (shima/daily-var.json). shared/dailyvar.js decides which days ふつう / むずかしい take a rule and
   which one (engine.js DVAR_PLAN); this builds the puzzles those days draw from: per tier and rule a pool of PER (the j-th time a rule
   comes takes puzzle j). Each puzzle is the tier's own daily (engine.js DAILY: the same size and techniques) with the rule on —
   ハテナ hatena · しかくいしま rect · はなれじま hanare · まぜこぜ mix (the time limit is a way of playing, not a rule, and stays out) —
   kept to one answer, a person's techniques, quality q ≥ 70, and the rule really there. Own seeds; spread over the difficulty, then
   shuffled.
   node shima/tools/gen-daily-var.js */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 32, POOL = 2, MINQ = 70;
const RULE = {
  hatena: n => ({ hat: Math.max(2, n - 4), hatMin: n >= 8 ? 2 : 1 }),
  rect: () => ({ rc: 1 }),
  hanare: () => ({ hn: 1, frac: .36 }),
  mix: n => ({ hn: 1, frac: .36, hat: Math.max(2, n - 4), hatMin: n >= 8 ? 2 : 1 }),
};
const hats = J => J.c.filter(c => !c[1]).length;
const uses = (r, J) => r === 'hatena' ? hats(J) >= 1 : r === 'rect' ? !!J.rc : r === 'hanare' ? !!J.hn : !!J.hn && hats(J) >= 1;
const key = J => [J.n, J.rc || 0, J.hn || 0, JSON.stringify(J.c)].join('|');
function build(tier, rule) {
  const T = E.DAILY[tier], cfg = Object.assign({ iters: 160 }, T, RULE[rule](T.n), { minQ: MINQ }), pool = [], seen = new Set();
  for (let k = 0; pool.length < PER * POOL && k < 40000; k++) {
    const J = E.generate(E.hash('shima-dvar:1:' + tier + ':' + rule + ':' + k), cfg, 4); if (!J) continue;
    const kk = key(J); if (seen.has(kk) || !uses(rule, J)) continue;
    delete J.M; seen.add(kk); pool.push(J);
  }
  if (pool.length < PER) throw new Error('not enough puzzles ' + tier + ' ' + rule + ': ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const Rn = E.rng(E.hash('shima-dvar:shuffle:' + tier + ':' + rule)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(Rn() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  console.error(tier, rule, 'pool', pool.length, 'q≥', Math.min(...pick.map(J => J.q)));
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P), o = { n: J.n, c: J.c, d: J.d, q: J.q, kk: E.kkLetter(J.kk) };
    ['rc', 'hn'].forEach(f => { if (J[f]) o[f] = J[f]; }); o.tm = Q.target(P, L); return o; });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3], process.argv[4]))); return; }
const PLAN = E.DVAR_PLAN[E.DVAR_PLAN.length - 1], JOBS = [];
['m', 'h'].forEach(t => PLAN[t].forEach(r => JOBS.push([t, r])));
const out = { v: 1, m: {}, h: {} }, cpu = +(process.env.JOBS || Math.max(1, require('os').cpus().length - 1));
let at = 0;
const run = () => { if (at >= JOBS.length) return Promise.resolve(); const [t, r] = JOBS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', t, r], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(t + ' ' + r)); out[t][r] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, JOBS.length) }, run)).then(() => {
  const file = path.join(__dirname, '..', 'daily-var.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  console.log('daily-var.json', fs.statSync(file).size, 'bytes');
});
