/* =====================================================================
   ダイヤモンドゲーム rules — a guided tour on the 3D table (the board and marbles chosen in the portal, atlas/models/diamond.js),
   told by the guide character ホシアナ / Starhole (a hole of the star board itself with a marble on its head, av/starhole-1, atlas/avatars/boss/diamond.js; 2026-12-05).
   Steps: hello · the goal (tap a hole of it) · a step · a hop · a chain to ★ · any colour, nothing captured · fill the goal ·
   a marble parked in your goal (the standard anti-blocking rule) · the Japanese king · 2/3/4/6 players · play.
   Every task is checked by the game's own rules (../board/diamond/engine.js); you play red, from the bottom point.
   Contract: AtlasRules.diamond = { start(ctx) → { stop(), panel } }; ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/starhole-1.webp';
  const NAME = { ja: 'ホシアナ', en: 'Starhole', zh: '星星洞', 'zh-TW': '星星洞', ko: '호시아나', es: 'Starhole', fr: 'Starhole', pt: 'Starhole', de: 'Starhole', ru: 'Стархоул', tr: 'Starhole', id: 'Starhole', hi: 'स्टारहोल', ar: 'ستارهول' };
  // cells by cube (x, z) — the engine's CELLS; red = seat 0 (bottom point), blue = seat 1 (top point)
  const STEPS = [
    { red: 'camp0', blue: 'camp3' },
    { red: 'camp0', blue: 'camp3', act: 'goal' },
    { red: [[0, 0]], act: 'step', glow: [[0, 0]] },
    { red: [[0, 2], [0, 1]], act: 'hop', glow: [[0, 2]], only: [[0, 2]] },
    { red: [[0, 4], [0, 3], [0, -3]], blue: [[0, 1], [0, -1]], act: 'chain', glow: [[0, 4]], only: [[0, 4]], star: [0, -4] },
    { red: [[-1, 2]], blue: [[-1, 1], [1, 1]], act: 'any', glow: [[-1, 2]], only: [[-1, 2]] },
    { red: 'fill', act: 'win' },
    { red: 'park', blue: 'parkB', act: 'win' },
    { king: [-3, 3], blue: [[-2, 2], [-1, 1], [0, 0]], rule: 'jp', act: 'king', glow: [[-3, 3]], only: [[-3, 3]], star: [1, -1] },
    { three: true },
    { red: 'camp0', blue: 'camp3', last: true },
  ];
  const TXT = {
    ja: { next: 'つぎへ', back: 'もどる', start: '対局してみる', again: 'もういちど', tap: '光っているところをタップ', own: '赤いビー玉をタップしてね', nope: 'そこへは行けないよ〜', want: 'お題の動かし方をさがしてね', s: [
      { say: 'ポコッ！ ボクは<b>ホシアナ</b>。星の盤の穴そのものなんだ。頭の上のビー玉、すてきでしょ？ 今日は六芒星の盤で遊ぶ<b>ダイヤモンドゲーム</b>を、いっしょに覚えよう！' },
      { say: 'キミは手前の<b>赤</b>。ゴールは<b>真向かいの三角</b>なんだ。10個のビー玉を、あそこへ全部はこび込んだら勝ち！ ゴールの穴をどれか1つタップしてみて。', done: 'そう、そこがゴール！ 青が出ていったあとを、キミのビー玉で埋めていくんだよ。' },
      { say: 'まずは<b>1歩</b>。ビー玉は、となりの空いた穴へ動けるよ。6方向どこでもOK！ 光っているビー玉をタップして、となりの穴へ動かしてね。', done: 'コロン！ これがいちばん基本の動き。' },
      { say: 'となりにビー玉があって、その向こうが空いていたら、<b>まっすぐ跳び越せる</b>んだ。光っているビー玉で、となりのビー玉を跳んでみて！', done: 'ぴょん！ 跳び越されたビー玉は取られずにそのまま。' },
      { say: '跳んだ先からまた跳べるなら、<b>同じ番に何回でも続けて跳べる</b>よ。途中でやめてもいいんだ。1手で<b>★</b>まで跳んでいってみて！', done: 'ぴょんぴょんぴょーん！ 長い連続ジャンプが、このゲームの醍醐味だよ。ポコポコッ！' },
      { say: '相手の<b>青いビー玉も跳び台</b>になるよ。取ったりはしないから、だれのビー玉も道に使えるんだ。青いビー玉を跳び越してみて！', done: 'そのとおり！ 相手の駒も、うまく使えば近道になるんだ。' },
      { say: 'ゴールの10個の穴が全部埋まったら<b>上がり</b>！ あと1個だよ。最後のビー玉をゴールに入れてみて！', done: '上がりー！ キミの勝ち。おめでとう、ポコッ！' },
      { say: 'もし相手が<b>自分の陣地にビー玉を残して居座っても大丈夫</b>。ゴールが全部埋まって、キミのビー玉が1つでも入っていれば上がりなんだ。最後の赤を入れてみて！', done: 'ほらね、上がり！ 居座りで邪魔されることはないよ。' },
      { say: '日本の遊び方には<b>王駒</b>があるよ。冠の王駒は、<b>一直線に並んだビー玉をまとめて跳び越せる</b>んだ。そのかわり、王駒はだれにも跳び越されない。王駒で3つまとめて跳んで、★へ！', done: 'ズドーン！ 王駒はひと跳びで盤を横切れるんだ。' },
      { say: 'ダイヤモンドゲームは<b>2・3・4・6人</b>で遊べるよ。3人なら1つおきの三角から、空いた向かいの三角へ競争。いちばん早く全部運んだ人の勝ち！', done: '' },
      { say: 'これで遊べるよ！ 長い連続ジャンプの道を作って、相手より先にゴールを埋めよう。さあ、対局してみよう！' },
    ] },
    en: { next: 'Next', back: 'Back', start: 'Play a game', again: 'Again', tap: 'Tap where it glows', own: 'Tap one of your red marbles', nope: "Can't go there!", want: 'Find the move the task asks for', s: [
      { say: 'Pop-pop! I\'m <b>Starhole</b>, a hole of the star board itself — see the marble sitting on my head? Let\'s learn <b>Chinese checkers</b> on the six-pointed star together!' },
      { say: 'You\'re <b>red</b>, at the front. Your goal is the <b>point straight across</b>: get all ten marbles in there and you win! Tap any hole of your goal.', done: 'Yes, that\'s home! You fill it as blue moves out.' },
      { say: 'First, a <b>step</b>: a marble rolls into a neighbouring empty hole — any of six directions. Tap the glowing marble, then a hole next to it.', done: 'Plop! That\'s the basic move.' },
      { say: 'With a marble next to you and an empty hole straight behind it, you <b>hop right over it</b>. Hop the glowing marble over its neighbour!', done: 'Boing! The marble you hopped stays put.' },
      { say: 'If you can hop again from where you land, <b>keep hopping in the same turn</b> — stop whenever you like. Hop all the way to <b>★</b> in one move!', done: 'Boing-boing-boing! Long chains are the heart of this game. Pop!' },
      { say: '<b>Blue marbles are stepping stones too</b>. Nothing gets captured, so every marble is part of the road. Hop over a blue one!', done: 'Exactly! An opponent\'s marble can be your shortcut.' },
      { say: 'Fill all ten holes of your goal and you\'re <b>home</b>! One to go — bring the last marble in!', done: 'Home! You win. Congrats, pop!' },
      { say: 'If an opponent <b>leaves a marble parked at home</b> to block you, no worries: a full goal with at least one of yours still wins. Bring your last red in!', done: 'See? Home! Parking can\'t stop you.' },
      { say: 'The Japanese way has a <b>king</b>. The crowned king <b>hops a whole straight line of marbles at once</b> — but nobody may hop the king. Hop all three with the king, to ★!', done: 'Whoosh! The king crosses the board in one bound.' },
      { say: 'You can play with <b>2, 3, 4 or 6</b>. With three, everyone starts on every other point and races to the empty point across. First to bring them all wins!', done: '' },
      { say: 'You\'re ready! Build long hopping roads and fill your goal first. Let\'s play!' },
    ] },
    zh: { next: '下一步', back: '返回', start: '开始对局', again: '再来一次', tap: '点一下发光的地方', own: '请点你的红色弹珠', nope: '那里去不了哦～', want: '找找题目要求的走法吧', s: [
      { say: '啵啵！我是<b>星星洞</b>，就是星星棋盘上的一个洞。看到我头上的弹珠了吗？今天一起来学六角星棋盘上的<b>跳棋</b>吧！' },
      { say: '你是前面的<b>红方</b>。目标是<b>正对面的三角</b>，把10颗弹珠全部送进去就赢啦！点一下目标里的任意一个孔吧。', done: '对，那就是目标！蓝方离开后，用你的弹珠把它填满。' },
      { say: '先是<b>走一步</b>：弹珠可以走到相邻的空孔，六个方向都行！点发光的弹珠，再点旁边的孔。', done: '咕咚！这是最基本的走法。' },
      { say: '旁边有弹珠、它后面又是空孔时，就能<b>直线跳过去</b>。用发光的弹珠跳过旁边的弹珠吧！', done: '跳！被跳过的弹珠不会被吃掉。' },
      { say: '落下后还能跳的话，<b>同一回合可以一直跳下去</b>，也能中途停下。一步跳到<b>★</b>吧！', done: '跳跳跳！长长的连跳就是这个游戏的精髓。啵！' },
      { say: '<b>蓝色弹珠也能当跳板</b>。不会吃子，所以谁的弹珠都能当路用。跳过一颗蓝色弹珠吧！', done: '没错！对手的棋子用好了也是近路。' },
      { say: '目标的10个孔全部填满就<b>到达</b>啦！还差1颗，把最后一颗送进去吧！', done: '到达！你赢了。恭喜，啵！' },
      { say: '就算对手<b>把弹珠赖在自己阵地里</b>挡你也没关系：目标填满、且至少有一颗是你的，就算到达。把最后的红珠送进去！', done: '看吧，到达！赖着不走也挡不住你。' },
      { say: '日本玩法里有<b>王棋</b>。戴王冠的王棋能<b>一次跳过一整排弹珠</b>，但谁都不能跳过王棋。用王棋一口气跳过3颗，到★！', done: '咻——！王棋一跳就能横越棋盘。' },
      { say: '跳棋可以<b>2、3、4、6人</b>玩。3人时各自从相隔的三角出发，比赛谁先到达对面空着的三角！', done: '' },
      { say: '可以开始玩啦！搭出长长的跳跃之路，比对手更早填满目标吧。来对局吧！' },
    ] },
    'zh-TW': { next: '下一步', back: '返回', start: '開始對局', again: '再來一次', tap: '點一下發光的地方', own: '請點你的紅色彈珠', nope: '那裡去不了喔～', want: '找找題目要求的走法吧', s: [
      { say: '啵啵！我是<b>星星洞</b>，就是星星棋盤上的一個洞。看到我頭上的彈珠了嗎？今天一起來學六角星棋盤上的<b>跳棋</b>吧！' },
      { say: '你是前面的<b>紅方</b>。目標是<b>正對面的三角</b>，把10顆彈珠全部送進去就贏啦！點一下目標裡的任意一個孔吧。', done: '對，那就是目標！藍方離開後，用你的彈珠把它填滿。' },
      { say: '先是<b>走一步</b>：彈珠可以走到相鄰的空孔，六個方向都行！點發光的彈珠，再點旁邊的孔。', done: '咕咚！這是最基本的走法。' },
      { say: '旁邊有彈珠、它後面又是空孔時，就能<b>直線跳過去</b>。用發光的彈珠跳過旁邊的彈珠吧！', done: '跳！被跳過的彈珠不會被吃掉。' },
      { say: '落下後還能跳的話，<b>同一回合可以一直跳下去</b>，也能中途停下。一步跳到<b>★</b>吧！', done: '跳跳跳！長長的連跳就是這個遊戲的精髓。啵！' },
      { say: '<b>藍色彈珠也能當跳板</b>。不會吃子，所以誰的彈珠都能當路用。跳過一顆藍色彈珠吧！', done: '沒錯！對手的棋子用好了也是近路。' },
      { say: '目標的10個孔全部填滿就<b>到達</b>啦！還差1顆，把最後一顆送進去吧！', done: '到達！你贏了。恭喜，啵！' },
      { say: '就算對手<b>把彈珠賴在自己陣地裡</b>擋你也沒關係：目標填滿、且至少有一顆是你的，就算到達。把最後的紅珠送進去！', done: '看吧，到達！賴著不走也擋不住你。' },
      { say: '日本玩法裡有<b>王棋</b>。戴王冠的王棋能<b>一次跳過一整排彈珠</b>，但誰都不能跳過王棋。用王棋一口氣跳過3顆，到★！', done: '咻——！王棋一跳就能橫越棋盤。' },
      { say: '跳棋可以<b>2、3、4、6人</b>玩。3人時各自從相隔的三角出發，比賽誰先到達對面空著的三角！', done: '' },
      { say: '可以開始玩啦！搭出長長的跳躍之路，比對手更早填滿目標吧。來對局吧！' },
    ] },
    ko: { next: '다음', back: '이전', start: '대국해 보기', again: '한 번 더', tap: '빛나는 곳을 탭', own: '빨간 구슬을 탭해 줘', nope: '거기는 못 가~', want: '문제가 원하는 움직임을 찾아봐', s: [
      { say: '뽕! 나는 <b>호시아나</b>, 별 모양 판의 구멍 그 자체야. 머리 위의 구슬 멋지지? 오늘은 육각별 판에서 하는 <b>다이아몬드 게임</b>을 같이 배워 보자!' },
      { say: '너는 앞쪽의 <b>빨강</b>. 골은 <b>바로 맞은편 삼각형</b>이야. 구슬 10개를 전부 저기로 옮기면 승리! 골의 칸을 아무거나 탭해 봐.', done: '맞아, 거기가 골! 파랑이 빠져나간 자리를 네 구슬로 채우는 거야.' },
      { say: '먼저 <b>한 걸음</b>. 구슬은 옆의 빈 칸으로 갈 수 있어. 6방향 어디든 OK! 빛나는 구슬을 탭하고 옆 칸으로 옮겨 봐.', done: '데구루! 이게 가장 기본 움직임이야.' },
      { say: '옆에 구슬이 있고 그 너머가 비어 있으면 <b>곧장 뛰어넘을 수 있어</b>. 빛나는 구슬로 옆 구슬을 넘어 봐!', done: '폴짝! 넘은 구슬은 잡히지 않고 그대로야.' },
      { say: '착지한 곳에서 또 뛸 수 있으면 <b>같은 차례에 몇 번이든 계속</b> 뛸 수 있어. 중간에 멈춰도 돼. 한 수에 <b>★</b>까지 뛰어가 봐!', done: '폴짝폴짝폴짝! 긴 연속 점프가 이 게임의 묘미야. 뽕!' },
      { say: '<b>파란 구슬도 발판</b>이 돼. 잡지 않으니까 누구 구슬이든 길로 쓸 수 있어. 파란 구슬을 넘어 봐!', done: '맞아! 상대 말도 잘 쓰면 지름길이 돼.' },
      { say: '골의 10칸이 전부 차면 <b>골인</b>! 하나 남았어. 마지막 구슬을 골에 넣어 봐!', done: '골인! 네가 이겼어. 축하해, 뽕!' },
      { say: '상대가 <b>자기 진지에 구슬을 남겨 눌러앉아도 괜찮아</b>. 골이 다 차고 네 구슬이 하나라도 있으면 골인이야. 마지막 빨강을 넣어 봐!', done: '봐, 골인! 눌러앉아도 방해할 수 없어.' },
      { say: '일본식에는 <b>왕말</b>이 있어. 왕관을 쓴 왕말은 <b>일직선으로 늘어선 구슬을 한꺼번에 넘을 수 있어</b>. 대신 왕말은 아무도 못 넘어. 왕말로 3개를 한꺼번에 넘어 ★로!', done: '쿵! 왕말은 한 번에 판을 가로질러.' },
      { say: '다이아몬드 게임은 <b>2·3·4·6명</b>이 할 수 있어. 3명이면 하나 건너 삼각형에서 출발해 비어 있는 맞은편으로 경주! 먼저 다 옮긴 사람이 이겨!', done: '' },
      { say: '이제 할 수 있어! 긴 점프 길을 만들어서 상대보다 먼저 골을 채우자. 대국해 보자!' },
    ] },
    es: { next: 'Siguiente', back: 'Atrás', start: 'Jugar', again: 'Otra vez', tap: 'Toca donde brilla', own: 'Toca una de tus canicas rojas', nope: '¡Ahí no se puede!', want: 'Busca el movimiento que pide la tarea', s: [
      { say: '¡Pop-pop! Soy <b>Starhole</b>, un agujero de la estrella en persona: ¿ves la canica que llevo en la cabeza? ¡Aprendamos juntos las <b>damas chinas</b> en la estrella de seis puntas!' },
      { say: 'Tú eres el <b>rojo</b>, delante. Tu meta es la <b>punta justo enfrente</b>: ¡mete allí tus diez canicas y ganas! Toca un hueco de tu meta.', done: '¡Sí, esa es tu casa! La llenarás cuando el azul salga.' },
      { say: 'Primero, un <b>paso</b>: una canica rueda a un hueco vecino vacío, en seis direcciones. Toca la canica brillante y luego un hueco a su lado.', done: '¡Plop! Ese es el movimiento básico.' },
      { say: 'Con una canica al lado y un hueco libre justo detrás, <b>saltas por encima</b>. ¡Salta con la canica brillante sobre su vecina!', done: '¡Boing! La canica saltada se queda en su sitio.' },
      { say: 'Si desde donde caes puedes volver a saltar, <b>sigue en el mismo turno</b>, y para cuando quieras. ¡Llega hasta la <b>★</b> en una jugada!', done: '¡Boing, boing, boing! Las cadenas largas son el alma del juego. ¡Pop!' },
      { say: '<b>Las canicas azules también sirven de trampolín</b>. No se captura nada, así que todas forman tu camino. ¡Salta sobre una azul!', done: '¡Exacto! Una canica rival puede ser tu atajo.' },
      { say: 'Llena los diez huecos de tu meta y estás <b>en casa</b>. ¡Falta una: mete la última canica!', done: '¡En casa! Ganaste. ¡Felicidades, pop!' },
      { say: 'Si un rival <b>deja una canica estacionada en su casa</b> para bloquearte, tranquilo: una meta llena con al menos una tuya gana igual. ¡Mete tu última roja!', done: '¿Ves? ¡En casa! Estacionarse no te frena.' },
      { say: 'La versión japonesa tiene un <b>rey</b>. El rey coronado <b>salta una fila recta entera de una vez</b>, pero nadie puede saltar al rey. ¡Salta las tres con el rey, hasta la ★!', done: '¡Zas! El rey cruza el tablero de un salto.' },
      { say: 'Se juega entre <b>2, 3, 4 o 6</b>. Con tres, cada uno sale de una punta alterna y corre hacia la punta vacía de enfrente. ¡Gana quien llegue primero con todas!', done: '' },
      { say: '¡Ya puedes jugar! Construye caminos largos de saltos y llena tu meta primero. ¡A jugar!' },
    ] },
    fr: { next: 'Suivant', back: 'Retour', start: 'Jouer', again: 'Encore', tap: 'Touche ce qui brille', own: 'Touche une de tes billes rouges', nope: 'Impossible d’aller là !', want: 'Trouve le coup demandé', s: [
      { say: 'Pop-pop ! Je suis <b>Starhole</b>, un trou de l’étoile en personne — tu vois la bille posée sur ma tête ? Apprenons ensemble les <b>dames chinoises</b> sur l’étoile à six branches !' },
      { say: 'Tu es le <b>rouge</b>, devant. Ton but est la <b>pointe juste en face</b> : rentres-y tes dix billes et tu gagnes ! Touche un trou de ton but.', done: 'Oui, c’est ta maison ! Tu la rempliras quand le bleu en sortira.' },
      { say: 'D’abord, un <b>pas</b> : une bille roule vers un trou voisin vide, dans six directions. Touche la bille lumineuse, puis un trou à côté.', done: 'Plop ! Voilà le coup de base.' },
      { say: 'Avec une bille à côté et un trou libre juste derrière, tu <b>sautes par-dessus</b>. Fais sauter la bille lumineuse par-dessus sa voisine !', done: 'Boing ! La bille sautée reste à sa place.' },
      { say: 'Si tu peux ressauter d’où tu atterris, <b>continue dans le même tour</b>, et arrête-toi quand tu veux. Va jusqu’à l’<b>★</b> en un coup !', done: 'Boing, boing, boing ! Les longues chaînes, c’est tout le sel du jeu. Pop !' },
      { say: '<b>Les billes bleues servent aussi d’appui</b>. Rien n’est pris : toutes les billes forment ta route. Saute par-dessus une bleue !', done: 'Exactement ! Une bille adverse peut devenir ton raccourci.' },
      { say: 'Remplis les dix trous de ton but et tu es <b>rentré</b> ! Plus qu’une : rentre la dernière bille !', done: 'Rentré ! Tu as gagné. Bravo, pop !' },
      { say: 'Si un adversaire <b>laisse une bille garée chez lui</b> pour te bloquer, pas de souci : un but plein avec au moins une des tiennes gagne quand même. Rentre ta dernière rouge !', done: 'Tu vois ? Rentré ! Se garer ne t’arrête pas.' },
      { say: 'La règle japonaise a un <b>roi</b>. Le roi couronné <b>saute toute une rangée droite d’un coup</b>, mais personne ne saute le roi. Saute les trois avec le roi, jusqu’à l’★ !', done: 'Hop ! Le roi traverse le plateau d’un bond.' },
      { say: 'On joue à <b>2, 3, 4 ou 6</b>. À trois, chacun part d’une pointe sur deux et file vers la pointe vide d’en face. Le premier à tout rentrer gagne !', done: '' },
      { say: 'Tu es prêt ! Bâtis de longs chemins de sauts et remplis ton but le premier. À toi de jouer !' },
    ] },
    pt: { next: 'Próximo', back: 'Voltar', start: 'Jogar', again: 'De novo', tap: 'Toque onde brilha', own: 'Toque uma das suas bolinhas vermelhas', nope: 'Não dá para ir aí!', want: 'Ache o lance que a tarefa pede', s: [
      { say: 'Pop-pop! Sou o <b>Starhole</b>, um buraco da própria estrela — viu a bolinha na minha cabeça? Vamos aprender juntos as <b>damas chinesas</b> na estrela de seis pontas!' },
      { say: 'Você é o <b>vermelho</b>, na frente. Sua meta é a <b>ponta bem em frente</b>: leve suas dez bolinhas para lá e vence! Toque um furo da sua meta.', done: 'Isso, é a sua casa! Você a preenche quando o azul sair.' },
      { say: 'Primeiro, um <b>passo</b>: a bolinha rola para um furo vizinho vazio, em seis direções. Toque a bolinha brilhante e depois um furo ao lado.', done: 'Plop! Esse é o lance básico.' },
      { say: 'Com uma bolinha ao lado e um furo livre logo atrás, você <b>salta por cima</b>. Salte com a bolinha brilhante sobre a vizinha!', done: 'Boing! A bolinha saltada fica onde está.' },
      { say: 'Se puder saltar de novo de onde cair, <b>continue no mesmo turno</b> — pare quando quiser. Chegue até a <b>★</b> em um lance!', done: 'Boing, boing, boing! Cadeias longas são a alma do jogo. Pop!' },
      { say: '<b>As bolinhas azuis também servem de apoio</b>. Nada é capturado, então todas viram caminho. Salte sobre uma azul!', done: 'Isso! A peça rival pode ser seu atalho.' },
      { say: 'Encha os dez furos da meta e você está <b>em casa</b>! Falta uma: leve a última bolinha!', done: 'Em casa! Você venceu. Parabéns, pop!' },
      { say: 'Se um rival <b>deixar uma bolinha estacionada em casa</b> para bloquear, tudo bem: meta cheia com pelo menos uma sua vence. Leve sua última vermelha!', done: 'Viu? Em casa! Estacionar não te segura.' },
      { say: 'A regra japonesa tem um <b>rei</b>. O rei coroado <b>salta uma fileira reta inteira de uma vez</b>, mas ninguém salta o rei. Salte as três com o rei, até a ★!', done: 'Zás! O rei cruza o tabuleiro num salto.' },
      { say: 'Dá para jogar com <b>2, 3, 4 ou 6</b>. Com três, cada um sai de uma ponta alternada rumo à ponta vazia da frente. Quem levar todas primeiro vence!', done: '' },
      { say: 'Pronto para jogar! Monte caminhos longos de saltos e encha sua meta primeiro. Vamos jogar!' },
    ] },
    de: { next: 'Weiter', back: 'Zurück', start: 'Partie spielen', again: 'Nochmal', tap: 'Tippe, wo es leuchtet', own: 'Tippe eine deiner roten Kugeln an', nope: 'Da geht’s nicht hin!', want: 'Finde den Zug, den die Aufgabe will', s: [
      { say: 'Plopp-plopp! Ich bin <b>Starhole</b>, ein Loch des Sternbretts selbst – siehst du die Murmel auf meinem Kopf? Lernen wir zusammen <b>Sternhalma</b> auf dem sechszackigen Stern!' },
      { say: 'Du bist <b>Rot</b>, vorne. Dein Ziel ist die <b>Spitze genau gegenüber</b>: Bring alle zehn Kugeln dorthin, dann gewinnst du! Tippe ein Loch deines Ziels an.', done: 'Genau, dein Zuhause! Du füllst es, wenn Blau auszieht.' },
      { say: 'Zuerst ein <b>Schritt</b>: Eine Kugel rollt in ein leeres Nachbarloch, in alle sechs Richtungen. Tippe die leuchtende Kugel, dann ein Nachbarloch.', done: 'Plopp! Das ist der Grundzug.' },
      { say: 'Liegt neben dir eine Kugel und dahinter ein freies Loch, <b>springst du drüber</b>. Lass die leuchtende Kugel über ihren Nachbarn springen!', done: 'Boing! Die übersprungene Kugel bleibt liegen.' },
      { say: 'Kannst du vom Landeplatz wieder springen, <b>mach im selben Zug weiter</b> — aufhören darfst du jederzeit. Spring in einem Zug bis zum <b>★</b>!', done: 'Boing-boing-boing! Lange Ketten sind das Herz des Spiels. Plopp!' },
      { say: '<b>Auch blaue Kugeln sind Sprungsteine</b>. Geschlagen wird nichts, also gehört jede Kugel zu deinem Weg. Spring über eine blaue!', done: 'Genau! Eine fremde Kugel kann deine Abkürzung sein.' },
      { say: 'Füll alle zehn Löcher deines Ziels und du bist <b>daheim</b>! Noch eine — bring die letzte Kugel rein!', done: 'Daheim! Du gewinnst. Glückwunsch, plopp!' },
      { say: 'Lässt ein Gegner <b>eine Kugel daheim parken</b>, um dich zu blockieren, kein Problem: Ein volles Ziel mit mindestens einer eigenen gewinnt trotzdem. Bring deine letzte Rote rein!', done: 'Siehst du? Daheim! Parken hält dich nicht auf.' },
      { say: 'Die japanische Regel hat einen <b>König</b>. Der gekrönte König <b>überspringt eine ganze gerade Reihe auf einmal</b> — aber niemand darf den König überspringen. Spring mit dem König über alle drei zum ★!', done: 'Wusch! Der König quert das Brett mit einem Satz.' },
      { say: 'Man spielt zu <b>2, 3, 4 oder 6</b>. Zu dritt startet jeder in jeder zweiten Spitze und rennt zur leeren Spitze gegenüber. Wer zuerst alle drin hat, gewinnt!', done: '' },
      { say: 'Du bist bereit! Bau lange Sprungwege und füll dein Ziel als Erster. Los geht’s!' },
    ] },
    ru: { next: 'Далее', back: 'Назад', start: 'Сыграть', again: 'Ещё раз', tap: 'Коснитесь того, что светится', own: 'Коснитесь своего красного шарика', nope: 'Туда нельзя!', want: 'Найдите ход, который просит задание', s: [
      { say: 'Чпок-чпок! Я <b>Стархоул</b>, лунка самой звёздной доски — видишь шарик у меня на голове? Давай вместе освоим <b>китайские шашки</b> на шестиконечной звезде!' },
      { say: 'Ты — <b>красные</b>, впереди. Цель — <b>луч прямо напротив</b>: заведи туда все десять шариков и победишь! Коснись любой лунки цели.', done: 'Да, это твой дом! Займёшь его, когда синие уйдут.' },
      { say: 'Сначала <b>шаг</b>: шарик катится в соседнюю пустую лунку, в любом из шести направлений. Коснись светящегося шарика, потом соседней лунки.', done: 'Плюх! Это базовый ход.' },
      { say: 'Если рядом шарик, а прямо за ним пусто, <b>перепрыгни через него</b>. Перепрыгни светящимся шариком соседа!', done: 'Прыг! Перепрыгнутый шарик остаётся на месте.' },
      { say: 'Если с места приземления можно прыгнуть снова, <b>прыгай дальше в тот же ход</b> — и останавливайся когда хочешь. Допрыгай до <b>★</b> за один ход!', done: 'Прыг-прыг-прыг! Длинные цепочки — душа этой игры. Чпок!' },
      { say: '<b>Синие шарики — тоже опоры</b>. Никого не снимают, так что любой шарик — часть дороги. Перепрыгни синий!', done: 'Точно! Чужой шарик может стать коротким путём.' },
      { say: 'Заполни все десять лунок цели — и ты <b>дома</b>! Остался один — заведи последний шарик!', done: 'Дома! Ты победил. Поздравляю, бульк!' },
      { say: 'Если соперник <b>оставит шарик дома</b>, чтобы мешать, не беда: заполненная цель хотя бы с одним твоим всё равно победа. Заведи последний красный!', done: 'Видишь? Дома! Застрявший шарик не помеха.' },
      { say: 'В японских правилах есть <b>король</b>. Король в короне <b>перепрыгивает целый прямой ряд разом</b>, но через короля прыгать нельзя. Перепрыгни королём все три к ★!', done: 'Вжух! Король пересекает доску одним махом.' },
      { say: 'Играют вдвоём, втроём, вчетвером или <b>вшестером</b>. Втроём каждый стартует через луч и мчится к пустому лучу напротив. Кто первым заведёт всех — победил!', done: '' },
      { say: 'Готово! Строй длинные пути прыжков и заполни цель первым. Сыграем!' },
    ] },
    tr: { next: 'İleri', back: 'Geri', start: 'Oyna', again: 'Tekrar', tap: 'Parlayan yere dokun', own: 'Kırmızı bilyelerinden birine dokun', nope: 'Oraya gidilmez!', want: 'Görevin istediği hamleyi bul', s: [
      { say: 'Pıt-pıt! Ben <b>Starhole</b>, yıldız tahtasının ta kendisi olan bir delik — başımdaki bilyeyi gördün mü? Altı köşeli yıldızda <b>Çin damasını</b> birlikte öğrenelim!' },
      { say: 'Sen öndeki <b>kırmızısın</b>. Hedefin <b>tam karşıdaki köşe</b>: on bilyenin hepsini oraya sokarsan kazanırsın! Hedefindeki bir deliğe dokun.', done: 'Evet, evin orası! Mavi çıktıkça doldurursun.' },
      { say: 'Önce bir <b>adım</b>: bilye yanındaki boş deliğe yuvarlanır, altı yönden biri. Parlayan bilyeye, sonra yanındaki deliğe dokun.', done: 'Tıp! Temel hamle bu.' },
      { say: 'Yanında bir bilye ve hemen arkasında boş delik varsa <b>üstünden atlarsın</b>. Parlayan bilyeyle yanındakinin üstünden atla!', done: 'Hop! Üstünden atlanan bilye yerinde kalır.' },
      { say: 'İndiğin yerden yine atlayabiliyorsan <b>aynı turda devam et</b> — istediğinde dur. Tek hamlede <b>★</b>’a kadar atla!', done: 'Hop hop hop! Uzun zincirler bu oyunun ruhu. Pıt!' },
      { say: '<b>Mavi bilyeler de basamaktır</b>. Hiçbir taş alınmaz, her bilye yolunun parçası. Bir mavinin üstünden atla!', done: 'Aynen! Rakip bilye senin kısa yolun olabilir.' },
      { say: 'Hedefinin on deliğini doldur, <b>eve vardın</b>! Bir tane kaldı — son bilyeyi sok!', done: 'Vardın! Kazandın. Tebrikler, pıt!' },
      { say: 'Rakip seni engellemek için <b>evinde bilye bırakırsa</b> dert etme: içinde en az bir bilyen olan dolu hedef yine kazanır. Son kırmızını sok!', done: 'Gördün mü? Vardın! Beklemek seni durduramaz.' },
      { say: 'Japon kuralında bir <b>kral</b> var. Taçlı kral <b>düz bir sırayı tek seferde atlar</b>, ama kralın üstünden kimse atlayamaz. Kralla üçünü birden atla, ★’a!', done: 'Vın! Kral tahtayı tek sıçrayışta geçer.' },
      { say: '<b>2, 3, 4 ya da 6</b> kişi oynanır. Üç kişide herkes birer atlayarak köşelerden başlar ve karşıdaki boş köşeye yarışır. Hepsini ilk getiren kazanır!', done: '' },
      { say: 'Hazırsın! Uzun atlama yolları kur ve hedefini önce doldur. Hadi oynayalım!' },
    ] },
    id: { next: 'Lanjut', back: 'Kembali', start: 'Main', again: 'Lagi', tap: 'Ketuk yang menyala', own: 'Ketuk salah satu kelereng merahmu', nope: 'Tak bisa ke sana!', want: 'Cari langkah yang diminta', s: [
      { say: 'Pop-pop! Aku <b>Starhole</b>, lubang papan bintang itu sendiri — lihat kelereng di kepalaku? Ayo belajar <b>dam Cina</b> di papan bintang enam bersama!' },
      { say: 'Kamu <b>merah</b>, di depan. Tujuanmu <b>ujung tepat di seberang</b>: bawa sepuluh kelereng ke sana dan kamu menang! Ketuk satu lubang di tujuanmu.', done: 'Ya, itu rumahmu! Isi saat biru keluar.' },
      { say: 'Pertama, <b>satu langkah</b>: kelereng menggelinding ke lubang kosong di sebelahnya, enam arah. Ketuk kelereng menyala, lalu lubang di sampingnya.', done: 'Plop! Itu langkah dasarnya.' },
      { say: 'Bila ada kelereng di sebelah dan lubang kosong tepat di baliknya, <b>lompati saja</b>. Lompatkan kelereng menyala melewati tetangganya!', done: 'Boing! Kelereng yang dilompati tetap di tempatnya.' },
      { say: 'Bila dari tempat mendarat bisa melompat lagi, <b>lanjutkan di giliran yang sama</b> — berhenti kapan saja. Lompat sampai <b>★</b> dalam satu langkah!', done: 'Boing-boing-boing! Rantai panjang adalah jiwa permainan ini. Pop!' },
      { say: '<b>Kelereng biru juga jadi pijakan</b>. Tak ada yang dimakan, jadi semua kelereng bagian dari jalanmu. Lompati yang biru!', done: 'Tepat! Kelereng lawan bisa jadi jalan pintasmu.' },
      { say: 'Isi kesepuluh lubang tujuanmu dan kamu <b>sampai</b>! Tinggal satu — masukkan kelereng terakhir!', done: 'Sampai! Kamu menang. Selamat, pop!' },
      { say: 'Kalau lawan <b>meninggalkan kelereng parkir di rumahnya</b> untuk menghalangi, tenang: tujuan penuh dengan minimal satu milikmu tetap menang. Masukkan merah terakhirmu!', done: 'Lihat? Sampai! Parkir tak bisa menghentikanmu.' },
      { say: 'Aturan Jepang punya <b>raja</b>. Raja bermahkota <b>melompati satu barisan lurus sekaligus</b>, tapi tak ada yang boleh melompati raja. Lompati ketiganya dengan raja, ke ★!', done: 'Wus! Raja menyeberangi papan sekali lompat.' },
      { say: 'Bisa dimainkan <b>2, 3, 4, atau 6</b> orang. Bertiga, tiap orang mulai dari ujung berselang dan berlomba ke ujung kosong di seberang. Yang pertama memindahkan semuanya menang!', done: '' },
      { say: 'Kamu siap! Buat jalan lompatan panjang dan isi tujuanmu lebih dulu. Ayo main!' },
    ] },
    hi: { next: 'आगे', back: 'पीछे', start: 'खेलें', again: 'फिर से', tap: 'जो चमक रहा है उसे छुएँ', own: 'अपना एक लाल कंचा छुएँ', nope: 'वहाँ नहीं जा सकते!', want: 'काम वाली चाल खोजें', s: [
      { say: 'पॉप-पॉप! मैं <b>स्टारहोल</b> हूँ, तारे वाले बोर्ड का एक छेद, सिर पर कंचा लिए. चलो छह कोनों वाले तारे पर <b>चाइनीज़ चेकर्स</b> साथ सीखें!' },
      { say: 'आप आगे वाले <b>लाल</b> हैं. लक्ष्य है <b>ठीक सामने का कोना</b>: दसों कंचे वहाँ पहुँचा दो, जीत! लक्ष्य का कोई छेद छुएँ.', done: 'हाँ, यही घर है! नीला निकलेगा तो आप इसे भरेंगे.' },
      { say: 'पहले <b>एक कदम</b>: कंचा पास के खाली छेद में लुढ़कता है, छह में से किसी भी दिशा में. चमकता कंचा छुएँ, फिर पास का छेद.', done: 'टप! यही बुनियादी चाल है.' },
      { say: 'पास में कंचा हो और ठीक पीछे छेद खाली, तो <b>उसे लाँघ जाओ</b>. चमकते कंचे से पड़ोसी को लाँघो!', done: 'बोइंग! लाँघा गया कंचा वहीं रहता है.' },
      { say: 'उतरकर फिर लाँघ सको तो <b>उसी बारी में आगे बढ़ते रहो</b> — जब चाहो रुको. एक चाल में <b>★</b> तक पहुँचो!', done: 'बोइंग-बोइंग-बोइंग! लंबी कड़ियाँ ही इस खेल की जान हैं. पॉप!' },
      { say: '<b>नीले कंचे भी सीढ़ी हैं</b>. कोई नहीं कटता, तो हर कंचा रास्ते का हिस्सा है. किसी नीले को लाँघो!', done: 'बिलकुल! विरोधी का कंचा भी छोटा रास्ता बन सकता है.' },
      { say: 'लक्ष्य के दसों छेद भरो और आप <b>घर</b> पहुँचे! एक बचा — आख़िरी कंचा अंदर लाओ!', done: 'घर! आप जीते. बधाई हो, पॉप!' },
      { say: 'अगर विरोधी रोकने के लिए <b>अपना कंचा घर में छोड़ दे</b>, चिंता नहीं: भरा लक्ष्य जिसमें आपका कम से कम एक हो, जीत है. आख़िरी लाल अंदर लाओ!', done: 'देखा? घर! अड़ा कंचा रोक नहीं सकता.' },
      { say: 'जापानी नियम में <b>राजा</b> होता है. मुकुट वाला राजा <b>एक सीधी कतार एक साथ लाँघता है</b>, पर राजा को कोई नहीं लाँघ सकता. राजा से तीनों लाँघकर ★ तक!', done: 'धम! राजा एक छलाँग में बोर्ड पार कर लेता है.' },
      { say: 'यह <b>2, 3, 4 या 6</b> लोग खेलते हैं. तीन में हर कोई एक छोड़कर कोने से शुरू करता है और सामने के खाली कोने तक दौड़ता है. जो पहले सब पहुँचा दे, जीता!', done: '' },
      { say: 'अब आप तैयार हैं! लंबे छलाँग-रास्ते बनाओ और लक्ष्य पहले भरो. चलो खेलें!' },
    ] },
    ar: { next: 'التالي', back: 'رجوع', start: 'العب', again: 'مرة أخرى', tap: 'المس ما يضيء', own: 'المس إحدى كراتك الحمراء', nope: 'لا يمكن الذهاب هناك!', want: 'ابحث عن النقلة المطلوبة', s: [
      { say: 'بوب بوب! أنا <b>ستارهول</b>، ثقب من لوح النجمة نفسه — أترى الكرة الزجاجية فوق رأسي؟ لنتعلّم معًا <b>الداما الصينية</b> على النجمة السداسية!' },
      { say: 'أنت <b>الأحمر</b> في الأمام. هدفك <b>الرأس المقابل تمامًا</b>: أدخل كراتك العشر هناك وتفوز! المس أي ثقب في هدفك.', done: 'نعم، هذا بيتك! ستملؤه حين يخرج الأزرق.' },
      { say: 'أولًا <b>خطوة</b>: تتدحرج الكرة إلى ثقب مجاور فارغ، في أي من الاتجاهات الست. المس الكرة المضيئة ثم ثقبًا بجانبها.', done: 'بلوب! هذه هي النقلة الأساسية.' },
      { say: 'إذا كانت بجانبك كرة وخلفها مباشرة ثقب فارغ، <b>اقفز فوقها</b>. اقفز بالكرة المضيئة فوق جارتها!', done: 'بوينغ! تبقى الكرة المقفوز فوقها في مكانها.' },
      { say: 'إن استطعت القفز مجددًا من حيث هبطت، <b>تابع في الدور نفسه</b> وتوقف متى شئت. اقفز حتى <b>★</b> في نقلة واحدة!', done: 'بوينغ بوينغ بوينغ! السلاسل الطويلة روح هذه اللعبة. بوب!' },
      { say: '<b>الكرات الزرقاء أيضًا حجارة عبور</b>. لا يُؤكل شيء، فكل كرة جزء من طريقك. اقفز فوق كرة زرقاء!', done: 'تمامًا! كرة الخصم قد تكون طريقك المختصر.' },
      { say: 'املأ ثقوب هدفك العشرة و<b>تصل إلى البيت</b>! بقيت واحدة — أدخل الكرة الأخيرة!', done: 'وصلت! لقد فزت. مبروك، بوب!' },
      { say: 'إذا <b>ترك خصم كرة متوقفة في بيته</b> ليعرقلك، فلا بأس: الهدف الممتلئ وفيه كرة لك على الأقل يفوز. أدخل آخر كرة حمراء!', done: 'أرأيت؟ وصلت! التوقف لا يوقفك.' },
      { say: 'في القاعدة اليابانية <b>ملك</b>. الملك المتوّج <b>يقفز صفًا مستقيمًا كاملًا دفعة واحدة</b>، ولا يقفز أحد فوق الملك. اقفز بالملك فوق الثلاث إلى ★!', done: 'ووش! يعبر الملك اللوح بقفزة واحدة.' },
      { say: 'يلعبها <b>2 أو 3 أو 4 أو 6</b>. مع ثلاثة يبدأ كل لاعب من رأس متناوب ويتسابق نحو الرأس الفارغ المقابل. من يُدخل كل كراته أولًا يفوز!', done: '' },
      { say: 'أنت جاهز! ابنِ طرق قفز طويلة واملأ هدفك أولًا. هيا نلعب!' },
    ] },
  };

  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    return { chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)), blip: () => { const f = 520 + Math.random() * 240; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); }, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; } };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, E = window.DiamondEngine, D = T3.diamond, L = TXT[ctx.lang] || TXT.en, SND = window.Atlas3D && Atlas3D.diamond ? Atlas3D.diamond.SND : null;
    const board = D.board(); T3.show('diamond', board); T3.play(true);
    const U = board.userData, Y = U.top;
    const FIT = { w: 14.6, d: 16.4, y: Y + .3, pitch: 1.0 };
    if (T3.fit) T3.fit(FIT);
    const at = (x, z) => E.CELLS.findIndex(c => c.x === x && c.z === z);
    // phones (portrait): a step about a few marbles frames them and where they go, larger (2026-12-10); the camps show the whole star
    const view = s => { if (!T3.focus) return; const a = D.pos(at(0, 0)), b = D.pos(at(0, 1)), step1 = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const pts = !Array.isArray(s.red) && !s.king ? [] : [...(Array.isArray(s.red) ? s.red : []), ...(Array.isArray(s.blue) ? s.blue : []), ...(s.king ? [s.king] : []), ...(s.star ? [s.star] : [])].map(([x, z]) => D.pos(at(x, z)));
      T3.focus(FIT, pts, { pad: step1 * 1.6, min: .55, y: Y }); };
    const R3 = E.CAMP10[3], R0 = E.CAMP10[0];
    const holeOf = () => R3.slice().sort((a, b) => E.ROWS[3][b] - E.ROWS[3][a])[0];
    const nbOut = h => E.RAY[h].map(r => r[0]).filter(c => c >= 0 && !R3.includes(c))[0];
    const marks = new TH.Group(); board.add(marks);
    let st = null, pcs = {}, step = 0, stopped = false, busy = false, played = false, sel = -1, timers = [];
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    function cellsOf(spec, who) {
      const s = STEPS[step];
      if (spec === 'camp0') return R0.slice(); if (spec === 'camp3') return R3.slice();
      if (spec === 'fill') { const h = holeOf(); return R3.filter(i => i !== h).concat([nbOut(h)]); }
      if (spec === 'park') { const b = R3.slice().sort((a, c) => E.ROWS[3][a] - E.ROWS[3][c])[0], h = R3.filter(i => i !== b).sort((a, c) => E.ROWS[3][c] - E.ROWS[3][a])[0]; return R3.filter(i => i !== b && i !== h).concat([nbOut(h)]); }
      if (spec === 'parkB') return [R3.slice().sort((a, c) => E.ROWS[3][a] - E.ROWS[3][c])[0]];
      return (spec || []).map(([x, z]) => at(x, z));
    }
    function stateOf(s) {
      if (s.three) { const g = E.newGame('std', 3); return g; }
      const g = E.newGame(s.rule || 'std', 2); g.b.fill(0); g.o.cap = 0;
      cellsOf(s.red).forEach(i => g.b[i] = 1); cellsOf(s.blue).forEach(i => g.b[i] = 2); if (s.king) g.b[at(s.king[0], s.king[1])] = 1 + 16;
      return g;
    }
    // the marbles: those already in place stay, new ones drop in, gone ones fade
    function setBoard() {
      const old = pcs; pcs = {}; let n = 0;
      for (let i = 0; i < E.N; i++) {
        const v = st.b[i]; if (!v) continue; const k = st.pts[E.seatOf(v)], key = k + (E.isKing(v) ? 'K' : '');
        const o = old[i]; if (o && o.userData.key === key) { delete old[i]; pcs[i] = o; o.position.y = Y; continue; }
        const g = D.piece(k, E.isKing(v)); g.userData.key = key; const [x, z] = D.pos(i); g.position.set(x, Y, z); board.add(g); pcs[i] = g;
        g.visible = false; const d = 40 + (n++) * 22; later(() => { g.visible = true; anim(240, q => { g.position.y = Y + (1 - q) * (1 - q) * 1.3; }).then(() => { g.position.y = Y; }); }, d);
      }
      Object.values(old).forEach(g => board.remove(g));
      return n;
    }
    async function travel(m) {
      const g = pcs[m.f]; delete pcs[m.f]; pcs[m.t] = g;
      for (let k = 0; k < m.path.length - 1; k++) {
        const [x0, z0] = D.pos(m.path[k]), [x1, z1] = D.pos(m.path[k + 1]), d = Math.hypot(x1 - x0, z1 - z0), H = m.j ? .55 + d * .2 : 0;
        await anim(m.j ? 240 + d * 50 : 200, q => { const e = m.j ? q : (q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2); g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e; g.position.y = Y + 4 * H * q * (1 - q); });
        if (m.j && SND && k < m.path.length - 2) SND.hop(k);
      }
      g.position.y = Y; if (SND) (m.j ? SND.land : SND.step)();
    }
    /* ---------- marks ---------- */
    const bm = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    function clearMarks() { while (marks.children.length) { const m = marks.children[0]; marks.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); } }
    function ring(i, c, r = .42) { const g = new TH.TorusGeometry(r, .03, 8, 44); g.rotateX(Math.PI / 2); const m = new TH.Mesh(g, bm(c, .95)); const [x, z] = D.pos(i); m.position.set(x, Y + .05, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function dot(i, c) { const g = new TH.CircleGeometry(.2, 28); g.rotateX(-Math.PI / 2); const m = new TH.Mesh(g, bm(c, .75)); const [x, z] = D.pos(i); m.position.set(x, Y + .03, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function star(i) { const sh = new TH.Shape(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .13 : .3; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); } const g = new TH.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = new TH.Mesh(g, bm(0xffd34d, .95)); const [x, z] = D.pos(i); m.position.set(x, Y + .04, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    let pulseOn = false;
    function pulse() { if (stopped) return; const k = .5 + .5 * Math.sin(performance.now() / 260); let any = false; marks.children.forEach(m => { if (m.userData.pulse) { any = true; m.material.opacity = .45 + k * .5; } }); if (any && T3.kick) T3.kick(60); pulseOn = any && !stopped; if (pulseOn) requestAnimationFrame(pulse); }
    { const add0 = marks.add.bind(marks); marks.add = (...a) => { const r = add0(...a); if (!pulseOn && !stopped) { pulseOn = true; requestAnimationFrame(pulse); } if (T3.kick) T3.kick(150); return r; }; }
    const only = () => { const s = STEPS[step]; return s.only ? s.only.map(([x, z]) => at(x, z)) : null; };
    function okMove(m) {
      const s = STEPS[step];
      if (s.act === 'step') return !m.j;
      if (s.act === 'hop') return !!m.j;
      if (s.act === 'chain' || s.act === 'king') return m.t === at(s.star[0], s.star[1]);
      if (s.act === 'any') { const bl = cellsOf(s.blue); return m.j && m.path.some((c, k) => k && bl.some(b => { const A = E.CELLS[c], P0 = E.CELLS[m.path[k - 1]], Bc = E.CELLS[b]; return Bc.x * 2 === A.x + P0.x && Bc.z * 2 === A.z + P0.z; })); }
      if (s.act === 'win') { const c = E.clone(st); E.apply(c, m); c.turn = 0; return E.finished(c, 0); }
      return false;
    }
    function showTask() {
      clearMarks(); const s = STEPS[step]; if (played) return;
      if (s.star) star(at(s.star[0], s.star[1]));
      if (s.act === 'goal') { R3.forEach(i => ring(i, 0xffd34d, .3)); return; }
      if (!s.act) return;
      if (sel >= 0) { ring(sel, 0xffd34d); E.moves(st, 0).filter(m => m.f === sel).forEach(m => dot(m.t, okMove(m) ? 0x3fe0c4 : 0xffe08a)); return; }
      const O = only(); const fs = new Set(E.moves(st, 0).filter(m => okMove(m)).map(m => m.f)); fs.forEach(f => { if (!O || O.includes(f)) ring(f, 0x3fe0c4); });
    }
    /* ---------- guide panel (the common .rgd look) ---------- */
    const el = document.createElement('div'); el.className = 'rgd';
    el.innerHTML = `<div class="rgd-in"><div class="pic"><img src="${GUIDE}" alt=""></div><div class="bub"><div class="nm">${NAME[ctx.lang] || NAME.en}<span class="pg"></span></div><div class="tx"></div><div class="cnt"></div></div></div>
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
      step = Math.max(0, Math.min(STEPS.length - 1, n)); played = false; busy = false; sel = -1;
      timers.forEach(clearTimeout); timers = []; clearMarks(); tip('');
      st = stateOf(STEPS[step]); st.turn = 0;
      const cnt = setBoard(); view(STEPS[step]); later(showTask, 300 + cnt * 22);
      say(L.s[step].say); buttons();
    }
    async function onClick(ev) {
      if (stopped || busy || played || !st) return; const s = STEPS[step]; if (!s.act) return;
      const p = T3.pick(ev, Y); if (!p) return;
      let i = -1, bd = 1e9; for (let c = 0; c < E.N; c++) { const [x, z] = D.pos(c), d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; i = c; } } if (bd > .6) return;
      if (s.act === 'goal') { if (R3.includes(i)) solved(); else tip(L.nope); return; }
      const ms = E.moves(st, 0);
      if (sel >= 0) { const m = ms.find(x => x.f === sel && x.t === i); if (m) { if (!okMove(m)) { tip(L.want); sel = -1; showTask(); return; } busy = true; sel = -1; clearMarks(); await travel(m); E.apply(st, m); st.turn = 0; st.done = null; solved(); return; } }
      const O = only();
      if (st.b[i] && E.seatOf(st.b[i]) === 0 && (!O || O.includes(i)) && ms.some(m => m.f === i)) { sel = sel === i ? -1 : i; if (SND) SND.pick(); showTask(); return; }
      if (sel >= 0) { tip(L.nope); sel = -1; showTask(); } else tip(L.own);
    }
    $('[data-a=next]').onclick = () => { if (STEPS[step].last && ctx.onStart) ctx.onStart(); else go(step + 1); };
    $('[data-a=back]').onclick = () => go(step - 1);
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
    try { localStorage.setItem('aicoding-diamond-rules-seen', '1'); } catch (e) {}
    const dbg = { step: () => step, go: n => go(n), st: () => st, at: i => { const [x, z] = D.pos(i); return T3.project(x, z, Y); }, okMoves: () => E.moves(st, 0).filter(okMove).map(m => [m.f, m.t]), played: () => played, steps: STEPS.length };
    window.__dmRules = dbg;
    return { stop() { stopped = true; if (window.__dmRules === dbg) delete window.__dmRules; clearInterval(typeT); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); clearMarks(); Object.values(pcs).forEach(g => board.remove(g)); el.remove(); }, panel: el, _debug: dbg };
  }

  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.diamond = { start };
})();
