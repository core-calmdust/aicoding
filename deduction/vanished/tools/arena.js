// AI strength: many games at tables of mixed levels; the winner beats every other seat (pairwise), Elo fitted (Bradley–Terry).
// node vanished/tools/arena.js [games=3000] [players=4] [levels=1..20] [seed]      (env OV = level parameter overrides, JSON)
'use strict';
const path = require('path'); require(path.join(__dirname, '..', 'engine.js')); require(path.join(__dirname, '..', 'ai.js'));
const VN = globalThis.VN, AI = globalThis.VNAI;
if (process.env.OV) globalThis.VN_PARAM_OV = JSON.parse(process.env.OV);
const NG = +process.argv[2] || 3000, NP = +process.argv[3] || 4;
const LVS = process.argv[4] ? process.argv[4].split(',').map(Number) : Array.from({ length: 20 }, (_, i) => i + 1);
let seed = +process.argv[5] || 12345;
const rng = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 1e9) / 1e9; };
const W = {}, N = {};
const add = (a, b, s) => { W[a] = W[a] || {}; N[a] = N[a] || {}; W[a][b] = (W[a][b] || 0) + s; N[a][b] = (N[a][b] || 0) + 1; };
const t0 = Date.now(); let rounds = 0, none = 0;
const span = +(process.env.SPAN || 3);
for (let g = 0; g < NG; g++) {
  const c = Math.floor(rng() * LVS.length), seats = [];
  for (let i = 0; i < NP; i++) seats.push(LVS[Math.max(0, Math.min(LVS.length - 1, c + Math.floor(rng() * (2 * span + 1)) - span))]);
  const G = VN.newGame({ players: NP, seed: (rng() * 2 ** 32) >>> 0 });
  const A = seats.map((L, p) => new AI.Agent(G, p, L, VN.rng((rng() * 2 ** 32) >>> 0)));
  let guard = 0; while (!G.over && guard++ < 600) AI.playTurn(G, A);
  rounds += G.no;
  if (G.winner < 0) { none++; continue; }
  const w = seats[G.winner];
  for (let p = 0; p < NP; p++) if (p !== G.winner && seats[p] !== w) { add(w, seats[p], 1); add(seats[p], w, 0); }
}
const L = LVS.filter((v, i, a) => a.indexOf(v) === i);
let R = Object.fromEntries(L.map(l => [l, 0]));
for (let it = 0; it < 3000; it++) {
  const nr = {};
  for (const a of L) {
    let num = 0, den = 0;
    for (const b of L) { if (a === b || !N[a] || !N[a][b]) continue; const e = 1 / (1 + Math.pow(10, (R[b] - R[a]) / 400)); num += W[a][b] - N[a][b] * e; den += N[a][b] * e * (1 - e); }
    nr[a] = R[a] + (den ? 400 / Math.LN10 * num / den * .5 : 0);
  }
  const m = nr[L[0]]; for (const a of L) nr[a] -= m; R = nr;
}
console.log(`games ${NG} players ${NP} ${((Date.now() - t0) / 1000).toFixed(1)}s  avg rounds ${(rounds / NG).toFixed(2)}  unsolved ${none}`);
let prev = null;
for (const a of L) { const pairs = L.filter(b => N[a] && N[a][b]).reduce((s, b) => s + N[a][b], 0); console.log(`Lv${String(a).padStart(2)}  Elo ${Math.round(R[a]).toString().padStart(5)}  step ${prev == null ? '' : Math.round(R[a] - prev)}  pairs ${pairs}`); prev = R[a]; }
console.log(JSON.stringify(Object.fromEntries(L.map(a => [a, Math.round(R[a])]))));
