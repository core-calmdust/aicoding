/* パールめぐり — the measures of a stage (node and page).
   target(P, L): the ★3 target time in tenths of a second. A model of a focused person seeing the board the first time:
     reading it (0.5 s + 0.04 s a cell), laying the cord (0.12 s an edge of the loop: one long drag covers many), and thinking — each
     round of the solve costs by its level (basic 0.7 s + 0.1 s a line, loop 2.5 s, look 4 s, trial 9 s + 0.3 s a step of the chase),
     slower on the big boards (×(1 + cells/180)). ★3 is about 1.3× that model. Rounded to 0.5 s.
   Run as a script: prints the level table of stages.json. */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const COST = [0, .7, 2.5, 4, 9];
function model(P, L) {
  L = L || E.solveLogic(P);
  let think = 0; for (const r of L.rounds) think += COST[r.t] + (r.t === 1 ? r.n * .1 : Math.max(0, r.n - 1) * .25) + (r.t === 4 ? Math.min(6, (r.depth || 1) * .3) : 0);
  const sol = E.solve(P); let len = 0; if (sol) for (let e = 0; e < sol.length; e++) if (sol[e] === 1) len++;
  return 0.5 + .04 * P.N + .12 * len + think * (1 + P.N / 180);
}
function target(P, L) { return Math.round(model(P, L) * 1.3 * 2) * 5; }
module.exports = { model, target };
if (require.main === module) {
  const S = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  S.levels.forEach((Lv, l) => {
    const d = Lv.s.map(s => s.d).sort((a, b) => a - b), q = Lv.s.map(s => s.q).sort((a, b) => a - b), tm = Lv.s.map(s => s.tm).sort((a, b) => a - b), k = {}, sz = {};
    Lv.s.forEach(s => { k[s.kk] = (k[s.kk] || 0) + 1; sz[s.n] = (sz[s.n] || 0) + 1; });
    console.log(`L${l + 1} ${Lv.g} ${Lv.r} n=${Lv.s.length} D ${d[0].toFixed(1)}-${d[d.length - 1].toFixed(1)} med ${d[d.length >> 1]} q min ${q[0]} med ${q[q.length >> 1]} tm med ${(tm[tm.length >> 1] / 10)}s tech ${JSON.stringify(k)} ${JSON.stringify(sz)}`);
  });
}
