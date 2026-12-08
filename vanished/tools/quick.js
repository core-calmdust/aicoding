// quick timing / sanity: node vanished/tools/quick.js [games] [level]
'use strict';
const path = require('path'); require(path.join(__dirname, '..', 'engine.js')); require(path.join(__dirname, '..', 'ai.js'));
const VN = globalThis.VN, AI = globalThis.VNAI;
const N = +(process.argv[2] || 20), L = +(process.argv[3] || 20), n = +(process.argv[4] || 4);
let turns = 0, t0 = Date.now(), wins = Array(n).fill(0), none = 0, wrong = 0;
for (let g = 0; g < N; g++) {
  const R = VN.rng(1000 + g), G = VN.newGame({ players: n, rand: R });
  const A = [...Array(n)].map((_, p) => new AI.Agent(G, p, L, VN.rng(77 + g * 9 + p)));
  let guard = 0;
  while (!G.over && guard++ < 400) { const ev = AI.playTurn(G, A); ev.forEach(e => { if (e && e.t === 'accuse' && !e.ok) wrong++; }); }
  turns += G.no; if (G.winner >= 0) wins[G.winner]++; else none++;
}
console.log('games', N, 'L', L, 'avg rounds', (turns / N).toFixed(1), 'ms/game', ((Date.now() - t0) / N).toFixed(0), 'wins', wins.join(' '), 'none', none, 'wrong', wrong);
