#!/usr/bin/env node
/* ゼロイチならべ — build variants.json: 5 rule sets × 40 puzzles (変わり種).
   eq イコール・ノット (= and × marks between neighbours) · bx ブロック (each thick block holds as many 0 as 1) · rg いびつブロック (the
   blocks have uneven shapes) · time タイムアタック (a time limit) · mix ブロック＋記号. Each set rises in four steps of ten (bigger boards,
   harder techniques); every puzzle has exactly one solution and a person can solve it (engine.solveLogic), the rule is really used
   (marks kept after thinning, blocks), and the dull ones are dropped (q).
   node zeroone/tools/gen-variants.js [--out zeroone/variants.json]   (--one <set> builds one set to stdout; the sets run side by side) */
'use strict';
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
// the four steps: sizes (w, h) and techniques; blocks per size (both sides divide, an even number of cells)
const STEP = [{ sz: [[6, 6]], maxT: 2, minQ: 60 }, { sz: [[6, 8], [8, 8]], maxT: 3, minQ: 66 }, { sz: [[8, 8], [8, 10]], maxT: 4, minQ: 72 }, { sz: [[10, 10], [10, 12]], maxT: 4, needT: 3, minQ: 76 }];
const BX = { '6x6': [3, 2], '6x8': [3, 2], '8x8': [4, 2], '8x10': [4, 2], '10x10': [5, 2], '10x12': [5, 2] };
const SETS = {
  eq: (w, h) => ({ mk: .45, needMk: 3 }),
  bx: (w, h) => ({ bx: BX[w + 'x' + h] }),
  rg: (w, h) => ({ bx: BX[w + 'x' + h], rg: 1 }),
  time: () => ({}),
  mix: (w, h) => ({ bx: BX[w + 'x' + h], mk: .3, needMk: 2 }),
};
const key = J => J.w + 'x' + J.h + ':' + J.p + ':' + (J.m || []).join(',') + ':' + (J.rg || '');
function buildSet(k) {
  const si = Object.keys(SETS).indexOf(k), seen = new Set(), s = [], t0 = Date.now();
  STEP.forEach((st, i) => {
    const pool = [];
    for (let n = 0; pool.length < 24 && n < 1500; n++) {
      const [w, h] = st.sz[n % st.sz.length];
      const cfg = Object.assign({ w, h, maxT: st.maxT, needT: st.needT || Math.min(st.maxT, 2), minQ: st.minQ, maxDepth: 14, sym: n % 3 === 0 }, SETS[k](w, h));
      const J = E.generate(E.hash('zeroone-var:1:' + k + ':' + i + ':' + n), cfg, 6); if (!J) continue;
      const kk = key(J); if (seen.has(kk)) continue;
      seen.add(kk); pool.push(J);
    }
    if (pool.length < 10) throw new Error(k + ' step ' + (i + 1) + ' pool ' + pool.length);
    pool.sort((a, b) => a.d - b.d);
    const pick = []; for (let j = 0; j < 10; j++) { const a = Math.floor(j * pool.length / 10), b = Math.max(a + 1, Math.floor((j + 1) * pool.length / 10)); pick.push(pool.slice(a, b).sort((x, y) => y.q - x.q)[0]); }
    pick.forEach(J => { const P = E.parse(J), L = E.solveLogic(P, { maxT: 5, maxDepth: 14 }), o = Object.assign({}, J);
      o.tm = Q.target(P, L); if (k === 'time') o.tl = Math.max(30, Math.round(Q.model(P, L) * 1.6 / 5) * 5); s.push(o); });
    console.error(k, 'step', i + 1, 'pool', pool.length, 'D', pick.map(J => J.d.toFixed(1)).join(' '), ((Date.now() - t0) / 1000).toFixed(0) + 's');
  });
  return { k, s };
}
if (args[0] === '--one') { process.stdout.write(JSON.stringify(buildSet(args[1]))); return; }
const ks = Object.keys(SETS), out = new Array(ks.length);
Promise.all(ks.map((k, i) => new Promise((ok, no) => {
  const c = require('child_process').spawn(process.execPath, [__filename, '--one', k], { stdio: ['ignore', 'pipe', 'inherit'] }); let b = '';
  c.stdout.on('data', d => b += d); c.on('close', code => { if (code) return no(new Error(k + ' failed')); out[i] = JSON.parse(b); ok(); });
}))).then(() => {
  fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets: out }));
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
});
