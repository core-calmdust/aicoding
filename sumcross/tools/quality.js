/* サムクロス — the measures of a stage (node).
   target(P, L): the ★3 target time in tenths of a second. A model of a focused person seeing the board the first time: reading the
   board (0.8 s + 0.1 s a cell), entering the digits (0.9 s a cell: pick the cell, tap the digit), and thinking — each round of the
   solve costs by its technique (のこり1マス 1.2 s, ひとつだけの組 2 s, 入る数のはば 3 s, 組み合わせ 5 s, もしも 10 s + 0.5 s a step of
   the chase), wider boards' scanning (×(1 + cells/90)). ★3 is about 1.3× the model, rounded to 0.5 s.
   Run as a script: prints the level table of stages.json. */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const COST = [0, 1.2, 2, 3, 5, 10];
function model(P, L) {
  L = L || E.solveLogic(P);
  let think = 0; for (const r of L.rounds) think += COST[r.t] + (r.t === 5 ? Math.min(8, r.depth * .5) : 0) + Math.max(0, r.placed.length - 1) * .3;
  return 0.8 + .1 * P.N + .9 * P.N + think * (1 + P.N / 90);
}
function target(P, L) { return Math.round(model(P, L) * 1.3 * 2) * 5; }
module.exports = { model, target };
if (require.main === module) {
  const S = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  S.levels.forEach((Lv, l) => {
    const d = Lv.s.map(s => s.d), q = Lv.s.map(s => s.q).sort((a, b) => a - b), tm = Lv.s.map(s => s.tm).sort((a, b) => a - b), k = {}, sz = {};
    Lv.s.forEach(s => { k[s.k] = (k[s.k] || 0) + 1; sz[s.w + 'x' + s.h] = (sz[s.w + 'x' + s.h] || 0) + 1; });
    console.log(`L${l + 1} ${Lv.g} n=${Lv.s.length} D ${Math.min(...d).toFixed(1)}-${Math.max(...d).toFixed(1)} med ${d.slice().sort((a, b) => a - b)[d.length >> 1]} q min ${q[0]} med ${q[q.length >> 1]} tm med ${(tm[tm.length >> 1] / 10)}s k ${JSON.stringify(k)} ${JSON.stringify(sz)}`);
  });
}
