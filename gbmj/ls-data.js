/* 国標麻将 — レッスンの中身（gbmj/ls-data.js）。画面は lessons.js、ほかの12言語の文は ls-text/<lang>.js（GBLsData.add）。
   大百科のリーチ麻雀のレッスン（mahjong/lessons.js）と同じ作り：決めた局面から本物の卓で1局を打ち、案内役（チュンパイ）が進める。
   1つのレッスンは「導入のページ → 卓での判断（打牌・鳴き・パス・和了・点数の問い）」。判断はすべて tools/ls-verify.js が
   fan.js（点）・engine.js（向聴数）・ai.js（AI の打牌）で確かめる（答えが1つ・2番目との差・AI と一致・問いの数字が計算と一致）。
   局面：pos = { me: 自分の手牌, drawn: ツモ牌（自分の番から始まるとき）, turn: 始まる席（既定 0＝自分、親・東）,
                 melds: {席: ['pon:2p', 'chi:5p']}（chi は起点の牌）, river: {席: '捨て牌'}, flowers: {席: 枚数},
                 script: {席: '捨てる牌を順に'}（CPU はこの牌を順に捨て、尽きたらツモ切り。鳴きはしない） }
   判断（beat）：{ on: 'turn' | 'claim' | 'quiz', ok: { d: '牌' } | { act: 'hu' | 'pass' | 'pon' | 'chi' }, (quiz) choices, ans }
     quiz は次の自分の判断の前（ボタンが出る前）に吹き出しで聞く。choices は数（点）か { fan: 番号 }。
   end: 'hand'（和了の結果まで）| 'beats'（最後の判断で終わる）。 */
