// 立体四目並べ — AI ladder bench: node cube4/tools/bench2.js <games per pair> <lo:hi> [<lo:hi> …]  (env OPEN=4 WORKERS=2)
// Each pair plays games in twos from the same random opening (OPEN random plies, seeded by the game number), the colours swapped
// between the two — so the first player's edge is evened out. Games run in WORKERS child processes. Prints, per pair, the higher
// level's score (a win 1, a draw ½), the draws, the first player's share of wins and the time per move.
'use strict';
const { fork } = require('child_process');
const E = require('../engine.js');
const OPEN = +(process.env.OPEN || 4);
if (process.env.LVOVR) { const o = JSON.parse(process.env.LVOVR); for (const k in o) E.LEVELS[k] = Object.assign({}, E.LEVELS[k], o[k]); }   // (experiments: override a level's settings)
function game(a, b, seed) {   // a plays first
  const ro = E.rng('open' + seed), r = E.rng('play' + seed), pos = new E.Pos(); let ms = 0, n = 0;
  for (let i = 0; i < OPEN; i++) { const L = pos.moves(); pos.play(L[Math.floor(ro() * L.length)]); }
  while (!pos.over()) { const lv = pos.side() === 1 ? a : b, t = Date.now(); pos.play(E.think(pos, { level: lv, rnd: r, ms: 60000 }).move); ms += Date.now() - t; n++; }
  return { w: pos.win, ms: ms / Math.max(1, n), ply: pos.ply };
}
if (process.argv[2] === '--child') {
  process.on('message', m => { if (m.done) process.exit(0); const [lo, hi, g] = m.job, hiFirst = g % 2 === 0, res = hiFirst ? game(hi, lo, Math.floor(g / 2) * 7919 + lo * 31 + hi) : game(lo, hi, Math.floor(g / 2) * 7919 + lo * 31 + hi); process.send({ job: m.job, hiFirst, res }); });
} else {
  const N = +process.argv[2] || 40, pairs = process.argv.slice(3).map(s => s.split(':').map(Number)), W = +(process.env.WORKERS || 2);
  const jobs = []; pairs.forEach(([lo, hi]) => { for (let g = 0; g < N; g++) jobs.push([lo, hi, g]); });
  const R = new Map(); pairs.forEach(([lo, hi]) => R.set(lo + ':' + hi, { s: 0, d: 0, f: 0, ms: 0, n: 0 }));
  let next = 0, live = 0;
  const report = k => { const [lo, hi] = k.split(':'), r = R.get(k); console.log(`Lv.${hi} vs Lv.${lo}: ${(r.s / r.n * 100).toFixed(0)}% (${r.n} games, draws ${r.d}), first player wins ${(r.f / r.n * 100).toFixed(0)}%, ${(r.ms / r.n).toFixed(0)} ms/move`); };
  for (let w = 0; w < W; w++) {
    const c = fork(__filename, ['--child']); live++;
    const give = () => { if (next < jobs.length) c.send({ job: jobs[next++] }); else c.send({ done: true }); };
    c.on('message', m => { const [lo, hi] = m.job, k = lo + ':' + hi, r = R.get(k), w = m.res.w; r.n++; r.ms += m.res.ms; if (!w) { r.d++; r.s += .5; } else { if (w === 1) r.f++; if ((w === 1) === m.hiFirst) r.s++; } if (r.n === N) report(k); give(); });
    c.on('exit', () => { if (--live === 0) process.exit(0); });
    give();
  }
}
