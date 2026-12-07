/* はちみつスイーパー 変わり種 — the stricter yardstick (2026-12-08 ユーザー「ルールが複雑すぎる。点数もそこまで高くなく、ハードルが
   低くなっている。アイディアの光るルールを」). The same pool-and-pick as var-eval.js (three sizes, the best 30 of the pool), scored
   for what the player feels, every rule by the same measure, and the line is 85:
     key    35  moments a board where the rule is the key: without it there is nothing left to deduce (a guess) — full at 3
     use    25  the share of deductions that need the rule — full at 30 %
     light  15  how little the rule asks the eye to trace: the cells a special number counts (6 = full … 24 = none);
                 a rule about the bees themselves or the board (no special number) is full
     spread 15  boards differ from each other (difficulty: coefficient of variation) — full at 0.35
     make   10  boards come out at all — full at 50 % of the seeds
   node mines/tools/var-eval3.js [pool] [rules,…] → a table, var-eval3.json */
'use strict';
const path = require('path'), fs = require('fs');
const E = require('../engine.js'), V = require('../variant.js');
const POOL = +process.argv[2] || 120, KEEP = 30, LINE = 85;
const SIZES = [{ w: 8, h: 11, n: 13 }, { w: 9, h: 13, n: 20 }, { w: 10, h: 15, n: 28 }];
const rates = a => a.map(rate => ({ rate }));
const GRID = {
  chain: [{ rate: 0, place: 1 }, { rate: .3, place: 1 }], apart: [{ rate: 0, place: 1 }, { rate: .3, place: 1 }], shape: [{ rate: 0, place: 1 }, { rate: .25, place: 1 }, { rate: .5, place: 1 }],
  far: rates([.14, .22]), ring: rates([.14, .22]), line: rates([.18, .28]), axis: rates([.18, .28]), star: rates([.12, .2]),
  alone: [{}], pair: [{}], room: [{ size: 6 }, { size: 4.5 }], wall: rates([.15]), pot: rates([.42]),
};
const DENS = { alone: [1.25, 1.5], pair: [1.25, 1.6], room: [1], _: [1, 1.25, 1.5], shape: [2, 2.25, 2.5], chain: [2, 2.25], apart: [2, 2.25], far: [1, 1.25], ring: [1, 1.25], line: [1.25], axis: [1.25], star: [1.25], wall: [1], pot: [1.25] };
const ONLY = process.argv[3] ? process.argv[3].split(',') : Object.keys(GRID);
const out = {}, best = {};
for (const v of ONLY) for (const [gi, o] of GRID[v].entries()) for (const d of DENS[v] || DENS._) {
  const key = v + '#' + gi + '@' + d, t0 = Date.now(), rs = []; let seeds = 0;
  for (let k = 0; rs.length < POOL && k < POOL * 4; k++) {
    seeds++; const S = SIZES[k % 3];
    const P = V.generate(Object.assign({ v, g: 'c', seed: E.hash('var-eval3:' + key + ':' + k), tries: 8, maxTech: 4, keys: true }, S, o, { n: Math.round(S.n * d) }));
    if (!P) continue;
    const r = P.r, steps = r.steps.length, sp = r.steps.filter(s => s.sp).length, keys = r.steps.filter(s => s.key).length;
    let vs = 0, vn = 0; for (let i = 0; i < P.N; i++) if (P.mk[i] >= 3) { vs += P.view[i].length; vn++; }
    rs.push({ steps, sp, keys, D: E.metrics(P, r).D, view: vn ? vs / vn : 6, fun: keys * 3 + sp / Math.max(1, steps) * 10 });
  }
  const pick = rs.sort((a, b) => b.fun - a.fun).slice(0, KEEP), n = pick.length || 1, sum = f => pick.reduce((a, x) => a + f(x), 0);
  const use = sum(x => x.sp) / Math.max(1, sum(x => x.steps)), keyN = sum(x => x.keys) / n, view = sum(x => x.view) / n;
  const Ds = pick.map(x => x.D), mD = Ds.reduce((a, b) => a + b, 0) / n, cv = mD ? Math.sqrt(Ds.reduce((a, b) => a + (b - mD) ** 2, 0) / n) / mD : 0, make = rs.length / seeds;
  const sc = { key: Math.round(35 * Math.min(1, keyN / 3)), use: Math.round(25 * Math.min(1, use / .3)), light: Math.round(15 * Math.max(0, Math.min(1, (24 - view) / 18))), spread: Math.round(15 * Math.min(1, cv / .35)), make: Math.round(10 * Math.min(1, make / .5)) };
  const score = sc.key + sc.use + sc.light + sc.spread + sc.make;
  out[key] = { set: Object.assign({ v, dens: d }, o), pool: rs.length, seeds, key: +keyN.toFixed(2), use: +use.toFixed(3), view: +view.toFixed(1), cv: +cv.toFixed(3), sc, score, pass: score >= LINE };
  if (!best[v] || score > out[best[v]].score) best[v] = key;
  console.log(key.padEnd(14), String(score).padStart(3), score >= LINE ? 'PASS' : '    ', JSON.stringify(sc), `key ${keyN.toFixed(1)}/board use ${(use * 100).toFixed(0)}% view ${view.toFixed(1)} cv ${cv.toFixed(2)} pool ${rs.length}/${seeds} ${Math.round((Date.now() - t0) / 1000)}s`);
}
console.log('\nbest:'); for (const v in best) console.log(v.padEnd(6), out[best[v]].score, out[best[v]].pass ? 'PASS' : '', best[v]);
const file = path.join(__dirname, 'var-eval3.json'); let old = {}; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {}
fs.writeFileSync(file, JSON.stringify({ line: LINE, best: Object.assign({}, old.best, Object.fromEntries(Object.entries(best).map(([v, k]) => [v, Object.assign({ key: k }, out[k])]))), all: Object.assign({}, old.all, out) }, null, 1) + '\n');
