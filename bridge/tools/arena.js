// AI strength: node bridge/tools/arena.js A B deals [seed]
// Duplicate: every deal is played twice — table 1: North–South level A, East–West level B; table 2 the other way round.
// The bidding is the system's (levels below 8 add noise to it), the play is each level's. Result: IMPs per deal for A.
const BR = require('../engine.js'), BS = require('../bidsys.js'), AI = require('../ai.js');
const A = +process.argv[2] || 12, B = +process.argv[3] || 7, N = +process.argv[4] || 20, seed = +process.argv[5] || 1;
const rng = BR.rng32(seed);
let tm = 0, moves = 0, mx = 0;
function playDeal(hands, dealer, vul, lvNS, lvEW, r) {
  const S = BR.newBoard(hands, dealer, vul, 1);
  while (S.phase === 'auction') BR.call(S, S.turn, BS.choose(S, S.turn, side(S.turn) ? lvEW : lvNS, r).c);
  while (S.phase === 'play') {
    const seat = S.turn, who = AI.viewerOf(S, seat), lv = side(who) ? lvEW : lvNS;
    const t0 = Date.now(); const c = AI.decide(S, seat, lv, r); const dt = Date.now() - t0; tm += dt; moves++; mx = Math.max(mx, dt);
    BR.play(S, seat, c);
  }
  return S;
}
const side = s => s & 1;
let imp = 0, sum = 0;
for (let i = 0; i < N; i++) {
  const d = BR.shuffled(rng), hands = [0, 1, 2, 3].map(k => d.slice(k * 13, k * 13 + 13));
  const dealer = i % 4, vul = BR.boardVul(i + 1);
  const r1 = BR.rng32(seed * 1000 + i), r2 = BR.rng32(seed * 1000 + i);
  const t1 = playDeal(hands, dealer, vul, A, B, r1), t2 = playDeal(hands, dealer, vul, B, A, r2);
  const ns1 = BR.dupScoreNS(t1), ns2 = BR.dupScoreNS(t2);
  const im = BR.imps(ns1 - ns2); imp += im; sum += ns1 - ns2;
  if (process.argv[6]) console.log(i, BR.contractName(t1.contract), t1.won, ns1, '|', BR.contractName(t2.contract), t2.won, ns2, im);
}
console.log(`Lv${A} vs Lv${B}: ${N} deals, ${(imp / N).toFixed(2)} IMPs/deal for A (points ${(sum / N).toFixed(0)}/deal), move avg ${(tm / moves).toFixed(0)}ms max ${mx}ms`);
