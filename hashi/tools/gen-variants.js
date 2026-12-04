#!/usr/bin/env node
/* 橋をかけろ — build variants.json: 5 rule sets × 40 puzzles (変わり種).
   mb3 三本橋 (up to three bridges a pair) · nl ループなし (the bridges make a tree) · q はてな島 (some numbers hidden, still unique)
   · time タイムアタック (a time limit) · mix 三本橋＋はてな. Each set rises in four steps of ten (bigger seas, harder techniques);
   every puzzle has exactly one solution and a person can solve it (engine.solveLogic), and the dull ones are dropped (q).
   node hashi/tools/gen-variants.js [--out hashi/variants.json] */
const path = require('path'), fs = require('fs');
const E = require(path.join(__dirname, '..', 'engine.js'));
const Q = require(path.join(__dirname, 'quality.js'));
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(__dirname, '..', 'variants.json');
const STEP = [{ w: 7, h: 7, n: [12, 15], maxT: 3 }, { w: 7, h: 9, n: [15, 19], maxT: 4 }, { w: 8, h: 10, n: [19, 23], maxT: 5 }, { w: 9, h: 11, n: [23, 28], maxT: 5 }];
const SETS = {
  mb3: s => Object.assign({ mb: 3, p2: .5, extra: .45, maxLen: 6 }, s),
  nl: s => Object.assign({ nl: 1, p2: .45, extra: 0, maxLen: 6 }, s),
  q: s => Object.assign({ p2: .42, extra: .45, maxLen: 6, hide: 2 + Math.round(s.n[0] / 8) }, s),
  time: s => Object.assign({ p2: .4, extra: .42, maxLen: 6 }, { w: s.w - 1, h: s.h - 1, n: [s.n[0] - 3, s.n[1] - 3], maxT: Math.min(4, s.maxT) }),
  mix: s => Object.assign({ mb: 3, p2: .5, extra: .45, maxLen: 6, hide: 1 + Math.round(s.n[0] / 9) }, s),
};
const key = J => J.w + 'x' + J.h + ':' + J.i.map(p => p.join(',')).sort().join(';');
const seen = new Set(), sets = [], t0 = Date.now();
Object.keys(SETS).forEach((k, si) => {
  const s = [];
  STEP.forEach((st, i) => {
    const cfg = Object.assign({ minW: st.w - 1, minH: st.h - 1, budget: 120000 }, SETS[k](st)), pool = [];
    let seed = 7000000 + si * 100000 + i * 10000;
    while (pool.length < 26 && seed < 7000000 + si * 100000 + i * 10000 + 9000) {
      const J = E.generate(seed++, cfg, 30); if (!J) continue;
      const kk = key(J); if (seen.has(kk)) continue;
      if (J.q < 50 + i * 5) continue;
      if (k === 'q' || k === 'mix') { if (!J.i.some(p => p[2] === 0)) continue; }
      if (k === 'mb3' || k === 'mix') { const P = E.parse(J), sol = E.solve(P); if (!sol || !sol.some(v => v === 3)) continue; }
      seen.add(kk); pool.push(J);
    }
    pool.sort((a, b) => a.d - b.d);
    const pick = []; for (let j = 0; j < 10; j++) pick.push(pool[Math.min(pool.length - 1, Math.floor(j * pool.length / 10))]);
    pick.forEach(J => { const P = E.parse(J), L = E.solveLogic(P), o = { w: J.w, h: J.h, i: J.i, d: J.d, q: J.q, k: J.k }; if (J.mb) o.mb = J.mb; if (J.nl) o.nl = 1;
      o.tm = Q.target(P, L); if (k === 'time') o.tl = Math.max(20, Math.round(Q.model(P, L) * 1.7 / 5) * 5); s.push(o); });
    console.log(k, 'step', i + 1, 'pool', pool.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  });
  sets.push({ k, s });
});
fs.writeFileSync(OUT, JSON.stringify({ v: 1, sets }));
console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
