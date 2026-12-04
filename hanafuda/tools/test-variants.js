// node hanafuda/tools/test-variants.js : 八八・花合わせ・おいちょかぶ — rule tests + random playouts (invariants)
const HF = require('../engine.js');
global.HF = HF;
const V = require('../engine-v.js');
let fail = 0, n = 0;
const eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; console.log('FAIL', m, JSON.stringify(a), '!=', JSON.stringify(b)); } };
const ids = L => L.map(y => y.id);

// ---- card points: 264 in all
eq(V.sumPts([...Array(48).keys()]), 264, 'deck = 264');

// ---- 八八 teyaku
eq(ids(V.teyaku([2, 3, 6, 7, 10, 11, 14]).list), ['karasu', 'kuttsuki'], '空素 + 喰付 (2+2+2+1)');
eq(ids(V.teyaku([0, 2, 6, 11, 15, 19, 27]).list), ['pikaichi'], '光一');
eq(ids(V.teyaku([40, 2, 6, 11, 15, 19, 27]).list), ['karasu'], '雨（柳）はカス扱い: 小野道風＋カス6 = 空素');
eq(ids(V.teyaku([4, 2, 7, 11, 15, 19, 27]).list), ['toichi'], '十一');
eq(ids(V.teyaku([1, 2, 7, 11, 15, 19, 27]).list), ['tanichi'], '短一');
eq(ids(V.teyaku([1, 5, 7, 11, 15, 19, 27]).list), ['aka'], '赤');
eq(V.teyaku([0, 1, 2, 3, 8, 9, 10]).list.find(y => y.id === 'shiso').kan, 20, '四三 20貫');
eq(ids(V.teyaku([0, 1, 2, 3, 8, 9, 12]).list), ['ichinishi'], '一二四');
eq(ids(V.teyaku([0, 1, 2, 4, 5, 8, 9]).list), ['haneken'], 'はねけん');
eq(ids(V.teyaku([0, 1, 2, 3, 8, 12, 16]).list), ['teshi'], '手四');
eq(ids(V.teyaku([0, 1, 2, 4, 8, 12, 16]).list), ['sanbon'], '三本');
eq(ids(V.teyaku([12, 13, 14, 0, 8, 20, 28]).list), ['tatesanbon'], '立三本（藤）');
eq(ids(V.teyaku([45, 46, 47, 0, 8, 20, 28]).list), ['tatesanbon'], '立三本（桐のカス3枚）');
eq(ids(V.teyaku([44, 46, 47, 0, 8, 20, 28]).list), ['sanbon'], '桐に鳳凰を含む3枚は三本');
eq(ids(V.teyaku([0, 1, 2, 4, 5, 6, 8]).list), ['nisanbon'], '二三本');
eq(ids(V.teyaku([0, 1, 2, 12, 13, 14, 8]).list), ['santatesan'], '三本立三本');
eq(ids(V.teyaku([12, 13, 14, 16, 17, 18, 8]).list), ['nitatesan'], '二立三本');
eq(V.teyaku([0, 4, 8, 12, 16, 20, 24]).list.length, 0, '手役なし');

// ---- 八八 dekiyaku
eq(ids(V.dekiyaku([1, 5, 9])), ['akatan'], '赤短');
eq(ids(V.dekiyaku([21, 33, 37])), ['aotan'], '青短');
eq(ids(V.dekiyaku([0, 8, 28, 44])), ['shiko'], '四光');
eq(ids(V.dekiyaku([0, 8, 28, 40])), [], '雨入り4枚は四光にならない');
eq(ids(V.dekiyaku([0, 8, 28, 40, 44])), ['goko'], '五光');
eq(ids(V.dekiyaku([1, 5, 9, 13, 17, 21, 25])), ['akatan', 'nanatan'], '七短＋赤短');
eq(ids(V.dekiyaku([1, 5, 13, 17, 21, 25, 42])), [], '柳の短冊は七短に数えない');

// ---- 花合わせ yaku
const HO = V.opts('hana');
eq(ids(V.hanaYaku([0, 8, 28, 40, 44], HO)), ['goko', 'matsukiri'], '五光（四光は付かない）＋松桐坊主');
eq(ids(V.hanaYaku([0, 4, 8], HO)), ['sugawara'], '表菅原');
eq(ids(V.hanaYaku([8, 28, 32], HO)), ['hanami', 'tsukimi'], '花見・月見');
eq(ids(V.hanaYaku([1, 5, 9, 13, 17, 25], HO)), ['akatan', 'rokutan', 'kusa'], '六短＋赤短＋草');
eq(ids(V.hanaYaku([1, 5, 9, 13, 17, 25, 21], HO)), ['akatan', 'nanatan', 'kusa'], '七短（六短は付かない）');
eq(ids(V.hanaYaku([40, 41, 42, 43], HO)), ['ameshima'], '雨島');
eq(ids(V.hanaYaku([40, 41, 42, 43], V.opts('hana', { ameshima: 'nagashi' }))), [], '雨島流し（役にならない）');
eq(ids(V.hanaYaku([24, 36, 20], HO)), ['inoshikacho'], '猪鹿蝶');

