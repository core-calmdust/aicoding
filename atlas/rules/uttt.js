/* =====================================================================
   アルティメット三目並べ rules — a guided tour on the 3D table (the board and marks chosen in the portal, atlas/models/uttt.js),
   told by スレートン / Slaton (2026-12-05: the 3D table's own board come alive — a school slate in its oak frame, the big board in
   chalk; av/slaton-1, atlas/avatars/boss/uttt.js): cheerful and kind.
   Steps: hello · the big board of nine small boards (tap one) · the first move anywhere · sent to a board · send the opponent
   (choose the cell) · win a small board · sent to a decided board: play anywhere · three small boards in a row · drawn boards and
   the draw · play. The standard rules (board/uttt/engine.js 'std'); every task is checked by the game's own rules. You play ×.
   Contract: AtlasRules.uttt = { start(ctx) → { stop(), panel } }; ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/slaton-1.webp';
  const NAME = { ja: 'スレートン', en: 'Slaton', zh: '石板板', 'zh-TW': '石板板', ko: '슬레이톤', es: 'Slaton', fr: 'Slaton', pt: 'Slaton', de: 'Slaton', ru: 'Слейтон', tr: 'Slaton', id: 'Slaton', hi: 'स्लेटन', ar: 'سليتون' };
  // marks as [board, cell, 1 × | 2 ○] (both counted row by row from the top left); f: the board the side to move is sent to
  const BIGX = [[0, 0, 1], [0, 1, 1], [0, 2, 1], [0, 4, 2], [0, 6, 2], [4, 3, 1], [4, 4, 1], [4, 5, 1], [4, 0, 2], [4, 8, 2]];
  const STEPS = [
    { m: [] },
    { m: [], act: 'board' },
    { m: [], act: 'any' },
    { m: [[0, 4, 1], [4, 4, 2]], f: 4, act: 'any' },
    { m: [[0, 4, 1], [4, 4, 2], [2, 0, 1], [6, 2, 2]], f: 4, act: 'send', to: 6 },
    { m: [[2, 0, 1], [2, 1, 1], [2, 4, 2], [2, 8, 2], [4, 4, 2], [0, 4, 1], [8, 2, 2]], f: 2, act: 'take', b: 2 },
    { m: [[2, 0, 1], [2, 1, 1], [2, 2, 1], [2, 4, 2], [2, 8, 2], [4, 4, 2], [0, 4, 1], [6, 2, 2]], f: 2, act: 'free' },
    { m: BIGX.concat([[8, 0, 1], [8, 4, 1], [8, 2, 2], [2, 4, 2], [6, 8, 2]]), f: 8, act: 'big', b: 8 },
    { m: [[4, 0, 1], [4, 1, 2], [4, 2, 1], [4, 3, 1], [4, 4, 2], [4, 5, 2], [4, 6, 2], [4, 7, 1], [4, 8, 1], [0, 4, 1], [8, 4, 2]], f: -1 },
    { m: [], last: true },
  ];
  const TXT = {
    ja: { next: 'つぎへ', back: 'もどる', start: '対局してみる', again: 'もういちど', tap: '光っているところをタップ', nope: 'そこには置けないよ', want: 'お題の置き方を探してみて', s: [
      { say: 'やあ、<b>スレートン</b>です！ ぼくは3D卓のこの盤そのもの、オークの枠の石板なんだ。きょうは<b>アルティメット三目並べ</b>を案内するね。三目並べを、ひとまわり大きな盤で遊ぶゲームだよ。' },
      { say: '大きな盤は<b>9つの小さな三目並べ</b>でできている。小さな盤（小盤）をどれか1つタップしてみて。', done: 'それが小盤。小盤で3つ並べるとその小盤を取れて、取った小盤を大盤で3つ並べれば勝ち。' },
      { say: 'キミは先手の<b>×</b>。<b>最初の1手だけは81マスのどこでも</b>置ける。好きなマスに置いてみよう。', done: 'いいね！ ここからが、このゲームならではのところ。' },
      { say: '置いたマスの<b>位置</b>が、相手が次に置く<b>小盤</b>を決めるんだ。相手は中央に置いたから、キミは<b>中央の小盤</b>に送られた。光っている小盤のあいたマスに置いてみて。', done: 'そう、送られた小盤の中ならどこでもいい。右上のマスなら相手を右上の小盤へ、という具合に、置く位置が次の行き先になる。' },
      { say: '今度はキミが相手を送る番。<b>左下の小盤</b>へ相手を送りたい。光っている小盤の、<b>左下のマス</b>に置こう。', done: 'お見事！ どこへ送るかを選べるのが、このゲームのいちばんの作戦なんだ。' },
      { say: '右上の小盤に×が2つ並んでいる。<b>3つ目</b>を置いて、この小盤を取っちゃおう。', done: '小盤を取った！ 取った小盤には大きな×がつく。もうそこには置けない。' },
      { say: 'キミが送られたのは、もう決着した右上の小盤。決着した小盤（取られた・埋まった）に送られたら、<b>あいている好きな小盤</b>に置ける。どこかに置いてみて。', done: 'そのとおり。相手をどこでも置ける状態にするのは、たいてい損。送り先が決着済みにならないよう気をつけよう。' },
      { say: '左上と中央の小盤はキミのもの。右下の小盤でも×が2つ並んでいる。ここを取れば<b>大盤で3つ並んで勝ち</b>。決めちゃおう！', done: '勝ったね！ 大盤で取った小盤が3つ並んだ瞬間に勝負が決まるんだ。' },
      { say: '中央の小盤は、だれも3つ並ばないまま埋まった。<b>引き分けた小盤はどちらのものでもない</b>よ。大盤で3つ並ばないまま置ける所がなくなったら、対局は<b>引き分け</b>。' },
      { say: '準備はばっちり！ 小盤を取ることと、相手をどこへ送るか。この2つを同時に考えるのがコツ。さあ、対局してみよう！' },
    ] },
    en: { next: 'Next', back: 'Back', start: 'Play a game', again: 'Again', tap: 'Tap where it glows', nope: "You can't play there", want: 'Look for the move the task asks for', s: [
      { say: "Hi, I'm <b>Slaton</b> — the very board on this table, a school slate in an oak frame! Today it's <b>Ultimate Tic-Tac-Toe</b>: tic-tac-toe on a board one size bigger." },
      { say: 'The big board is made of <b>nine small tic-tac-toe boards</b>. Tap any small board.', done: 'That is a small board. Three in a row there wins it, and three won boards in a row on the big board win the game.' },
      { say: 'You are <b>X</b> and move first. <b>Only the very first move may go anywhere</b> among the 81 cells. Place it wherever you like.', done: 'Nice! Now comes the part that makes this game special.' },
      { say: 'The <b>position</b> of the cell you play picks the <b>small board</b> your opponent must play in next. They played a centre cell, so you are sent to the <b>centre board</b>. Play any empty cell of the glowing board.', done: 'Right — anywhere inside the board you were sent to. A top-right cell sends the opponent to the top-right board, and so on.' },
      { say: 'Now you send them. You want to send your opponent to the <b>bottom-left board</b>: play the <b>bottom-left cell</b> of the glowing board.', done: 'Well done! Choosing where to send them is the heart of the game.' },
      { say: 'Two X stand in a row in the top-right board. Play the <b>third</b> and win that small board.', done: 'Board won! A won board gets a big X, and no one plays in it any more.' },
      { say: 'You were sent to the top-right board, which is already decided. Sent to a decided board (won or full), you may play in <b>any open small board</b>. Play anywhere.', done: 'Exactly. Letting your opponent play anywhere is usually a gift — try not to send them to a decided board.' },
      { say: 'The top-left and centre boards are yours, and two X stand in a row in the bottom-right board. Win it and you have <b>three in a row on the big board</b>. Finish it!', done: 'You win! The game ends the moment three won boards stand in a row.' },
      { say: 'The centre board filled up with no three in a row. <b>A drawn small board belongs to no one.</b> If no cell is left and there is no line on the big board, the game is a <b>draw</b>.' },
      { say: "You're ready! Win small boards and choose where to send — thinking of both at once is the trick. Let's play!" },
    ] },
    zh: { next: '下一步', back: '返回', start: '来下一局', again: '再来一次', tap: '点发光的地方', nope: '那里不能下', want: '找找题目要求的下法', s: [
      { say: '你好，我是<b>石板板</b>，就是这张桌上的棋盘——橡木框里的石板！今天介绍<b>终极井字棋</b>——在大一圈的棋盘上玩井字棋。' },
      { say: '大棋盘由<b>9个小井字棋盘</b>组成。点任意一个小棋盘看看。', done: '这就是小棋盘。在小棋盘上连成三个就赢下它，赢下的小棋盘在大棋盘上连成三个就获胜。' },
      { say: '你是先手<b>×</b>。<b>只有第一步可以下在81格的任何地方</b>。随便下一步吧。', done: '很好！接下来就是这个游戏的特别之处。' },
      { say: '你下的格子的<b>位置</b>，决定对手下一步要下的<b>小棋盘</b>。对手下在中间的格子，所以你被送到<b>中间的小棋盘</b>。在发光的小棋盘的空格里下一步。', done: '对，被送到的小棋盘里哪里都行。下在右上的格子，就把对手送到右上的小棋盘。' },
      { say: '现在轮到你送对手了。想把对手送到<b>左下的小棋盘</b>，就下在发光小棋盘的<b>左下格</b>。', done: '漂亮！选择把对手送到哪里，是这个游戏最重要的战术。' },
      { say: '右上的小棋盘里有两个×连着。下<b>第三个</b>，赢下这个小棋盘吧。', done: '赢下小棋盘了！赢下的小棋盘会画上大大的×，以后不能再下。' },
      { say: '你被送到了已经决出胜负的右上小棋盘。被送到已决出的小棋盘（被赢下或下满）时，可以下在<b>任何还空着的小棋盘</b>。随便下一步吧。', done: '没错。让对手可以随便下，通常是吃亏的。注意别把对手送到已决出的小棋盘。' },
      { say: '左上和中间的小棋盘是你的，右下的小棋盘里也有两个×。赢下它，就在<b>大棋盘上连成三个</b>。一举拿下吧！', done: '你赢了！赢下的小棋盘连成三个的那一刻，胜负就决定了。' },
      { say: '中间的小棋盘下满了却没人连成三个。<b>平局的小棋盘不属于任何人</b>。如果没有地方可下、大棋盘上也没连成三个，就是<b>和棋</b>。' },
      { say: '准备好了！赢下小棋盘，同时考虑把对手送到哪里——这就是诀窍。来下一局吧！' },
    ] },
    'zh-TW': { next: '下一步', back: '返回', start: '來下一局', again: '再來一次', tap: '點發光的地方', nope: '那裡不能下', want: '找找題目要求的下法', s: [
      { say: '你好，我是<b>石板板</b>，就是這張桌上的棋盤——橡木框裡的石板！今天介紹<b>終極井字棋</b>——在大一圈的棋盤上玩井字棋。' },
      { say: '大棋盤由<b>9個小井字棋盤</b>組成。點任意一個小棋盤看看。', done: '這就是小棋盤。在小棋盤上連成三個就贏下它，贏下的小棋盤在大棋盤上連成三個就獲勝。' },
      { say: '你是先手<b>×</b>。<b>只有第一步可以下在81格的任何地方</b>。隨便下一步吧。', done: '很好！接下來就是這個遊戲的特別之處。' },
      { say: '你下的格子的<b>位置</b>，決定對手下一步要下的<b>小棋盤</b>。對手下在中間的格子，所以你被送到<b>中間的小棋盤</b>。在發光的小棋盤的空格裡下一步。', done: '對，被送到的小棋盤裡哪裡都行。下在右上的格子，就把對手送到右上的小棋盤。' },
      { say: '現在輪到你送對手了。想把對手送到<b>左下的小棋盤</b>，就下在發光小棋盤的<b>左下格</b>。', done: '漂亮！選擇把對手送到哪裡，是這個遊戲最重要的戰術。' },
      { say: '右上的小棋盤裡有兩個×連著。下<b>第三個</b>，贏下這個小棋盤吧。', done: '贏下小棋盤了！贏下的小棋盤會畫上大大的×，以後不能再下。' },
      { say: '你被送到了已經決出勝負的右上小棋盤。被送到已決出的小棋盤（被贏下或下滿）時，可以下在<b>任何還空著的小棋盤</b>。隨便下一步吧。', done: '沒錯。讓對手可以隨便下，通常是吃虧的。注意別把對手送到已決出的小棋盤。' },
      { say: '左上和中間的小棋盤是你的，右下的小棋盤裡也有兩個×。贏下它，就在<b>大棋盤上連成三個</b>。一舉拿下吧！', done: '你贏了！贏下的小棋盤連成三個的那一刻，勝負就決定了。' },
      { say: '中間的小棋盤下滿了卻沒人連成三個。<b>平局的小棋盤不屬於任何人</b>。如果沒有地方可下、大棋盤上也沒連成三個，就是<b>和棋</b>。' },
      { say: '準備好了！贏下小棋盤，同時考慮把對手送到哪裡——這就是訣竅。來下一局吧！' },
    ] },
    ko: { next: '다음', back: '이전', start: '대국해 보기', again: '다시 한 번', tap: '빛나는 곳을 탭', nope: '거기에는 둘 수 없어', want: '과제가 말하는 수를 찾아봐', s: [
      { say: '안녕, 나는 <b>슬레이톤</b>! 이 테이블의 판 그 자체, 참나무 틀의 석판이야. 오늘은 <b>얼티밋 틱택토</b>를 안내할게. 틱택토를 한 단계 큰 판에서 하는 게임이야.' },
      { say: '큰 판은 <b>작은 틱택토 9개</b>로 이루어져 있어. 작은 판 아무거나 하나 탭해 봐.', done: '그게 작은 판이야. 작은 판에서 셋을 이으면 그 판을 차지하고, 차지한 작은 판을 큰 판에서 셋 이으면 승리!' },
      { say: '너는 선수 <b>×</b>야. <b>첫 수만은 81칸 어디에나</b> 둘 수 있어. 마음에 드는 칸에 둬 봐.', done: '좋아! 이제부터가 이 게임만의 재미야.' },
      { say: '둔 칸의 <b>위치</b>가 상대가 다음에 둘 <b>작은 판</b>을 정해. 상대가 가운데 칸에 뒀으니 너는 <b>가운데 작은 판</b>으로 보내졌어. 빛나는 작은 판의 빈칸에 둬 봐.', done: '맞아, 보내진 작은 판 안이면 어디든 돼. 오른쪽 위 칸에 두면 상대를 오른쪽 위 판으로 보내는 식이야.' },
      { say: '이번엔 네가 상대를 보낼 차례야. 상대를 <b>왼쪽 아래 작은 판</b>으로 보내고 싶어. 빛나는 판의 <b>왼쪽 아래 칸</b>에 두자.', done: '멋져, 릴! 어디로 보낼지 고르는 게 이 게임의 가장 중요한 작전이야.' },
      { say: '오른쪽 위 작은 판에 ×가 두 개 이어져 있어. <b>세 번째</b>를 둬서 이 판을 차지하자.', done: '작은 판을 차지했어, 릴! 차지한 판에는 큰 ×가 그려지고, 더는 둘 수 없어.' },
      { say: '네가 보내진 곳은 이미 승부가 난 오른쪽 위 판이야. 승부가 난 판(차지됐거나 꽉 찬 판)으로 보내지면 <b>비어 있는 아무 작은 판</b>에나 둘 수 있어. 아무 데나 둬 봐.', done: '그렇지. 상대가 아무 데나 두게 해 주는 건 대개 손해야. 승부 난 판으로 보내지 않게 조심하자.' },
      { say: '왼쪽 위와 가운데 판은 네 거야. 오른쪽 아래 판에도 ×가 두 개 있어. 여기를 차지하면 <b>큰 판에서 셋이 이어져 승리</b>. 끝내 버리자!', done: '이겼어, 릴! 차지한 작은 판이 큰 판에서 셋 이어지는 순간 승부가 나.' },
      { say: '가운데 판은 아무도 셋을 잇지 못한 채 꽉 찼어. <b>비긴 작은 판은 누구의 것도 아니야</b>. 큰 판에서 셋이 이어지지 않은 채 둘 곳이 없어지면 <b>무승부</b>야.' },
      { say: '준비 끝! 작은 판을 차지하는 것과 상대를 어디로 보낼지, 두 가지를 함께 생각하는 게 요령이야. 자, 대국해 보자!' },
    ] },
    es: { next: 'Siguiente', back: 'Atrás', start: 'Jugar una partida', again: 'Otra vez', tap: 'Toca donde brilla', nope: 'Ahí no se puede jugar', want: 'Busca la jugada que pide la tarea', s: [
      { say: '¡Hola, soy <b>Slaton</b>, el mismísimo tablero de esta mesa: una pizarra escolar con marco de roble! Hoy te presento el <b>Ultimate Tic-Tac-Toe</b>: el tres en raya en un tablero una talla más grande.' },
      { say: 'El tablero grande está hecho de <b>nueve tableritos de tres en raya</b>. Toca cualquier tablerito.', done: 'Eso es un tablerito. Tres en raya allí lo gana, y tres tableritos ganados en línea en el tablero grande ganan la partida.' },
      { say: 'Eres <b>X</b> y empiezas. <b>Solo la primera jugada puede ir en cualquiera</b> de las 81 casillas. Juega donde quieras.', done: '¡Bien! Ahora viene lo que hace especial este juego.' },
      { say: 'La <b>posición</b> de la casilla que juegas elige el <b>tablerito</b> donde el rival debe jugar. Jugó en una casilla central, así que te envía al <b>tablerito central</b>. Juega en una casilla libre del tablerito iluminado.', done: 'Eso es: en cualquier sitio dentro del tablerito al que te envían. Una casilla arriba a la derecha envía al rival al tablerito de arriba a la derecha.' },
      { say: 'Ahora envías tú. Quieres mandar al rival al <b>tablerito de abajo a la izquierda</b>: juega la <b>casilla de abajo a la izquierda</b> del tablerito iluminado.', done: '¡Muy bien! Elegir adónde enviarlo es el corazón del juego.' },
      { say: 'Hay dos X en línea en el tablerito de arriba a la derecha. Juega la <b>tercera</b> y gánalo.', done: '¡Tablerito ganado! Se marca con una X grande y ya nadie juega allí.' },
      { say: 'Te enviaron al tablerito de arriba a la derecha, que ya está decidido. Si te envían a uno decidido (ganado o lleno), puedes jugar en <b>cualquier tablerito libre</b>. Juega donde quieras.', done: 'Exacto. Dejar que el rival juegue donde quiera suele ser un regalo: evita enviarlo a un tablerito decidido.' },
      { say: 'Los tableritos de arriba a la izquierda y del centro son tuyos, y abajo a la derecha hay dos X en línea. Gánalo y tendrás <b>tres en raya en el tablero grande</b>. ¡Remata!', done: '¡Ganaste! La partida termina en cuanto tres tableritos ganados quedan en línea.' },
      { say: 'El tablerito central se llenó sin tres en raya. <b>Un tablerito en tablas no es de nadie.</b> Si no quedan casillas y no hay línea en el tablero grande, la partida es <b>tablas</b>.' },
      { say: '¡Listo! Ganar tableritos y elegir adónde enviar: pensar en ambas cosas a la vez es el truco. ¡A jugar!' },
    ] },
    fr: { next: 'Suivant', back: 'Retour', start: 'Jouer une partie', again: 'Encore', tap: 'Touchez ce qui brille', nope: 'Impossible de jouer là', want: 'Cherchez le coup demandé', s: [
      { say: 'Salut, je suis <b>Slaton</b>, le plateau même de cette table : une ardoise d’écolier dans son cadre en chêne ! Aujourd’hui : l’<b>Ultimate Tic-Tac-Toe</b>, le morpion sur une grille une taille au-dessus.' },
      { say: 'La grande grille est faite de <b>neuf petits morpions</b>. Touchez une petite grille.', done: 'Voilà une petite grille. Trois alignés dedans la gagnent, et trois petites grilles gagnées alignées sur la grande gagnent la partie.' },
      { say: 'Vous êtes <b>X</b> et commencez. <b>Seul le tout premier coup peut aller n’importe où</b> parmi les 81 cases. Jouez où vous voulez.', done: 'Bien ! Voici ce qui rend ce jeu unique.' },
      { say: 'La <b>position</b> de la case jouée choisit la <b>petite grille</b> où l’adversaire doit jouer ensuite. Il a joué une case centrale : vous êtes envoyé dans la <b>grille du centre</b>. Jouez une case libre de la grille éclairée.', done: 'Exact : n’importe où dans la grille où l’on vous envoie. Une case en haut à droite envoie l’adversaire dans la grille en haut à droite, et ainsi de suite.' },
      { say: 'À vous d’envoyer. Vous voulez envoyer l’adversaire dans la <b>grille en bas à gauche</b> : jouez la <b>case en bas à gauche</b> de la grille éclairée.', done: 'Bravo ! Choisir où l’envoyer, c’est le cœur du jeu.' },
      { say: 'Deux X sont alignés dans la grille en haut à droite. Jouez le <b>troisième</b> et gagnez-la.', done: 'Grille gagnée ! Elle reçoit un grand X et plus personne n’y joue.' },
      { say: 'Vous êtes envoyé dans la grille en haut à droite, déjà décidée. Envoyé dans une grille décidée (gagnée ou pleine), vous jouez dans <b>n’importe quelle petite grille libre</b>. Jouez où vous voulez.', done: 'Exactement. Laisser l’adversaire jouer partout est souvent un cadeau : évitez de l’envoyer dans une grille décidée.' },
      { say: 'Les grilles en haut à gauche et au centre sont à vous, et deux X sont alignés en bas à droite. Gagnez-la et vous avez <b>trois alignés sur la grande grille</b>. Concluez !', done: 'Gagné ! La partie se termine dès que trois grilles gagnées sont alignées.' },
      { say: 'La grille du centre s’est remplie sans alignement. <b>Une petite grille nulle n’appartient à personne.</b> S’il ne reste aucune case et aucun alignement sur la grande grille, la partie est <b>nulle</b>.' },
      { say: 'Vous êtes prêt ! Gagner des petites grilles et choisir où envoyer : penser aux deux à la fois, voilà l’astuce. On joue !' },
    ] },
    pt: { next: 'Próximo', back: 'Voltar', start: 'Jogar uma partida', again: 'De novo', tap: 'Toque onde brilha', nope: 'Não dá para jogar aí', want: 'Procure o lance que a tarefa pede', s: [
      { say: 'Oi, sou o <b>Slaton</b>, o próprio tabuleiro desta mesa: uma lousa escolar com moldura de carvalho! Hoje é o <b>Ultimate Tic-Tac-Toe</b>: o jogo da velha num tabuleiro um tamanho maior.' },
      { say: 'O tabuleiro grande é feito de <b>nove jogos da velha pequenos</b>. Toque em qualquer tabuleirinho.', done: 'Isso é um tabuleirinho. Três em linha nele o vencem, e três tabuleirinhos vencidos em linha no tabuleiro grande vencem a partida.' },
      { say: 'Você é o <b>X</b> e começa. <b>Só o primeiro lance pode ir em qualquer</b> das 81 casas. Jogue onde quiser.', done: 'Boa! Agora vem o que torna este jogo especial.' },
      { say: 'A <b>posição</b> da casa que você joga escolhe o <b>tabuleirinho</b> onde o rival joga em seguida. Ele jogou numa casa central, então você foi mandado ao <b>tabuleirinho do centro</b>. Jogue numa casa livre do tabuleirinho iluminado.', done: 'Isso: em qualquer lugar dentro do tabuleirinho para onde foi mandado. Uma casa no canto superior direito manda o rival para o tabuleirinho do canto superior direito, e assim por diante.' },
      { say: 'Agora você manda. Quer mandar o rival ao <b>tabuleirinho de baixo à esquerda</b>: jogue a <b>casa de baixo à esquerda</b> do tabuleirinho iluminado.', done: 'Muito bem! Escolher para onde mandar é o coração do jogo.' },
      { say: 'Há dois X em linha no tabuleirinho de cima à direita. Jogue o <b>terceiro</b> e vença-o.', done: 'Tabuleirinho vencido! Ele ganha um X grande e ninguém joga mais nele.' },
      { say: 'Você foi mandado ao tabuleirinho de cima à direita, que já está decidido. Mandado a um decidido (vencido ou cheio), você joga em <b>qualquer tabuleirinho livre</b>. Jogue onde quiser.', done: 'Exato. Deixar o rival jogar em qualquer lugar costuma ser um presente: evite mandá-lo a um tabuleirinho decidido.' },
      { say: 'Os tabuleirinhos de cima à esquerda e do centro são seus, e embaixo à direita há dois X em linha. Vença-o e terá <b>três em linha no tabuleiro grande</b>. Feche o jogo!', done: 'Você venceu! A partida acaba assim que três tabuleirinhos vencidos ficam em linha.' },
      { say: 'O tabuleirinho do centro encheu sem três em linha. <b>Um tabuleirinho empatado não é de ninguém.</b> Se não sobrar casa e não houver linha no tabuleiro grande, a partida termina <b>empatada</b>.' },
      { say: 'Tudo pronto! Vencer tabuleirinhos e escolher para onde mandar: pensar nos dois ao mesmo tempo é o segredo. Vamos jogar!' },
    ] },
    de: { next: 'Weiter', back: 'Zurück', start: 'Eine Partie spielen', again: 'Nochmal', tap: 'Tippe, wo es leuchtet', nope: 'Dort geht es nicht', want: 'Suche den verlangten Zug', s: [
      { say: 'Hallo, ich bin <b>Slaton</b> – das Brett dieses Tisches selbst, eine Schiefertafel im Eichenrahmen! Heute zeige ich dir <b>Ultimate Tic-Tac-Toe</b>: Tic-Tac-Toe auf einem Brett eine Nummer größer.' },
      { say: 'Das große Brett besteht aus <b>neun kleinen Tic-Tac-Toe-Brettern</b>. Tippe ein kleines Brett an.', done: 'Das ist ein kleines Brett. Drei in einer Reihe gewinnen es, und drei gewonnene Bretter in einer Reihe auf dem großen Brett gewinnen die Partie.' },
      { say: 'Du bist <b>X</b> und beginnst. <b>Nur der allererste Zug darf irgendwohin</b> auf die 81 Felder. Setze, wo du magst.', done: 'Gut! Jetzt kommt, was dieses Spiel besonders macht.' },
      { say: 'Die <b>Lage</b> deines Feldes bestimmt das <b>kleine Brett</b>, auf dem der Gegner als Nächstes spielen muss. Er hat ein Mittelfeld gesetzt, also wirst du ins <b>mittlere Brett</b> geschickt. Setze in ein freies Feld des leuchtenden Bretts.', done: 'Genau – irgendwo in dem Brett, in das du geschickt wurdest. Ein Feld oben rechts schickt den Gegner ins Brett oben rechts, und so weiter.' },
      { say: 'Jetzt schickst du. Du willst den Gegner ins <b>Brett unten links</b> schicken: Setze ins <b>Feld unten links</b> des leuchtenden Bretts.', done: 'Sehr gut! Zu wählen, wohin du schickst, ist der Kern des Spiels.' },
      { say: 'Im Brett oben rechts stehen zwei X in einer Reihe. Setze das <b>dritte</b> und gewinne es.', done: 'Brett gewonnen! Es bekommt ein großes X, und niemand spielt mehr dort.' },
      { say: 'Du wirst ins Brett oben rechts geschickt, das schon entschieden ist. Wirst du in ein entschiedenes Brett (gewonnen oder voll) geschickt, darfst du in <b>jedes freie kleine Brett</b> setzen. Setze irgendwo.', done: 'Genau. Den Gegner überall spielen zu lassen ist meist ein Geschenk – schick ihn möglichst nicht in ein entschiedenes Brett.' },
      { say: 'Die Bretter oben links und in der Mitte gehören dir, und unten rechts stehen zwei X in einer Reihe. Gewinne es, und du hast <b>drei in einer Reihe auf dem großen Brett</b>. Mach es fertig!', done: 'Gewonnen! Die Partie endet, sobald drei gewonnene Bretter in einer Reihe stehen.' },
      { say: 'Das mittlere Brett ist ohne Dreierreihe voll geworden. <b>Ein unentschiedenes kleines Brett gehört niemandem.</b> Ist kein Feld mehr frei und keine Reihe auf dem großen Brett, endet die Partie <b>remis</b>.' },
      { say: 'Fertig! Kleine Bretter gewinnen und wählen, wohin du schickst – an beides zugleich zu denken ist der Trick. Los geht’s!' },
    ] },
    ru: { next: 'Далее', back: 'Назад', start: 'Сыграть партию', again: 'Ещё раз', tap: 'Нажмите на подсвеченное', nope: 'Туда ставить нельзя', want: 'Найдите ход, который просит задание', s: [
      { say: 'Привет, я <b>Слейтон</b> — то самое поле на этом столе, грифельная доска в дубовой рамке! Сегодня покажу <b>Ultimate Tic-Tac-Toe</b>: крестики-нолики на поле побольше.' },
      { say: 'Большое поле состоит из <b>девяти маленьких полей крестиков-ноликов</b>. Нажмите на любое малое поле.', done: 'Это малое поле. Три в ряд на нём выигрывают его, а три выигранных поля в ряд на большом поле выигрывают партию.' },
      { say: 'Вы играете <b>X</b> и ходите первым. <b>Только самый первый ход можно сделать куда угодно</b> из 81 клетки. Поставьте куда хотите.', done: 'Отлично! А теперь то, что делает эту игру особенной.' },
      { say: '<b>Положение</b> клетки, куда вы ставите, выбирает <b>малое поле</b>, где соперник ходит дальше. Он сходил в центральную клетку — значит, вас отправили в <b>центральное поле</b>. Поставьте в свободную клетку подсвеченного поля.', done: 'Верно: куда угодно внутри поля, куда вас отправили. Клетка справа вверху отправит соперника в поле справа вверху, и так далее.' },
      { say: 'Теперь отправляете вы. Хотите отправить соперника в <b>поле слева внизу</b> — поставьте в <b>клетку слева внизу</b> подсвеченного поля.', done: 'Здорово! Выбирать, куда отправить, — сердце этой игры.' },
      { say: 'В поле справа вверху два X стоят в ряд. Поставьте <b>третий</b> и выиграйте это поле.', done: 'Поле выиграно! На нём появляется большой X, и больше туда никто не ходит.' },
      { say: 'Вас отправили в поле справа вверху, которое уже решено. Если отправили в решённое поле (выигранное или заполненное), можно ставить в <b>любое свободное малое поле</b>. Поставьте куда угодно.', done: 'Именно. Позволить сопернику ходить куда угодно — обычно подарок: старайтесь не отправлять его в решённое поле.' },
      { say: 'Поля слева вверху и в центре ваши, а справа внизу два X стоят в ряд. Выиграйте его — и у вас <b>три в ряд на большом поле</b>. Завершайте!', done: 'Победа! Партия кончается, как только три выигранных поля встают в ряд.' },
      { say: 'Центральное поле заполнилось без трёх в ряд. <b>Ничейное малое поле ничьё.</b> Если клеток не осталось, а на большом поле нет ряда, партия — <b>ничья</b>.' },
      { say: 'Готово! Выигрывать малые поля и выбирать, куда отправить, — думать об этом одновременно и есть секрет. Сыграем!' },
    ] },
    tr: { next: 'İleri', back: 'Geri', start: 'Bir oyun oyna', again: 'Tekrar', tap: 'Parlayan yere dokun', nope: 'Oraya oynanmaz', want: 'Görevin istediği hamleyi ara', s: [
      { say: 'Merhaba, ben <b>Slaton</b>, bu masanın tahtasının ta kendisi: meşe çerçeveli bir okul arduvazı! Bugün <b>Ultimate Tic-Tac-Toe</b>’yu anlatacağım: bir beden büyük tahtada XOX.' },
      { say: 'Büyük tahta <b>dokuz küçük XOX tahtasından</b> oluşur. Herhangi bir küçük tahtaya dokun.', done: 'Bu bir küçük tahta. Orada üçü yan yana getirmek onu kazandırır; büyük tahtada kazanılmış üç küçük tahtayı sıraya dizmek oyunu kazandırır.' },
      { say: 'Sen <b>X</b>’sin ve ilk sen oynarsın. <b>Yalnızca ilk hamle</b> 81 karenin <b>herhangi birine</b> gidebilir. İstediğin yere koy.', done: 'Güzel! Şimdi bu oyunu özel yapan kısım geliyor.' },
      { say: 'Oynadığın karenin <b>konumu</b>, rakibin sonra oynayacağı <b>küçük tahtayı</b> seçer. Rakip orta kareye oynadı, bu yüzden sen <b>ortadaki tahtaya</b> gönderildin. Parlayan tahtanın boş bir karesine oyna.', done: 'Doğru: gönderildiğin tahtanın içinde her yer olur. Sağ üst kare rakibi sağ üst tahtaya gönderir, böyle devam eder.' },
      { say: 'Şimdi gönderen sensin. Rakibi <b>sol alt tahtaya</b> göndermek istiyorsun: parlayan tahtanın <b>sol alt karesine</b> oyna.', done: 'Harika! Nereye göndereceğini seçmek oyunun kalbidir.' },
      { say: 'Sağ üst tahtada iki X yan yana. <b>Üçüncüsünü</b> koy ve o tahtayı kazan.', done: 'Tahta kazanıldı! Üzerine büyük bir X çizilir ve artık kimse orada oynamaz.' },
      { say: 'Zaten sonuçlanmış sağ üst tahtaya gönderildin. Sonuçlanmış bir tahtaya (kazanılmış ya da dolu) gönderilirsen <b>boş olan herhangi bir küçük tahtaya</b> oynayabilirsin. Bir yere oyna.', done: 'Aynen. Rakibe her yerde oynama hakkı vermek genelde hediyedir; onu sonuçlanmış tahtaya göndermemeye çalış.' },
      { say: 'Sol üst ve ortadaki tahtalar senin; sağ altta da iki X yan yana. Onu kazanırsan <b>büyük tahtada üçü yan yana</b> olur. Bitir şunu!', done: 'Kazandın! Kazanılmış üç tahta sıraya girdiği an oyun biter.' },
      { say: 'Ortadaki tahta üçlü olmadan doldu. <b>Berabere biten küçük tahta kimsenin değildir.</b> Hiç kare kalmazsa ve büyük tahtada sıra yoksa oyun <b>berabere</b> biter.' },
      { say: 'Hazırsın! Küçük tahtaları kazanmak ve nereye göndereceğini seçmek — ikisini birden düşünmek işin sırrı. Hadi oynayalım!' },
    ] },
    id: { next: 'Lanjut', back: 'Kembali', start: 'Main satu permainan', again: 'Lagi', tap: 'Ketuk yang menyala', nope: 'Tidak bisa di situ', want: 'Cari langkah yang diminta', s: [
      { say: 'Hai, aku <b>Slaton</b>, papan meja ini sendiri: batu tulis sekolah berbingkai kayu ek! Hari ini aku kenalkan <b>Ultimate Tic-Tac-Toe</b>: tic-tac-toe di papan satu ukuran lebih besar.' },
      { say: 'Papan besar terdiri dari <b>sembilan papan tic-tac-toe kecil</b>. Ketuk salah satu papan kecil.', done: 'Itu papan kecil. Tiga sejajar di sana memenangkannya, dan tiga papan kecil yang dimenangi sejajar di papan besar memenangkan permainan.' },
      { say: 'Kamu <b>X</b> dan jalan duluan. <b>Hanya langkah pertama yang boleh di mana saja</b> dari 81 petak. Taruh di mana pun kamu suka.', done: 'Bagus! Sekarang bagian yang membuat permainan ini istimewa.' },
      { say: '<b>Letak</b> petak yang kamu isi menentukan <b>papan kecil</b> tempat lawan harus jalan berikutnya. Lawan mengisi petak tengah, jadi kamu dikirim ke <b>papan tengah</b>. Isi petak kosong di papan yang menyala.', done: 'Benar, di mana saja di dalam papan tempat kamu dikirim. Petak kanan atas mengirim lawan ke papan kanan atas, dan seterusnya.' },
      { say: 'Sekarang kamu yang mengirim. Kamu ingin mengirim lawan ke <b>papan kiri bawah</b>: isi <b>petak kiri bawah</b> di papan yang menyala.', done: 'Hebat! Memilih ke mana mengirim adalah inti permainan ini.' },
      { say: 'Ada dua X sejajar di papan kanan atas. Isi yang <b>ketiga</b> dan menangkan papan itu.', done: 'Papan dimenangi! Papan itu diberi X besar dan tidak dimainkan lagi.' },
      { say: 'Kamu dikirim ke papan kanan atas yang sudah selesai. Jika dikirim ke papan yang sudah selesai (dimenangi atau penuh), kamu boleh jalan di <b>papan kecil mana pun yang masih kosong</b>. Isi di mana saja.', done: 'Tepat. Membiarkan lawan jalan di mana saja biasanya merugikan — usahakan jangan mengirimnya ke papan yang sudah selesai.' },
      { say: 'Papan kiri atas dan tengah milikmu, dan di kanan bawah ada dua X sejajar. Menangkan papan itu, maka kamu punya <b>tiga sejajar di papan besar</b>. Selesaikan!', done: 'Kamu menang! Permainan berakhir begitu tiga papan yang dimenangi sejajar.' },
      { say: 'Papan tengah penuh tanpa tiga sejajar. <b>Papan kecil yang seri bukan milik siapa pun.</b> Jika tak ada petak tersisa dan tak ada deretan di papan besar, permainan <b>seri</b>.' },
      { say: 'Siap! Memenangi papan kecil dan memilih ke mana mengirim — memikirkan keduanya sekaligus itulah kuncinya. Ayo main!' },
    ] },
    hi: { next: 'आगे', back: 'पीछे', start: 'एक खेल खेलें', again: 'फिर से', tap: 'जहाँ चमक है वहाँ टैप करें', nope: 'वहाँ नहीं चल सकते', want: 'काम में माँगी गई चाल ढूँढें', s: [
      { say: 'नमस्ते, मैं <b>स्लेटन</b> हूँ — इस मेज़ का बोर्ड ख़ुद, ओक के फ़्रेम वाली स्कूल की स्लेट! आज <b>अल्टीमेट टिक-टैक-टो</b>: एक बड़े बोर्ड पर टिक-टैक-टो।' },
      { say: 'बड़ा बोर्ड <b>नौ छोटे टिक-टैक-टो बोर्डों</b> से बना है। किसी भी छोटे बोर्ड को टैप करें।', done: 'यह छोटा बोर्ड है। उसमें तीन एक कतार में हों तो वह जीता जाता है, और बड़े बोर्ड पर जीते हुए तीन छोटे बोर्ड कतार में हों तो खेल जीता जाता है।' },
      { say: 'आप <b>X</b> हैं और पहले चलते हैं। <b>सिर्फ़ पहली चाल</b> 81 खानों में <b>कहीं भी</b> जा सकती है। जहाँ चाहें रखें।', done: 'बढ़िया! अब आता है वह हिस्सा जो इस खेल को खास बनाता है।' },
      { say: 'जिस खाने में आप चलते हैं उसकी <b>जगह</b> तय करती है कि विरोधी अगली चाल किस <b>छोटे बोर्ड</b> में चलेगा। उसने बीच वाले खाने में चला, इसलिए आपको <b>बीच के बोर्ड</b> में भेजा गया। चमकते बोर्ड के किसी खाली खाने में चलें।', done: 'सही — जिस बोर्ड में भेजा गया उसके अंदर कहीं भी। ऊपर-दाएँ खाना विरोधी को ऊपर-दाएँ बोर्ड में भेजता है, ऐसे ही।' },
      { say: 'अब आप भेजेंगे। आप विरोधी को <b>नीचे-बाएँ बोर्ड</b> में भेजना चाहते हैं: चमकते बोर्ड के <b>नीचे-बाएँ खाने</b> में चलें।', done: 'शाबाश! किसे कहाँ भेजना है, यही इस खेल का दिल है।' },
      { say: 'ऊपर-दाएँ छोटे बोर्ड में दो X कतार में हैं। <b>तीसरा</b> रखें और वह बोर्ड जीतें।', done: 'बोर्ड जीत लिया! उस पर बड़ा X बनता है और वहाँ अब कोई नहीं चलता।' },
      { say: 'आपको ऊपर-दाएँ बोर्ड में भेजा गया, जिसका फ़ैसला हो चुका है। फ़ैसले वाले बोर्ड (जीता हुआ या भरा) में भेजे जाने पर आप <b>किसी भी खाली छोटे बोर्ड</b> में चल सकते हैं। कहीं भी चलें।', done: 'बिलकुल। विरोधी को कहीं भी चलने देना अक्सर तोहफ़ा होता है — उसे फ़ैसले वाले बोर्ड में भेजने से बचें।' },
      { say: 'ऊपर-बाएँ और बीच के बोर्ड आपके हैं, और नीचे-दाएँ में दो X कतार में हैं। उसे जीतें तो <b>बड़े बोर्ड पर तीन कतार में</b>। खेल ख़त्म कीजिए!', done: 'आप जीत गए! जीते हुए तीन बोर्ड कतार में आते ही खेल ख़त्म।' },
      { say: 'बीच का बोर्ड बिना तीन-कतार के भर गया। <b>बराबरी वाला छोटा बोर्ड किसी का नहीं होता।</b> अगर कोई खाना न बचे और बड़े बोर्ड पर कतार न हो, तो खेल <b>बराबरी</b> पर ख़त्म।' },
      { say: 'तैयार! छोटे बोर्ड जीतना और भेजने की जगह चुनना — दोनों को एक साथ सोचना ही तरकीब है। चलिए खेलें!' },
    ] },
    ar: { next: 'التالي', back: 'رجوع', start: 'العب مباراة', again: 'مرة أخرى', tap: 'المس المكان المضيء', nope: 'لا يمكن اللعب هناك', want: 'ابحث عن النقلة المطلوبة', s: [
      { say: 'مرحبًا، أنا <b>سليتون</b>، لوح هذه الطاولة نفسه: لوح أردواز مدرسي في إطار من خشب البلوط! اليوم أقدّم لك <b>إكس أو المطلقة</b>: إكس أو على رقعة أكبر بدرجة.' },
      { say: 'الرقعة الكبيرة مكوّنة من <b>تسع رقع صغيرة لإكس أو</b>. المس أي رقعة صغيرة.', done: 'هذه رقعة صغيرة. ثلاث علامات في صف داخلها تكسبها، وثلاث رقع مكسوبة في صف على الرقعة الكبيرة تكسب المباراة.' },
      { say: 'أنت <b>X</b> وتبدأ. <b>النقلة الأولى وحدها يمكن أن تكون في أي</b> من الخانات الـ81. ضعها حيث تشاء.', done: 'رائع! الآن يأتي ما يجعل هذه اللعبة مميزة.' },
      { say: '<b>موضع</b> الخانة التي تلعبها يحدد <b>الرقعة الصغيرة</b> التي يلعب فيها الخصم بعدك. لعب في خانة الوسط، لذا أُرسلت إلى <b>رقعة الوسط</b>. العب في خانة فارغة من الرقعة المضيئة.', done: 'صحيح: في أي مكان داخل الرقعة التي أُرسلت إليها. خانة أعلى اليمين ترسل الخصم إلى رقعة أعلى اليمين، وهكذا.' },
      { say: 'الآن دورك لترسل. تريد إرسال الخصم إلى <b>رقعة أسفل اليسار</b>: العب <b>خانة أسفل اليسار</b> في الرقعة المضيئة.', done: 'أحسنت! اختيار مكان الإرسال هو قلب اللعبة.' },
      { say: 'في الرقعة الصغيرة أعلى اليمين علامتا X في صف. العب <b>الثالثة</b> واكسبها.', done: 'كسبت الرقعة! تُرسم عليها X كبيرة ولا يلعب فيها أحد بعد ذلك.' },
      { say: 'أُرسلت إلى رقعة أعلى اليمين وقد حُسمت. إذا أُرسلت إلى رقعة محسومة (مكسوبة أو ممتلئة) يمكنك اللعب في <b>أي رقعة صغيرة شاغرة</b>. العب في أي مكان.', done: 'تمامًا. ترك الخصم يلعب في أي مكان هدية في الغالب؛ تجنّب إرساله إلى رقعة محسومة.' },
      { say: 'رقعتا أعلى اليسار والوسط لك، وفي أسفل اليمين علامتا X في صف. اكسبها فتحصل على <b>ثلاث في صف على الرقعة الكبيرة</b>. أنهِها!', done: 'فزت! تنتهي المباراة لحظة اصطفاف ثلاث رقع مكسوبة.' },
      { say: 'امتلأت رقعة الوسط دون ثلاث في صف. <b>الرقعة الصغيرة المتعادلة لا تخص أحدًا.</b> إذا لم تبقَ خانات ولم يكن هناك صف على الرقعة الكبيرة فالمباراة <b>تعادل</b>.' },
      { say: 'أنت جاهز! كسب الرقع الصغيرة واختيار مكان الإرسال — التفكير في الأمرين معًا هو السر. هيا نلعب!' },
    ] },
  };

  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    return { chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)), blip: () => { const f = 480 + Math.random() * 220; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); }, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; } };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, U3 = T3.uttt, L = TXT[ctx.lang] || TXT.en, SND = window.Atlas3D && Atlas3D.uttt ? Atlas3D.uttt.SND : null;
    const board = U3.board(); T3.show('uttt', board); T3.play(true);
    const U = board.userData, Y = U.top;
    if (T3.fit) T3.fit({ w: U.W + .3, d: U.H + .5, y: Y + .2, pitch: 1.0 });
    const SET = () => (T3.PIECES && T3.PIECES.uttt ? T3.PIECES.uttt.get() : 'chalk');
    const marks = new TH.Group(), pcsG = new TH.Group(); board.add(pcsG, marks);
    let E = null, pos = null, step = 0, stopped = false, busy = false, played = false, timers = [];
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    function posOf(s) { let b = ''; const at = {}; (s.m || []).forEach(([bb, c, p]) => { at[bb * 9 + c] = p; }); for (let i = 0; i < 81; i++) b += at[i] === 1 ? 'x' : at[i] === 2 ? 'o' : '.'; return E.Pos.from((s.m || []).length ? { b, side: 1, f: s.f == null ? -1 : s.f } : null); }
    /* ---------- the marks on the board ---------- */
    function clearG(g) { while (g.children.length) g.remove(g.children[0]); }
    function put(m, p, fade) { const o = U3.mark(p, SET(), m * 7 + (p === 2 ? 3 : 0)), [x, z] = U.cell(m); o.position.set(x, Y + .004, z); pcsG.add(o);
      if (fade) { o.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.opacity = 0; q.userData.cl = 1; } }); anim(300, k => o.traverse(q => { if (q.userData.cl) q.material.opacity = k; })); if (SND) SND.draw(SET()); } }
    function drawPos() {
      clearG(pcsG); for (let m = 0; m < 81; m++) if (pos.at(m)) put(m, pos.at(m));
      for (let b = 0; b < 9; b++) if (pos.own[b]) bigOf(b, pos.own[b]);
      if (T3.kick) T3.kick(300);
    }
    const bm = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    function bigOf(b, own) { const [x, z, s] = U.boardAt(b), v = new TH.Mesh(new TH.PlaneGeometry(s * 1.02, s * 1.02), bm(0x000000, .22)); v.rotation.x = -Math.PI / 2; v.position.set(x, Y + .006, z); pcsG.add(v); if (own === 3) return; const o = U3.big(own, SET(), b); o.position.set(x, Y + .01, z); pcsG.add(o); }
    function clearMarks() { while (marks.children.length) { const m = marks.children[0]; marks.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); } }
    const slate = () => U.look === 'slate';
    function frame(x, z, s, w, c) { [[0, -s / 2, s + w, w], [0, s / 2, s + w, w], [-s / 2, 0, w, s + w], [s / 2, 0, w, s + w]].forEach(([dx, dz, a, d]) => { const q = new TH.Mesh(new TH.BoxGeometry(a, .006, d), bm(c, .9)); q.position.set(x + dx, Y + .014, z + dz); q.userData.pulse = true; q.renderOrder = 3; marks.add(q); }); }
    function glow(x, z, s, c, o = .18) { const q = new TH.Mesh(new TH.PlaneGeometry(s, s), bm(c, o)); q.rotation.x = -Math.PI / 2; q.position.set(x, Y + .008, z); q.userData.pulse = true; q.renderOrder = 2; marks.add(q); }
    let pulseOn = false;
    function pulse() { if (stopped) return; const k = .5 + .5 * Math.sin(performance.now() / 260); let any = false; marks.children.forEach(m => { if (m.userData.pulse) { any = true; m.material.opacity = (m.geometry.type === 'PlaneGeometry' ? .08 : .5) + k * (m.geometry.type === 'PlaneGeometry' ? .16 : .45); } }); if (any && T3.kick) T3.kick(60); pulseOn = any && !stopped; if (pulseOn) requestAnimationFrame(pulse); }
    { const add0 = marks.add.bind(marks); marks.add = (...a) => { const r = add0(...a); if (!pulseOn && !stopped) { pulseOn = true; requestAnimationFrame(pulse); } if (T3.kick) T3.kick(150); return r; }; }
    const C1 = () => slate() ? 0xf4f1e6 : 0xf0c24a, C2 = 0x3fe0c4;
    function okMove(m) {
      const s = STEPS[step], c = m % 9, b = (m / 9) | 0;
      if (s.act === 'send') return c === s.to;
      if (s.act === 'take' || s.act === 'big') { const q = pos.clone(); q.play(m); return q.own[s.b] === 1; }
      return true;
    }
    function showTask() {
      clearMarks(); const s = STEPS[step]; if (played || !s.act) return;
      if (s.act === 'board') { for (let b = 0; b < 9; b++) { const [x, z, sz] = U.boardAt(b); glow(x, z, sz * 1.02, C1(), .12); } return; }
      const bs = pos.boards();
      if (bs.length === 1) { const [x, z, sz] = U.boardAt(bs[0]); frame(x, z, sz * 1.05, .05, C1()); glow(x, z, sz * 1.03, C1(), .1); }
      else if (s.act !== 'any') frame(0, 0, U.F * .975, .05, C1());
      if (s.act === 'send' || s.act === 'take' || s.act === 'big') pos.moves().filter(okMove).forEach(m => { const [x, z] = U.cell(m); glow(x, z, U.CELL * .8, C2, .3); });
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
    function autoNext() { const s0 = step, n = ((L.s[step] && L.s[step].done) || '').replace(/<[^>]+>/g, '').length; const ms = Math.min(5200, 1800 + n * 45); if (window.AtlasRgdTimer) AtlasRgdTimer(el.querySelector('[data-a="next"]'), ms, () => step === s0); later(() => { if (step === s0 && !STEPS[step].last) go(step + 1); }, ms); }
    function solved() { played = true; busy = false; clearMarks(); SFX.chime(); tip(''); if (L.s[step].done) say(L.s[step].done); buttons(); autoNext(); }
    function go(n) {
      step = Math.max(0, Math.min(STEPS.length - 1, n)); played = false; busy = false;
      timers.forEach(clearTimeout); timers = []; clearMarks(); tip('');
      pos = posOf(STEPS[step]); drawPos(); later(showTask, 250);
      say(L.s[step].say); buttons();
    }
    function cellOf(ev) { const p = T3.pick(ev, Y); return p ? U.pick(p.x, p.z) : -1; }
    function onClick(ev) {
      if (stopped || busy || played || !pos) return; const s = STEPS[step]; if (!s.act) return;
      if (T3.wasDrag && T3.wasDrag()) return;
      const m = cellOf(ev); if (m < 0) return;
      if (s.act === 'board') { solved(); return; }
      if (!pos.moves().includes(m)) { tip(L.nope); return; }
      if (!okMove(m)) { tip(L.want); return; }
      busy = true; const before = pos.own.slice(); pos.play(m); clearMarks(); put(m, 1, true);
      const nb = []; for (let b = 0; b < 9; b++) if (!before[b] && pos.own[b]) nb.push(b);
      later(() => { nb.forEach(b => { bigOf(b, pos.own[b]); if (SND) SND.big(); }); if (s.act === 'big') { const L3 = E.bigLine(pos); if (L3) { const [x0, z0] = U.boardAt(L3[0]), [x1, z1] = U.boardAt(L3[2]), len = Math.hypot(x1 - x0, z1 - z0) + U3.S * .9, o = U3.line(1, SET(), len); o.position.set((x0 + x1) / 2, Y + .03, (z0 + z1) / 2); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); pcsG.add(o); } } if (T3.kick) T3.kick(300); solved(); }, 360);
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
    const load = window.UtttEngine ? Promise.resolve(window.UtttEngine) : new Promise((res, rej) => { const s = document.createElement('script'); s.src = '../board/uttt/engine.js?v=2'; s.onload = () => res(window.UtttEngine); s.onerror = rej; document.head.appendChild(s); });
    load.then(e => { if (stopped) return; E = e; E.setRule('std'); later(() => go(0), 200); });
    try { localStorage.setItem('aicoding-uttt-rules-seen', '1'); } catch (e) {}
    const dbg = { step: () => step, go: n => go(n), pos: () => pos, at: m => { const [x, z] = U.cell(m); return T3.project(x, z, Y); }, okMoves: () => STEPS[step].act === 'board' ? [40] : pos.moves().filter(okMove), played: () => played, steps: STEPS.length };
    window.__utRules = dbg;
    return { stop() { stopped = true; if (window.__utRules === dbg) delete window.__utRules; clearInterval(typeT); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); clearMarks(); board.remove(pcsG); el.remove(); }, panel: el, _debug: dbg };
  }

  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.uttt = { start };
})();
