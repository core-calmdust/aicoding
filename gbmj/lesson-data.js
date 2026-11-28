/* 国標麻将 — ルールコースの中身と、レッスン全体の一覧（gbmj/lesson-data.js、2026-11-29）。
   ルールコース（RULES）は手で書いた章、レッスン（GBLessonDrills、lesson-drills.js）は gbmj/tools/gen-lessons.js が局面と答えを
   エンジン（fan.js・ai.js）で確かめて作る。進め方は lessons.js。検査：node gbmj/tools/lesson-check.js（局面の牌の数・答えの点・正解の一意）。
   文：{ ja, en }。［123m 4p E］は吹き出しの中で牌の絵になる（m 萬・p 筒・s 索、E S W N 東南西北、P 白・F 發・C 中）。 */
(function () {
'use strict';
const S = (ja, en) => ({ ja, en });
const info = (ja, en, at) => ({ k: 'info', say: S(ja, en), at });
const quiz = (q, opts, ans, good, bad, why) => ({ k: 'quiz', say: q, opts, ans, good, bad, why });
const ANY = {};
const RULES = [
  // ---------------------------------------------------------------- 1 リーチ麻雀との違い
  { id: 'g1', kind: 'rule', title: S('リーチ麻雀との違い', 'How it differs from riichi'), point: S('役→番、8点縛り、リーチ・ドラなし', 'Fan instead of yaku, 8-point minimum, no riichi or dora'),
    stages: [{ pos: { me: '123m 456m 79p 23s 5s E N P' }, end: 'stop', steps: [
      info('チュンパイだよ！ 国標麻将（中国麻雀）は、リーチ麻雀を知っていればすぐ遊べる。牌も、引いて捨てるのも、4面子＋1雀頭の上がりの形も同じなんだ。',
        'Chuntile here! If you know riichi mahjong, you can play this right away: the tiles, draw-and-discard and the four-sets-and-a-pair win are all the same.'),
      info('ちがいのいちばん大きなところ。「役」のかわりに81の「番（ファン）」があって、上がった手の番の点を足して8点以上ないと上がれない。これを「8点縛り」というよ。',
        'The biggest difference: instead of yaku there are 81 "fan". Add up the points of the fan in your hand — you can only win with 8 or more. That is the 8-point minimum.'),
      info('それから、リーチもドラも裏ドラもない。点はぜんぶ番から。そのかわり、花牌（春夏秋冬・梅蘭竹菊）が8枚入っていて、1枚1点になる。',
        'There is no riichi, no dora, no ura-dora: every point comes from fan. Instead there are 8 flower tiles (seasons and plants), worth 1 point each.'),
      quiz(S('国標麻将で上がるのに必要なのは？', 'What do you need to win here?'),
        [S('役が1つ以上', 'At least one yaku'), S('番の合計が8点以上', 'Fan worth 8 points or more'), S('リーチをかけること', 'Declaring riichi')], 1,
        S('そのとおり！ 番を足して8点。花牌はこの8点には数えないよ。', 'Right! 8 points of fan. Flowers don\'t count toward those 8.'),
        S('ざんねん。「役」も「リーチ」もないんだ。番の合計が8点以上で上がれるよ。', 'Not quite: there is no yaku and no riichi. You need fan worth 8 points or more.')),
      info('親（東家）でも点数は同じで、上がっても連荘しない。毎局、親は次の人に回って、東南西北の4圏・16局で1試合だよ。',
        'The dealer scores the same as everyone and never repeats: the deal moves on every hand, and a match is four wind rounds, 16 hands.'),
      info('フリテンもない！ 自分が捨てた牌でも、ほかの人が捨てればロンできる。ただし同じ牌で何人もロンしたときは、捨てた人の下家に近い1人だけが上がれる（頭ハネ）。',
        'No furiten either: you can ron a tile even if you discarded it yourself. If several players ron the same tile, only the one nearest after the discarder wins.'),
      quiz(S('リーチ麻雀にあって、国標麻将にないものは？', 'Which of these does riichi mahjong have but this game does not?'),
        [S('チー・ポン', 'Chi and pon'), S('リーチとドラ', 'Riichi and dora'), S('ツモとロン', 'Tsumo and ron')], 1,
        S('正解！ チー・ポン・カン、ツモ・ロンはあるけど、リーチとドラはないんだ。', 'Right! Calls, tsumo and ron are all here — riichi and dora are not.'),
        S('それはあるよ。ないのはリーチとドラ（裏ドラ・赤ドラも）だよ。', 'That one is here too. What\'s missing is riichi and dora (no ura or red fives).')),
      quiz(S('自分が前に捨てた牌を、別の人が捨てたら？', 'Someone discards a tile you discarded earlier. Can you ron it?'),
        [S('ロンできる', 'Yes'), S('フリテンなのでロンできない', 'No, that\'s furiten')], 0,
        S('そう、フリテンはないからロンできる。安心して待ちを変えていいよ。', 'Yes — there is no furiten, so you can change waits freely.'),
        S('リーチ麻雀ならそうだけど、国標麻将にフリテンはないんだ。ロンできるよ。', 'In riichi it would be, but there is no furiten here. You can ron.')),
      info('もう1つ大事なのが点のやりとり。上がった人は、全員から「基本の8点」をもらい、さらにロンなら捨てた人から番の点、ツモなら全員から番の点をもらうよ。くわしくは「点の払い方」の章で！',
        'One more: payments. The winner gets a base 8 points from everyone, plus the fan points from the discarder on a ron, or from everyone on a tsumo. More in the "Payments" chapter!'),
      { k: 'task', on: 'turn', say: S('では、いらない牌を1枚捨ててみよう。ひとりぼっちの字牌［E N P］のどれかがいいね。', 'Now discard a tile you don\'t need — one of the lone honours [E N P] is a good choice.'), ok: { d: 'E N P' },
        good: S('いいね！ ここからは、リーチ麻雀とちがうところを1つずつ見ていこう。', 'Nice! Next we\'ll look at the differences one by one.'),
        bad: S('その牌はほかの牌とつながっているよ。字牌のどれかにしよう。', 'That tile connects with others. Pick one of the honours.') },
    ] }] },
  // ---------------------------------------------------------------- 2 牌と花牌
  { id: 'g2', kind: 'rule', title: S('144枚の牌と花牌', '144 tiles and the flowers'), point: S('花牌8枚は1枚1点、8点には数えない', '8 flowers, 1 point each — not part of the 8'),
    stages: [{ pos: { me: '234m 567m 345p 6s 78s W N', fl: 2 }, end: 'stop', steps: [
      info('牌は萬子・筒子・索子が1〜9、字牌が東南西北・白發中。ここまではリーチ麻雀と同じで136枚。国標麻将はこれに花牌が8枚入って144枚になるよ。',
        'Characters, dots and bamboo 1–9 plus the winds and dragons: 136 tiles, the same as riichi. Add the 8 flowers and you have 144.'),
      info('花牌は春夏秋冬と梅蘭竹菊。引いたらすぐ自分の横に表にして出し、山のうしろから1枚引き直す。手牌には入らないよ。あなたの名札の横の2枚がそれ。',
        'Flowers: the four seasons and four plants. When you draw one, put it face up beside you and draw a replacement from the back of the wall. It never stays in your hand — the two by your name plate are yours.', ['#mePanel .gb-fl']),
      quiz(S('花牌は1枚何点？', 'How many points is a flower worth?'), [S('0点', '0'), S('1点', '1'), S('2点', '2')], 1,
        S('そう、1枚1点。和了したときに、番の点にあとから足すよ。', 'Yes, 1 point each, added after the fan when you win.'),
        S('おしい。花牌は1枚1点だよ。', 'Close — each flower is 1 point.')),
      quiz(S('花牌を4枚持っていて、手の番が6点。上がれる？', 'You hold 4 flowers and your hand has 6 points of fan. Can you win?'),
        [S('上がれる（6＋4＝10点）', 'Yes (6 + 4 = 10)'), S('上がれない（8点は番だけで数える）', 'No (the 8 counts fan only)')], 1,
        S('正解！ 8点縛りは花牌を除いた番だけで数えるんだ。花牌は上がれたときのおまけ。', 'Right! The 8-point minimum counts fan only. Flowers are a bonus once you can win.'),
        S('ここが落とし穴。8点縛りは花牌を数えない番だけで見るよ。6点ではまだ上がれない。', 'That\'s the trap: the 8 points count fan only, not flowers. 6 isn\'t enough.')),
      { k: 'task', on: 'turn', say: S('西と北がひとりぼっち。どちらかを捨てよう。', 'West and North are both alone. Discard one of them.'), ok: { d: 'W N' },
        good: S('ばっちり。手が進んでいくよ。', 'Good — the hand moves on.'), bad: S('その牌は面子の一部だよ。［W N］のどちらかにしよう。', 'That one is part of a set. Pick [W N].') },
    ] }] },
  // ---------------------------------------------------------------- 3 上がりの形
  { id: 'g3', kind: 'rule', title: S('上がりの形', 'Winning shapes'), point: S('4面子1雀頭と、七対・十三幺・全不靠・組合龍', 'Four sets and a pair, plus seven pairs and the special hands'),
    stages: [
      { pos: { me: '234m 678m 345p 456s 9s 1z'.replace('1z', 'E'), draws: { 0: ['9s'] }, script: { 1: ['N'], 2: ['W'], 3: ['S'] } }, end: 'hand', steps: [
        info('上がりの基本はリーチ麻雀と同じ。順子か刻子を4つ、雀頭（同じ牌2枚）を1つ、ぜんぶで14枚。', 'The basic win is the same as in riichi: four sets (chows or pungs) and a pair, 14 tiles.'),
        info('ほかに特別な形が4つある。七対（7つの対子、24点）、十三幺（一九字牌13種、88点）、全不靠・組合龍（147・258・369を色ちがいでばらばらに集める形）。くわしくは番種図鑑で！',
          'There are four special shapes too: seven pairs (24 pts), thirteen orphans (88), and the "knitted" hands that collect 147, 258 and 369 in different suits. See the fan list for details!'),
        { k: 'task', on: 'turn', say: S('いまの手は、雀頭がまだない形。東を捨てて、九索が来るのを待とう。', 'This hand has no pair yet. Discard the East and wait for a 9 bamboo.'), ok: { d: 'E' },
          good: S('これで九索待ちの聴牌。', 'Now you\'re waiting on the 9 bamboo.'), bad: S('ほかの牌はもう面子になっているよ。東を捨てよう。', 'The others are already sets. Discard the East.') },
        { k: 'task', on: 'turn', say: S('九索が来た！ 雀頭ができて上がりの形。番は足りるかな？ 「ツモ」を押してみよう。', 'The 9 bamboo! Now you have a pair. Are there enough fan? Press Tsumo.'), ok: { act: 'hu' },
          good: S('上がり！ 結果の画面で、どの番がついたか見てみよう。', 'A win! Let\'s see which fan it scored.') },
        { k: 'result', say: S('三色三歩高（萬234・筒345・索456、色ごとに1つずつずれた順子）6点、門前のツモで不求人4点、平和2点、単騎待ちの単釣将1点で13点。形がそろっても、点が足りるかを数えるのが国標麻将なんだ。',
          'Mixed Shifted Chows (234, 345, 456 across the suits) 6, a concealed tsumo 4, All Chows 2 and a single wait 1: 13. Even with a complete shape, you always check the points.') },
      ] },
    ] },
  // ---------------------------------------------------------------- 4 8点縛り
  { id: 'g4', kind: 'rule', title: S('8点縛りで上がる', 'Winning with 8 points'), point: S('8点未満の待ちはパス', 'Pass on a wait worth less than 8'),
    stages: [{ pos: { me: '123m 456m 78m 234s 99p', first: 3, script: { 3: ['6m'], 1: ['9m'] }, draws: { 0: ['N'] }, avoid: '6m 9m' }, end: 'hand', steps: [
      info('あなたの手は［123m 456m 78m 234s 99p］。六萬か九萬で上がれる聴牌だね。でも点がちがう！', 'Your hand [123m 456m 78m 234s 99p] waits on 6 or 9 characters — but the points differ!', ['hand']),
      info('九萬なら萬子の123・456・789がそろって「清龍」16点。六萬だと清龍にならず、門前清2・平和2・連六1で5点しかない。', 'With the 9 you complete 123-456-789 in one suit: Pure Straight, 16 points. With the 6 there is no straight: only 5 points.'),
      { k: 'task', on: 'claim', say: S('左の人が六萬を捨てた。ロンもできそうに見えるけど…5点では上がれない。「パス」しよう。', 'Left player discards a 6 characters. It looks like a win, but it\'s only 5 points. Press Pass.'), ok: { act: 'pass' },
        good: S('えらい！ 8点未満で上がりを宣言すると「誤和了」で、ほかの3人に10点ずつ払う罰になるんだ。', 'Well done! Declaring a win under 8 points is a false win: you pay 10 points to each of the others.'),
        bad: S('それは5点の上がり。8点に足りないので、パスして九萬を待とう。', 'That would be 5 points — not enough. Pass and wait for the 9.') },
      { k: 'task', on: 'turn', say: S('引いた北はいらないね。捨てよう。', 'You drew a North you don\'t need. Discard it.'), ok: { d: 'N' }, good: S('九萬を待とう。', 'Now wait for the 9.'), bad: S('北を捨てよう。聴牌をくずさないように！', 'Discard the North — don\'t break your ready hand!') },
      { k: 'task', on: 'claim', say: S('右の人が九萬を捨てた！ 清龍の16点。ロンしよう！', 'The right player discards the 9 characters! Pure Straight, 16 points. Ron!'), ok: { act: 'hu' }, good: S('上がり！', 'A win!'), bad: S('これは16点ある上がり。「ロン」を押そう。', 'This one is worth 16 — press Ron.') },
      { k: 'result', say: S('清龍16＋門前清2＋平和2＝20点。同じ聴牌でも、上がる牌で点がまったくちがう。待ちの点を見るのが国標麻将のコツだよ。', 'Pure Straight 16 + Concealed 2 + All Chows 2 = 20. The same ready hand can be worth very different points — always check your waits.') },
    ] }] },
  // ---------------------------------------------------------------- 5 番の数え方
  { id: 'g5', kind: 'rule', title: S('番の数え方', 'Counting fan'), point: S('番を足す。含まれる番は数えない', 'Add the fan; skip the ones already implied'),
    stages: [{ pos: { me: '123m 123p 12s 456p 99s E', draws: { 0: ['3s'] } }, end: 'hand', steps: [
      info('番は、手に当てはまるものを全部足すのが基本。たとえば［123m 123p 123s］は「三色三同順」8点。ここに「平和」2点、「門前清」2点がついたら12点だよ。', 'Add every fan that fits. [123m 123p 123s] is Mixed Triple Chow, 8 points; add All Chows 2 and Fully Concealed 2 and you have 12.'),
      info('ただし、大きな番に必ず含まれる小さな番は数えない。清一色（24点）に「無字」（字牌なし、1点）は足さない、みたいにね。番種図鑑の各番の説明に書いてあるよ。', 'But a small fan that a bigger one always includes isn\'t added: Full Flush (24) doesn\'t also score No Honors (1). The fan list says which.'),
      quiz(S('三色三同順（8点）と平和（2点）と門前清（2点）。合計は？', 'Mixed Triple Chow (8) + All Chows (2) + Fully Concealed (2). Total?'), [S('8点', '8'), S('10点', '10'), S('12点', '12')], 2,
        S('そう、足し算で12点。', 'Yes — just add them: 12.'), S('全部足すよ。8＋2＋2＝12点。', 'Add them all: 8 + 2 + 2 = 12.')),
      { k: 'task', on: 'turn', say: S('東を捨てて、三索を待とう。', 'Discard the East and wait for the 3 bamboo.'), ok: { d: 'E' }, good: S('三索で三色三同順！', 'A 3 bamboo makes the triple chow!'), bad: S('東を捨てよう。', 'Discard the East.') },
      { k: 'task', on: 'turn', say: S('三索が来た！ ツモしよう。', 'There\'s the 3 bamboo! Tsumo.'), ok: { act: 'hu' }, good: S('上がり！ 内訳を見てみよう。', 'A win! Let\'s look at the breakdown.') },
      { k: 'result', say: S('三色三同順8・不求人4・平和2・連六1・辺張1で16点。門前でツモると「門前清」2点のかわりに「不求人」4点になるよ。', 'Mixed Triple Chow 8, Self-drawn concealed 4, All Chows 2, Short Straight 1, Edge Wait 1: 16. A concealed tsumo scores 4 instead of Fully Concealed\'s 2.') },
    ] }] },
  // ---------------------------------------------------------------- 6 よく使う番
  { id: 'g6', kind: 'rule', title: S('よく使う番', 'Fan you\'ll use a lot'), point: S('6〜8点の番を組み合わせて8点に', 'Combine 6- to 8-point fan to reach 8'),
    stages: [{ pos: { me: '123m 345m 789m 2p EE PP' }, end: 'stop', steps: [
      info('8点に届くよく出る番を覚えよう。8点：三色三同順［123m 123p 123s］・花龍（萬筒索で123・456・789をばらばらに）。6点：混一色（1色＋字牌）・碰碰和（刻子4つ）・五門斉（萬筒索風三元を全部使う）・全求人（4つ鳴いて単騎ロン）。',
        'Common fan that reach 8: 8 points — Mixed Triple Chow, Mixed Straight (123, 456, 789 across the suits). 6 points — Half Flush, All Pungs, All Types, Melded Hand.'),
      info('6点の番は、もう1つ2点の番（門前清・箭刻など）がつけば8点。だから「6点の番＋何か」で考えるのが近道だよ。', 'A 6-point fan plus any 2-point fan (Fully Concealed, a dragon pung…) makes 8. Think "6 + something".'),
      quiz(S('いちばん点が大きいのは？', 'Which is worth the most?'), [S('混一色', 'Half Flush'), S('清一色', 'Full Flush'), S('碰碰和', 'All Pungs')], 1,
        S('清一色は24点！ 1色だけで作るから難しいぶん大きい。', 'Full Flush is 24! Harder, so bigger.'), S('混一色・碰碰和は6点。清一色は24点だよ。', 'Half Flush and All Pungs are 6. Full Flush is 24.')),
      { k: 'task', on: 'turn', say: S('萬子と字牌が多い手。「混一色」を目指して、ちがう色の牌を捨てよう。', 'Mostly characters and honours. Go for Half Flush: discard the off-suit tile.'), ok: { d: '2p' },
        good: S('正解！ 萬子と字牌だけになれば混一色6点。白の刻子（箭刻2点）がつけば8点だよ。', 'Right! Characters and honours only make Half Flush, 6; a pung of White adds 2 more — 8.'),
        bad: S('混一色は「1色＋字牌」。ちがう色の［2p］を捨てよう。', 'Half Flush is one suit plus honours. Discard the off-suit [2p].') },
    ] }] },
  // ---------------------------------------------------------------- 7 鳴き
  { id: 'g7', kind: 'rule', title: S('チー・ポン・カン', 'Chi, pon and kong'), point: S('チーは左の人から。鳴いても8点を', 'Chi only from the left; keep 8 points after calling'),
    stages: [{ pos: { me: '123p 789s 23s 5s FF E N', first: 3, script: { 3: ['F'] }, avoid: 'F' }, end: 'stop', steps: [
      info('鳴き方はリーチ麻雀と同じ。チーは左の人（上家）の捨て牌だけ、ポン・カンはだれの捨て牌でもできる。', 'Calling works like riichi: chi only from the player on your left, pon and kong from anyone.'),
      info('気をつけたいのは、鳴くと「門前清」（2点）や「不求人」（4点）がなくなること。鳴いたあとでも8点が作れるかを考えてから鳴こう。', 'Careful: calling loses Fully Concealed (2) and Self-drawn (4). Call only if you can still make 8.'),
      { k: 'task', on: 'claim', say: S('左の人が發を捨てた。發は対子。ポンすると「箭刻」2点がつくよ。ポンしよう！', 'The left player discards a Green Dragon — you have a pair. A pung of dragons is worth 2. Pon!'), ok: { act: 'pon' },
        good: S('ポン！ 發の刻子ができた。', 'Pon! A pung of Green Dragons.'), bad: S('ここはポンしよう。發の刻子で箭刻2点。', 'Pon here — a dragon pung is 2 points.') },
      { k: 'task', on: 'turn', say: S('鳴いたら1枚捨てる。ひとりぼっちの［E N］のどちらかを。', 'After a call you discard one. Pick one of the lone [E N].'), ok: { d: 'E N' }, good: S('いいね。', 'Good.'), bad: S('［E N］のどちらかを捨てよう。', 'Discard [E] or [N].') },
      quiz(S('あなたの下家（右の人）の捨て牌でチーできる？', 'Can you chi a tile discarded by the player on your right?'), [S('できる', 'Yes'), S('できない', 'No')], 1,
        S('そう、チーは左の人（上家）からだけ。', 'Right — chi only from the player on your left.'), S('チーは上家（左の人）からだけだよ。ポンならだれからでもOK。', 'Chi only works from your left. Pon works from anyone.')),
    ] }] },
  // ---------------------------------------------------------------- 8 点の払い方
  { id: 'g8', kind: 'rule', title: S('点の払い方', 'Payments'), point: S('全員から8点、＋番の点', '8 from everyone, plus the fan'),
    stages: [{ pos: { me: '123m 456m 789p 22s 34s E' }, end: 'stop', steps: [
      info('上がった人は、ほかの3人から基本の8点ずつもらう。そのうえに、ロンなら捨てた人から番の点を、ツモなら3人全員から番の点をもらうよ（花牌の点も番の点に足す）。',
        'The winner gets a base 8 from each of the three others. On top, the discarder pays the fan points on a ron; on a tsumo all three pay them (flowers are added to the fan points).'),
      quiz(S('12点の手を、右の人からロン。右の人が払うのは？', 'You ron a 12-point hand off the right player. How much does he pay?'), [S('12点', '12'), S('20点', '20'), S('36点', '36')], 1,
        S('正解！ 12＋8＝20点。ほかの2人は8点ずつで、合計36点もらえる。', 'Right! 12 + 8 = 20. The other two pay 8 each, so you get 36 in all.'), S('捨てた人は番の点＋基本の8点。12＋8＝20点だよ。', 'The discarder pays the fan plus the base 8: 12 + 8 = 20.')),
      quiz(S('10点の手をツモ。ほかの1人が払うのは？', 'You tsumo a 10-point hand. How much does each other player pay?'), [S('8点', '8'), S('10点', '10'), S('18点', '18')], 2,
        S('そう、3人とも10＋8＝18点。合計54点！', 'Yes, all three pay 10 + 8 = 18 — 54 in total!'), S('ツモは3人全員が番の点＋8点。10＋8＝18点だよ。', 'On a tsumo everyone pays fan + 8: 10 + 8 = 18.')),
      quiz(S('8点に足りないのに上がりを宣言したら？', 'What if you declare a win with less than 8 points?'), [S('ほかの3人に10点ずつ払う', 'You pay 10 to each of the others'), S('何も起きない', 'Nothing happens'), S('ゲームが終わる', 'The game ends')], 0,
        S('正解。「誤和了」の罰で30点の損。しかもその局はもう上がれない。', 'Right: a false win costs 30, and you can\'t win that hand any more.'), S('「誤和了」になって、ほかの3人に10点ずつ払う罰があるよ。', 'It\'s a false win: you pay 10 to each of the others.')),
      { k: 'task', on: 'turn', say: S('東を捨てて、手を進めよう。', 'Discard the East to move on.'), ok: { d: 'E' }, good: S('これで点の払い方もばっちり。', 'Now you know the payments too.'), bad: S('東を捨てよう。', 'Discard the East.') },
    ] }] },
  // ---------------------------------------------------------------- 9 実戦へ
  { id: 'g9', kind: 'rule', title: S('実戦にチャレンジ', 'Try a real hand'), point: S('8点の作戦を立てて上がる', 'Plan your 8 points and win'), coach: true,
    stages: [{ pos: { me: '123m 456p 789s 4p 66p W N', draws: { 0: ['3p'] }, script: { 1: ['S'], 2: ['E'], 3: ['C'] }, avoid: '2p 5p' }, end: 'hand', steps: [
      info('最後は1局通して打ってみよう。右上の「コーチ」が、目指す番と聴牌までの枚数を教えてくれるよ。', 'To finish, play a hand through. The Coach at the top right shows the fan to aim for and how far you are from ready.', ['#coach']),
      info('いまの手は［123m 456p 789s］がもうある。萬筒索で123・456・789なので「花龍」8点の形！ あとは［4p 66p］で1面子と雀頭を作ればいい。', 'You already have [123m 456p 789s] — 123, 456, 789 across the three suits: Mixed Straight, 8 points! Now make one more set and a pair with [4p 66p].'),
      { k: 'task', on: 'turn', say: S('花龍に使わない字牌［W N］のどちらかを捨てよう。', 'Discard one of the honours you don\'t need, [W N].'), ok: { d: 'W N' }, good: S('いいね。', 'Good.'), bad: S('花龍の牌は残そう。［W N］から捨てて。', 'Keep the straight tiles. Discard [W] or [N].') },
      { k: 'task', on: 'turn', say: S('三筒を引いて［3p 4p］になった。もう1枚の字牌も捨てると聴牌だよ。', 'You drew a 3 dots: now [3p 4p]. Discard the other honour and you\'re ready.'), ok: { d: 'W N' },
        good: S('二筒・五筒の両面待ち。どちらで上がっても花龍の8点以上！', 'Waiting on 2 or 5 dots — either way at least 8 for the straight!'), bad: S('［3p 4p］は待ちになる大事な牌。残りの字牌を捨てよう。', '[3p 4p] make your wait. Discard the remaining honour.') },
    ] }] },
];
// 聴牌のあとは CPU に二筒を捨てさせて上がる（g9）
RULES[8].stages[0].pos.script[2] = ['E', '2p'];
RULES[8].stages[0].steps.push({ k: 'task', on: 'claim', say: S('二筒が出た！ ロンしよう。', 'A 2 dots! Ron!'), ok: { act: 'hu' }, good: S('上がり！', 'A win!'), bad: S('花龍で8点以上。ロンしよう！', 'Mixed Straight, 8 or more — ron!') },
  { k: 'result', say: S('花龍8点に門前清・平和などが足されたね。これでルールコースは修了！ レッスンで番の狙い方をもっと練習しよう。', 'Mixed Straight 8 plus more. You\'ve finished the rules course! Practise aiming for fan in the lessons.') });

const CATS = [
  { id: 'plan', name: S('番の狙い方', 'Aiming for fan'), desc: S('手に合った8点の番を選ぶ', 'Pick the 8-point fan your hand suits') },
  { id: 'eff', name: S('手の進め方', 'Building the hand'), desc: S('早く聴牌する牌の選び方', 'Reach ready faster') },
  { id: 'count', name: S('点を数える', 'Counting points'), desc: S('和了の点を数える', 'Count the points of a win') },
  { id: 'wait', name: S('待ちと8点', 'Waits and 8 points'), desc: S('8点以上で上がれる待ちを残す', 'Keep waits that score 8') },
  { id: 'call', name: S('鳴きの判断', 'When to call'), desc: S('鳴くか、門前で進めるか', 'Call or stay concealed') },
  { id: 'pay', name: S('点のやりとり', 'Payments'), desc: S('払う点・もらう点', 'Who pays what') },
];
const drills = () => window.GBLessonDrills || [];
const all = () => RULES.concat(drills());
function find(id) { return all().find(x => x.id === id) || null; }
function after(id) { const L = all(), i = L.findIndex(x => x.id === id); return i >= 0 && i + 1 < L.length ? L[i + 1].id : null; }
function nextOpen(rec) { const L = all(); const x = L.find(y => !(rec[y.id] && rec[y.id].pass)); return (x || L[0]).id; }
window.GBLessonData = { RULES, CATS, find, after, nextOpen, all, lessons: drills };
if (typeof module !== 'undefined' && module.exports) module.exports = window.GBLessonData;
})();
