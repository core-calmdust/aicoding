// node tools/selfplay.js games lvA lvB [seed] — AI vs AI, colours swapped each game: black / white win rates and A vs B
// (V=1 prints each game)
const E = require('../engine.js');
const [G, A, B] = [+process.argv[2] || 10, +process.argv[3] || 5, +process.argv[4] || 5];
let M = 0, T = 0, P = 0, bw = 0, ww = 0, dr = 0, aw = 0, sum = 0, t0 = Date.now(), seed = +process.argv[5] || 1;
for (let g = 0; g < G; g++) {
  let b = E.start(), p = +process.env.FIRST || 1, tr = 1, pick = false;
  const lv = g % 2 ? { 1: B, 2: A } : { 1: A, 2: B };
  let n = 0, miss = 0, picks = 0;
  while (p && n < 400) {
    if (pick) { const q = E.pickFor(b, p, lv[3 - p]); b = E.play(b, p, q); picks++; const nx = E.after(b, p); p = nx.p; tr = nx.tr; pick = false; continue; }
    const r = E.think(b, p, lv[p], seed++ * 7919, tr); const s = E.simulate(b, p, r.shot);
    if (!s.ok) miss++; b = s.board; const nx = E.nextTurn(b, p, s.ok, tr); p = nx.p; tr = nx.tr; pick = nx.pick; n++;
  }
  M += miss; T += n; P += picks;
  const [x, o] = E.count(b); sum += x - o;
  if (x > o) bw++; else if (o > x) ww++; else dr++;
  const aIs = g % 2 ? 2 : 1; if ((x > o && aIs === 1) || (o > x && aIs === 2)) aw++;
  if (process.env.V) console.log(g, x, o, 'throws', n, 'misses', miss, 'picks', picks);
}
console.log(`games ${G}  black ${(100 * bw / G).toFixed(1)}% white ${(100 * ww / G).toFixed(1)}% draw ${(100 * dr / G).toFixed(1)}%  avg diff ${(sum / G).toFixed(1)}  A(Lv${A}) wins ${(100 * aw / G).toFixed(1)}%  throws/game ${(T / G).toFixed(1)} failed ${(100 * M / T).toFixed(1)}% picks/game ${(P / G).toFixed(2)}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
