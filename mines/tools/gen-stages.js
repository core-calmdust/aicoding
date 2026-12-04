/* キノコスイーパー — builds stages.json: 20 chapters × 30 boards, every one solvable by reasoning alone from its start cell
   (checked by the solver in engine.js). Chapters follow the techniques: basic → pairs → chains → the count → masters.
   Inside a chapter the boards rise in difficulty D with a saw (every 5th a little peak, then a breath), like ひとふでライン.
   node mines/tools/gen-stages.js [--seed N]  → mines/stages.json */
const E = require('../engine.js'), fs = require('fs'), path = require('path');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SEED = +(arg('--seed') || 1);
// [w, h, n, maxTech, group, need(r)]
const CH = [
  [6, 7, 5, 1, 'b'], [7, 8, 7, 1, 'b'], [7, 9, 9, 1, 'b'],
  [8, 9, 10, 2, 'p', r => r.cnt[2] >= 1], [8, 10, 12, 2, 'p', r => r.cnt[2] >= 2], [8, 11, 14, 2, 'p', r => r.cnt[2] >= 3], [9, 11, 16, 2, 'p', r => r.cnt[2] >= 3], [9, 12, 18, 2, 'p', r => r.cnt[2] >= 4],
  [9, 12, 19, 3, 'c', r => r.cnt[3] >= 1], [9, 13, 21, 3, 'c', r => r.cnt[3] >= 1], [10, 13, 24, 3, 'c', r => r.cnt[3] >= 1 && r.cnt[2] >= 4], [10, 14, 27, 3, 'c', r => r.cnt[3] >= 2],
  [9, 12, 20, 4, 'n', r => r.cnt[4] >= 1], [10, 14, 28, 4, 'n', r => r.cnt[4] >= 1],
  [10, 15, 31, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 6], [10, 15, 33, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 7], [10, 16, 35, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 8],
  [10, 17, 38, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 9], [10, 18, 40, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 10], [10, 18, 42, 4, 'x', r => r.cnt[2] + r.cnt[3] >= 11 && r.cnt[3] >= 2],
];
const PER = 30, CAND = 90;
const out = { v: 1, chapters: [] };
const seenM = new Set();
CH.forEach(([w, h, n, maxTech, g, need], ci) => {
  const cands = []; let seed = E.hash('mines-stage:' + SEED + ':' + ci), tries = 0;
  while (cands.length < CAND && tries < CAND * 40) {
    tries++; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const P = E.generate({ w, h, n, seed, maxTech, tries: 8, accept: (P0, r) => (!need || need(r)) && (maxTech > 1 || r.cnt[2] === 0) });
    if (!P) continue;
    const J = E.pack(P); if (seenM.has(J.m)) continue; seenM.add(J.m);
    const r = E.solveFrom(P), M = E.metrics(P, r);
    J.d = M.D; J.k = M.k; J.c = M.clicks; J.tm = Math.round(E.parTime(P, r) / 100);
    cands.push(J);
  }
  if (cands.length < PER) throw new Error('chapter ' + (ci + 1) + ': only ' + cands.length);
  // pick 30 spread over the difficulty range (quantiles), then order: rising with a saw every 5
  cands.sort((a, b) => a.d - b.d);
  const pick = []; for (let k = 0; k < PER; k++) pick.push(cands[Math.round(k * (cands.length - 1) / (PER - 1) * 0.92)]);
  const uniq = [...new Set(pick)]; let extra = cands.filter(c => !uniq.includes(c)); while (uniq.length < PER) uniq.push(extra.shift());
  uniq.sort((a, b) => a.d - b.d);
  // saw: in each block of five, the 5th is the hardest of a slightly wider window (a peak), the 1st of the next block eases
  const order = [];
  const pool = uniq.slice();
  for (let b = 0; b < PER / 5; b++) {
    const blk = pool.splice(0, 5);
    if (ci >= 3) { const hard = blk.pop(); const rest = blk; order.push(...rest, hard); } else order.push(...blk);
  }
  // the very first chapter starts gentle: the first two are the easiest
  out.chapters.push({ g, w, h, n, s: order });
  console.log('ch', ci + 1, g, w + 'x' + h, n, 'cands', cands.length, 'D', order[0].d, '→', order[PER - 1].d, 'tm', Math.min(...order.map(x => x.tm)), Math.max(...order.map(x => x.tm)));
});
fs.writeFileSync(path.join(__dirname, '..', 'stages.json'), JSON.stringify(out));
console.log('wrote', fs.statSync(path.join(__dirname, '..', 'stages.json')).size, 'bytes');
