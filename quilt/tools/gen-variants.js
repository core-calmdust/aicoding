#!/usr/bin/env node
/* ほしぞらパッチワーク — build variants.json: 5 rule sets × 80 puzzles (変わり種).
   hole 当て布 (patched cells take no star) · num かず (a number cell takes no star; that many stars touch it) · arrow やじるし (at least
   one star lies the way the arrow points) · diag ななめOK (stars may touch at a corner) · time タイムアタック (a time limit).
   Each set rises in four steps of twenty (bigger quilts, two stars a line at the end, harder techniques). Every puzzle has exactly one
   answer that a person can reach (engine.solveLogic), really uses its rule, and is fun (quality q ≥ 70).
   node quilt/tools/gen-variants.js            (→ quilt/variants.json)
   node quilt/tools/gen-variants.js --tut      (the five 5 × 5 tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEP = [{ n: 6, k: 1, maxT: 3, needT: 2 }, { n: 7, k: 1, maxT: 4, needT: 3 }, { n: 8, k: 1, maxT: 4, needT: 4 }, { n: 9, k: 2, maxT: 5, needT: 4, trials: 3 }];
const SETS = {
  hole: s => Object.assign({ v: 'hole', hole0: 2, marks: s.n - 2 }, s),
  num: s => Object.assign({ v: 'num', num0: 1, marks: s.n - 3 }, s),
  arrow: s => Object.assign({ v: 'arrow', arr0: 1, marks: s.n - 3 }, s),
  diag: s => Object.assign({ dg: 1, tiny: 1 }, s),
  time: s => Object.assign({}, s, { n: Math.max(6, s.n - 1), k: s.n >= 9 ? 2 : 1, maxT: Math.min(4, s.maxT), needT: Math.min(3, s.needT), trials: 0 }),
};
const key = J => [J.n, J.k, J.r, (J.h || []).join(','), JSON.stringify(J.c || []), JSON.stringify(J.a || []), J.dg || 0].join('|');
const uses = (k, J) => k === 'hole' ? (J.h || []).length >= 2 : k === 'num' ? (J.c || []).length >= 1 : k === 'arrow' ? (J.a || []).length >= 1 : true;
function pack(k, J, P) { const L = E.solveLogic(P), o = { n: J.n, k: J.k, r: J.r, d: J.d, q: J.q, kk: J.kk };
  ['h', 'c', 'a', 'dg'].forEach(f => { if (J[f]) o[f] = J[f]; }); o.tm = Q.target(P, L);
  if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); return o; }
function buildSet(k, si) {
  const s = [], seen = new Set();
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minQ: MINQ, iters: 100 }, SETS[k](st)), pool = [];
    let seed = E.hash('quilt-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 3 && tries++ < 6000) {
      const J = E.generate(seed++, cfg, 10); if (!J) continue;
      const kk = key(J); if (seen.has(kk) || !uses(k, J)) continue;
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
  const cfg = Object.assign({ n: 5, k: 1, maxT: 2, needT: 1, maxTiny: 2, iters: 60 }, k === 'hole' ? { v: 'hole', hole0: 2, marks: 3 } : k === 'num' ? { v: 'num', num0: 1, marks: 2 } : k === 'arrow' ? { v: 'arrow', arr0: 1, marks: 2 } : k === 'diag' ? { dg: 1, tiny: 1, maxT: 3 } : {});
  for (let s = 1; s < 20000; s++) { const J = E.generate(E.hash('quilt-tut:' + k + ':' + s), cfg, 5); if (J && uses(k, J) && (k !== 'diag' || touchesCorner(J))) { delete J.M; return { n: J.n, k: J.k, r: J.r, h: J.h, c: J.c, a: J.a, dg: J.dg }; } }
  throw new Error('no tut ' + k);
}
// a ななめOK board whose answer really has two stars at a corner
function touchesCorner(J) { const P = E.parse(J), s = E.solve(P), n = P.n; for (let i = 0; i < P.N; i++) if (s[i]) { const x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[1, 1], [-1, 1]]) { const u = x + dx, v = y + dy; if (u >= 0 && u < n && v < n && s[v * n + u]) return true; } } return false; }
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(SETS).forEach(k => { o[k] = JSON.parse(JSON.stringify(tut(k))); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(SETS), out = {}; let at = 0;
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(4, KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
