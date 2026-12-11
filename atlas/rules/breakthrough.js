/* =====================================================================
   ブレイクスルー rules — a guided tour on the 3D table (the board and pawns chosen in the portal, atlas/models/breakthrough.js),
   told by ゴールタン / Goaltan (2026-12-05: the goal row come alive — the far row's eight squares with the chequered goal flag;
   av/goaltan-1, atlas/avatars/boss/breakthrough.js): bright and encouraging.
   Steps: hello · the goal row (tap it) · a step forward · a step diagonally past a blocker · a capture (diagonal only) · reach the
   far row · stop an intruder · take the last pawn · the board sizes · play.
   Every task is checked by the game's own rules (../board/breakthrough/engine.js); you play White, from the near side.
   Contract: AtlasRules.breakthrough = { start(ctx) → { stop(), panel } }; ctx = { el, Table3D, lang, panel, onStart(), onExit() }
   ===================================================================== */
(function () {
  'use strict';
  const GUIDE = '../images/atlas/av/goaltan-1.webp';
  const NAME = { ja: 'ゴールタン', en: 'Goaltan', zh: '终点格格', 'zh-TW': '終點格格', ko: '고루탄', es: 'Goaltan', fr: 'Goaltan', pt: 'Goaltan', de: 'Goaltan', ru: 'Голтан', tr: 'Goaltan', id: 'Goaltan', hi: 'गोलटन', ar: 'غولتان' };
  // squares as on the 2D page (a1 bottom left, White below); 'start' = the opening position
  const STEPS = [
    { start: true },
    { start: true, act: 'goal' },
    { w: ['d4', 'b2', 'g2'], b: ['b7', 'g7'], act: 'fwd', only: ['d4'] },
    { w: ['d4', 'b2', 'g2'], b: ['d5', 'g7'], act: 'diag', only: ['d4'] },
    { w: ['d4', 'b2', 'g2'], b: ['d5', 'e5', 'g7'], act: 'cap', only: ['d4'], tgt: 'e5' },
    { w: ['f7', 'b3'], b: ['a8', 'c6', 'h6'], act: 'win', only: ['f7'] },
    { w: ['c2', 'd1', 'h2', 'f3'], b: ['d3', 'g7', 'b7'], act: 'cap', only: ['c2'], tgt: 'd3', black: true },
    { w: ['e4', 'b2'], b: ['f5'], act: 'cap', only: ['e4'], tgt: 'f5' },
    { start: true },
    { start: true, last: true },
  ];
  const TXT = {
    ja: { next: 'つぎへ', back: 'もどる', start: '対局してみる', again: 'もういちど', tap: '光っているところをタップ', own: '光っている白い駒をタップしてください', nope: 'そこへは動けません', want: 'お題の動かし方を探してみましょう', s: [
      { say: 'こんにちは、<b>ゴールタン</b>です！ わたしは盤のいちばん奥の段、8マスのゴールそのもの。ここに駒がひとつ着いたら勝ちです！ きょうは<b>ブレイクスルー</b>をご案内しますね。2000年に生まれた、ポーンのような駒だけで戦う「突破」のゲームです。' },
      { say: '勝ち方はとても単純。自分の駒を1つでも<b>相手のいちばん奥の段</b>に届ければ勝ちです。キミは手前の白。ゴールの段のマスをどこかタップしてみてください。', done: 'そこが目的地。1つでもたどり着いた瞬間に勝負が決まります。' },
      { say: '駒は<b>前へ1マス</b>ずつ進みます。光っている駒をタップして、まっすぐ前へ動かしてみましょう。', done: 'いい一歩です。後ろへも横へも戻れないので、一歩ずつがとても大事なんです。' },
      { say: '前がふさがっていても、<b>斜め前</b>の空いたマスへなら進めます。光っている駒を斜めに動かしてみてください。', done: 'するりと抜けました。斜めの一歩が突破のかぎになります。' },
      { say: '相手の駒は<b>斜め前</b>にいるときだけ取れます。まっすぐ前の駒は取れません。斜め前の黒い駒を取ってみましょう。', done: 'お見事！取るかどうかは自由で、続けて何個も取ることはありません。' },
      { say: 'あと1歩でゴールです！ 光っている駒を奥の段へ進めて、勝ちを決めてください。', done: '突破成功！ この一手のために、みんな盤の上で知恵をしぼるんです。' },
      { say: '守りも大切です。黒い駒が<b>キミの陣地の1歩手前</b>まで来ました。放っておくと次で負けてしまいます。取って止めましょう。', done: 'ふう、間に合いました。ここまで来た駒は、取るほかに止める方法がありません。' },
      { say: 'もう1つの勝ち方は、<b>相手の駒を全部取る</b>こと。最後の黒い駒を取ってみてください。', done: '全部取れました。このゲームに引き分けはなく、必ずどちらかが勝ちます。' },
      { say: '盤は<b>8×8</b>が標準で、駒はそれぞれ手前の2段に並べ、白が先手です。考案者のトロイカが最初に作ったのは<b>7×7</b>、さくっと遊べる<b>6×6</b>もあります。' },
      { say: '準備はばっちりです。壁を作って守りながら、すき間を見つけて突破しましょう。さあ、対局してみませんか？' },
    ] },
    en: { next: 'Next', back: 'Back', start: 'Play a game', again: 'Again', tap: 'Tap where it glows', own: 'Tap the glowing white pawn', nope: "It can't go there", want: 'Look for the move the task asks for', s: [
      { say: "Hi, I'm <b>Goaltan</b> — the far row of the board itself, the eight squares of the goal. Get one pawn onto me and you win! Today I'll show you <b>Breakthrough</b> — a game from the year 2000, fought with nothing but pawns." },
      { say: "Winning is simple: get just one pawn to <b>your opponent's back row</b>. You're White, at the front. Tap any square of that goal row.", done: "That's the destination. The moment one pawn arrives, the game is won." },
      { say: 'A pawn moves <b>one square forward</b>. Tap the glowing pawn and move it straight ahead.', done: "Nice step. Pawns never go back or sideways, so every step counts." },
      { say: 'Even when the square ahead is blocked, a pawn can step <b>diagonally forward</b> to an empty square. Move the glowing pawn diagonally.', done: 'Slipped right past. The diagonal step is the key to breaking through.' },
      { say: "You capture only <b>diagonally forward</b> — never straight ahead. Take the black pawn that's diagonally in front.", done: "Well done! Capturing is optional, and you never take more than one at a time." },
      { say: 'One step from the goal! Move the glowing pawn onto the back row and win.', done: "Breakthrough! That's the move everyone at the board is plotting for." },
      { say: "Defence matters too. A black pawn is <b>one step from your home row</b>. Leave it and you lose next move — capture it to stop it.", done: "Phew, just in time. Once a pawn gets this close, capturing it is the only way to stop it." },
      { say: 'The other way to win: <b>capture every enemy pawn</b>. Take the last black one.', done: "All gone. There are no draws in this game — someone always wins." },
      { say: "The standard board is <b>8×8</b>; each side starts on its two nearest rows, and White moves first. Troyka's first version was <b>7×7</b>, and <b>6×6</b> makes for quick games." },
      { say: "You're all set. Build a wall, look for a gap and break through. Shall we play?" },
    ] },
    zh: { next: '下一步', back: '返回', start: '开始对局', again: '再来一次', tap: '点一下发光的地方', own: '请点发光的白子', nope: '那里走不了', want: '找找题目要求的走法吧', s: [
      { say: '你好，我是<b>终点格格</b>，就是棋盘最里面那一排、8格的终点本身。只要有一个棋子到达我这里就赢！今天来介绍<b>突破棋（Breakthrough）</b>，一种2000年诞生、只用类似兵的棋子作战的游戏。' },
      { say: '赢法很简单：只要有一枚棋子走到<b>对方最里面的一行</b>就赢了。你是前面的白方。点一下目标行里的任意一格吧。', done: '那就是目的地。只要有一枚棋子到达，胜负立刻揭晓。' },
      { say: '棋子每次<b>向前走一格</b>。点发光的棋子，让它笔直向前走。', done: '走得好。棋子不能后退也不能横走，所以每一步都很重要。' },
      { say: '就算正前方被挡住，也能走到<b>斜前方</b>的空格。让发光的棋子斜着走吧。', done: '顺利穿过去了。斜走一步正是突破的关键。' },
      { say: '只有在<b>斜前方</b>的对方棋子才能吃，正前方的不能吃。吃掉斜前方的黑子吧。', done: '漂亮。吃不吃都可以，而且不能连续吃好几枚。' },
      { say: '离目标只差一步！把发光的棋子走到最里面一行，拿下胜利吧。', done: '突破成功！大家在棋盘上费尽心思，就是为了这一步。' },
      { say: '防守也很重要。黑子已经来到<b>你的底线前一格</b>，放着不管下一步就输了。把它吃掉挡住吧。', done: '呼，来得及。棋子走到这里，除了吃掉它没有别的办法挡住。' },
      { say: '另一种赢法是<b>吃光对方所有棋子</b>。把最后一枚黑子吃掉吧。', done: '全部吃光了。这个游戏没有和棋，一定会分出胜负。' },
      { say: '标准棋盘是<b>8×8</b>，双方各把棋子摆在靠近自己的两行，白方先走。设计者特罗伊卡最早做的是<b>7×7</b>，还有能快速玩完的<b>6×6</b>。' },
      { say: '准备完毕。一边筑墙防守，一边寻找空隙突破吧。来对局吧？' },
    ] },
    'zh-TW': { next: '下一步', back: '返回', start: '開始對局', again: '再來一次', tap: '點一下發光的地方', own: '請點發光的白子', nope: '那裡走不了', want: '找找題目要求的走法吧', s: [
      { say: '你好，我是<b>終點格格</b>，就是棋盤最裡面那一排、8格的終點本身。只要有一個棋子到達我這裡就贏！今天來介紹<b>突破棋（Breakthrough）</b>，一種2000年誕生、只用類似兵的棋子作戰的遊戲。' },
      { say: '贏法很簡單：只要有一枚棋子走到<b>對方最裡面的一行</b>就贏了。你是前面的白方。點一下目標行裡的任意一格吧。', done: '那就是目的地。只要有一枚棋子到達，勝負立刻揭曉。' },
      { say: '棋子每次<b>向前走一格</b>。點發光的棋子，讓它筆直向前走。', done: '走得好。棋子不能後退也不能橫走，所以每一步都很重要。' },
      { say: '就算正前方被擋住，也能走到<b>斜前方</b>的空格。讓發光的棋子斜著走吧。', done: '順利穿過去了。斜走一步正是突破的關鍵。' },
      { say: '只有在<b>斜前方</b>的對方棋子才能吃，正前方的不能吃。吃掉斜前方的黑子吧。', done: '漂亮。吃不吃都可以，而且不能連續吃好幾枚。' },
      { say: '離目標只差一步！把發光的棋子走到最裡面一行，拿下勝利吧。', done: '突破成功！大家在棋盤上費盡心思，就是為了這一步。' },
      { say: '防守也很重要。黑子已經來到<b>你的底線前一格</b>，放著不管下一步就輸了。把它吃掉擋住吧。', done: '呼，來得及。棋子走到這裡，除了吃掉它沒有別的辦法擋住。' },
      { say: '另一種贏法是<b>吃光對方所有棋子</b>。把最後一枚黑子吃掉吧。', done: '全部吃光了。這個遊戲沒有和棋，一定會分出勝負。' },
      { say: '標準棋盤是<b>8×8</b>，雙方各把棋子擺在靠近自己的兩行，白方先走。設計者特羅伊卡最早做的是<b>7×7</b>，還有能快速玩完的<b>6×6</b>。' },
      { say: '準備完畢。一邊築牆防守，一邊尋找空隙突破吧。來對局吧？' },
    ] },
    ko: { next: '다음', back: '이전', start: '대국해 보기', again: '한 번 더', tap: '빛나는 곳을 탭', own: '빛나는 흰 말을 탭해 주세요', nope: '거기로는 갈 수 없어요', want: '문제가 원하는 움직임을 찾아보세요', s: [
      { say: '안녕하세요, <b>고루탄</b>이에요! 판의 가장 안쪽 줄, 8칸짜리 골 그 자체예요. 말 하나가 저한테 닿으면 승리! 오늘은 2000년에 태어난, 폰 같은 말만으로 싸우는 돌파 게임 <b>브레이크스루</b>를 안내할게요.' },
      { say: '이기는 방법은 간단해요. 말 하나라도 <b>상대의 맨 끝 줄</b>에 닿으면 승리. 당신은 앞쪽의 백이에요. 골 줄의 칸을 아무 데나 탭해 보세요.', done: '거기가 목적지예요. 하나라도 닿는 순간 승부가 나요.' },
      { say: '말은 <b>앞으로 한 칸</b>씩 나아가요. 빛나는 말을 탭해서 곧장 앞으로 움직여 보세요.', done: '좋은 한 걸음이에요. 뒤로도 옆으로도 못 가니까 한 걸음 한 걸음이 소중해요.' },
      { say: '앞이 막혀 있어도 <b>대각선 앞</b>의 빈칸으로는 갈 수 있어요. 빛나는 말을 대각선으로 움직여 보세요.', done: '쏙 빠져나갔네요. 대각선 한 걸음이 돌파의 열쇠예요.' },
      { say: '상대 말은 <b>대각선 앞</b>에 있을 때만 잡을 수 있어요. 바로 앞의 말은 못 잡아요. 대각선 앞의 흑 말을 잡아 보세요.', done: '훌륭해요! 잡을지 말지는 자유고, 연달아 여러 개를 잡지는 않아요.' },
      { say: '골까지 한 걸음! 빛나는 말을 맨 끝 줄로 옮겨 승리를 결정지어 보세요.', done: '돌파 성공! 다들 이 한 수를 위해 판 위에서 머리를 짜내요.' },
      { say: '수비도 중요해요. 흑 말이 <b>당신 진영 바로 한 칸 앞</b>까지 왔어요. 그냥 두면 다음 수에 져요. 잡아서 막아 보세요.', done: '휴, 늦지 않았어요. 여기까지 온 말은 잡는 것 말고는 막을 방법이 없어요.' },
      { say: '또 하나의 승리 방법은 <b>상대 말을 전부 잡는 것</b>. 마지막 흑 말을 잡아 보세요.', done: '전부 잡았어요. 이 게임에는 무승부가 없어서 반드시 누군가 이겨요.' },
      { say: '판은 <b>8×8</b>이 표준이고, 말은 각자 자기 쪽 두 줄에 놓으며 백이 먼저 둬요. 고안자 트로이카가 처음 만든 건 <b>7×7</b>, 금방 끝나는 <b>6×6</b>도 있어요.' },
      { say: '준비 완료예요. 벽을 쌓아 지키면서 빈틈을 찾아 돌파해 봐요. 대국해 볼까요?' },
    ] },
    es: { next: 'Siguiente', back: 'Atrás', start: 'Jugar', again: 'Otra vez', tap: 'Toca donde brilla', own: 'Toca el peón blanco que brilla', nope: 'No puede ir ahí', want: 'Busca el movimiento que pide la tarea', s: [
      { say: '¡Hola, soy <b>Goaltan</b>, la última fila del tablero en persona: las ocho casillas de la meta! ¡Lleva un peón hasta mí y ganas! Hoy te presento <b>Breakthrough</b>, un juego del año 2000 en el que solo luchan peones.' },
      { say: 'Ganar es sencillo: lleva un solo peón a <b>la última fila del rival</b>. Tú eres las blancas, delante. Toca cualquier casilla de esa fila meta.', done: 'Ese es el destino. En cuanto llega un peón, la partida está ganada.' },
      { say: 'Un peón avanza <b>una casilla hacia delante</b>. Toca el peón que brilla y muévelo recto.', done: 'Buen paso. Los peones nunca retroceden ni van de lado, así que cada paso cuenta.' },
      { say: 'Aunque la casilla de delante esté ocupada, puedes ir <b>en diagonal hacia delante</b> a una casilla libre. Mueve en diagonal el peón que brilla.', done: 'Se coló sin problema. El paso en diagonal es la clave de la ruptura.' },
      { say: 'Solo se captura <b>en diagonal hacia delante</b>, nunca de frente. Captura el peón negro que tienes en diagonal.', done: '¡Muy bien! Capturar es opcional y nunca se toma más de uno a la vez.' },
      { say: '¡A un paso de la meta! Lleva el peón que brilla a la última fila y gana.', done: '¡Ruptura! Por esta jugada se devanan los sesos todos los que se sientan al tablero.' },
      { say: 'Defender también importa. Un peón negro está <b>a un paso de tu primera fila</b>. Si lo dejas, pierdes en la siguiente: captúralo para frenarlo.', done: 'Uf, justo a tiempo. Cuando un peón llega tan cerca, solo capturándolo se le detiene.' },
      { say: 'La otra forma de ganar: <b>capturar todos los peones rivales</b>. Toma el último negro.', done: 'Ya no queda ninguno. En este juego no hay tablas: siempre gana alguien.' },
      { say: 'El tablero estándar es de <b>8×8</b>; cada bando empieza en sus dos filas más cercanas y salen las blancas. La primera versión de Troyka era de <b>7×7</b>, y el de <b>6×6</b> da partidas rápidas.' },
      { say: 'Ya estás listo. Levanta un muro, busca un hueco y rompe la defensa. ¿Jugamos?' },
    ] },
    fr: { next: 'Suivant', back: 'Retour', start: 'Jouer', again: 'Encore', tap: 'Touche ce qui brille', own: 'Touche le pion blanc lumineux', nope: 'Il ne peut pas aller là', want: 'Cherche le coup demandé', s: [
      { say: 'Salut, je suis <b>Goaltan</b>, la dernière rangée du plateau en personne : les huit cases du but ! Amène un pion jusqu’à moi et tu gagnes ! Aujourd’hui je te présente <b>Breakthrough</b>, un jeu né en 2000 où l’on ne se bat qu’avec des pions.' },
      { say: 'Pour gagner, c’est simple : amène un seul pion sur <b>la dernière rangée adverse</b>. Tu as les Blancs, devant. Touche une case de cette rangée d’arrivée.', done: 'C’est la destination. Dès qu’un pion y arrive, la partie est gagnée.' },
      { say: 'Un pion avance d’<b>une case tout droit</b>. Touche le pion lumineux et avance-le.', done: 'Joli pas. Un pion ne recule jamais et ne va jamais de côté : chaque pas compte.' },
      { say: 'Même si la case devant est occupée, un pion peut aller <b>en diagonale vers l’avant</b> sur une case vide. Déplace le pion lumineux en diagonale.', done: 'Il s’est faufilé. Le pas en diagonale est la clé de la percée.' },
      { say: 'On ne prend qu’<b>en diagonale vers l’avant</b>, jamais tout droit. Prends le pion noir en diagonale devant toi.', done: 'Bravo ! Prendre est facultatif, et on ne prend jamais plus d’un pion à la fois.' },
      { say: 'Plus qu’un pas ! Avance le pion lumineux sur la dernière rangée et gagne.', done: 'Percée ! C’est pour ce coup-là que chacun se creuse la tête.' },
      { say: 'La défense compte aussi. Un pion noir est <b>à un pas de ta première rangée</b>. Si tu le laisses, tu perds au coup suivant : prends-le pour l’arrêter.', done: 'Ouf, juste à temps. Arrivé si près, un pion ne s’arrête qu’en le prenant.' },
      { say: 'L’autre façon de gagner : <b>prendre tous les pions adverses</b>. Prends le dernier pion noir.', done: 'Plus aucun. Il n’y a pas de nulle dans ce jeu : quelqu’un gagne toujours.' },
      { say: 'Le plateau standard fait <b>8×8</b> ; chaque camp commence sur ses deux rangées et les Blancs jouent en premier. La première version de Troyka faisait <b>7×7</b>, et le <b>6×6</b> donne des parties rapides.' },
      { say: 'Te voilà prêt. Bâtis un mur, trouve une brèche et perce. On joue ?' },
    ] },
    pt: { next: 'Próximo', back: 'Voltar', start: 'Jogar', again: 'De novo', tap: 'Toque onde brilha', own: 'Toque o peão branco que brilha', nope: 'Ele não pode ir aí', want: 'Procure o lance que a tarefa pede', s: [
      { say: 'Oi, sou o <b>Goaltan</b>, a última fileira do tabuleiro em pessoa: as oito casas da meta! Leve um peão até mim e você vence! Hoje apresento <b>Breakthrough</b>, um jogo do ano 2000 jogado só com peões.' },
      { say: 'Vencer é simples: leve um único peão até <b>a última fileira do rival</b>. Você é as brancas, na frente. Toque qualquer casa dessa fileira de chegada.', done: 'Esse é o destino. Assim que um peão chega, a partida está ganha.' },
      { say: 'O peão anda <b>uma casa para a frente</b>. Toque o peão que brilha e avance-o em linha reta.', done: 'Bom passo. Peões nunca voltam nem andam de lado, então cada passo conta.' },
      { say: 'Mesmo com a casa da frente ocupada, o peão pode ir <b>na diagonal para a frente</b> até uma casa vazia. Mova o peão que brilha na diagonal.', done: 'Passou de mansinho. O passo na diagonal é a chave da ruptura.' },
      { say: 'Só se captura <b>na diagonal para a frente</b>, nunca reto. Capture o peão preto que está na sua diagonal.', done: 'Muito bem! Capturar é opcional, e nunca se toma mais de um de uma vez.' },
      { say: 'A um passo da meta! Leve o peão que brilha à última fileira e vença.', done: 'Ruptura! É por esse lance que todo mundo quebra a cabeça no tabuleiro.' },
      { say: 'Defender também importa. Um peão preto está <b>a um passo da sua primeira fileira</b>. Se deixar, você perde no próximo lance: capture-o para pará-lo.', done: 'Ufa, bem a tempo. Quando um peão chega tão perto, só capturando para pará-lo.' },
      { say: 'A outra forma de vencer: <b>capturar todos os peões rivais</b>. Tome o último preto.', done: 'Não sobrou nenhum. Neste jogo não há empate: alguém sempre vence.' },
      { say: 'O tabuleiro padrão é <b>8×8</b>; cada lado começa nas suas duas fileiras mais próximas e as brancas saem. A primeira versão de Troyka era <b>7×7</b>, e o <b>6×6</b> rende partidas rápidas.' },
      { say: 'Tudo pronto. Monte uma muralha, ache uma brecha e rompa a defesa. Vamos jogar?' },
    ] },
    de: { next: 'Weiter', back: 'Zurück', start: 'Partie spielen', again: 'Nochmal', tap: 'Tippe, wo es leuchtet', own: 'Tippe den leuchtenden weißen Bauern an', nope: 'Dorthin kann er nicht', want: 'Such den Zug, den die Aufgabe will', s: [
      { say: 'Hallo, ich bin <b>Goaltan</b> – die hinterste Reihe des Bretts höchstpersönlich, die acht Felder des Ziels! Bring einen Bauern zu mir, und du gewinnst! Heute zeige ich dir <b>Breakthrough</b> – ein Spiel aus dem Jahr 2000, in dem nur Bauern kämpfen.' },
      { say: 'Gewinnen ist einfach: Bring einen einzigen Bauern auf <b>die gegnerische Grundreihe</b>. Du spielst Weiß, vorne. Tippe ein Feld dieser Zielreihe an.', done: 'Das ist das Ziel. Sobald ein Bauer dort ankommt, ist die Partie gewonnen.' },
      { say: 'Ein Bauer zieht <b>ein Feld geradeaus vor</b>. Tippe den leuchtenden Bauern an und zieh ihn nach vorn.', done: 'Schöner Schritt. Bauern gehen nie zurück oder zur Seite – jeder Schritt zählt.' },
      { say: 'Auch wenn das Feld davor besetzt ist, darf ein Bauer <b>schräg nach vorn</b> auf ein leeres Feld. Zieh den leuchtenden Bauern schräg.', done: 'Vorbeigeschlüpft. Der schräge Schritt ist der Schlüssel zum Durchbruch.' },
      { say: 'Geschlagen wird nur <b>schräg nach vorn</b>, nie geradeaus. Schlag den schwarzen Bauern schräg vor dir.', done: 'Sehr gut! Schlagen ist freiwillig, und es wird nie mehr als einer auf einmal geschlagen.' },
      { say: 'Ein Schritt vor dem Ziel! Zieh den leuchtenden Bauern auf die Grundreihe und gewinne.', done: 'Durchbruch! Genau für diesen Zug zerbrechen sich alle am Brett den Kopf.' },
      { say: 'Verteidigung zählt auch. Ein schwarzer Bauer steht <b>einen Schritt vor deiner Grundreihe</b>. Lässt du ihn, verlierst du im nächsten Zug – schlag ihn.', done: 'Puh, gerade noch rechtzeitig. So nah am Ziel hält man einen Bauern nur noch durch Schlagen auf.' },
      { say: 'Die andere Art zu gewinnen: <b>alle gegnerischen Bauern schlagen</b>. Schlag den letzten schwarzen.', done: 'Alle weg. Remis gibt es hier nicht – einer gewinnt immer.' },
      { say: 'Standard ist das <b>8×8</b>-Brett; jede Seite beginnt auf ihren zwei nächsten Reihen, Weiß zieht zuerst. Troykas erste Fassung war <b>7×7</b>, und <b>6×6</b> sorgt für schnelle Partien.' },
      { say: 'Du bist bereit. Bau eine Mauer, such eine Lücke und brich durch. Spielen wir?' },
    ] },
    ru: { next: 'Дальше', back: 'Назад', start: 'Сыграть', again: 'Ещё раз', tap: 'Нажмите на светящееся', own: 'Нажмите на светящуюся белую пешку', nope: 'Туда ей нельзя', want: 'Найдите ход, который просит задание', s: [
      { say: 'Привет, я <b>Голтан</b> — самый дальний ряд доски, восемь клеток цели! Доведи до меня одну пешку — и победа твоя! Сегодня покажу <b>Breakthrough («Прорыв»)</b> — игру 2000 года, где сражаются одни пешки.' },
      { say: 'Выиграть просто: доведите хотя бы одну пешку до <b>последнего ряда соперника</b>. Вы играете белыми, внизу. Нажмите любое поле этого целевого ряда.', done: 'Это и есть цель. Как только туда дойдёт одна пешка, партия выиграна.' },
      { say: 'Пешка ходит <b>на одно поле вперёд</b>. Нажмите светящуюся пешку и двиньте её прямо.', done: 'Хороший шаг. Назад и вбок пешки не ходят, так что каждый шаг важен.' },
      { say: 'Даже если поле впереди занято, пешка может пойти <b>по диагонали вперёд</b> на свободное поле. Сдвиньте светящуюся пешку по диагонали.', done: 'Проскользнула. Диагональный шаг — ключ к прорыву.' },
      { say: 'Бьют только <b>по диагонали вперёд</b>, никогда прямо. Возьмите чёрную пешку, стоящую по диагонали.', done: 'Отлично! Брать не обязательно, и больше одной за ход не берут.' },
      { say: 'Один шаг до цели! Ведите светящуюся пешку на последний ряд и побеждайте.', done: 'Прорыв! Ради этого хода все за доской и ломают голову.' },
      { say: 'Защита тоже важна. Чёрная пешка уже <b>в шаге от вашего первого ряда</b>. Оставите — проиграете следующим ходом. Возьмите её.', done: 'Фух, успели. Так близко пешку можно остановить только взятием.' },
      { say: 'Второй способ победить — <b>взять все пешки соперника</b>. Возьмите последнюю чёрную.', done: 'Никого не осталось. Ничьих здесь нет — кто-то всегда побеждает.' },
      { say: 'Стандартная доска — <b>8×8</b>; каждый начинает на двух ближних рядах, белые ходят первыми. Первая версия Тройки была <b>7×7</b>, а на <b>6×6</b> партии короткие.' },
      { say: 'Всё готово. Стройте стену, ищите брешь и прорывайтесь. Сыграем?' },
    ] },
    tr: { next: 'İleri', back: 'Geri', start: 'Oyna', again: 'Tekrar', tap: 'Parlayan yere dokun', own: 'Parlayan beyaz piyona dokunun', nope: 'Oraya gidemez', want: 'Görevin istediği hamleyi arayın', s: [
      { say: 'Merhaba, ben <b>Goaltan</b>, tahtanın en arka sırasının ta kendisi: hedefin sekiz karesi! Bana bir piyon ulaştır, kazanırsın! Bugün sana 2000 yılında doğan, yalnızca piyonlarla oynanan <b>Breakthrough</b> oyununu tanıtacağım.' },
      { say: 'Kazanmak basit: tek bir piyonu <b>rakibin en arka sırasına</b> ulaştırın. Siz öndeki beyazsınız. Hedef sıradaki herhangi bir kareye dokunun.', done: 'Varış noktası orası. Bir piyon ulaştığı an oyun kazanılır.' },
      { say: 'Piyon <b>bir kare ileri</b> gider. Parlayan piyona dokunup dümdüz ilerletin.', done: 'Güzel adım. Piyonlar geri ya da yana gitmez, her adım önemlidir.' },
      { say: 'Önündeki kare dolu olsa bile piyon <b>çapraz ileri</b> boş bir kareye gidebilir. Parlayan piyonu çapraz oynayın.', done: 'Sıyrılıp geçti. Çapraz adım yarmanın anahtarıdır.' },
      { say: 'Yalnızca <b>çapraz ileriden</b> alınır, asla düz değil. Çaprazınızdaki siyah piyonu alın.', done: 'Harika! Almak isteğe bağlıdır ve bir seferde birden fazla alınmaz.' },
      { say: 'Hedefe bir adım! Parlayan piyonu son sıraya ilerletip kazanın.', done: 'Yarma başarılı! Tahtadaki herkes bu hamle için kafa yorar.' },
      { say: 'Savunma da önemli. Siyah bir piyon <b>ilk sıranızın bir adım önünde</b>. Bırakırsanız sonraki hamlede kaybedersiniz; alıp durdurun.', done: 'Oh, tam zamanında. Bu kadar yaklaşan bir piyon ancak alınarak durdurulur.' },
      { say: 'Diğer kazanma yolu: <b>rakibin tüm piyonlarını almak</b>. Son siyah piyonu alın.', done: 'Hiç kalmadı. Bu oyunda beraberlik yoktur, mutlaka biri kazanır.' },
      { say: 'Standart tahta <b>8×8</b>; herkes en yakın iki sırasından başlar, beyaz önce oynar. Troyka’nın ilk sürümü <b>7×7</b>’ydi; <b>6×6</b> ise hızlı oyunlar sunar.' },
      { say: 'Her şey hazır. Bir duvar örün, bir boşluk bulun ve yarın. Oynayalım mı?' },
    ] },
    id: { next: 'Lanjut', back: 'Kembali', start: 'Main', again: 'Ulangi', tap: 'Ketuk yang menyala', own: 'Ketuk bidak putih yang menyala', nope: 'Tidak bisa ke sana', want: 'Cari langkah yang diminta tugas', s: [
      { say: 'Hai, aku <b>Goaltan</b>, baris terjauh papan itu sendiri: delapan petak tujuan! Bawa satu pion sampai padaku dan kamu menang! Hari ini kuperkenalkan <b>Breakthrough</b>, permainan tahun 2000 yang hanya memakai bidak serupa pion.' },
      { say: 'Cara menang sederhana: bawa satu bidak saja ke <b>baris paling belakang lawan</b>. Kamu Putih, di depan. Ketuk kotak mana saja di baris tujuan itu.', done: 'Itulah tujuannya. Begitu satu bidak tiba, permainan dimenangkan.' },
      { say: 'Bidak maju <b>satu kotak ke depan</b>. Ketuk bidak yang menyala dan majukan lurus.', done: 'Langkah bagus. Bidak tak pernah mundur atau ke samping, jadi tiap langkah berharga.' },
      { say: 'Meski kotak di depan terhalang, bidak boleh ke <b>serong depan</b> yang kosong. Gerakkan bidak yang menyala secara serong.', done: 'Lolos dengan mulus. Langkah serong adalah kunci terobosan.' },
      { say: 'Menangkap hanya <b>serong ke depan</b>, tidak pernah lurus. Tangkap bidak hitam di serong depanmu.', done: 'Hebat! Menangkap itu bebas, dan tak pernah menangkap lebih dari satu sekaligus.' },
      { say: 'Tinggal satu langkah! Majukan bidak yang menyala ke baris terakhir dan menangkan.', done: 'Terobosan! Demi langkah inilah semua pemain memeras otak.' },
      { say: 'Bertahan juga penting. Bidak hitam sudah <b>satu langkah dari baris rumahmu</b>. Dibiarkan, kamu kalah di langkah berikutnya: tangkap untuk menghentikannya.', done: 'Fiuh, tepat waktu. Bidak yang sudah sedekat ini hanya bisa dihentikan dengan ditangkap.' },
      { say: 'Cara menang lainnya: <b>tangkap semua bidak lawan</b>. Tangkap bidak hitam terakhir.', done: 'Habis semua. Permainan ini tak mengenal seri, selalu ada pemenang.' },
      { say: 'Papan standar <b>8×8</b>; tiap pihak mulai di dua baris terdekatnya dan Putih jalan duluan. Versi pertama Troyka berukuran <b>7×7</b>, dan <b>6×6</b> untuk permainan singkat.' },
      { say: 'Siap semua. Bangun tembok, cari celah, lalu terobos. Kita main?' },
    ] },
    hi: { next: 'आगे', back: 'पीछे', start: 'खेलें', again: 'फिर से', tap: 'चमकती जगह पर टैप करें', own: 'चमकते सफ़ेद प्यादे पर टैप करें', nope: 'वह वहाँ नहीं जा सकता', want: 'काम में माँगी गई चाल ढूँढें', s: [
      { say: 'नमस्ते, मैं <b>गोलटन</b> हूँ — बोर्ड की सबसे दूर वाली पंक्ति, लक्ष्य के आठ खाने ख़ुद! एक प्यादा मुझ तक पहुँचाओ और जीत तुम्हारी! आज मैं तुम्हें <b>ब्रेकथ्रू</b> दिखाऊँगा — 2000 का एक खेल जिसमें सिर्फ़ प्यादे लड़ते हैं।' },
      { say: 'जीतना आसान है: बस एक प्यादा <b>विरोधी की आख़िरी पंक्ति</b> तक पहुँचा दें। आप आगे वाले सफ़ेद हैं। उस लक्ष्य पंक्ति के किसी खाने पर टैप करें।', done: 'यही मंज़िल है। एक प्यादा पहुँचते ही बाज़ी जीत ली जाती है।' },
      { say: 'प्यादा <b>एक खाना आगे</b> चलता है। चमकते प्यादे पर टैप करके उसे सीधा आगे बढ़ाएँ।', done: 'बढ़िया कदम। प्यादे कभी पीछे या बगल में नहीं जाते, इसलिए हर कदम क़ीमती है।' },
      { say: 'आगे का खाना भरा हो, तब भी प्यादा <b>तिरछा आगे</b> खाली खाने में जा सकता है। चमकते प्यादे को तिरछा चलाएँ।', done: 'चुपके से निकल गया। तिरछा कदम ही सेंध की कुंजी है।' },
      { say: 'कब्ज़ा सिर्फ़ <b>तिरछा आगे</b> होता है, सीधे कभी नहीं। तिरछे सामने वाला काला प्यादा ले लें।', done: 'शाबाश! लेना ज़रूरी नहीं, और एक बार में एक से ज़्यादा नहीं लिया जाता।' },
      { say: 'लक्ष्य से बस एक कदम! चमकते प्यादे को आख़िरी पंक्ति पर ले जाकर जीतें।', done: 'सेंध कामयाब! इसी चाल के लिए बोर्ड पर सब दिमाग़ लगाते हैं।' },
      { say: 'बचाव भी ज़रूरी है। एक काला प्यादा <b>आपकी पहली पंक्ति से एक कदम दूर</b> है। छोड़ दिया तो अगली चाल में हार। उसे लेकर रोकें।', done: 'फ़ू, समय पर। इतना पास आए प्यादे को लेने के सिवा रोकने का कोई तरीका नहीं।' },
      { say: 'जीत का दूसरा तरीका: <b>विरोधी के सारे प्यादे ले लेना</b>। आख़िरी काला प्यादा लें।', done: 'सब ख़त्म। इस खेल में ड्रॉ नहीं होता — कोई न कोई ज़रूर जीतता है।' },
      { say: 'मानक बोर्ड <b>8×8</b> है; हर पक्ष अपनी दो नज़दीकी पंक्तियों से शुरू करता है और सफ़ेद पहले चलता है। ट्रॉयका का पहला रूप <b>7×7</b> था, और <b>6×6</b> पर खेल जल्दी ख़त्म होते हैं।' },
      { say: 'सब तैयार है। दीवार बनाइए, दरार ढूँढिए और सेंध लगाइए। खेलें?' },
    ] },
    ar: { next: 'التالي', back: 'رجوع', start: 'العب', again: 'مرة أخرى', tap: 'المس المكان المضيء', own: 'المس البيدق الأبيض المضيء', nope: 'لا يمكنه الذهاب إلى هناك', want: 'ابحث عن النقلة التي تطلبها المهمة', s: [
      { say: 'مرحبًا، أنا <b>غولتان</b>، الصف الأبعد في اللوح نفسه: مربعات الهدف الثمانية! أوصل بيدقًا واحدًا إليّ وتفوز! اليوم أعرّفك على <b>بريك ثرو</b>، لعبة من عام 2000 لا يتقاتل فيها إلا البيادق.' },
      { say: 'الفوز بسيط: أوصل بيدقًا واحدًا إلى <b>الصف الأخير للخصم</b>. أنت الأبيض في الأمام. المس أي مربع في صف الهدف.', done: 'هذه هي الوجهة. لحظة وصول بيدق واحد تُحسم المباراة.' },
      { say: 'يتقدّم البيدق <b>مربعًا واحدًا إلى الأمام</b>. المس البيدق المضيء وحرّكه مستقيمًا.', done: 'خطوة جميلة. البيادق لا ترجع ولا تتحرك جانبًا، فكل خطوة مهمة.' },
      { say: 'حتى إن كان المربع أمامه مشغولًا، يستطيع البيدق التقدّم <b>قطريًا إلى الأمام</b> نحو مربع فارغ. حرّك البيدق المضيء قطريًا.', done: 'انسلّ بسلاسة. الخطوة القطرية مفتاح الاختراق.' },
      { say: 'الأسر يكون <b>قطريًا إلى الأمام</b> فقط، لا مستقيمًا أبدًا. اأسر البيدق الأسود القطري أمامك.', done: 'أحسنت! الأسر اختياري، ولا يُؤسر أكثر من بيدق في المرة.' },
      { say: 'خطوة واحدة عن الهدف! حرّك البيدق المضيء إلى الصف الأخير واربح.', done: 'اختراق ناجح! من أجل هذه النقلة يُعمل الجميع عقولهم أمام الرقعة.' },
      { say: 'الدفاع مهم أيضًا. بيدق أسود صار <b>على بُعد خطوة من صفك الأول</b>. إن تركته خسرت في النقلة التالية؛ اأسره لتوقفه.', done: 'يا للارتياح، في الوقت المناسب. حين يقترب بيدق إلى هذا الحد، لا يوقفه إلا أسره.' },
      { say: 'الطريقة الأخرى للفوز: <b>أسر كل بيادق الخصم</b>. اأسر آخر بيدق أسود.', done: 'لم يبقَ أحد. لا تعادل في هذه اللعبة؛ دائمًا هناك فائز.' },
      { say: 'الرقعة القياسية <b>8×8</b>؛ يبدأ كل طرف في صفيه الأقربين ويبدأ الأبيض. أول نسخة صممها ترويكا كانت <b>7×7</b>، ورقعة <b>6×6</b> لمباريات سريعة.' },
      { say: 'أنت جاهز. ابنِ جدارًا، وابحث عن ثغرة، واخترق. هل نلعب؟' },
    ] },
  };

  const SFX = (() => {
    let on = true; try { on = localStorage.getItem('atlas-sfx') !== '0'; } catch (e) {}
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    function tone(f0, f1, dur, vol, type, d = 0) { const C = on && ac(); if (!C) return; const t = C.currentTime + d, o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .02); }
    return { chime: () => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0, .45, .07, 'triangle', i * .07)), blip: () => { const f = 480 + Math.random() * 220; tone(f, f * (Math.random() < .5 ? 1.25 : .82), .06, .06, 'triangle'); }, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); return on; } };
  })();

  function start(ctx) {
    const T3 = ctx.Table3D, TH = window.THREE, B3 = T3.breakthrough, L = TXT[ctx.lang] || TXT.en, SND = window.Atlas3D && Atlas3D.breakthrough ? Atlas3D.breakthrough.SND : null;
    const N = 8, board = B3.board(N); T3.show('breakthrough', board); T3.play(true);
    const U = board.userData, Y = U.top;
    if (T3.fit) T3.fit({ w: U.W + .3, d: U.H + .5, y: Y + .2, pitch: 1.0 });
    const sq = s => (N - +s[1]) * N + 'abcdefgh'.indexOf(s[0]);
    const xz = i => U.pt(i % N, (i / N) | 0);
    const marks = new TH.Group(); board.add(marks);
    let E = null, pos = null, pcs = {}, step = 0, stopped = false, busy = false, played = false, sel = -1, timers = [];
    const later = (f, ms) => timers.push(setTimeout(() => { if (!stopped) f(); }, ms));
    const anim = (dur, f) => new Promise(res => { const t0 = performance.now(); (function s(n) { if (stopped) return res(); const k = Math.min(1, Math.max(0, (n - t0) / dur)); f(k); if (T3.kick) T3.kick(120); if (k < 1) requestAnimationFrame(s); else res(); })(t0); });
    function posOf(s) {
      if (s.start) return E.Pos.from(null);
      let b = ''; const W = new Set((s.w || []).map(sq)), Bk = new Set((s.b || []).map(sq));
      for (let i = 0; i < N * N; i++) b += W.has(i) ? 'w' : Bk.has(i) ? 'b' : '.';
      return E.Pos.from({ b, side: 1, n: 0 });
    }
    // the pawns: those already in place stay, new ones drop in, gone ones are removed
    function setBoard() {
      const old = pcs; pcs = {}; let n = 0;
      for (let i = 0; i < N * N; i++) {
        const c = pos.owner(i); if (!c) continue;
        const o = old[i]; if (o && o.userData.col === c) { delete old[i]; pcs[i] = o; o.position.y = Y; o.visible = true; continue; }
        const g = U.piece(c), sh = T3.contact(B3.R * .95, .5); sh.position.y = .002; g.add(sh); const [x, z] = xz(i); g.position.set(x, Y, z); if (c === 2) g.rotation.y = Math.PI; board.add(g); pcs[i] = g;
        g.visible = false; const d = 40 + (n++) * 20; later(() => { g.visible = true; anim(240, q => { g.position.y = Y + (1 - q) * (1 - q) * 1.2; }).then(() => { g.position.y = Y; }); }, d);
      }
      Object.values(old).forEach(g => board.remove(g));
      return n;
    }
    async function travel(m) {
      const f = E.mFrom(m), to = E.mTo(m), g = pcs[f], v = pcs[to]; delete pcs[f]; pcs[to] = g;
      const [x0, z0] = xz(f), [x1, z1] = xz(to);
      if (v) later(() => { if (SND) SND.take(); const vx = v.position.x, vz = v.position.z; anim(420, k => { v.position.x = vx + (x1 - x0) * k * 1.4; v.position.z = vz + (z1 - z0) * k * 1.4; v.position.y = Y + Math.sin(k * Math.PI * .8) * .8; v.rotation.z = k * 2; v.scale.setScalar(1 - k * .85); }).then(() => board.remove(v)); }, 140);
      await anim(300, q => { const e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; g.position.x = x0 + (x1 - x0) * e; g.position.z = z0 + (z1 - z0) * e; g.position.y = Y + Math.sin(e * Math.PI) * .3; });
      g.position.y = Y; if (SND) SND.put();
    }
    /* ---------- marks ---------- */
    const bm = (c, o) => new TH.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false });
    function clearMarks() { while (marks.children.length) { const m = marks.children[0]; marks.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); } }
    function ring(i, c, r = .42) { const g = new TH.TorusGeometry(r, .03, 8, 44); g.rotateX(Math.PI / 2); const m = new TH.Mesh(g, bm(c, .95)); const [x, z] = xz(i); m.position.set(x, Y + .03, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function dot(i, c) { const g = new TH.CircleGeometry(.16, 28); g.rotateX(-Math.PI / 2); const m = new TH.Mesh(g, bm(c, .8)); const [x, z] = xz(i); m.position.set(x, Y + .03, z); m.userData.pulse = true; m.renderOrder = 3; marks.add(m); }
    function tile(i, c) { const g = new TH.PlaneGeometry(.92, .92); g.rotateX(-Math.PI / 2); const m = new TH.Mesh(g, bm(c, .45)); const [x, z] = xz(i); m.position.set(x, Y + .006, z); m.userData.pulse = true; m.renderOrder = 2; marks.add(m); }
    let pulseOn = false;
    function pulse() { if (stopped) return; const k = .5 + .5 * Math.sin(performance.now() / 260); let any = false; marks.children.forEach(m => { if (m.userData.pulse) { any = true; m.material.opacity = (m.geometry.type === 'PlaneGeometry' ? .2 : .45) + k * (m.geometry.type === 'PlaneGeometry' ? .3 : .5); } }); if (any && T3.kick) T3.kick(60); pulseOn = any && !stopped; if (pulseOn) requestAnimationFrame(pulse); }
    { const add0 = marks.add.bind(marks); marks.add = (...a) => { const r = add0(...a); if (!pulseOn && !stopped) { pulseOn = true; requestAnimationFrame(pulse); } if (T3.kick) T3.kick(150); return r; }; }
    const only = () => { const s = STEPS[step]; return s.only ? s.only.map(sq) : null; };
    const myMoves = () => pos.movesOf(1);
    function okMove(m) {
      const s = STEPS[step], f = E.mFrom(m), to = E.mTo(m), straight = to % N === f % N;
      if (s.act === 'fwd') return straight;
      if (s.act === 'diag') return !straight && !pos.owner(to);
      if (s.act === 'cap') return to === sq(s.tgt);
      if (s.act === 'win') return ((to / N) | 0) === 0;
      return false;
    }
    function showTask() {
      clearMarks(); const s = STEPS[step]; if (played) return;
      if (s.act === 'goal') { for (let c = 0; c < N; c++) tile(c, 0xffd34d); return; }
      if (s.act === 'win') for (let c = 0; c < N; c++) tile(c, 0xffd34d);
      if (s.tgt) ring(sq(s.tgt), 0xff7a5a, .36);
      if (!s.act) return;
      if (sel >= 0) { ring(sel, 0xffd34d); myMoves().filter(m => E.mFrom(m) === sel).forEach(m => dot(E.mTo(m), okMove(m) ? 0x3fe0c4 : 0xffe08a)); return; }
      const O = only(); new Set(myMoves().filter(okMove).map(E.mFrom)).forEach(f => { if (!O || O.includes(f)) ring(f, 0x3fe0c4); });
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
    // a solved task: the guide says why, then the next step comes by itself (the common .rgd timer on the button)
    function autoNext() { const s0 = step, n = ((L.s[step] && L.s[step].done) || '').replace(/<[^>]+>/g, '').length; const ms = Math.min(4800, 1600 + n * 45); if (window.AtlasRgdTimer) AtlasRgdTimer(el.querySelector('[data-a="next"]'), ms, () => step === s0); later(() => { if (step === s0 && !STEPS[step].last) go(step + 1); }, ms); }
    function solved() { played = true; busy = false; sel = -1; clearMarks(); SFX.chime(); tip(''); if (L.s[step].done) say(L.s[step].done); buttons(); autoNext(); }
    function go(n) {
      step = Math.max(0, Math.min(STEPS.length - 1, n)); played = false; busy = false; sel = -1;
      timers.forEach(clearTimeout); timers = []; clearMarks(); tip('');
      pos = posOf(STEPS[step]);
      const cnt = setBoard(); later(showTask, 300 + cnt * 20);
      say(L.s[step].say); buttons();
    }
    function cellOf(ev) { const p = T3.pick(ev, Y); if (!p) return -1; const c = Math.floor(p.x + N / 2), r = Math.floor(p.z + N / 2); return c < 0 || c >= N || r < 0 || r >= N ? -1 : r * N + c; }
    async function onClick(ev) {
      if (stopped || busy || played || !pos) return; const s = STEPS[step]; if (!s.act) return;
      if (T3.wasDrag && T3.wasDrag()) return;
      const i = cellOf(ev); if (i < 0) return;
      if (s.act === 'goal') { if (((i / N) | 0) === 0) solved(); else tip(L.nope); return; }
      const ms = myMoves();
      if (sel >= 0) { const m = ms.find(x => E.mFrom(x) === sel && E.mTo(x) === i); if (m != null) { if (!okMove(m)) { tip(L.want); sel = -1; showTask(); return; } busy = true; sel = -1; clearMarks(); await travel(m); if (stopped) return; pos.play(m); solved(); return; } }
      const O = only();
      if (pos.owner(i) === 1 && (!O || O.includes(i)) && ms.some(m => E.mFrom(m) === i)) { sel = sel === i ? -1 : i; if (SND) SND.lift(); showTask(); return; }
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
    const load = window.BreakthroughEngine ? Promise.resolve(window.BreakthroughEngine) : new Promise((res, rej) => { const s = document.createElement('script'); s.src = '../board/breakthrough/engine.js?v=2'; s.onload = () => res(window.BreakthroughEngine); s.onerror = rej; document.head.appendChild(s); });
    load.then(e => { if (stopped) return; E = e; E.setRule('s8'); later(() => go(0), 200); });
    try { localStorage.setItem('aicoding-breakthrough-rules-seen', '1'); } catch (e) {}
    const dbg = { step: () => step, go: n => go(n), pos: () => pos, at: i => { const [x, z] = xz(i); return T3.project(x, z, Y); }, sq, okMoves: () => myMoves().filter(okMove).map(m => [E.mFrom(m), E.mTo(m)]), played: () => played, steps: STEPS.length };
    window.__btRules = dbg;
    return { stop() { stopped = true; if (window.__btRules === dbg) delete window.__btRules; clearInterval(typeT); timers.forEach(clearTimeout); ctx.el.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey, true); clearMarks(); Object.values(pcs).forEach(g => board.remove(g)); el.remove(); }, panel: el, _debug: dbg };
  }

  window.AtlasRules = window.AtlasRules || {};
  window.AtlasRules.breakthrough = { start };
})();
