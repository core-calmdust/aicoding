/* はちみつスイーパー 変わり種 — is a rule worth making? (2026-12-08 ユーザー「アイディアが実際に面白いか、問題として幅が出るか評価して、
   一定のラインを越えれば実装」). For each candidate rule a pool of boards is made with variant.js (three sizes, like a real set),
   the best 30 are picked as a set would be (claude/puzzle-fun-score.md: make 3×, keep the top), and the set is scored 0–100.
   The line is 70, the site's line for puzzles. The yardsticks are taken from the hive's own stages (hive.json, chapters 4–20:
   13–16 % of the deductions need two clues or more, 4–10 such a board):
     use    30  the share of deductions that need the rule (a rule the player can ignore is not a rule) — full at 35 %
     aha    30  deductions a board that need the rule AND two clues or more: the "I see!" moments — full at 3
     mix    15  deductions that need two clues or more, any — full at 13 % (the stages' level)
     spread 15  boards differ from each other (difficulty: coefficient of variation) — full at 0.35
     make   10  boards come out at all (the share of seeds that give a board) — full at 50 %
   'none' is the plain hive (no rule) for comparison. node mines/tools/var-eval.js [pool per rule] → a table, var-eval.json beside it */
'use strict';
const path = require('path'), fs = require('fs');
const E = require('../engine.js'), V = require('../variant.js');
const POOL = +process.argv[2] || 90, KEEP = 30;
const SIZES = [{ w: 8, h: 11, n: 13 }, { w: 9, h: 13, n: 20 }, { w: 10, h: 15, n: 28 }];
// each rule is tried with a few settings (how many marked cells, how dense the bees) and judged by its best one: a fair chance for every idea
const GRID = { none: [{}], pot: [.12, .2, .3, .42].map(rate => ({ rate })), bud: [.12, .2, .3, .4].map(rate => ({ rate })), far: [.08, .14, .22].map(rate => ({ rate })),
  prank: [.1, .18, .28, .4].map(rate => ({ rate })), zone: [[4, 4, 6], [6, 4, 7], [8, 3, 6], [10, 4, 7], [6, 6, 9]].map(zones => ({ zones })), line: [.1, .18, .28].map(rate => ({ rate })),
  // second round (2026-12-08): exact counts only
  star: [.06, .12, .2].map(rate => ({ rate })), axis: [.1, .18, .28].map(rate => ({ rate })), ring: [.08, .14, .22].map(rate => ({ rate })), fan: [.12, .2, .3].map(rate => ({ rate })),
  wall: [.08, .15, .25].map(rate => ({ rate })), rows: [.2, .35, .5].map(rate => ({ rate })), pot2: [.3, .42, .55].map(rate => ({ rate, v: 'pot' })) };
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const DENS = [1, 1.25];
const CAND = {}; for (const v in GRID) if (!ONLY || ONLY.includes(v)) GRID[v].forEach((o, i) => DENS.forEach((d, j) => { if (v === 'none' && j) return; CAND[v + (GRID[v].length > 1 || j ? '#' + i + j : '')] = Object.assign({ v, dens: d }, o); }));
for (const k in CAND) CAND[k].rule = k.split('#')[0];
const out = {};
for (const key of Object.keys(CAND)) {
  const C = CAND[key], v = C.v;
  const t0 = Date.now(), rs = []; let seeds = 0;
  for (let k = 0; rs.length < POOL && k < POOL * 4; k++) {
    seeds++;
    const S = SIZES[k % 3];
    const P = V.generate(Object.assign({ g: 'c', seed: E.hash('var-eval:' + key + ':' + k), tries: 8, maxTech: 4 }, S, C, { n: Math.round(S.n * C.dens) }));
    if (!P) continue;
    const r = P.r, steps = r.steps.length, sp = r.steps.filter(s => s.sp).length, aha = r.steps.filter(s => s.sp && s.tech >= 2).length, hard = r.steps.filter(s => s.tech >= 2).length;
    rs.push({ steps, sp, aha, hard, D: E.metrics(P, r).D, fun: aha * 3 + sp / Math.max(1, steps) * 10 + hard });
  }
  const pick = rs.sort((a, b) => b.fun - a.fun).slice(0, KEEP);
  const n = pick.length || 1, sum = f => pick.reduce((a, x) => a + f(x), 0);
  const use = sum(x => x.sp) / Math.max(1, sum(x => x.steps)), aha = sum(x => x.aha) / n, mix = sum(x => x.hard) / Math.max(1, sum(x => x.steps));
  const Ds = pick.map(x => x.D), mD = Ds.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(Ds.reduce((a, b) => a + (b - mD) ** 2, 0) / n), cv = mD ? sd / mD : 0;
  const make = rs.length / seeds;
  const sc = { use: Math.round(30 * Math.min(1, use / .35)), aha: Math.round(30 * Math.min(1, aha / 3)), mix: Math.round(15 * Math.min(1, mix / .13)), spread: Math.round(15 * Math.min(1, cv / .35)), make: Math.round(10 * Math.min(1, make / .5)) };
  const score = sc.use + sc.aha + sc.mix + sc.spread + sc.make;
  out[key] = { pool: rs.length, seeds, use: +use.toFixed(3), aha: +aha.toFixed(2), mix: +mix.toFixed(3), cv: +cv.toFixed(3), meanD: +mD.toFixed(1), sc, score, pass: score >= 70, sec: Math.round((Date.now() - t0) / 1000) };
  console.log(key.padEnd(9), 'score', String(score).padStart(3), score >= 70 ? 'PASS' : '    ', JSON.stringify(sc), `pool ${rs.length}/${seeds}`, `use ${(use * 100).toFixed(0)}%`, `aha ${aha.toFixed(1)}/board`, `2+clues ${(mix * 100).toFixed(0)}%`, `cv ${cv.toFixed(2)}`, `${out[key].sec}s`);
}
// the best setting of each rule
const best = {}; for (const key in out) { const v = CAND[key].rule; if (!best[v] || out[key].score > out[best[v]].score) best[v] = key; }
console.log('\nbest:'); for (const v in best) console.log(v.padEnd(6), out[best[v]].score, out[best[v]].pass ? 'PASS' : '', best[v], JSON.stringify(CAND[best[v]]));
fs.writeFileSync(path.join(__dirname, ONLY ? 'var-eval2.json' : 'var-eval.json'), JSON.stringify({ line: 70, best: Object.fromEntries(Object.entries(best).map(([v, k]) => [v, Object.assign({ key: k, set: CAND[k] }, out[k])])), all: out }, null, 1) + '\n');
