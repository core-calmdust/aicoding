/* メキシカン・トレイン — AI strength: node domino/tools/marena.js [rounds=200] [players=4] [levels=1,6,11,16,20] [budget=150]
   Each round: one seat plays level A, the others level B (seats rotated, the same deal for each pairing both ways); the score
   is the pips difference (A's pips − the average of the others'): negative is good for A. Reports A's mean margin per pair, and
   the time per move. */
const X = require('../mexican.js'), AI = require('../mexai.js');
const args = process.argv.slice(2), RN = +args[0] || 200, PL = +args[1] || 4, LV = (args[2] || '1,6,11,16,20').split(',').map(x => /n$/.test(x) ? x : +x), BUD = +args[3] || 150;
const times = {}; const tm = (lv, ms) => { const t = times[lv] || (times[lv] = { n: 0, s: 0, mx: 0 }); t.n++; t.s += ms; if (ms > t.mx) t.mx = ms; };
const pick = (G, lv, r) => typeof lv === 'string' ? AI.chooseSpec(G, Object.assign({}, AI.LEVELS[parseInt(lv)], { noinf: true }), r) : AI.choose(G, lv, r, { budget: BUD });
function round(lvA, lvB, seed, seatA) {
  const M = X.newMatch({ players: PL }); M.ri = (seed % 13) - 1; const r = X.rng(seed), G = X.newHand(M, r, null); const rr = X.rng(seed * 7 + 1);
  let g = 0; while (!G.over && g++ < 3000) { const lv = G.turn === seatA ? lvA : lvB; const L = X.legal(G); let m = L[0]; if (L.length > 1) { const t0 = process.hrtime.bigint(); m = pick(G, lv, rr); tm(lv, Number(process.hrtime.bigint() - t0) / 1e6); } X.apply(G, m); }
  const p = G.res.pips; let o = 0; for (let i = 0; i < PL; i++) if (i !== seatA) o += p[i]; return p[seatA] - o / (PL - 1);
}
const t0 = Date.now();
const FIELD = args[4] ? +args[4] : 0;   // a 5th argument: each level alone against a field of that level (a common yardstick)
if (FIELD) { for (const lv of LV) { let sum = 0, sq = 0; for (let k = 0; k < RN; k++) { const d = round(lv, FIELD, 5000 + k, k % PL); sum += d; sq += d * d; } const mu = sum / RN, se = Math.sqrt(Math.max(0, sq / RN - mu * mu) / RN); console.log(`Lv${lv} vs a field of Lv${FIELD}: ${mu >= 0 ? '+' : ''}${mu.toFixed(1)} ± ${se.toFixed(1)} pips`); } }
else for (let i = 0; i < LV.length; i++) for (let j = 0; j < LV.length; j++) if (i !== j) {
  let sum = 0, sq = 0; for (let k = 0; k < RN; k++) { const d = round(LV[i], LV[j], 1000 + k, k % PL); sum += d; sq += d * d; }
  const mu = sum / RN, se = Math.sqrt(Math.max(0, sq / RN - mu * mu) / RN);
  console.log(`Lv${LV[i]} (1 seat) vs Lv${LV[j]} (${PL - 1} seats): ${mu >= 0 ? '+' : ''}${mu.toFixed(1)} ± ${se.toFixed(1)} pips`);
}
console.log('ms/move:', Object.keys(times).map(x => `Lv${x} ${(times[x].s / times[x].n).toFixed(1)}/${times[x].mx.toFixed(0)}`).join(' · '));
console.log('time', ((Date.now() - t0) / 1000).toFixed(0) + 's');
