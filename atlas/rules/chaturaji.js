/* =====================================================================
   チャトラジ rules — a guided tour on the 3D table (the board and pieces chosen in the portal, atlas/models/chaturaji.js),
   told by the guide マユラン / Mayuran (a peacock — India's bird, whose head crowns the boats' prows; the Lv.4–6 boss of
   atlas/npc/roster.js). Steps: hello · the four armies (tap your partner's king) · the dice pick the piece · king · elephant ·
   horse · boat · pawn · taking kings · the boat triumph · the throne · play. You are red, in front of you; every task is checked
   by the game's own rules (../chaturaji/engine.js).
   Contract: AtlasRules.chaturaji = { start(ctx) → { stop(), panel } }; ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/boss-chaturaji-2-0.webp?v=c2', GUIDE0 = '../images/atlas/av/peacock-0.webp';
  const NAME = { ja: 'マユラン', en: 'Mayuran', zh: '孔雀兰兰', 'zh-TW': '孔雀蘭蘭', ko: '마유란', es: 'Mayuran', fr: 'Mayuran', pt: 'Mayuran', de: 'Mayuran', ru: 'Маюран', tr: 'Mayuran', id: 'Mayuran', hi: 'मयूरन', ar: 'مايوران' };
  const K = 1, EL = 2, HO = 3, BO = 4, PA = 5;
  // squares as you see them (c = a..h, r = 1..8 from your side) → the engine's (red sits on the h-file)
  const V = (c, r) => (r * 0 + c) * 8 + (7 - r);   // = E.sq(7 − r, c): rank c, file 7 − r
  const STEPS = [
    { full: 1 },
    { full: 1, act: 'team' },
    { pcs: 'home', extra: [[5, 6, 2, PA], [1, 6, 0, PA]], dice: [3, 4], act: 'kind' },
    { pcs: [[3, 2, 3, K], [4, 3, 0, PA], [1, 1, 3, PA], [6, 6, 0, K], [6, 1, 2, K]], dice: [5, 5], act: 'cap', only: [[3, 2]] },
    { pcs: [[1, 1, 3, EL], [1, 6, 2, HO], [3, 0, 3, K], [6, 6, 2, K], [0, 6, 0, K], [4, 1, 0, PA]], dice: [4, 4], act: 'cap', only: [[1, 1]] },
    { pcs: [[2, 2, 3, HO], [2, 3, 3, PA], [3, 3, 3, PA], [1, 3, 3, PA], [3, 4, 2, EL], [3, 0, 3, K], [6, 6, 2, K], [0, 6, 0, K]], dice: [3, 3], act: 'cap', only: [[2, 2]] },
    { pcs: [[2, 1, 3, BO], [3, 2, 3, PA], [4, 3, 0, HO], [3, 0, 3, K], [6, 6, 2, K], [0, 6, 0, K]], dice: [2, 2], act: 'cap', only: [[2, 1]] },
    { pcs: [[3, 4, 3, PA], [3, 5, 0, PA], [4, 5, 2, BO], [3, 0, 3, K], [6, 6, 2, K], [0, 6, 0, K]], dice: [5, 5], act: 'cap', only: [[3, 4]] },
    { pcs: [[1, 0, 3, EL], [1, 5, 0, K], [0, 5, 0, PA], [3, 0, 3, K], [6, 6, 2, K], [4, 0, 3, BO], [2, 6, 0, EL]], dice: [4, 2], act: 'king' },
    { raw: [[2, 2, 0, BO], [2, 3, 1, BO], [3, 3, 2, BO], [5, 4, 3, BO], [7, 1, 3, K], [0, 6, 1, K], [6, 7, 2, K], [1, 0, 0, K]], dice: [2, 2], act: 'boat', only: 'raw:5,4', star: [[2, 2], [3, 2], [2, 3], [3, 3]] },
    { raw: [[1, 3, 3, K], [0, 5, 1, EL], [1, 6, 1, PA], [6, 6, 2, K], [2, 0, 0, K]], dice: [5, 5], act: 'throne', only: 'raw:1,3', star: 'throne1' },
    { full: 1, last: true },
  ];
  const TXT = {
    ja: { next: 'つぎへ', back: 'もどる', start: '対局してみる', again: 'もういちど', tap: '光っているところをタップ', own: '光っている赤い駒をタップしてね', nope: 'あれれ？ そこには行けないみたい…', want: 'お題の手をさがしてね', s: [
      { say: 'ケーン！ あ、ちがった、こんにちは！ インドの孔雀の<b>マユラン</b>です。千年前の4人のチェス<b>チャトラジ</b>を教えるね。えーっと、メモはどこだっけ… あった、羽根の間に！' },
      { say: 'きみは手前の<b>赤</b>。向かいの<b>緑</b>が味方で、左右の<b>黒</b>と<b>黄</b>が相手だよ。<b>味方の王</b>（日がさの駒）をタップしてみて。', done: 'そうそう、緑の王が相棒！ 2人で相手の王を追いかけるの。わたしも昔は… 何の話だっけ？' },
      { say: '動かす駒は<b>サイコロ</b>が決めるよ。2＝舟、3＝馬、4＝象、5＝王か歩兵。今は<b>3と4</b>。光っている<b>馬か象</b>を動かしてみて。', done: 'じょうず！ 目1つで1回。光らない駒は、今はお昼寝中ってこと。' },
      { say: '<b>王</b>は縦・横・斜めに<b>1マス</b>。チェックはないから、王もふつうに取られちゃう。王で<b>黒の歩兵</b>を取ってみて。', done: 'パクッ！ 歩兵は1点。点数で勝負が決まることもあるんだよ。…たぶん。いや、ほんとに。' },
      { say: '<b>象</b>は縦か横にどこまでも走るよ。遠くの<b>黄の馬</b>を取ってみて。途中に駒があったら止まるからね。', done: 'ドドーン！ 象はいちばん強い駒。わたしも一度乗ろうとして、落っこちたっけ。' },
      { say: '<b>馬</b>は2マス進んで1マス横へ<b>跳ぶ</b>の。前の壁なんて関係なし。<b>黄の象</b>を取ってみて。', done: 'ぴょーん！ 囲まれても跳んで出られるのが馬のいいところ。わたしは跳ぶと羽根が抜けるけど。' },
      { say: '<b>舟</b>は斜めに<b>ちょうど2マス</b>跳ぶよ。間の駒は跳び越えてOK。<b>黒の馬</b>を取ってみて。', done: 'すいっ。舟の先に孔雀の頭がついてるでしょ？ あれ、わたしの親せき…かもしれない。' },
      { say: '<b>歩兵</b>は前へ1マス。でも取るのは<b>斜め前</b>だけ。<b>黄の舟</b>を取ってみて。', done: 'おみごと！ 歩兵が向こうの端に着くと、別の駒に変身することもあるよ。' },
      { say: '相手の<b>王を取る</b>と、その軍はもう動けないの。相手の王を<b>2つとも</b>取れば勝ち！ 4と2が出たよ。<b>黒の王</b>を取ってみて。', done: '黒はもう動けない！ あとは黄の王だけ。…あれ、わたし今どっちの味方だっけ？ 赤だった！' },
      { say: 'とっておきの<b>舟の勝利</b>。4つの舟で<b>2×2の四角</b>を作ると、中の相手の舟がまとめて沈むよ。光る四角を完成させて！', done: 'ヴリハンナウカ！ 黒と黄の舟が一度に沈んだ。舌をかみそうな名前だけど、すごいでしょ？' },
      { say: '味方の王が取られたら、きみの王を<b>味方の玉座</b>（王の最初のマス）へ。すると味方の軍も動かせるよ。光る玉座へ王を進めて！', done: '即位おめでとう！ これで緑の軍もきみの指揮。わたしにも王冠… あ、とさかがあったね。' },
      { say: 'これで遊べるよ！ サイコロの目をよく見て、王を守って、相手の王をねらってね。じゃあ出発！ …えっと、出口はどっちだっけ？' },
    ] },
    en: { next: 'Next', back: 'Back', start: 'Play a game', again: 'Again', tap: 'Tap what is glowing', own: 'Tap a glowing red piece', nope: 'Oops? I don’t think it can go there…', want: 'Find the move I asked for', s: [
      { say: 'Kee-aw! Oh — I mean, hello! I’m <b>Mayuran</b>, a peacock from India. Let me teach you <b>Chaturaji</b>, a thousand-year-old chess for four. Now where did I put my notes… ah, under a feather!' },
      { say: 'You are <b>red</b>, in front. <b>Green</b>, opposite, is your partner; <b>black</b> and <b>yellow</b> at the sides are the enemy. Tap your <b>partner’s king</b> (the one with the parasol).', done: 'That’s it — green’s king is your buddy. Together you chase the enemy kings. I once chased… hmm, what was I saying?' },
      { say: 'The <b>dice</b> pick the piece: 2 = boat, 3 = horse, 4 = elephant, 5 = king or pawn. You threw <b>3 and 4</b>: move a glowing <b>horse or elephant</b>.', done: 'Nice! One die, one move. Pieces that don’t glow are just having a nap.' },
      { say: 'The <b>king</b> steps <b>one square</b> any way. No check here: kings get taken like anyone else. Take the <b>black pawn</b> with your king.', done: 'Gulp! A pawn is 1 point. Points can decide a game. Probably. No — really, they can.' },
      { say: 'The <b>elephant</b> runs straight as far as it likes. Take the far <b>yellow horse</b> — a piece in the way would stop it.', done: 'Boom! The elephant is the strongest piece. I tried to ride one once and fell off.' },
      { say: 'The <b>horse</b> leaps two squares and one aside, over anything. Take the <b>yellow elephant</b>.', done: 'Boing! Boxed in or not, a horse just hops out.' },
      { say: 'The <b>boat</b> jumps <b>exactly two squares</b> diagonally, over whatever sits between. Take the <b>black horse</b>.', done: 'Swish. The boat’s prow is a peacock’s head — a relative of mine… maybe.' },
      { say: 'The <b>pawn</b> steps one square forward but takes only <b>diagonally forward</b>. Take the <b>yellow boat</b>.', done: 'Splendid! A pawn reaching the far edge may even become another piece.' },
      { say: 'Take an enemy <b>king</b> and that army stops moving. Take <b>both</b> enemy kings to win! You threw 4 and 2: take the <b>black king</b>.', done: 'Black is frozen. Only yellow’s king is left — victory feathers ahead!' },
      { say: 'My favourite: the <b>boat triumph</b>. Four boats in a <b>2×2 square</b> sink the enemy boats in it at once. Close the glowing square!', done: 'Vrihannauka! Black’s and yellow’s boats sink together. How glamorous!' },
      { say: 'If your partner’s king falls, step your king onto your <b>partner’s throne</b> (its king’s first square) and lead that army too. Go to the glowing throne!', done: 'Long live the king! Green’s army is yours to lead now.' },
      { say: 'You’re ready! Watch the dice, guard your king and go for theirs. Feathers out — to battle!' },
    ] },
    zh: { next: '下一步', back: '返回', start: '开始对局', again: '再来一次', tap: '点击发光的地方', own: '点击发光的红子吧', nope: '咦？好像走不到那里…', want: '找找题目要的那一步', s: [
      { say: '咯咯！我是<b>孔雀兰兰</b>，来自印度的孔雀。今天教你千年前的四人象棋<b>恰图拉吉</b>。展开羽毛好好听吧。' },
      { say: '你是近端的<b>红方</b>。对面的<b>绿方</b>是盟友，左右的<b>黑方</b>和<b>黄方</b>是对手。点一下<b>盟友的王</b>（带华盖的棋子）。', done: '对，绿王就是你的搭档。两人一起围猎敌王，像我的羽毛一样整齐。' },
      { say: '走哪种子由<b>骰子</b>决定：2＝舟，3＝马，4＝象，5＝王或兵。现在是<b>3和4</b>，走一个发光的<b>马或象</b>。', done: '真棒！一个点数走一步。不发光的子现在不能动。' },
      { say: '<b>王</b>横竖斜走<b>一格</b>。这里没有将军，王也会吃子和被吃。用王吃掉<b>黑兵</b>吧。', done: '咔嚓！兵值1分，分数也可能决定胜负。' },
      { say: '<b>象</b>横竖直行任意格，是大力士。吃掉远处的<b>黄马</b>，路上有子就会停下哦。', done: '轰隆！象是最强的子，仅次于我。' },
      { say: '<b>马</b>走两格再横一格，<b>跳</b>过去。兵墙挡不住。吃掉<b>黄象</b>吧。', done: '嘣！被围住也能跳出去，这就是马。' },
      { say: '<b>舟</b>斜着跳<b>恰好两格</b>，中间有子也没关系。吃掉<b>黑马</b>吧。', done: '嗖～舟头是孔雀头，是我的亲戚呢。' },
      { say: '<b>兵</b>向前走一格，但只能<b>斜前方</b>吃子。吃掉<b>黄舟</b>吧。', done: '漂亮！兵走到对边，还可能变成别的子。' },
      { say: '吃掉敌<b>王</b>，那支军队就不能动了。吃掉<b>两个</b>敌王就赢！掷出4和2，吃掉<b>黑王</b>吧。', done: '黑方动不了了，只剩黄王！胜利的羽毛就在眼前。' },
      { say: '压箱底的<b>大舟之胜</b>：四艘舟围成<b>2×2方阵</b>，阵中的敌舟一起沉没。完成发光的方阵吧！', done: '大舟之胜！黑舟和黄舟一起沉了，多华丽！' },
      { say: '盟友的王被吃时，把你的王走到<b>盟友的王座</b>（王的初始格），就能指挥盟友的军队。走向发光的王座！', done: '登基恭喜！绿军也归你指挥了。' },
      { say: '可以开玩了！看好骰子，护住自己的王，瞄准对方的王。展开羽毛，出征吧！' },
    ] },
    'zh-TW': { next: '下一步', back: '返回', start: '開始對局', again: '再來一次', tap: '點擊發光的地方', own: '點擊發光的紅子吧', nope: '咦？好像走不到那裡…', want: '找找題目要的那一步', s: [
      { say: '咯咯！我是<b>孔雀蘭蘭</b>，來自印度的孔雀。今天教你千年前的四人象棋<b>恰圖拉吉</b>。展開羽毛好好聽吧。' },
      { say: '你是近端的<b>紅方</b>。對面的<b>綠方</b>是盟友，左右的<b>黑方</b>和<b>黃方</b>是對手。點一下<b>盟友的王</b>（帶華蓋的棋子）。', done: '對，綠王就是你的搭檔。兩人一起圍獵敵王，像我的羽毛一樣整齊。' },
      { say: '走哪種子由<b>骰子</b>決定：2＝舟，3＝馬，4＝象，5＝王或兵。現在是<b>3和4</b>，走一個發光的<b>馬或象</b>。', done: '真棒！一個點數走一步。不發光的子現在不能動。' },
      { say: '<b>王</b>橫豎斜走<b>一格</b>。這裡沒有將軍，王也會吃子和被吃。用王吃掉<b>黑兵</b>吧。', done: '喀嚓！兵值1分，分數也可能決定勝負。' },
      { say: '<b>象</b>橫豎直行任意格，是大力士。吃掉遠處的<b>黃馬</b>，路上有子就會停下喔。', done: '轟隆！象是最強的子，僅次於我。' },
      { say: '<b>馬</b>走兩格再橫一格，<b>跳</b>過去。兵牆擋不住。吃掉<b>黃象</b>吧。', done: '蹦！被圍住也能跳出去，這就是馬。' },
      { say: '<b>舟</b>斜著跳<b>恰好兩格</b>，中間有子也沒關係。吃掉<b>黑馬</b>吧。', done: '咻～舟頭是孔雀頭，是我的親戚呢。' },
      { say: '<b>兵</b>向前走一格，但只能<b>斜前方</b>吃子。吃掉<b>黃舟</b>吧。', done: '漂亮！兵走到對邊，還可能變成別的子。' },
      { say: '吃掉敵<b>王</b>，那支軍隊就不能動了。吃掉<b>兩個</b>敵王就贏！擲出4和2，吃掉<b>黑王</b>吧。', done: '黑方動不了了，只剩黃王！勝利的羽毛就在眼前。' },
      { say: '壓箱底的<b>大舟之勝</b>：四艘舟圍成<b>2×2方陣</b>，陣中的敵舟一起沉沒。完成發光的方陣吧！', done: '大舟之勝！黑舟和黃舟一起沉了，多華麗！' },
      { say: '盟友的王被吃時，把你的王走到<b>盟友的王座</b>（王的初始格），就能指揮盟友的軍隊。走向發光的王座！', done: '登基恭喜！綠軍也歸你指揮了。' },
      { say: '可以開玩了！看好骰子，護住自己的王，瞄準對方的王。展開羽毛，出征吧！' },
    ] },
    ko: { next: '다음', back: '뒤로', start: '대국해 보기', again: '다시', tap: '빛나는 곳을 탭', own: '빛나는 빨간 말을 탭해 줘', nope: '어라? 거긴 못 가는 것 같아…', want: '말한 수를 찾아봐요', s: [
      { say: '께엥! 저는 <b>마유란</b>, 인도의 공작이에요. 오늘은 천 년 전 4인 장기 <b>차투라지</b>를 알려 줄게요. 깃털을 펴고 들어 봐요.' },
      { say: '당신은 앞쪽의 <b>빨강</b>. 맞은편 <b>초록</b>이 아군, 좌우의 <b>검정</b>과 <b>노랑</b>이 상대예요. <b>아군의 왕</b>(양산 달린 말)을 탭해 봐요.', done: '맞아요, 초록 왕이 짝꿍. 둘이서 상대 왕을 몰아요. 제 깃털처럼 손발을 맞춰서.' },
      { say: '움직일 말은 <b>주사위</b>가 정해요. 2=배, 3=말, 4=코끼리, 5=왕이나 병. 지금은 <b>3과 4</b>. 빛나는 <b>말이나 코끼리</b>를 움직여 봐요.', done: '잘했어요! 눈 하나에 한 번. 빛나지 않는 말은 지금 못 움직여요.' },
      { say: '<b>왕</b>은 가로·세로·대각으로 <b>1칸</b>. 장군이 없어서 왕도 잡고 잡혀요. 왕으로 <b>검정 병</b>을 잡아 봐요.', done: '냠! 병은 1점. 점수가 승부를 가르기도 해요.' },
      { say: '<b>코끼리</b>는 가로나 세로로 끝까지 달리는 힘센 말. 멀리 있는 <b>노랑 말</b>을 잡아 봐요. 길에 말이 있으면 멈춰요.', done: '쿵! 코끼리가 제일 강한 말이에요. 저 다음으로요.' },
      { say: '<b>말</b>은 2칸 가서 옆으로 1칸 <b>뛰어요</b>. 병의 벽도 상관없어요. <b>노랑 코끼리</b>를 잡아 봐요.', done: '퐁! 갇혀도 뛰어나가는 게 말의 장점.' },
      { say: '<b>배</b>는 대각선으로 <b>정확히 2칸</b> 뛰어요. 사이의 말은 넘어도 돼요. <b>검정 말</b>을 잡아 봐요.', done: '스윽. 뱃머리엔 공작 머리가 달려 있어요. 네, 제 친척이에요.' },
      { say: '<b>병</b>은 앞으로 1칸. 하지만 잡는 건 <b>대각선 앞</b>뿐이에요. <b>노랑 배</b>를 잡아 봐요.', done: '훌륭해요! 병이 반대쪽 끝에 닿으면 다른 말로 다시 태어나기도 해요.' },
      { say: '상대 <b>왕을 잡으면</b> 그 군은 못 움직여요. 상대 왕을 <b>둘 다</b> 잡으면 승리! 4와 2가 나왔어요. <b>검정 왕</b>을 잡아 봐요.', done: '검정은 이제 못 움직여요. 남은 건 노랑 왕! 승리의 깃털이 코앞이에요.' },
      { say: '비장의 <b>배의 승리</b>. 배 넷으로 <b>2×2 네모</b>를 만들면 안의 상대 배가 한꺼번에 침몰해요. 빛나는 네모를 완성해 봐요!', done: '브리한나우카! 검정과 노랑의 배가 함께 가라앉았어요. 화려하죠!' },
      { say: '아군 왕이 잡혔다면, 내 왕을 <b>아군의 옥좌</b>(왕의 첫 칸)로. 그러면 아군 군도 움직일 수 있어요. 빛나는 옥좌로 가요!', done: '즉위 축하해요! 이제 초록 군도 당신의 지휘예요.' },
      { say: '이제 놀 수 있어요! 주사위를 잘 보고, 왕을 지키고, 상대 왕을 노려요. 깃털을 펴고 출전!' },
    ] },
    es: { next: 'Siguiente', back: 'Atrás', start: 'Jugar', again: 'Otra vez', tap: 'Toca lo que brilla', own: 'Toca una pieza roja que brille', nope: '¿Eh? Creo que ahí no se puede…', want: 'Busca la jugada que te pedí', s: [
      { say: '¡Kiii-ao! Soy <b>Mayuran</b>, un pavo real de la India. Hoy te enseño el <b>chaturaji</b>, un ajedrez de cuatro de hace mil años. ¡Despliega las plumas y escucha!' },
      { say: 'Eres el <b>rojo</b>, delante de ti. El <b>verde</b>, enfrente, es tu pareja; <b>negro</b> y <b>amarillo</b> a los lados son rivales. Toca el <b>rey de tu pareja</b> (el de la sombrilla).', done: 'Sí, el rey verde es tu compañero. Juntos cazáis reyes, al compás, como mis plumas.' },
      { say: 'Los <b>dados</b> eligen la pieza: 2 = barco, 3 = caballo, 4 = elefante, 5 = rey o peón. Sacaste <b>3 y 4</b>: mueve un <b>caballo o elefante</b> que brille.', done: '¡Precioso! Un dado, una jugada. Lo que no brilla no puede moverse ahora.' },
      { say: 'El <b>rey</b> da <b>un paso</b> en cualquier dirección. Aquí no hay jaque: los reyes capturan y caen. Captura el <b>peón negro</b> con tu rey.', done: '¡Ñam! Un peón vale 1 punto; los puntos pueden decidir.' },
      { say: 'El <b>elefante</b> corre recto hasta donde quiera. Captura el lejano <b>caballo amarillo</b>; una pieza en medio lo frenaría.', done: '¡Bum! El elefante es la pieza más fuerte. Después de mí, claro.' },
      { say: 'El <b>caballo</b> salta dos casillas y una de lado, sobre lo que sea. Captura el <b>elefante amarillo</b>.', done: '¡Boing! Aunque lo rodeen, el caballo salta fuera.' },
      { say: 'El <b>barco</b> salta <b>justo dos casillas</b> en diagonal, sobre lo que haya. Captura el <b>caballo negro</b>.', done: 'Fiu. La proa del barco es una cabeza de pavo real: de mi familia, querido.' },
      { say: 'El <b>peón</b> avanza uno, pero captura solo <b>en diagonal adelante</b>. Captura el <b>barco amarillo</b>.', done: '¡Espléndido! Un peón que llega al borde lejano puede convertirse en otra pieza.' },
      { say: 'Si capturas un <b>rey</b>, su ejército deja de mover. ¡Captura <b>los dos</b> reyes rivales para ganar! Sacaste 4 y 2: captura el <b>rey negro</b>.', done: 'El negro está congelado. Solo queda el rey amarillo: ¡plumas de victoria!' },
      { say: 'Mi favorito: el <b>triunfo del barco</b>. Cuatro barcos en un <b>cuadro 2×2</b> hunden a la vez los barcos rivales. ¡Cierra el cuadro que brilla!', done: '¡Vrihannauka! Los barcos negro y amarillo se hunden juntos. ¡Qué glamour!' },
      { say: 'Si cae el rey de tu pareja, lleva tu rey a su <b>trono</b> (la primera casilla de su rey) y guía también ese ejército. ¡Al trono que brilla!', done: '¡Viva el rey! Ahora también guías al ejército verde.' },
      { say: '¡Listo para jugar! Mira los dados, protege tu rey y ve por los suyos. ¡Plumas al viento, a la batalla!' },
    ] },
    fr: { next: 'Suivant', back: 'Retour', start: 'Jouer', again: 'Encore', tap: 'Touche ce qui brille', own: 'Touche une pièce rouge qui brille', nope: 'Euh ? Je crois que ça ne va pas là…', want: 'Trouve le coup demandé', s: [
      { say: 'Kiii-ao ! Je suis <b>Mayuran</b>, un paon d’Inde. Aujourd’hui, le <b>chaturaji</b>, des échecs à quatre vieux de mille ans. Déploie tes plumes et écoute !' },
      { say: 'Tu es <b>rouge</b>, devant toi. Le <b>vert</b>, en face, est ton allié ; <b>noir</b> et <b>jaune</b> sur les côtés sont adverses. Touche le <b>roi allié</b> (celui au parasol).', done: 'Oui, le roi vert est ton partenaire. Ensemble, vous chassez les rois — en rythme, comme mes plumes.' },
      { say: 'Les <b>dés</b> choisissent la pièce : 2 = bateau, 3 = cheval, 4 = éléphant, 5 = roi ou pion. Tu as fait <b>3 et 4</b> : joue un <b>cheval ou un éléphant</b> qui brille.', done: 'Ravissant ! Un dé, un coup. Ce qui ne brille pas ne peut pas bouger maintenant.' },
      { say: 'Le <b>roi</b> fait <b>un pas</b> dans tout sens. Pas d’échec ici : les rois prennent et sont pris. Prends le <b>pion noir</b> avec ton roi.', done: 'Miam ! Un pion vaut 1 point ; les points peuvent départager.' },
      { say: 'L’<b>éléphant</b> file droit aussi loin qu’il veut. Prends le lointain <b>cheval jaune</b> ; une pièce en travers l’arrêterait.', done: 'Boum ! L’éléphant est la pièce la plus forte. Après moi, bien sûr.' },
      { say: 'Le <b>cheval</b> saute deux cases puis une de côté, par-dessus tout. Prends l’<b>éléphant jaune</b>.', done: 'Hop ! Encerclé ou non, le cheval s’échappe d’un bond.' },
      { say: 'Le <b>bateau</b> saute <b>exactement deux cases</b> en diagonale, par-dessus ce qui est entre. Prends le <b>cheval noir</b>.', done: 'Fiou. La proue du bateau est une tête de paon : ma famille, mon cher.' },
      { say: 'Le <b>pion</b> avance d’une case, mais ne prend qu’<b>en diagonale avant</b>. Prends le <b>bateau jaune</b>.', done: 'Splendide ! Un pion qui atteint le bord opposé peut devenir une autre pièce.' },
      { say: 'Prends un <b>roi</b> et son armée s’arrête. Prends <b>les deux</b> rois adverses pour gagner ! Tu as fait 4 et 2 : prends le <b>roi noir</b>.', done: 'Le noir est figé. Il reste le roi jaune — plumes de victoire en vue !' },
      { say: 'Mon préféré : le <b>triomphe du bateau</b>. Quatre bateaux en <b>carré 2×2</b> coulent d’un coup les bateaux adverses. Ferme le carré qui brille !', done: 'Vrihannauka ! Les bateaux noir et jaune coulent ensemble. Quel éclat !' },
      { say: 'Si le roi allié tombe, pose ton roi sur son <b>trône</b> (la première case de son roi) et mène aussi cette armée. Vers le trône qui brille !', done: 'Vive le roi ! Tu mènes maintenant l’armée verte.' },
      { say: 'Tu es prêt ! Surveille les dés, protège ton roi et vise les leurs. Plumes au vent, à la bataille !' },
    ] },
    pt: { next: 'Próximo', back: 'Voltar', start: 'Jogar', again: 'De novo', tap: 'Toque no que brilha', own: 'Toque numa peça vermelha que brilha', nope: 'Ué? Acho que aí não dá…', want: 'Ache o lance que pedi', s: [
      { say: 'Kiii-ao! Sou <b>Mayuran</b>, um pavão da Índia. Hoje ensino o <b>chaturaji</b>, um xadrez para quatro de mil anos atrás. Abra as penas e escute!' },
      { say: 'Você é o <b>vermelho</b>, à sua frente. O <b>verde</b>, do outro lado, é parceiro; <b>preto</b> e <b>amarelo</b> nos lados são rivais. Toque no <b>rei parceiro</b> (o do guarda-sol).', done: 'Isso, o rei verde é seu parceiro. Juntos vocês caçam reis — no compasso, como minhas penas.' },
      { say: 'Os <b>dados</b> escolhem a peça: 2 = barco, 3 = cavalo, 4 = elefante, 5 = rei ou peão. Saiu <b>3 e 4</b>: mova um <b>cavalo ou elefante</b> que brilha.', done: 'Lindo! Um dado, um lance. O que não brilha não se move agora.' },
      { say: 'O <b>rei</b> anda <b>uma casa</b> em qualquer direção. Sem xeque: reis capturam e caem. Capture o <b>peão preto</b> com seu rei.', done: 'Nhac! Um peão vale 1 ponto; pontos podem decidir.' },
      { say: 'O <b>elefante</b> corre reto quanto quiser. Capture o distante <b>cavalo amarelo</b>; uma peça no caminho o pararia.', done: 'Bum! O elefante é a peça mais forte. Depois de mim, claro.' },
      { say: 'O <b>cavalo</b> salta duas casas e uma de lado, sobre tudo. Capture o <b>elefante amarelo</b>.', done: 'Boing! Cercado ou não, o cavalo pula fora.' },
      { say: 'O <b>barco</b> salta <b>exatamente duas casas</b> na diagonal, sobre o que houver. Capture o <b>cavalo preto</b>.', done: 'Fiu. A proa do barco é uma cabeça de pavão: da minha família, querido.' },
      { say: 'O <b>peão</b> anda uma casa, mas só captura <b>na diagonal à frente</b>. Capture o <b>barco amarelo</b>.', done: 'Esplêndido! Um peão que chega à borda oposta pode virar outra peça.' },
      { say: 'Capture um <b>rei</b> e o exército dele para. Capture <b>os dois</b> reis rivais para vencer! Saiu 4 e 2: capture o <b>rei preto</b>.', done: 'O preto congelou. Só resta o rei amarelo: penas da vitória à vista!' },
      { say: 'Meu favorito: o <b>triunfo do barco</b>. Quatro barcos num <b>quadrado 2×2</b> afundam de vez os barcos rivais. Feche o quadrado que brilha!', done: 'Vrihannauka! Os barcos preto e amarelo afundam juntos. Que glamour!' },
      { say: 'Se o rei parceiro cair, leve seu rei ao <b>trono</b> dele (a primeira casa do rei) e comande também esse exército. Ao trono que brilha!', done: 'Viva o rei! Agora o exército verde é seu.' },
      { say: 'Pronto para jogar! Olhe os dados, proteja seu rei e mire nos deles. Penas abertas, à batalha!' },
    ] },
    de: { next: 'Weiter', back: 'Zurück', start: 'Spielen', again: 'Nochmal', tap: 'Tippe, was leuchtet', own: 'Tippe eine leuchtende rote Figur', nope: 'Huch? Da kommt es wohl nicht hin…', want: 'Such den gewünschten Zug', s: [
      { say: 'Kiii-ao! Ich bin <b>Mayuran</b>, ein Pfau aus Indien. Heute zeige ich dir <b>Chaturaji</b>, ein tausend Jahre altes Schach zu viert. Fächer auf und hör zu!' },
      { say: 'Du bist <b>Rot</b>, vor dir. <b>Grün</b> gegenüber ist dein Partner, <b>Schwarz</b> und <b>Gelb</b> an den Seiten sind Gegner. Tippe den <b>König deines Partners</b> (mit dem Schirm).', done: 'Genau, Grüns König ist dein Partner. Gemeinsam jagt ihr Könige – im Takt wie meine Federn.' },
      { say: 'Die <b>Würfel</b> wählen die Figur: 2 = Boot, 3 = Pferd, 4 = Elefant, 5 = König oder Bauer. Du hast <b>3 und 4</b>: zieh ein leuchtendes <b>Pferd oder einen Elefanten</b>.', done: 'Herrlich! Ein Würfel, ein Zug. Was nicht leuchtet, darf gerade nicht ziehen.' },
      { say: 'Der <b>König</b> zieht <b>ein Feld</b> in jede Richtung. Kein Schach hier: Könige schlagen und fallen. Schlag den <b>schwarzen Bauern</b> mit dem König.', done: 'Happs! Ein Bauer ist 1 Punkt wert – Punkte können entscheiden.' },
      { say: 'Der <b>Elefant</b> zieht beliebig weit geradeaus. Schlag das ferne <b>gelbe Pferd</b> – eine Figur im Weg würde ihn stoppen.', done: 'Bumm! Der Elefant ist die stärkste Figur. Nach mir natürlich.' },
      { say: 'Das <b>Pferd</b> springt zwei Felder und eins zur Seite, über alles hinweg. Schlag den <b>gelben Elefanten</b>.', done: 'Boing! Eingeschlossen oder nicht – das Pferd hüpft einfach raus.' },
      { say: 'Das <b>Boot</b> springt <b>genau zwei Felder</b> diagonal, über das, was dazwischen steht. Schlag das <b>schwarze Pferd</b>.', done: 'Wusch. Der Bug ist ein Pfauenkopf – meine Verwandtschaft, Schätzchen.' },
      { say: 'Der <b>Bauer</b> zieht ein Feld vor, schlägt aber nur <b>schräg nach vorn</b>. Schlag das <b>gelbe Boot</b>.', done: 'Prächtig! Ein Bauer am fernen Rand kann sogar zu einer anderen Figur werden.' },
      { say: 'Fällt ein <b>König</b>, steht sein Heer still. Schlag <b>beide</b> gegnerischen Könige zum Sieg! Du hast 4 und 2: schlag den <b>schwarzen König</b>.', done: 'Schwarz ist erstarrt. Nur noch Gelbs König – die Siegesfedern winken!' },
      { say: 'Mein Liebling: der <b>Bootstriumph</b>. Vier Boote im <b>2×2-Quadrat</b> versenken die feindlichen Boote darin auf einmal. Schließ das leuchtende Quadrat!', done: 'Vrihannauka! Schwarzes und gelbes Boot sinken gemeinsam. Wie glamourös!' },
      { say: 'Fällt der Partnerkönig, stell deinen König auf seinen <b>Thron</b> (das erste Feld seines Königs) und führe auch dieses Heer. Zum leuchtenden Thron!', done: 'Es lebe der König! Grüns Heer führst jetzt du.' },
      { say: 'Du bist bereit! Achte auf die Würfel, schütze deinen König und jag ihre. Federn auf – in die Schlacht!' },
    ] },
    ru: { next: 'Дальше', back: 'Назад', start: 'Играть', again: 'Ещё раз', tap: 'Нажмите на светящееся', own: 'Нажмите светящуюся красную фигуру', nope: 'Ой? Кажется, туда нельзя…', want: 'Найдите нужный ход', s: [
      { say: 'Кии-ау! Я <b>Маюран</b>, павлин из Индии. Сегодня научу вас <b>чатурадже</b> — шахматам на четверых тысячелетней давности. Распустите перья и слушайте!' },
      { say: 'Вы — <b>красные</b>, перед вами. <b>Зелёные</b> напротив — союзник, <b>чёрные</b> и <b>жёлтые</b> по бокам — враги. Нажмите на <b>короля союзника</b> (с зонтиком).', done: 'Да, зелёный король — ваш напарник. Вместе охотьтесь на королей — слаженно, как мои перья.' },
      { say: 'Фигуру выбирают <b>кости</b>: 2 = лодка, 3 = конь, 4 = слон, 5 = король или пешка. Выпало <b>3 и 4</b>: ходите светящимся <b>конём или слоном</b>.', done: 'Прелестно! Одна кость — один ход. Несветящиеся фигуры сейчас не ходят.' },
      { say: '<b>Король</b> шагает на <b>одну клетку</b> в любую сторону. Шаха нет: короли берут и гибнут. Возьмите королём <b>чёрную пешку</b>.', done: 'Ам! Пешка стоит 1 очко — очки могут решить партию.' },
      { say: '<b>Слон</b> идёт по прямой сколько угодно. Возьмите далёкого <b>жёлтого коня</b> — фигура на пути бы его остановила.', done: 'Бум! Слон — сильнейшая фигура. После меня, конечно.' },
      { say: '<b>Конь</b> прыгает на две клетки и одну вбок, через всё. Возьмите <b>жёлтого слона</b>.', done: 'Прыг! Окружён или нет — конь выскочит.' },
      { say: '<b>Лодка</b> прыгает <b>ровно на две клетки</b> по диагонали, через то, что между. Возьмите <b>чёрного коня</b>.', done: 'Вжух. Нос лодки — голова павлина: моя родня, дорогуша.' },
      { say: '<b>Пешка</b> шагает вперёд, но бьёт только <b>по диагонали вперёд</b>. Возьмите <b>жёлтую лодку</b>.', done: 'Великолепно! Пешка на дальнем краю может стать другой фигурой.' },
      { say: 'Возьмите <b>короля</b> — и его армия встанет. Возьмите <b>обоих</b> вражеских королей — победа! Выпало 4 и 2: возьмите <b>чёрного короля</b>.', done: 'Чёрные застыли. Остался жёлтый король — перья победы уже близко!' },
      { say: 'Мой любимый — <b>триумф лодки</b>. Четыре лодки в <b>квадрате 2×2</b> разом топят вражеские лодки в нём. Сомкните светящийся квадрат!', done: 'Вриханнаука! Чёрная и жёлтая лодки тонут вместе. Как эффектно!' },
      { say: 'Если король союзника пал, поставьте своего короля на его <b>трон</b> (первую клетку его короля) и ведите и эту армию. К светящемуся трону!', done: 'Да здравствует король! Теперь зелёная армия ваша.' },
      { say: 'Вы готовы! Следите за костями, берегите короля и охотьтесь на чужих. Перья врозь — в бой!' },
    ] },
    tr: { next: 'İleri', back: 'Geri', start: 'Oyna', again: 'Tekrar', tap: 'Parlayana dokun', own: 'Parlayan kırmızı bir taşa dokun', nope: 'Ha? Oraya gidemiyor galiba…', want: 'İstediğim hamleyi bul', s: [
      { say: 'Kii-ao! Ben <b>Mayuran</b>, Hindistan’dan bir tavus kuşu. Bugün sana bin yıllık dört kişilik satranç <b>Çaturaci</b>’yi öğreteceğim. Tüylerini aç ve dinle!' },
      { say: 'Sen öndeki <b>kırmızısın</b>. Karşıdaki <b>yeşil</b> ortağın, yanlardaki <b>siyah</b> ve <b>sarı</b> rakip. <b>Ortağının şahına</b> (şemsiyeli taş) dokun.', done: 'Evet, yeşil şah senin ortağın. Birlikte şah avlarsınız; tüylerim gibi uyum içinde.' },
      { say: 'Taşı <b>zarlar</b> seçer: 2 = kayık, 3 = at, 4 = fil, 5 = şah ya da piyon. <b>3 ve 4</b> geldi: parlayan bir <b>at ya da fil</b> oyna.', done: 'Harika! Bir zar, bir hamle. Parlamayan taşlar şimdi oynayamaz.' },
      { say: '<b>Şah</b> her yöne <b>bir kare</b> gider. Şah çekme yok: şahlar alır ve alınır. Şahınla <b>siyah piyonu</b> al.', done: 'Hap! Piyon 1 puan; puanlar oyunu belirleyebilir.' },
      { say: '<b>Fil</b> düz hatta istediği kadar koşar. Uzaktaki <b>sarı atı</b> al; yoldaki bir taş onu durdururdu.', done: 'Güm! Fil en güçlü taştır. Benden sonra tabii.' },
      { say: '<b>At</b> iki kare gidip bir yana, her şeyin üstünden atlar. <b>Sarı fili</b> al.', done: 'Hop! Kuşatılsa da at sıçrayıp çıkar.' },
      { say: '<b>Kayık</b> çapraz <b>tam iki kare</b> atlar, aradakinin üstünden. <b>Siyah atı</b> al.', done: 'Vııı. Kayığın başı bir tavus başı: akrabam, canım.' },
      { say: '<b>Piyon</b> bir kare ilerler ama yalnız <b>çapraz önü</b> alır. <b>Sarı kayığı</b> al.', done: 'Muhteşem! Karşı kenara varan piyon başka bir taşa dönüşebilir.' },
      { say: 'Bir <b>şahı</b> alırsan ordusu durur. <b>İki</b> rakip şahı da al, kazan! 4 ve 2 geldi: <b>siyah şahı</b> al.', done: 'Siyah dondu. Geriye sarı şah kaldı; zafer tüyleri yakın!' },
      { say: 'En sevdiğim: <b>kayık zaferi</b>. Dört kayık <b>2×2 kare</b> olunca içindeki rakip kayıklar birden batar. Parlayan kareyi tamamla!', done: 'Vrihannauka! Siyah ve sarı kayık birlikte battı. Ne gösterişli!' },
      { say: 'Ortağının şahı düşerse, şahını onun <b>tahtına</b> (şahının ilk karesi) götür ve o orduyu da yönet. Parlayan tahta!', done: 'Yaşasın şah! Yeşil ordu artık senin.' },
      { say: 'Hazırsın! Zarlara dikkat et, şahını koru, onlarınkini hedefle. Tüyler açık, savaşa!' },
    ] },
    id: { next: 'Lanjut', back: 'Kembali', start: 'Main', again: 'Lagi', tap: 'Ketuk yang menyala', own: 'Ketuk bidak merah yang menyala', nope: 'Lho? Sepertinya tak bisa ke sana…', want: 'Cari langkah yang kuminta', s: [
      { say: 'Kiii-ao! Aku <b>Mayuran</b>, merak dari India. Hari ini kuajarkan <b>Chaturaji</b>, catur empat orang berusia seribu tahun. Kembangkan bulumu dan dengar!' },
      { say: 'Kamu <b>merah</b>, di depanmu. <b>Hijau</b> di seberang adalah kawan; <b>hitam</b> dan <b>kuning</b> di samping adalah lawan. Ketuk <b>raja kawanmu</b> (yang berpayung).', done: 'Ya, raja hijau rekanmu. Bersama kalian memburu raja, kompak seperti buluku.' },
      { say: '<b>Dadu</b> memilih bidak: 2 = perahu, 3 = kuda, 4 = gajah, 5 = raja atau pion. Keluar <b>3 dan 4</b>: gerakkan <b>kuda atau gajah</b> yang menyala.', done: 'Cantik! Satu dadu, satu langkah. Yang tak menyala belum bisa bergerak.' },
      { say: '<b>Raja</b> melangkah <b>satu petak</b> ke segala arah. Tak ada skak: raja menangkap dan ditangkap. Tangkap <b>pion hitam</b> dengan rajamu.', done: 'Hap! Pion bernilai 1 poin; poin bisa menentukan.' },
      { say: '<b>Gajah</b> berlari lurus sejauh mungkin. Tangkap <b>kuda kuning</b> yang jauh; bidak di jalan akan menghentikannya.', done: 'Bum! Gajah bidak terkuat. Setelah aku, tentunya.' },
      { say: '<b>Kuda</b> melompat dua petak lalu satu ke samping, melewati apa pun. Tangkap <b>gajah kuning</b>.', done: 'Boing! Terkepung pun, kuda tinggal melompat keluar.' },
      { say: '<b>Perahu</b> melompat <b>tepat dua petak</b> diagonal, melewati yang di tengah. Tangkap <b>kuda hitam</b>.', done: 'Wus. Haluan perahu berkepala merak — saudaraku, Sayang.' },
      { say: '<b>Pion</b> maju satu petak, tapi hanya menangkap <b>diagonal depan</b>. Tangkap <b>perahu kuning</b>.', done: 'Luar biasa! Pion yang sampai tepi seberang bisa menjadi bidak lain.' },
      { say: 'Tangkap <b>raja</b> lawan dan pasukannya berhenti. Tangkap <b>kedua</b> raja lawan untuk menang! Keluar 4 dan 2: tangkap <b>raja hitam</b>.', done: 'Hitam membeku. Tinggal raja kuning — bulu kemenangan di depan mata!' },
      { say: 'Favoritku: <b>kemenangan perahu</b>. Empat perahu dalam <b>persegi 2×2</b> menenggelamkan perahu lawan sekaligus. Tutup persegi yang menyala!', done: 'Vrihannauka! Perahu hitam dan kuning tenggelam bersama. Betapa megah!' },
      { say: 'Bila raja kawan jatuh, bawa rajamu ke <b>takhtanya</b> (petak awal rajanya) dan pimpin juga pasukan itu. Ke takhta yang menyala!', done: 'Hidup raja! Pasukan hijau kini kamu pimpin.' },
      { say: 'Kamu siap! Perhatikan dadu, jaga rajamu, incar raja mereka. Kembangkan bulu, ayo berperang!' },
    ] },
    hi: { next: 'आगे', back: 'पीछे', start: 'खेलें', again: 'फिर से', tap: 'चमकती जगह टैप करें', own: 'चमकता लाल मोहरा टैप करें', nope: 'अरे? शायद वहाँ नहीं जा सकते…', want: 'कही गई चाल ढूँढें', s: [
      { say: 'कीं-आओ! मैं <b>मयूरन</b>, भारत का मोर. आज सिखाऊँगी हज़ार साल पुरानी चार खिलाड़ियों वाली शतरंज <b>चतुराजी</b>. पंख फैलाकर सुनो!' },
      { say: 'आप सामने के <b>लाल</b> हैं. सामने का <b>हरा</b> साथी है, बगल के <b>काले</b> और <b>पीले</b> विरोधी. <b>साथी का राजा</b> (छत्र वाला मोहरा) टैप करें.', done: 'हाँ, हरा राजा आपका साथी. मिलकर राजाओं का शिकार करें — मेरे पंखों जैसी तालमेल से.' },
      { say: 'मोहरा <b>पासे</b> चुनते हैं: 2 = नाव, 3 = घोड़ा, 4 = हाथी, 5 = राजा या प्यादा. आए <b>3 और 4</b>: चमकता <b>घोड़ा या हाथी</b> चलें.', done: 'वाह! एक पासा, एक चाल. जो नहीं चमकता, वह अभी नहीं चल सकता.' },
      { say: '<b>राजा</b> किसी भी ओर <b>एक खाना</b> चलता है. शह नहीं: राजा पकड़ता भी है, पकड़ा भी जाता है. राजा से <b>काला प्यादा</b> पकड़ें.', done: 'गप! प्यादे का 1 अंक; अंक फ़ैसला भी कर सकते हैं.' },
      { say: '<b>हाथी</b> सीधा जितना चाहे दौड़ता है. दूर का <b>पीला घोड़ा</b> पकड़ें; बीच का मोहरा उसे रोक देता.', done: 'धम! हाथी सबसे ताकतवर मोहरा है. मेरे बाद, ज़ाहिर है.' },
      { say: '<b>घोड़ा</b> दो खाने और एक बगल, सब कुछ लाँघकर कूदता है. <b>पीला हाथी</b> पकड़ें.', done: 'छलाँग! घिरा हो या नहीं, घोड़ा कूदकर निकल जाता है.' },
      { say: '<b>नाव</b> तिरछे <b>ठीक दो खाने</b> कूदती है, बीच वाले के ऊपर से. <b>काला घोड़ा</b> पकड़ें.', done: 'सर्र. नाव का अगला सिरा मोर का सिर है — मेरा रिश्तेदार, प्यारे.' },
      { say: '<b>प्यादा</b> एक खाना आगे चलता है, पर पकड़ता केवल <b>तिरछे आगे</b>. <b>पीली नाव</b> पकड़ें.', done: 'शानदार! दूर किनारे पहुँचा प्यादा दूसरा मोहरा भी बन सकता है.' },
      { say: '<b>राजा</b> पकड़ो तो उसकी सेना रुक जाती है. <b>दोनों</b> विरोधी राजा पकड़ो, जीतो! आए 4 और 2: <b>काला राजा</b> पकड़ें.', done: 'काला जम गया. बस पीला राजा बचा — जीत के पंख पास हैं!' },
      { say: 'मेरा पसंदीदा: <b>नाव की विजय</b>. चार नावें <b>2×2 चौकोर</b> में हों तो विरोधी नावें एक साथ डूबती हैं. चमकता चौकोर पूरा करें!', done: 'वृहन्नौका! काली और पीली नाव साथ डूबीं. कितनी शान!' },
      { say: 'साथी का राजा गिरे तो अपना राजा उसके <b>सिंहासन</b> (उसके राजा का पहला खाना) पर ले जाएँ और उस सेना की कमान भी लें. चमकते सिंहासन की ओर!', done: 'राजा अमर रहे! अब हरी सेना भी आपकी.' },
      { say: 'आप तैयार हैं! पासों पर नज़र, अपना राजा बचाओ, उनके राजा पकड़ो. पंख फैलाओ — रणभूमि की ओर!' },
    ] },
    ar: { next: 'التالي', back: 'رجوع', start: 'العب', again: 'مرة أخرى', tap: 'اضغط ما يضيء', own: 'اضغط قطعة حمراء مضيئة', nope: 'هاه؟ يبدو أنه لا يمكن الذهاب هناك…', want: 'ابحث عن النقلة المطلوبة', s: [
      { say: 'كيي-آو! أنا <b>مايوران</b>، طاووس من الهند. اليوم أعلّمك <b>تشاتوراجي</b>، شطرنج أربعة لاعبين عمره ألف عام. افرد ريشك واستمع!' },
      { say: 'أنت <b>الأحمر</b> أمامك. <b>الأخضر</b> المقابل شريكك، و<b>الأسود</b> و<b>الأصفر</b> على الجانبين خصمان. اضغط <b>ملك شريكك</b> (صاحب المظلة).', done: 'نعم، الملك الأخضر شريكك. معًا تصطادان الملوك بتناغم كريشي.' },
      { say: '<b>النرد</b> يختار القطعة: 2 = قارب، 3 = حصان، 4 = فيل، 5 = ملك أو جندي. رميت <b>3 و4</b>: حرّك <b>حصانًا أو فيلًا</b> مضيئًا.', done: 'رائع! نرد واحد، نقلة واحدة. ما لا يضيء لا يتحرك الآن.' },
      { say: '<b>الملك</b> يخطو <b>مربعًا واحدًا</b> في أي اتجاه. لا كش هنا: الملوك تأسر وتُؤسر. اأسر <b>الجندي الأسود</b> بملكك.', done: 'هَم! الجندي بنقطة واحدة، والنقاط قد تحسم.' },
      { say: '<b>الفيل</b> يركض مستقيمًا أي مسافة. اأسر <b>الحصان الأصفر</b> البعيد؛ قطعة في الطريق كانت ستوقفه.', done: 'بوم! الفيل أقوى قطعة. بعدي طبعًا.' },
      { say: '<b>الحصان</b> يقفز مربعين ثم واحدًا جانبًا فوق كل شيء. اأسر <b>الفيل الأصفر</b>.', done: 'بوينغ! محاصرًا أو لا، يقفز الحصان خارجًا.' },
      { say: '<b>القارب</b> يقفز <b>مربعين بالضبط</b> قطريًا فوق ما بينهما. اأسر <b>الحصان الأسود</b>.', done: 'ووش. مقدمة القارب رأس طاووس: من أقاربي يا عزيزي.' },
      { say: '<b>الجندي</b> يتقدم مربعًا لكنه يأسر <b>قطريًا للأمام</b> فقط. اأسر <b>القارب الأصفر</b>.', done: 'مدهش! الجندي الذي يبلغ الحافة البعيدة قد يصير قطعة أخرى.' },
      { say: 'اأسر <b>ملكًا</b> فيتوقف جيشه. اأسر <b>الملكين</b> لتفوز! رميت 4 و2: اأسر <b>الملك الأسود</b>.', done: 'تجمّد الأسود. بقي ملك الأصفر: ريش النصر قريب!' },
      { say: 'المفضّل لديّ: <b>انتصار القارب</b>. أربعة قوارب في <b>مربع 2×2</b> تُغرق قوارب الخصم فيه دفعة واحدة. أغلق المربع المضيء!', done: 'فريهانّاوكا! غرق قاربا الأسود والأصفر معًا. يا للفخامة!' },
      { say: 'إن سقط ملك شريكك فضع ملكك على <b>عرشه</b> (المربع الأول لملكه) وقُد ذلك الجيش أيضًا. إلى العرش المضيء!', done: 'عاش الملك! صار الجيش الأخضر بقيادتك.' },
      { say: 'أنت جاهز! راقب النرد واحمِ ملكك واطلب ملوكهم. افرد الريش، إلى المعركة!' },
    ] },
  };

  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    return { chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)), blip: () => { const f = 620 + Math.random() * 260; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); }, nope: () => tone(330, 247, .22, .06), get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; } };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, E = window.ChaturajiEngine, D = T3.chaturaji, L = TXT[ctx.lang] || TXT.en, AD = window.Atlas3D && Atlas3D.chaturaji, SND = AD ? AD.SND : null;
    const board = D.board(); T3.show('chaturaji', board); T3.play(true);
    const U = board.userData, Y = U.top, ME = 3, ROT = Math.PI / 2 * ME; board.rotation.y = ROT;
    const G = new TH.Group(); board.add(G);
    if (T3.fit) T3.fit({ w: 11.2, d: 12.2, y: Y + .3, pitch: 1.0 });
    const marks = new TH.Group(); G.add(marks);
    let st = null, pcs = {}, step = 0, stopped = false, busy = false, played = false, sel = -1, timers = [], dice = [];
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    const toLocal = p => { const c = Math.cos(-ROT), s = Math.sin(-ROT); return { x: p.x * c + p.z * s, z: -p.x * s + p.z * c }; };
    const toWorld = (x, z) => { const c = Math.cos(ROT), s = Math.sin(ROT); return { x: x * c + z * s, z: -x * s + z * c }; };
    const faceOf = k => { const [dc, dr] = E.FWD[k]; return Math.atan2(dc, -dr); };
    function stateOf(s) {
      const g = E.newGame('biruni', { promo: 'free' }); g.b.fill(0);
      if (s.full) for (let k = 0; k < 4; k++) for (const [i, t] of E.START[k]) g.b[i] = E.PC(k, t);
      if (s.pcs === 'home') for (const [i, t] of E.START[3]) g.b[i] = E.PC(3, t);
      if (Array.isArray(s.pcs)) s.pcs.forEach(([c, r, k, t]) => { g.b[V(c, r)] = E.PC(k, t); });
      (s.extra || []).forEach(([c, r, k, t]) => { g.b[V(c, r)] = E.PC(k, t); });
      (s.raw || []).forEach(([c, r, k, t]) => { g.b[E.sq(c, r)] = E.PC(k, t); });
      g.ctrl = [0, 1, 2, 3].map(k => E.kingOn(g, k) ? k : -1); g.ctrl[ME] = ME; g.kc = g.ctrl.map(c => c < 0 ? 1 : 0); g.turn = ME; g.ph = 'roll';
      if (s.dice) E.roll(g, s.dice); else g.ph = 'move';
      return g;
    }
    // the pieces: those already in place stay, new ones drop in, gone ones are lifted away
    function setBoard() {
      const old = pcs; pcs = {}; let n = 0;
      for (let i = 0; i < 64; i++) {
        const v = st.b[i]; if (!v) continue; const key = String(v);
        const o = old[i]; if (o && o.userData.key === key) { delete old[i]; pcs[i] = o; o.position.y = Y; continue; }
        const k = E.seatOf(v), g = D.piece(k, E.typeOf(v)); g.scale.setScalar(1.18); g.userData.key = key; const [x, z] = D.pos(i); g.position.set(x, Y, z); g.rotation.y = faceOf(k); G.add(g); pcs[i] = g;
        g.visible = false; const d = 40 + (n++) * 30; later(() => { g.visible = true; anim(240, q => { g.position.y = Y + (1 - q) * (1 - q) * 1.2; }).then(() => { g.position.y = Y; }); }, d);
      }
      Object.values(old).forEach(g => G.remove(g));
      // the dice beside you
      dice.forEach(d => G.remove(d)); dice = [];
      const S = STEPS[step]; if (S.dice) S.dice.forEach((v, n2) => { const d = D.die(); d.rotation.order = 'YXZ'; const lx = .75 + n2 * 1.35, lz = 4.62; const c = Math.cos(-ROT), s = Math.sin(-ROT); d.position.set(lx * c + lz * s, Y + D.DW / 2 + .005, -lx * s + lz * c); d.rotation.y = -ROT; d.rotation.x = D.FACE_ROT[v] || 0; G.add(d); dice.push(d); });
      return n;
    }
    async function travel(m) {
      const g = pcs[m.f], victim = pcs[m.t]; delete pcs[m.f]; pcs[m.t] = g;
      const [x0, z0] = D.pos(m.f), [x1, z1] = D.pos(m.t), d = Math.hypot(x1 - x0, z1 - z0), tp = E.typeOf(st.b[m.f]), H = tp === HO || tp === BO ? .55 + d * .12 : .22;
      await anim(260 + d * 70, q => { const e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e; g.position.y = Y + 4 * H * q * (1 - q); });
      g.position.y = Y; if (victim) { G.remove(victim); if (SND) SND.cap(); } else if (SND) SND.place();
    }
    /* ---------- marks ---------- */
    const bm = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    function clearMarks() { while (marks.children.length) { const m = marks.children[0]; marks.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); } }
    function ring(i, c, r = .44) {   // (2026-12-04 re-review: the marks were faint — thicker rings over a soft disc)
      { const d = new TH.CircleGeometry(r, 36); d.rotateX(-Math.PI / 2); const q = new TH.Mesh(d, bm(c, .32)); const [x, z] = D.pos(i); q.position.set(x, Y + .025, z); q.renderOrder = 2; marks.add(q); }
      const g = new TH.TorusGeometry(r, .06, 10, 48); g.rotateX(Math.PI / 2); const m = new TH.Mesh(g, bm(c, .95)); const [x, z] = D.pos(i); m.position.set(x, Y + .05, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function dot(i, c) { const g = new TH.CircleGeometry(.22, 28); g.rotateX(-Math.PI / 2); const m = new TH.Mesh(g, bm(c, .85)); const [x, z] = D.pos(i); m.position.set(x, Y + .03, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function sqMark(i, c) { const g = new TH.RingGeometry(.38, .5, 4, 1); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 4); const m = new TH.Mesh(g, bm(c, .95)); const [x, z] = D.pos(i); m.position.set(x, Y + .035, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    let pulseOn = false;
    function pulse() { if (stopped) return; const k = .5 + .5 * Math.sin(performance.now() / 260); let any = false; marks.children.forEach(m => { if (m.userData.pulse) { any = true; m.material.opacity = .45 + k * .5; } }); if (any && T3.kick) T3.kick(60); pulseOn = any && !stopped; if (pulseOn) requestAnimationFrame(pulse); }
    { const add0 = marks.add.bind(marks); marks.add = (...a) => { const r = add0(...a); if (!pulseOn && !stopped) { pulseOn = true; requestAnimationFrame(pulse); } if (T3.kick) T3.kick(150); return r; }; }
    const onlySq = () => { const s = STEPS[step]; if (!s.only) return null; if (typeof s.only === 'string') { const [c, r] = s.only.slice(4).split(',').map(Number); return [E.sq(c, r)]; } return s.only.map(([c, r]) => V(c, r)); };
    const stars = () => { const s = STEPS[step]; if (!s.star) return []; if (s.star === 'throne1') return [E.THRONE[1]]; return s.star.map(([c, r]) => E.sq(c, r)); };
    function okMove(m, ev) {
      const s = STEPS[step], tp = E.typeOf(st.b[m.f]);
      if (s.act === 'kind') return tp === HO || tp === EL;
      if (s.act === 'cap') return !!st.b[m.t];
      if (s.act === 'king') return !!st.b[m.t] && E.typeOf(st.b[m.t]) === K;
      if (s.act === 'boat') { const c = E.clone(st); const e2 = E.apply(c, m); return !!e2.boat; }
      if (s.act === 'throne') return m.t === E.THRONE[1];
      return false;
    }
    function showTask() {
      clearMarks(); const s = STEPS[step]; if (played) return;
      stars().forEach(i => sqMark(i, 0xffd34d));
      if (s.act === 'team') { [0, 1, 2, 3].forEach(k => { const i = E.kingSq(st, k); if (i >= 0 && k === 1) ring(i, 0xffd34d, .46); }); return; }
      if (!s.act) return;
      const ms = E.moves(st);
      if (sel >= 0) { ring(sel, 0xffd34d); ms.filter(m => m.f === sel).forEach(m => dot(m.t, okMove(m) ? 0x3fe0c4 : 0xffe08a)); return; }
      const O = onlySq(); const fs = new Set(ms.filter(m => okMove(m)).map(m => m.f)); fs.forEach(f => { if (!O || O.includes(f)) ring(f, 0x3fe0c4); });
    }
    /* ---------- guide panel (the common .rgd look) ---------- */
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt="" onerror="this.onerror=null;this.src='${GUIDE0}'"></div><div class="bub"><div class="nm">${NAME[ctx.lang] || NAME.en}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
      <div class="rgd-act"><button type="button" class="btn ghost sm" data-a="back">◀ ${L.back}</button><button type="button" class="sfx" data-a="sfx" aria-label="Sound"></button><span class="dots"></span><button type="button" class="btn big" data-a="next">${L.next} ▶</button></div>`;
    ctx.panel.appendChild(el);
    const $ = s => el.querySelector(s);
    $('.dots').innerHTML = STEPS.map(() => '<i></i>').join('');
    let typeT = 0;
    function say(html) {
      const tx = $('.tx'); tx.innerHTML = window.TapWord ? TapWord.fix(html) : html; clearInterval(typeT);
      const nodes = []; (function walk(n) { n.childNodes.forEach(c => { if (c.nodeType === 3) nodes.push([c, c.textContent]); else walk(c); }); })(tx);
      nodes.forEach(([n]) => { n.textContent = ''; });
      let ni = 0, ci = 0, said = 0;
      typeT = setInterval(() => { if (stopped) return clearInterval(typeT); for (let k = 0; k < 2; k++) { if (ni >= nodes.length) return clearInterval(typeT); const [n, s] = nodes[ni]; n.textContent = s.slice(0, ++ci); const ch = s[ci - 1]; if (ch && !/[\s、。！？!?,.：:（）()「」—–・〜~]/.test(ch) && (said++ % 3 === 0)) SFX.blip(); if (ci >= s.length) { ni++; ci = 0; } } }, 24);
      tx.onclick = () => { clearInterval(typeT); nodes.forEach(([n, s]) => { n.textContent = s; }); };
      const pic = $('.pic'); pic.classList.remove('talk'); void pic.offsetWidth; pic.classList.add('talk');
    }
    const tip = h => { $('.cnt').innerHTML = h ? `<span class="tag">${h}</span>` : ''; };
    function buttons() {
      const s = STEPS[step], wait = s.act && !played;
      $('[data-a=back]').style.visibility = step ? '' : 'hidden';
      const nx = $('[data-a=next]'); nx.textContent = (window.TapWord ? TapWord.fix : x => x)(s.last ? L.start + ' ▶' : wait ? L.tap : L.next + ' ▶');
      nx.disabled = !!wait; nx.classList.toggle('wait', !!wait);
      $('.dots').querySelectorAll('i').forEach((d, i) => d.className = i === step ? 'on' : i < step ? 'done' : '');
      $('.pg').textContent = `${step + 1} / ${STEPS.length}`;
      let ag = el.querySelector('[data-a=again]');
      if (s.last && !ag) { ag = document.createElement('button'); ag.type = 'button'; ag.className = 'btn ghost sm'; ag.dataset.a = 'again'; ag.textContent = '↻ ' + L.again; $('.rgd-act').insertBefore(ag, nx); ag.onclick = () => go(0); }
      if (!s.last && ag) ag.remove();
    }
    function autoNext() { const s0 = step, n = ((L.s[step] && L.s[step].done) || '').replace(/<[^>]+>/g, '').length; const ms = Math.min(4800, 1600 + n * 45); if (window.AtlasRgdTimer) AtlasRgdTimer(el.querySelector('[data-a="next"]'), ms, () => step === s0); later(() => { if (step === s0 && !STEPS[step].last) go(step + 1); }, ms); }
    function solved() { played = true; busy = false; sel = -1; clearMarks(); SFX.chime(); tip(''); if (L.s[step].done) say(L.s[step].done); buttons(); autoNext(); }
    function go(n) {
      if (n < 0 || STEPS[n] && STEPS[n].last && n > step + 1) {}
      if (n < 0 || n >= STEPS.length) { if (ctx.onExit) ctx.onExit(); return; }
      step = n; played = false; busy = false; sel = -1;
      timers.forEach(clearTimeout); timers = []; clearMarks(); tip('');
      st = stateOf(STEPS[step]);
      const cnt = setBoard(); later(showTask, 300 + cnt * 30);
      say(L.s[step].say); buttons();
    }
    async function onClick(ev) {
      if (stopped || busy || played || !st) return; const s = STEPS[step]; if (!s.act) return;
      const p0 = T3.pick(ev, Y); if (!p0) return; const p = toLocal(p0);
      const c = Math.floor(p.x + 4), r = 7 - Math.floor(p.z + 4); if (c < 0 || c > 7 || r < 0 || r > 7) return; const i = r * 8 + c;
      if (s.act === 'team') { if (st.b[i] === E.PC(1, K)) solved(); else if (st.b[i]) { tip(L.nope); SFX.nope(); } return; }
      const ms = E.moves(st);
      if (sel >= 0) { const m = ms.find(x => x.f === sel && x.t === i); if (m) { if (!okMove(m)) { tip(L.want); SFX.nope(); sel = -1; showTask(); return; } busy = true; sel = -1; clearMarks(); await travel(m); const ev2 = E.apply(st, m); if (ev2.boat) { ev2.boat.forEach(q => { const g = pcs[q]; if (g) { G.remove(g); delete pcs[q]; } }); if (SND) SND.boat(); } if (ev2.cmd !== undefined && SND) SND.throne(); if ((ev2.capv || []).some(v => E.typeOf(v) === K) && SND) SND.gong(); solved(); return; } }
      const O = onlySq();
      if (st.b[i] && E.seatOf(st.b[i]) === ME && (!O || O.includes(i)) && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; if (SND) SND.pick(); showTask(); return; }
      if (sel >= 0) { tip(L.nope); sel = -1; showTask(); } else tip(L.own);
    }
    $('[data-a=next]').onclick = () => { if (STEPS[step].last && ctx.onStart) ctx.onStart(); else go(step + 1); };
    $('[data-a=back]').onclick = () => { if (step === 0 || STEPS[step].last) { if (ctx.onExit) ctx.onExit(); return; } go(step - 1); };
    const sfxBtn = $('[data-a=sfx]'), paintSfx = () => { sfxBtn.classList.toggle('off', !SFX.on); sfxBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>${SFX.on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="M16 9l6 6M22 9l-6 6"/>'}</svg>`; };
    sfxBtn.onclick = () => { SFX.toggle(); paintSfx(); }; paintSfx();
    ctx.el.addEventListener('click', onClick);
    const onKey = e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.stopPropagation(); e.preventDefault(); const nx = $('[data-a=next]'); if (nx.disabled || (e.key === 'ArrowRight' && STEPS[step].last)) return; nx.click(); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (step) go(step - 1); }
    };
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => el.classList.add('on'));
    later(() => go(0), 300);
    try { localStorage.setItem('aicoding-chaturaji-rules-seen', '1'); } catch (e) {}
    const dbg = { step: () => step, go: n => go(n), st: () => st, at: i => { const [x, z] = D.pos(i), w = toWorld(x, z); return T3.project(w.x, w.z, Y); }, okMoves: () => E.moves(st).filter(m => okMove(m)).map(m => [m.f, m.t]), played: () => played, steps: STEPS.length, solve: () => { const m = E.moves(st).find(x => okMove(x) && (!onlySq() || onlySq().includes(x.f))); if (!m) { if (STEPS[step].act === 'team') return solved(); return; } busy = true; travel(m).then(() => { E.apply(st, m); solved(); }); } };
    window.__chRules = dbg;
    return { stop() { stopped = true; if (window.__chRules === dbg) delete window.__chRules; clearInterval(typeT); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); clearMarks(); board.remove(G); el.remove(); }, panel: el, _debug: dbg };
  }

  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.chaturaji = { start, TXT, NAME, GUIDE };
})();
