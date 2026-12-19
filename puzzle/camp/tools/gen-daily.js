#!/usr/bin/env node
/* もりのキャンプ場 — the pools of 今日の問題 (camp/daily.json): for やさしい e / ふつう m / むずかしい h, PER puzzles each, built with the
   tier's own settings (engine.js DAILY) and kept to one answer, a person's techniques and quality q ≥ 70 (claude/puzzle-fun-score.md:
   three times as many candidates as kept). app.js takes day n's puzzle from the pool ((n·97 + tier offset) mod PER); with no pool the
   device builds one (engine.daily). Own seeds: no stage or variant board.
   node camp/tools/gen-daily.js */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const PER = 366, MINQ = 70;
const key = J => [J.n, J.b, J.rc, J.cc].join('|');
function build(tier) {
  const cfg = Object.assign({}, E.DAILY[tier], { minQ: MINQ }), pool = [], seen = new Set();
  for (let k = 0; pool.length < PER * 3 && k < 60000; k++) {
    const J = E.generate(E.hash('camp-daily:1:' + tier + ':' + k), cfg, 4); if (!J) continue;
    const kk = key(J); if (seen.has(kk)) continue; seen.add(kk); delete J.M; pool.push(J);
  }
  if (pool.length < PER) throw new Error('daily ' + tier + ': only ' + pool.length);
  pool.sort((a, b) => a.d - b.d);
  // the middle of the tier's difficulty, the best of each slice
  const lo = Math.floor(pool.length * .08), hi = Math.ceil(pool.length * .92), mid = pool.slice(lo, hi), pick = [];
  for (let q = 0; q < PER; q++) { const a = Math.floor(q * mid.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * mid.length / PER)); pick.push(mid.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
  const R = E.rng(E.hash('camp-daily:shuffle:' + tier)); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
  const ds = pick.map(J => J.d).sort((a, b) => a - b), qs = pick.map(J => J.q).sort((a, b) => a - b);
  console.error(tier, 'pool', pool.length, 'D', ds[0], ds[ds.length >> 1], ds[ds.length - 1], 'q≥', qs[0]);
  return pick.map(J => { const P = E.parse(J), L = E.solveLogic(P); return { n: J.n, b: J.b, rc: J.rc, cc: J.cc, d: J.d, q: J.q, kk: 'fnlct'[J.kk - 1] || 'f', tm: Q.target(P, L) }; });
}
if (process.argv[2] === '--one') { process.stdout.write(JSON.stringify(build(process.argv[3]))); return; }
const out = { v: 1 };
Promise.all(['e', 'm', 'h'].map(t => new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', t], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(t)) : (out[t] = JSON.parse(b), ok())); })))
  .then(() => { const f = path.join(__dirname, '..', 'daily.json'); fs.writeFileSync(f, JSON.stringify(out)); console.log('daily.json', (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); });