// ---- field multiplier
eq(V.fieldKind([2, 3, 6], 'hachi', V.opts('hachi')).mult, 1, '小場');
eq(V.fieldKind([0, 3, 6], 'hachi', V.opts('hachi')).mult, 2, '大場');
eq(V.fieldKind([0, 44, 6], 'hachi', V.opts('hachi')), { mult: 4, kind: 'zeppa', next: 2 }, '絶場（大場が次へ）');
eq(V.fieldKind([0, 8, 6], 'hachi', V.opts('hachi')).next, 2, '大場2枚 → 次も大場');
eq(V.fieldKind([0, 3, 6], 'hachi', V.opts('hachi'), 4).mult, 4, '持ち越しの絶場');
eq(V.fieldKind([0, 44, 6], 'hana', V.opts('hana')).mult, 1, '花合わせの場は既定で倍なし');
eq(V.fieldKind([40, 3, 6], 'hana', V.opts('hana', { field: 'on' })).mult, 3, '花合わせ 絶場3倍');

eq(V.fieldKind([0, 44, 6], 'hachi', V.opts('hachi'), 2).next, 2, '持ち越しの大場が絶場に上書きされたら翌月へ回す');
eq(V.fieldKind([0, 44, 6], 'hachi', V.opts('hachi', { carry: false }), 2).next, 1, '持ち越しなし');
// 手役の重なり：既定は高い方だけ（任天堂）、オプションで合算
{ const L = { hands: [[2, 3, 6, 7, 10, 11, 14], [0, 4, 8, 12, 16, 20, 24], [1, 5, 9, 13, 17, 21, 25]], field: [28, 29, 32, 36, 40, 44], draws: [], oya: 0 };
  eq(V.layout('hachi', L).tey[0].list.map(y => y.id), ['karasu'], '手役は高い方だけ（空素4＝喰付4 の同点は先）');
  eq(V.layout('hachi', L, { teySum: true }).tey[0].list.map(y => y.id), ['karasu', 'kuttsuki'], '手役の合算（オプション）'); }
// 下げ負け：任天堂は自分の役の半分も2人に払う
{ const s = V.layout('hachi', { hands: [[], [], []], field: [], draws: [], oya: 0 });
  s.sage = { p: 0, kan: 7 }; s.deki[1] = [{ id: 'aotan', kan: 7 }];
  const r = V.settleHachi(s, 'beat', 1); eq(r.pay, [-168 - 84, 168 + 42, 42], '下げ負け（任天堂）');
  s.o = V.opts('hachi', { sagePen: 'bga' }); eq(V.settleHachi(s, 'beat', 1).pay, [-168, 168, 0], '下げ負け（BGA）'); }
{ const s = V.layout('hachi', { hands: [[], [], []], field: [], draws: [], oya: 1 });
  const k = [...Array(48).keys()]; s.caps = [[], [], []];
  // 3人とも88点：総八 10貫（親）
  const by = [[0, 8, 28, 44, 4, 1, 2, 3], [], []]; void by; }
