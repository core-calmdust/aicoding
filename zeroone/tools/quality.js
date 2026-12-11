/* ゼロイチならべ — the measures of a stage (node).
   target(P, L): the ★3 target time in tenths of a second. A model of a focused person seeing the board the first time:
     reading the board (0.8 s + 0.04 s a cell), writing the digits (an empty cell takes a tap for 0 and two for 1: 0.32 s a tap),
     and thinking — each round of the solve costs by its technique (pair 0.7 s, count 1.4 s, line 3.2 s, unique 4.2 s, trial 8 s +
     0.5 s a step of the chase) plus 0.18 s for each further cell it fills, with the wider boards' scanning (×(1 + cells/160)).
     ★3 is about 1.3× that model, so a careful first try often makes it and a second try always does. Rounded to 0.5 s.
   Run as a script: prints the level table of stages.json (D, q, target, techniques). */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const COST = [0, .7, 1.4, 3.2, 4.2, 8];
function model(P, L) {
  L = L || E.solveLogic(P, { maxT: 5 });
  let think = 0; for (const r of L.rounds) think += COST[r.t] + (r.t === 5 ? Math.min(8, (r.depth || 0) * .5) : 0) + Math.max(0, r.n - 1) * .18;
  let taps = 0; for (let i = 0; i < P.N; i++) if (P.G[i] < 0) taps += L.D[i] === 1 ? 2 : 1;
  return 0.8 + .04 * P.N + .32 * taps + think * (1 + P.N / 160);
}
function target(P, L) { return Math.round(model(P, L) * 1.3 * 2) * 5; }   // tenths, on 0.5 s steps
module.exports = { model, target };
if (require.main === module) {
  const S = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'stages.json'), 'utf8'));
  S.levels.forEach((Lv, l) => {
    const d = Lv.s.map(s => s.d), q = Lv.s.map(s => s.q).sort((a, b) => a - b), tm = Lv.s.map(s => s.tm).sort((a, b) => a - b), k = {}, sz = {};
    Lv.s.forEach(s => { k[s.k] = (k[s.k] || 0) + 1; sz[s.w + 'x' + s.h] = (sz[s.w + 'x' + s.h] || 0) + 1; });
    console.log(`L${l + 1} ${Lv.g} n=${Lv.s.length} D ${Math.min(...d).toFixed(1)}-${Math.max(...d).toFixed(1)} med ${d.slice().sort((a, b) => a - b)[d.length >> 1].toFixed(2)} q min ${q[0]} med ${q[q.length >> 1]} tm med ${(tm[tm.length >> 1] / 10)}s k ${JSON.stringify(k)} ${JSON.stringify(sz)}`);
  });
}
