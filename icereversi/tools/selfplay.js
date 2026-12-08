// node tools/selfplay.js games lvA lvB [seed] — AI vs AI, colours swapped each game: black / white win rates (komi in), A vs B,
// RULES=h / w / c (any mix) turns on the house scoring / the wall / the chain. discs left on the board, discs knocked off and flips per flick. HEAVY=… overrides the engine's (for measuring). D=1: a sweep is printed as ±999.
const E = require('../engine.js');
const [G, A, B] = [+process.argv[2] || 10, +process.argv[3] || 5, +process.argv[4] || 5];
const RULES = E.setRules({ house: /h/.test(process.env.RULES || ''), wall: /w/.test(process.env.RULES || ''), chain: /c/.test(process.env.RULES || '') });
let sweeps = 0, seed = +process.argv[5] || 1, bw = 0, ww = 0, dr = 0, aw = 0, sum = 0, left = 0, fell = 0, flips = 0, T = 0; const t0 = Date.now(), diffs = [];
for (let g = 0; g < G; g++) {
  const lv = g % 2 ? { 1: B, 2: A } : { 1: A, 2: B };
  let b = E.start();
  for (let n = 0; n < 2 * E.STOCK; n++) {
    const p = E.turnOf(n), r = E.think(b, p, lv[p], seed++ * 7919, E.leftOf(n, p)), s = E.simulate(b, p, r.shot);
    fell += s.fell.length; flips += s.flips.length; T++; b = s.board; if (E.sweepOf(b, n + 1)) { sweeps++; break; }
  }
  const sc = E.score(b, null, E.sweepOf(b, 99) ? 99 : null); diffs.push(sc.sweep ? (sc.sweep === 1 ? 999 : -999) : sc.diff); sum += sc.diff; { const [cb, cw] = E.count(b); left += cb + cw; }
  if (sc.winner === 1) bw++; else if (sc.winner === 2) ww++; else dr++;
  const aCol = g % 2 ? 2 : 1; if (sc.winner === aCol) aw++; else if (!sc.winner) aw += .5;
  if (process.env.V) console.log(g, JSON.stringify(sc));
}
const pc = x => (100 * x / G).toFixed(1) + '%';
console.log(`games ${G}  black ${pc(bw)} white ${pc(ww)} draw ${pc(dr)}  avg diff ${(sum / G).toFixed(2)}  A(Lv${A}) ${pc(aw)}  left ${(left / G).toFixed(1)}  fell/flick ${(fell / T).toFixed(2)}  flips/flick ${(flips / T).toFixed(2)}  sweeps ${sweeps}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (process.env.D) console.log(diffs.join(','));