// ---- settlement: card points
{ const pay = [0, 0, 0]; V.cardPay([100, 90, 74], pay, 1); eq(pay, [12, 2, -14], '100/90/74 → +12 +2 −14'); }
{ const pay = [0, 0, 0]; V.cardPay([120, 70, 74], pay, 2); eq(pay, [64, -36, -28], '2人が88未満 → 1人へ（×2）'); }
{ const pay = [0, 0, 0]; V.cardPay([95, 90, 70], pay, 1); eq(pay, [7, 2, -9], '場に札が残っても0和'); }
{
  // construct a finished hachi state by hand
  const s = V.layout('hachi', { hands: [[], [], []], field: [], draws: [], oya: 0 });
  s.caps = [[0, 8, 28, 44, 4, 12], [], []];   // seat 0: 4 lights + 2 tane = 100; others 0
  const r = V.settleHachi(s, 'cards');
  eq(r.pay.reduce((a, b) => a + b, 0), 0, 'zero sum');
}
// ---- oicho
const OO = V.opts('oicho');
const O = V.oicho;
const c = n => (n - 1) * 4;   // a card of number n (1..10)
eq(O.val([c(9), c(8)]), 7, '9+8 = 7');
eq(O.special([c(4), c(1)], false, OO), 'shippin', 'シッピン');
eq(O.special([c(1), c(4)], false, V.opts('oicho', { shippin: 'order' })), null, 'シッピン（4→1のみ）');
eq(O.special([c(9), c(1)], true, OO), 'kuppin', 'クッピン');
eq(O.special([c(9), c(1)], false, OO), null, 'クッピンは親だけ');
eq(O.special([c(3), c(3) + 1, c(3) + 2], false, OO), 'arashi', '嵐');
eq(O.compare([c(4), c(1)], [c(9), c(1)], OO), -1, 'クッピンはシッピンに勝つ');
eq(O.compare([c(3), c(3) + 1, c(3) + 2], [c(9), c(1)], OO), 3, '子の嵐はクッピンに勝つ（3倍）');
eq(O.compare([c(5), c(4)], [c(5), c(4) + 1], OO), 0, '同点は引き分け');
eq(O.compare([c(5), c(4)], [c(5), c(4) + 1], V.opts('oicho', { tie: 'dealer' })), -1, '同点は親の勝ち（オプション）');
eq(O.drawRule([c(1), c(2)], false, OO), 'must', '3以下は引く');
eq(O.drawRule([c(2), c(3)], false, OO), 'may', '4〜6は選ぶ');
eq(O.drawRule([c(3), c(4)], false, OO), 'no', '7以上は引けない');
eq(O.drawRule([c(9), c(9) + 1], false, OO), 'may', '9・9は嵐を狙って引ける');

// ---- random playouts: invariants
for (const g of ['hachi', 'hana']) {
  const r = HF.rng(7 + g.length);
  let rounds = 0, by = {};
  for (let k = 0; k < 4000; k++) {
    const o = V.opts(g, g === 'hana' ? { field: k % 2 ? 'on' : 'off', kasuHand: k % 3 === 0, fuke: k % 5 === 0 } : { sage: k % 2 === 0 });
    let s = V.deal(g, (r() * 1e9) | 0, k % 3, o, k % 7 === 0 ? 2 : 0);
    let guard = 0;
    while (s.phase !== 'over') {
      const A = V.actions(s); s = V.apply(s, A[Math.floor(r() * A.length)]);
      if (++guard > 400) { fail++; console.log('FAIL loop'); break; }
      const all = [].concat(s.deck, s.field, ...s.hands, ...s.caps, s.pending != null && (s.phase === 'pickPlay' || s.phase === 'pickDraw') ? [s.pending] : []);
      if (all.length !== 48 || new Set(all).size !== 48) { fail++; console.log('FAIL cards', g, all.length); break; }
    }
    const sum = s.result.pay.reduce((a, b) => a + b, 0);
    if (sum !== 0) { fail++; console.log('FAIL zero-sum', g, s.result); break; }
    by[s.result.how] = (by[s.result.how] || 0) + 1; rounds++;
  }
  console.log(g, rounds, 'rounds', JSON.stringify(by));
}
{
  const r = HF.rng(99); let rounds = 0;
  for (let k = 0; k < 20000; k++) {
    let s = O.round((r() * 1e9) | 0, k % 4, V.opts('oicho', { tie: k % 2 ? 'dealer' : 'draw' }));
    while (s.phase !== 'over') { const A = O.actions(s); s = O.apply(s, A[Math.floor(r() * A.length)]); }
    const sum = s.result.pay.reduce((a, b) => a + b, 0);
    const cards = [].concat(s.deck, s.dcards, ...s.piles.map(p => p.cards));
    if (sum !== 0 || cards.length !== 40 || new Set(cards).size !== 40) { fail++; console.log('FAIL oicho', s.result); break; }
    if (s.piles.filter(p => p.by >= 0).length !== 3) { fail++; console.log('FAIL piles'); break; }
    for (const p of s.piles) if (p.by >= 0 && p.cards.length === 2 && O.val(p.cards) <= 3 && !(O.num(p.cards[0]) === 9 && O.num(p.cards[1]) === 9)) { fail++; console.log('FAIL must draw', p); }
    rounds++;
  }
  console.log('oicho', rounds, 'rounds');
}
console.log(fail ? `${fail} / ${n} FAILED` : `all ${n} checks ok`);
process.exit(fail ? 1 : 0);
