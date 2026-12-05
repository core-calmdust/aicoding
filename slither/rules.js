/* すうじループ — the rule course (ひとふでライン's course view, its own pages): what it is, drawing lines, numbers count lines, one
   loop, × marks, the classic shapes, inside & out, what if, and the finish. Every page's board is the real board (board.js, mini),
   checked by the engine (each little puzzle has exactly one answer); each one is first shown by an example (a ghost fingertip
   tapping the answer's lines in order around the loop), then handed over. Words in 14 languages below. */
(function () {
'use strict';
const A = window.SlitherApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'すうじループとは', origin: '1989年・日本（パズル雑誌）', players: '1人', time: '1問 1〜15分',
    hist: '点と数字だけの盤に1本の輪を描くこのパズルは、1989年に日本のパズル雑誌で生まれました。英語圏では Loop the Loop や Fences などとも呼ばれます。',
    win: '点と点を結んで、枝分かれも交差もない<b>1つの輪</b>をつくります。数字はそのマスのまわりの線の数。全部の数字が合えばクリア。',
    cult: '数独と並ぶ日本生まれのペンシルパズルとして世界中で親しまれ、ゲーム機の専用ソフトも作られました。大きな盤を解くのは数学的にも難しい問題（NP完全）です。',
    dt: '線を引く', db: '点と点のあいだを<b>クリック</b>すると線、もう一度で×。点から点へ<b>なぞる</b>と続けて引けます。', dk: '数字3のまわりに3本ずつ線を引いて、輪をつくろう', dok: '輪ができました！',
    nt: '数字は線の数', nb: '数字は、そのマスの<b>4辺のうち何本が線か</b>。0のまわりには線がなく、3は3辺が線です。', nk: '数字に合わせて輪をつくろう', nok: 'ぴったり！',
    lt: '輪は1つだけ', lb: '点には線が<b>0本か2本</b>。枝分かれ・交差・行き止まりはなし。全体で<b>1つの輪</b>になります。', lk: '1つの輪をつくろう', lok: 'きれいな1つの輪！',
    xt: '×で印をつける', xb: '線が通らないと分かった辺には<b>×</b>をつけておくと、考えが整理できます（右クリック・タップ2回・×モード）。', xk: '0のまわりに×をつけてから解こう', xok: 'お見事！',
    pt: '定番の形', pb: '<b>3が2つ並ぶ</b>と、間の辺と両外の辺は必ず線。角の3は角の2辺が線。こうした形を覚えると速くなります。', pk: '3が並ぶ形を使って解こう', pok: '形を使いこなしました！',
    ct: '内と外', cb: '輪の<b>内側と外側</b>を考えます。線をはさむマスは内と外、×をはさむマスは同じ側。盤の外は外側です。', ck: '内と外を考えて解こう', cok: '内と外が見えました！',
    tt: 'もしもの一手', tb: '決め手がないときは、ある辺を線と<b>仮定</b>して進めます。<b>矛盾</b>が出たら、その辺は×です。', tk: '仮定して矛盾を探そう', tok: '名推理！',
    ng: '赤い所で線の数が合っていません。戻して直そう', finB: 'ルールはここまで。まずはステージ1から、数字をたよりに輪をつくってみましょう。' },
  en: { intro: 'What is Number Loop?', origin: '1989 · Japan (puzzle magazine)', players: '1 player', time: '1–15 min a puzzle',
    hist: 'This puzzle — one loop drawn on a board of dots and numbers — was born in a Japanese puzzle magazine in 1989. In English it is also known as Loop the Loop or Fences.',
    win: 'Join dots into <b>one loop</b> with no branches or crossings. A number tells how many of its cell’s sides are lines. Match every number to win.',
    cult: 'Loved around the world as a Japanese pencil puzzle alongside sudoku, it even got its own video games. Solving large boards is a hard problem in mathematics (NP-complete).',
    dt: 'Draw lines', db: '<b>Click</b> between two dots for a line, again for ×. <b>Slide</b> from dot to dot to draw several.', dk: 'Draw three lines around each 3 to make a loop', dok: 'You made a loop!',
    nt: 'Numbers count lines', nb: 'A number tells <b>how many of the cell’s four sides</b> are lines. A 0 has none; a 3 has three.', nk: 'Make a loop that fits the numbers', nok: 'A perfect fit!',
    lt: 'Just one loop', lb: 'Every dot has <b>0 or 2 lines</b>: no branches, crossings or dead ends. Together they make <b>one loop</b>.', lk: 'Make a single loop', lok: 'One clean loop!',
    xt: 'Mark with ×', xb: 'Put an <b>×</b> on sides that can’t be lines to keep your thinking tidy (right-click, tap twice, or × mode).', xk: 'Mark × around the 0, then solve', xok: 'Well done!',
    pt: 'Classic shapes', pb: '<b>Two 3s side by side</b>: the side between them and both outer sides are lines. A 3 in a corner uses the corner’s two sides.', pk: 'Use the two 3s to solve', pok: 'Shapes mastered!',
    ct: 'Inside & out', cb: 'Think of the loop’s <b>inside and outside</b>. Cells across a line are on opposite sides; across a × on the same side. Off the board is outside.', ck: 'Solve with inside and outside', cok: 'You can see inside and out!',
    tt: 'What if', tb: 'When nothing is forced, <b>suppose</b> a side is a line and go on. If you hit a <b>contradiction</b>, that side is ×.', tk: 'Suppose and find the contradiction', tok: 'Brilliant deduction!',
    ng: 'The red marks don’t fit. Undo and fix them', finB: 'That’s all the rules. Start with stage 1 and let the numbers guide your loop.' },
  zh: { intro: '什么是数字环', origin: '1989年 · 日本（谜题杂志）', players: '1人', time: '每题1〜15分钟',
    hist: '在点和数字组成的盘上画出一个环的这种谜题，1989年诞生于日本的谜题杂志。英语中也被称为 Loop the Loop 或 Fences。',
    win: '把点连成没有分叉和交叉的<b>一个环</b>。数字表示该格四周有几条线。所有数字都对上就通关。',
    cult: '作为与数独齐名的日本铅笔谜题，在世界各地广受喜爱，还出过专用的游戏软件。解大盘面在数学上也是难题（NP完全）。',
    dt: '画线', db: '<b>点击</b>两点之间画线，再点一次是 ×。从点到点<b>滑动</b>可连续画线。', dk: '在每个3的四周画3条线，连成一个环', dok: '环完成了！',
    nt: '数字是线的条数', nb: '数字表示该格<b>四条边中有几条是线</b>。0的四周没有线，3有三条边是线。', nk: '按数字画出一个环', nok: '完全吻合！',
    lt: '只有一个环', lb: '每个点连<b>0条或2条线</b>：不能分叉、交叉或断头。整体构成<b>一个环</b>。', lk: '画出一个环', lok: '漂亮的一个环！',
    xt: '用 × 做记号', xb: '确定不是线的边打上 <b>×</b>，思路更清楚（右键、点两下或 × 模式）。', xk: '先在0的四周打 ×，再解题', xok: '漂亮！',
    pt: '常见的形', pb: '<b>两个3并排</b>时，中间的边和两侧外边一定是线。角上的3，角的两条边是线。', pk: '利用并排的3来解', pok: '掌握了形状！',
    ct: '内与外', cb: '想一想环的<b>内侧与外侧</b>。隔着线的两格一内一外，隔着 × 的两格同侧。盘外是外侧。', ck: '用内与外来解', cok: '看清了内与外！',
    tt: '假如这一步', tb: '没有决定性线索时，先<b>假设</b>某条边是线并推下去。出现<b>矛盾</b>，这条边就是 ×。', tk: '假设并找出矛盾', tok: '精彩的推理！',
    ng: '红色处线数不对。撤销后改正吧', finB: '规则就是这些。从第1关开始，跟着数字画出环吧。' },
  'zh-TW': { intro: '什麼是數字環', origin: '1989年 · 日本（謎題雜誌）', players: '1人', time: '每題1〜15分鐘',
    hist: '在點和數字組成的盤上畫出一個環的這種謎題，1989年誕生於日本的謎題雜誌。英語中也被稱為 Loop the Loop 或 Fences。',
    win: '把點連成沒有分叉和交叉的<b>一個環</b>。數字表示該格四周有幾條線。所有數字都對上就通關。',
    cult: '作為與數獨齊名的日本鉛筆謎題，在世界各地廣受喜愛，還出過專用的遊戲軟體。解大盤面在數學上也是難題（NP完全）。',
    dt: '畫線', db: '<b>點擊</b>兩點之間畫線，再點一次是 ×。從點到點<b>滑動</b>可連續畫線。', dk: '在每個3的四周畫3條線，連成一個環', dok: '環完成了！',
    nt: '數字是線的條數', nb: '數字表示該格<b>四條邊中有幾條是線</b>。0的四周沒有線，3有三條邊是線。', nk: '按數字畫出一個環', nok: '完全吻合！',
    lt: '只有一個環', lb: '每個點連<b>0條或2條線</b>：不能分叉、交叉或斷頭。整體構成<b>一個環</b>。', lk: '畫出一個環', lok: '漂亮的一個環！',
    xt: '用 × 做記號', xb: '確定不是線的邊打上 <b>×</b>，思路更清楚（右鍵、點兩下或 × 模式）。', xk: '先在0的四周打 ×，再解題', xok: '漂亮！',
    pt: '常見的形', pb: '<b>兩個3並排</b>時，中間的邊和兩側外邊一定是線。角上的3，角的兩條邊是線。', pk: '利用並排的3來解', pok: '掌握了形狀！',
    ct: '內與外', cb: '想一想環的<b>內側與外側</b>。隔著線的兩格一內一外，隔著 × 的兩格同側。盤外是外側。', ck: '用內與外來解', cok: '看清了內與外！',
    tt: '假如這一步', tb: '沒有決定性線索時，先<b>假設</b>某條邊是線並推下去。出現<b>矛盾</b>，這條邊就是 ×。', tk: '假設並找出矛盾', tok: '精彩的推理！',
    ng: '紅色處線數不對。復原後改正吧', finB: '規則就是這些。從第1關開始，跟著數字畫出環吧。' },
  ko: { intro: '숫자 루프란', origin: '1989년 · 일본 (퍼즐 잡지)', players: '1명', time: '한 문제 1〜15분',
    hist: '점과 숫자뿐인 판에 고리 하나를 그리는 이 퍼즐은 1989년 일본의 퍼즐 잡지에서 태어났어요. 영어권에서는 Loop the Loop, Fences 등으로도 불려요.',
    win: '점과 점을 이어 갈라지지도 교차하지도 않는 <b>고리 하나</b>를 만들어요. 숫자는 그 칸 둘레의 선 수. 모든 숫자가 맞으면 클리어.',
    cult: '스도쿠와 나란히 일본에서 태어난 펜슬 퍼즐로 세계에서 사랑받고, 게임기 전용 소프트도 나왔어요. 큰 판을 푸는 것은 수학적으로도 어려운 문제(NP 완전)예요.',
    dt: '선 긋기', db: '두 점 사이를 <b>클릭</b>하면 선, 한 번 더 하면 ×. 점에서 점으로 <b>밀면</b> 이어서 그려요.', dk: '3 둘레에 선 3개씩 그어 고리를 만들어요', dok: '고리 완성!',
    nt: '숫자는 선의 수', nb: '숫자는 그 칸의 <b>네 변 중 몇 개가 선인지</b>. 0 둘레엔 선이 없고, 3은 세 변이 선이에요.', nk: '숫자에 맞게 고리를 만들어요', nok: '딱 맞아요!',
    lt: '고리는 하나', lb: '점에는 선이 <b>0개나 2개</b>. 갈라짐·교차·막다른 길 없이 전체가 <b>고리 하나</b>가 돼요.', lk: '고리 하나를 만들어요', lok: '깔끔한 고리!',
    xt: '×로 표시', xb: '선이 아닌 변에는 <b>×</b>를 해 두면 생각이 정리돼요 (오른쪽 클릭·두 번 탭·× 모드).', xk: '0 둘레에 ×를 하고 풀어요', xok: '훌륭해요!',
    pt: '자주 나오는 모양', pb: '<b>3이 나란히 두 개</b>면 사이 변과 양쪽 바깥 변은 반드시 선. 모서리의 3은 모서리 두 변이 선.', pk: '나란한 3을 이용해 풀어요', pok: '모양을 익혔어요!',
    ct: '안과 밖', cb: '고리의 <b>안쪽과 바깥쪽</b>을 생각해요. 선을 사이에 둔 칸은 안과 밖, ×를 사이에 둔 칸은 같은 쪽. 판 밖은 바깥쪽.', ck: '안과 밖으로 풀어요', cok: '안과 밖이 보여요!',
    tt: '만약의 한 수', tb: '결정적인 단서가 없으면 어떤 변을 선이라고 <b>가정</b>하고 진행해요. <b>모순</b>이 생기면 그 변은 ×.', tk: '가정하고 모순을 찾아요', tok: '명추리!',
    ng: '빨간 곳의 선 수가 맞지 않아요. 되돌려 고쳐요', finB: '규칙은 여기까지예요. 스테이지 1부터 숫자를 따라 고리를 만들어 보세요.' },
  es: { intro: '¿Qué es Lazo de números?', origin: '1989 · Japón (revista de puzles)', players: '1 jugador', time: '1–15 min por puzle',
    hist: 'Este puzle —un lazo dibujado en un tablero de puntos y números— nació en una revista japonesa de puzles en 1989. En inglés también se llama Loop the Loop o Fences.',
    win: 'Une puntos en <b>un solo lazo</b>, sin ramas ni cruces. Un número indica cuántos lados de su casilla son líneas. Cuadra todos para ganar.',
    cult: 'Querido en todo el mundo como puzle de lápiz japonés junto al sudoku, tuvo incluso videojuegos propios. Resolver tableros grandes es un problema difícil en matemáticas (NP-completo).',
    dt: 'Trazar líneas', db: '<b>Haz clic</b> entre dos puntos para una línea; otra vez para ×. <b>Desliza</b> de punto a punto para trazar varias.', dk: 'Traza tres líneas alrededor de cada 3 y cierra el lazo', dok: '¡Lazo hecho!',
    nt: 'Los números cuentan líneas', nb: 'Un número dice <b>cuántos de sus cuatro lados</b> son líneas. El 0 no tiene ninguna; el 3, tres.', nk: 'Haz un lazo que cuadre con los números', nok: '¡Encaja perfecto!',
    lt: 'Un solo lazo', lb: 'Cada punto tiene <b>0 o 2 líneas</b>: sin ramas, cruces ni callejones. Todo forma <b>un lazo</b>.', lk: 'Haz un único lazo', lok: '¡Un lazo limpio!',
    xt: 'Marcar con ×', xb: 'Pon una <b>×</b> en los lados que no pueden ser línea para ordenar tus ideas (clic derecho, dos toques o modo ×).', xk: 'Marca × alrededor del 0 y resuelve', xok: '¡Bien hecho!',
    pt: 'Formas clásicas', pb: '<b>Dos 3 juntos</b>: el lado entre ellos y los dos exteriores son líneas. Un 3 en una esquina usa los dos lados de la esquina.', pk: 'Usa los dos 3 para resolver', pok: '¡Formas dominadas!',
    ct: 'Dentro y fuera', cb: 'Piensa en el <b>dentro y el fuera</b> del lazo. Casillas a ambos lados de una línea: lados opuestos; de una ×: el mismo. Fuera del tablero es fuera.', ck: 'Resuelve con dentro y fuera', cok: '¡Ves dentro y fuera!',
    tt: '¿Y si…?', tb: 'Si nada es seguro, <b>supón</b> que un lado es línea y sigue. Si llegas a una <b>contradicción</b>, ese lado es ×.', tk: 'Supón y halla la contradicción', tok: '¡Gran deducción!',
    ng: 'Las marcas rojas no cuadran. Deshaz y corrige', finB: 'Esas son todas las reglas. Empieza por la fase 1 y deja que los números guíen tu lazo.' },
  fr: { intro: 'La Boucle de chiffres, c’est quoi ?', origin: '1989 · Japon (magazine de jeux)', players: '1 joueur', time: '1 à 15 min par grille',
    hist: 'Ce casse-tête — une boucle tracée sur une grille de points et de chiffres — est né dans un magazine japonais de jeux en 1989. En anglais, on l’appelle aussi Loop the Loop ou Fences.',
    win: 'Reliez les points en <b>une seule boucle</b>, sans branche ni croisement. Un chiffre indique combien de côtés de sa case sont tracés. Respectez-les tous pour gagner.',
    cult: 'Aimé dans le monde entier comme casse-tête au crayon japonais, à côté du sudoku, il a même eu ses jeux vidéo. Résoudre de grandes grilles est un problème mathématique difficile (NP-complet).',
    dt: 'Tracer', db: '<b>Cliquez</b> entre deux points pour un trait, encore pour ×. <b>Glissez</b> de point en point pour en tracer plusieurs.', dk: 'Tracez trois traits autour de chaque 3 pour fermer la boucle', dok: 'Boucle fermée !',
    nt: 'Les chiffres comptent', nb: 'Un chiffre dit <b>combien des quatre côtés</b> de sa case sont tracés. Un 0 n’en a aucun ; un 3, trois.', nk: 'Faites une boucle qui respecte les chiffres', nok: 'Parfait !',
    lt: 'Une seule boucle', lb: 'Chaque point a <b>0 ou 2 traits</b> : ni branche, ni croisement, ni impasse. L’ensemble forme <b>une boucle</b>.', lk: 'Faites une seule boucle', lok: 'Une boucle nette !',
    xt: 'Marquer d’un ×', xb: 'Posez un <b>×</b> sur les côtés impossibles pour y voir clair (clic droit, deux touchers ou mode ×).', xk: 'Posez des × autour du 0, puis résolvez', xok: 'Bravo !',
    pt: 'Formes classiques', pb: '<b>Deux 3 côte à côte</b> : le côté entre eux et les deux côtés extérieurs sont tracés. Un 3 en coin utilise les deux côtés du coin.', pk: 'Servez-vous des deux 3', pok: 'Formes maîtrisées !',
    ct: 'Dedans et dehors', cb: 'Pensez au <b>dedans et au dehors</b> de la boucle. De part et d’autre d’un trait : côtés opposés ; d’un × : même côté. Hors de la grille, c’est dehors.', ck: 'Résolvez avec dedans et dehors', cok: 'Vous voyez dedans et dehors !',
    tt: 'Et si…', tb: 'Si rien n’est forcé, <b>supposez</b> qu’un côté est tracé et continuez. En cas de <b>contradiction</b>, ce côté est ×.', tk: 'Supposez et trouvez la contradiction', tok: 'Belle déduction !',
    ng: 'Les marques rouges ne collent pas. Annulez et corrigez', finB: 'Ce sont toutes les règles. Commencez par le niveau 1 et laissez les chiffres guider votre boucle.' },
  pt: { intro: 'O que é Laço de números?', origin: '1989 · Japão (revista de quebra-cabeças)', players: '1 jogador', time: '1–15 min por desafio',
    hist: 'Este quebra-cabeça — um laço traçado num tabuleiro de pontos e números — nasceu numa revista japonesa em 1989. Em inglês também se chama Loop the Loop ou Fences.',
    win: 'Ligue pontos em <b>um só laço</b>, sem ramos nem cruzamentos. Um número diz quantos lados da sua casa são linhas. Acerte todos para vencer.',
    cult: 'Querido no mundo todo como quebra-cabeça de lápis japonês ao lado do sudoku, ganhou até videogames próprios. Resolver tabuleiros grandes é um problema matemático difícil (NP-completo).',
    dt: 'Traçar linhas', db: '<b>Clique</b> entre dois pontos para uma linha; de novo para ×. <b>Deslize</b> de ponto a ponto para traçar várias.', dk: 'Trace três linhas em volta de cada 3 e feche o laço', dok: 'Laço feito!',
    nt: 'Números contam linhas', nb: 'Um número diz <b>quantos dos quatro lados</b> da casa são linhas. O 0 não tem nenhuma; o 3, três.', nk: 'Faça um laço que bata com os números', nok: 'Encaixe perfeito!',
    lt: 'Um laço só', lb: 'Cada ponto tem <b>0 ou 2 linhas</b>: sem ramos, cruzamentos ou becos. Tudo forma <b>um laço</b>.', lk: 'Faça um único laço', lok: 'Um laço limpo!',
    xt: 'Marcar com ×', xb: 'Ponha um <b>×</b> nos lados que não podem ser linha para organizar o raciocínio (clique direito, dois toques ou modo ×).', xk: 'Marque × em volta do 0 e resolva', xok: 'Muito bem!',
    pt: 'Formas clássicas', pb: '<b>Dois 3 lado a lado</b>: o lado entre eles e os dois externos são linhas. Um 3 no canto usa os dois lados do canto.', pk: 'Use os dois 3 para resolver', pok: 'Formas dominadas!',
    ct: 'Dentro e fora', cb: 'Pense no <b>dentro e fora</b> do laço. Casas dos dois lados de uma linha: lados opostos; de um ×: o mesmo. Fora do tabuleiro é fora.', ck: 'Resolva com dentro e fora', cok: 'Você vê dentro e fora!',
    tt: 'E se…', tb: 'Se nada é certo, <b>suponha</b> que um lado é linha e siga. Se surgir uma <b>contradição</b>, esse lado é ×.', tk: 'Suponha e ache a contradição', tok: 'Grande dedução!',
    ng: 'As marcas vermelhas não batem. Desfaça e corrija', finB: 'Essas são todas as regras. Comece pela fase 1 e deixe os números guiarem seu laço.' },
  de: { intro: 'Was ist die Zahlenschleife?', origin: '1989 · Japan (Rätselmagazin)', players: '1 Person', time: '1–15 Min. pro Rätsel',
    hist: 'Dieses Rätsel – eine Schleife auf einem Brett aus Punkten und Zahlen – entstand 1989 in einem japanischen Rätselmagazin. Auf Englisch heißt es auch Loop the Loop oder Fences.',
    win: 'Verbinde Punkte zu <b>einer Schleife</b> ohne Abzweige und Kreuzungen. Eine Zahl sagt, wie viele Seiten ihres Feldes Linien sind. Passen alle, hast du gewonnen.',
    cult: 'Als japanisches Stifträtsel neben Sudoku weltweit beliebt, gab es sogar eigene Videospiele. Große Bretter zu lösen ist mathematisch schwer (NP-vollständig).',
    dt: 'Linien ziehen', db: '<b>Klicke</b> zwischen zwei Punkte für eine Linie, noch einmal für ×. <b>Wische</b> von Punkt zu Punkt für mehrere.', dk: 'Zieh um jede 3 drei Linien und schließ die Schleife', dok: 'Schleife fertig!',
    nt: 'Zahlen zählen Linien', nb: 'Eine Zahl sagt, <b>wie viele der vier Seiten</b> ihres Feldes Linien sind. Eine 0 hat keine, eine 3 drei.', nk: 'Bilde eine Schleife, die zu den Zahlen passt', nok: 'Passt genau!',
    lt: 'Nur eine Schleife', lb: 'Jeder Punkt hat <b>0 oder 2 Linien</b>: keine Abzweige, Kreuzungen, Sackgassen. Alles zusammen ist <b>eine Schleife</b>.', lk: 'Bilde eine einzige Schleife', lok: 'Eine saubere Schleife!',
    xt: 'Mit × markieren', xb: 'Setze ein <b>×</b> auf Seiten, die keine Linie sein können – so bleibt es übersichtlich (Rechtsklick, zweimal tippen oder ×-Modus).', xk: 'Setz × um die 0 und löse dann', xok: 'Sehr gut!',
    pt: 'Klassische Formen', pb: '<b>Zwei 3 nebeneinander</b>: die Seite dazwischen und beide Außenseiten sind Linien. Eine 3 in der Ecke nutzt die beiden Eckseiten.', pk: 'Nutze die beiden 3', pok: 'Formen gemeistert!',
    ct: 'Innen & außen', cb: 'Denk an <b>innen und außen</b> der Schleife. Über eine Linie: verschiedene Seiten; über ein ×: dieselbe. Außerhalb des Bretts ist außen.', ck: 'Löse mit innen und außen', cok: 'Du siehst innen und außen!',
    tt: 'Was wäre wenn', tb: 'Wenn nichts zwingend ist, <b>nimm an</b>, eine Seite sei Linie, und mach weiter. Kommt ein <b>Widerspruch</b>, ist sie ×.', tk: 'Annehmen und Widerspruch finden', tok: 'Glänzend gefolgert!',
    ng: 'Die roten Stellen passen nicht. Zurück und korrigieren', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und lass dich von den Zahlen leiten.' },
  ru: { intro: 'Что такое «Числовая петля»', origin: '1989 · Япония (журнал головоломок)', players: '1 игрок', time: '1–15 мин на задачу',
    hist: 'Эта головоломка — одна петля на поле из точек и чисел — появилась в японском журнале головоломок в 1989 году. По-английски её также называют Loop the Loop или Fences.',
    win: 'Соедините точки в <b>одну петлю</b> без развилок и пересечений. Число — сколько сторон его клетки заняты линией. Совпадут все — победа.',
    cult: 'Её любят по всему миру как японскую головоломку с карандашом наравне с судоку; выходили даже видеоигры. Решать большие поля — трудная математическая задача (NP-полная).',
    dt: 'Проводим линии', db: '<b>Щёлкните</b> между точками — линия, ещё раз — ×. <b>Ведите</b> от точки к точке, чтобы провести несколько.', dk: 'Проведите по три линии вокруг каждой 3 и замкните петлю', dok: 'Петля готова!',
    nt: 'Числа считают линии', nb: 'Число показывает, <b>сколько из четырёх сторон</b> клетки — линии. У 0 их нет, у 3 — три.', nk: 'Постройте петлю по числам', nok: 'Точно!',
    lt: 'Петля одна', lb: 'У каждой точки <b>0 или 2 линии</b>: без развилок, пересечений и тупиков. Всё вместе — <b>одна петля</b>.', lk: 'Постройте одну петлю', lok: 'Чистая петля!',
    xt: 'Отметки ×', xb: 'Ставьте <b>×</b> на стороны, где линии быть не может, — так легче думать (правая кнопка, два касания или режим ×).', xk: 'Отметьте × вокруг 0 и решите', xok: 'Отлично!',
    pt: 'Типичные фигуры', pb: '<b>Две 3 рядом</b>: сторона между ними и обе внешние — линии. 3 в углу использует обе угловые стороны.', pk: 'Используйте две 3', pok: 'Фигуры освоены!',
    ct: 'Внутри и снаружи', cb: 'Думайте о <b>внутренней и внешней</b> стороне петли. Через линию — разные стороны, через × — одна. За полем — снаружи.', ck: 'Решите через «внутри и снаружи»', cok: 'Вы видите внутри и снаружи!',
    tt: 'А что если', tb: 'Если ничего не следует, <b>предположите</b>, что сторона — линия, и продолжайте. Получили <b>противоречие</b> — сторона ×.', tk: 'Предположите и найдите противоречие', tok: 'Блестящий вывод!',
    ng: 'Красные места не сходятся. Отмените и исправьте', finB: 'Это все правила. Начните с этапа 1 — пусть числа ведут вашу петлю.' },
  tr: { intro: 'Sayı Döngüsü nedir?', origin: '1989 · Japonya (bulmaca dergisi)', players: '1 kişi', time: 'Bulmaca başına 1–15 dk',
    hist: 'Nokta ve sayılardan oluşan tahtaya tek bir döngü çizilen bu bulmaca 1989’da bir Japon bulmaca dergisinde doğdu. İngilizcede Loop the Loop ya da Fences diye de bilinir.',
    win: 'Noktaları dal ve kesişme olmadan <b>tek bir döngü</b>de birleştir. Sayı, hücresinin kaç kenarının çizgi olduğunu söyler. Hepsi tutunca kazanırsın.',
    cult: 'Sudoku ile birlikte Japon kalem bulmacası olarak dünyada sevilir; kendi video oyunları bile çıktı. Büyük tahtaları çözmek matematikte zor bir problemdir (NP-tam).',
    dt: 'Çizgi çek', db: 'Çizgi için iki nokta arasına <b>tıkla</b>, tekrar tıklarsan ×. Noktadan noktaya <b>kaydırarak</b> art arda çiz.', dk: 'Her 3’ün çevresine üç çizgi çek, döngüyü kapat', dok: 'Döngü tamam!',
    nt: 'Sayılar çizgi sayar', nb: 'Sayı, hücrenin <b>dört kenarından kaçının</b> çizgi olduğunu söyler. 0’da hiç yok, 3’te üç tane.', nk: 'Sayılara uyan bir döngü yap', nok: 'Tam isabet!',
    lt: 'Tek bir döngü', lb: 'Her noktada <b>0 ya da 2 çizgi</b>: dal, kesişme, çıkmaz yok. Hepsi <b>tek bir döngü</b> olur.', lk: 'Tek bir döngü yap', lok: 'Tertemiz bir döngü!',
    xt: '× ile işaretle', xb: 'Çizgi olamayacak kenarlara <b>×</b> koy, kafan karışmasın (sağ tık, iki dokunuş ya da × modu).', xk: '0’ın çevresine × koy, sonra çöz', xok: 'Harika!',
    pt: 'Klasik şekiller', pb: '<b>Yan yana iki 3</b>: aradaki kenar ve iki dış kenar çizgidir. Köşedeki 3 köşenin iki kenarını kullanır.', pk: 'İki 3’ü kullanarak çöz', pok: 'Şekillere hâkimsin!',
    ct: 'İç ve dış', cb: 'Döngünün <b>içini ve dışını</b> düşün. Çizginin iki yanı farklı taraf, ×’in iki yanı aynı taraf. Tahtanın dışı dıştır.', ck: 'İç ve dışla çöz', cok: 'İçi ve dışı görüyorsun!',
    tt: 'Ya şöyleyse', tb: 'Kesin bir şey yoksa bir kenarı çizgi <b>varsay</b> ve devam et. <b>Çelişki</b> çıkarsa o kenar ×’tir.', tk: 'Varsay ve çelişkiyi bul', tok: 'Parlak çıkarım!',
    ng: 'Kırmızı yerler uymuyor. Geri al ve düzelt', finB: 'Kuralların hepsi bu. 1. aşamadan başla, sayılar döngünü yönlendirsin.' },
  id: { intro: 'Apa itu Lingkar Angka?', origin: '1989 · Jepang (majalah teka-teki)', players: '1 orang', time: '1–15 menit per soal',
    hist: 'Teka-teki ini — satu lingkar di papan titik dan angka — lahir di majalah teka-teki Jepang pada 1989. Dalam bahasa Inggris juga disebut Loop the Loop atau Fences.',
    win: 'Hubungkan titik menjadi <b>satu lingkar</b> tanpa cabang atau persilangan. Angka menunjukkan berapa sisi selnya yang bergaris. Cocokkan semua untuk menang.',
    cult: 'Disukai di seluruh dunia sebagai teka-teki pensil Jepang bersama sudoku, bahkan punya gim video sendiri. Menyelesaikan papan besar adalah soal matematika yang sulit (NP-lengkap).',
    dt: 'Menarik garis', db: '<b>Klik</b> di antara dua titik untuk garis, sekali lagi untuk ×. <b>Geser</b> dari titik ke titik untuk beberapa garis.', dk: 'Tarik tiga garis di sekitar tiap 3 dan tutup lingkarnya', dok: 'Lingkar jadi!',
    nt: 'Angka menghitung garis', nb: 'Angka menunjukkan <b>berapa dari empat sisi</b> selnya yang bergaris. 0 tidak punya, 3 punya tiga.', nk: 'Buat lingkar yang cocok dengan angka', nok: 'Pas sekali!',
    lt: 'Hanya satu lingkar', lb: 'Setiap titik punya <b>0 atau 2 garis</b>: tanpa cabang, silang, atau buntu. Semuanya membentuk <b>satu lingkar</b>.', lk: 'Buat satu lingkar', lok: 'Lingkar yang rapi!',
    xt: 'Tandai dengan ×', xb: 'Beri <b>×</b> pada sisi yang tak mungkin bergaris agar pikiran tertata (klik kanan, ketuk dua kali, atau mode ×).', xk: 'Beri × di sekitar 0, lalu selesaikan', xok: 'Hebat!',
    pt: 'Bentuk klasik', pb: '<b>Dua 3 berdampingan</b>: sisi di antaranya dan dua sisi luarnya pasti garis. 3 di sudut memakai dua sisi sudutnya.', pk: 'Gunakan dua 3 itu', pok: 'Bentuk dikuasai!',
    ct: 'Dalam & luar', cb: 'Pikirkan <b>dalam dan luar</b> lingkar. Sel di kedua sisi garis berlawanan; di kedua sisi × sama. Di luar papan adalah luar.', ck: 'Selesaikan dengan dalam dan luar', cok: 'Kamu bisa melihat dalam dan luar!',
    tt: 'Bagaimana jika', tb: 'Jika tak ada yang pasti, <b>anggap</b> satu sisi bergaris lalu lanjut. Jika muncul <b>kontradiksi</b>, sisi itu ×.', tk: 'Anggap dan temukan kontradiksi', tok: 'Deduksi cemerlang!',
    ng: 'Tanda merah tidak cocok. Urungkan dan perbaiki', finB: 'Itulah semua aturannya. Mulai dari tahap 1 dan biarkan angka menuntun lingkarmu.' },
  hi: { intro: 'अंक घेरा क्या है', origin: '1989 · जापान (पहेली पत्रिका)', players: '1 खिलाड़ी', time: 'हर पहेली 1–15 मिनट',
    hist: 'बिंदुओं और अंकों के बोर्ड पर एक घेरा बनाने वाली यह पहेली 1989 में एक जापानी पहेली पत्रिका में जन्मी। अंग्रेज़ी में इसे Loop the Loop या Fences भी कहते हैं।',
    win: 'बिंदुओं को बिना शाखा या कटान के <b>एक घेरे</b> में जोड़ें। अंक बताता है कि उसके खाने की कितनी भुजाएँ रेखाएँ हैं। सब मिलें तो जीत।',
    cult: 'सुडोकू की तरह जापान में जन्मी यह पेंसिल पहेली दुनिया भर में पसंद की जाती है; इसके अपने वीडियो गेम भी बने। बड़े बोर्ड हल करना गणित में कठिन समस्या है (NP-पूर्ण)।',
    dt: 'रेखा खींचें', db: 'दो बिंदुओं के बीच <b>क्लिक</b> करें तो रेखा, दोबारा तो ×। बिंदु से बिंदु तक <b>सरकाएँ</b> तो लगातार रेखाएँ।', dk: 'हर 3 के चारों ओर तीन रेखाएँ खींचकर घेरा बंद करें', dok: 'घेरा बन गया!',
    nt: 'अंक रेखाएँ गिनते हैं', nb: 'अंक बताता है कि खाने की <b>चार भुजाओं में से कितनी</b> रेखाएँ हैं। 0 में कोई नहीं, 3 में तीन।', nk: 'अंकों के मुताबिक घेरा बनाएँ', nok: 'बिल्कुल सही!',
    lt: 'बस एक घेरा', lb: 'हर बिंदु पर <b>0 या 2 रेखाएँ</b>: न शाखा, न कटान, न बंद रास्ता। सब मिलकर <b>एक घेरा</b>।', lk: 'एक ही घेरा बनाएँ', lok: 'साफ़-सुथरा घेरा!',
    xt: '× से निशान', xb: 'जो भुजाएँ रेखा नहीं हो सकतीं, उन पर <b>×</b> लगाएँ (राइट-क्लिक, दो बार टैप या × मोड)।', xk: '0 के चारों ओर × लगाकर हल करें', xok: 'शाबाश!',
    pt: 'जाने-पहचाने आकार', pb: '<b>दो 3 अगल-बगल</b>: बीच की भुजा और दोनों बाहरी भुजाएँ रेखाएँ हैं। कोने का 3 कोने की दोनों भुजाएँ लेता है।', pk: 'दोनों 3 से हल करें', pok: 'आकार सध गए!',
    ct: 'अंदर और बाहर', cb: 'घेरे के <b>अंदर और बाहर</b> सोचें। रेखा के दोनों ओर उलटी तरफ़, × के दोनों ओर एक तरफ़। बोर्ड के बाहर «बाहर» है।', ck: 'अंदर-बाहर से हल करें', cok: 'अंदर-बाहर दिख गया!',
    tt: 'अगर ऐसा हो', tb: 'कुछ तय न हो तो किसी भुजा को रेखा <b>मानकर</b> आगे बढ़ें। <b>विरोधाभास</b> आए तो वह भुजा × है।', tk: 'मानें और विरोधाभास खोजें', tok: 'शानदार तर्क!',
    ng: 'लाल जगहें मेल नहीं खातीं। पीछे जाकर ठीक करें', finB: 'नियम बस इतने ही हैं। चरण 1 से शुरू करें और अंकों के सहारे घेरा बनाएँ।' },
  ar: { intro: 'ما «حلقة الأرقام»؟', origin: '1989 · اليابان (مجلة ألغاز)', players: 'لاعب واحد', time: '1–15 دقيقة للغز',
    hist: 'وُلد هذا اللغز — حلقة واحدة تُرسم على لوحة من النقاط والأرقام — في مجلة ألغاز يابانية عام 1989. ويُعرف بالإنجليزية أيضًا باسم Loop the Loop أو Fences.',
    win: 'صِل النقاط في <b>حلقة واحدة</b> بلا تفرّع أو تقاطع. الرقم يخبرك بعدد أضلاع خانته المرسومة. طابِق كل الأرقام لتفوز.',
    cult: 'يحبّه الناس حول العالم بوصفه لغز قلم يابانيًا إلى جانب السودوكو، وصدرت له ألعاب فيديو خاصة. حلّ اللوحات الكبيرة مسألة صعبة رياضيًا (NP-كاملة).',
    dt: 'ارسم الخطوط', db: '<b>انقر</b> بين نقطتين لرسم خط، ومرة أخرى لعلامة ×. <b>اسحب</b> من نقطة إلى نقطة لرسم عدة خطوط.', dk: 'ارسم ثلاثة خطوط حول كل 3 وأغلق الحلقة', dok: 'اكتملت الحلقة!',
    nt: 'الأرقام تعدّ الخطوط', nb: 'الرقم يخبرك <b>كم ضلعًا من الأربعة</b> مرسوم. الصفر بلا خطوط، والثلاثة بثلاثة.', nk: 'اصنع حلقة تطابق الأرقام', nok: 'مطابقة تامة!',
    lt: 'حلقة واحدة فقط', lb: 'لكل نقطة <b>خطان أو لا شيء</b>: لا تفرّع ولا تقاطع ولا طريق مسدود. والكل <b>حلقة واحدة</b>.', lk: 'اصنع حلقة واحدة', lok: 'حلقة نظيفة!',
    xt: 'علّم بـ ×', xb: 'ضع <b>×</b> على الأضلاع التي لا يمكن أن تكون خطًا لترتيب تفكيرك (زر أيمن أو لمستان أو وضع ×).', xk: 'ضع × حول الصفر ثم حُلّ', xok: 'أحسنت!',
    pt: 'أشكال مألوفة', pb: '<b>ثلاثتان متجاورتان</b>: الضلع بينهما والضلعان الخارجيان خطوط. والـ3 في الزاوية تأخذ ضلعي الزاوية.', pk: 'استعمل الثلاثتين للحل', pok: 'أتقنت الأشكال!',
    ct: 'الداخل والخارج', cb: 'فكّر في <b>داخل الحلقة وخارجها</b>. على جانبي الخط جهتان مختلفتان، وعلى جانبي × الجهة نفسها. ما وراء اللوحة خارج.', ck: 'حُلّ بالداخل والخارج', cok: 'أصبحت ترى الداخل والخارج!',
    tt: 'ماذا لو', tb: 'إن لم يكن شيء محسومًا، <b>افترض</b> أن ضلعًا خط وتابع. إن ظهر <b>تناقض</b> فهذا الضلع ×.', tk: 'افترض وجد التناقض', tok: 'استنتاج بارع!',
    ng: 'العلامات الحمراء لا تتوافق. تراجع وصحّح', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 ودع الأرقام ترشد حلقتك.' },
};
const w = k => (W[A.LANG] || W.en)[k] || W.en[k];
// the course's own words (the dialog, the example, the finish), 14 languages
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', finB: 'ルールはここまで。まずはステージ1から、ひと筆で描いてみましょう。', play: 'ステージで遊ぶ', step: 'ステップ', odd: '線が奇数本の点', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', finB: 'That’s all the rules. Start with stage 1 and draw it in one stroke.', play: 'Play the stages', step: 'Step', odd: 'Points with an odd number of lines', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', finB: '规则就是这些。先从第1关开始，一笔画下去吧。', play: '去闯关', step: '步骤', odd: '连着奇数条线的点', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', finB: '規則就是這些。先從第1關開始，一筆畫下去吧。', play: '去闖關', step: '步驟', odd: '連著奇數條線的點', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', finB: '규칙은 여기까지예요. 스테이지 1부터 한붓에 그려 보세요.', play: '스테이지 하러 가기', step: '단계', odd: '홀수 개의 선이 모이는 점', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', finB: 'Esas son todas las reglas. Empieza por la fase 1 y dibújala de un trazo.', play: 'Jugar las fases', step: 'Paso', odd: 'Puntos con un número impar de líneas', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', finB: 'Ce sont toutes les règles. Commencez par le niveau 1 et tracez-le d’un seul trait.', play: 'Jouer les niveaux', step: 'Étape', odd: 'Points au nombre impair de lignes', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', finB: 'Essas são todas as regras. Comece pela fase 1 e desenhe de um traço só.', play: 'Jogar as fases', step: 'Passo', odd: 'Pontos com número ímpar de linhas', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und zeichne sie in einem Zug.', play: 'Zu den Stufen', step: 'Schritt', odd: 'Punkte mit ungerader Linienzahl', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', finB: 'Это все правила. Начните с уровня 1 и нарисуйте его одним росчерком.', play: 'К уровням', step: 'Шаг', odd: 'Точки с нечётным числом линий', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', finB: 'Kuralların hepsi bu kadar. 1. aşamadan başla ve tek çizgide çiz.', play: 'Aşamalara git', step: 'Adım', odd: 'Tek sayıda çizgi olan noktalar', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', finB: 'Itulah semua aturannya. Mulailah dari tahap 1 dan gambar dalam satu goresan.', play: 'Main tahapnya', step: 'Langkah', odd: 'Titik dengan jumlah garis ganjil', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', finB: 'नियम बस इतने ही हैं। स्टेज 1 से शुरू करें और उसे एक ही रेखा में बनाइए।', play: 'स्टेज खेलें', step: 'चरण', odd: 'विषम संख्या में रेखाओं वाले बिंदु', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', finB: 'هذه كل القواعد. ابدأ بالمرحلة 1 وارسمها بخط واحد.', play: 'العب المراحل', step: 'الخطوة', odd: 'نقاط بعدد فردي من الخطوط', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (k === 'finB' ? w('finB') : null) || (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
// the boards of the pages (packed puzzles)
// the little puzzles (each checked: exactly one answer; tools/test.js)
const PZ = {
  draw: { w: 2, h: 2, c: '33..' },
  nums: { w: 3, h: 3, c: '1013.3222' },
  loop: { w: 3, h: 3, c: '3.22.20.1' },
  xmark: { w: 4, h: 3, c: '01231..10123' },
  pat: { w: 4, h: 4, c: '..3121....1333..' },
  col: { w: 5, h: 5, c: '.3.2..21.12...13.32..0.0.' },
  trial: { w: 5, h: 5, c: '2.3..1...122.211...2..0.3' },
};
// the pages: the intro, six hands-on boards, the finish
const PAGES = [
  { id: 'intro' },
  { id: 'draw', t: 'dt', b: 'db', k: 'dk', ok: 'dok' },
  { id: 'nums', t: 'nt', b: 'nb', k: 'nk', ok: 'nok' },
  { id: 'loop', t: 'lt', b: 'lb', k: 'lk', ok: 'lok' },
  { id: 'xmark', t: 'xt', b: 'xb', k: 'xk', ok: 'xok', xs: true },
  { id: 'pat', t: 'pt', b: 'pb', k: 'pk', ok: 'pok', focus: [12, 13] },
  { id: 'col', t: 'ct', b: 'cb', k: 'ck', ok: 'cok', shade: true },
  { id: 'trial', t: 'tt', b: 'tb', k: 'tk', ok: 'tok' },
  { id: '_finish' },
];
const STORE = 'aicoding-slither-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------- the view (2026-12-02 ユーザー「ルールコースが現在ポータル他のテンプレに沿って作って
   ますが、こちらはこちらでデザイン性が良いルールコースに変更してほしい」)
   ひとふでライン's own course, not shared/ruletour.js: a paper stage with the real board (board.js mini) on one side — on PC the left
   half of the dialog, on phones between the text and the task — and the words on the other. The steps are a line of dots that fills
   with the ink's colours as you go. Every board page first SHOWS the rule: a ghost fingertip draws the figure (the real board, driven
   by board.synth, silent), on 「どこから始める？」 the count of lines at every point appears first and the odd points pulse; then the
   board is handed over (「あなたの番」). A step already cleared starts at 「あなたの番」 (the example is one tap away). */
let page = 0, gen = 0, live = null, built = false, dir = 1;
const R = {};   // the parts of the view
function build() {
  const m = $('#rulesBody');
  m.innerHTML = `<div class="hfr" dir="auto">
    <div class="hfr-stage"><div class="hfr-board"></div><span class="hfr-mode"><i></i><b></b></span><button type="button" class="hfr-replay" hidden></button></div>
    <header class="hfr-top"><div class="hfr-k"><span class="hfr-sl"></span><b class="hfr-n"></b><i class="hfr-of"></i></div>
      <button type="button" class="hfr-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <nav class="hfr-prog"><i class="hfr-track"></i><i class="hfr-fill"></i>${PAGES.map((p, i) => `<button type="button" data-go="${i}"><span>${p.id === '_finish' ? '★' : i + 1}</span></button>`).join('')}</nav></header>
    <div class="hfr-copy"><div class="hfr-head"></div><div class="hfr-tk"></div></div>
    <footer class="hfr-nav"><button type="button" class="hfr-prev"></button><button type="button" class="hfr-next go"></button></footer></div>`;
  ['stage', 'board', 'mode', 'replay', 'top', 'sl', 'n', 'of', 'x', 'prog', 'fill', 'copy', 'head', 'tk', 'nav', 'prev', 'next'].forEach(k => R[k] = m.querySelector('.hfr-' + k));
  R.root = m.querySelector('.hfr');
  R.prog.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); });
  R.prev.onclick = () => go(page - 1); R.next.onclick = () => go(page + 1); R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live && P.k) runDemo(P, gen); };
  // phones: a swipe on the words turns the page (never on the board)
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); place(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));   // (2026-12-06) the fade under words that scroll
  built = true;
}
// phones: the words above the board keep one height on every page (the tallest page's), so the board never jumps
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const w = R.head.clientWidth; if (!w || w === fitW) return; fitW = w;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${w}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${TW(w(P.t))}</h2><div class="hfr-body">${TW(w(P.b))}</div>`; }
const inkGrad = () => { const c = HB.stops(A.theme).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
function render() {
  const my = ++gen, P = PAGES[page], n = PAGES.length - 2, d = done();
  stopBoard();
  R.root.style.setProperty('--inkg', inkGrad());
  R.root.className = 'hfr' + (P.id === 'intro' ? ' is-intro' : P.id === '_finish' ? ' is-fin' : ' is-board');
  R.root.style.setProperty('--dx', (dir * 18) + 'px');
  R.sl.textContent = u('step'); R.n.textContent = P.id === '_finish' ? '★' : page + 1; R.of.textContent = P.id !== '_finish' ? '/ ' + (n + 1) : '';
  R.x.setAttribute('aria-label', u('close')); R.x.title = u('close');
  R.prev.textContent = u('prev'); R.prev.disabled = page === 0;
  R.next.textContent = u('next'); R.next.hidden = P.id === '_finish';
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = !P.k; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<path d="M5 5h9v5h5v9H5z"/><circle cx="5" cy="5" r="1.6"/><circle cx="19" cy="19" r="1.6"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    R.board.innerHTML = heroSvg('intro');
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(u('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    R.board.innerHTML = heroSvg('fin');
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l3.5-1 11-11-2.5-2.5-11 11z"/><path d="M14.5 6.5 17 9"/></svg><span>${TW(w(P.k))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  // the page comes in from the side it is heading to (the dialog itself stays)
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(msg) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; }

// ---------------------------------------------------------- the board of a page
// the sound and the buzz are muted while the example plays (the board calls the sound object it was given)
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => (demoOn && k !== 'arpTimes') ? undefined : f.apply(A.SND, a); } });
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><svg class="hfr-ov" aria-hidden="true"></svg><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  const b = HB.create(cv, { mini: true, theme: 'leaf',   /* (the first stages' scene: the same points and colours as the game) */  sound: SND, haptics: () => !demoOn && A.DB.vib,
    onMove: () => { if (demoOn || !live) return; const m = live.b.marks, bad = HE.badClues(live.P, m).length + HE.badPoints(live.P, m).length; say(bad ? w('ng') : '', bad ? 'ng' : ''); place(); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(w(P.ok), 'ok'); A.SND.hint();
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2200); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); place();
    if (cleared) turn(P, my); else runDemo(P, my); });
}
// hand the board over: a fresh puzzle and the task's words
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  overlay(P.shade ? 'shade' : P.focus ? 'focus' : '');
}
// the example: a ghost fingertip taps the answer's lines in order round the loop (on the × page, first the ×s round the 0)
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); overlay(P.focus ? 'focus' : P.shade ? 'shade' : ''); finger(null);
  const b = live.b, Pz = live.P, G = Pz.G, sol = HE.solution(Pz);
  await sleep(450); if (!alive()) return;
  const steps = [];
  if (P.xs) for (let c = 0; c < G.nC; c++) if (Pz.clue[c] === 0) for (let j = 0; j < 4; j++) steps.push([G.cellE[c * 4 + j], 2]);
  // the loop's edges in walking order
  const used = new Uint8Array(sol.length); let e = sol.findIndex(v => v), p0 = e >= 0 ? G.edgeP[e * 2 + 1] : -1;
  while (e >= 0 && !used[e]) { used[e] = 1; steps.push([e, 1]); let nx = -1; for (const f of G.ptList[p0]) if (f !== e && sol[f] && !used[f]) { nx = f; break; } if (nx < 0) break; p0 = G.edgeP[nx * 2] === p0 ? G.edgeP[nx * 2 + 1] : G.edgeP[nx * 2]; e = nx; }
  const seen = new Set();
  for (const [ed, v] of steps) {
    if (seen.has(ed + ':' + v)) continue; seen.add(ed + ':' + v);
    const [x, y] = b.edgeXY(ed, true); finger([x, y], true); await sleep(260); if (!alive()) return;
    finger([x, y], false, true); b.set([[ed, v]], 'demo'); await sleep(170); if (!alive()) return;
    if (P.shade && v === 1) place();
  }
  finger(null);
  await sleep(2100); if (!alive()) return;
  turn(P, my);
}
// the fingertip (a soft disc over the board; transform only)
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the marks over the board: 'deg' = every point's count of lines (odd ones warm), 'odd' = soft pulsing rings on the odd points
let ovMode = '';
function overlay(mode) { ovMode = mode; place(); }
function place() {
  const sv = R.board && R.board.querySelector('.hfr-ov'); if (!sv || !live) return;
  const W2 = R.board.clientWidth, H = R.board.clientHeight, Pz = live.P, b = live.b; sv.setAttribute('viewBox', `0 0 ${W2} ${H}`);
  if (!ovMode) { sv.innerHTML = ''; return; }
  const u2 = b.unit; let h = '';
  if (ovMode === 'focus') (live.page.focus || []).forEach(c => { const p = b.pointXY(Math.floor(c / Pz.w) * (Pz.w + 1) + c % Pz.w, true); h += `<rect class="fc" x="${p[0] + 3}" y="${p[1] + 3}" width="${u2 - 6}" height="${u2 - 6}" rx="${u2 * .18}"/>`; });
  if (ovMode === 'shade') {
    // inside / outside: the cells known to be on the loop's inside (from the lines drawn so far) get a soft tint
    const m = b.marks, C2 = HE.colours(Pz, { E: m, X: [] });
    if (C2) { const G = Pz.G, outR = C2.find(G.OUT), outP = C2.par(G.OUT);
      for (let c = 0; c < G.nC; c++) { if (C2.find(c) !== outR) continue; const ins = (C2.par(c) ^ outP) === 1, p = b.pointXY(Math.floor(c / Pz.w) * (Pz.w + 1) + c % Pz.w, true);
        h += `<rect class="${ins ? 'in' : 'out'}" x="${p[0] + 1}" y="${p[1] + 1}" width="${u2 - 2}" height="${u2 - 2}" rx="3"/>`; } }
    h += `<foreignObject x="0" y="${H - 30}" width="${W2}" height="30"><div xmlns="http://www.w3.org/1999/xhtml" class="hfr-leg"><i class="in"></i>${esc(w('ct'))}</div></foreignObject>`;
  }
  sv.innerHTML = h;
}
// the intro's and the finish's pictures: a little loop draws itself round the numbers (SVG stroke, CSS only)
function heroSvg(kind) {
  const c = HB.stops('night').map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`), grad = `<linearGradient id="hfrG" x1="0" y1="1" x2="1" y2="0">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  const n = kind === 'intro' ? 4 : 3, s = 100 / n, pts = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) pts.push(`<circle class="dt" cx="${x * s}" cy="${y * s}" r="1.9"/>`);
  const d = kind === 'intro' ? 'M0 0H50V25H100V75H75V100H0Z' : 'M0 33.3H66.7V0H100V100H33.3V66.7H0Z';
  const nums = kind === 'intro' ? [[0, 0, 2], [1, 0, 3], [3, 1, 2], [1, 2, 0], [3, 3, 3], [0, 3, 2]] : [[2, 0, 3], [0, 1, 3], [2, 2, 1]];
  return `<svg class="hfr-hero slk" viewBox="-12 -12 124 124" aria-hidden="true"><defs>${grad}</defs>${pts.join('')}
    <path class="ink" pathLength="1" d="${d}"/><path class="gl" pathLength="1" d="${d}"/>
    ${nums.map(([x, y, k]) => `<text class="nm" x="${(x + .5) * s}" y="${(y + .5) * s}" dy=".36em">${k}</text>`).join('')}
    ${kind === 'fin' ? [[14, 6, 0], [86, 30, 1], [96, -4, 2], [28, 92, 3], [-6, 50, 4]].map(([x, y, i]) => `<path class="sp" style="--d:${1.5 + i * .22}s" transform="translate(${x} ${y}) scale(2.4)" d="M0-3.2L.7-.7 3.2 0 .7.7 0 3.2-.7.7-3.2 0-.7-.7z"/>`).join('') : ''}</svg>`;
}
function playNow() { close(); const G = A.G; if (!G && document.body.dataset.screen === 'home') setTimeout(() => { const b = document.getElementById('heroGo'); if (b) b.click(); }, 160); }   // after the course's history entry is gone

// (2026-12-04 戻る操作) the course has an entry of its own in the history: the browser's back (edge swipe, Android back) closes it
// and stays on the screen below; closing it by its buttons takes the entry back off
let hEntry = false, hSkip = false;
addEventListener('popstate', e => {
  if (hSkip) { hSkip = false; e.stopImmediatePropagation(); return; }
  if (hEntry && visible() && !(history.state && history.state.slRules)) { hEntry = false; e.stopImmediatePropagation(); close(true); }
}, true);
function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; requestAnimationFrame(() => wrap.classList.add('on'));
  if (!hEntry) { try { history.pushState(Object.assign({}, history.state, { slRules: 1 }), ''); hEntry = true; } catch (e) {} }
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
function close(byBack) { gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  if (!byBack && hEntry) { hEntry = false; if (history.state && history.state.slRules) { hSkip = true; history.back(); } } }
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.SlitherRules = { open, close, get page() { return page; }, get board() { return live && live.b; }, get pages() { return PAGES.map(p => p.id); }, get done() { return done(); } };   // (board, pages, done: for tools/nav.js)
})();
