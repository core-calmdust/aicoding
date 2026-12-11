/* AI strength by level: node domino/tools/arena.js [hands=2000] [rule=block] [players=2] [levels=1,3,6,9,12,15,18,20]
   Every pair of the levels plays hands (seats swapped each hand, the same deal both ways); a hand is won by the side with more
   points in it (no points: a draw). Bradley–Terry Elo (Lv.1 = 0) and the time per AI move. */
const E = require('../engine.js'), AI = require('../ai.js');
const args = process.argv.slice(2), HANDS = +args[0] || 2000, RULE = args[1] || 'block', PL = +args[2] || (RULE === 'partner' ? 4 : 2);
const FREE = args.includes('free');
const LV = (args[3] || '1,3,6,9,12,15,18,20').split(',').map(x => /[np]$/.test(x) ? x : +x), MATCH = args.includes('match');
const rnd = E.rng(12345);
// a level ending in n (e.g. 20n): that level's Monte Carlo without the inference (hidden hands dealt at random) — for comparison
// a level ending in p (e.g. 20p): that level, but it never takes the free draw (plays whenever it can) — the free-draw comparison
const pick = (G, lv) => typeof lv !== 'string' ? AI.choose(G, lv, rnd) : /p$/.test(lv) ? AI.choose(Object.assign({}, G, { free: false }), parseInt(lv), rnd) : AI.chooseSpec(G, Object.assign({}, AI.LEVELS[parseInt(lv)], { noinf: true }), rnd);
const times = {}; const tm = (lv, ms) => { const t = times[lv] || (times[lv] = { n: 0, s: 0, mx: 0 }); t.n++; t.s += ms; if (ms > t.mx) t.mx = ms; };
function playMatch(lvA, lvB, seed, swap) {
  const M = E.newMatch({ rule: RULE, players: PL, free: FREE }); const r = E.rng(seed);
  let h = 0;
  while (!M.over && h++ < 60) {
    const G = E.newHand(M, r); const lvOf = s => ((G.teams[s] === 0) !== swap) ? lvA : lvB; let g = 0;
    while (!G.over && g++ < 500) { const lv = lvOf(G.turn), t0 = process.hrtime.bigint(); const m = pick(G, lv); const ms = Number(process.hrtime.bigint() - t0) / 1e6; if (E.legal(G).length > 1) tm(lv, ms); E.apply(G, m); E.settle(M); }
    E.settle(M);
  }
  const a = swap ? 1 : 0; return M.winner < 0 ? 0 : M.winner === a ? 1 : -1;
}
function playHand(lvA, lvB, seed, swap) {
  if (MATCH) return playMatch(lvA, lvB, seed, swap);
  // seats: team 0 = A unless swap; in 4 players the partners share a level
  const M = E.newMatch({ rule: RULE, players: PL, free: FREE }); const r = E.rng(seed);
  M.hand = 1; // (later hand: leaders by rotation / lot, any tile)
  const G = E.newHand(M, r);
  const lvOf = s => ((G.teams[s] === 0) !== swap) ? lvA : lvB;
  let g = 0;
  while (!G.over && g++ < 500) {
    const lv = lvOf(G.turn), t0 = process.hrtime.bigint();
    const m = pick(G, lv);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6; if (E.legal(G).length > 1) tm(lv, ms);
    E.apply(G, m);
  }
  const p = G.pts, a = swap ? 1 : 0, b = swap ? 0 : 1;
  if (PL === 2 || RULE === 'partner' || (RULE === 'fives' && PL === 4)) return Math.sign(p[a] - p[b]);
  // individuals (3–4): A in seat 0, the rest B
  return 0;
}
const res = {}; const key = (a, b) => a + '-' + b;
const t0 = Date.now();
for (let i = 0; i < LV.length; i++) for (let j = i + 1; j < LV.length; j++) {
  const A = LV[i], B = LV[j]; let w = 0, l = 0, d = 0;
  const per = Math.max(20, Math.round(HANDS / 2));
  for (let k = 0; k < per; k++) { const seed = 1000 + k * 7919 + i * 131 + j * 17; for (const sw of [false, true]) { const r = playHand(A, B, seed, sw); if (r > 0) w++; else if (r < 0) l++; else d++; } }
  res[key(A, B)] = { w, l, d };
  console.log(`Lv${A} vs Lv${B}: ${w}-${l}-${d}  (${(100 * (w + d / 2) / (w + l + d)).toFixed(1)}%)`);
}
// Bradley–Terry (iterative)
const R = {}; LV.forEach(x => R[x] = 1);
for (let it = 0; it < 500; it++) { for (const x of LV) { let num = 0, den = 0; for (const y of LV) { if (x === y) continue; const k = x < y ? key(x, y) : key(y, x), r = res[k]; if (!r) continue; const wx = x < y ? r.w + r.d / 2 : r.l + r.d / 2, n = r.w + r.l + r.d; num += wx; den += n / (R[x] + R[y]); } R[x] = num / den; } }
const base = R[LV[0]];
console.log('Elo:', LV.map(x => `Lv${x} ${Math.round(400 * Math.log10(R[x] / base))}`).join(' · '));
console.log('ms/move:', LV.map(x => times[x] ? `Lv${x} ${(times[x].s / times[x].n).toFixed(1)}/${times[x].mx.toFixed(0)}` : '').join(' · '));
console.log('time', ((Date.now() - t0) / 1000).toFixed(0) + 's');
