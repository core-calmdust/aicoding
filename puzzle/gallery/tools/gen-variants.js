#!/usr/bin/env node
/* ともしびギャラリー — build variants.json: 5 rule sets × 80 puzzles (変わり種).
   ped 台座 (a pedestal: no lamp on it, it must be lit, the light passes over it) · n8 8方向の数字 (a number counts the 8 squares
   round it, corners too) · mir 鏡 (a mirror turns the light by a right angle; it needs no light) · time タイムアタック (a time limit) ·
   mix ごちゃまぜ (pedestals and mirrors in one room).
   Each set rises in four steps of twenty (bigger rooms, harder techniques). Every puzzle has exactly one answer that a person can reach
   (engine.solveLogic), really uses its rule, and is fun (q ≥ 70).
   node gallery/tools/gen-variants.js            (→ gallery/variants.json)
   node gallery/tools/gen-variants.js --tut      (the five tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEP = [{ n: 6, maxT: 3, needT: 2 }, { n: 7, maxT: 4, needT: 3 }, { n: 8, maxT: 4, needT: 4 }, { n: 9, maxT: 5, needT: 4, maxDepth: 30 }];
const SETS = {
  ped: s => Object.assign({ v: 'ped', ped: s.n >= 8 ? 4 : 3, wd: .19 }, s),
  n8: s => Object.assign({ v: 'n8', wd: .2 }, s),
  mir: s => Object.assign({ v: 'mir', mir: s.n >= 8 ? 4 : 3, wd: .17 }, s),
  time: s => Object.assign({ wd: .2 }, s, { n: Math.max(6, s.n - 1), maxT: Math.min(4, s.maxT), needT: Math.min(3, s.needT) }),
  mix: s => Object.assign({ v: 'mix', ped: 2, mir: s.n >= 8 ? 3 : 2, wd: .17 }, s),
};
const key = J => [J.n, J.b, J.n8 || 0].join('|');
const uses = (k, J) => k === 'ped' ? /p/.test(J.b) : k === 'mir' ? /[lr]/.test(J.b) : k === 'mix' ? /p/.test(J.b) && /[lr]/.test(J.b) : k === 'n8' ? n8Matters(J) : true;
// an 8-way number board whose numbers really read the corners: at least one numbered wall has a lamp at a corner in the answer
function n8Matters(J) { const P = E.parse(J), s = E.solve(P), n = P.n; if (!s) return false;
  for (let i = 0; i < P.N; i++) { if (P.clue[i] < 0) continue; const x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < n && v < n && s[v * n + u]) return true; } } return false; }
function pack(k, J, P) { const L = E.solveLogic(P), o = { n: J.n, b: J.b, d: J.d, q: J.q, kk: J.kk };
  if (J.n8) o.n8 = 1; o.tm = Q.target(P, L);
  if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); return o; }
function buildSet(k) {
  const s = [], seen = new Set();
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minQ: MINQ }, SETS[k](st)), pool = [];
    let seed = E.hash('gallery-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 3 && tries++ < 4000) {
      const J = E.generate(seed++, cfg, 10); if (!J) continue;
      const kk = key(J); if (seen.has(kk) || !uses(k, J)) continue;
      const c = E.countSolutions(E.parse(J), 2, 2e6); if (c.n !== 1 || c.aborted) continue;
      delete J.M; seen.add(kk); pool.push(J);
    }
    if (pool.length < PER) throw new Error(k + ' step ' + (i + 1) + ': only ' + pool.length);
    pool.sort((a, b) => a.d - b.d);
    for (let j = 0; j < PER; j++) { const a = Math.floor(j * pool.length / PER), b = Math.max(a + 1, Math.floor((j + 1) * pool.length / PER));
      const J = pool.slice(a, b).sort((x, y) => y.q - x.q)[0]; s.push(pack(k, J, E.parse(J))); }
    console.error(k, 'step', i + 1, 'pool', pool.length);
  });
  return s;
}
function tut(k) {
  const base = { n: 5, maxT: 2, needT: 1, wd: .2 };
  const cfg = Object.assign(base, k === 'ped' ? { v: 'ped', ped: 2 } : k === 'n8' ? { v: 'n8', keep: .6 } : k === 'mir' ? { v: 'mir', mir: 2, wd: .16 } : k === 'mix' ? { n: 6, v: 'mix', ped: 1, mir: 2, wd: .16 } : {});
  for (let s = 1; s < 20000; s++) { const J = E.generate(E.hash('gallery-tut:' + k + ':' + s), cfg, 5); if (J && uses(k, J) && E.countSolutions(E.parse(J), 2).n === 1) { const o = { n: J.n, b: J.b }; if (J.n8) o.n8 = 1; return o; } }
  throw new Error('no tut ' + k);
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(SETS).forEach(k => { o[k] = tut(k); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(SETS), out = {}; let at = 0, PAR = +(args[args.indexOf('--par') + 1] || 2) || 2;
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(PAR, KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
