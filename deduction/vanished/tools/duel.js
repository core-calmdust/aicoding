// one seat at level A against the others at level B: node vanished/tools/duel.js A B [games=400] [players=4]   (env OVA / OVB: parameter overrides for A / B as JSON)
'use strict';
const path = require('path'); require(path.join(__dirname, '..', 'engine.js')); require(path.join(__dirname, '..', 'ai.js'));
const VN = globalThis.VN, AI = globalThis.VNAI;
const A = +process.argv[2], B = +process.argv[3], NG = +process.argv[4] || 400, NP = +process.argv[5] || 4;
const OVA = process.env.OVA ? JSON.parse(process.env.OVA) : null, OVB = process.env.OVB ? JSON.parse(process.env.OVB) : null;
let w = 0, n = 0, rounds = 0;
for (let g = 0; g < NG; g++) {
  const G = VN.newGame({ players: NP, seed: 5000 + g }), hero = g % NP;
  const ag = [...Array(NP)].map((_, p) => { globalThis.VN_PARAM_OV = p === hero ? (OVA ? { [A]: OVA } : null) : (OVB ? { [B]: OVB } : null); return new AI.Agent(G, p, p === hero ? A : B, VN.rng(900 + g * 7 + p)); });
  let guard = 0; while (!G.over && guard++ < 600) AI.playTurn(G, ag);
  rounds += G.no; if (G.winner >= 0) { n++; if (G.winner === hero) w++; }
}
const p = w / n, se = Math.sqrt(p * (1 - p) / n);
console.log(`Lv${A}${OVA ? '*' : ''} vs ${NP - 1}×Lv${B}${OVB ? '*' : ''}: win ${(p * 100).toFixed(1)}% ± ${(se * 100).toFixed(1)} (fair ${(100 / NP).toFixed(1)}%), games ${n}, rounds ${(rounds / NG).toFixed(2)}`);
