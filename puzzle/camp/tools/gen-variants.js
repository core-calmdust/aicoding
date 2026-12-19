#!/usr/bin/env node
/* もりのキャンプ場 — build variants.json: 5 rule sets × 80 puzzles (変わり種).
   hide かくれた数 (some row / column counts are '?') · fire たき火 (a campfire takes no tent; its number is the tents around it) · sign
   道しるべ (at least one tent lies the way a signpost points) · diag ななめOK (tents may touch at a corner) · time タイムアタック (a time limit).
   Each set rises in four steps of twenty (bigger meadows, harder techniques). Every puzzle has exactly one answer that a person can
   reach (engine.solveLogic), really uses its rule, and is fun (quality q ≥ 70).
   node camp/tools/gen-variants.js            (→ camp/variants.json)
   node camp/tools/gen-variants.js --tut      (the five tutorial boards, printed as JSON for app.js VTUT) */
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 20, MINQ = 70;
const STEP = [{ n: 6, maxT: 3, needT: 2 }, { n: 7, maxT: 4, needT: 3 }, { n: 8, maxT: 4, needT: 4 }, { n: 10, maxT: 5, needT: 4, trials: 3 }];
const SETS = {
  hide: s => Object.assign({ hide: Math.max(2, s.n - 3), hideMin: 2 }, s),
  fire: s => Object.assign({ v: 'fire', fire0: 1, marks: s.n - 3 }, s),
  sign: s => Object.assign({ v: 'sign', sign0: 1, marks: s.n - 3 }, s),
  diag: s => Object.assign({ dg: 1 }, s),
  time: s => Object.assign({}, s, { n: Math.max(6, s.n - 1), maxT: Math.min(4, s.maxT), needT: Math.min(3, s.needT), trials: 0 }),
};
const key = J => [J.n, J.b, J.rc, J.cc, J.dg || 0].join('|');
// a ななめOK board whose answer really has two tents at a corner
function touchesCorner(J) { const P = E.parse(J), s = E.solve(P), n = P.n; for (let i = 0; i < P.N; i++) if (s[i]) { const x = i % n, y = (i / n) | 0; for (const [dx, dy] of [[1, 1], [-1, 1]]) { const u = x + dx, v = y + dy; if (u >= 0 && u < n && v < n && s[v * n + u]) return true; } } return false; }
const uses = (k, J) => k === 'hide' ? (J.rc + J.cc).includes('.') : k === 'fire' ? /[0-8]/.test(J.b) : k === 'sign' ? /[<>v^]/.test(J.b) : k === 'diag' ? !!J.dg && touchesCorner(J) : true;
function pack(k, J, P) { const L = E.solveLogic(P), o = { n: J.n, b: J.b, rc: J.rc, cc: J.cc, d: J.d, q: J.q, kk: J.kk };
  if (J.dg) o.dg = 1; o.tm = Q.target(P, L);
  if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); return o; }
function buildSet(k) {
  const s = [], seen = new Set();
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minQ: MINQ, iters: 80 }, SETS[k](st)), pool = [];
    let seed = E.hash('camp-var:' + k + ':' + i), tries = 0;
    while (pool.length < PER * 3 && tries++ < 8000) {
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
  const cfg = Object.assign({ n: 5, maxT: 2, needT: 1, iters: 60 }, k === 'hide' ? { hide: 3, hideMin: 2, n: 6 } : k === 'fire' ? { v: 'fire', fire0: 1, marks: 2 } : k === 'sign' ? { v: 'sign', sign0: 1, marks: 2 } : k === 'diag' ? { dg: 1, maxT: 3 } : {});
  for (let s = 1; s < 20000; s++) { const J = E.generate(E.hash('camp-tut:' + k + ':' + s), cfg, 5); if (J && uses(k, J)) { const o = { n: J.n, b: J.b, rc: J.rc, cc: J.cc }; if (J.dg) o.dg = 1; return o; } }
  throw new Error('no tut ' + k);
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
if (args.includes('--tut')) { const o = {}; Object.keys(SETS).forEach(k => { o[k] = tut(k); }); console.log(JSON.stringify(o)); return; }
const KS = Object.keys(SETS), out = {}; let at = 0;
const run = () => { if (at >= KS.length) return Promise.resolve(); const k = KS[at++]; return new Promise((ok, no) => { const c = cp.spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => code ? no(new Error(k)) : (out[k] = JSON.parse(b), ok())); }).then(run); };
Promise.all(Array.from({ length: Math.min(5, KS.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KS.map(k => ({ k, s: out[k] })) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
