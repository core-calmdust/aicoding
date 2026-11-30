/* the AI's thinking time per move, as the game calls it: node domino/tools/timing.js [hands=60] [level=20] [budget=700]
   Every rule (2-player draw / block / fives, partners), the AI on every seat; reports the average, the 99th percentile and the
   worst move (ms). Run it on a quiet machine: other heavy processes make the worst case meaningless. */
const E = require('../engine.js'), AI = require('../ai.js');
const [H, LV, BUD] = [+process.argv[2] || 60, +process.argv[3] || 20, +process.argv[4] || 700];
const r = E.rng(777);
for (const [rule, n] of [['draw', 2], ['block', 2], ['fives', 2], ['partner', 4]]) {
  const T = [];
  for (let h = 0; h < H; h++) {
    const M = E.newMatch({ rule, players: n }); M.hand = 1; const G = E.newHand(M, r);
    let g = 0; while (!G.over && g++ < 300) { const L = E.legal(G); let m = L[0]; if (L.length > 1) { const t0 = process.hrtime.bigint(); m = AI.choose(G, LV, r, { budget: BUD }); T.push(Number(process.hrtime.bigint() - t0) / 1e6); } E.apply(G, m); }
  }
  T.sort((a, b) => a - b);
  console.log(`${rule} ${n}p Lv.${LV}: ${T.length} moves · avg ${(T.reduce((a, b) => a + b, 0) / T.length).toFixed(1)} ms · p99 ${T[Math.floor(T.length * .99)].toFixed(0)} ms · max ${T[T.length - 1].toFixed(0)} ms`);
}
