/* 橋をかけろ — the measures of a stage (node).
   target(P, L): the ★3 target time in tenths of a second. A model of a focused person seeing the board the first time:
     reading the board (0.6 s + 0.18 s an island), laying the bridges (0.75 s a drag; a double is two), and thinking — each round of
     the solve costs by its level (fill 0.9 s, least 1.8 s, isolate 4 s, link 5 s, trial 9 s + 0.4 s a step of the chase), with the
     wider boards' scanning (×(1 + islands/60)). ★3 is about 1.3× that model, so a careful first try often makes it and a second
     try always does. Rounded to 0.5 s.
   Run as a script: prints the level table of stages.json (D, q, target, techniques). */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const COST = [0, .9, 1.8, 4, 5, 9];
function model(P, L) {
  L = L || E.solveLogic(P);
  let think = 0; for (const r of L.rounds) think += COST[r.t] + (r.t === 5 ? Math.min(8, r.depth * .4) : 0) + Math.max(0, r.n - 1) * .25;
  const sol = L.D.lo; let acts = 0; for (let e = 0; e < P.E; e++) acts += sol[e];
  return 0.6 + .18 * P.N + .75 * acts + think * (1 + P.N / 60);
}
function target(P, L) { return Math.round(model(P, L) * 1.3 * 2) * 5; }   // tenths, on 0.5 s steps
module.exports = { model, target };
if (require.main === module) {
  const S = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  S.levels.forEach((Lv, l) => {
    const d = Lv.s.map(s => s.d), q = Lv.s.map(s => s.q).sort((a, b) => a - b), tm = Lv.s.map(s => s.tm).sort((a, b) => a - b), k = {};
    Lv.s.forEach(s => { k[s.k] = (k[s.k] || 0) + 1; });
    console.log(`L${l + 1} ${Lv.g} n=${Lv.s.length} D ${Math.min(...d).toFixed(1)}-${Math.max(...d).toFixed(1)} q min ${q[0]} med ${q[q.length >> 1]} tm med ${(tm[tm.length >> 1] / 10)}s k ${JSON.stringify(k)}`);
  });
}
