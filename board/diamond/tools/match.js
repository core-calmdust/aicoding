// AI self-play ladder: node diamond/tools/match.js <rule> <players> <lvA> <lvB> <games> [seed]
// Seat 0 plays lvA, every other seat lvB; seats rotate each game so A sits everywhere. Prints JSON: A's wins / games.
const E = require('../engine.js');
const [rule = 'std', np = '2', la = '5', lb = '1', ng = '10', sd = '1'] = process.argv.slice(2);
let seed = +sd; const rng = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
E.setRng(rng);
const n = +np, A = +la, B = +lb; let wa = 0, wb = 0, dr = 0, plies = 0, ms = 0, mc = 0, why = {};
for (let g = 0; g < +ng; g++) {
  const seatA = g % n; let s = E.newGame(rule, n);
  // two random opening moves so the games differ
  for (let k = 0; k < 2 && !s.done; k++) { const m = E.moves(s); E.apply(s, m[Math.floor(rng() * m.length)]); }
  while (!s.done) { const lv = s.turn === seatA ? A : B; const t0 = Date.now(); const r = E.think(s, lv, { rng }); ms += Date.now() - t0; mc++; if (!r) { s.turn = (s.turn + 1) % n; continue; } E.apply(s, r.m); }
  plies += s.ply; why[s.done.why] = (why[s.done.why] || 0) + 1;
  if (s.done.draw) dr++; else if (s.done.win === seatA) wa++; else wb++;
}
console.log(JSON.stringify({ rule, n, A, B, games: +ng, winA: wa, winB: wb, draw: dr, rateA: +(wa / +ng).toFixed(3), avgPly: Math.round(plies / +ng), msPerMove: Math.round(ms / mc), why }));
