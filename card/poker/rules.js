/* ポーカー — hands-on rules tutorial (poker/rules.js)
   One RuleTour per game (tabs on top). Page 1 = "what kind of game is it" + history / how to win / culture.
   The other pages are small interactive tasks judged by the real engine:
     pick    — tap the right hand / card / player (options: { lb, c:[cards], up })
     sel     — choose the best five cards (holdem: any 5 of 7; omaha: exactly 2 hole + 3 board)
     seat    — tap a seat on a mini six-max table
     btn     — a situation with answer buttons
     discard — choose the cards to change (five card draw)
   New game: add RULES[<id>] and its texts to RT[lang][<id>] (other languages fall back to English). */
(function () {
'use strict';
const A = window.PokerApp, P = window.PK, E = window.PKE, $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const C = s => s ? P.parse(s) : null, CS = s => s.split(' ').map(x => x === '?' ? null : C(x));
const card = (c, cls) => Cards.html(c, { cls });

const RULES = {
  holdem: [
    { k: 'pick', o: [{ lb: 'A', c: 'KH KD 7S 7C 2D' }, { lb: 'B', c: '9S 9H 9D 4C 2H' }], ans: 1 },
    { k: 'sel', hole: 'AH 7C', board: 'KH QH 2H 7D 9H' },
    { k: 'seat', btn: 3, ans: 0 },   // UTG = button + 3
    { k: 'btn', hole: '8C 3D', board: 'KS 9H 4D', opts: ['fold', 'check', 'bet'], ans: 1, info: 'none' },
    { k: 'btn', hole: 'AH 5H', board: 'KH 9C 2H 7S', opts: ['call', 'fold'], ans: 1, info: 'odds' },
    { k: 'pick', board: 'JS TD 9C 4H 2S', o: [{ lb: 'P1', c: 'AS JD' }, { lb: 'P2', c: 'KC QD' }, { lb: 'P3', c: '4C 4D' }], ans: 1 },
  ],
  plo: [
    { k: 'sel', hole: 'AS KS 7D 2C', board: 'QS JS 5S 9H 3D', omaha: true },
    { k: 'pick', board: 'AH 8H 5H 2H KC', o: [{ lb: 'P1', c: 'QH JS JD 9C' }, { lb: 'P2', c: 'TH 3H 7S 6C' }, { lb: 'P3', c: 'KD KS 4C 4D' }], ans: 1 },
    { k: 'btn', opts: ['30', '40', '50', 'allin'], ans: 2, info: 'pl', raw: true },
  ],
  shortdeck: [
    { k: 'pick', o: [{ lb: '', c: '6S' }, { lb: '', c: 'AH' }, { lb: '', c: '4D' }, { lb: '', c: '9C' }], ans: 2, row: true },
    { k: 'pick', o: [{ lb: 'A', c: 'KS KD KH 7C 7D' }, { lb: 'B', c: 'AS JS 9S 8S 6S' }], ans: 1, short: true },
    { k: 'pick', o: [{ lb: 'A', c: 'AS 6D 7C 8H 9S' }, { lb: 'B', c: 'AS KD QH 6C 7D' }, { lb: 'C', c: '6S 7S 8D TC JH' }], ans: 0, short: true },
  ],
  stud: [
    { k: 'pick', o: [{ lb: 'P1', c: '? ? KS' }, { lb: 'P2', c: '? ? 3D' }, { lb: 'P3', c: '? ? 3C' }, { lb: 'P4', c: '? ? JH' }], ans: 2, row: true },
    { k: 'pick', o: [{ lb: 'P1', c: '? ? KS 9D' }, { lb: 'P2', c: '? ? QH QC' }, { lb: 'P3', c: '? ? AS 5D' }, { lb: 'P4', c: '? ? 7C 8C' }], ans: 1, row: true },
    { k: 'sel', hole: '4H 4D 9S 4C JD 9H 2S', board: '' },
  ],
  draw: [
    { k: 'discard', c: 'QS QD 8C 5H 2D' },
    { k: 'discard', c: 'AH 9H 6H 3H KS' },
    { k: 'pick', o: [{ lb: 'P1', c: '8S 8D 8C 2H 2C' }, { lb: 'P2', c: 'AD KD 9D 6D 3D' }, { lb: 'P3', c: '5S 6H 7C 8D 9S' }], ans: 0 },
    { k: 'btn', opts: ['2', '4', '8', 'pot'], ans: 1, info: 'fl', raw: true },
  ],
  triple: [
    { k: 'pick', o: [{ lb: 'A', c: '8S 6D 5C 3H 2S' }, { lb: 'B', c: '9C 7D 5H 4S 2C' }], ans: 0, low: true },
    { k: 'pick', o: [{ lb: 'A', c: 'AS 5D 4C 3H 2S' }, { lb: 'B', c: 'KS 9D 7C 4H 2C' }], ans: 1, low: true },
    { k: 'pick', o: [{ lb: 'A', c: '7S 6D 5C 4H 3S' }, { lb: 'B', c: '9C 8D 6H 4S 2C' }], ans: 1, low: true },
    { k: 'discard', c: '7S 5D 5C 3H 2S', dv: 'triple' },
    { k: 'btn', opts: ['2', '4', '8', 'pot'], ans: 1, info: 'fl3', raw: true },
  ],
};

/* ---------- texts ---------- */
const RT = {
ja: {
  ui: { hole: '手札', board: 'ボード', you: 'あなた', sel: '{n}/5 枚', selO: '手札 {h}/2 ・ ボード {b}/3', change: '{n}枚 交換する', stand: '交換しない', pot: 'ポット', none: 'まだ誰も賭けていません', odds: 'ポット 100 に相手が 50 ベット。あなたの勝率は約 20%', pl: 'ポットリミット：ポット 20、相手が 10 ベット。あなたがレイズできる最大は？', fl: 'フィックスドリミット 2/4。交換の後のラウンドで、1回にベットできる額は？', fl3: 'フィックスドリミット 2/4。3回目の交換の後のラウンドで、1回にベットできる額は？', allin: 'オールイン', pot2: 'ポットまで', fold: 'フォールド', check: 'チェック', bet: 'ベット', call: 'コール' },
  holdem: { origin: 'アメリカ・テキサス州', players: '2〜10人', time: '1ハンド 1〜3分',
    facts: '52枚|手札2枚＋共通の場札5枚|ブラインド制|4回のベットラウンド',
    hist: '20世紀初めにテキサス州ロブスタウンで生まれたと言われます。1970年に始まった世界大会WSOPのメインイベントに採用され、2003年にアマチュアのクリス・マネーメーカーが優勝したことで世界的なブームになりました。',
    win: '①最後まで残って、手札2枚と場の5枚から作る最強の5枚で勝つ（ショーダウン）か、②ベットで相手を全員降ろすと、ポットのチップがもらえます。',
    cult: '「数分で覚えられ、極めるには一生かかる」と言われます。運の要素がありながら、長く遊ぶほど実力差がはっきり出るゲームです。',
    p: [
      { t: '役の強さ', b: 'ストレートフラッシュ＞フォーカード＞フルハウス＞フラッシュ＞ストレート＞スリーカード＞ツーペア＞ワンペア＞ハイカード。', task: '強いほうの手をタップしましょう', ok: 'スリーカードはツーペアより強い！', ng: 'もう一度。役の順番を見てみましょう。' },
      { t: '7枚から最強の5枚', b: '手札2枚と場の5枚、あわせて7枚から好きな5枚を選んで役を作ります。手札を使わなくてもかまいません。', task: 'いちばん強くなる5枚を選びましょう', ok: 'ハートのフラッシュ（Aハイ）！', ng: 'もっと強い5枚があります。同じマークを数えてみて。' },
      { t: 'ボタンとブラインド', b: 'D（ディーラーボタン）の左がSB、その左がBB。ブラインドは強制的に払うベットです。プリフロップはBBの左（UTG）から行動します。', task: 'プリフロップで最初に行動する人をタップ', ok: 'BBの左、UTGから始まります！', ng: 'ブラインドの2人は最後に行動します。' },
      { t: 'チェックとベット', b: '誰もベットしていなければ、チップを払わずに「チェック」で次の人へ回せます。誰かがベットしたら、フォールド・コール・レイズのどれか。', task: '弱い手。タダで次のカードを見るには？', ok: 'チェックでタダで次へ！', ng: '誰もベットしていないので、チップを払わずに進めます。' },
      { t: 'ポットオッズ', b: '50払って200（ポット100＋相手の50＋自分の50）を取りに行くなら、必要な勝率は 50÷200＝25%。勝率がそれより低ければフォールドが得です。', task: '勝率20%。コール？フォールド？', ok: '20%＜25%なのでフォールドが正解！', ng: '必要な勝率は25%。20%では足りません。' },
      { t: 'ショーダウン', b: '最後のベットが終わって2人以上残っていたら、手を見せ合います。一番強い5枚を作った人がポットを取ります。', task: '勝つプレイヤーをタップしましょう', ok: 'K-Q-J-T-9のストレート！', ng: '場の J・T・9 と組み合わせてみましょう。' },
    ] },
  plo: { origin: 'アメリカ', players: '2〜9人', time: '1ハンド 1〜3分',
    facts: '52枚|手札4枚＋場札5枚|必ず手札2枚＋場の3枚|ポットリミット',
    hist: 'オマハは1980年代にラスベガスのカジノに登場しました。手札が4枚あるので強い手ができやすく、ヨーロッパを中心にホールデムに次ぐ人気のゲームです。',
    win: 'ルールはホールデムとほぼ同じ。ただし役は「手札からちょうど2枚＋場からちょうど3枚」で作ります。',
    cult: 'PLO（ポットリミット・オマハ）は「アクションのゲーム」と呼ばれ、勝率が拮抗しやすいので大きなポットが生まれます。',
    p: [
      { t: '手札2枚＋場3枚', b: 'オマハでは手札4枚のうち必ずちょうど2枚と、場の5枚のうち必ずちょうど3枚を使います。', task: '手札2枚＋ボード3枚で最強の5枚を選ぼう', ok: 'A♠K♠で作るナッツフラッシュ！', ng: '手札からちょうど2枚、ボードから3枚。' },
      { t: '1枚ではフラッシュにならない', b: 'ボードに同じマークが4枚あっても、手札にそのマークが2枚なければフラッシュにはなりません。ホールデムとの一番の違いです。', task: 'フラッシュになっている人をタップ', ok: 'ハートを2枚持つP2だけがフラッシュ！', ng: 'ハートが手札に1枚だけでは使えません。' },
      { t: 'ポットリミット', b: 'レイズできる最大額は「コールした後のポット」の分だけ。ポット20・相手のベット10なら、10コールしてポット40、さらに40上乗せで50までです。', task: 'レイズできる最大額は？', ok: '10＋（20＋10＋10）＝50！', ng: 'まずコール分を足してポットを数えます。' },
    ] },
  shortdeck: { origin: 'イギリス・アジア', players: '2〜9人', time: '1ハンド 1〜3分',
    facts: '36枚（2〜5を抜く）|手札2枚＋場札5枚|フラッシュ＞フルハウス|A-6-7-8-9もストレート',
    hist: '2010年代にイギリスのプロたちが広め、マカオなどアジアのハイステークスで大人気になりました。「6+ホールデム」とも呼ばれます。',
    win: 'ホールデムと同じく7枚から最強の5枚で勝負。ただし役の出やすさが変わるため、強さの順番が入れ替わっています。',
    cult: 'カードが少ないぶん、ドローが当たりやすくオールインが多い、豪快なゲームです。このゲームでは「スリーカード＞ストレート」のルールを採用しています。',
    p: [
      { t: '36枚のデッキ', b: '2・3・4・5のカードをすべて抜いた36枚で遊びます。', task: 'デッキに入っていないカードをタップ', ok: '4は抜かれています！', ng: '抜かれるのは2〜5です。' },
      { t: 'フラッシュ＞フルハウス', b: '同じマークが9枚しかないので、フラッシュはフルハウスより出にくく、強い役になります。', task: 'ショートデッキで強いほうをタップ', ok: 'ショートデッキではフラッシュの勝ち！', ng: '順番が入れ替わっています。' },
      { t: 'A-6-7-8-9', b: '5がないので、Aを一番下に使う A-6-7-8-9 がストレートになります。', task: 'ストレートになっている手をタップ', ok: 'A-6-7-8-9は立派なストレート！', ng: 'Aは6の下にもつながります。' },
    ] },
  stud: { origin: 'アメリカ', players: '2〜8人', time: '1ハンド 2〜4分',
    facts: '52枚|場札なし・自分の7枚|うち4枚は表向き|アンティ＋ブリングイン・リミット',
    hist: '南北戦争（1860年代）の頃から遊ばれ、ホールデムが広まる2000年頃までアメリカで最も人気のポーカーでした。',
    win: '裏2枚・表1枚から始まり、表3枚・裏1枚が順に配られます。自分の7枚から最強の5枚で勝負します。',
    cult: '相手の表のカードがすべて見えるので、「どのカードがもう出ているか」を覚える記憶力が勝負を分けます。',
    p: [
      { t: 'ブリングイン', b: '最初は全員がアンティを払い、表のカードがいちばん弱い人がブリングイン（強制ベット）を払います。同じ数字ならマークで決め、♣＜♦＜♥＜♠ の順です。', task: 'ブリングインを払う人をタップ', ok: '3♣がいちばん弱い表札！', ng: '同じ3なら ♣ が一番弱いです。' },
      { t: '強い表札から行動', b: '4thストリート以降は、表のカードで一番強い手を見せている人から行動します。', task: '4thストリートで最初に行動する人は？', ok: 'Qのペアを見せているP2から！', ng: '見えているカードだけで比べます。' },
      { t: '7枚から5枚', b: '7thストリートまで残ったら、自分の7枚から最強の5枚を選びます。', task: '最強の5枚を選びましょう', ok: '4のスリーカード＋9のペアでフルハウス！', ng: '同じ数字を探してみましょう。' },
    ] },
  triple: { origin: 'アメリカ', players: '2〜6人', time: '1ハンド 2〜4分',
    facts: '52枚|手札5枚・場札なし|交換は3回|弱い手が勝つ（ロー）',
    hist: 'ローボール（弱い手が勝つポーカー）は20世紀前半のアメリカで生まれ、2-7トリプルドローはラスベガスのハイステークスで好まれてきました。WSOPでも毎年トーナメントが開かれる、プロに人気の種目です。',
    win: '5枚配られ、ベットと交換を3回くり返します（ベットは4回）。最後に一番「弱い」手を持っていた人の勝ち。Aは高いカード、ストレートとフラッシュは役ありで悪い手です。',
    cult: '最強の手 7-5-4-3-2 は「ナンバーワン」とも呼ばれます。相手の交換枚数を見て強さを読む駆け引きが醍醐味です。',
    p: [
      { t: '低いほど強い', b: '役のない5枚のうち、一番高いカードが低い方が強い手です。8ロー（一番高いのが8）は9ローに勝ちます。', task: '強い（低い）手をタップ', ok: '8ローは9ローより強い！', ng: '一番高いカードを比べましょう。' },
      { t: 'Aは高いカード', b: '2-7ではAはいつもKより上の一番高いカードです。A-5-4-3-2は「Aハイ」でとても弱い手です。', task: '強い（低い）手をタップ', ok: 'Kハイの方がAハイより低い！', ng: 'Aは一番高いカードです。' },
      { t: 'ストレートは悪い手', b: 'ストレートやフラッシュは「役あり」とみなされ、ローとしては悪い手です（7-6-5-4-3はストレート）。', task: '強い（低い）手をタップ', ok: '役なしの9ローの勝ち！', ng: 'ストレートは役ありの悪い手です。' },
      { t: 'ペアは崩す', b: 'ペアも悪い手。重なった数字の片方を交換し、違う数字の低いカードをそろえます。', task: '替えるカードを選んで「交換する」', ok: '5を1枚交換して7ローを狙う！', ng: '重なった5の片方だけを替えましょう。' },
      { t: 'ベット額', b: 'ベットは4回（交換の前・1回目・2回目・3回目の交換の後）。前半2回は小さい額（2）、後半2回は大きい額（4）です。', task: '3回目の交換の後のベット額は？', ok: '後半は大きい額の4！', ng: '2回目の交換の後から大きい額になります。' },
    ] },
  draw: { origin: 'アメリカ', players: '2〜6人', time: '1ハンド 1〜2分',
    facts: '52枚|手札5枚・場札なし|交換は1回|フィックスドリミット',
    hist: '19世紀半ばから遊ばれる、もっとも古い形のポーカーのひとつ。映画や漫画でおなじみの「カードを替える」ポーカーです。',
    win: '5枚配られ、ベットのあと好きな枚数（0〜5枚）を1回だけ交換。もう一度ベットして、最強の5枚が勝ちます。',
    cult: '何枚替えたかは相手にも見えます。替えない「スタンドパット」で強さを装う駆け引きが醍醐味です。',
    p: [
      { t: 'ペアは残す', b: 'ワンペアなら、ペアの2枚を残して残りの3枚を替えるのが基本です。', task: '替えるカードを選んで「交換する」', ok: 'Qのペアを残して3枚交換！', ng: 'ペア以外の3枚を替えましょう。' },
      { t: '4枚フラッシュは1枚', b: '同じマークが4枚あれば、残りの1枚だけを替えてフラッシュを狙います（完成する確率は約19%）。', task: 'フラッシュを狙う交換をしよう', ok: 'K♠だけを替えてフラッシュ狙い！', ng: 'ハート4枚を残します。' },
      { t: 'ショーダウン', b: '2回目のベットが終わったら手を見せ合います。', task: '勝つプレイヤーをタップ', ok: 'フルハウスの勝ち！', ng: 'フルハウス＞フラッシュ＞ストレート。' },
      { t: 'フィックスドリミット', b: 'ベット額が決まっています。交換の前は小さい額（2）、交換の後は大きい額（4）で、1ラウンドのレイズは4回まで。', task: '交換の後のベット額は？', ok: '交換の後は大きい額の4！', ng: '交換の後はビッグベットです。' },
    ] },
},
en: {
  ui: { hole: 'Hole cards', board: 'Board', you: 'You', sel: '{n}/5 cards', selO: 'Hole {h}/2 · Board {b}/3', change: 'Change {n}', stand: 'Stand pat', pot: 'Pot', none: 'Nobody has bet yet', odds: 'The pot is 100 and your opponent bets 50. Your equity is about 20%', pl: 'Pot limit: the pot is 20 and your opponent bets 10. Your maximum raise?', fl: 'Fixed limit 2/4. After the draw, one bet is…', fl3: 'Fixed limit 2/4. After the third draw, one bet is…', allin: 'All-in', pot2: 'Up to the pot', fold: 'Fold', check: 'Check', bet: 'Bet', call: 'Call' },
  holdem: { origin: 'Texas, USA', players: '2–10', time: '1–3 min a hand',
    facts: '52 cards|2 hole + 5 shared board cards|Blinds|4 betting rounds',
    hist: 'Said to have been born in Robstown, Texas in the early 1900s. It became the Main Event of the World Series of Poker (from 1970), and the 2003 win of amateur Chris Moneymaker started a worldwide boom.',
    win: 'Win the pot by (1) holding the best five of your two cards and the five on the board at the showdown, or (2) making everyone else fold.',
    cult: '“A minute to learn, a lifetime to master.” Luck matters in a hand, skill over many hands.',
    p: [
      { t: 'Hand rankings', b: 'Straight flush > four of a kind > full house > flush > straight > three of a kind > two pair > one pair > high card.', task: 'Tap the stronger hand', ok: 'Three of a kind beats two pair!', ng: 'Try again — check the order of hands.' },
      { t: 'Best five of seven', b: 'Use any five of the seven cards — your two and the board\'s five. You may even use none of yours.', task: 'Choose the strongest five cards', ok: 'An ace-high heart flush!', ng: 'There is a stronger five — count the suits.' },
      { t: 'Button and blinds', b: 'Left of the dealer button (D) is the small blind, then the big blind — forced bets. Preflop the player left of the BB (UTG) acts first.', task: 'Tap who acts first preflop', ok: 'Left of the big blind: UTG!', ng: 'The blinds act last preflop.' },
      { t: 'Check and bet', b: 'With no bet you can check and pass the turn for free. Facing a bet you fold, call or raise.', task: 'A weak hand. How do you see the next card for free?', ok: 'Check — free!', ng: 'Nobody bet, so you can go on for free.' },
      { t: 'Pot odds', b: 'Paying 50 to win 200 (pot 100 + their 50 + your 50) needs 50 ÷ 200 = 25% equity. With less, folding wins in the long run.', task: '20% equity. Call or fold?', ok: '20% < 25%: fold!', ng: 'You need 25%; 20% is not enough.' },
      { t: 'Showdown', b: 'If two or more players are left after the last bet, the hands are shown. The best five cards win the pot.', task: 'Tap the winner', ok: 'K-Q-J-T-9, a straight!', ng: 'Combine them with the J, T and 9 on the board.' },
    ] },
  plo: { origin: 'USA', players: '2–9', time: '1–3 min a hand',
    facts: '52 cards|4 hole + 5 board cards|Exactly 2 hole + 3 board|Pot limit',
    hist: 'Omaha appeared in Las Vegas casinos in the 1980s. With four hole cards big hands are common; it is the second most popular poker, especially in Europe.',
    win: 'Played like hold\'em, but your hand must use exactly two hole cards and exactly three board cards.',
    cult: 'PLO is called “the action game”: equities run close, so pots get big.',
    p: [
      { t: 'Two plus three', b: 'Always exactly two of your four hole cards and exactly three of the five board cards.', task: 'Choose the best five: 2 hole + 3 board', ok: 'The nut flush with A♠K♠!', ng: 'Exactly two from your hand, three from the board.' },
      { t: 'One card is not a flush', b: 'Four hearts on the board are no flush unless you hold two hearts — the biggest difference from hold\'em.', task: 'Tap the player who has a flush', ok: 'Only P2, with two hearts, has a flush!', ng: 'One heart in hand cannot be used.' },
      { t: 'Pot limit', b: 'The maximum raise is the size of the pot after your call. Pot 20, bet 10: call 10 (pot 40), raise 40 more — to 50.', task: 'Your maximum raise?', ok: '10 + (20 + 10 + 10) = 50!', ng: 'Add your call to the pot first.' },
    ] },
  shortdeck: { origin: 'Britain / Asia', players: '2–9', time: '1–3 min a hand',
    facts: '36 cards (no 2–5)|2 hole + 5 board cards|Flush > full house|A-6-7-8-9 is a straight',
    hist: 'British pros popularized it in the 2010s and it took off in high-stakes games in Macau and Asia. Also called “6+ hold\'em”.',
    win: 'Like hold\'em, the best five of seven — but the ranking changes because the odds change.',
    cult: 'With fewer cards draws hit more often and all-ins are common. Here three of a kind beats a straight.',
    p: [
      { t: 'A 36-card deck', b: 'All the 2s, 3s, 4s and 5s are removed.', task: 'Tap the card that is not in the deck', ok: 'Fours are out!', ng: '2 to 5 are removed.' },
      { t: 'Flush beats full house', b: 'With only nine cards of a suit, flushes are rarer than full houses — so they rank higher.', task: 'Tap the stronger hand in Short Deck', ok: 'The flush wins in Short Deck!', ng: 'The order is swapped here.' },
      { t: 'A-6-7-8-9', b: 'With no 5, the ace plays low below the 6: A-6-7-8-9 is a straight.', task: 'Tap the straight', ok: 'A-6-7-8-9 is a straight!', ng: 'The ace also connects below the 6.' },
    ] },
  stud: { origin: 'USA', players: '2–8', time: '2–4 min a hand',
    facts: '52 cards|No board: seven cards each|Four of them face up|Ante + bring-in, fixed limit',
    hist: 'Played since the Civil War era (1860s), it was America\'s most popular poker until hold\'em took over around 2000.',
    win: 'Two down and one up, then three more up and a last one down. The best five of your seven win.',
    cult: 'Every up card is visible — remembering which cards are gone decides many hands.',
    p: [
      { t: 'The bring-in', b: 'Everyone antes; the lowest up card posts the bring-in. Ties are broken by suit: ♣ < ♦ < ♥ < ♠.', task: 'Tap who posts the bring-in', ok: 'The 3♣ is the lowest up card!', ng: 'Between threes, clubs is lowest.' },
      { t: 'Best showing acts first', b: 'From 4th street the player showing the best hand acts first.', task: 'Who acts first on 4th street?', ok: 'P2, showing a pair of queens!', ng: 'Compare only what is face up.' },
      { t: 'Five of seven', b: 'At 7th street choose the best five of your seven cards.', task: 'Choose the best five', ok: 'Fours full of nines!', ng: 'Look for matching ranks.' },
    ] },
  triple: { origin: 'USA', players: '2–6', time: '2–4 min a hand',
    facts: '52 cards|5 cards, no board|Three draws|The lowest hand wins',
    hist: 'Lowball (poker where the worst hand wins) appeared in America in the early 1900s; 2-7 Triple Draw became a favourite of Las Vegas high-stakes games and is played every year at the WSOP.',
    win: 'Five cards, then three rounds of drawing with four betting rounds. The lowest hand at the end wins. Aces are high; straights and flushes count as made hands — bad.',
    cult: 'The best hand, 7-5-4-3-2, is called “the number one”. Reading how many cards each player draws is the heart of the game.',
    p: [
      { t: 'Lower is better', b: 'With no pair, straight or flush, the hand whose highest card is lowest wins: an 8-low beats a 9-low.', task: 'Tap the better (lower) hand', ok: 'An 8-low beats a 9-low!', ng: 'Compare the highest cards.' },
      { t: 'Aces are high', b: 'In 2-7 the ace is always the highest card, above the king. A-5-4-3-2 is “ace high” — a very weak hand.', task: 'Tap the better (lower) hand', ok: 'King high is lower than ace high!', ng: 'The ace is the highest card.' },
      { t: 'Straights are bad', b: 'Straights and flushes count as made hands — bad for a low (7-6-5-4-3 is a straight).', task: 'Tap the better (lower) hand', ok: 'The plain 9-low wins!', ng: 'A straight is a made hand — bad.' },
      { t: 'Break pairs', b: 'Pairs are bad too. Change one of the paired cards and collect different low ranks.', task: 'Choose the cards to change, then Change', ok: 'Changed one 5 to draw at a 7-low!', ng: 'Change just one of the two 5s.' },
      { t: 'Bet sizes', b: 'Four betting rounds (before the draws and after each of the three). The first two use the small bet (2), the last two the big bet (4).', task: 'The bet after the third draw?', ok: 'The big bet, 4!', ng: 'From after the second draw it is the big bet.' },
    ] },
  draw: { origin: 'USA', players: '2–6', time: '1–2 min a hand',
    facts: '52 cards|5 cards, no board|One draw|Fixed limit',
    hist: 'Among the oldest forms of poker, played since the mid-1800s — the “change your cards” poker of films and comics.',
    win: 'Five cards, a bet, one draw of 0–5 cards, another bet; the best five win.',
    cult: 'Everyone sees how many you draw — standing pat to look strong is part of the game.',
    p: [
      { t: 'Keep the pair', b: 'With one pair keep the pair and change the other three.', task: 'Choose the cards to change, then Change', ok: 'Kept the queens and drew three!', ng: 'Change the three that are not the pair.' },
      { t: 'One to a four-flush', b: 'With four of a suit change only the fifth card (about 19% to make the flush).', task: 'Draw to the flush', ok: 'Changed only the K♠!', ng: 'Keep the four hearts.' },
      { t: 'Showdown', b: 'After the second betting round the hands are shown.', task: 'Tap the winner', ok: 'The full house wins!', ng: 'Full house > flush > straight.' },
      { t: 'Fixed limit', b: 'Bets are fixed: the small bet (2) before the draw, the big bet (4) after, at most four bets a round.', task: 'The bet after the draw?', ok: 'The big bet, 4!', ng: 'After the draw it is the big bet.' },
    ] },
},
zh: {"ui": {"hole": "底牌", "board": "公共牌", "you": "你", "sel": "{n}/5 张", "selO": "底牌 {h}/2 · 公共牌 {b}/3", "change": "换 {n} 张", "stand": "不换", "pot": "底池", "none": "还没人下注", "odds": "底池 100，对手下注 50。你的胜率约 20%", "pl": "底池限注：底池 20，对手下注 10。你最多能加注到？", "fl": "固定限注 2/4。换牌后，一次下注是…", "allin": "全下", "pot2": "最多到底池", "fold": "弃牌", "check": "过牌", "bet": "下注", "call": "跟注"}, "holdem": {"origin": "美国得克萨斯州", "players": "2–10", "time": "每手 1–3 分钟", "facts": "52 张牌|2 张底牌 + 5 张公共牌|盲注|4 轮下注", "hist": "据说 20 世纪初诞生于得克萨斯州的罗布斯敦。它成为世界扑克系列赛（1970 年起）的主赛事，2003 年业余选手克里斯·马尼梅克夺冠，掀起了全球热潮。", "win": "赢得底池的方法：(1) 摊牌时用你的两张牌和五张公共牌组成最好的五张，或 (2) 让其他人全部弃牌。", "cult": "“一分钟学会，一辈子精通。”单手看运气，长期看技术。", "p": [{"t": "牌型大小", "b": "同花顺 > 四条 > 葫芦 > 同花 > 顺子 > 三条 > 两对 > 一对 > 高牌。", "task": "点选更大的牌", "ok": "三条大于两对！", "ng": "再试一次——确认牌型顺序。"}, {"t": "七选五", "b": "七张牌（你的两张和公共牌五张）中任选五张。你的牌一张不用也可以。", "task": "选出最强的五张", "ok": "A 带头的红桃同花！", "ng": "还有更强的五张——数一数花色。"}, {"t": "按钮与盲注", "b": "庄家按钮（D）左侧是小盲，再左侧是大盲——强制下注。翻牌前由 BB 左侧的玩家（UTG）最先行动。", "task": "点选翻牌前最先行动的人", "ok": "大盲左侧：UTG！", "ng": "翻牌前盲注最后行动。"}, {"t": "过牌与下注", "b": "没人下注时可以过牌，免费把行动权交给下一位。面对下注时可以弃牌、跟注或加注。", "task": "牌很弱。怎样免费看下一张牌？", "ok": "过牌——免费！", "ng": "没人下注，可以免费继续。"}, {"t": "底池赔率", "b": "付 50 去赢 200（底池 100 + 对手 50 + 你的 50）需要 50 ÷ 200 = 25% 的胜率。不足时，长期来看弃牌更好。", "task": "胜率 20%。跟注还是弃牌？", "ok": "20% < 25%：弃牌！", "ng": "需要 25%；20% 不够。"}, {"t": "摊牌", "b": "最后一轮下注后若还剩两人以上，就亮牌比较。最好的五张赢得底池。", "task": "点选赢家", "ok": "K-Q-J-T-9，顺子！", "ng": "和公共牌的 J、T、9 组合起来。"}]}, "plo": {"origin": "美国", "players": "2–9", "time": "每手 1–3 分钟", "facts": "52 张牌|4 张底牌 + 5 张公共牌|恰好 2 张底牌 + 3 张公共牌|底池限注", "hist": "奥马哈于 20 世纪 80 年代出现在拉斯维加斯的赌场。四张底牌让大牌很常见；它是第二受欢迎的扑克，在欧洲尤其流行。", "win": "玩法与德州扑克相同，但牌型必须恰好用两张底牌和恰好三张公共牌。", "cult": "PLO 被称为“行动游戏”：胜率接近，底池容易变大。", "p": [{"t": "二加三", "b": "始终恰好用四张底牌中的两张，加上五张公共牌中的恰好三张。", "task": "选出最佳五张：2 张底牌 + 3 张公共牌", "ok": "A♠K♠ 组成坚果同花！", "ng": "手牌恰好两张，公共牌三张。"}, {"t": "一张不成同花", "b": "公共牌有四张红桃，除非你手里有两张红桃，否则不是同花——这是与德州扑克最大的区别。", "task": "点选有同花的玩家", "ok": "只有拿两张红桃的 P2 是同花！", "ng": "手里只有一张红桃无法使用。"}, {"t": "底池限注", "b": "最大加注额是你跟注后的底池大小。底池 20，下注 10：跟注 10（底池 40），再加注 40——加到 50。", "task": "你最多能加注到？", "ok": "10 +（20 + 10 + 10）= 50！", "ng": "先把你的跟注加进底池。"}]}, "shortdeck": {"origin": "英国 / 亚洲", "players": "2–9", "time": "每手 1–3 分钟", "facts": "36 张牌（无 2–5）|2 张底牌 + 5 张公共牌|同花 > 葫芦|A-6-7-8-9 是顺子", "hist": "2010 年代由英国职业牌手推广，在澳门和亚洲的高额牌局中流行起来。也叫“6+ 德州扑克”。", "win": "与德州扑克一样七选五——但概率变了，牌型大小也随之改变。", "cult": "牌少，听牌更容易成，全下很常见。这里三条大于顺子。", "p": [{"t": "36 张牌", "b": "所有的 2、3、4、5 都被去掉。", "task": "点选牌堆中没有的牌", "ok": "4 被去掉了！", "ng": "2 到 5 都被去掉。"}, {"t": "同花大于葫芦", "b": "每种花色只有九张，同花比葫芦更少见——所以排名更高。", "task": "点选短牌中更大的牌", "ok": "短牌中同花获胜！", "ng": "这里的顺序是相反的。"}, {"t": "A-6-7-8-9", "b": "没有 5，A 作为小牌接在 6 下面：A-6-7-8-9 是顺子。", "task": "点选顺子", "ok": "A-6-7-8-9 是顺子！", "ng": "A 也能接在 6 下面。"}]}, "stud": {"origin": "美国", "players": "2–8", "time": "每手 2–4 分钟", "facts": "52 张牌|无公共牌：每人七张|其中四张明牌|前注 + 强制开注，固定限注", "hist": "自南北战争时期（1860 年代）就有人玩，直到 2000 年前后被德州扑克取代之前，一直是美国最受欢迎的扑克。", "win": "两张暗牌一张明牌，然后再发三张明牌，最后一张暗牌。七张中最好的五张获胜。", "cult": "所有明牌都看得见——记住哪些牌已经出过，常常决定胜负。", "p": [{"t": "强制开注", "b": "所有人下前注；明牌最小的人支付强制开注。点数相同时按花色：♣ < ♦ < ♥ < ♠。", "task": "点选支付强制开注的人", "ok": "3♣ 是最小的明牌！", "ng": "同为 3 时，梅花最小。"}, {"t": "明牌最大者先行动", "b": "从第四街起，明牌牌面最大的玩家先行动。", "task": "第四街谁先行动？", "ok": "亮出一对 Q 的 P2！", "ng": "只比较明牌。"}, {"t": "七选五", "b": "第七街从七张牌中选出最好的五张。", "task": "选出最佳五张", "ok": "4 带 9 的葫芦！", "ng": "找相同点数的牌。"}]}, "draw": {"origin": "美国", "players": "2–6", "time": "每手 1–2 分钟", "facts": "52 张牌|5 张牌，无公共牌|换一次牌|固定限注", "hist": "最古老的扑克形式之一，19 世纪中叶起就有人玩——电影和漫画里“换牌”的那种扑克。", "win": "五张牌，下注，换一次牌（0–5 张），再下注；最好的五张获胜。", "cult": "大家都能看到你换了几张——不换牌装作牌很强也是玩法的一部分。", "p": [{"t": "保留对子", "b": "有一对时保留对子，换掉其他三张。", "task": "选出要换的牌，然后点“换牌”", "ok": "保留了一对 Q，换了三张！", "ng": "换掉不是对子的三张。"}, {"t": "四张同花换一张", "b": "有四张同花时只换第五张（成同花约 19%）。", "task": "换牌去凑同花", "ok": "只换了 K♠！", "ng": "保留四张红桃。"}, {"t": "摊牌", "b": "第二轮下注后亮牌比较。", "task": "点选赢家", "ok": "葫芦获胜！", "ng": "葫芦 > 同花 > 顺子。"}, {"t": "固定限注", "b": "下注额固定：换牌前为小注（2），换牌后为大注（4），每轮最多四次下注。", "task": "换牌后的下注额？", "ok": "大注，4！", "ng": "换牌后是大注。"}]}},
ko: {"ui": {"hole": "홀 카드", "board": "보드", "you": "나", "sel": "{n}/5장", "selO": "홀 {h}/2 · 보드 {b}/3", "change": "{n}장 교환", "stand": "스탠드 팻", "pot": "팟", "none": "아직 아무도 벳하지 않았습니다", "odds": "팟 100, 상대가 50을 벳했습니다. 내 승률은 약 20%", "pl": "팟 리밋: 팟 20, 상대 벳 10. 최대 레이즈 금액은?", "fl": "픽스드 리밋 2/4. 교환 후 한 번의 벳은…", "allin": "올인", "pot2": "팟까지", "fold": "폴드", "check": "체크", "bet": "벳", "call": "콜"}, "holdem": {"origin": "미국 텍사스", "players": "2–10", "time": "핸드당 1–3분", "facts": "52장|홀 카드 2장 + 공용 보드 5장|블라인드|베팅 라운드 4회", "hist": "1900년대 초 텍사스주 롭스타운에서 탄생했다고 전해집니다. 월드 시리즈 오브 포커(1970년~)의 메인 이벤트가 되었고, 2003년 아마추어 크리스 머니메이커의 우승이 전 세계적인 붐을 일으켰습니다.", "win": "팟을 따는 방법: (1) 쇼다운에서 내 카드 2장과 보드 5장 중 최고의 5장을 가지거나, (2) 다른 모두를 폴드시키기.", "cult": "“배우는 데 1분, 마스터하는 데 평생.” 한 핸드는 운, 많은 핸드는 실력.", "p": [{"t": "족보", "b": "스트레이트 플러시 > 포카드 > 풀하우스 > 플러시 > 스트레이트 > 트리플 > 투 페어 > 원 페어 > 하이 카드.", "task": "더 강한 핸드를 탭하세요", "ok": "트리플이 투 페어를 이깁니다!", "ng": "다시 해 보세요. 족보 순서를 확인하세요."}, {"t": "7장 중 최고의 5장", "b": "내 카드 2장과 보드 5장, 총 7장 중 아무 5장이나 씁니다. 내 카드를 하나도 안 써도 됩니다.", "task": "가장 강한 5장을 고르세요", "ok": "A 하이 하트 플러시!", "ng": "더 강한 5장이 있습니다. 무늬를 세어 보세요."}, {"t": "버튼과 블라인드", "b": "딜러 버튼(D) 왼쪽이 스몰 블라인드, 그다음이 빅 블라인드로 강제 벳입니다. 프리플롭에서는 BB 왼쪽(UTG)이 먼저 액션합니다.", "task": "프리플롭에서 가장 먼저 액션하는 사람을 탭하세요", "ok": "빅 블라인드 왼쪽, UTG!", "ng": "프리플롭에서는 블라인드가 마지막에 액션합니다."}, {"t": "체크와 벳", "b": "벳이 없으면 체크로 공짜로 차례를 넘길 수 있습니다. 벳을 받으면 폴드, 콜, 레이즈 중 하나입니다.", "task": "약한 핸드. 다음 카드를 공짜로 보려면?", "ok": "체크, 공짜!", "ng": "아무도 벳하지 않았으니 공짜로 진행할 수 있습니다."}, {"t": "팟 오즈", "b": "200(팟 100 + 상대 50 + 내 50)을 노리고 50을 내려면 50 ÷ 200 = 25%의 승률이 필요합니다. 그보다 낮으면 장기적으로 폴드가 이득입니다.", "task": "승률 20%. 콜 또는 폴드?", "ok": "20% < 25%: 폴드!", "ng": "25%가 필요합니다. 20%로는 부족합니다."}, {"t": "쇼다운", "b": "마지막 벳 후 두 명 이상 남으면 핸드를 공개합니다. 최고의 5장이 팟을 가져갑니다.", "task": "승자를 탭하세요", "ok": "K-Q-J-T-9, 스트레이트!", "ng": "보드의 J, T, 9와 조합해 보세요."}]}, "plo": {"origin": "미국", "players": "2–9", "time": "핸드당 1–3분", "facts": "52장|홀 카드 4장 + 보드 5장|정확히 홀 2장 + 보드 3장|팟 리밋", "hist": "오마하는 1980년대 라스베이거스 카지노에 등장했습니다. 홀 카드가 4장이라 큰 핸드가 흔하며, 특히 유럽에서 두 번째로 인기 있는 포커입니다.", "win": "홀덤처럼 플레이하지만, 핸드는 반드시 홀 카드 정확히 2장과 보드 카드 정확히 3장으로 만들어야 합니다.", "cult": "PLO는 “액션 게임”이라 불립니다. 승률이 비슷해 팟이 커지기 쉽습니다.", "p": [{"t": "2 + 3", "b": "항상 홀 카드 4장 중 정확히 2장과 보드 5장 중 정확히 3장.", "task": "최고의 5장을 고르세요: 홀 2장 + 보드 3장", "ok": "A♠K♠로 너츠 플러시!", "ng": "손에서 정확히 2장, 보드에서 3장."}, {"t": "1장으로는 플러시가 아니다", "b": "보드에 하트가 4장 있어도 하트를 2장 들고 있지 않으면 플러시가 아닙니다. 홀덤과의 가장 큰 차이입니다.", "task": "플러시를 가진 플레이어를 탭하세요", "ok": "하트 2장을 가진 P2만 플러시!", "ng": "손에 든 하트 1장은 쓸 수 없습니다."}, {"t": "팟 리밋", "b": "최대 레이즈는 내가 콜한 뒤의 팟 크기입니다. 팟 20, 벳 10: 10을 콜(팟 40)하고 40을 더 레이즈해 50까지.", "task": "최대 레이즈 금액은?", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "먼저 내 콜을 팟에 더하세요."}]}, "shortdeck": {"origin": "영국 / 아시아", "players": "2–9", "time": "핸드당 1–3분", "facts": "36장 (2–5 제외)|홀 카드 2장 + 보드 5장|플러시 > 풀하우스|A-6-7-8-9는 스트레이트", "hist": "2010년대 영국 프로들이 대중화했고 마카오와 아시아의 하이 스테이크 게임에서 크게 유행했습니다. “6+ 홀덤”이라고도 합니다.", "win": "홀덤처럼 7장 중 최고의 5장. 다만 확률이 바뀌어 족보도 바뀝니다.", "cult": "카드가 적어 드로우가 자주 맞고 올인이 흔합니다. 여기서는 트리플이 스트레이트를 이깁니다.", "p": [{"t": "36장 덱", "b": "2, 3, 4, 5가 모두 빠집니다.", "task": "덱에 없는 카드를 탭하세요", "ok": "4는 빠집니다!", "ng": "2부터 5까지 빠집니다."}, {"t": "플러시 > 풀하우스", "b": "무늬당 9장뿐이라 플러시가 풀하우스보다 드뭅니다. 그래서 순위가 더 높습니다.", "task": "숏덱에서 더 강한 핸드를 탭하세요", "ok": "숏덱에서는 플러시가 이깁니다!", "ng": "여기서는 순서가 뒤바뀝니다."}, {"t": "A-6-7-8-9", "b": "5가 없으므로 에이스가 6 아래로 이어집니다: A-6-7-8-9는 스트레이트.", "task": "스트레이트를 탭하세요", "ok": "A-6-7-8-9는 스트레이트!", "ng": "에이스는 6 아래로도 이어집니다."}]}, "stud": {"origin": "미국", "players": "2–8", "time": "핸드당 2–4분", "facts": "52장|보드 없음: 각자 7장|그중 4장은 앞면|앤티 + 브링인, 픽스드 리밋", "hist": "남북전쟁 시대(1860년대)부터 플레이되었고, 2000년경 홀덤에 자리를 내주기 전까지 미국에서 가장 인기 있는 포커였습니다.", "win": "다운 카드 2장과 업카드 1장, 이어서 업카드 3장, 마지막에 다운 카드 1장. 7장 중 최고의 5장이 이깁니다.", "cult": "모든 업카드가 보입니다. 어떤 카드가 나갔는지 기억하는 것이 승부를 가르는 경우가 많습니다.", "p": [{"t": "브링인", "b": "모두 앤티를 내고, 가장 낮은 업카드가 브링인을 냅니다. 같은 숫자는 무늬로 정합니다: ♣ < ♦ < ♥ < ♠.", "task": "브링인을 내는 사람을 탭하세요", "ok": "3♣이 가장 낮은 업카드!", "ng": "3끼리는 클럽이 가장 낮습니다."}, {"t": "보이는 핸드가 가장 좋은 사람이 먼저", "b": "4구부터는 보이는 핸드가 가장 좋은 플레이어가 먼저 액션합니다.", "task": "4구에서 먼저 액션하는 사람은?", "ok": "퀸 페어를 보이고 있는 P2!", "ng": "앞면 카드만 비교하세요."}, {"t": "7장 중 5장", "b": "7구에서 내 7장 중 최고의 5장을 고릅니다.", "task": "최고의 5장을 고르세요", "ok": "4 풀 오브 9!", "ng": "같은 숫자를 찾으세요."}]}, "draw": {"origin": "미국", "players": "2–6", "time": "핸드당 1–2분", "facts": "52장|카드 5장, 보드 없음|교환 1회|픽스드 리밋", "hist": "가장 오래된 포커 형태 중 하나로 1800년대 중반부터 플레이되었습니다. 영화와 만화에 나오는 “카드를 바꾸는” 포커입니다.", "win": "카드 5장, 벳, 0–5장 교환 1회, 다시 벳. 최고의 5장이 이깁니다.", "cult": "몇 장 바꾸는지 모두가 봅니다. 스탠드 팻으로 강해 보이게 하는 것도 게임의 일부입니다.", "p": [{"t": "페어 유지", "b": "원 페어면 페어를 남기고 나머지 3장을 바꿉니다.", "task": "바꿀 카드를 고르고 교환을 누르세요", "ok": "퀸 페어를 남기고 3장 교환!", "ng": "페어가 아닌 3장을 바꾸세요."}, {"t": "포 플러시는 1장 교환", "b": "같은 무늬 4장이면 다섯 번째 카드만 바꿉니다(플러시 완성 약 19%).", "task": "플러시를 노리고 교환하세요", "ok": "K♠만 바꿨습니다!", "ng": "하트 4장은 남기세요."}, {"t": "쇼다운", "b": "두 번째 베팅 라운드 후 핸드를 공개합니다.", "task": "승자를 탭하세요", "ok": "풀하우스 승리!", "ng": "풀하우스 > 플러시 > 스트레이트."}, {"t": "픽스드 리밋", "b": "벳 금액이 정해져 있습니다: 교환 전은 스몰 벳(2), 교환 후는 빅 벳(4), 라운드당 최대 4벳.", "task": "교환 후의 벳은?", "ok": "빅 벳, 4!", "ng": "교환 후에는 빅 벳입니다."}]}},
es: {"ui": {"hole": "Cartas propias", "board": "Mesa", "you": "Tú", "sel": "{n}/5 cartas", "selO": "Propias {h}/2 · Mesa {b}/3", "change": "Cambiar {n}", "stand": "Plantarse", "pot": "Bote", "none": "Nadie ha apostado todavía", "odds": "El bote es 100 y tu rival apuesta 50. Tu equity es de un 20%", "pl": "Pot limit: el bote es 20 y tu rival apuesta 10. ¿Tu subida máxima?", "fl": "Límite fijo 2/4. Tras el cambio, una apuesta es…", "allin": "All-in", "pot2": "Hasta el bote", "fold": "Retirarse", "check": "Pasar", "bet": "Apostar", "call": "Igualar"}, "holdem": {"origin": "Texas, EE. UU.", "players": "2–10", "time": "1–3 min por mano", "facts": "52 cartas|2 propias + 5 comunitarias en la mesa|Ciegas|4 rondas de apuestas", "hist": "Se dice que nació en Robstown (Texas) a principios del siglo XX. Se convirtió en el Main Event de las World Series of Poker (desde 1970) y la victoria del aficionado Chris Moneymaker en 2003 desató un boom mundial.", "win": "Gana el bote (1) teniendo las mejores cinco de tus dos cartas y las cinco de la mesa en el showdown, o (2) haciendo que todos los demás se retiren.", "cult": "“Un minuto para aprenderlo, toda una vida para dominarlo.” En una mano cuenta la suerte; en muchas, la habilidad.", "p": [{"t": "Ranking de jugadas", "b": "Escalera de color > póker > full > color > escalera > trío > doble pareja > pareja > carta alta.", "task": "Toca la jugada más fuerte", "ok": "¡El trío gana a la doble pareja!", "ng": "Inténtalo de nuevo: revisa el orden de las jugadas."}, {"t": "Las mejores cinco de siete", "b": "Usa cinco cualesquiera de las siete cartas: tus dos y las cinco de la mesa. Incluso puedes no usar ninguna de las tuyas.", "task": "Elige las cinco cartas más fuertes", "ok": "¡Color de corazones al as!", "ng": "Hay cinco más fuertes: cuenta los palos."}, {"t": "Botón y ciegas", "b": "A la izquierda del botón de dealer (D) está la ciega pequeña y luego la ciega grande: apuestas obligatorias. Preflop habla primero el jugador a la izquierda de la BB (UTG).", "task": "Toca a quien habla primero preflop", "ok": "A la izquierda de la ciega grande: ¡UTG!", "ng": "Las ciegas hablan las últimas preflop."}, {"t": "Pasar y apostar", "b": "Sin apuesta puedes pasar y ceder el turno gratis. Ante una apuesta te retiras, igualas o subes.", "task": "Una mano débil. ¿Cómo ves la siguiente carta gratis?", "ok": "Pasar: ¡gratis!", "ng": "Nadie apostó, así que puedes seguir gratis."}, {"t": "Probabilidades del bote", "b": "Pagar 50 para ganar 200 (bote 100 + sus 50 + tus 50) requiere 50 ÷ 200 = 25% de equity. Con menos, retirarse gana a largo plazo.", "task": "20% de equity. ¿Igualar o retirarse?", "ok": "20% < 25%: ¡retírate!", "ng": "Necesitas un 25%; un 20% no basta."}, {"t": "Showdown", "b": "Si quedan dos o más jugadores tras la última apuesta, se muestran las manos. Las mejores cinco cartas ganan el bote.", "task": "Toca al ganador", "ok": "K-Q-J-T-9, ¡escalera!", "ng": "Combínalas con la J, la T y el 9 de la mesa."}]}, "plo": {"origin": "EE. UU.", "players": "2–9", "time": "1–3 min por mano", "facts": "52 cartas|4 propias + 5 de mesa|Exactamente 2 propias + 3 de mesa|Pot limit", "hist": "El Omaha apareció en los casinos de Las Vegas en los años 80. Con cuatro cartas propias las grandes jugadas son habituales; es el segundo póker más popular, sobre todo en Europa.", "win": "Se juega como el hold'em, pero tu jugada debe usar exactamente dos cartas propias y exactamente tres de la mesa.", "cult": "Al PLO lo llaman “el juego de acción”: las equities están muy igualadas, así que los botes crecen.", "p": [{"t": "Dos más tres", "b": "Siempre exactamente dos de tus cuatro cartas propias y exactamente tres de las cinco de la mesa.", "task": "Elige las mejores cinco: 2 propias + 3 de mesa", "ok": "¡El color nuts con A♠K♠!", "ng": "Exactamente dos de tu mano y tres de la mesa."}, {"t": "Una carta no es color", "b": "Cuatro corazones en la mesa no son color a menos que tengas dos corazones: la mayor diferencia con el hold'em.", "task": "Toca al jugador que tiene color", "ok": "¡Solo P2, con dos corazones, tiene color!", "ng": "Un solo corazón en la mano no se puede usar."}, {"t": "Pot limit", "b": "La subida máxima es el tamaño del bote tras tu igualada. Bote 20, apuesta 10: igualas 10 (bote 40) y subes 40 más, a 50.", "task": "¿Tu subida máxima?", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "Primero suma tu igualada al bote."}]}, "shortdeck": {"origin": "Reino Unido / Asia", "players": "2–9", "time": "1–3 min por mano", "facts": "36 cartas (sin 2–5)|2 propias + 5 de mesa|Color > full|A-6-7-8-9 es escalera", "hist": "Lo popularizaron profesionales británicos en la década de 2010 y despegó en las partidas de apuestas altas de Macao y Asia. También se llama “6+ hold'em”.", "win": "Como en el hold'em, las mejores cinco de siete, pero el ranking cambia porque cambian las probabilidades.", "cult": "Con menos cartas los proyectos ligan más a menudo y los all-ins son frecuentes. Aquí el trío gana a la escalera.", "p": [{"t": "Una baraja de 36 cartas", "b": "Se eliminan todos los 2, 3, 4 y 5.", "task": "Toca la carta que no está en la baraja", "ok": "¡Los cuatros no están!", "ng": "Del 2 al 5 se eliminan."}, {"t": "El color gana al full", "b": "Con solo nueve cartas por palo, los colores son más raros que los fulls, así que valen más.", "task": "Toca la jugada más fuerte en Short Deck", "ok": "¡En Short Deck gana el color!", "ng": "Aquí el orden está invertido."}, {"t": "A-6-7-8-9", "b": "Sin el 5, el as juega bajo por debajo del 6: A-6-7-8-9 es escalera.", "task": "Toca la escalera", "ok": "¡A-6-7-8-9 es escalera!", "ng": "El as también conecta por debajo del 6."}]}, "stud": {"origin": "EE. UU.", "players": "2–8", "time": "2–4 min por mano", "facts": "52 cartas|Sin mesa: siete cartas cada uno|Cuatro de ellas boca arriba|Ante + bring-in, límite fijo", "hist": "Se juega desde la época de la Guerra de Secesión (años 1860) y fue el póker más popular de Estados Unidos hasta que el hold'em tomó el relevo hacia el año 2000.", "win": "Dos tapadas y una visible, luego tres más visibles y una última tapada. Ganan las mejores cinco de tus siete.", "cult": "Todas las cartas visibles están a la vista: recordar qué cartas han salido decide muchas manos.", "p": [{"t": "El bring-in", "b": "Todos ponen el ante; la carta visible más baja pone el bring-in. Los empates se deciden por el palo: ♣ < ♦ < ♥ < ♠.", "task": "Toca a quien pone el bring-in", "ok": "¡El 3♣ es la carta visible más baja!", "ng": "Entre treses, tréboles es el más bajo."}, {"t": "Habla primero la mejor mano visible", "b": "Desde la 4.ª calle habla primero el jugador con la mejor mano visible.", "task": "¿Quién habla primero en la 4.ª calle?", "ok": "¡P2, que muestra pareja de damas!", "ng": "Compara solo lo que está boca arriba."}, {"t": "Cinco de siete", "b": "En la 7.ª calle elige las mejores cinco de tus siete cartas.", "task": "Elige las mejores cinco", "ok": "¡Full de cuatros y nueves!", "ng": "Busca valores repetidos."}]}, "draw": {"origin": "EE. UU.", "players": "2–6", "time": "1–2 min por mano", "facts": "52 cartas|5 cartas, sin mesa|Un cambio|Límite fijo", "hist": "Una de las formas más antiguas de póker, jugada desde mediados del siglo XIX: el póker de “cambiar cartas” de las películas y los cómics.", "win": "Cinco cartas, una ronda de apuestas, un cambio de 0–5 cartas y otra ronda; ganan las mejores cinco.", "cult": "Todos ven cuántas cartas cambias: plantarse para parecer fuerte forma parte del juego.", "p": [{"t": "Guarda la pareja", "b": "Con una pareja, guárdala y cambia las otras tres.", "task": "Elige las cartas a cambiar y pulsa Cambiar", "ok": "¡Guardaste las damas y cambiaste tres!", "ng": "Cambia las tres que no forman la pareja."}, {"t": "Una con cuatro al color", "b": "Con cuatro del mismo palo cambia solo la quinta carta (alrededor de un 19% de hacer color).", "task": "Busca el color", "ok": "¡Cambiaste solo el K♠!", "ng": "Guarda los cuatro corazones."}, {"t": "Showdown", "b": "Tras la segunda ronda de apuestas se muestran las manos.", "task": "Toca al ganador", "ok": "¡Gana el full!", "ng": "Full > color > escalera."}, {"t": "Límite fijo", "b": "Las apuestas son fijas: la apuesta pequeña (2) antes del cambio, la grande (4) después, con un máximo de cuatro apuestas por ronda.", "task": "¿La apuesta tras el cambio?", "ok": "¡La apuesta grande, 4!", "ng": "Tras el cambio es la apuesta grande."}]}},
fr: {"ui": {"hole": "Cartes privatives", "board": "Tableau", "you": "Vous", "sel": "{n}/5 cartes", "selO": "Privatives {h}/2 · Tableau {b}/3", "change": "Changer {n}", "stand": "Rester servi", "pot": "Pot", "none": "Personne n'a encore misé", "odds": "Le pot est de 100 et votre adversaire mise 50. Votre équité est d'environ 20 %", "pl": "Pot limit : le pot est de 20 et votre adversaire mise 10. Votre relance maximale ?", "fl": "Limite fixe 2/4. Après le tirage, une mise vaut…", "allin": "Tapis", "pot2": "Jusqu'au pot", "fold": "Se coucher", "check": "Checker", "bet": "Miser", "call": "Suivre"}, "holdem": {"origin": "Texas, États-Unis", "players": "2–10", "time": "1–3 min par main", "facts": "52 cartes|2 privatives + 5 cartes communes au tableau|Blindes|4 tours de mise", "hist": "Il serait né à Robstown, au Texas, au début du XXe siècle. Il est devenu le Main Event des World Series of Poker (dès 1970), et la victoire de l'amateur Chris Moneymaker en 2003 a lancé un engouement mondial.", "win": "Remportez le pot (1) en ayant la meilleure main de cinq avec vos deux cartes et les cinq du tableau à l'abattage, ou (2) en faisant coucher tous les autres.", "cult": "« Une minute pour apprendre, une vie pour maîtriser. » Sur une main, la chance compte ; sur beaucoup de mains, le talent.", "p": [{"t": "Classement des mains", "b": "Quinte flush > carré > full > couleur > quinte > brelan > deux paires > paire > carte haute.", "task": "Touchez la main la plus forte", "ok": "Le brelan bat les deux paires !", "ng": "Réessayez — vérifiez l'ordre des mains."}, {"t": "Les cinq meilleures sur sept", "b": "Utilisez n'importe quelles cinq des sept cartes — vos deux et les cinq du tableau. Vous pouvez même n'utiliser aucune des vôtres.", "task": "Choisissez les cinq cartes les plus fortes", "ok": "Une couleur à cœur hauteur As !", "ng": "Il y a cinq cartes plus fortes — comptez les couleurs."}, {"t": "Bouton et blindes", "b": "À gauche du bouton du donneur (D) se trouve la petite blinde, puis la grosse blinde — des mises obligatoires. Préflop, le joueur à gauche de la BB (UTG) parle en premier.", "task": "Touchez le joueur qui parle en premier préflop", "ok": "À gauche de la grosse blinde : UTG !", "ng": "Les blindes parlent en dernier préflop."}, {"t": "Checker et miser", "b": "Sans mise, vous pouvez checker et passer la parole gratuitement. Face à une mise, vous vous couchez, suivez ou relancez.", "task": "Une main faible. Comment voir la carte suivante gratuitement ?", "ok": "Checker — gratuit !", "ng": "Personne n'a misé, vous pouvez continuer gratuitement."}, {"t": "Cote du pot", "b": "Payer 50 pour gagner 200 (pot 100 + ses 50 + vos 50) demande 50 ÷ 200 = 25 % d'équité. Avec moins, se coucher est gagnant à long terme.", "task": "20 % d'équité. Suivre ou se coucher ?", "ok": "20 % < 25 % : couchez-vous !", "ng": "Il faut 25 % ; 20 % ne suffit pas."}, {"t": "Abattage", "b": "S'il reste deux joueurs ou plus après la dernière mise, les mains sont dévoilées. Les cinq meilleures cartes remportent le pot.", "task": "Touchez le gagnant", "ok": "K-Q-J-T-9, une quinte !", "ng": "Combinez-les avec le J, le T et le 9 du tableau."}]}, "plo": {"origin": "États-Unis", "players": "2–9", "time": "1–3 min par main", "facts": "52 cartes|4 privatives + 5 au tableau|Exactement 2 privatives + 3 du tableau|Pot limit", "hist": "L'Omaha est apparu dans les casinos de Las Vegas dans les années 1980. Avec quatre cartes privatives, les grosses mains sont fréquentes ; c'est le deuxième poker le plus populaire, surtout en Europe.", "win": "Il se joue comme le hold'em, mais votre main doit utiliser exactement deux cartes privatives et exactement trois cartes du tableau.", "cult": "On surnomme le PLO « le jeu d'action » : les équités sont serrées, donc les pots grossissent.", "p": [{"t": "Deux plus trois", "b": "Toujours exactement deux de vos quatre cartes privatives et exactement trois des cinq cartes du tableau.", "task": "Choisissez les cinq meilleures : 2 privatives + 3 du tableau", "ok": "La couleur max (nuts) avec A♠K♠ !", "ng": "Exactement deux de votre main, trois du tableau."}, {"t": "Une carte ne fait pas couleur", "b": "Quatre cœurs au tableau ne font pas couleur sauf si vous tenez deux cœurs — la plus grande différence avec le hold'em.", "task": "Touchez le joueur qui a une couleur", "ok": "Seul P2, avec deux cœurs, a une couleur !", "ng": "Un seul cœur en main ne peut pas servir."}, {"t": "Pot limit", "b": "La relance maximale est la taille du pot après votre suivi. Pot 20, mise 10 : suivez 10 (pot 40), relancez de 40 — à 50.", "task": "Votre relance maximale ?", "ok": "10 + (20 + 10 + 10) = 50 !", "ng": "Ajoutez d'abord votre suivi au pot."}]}, "shortdeck": {"origin": "Royaume-Uni / Asie", "players": "2–9", "time": "1–3 min par main", "facts": "36 cartes (sans 2–5)|2 privatives + 5 au tableau|Couleur > full|A-6-7-8-9 est une quinte", "hist": "Popularisé par des pros britanniques dans les années 2010, il a explosé dans les parties à gros enjeux de Macao et d'Asie. Aussi appelé « 6+ hold'em ».", "win": "Comme au hold'em, les cinq meilleures sur sept — mais le classement change car les probabilités changent.", "cult": "Avec moins de cartes, les tirages rentrent plus souvent et les tapis sont fréquents. Ici, le brelan bat la quinte.", "p": [{"t": "Un jeu de 36 cartes", "b": "Tous les 2, 3, 4 et 5 sont retirés.", "task": "Touchez la carte absente du jeu", "ok": "Les 4 sont retirés !", "ng": "Les cartes de 2 à 5 sont retirées."}, {"t": "La couleur bat le full", "b": "Avec seulement neuf cartes par couleur, les couleurs sont plus rares que les fulls — elles valent donc plus.", "task": "Touchez la main la plus forte en Short Deck", "ok": "En Short Deck, la couleur gagne !", "ng": "Ici, l'ordre est inversé."}, {"t": "A-6-7-8-9", "b": "Sans le 5, l'As joue bas sous le 6 : A-6-7-8-9 est une quinte.", "task": "Touchez la quinte", "ok": "A-6-7-8-9 est une quinte !", "ng": "L'As se connecte aussi sous le 6."}]}, "stud": {"origin": "États-Unis", "players": "2–8", "time": "2–4 min par main", "facts": "52 cartes|Pas de tableau : sept cartes chacun|Dont quatre visibles|Ante + bring-in, limite fixe", "hist": "Joué depuis la guerre de Sécession (années 1860), il fut le poker le plus populaire des États-Unis jusqu'à ce que le hold'em prenne le relais vers 2000.", "win": "Deux cachées et une visible, puis trois autres visibles et une dernière cachée. Les cinq meilleures de vos sept cartes gagnent.", "cult": "Toutes les cartes visibles se voient — se souvenir des cartes sorties décide de nombreuses mains.", "p": [{"t": "Le bring-in", "b": "Tout le monde paie l'ante ; la plus basse carte visible paie le bring-in. Les égalités se départagent à la couleur : ♣ < ♦ < ♥ < ♠.", "task": "Touchez le joueur qui paie le bring-in", "ok": "Le 3♣ est la plus basse carte visible !", "ng": "Entre les 3, le trèfle est le plus bas."}, {"t": "La meilleure main visible parle en premier", "b": "À partir de la 4e street, le joueur montrant la meilleure main parle en premier.", "task": "Qui parle en premier en 4e street ?", "ok": "P2, qui montre une paire de dames !", "ng": "Ne comparez que ce qui est visible."}, {"t": "Cinq sur sept", "b": "En 7e street, choisissez les cinq meilleures de vos sept cartes.", "task": "Choisissez les cinq meilleures", "ok": "Full aux 4 par les 9 !", "ng": "Cherchez les rangs identiques."}]}, "draw": {"origin": "États-Unis", "players": "2–6", "time": "1–2 min par main", "facts": "52 cartes|5 cartes, pas de tableau|Un seul tirage|Limite fixe", "hist": "L'une des plus anciennes formes de poker, jouée depuis le milieu du XIXe siècle — le poker « où l'on change ses cartes » des films et des BD.", "win": "Cinq cartes, un tour de mise, un tirage de 0 à 5 cartes, un autre tour de mise ; les cinq meilleures gagnent.", "cult": "Tout le monde voit combien vous en tirez — rester servi pour paraître fort fait partie du jeu.", "p": [{"t": "Gardez la paire", "b": "Avec une paire, gardez-la et changez les trois autres.", "task": "Choisissez les cartes à changer, puis Changer", "ok": "Dames gardées, trois cartes tirées !", "ng": "Changez les trois qui ne font pas la paire."}, {"t": "Une carte à quatre à la couleur", "b": "Avec quatre cartes d'une couleur, changez seulement la cinquième (environ 19 % de faire la couleur).", "task": "Tirez à la couleur", "ok": "Seul le K♠ a été changé !", "ng": "Gardez les quatre cœurs."}, {"t": "Abattage", "b": "Après le second tour de mise, les mains sont dévoilées.", "task": "Touchez le gagnant", "ok": "Le full gagne !", "ng": "Full > couleur > quinte."}, {"t": "Limite fixe", "b": "Les mises sont fixes : la petite mise (2) avant le tirage, la grosse mise (4) après, au plus quatre mises par tour.", "task": "La mise après le tirage ?", "ok": "La grosse mise, 4 !", "ng": "Après le tirage, c'est la grosse mise."}]}},
pt: {"ui": {"hole": "Cartas da mão", "board": "Mesa", "you": "Você", "sel": "{n}/5 cartas", "selO": "Mão {h}/2 · Mesa {b}/3", "change": "Trocar {n}", "stand": "Não trocar", "pot": "Pote", "none": "Ninguém apostou ainda", "odds": "O pote é 100 e o adversário aposta 50. Sua equity é de cerca de 20%", "pl": "Pot limit: o pote é 20 e o adversário aposta 10. Seu aumento máximo?", "fl": "Limite fixo 2/4. Depois da troca, uma aposta é…", "allin": "All-in", "pot2": "Até o pote", "fold": "Desistir", "check": "Mesa", "bet": "Apostar", "call": "Pagar"}, "holdem": {"origin": "Texas, EUA", "players": "2–10", "time": "1–3 min por mão", "facts": "52 cartas|2 na mão + 5 comunitárias|Blinds|4 rodadas de apostas", "hist": "Diz-se que nasceu em Robstown, Texas, no início dos anos 1900. Tornou-se o Main Event da World Series of Poker (desde 1970), e a vitória do amador Chris Moneymaker em 2003 iniciou um boom mundial.", "win": "Ganhe o pote (1) tendo as melhores cinco entre suas duas cartas e as cinco da mesa no showdown, ou (2) fazendo todos os outros desistirem.", "cult": "“Um minuto para aprender, uma vida para dominar.” A sorte conta numa mão, a habilidade em muitas.", "p": [{"t": "Ranking de mãos", "b": "Straight flush > quadra > full house > flush > sequência > trinca > dois pares > um par > carta alta.", "task": "Toque na mão mais forte", "ok": "Trinca ganha de dois pares!", "ng": "Tente de novo — confira a ordem das mãos."}, {"t": "Melhores cinco de sete", "b": "Use quaisquer cinco das sete cartas — as suas duas e as cinco da mesa. Pode até não usar nenhuma das suas.", "task": "Escolha as cinco cartas mais fortes", "ok": "Um flush de copas com ás!", "ng": "Há cinco mais fortes — conte os naipes."}, {"t": "Botão e blinds", "b": "À esquerda do botão do dealer (D) fica o small blind, depois o big blind — apostas obrigatórias. No pré-flop o jogador à esquerda do BB (UTG) age primeiro.", "task": "Toque em quem age primeiro no pré-flop", "ok": "À esquerda do big blind: UTG!", "ng": "Os blinds agem por último no pré-flop."}, {"t": "Mesa e apostar", "b": "Sem aposta você pode dar mesa e passar a vez de graça. Diante de uma aposta, você desiste, paga ou aumenta.", "task": "Uma mão fraca. Como ver a próxima carta de graça?", "ok": "Mesa — de graça!", "ng": "Ninguém apostou, então você segue de graça."}, {"t": "Pot odds", "b": "Pagar 50 para ganhar 200 (pote 100 + os 50 dele + os seus 50) exige 50 ÷ 200 = 25% de equity. Com menos, desistir ganha no longo prazo.", "task": "20% de equity. Pagar ou desistir?", "ok": "20% < 25%: desista!", "ng": "Você precisa de 25%; 20% não basta."}, {"t": "Showdown", "b": "Se dois ou mais jogadores restarem após a última aposta, as mãos são mostradas. As melhores cinco cartas ganham o pote.", "task": "Toque no vencedor", "ok": "K-Q-J-T-9, uma sequência!", "ng": "Combine-as com o J, o T e o 9 da mesa."}]}, "plo": {"origin": "EUA", "players": "2–9", "time": "1–3 min por mão", "facts": "52 cartas|4 na mão + 5 da mesa|Exatamente 2 da mão + 3 da mesa|Pot limit", "hist": "O Omaha surgiu nos cassinos de Las Vegas nos anos 1980. Com quatro cartas na mão, mãos grandes são comuns; é o segundo pôquer mais popular, sobretudo na Europa.", "win": "Joga-se como o hold'em, mas sua mão deve usar exatamente duas cartas da mão e exatamente três da mesa.", "cult": "O PLO é chamado de “o jogo da ação”: as equities são próximas, então os potes ficam grandes.", "p": [{"t": "Duas mais três", "b": "Sempre exatamente duas das suas quatro cartas e exatamente três das cinco cartas da mesa.", "task": "Escolha as melhores cinco: 2 da mão + 3 da mesa", "ok": "O nut flush com A♠K♠!", "ng": "Exatamente duas da mão, três da mesa."}, {"t": "Uma carta não faz flush", "b": "Quatro copas na mesa não são flush a menos que você tenha duas copas — a maior diferença em relação ao hold'em.", "task": "Toque no jogador que tem flush", "ok": "Só o P2, com duas copas, tem flush!", "ng": "Uma copas na mão não pode ser usada."}, {"t": "Pot limit", "b": "O aumento máximo é o tamanho do pote após o seu call. Pote 20, aposta 10: pague 10 (pote 40) e aumente mais 40 — para 50.", "task": "Seu aumento máximo?", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "Primeiro some o seu call ao pote."}]}, "shortdeck": {"origin": "Reino Unido / Ásia", "players": "2–9", "time": "1–3 min por mão", "facts": "36 cartas (sem 2–5)|2 na mão + 5 da mesa|Flush > full house|A-6-7-8-9 é sequência", "hist": "Profissionais britânicos o popularizaram nos anos 2010 e ele decolou nos jogos de apostas altas em Macau e na Ásia. Também chamado de “6+ hold'em”.", "win": "Como no hold'em, as melhores cinco de sete — mas o ranking muda porque as chances mudam.", "cult": "Com menos cartas, os projetos acertam mais e all-ins são comuns. Aqui trinca ganha de sequência.", "p": [{"t": "Um baralho de 36 cartas", "b": "Todos os 2, 3, 4 e 5 são removidos.", "task": "Toque na carta que não está no baralho", "ok": "Os quatros estão fora!", "ng": "Do 2 ao 5 são removidos."}, {"t": "Flush ganha de full house", "b": "Com só nove cartas por naipe, flushes são mais raros que full houses — por isso valem mais.", "task": "Toque na mão mais forte no Short Deck", "ok": "O flush ganha no Short Deck!", "ng": "Aqui a ordem é invertida."}, {"t": "A-6-7-8-9", "b": "Sem o 5, o ás vale como carta baixa abaixo do 6: A-6-7-8-9 é sequência.", "task": "Toque na sequência", "ok": "A-6-7-8-9 é sequência!", "ng": "O ás também se liga abaixo do 6."}]}, "stud": {"origin": "EUA", "players": "2–8", "time": "2–4 min por mão", "facts": "52 cartas|Sem mesa: sete cartas cada|Quatro delas abertas|Ante + bring-in, limite fixo", "hist": "Jogado desde a época da Guerra Civil (anos 1860), foi o pôquer mais popular dos EUA até o hold'em assumir por volta de 2000.", "win": "Duas fechadas e uma aberta, depois mais três abertas e uma última fechada. As melhores cinco das suas sete ganham.", "cult": "Todas as cartas abertas são visíveis — lembrar quais cartas já saíram decide muitas mãos.", "p": [{"t": "O bring-in", "b": "Todos pagam o ante; a menor carta aberta paga o bring-in. Empates são decididos pelo naipe: ♣ < ♦ < ♥ < ♠.", "task": "Toque em quem paga o bring-in", "ok": "O 3♣ é a menor carta aberta!", "ng": "Entre os três, paus é o menor."}, {"t": "A melhor mão aberta age primeiro", "b": "A partir da 4ª street, o jogador com a melhor mão aberta age primeiro.", "task": "Quem age primeiro na 4ª street?", "ok": "P2, mostrando um par de damas!", "ng": "Compare só o que está aberto."}, {"t": "Cinco de sete", "b": "Na 7ª street escolha as melhores cinco das suas sete cartas.", "task": "Escolha as melhores cinco", "ok": "Full house de quatros com noves!", "ng": "Procure valores iguais."}]}, "draw": {"origin": "EUA", "players": "2–6", "time": "1–2 min por mão", "facts": "52 cartas|5 cartas, sem mesa|Uma troca|Limite fixo", "hist": "Uma das formas mais antigas de pôquer, jogada desde meados dos anos 1800 — o pôquer de “trocar as cartas” dos filmes e quadrinhos.", "win": "Cinco cartas, uma aposta, uma troca de 0–5 cartas, outra aposta; as melhores cinco ganham.", "cult": "Todos veem quantas você troca — não trocar para parecer forte faz parte do jogo.", "p": [{"t": "Mantenha o par", "b": "Com um par, mantenha o par e troque as outras três.", "task": "Escolha as cartas para trocar e toque em Trocar", "ok": "Manteve as damas e trocou três!", "ng": "Troque as três que não fazem parte do par."}, {"t": "Uma no projeto de flush", "b": "Com quatro do mesmo naipe, troque só a quinta carta (cerca de 19% de fazer o flush).", "task": "Troque para buscar o flush", "ok": "Trocou só o K♠!", "ng": "Mantenha as quatro copas."}, {"t": "Showdown", "b": "Após a segunda rodada de apostas, as mãos são mostradas.", "task": "Toque no vencedor", "ok": "O full house ganha!", "ng": "Full house > flush > sequência."}, {"t": "Limite fixo", "b": "As apostas são fixas: a aposta pequena (2) antes da troca, a grande (4) depois, no máximo quatro apostas por rodada.", "task": "A aposta depois da troca?", "ok": "A aposta grande, 4!", "ng": "Depois da troca é a aposta grande."}]}},
de: {"ui": {"hole": "Hole Cards", "board": "Board", "you": "Du", "sel": "{n}/5 Karten", "selO": "Hand {h}/2 · Board {b}/3", "change": "{n} tauschen", "stand": "Nicht tauschen", "pot": "Pot", "none": "Noch hat niemand gesetzt", "odds": "Der Pot ist 100 und dein Gegner setzt 50. Deine Equity liegt bei etwa 20 %", "pl": "Pot Limit: Der Pot ist 20 und dein Gegner setzt 10. Deine maximale Erhöhung?", "fl": "Fixed Limit 2/4. Nach dem Tausch ist ein Einsatz…", "allin": "All-in", "pot2": "Bis zum Pot", "fold": "Folden", "check": "Checken", "bet": "Setzen", "call": "Callen"}, "holdem": {"origin": "Texas, USA", "players": "2–10", "time": "1–3 Min. pro Hand", "facts": "52 Karten|2 Hole Cards + 5 Gemeinschaftskarten|Blinds|4 Setzrunden", "hist": "Soll Anfang der 1900er in Robstown, Texas, entstanden sein. Es wurde das Main Event der World Series of Poker (ab 1970), und der Sieg des Amateurs Chris Moneymaker 2003 löste einen weltweiten Boom aus.", "win": "Gewinne den Pot, indem du (1) beim Showdown die besten fünf aus deinen zwei Karten und den fünf auf dem Board hast oder (2) alle anderen zum Folden bringst.", "cult": "„In einer Minute gelernt, ein Leben lang gemeistert.“ In einer Hand zählt Glück, über viele Hände Können.", "p": [{"t": "Handrangfolge", "b": "Straight Flush > Vierling > Full House > Flush > Straße > Drilling > zwei Paare > ein Paar > höchste Karte.", "task": "Tippe die stärkere Hand an", "ok": "Drilling schlägt zwei Paare!", "ng": "Nochmal — prüfe die Reihenfolge der Hände."}, {"t": "Beste fünf aus sieben", "b": "Nutze beliebige fünf der sieben Karten — deine zwei und die fünf des Boards. Du darfst sogar keine deiner Karten nutzen.", "task": "Wähle die stärksten fünf Karten", "ok": "Ein Herz-Flush mit Ass!", "ng": "Es gibt stärkere fünf — zähl die Farben."}, {"t": "Button und Blinds", "b": "Links vom Dealer-Button (D) sitzt der Small Blind, dann der Big Blind — Pflichteinsätze. Preflop handelt der Spieler links vom BB (UTG) zuerst.", "task": "Tippe an, wer preflop zuerst handelt", "ok": "Links vom Big Blind: UTG!", "ng": "Die Blinds handeln preflop zuletzt."}, {"t": "Checken und setzen", "b": "Ohne Einsatz kannst du checken und kostenlos weitergeben. Bei einem Einsatz foldest du, callst oder erhöhst.", "task": "Eine schwache Hand. Wie siehst du die nächste Karte gratis?", "ok": "Checken — gratis!", "ng": "Niemand hat gesetzt, also geht es gratis weiter."}, {"t": "Pot Odds", "b": "50 zahlen, um 200 zu gewinnen (Pot 100 + seine 50 + deine 50), braucht 50 ÷ 200 = 25 % Equity. Mit weniger gewinnt Folden auf lange Sicht.", "task": "20 % Equity. Callen oder folden?", "ok": "20 % < 25 %: folden!", "ng": "Du brauchst 25 %; 20 % reichen nicht."}, {"t": "Showdown", "b": "Sind nach dem letzten Einsatz noch zwei oder mehr Spieler übrig, werden die Hände gezeigt. Die besten fünf Karten gewinnen den Pot.", "task": "Tippe den Gewinner an", "ok": "K-Q-J-T-9, eine Straße!", "ng": "Kombiniere sie mit J, T und 9 auf dem Board."}]}, "plo": {"origin": "USA", "players": "2–9", "time": "1–3 Min. pro Hand", "facts": "52 Karten|4 Hole Cards + 5 Board-Karten|Genau 2 Hole + 3 Board|Pot Limit", "hist": "Omaha tauchte in den 1980ern in den Casinos von Las Vegas auf. Mit vier Hole Cards sind große Hände häufig; es ist die zweitbeliebteste Pokervariante, besonders in Europa.", "win": "Gespielt wie Hold'em, aber deine Hand muss genau zwei Hole Cards und genau drei Board-Karten nutzen.", "cult": "PLO gilt als „das Action-Spiel“: Die Equities liegen eng beieinander, daher werden die Pots groß.", "p": [{"t": "Zwei plus drei", "b": "Immer genau zwei deiner vier Hole Cards und genau drei der fünf Board-Karten.", "task": "Wähle die besten fünf: 2 Hole + 3 Board", "ok": "Der Nut Flush mit A♠K♠!", "ng": "Genau zwei von der Hand, drei vom Board."}, {"t": "Eine Karte ist kein Flush", "b": "Vier Herz auf dem Board sind kein Flush, wenn du nicht zwei Herz hältst — der größte Unterschied zum Hold'em.", "task": "Tippe den Spieler mit Flush an", "ok": "Nur P2 mit zwei Herz hat einen Flush!", "ng": "Ein Herz auf der Hand kann nicht genutzt werden."}, {"t": "Pot Limit", "b": "Die maximale Erhöhung ist die Pot-Größe nach deinem Call. Pot 20, Einsatz 10: 10 callen (Pot 40), 40 mehr erhöhen — auf 50.", "task": "Deine maximale Erhöhung?", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "Rechne zuerst deinen Call zum Pot."}]}, "shortdeck": {"origin": "Großbritannien / Asien", "players": "2–9", "time": "1–3 Min. pro Hand", "facts": "36 Karten (ohne 2–5)|2 Hole Cards + 5 Board-Karten|Flush > Full House|A-6-7-8-9 ist eine Straße", "hist": "Britische Profis machten es in den 2010ern populär, und in den High-Stakes-Spielen in Macau und Asien hob es ab. Auch „6+ Hold'em“ genannt.", "win": "Wie Hold'em die besten fünf aus sieben — aber die Rangfolge ändert sich, weil sich die Chancen ändern.", "cult": "Mit weniger Karten treffen Draws öfter und All-ins sind häufig. Hier schlägt ein Drilling eine Straße.", "p": [{"t": "Ein Deck mit 36 Karten", "b": "Alle 2er, 3er, 4er und 5er werden entfernt.", "task": "Tippe die Karte an, die nicht im Deck ist", "ok": "Die Vieren sind raus!", "ng": "2 bis 5 werden entfernt."}, {"t": "Flush schlägt Full House", "b": "Mit nur neun Karten pro Farbe sind Flushes seltener als Full Houses — deshalb stehen sie höher.", "task": "Tippe die im Short Deck stärkere Hand an", "ok": "Im Short Deck gewinnt der Flush!", "ng": "Hier ist die Reihenfolge vertauscht."}, {"t": "A-6-7-8-9", "b": "Ohne die 5 zählt das Ass unter der 6: A-6-7-8-9 ist eine Straße.", "task": "Tippe die Straße an", "ok": "A-6-7-8-9 ist eine Straße!", "ng": "Das Ass schließt auch unter der 6 an."}]}, "stud": {"origin": "USA", "players": "2–8", "time": "2–4 Min. pro Hand", "facts": "52 Karten|Kein Board: sieben Karten je Spieler|Vier davon offen|Ante + Bring-in, Fixed Limit", "hist": "Seit der Zeit des Bürgerkriegs (1860er) gespielt, war es Amerikas beliebteste Pokervariante, bis Hold'em um 2000 übernahm.", "win": "Zwei verdeckt und eine offen, dann drei weitere offen und eine letzte verdeckt. Die besten fünf deiner sieben gewinnen.", "cult": "Jede offene Karte ist sichtbar — wer sich merkt, welche Karten weg sind, entscheidet viele Hände.", "p": [{"t": "Das Bring-in", "b": "Alle zahlen die Ante; die niedrigste offene Karte zahlt das Bring-in. Gleichstände entscheidet die Farbe: ♣ < ♦ < ♥ < ♠.", "task": "Tippe an, wer das Bring-in zahlt", "ok": "Die 3♣ ist die niedrigste offene Karte!", "ng": "Unter den Dreien ist Kreuz am niedrigsten."}, {"t": "Beste offene Hand zuerst", "b": "Ab der 4th Street handelt der Spieler mit der besten offenen Hand zuerst.", "task": "Wer handelt auf der 4th Street zuerst?", "ok": "P2 mit einem offenen Damenpaar!", "ng": "Vergleiche nur, was offen liegt."}, {"t": "Fünf aus sieben", "b": "Auf der 7th Street wählst du die besten fünf deiner sieben Karten.", "task": "Wähle die besten fünf", "ok": "Vieren full mit Neunen!", "ng": "Suche gleiche Ränge."}]}, "draw": {"origin": "USA", "players": "2–6", "time": "1–2 Min. pro Hand", "facts": "52 Karten|5 Karten, kein Board|Ein Tausch|Fixed Limit", "hist": "Eine der ältesten Pokerformen, seit Mitte des 19. Jahrhunderts gespielt — das „Karten tauschen“-Poker aus Filmen und Comics.", "win": "Fünf Karten, eine Setzrunde, ein Tausch von 0–5 Karten, eine weitere Setzrunde; die besten fünf gewinnen.", "cult": "Alle sehen, wie viele du tauschst — nicht zu tauschen, um stark zu wirken, gehört dazu.", "p": [{"t": "Das Paar behalten", "b": "Mit einem Paar behältst du das Paar und tauschst die anderen drei.", "task": "Wähle die Karten zum Tauschen, dann Tauschen", "ok": "Damen behalten und drei getauscht!", "ng": "Tausche die drei, die nicht zum Paar gehören."}, {"t": "Eine zum Vier-Flush", "b": "Mit vier einer Farbe tauschst du nur die fünfte Karte (etwa 19 %, den Flush zu machen).", "task": "Auf den Flush ziehen", "ok": "Nur den K♠ getauscht!", "ng": "Behalte die vier Herz."}, {"t": "Showdown", "b": "Nach der zweiten Setzrunde werden die Hände gezeigt.", "task": "Tippe den Gewinner an", "ok": "Das Full House gewinnt!", "ng": "Full House > Flush > Straße."}, {"t": "Fixed Limit", "b": "Die Einsätze sind fest: der kleine Einsatz (2) vor dem Tausch, der große (4) danach, höchstens vier Einsätze pro Runde.", "task": "Der Einsatz nach dem Tausch?", "ok": "Der große Einsatz, 4!", "ng": "Nach dem Tausch gilt der große Einsatz."}]}},
hi: {"ui": {"hole": "होल कार्ड", "board": "बोर्ड", "you": "आप", "sel": "{n}/5 कार्ड", "selO": "होल {h}/2 · बोर्ड {b}/3", "change": "{n} बदलें", "stand": "स्टैंड पैट", "pot": "पॉट", "none": "अभी तक किसी ने बेट नहीं किया", "odds": "पॉट 100 है और विरोधी 50 बेट करता है। आपकी इक्विटी लगभग 20% है", "pl": "पॉट लिमिट: पॉट 20 है और विरोधी 10 बेट करता है। आपका अधिकतम रेज़?", "fl": "फ़िक्स्ड लिमिट 2/4। ड्रॉ के बाद एक बेट है…", "allin": "ऑल-इन", "pot2": "पॉट तक", "fold": "फोल्ड", "check": "चेक", "bet": "बेट", "call": "कॉल"}, "holdem": {"origin": "टेक्सास, अमेरिका", "players": "2–10", "time": "प्रति हैंड 1–3 मिनट", "facts": "52 कार्ड|2 होल + 5 साझा बोर्ड कार्ड|ब्लाइंड|4 बेटिंग राउंड", "hist": "माना जाता है कि इसका जन्म 1900 के दशक की शुरुआत में रॉबस्टाउन, टेक्सास में हुआ। यह वर्ल्ड सीरीज़ ऑफ़ पोकर का मेन इवेंट बना (1970 से), और 2003 में शौकिया खिलाड़ी क्रिस मनीमेकर की जीत से दुनिया भर में इसकी लहर शुरू हुई।", "win": "पॉट जीतें: (1) शोडाउन पर अपने दो और बोर्ड के पाँच कार्ड से सबसे अच्छे पाँच रखकर, या (2) बाकी सबको फोल्ड करवाकर।", "cult": "“सीखने में एक मिनट, महारत में पूरी ज़िंदगी।” एक हैंड में किस्मत, कई हैंड में कौशल मायने रखता है।", "p": [{"t": "हैंड रैंकिंग", "b": "स्ट्रेट फ्लश > फोर ऑफ़ अ काइंड > फुल हाउस > फ्लश > स्ट्रेट > थ्री ऑफ़ अ काइंड > टू पेयर > वन पेयर > हाई कार्ड।", "task": "मज़बूत हैंड पर टैप करें", "ok": "थ्री ऑफ़ अ काइंड टू पेयर को हराता है!", "ng": "फिर कोशिश करें — हैंड का क्रम देखें।"}, {"t": "सात में से सबसे अच्छे पाँच", "b": "सात कार्ड में से कोई भी पाँच इस्तेमाल करें — आपके दो और बोर्ड के पाँच। अपना एक भी न लें तो भी चलेगा।", "task": "सबसे मज़बूत पाँच कार्ड चुनें", "ok": "इक्का-हाई हार्ट फ्लश!", "ng": "इससे मज़बूत पाँच हैं — सूट गिनें।"}, {"t": "बटन और ब्लाइंड", "b": "डीलर बटन (D) के बाईं ओर स्मॉल ब्लाइंड, फिर बिग ब्लाइंड — अनिवार्य बेट। प्रीफ्लॉप में BB के बाईं ओर वाला (UTG) पहले बोलता है।", "task": "प्रीफ्लॉप में पहले बोलने वाले पर टैप करें", "ok": "बिग ब्लाइंड के बाईं ओर: UTG!", "ng": "प्रीफ्लॉप में ब्लाइंड आखिर में बोलते हैं।"}, {"t": "चेक और बेट", "b": "बेट न हो तो आप चेक करके मुफ़्त में बारी आगे बढ़ा सकते हैं। बेट के सामने आप फोल्ड, कॉल या रेज़ करते हैं।", "task": "कमज़ोर हैंड। अगला कार्ड मुफ़्त में कैसे देखें?", "ok": "चेक — मुफ़्त!", "ng": "किसी ने बेट नहीं किया, तो आप मुफ़्त में आगे बढ़ सकते हैं।"}, {"t": "पॉट ऑड्स", "b": "200 (पॉट 100 + उनके 50 + आपके 50) जीतने के लिए 50 देने पर 50 ÷ 200 = 25% इक्विटी चाहिए। इससे कम हो तो लंबे समय में फोल्ड फ़ायदेमंद है।", "task": "20% इक्विटी। कॉल या फोल्ड?", "ok": "20% < 25%: फोल्ड!", "ng": "25% चाहिए; 20% काफ़ी नहीं।"}, {"t": "शोडाउन", "b": "आखिरी बेट के बाद दो या ज़्यादा खिलाड़ी बचे हों तो हैंड दिखाए जाते हैं। सबसे अच्छे पाँच कार्ड पॉट जीतते हैं।", "task": "विजेता पर टैप करें", "ok": "K-Q-J-T-9, स्ट्रेट!", "ng": "बोर्ड के J, T और 9 के साथ मिलाएँ।"}]}, "plo": {"origin": "अमेरिका", "players": "2–9", "time": "प्रति हैंड 1–3 मिनट", "facts": "52 कार्ड|4 होल + 5 बोर्ड कार्ड|ठीक 2 होल + 3 बोर्ड|पॉट लिमिट", "hist": "ओमाहा 1980 के दशक में लास वेगास के कैसीनो में आया। चार होल कार्ड से बड़े हैंड आम हैं; यह दूसरा सबसे लोकप्रिय पोकर है, खासकर यूरोप में।", "win": "होल्डेम की तरह खेला जाता है, पर आपके हैंड में ठीक दो होल कार्ड और ठीक तीन बोर्ड कार्ड होने चाहिए।", "cult": "PLO को “एक्शन गेम” कहते हैं: इक्विटी करीब रहती है, इसलिए पॉट बड़े होते हैं।", "p": [{"t": "दो और तीन", "b": "हमेशा अपने चार होल कार्ड में से ठीक दो और बोर्ड के पाँच में से ठीक तीन।", "task": "सबसे अच्छे पाँच चुनें: 2 होल + 3 बोर्ड", "ok": "A♠K♠ के साथ नट फ्लश!", "ng": "हाथ से ठीक दो, बोर्ड से तीन।"}, {"t": "एक कार्ड से फ्लश नहीं", "b": "बोर्ड पर चार हार्ट तब तक फ्लश नहीं जब तक आपके पास दो हार्ट न हों — होल्डेम से सबसे बड़ा अंतर।", "task": "जिस खिलाड़ी के पास फ्लश है उस पर टैप करें", "ok": "सिर्फ़ P2, दो हार्ट के साथ, के पास फ्लश है!", "ng": "हाथ का एक हार्ट इस्तेमाल नहीं हो सकता।"}, {"t": "पॉट लिमिट", "b": "अधिकतम रेज़ आपके कॉल के बाद के पॉट जितना है। पॉट 20, बेट 10: 10 कॉल (पॉट 40), 40 और रेज़ — 50 तक।", "task": "आपका अधिकतम रेज़?", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "पहले अपना कॉल पॉट में जोड़ें।"}]}, "shortdeck": {"origin": "ब्रिटेन / एशिया", "players": "2–9", "time": "प्रति हैंड 1–3 मिनट", "facts": "36 कार्ड (2–5 नहीं)|2 होल + 5 बोर्ड कार्ड|फ्लश > फुल हाउस|A-6-7-8-9 स्ट्रेट है", "hist": "2010 के दशक में ब्रिटिश प्रो खिलाड़ियों ने इसे लोकप्रिय बनाया और यह मकाऊ व एशिया के हाई-स्टेक गेम्स में छा गया। इसे “6+ होल्डेम” भी कहते हैं।", "win": "होल्डेम की तरह, सात में से सबसे अच्छे पाँच — पर संभावनाएँ बदलने से रैंकिंग बदल जाती है।", "cult": "कम कार्ड होने से ड्रॉ ज़्यादा लगते हैं और ऑल-इन आम हैं। यहाँ थ्री ऑफ़ अ काइंड स्ट्रेट को हराता है।", "p": [{"t": "36 कार्ड की डेक", "b": "सभी 2, 3, 4 और 5 हटा दिए जाते हैं।", "task": "जो कार्ड डेक में नहीं है उस पर टैप करें", "ok": "चौके बाहर हैं!", "ng": "2 से 5 हटाए जाते हैं।"}, {"t": "फ्लश फुल हाउस को हराता है", "b": "एक सूट के सिर्फ़ नौ कार्ड होने से फ्लश फुल हाउस से दुर्लभ है — इसलिए ऊपर रैंक करता है।", "task": "शॉर्ट डेक में मज़बूत हैंड पर टैप करें", "ok": "शॉर्ट डेक में फ्लश जीतता है!", "ng": "यहाँ क्रम उल्टा है।"}, {"t": "A-6-7-8-9", "b": "5 न होने से इक्का 6 के नीचे छोटा बनकर खेलता है: A-6-7-8-9 स्ट्रेट है।", "task": "स्ट्रेट पर टैप करें", "ok": "A-6-7-8-9 स्ट्रेट है!", "ng": "इक्का 6 के नीचे भी जुड़ता है।"}]}, "stud": {"origin": "अमेरिका", "players": "2–8", "time": "प्रति हैंड 2–4 मिनट", "facts": "52 कार्ड|कोई बोर्ड नहीं: हर किसी के सात कार्ड|उनमें से चार खुले|एंटी + ब्रिंग-इन, फ़िक्स्ड लिमिट", "hist": "गृहयुद्ध के दौर (1860 का दशक) से खेला जाता है; 2000 के आसपास होल्डेम के आगे निकलने तक यह अमेरिका का सबसे लोकप्रिय पोकर था।", "win": "दो बंद और एक खुला, फिर तीन और खुले और आखिरी एक बंद। आपके सात में से सबसे अच्छे पाँच जीतते हैं।", "cult": "हर खुला कार्ड दिखता है — याद रखना कि कौन से कार्ड जा चुके हैं, कई हैंड तय करता है।", "p": [{"t": "ब्रिंग-इन", "b": "सभी एंटी देते हैं; सबसे छोटा खुला कार्ड ब्रिंग-इन देता है। बराबरी सूट से तय होती है: ♣ < ♦ < ♥ < ♠।", "task": "ब्रिंग-इन देने वाले पर टैप करें", "ok": "3♣ सबसे छोटा खुला कार्ड है!", "ng": "तिक्कों में क्लब सबसे छोटा है।"}, {"t": "सबसे अच्छा खुला हैंड पहले बोलता है", "b": "फोर्थ स्ट्रीट से सबसे अच्छा खुला हैंड दिखाने वाला खिलाड़ी पहले बोलता है।", "task": "फोर्थ स्ट्रीट पर पहले कौन बोलता है?", "ok": "P2, जिसके पास क्वीन की पेयर खुली है!", "ng": "सिर्फ़ खुले कार्ड की तुलना करें।"}, {"t": "सात में से पाँच", "b": "सेवंथ स्ट्रीट पर अपने सात कार्ड में से सबसे अच्छे पाँच चुनें।", "task": "सबसे अच्छे पाँच चुनें", "ok": "चौकों पर नहले का फुल हाउस!", "ng": "एक जैसे रैंक खोजें।"}]}, "draw": {"origin": "अमेरिका", "players": "2–6", "time": "प्रति हैंड 1–2 मिनट", "facts": "52 कार्ड|5 कार्ड, कोई बोर्ड नहीं|एक ड्रॉ|फ़िक्स्ड लिमिट", "hist": "पोकर के सबसे पुराने रूपों में से एक, 1800 के दशक के मध्य से खेला जाता है — फ़िल्मों और कॉमिक्स का “कार्ड बदलने वाला” पोकर।", "win": "पाँच कार्ड, एक बेट, 0–5 कार्ड का एक ड्रॉ, फिर एक बेट; सबसे अच्छे पाँच जीतते हैं।", "cult": "सब देखते हैं कि आप कितने बदलते हैं — मज़बूत दिखने के लिए स्टैंड पैट करना खेल का हिस्सा है।", "p": [{"t": "पेयर रखें", "b": "एक पेयर हो तो पेयर रखें और बाकी तीन बदलें।", "task": "बदलने वाले कार्ड चुनें, फिर बदलें दबाएँ", "ok": "क्वीन रखीं और तीन बदले!", "ng": "पेयर के अलावा तीनों बदलें।"}, {"t": "फोर-फ्लश पर एक", "b": "एक सूट के चार हों तो सिर्फ़ पाँचवाँ कार्ड बदलें (फ्लश बनने की लगभग 19% संभावना)।", "task": "फ्लश के लिए ड्रॉ करें", "ok": "सिर्फ़ K♠ बदला!", "ng": "चारों हार्ट रखें।"}, {"t": "शोडाउन", "b": "दूसरे बेटिंग राउंड के बाद हैंड दिखाए जाते हैं।", "task": "विजेता पर टैप करें", "ok": "फुल हाउस जीतता है!", "ng": "फुल हाउस > फ्लश > स्ट्रेट।"}, {"t": "फ़िक्स्ड लिमिट", "b": "बेट तय हैं: ड्रॉ से पहले छोटा बेट (2), बाद में बड़ा बेट (4), हर राउंड में अधिकतम चार बेट।", "task": "ड्रॉ के बाद का बेट?", "ok": "बड़ा बेट, 4!", "ng": "ड्रॉ के बाद बड़ा बेट होता है।"}]}},
ar: {"ui": {"hole": "الأوراق المخفية", "board": "الطاولة", "you": "أنت", "sel": "{n}/5 أوراق", "selO": "مخفية {h}/2 · طاولة {b}/3", "change": "بدّل {n}", "stand": "احتفظ بيدك", "pot": "البوت", "none": "لم يراهن أحد بعد", "odds": "البوت 100 وخصمك يراهن 50. الإكويتي لديك نحو 20%", "pl": "بوت ليمت: البوت 20 وخصمك يراهن 10. ما أقصى رفع لك؟", "fl": "ليمت ثابت 2/4. بعد التبديل، الرهان الواحد هو…", "allin": "أول-إن", "pot2": "حتى حجم البوت", "fold": "فولد", "check": "تشيك", "bet": "بِت", "call": "كول"}, "holdem": {"origin": "تكساس، الولايات المتحدة", "players": "2–10", "time": "1–3 دقائق لليد", "facts": "52 ورقة|ورقتان مخفيتان + 5 أوراق مشتركة|البلايندز|4 جولات رهان", "hist": "يُقال إنها وُلدت في روبستاون بتكساس في أوائل القرن العشرين. أصبحت الحدث الرئيسي في بطولة العالم للبوكر (منذ 1970)، وأطلق فوز الهاوي كريس مانيميكر عام 2003 موجة انتشار عالمية.", "win": "اربح البوت إما (1) بامتلاك أفضل خمس من ورقتيك والخمس على الطاولة في الشوداون، أو (2) بجعل الجميع ينسحبون.", "cult": "“دقيقة لتتعلمها، وعمر لتتقنها.” الحظ مهم في يد واحدة، والمهارة على مدى أيدٍ كثيرة.", "p": [{"t": "ترتيب الأيدي", "b": "ستريت فلاش > رباعية > فول هاوس > فلاش > ستريت > ثلاثية > زوجان > زوج > ورقة عالية.", "task": "اضغط على اليد الأقوى", "ok": "الثلاثية تتفوق على الزوجين!", "ng": "حاول مجددًا — راجع ترتيب الأيدي."}, {"t": "أفضل خمس من سبع", "b": "استخدم أي خمس من الأوراق السبع — ورقتيك والخمس على الطاولة. يمكنك ألا تستخدم أيًّا من ورقتيك.", "task": "اختر أقوى خمس أوراق", "ok": "فلاش قلوب أعلاه آص!", "ng": "هناك خمس أقوى — عُدّ الأشكال."}, {"t": "الزر والبلايندز", "b": "يسار زر الموزّع (D) يجلس البلايند الصغير ثم البلايند الكبير — رهانات إجبارية. قبل الفلوب يتصرف أولًا اللاعب الذي على يسار BB (UTG).", "task": "اضغط على من يتصرف أولًا قبل الفلوب", "ok": "يسار البلايند الكبير: UTG!", "ng": "البلايندز تتصرف أخيرًا قبل الفلوب."}, {"t": "تشيك وبِت", "b": "بلا رهان يمكنك التشيك وتمرير الدور مجانًا. أمام رهان: فولد أو كول أو رفع.", "task": "يد ضعيفة. كيف ترى الورقة التالية مجانًا؟", "ok": "تشيك — مجانًا!", "ng": "لم يراهن أحد، فيمكنك المتابعة مجانًا."}, {"t": "احتمالات البوت", "b": "دفع 50 لربح 200 (البوت 100 + 50 منه + 50 منك) يتطلب إكويتي 50 ÷ 200 = 25%. إن كان أقل فالفولد يربح على المدى الطويل.", "task": "إكويتي 20%. كول أم فولد؟", "ok": "20% < 25%: فولد!", "ng": "تحتاج 25%؛ و20% لا تكفي."}, {"t": "الشوداون", "b": "إذا بقي لاعبان أو أكثر بعد آخر رهان تُكشف الأيدي. أفضل خمس أوراق تربح البوت.", "task": "اضغط على الفائز", "ok": "K-Q-J-T-9، ستريت!", "ng": "اجمعها مع J وT و9 على الطاولة."}]}, "plo": {"origin": "الولايات المتحدة", "players": "2–9", "time": "1–3 دقائق لليد", "facts": "52 ورقة|4 مخفية + 5 على الطاولة|2 مخفية + 3 من الطاولة بالضبط|بوت ليمت", "hist": "ظهرت أوماها في كازينوهات لاس فيغاس في الثمانينيات. مع أربع أوراق مخفية تكثر الأيدي الكبيرة؛ وهي ثاني أكثر أنواع البوكر شعبية، خاصة في أوروبا.", "win": "تُلعب مثل الهولدم، لكن يجب أن تستخدم يدك ورقتين مخفيتين بالضبط وثلاث أوراق من الطاولة بالضبط.", "cult": "يُسمّى PLO “لعبة الأكشن”: الإكويتي متقارب فتكبر البوتات.", "p": [{"t": "اثنتان وثلاث", "b": "دائمًا اثنتان بالضبط من أوراقك المخفية الأربع وثلاث بالضبط من أوراق الطاولة الخمس.", "task": "اختر أفضل خمس: 2 مخفية + 3 من الطاولة", "ok": "نَت فلاش مع A♠K♠!", "ng": "اثنتان بالضبط من يدك وثلاث من الطاولة."}, {"t": "ورقة واحدة لا تصنع فلاشًا", "b": "أربع قلوب على الطاولة ليست فلاشًا ما لم تحمل قلبين — أكبر فرق عن الهولدم.", "task": "اضغط على اللاعب الذي لديه فلاش", "ok": "P2 وحده، بقلبين، لديه فلاش!", "ng": "قلب واحد في اليد لا يمكن استخدامه."}, {"t": "بوت ليمت", "b": "أقصى رفع هو حجم البوت بعد الكول. البوت 20 والرهان 10: كول 10 (البوت 40)، ثم ارفع 40 إضافية — إلى 50.", "task": "ما أقصى رفع لك؟", "ok": "10 + (20 + 10 + 10) = 50!", "ng": "أضف الكول إلى البوت أولًا."}]}, "shortdeck": {"origin": "بريطانيا / آسيا", "players": "2–9", "time": "1–3 دقائق لليد", "facts": "36 ورقة (بدون 2–5)|2 مخفية + 5 على الطاولة|فلاش > فول هاوس|A-6-7-8-9 ستريت", "hist": "نشرها محترفون بريطانيون في العقد الثاني من القرن الحادي والعشرين وانطلقت في ألعاب الرهانات العالية في ماكاو وآسيا. تُسمّى أيضًا “هولدم 6+”.", "win": "مثل الهولدم، أفضل خمس من سبع — لكن الترتيب يتغير لأن الاحتمالات تتغير.", "cult": "مع أوراق أقل يكتمل الدرو أكثر وتكثر حالات الأول-إن. هنا الثلاثية تتفوق على الستريت.", "p": [{"t": "مجموعة من 36 ورقة", "b": "تُحذف كل أوراق 2 و3 و4 و5.", "task": "اضغط على الورقة غير الموجودة في المجموعة", "ok": "الأربعات محذوفة!", "ng": "تُحذف الأوراق من 2 إلى 5."}, {"t": "الفلاش يتفوق على الفول هاوس", "b": "مع تسع أوراق فقط لكل شكل يصبح الفلاش أندر من الفول هاوس — لذا يأتي أعلى.", "task": "اضغط على اليد الأقوى في شورت ديك", "ok": "الفلاش يفوز في شورت ديك!", "ng": "الترتيب معكوس هنا."}, {"t": "A-6-7-8-9", "b": "بلا ورقة 5 يلعب الآص منخفضًا تحت الـ6: A-6-7-8-9 ستريت.", "task": "اضغط على الستريت", "ok": "A-6-7-8-9 ستريت!", "ng": "الآص يتصل أيضًا تحت الـ6."}]}, "stud": {"origin": "الولايات المتحدة", "players": "2–8", "time": "2–4 دقائق لليد", "facts": "52 ورقة|بلا طاولة: سبع أوراق لكل لاعب|أربع منها مكشوفة|أنتي + برينغ-إن، ليمت ثابت", "hist": "تُلعب منذ حقبة الحرب الأهلية (ستينيات القرن التاسع عشر)، وكانت أشهر أنواع البوكر في أمريكا حتى تفوّق عليها الهولدم نحو عام 2000.", "win": "ورقتان مقلوبتان وواحدة مكشوفة، ثم ثلاث أخرى مكشوفة وأخيرة مقلوبة. أفضل خمس من أوراقك السبع تفوز.", "cult": "كل ورقة مكشوفة مرئية — تذكّر الأوراق التي خرجت يحسم أيديًا كثيرة.", "p": [{"t": "البرينغ-إن", "b": "الجميع يدفع أنتي؛ وأدنى ورقة مكشوفة تدفع البرينغ-إن. يُحسم التعادل بالشكل: ♣ < ♦ < ♥ < ♠.", "task": "اضغط على من يدفع البرينغ-إن", "ok": "3♣ هي أدنى ورقة مكشوفة!", "ng": "بين الثلاثات، السباتي هو الأدنى."}, {"t": "الأفضل ظاهرًا يتصرف أولًا", "b": "من الشارع الرابع يتصرف أولًا اللاعب الذي يُظهر أفضل يد.", "task": "من يتصرف أولًا في الشارع الرابع؟", "ok": "P2، الذي يُظهر زوج ملكات!", "ng": "قارن الأوراق المكشوفة فقط."}, {"t": "خمس من سبع", "b": "في الشارع السابع اختر أفضل خمس من أوراقك السبع.", "task": "اختر أفضل خمس", "ok": "فول هاوس: ثلاث أربعات وزوج تسعات!", "ng": "ابحث عن الرتب المتطابقة."}]}, "draw": {"origin": "الولايات المتحدة", "players": "2–6", "time": "1–2 دقيقة لليد", "facts": "52 ورقة|5 أوراق بلا طاولة|تبديل واحد|ليمت ثابت", "hist": "من أقدم أشكال البوكر، تُلعب منذ منتصف القرن التاسع عشر — بوكر “تبديل الأوراق” في الأفلام والقصص المصورة.", "win": "خمس أوراق، رهان، تبديل واحد من 0 إلى 5 أوراق، ثم رهان آخر؛ أفضل خمس تفوز.", "cult": "الجميع يرى كم تبدّل — الاحتفاظ باليد للظهور بمظهر القوي جزء من اللعبة.", "p": [{"t": "احتفظ بالزوج", "b": "مع زوج واحد احتفظ بالزوج وبدّل الثلاث الأخرى.", "task": "اختر الأوراق للتبديل ثم اضغط بدّل", "ok": "احتفظت بالملكتين وبدّلت ثلاثًا!", "ng": "بدّل الثلاث التي ليست من الزوج."}, {"t": "واحدة لأربع من شكل واحد", "b": "مع أربع من شكل واحد بدّل الورقة الخامسة فقط (نحو 19% لإكمال الفلاش).", "task": "بدّل من أجل الفلاش", "ok": "بدّلت K♠ فقط!", "ng": "احتفظ بالقلوب الأربع."}, {"t": "الشوداون", "b": "بعد جولة الرهان الثانية تُكشف الأيدي.", "task": "اضغط على الفائز", "ok": "الفول هاوس يفوز!", "ng": "فول هاوس > فلاش > ستريت."}, {"t": "ليمت ثابت", "b": "الرهانات ثابتة: الرهان الصغير (2) قبل التبديل، والكبير (4) بعده، وأربعة رهانات كحد أقصى في الجولة.", "task": "الرهان بعد التبديل؟", "ok": "الرهان الكبير، 4!", "ng": "بعد التبديل يكون الرهان الكبير."}]}},
ru: {
  ui: {
    hole: 'Карты на руках',
    board: 'Борд',
    you: 'Вы',
    sel: '{n}/5 карт',
    selO: 'Рука {h}/2 · Борд {b}/3',
    change: 'Сменить {n}',
    stand: 'Без обмена',
    pot: 'Банк',
    none: 'Ставок ещё не было',
    odds: 'В банке 100, соперник ставит 50. Ваше эквити около 20%',
    pl: 'Пот-лимит: в банке 20, соперник ставит 10. Ваш максимальный рейз?',
    fl: 'Фикс-лимит 2/4. После обмена одна ставка равна…',
    fl3: 'Фикс-лимит 2/4. После третьего обмена одна ставка равна…',
    allin: 'Олл-ин',
    pot2: 'До размера банка',
    fold: 'Фолд',
    check: 'Чек',
    bet: 'Бет',
    call: 'Колл'
  },
  holdem: {
    origin: 'Техас, США',
    players: '2–10',
    time: '1–3 мин на раздачу',
    facts: '52 карты|2 на руках + 5 общих карт|Блайнды|4 круга торговли',
    hist: 'Считается, что игра родилась в Робстауне (Техас) в начале 1900-х. С 1970 года это главный турнир Мировой серии покера, а победа любителя Криса Манимейкера в 2003 году вызвала мировой покерный бум.',
    win: 'Выиграйте банк: (1) собрав на вскрытии лучшие пять карт из двух своих и пяти общих или (2) заставив всех остальных сбросить.',
    cult: '«Научиться можно за минуту, освоить — за всю жизнь». В одной раздаче решает удача, на дистанции — мастерство.',
    p: [{
      t: 'Старшинство комбинаций',
      b: 'Стрит-флеш > каре > фулл-хаус > флеш > стрит > тройка > две пары > пара > старшая карта.',
      task: 'Нажмите на более сильную руку',
      ok: 'Тройка бьёт две пары!',
      ng: 'Ещё раз — проверьте порядок комбинаций.'
    }, {
      t: 'Лучшие пять из семи',
      b: 'Можно использовать любые пять из семи карт — две свои и пять с борда. Можно даже не использовать свои.',
      task: 'Выберите пять самых сильных карт',
      ok: 'Червовый флеш до туза!',
      ng: 'Есть пятёрка сильнее — посчитайте масти.'
    }, {
      t: 'Баттон и блайнды',
      b: 'Слева от баттона дилера (D) — малый блайнд, затем большой: это обязательные ставки. На префлопе первым ходит игрок слева от BB (UTG).',
      task: 'Нажмите на того, кто ходит первым на префлопе',
      ok: 'Слева от большого блайнда: UTG!',
      ng: 'Блайнды на префлопе ходят последними.'
    }, {
      t: 'Чек и бет',
      b: 'Если ставки нет, можно сделать чек и бесплатно передать ход. Против ставки — фолд, колл или рейз.',
      task: 'Слабая рука. Как бесплатно увидеть следующую карту?',
      ok: 'Чек — бесплатно!',
      ng: 'Никто не ставил, так что можно идти дальше бесплатно.'
    }, {
      t: 'Шансы банка',
      b: 'Платить 50, чтобы выиграть 200 (банк 100 + его 50 + ваши 50), — нужно 50 ÷ 200 = 25% эквити. Если меньше, на дистанции выгоднее фолд.',
      task: 'Эквити 20%. Колл или фолд?',
      ok: '20% < 25%: фолд!',
      ng: 'Нужно 25%, 20% не хватает.'
    }, {
      t: 'Вскрытие',
      b: 'Если после последней ставки осталось двое или больше, руки открываются. Лучшие пять карт забирают банк.',
      task: 'Нажмите на победителя',
      ok: 'K-Q-J-T-9 — стрит!',
      ng: 'Объедините с J, T и 9 на борде.'
    }]
  },
  plo: {
    origin: 'США',
    players: '2–9',
    time: '1–3 мин на раздачу',
    facts: '52 карты|4 на руках + 5 на борде|Ровно 2 с руки + 3 с борда|Пот-лимит',
    hist: 'Омаха появилась в казино Лас-Вегаса в 1980-х. С четырьмя картами на руках сильные комбинации обычны; это второй по популярности покер, особенно в Европе.',
    win: 'Играется как холдем, но рука должна состоять ровно из двух карт с руки и ровно трёх с борда.',
    cult: 'PLO называют «игрой действия»: эквити близки, поэтому банки растут.',
    p: [{
      t: 'Две плюс три',
      b: 'Всегда ровно две из четырёх карт на руках и ровно три из пяти карт борда.',
      task: 'Выберите лучшие пять: 2 с руки + 3 с борда',
      ok: 'Натс-флеш с A♠K♠!',
      ng: 'Ровно две с руки, три с борда.'
    }, {
      t: 'Одной карты для флеша мало',
      b: 'Четыре червы на борде — не флеш, если у вас нет двух черв. Это главное отличие от холдема.',
      task: 'Нажмите на игрока, у которого флеш',
      ok: 'Флеш только у P2 с двумя червами!',
      ng: 'Одну черву с руки не использовать.'
    }, {
      t: 'Пот-лимит',
      b: 'Максимальный рейз — размер банка после вашего колла. Банк 20, ставка 10: колл 10 (банк 40), рейз ещё на 40 — до 50.',
      task: 'Ваш максимальный рейз?',
      ok: '10 + (20 + 10 + 10) = 50!',
      ng: 'Сначала добавьте свой колл к банку.'
    }]
  },
  shortdeck: {
    origin: 'Великобритания / Азия',
    players: '2–9',
    time: '1–3 мин на раздачу',
    facts: '36 карт (без 2–5)|2 на руках + 5 на борде|Флеш > фулл-хаус|A-6-7-8-9 — стрит',
    hist: 'Британские профессионалы популяризовали его в 2010-х, а затем он стал популярен в хайроллерских играх Макао и Азии. Также называется «6+ холдем».',
    win: 'Как в холдеме, лучшие пять из семи — но старшинство меняется, потому что меняются вероятности.',
    cult: 'При меньшем числе карт дро собираются чаще и олл-ины обычны. Здесь тройка бьёт стрит.',
    p: [{
      t: 'Колода из 36 карт',
      b: 'Все двойки, тройки, четвёрки и пятёрки убраны.',
      task: 'Нажмите на карту, которой нет в колоде',
      ok: 'Четвёрок нет!',
      ng: 'С 2 по 5 убраны.'
    }, {
      t: 'Флеш бьёт фулл-хаус',
      b: 'Карт одной масти всего девять, поэтому флеш реже фулл-хауса — и он старше.',
      task: 'Нажмите на более сильную руку в шорт-деке',
      ok: 'В шорт-деке побеждает флеш!',
      ng: 'Здесь порядок поменян.'
    }, {
      t: 'A-6-7-8-9',
      b: 'Без пятёрки туз играет как младшая карта ниже 6: A-6-7-8-9 — стрит.',
      task: 'Нажмите на стрит',
      ok: 'A-6-7-8-9 — стрит!',
      ng: 'Туз соединяется и снизу с 6.'
    }]
  },
  stud: {
    origin: 'США',
    players: '2–8',
    time: '2–4 мин на раздачу',
    facts: '52 карты|Без борда: по семь карт|Четыре из них открыты|Анте + брин-ин, фикс-лимит',
    hist: 'В него играют со времён Гражданской войны (1860-е); это был самый популярный покер в Америке, пока около 2000 года его не потеснил холдем.',
    win: 'Две закрытые и одна открытая, затем ещё три открытые и последняя закрытая. Побеждают лучшие пять из семи.',
    cult: 'Все открытые карты видны — запоминание вышедших карт решает многие раздачи.',
    p: [{
      t: 'Брин-ин',
      b: 'Все ставят анте; самая младшая открытая карта платит брин-ин. При равенстве решает масть: ♣ < ♦ < ♥ < ♠.',
      task: 'Нажмите на того, кто платит брин-ин',
      ok: '3♣ — самая младшая открытая карта!',
      ng: 'Среди троек трефы младше всех.'
    }, {
      t: 'Первым ходит лучшая открытая',
      b: 'С 4-й улицы первым ходит игрок с лучшей открытой комбинацией.',
      task: 'Кто ходит первым на 4-й улице?',
      ok: 'P2 с открытой парой дам!',
      ng: 'Сравнивайте только открытые карты.'
    }, {
      t: 'Пять из семи',
      b: 'На 7-й улице выберите лучшие пять из своих семи карт.',
      task: 'Выберите лучшие пять',
      ok: 'Фулл-хаус: четвёрки и девятки!',
      ng: 'Ищите одинаковые достоинства.'
    }]
  },
  triple: {
    origin: 'США',
    players: '2–6',
    time: '2–4 мин на раздачу',
    facts: '52 карты|5 карт, без борда|Три обмена|Побеждает младшая рука',
    hist: 'Лоубол (покер, где побеждает худшая рука) появился в Америке в начале 1900-х; 2-7 Triple Draw полюбился хайроллерам Лас-Вегаса и каждый год разыгрывается на WSOP.',
    win: 'Пять карт, затем три обмена и четыре круга торговли. В конце побеждает самая младшая рука. Туз — старшая карта; стриты и флеши считаются комбинациями — это плохо.',
    cult: 'Лучшую руку 7-5-4-3-2 называют «номер один». Главное в игре — читать, сколько карт меняет каждый.',
    p: [{
      t: 'Чем меньше, тем лучше',
      b: 'Без пары, стрита и флеша побеждает рука, у которой старшая карта младше всех: 8-лоу бьёт 9-лоу.',
      task: 'Нажмите на лучшую (младшую) руку',
      ok: '8-лоу бьёт 9-лоу!',
      ng: 'Сравните старшие карты.'
    }, {
      t: 'Туз — старший',
      b: 'В 2-7 туз всегда старше короля. A-5-4-3-2 — это «до туза», очень слабая рука.',
      task: 'Нажмите на лучшую (младшую) руку',
      ok: 'До короля младше, чем до туза!',
      ng: 'Туз — самая старшая карта.'
    }, {
      t: 'Стриты — это плохо',
      b: 'Стриты и флеши считаются комбинациями — плохо для лоу (7-6-5-4-3 — стрит).',
      task: 'Нажмите на лучшую (младшую) руку',
      ok: 'Побеждает простой 9-лоу!',
      ng: 'Стрит — это комбинация, а значит плохо.'
    }, {
      t: 'Разбивайте пары',
      b: 'Пары тоже плохи. Смените одну из парных карт и собирайте разные младшие карты.',
      task: 'Выберите карты для обмена и нажмите «Сменить»',
      ok: 'Сменили одну 5 и идёте на 7-лоу!',
      ng: 'Смените только одну из двух пятёрок.'
    }, {
      t: 'Размер ставок',
      b: 'Четыре круга торговли (до обменов и после каждого из трёх). В первых двух — малая ставка (2), в последних двух — большая (4).',
      task: 'Ставка после третьего обмена?',
      ok: 'Большая ставка, 4!',
      ng: 'После второго обмена уже большая ставка.'
    }]
  },
  draw: {
    origin: 'США',
    players: '2–6',
    time: '1–2 мин на раздачу',
    facts: '52 карты|5 карт, без борда|Один обмен|Фикс-лимит',
    hist: 'Одна из древнейших форм покера, в неё играют с середины 1800-х — тот самый покер «со сменой карт» из фильмов и комиксов.',
    win: 'Пять карт, торговля, один обмен от 0 до 5 карт, снова торговля; побеждают лучшие пять.',
    cult: 'Все видят, сколько карт вы меняете, — остаться без обмена, чтобы выглядеть сильным, тоже часть игры.',
    p: [{
      t: 'Оставьте пару',
      b: 'С одной парой оставьте её и смените остальные три.',
      task: 'Выберите карты для обмена и нажмите «Сменить»',
      ok: 'Оставили дам и взяли три!',
      ng: 'Смените три карты, не входящие в пару.'
    }, {
      t: 'Одна к четырём на флеш',
      b: 'С четырьмя картами одной масти меняйте только пятую (около 19% собрать флеш).',
      task: 'Идите на флеш',
      ok: 'Сменили только K♠!',
      ng: 'Оставьте четыре червы.'
    }, {
      t: 'Вскрытие',
      b: 'После второго круга торговли руки открываются.',
      task: 'Нажмите на победителя',
      ok: 'Побеждает фулл-хаус!',
      ng: 'Фулл-хаус > флеш > стрит.'
    }, {
      t: 'Фикс-лимит',
      b: 'Ставки фиксированы: малая (2) до обмена, большая (4) после, не больше четырёх ставок за круг.',
      task: 'Ставка после обмена?',
      ok: 'Большая ставка, 4!',
      ng: 'После обмена — большая ставка.'
    }]
  }
},
'zh-TW': {
  ui: {
    hole: '手牌',
    board: '公共牌',
    you: '你',
    sel: '{n}/5 張',
    selO: '手牌 {h}/2 · 公共牌 {b}/3',
    change: '換 {n} 張',
    stand: '不換',
    pot: '底池',
    none: '還沒有人下注',
    odds: '底池 100，對手下注 50。你的勝率約 20%',
    pl: '底池限注：底池 20，對手下注 10。你最多能加注到多少？',
    fl: '固定限注 2/4。換牌後的一注是…',
    fl3: '固定限注 2/4。第三次換牌後的一注是…',
    allin: '全下',
    pot2: '最多到底池',
    fold: '棄牌',
    check: '過牌',
    bet: '下注',
    call: '跟注'
  },
  holdem: {
    origin: '美國德州',
    players: '2～10',
    time: '每手 1～3 分鐘',
    facts: '52 張牌|手牌 2 張＋公共牌 5 張|盲注制|4 輪下注',
    hist: '據說 1900 年代初誕生於德州羅布斯敦。1970 年起成為世界撲克大賽（WSOP）的主賽事，2003 年業餘玩家克里斯・曼尼梅克奪冠，掀起了全球熱潮。',
    win: '贏得底池的方法：(1) 攤牌時用兩張手牌和五張公共牌組成最好的五張牌，或 (2) 讓其他人全部棄牌。',
    cult: '「一分鐘學會，一輩子精通。」一手牌靠運氣，長期靠實力。',
    p: [{
      t: '牌型大小',
      b: '同花順 > 四條 > 葫蘆 > 同花 > 順子 > 三條 > 兩對 > 一對 > 高牌。',
      task: '點選比較強的牌',
      ok: '三條勝過兩對！',
      ng: '再試一次——確認牌型的順序。'
    }, {
      t: '七選五',
      b: '從七張牌（兩張手牌和五張公共牌）中任選五張。甚至可以一張手牌都不用。',
      task: '選出最強的五張牌',
      ok: 'A 高的紅心同花！',
      ng: '還有更強的五張——數數花色。'
    }, {
      t: '按鈕與盲注',
      b: '莊家按鈕（D）左邊是小盲，再來是大盲——都是強制下注。翻牌前由大盲左邊的玩家（UTG）最先行動。',
      task: '點選翻牌前最先行動的人',
      ok: '大盲的左邊：UTG！',
      ng: '翻牌前盲注是最後行動的。'
    }, {
      t: '過牌與下注',
      b: '沒人下注時可以過牌，免費把行動交給下一位。面對下注時則選擇棄牌、跟注或加注。',
      task: '牌很弱。要怎麼免費看下一張？',
      ok: '過牌——免費！',
      ng: '沒人下注，可以免費繼續。'
    }, {
      t: '底池賠率',
      b: '付 50 去贏 200（底池 100＋對手 50＋你的 50）需要 50 ÷ 200 = 25% 的勝率。低於這個數字，長期來看棄牌比較好。',
      task: '勝率 20%。跟注還是棄牌？',
      ok: '20% < 25%：棄牌！',
      ng: '需要 25%，20% 不夠。'
    }, {
      t: '攤牌',
      b: '最後一輪下注後若還剩兩人以上，就亮牌比大小。最好的五張牌贏得底池。',
      task: '點選贏家',
      ok: 'K-Q-J-T-9，順子！',
      ng: '和公共牌的 J、T、9 組合看看。'
    }]
  },
  plo: {
    origin: '美國',
    players: '2～9',
    time: '每手 1～3 分鐘',
    facts: '52 張牌|手牌 4 張＋公共牌 5 張|必須用 2 張手牌＋3 張公共牌|底池限注',
    hist: '奧馬哈在 1980 年代出現在拉斯維加斯的賭場。手牌有四張，大牌很常見；是第二受歡迎的撲克，在歐洲特別流行。',
    win: '玩法和德州撲克一樣，但你的牌必須剛好用兩張手牌和剛好三張公共牌。',
    cult: 'PLO 被稱為「動作遊戲」：雙方勝率接近，所以底池常常很大。',
    p: [{
      t: '二加三',
      b: '一定是四張手牌中剛好兩張，加上五張公共牌中剛好三張。',
      task: '選出最好的五張：2 張手牌＋3 張公共牌',
      ok: 'A♠K♠ 的堅果同花！',
      ng: '手牌剛好兩張、公共牌三張。'
    }, {
      t: '一張不算同花',
      b: '公共牌有四張紅心，但你沒有兩張紅心就不是同花——這是和德州撲克最大的不同。',
      task: '點選拿到同花的玩家',
      ok: '只有握著兩張紅心的 P2 是同花！',
      ng: '手中只有一張紅心是不能用的。'
    }, {
      t: '底池限注',
      b: '最大加注額是你跟注後的底池大小。底池 20、下注 10：先跟 10（底池 40），再加 40——加注到 50。',
      task: '你最多能加注到多少？',
      ok: '10 +（20 + 10 + 10）= 50！',
      ng: '先把你的跟注加進底池。'
    }]
  },
  shortdeck: {
    origin: '英國／亞洲',
    players: '2～9',
    time: '每手 1～3 分鐘',
    facts: '36 張牌（去掉 2～5）|手牌 2 張＋公共牌 5 張|同花 > 葫蘆|A-6-7-8-9 也是順子',
    hist: '2010 年代由英國職業玩家推廣，在澳門與亞洲的高額牌局中大受歡迎。也叫「6+ 德州撲克」。',
    win: '和德州撲克一樣從七張中選最好的五張——但機率改變了，所以牌型大小也跟著變。',
    cult: '牌比較少，聽牌更容易成，全下也很常見。在這裡三條比順子大。',
    p: [{
      t: '36 張的牌組',
      b: '所有的 2、3、4、5 都被拿掉了。',
      task: '點選不在牌組裡的牌',
      ok: '4 被拿掉了！',
      ng: '2 到 5 都被拿掉。'
    }, {
      t: '同花勝過葫蘆',
      b: '每種花色只有九張，同花比葫蘆更難湊——所以排名更高。',
      task: '點選短牌中比較強的牌',
      ok: '短牌裡同花獲勝！',
      ng: '這裡的順序是對調的。'
    }, {
      t: 'A-6-7-8-9',
      b: '沒有 5，所以 A 可以接在 6 的下面：A-6-7-8-9 是順子。',
      task: '點選順子',
      ok: 'A-6-7-8-9 是順子！',
      ng: 'A 也能接在 6 的下面。'
    }]
  },
  stud: {
    origin: '美國',
    players: '2～8',
    time: '每手 2～4 分鐘',
    facts: '52 張牌|沒有公共牌：每人七張|其中四張是明牌|前注＋強制開注、限注',
    hist: '從南北戰爭時期（1860 年代）就有人玩，在 2000 年左右被德州撲克取代之前，一直是美國最受歡迎的撲克。',
    win: '先發兩張暗牌一張明牌，接著再發三張明牌，最後一張暗牌。七張中最好的五張獲勝。',
    cult: '明牌全都看得到——記住哪些牌已經出現過，往往決定勝負。',
    p: [{
      t: '強制開注',
      b: '所有人付前注；明牌最小的人付強制開注。點數相同時比花色：♣ < ♦ < ♥ < ♠。',
      task: '點選要付強制開注的人',
      ok: '3♣ 是最小的明牌！',
      ng: '同樣是 3 時，梅花最小。'
    }, {
      t: '明牌最大的先行動',
      b: '從第四街起，由明牌牌型最好的玩家先行動。',
      task: '第四街誰先行動？',
      ok: '亮出一對 Q 的 P2！',
      ng: '只比較明牌。'
    }, {
      t: '七選五',
      b: '第七街時，從自己的七張牌中選出最好的五張。',
      task: '選出最好的五張',
      ok: '三張 4 帶一對 9 的葫蘆！',
      ng: '找找相同點數的牌。'
    }]
  },
  triple: {
    origin: '美國',
    players: '2～6',
    time: '每手 2～4 分鐘',
    facts: '52 張牌|5 張牌，沒有公共牌|換牌三次|最小的牌獲勝',
    hist: '低牌撲克（最爛的牌獲勝的撲克）在 1900 年代初出現於美國；2-7 三次換牌深受拉斯維加斯高額牌局喜愛，每年都會在 WSOP 舉行。',
    win: '發五張牌，接著換牌三次、下注四輪。最後牌最小的人獲勝。A 是最大的牌；順子和同花算成牌——是壞牌。',
    cult: '最好的牌 7-5-4-3-2 被稱為「第一名」。看懂每個人換了幾張牌，是這個遊戲的核心。',
    p: [{
      t: '越小越好',
      b: '沒有對子、順子、同花時，最大的牌越小的那手獲勝：8 低勝過 9 低。',
      task: '點選比較好（比較小）的牌',
      ok: '8 低勝過 9 低！',
      ng: '比較最大的那張牌。'
    }, {
      t: 'A 是最大的',
      b: '在 2-7 中 A 永遠是最大的牌，比 K 還大。A-5-4-3-2 是「A 高」——非常弱的牌。',
      task: '點選比較好（比較小）的牌',
      ok: 'K 高比 A 高還小！',
      ng: 'A 是最大的牌。'
    }, {
      t: '順子是壞牌',
      b: '順子和同花算成牌——對低牌來說是壞牌（7-6-5-4-3 是順子）。',
      task: '點選比較好（比較小）的牌',
      ok: '普通的 9 低獲勝！',
      ng: '順子是成牌——是壞牌。'
    }, {
      t: '拆掉對子',
      b: '對子也是壞牌。換掉成對的其中一張，湊齊不同點數的小牌。',
      task: '選好要換的牌後按「換牌」',
      ok: '換掉一張 5，去聽 7 低！',
      ng: '兩張 5 只換一張。'
    }, {
      t: '下注大小',
      b: '下注四輪（換牌前，以及三次換牌後各一輪）。前兩輪用小注（2），後兩輪用大注（4）。',
      task: '第三次換牌後的一注是？',
      ok: '大注，4！',
      ng: '從第二次換牌後開始就是大注。'
    }]
  },
  draw: {
    origin: '美國',
    players: '2～6',
    time: '每手 1～2 分鐘',
    facts: '52 張牌|5 張牌，沒有公共牌|換牌一次|固定限注',
    hist: '最古老的撲克形式之一，從 1800 年代中期就有人玩——就是電影和漫畫裡那種「換牌」的撲克。',
    win: '發五張牌、下注、換 0～5 張牌一次、再下注；最好的五張獲勝。',
    cult: '大家都看得到你換了幾張——故意不換牌裝強，也是遊戲的一部分。',
    p: [{
      t: '留下對子',
      b: '有一對時留下對子，換掉其他三張。',
      task: '選好要換的牌後按「換牌」',
      ok: '留下一對 Q，換了三張！',
      ng: '換掉不是對子的那三張。'
    }, {
      t: '四張同花換一張',
      b: '有四張同花色時只換第五張（約 19% 能湊成同花）。',
      task: '去聽同花',
      ok: '只換了 K♠！',
      ng: '留下四張紅心。'
    }, {
      t: '攤牌',
      b: '第二輪下注結束後亮牌。',
      task: '點選贏家',
      ok: '葫蘆獲勝！',
      ng: '葫蘆 > 同花 > 順子。'
    }, {
      t: '固定限注',
      b: '下注金額固定：換牌前是小注（2），換牌後是大注（4），每輪最多四注。',
      task: '換牌後的一注是？',
      ok: '大注，4！',
      ng: '換牌後是大注。'
    }]
  }
},
id: {
  ui: {
    hole: 'Hole card',
    board: 'Board',
    you: 'Kamu',
    sel: '{n}/5 kartu',
    selO: 'Hole {h}/2 · Board {b}/3',
    change: 'Tukar {n}',
    stand: 'Tidak tukar',
    pot: 'Pot',
    none: 'Belum ada yang bet',
    odds: 'Pot 100 dan lawan bet 50. Equity-mu sekitar 20%',
    pl: 'Pot limit: pot 20 dan lawan bet 10. Raise maksimalmu?',
    fl: 'Fixed limit 2/4. Setelah tukar, satu bet adalah…',
    fl3: 'Fixed limit 2/4. Setelah tukar ketiga, satu bet adalah…',
    allin: 'All-in',
    pot2: 'Sampai sebesar pot',
    fold: 'Fold',
    check: 'Check',
    bet: 'Bet',
    call: 'Call'
  },
  holdem: {
    origin: 'Texas, AS',
    players: '2–10',
    time: '1–3 mnt per hand',
    facts: '52 kartu|2 hole + 5 kartu board bersama|Blind|4 putaran taruhan',
    hist: 'Konon lahir di Robstown, Texas, pada awal 1900-an. Sejak 1970 menjadi Main Event World Series of Poker, dan kemenangan amatir Chris Moneymaker pada 2003 memicu demam poker di seluruh dunia.',
    win: 'Menangkan pot dengan (1) memegang lima kartu terbaik dari dua kartumu dan lima di board saat showdown, atau (2) membuat semua lawan fold.',
    cult: '“Semenit untuk belajar, seumur hidup untuk menguasai.” Di satu hand keberuntungan berperan, dalam banyak hand keahlianlah yang menentukan.',
    p: [{
      t: 'Urutan kombinasi',
      b: 'Straight flush > four of a kind > full house > flush > straight > three of a kind > two pair > one pair > high card.',
      task: 'Ketuk tangan yang lebih kuat',
      ok: 'Three of a kind mengalahkan two pair!',
      ng: 'Coba lagi — cek urutan kombinasinya.'
    }, {
      t: 'Lima terbaik dari tujuh',
      b: 'Pakai lima kartu mana saja dari tujuh — dua milikmu dan lima di board. Boleh juga tidak memakai kartumu sama sekali.',
      task: 'Pilih lima kartu terkuat',
      ok: 'Flush hati dengan As tertinggi!',
      ng: 'Ada lima kartu yang lebih kuat — hitung jenisnya.'
    }, {
      t: 'Button dan blind',
      b: 'Di kiri dealer button (D) ada small blind, lalu big blind — taruhan wajib. Saat preflop, pemain di kiri BB (UTG) bertindak pertama.',
      task: 'Ketuk siapa yang bertindak pertama saat preflop',
      ok: 'Kiri big blind: UTG!',
      ng: 'Blind bertindak terakhir saat preflop.'
    }, {
      t: 'Check dan bet',
      b: 'Kalau belum ada bet, kamu bisa check dan meneruskan giliran gratis. Saat menghadapi bet, kamu fold, call, atau raise.',
      task: 'Tangan lemah. Bagaimana melihat kartu berikutnya gratis?',
      ok: 'Check — gratis!',
      ng: 'Belum ada yang bet, jadi kamu bisa lanjut gratis.'
    }, {
      t: 'Pot odds',
      b: 'Membayar 50 untuk memenangkan 200 (pot 100 + 50 lawan + 50 milikmu) butuh equity 50 ÷ 200 = 25%. Kalau kurang, fold lebih untung dalam jangka panjang.',
      task: 'Equity 20%. Call atau fold?',
      ok: '20% < 25%: fold!',
      ng: 'Kamu butuh 25%; 20% tidak cukup.'
    }, {
      t: 'Showdown',
      b: 'Jika tersisa dua pemain atau lebih setelah bet terakhir, kartu dibuka. Lima kartu terbaik memenangkan pot.',
      task: 'Ketuk pemenangnya',
      ok: 'K-Q-J-T-9, straight!',
      ng: 'Gabungkan dengan J, T, dan 9 di board.'
    }]
  },
  plo: {
    origin: 'AS',
    players: '2–9',
    time: '1–3 mnt per hand',
    facts: '52 kartu|4 hole + 5 kartu board|Tepat 2 hole + 3 board|Pot limit',
    hist: 'Omaha muncul di kasino Las Vegas pada 1980-an. Dengan empat hole card, kombinasi besar sering muncul; ini poker terpopuler kedua, terutama di Eropa.',
    win: 'Dimainkan seperti hold\'em, tapi tanganmu harus memakai tepat dua hole card dan tepat tiga kartu board.',
    cult: 'PLO disebut “game aksi”: equity-nya berdekatan, jadi pot cepat membesar.',
    p: [{
      t: 'Dua tambah tiga',
      b: 'Selalu tepat dua dari empat hole card dan tepat tiga dari lima kartu board.',
      task: 'Pilih lima terbaik: 2 hole + 3 board',
      ok: 'Nut flush dengan A♠K♠!',
      ng: 'Tepat dua dari tangan, tiga dari board.'
    }, {
      t: 'Satu kartu bukan flush',
      b: 'Empat hati di board bukan flush kecuali kamu memegang dua hati — perbedaan terbesar dengan hold\'em.',
      task: 'Ketuk pemain yang punya flush',
      ok: 'Hanya P2, dengan dua hati, yang flush!',
      ng: 'Satu hati di tangan tidak bisa dipakai.'
    }, {
      t: 'Pot limit',
      b: 'Raise maksimal adalah besar pot setelah call-mu. Pot 20, bet 10: call 10 (pot 40), raise 40 lagi — jadi 50.',
      task: 'Raise maksimalmu?',
      ok: '10 + (20 + 10 + 10) = 50!',
      ng: 'Tambahkan call-mu ke pot dulu.'
    }]
  },
  shortdeck: {
    origin: 'Inggris / Asia',
    players: '2–9',
    time: '1–3 mnt per hand',
    facts: '36 kartu (tanpa 2–5)|2 hole + 5 kartu board|Flush > full house|A-6-7-8-9 adalah straight',
    hist: 'Para pro Inggris memopulerkannya pada 2010-an dan game ini meledak di meja high-stakes Makau dan Asia. Juga disebut “6+ hold\'em”.',
    win: 'Seperti hold\'em, lima terbaik dari tujuh — tapi urutannya berubah karena peluangnya berubah.',
    cult: 'Dengan kartu lebih sedikit, draw lebih sering jadi dan all-in sering terjadi. Di sini three of a kind mengalahkan straight.',
    p: [{
      t: 'Dek 36 kartu',
      b: 'Semua kartu 2, 3, 4, dan 5 dibuang.',
      task: 'Ketuk kartu yang tidak ada di dek',
      ok: 'Kartu 4 sudah dibuang!',
      ng: '2 sampai 5 dibuang.'
    }, {
      t: 'Flush mengalahkan full house',
      b: 'Hanya ada sembilan kartu per jenis, jadi flush lebih jarang daripada full house — karena itu peringkatnya lebih tinggi.',
      task: 'Ketuk tangan yang lebih kuat di Short Deck',
      ok: 'Di Short Deck flush yang menang!',
      ng: 'Urutannya tertukar di sini.'
    }, {
      t: 'A-6-7-8-9',
      b: 'Tanpa 5, As bisa jadi kartu rendah di bawah 6: A-6-7-8-9 adalah straight.',
      task: 'Ketuk straight-nya',
      ok: 'A-6-7-8-9 adalah straight!',
      ng: 'As juga tersambung di bawah 6.'
    }]
  },
  stud: {
    origin: 'AS',
    players: '2–8',
    time: '2–4 mnt per hand',
    facts: '52 kartu|Tanpa board: tujuh kartu masing-masing|Empat di antaranya terbuka|Ante + bring-in, fixed limit',
    hist: 'Dimainkan sejak era Perang Saudara (1860-an), ini poker terpopuler di Amerika sampai hold\'em mengambil alih sekitar tahun 2000.',
    win: 'Dua tertutup dan satu terbuka, lalu tiga lagi terbuka dan satu terakhir tertutup. Lima terbaik dari tujuh kartumu yang menang.',
    cult: 'Semua kartu terbuka terlihat — mengingat kartu mana yang sudah keluar menentukan banyak hand.',
    p: [{
      t: 'Bring-in',
      b: 'Semua membayar ante; kartu terbuka terendah membayar bring-in. Jika sama, ditentukan jenis kartu: ♣ < ♦ < ♥ < ♠.',
      task: 'Ketuk siapa yang membayar bring-in',
      ok: '3♣ adalah kartu terbuka terendah!',
      ng: 'Di antara kartu 3, keriting yang terendah.'
    }, {
      t: 'Kartu terbuka terbaik bertindak pertama',
      b: 'Mulai 4th street, pemain dengan kartu terbuka terbaik bertindak pertama.',
      task: 'Siapa yang bertindak pertama di 4th street?',
      ok: 'P2, dengan pair Q terbuka!',
      ng: 'Bandingkan hanya kartu yang terbuka.'
    }, {
      t: 'Lima dari tujuh',
      b: 'Di 7th street, pilih lima terbaik dari tujuh kartumu.',
      task: 'Pilih lima terbaik',
      ok: 'Full house 4 dan 9!',
      ng: 'Cari nilai kartu yang sama.'
    }]
  },
  triple: {
    origin: 'AS',
    players: '2–6',
    time: '2–4 mnt per hand',
    facts: '52 kartu|5 kartu, tanpa board|Tiga kali tukar|Tangan terendah menang',
    hist: 'Lowball (poker di mana tangan terburuk menang) muncul di Amerika pada awal 1900-an; 2-7 Triple Draw jadi favorit meja high-stakes Las Vegas dan dimainkan setiap tahun di WSOP.',
    win: 'Lima kartu, lalu tiga putaran tukar dengan empat putaran taruhan. Tangan terendah di akhir yang menang. As bernilai tinggi; straight dan flush dihitung sebagai kombinasi — buruk.',
    cult: 'Tangan terbaik, 7-5-4-3-2, dijuluki “the number one”. Membaca berapa kartu yang ditukar tiap pemain adalah inti permainannya.',
    p: [{
      t: 'Makin rendah makin baik',
      b: 'Tanpa pair, straight, atau flush, tangan dengan kartu tertinggi paling rendah yang menang: 8-low mengalahkan 9-low.',
      task: 'Ketuk tangan yang lebih baik (lebih rendah)',
      ok: '8-low mengalahkan 9-low!',
      ng: 'Bandingkan kartu tertingginya.'
    }, {
      t: 'As bernilai tinggi',
      b: 'Di 2-7, As selalu kartu tertinggi, di atas King. A-5-4-3-2 adalah “ace high” — tangan yang sangat lemah.',
      task: 'Ketuk tangan yang lebih baik (lebih rendah)',
      ok: 'King high lebih rendah dari ace high!',
      ng: 'As adalah kartu tertinggi.'
    }, {
      t: 'Straight itu buruk',
      b: 'Straight dan flush dihitung sebagai kombinasi — buruk untuk low (7-6-5-4-3 adalah straight).',
      task: 'Ketuk tangan yang lebih baik (lebih rendah)',
      ok: '9-low biasa yang menang!',
      ng: 'Straight adalah kombinasi — buruk.'
    }, {
      t: 'Pecah pair',
      b: 'Pair juga buruk. Tukar salah satu kartu pair dan kumpulkan nilai rendah yang berbeda.',
      task: 'Pilih kartu yang ditukar, lalu Tukar',
      ok: 'Tukar satu 5 untuk mengejar 7-low!',
      ng: 'Tukar salah satu dari dua kartu 5 saja.'
    }, {
      t: 'Besar taruhan',
      b: 'Empat putaran taruhan (sebelum tukar dan setelah tiap tukar). Dua yang pertama memakai small bet (2), dua terakhir big bet (4).',
      task: 'Bet setelah tukar ketiga?',
      ok: 'Big bet, 4!',
      ng: 'Mulai setelah tukar kedua sudah big bet.'
    }]
  },
  draw: {
    origin: 'AS',
    players: '2–6',
    time: '1–2 mnt per hand',
    facts: '52 kartu|5 kartu, tanpa board|Satu kali tukar|Fixed limit',
    hist: 'Salah satu bentuk poker tertua, dimainkan sejak pertengahan 1800-an — poker “tukar kartu” seperti di film dan komik.',
    win: 'Lima kartu, taruhan, satu kali tukar 0–5 kartu, taruhan lagi; lima terbaik yang menang.',
    cult: 'Semua orang melihat berapa kartu yang kamu tukar — tidak menukar agar terlihat kuat juga bagian dari permainan.',
    p: [{
      t: 'Simpan pair',
      b: 'Dengan one pair, simpan pair-nya dan tukar tiga lainnya.',
      task: 'Pilih kartu yang ditukar, lalu Tukar',
      ok: 'Simpan pair Q dan tukar tiga!',
      ng: 'Tukar tiga kartu yang bukan pair.'
    }, {
      t: 'Satu untuk four-flush',
      b: 'Dengan empat kartu satu jenis, tukar hanya kartu kelima (sekitar 19% untuk jadi flush).',
      task: 'Kejar flush',
      ok: 'Hanya menukar K♠!',
      ng: 'Simpan empat hati.'
    }, {
      t: 'Showdown',
      b: 'Setelah putaran taruhan kedua, kartu dibuka.',
      task: 'Ketuk pemenangnya',
      ok: 'Full house yang menang!',
      ng: 'Full house > flush > straight.'
    }, {
      t: 'Fixed limit',
      b: 'Taruhan tetap: small bet (2) sebelum tukar, big bet (4) sesudahnya, maksimal empat bet per putaran.',
      task: 'Bet setelah tukar?',
      ok: 'Big bet, 4!',
      ng: 'Setelah tukar adalah big bet.'
    }]
  }
},
tr: {
  ui: {
    hole: 'Kapalı kartlar',
    board: 'Board',
    you: 'Sen',
    sel: '{n}/5 kart',
    selO: 'Kapalı {h}/2 · Board {b}/3',
    change: '{n} değiştir',
    stand: 'Değiştirme',
    pot: 'Pot',
    none: 'Henüz kimse bahis yapmadı',
    odds: 'Pot 100 ve rakip 50 bahis yapıyor. Equity\'n yaklaşık %20',
    pl: 'Pot limit: pot 20 ve rakip 10 bahis yapıyor. En fazla ne kadar artırabilirsin?',
    fl: 'Sabit limit 2/4. Değişimden sonra bir bahis…',
    fl3: 'Sabit limit 2/4. Üçüncü değişimden sonra bir bahis…',
    allin: 'All-in',
    pot2: 'Pot kadar',
    fold: 'Çekil',
    check: 'Pas',
    bet: 'Bahis',
    call: 'Gör'
  },
  holdem: {
    origin: 'Teksas, ABD',
    players: '2–10',
    time: 'El başı 1–3 dk',
    facts: '52 kart|2 kapalı + 5 ortak board kartı|Blind\'lar|4 bahis turu',
    hist: '1900\'lerin başında Teksas\'ın Robstown kasabasında doğduğu söylenir. 1970\'ten itibaren World Series of Poker\'ın Main Event\'i oldu; 2003\'te amatör Chris Moneymaker\'ın zaferi dünya çapında bir poker çılgınlığı başlattı.',
    win: 'Potu kazanmanın yolu: (1) showdown\'da iki kartın ve board\'daki beş karttan en iyi beşliyi tutmak ya da (2) herkesi çekilmeye zorlamak.',
    cult: '“Öğrenmesi bir dakika, ustalaşması bir ömür.” Tek elde şans, çok elde beceri belirler.',
    p: [{
      t: 'El sıralaması',
      b: 'Sıralı floş > kare > ful > floş > kent > üçlü > iki çift > bir çift > yüksek kart.',
      task: 'Güçlü olan ele dokun',
      ok: 'Üçlü, iki çifti yener!',
      ng: 'Tekrar dene — ellerin sırasına bak.'
    }, {
      t: 'Yediden en iyi beş',
      b: 'Yedi karttan istediğin beşini kullan — iki kartın ve board\'daki beş kart. Kendi kartlarından hiçbirini kullanmayabilirsin bile.',
      task: 'En güçlü beş kartı seç',
      ok: 'As yüksek kupa floşu!',
      ng: 'Daha güçlü bir beşli var — renkleri say.'
    }, {
      t: 'Buton ve blind\'lar',
      b: 'Krupiye butonunun (D) solunda small blind, sonra big blind var — zorunlu bahisler. Preflop\'ta BB\'nin solundaki oyuncu (UTG) ilk oynar.',
      task: 'Preflop\'ta ilk kimin oynadığına dokun',
      ok: 'Big blind\'ın solu: UTG!',
      ng: 'Preflop\'ta blind\'lar en son oynar.'
    }, {
      t: 'Pas ve bahis',
      b: 'Bahis yoksa pas geçip sırayı bedavaya devredebilirsin. Bahis varsa çekilir, görür ya da artırırsın.',
      task: 'Zayıf el. Sonraki kartı bedavaya nasıl görürsün?',
      ok: 'Pas — bedava!',
      ng: 'Kimse bahis yapmadı, bedavaya devam edebilirsin.'
    }, {
      t: 'Pot oranı',
      b: '200 kazanmak için 50 ödemek (pot 100 + onun 50\'si + senin 50\'n) 50 ÷ 200 = %25 equity gerektirir. Daha azsa uzun vadede çekilmek kazandırır.',
      task: '%20 equity. Gör mü, çekil mi?',
      ok: '%20 < %25: çekil!',
      ng: '%25 gerekiyor; %20 yetmez.'
    }, {
      t: 'Showdown',
      b: 'Son bahisten sonra iki ya da daha fazla oyuncu kaldıysa eller açılır. En iyi beş kart potu kazanır.',
      task: 'Kazanana dokun',
      ok: 'K-Q-J-T-9, kent!',
      ng: 'Board\'daki J, T ve 9 ile birleştir.'
    }]
  },
  plo: {
    origin: 'ABD',
    players: '2–9',
    time: 'El başı 1–3 dk',
    facts: '52 kart|4 kapalı + 5 board kartı|Tam 2 kapalı + 3 board|Pot limit',
    hist: 'Omaha 1980\'lerde Las Vegas kumarhanelerinde ortaya çıktı. Dört kapalı kartla büyük eller sık görülür; özellikle Avrupa\'da en popüler ikinci pokerdir.',
    win: 'Hold\'em gibi oynanır, ama elin tam olarak iki kapalı kart ve tam olarak üç board kartı kullanmalı.',
    cult: 'PLO\'ya “aksiyon oyunu” denir: equity\'ler birbirine yakındır, bu yüzden potlar büyür.',
    p: [{
      t: 'İki artı üç',
      b: 'Her zaman dört kapalı kartından tam ikisi ve beş board kartından tam üçü.',
      task: 'En iyi beşliyi seç: 2 kapalı + 3 board',
      ok: 'A♠K♠ ile nuts floş!',
      ng: 'Elinden tam iki, board\'dan üç.'
    }, {
      t: 'Tek kart floş olmaz',
      b: 'Board\'da dört kupa olsa da elinde iki kupa yoksa floş değildir — Hold\'em\'den en büyük fark.',
      task: 'Floşu olan oyuncuya dokun',
      ok: 'Yalnız iki kupası olan P2\'de floş var!',
      ng: 'Eldeki tek kupa kullanılamaz.'
    }, {
      t: 'Pot limit',
      b: 'En fazla artırma, senin görmenden sonraki pot kadardır. Pot 20, bahis 10: 10 gör (pot 40), 40 daha artır — 50\'ye.',
      task: 'En fazla ne kadar artırabilirsin?',
      ok: '10 + (20 + 10 + 10) = 50!',
      ng: 'Önce görme miktarını pota ekle.'
    }]
  },
  shortdeck: {
    origin: 'Britanya / Asya',
    players: '2–9',
    time: 'El başı 1–3 dk',
    facts: '36 kart (2–5 yok)|2 kapalı + 5 board kartı|Floş > ful|A-6-7-8-9 kenttir',
    hist: '2010\'larda İngiliz profesyoneller yaygınlaştırdı; Makao ve Asya\'daki yüksek bahisli oyunlarda patlama yaptı. “6+ hold\'em” olarak da bilinir.',
    win: 'Hold\'em gibi yediden en iyi beş — ama olasılıklar değiştiği için sıralama da değişir.',
    cult: 'Kart az olduğu için beraberlik elleri daha sık tamamlanır, all-in\'ler yaygındır. Burada üçlü, kenti yener.',
    p: [{
      t: '36 kartlık deste',
      b: 'Bütün 2\'ler, 3\'ler, 4\'ler ve 5\'ler çıkarılır.',
      task: 'Destede olmayan karta dokun',
      ok: '4\'ler çıkarıldı!',
      ng: '2\'den 5\'e kadar çıkarılır.'
    }, {
      t: 'Floş fulü yener',
      b: 'Her renkten yalnız dokuz kart olduğu için floş fulden daha nadirdir — bu yüzden daha üst sıradadır.',
      task: 'Short Deck\'te güçlü olan ele dokun',
      ok: 'Short Deck\'te floş kazanır!',
      ng: 'Burada sıra yer değiştirmiştir.'
    }, {
      t: 'A-6-7-8-9',
      b: '5 olmadığı için as, 6\'nın altında küçük kart olarak oynar: A-6-7-8-9 kenttir.',
      task: 'Kente dokun',
      ok: 'A-6-7-8-9 kenttir!',
      ng: 'As, 6\'nın altına da bağlanır.'
    }]
  },
  stud: {
    origin: 'ABD',
    players: '2–8',
    time: 'El başı 2–4 dk',
    facts: '52 kart|Board yok: herkese yedi kart|Dördü açık|Ante + bring-in, sabit limit',
    hist: 'İç Savaş döneminden (1860\'lar) beri oynanır; 2000 civarında Hold\'em öne geçene kadar Amerika\'nın en popüler pokeriydi.',
    win: 'İki kapalı ve bir açık, sonra üç açık daha ve son bir kapalı. Yedi kartından en iyi beşi kazanır.',
    cult: 'Tüm açık kartlar görünür — hangi kartların çıktığını hatırlamak birçok eli belirler.',
    p: [{
      t: 'Bring-in',
      b: 'Herkes ante öder; en düşük açık kart bring-in öder. Eşitlikte renk belirler: ♣ < ♦ < ♥ < ♠.',
      task: 'Bring-in ödeyene dokun',
      ok: '3♣ en düşük açık kart!',
      ng: '3\'ler arasında sinek en düşüktür.'
    }, {
      t: 'En iyi açık el önce oynar',
      b: '4. sokaktan itibaren açık kartlarda en iyi eli gösteren oyuncu önce oynar.',
      task: '4. sokakta önce kim oynar?',
      ok: 'Açıkta kız çifti gösteren P2!',
      ng: 'Yalnız açık kartları karşılaştır.'
    }, {
      t: 'Yediden beş',
      b: '7. sokakta yedi kartından en iyi beşini seç.',
      task: 'En iyi beşi seç',
      ok: '4\'ler ve 9\'lar ful!',
      ng: 'Aynı değerdeki kartlara bak.'
    }]
  },
  triple: {
    origin: 'ABD',
    players: '2–6',
    time: 'El başı 2–4 dk',
    facts: '52 kart|5 kart, board yok|Üç değiştirme|En düşük el kazanır',
    hist: 'Lowball (en kötü elin kazandığı poker) 1900\'lerin başında Amerika\'da ortaya çıktı; 2-7 Triple Draw, Las Vegas\'ın yüksek bahisli oyunlarının gözdesi oldu ve her yıl WSOP\'ta oynanır.',
    win: 'Beş kart, ardından dört bahis turuyla üç değiştirme turu. Sonunda en düşük el kazanır. As yüksektir; kent ve floş el sayılır — kötüdür.',
    cult: 'En iyi el olan 7-5-4-3-2\'ye “bir numara” denir. Herkesin kaç kart değiştirdiğini okumak oyunun özüdür.',
    p: [{
      t: 'Düşük olan iyidir',
      b: 'Çift, kent ya da floş yoksa en yüksek kartı en düşük olan el kazanır: 8-low, 9-low\'u yener.',
      task: 'Daha iyi (daha düşük) ele dokun',
      ok: '8-low, 9-low\'u yener!',
      ng: 'En yüksek kartları karşılaştır.'
    }, {
      t: 'As yüksektir',
      b: '2-7\'de as her zaman en yüksek karttır, papazdan da büyüktür. A-5-4-3-2 “as yüksek” — çok zayıf bir eldir.',
      task: 'Daha iyi (daha düşük) ele dokun',
      ok: 'Papaz yüksek, as yüksekten düşüktür!',
      ng: 'As en yüksek karttır.'
    }, {
      t: 'Kent kötüdür',
      b: 'Kent ve floş el sayılır — low için kötüdür (7-6-5-4-3 kenttir).',
      task: 'Daha iyi (daha düşük) ele dokun',
      ok: 'Sade 9-low kazanır!',
      ng: 'Kent bir eldir — kötü.'
    }, {
      t: 'Çiftleri boz',
      b: 'Çiftler de kötüdür. Çiftteki kartlardan birini değiştir, farklı düşük değerler topla.',
      task: 'Değiştireceğin kartları seç, sonra Değiştir',
      ok: 'Bir 5\'i değiştirip 7-low\'a gittin!',
      ng: 'İki 5\'ten yalnız birini değiştir.'
    }, {
      t: 'Bahis miktarları',
      b: 'Dört bahis turu (değişimlerden önce ve üçünün her birinden sonra). İlk ikisinde küçük bahis (2), son ikisinde büyük bahis (4).',
      task: 'Üçüncü değişimden sonraki bahis?',
      ok: 'Büyük bahis, 4!',
      ng: 'İkinci değişimden sonra büyük bahis başlar.'
    }]
  },
  draw: {
    origin: 'ABD',
    players: '2–6',
    time: 'El başı 1–2 dk',
    facts: '52 kart|5 kart, board yok|Bir değiştirme|Sabit limit',
    hist: 'Pokerin en eski biçimlerinden biri, 1800\'lerin ortasından beri oynanır — filmlerdeki ve çizgi romanlardaki “kart değiştirmeli” poker.',
    win: 'Beş kart, bahis, bir kez 0–5 kart değiştirme, yine bahis; en iyi beş kazanır.',
    cult: 'Herkes kaç kart değiştirdiğini görür — güçlü görünmek için hiç değiştirmemek de oyunun parçası.',
    p: [{
      t: 'Çifti tut',
      b: 'Bir çiftin varsa çifti tut, diğer üçünü değiştir.',
      task: 'Değiştireceğin kartları seç, sonra Değiştir',
      ok: 'Kızları tutup üç kart çektin!',
      ng: 'Çift olmayan üçünü değiştir.'
    }, {
      t: 'Dört renkliye bir kart',
      b: 'Aynı renkten dört kartın varsa yalnız beşinciyi değiştir (floş yapma şansı yaklaşık %19).',
      task: 'Floşa git',
      ok: 'Yalnız K♠\'yi değiştirdin!',
      ng: 'Dört kupayı tut.'
    }, {
      t: 'Showdown',
      b: 'İkinci bahis turundan sonra eller açılır.',
      task: 'Kazanana dokun',
      ok: 'Ful kazanır!',
      ng: 'Ful > floş > kent.'
    }, {
      t: 'Sabit limit',
      b: 'Bahisler sabittir: değişimden önce küçük bahis (2), sonra büyük bahis (4), turda en fazla dört bahis.',
      task: 'Değişimden sonraki bahis?',
      ok: 'Büyük bahis, 4!',
      ng: 'Değişimden sonra büyük bahis.'
    }]
  }
}
};
const L = () => A.LANG, T = v => ((RT[L()] || RT.en)[v]) || RT.en[v], U = (k, o) => { let x = ((RT[L()] || RT.en).ui || {})[k]; if (x === undefined) x = RT.en.ui[k]; if (o) x = x.replace(/\{(\w+)\}/g, (_, y) => o[y]); return x; };
const IMG = '../../images/icons/poker.svg';
let cur = null; const tours = {}, mounts = {};
function overview(v) {
  const f = (T(v).facts || '').split('|').filter(Boolean);
  return `<div class="rt-ov"><span class="rt-ov-art">${A.gArt(v)}</span><div class="rt-ov-t"><p>${esc(A.t('vg.' + v))}</p><ul>${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
}
/* ---------- the page boards ---------- */
function sizeCards(box, cols, rows) {   // card width from the board box: `cols` cards across, `rows` rows of cards
  const W = box.clientWidth || 600, H = box.clientHeight || 420;
  const cw = Math.max(W < 520 ? 44 : 26, Math.min(92, W / (cols * 1.08 + .6), H / (rows * 1.4 * 1.42 + 1.2)));
  box.style.setProperty('--cw', cw.toFixed(1) + 'px'); box.style.setProperty('--chh', (cw * 1.4).toFixed(1) + 'px');
}
const row = (cs, o) => `<span class="pkr-row">${cs.map((c, i) => card(c, o && o.cls ? o.cls(c, i) : '')).join('')}</span>`;
function setupPage(v, j, api) {
  const R = RULES[v][j], tx = T(v).p[j], b = api.board, short = !!R.short || v === 'shortdeck';
  b.classList.add('felt-bg'); b.innerHTML = '';
  const host = document.createElement('div'); host.className = 'pkr'; b.appendChild(host);
  let done = false;
  const ok = () => { done = true; A.sfx('ok'); api.ok(esc(tx.ok)); };
  const ng = () => { A.sfx('bad'); api.ng(esc(tx.ng)); };
  if (R.k === 'pick') {
    const opts = R.o.map(o => ({ lb: o.lb, c: CS(o.c) })), maxC = Math.max(...opts.map(o => o.c.length));
    const horiz = R.row;
    sizeCards(b, horiz ? opts.reduce((s, o) => s + o.c.length * .62 + .6, 0) : maxC + 1.2, horiz ? 1.6 : opts.length + (R.board ? 1.1 : 0));
    host.innerHTML = (R.board ? `<div class="pkr-board"><small>${esc(U('board'))}</small>${row(CS(R.board))}</div>` : '') +
      `<div class="pkr-opts${horiz ? ' h' : ''}">` + opts.map((o, i) => `<button type="button" class="pkr-opt" data-i="${i}">${o.lb ? `<b>${esc(o.lb)}</b>` : ''}${row(o.c)}<em class="pkr-hn"></em></button>`).join('') + `</div>`;
    host.querySelectorAll('[data-i]').forEach(el => el.onclick = () => {
      if (done) return; const i = +el.dataset.i;
      if (i === R.ans) {
        el.classList.add('right');
        // show the made hands when they are complete
        host.querySelectorAll('.pkr-opt').forEach((x, k) => { const cs = opts[k].c; if (cs.every(c => c != null) && cs.length + (R.board ? 5 : 0) >= 5) { const all = cs.concat(R.board ? CS(R.board) : []); if (R.low) { const c2 = P.catOf(P.evalCards(cs, false), false); x.querySelector('.pkr-hn').textContent = c2 === 'high' ? P.lowName(cs) + ' ' + A.t('hand.low') : A.t('hand.' + c2); return; } const s = v === 'plo' ? P.bestOmaha(cs, CS(R.board), false) : P.evalCards(all, short); x.querySelector('.pkr-hn').textContent = A.t('hand.' + P.catOf(s, short)); } });
        ok();
      } else { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 700); ng(); }
    });
  } else if (R.k === 'sel') {
    const hole = CS(R.hole), board = R.board ? CS(R.board) : [], all = hole.concat(board), omaha = !!R.omaha;
    const best = omaha ? P.bestOmaha(hole, board, false) : P.evalCards(all, short);
    sizeCards(b, Math.max(5, board.length ? Math.max(hole.length, board.length) : all.length) + .4, board.length ? 2.6 : 1.6);
    const chosen = new Set();
    const draw = () => {
      const h = [...chosen].filter(i => i < hole.length).length, bb = chosen.size - h;
      const cls = (c, i) => chosen.has(i) ? 'pick' : '';
      const idx = (cs, off) => `<span class="pkr-row">${cs.map((c, i) => `<span class="pkr-c" data-k="${off + i}">${card(c, cls(c, off + i))}</span>`).join('')}</span>`;
      host.innerHTML = board.length ? `<div class="pkr-board"><small>${esc(U('board'))}</small>${idx(board, hole.length)}</div><div class="pkr-me"><small>${esc(U('hole'))}</small>${idx(hole, 0)}</div><p class="pkr-cnt">${esc(omaha ? U('selO', { h, b: bb }) : U('sel', { n: chosen.size }))}</p>`
        : `<div class="pkr-me"><small>${esc(U('hole'))}</small>${idx(hole, 0)}</div><p class="pkr-cnt">${esc(U('sel', { n: chosen.size }))}</p>`;
      host.querySelectorAll('[data-k]').forEach(el => el.onclick = () => {
        if (done) return; const k = +el.dataset.k;
        if (chosen.has(k)) chosen.delete(k);
        else { if (chosen.size >= 5) return; if (omaha && k < hole.length && h >= 2) return; if (omaha && k >= hole.length && bb >= 3) return; chosen.add(k); }
        A.sfx('flip'); draw();
        if (chosen.size === 5) {
          const cs = [...chosen].map(i => all[i]), s = omaha ? P.bestOmaha(cs.filter(c => hole.includes(c)), cs.filter(c => board.includes(c)), false) : P.evalCards(cs, short);
          if (s >= best) ok(); else { ng(); setTimeout(() => { if (!done && api.alive()) { chosen.clear(); draw(); } }, 900); }
        }
      });
    };
    draw();
  } else if (R.k === 'seat') {
    const POS = [[50, 86], [10, 64], [14, 20], [50, 10], [86, 20], [90, 64]], btn = R.btn, lab = i => { const d = (i - btn + 6) % 6; return d === 0 ? 'D' : d === 1 ? 'SB' : d === 2 ? 'BB' : ''; };
    host.innerHTML = `<div class="pkr-tbl"><div class="pkr-oval"></div>` + POS.map(([x, y], i) => `<button type="button" class="pkr-seat" data-s="${i}" style="left:${x}%;top:${y}%"><span class="av">${i === 0 ? '★' : 'P' + (i + 1)}</span>${lab(i) ? `<em class="${lab(i) === 'D' ? 'dbt' : 'bl'}">${lab(i)}</em>` : ''}</button>`).join('') + `</div>`;
    const ans = (btn + 3) % 6;
    host.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { if (done) return; if (+el.dataset.s === ans) { el.classList.add('right'); ok(); } else { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 700); ng(); } });
  } else if (R.k === 'btn') {
    const hole = R.hole ? CS(R.hole) : [], board = R.board ? CS(R.board) : [];
    sizeCards(b, Math.max(5, hole.length) + .6, (hole.length ? 1 : 0) + (board.length ? 1 : 0) + 1.2);
    const lbl = o => R.raw ? (o === 'allin' ? U('allin') : o === 'pot' ? U('pot2') : o) : U(o);
    host.innerHTML = (board.length ? `<div class="pkr-board"><small>${esc(U('board'))}</small>${row(board)}</div>` : '') + (hole.length ? `<div class="pkr-me"><small>${esc(U('hole'))}</small>${row(hole)}</div>` : '') +
      `<p class="pkr-info">${esc(U(R.info))}</p><div class="pkr-btns">${R.opts.map((o, i) => `<button type="button" class="abtn" data-b="${i}">${esc(lbl(o))}</button>`).join('')}</div>`;
    host.querySelectorAll('[data-b]').forEach(el => el.onclick = () => { if (done) return; if (+el.dataset.b === R.ans) { el.classList.add('rec'); ok(); } else ng(); });
  } else if (R.k === 'discard') {
    const h = CS(R.c), plan = new Set(E.drawPlan(h, P.VARIANTS[R.dv || 'draw']).map(i => h[i]));
    sizeCards(b, 5.6, 2);
    const chosen = new Set();
    const draw = () => {
      host.innerHTML = `<div class="pkr-me"><small>${esc(U('you'))}</small><span class="pkr-row">${h.map((c, i) => `<span class="pkr-c" data-k="${i}">${card(c, chosen.has(i) ? 'out' : '')}</span>`).join('')}</span></div>` +
        `<div class="pkr-btns"><button type="button" class="abtn go" id="pkrDo">${esc(chosen.size ? U('change', { n: chosen.size }) : U('stand'))}</button></div>`;
      host.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { if (done) return; const k = +el.dataset.k; chosen.has(k) ? chosen.delete(k) : chosen.add(k); A.sfx('flip'); draw(); });
      host.querySelector('#pkrDo').onclick = () => {
        if (done) return;
        const ch = new Set([...chosen].map(i => h[i]));
        if (ch.size === plan.size && [...ch].every(c => plan.has(c))) ok(); else ng();
      };
    };
    draw();
  }
}
function build(v) {
  if (tours[v]) return tours[v];
  const m = document.createElement('div'); m.className = 'rt-mount'; m.dataset.v = v; $('#rulesBody').appendChild(m); mounts[v] = m;
  const pages = [{ id: 'intro', title: () => esc(A.vName(v)), body: () => '', html: () => overview(v) + RuleTour.intro({ img: IMG, origin: esc(T(v).origin), players: esc(T(v).players), time: esc(T(v).time), history: esc(T(v).hist), win: esc(T(v).win), culture: esc(T(v).cult), lang: L() }) }];
  RULES[v].forEach((R, j) => pages.push({ id: 'p' + j, title: () => esc(T(v).p[j].t), body: () => esc(T(v).p[j].b), task: () => esc(T(v).p[j].task), setup: api => setupPage(v, j, api), teardown() {} }));
  const tour = RuleTour.create({ mount: m, store: 'aicoding-poker-rules-' + v, lang: L, aspect: 1.45, grow: true, sound: k => A.sfx(k),
    close: () => A.closeOv('#rulesOverlay'),
    lessons: () => { A.closeOv('#rulesOverlay'); window.PokerLessons && PokerLessons.open({ cat: v === 'holdem' ? 'basic' : 'games' }); },
    play: () => { A.closeOv('#rulesOverlay'); A.startSession(v); },
    pages });
  tours[v] = tour; return tour;
}
function tabs() {
  $('#rulesTabs').innerHTML = P.ORDER.filter(v => RULES[v]).map(v => `<button type="button" data-v="${v}" class="${v === cur ? 'sel' : ''}">${esc(A.vName(v))}</button>`).join('') +
    (window.PokerTut ? `<button type="button" class="rv-tab-lesson" data-tut="1">▶ ${esc(PokerTut.L('entry'))}</button>` : '') +
''; top();
  document.querySelectorAll('#rulesTabs [data-v]').forEach(b => b.onclick = () => show(b.dataset.v, 0));
  const tu = document.querySelector('#rulesTabs [data-tut]'); if (tu) tu.onclick = () => { if (cur && tours[cur]) tours[cur].stop(); A.closeOv('#rulesOverlay'); PokerTut.start(); };
}
function top() {   // Rules | Lessons — switches to the lessons box (same size, same place)
  $('#rulesTop').innerHTML = `<button type="button" class="sel" data-top="rules">${esc(A.t('btn.rules'))}</button><button type="button" data-top="lessons">${esc(A.t('btn.lesson'))}</button>`;
  document.querySelector('#rulesTop [data-top="lessons"]').onclick = () => { if (cur && tours[cur]) tours[cur].stop(); window.PokerLessons && PokerLessons.open(); };
}
function show(v, page) {
  if (!RULES[v]) v = 'holdem';
  if (cur && tours[cur]) tours[cur].stop();
  cur = v; tabs();
  const tour = build(v);
  Object.keys(mounts).forEach(k => { mounts[k].style.display = k === v ? '' : 'none'; });
  tour.open(page || 0);
}
function open(v) {
  try { localStorage.setItem('aicoding-poker-rules-seen', '1'); } catch (e) {}
  A.openOv('#rulesOverlay');
  requestAnimationFrame(() => show(v || cur || 'holdem', 0));
}
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('img,.cd,.card,svg')) e.preventDefault(); });
document.getElementById('btnRules').onclick = () => open(cur || (A.T && A.T.v));
document.getElementById('rulesOverlay').addEventListener('pointerdown', e => { if (e.target.id === 'rulesOverlay') { if (cur && tours[cur]) tours[cur].stop(); A.closeOv('#rulesOverlay'); } });
window.PokerRules = { open, RT, relang() { if (document.getElementById('rulesOverlay').classList.contains('show') && cur) { tabs(); tours[cur].render(); } } };
})();

/* 2-7 triple draw rules (other languages) */
(function (A) { const X = window.PokerRules.RT; for (const l in A) { if (!X[l]) continue; X[l].triple = A[l].triple; if (X[l].ui) X[l].ui.fl3 = A[l].fl3; } })({"zh":{"triple":{"origin":"美国","players":"2–6人","time":"每手2–4分钟","facts":"52张牌|5张牌，无公共牌|三次换牌|最低的牌获胜","hist":"低牌扑克（最差的牌获胜的扑克）于20世纪初出现在美国；2-7三次换牌成为拉斯维加斯高额牌局的最爱，每年都在WSOP上进行。","win":"发五张牌，然后进行三轮换牌和四轮下注。最后最低的牌获胜。A为大牌；顺子和同花算成牌——是坏牌。","cult":"最好的牌7-5-4-3-2被称为“头号牌”。读懂每位玩家换几张牌是这个游戏的核心。","p":[{"t":"越低越好","b":"没有对子、顺子或同花时，最大牌最小的一方获胜：8低胜过9低。","task":"点击更好（更低）的一手","ok":"8低胜过9低！","ng":"比较最大的牌。"},{"t":"A是大牌","b":"在2-7中A永远是最大的牌，比K还大。A-5-4-3-2是“A高”——非常弱的牌。","task":"点击更好（更低）的一手","ok":"K高比A高更低！","ng":"A是最大的牌。"},{"t":"顺子是坏牌","b":"顺子和同花算成牌——对低牌不利（7-6-5-4-3是顺子）。","task":"点击更好（更低）的一手","ok":"普通的9低获胜！","ng":"顺子算成牌——不好。"},{"t":"拆掉对子","b":"对子也是坏牌。换掉对子中的一张，凑齐不同点数的小牌。","task":"选择要换的牌，然后点“换牌”","ok":"换掉一张5，去听7低！","ng":"两张5中只换一张。"},{"t":"下注额","b":"四轮下注（换牌前和三次换牌后各一轮）。前两轮用小注（2），后两轮用大注（4）。","task":"第三次换牌后的下注是？","ok":"大注，4！","ng":"从第二次换牌后开始是大注。"}]},"fl3":"固定限注2/4。第三次换牌后，一注是…"},"ko":{"triple":{"origin":"미국","players":"2–6명","time":"한 핸드 2–4분","facts":"52장|5장, 보드 없음|드로우 3회|가장 낮은 패가 승리","hist":"로우볼(가장 나쁜 패가 이기는 포커)은 1900년대 초 미국에서 등장했으며, 2-7 트리플 드로우는 라스베이거스 하이 스테이크 게임에서 사랑받아 매년 WSOP에서 열립니다.","win":"5장을 받은 뒤 드로우 3라운드와 베팅 4라운드를 진행합니다. 마지막에 가장 낮은 패가 이깁니다. 에이스는 하이이며 스트레이트와 플러시는 메이드 핸드로 취급되어 나쁩니다.","cult":"최고의 패 7-5-4-3-2는 “넘버 원”이라 불립니다. 각 플레이어가 몇 장을 드로우하는지 읽는 것이 이 게임의 핵심입니다.","p":[{"t":"낮을수록 좋다","b":"페어·스트레이트·플러시가 없으면 가장 높은 카드가 가장 낮은 패가 이깁니다: 8 로우가 9 로우를 이깁니다.","task":"더 좋은(더 낮은) 패를 탭하세요","ok":"8 로우가 9 로우를 이깁니다!","ng":"가장 높은 카드를 비교하세요."},{"t":"에이스는 하이","b":"2-7에서 에이스는 항상 킹보다 높은 가장 높은 카드입니다. A-5-4-3-2는 “에이스 하이” — 매우 약한 패입니다.","task":"더 좋은(더 낮은) 패를 탭하세요","ok":"킹 하이가 에이스 하이보다 낮습니다!","ng":"에이스가 가장 높은 카드입니다."},{"t":"스트레이트는 나쁘다","b":"스트레이트와 플러시는 메이드 핸드로 취급되어 로우에 불리합니다(7-6-5-4-3은 스트레이트).","task":"더 좋은(더 낮은) 패를 탭하세요","ok":"평범한 9 로우가 이깁니다!","ng":"스트레이트는 메이드 핸드 — 나쁩니다."},{"t":"페어를 깨라","b":"페어도 나쁩니다. 페어 중 한 장을 바꿔 서로 다른 낮은 랭크를 모으세요.","task":"바꿀 카드를 고른 뒤 교환하세요","ok":"5 한 장을 바꿔 7 로우를 노립니다!","ng":"두 장의 5 중 한 장만 바꾸세요."},{"t":"베팅 크기","b":"베팅은 4라운드(드로우 전과 세 번의 드로우 후 각각). 처음 두 라운드는 스몰 벳(2), 마지막 두 라운드는 빅 벳(4)입니다.","task":"세 번째 드로우 후의 베팅은?","ok":"빅 벳, 4!","ng":"두 번째 드로우 후부터 빅 벳입니다."}]},"fl3":"고정 리밋 2/4. 세 번째 드로우 후 한 번의 베팅은…"},"es":{"triple":{"origin":"EE. UU.","players":"2–6","time":"2–4 min por mano","facts":"52 cartas|5 cartas, sin mesa|Tres cambios|Gana la mano más baja","hist":"El lowball (póquer en el que gana la peor mano) apareció en Estados Unidos a principios del siglo XX; el 2-7 Triple Draw se convirtió en favorito de las partidas de apuestas altas de Las Vegas y se juega cada año en las WSOP.","win":"Cinco cartas y luego tres rondas de cambio con cuatro rondas de apuestas. Al final gana la mano más baja. El as es alto; escaleras y colores cuentan como jugadas hechas — malo.","cult":"La mejor mano, 7-5-4-3-2, se llama “el número uno”. Leer cuántas cartas cambia cada jugador es el corazón del juego.","p":[{"t":"Más bajo es mejor","b":"Sin pareja, escalera ni color, gana la mano cuya carta más alta sea la más baja: un 8 low vence a un 9 low.","task":"Toca la mano mejor (más baja)","ok":"¡Un 8 low vence a un 9 low!","ng":"Compara las cartas más altas."},{"t":"El as es alto","b":"En 2-7 el as es siempre la carta más alta, por encima del rey. A-5-4-3-2 es “as alto” — una mano muy débil.","task":"Toca la mano mejor (más baja)","ok":"¡Rey alto es más bajo que as alto!","ng":"El as es la carta más alta."},{"t":"Las escaleras son malas","b":"Escaleras y colores cuentan como jugadas hechas — malo para un low (7-6-5-4-3 es escalera).","task":"Toca la mano mejor (más baja)","ok":"¡Gana el 9 low sin nada!","ng":"Una escalera es una jugada hecha — malo."},{"t":"Rompe las parejas","b":"Las parejas también son malas. Cambia una de las cartas emparejadas y reúne valores bajos distintos.","task":"Elige las cartas a cambiar y pulsa Cambiar","ok":"¡Cambiaste un 5 para buscar un 7 low!","ng":"Cambia solo uno de los dos 5."},{"t":"Tamaño de las apuestas","b":"Cuatro rondas de apuestas (antes de los cambios y después de cada uno de los tres). Las dos primeras usan la apuesta pequeña (2) y las dos últimas la grande (4).","task":"¿La apuesta tras el tercer cambio?","ok":"¡La apuesta grande, 4!","ng":"Desde después del segundo cambio es la apuesta grande."}]},"fl3":"Límite fijo 2/4. Tras el tercer cambio, una apuesta es…"},"fr":{"triple":{"origin":"États-Unis","players":"2–6","time":"2–4 min par main","facts":"52 cartes|5 cartes, sans tableau|Trois tirages|La main la plus basse gagne","hist":"Le lowball (poker où la pire main gagne) est apparu en Amérique au début des années 1900 ; le 2-7 Triple Draw est devenu un favori des parties à gros enjeux de Las Vegas et se joue chaque année aux WSOP.","win":"Cinq cartes, puis trois tours de tirage avec quatre tours d’enchères. La main la plus basse à la fin gagne. L’as est haut ; quintes et couleurs comptent comme des mains faites — mauvais.","cult":"La meilleure main, 7-5-4-3-2, est appelée « le number one ». Lire combien de cartes tire chaque joueur est le cœur du jeu.","p":[{"t":"Plus bas, c’est mieux","b":"Sans paire, quinte ni couleur, la main dont la carte la plus haute est la plus basse gagne : un 8 low bat un 9 low.","task":"Touchez la meilleure main (la plus basse)","ok":"Un 8 low bat un 9 low !","ng":"Comparez les cartes les plus hautes."},{"t":"L’as est haut","b":"En 2-7 l’as est toujours la carte la plus haute, au-dessus du roi. A-5-4-3-2 est « hauteur as » — une main très faible.","task":"Touchez la meilleure main (la plus basse)","ok":"Hauteur roi est plus bas que hauteur as !","ng":"L’as est la carte la plus haute."},{"t":"Les quintes sont mauvaises","b":"Quintes et couleurs comptent comme des mains faites — mauvais pour un low (7-6-5-4-3 est une quinte).","task":"Touchez la meilleure main (la plus basse)","ok":"Le simple 9 low gagne !","ng":"Une quinte est une main faite — mauvais."},{"t":"Cassez les paires","b":"Les paires sont mauvaises aussi. Changez une des cartes de la paire et réunissez des rangs bas différents.","task":"Choisissez les cartes à changer, puis Changer","ok":"Un 5 changé pour tirer à un 7 low !","ng":"Ne changez qu’un seul des deux 5."},{"t":"Taille des mises","b":"Quatre tours d’enchères (avant les tirages et après chacun des trois). Les deux premiers utilisent la petite mise (2), les deux derniers la grosse mise (4).","task":"La mise après le troisième tirage ?","ok":"La grosse mise, 4 !","ng":"À partir du deuxième tirage, c’est la grosse mise."}]},"fl3":"Limite fixe 2/4. Après le troisième tirage, une mise vaut…"},"pt":{"triple":{"origin":"EUA","players":"2–6","time":"2–4 min por mão","facts":"52 cartas|5 cartas, sem mesa|Três trocas|A mão mais baixa vence","hist":"O lowball (pôquer em que a pior mão vence) surgiu nos Estados Unidos no início do século XX; o 2-7 Triple Draw virou favorito dos jogos de apostas altas de Las Vegas e é disputado todo ano na WSOP.","win":"Cinco cartas, depois três rodadas de troca com quatro rodadas de apostas. A mão mais baixa no final vence. O ás é alto; sequências e flushes contam como jogos feitos — ruim.","cult":"A melhor mão, 7-5-4-3-2, é chamada de “o número um”. Ler quantas cartas cada jogador troca é o coração do jogo.","p":[{"t":"Mais baixo é melhor","b":"Sem par, sequência ou flush, vence a mão cuja carta mais alta é a mais baixa: um 8 low vence um 9 low.","task":"Toque na mão melhor (mais baixa)","ok":"Um 8 low vence um 9 low!","ng":"Compare as cartas mais altas."},{"t":"O ás é alto","b":"No 2-7 o ás é sempre a carta mais alta, acima do rei. A-5-4-3-2 é “ás alto” — uma mão muito fraca.","task":"Toque na mão melhor (mais baixa)","ok":"Rei alto é mais baixo que ás alto!","ng":"O ás é a carta mais alta."},{"t":"Sequências são ruins","b":"Sequências e flushes contam como jogos feitos — ruim para um low (7-6-5-4-3 é uma sequência).","task":"Toque na mão melhor (mais baixa)","ok":"O 9 low simples vence!","ng":"Uma sequência é um jogo feito — ruim."},{"t":"Desfaça os pares","b":"Pares também são ruins. Troque uma das cartas do par e junte valores baixos diferentes.","task":"Escolha as cartas para trocar e toque em Trocar","ok":"Trocou um 5 para buscar um 7 low!","ng":"Troque só um dos dois 5."},{"t":"Tamanho das apostas","b":"Quatro rodadas de apostas (antes das trocas e depois de cada uma das três). As duas primeiras usam a aposta pequena (2), as duas últimas a aposta grande (4).","task":"A aposta depois da terceira troca?","ok":"A aposta grande, 4!","ng":"A partir da segunda troca é a aposta grande."}]},"fl3":"Limite fixo 2/4. Depois da terceira troca, uma aposta é…"},"de":{"triple":{"origin":"USA","players":"2–6","time":"2–4 Min. pro Hand","facts":"52 Karten|5 Karten, kein Board|Drei Draws|Die niedrigste Hand gewinnt","hist":"Lowball (Poker, bei dem die schlechteste Hand gewinnt) entstand Anfang des 20. Jahrhunderts in Amerika; 2-7 Triple Draw wurde ein Favorit der High-Stakes-Spiele in Las Vegas und wird jedes Jahr bei der WSOP gespielt.","win":"Fünf Karten, dann drei Draw-Runden mit vier Setzrunden. Die niedrigste Hand am Ende gewinnt. Asse sind hoch; Straßen und Flushes zählen als fertige Hände — schlecht.","cult":"Die beste Hand, 7-5-4-3-2, heißt „die Number One“. Zu lesen, wie viele Karten jeder Spieler zieht, ist der Kern des Spiels.","p":[{"t":"Niedriger ist besser","b":"Ohne Paar, Straße oder Flush gewinnt die Hand mit der niedrigsten höchsten Karte: ein 8-Low schlägt ein 9-Low.","task":"Tippe auf die bessere (niedrigere) Hand","ok":"Ein 8-Low schlägt ein 9-Low!","ng":"Vergleiche die höchsten Karten."},{"t":"Asse sind hoch","b":"Im 2-7 ist das Ass immer die höchste Karte, über dem König. A-5-4-3-2 ist „Ass hoch“ — eine sehr schwache Hand.","task":"Tippe auf die bessere (niedrigere) Hand","ok":"König hoch ist niedriger als Ass hoch!","ng":"Das Ass ist die höchste Karte."},{"t":"Straßen sind schlecht","b":"Straßen und Flushes zählen als fertige Hände — schlecht für ein Low (7-6-5-4-3 ist eine Straße).","task":"Tippe auf die bessere (niedrigere) Hand","ok":"Das einfache 9-Low gewinnt!","ng":"Eine Straße ist eine fertige Hand — schlecht."},{"t":"Paare aufbrechen","b":"Paare sind ebenfalls schlecht. Tausche eine der gepaarten Karten und sammle verschiedene niedrige Ränge.","task":"Wähle die Karten zum Tauschen, dann Tauschen","ok":"Eine 5 getauscht, um auf ein 7-Low zu ziehen!","ng":"Tausche nur eine der beiden 5en."},{"t":"Einsatzhöhen","b":"Vier Setzrunden (vor den Draws und nach jedem der drei). Die ersten beiden nutzen den Small Bet (2), die letzten beiden den Big Bet (4).","task":"Der Einsatz nach dem dritten Draw?","ok":"Der Big Bet, 4!","ng":"Ab dem zweiten Draw gilt der Big Bet."}]},"fl3":"Fixed Limit 2/4. Nach dem dritten Draw beträgt ein Einsatz…"},"hi":{"triple":{"origin":"अमेरिका","players":"2–6","time":"हर हाथ 2–4 मिनट","facts":"52 पत्ते|5 पत्ते, कोई बोर्ड नहीं|तीन ड्रॉ|सबसे लो हाथ जीतता है","hist":"लोबॉल (वह पोकर जिसमें सबसे खराब हाथ जीतता है) 1900 के दशक की शुरुआत में अमेरिका में आया; 2-7 ट्रिपल ड्रॉ लास वेगास के हाई-स्टेक्स खेलों का पसंदीदा बना और हर साल WSOP में खेला जाता है।","win":"पाँच पत्ते, फिर चार बेटिंग राउंड के साथ तीन ड्रॉ राउंड। अंत में सबसे लो हाथ जीतता है। इक्का ऊँचा है; स्ट्रेट और फ्लश बने हुए हाथ माने जाते हैं — खराब।","cult":"सबसे अच्छा हाथ, 7-5-4-3-2, “नंबर वन” कहलाता है। हर खिलाड़ी कितने पत्ते ड्रॉ करता है, यह पढ़ना खेल का दिल है।","p":[{"t":"जितना लो, उतना अच्छा","b":"जोड़ी, स्ट्रेट या फ्लश न हो तो जिस हाथ का सबसे ऊँचा पत्ता सबसे छोटा हो वह जीतता है: 8-लो, 9-लो को हराता है।","task":"बेहतर (लो) हाथ पर टैप करें","ok":"8-लो, 9-लो को हराता है!","ng":"सबसे ऊँचे पत्तों की तुलना करें।"},{"t":"इक्का ऊँचा है","b":"2-7 में इक्का हमेशा सबसे ऊँचा पत्ता है, बादशाह से भी ऊपर। A-5-4-3-2 “इक्का हाई” है — बहुत कमज़ोर हाथ।","task":"बेहतर (लो) हाथ पर टैप करें","ok":"बादशाह हाई, इक्का हाई से लो है!","ng":"इक्का सबसे ऊँचा पत्ता है।"},{"t":"स्ट्रेट खराब है","b":"स्ट्रेट और फ्लश बने हुए हाथ माने जाते हैं — लो के लिए खराब (7-6-5-4-3 स्ट्रेट है)।","task":"बेहतर (लो) हाथ पर टैप करें","ok":"सादा 9-लो जीतता है!","ng":"स्ट्रेट बना हुआ हाथ है — खराब।"},{"t":"जोड़ी तोड़ें","b":"जोड़ी भी खराब है। जोड़ी का एक पत्ता बदलें और अलग-अलग छोटे पत्ते इकट्ठा करें।","task":"बदलने वाले पत्ते चुनें, फिर बदलें दबाएँ","ok":"एक 5 बदलकर 7-लो के लिए ड्रॉ किया!","ng":"दोनों 5 में से सिर्फ़ एक बदलें।"},{"t":"बेट का आकार","b":"चार बेटिंग राउंड (ड्रॉ से पहले और तीनों ड्रॉ में से हर एक के बाद)। पहले दो में छोटी बेट (2), आख़िरी दो में बड़ी बेट (4)।","task":"तीसरे ड्रॉ के बाद की बेट?","ok":"बड़ी बेट, 4!","ng":"दूसरे ड्रॉ के बाद से बड़ी बेट होती है।"}]},"fl3":"फ़िक्स्ड लिमिट 2/4। तीसरे ड्रॉ के बाद एक बेट है…"},"ar":{"triple":{"origin":"الولايات المتحدة","players":"2–6","time":"2–4 دقائق لليد","facts":"52 ورقة|5 أوراق، بلا طاولة|ثلاثة تبديلات|أدنى يد تفوز","hist":"ظهر اللوبول (البوكر الذي تفوز فيه أسوأ يد) في أمريكا في أوائل القرن العشرين؛ وأصبح 2-7 تريبل درو مفضّلًا في ألعاب الرهانات العالية في لاس فيغاس ويُلعب كل عام في WSOP.","win":"خمس أوراق، ثم ثلاث جولات تبديل مع أربع جولات رهان. أدنى يد في النهاية تفوز. الآص عالٍ؛ والستريت والفلاش تُحسب أيديًا مكتملة — سيئة.","cult":"أفضل يد، 7-5-4-3-2، تُسمّى «رقم واحد». قراءة عدد الأوراق التي يبدّلها كل لاعب هي جوهر اللعبة.","p":[{"t":"الأدنى أفضل","b":"بلا زوج أو ستريت أو فلاش، تفوز اليد التي أعلى ورقة فيها هي الأدنى: لو 8 تهزم لو 9.","task":"انقر على اليد الأفضل (الأدنى)","ok":"لو 8 تهزم لو 9!","ng":"قارن أعلى الأوراق."},{"t":"الآص عالٍ","b":"في 2-7 الآص دائمًا أعلى ورقة، فوق الملك. A-5-4-3-2 هي «آص عالٍ» — يد ضعيفة جدًا.","task":"انقر على اليد الأفضل (الأدنى)","ok":"الملك العالي أدنى من الآص العالي!","ng":"الآص هو أعلى ورقة."},{"t":"الستريت سيئ","b":"الستريت والفلاش تُحسب أيديًا مكتملة — سيئة لليد المنخفضة (7-6-5-4-3 ستريت).","task":"انقر على اليد الأفضل (الأدنى)","ok":"لو 9 العادية تفوز!","ng":"الستريت يد مكتملة — سيئ."},{"t":"اكسر الأزواج","b":"الأزواج سيئة أيضًا. بدّل إحدى ورقتي الزوج واجمع رتبًا منخفضة مختلفة.","task":"اختر الأوراق للتبديل، ثم اضغط تبديل","ok":"بدّلت 5 واحدة للسحب نحو لو 7!","ng":"بدّل واحدة فقط من ورقتي 5."},{"t":"أحجام الرهان","b":"أربع جولات رهان (قبل التبديلات وبعد كل واحد من الثلاثة). أول جولتين بالرهان الصغير (2)، وآخر جولتين بالرهان الكبير (4).","task":"الرهان بعد التبديل الثالث؟","ok":"الرهان الكبير، 4!","ng":"من بعد التبديل الثاني يكون الرهان الكبير."}]},"fl3":"حد ثابت 2/4. بعد التبديل الثالث، الرهان الواحد هو…"}});
