// 立体四目並べ — AI self-play bench: node cube4/tools/bench.js [games per pair] [z] [levels...]
// Plays each pair of levels both ways (each side first half the games) with a random first few moves for variety; prints the
// win rate of the higher level and the average time per move.
'use strict';
const E = require('../engine.js');
const N = +process.argv[2] || 20, Z = +process.argv[3] || 1;
const LV = process.argv.slice(4).map(Number); const pairs = [];
const levels = LV.length ? LV : [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20];
for (let i = 0; i + 1 < levels.length; i++) pairs.push([levels[i], levels[i + 1]]);
// each pair of games starts from the same random opening (OPEN plies: the first player's edge is evened out, the colours swap)
const OPEN = +(process.env.OPEN || 4);
function game(a, b, seed) {   // a plays first; returns 1 / 2 / 0
  const r = E.rng('b' + seed), ro = E.rng('o' + Math.floor(seed / 2)), pos = new E.Pos(Z); let ms = 0, n = 0;
  for (let i = 0; i < OPEN; i++) { const L = pos.moves(); pos.play(L[Math.floor(ro() * L.length)]); }
  while (!pos.over()) {
    const lv = pos.side() === 1 ? a : b, t = Date.now();
    const m = E.think(pos, { level: lv, rnd: r }).move; ms += Date.now() - t; n++;
    pos.play(m);
  }
  return { w: pos.win, ms: ms / n, ply: pos.ply };
}
for (const [lo, hi] of pairs) {
  let hw = 0, d = 0, ms = 0, pl = 0, fw = 0;
  for (let g = 0; g < N; g++) {
    const hiFirst = g % 2 === 0, res = hiFirst ? game(hi, lo, lo * 1000 + g) : game(lo, hi, lo * 1000 + g);   // (g and g+1: the same opening, colours swapped)
    ms += res.ms; pl += res.ply; if (res.w === 1) fw++;
    if (!res.w) d++; else if ((res.w === 1) === hiFirst) hw++;
  }
  console.log(`Lv.${hi} vs Lv.${lo}: ${(hw / N * 100).toFixed(0)}% (draws ${d}), first player wins ${(fw / N * 100).toFixed(0)}%, ${(ms / N).toFixed(0)} ms/move, ${(pl / N).toFixed(1)} plies`);
}
