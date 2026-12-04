// ビッド方式の穴を乱数の大量配りで探す（品質表 B4）：node bridge/tools/bid-sweep.js [配り数] [seed]
// 数えるもの（すべて 0 が合格）
//  F  パートナーのフォーシング・ビッド（説明に f あり）のあと、右の相手がパスしたのに自分がパス
//  R  相手が黙っているとき、パートナーの1の段のスートのオープンに 6 点以上でパス
//  C  2♣ オープンのあと、ゲーム（3NT・4♥・4♠・5♣・5♦）に届く前に 2♣ 側がパス
const BR = require('../engine.js'), BS = require('../bidsys.js');
const N = +process.argv[2] || 3000, rng = BR.rng32(+process.argv[3] || 4242);
const GAME = c => BR.isBid(c) && (BR.level(c) >= 5 || (BR.level(c) === 4 && BR.strainOf(c) >= 2) || (BR.level(c) === 3 && BR.strainOf(c) === 4));
const cnt = { F: 0, R: 0, C: 0 }, ex = { F: [], R: [], C: [] };
const note = (k, S, s) => { cnt[k]++; if (ex[k].length < 6) ex[k].push(S.calls.map(x => BR.callName(x.c)).join(' ') + ' | ' + BR.handStr(S.hands[s]) + ' ' + BS.feat(S.hands[s]).hcp); };
for (let d = 0; d < N; d++) {
  const dk = BR.shuffled(rng), hands = [0, 1, 2, 3].map(i => dk.slice(i * 13, i * 13 + 13));
  const S = BR.newBoard(hands, d % 4, [d % 3 === 1, d % 5 === 2], d + 1);
  let g = 0;
  while (S.phase === 'auction' && g++ < 80) {
    const s = S.turn, r = BS.choose(S, s, 20), f = BS.feat(S.hands[s]);
    if (r.c === BR.PASS) {
      const C = S.calls, n = C.length;
      // F: partner's last call is a forcing bid and RHO passed after it
      if (n >= 2 && C[n - 1].c === BR.PASS && C[n - 2].s === BR.partner(s) && BR.isBid(C[n - 2].c)) {
        const m = BS.explain(C, n - 2);
        if (m.f) note('F', S, s);
      }
      // R: partner opened one of a suit, opponents silent, I have 6+
      const bids = C.filter(x => BR.isBid(x.c) || x.c !== BR.PASS);
      if (bids.length === 1 && bids[0].s === BR.partner(s) && BR.level(bids[0].c) === 1 && BR.strainOf(bids[0].c) < 4 && !C.some(x => x.s === s) && f.hcp >= 6) note('R', S, s);
      // C: our side opened 2♣ and has not reached game
      const open = C.find(x => BR.isBid(x.c));
      if (open && open.c === BR.bid(2, 0) && BR.side(open.s) === BR.side(s) && C.filter(x => x.c !== BR.PASS).every(x => BR.side(x.s) === BR.side(s))) {
        const last = [...C].reverse().find(x => BR.isBid(x.c));
        const li = C.lastIndexOf(last), lm = BS.explain(C, li);
        if (!GAME(last.c) && lm.k !== 'c2n') note('C', S, s);   // 2♣–2♦–2NT (22–24) is not forcing
      }
    }
    BR.call(S, s, r.c);
  }
}
console.log(`${N} 配り：F（フォーシングへのパス）${cnt.F}・R（6点以上で応答せずパス）${cnt.R}・C（2♣ でゲーム前にパス）${cnt.C}`);
for (const k of ['F', 'R', 'C']) ex[k].forEach(x => console.log('  ' + k + '  ' + x));
process.exit(cnt.F + cnt.R + cnt.C ? 1 : 0);
