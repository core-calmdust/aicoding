/* A vs B on the same deals (both ways): the average points per hand (A − B) and the hands won.
   node domino/tools/duel.js <A> <B> [hands=400] [rule=block] [players=2]   (A, B: a level, or a JSON level spec) */
const E = require('../engine.js'), AI = require('../ai.js');
const [a, b, hn, rule = 'block', pl] = process.argv.slice(2), H = +hn || 400, PL = +pl || (rule === 'partner' ? 4 : 2);
const spec = x => /^\d+$/.test(x) ? +x : JSON.parse(x);
const A = spec(a), B = spec(b), rnd = E.rng(99);
const pick = (G, L) => typeof L === 'number' ? AI.choose(G, L, rnd) : AI.chooseSpec(G, L, rnd);
let diff = 0, w = 0, l = 0, n = 0; const t0 = Date.now();
for (let k = 0; k < H; k++) for (const sw of [0, 1]) {
  const M = E.newMatch({ rule, players: PL }); M.hand = 1; const G = E.newHand(M, E.rng(5000 + k));
  const lvOf = s => (G.teams[s] === 0) !== !!sw ? A : B;
  while (!G.over) E.apply(G, pick(G, lvOf(G.turn)));
  const ta = sw ? 1 : 0, tb = 1 - ta, d = G.pts[ta] - G.pts[tb]; diff += d; n++; if (d > 0) w++; else if (d < 0) l++;
}
console.log(`${a} vs ${b} (${rule} ${PL}p): ${(diff / n).toFixed(2)} pts/hand, hands ${w}-${l} of ${n}  [${((Date.now() - t0) / 1000).toFixed(0)}s]`);
