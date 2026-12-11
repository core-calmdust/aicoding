/* ほしぞらパッチワーク — the measures of a stage (node and page).
   target(P, L): the ★3 target time in tenths of a second. A model of a focused person seeing the quilt the first time:
     reading it (0.5 s + 0.05 s a cell), sewing the stars (1.1 s a star: two taps), and thinking — each round of the solve costs by
     its level (fill 0.8 s + 0.2 s a cell, touch 2 s, line 3.5 s, count 6 s, trial 10 s + 0.3 s a step of the chase), slower on the
     big quilts (×(1 + cells/150)). ★3 is about 1.3× that model. Rounded to 0.5 s.
   Run as a script: prints the level table of stages.json. */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const COST = [0, .8, 2, 3.5, 6, 10];
function model(P, L) {
  L = L || E.solveLogic(P);
  let think = 0; for (const r of L.rounds) think += COST[r.t] + (r.t === 1 ? r.n * .2 : Math.max(0, r.n - 1) * .3) + (r.t === 5 ? Math.min(6, (r.depth || 1) * .3) : 0);
  return 0.5 + .05 * P.N + 1.1 * P.n * P.K + think * (1 + P.N / 150);
}
function target(P, L) { return Math.round(model(P, L) * 1.3 * 2) * 5; }
module.exports = { model, target };
if (require.main === module) {
  const S = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  S.levels.forEach((Lv, l) => {
    const d = Lv.s.map(s => s.d).sort((a, b) => a - b), q = Lv.s.map(s => s.q).sort((a, b) => a - b), tm = Lv.s.map(s => s.tm).sort((a, b) => a - b), k = {}, sz = {};
    Lv.s.forEach(s => { k[s.kk] = (k[s.kk] || 0) + 1; sz[s.n + (s.k > 1 ? '★★' : '★')] = (sz[s.n + (s.k > 1 ? '★★' : '★')] || 0) + 1; });
    console.log(`L${l + 1} ${Lv.g} ${Lv.r} n=${Lv.s.length} D ${d[0].toFixed(1)}-${d[d.length - 1].toFixed(1)} med ${d[d.length >> 1]} q min ${q[0]} med ${q[q.length >> 1]} tm med ${(tm[tm.length >> 1] / 10)}s tech ${JSON.stringify(k)} ${JSON.stringify(sz)}`);
  });
}
