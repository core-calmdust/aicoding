// balance runs: node molereversi/tools/sim.js <lvA> <lvB> <games> [seed0] [rule JSON]
// A plays black in even games, white in odd games. Prints A's score (win 1, draw .5), black's score, mean time, mean discs.
const E = require('../engine.js');
const [a, b, n, s0, rj] = process.argv.slice(2);
const rule = rj ? JSON.parse(rj) : undefined;
let sa = 0, sb = 0, T = 0, D = 0, wipe = 0;
for (let i = 0; i < +n; i++) {
  const ab = i % 2 === 0, r = E.selfplay(ab ? +a : +b, ab ? +b : +a, (+s0 || 1) * 1000 + i, { rule });
  const black = r.win === 1 ? 1 : r.win === 0 ? .5 : 0;
  sb += black; sa += ab ? black : 1 - black; T += r.t; D += r.b + r.w; if (!r.b || !r.w) wipe++;
}
console.log(JSON.stringify({ a: +a, b: +b, n: +n, A: +(sa / n).toFixed(3), black: +(sb / n).toFixed(3), t: +(T / n).toFixed(1), discs: +(D / n).toFixed(1), wipe }));
