#!/usr/bin/env node
/* なみまのしまじま — the pools of 今日の問題 (shima/daily.json): for やさしい e / ふつう m / むずかしい h, PER puzzles each, built with the
   tier's own settings (engine.js DAILY) and kept to one answer, a person's techniques and quality q ≥ 70 (claude/puzzle-fun-score.md:
   more candidates than kept). app.js takes day n's puzzle from the pool ((n·97 + tier offset) mod PER); with no pool the device builds
   one (engine.daily). Own seeds: no stage or variant board.
   node shima/tools/gen-daily.js */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 366, MINQ = 70, MORE = { e: 3, m: 2, h: 1.4 };
const key = J => [J.n, JSON.stringify(J.c)].join('|');
function build(tier) {
  const cfg = Object.assign({ iters: 160 }, E.DAILY[tier], { minQ: MINQ }), pool = [], seen = new Set();
  for (let k = 0; pool.length < PER * MORE[tier] && k < 60000; k++) {
    const J = E.generate(E.hash('shima-daily:1:' + tier + ':' + k), cfg, 4); if (!J) continue;
    const kk = key(J); if (seen.has(kk)) continue; seen.add(kk); delete J.M; pool.push(J);
    if (pool.length % 50 === 0) console.error(tier, pool.length);
  }
  if (pool.length < PER) throw new Error('daily ' + tier + ': only ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  const lo = Math.floor(pool.length * (MORE[tier] > 1.5 ? .08 : .02)), hi = Math.ceil(pool.length * (MORE[tier] > 1.5 ? .92 : .98)), mid = pool.slice(lo, hi), pick = [];
  for (let q = 0; q < PER; q++) { const a = Math.floor(q * mid.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * mid.length / PER)); pick.push(mid.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const R = E.rng(E.hash('shima-daily:shuffle:' + tier)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  const ds = pick.map(J => J.d).sort((a, b) => a - b), qs = pick.map(J => J.q).sort((a, b) => a - b);
  console.error(tier, 'pool', pool.length, 'D', ds[0], ds[ds.length >> 1], ds[ds.length - 1], 'q≥', qs[0]);
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P); return { n: J.n, c: J.c, d: J.d, q: J.q, kk: E.kkLetter(J.kk), tm: Q.target(P, L) }; });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3]))); return; }
const out = { v: 1 };
Promise.all(['e', 'm', 'h'].map(t => new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', t], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(t)) : (out[t] = JSON.parse(b), ok())); })))
  .then(() => { const f = path.join(__dirname, '..', 'daily.json'); fs.writeFileSync(f, JSON.stringify(out)); console.log('daily.json', (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); });
