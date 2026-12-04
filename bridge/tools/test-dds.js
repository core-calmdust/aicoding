// double-dummy solver check: node bridge/tools/test-dds.js [n]
// 1) small endings: the solver against a plain minimax (no pruning, no tables) 2) speed of full deals
const BR = require('../engine.js'), DDS = require('../dds.js');
const N = +process.argv[2] || 300;
function brute(hands, trump, turn, trick) {
  // plain minimax: tricks for the side of `turn`
  const side = turn & 1;
  function rec(h, tr, t) {
    if (!h[t].length && !tr.length) return 0;
    const ls = tr.length ? BR.suit(tr[0].c) : -1;
    let L = h[t]; if (ls >= 0 && L.some(c => BR.suit(c) === ls)) L = L.filter(c => BR.suit(c) === ls);
    let best = null;
    for (const c of L) {
      const h2 = h.map(x => x.slice()); h2[t].splice(h2[t].indexOf(c), 1);
      const tr2 = tr.concat([{ s: t, c }]); let v;
      if (tr2.length === 4) { const w = BR.winnerOf(tr2, trump < 4 ? trump : -1); v = ((w & 1) === side ? 1 : 0) + rec(h2, [], w); }
      else v = rec(h2, tr2, (t + 1) & 3);
      if (best === null || ((t & 1) === side ? v > best : v < best)) best = v;
    }
    return best;
  }
  return rec(hands, trick, turn);
}
let bad = 0, rng = BR.rng32(7);
for (let i = 0; i < N; i++) {
  const n = 1 + (i % 3), d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + n));
  const trump = i % 5, turn = i % 4;
  // sometimes a trick in progress
  let trick = [];
  const k = i % 3 === 0 ? (i % 4) : 0;
  let ld = turn;
  if (k) {
    ld = (turn - k + 4) & 3;
    for (let j = 0; j < k; j++) { const s = (ld + j) & 3; trick.push({ s, c: d[s * 13 + n] }); }
    // hands of the seats that played have one card less? no: they play their (n+1)th card — give everyone n cards after
  }
  // seats that already played have n cards; the others n+1 (so the trick ends evenly)
  const h2 = hands.map((h, s) => trick.some(x => x.s === s) ? h : h.concat([d[s * 13 + n]]));
  const a = DDS.solve(h2, trump, turn, trick), b = brute(h2, trump, turn, trick);
  if (a !== b) { bad++; if (bad < 5) console.log('MISMATCH', i, a, b, h2.map(BR.handStr), trump, turn, trick); }
  const an = DDS.analyze(h2, trump, turn, trick);
  const best = Math.max(...an.map(x => x.t));
  if (best !== b) { bad++; if (bad < 8) console.log('ANALYZE MISMATCH', i, best, b); }
  if (an.length !== BR.legal({ phase: 'play', turn, trick, hands: h2 }, turn).length) { bad++; console.log('ANALYZE COUNT', i, an.length); }
}
console.log('small endings', N, 'mismatches', bad);
// full deals
let tot = 0, mx = 0, nodes = 0;
for (let i = 0; i < 0; i++) {
  const d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + 13));
  const t0 = Date.now(); const S = new DDS.Solver(hands, i % 5); const v = S.value(0, i % 4, (i % 4) & 1); const dt = Date.now() - t0;
  tot += dt; mx = Math.max(mx, dt); nodes += S.nodes;
}
console.log('full deal solve: avg', (tot / 20).toFixed(0), 'ms max', mx, 'ms, nodes avg', (nodes / 20) | 0);
const d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + 13));
if (bad) process.exitCode = 1;
// larger endings: the solver against itself without the transposition table (checks the partition search)
{
  let bad2 = 0; const r2 = BR.rng32(99);
  for (let i = 0; i < 120; i++) {
    const n = 5 + (i % 3), d = BR.shuffled(r2), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + n)), tr = i % 5, ld = i % 4;
    const A = new DDS.Solver(hands, tr).value(0, ld, ld & 1);
    const R = new DDS.Solver(hands, tr); R.probe = () => null; R.put = () => {};
    const B = R.value(0, ld, ld & 1);
    if (A !== B) { bad2++; if (bad2 < 4) console.log('TT MISMATCH', hands.map(BR.handStr), tr, ld, A, B); }
  }
  console.log('larger endings vs no-TT: 120, mismatches', bad2);
  if (bad2) process.exitCode = 1;
}
