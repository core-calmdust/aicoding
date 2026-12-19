#!/usr/bin/env node
/* なみまのしまじま — build variants.json: 5 rule sets × 80 puzzles (変わり種).
   hatena ハテナ (some islands show '?': their size is not told) · rect しかくいしま (every island is a rectangle) · hanare はなれじま
   (islands never touch, not even at a corner) · time タイムアタック (a time limit) · mix まぜこぜ (ハテナ and はなれじま together).
   Each set rises in four steps of twenty (bigger charts, harder techniques). Every puzzle has exactly one answer that a person can
   reach (engine.solveLogic decides every square), really uses its rule, and is fun (quality q ≥ 70).
   node shima/tools/gen-variants.js            (→ shima/variants.json)
   node shima/tools/gen-variants.js --tut      (the five tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEP = [{ n: 6, sizes: [1, 5], frac: .4, maxT: 3, needT: 2 }, { n: 7, sizes: [1, 6], frac: .4, maxT: 4, needT: 3 }, { n: 8, sizes: [1, 6], gmax: 8, frac: .4, maxT: 4, needT: 4 }, { n: 10, sizes: [1, 6], gmax: 9, frac: .4, maxT: 5, needT: 4, trials: 3 }];
const SETS = {
  hatena: s => s.n >= 10 ? Object.assign({}, s, { n: 9, gmax: 8, hat: 4, hatMin: 1, needT: 3 })   // (10×10 with ? islands almost never comes out one answer by logic: the top step is 9×9)
    : Object.assign({}, s, { hat: Math.max(2, s.n - 4), hatMin: s.n >= 8 ? 2 : 1 }),
  rect: s => Object.assign({}, s, { rc: 1 }),
  hanare: s => Object.assign({}, s, { hn: 1, frac: .36 }),
  time: s => Object.assign({}, s, { n: Math.max(6, s.n - 1), maxT: Math.min(4, s.maxT), needT: Math.min(3, s.needT), trials: 0 }),
  mix: s => Object.assign({}, s, { n: Math.min(9, s.n), gmax: Math.min(8, s.gmax || 9), hn: 1, frac: .36, hat: Math.max(2, Math.min(9, s.n) - 4), hatMin: s.n >= 8 ? 2 : 1 }),
};
const key = J => [J.n, J.rc || 0, J.hn || 0, JSON.stringify(J.c)].join('|');
const hats = J => J.c.filter(c => !c[1]).length;
const uses = (k, J) => k === 'hatena' ? hats(J) >= 1 : k === 'rect' ? !!J.rc : k === 'hanare' ? !!J.hn : k === 'mix' ? !!J.hn && hats(J) >= 1 : true;
function pack(k, J, P) { const L = E.solveLogic(P), o = { n: J.n, c: J.c, d: J.d, q: J.q, kk: E.kkLetter(J.kk) };
  ['rc', 'hn'].forEach(f => { if (J[f]) o[f] = J[f]; }); o.tm = Q.target(P, L);
  if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); return o; }
function buildSet(k) {
  const s = [], seen = new Set();
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minQ: MINQ, iters: 160 }, SETS[k](st)), pool = [];
    let seed = E.hash('shima-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 2.5 && tries++ < 4000) {
      const J = E.generate(seed++, cfg, 4); if (!J) continue;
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
// a small board for each rule's first try: one answer, the rule really there, no trial
function tut(k) {
  const base = { n: 5, sizes: [1, 4], frac: .4, maxT: 4, needT: 1, iters: 80 };
  const cfg = k === 'time' ? base : SETS[k](Object.assign({}, base, { n: k === 'mix' || k === 'hatena' ? 6 : 5 }));
  if (cfg.hat) { cfg.hat = 2; cfg.hatMin = 1; }
  for (let s = 1; s < 20000; s++) { const J = E.generate(E.hash('shima-tut:' + k + ':' + s), cfg, 4); if (J && uses(k, J) && J.q >= 55) { const o = { n: J.n, c: J.c }; if (J.rc) o.rc = 1; if (J.hn) o.hn = 1; return o; } }
  throw new Error('no tut ' + k);
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(SETS).forEach(k => { o[k] = tut(k); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(SETS), out = {}; let at = 0;
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(+(process.env.JOBS || 4), KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