(function (root) {
'use strict';
const GB = root.GB || (typeof require !== 'undefined' ? require('./engine.js') : null);
const GBRound = root.GBRound || (typeof require !== 'undefined' ? require('./game.js').GBRound : null);
const P = s => { const out = []; let buf = []; for (const ch of String(s).replace(/\s+/g, '')) { if (/\d/.test(ch)) buf.push(+ch); else if ('mps'.includes(ch)) { const b = { m: 0, p: 9, s: 18 }[ch]; for (const n of buf) out.push(b + n - 1); buf = []; } else { const h = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 }[ch]; if (h != null) out.push(h); } } return out; };

const CATS = ['min', 'fan', 'cnt', 'def'];
const LESSONS = [
  // ---- 8点縛り
  { id: 'm1', cat: 'min', end: 'hand', pos: { me: '123m 456m 78m 234s 55p', drawn: '9s', script: { 1: '6m', 2: '9m' } },
    beats: [{ on: 'turn', ok: { d: '9s' } }, { on: 'claim', ok: { act: 'pass' } }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'm2', cat: 'min', end: 'hand', pos: { me: '789m 123p 789p 22s 67s', drawn: '9s', script: { 1: '8s' } },
    beats: [{ on: 'turn', ok: { d: '6s' } }, { on: 'claim', ok: { act: 'hu' } }] },
  // ---- 番の作り方
  { id: 'f1', cat: 'fan', end: 'hand', pos: { me: '111m 456m 6m 77m 88m 9m 4s', drawn: 'F', script: { 1: 'F' } },
    beats: [{ on: 'turn', ok: { d: '4s' } }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'f2', cat: 'fan', end: 'hand', pos: { me: '666m 22p 99p EE 77s 3m 5m', turn: 3, script: { 3: '7s', 1: '9p 2p', 2: 'E' } },
    beats: [{ on: 'claim', ok: { act: 'pon' } }, { on: 'turn', ok: { d: '3m 5m' } }, { on: 'claim', ok: { act: 'pon' } }, { on: 'turn', ok: { d: '3m 5m' } },
      { on: 'claim', ok: { act: 'pass' } }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'f3', cat: 'fan', end: 'hand', pos: { me: '123m 2p 4p 4p 22s 345s 56s', drawn: '7s', script: { 2: '3p' } },
    beats: [{ on: 'turn', ok: { d: '4p' } }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'f4', cat: 'fan', end: 'hand', pos: { me: '333m 456m 456p 78p 1s 3s', drawn: '9p', script: { 1: '2s' } },
    beats: [{ on: 'turn', ok: { d: '3m' } }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'f5', cat: 'fan', end: 'hand', pos: { me: '5s 2p 78s', turn: 3, melds: { 0: ['pon:C', 'chi:2m', 'chi:5p'] }, river: { 1: '2p 9m', 2: '2p N' }, script: { 3: '9s', 1: '5s' } },
    beats: [{ on: 'claim', ok: { act: 'chi' } }, { on: 'turn', ok: { d: '2p' }, two: true }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'f6', cat: 'fan', end: 'hand', pos: { me: '11m 44m 77p 99p 22s 66s W', drawn: '3s', river: { 2: 'W W' }, script: { 1: '3s' } },
    beats: [{ on: 'turn', ok: { d: 'W' } }, { on: 'claim', ok: { act: 'hu' } }] },
  // ---- 点の数え方
  { id: 'c1', cat: 'cnt', end: 'hand', pos: { me: '222p 345p 789p 66p 13p', turn: 1, script: { 1: '6p' } },
    beats: [{ on: 'quiz', q: 'skip', choices: [{ fan: 76 }, { fan: 62 }, { fan: 72 }], ans: 0 }, { on: 'quiz', q: 'pts', choices: [25, 27, 29], ans: 1 }, { on: 'claim', ok: { act: 'hu' } }] },
  { id: 'c2', cat: 'cnt', end: 'hand', pos: { me: '123m 456m 789p 23s 55s', turn: 1, flowers: { 0: 3 }, script: { 1: '4s', 2: '1s' } },
    beats: [{ on: 'claim', ok: { act: 'pass' } }, { on: 'quiz', q: 'total', choices: [13, 16, 21], ans: 1 }, { on: 'quiz', q: 'payer', choices: [16, 24, 32], ans: 1 }, { on: 'claim', ok: { act: 'hu' } }] },
  // ---- 守備
  { id: 'd1', cat: 'def', end: 'beats', pos: { me: '234m 678m 345s 99s 1s 8p', drawn: 'E', melds: { 1: ['pon:2p', 'chi:5p'] }, river: { 1: '9m 3s N', 2: '1m W', 3: 'S 9s' } },
    beats: [{ on: 'turn', ok: { d: '1s' }, safe: { seat: 1, suit: 'p', honors: true } }] },
  { id: 'd2', cat: 'def', end: 'beats', pos: { me: 'PPP 678m 456p 77s 2s 1m', drawn: 'E', melds: { 3: ['chi:1m', 'chi:1p'] }, river: { 3: '9p E 8m', 1: 'N 1p', 2: 'C 9s' } },
    beats: [{ on: 'turn', ok: { d: '1m E' }, safe: { seat: 3, tiles: '1s 2s 3s' } }] },
  { id: 'd3', cat: 'def', end: 'beats', pos: { me: '123m 456m 789p 23s 55s', drawn: '6p', melds: { 1: ['pon:9p', 'chi:4p'] }, river: { 1: '2m S 7s', 2: 'W 1m', 3: 'N 8s' } },
    beats: [{ on: 'quiz', q: 'payDeal', pts: 16, choices: [16, 24, 32], ans: 1 }, { on: 'quiz', q: 'payOther', pts: 16, choices: [0, 8, 24], ans: 1 }, { on: 'quiz', q: 'payTsumo', pts: 16, choices: [8, 16, 24], ans: 2 },
      { on: 'turn', ok: { d: '6p' } }] },
];

// ---------------------------------------------------------------- 文（ja・en。ほかは ls-text/<lang>.js）
// i：導入のページ、b：判断ごとに [問いかけ, 正解のとき, 違うとき]、t：題、p：要点
const TX = {
  ja: {
    guide: 'チュンパイ', cats: { min: ['8点縛り', '8点に届く手を作る'], fan: ['番の作り方', '主な番をそろえる'], cnt: ['点の数え方', '数えない番と支払い'], def: ['守り', '相手の8点を読む'] },
    ui: { next: '次へ', start: 'はじめる', hint: 'ヒント', quit: 'レッスンをやめる', now: '得点 {n}', pass: '合格！', fail: 'もう少し', list: '一覧へ', again: 'もう一度', nextL: '次のレッスン', line: '75点以上で合格です',
      say100: '満点です。8点の手がしっかり見えていますね。', sayPass: '合格です。この調子で卓に戻りましょう。', sayFail: '惜しいところでした。ヒントを見ながら、もう一度どうぞ。',
      title: 'レッスン', new: 'NEW', best: '最高 {n}点', qn: '問い {n}', wrongQ: '違います。もう一度考えてみましょう。' },
    ls: {
      m1: { t: '8点縛り', p: '8点未満の牌では上がらない',
        i: ['国標麻将のレッスンへようこそ。案内役のチュンパイです。いっしょに卓で覚えていきましょう。', '国標麻将は、上がるときに番の点の合計が8点以上いる「8点縛り」のルールです。花牌の点はこの8点に数えません。', '8点未満なのに和了を宣言すると「誤和了」。ほかの3人に10点ずつ払い、その局は上がれなくなります。'],
        b: [['いま引いた九索を捨てると聴牌です。九索を捨てましょう。', 'これで三萬・六萬・九萬の3つの待ちです。', 'その牌を捨てると形がくずれます。いらないのは九索です。'],
          ['右の人が六萬を捨てました。六萬で上がると5点。8点に届かないので、ここはパスです。', 'パスで正解です。六萬と三萬は8点に届かない待ちでした。', '六萬では5点にしかならず、誤和了になります。パスを押しましょう。'],
          ['向かいの人が九萬を捨てました。一から九萬がそろう「清龍」で16点。ロンしましょう。', '清龍がついて8点を超えました。和了の内訳を見てみましょう。', '九萬なら清龍がついて8点を超えます。和了のボタンを押しましょう。']] },
      m2: { t: '広さより8点', p: '待ちの数より、8点に届く待ち',
        i: ['聴牌の取り方が2つあるとき、待ちが多い方がいいとは限りません。8点に届かない待ちは、来ても上がれないからです。', '待ちごとに「この牌で上がると何点か」を数えて、8点に届く待ちを残しましょう。'],
        b: [['萬子と筒子に789と123、索子に67と9。どれを捨てて聴牌にしますか。', '六索を捨てて、八索の嵌張待ち。三色の789がそろう「三色三同順」で8点です。', '九索を捨てると五索・八索の両面ですが、どちらも6点で上がれません。三色の789を作れる六索を捨てましょう。'],
          ['右の人が八索を捨てました。三色三同順の完成です。', '三色三同順がついて14点になりました。', '八索で三色三同順がそろいます。和了のボタンを押しましょう。']] },
      f1: { t: '混一色', p: '1つの色と字牌だけで6点',
        i: ['数牌を1つの色だけにして、字牌と合わせると「混一色」で6点。国標麻将でとても作りやすい番です。', 'ほかの色の牌は、早めに手放すのがコツです。'],
        b: [['萬子ばかりの手に四索と發。どちらを捨てますか。', '四索を捨てて、發の単騎待ち。發で上がると混一色がつきます。', '發を捨てると四索の待ちになり、混一色がなくなって7点。8点に届きません。'],
          ['右の人が發を捨てました。ロンしましょう。', '混一色に単釣などが足されて11点です。', '發で上がれば混一色で8点を超えます。和了のボタンを押しましょう。']] },
      f2: { t: '碰碰和', p: '刻子4つ。ポンして作れる',
        i: ['面子を4つとも刻子（同じ牌3枚）にすると「碰碰和」で6点。ポンして作ってかまいません。', '対子（同じ牌2枚）が多い手なら、ポンで刻子を増やしていきましょう。'],
        b: [['左の人が七索を捨てました。七索の対子を刻子にできます。', 'ポンで刻子が2つになりました。', '碰碰和は刻子を集める番です。ここはポンしましょう。'],
          ['鳴いたら1枚捨てます。刻子にならない牌はどれでしょう。', '三萬と五萬は対子にも刻子にもならない牌でした。', 'その牌は対子です。刻子にならない三萬か五萬を捨てましょう。'],
          ['右の人が九筒を捨てました。もう一度ポンしましょう。', '刻子が3つ。碰碰和まであと少しです。', '九筒をポンすれば刻子が3つになります。ポンを押しましょう。'],
          ['残った1枚を捨てると、二筒と東の対子で待つ聴牌です。', '二筒か東が来れば刻子が4つそろいます。', '対子をくずすと聴牌になりません。残った1枚を捨てましょう。'],
          ['右の人が二筒を捨てました。でも二筒で上がると7点です。', 'パスで正解です。二筒は碰碰和と么九刻だけで7点でした。', '二筒では7点で誤和了になります。パスを押しましょう。'],
          ['向かいの人が東を捨てました。東は場の風で自分の風。ロンしましょう。', '碰碰和に圏風刻・門風刻が足されて11点です。', '東なら風の刻子の点が足されて8点を超えます。和了のボタンを押しましょう。']] },
      f3: { t: '三色の番', p: '3色で同じ順子・ずれた順子',
        i: ['3つの色で同じ数の順子をそろえると「三色三同順」で8点。数を1つずつずらした「三色三歩高」は6点です。', '三色三歩高は6点なので、平和など2点の番を足して8点にします。'],
        b: [['萬子の123、索子の345。筒子で234を作れば三色三歩高です。何を捨てますか。', '四筒を捨てて、三筒の嵌張待ち。三歩高に平和が足されて8点を超えます。', '二筒を捨てると四筒と二索の待ちになり、三歩高がなくて3点。四筒を1枚捨てましょう。'],
          ['向かいの人が三筒を捨てました。ロンしましょう。', '三色三歩高・平和・門前清・嵌張で11点です。', '三筒で三色三歩高がそろいます。和了のボタンを押しましょう。']] },
      f4: { t: '花龍', p: '3色に分けた123・456・789',
        i: ['123・456・789を3つの色に1組ずつ分けてそろえると「花龍」で8点。それだけで8点縛りを満たします。', '花龍のためなら、刻子をくずす方がいいこともあります。'],
        b: [['萬子の456、筒子の789。索子は一索と三索。何を捨てますか。', '三萬を1枚捨てて、三萬の対子を雀頭に。二索が来れば花龍です。', 'ほかを捨てると、花龍で上がれる形になりません。三萬の刻子を1枚へらして雀頭にしましょう。'],
          ['右の人が二索を捨てました。花龍の完成です。', '花龍に平和などが足されて14点です。', '二索で花龍がそろいます。和了のボタンを押しましょう。']] },
      f5: { t: '全求人', p: '全部鳴いて、最後は単騎でロン',
        i: ['面子を4つとも鳴いてそろえ、最後の1枚を人の捨て牌でロンすると「全求人」で6点。ツモでは付きません。', 'すでに中をポンしているので、箭刻の2点と合わせて8点になります。'],
        b: [['左の人が九索を捨てました。七八索とつなげてチーしましょう。', 'チーで4つ目の面子ができました。', '九索をチーすると、面子が4つそろいます。チーを押しましょう。'],
          ['五索と二筒が残りました。二筒は卓に2枚見えています。どちらで待ちますか。', '二筒を捨てて、五索の単騎待ち。まだ見えていない五索は3枚です。', '五索を捨てると二筒の単騎待ち。二筒は残り1枚しかありません。二筒を捨てましょう。'],
          ['右の人が五索を捨てました。ロンしましょう。', '全求人と箭刻で8点です。', '五索で上がれば全求人です。和了のボタンを押しましょう。']] },
      f6: { t: '七対', p: '対子7つで24点',
        i: ['対子を7つそろえると「七対」で24点。4面子1雀頭の形でなくても上がれます。', '最後は単騎待ちなので、まだ残っている枚数の多い牌で待ちましょう。'],
        b: [['対子が6つ。西と三索のどちらで待ちますか。卓の西を見てください。', '西を捨てて、三索で待ちます。西は2枚見えているので、残り1枚でした。', '三索を捨てると西で待ちますが、西は2枚が見えていて残り1枚です。'],
          ['右の人が三索を捨てました。ロンしましょう。', '七対に無字が足されて25点です。', '三索で七対がそろいます。和了のボタンを押しましょう。']] },
      c1: { t: '数えない番', p: 'ほかの番に含まれる番は数えない',
        i: ['国標麻将には、点を数えるときの決まりがあります。ほかの番に必ず含まれる番は、重ねて数えません。', 'たとえば清一色（24点）は、字牌がなく、1色が欠けているのが当たり前。だから無字・缺一門は数えません。'],
        b: [['右の人が六筒を捨てました。上がる前に問題です。この和了で数えない番はどれでしょう。', 'そのとおり。無字は清一色に含まれるので数えません。', '{x}は数えます。清一色に含まれていて数えないのは無字です。'],
          ['では、この和了は何点でしょう。数える番は清一色24・門前清2・老少副1です。', '正解です。24＋2＋1で27点です。', '数え直してみましょう。24＋2＋1で27点です。'],
          ['ロンして、和了の内訳を確かめましょう。', '内訳にも無字・缺一門は出てきません。', '和了のボタンを押しましょう。']] },
      c2: { t: '花牌と支払い', p: '花牌は8点に数えない。ロンは点＋8',
        i: ['花牌は1枚1点。でも8点縛りには数えません。あなたは花牌を3枚持っています。', '支払いは、ロンなら放銃した人が「点＋8」、ほかの2人が8点ずつ。ツモなら3人が「点＋8」ずつ払います。'],
        b: [['右の人が四索を捨てました。四索で上がると5点、花牌を足すと8点ですが…。', 'パスで正解です。花牌を除くと5点で、8点に届きません。', '花牌は8点縛りに数えません。5点では誤和了になります。'],
          ['向かいの人が一索を捨てました。花龍で13点。花牌3枚を足すと合計は何点ですか。', '正解です。13＋3で16点です。', '13点に花牌の3点を足して16点です。'],
          ['では、一索を捨てた向かいの人は何点払いますか。', '正解です。16＋8で24点。ほかの2人は8点ずつです。', '放銃した人は「点＋8」なので、16＋8で24点です。'],
          ['ロンして、支払いを確かめましょう。', '放銃した人が24点、ほかの2人が8点ずつです。', '和了のボタンを押しましょう。']] },
      d1: { t: '一色の副露', p: '一色に寄った鳴きは、その色と字牌が危ない',
        i: ['国標麻将にはフリテンがありません。捨て牌にある牌でもロンされます。だから相手の手を読むことが守りの中心です。', '副露が1つの色に寄っている人は、混一色や清一色をねらっています。その色と字牌が危ない牌です。'],
        b: [['右の人は二筒のポンと五六七筒のチー。いらない牌は一索・八筒・東です。どれを捨てますか。', '一索で正解です。筒子と字牌は、混一色・清一色に使える牌でした。', '{x}は筒子か字牌で、右の人の一色の手に使えます。一索を捨てましょう。']] },
      d2: { t: '三色を読む', p: '鳴いた順子から、8点に足りない形を探す',
        i: ['鳴いた手は門前清がつかないので、8点を作る番が見えやすくなります。', '一二三萬と一二三筒をチーした人は、一二三索がそろえば三色三同順で8点。一索・二索・三索が危ない牌です。'],
        b: [['左の人は一二三萬と一二三筒をチーしています。いらない牌は二索・一萬・東。どれを捨てますか。', '正解です。二索だけが、三色の一二三索に使える牌でした。', '二索は左の人の三色三同順に使えます。一萬か東を捨てましょう。']] },
      d3: { t: '放銃の考え方', p: 'ロンは点＋8、ツモは全員が点＋8',
        i: ['国標麻将では、ほかの人が放銃しても8点、ツモられると全員が「点＋8」を払います。放銃だけが特に高いわけではありません。', '数字で確かめてから、押すか引くかを考えましょう。'],
        b: [['相手が16点の和了。あなたが放銃したら、何点払いますか。', '正解です。16＋8で24点です。', '放銃した人は「点＋8」。16＋8で24点です。'],
          ['ほかの人が放銃したら、あなたは何点払いますか。', '正解です。放銃しなかった2人も8点ずつ払います。', 'ロンのときも、ほかの2人は8点ずつ払います。'],
          ['相手がツモで上がったら、あなたは何点払いますか。', '正解です。ツモなら3人とも24点です。', 'ツモなら3人とも「点＋8」。24点です。'],
          ['あなたは一索で13点の聴牌。引いた六筒は、筒子を鳴いている右の人に危ない牌です。どうしますか。', '六筒を捨てて聴牌のまま押しました。降りても、ツモられれば24点を払います。', 'ほかの牌を捨てると聴牌がくずれます。8点に届く聴牌なので、六筒を捨てて押しましょう。']] },
    },
  },
  en: {
    guide: 'Chuntile', cats: { min: ['8-point minimum', 'Build a hand worth 8'], fan: ['Building fan', 'The main fan'], cnt: ['Counting', 'Fan not counted, payments'], def: ['Defence', 'Read the others’ 8 points'] },
    ui: { next: 'Next', start: 'Start', hint: 'Hint', quit: 'Leave lesson', now: 'Score {n}', pass: 'Passed!', fail: 'Almost', list: 'List', again: 'Again', nextL: 'Next lesson', line: '75 or more to pass',
      say100: 'A perfect score. You can see the 8 points clearly.', sayPass: 'Passed. Take that back to the table.', sayFail: 'Close. Try again, with a hint if you like.',
      title: 'Lessons', new: 'NEW', best: 'Best {n}', qn: 'Q {n}', wrongQ: 'Not quite. Think again.' },
    ls: {
      m1: { t: '8-point minimum', p: 'Don’t win on a tile worth under 8',
        i: ['Welcome to the Chinese Official lessons. I’m Chuntile, your guide. Let’s learn at a real table.', 'To win, your fan must add up to at least 8 points — the 8-point minimum. Flower points don’t count towards it.', 'Declaring a win worth under 8 is a false win: you pay the other three 10 points each and can’t win that hand.'],
        b: [['Discard the 9 bamboo you just drew, and you’re ready.', 'Now you wait on the 3, 6 and 9 characters.', 'That breaks your hand. The tile to let go is the 9 bamboo.'],
          ['The player on your right discards a 6 characters. It would score only 5 — under 8. Pass.', 'Right to pass. The 6 and 3 characters were waits under 8.', 'The 6 characters scores 5: a false win. Press Pass.'],
          ['The player opposite discards the 9 characters: 1 to 9 in one suit, Pure Straight, 16 points. Ron!', 'Pure Straight takes you over 8. Look at the breakdown.', 'With the 9 characters you have Pure Straight, well over 8. Press the win button.']] },
      m2: { t: 'Value over width', p: 'Not the most tiles — the waits worth 8',
        i: ['When you can be ready in two ways, more waiting tiles isn’t always better: a wait under 8 can’t win even when it comes.', 'Count what each wait would score, and keep the waits worth 8.'],
        b: [['789 and 123 in characters and dots, then 6-7 and 9 in bamboo. What do you discard to be ready?', 'Discard the 6 bamboo and wait on the 8 in the middle: 789 in all three suits is Mixed Triple Chow, 8 points.', 'Discarding the 9 gives a 5-8 wait, but both score 6 — no win. Discard the 6 and aim for 789 in bamboo.'],
          ['The player on your right discards the 8 bamboo. Mixed Triple Chow is complete.', 'Mixed Triple Chow — 14 points in all.', 'The 8 bamboo completes Mixed Triple Chow. Press the win button.']] },
      f1: { t: 'Half Flush', p: 'One suit plus honours: 6 points',
        i: ['Use only one suit, together with honours, and you have Half Flush: 6 points, one of the easiest fan to build.', 'Let go of the other suits early.'],
        b: [['A hand of characters, with a 4 bamboo and a Green dragon. Which goes?', 'The 4 bamboo. You wait on the Green dragon, and winning on it gives Half Flush.', 'Discard the Green and you wait on the 4 bamboo, without Half Flush: 7 points, under 8.'],
          ['The player on your right discards the Green dragon. Ron!', 'Half Flush plus a single wait and more: 11 points.', 'The Green dragon gives Half Flush and over 8. Press the win button.']] },
      f2: { t: 'All Pungs', p: 'Four pungs — you may build them with pung calls',
        i: ['Make all four sets pungs (three of a kind) for All Pungs: 6 points. Calling pung is allowed.', 'With many pairs, turn them into pungs one call at a time.'],
        b: [['The player on your left discards a 7 bamboo. Your pair can become a pung.', 'Pung — that’s two pungs now.', 'All Pungs collects pungs. Call Pung here.'],
          ['After a call you discard one. Which tile can’t become a pung?', 'The 3 and 5 characters were neither pair nor pung.', 'That tile is a pair. Discard the 3 or the 5 characters.'],
          ['The player on your right discards a 9 dots. Pung again!', 'Three pungs. All Pungs is close.', 'Pung the 9 dots for a third pung. Press Pung.'],
          ['Discard the last single and you’re ready, waiting on the 2 dots or the East pair.', 'A 2 dots or an East gives four pungs.', 'Breaking a pair leaves you not ready. Discard the last single.'],
          ['The player on your right discards a 2 dots — but winning on it scores 7.', 'Right to pass: All Pungs and Pung of Terminals make only 7.', 'The 2 dots scores 7: a false win. Press Pass.'],
          ['The player opposite discards an East: the prevalent wind and your seat wind. Ron!', 'All Pungs plus both wind pungs: 11 points.', 'The East adds the wind pungs and takes you over 8. Press the win button.']] },
      f3: { t: 'Three-suit fan', p: 'The same chow in three suits, or shifted',
        i: ['The same chow in all three suits is Mixed Triple Chow, 8 points. Shifted up by one each time, it’s Mixed Shifted Chows: 6 points.', 'Mixed Shifted Chows is 6, so add a 2-point fan such as All Chows to reach 8.'],
        b: [['123 in characters and 345 in bamboo. Make 234 in dots for Mixed Shifted Chows. What goes?', 'Discard a 4 dots and wait on the 3 in the middle: Shifted Chows plus All Chows is over 8.', 'Discarding the 2 dots leaves a 4-dots/2-bamboo wait worth 3, no Shifted Chows. Discard a 4 dots.'],
          ['The player opposite discards a 3 dots. Ron!', 'Shifted Chows, All Chows, Concealed Hand and Closed Wait: 11.', 'The 3 dots completes Mixed Shifted Chows. Press the win button.']] },
      f4: { t: 'Mixed Straight', p: '123, 456, 789 across the three suits',
        i: ['Split 123, 456 and 789 across the three suits, one in each, for Mixed Straight: 8 points — enough on its own.', 'For Mixed Straight it can even pay to break up a pung.'],
        b: [['456 in characters, 789 in dots, a 1 and a 3 bamboo. What do you discard?', 'Discard a 3 characters: the other two become your pair, and a 2 bamboo makes Mixed Straight.', 'Any other discard leaves no Mixed Straight wait. Take one from the pung of 3 characters for your pair.'],
          ['The player on your right discards the 2 bamboo. Mixed Straight!', 'Mixed Straight plus All Chows and more: 14 points.', 'The 2 bamboo completes Mixed Straight. Press the win button.']] },
      f5: { t: 'Melded Hand', p: 'Call every set, then win on a single wait by ron',
        i: ['Call all four sets and win the last tile on a discard for Melded Hand: 6 points. Not by self-draw.', 'You already have a pung of Red dragons: its 2 points make 8 together.'],
        b: [['The player on your left discards a 9 bamboo. Chow it with your 7-8.', 'Chow — your fourth set is down.', 'Chow the 9 bamboo to complete four sets. Press Chow.'],
          ['A 5 bamboo and a 2 dots are left. Two 2 dots are already on the table. Which do you wait on?', 'Discard the 2 dots and wait on the 5 bamboo: three of them are still unseen.', 'Discard the 5 and you wait on the 2 dots, with only one left.'],
          ['The player on your right discards a 5 bamboo. Ron!', 'Melded Hand and Dragon Pung: 8 points.', 'The 5 bamboo gives Melded Hand. Press the win button.']] },
      f6: { t: 'Seven Pairs', p: 'Seven pairs: 24 points',
        i: ['Seven pairs is a winning hand of its own: Seven Pairs, 24 points, without four sets and a pair.', 'The last wait is a single tile, so wait on the one with more copies left.'],
        b: [['Six pairs. Wait on the West or the 3 bamboo? Look at the Wests on the table.', 'Discard the West and wait on the 3 bamboo. Two Wests were showing, so only one was left.', 'Discard the 3 bamboo and you wait on the West — two are showing, one left.'],
          ['The player on your right discards a 3 bamboo. Ron!', 'Seven Pairs plus No Honors: 25 points.', 'The 3 bamboo completes Seven Pairs. Press the win button.']] },
      c1: { t: 'Fan not counted', p: 'A fan contained in another isn’t counted',
        i: ['Chinese Official has rules for counting. A fan always contained in another is not counted again.', 'Full Flush (24) always has no honours and a missing suit — so No Honors and One Voided Suit aren’t counted.'],
        b: [['The player on your right discards a 6 dots. Before you win: which fan is not counted here?', 'Right. No Honors is part of Full Flush, so it isn’t counted.', '{x} does count. The one inside Full Flush is No Honors.'],
          ['So how many points is this win? It counts Full Flush 24, Concealed Hand 2 and Two Terminal Chows 1.', 'Correct: 24 + 2 + 1 = 27.', 'Count again: 24 + 2 + 1 = 27.'],
          ['Ron, and check the breakdown.', 'No Honors and One Voided Suit aren’t in it either.', 'Press the win button.']] },
      c2: { t: 'Flowers and payment', p: 'Flowers don’t count to 8; ron pays points + 8',
        i: ['Each flower is 1 point, but flowers don’t count towards the 8-point minimum. You have three.', 'On a ron the discarder pays points + 8 and the other two pay 8 each. On a self-draw all three pay points + 8.'],
        b: [['The player on your right discards a 4 bamboo. It scores 5 — 8 with the flowers, but…', 'Right to pass: without flowers it’s 5, under 8.', 'Flowers don’t count towards 8. At 5 points it’s a false win.'],
          ['The player opposite discards a 1 bamboo: Mixed Straight, 13. With three flowers, what’s the total?', 'Correct: 13 + 3 = 16.', '13 plus the 3 flower points makes 16.'],
          ['And how much does the player opposite, who discarded it, pay?', 'Correct: 16 + 8 = 24. The other two pay 8 each.', 'The discarder pays points + 8: 16 + 8 = 24.'],
          ['Ron, and check the payments.', 'The discarder pays 24, the other two 8 each.', 'Press the win button.']] },
      d1: { t: 'One-suit melds', p: 'Melds in one suit: that suit and honours are dangerous',
        i: ['There’s no furiten in Chinese Official: a player can ron even a tile they discarded. Reading hands is the heart of defence.', 'A player whose melds are all one suit is aiming at Half Flush or Full Flush: that suit and the honours are dangerous.'],
        b: [['Your right has a pung of 2 dots and a 5-6-7 dots chow. Your spare tiles are 1 bamboo, 8 dots and East. Which goes?', 'The 1 bamboo. Dots and honours fit their Half Flush or Full Flush.', '{x} is a dots tile or an honour, useful to their one-suit hand. Discard the 1 bamboo.']] },
      d2: { t: 'Reading a triple chow', p: 'From the called chows, find what’s missing for 8',
        i: ['A called hand has no Concealed Hand points, so the fan it needs for 8 are easier to see.', 'A player who chowed 1-2-3 characters and 1-2-3 dots needs 1-2-3 bamboo for Mixed Triple Chow (8): the 1, 2 and 3 bamboo are dangerous.'],
        b: [['Your left chowed 1-2-3 characters and 1-2-3 dots. Your spare tiles are the 2 bamboo, 1 characters and East. Which goes?', 'Right. Only the 2 bamboo fits their 1-2-3 bamboo.', 'The 2 bamboo fits your left’s Mixed Triple Chow. Discard the 1 characters or the East.']] },
      d3: { t: 'Dealing in', p: 'Ron costs points + 8; self-draw costs everyone that',
        i: ['In Chinese Official you pay 8 even when someone else deals in, and everyone pays points + 8 on a self-draw. Dealing in isn’t so much costlier.', 'Check the numbers first, then decide whether to push or fold.'],
        b: [['A win worth 16. If you deal in, how much do you pay?', 'Correct: 16 + 8 = 24.', 'The discarder pays points + 8: 16 + 8 = 24.'],
          ['If someone else deals in, how much do you pay?', 'Correct: the two who didn’t deal in pay 8 each.', 'On a ron, the other two still pay 8 each.'],
          ['If they win by self-draw, how much do you pay?', 'Correct: on a self-draw all three pay 24.', 'On a self-draw all three pay points + 8: 24.'],
          ['You’re ready for 13 on the 1 bamboo. The 6 dots you drew is dangerous to your right, who called dots. What now?', 'You discarded the 6 dots and stayed ready. Folding still costs 24 if they self-draw.', 'Any other discard breaks your ready hand. It’s worth 8 or more, so discard the 6 dots and push.']] },
    },
  },
};
function add(lang, o) { TX[lang] = o; }
// 文を取る（言語 → 英語）
function tx(lang, f) { const a = f(TX[lang]); return a != null ? a : f(TX.en); }

// ---------------------------------------------------------------- 局面から1局を作る（ブラウザ・node 共通）
const NB = t => { const s = []; if (t < 27) { const b = t - t % 9; for (const d of [-2, -1, 0, 1, 2]) { const x = t + d; if (x >= b && x < b + 9) s.push(x); } } else s.push(t); return s; };
function makeRound(ls, seed) {
  const ps = ls.pos, used = new Set();
  const take = t => { for (let k = 0; k < 4; k++) { const id = t * 4 + k; if (!used.has(id)) { used.add(id); return id; } } throw new Error(ls.id + ': no ' + t); };
  const ids = s => P(s).map(take);
  const turn = ps.turn || 0;
  const me = ids(ps.me), drawn = ps.drawn ? take(P(ps.drawn)[0]) : null;
  const melds = [0, 1, 2, 3].map(s => ((ps.melds && ps.melds[s]) || []).map(x => {
    const [k, ts] = x.split(':'), t = P(ts)[0], tl = k === 'chi' ? [t, t + 1, t + 2] : [t, t, t], idl = tl.map(take);
    const from = k === 'chi' ? (s + 3) % 4 : (s + 2) % 4;
    return { k, t, ids: idl, from, got: idl[k === 'chi' ? 0 : 2] };
  }));
  const rivers = [0, 1, 2, 3].map(s => ps.river && ps.river[s] ? ids(ps.river[s]) : []);
  const script = [0, 1, 2, 3].map(s => ps.script && ps.script[s] ? ids(ps.script[s]) : []);
  // CPU の手：台本の牌＋残り。山の前の方には、自分が鳴けたり上がれたりしない牌を置く（台本どおりに進むように）
  const hot = new Set(); for (const t of P(ps.me).concat(ps.drawn ? P(ps.drawn) : [])) for (const x of NB(t)) hot.add(x);
  const rnd = GB.rng(seed || 20261128);
  const rest = []; for (let id = 0; id < 136; id++) if (!used.has(id)) rest.push(id);
  GB.shuffle(rest, rnd);
  const cool = rest.filter(id => !hot.has(id >> 2)), warm = rest.filter(id => hot.has(id >> 2));
  const hands = [me.concat(drawn != null ? [drawn] : [])];
  // 台本どおりに進むよう、CPU の手は「熱い」牌を後ろから取る（山の前には冷たい牌を残す）
  const pool = warm.concat(cool);
  for (let s = 1; s < 4; s++) { const n = 13 - 3 * melds[s].length + (turn === s ? 1 : 0) - script[s].length; hands[s] = script[s].concat(pool.splice(0, n)); }
  const flowers = [136, 137, 138, 139, 140, 141, 142, 143];
  GB.shuffle(flowers, rnd);
  const fl = [[], [], [], []]; const nMe = (ps.flowers && ps.flowers[0]) || 0;
  fl[0] = flowers.splice(0, nMe);
  for (let s = 1; s < 4; s++) fl[s] = flowers.splice(0, (ps.flowers && ps.flowers[s]) || 0);
  // 残りの花牌は山の最後（嶺上側。レッスンの短い局では引かない）
  const wall = pool.filter(id => !hot.has(id >> 2)).concat(pool.filter(id => hot.has(id >> 2)), flowers);
  const r = new GBRound({ rand: GB.rng((seed || 7) + 1), dealer: 0, wind: 0 });
  for (let s = 0; s < 4; s++) {
    const Q = r.P[s];
    Q.hand = hands[s].slice().sort((a, b) => a - b); Q.melds = melds[s]; Q.flowers = fl[s];
    Q.discards = rivers[s].map(id => ({ id, claimed: false })); Q.dead = false; Q.penalty = 0;
  }
  r.wall = wall; r.front = 0; r.back = wall.length;
  r.cur = turn; r.phase = 'turn'; r.claimedTurn = false; r.afterKong = false; r.firstTurn = false; r.events = []; r.log = [];
  r.drawn = turn === 0 ? drawn : hands[turn][hands[turn].length - 1];
  r.script = script.map(a => a.slice());
  return r;
}
// CPU の行動：台本の牌を順に捨て、尽きたらツモ切り。鳴き・和了はしない
function botAct(r, p) {
  if (r.phase !== 'turn') return { type: 'pass' };
  const q = r.script && r.script[p];
  if (q && q.length && r.P[p].hand.includes(q[0])) return { type: 'discard', id: q.shift() };
  return { type: 'discard', id: r.drawn != null && r.P[p].hand.includes(r.drawn) ? r.drawn : r.P[p].hand[r.P[p].hand.length - 1] };
}

const API = { CATS, LESSONS, TX, add, tx, P, makeRound, botAct };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.GBLsData = API;
})(typeof window !== 'undefined' ? window : globalThis);
