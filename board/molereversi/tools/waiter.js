// the waiting player (v1.3, 2026-12-11 ユーザー「待ち寄りの戦術で Lv15 に簡単に勝てる」「叩いたのを見て角やそれに繋がる手を狙い撃ち、
// 嫌なところは伸ばさない」): it lets the AI whack first and picks from the fresh hand that comes after, but strikes at once
// (rfast) at a corner, a half mole (both may play it) or a mole within `smart` of its best square.
// node molereversi/tools/waiter.js <AI level> <games> [json: { react, rfast, smart, depth, engine: 'k' (engine.js valuesK) | 'old' (values), wait }]
// A: { react: .6, rfast: .3, smart: .3, depth: 3, engine: 'old' }   B: the same with { depth: 4, engine: 'k', exact: 10 }
const E = require('../engine.js');
const [LV, N, VJ] = process.argv.slice(2);
const V = Object.assign({ react: .6, rfast: .3, smart: .3, depth: 3, engine: 'old', exact: 0, wait: 1, deadline: 1.1 }, VJ ? JSON.parse(VJ) : {});
const CORNER = [0, 7, 56, 63];
function waiter(c, seed) {
  const r = E.rng(seed); let plan = null, cacheN = -1, vals = null;
  return { tick(G) {
    if (G.over) return -1;
    if (plan) { const m = E.moleAt(G, plan.sq); if (!m || m.id !== plan.id || G.n !== plan.n) plan = null; else if (G.t >= plan.at) { plan = null; return E.ready(G, c) ? m.sq : -1; } else return -1; }
    if (!E.ready(G, c)) return -1;
    if (cacheN !== G.n) { cacheN = G.n; vals = V.engine === 'k' ? E.valuesK(G.board, c, V.depth, null, V.exact) : E.values(G.board, c, V.depth); }
    const el = G.t - (G.nextSpawn - G.R.WAVE), oppDone = G.used[3 - c] === G.wave;
    let pick = null, pv = -1e18;
    for (const m of G.moles) {
      if (m.gone || !E.hittable(G, m) || !(m.k & c) || m.t0 + G.R.LIFE < G.t + Math.min(V.react, V.rfast) + .05) continue;
      const v = vals[m.sq] + (CORNER.includes(m.sq) ? 1e6 : 0) + (m.k === 3 ? 300 : 0);
      if (v > pv) { pv = v; pick = m; }
    }
    if (!pick) return -1;
    const all = Object.values(vals), b = Math.max(...all), w = Math.min(...all);
    const hot = pv >= 1e6 || pick.k === 3 || pv >= b - (b - w) * V.smart;
    if (V.wait && !hot && !oppDone && el < V.deadline) return -1;
    plan = { sq: pick.sq, id: pick.id, at: G.t + Math.max(.2, (hot ? V.rfast : V.react) + (r() - .5) * .1), n: G.n };
    return -1;
  } };
}
let sc = 0, cH = 0, cA = 0; const n = +N || 100;
for (let g = 0; g < n; g++) {
  const hc = g % 2 ? 1 : 2, seed = 777 + g, G = E.create({ seed }), P = [];
  P[hc] = waiter(hc, seed * 3 + 1); P[3 - hc] = E.ai(+LV, 3 - hc, seed * 7 + 5);
  while (!G.over && G.t < 400) { E.step(G, 1 / 30); for (const c of (G.rnd() < .5 ? [1, 2] : [2, 1])) { const sq = P[c].tick(G); if (sq >= 0) E.hit(G, c, sq); } }
  const res = E.result(G); sc += res.win === hc ? 1 : res.win === 0 ? .5 : 0;
  for (const k of CORNER) { if (G.board[k] === hc) cH++; else if (G.board[k] === 3 - hc) cA++; }
}
console.log('AI Lv' + LV, JSON.stringify(V), '→ waiter', (sc / n).toFixed(3), 'corners waiter/AI', (cH / n).toFixed(2), (cA / n).toFixed(2));
