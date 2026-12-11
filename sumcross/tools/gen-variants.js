#!/usr/bin/env node
/* サムクロス — build variants.json: 6 rule sets × 70 puzzles (変わり種).
   x かけ算クロス (every number is the product of its run, runs of up to three) · e 偶数マス (shaded cells hold even digits, and the
   shading is needed for the one answer) · n 大小マーク (< marks between some neighbours) · q はてなクロス (some numbers hidden, still
   one answer) · mix たし算×かけ算 (some short runs are products, marked ×) · time タイムアタック (a time limit, ordinary rules).
   Each set rises in five steps of 14 (bigger boards, harder techniques); every puzzle has exactly one solution and a person can solve it
   (engine.solveLogic), and the dull ones are dropped (q). The sets run in parallel (one process each).
   node sumcross/tools/gen-variants.js [--out sumcross/variants.json]   (one set: --one k → JSON on stdout) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const PER = 14, POOL = 2;
const STEP = [
  { w: 6, h: 6, n: [12, 20], maxLen: 4, dens: .14, maxT: 3, ext: .35 },
  { w: 7, h: 7, n: [20, 32], maxLen: 5, dens: .16, maxT: 3, ext: .25 },
  { w: 8, h: 8, n: [28, 44], maxLen: 5, dens: .17, maxT: 4, ext: .18 },
  { w: 8, h: 9, n: [32, 50], maxLen: 6, dens: .18, maxT: 4, ext: .12 },
  { w: 9, h: 9, n: [38, 58], maxLen: 6, dens: .18, maxT: 5, ext: .08 },
];
const LOOKS = ['sym', 'sym', 'mirror', 'stairs', 'free'];
const SETS = {
  // かけ算: short runs only; a board over 8×8 almost never comes out with one answer, so the last two steps stay at 7×9 and 8×8 (that one with もしも)
  x: s => Object.assign({}, s, { op: 'x', maxLen: 3, dens: s.dens + .05, n: [s.n[0] - 2, s.n[1]] }, s.w * s.h > 64 ? (s.h > s.w ? { w: 7, h: 9, n: [26, 44] } : { w: 8, h: 8, n: [26, 44] }) : {}),
  e: s => Object.assign({}, s, { op: 'e' }),
  n: s => Object.assign({}, s, { op: 'n' }),
  q: s => Object.assign({}, s, { op: 'q', hide: .18 }),
  mix: s => Object.assign({}, s, { op: 'mix' }),
  time: s => Object.assign({}, s, { w: s.w - 1, h: s.h - 1, n: [s.n[0] - 4, s.n[1] - 6], maxLen: Math.min(5, s.maxLen), maxT: Math.min(4, s.maxT) }),
};
const KEYS = Object.keys(SETS);
const key = J => J.w + 'x' + J.h + ':' + J.a;
const kept = ['x', 'e', 'iq', 'qh', 'p'];
function build(k) {
  const si = KEYS.indexOf(k), s = [], seen = new Set(), t0 = Date.now();
  STEP.forEach((st, i) => {
    const pool = []; let seed = 9000000 + si * 100000 + i * 10000;
    for (let tries = 0; pool.length < PER * POOL && tries < 6000; tries++) {
      const cfg = SETS[k](st); cfg.kind = LOOKS[tries % LOOKS.length]; if (cfg.kind === 'mirror' && cfg.w < 7) cfg.kind = 'free';
      const J = E.generate(seed++, cfg, 20); if (!J) continue;
      const kk = key(J); if (seen.has(kk)) continue;
      if (J.q < 40 + i * 4) continue;
      seen.add(kk); pool.push(J);
    }
    if (pool.length < PER) throw new Error(k + ' step ' + (i + 1) + ': pool ' + pool.length);
    pool.sort((a, b) => a.d - b.d);
    const pick = []; for (let q = 0; q < PER; q++) { const a = Math.floor(q * pool.length / PER), b = Math.max(a + 1, Math.floor((q + 1) * pool.length / PER)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
    pick.forEach(J => { const P = E.parse(J), L = E.solveLogic(P), o = { w: J.w, h: J.h, a: J.a };
      kept.forEach(f => { if (J[f] != null) o[f] = J[f]; });
      Object.assign(o, { d: J.d, q: J.q, k: J.k, kind: J.kind }); o.tm = Q.target(P, L);
      if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.8 / 5) * 5);
      s.push(o); });
    console.error(k, 'step', i + 1, 'pool', pool.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  });
  return { k, s };
}
const cpu = Math.max(1, +(process.env.JOBS || require('os').cpus().length - 1)), out = {};
// each set is also kept in /tmp/sumcross-var/<k>.json, so a later run (REUSE=1) only builds the sets that are missing
const CACHE = '/tmp/sumcross-var';
if (args[0] === '--one') { const r = build(args[1]); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(`${CACHE}/${args[1]}.json`, JSON.stringify(r)); process.stdout.write(JSON.stringify(r)); return; }
if (process.env.REUSE) for (const k of KEYS) { const f = `${CACHE}/${k}.json`; if (fs.existsSync(f)) out[k] = JSON.parse(fs.readFileSync(f, 'utf8')); }
let at = 0;
const TODO = KEYS.filter(k => !out[k]);
const run = () => { if (at >= TODO.length) return Promise.resolve(); const k = TODO[at++]; return new Promise((ok, no) => { const c = require('child_process').spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = ''; c.stdout.on('data', d => { b += d; }); c.on('close', code => { if (code) return no(new Error(k)); out[k] = JSON.parse(b); ok(); }); }).then(run); };
Promise.all(Array.from({ length: Math.min(cpu, TODO.length) }, run)).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: KEYS.map(k => out[k]) }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
