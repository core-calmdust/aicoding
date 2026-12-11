/* プリズマティカ — the rules course: what the game is, firing a laser, then the pieces one by one (鏡・置き方と答え合わせ・ブロック・
   ハーフミラー・色の鏡) — each SHOWN first on the real board (a ghost fingertip fires the lasers a person would, the emitter a step starts
   from glows, then it places the pieces), then handed over on another box: probe, place the pieces with the kit under the board, check.
   The same course view as 橋をかけろ / ひとふでライン (dialog, steps line, stage). Done steps: localStorage 'aicoding-neonmirror-rules'. */
(function () {
'use strict';
const A = window.NeonMirrorApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'プリズマティカとは', origin: '1970年代・イギリスの推理ゲームから', players: '1人', time: '1問 2〜10分',
    hist: '箱に光線を送り、出てきた場所から中身を当てる推理ゲームは、1970年代のイギリスで考案されました。プリズマティカはその派生で、隠れているのは鏡やブロック。答えはいつも一つに決まります。',
    win: 'ふちの発射口からレーザーを撃ち、出てきた場所と色を手がかりに、隠れた駒をすべて正しい向きで置けばクリア。使ったレーザーが少ないほど★が増えます。',
    cult: 'ネオンサインは1910年のパリで初めて披露され、ガラス管のガスが電気で光ります。レーザーは1960年に誕生し、今ではバーコードの読み取りや光ファイバー通信など、鏡で光を導く技術として身近にあります。',
    f1t: 'レーザーを撃つ', f1b: 'ふちの<b>発射口をタップ</b>すると、レーザーがまっすぐ進みます。出てきた発射口には、入口と<b>同じ番号</b>がつきます。', f1k: 'レーザーを3本撃とう（{m}/3）', f1ok: 'その調子です！',
    tk: 'レーザーで調べて、駒を置こう', ok: '正解です！',
    mkt: '置き方と答え合わせ', mkb: '下の<b>駒をえらんで</b>マスを<b>タップ</b>すると置けます。もう一度で向きが変わり（／→＼）、次は「なし」の×、もう一度で消えます。駒がそろったら<b>答え合わせ</b>。まちがえるとレーザー5本分が足されます。', mkk: '×も使って、鏡2枚を置こう',
    oH: 'ブロックに当たって消えました', oR: 'はね返って、撃った発射口に戻りました', oS: 'まっすぐ通りぬけました。この列に駒はありません', oB: '鏡で曲がって、同じ番号の発射口から出ました',
    oSp: 'ハーフミラーで2本に分かれました', oC: '色の鏡で染まって出てきました', oT: '片面ミラーの裏から当たって、まっすぐ通りぬけました',
    wr: 'ちがうところがあります。もう少しレーザーで調べてみよう', finB: 'ルールはここまで。ステージ1から、レーザーを撃ってみましょう。' },
  en: { intro: 'What is Prismatica?', origin: 'From a 1970s British deduction game', players: '1 player', time: '2–10 min a puzzle',
    hist: 'The deduction game of sending rays into a box and working out what is inside from where they come out was devised in Britain in the 1970s. Prismatica is a spin-off: what hides here is mirrors and blocks. There is always exactly one answer.',
    win: 'Fire lasers from the emitters on the rim and, from where they come out and in what colour, place every hidden piece the right way round. The fewer lasers you use, the more ★ you earn.',
    cult: 'The neon sign was first shown in Paris in 1910: gas in a glass tube glows with electricity. The laser was born in 1960, and today mirrors guide its light all around us, from barcode scanners to fibre-optic networks.',
    f1t: 'Fire a laser', f1b: '<b>Tap an emitter</b> on the rim and a laser travels straight in. The emitter it comes out of gets <b>the same number</b> as the one it went in.', f1k: 'Fire three lasers ({m}/3)', f1ok: 'That’s the way!',
    tk: 'Probe with lasers, then place the pieces', ok: 'Correct!',
    mkt: 'Placing and checking', mkb: '<b>Pick a piece</b> below and <b>tap</b> a cell to place it. Tap again to turn it (／→＼), then for an × (“empty”), and once more to clear. When all pieces are placed, press <b>Check</b>. A wrong answer adds 5 lasers.', mkk: 'Use × marks too, and place the two mirrors',
    oH: 'It hit a block and was stopped', oR: 'It bounced back to the emitter it came from', oS: 'Straight through — no piece on this line', oB: 'A mirror bent it out of the emitter with the same number',
    oSp: 'A half mirror split it in two', oC: 'A coloured mirror dyed it on the way', oT: 'It met a one-way mirror from the back and went straight through',
    wr: 'Something is off. Probe a little more with lasers', finB: 'That’s all the rules. Start with stage 1 and fire your first laser.' },
  zh: { intro: '什么是棱镜光境', origin: '源自1970年代英国的推理游戏', players: '1人', time: '每题2〜10分钟',
    hist: '向箱子里射入光线、根据出口推断箱内物体的推理游戏，于1970年代在英国诞生。棱镜光境是它的衍生玩法，藏着的是镜子和方块。答案总是唯一的。',
    win: '从边上的发射口射出激光，根据射出的位置和颜色，把所有隐藏的棋子按正确方向摆好即可过关。用的激光越少，★越多。',
    cult: '霓虹灯于1910年在巴黎首次亮相，玻璃管里的气体通电后发光。激光诞生于1960年，如今从条形码扫描到光纤通信，用镜子引导光的技术就在我们身边。',
    f1t: '射出激光', f1b: '<b>点边上的发射口</b>，激光就会笔直前进。激光射出的发射口会标上与入口<b>相同的编号</b>。', f1k: '射出3道激光试试（{m}/3）', f1ok: '就是这样！',
    tk: '用激光探查，再摆好棋子', ok: '正确！',
    mkt: '摆放与核对', mkb: '在下方<b>选择棋子</b>，<b>点格子</b>即可摆放。再点一次改变方向（／→＼），接着是×（没有），再点一次清除。全部摆好后按<b>核对答案</b>。答错会加5道激光。', mkk: '也用上×，摆好2面镜子',
    oH: '撞到方块后消失了', oR: '弹回到了射出的发射口', oS: '笔直穿过。这一行没有棋子', oB: '被镜子折射，从同编号的发射口射出',
    oSp: '半透镜把它分成了两道', oC: '经过彩色镜子被染了色', oT: '从背面碰到单面镜，笔直穿过了',
    wr: '有不对的地方。再用激光探查一下吧', finB: '规则就这些。从第1关开始射出激光吧。' },
  'zh-TW': { intro: '什麼是稜鏡光境', origin: '源自1970年代英國的推理遊戲', players: '1人', time: '每題2〜10分鐘',
    hist: '向箱子裡射入光線、根據出口推斷箱內物體的推理遊戲，於1970年代在英國誕生。稜鏡光境是它的衍生玩法，藏著的是鏡子和方塊。答案總是唯一的。',
    win: '從邊上的發射口射出雷射，根據射出的位置和顏色，把所有隱藏的棋子按正確方向擺好即可過關。用的雷射越少，★越多。',
    cult: '霓虹燈於1910年在巴黎首次亮相，玻璃管裡的氣體通電後發光。雷射誕生於1960年，如今從條碼掃描到光纖通訊，用鏡子引導光的技術就在我們身邊。',
    f1t: '射出雷射', f1b: '<b>點邊上的發射口</b>，雷射就會筆直前進。雷射射出的發射口會標上與入口<b>相同的編號</b>。', f1k: '射出3道雷射試試（{m}/3）', f1ok: '就是這樣！',
    tk: '用雷射探查，再擺好棋子', ok: '正確！',
    mkt: '擺放與核對', mkb: '在下方<b>選擇棋子</b>，<b>點格子</b>即可擺放。再點一次改變方向（／→＼），接著是×（沒有），再點一次清除。全部擺好後按<b>核對答案</b>。答錯會加5道雷射。', mkk: '也用上×，擺好2面鏡子',
    oH: '撞到方塊後消失了', oR: '彈回到了射出的發射口', oS: '筆直穿過。這一行沒有棋子', oB: '被鏡子折射，從同編號的發射口射出',
    oSp: '半透鏡把它分成了兩道', oC: '經過彩色鏡子被染了色', oT: '從背面碰到單面鏡，筆直穿過了',
    wr: '有不對的地方。再用雷射探查一下吧', finB: '規則就這些。從第1關開始射出雷射吧。' },
  ko: { intro: '프리즈마티카란', origin: '1970년대 영국의 추리 게임에서', players: '1명', time: '한 문제 2〜10분',
    hist: '상자에 광선을 보내고 나오는 곳으로 속을 맞히는 추리 게임은 1970년대 영국에서 고안되었습니다. 프리즈마티카는 그 파생으로, 숨어 있는 것은 거울과 블록. 답은 언제나 하나로 정해집니다.',
    win: '가장자리의 발사구에서 레이저를 쏘고, 나온 곳과 색을 단서로 숨은 말을 모두 올바른 방향으로 놓으면 클리어. 레이저를 적게 쓸수록 ★가 늘어납니다.',
    cult: '네온사인은 1910년 파리에서 처음 선보였고, 유리관 속 가스가 전기로 빛납니다. 레이저는 1960년에 태어나, 지금은 바코드 판독부터 광섬유 통신까지 거울로 빛을 이끄는 기술로 가까이 있습니다.',
    f1t: '레이저 쏘기', f1b: '가장자리의 <b>발사구를 탭</b>하면 레이저가 곧게 나아갑니다. 레이저가 나온 발사구에는 입구와 <b>같은 번호</b>가 붙습니다.', f1k: '레이저를 3개 쏴 보자 ({m}/3)', f1ok: '좋아요!',
    tk: '레이저로 조사하고 말을 놓자', ok: '정답!',
    mkt: '놓는 법과 답 맞추기', mkb: '아래에서 <b>말을 고르고</b> 칸을 <b>탭</b>하면 놓입니다. 한 번 더 하면 방향이 바뀌고(／→＼), 다음은 「없음」의 ×, 또 한 번 하면 지워집니다. 말을 다 놓았으면 <b>답 맞추기</b>. 틀리면 레이저 5개가 더해집니다.', mkk: '×도 쓰면서 거울 2개를 놓자',
    oH: '블록에 맞아 사라졌어요', oR: '튕겨서 쏜 발사구로 돌아왔어요', oS: '곧게 통과했어요. 이 줄에는 말이 없어요', oB: '거울에서 꺾여 같은 번호의 발사구로 나왔어요',
    oSp: '하프 미러에서 두 갈래로 나뉘었어요', oC: '색 거울에 물들어 나왔어요', oT: '단면 거울의 뒤에 맞아 그대로 통과했어요',
    wr: '틀린 곳이 있어요. 레이저로 조금 더 조사해 보세요', finB: '규칙은 여기까지예요. 스테이지 1부터 레이저를 쏴 봅시다.' },
  es: { intro: '¿Qué es Prismatica?', origin: 'De un juego de deducción británico de los 70', players: '1 jugador', time: '2–10 min por reto',
    hist: 'El juego de deducción de enviar rayos a una caja y averiguar qué hay dentro según por dónde salen se ideó en el Reino Unido en los años 70. Prismatica es una variante: aquí se esconden espejos y bloques. Siempre hay una sola solución.',
    win: 'Dispara láseres desde los emisores del borde y, según por dónde salen y de qué color, coloca cada pieza oculta en la orientación correcta. Cuantos menos láseres uses, más ★ ganas.',
    cult: 'El letrero de neón se mostró por primera vez en París en 1910: el gas de un tubo de vidrio brilla con la electricidad. El láser nació en 1960, y hoy los espejos guían su luz por todas partes, de los lectores de códigos de barras a la fibra óptica.',
    f1t: 'Disparar un láser', f1b: '<b>Toca un emisor</b> del borde y el láser avanza recto. El emisor por el que sale recibe <b>el mismo número</b> que el de entrada.', f1k: 'Dispara tres láseres ({m}/3)', f1ok: '¡Así se hace!',
    tk: 'Explora con láseres y coloca las piezas', ok: '¡Correcto!',
    mkt: 'Colocar y comprobar', mkb: '<b>Elige una pieza</b> abajo y <b>toca</b> una casilla para colocarla. Toca otra vez para girarla (／→＼), luego para una × («vacía») y otra más para borrarla. Con todas colocadas, pulsa <b>Comprobar</b>. Un error suma 5 láseres.', mkk: 'Usa también las ×, y coloca los dos espejos',
    oH: 'Chocó con un bloque y se detuvo', oR: 'Rebotó de vuelta a su emisor', oS: 'Pasó recto: no hay piezas en esta línea', oB: 'Un espejo lo desvió hacia el emisor del mismo número',
    oSp: 'Un espejo semitransparente lo dividió en dos', oC: 'Un espejo de color lo tiñó por el camino', oT: 'Tocó un espejo de una cara por detrás y pasó recto',
    wr: 'Algo no encaja. Explora un poco más con láseres', finB: 'Esas son todas las reglas. Empieza por la fase 1 y dispara tu primer láser.' },
  fr: { intro: 'Prismatica, c’est quoi ?', origin: 'D’un jeu de déduction britannique des années 1970', players: '1 joueur', time: '2 à 10 min par défi',
    hist: 'Le jeu de déduction qui consiste à envoyer des rayons dans une boîte et à deviner son contenu d’après leur sortie est né au Royaume-Uni dans les années 1970. Prismatica en est une variante : ici se cachent des miroirs et des blocs. Il y a toujours une seule solution.',
    win: 'Tirez des lasers depuis les émetteurs du bord et, d’après leur sortie et leur couleur, placez chaque pièce cachée dans le bon sens. Moins vous utilisez de lasers, plus vous gagnez de ★.',
    cult: 'L’enseigne au néon a été présentée pour la première fois à Paris en 1910 : le gaz d’un tube de verre brille sous l’électricité. Le laser est né en 1960, et aujourd’hui des miroirs guident sa lumière partout, des lecteurs de codes-barres à la fibre optique.',
    f1t: 'Tirer un laser', f1b: '<b>Touchez un émetteur</b> du bord et le laser file tout droit. L’émetteur par lequel il ressort reçoit <b>le même numéro</b> que celui d’entrée.', f1k: 'Tirez trois lasers ({m}/3)', f1ok: 'C’est ça !',
    tk: 'Sondez au laser, puis placez les pièces', ok: 'Correct !',
    mkt: 'Placer et vérifier', mkb: '<b>Choisissez une pièce</b> en bas et <b>touchez</b> une case pour la poser. Touchez encore pour la tourner (／→＼), puis pour un × (« vide »), et encore pour effacer. Toutes posées, appuyez sur <b>Vérifier</b>. Une erreur ajoute 5 lasers.', mkk: 'Utilisez aussi les ×, et placez les deux miroirs',
    oH: 'Il a heurté un bloc et s’est arrêté', oR: 'Il est revenu à son émetteur', oS: 'Tout droit : aucune pièce sur cette ligne', oB: 'Un miroir l’a dévié vers l’émetteur au même numéro',
    oSp: 'Un miroir semi-transparent l’a coupé en deux', oC: 'Un miroir coloré l’a teinté en route', oT: 'Il a touché un miroir sans tain par l’arrière et est passé tout droit',
    wr: 'Quelque chose cloche. Sondez encore un peu au laser', finB: 'Voilà toutes les règles. Commencez par le niveau 1 et tirez votre premier laser.' },
  pt: { intro: 'O que é Prismatica?', origin: 'De um jogo de dedução britânico dos anos 70', players: '1 jogador', time: '2–10 min por desafio',
    hist: 'O jogo de dedução de enviar raios a uma caixa e descobrir o que há dentro pelo ponto de saída foi criado no Reino Unido nos anos 70. Prismatica é uma variante: aqui se escondem espelhos e blocos. Sempre há uma única resposta.',
    win: 'Dispare lasers dos emissores da borda e, pelo ponto de saída e pela cor, coloque cada peça escondida na direção certa. Quanto menos lasers usar, mais ★ ganha.',
    cult: 'O letreiro de neon foi mostrado pela primeira vez em Paris em 1910: o gás de um tubo de vidro brilha com a eletricidade. O laser nasceu em 1960, e hoje espelhos guiam sua luz por toda parte, dos leitores de código de barras à fibra óptica.',
    f1t: 'Disparar um laser', f1b: '<b>Toque num emissor</b> da borda e o laser segue reto. O emissor por onde ele sai recebe <b>o mesmo número</b> que o de entrada.', f1k: 'Dispare três lasers ({m}/3)', f1ok: 'Isso aí!',
    tk: 'Investigue com lasers e coloque as peças', ok: 'Correto!',
    mkt: 'Colocar e conferir', mkb: '<b>Escolha uma peça</b> abaixo e <b>toque</b> numa casa para colocá-la. Toque de novo para girar (／→＼), depois para um × («vazia») e mais uma vez para apagar. Com todas colocadas, toque em <b>Conferir</b>. Um erro soma 5 lasers.', mkk: 'Use também o ×, e coloque os dois espelhos',
    oH: 'Bateu num bloco e parou', oR: 'Voltou ao emissor de onde saiu', oS: 'Passou reto: nenhuma peça nesta linha', oB: 'Um espelho o desviou para o emissor de mesmo número',
    oSp: 'Um espelho semitransparente o dividiu em dois', oC: 'Um espelho colorido o tingiu no caminho', oT: 'Bateu num espelho de uma face por trás e passou direto',
    wr: 'Algo não bate. Investigue mais um pouco com lasers', finB: 'Essas são todas as regras. Comece pela fase 1 e dispare seu primeiro laser.' },
  de: { intro: 'Was ist Prismatica?', origin: 'Nach einem britischen Deduktionsspiel der 1970er', players: '1 Person', time: '2–10 Min. pro Rätsel',
    hist: 'Das Deduktionsspiel, Strahlen in eine Kiste zu schicken und aus ihren Austrittsstellen den Inhalt zu erschließen, entstand in den 1970ern in Großbritannien. Prismatica ist ein Ableger: Hier verstecken sich Spiegel und Blöcke. Es gibt immer genau eine Lösung.',
    win: 'Schieße Laser von den Sendern am Rand und setze anhand von Austrittsstelle und Farbe jedes versteckte Teil richtig herum ein. Je weniger Laser du brauchst, desto mehr ★.',
    cult: 'Die Neonreklame wurde 1910 in Paris zum ersten Mal gezeigt: Gas in einer Glasröhre leuchtet unter Strom. Der Laser entstand 1960, und heute lenken Spiegel sein Licht überall, vom Barcode-Scanner bis zum Glasfasernetz.',
    f1t: 'Laser schießen', f1b: '<b>Tippe auf einen Sender</b> am Rand, und der Laser läuft geradeaus. Der Sender, aus dem er austritt, bekommt <b>dieselbe Nummer</b> wie der Eingang.', f1k: 'Schieße drei Laser ({m}/3)', f1ok: 'Genau so!',
    tk: 'Mit Lasern prüfen, dann die Teile setzen', ok: 'Richtig!',
    mkt: 'Setzen und prüfen', mkb: '<b>Wähle unten ein Teil</b> und <b>tippe</b> auf ein Feld, um es zu setzen. Nochmal tippen dreht es (／→＼), dann kommt ein × („leer“), noch einmal löscht. Sind alle gesetzt, drücke <b>Prüfen</b>. Ein Fehler zählt 5 Laser dazu.', mkk: 'Nutze auch ×, und setze die zwei Spiegel',
    oH: 'Er traf einen Block und wurde gestoppt', oR: 'Er kam zum eigenen Sender zurück', oS: 'Geradeaus durch – auf dieser Linie liegt nichts', oB: 'Ein Spiegel lenkte ihn zum Sender mit derselben Nummer',
    oSp: 'Ein halbdurchlässiger Spiegel teilte ihn in zwei', oC: 'Ein Farbspiegel hat ihn unterwegs gefärbt', oT: 'Er traf einen Einwegspiegel von hinten und ging geradeaus durch',
    wr: 'Etwas stimmt nicht. Prüfe noch etwas mit Lasern', finB: 'Das sind alle Regeln. Fang mit Stufe 1 an und schieße deinen ersten Laser.' },
  ru: { intro: 'Что такое «Призматика»', origin: 'По британской игре на дедукцию 1970-х', players: '1 игрок', time: '2–10 мин на задачу',
    hist: 'Игра на дедукцию, где в ящик посылают лучи и по месту их выхода угадывают содержимое, появилась в Великобритании в 1970-х. «Призматика» — её вариант: здесь прячутся зеркала и блоки. Ответ всегда один.',
    win: 'Стреляйте лазерами из излучателей на краю и по месту выхода и цвету расставьте все спрятанные детали в правильном положении. Чем меньше лазеров, тем больше ★.',
    cult: 'Неоновую вывеску впервые показали в Париже в 1910 году: газ в стеклянной трубке светится от тока. Лазер появился в 1960 году, и сегодня зеркала направляют его свет повсюду — от сканеров штрихкодов до оптоволокна.',
    f1t: 'Выстрел лазером', f1b: '<b>Коснитесь излучателя</b> на краю — лазер идёт прямо. Излучатель, из которого он вышел, получает <b>тот же номер</b>, что и входной.', f1k: 'Выстрелите три раза ({m}/3)', f1ok: 'Так держать!',
    tk: 'Проверьте лазерами и расставьте детали', ok: 'Верно!',
    mkt: 'Расстановка и проверка', mkb: '<b>Выберите деталь</b> внизу и <b>коснитесь</b> клетки, чтобы поставить её. Ещё касание поворачивает (／→＼), затем × («пусто»), ещё раз — стереть. Когда всё расставлено, нажмите <b>Проверить</b>. Ошибка добавляет 5 лазеров.', mkk: 'Используйте и ×, расставьте два зеркала',
    oH: 'Он упёрся в блок и погас', oR: 'Он вернулся в свой излучатель', oS: 'Прошёл насквозь: на этой линии деталей нет', oB: 'Зеркало отвело его к излучателю с тем же номером',
    oSp: 'Полупрозрачное зеркало разделило его на два', oC: 'Цветное зеркало окрасило его по пути', oT: 'Попал на одностороннее зеркало сзади и прошёл насквозь',
    wr: 'Что-то не так. Проверьте ещё лазерами', finB: 'Вот и все правила. Начните с уровня 1 и сделайте первый выстрел.' },
  tr: { intro: 'Prismatica nedir?', origin: '1970’lerin bir İngiliz çıkarım oyunundan', players: '1 kişi', time: 'Bulmaca başına 2–10 dk',
    hist: 'Bir kutuya ışın gönderip çıktıkları yerden içindekini bulma oyunu 1970’lerde Britanya’da tasarlandı. Prismatica onun bir türevi: burada saklanan aynalar ve bloklar. Cevap her zaman tektir.',
    win: 'Kenardaki yayıcılardan lazer at; çıktığı yere ve rengine bakarak gizli her parçayı doğru yönde yerleştir. Ne kadar az lazer kullanırsan o kadar çok ★.',
    cult: 'Neon tabela ilk kez 1910’da Paris’te gösterildi: cam tüpteki gaz elektrikle parlar. Lazer 1960’ta doğdu; bugün barkod okuyuculardan fiber optik ağlara kadar aynalar onun ışığını her yerde yönlendiriyor.',
    f1t: 'Lazer at', f1b: 'Kenardaki <b>bir yayıcıya dokun</b>, lazer dümdüz ilerler. Lazerin çıktığı yayıcıya girişle <b>aynı numara</b> verilir.', f1k: 'Üç lazer at ({m}/3)', f1ok: 'İşte böyle!',
    tk: 'Lazerle araştır, sonra parçaları yerleştir', ok: 'Doğru!',
    mkt: 'Yerleştirme ve kontrol', mkb: 'Aşağıdan <b>bir parça seç</b> ve yerleştirmek için bir kareye <b>dokun</b>. Tekrar dokunmak çevirir (／→＼), sonra × («boş»), bir kez daha siler. Hepsi yerleşince <b>Kontrol et</b>. Hata 5 lazer ekler.', mkk: '× işaretini de kullanıp iki aynayı yerleştir',
    oH: 'Bir bloğa çarpıp durdu', oR: 'Geldiği yayıcıya geri döndü', oS: 'Dümdüz geçti: bu hatta parça yok', oB: 'Bir ayna onu aynı numaralı yayıcıya saptırdı',
    oSp: 'Yarı saydam ayna onu ikiye böldü', oC: 'Renkli bir ayna onu yolda boyadı', oT: 'Tek yönlü aynaya arkadan çarptı ve dümdüz geçti',
    wr: 'Bir şeyler tutmuyor. Lazerle biraz daha araştır', finB: 'Kurallar bu kadar. 1. aşamadan başla ve ilk lazerini at.' },
  id: { intro: 'Apa itu Prismatica?', origin: 'Dari permainan deduksi Inggris tahun 1970-an', players: '1 orang', time: '2–10 menit per soal',
    hist: 'Permainan deduksi mengirim sinar ke dalam kotak dan menebak isinya dari tempat sinar keluar dirancang di Inggris pada 1970-an. Prismatica adalah turunannya: yang bersembunyi di sini adalah cermin dan balok. Jawabannya selalu satu.',
    win: 'Tembakkan laser dari pemancar di tepi, lalu dari tempat keluar dan warnanya, pasang semua kepingan tersembunyi dengan arah yang benar. Makin sedikit laser, makin banyak ★.',
    cult: 'Papan neon pertama kali dipamerkan di Paris pada 1910: gas dalam tabung kaca menyala karena listrik. Laser lahir pada 1960, dan kini cermin mengarahkan cahayanya di mana-mana, dari pemindai kode batang sampai serat optik.',
    f1t: 'Tembakkan laser', f1b: '<b>Ketuk pemancar</b> di tepi dan laser melaju lurus. Pemancar tempat laser keluar diberi <b>nomor yang sama</b> dengan pintu masuknya.', f1k: 'Tembakkan tiga laser ({m}/3)', f1ok: 'Begitu caranya!',
    tk: 'Selidiki dengan laser, lalu pasang kepingan', ok: 'Benar!',
    mkt: 'Memasang dan memeriksa', mkb: '<b>Pilih kepingan</b> di bawah lalu <b>ketuk</b> petak untuk memasangnya. Ketuk lagi untuk memutar (／→＼), lalu untuk × («kosong»), dan sekali lagi untuk menghapus. Setelah semua terpasang, tekan <b>Periksa</b>. Salah menambah 5 laser.', mkk: 'Pakai juga ×, lalu pasang dua cermin',
    oH: 'Menabrak balok dan berhenti', oR: 'Memantul kembali ke pemancarnya', oS: 'Lurus tembus: tak ada kepingan di garis ini', oB: 'Cermin membelokkannya ke pemancar bernomor sama',
    oSp: 'Cermin setengah membaginya jadi dua', oC: 'Cermin berwarna mewarnainya di jalan', oT: 'Mengenai cermin satu arah dari belakang dan tembus lurus',
    wr: 'Ada yang tidak cocok. Selidiki lagi dengan laser', finB: 'Itu semua aturannya. Mulai dari tahap 1 dan tembakkan laser pertamamu.' },
  hi: { intro: 'प्रिज़्मैटिका क्या है', origin: '1970 के दशक के एक ब्रिटिश तर्क खेल से', players: '1 खिलाड़ी', time: 'हर पहेली 2–10 मिनट',
    hist: 'डिब्बे में किरणें भेजकर, वे कहाँ से निकलती हैं इससे अंदर की चीज़ें पहचानने वाला तर्क खेल 1970 के दशक में ब्रिटेन में बना। प्रिज़्मैटिका उसी से निकला खेल है: यहाँ दर्पण और ब्लॉक छिपे हैं। उत्तर हमेशा एक ही होता है।',
    win: 'किनारे के उत्सर्जकों से लेज़र चलाएँ और वह कहाँ से और किस रंग में निकली, इससे हर छिपे टुकड़े को सही दिशा में रखें। जितनी कम लेज़र, उतने ज़्यादा ★।',
    cult: 'नियॉन साइन पहली बार 1910 में पेरिस में दिखाया गया: काँच की नली में गैस बिजली से चमकती है। लेज़र 1960 में बनी, और आज बारकोड स्कैनर से लेकर ऑप्टिकल फ़ाइबर तक दर्पण उसकी रोशनी को हर जगह राह दिखाते हैं।',
    f1t: 'लेज़र चलाएँ', f1b: 'किनारे के <b>उत्सर्जक पर टैप</b> करें, लेज़र सीधी चलती है। लेज़र जिस उत्सर्जक से निकलती है, उस पर प्रवेश वाला <b>वही नंबर</b> लगता है।', f1k: 'तीन लेज़र चलाएँ ({m}/3)', f1ok: 'बिल्कुल ऐसे ही!',
    tk: 'लेज़र से जाँचें, फिर टुकड़े रखें', ok: 'सही!',
    mkt: 'रखना और जाँचना', mkb: 'नीचे से <b>टुकड़ा चुनें</b> और खाने पर <b>टैप</b> करके रखें। फिर टैप करने से घूमता है (／→＼), फिर × («खाली»), और एक बार और से मिटता है। सब रख दें तो <b>जाँचें</b> दबाएँ। गलती पर 5 लेज़र जुड़ती हैं।', mkk: '× भी लगाएँ और दो दर्पण रखें',
    oH: 'ब्लॉक से टकराकर रुक गई', oR: 'अपने ही उत्सर्जक पर लौट आई', oS: 'सीधी पार हो गई: इस लाइन में कोई टुकड़ा नहीं', oB: 'दर्पण ने उसे उसी नंबर वाले उत्सर्जक की ओर मोड़ा',
    oSp: 'आधे दर्पण ने उसे दो में बाँट दिया', oC: 'रंगीन दर्पण ने रास्ते में उसे रंग दिया', oT: 'एकतरफ़ा दर्पण से पीछे से टकराकर सीधे आर-पार निकल गई',
    wr: 'कुछ ठीक नहीं है। लेज़र से थोड़ा और जाँचें', finB: 'नियम इतने ही हैं। स्टेज 1 से शुरू करें और पहली लेज़र चलाएँ।' },
  ar: { intro: 'ما «بريزماتيكا»؟', origin: 'من لعبة استنتاج بريطانية من السبعينيات', players: 'لاعب واحد', time: '2–10 دقائق لكل لغز',
    hist: 'لعبة الاستنتاج التي تُرسل فيها أشعة إلى صندوق وتُعرف محتوياته من أماكن خروجها ابتُكرت في بريطانيا في السبعينيات. «بريزماتيكا» مشتقة منها: المختبئ هنا مرايا وكتل. الجواب دائمًا واحد.',
    win: 'أطلق الليزر من البواعث على الحافة، ومن مكان خروجه ولونه ضع كل قطعة مخفية في اتجاهها الصحيح. كلما قلّ الليزر المستخدم زادت ★.',
    cult: 'عُرضت لافتة النيون لأول مرة في باريس عام 1910: يتوهج الغاز في أنبوب زجاجي بالكهرباء. وُلد الليزر عام 1960، واليوم توجّه المرايا ضوءه في كل مكان، من قارئات الباركود إلى الألياف الضوئية.',
    f1t: 'أطلق ليزرًا', f1b: '<b>المس باعثًا</b> على الحافة فيمضي الليزر مستقيمًا. الباعث الذي يخرج منه يحمل <b>الرقم نفسه</b> الذي دخل منه.', f1k: 'أطلق ثلاثة ليزرات ({m}/3)', f1ok: 'هكذا تمامًا!',
    tk: 'افحص بالليزر ثم ضع القطع', ok: 'صحيح!',
    mkt: 'الوضع والتحقق', mkb: '<b>اختر قطعة</b> في الأسفل ثم <b>المس</b> خانة لوضعها. المس مرة أخرى لتدويرها (／→＼)، ثم لعلامة × («فارغة»)، ومرة أخرى للمسح. بعد وضع الكل اضغط <b>تحقّق</b>. الخطأ يضيف 5 ليزرات.', mkk: 'استخدم × أيضًا، وضع المرآتين',
    oH: 'اصطدم بكتلة وتوقف', oR: 'ارتد إلى الباعث الذي خرج منه', oS: 'مرّ مستقيمًا: لا قطع على هذا الخط', oB: 'حرفته مرآة نحو الباعث ذي الرقم نفسه',
    oSp: 'قسمته مرآة نصف شفافة إلى اثنين', oC: 'صبغته مرآة ملونة في الطريق', oT: 'أصاب مرآة أحادية الاتجاه من الخلف ومرّ مستقيمًا',
    wr: 'هناك خطأ. افحص قليلًا بعد بالليزر', finB: 'هذه كل القواعد. ابدأ من المرحلة 1 وأطلق أول ليزر.' },
};
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', play: 'ステージで遊ぶ', step: 'ステップ', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
  en: { prev: 'Back', next: 'Next', close: 'Close', again: 'Try again', demo: 'Example', turn: 'Your turn', replay: 'Watch the example', finT: 'You’re ready!', play: 'Play the stages', step: 'Step', hist: 'History', winL: 'How to win', cultL: 'Culture', originL: 'Origin', playersL: 'Players', timeL: 'Time per puzzle' },
  zh: { prev: '上一步', next: '下一步', close: '关闭', again: '再试一次', demo: '示范', turn: '轮到你了', replay: '看示范', finT: '准备好了！', play: '去闯关', step: '步骤', hist: '历史', winL: '胜利条件', cultL: '文化', originL: '起源', playersL: '人数', timeL: '每题时长' },
  'zh-TW': { prev: '上一步', next: '下一步', close: '關閉', again: '再試一次', demo: '示範', turn: '輪到你了', replay: '看示範', finT: '準備好了！', play: '去闖關', step: '步驟', hist: '歷史', winL: '勝利條件', cultL: '文化', originL: '起源', playersL: '人數', timeL: '每題時間' },
  ko: { prev: '이전', next: '다음', close: '닫기', again: '다시 하기', demo: '시범', turn: '내 차례', replay: '시범 보기', finT: '준비 완료!', play: '스테이지 하러 가기', step: '단계', hist: '역사', winL: '승리 조건', cultL: '문화', originL: '기원', playersL: '인원', timeL: '한 문제 시간' },
  es: { prev: 'Atrás', next: 'Siguiente', close: 'Cerrar', again: 'Otra vez', demo: 'Ejemplo', turn: 'Tu turno', replay: 'Ver el ejemplo', finT: '¡Listo!', play: 'Jugar las fases', step: 'Paso', hist: 'Historia', winL: 'Cómo ganar', cultL: 'Cultura', originL: 'Origen', playersL: 'Jugadores', timeL: 'Tiempo por reto' },
  fr: { prev: 'Retour', next: 'Suivant', close: 'Fermer', again: 'Réessayer', demo: 'Exemple', turn: 'À vous', replay: 'Voir l’exemple', finT: 'Vous êtes prêt !', play: 'Jouer les niveaux', step: 'Étape', hist: 'Histoire', winL: 'Comment gagner', cultL: 'Culture', originL: 'Origine', playersL: 'Joueurs', timeL: 'Durée par défi' },
  pt: { prev: 'Voltar', next: 'Próximo', close: 'Fechar', again: 'De novo', demo: 'Exemplo', turn: 'Sua vez', replay: 'Ver o exemplo', finT: 'Tudo pronto!', play: 'Jogar as fases', step: 'Passo', hist: 'História', winL: 'Como vencer', cultL: 'Cultura', originL: 'Origem', playersL: 'Jogadores', timeL: 'Tempo por desafio' },
  de: { prev: 'Zurück', next: 'Weiter', close: 'Schließen', again: 'Nochmal', demo: 'Vorführung', turn: 'Du bist dran', replay: 'Vorführung ansehen', finT: 'Bereit!', play: 'Zu den Stufen', step: 'Schritt', hist: 'Geschichte', winL: 'So gewinnt man', cultL: 'Kultur', originL: 'Herkunft', playersL: 'Spieler', timeL: 'Zeit pro Rätsel' },
  ru: { prev: 'Назад', next: 'Далее', close: 'Закрыть', again: 'Ещё раз', demo: 'Пример', turn: 'Ваш ход', replay: 'Смотреть пример', finT: 'Всё готово!', play: 'К уровням', step: 'Шаг', hist: 'История', winL: 'Как победить', cultL: 'Культура', originL: 'Происхождение', playersL: 'Игроки', timeL: 'Время на задачу' },
  tr: { prev: 'Geri', next: 'İleri', close: 'Kapat', again: 'Tekrar dene', demo: 'Örnek', turn: 'Sıra sende', replay: 'Örneği izle', finT: 'Hazırsın!', play: 'Aşamalara git', step: 'Adım', hist: 'Tarih', winL: 'Nasıl kazanılır', cultL: 'Kültür', originL: 'Köken', playersL: 'Oyuncular', timeL: 'Bulmaca başına süre' },
  id: { prev: 'Kembali', next: 'Lanjut', close: 'Tutup', again: 'Coba lagi', demo: 'Contoh', turn: 'Giliranmu', replay: 'Lihat contoh', finT: 'Kamu siap!', play: 'Main tahapnya', step: 'Langkah', hist: 'Sejarah', winL: 'Cara menang', cultL: 'Budaya', originL: 'Asal', playersL: 'Pemain', timeL: 'Waktu per teka-teki' },
  hi: { prev: 'पीछे', next: 'आगे', close: 'बंद करें', again: 'फिर से', demo: 'उदाहरण', turn: 'आपकी बारी', replay: 'उदाहरण देखें', finT: 'आप तैयार हैं!', play: 'स्टेज खेलें', step: 'चरण', hist: 'इतिहास', winL: 'जीत कैसे', cultL: 'संस्कृति', originL: 'उद्गम', playersL: 'खिलाड़ी', timeL: 'प्रति पहेली समय' },
  ar: { prev: 'السابق', next: 'التالي', close: 'إغلاق', again: 'أعد المحاولة', demo: 'مثال', turn: 'دورك', replay: 'شاهد المثال', finT: 'أنت جاهز!', play: 'العب المراحل', step: 'الخطوة', hist: 'التاريخ', winL: 'طريقة الفوز', cultL: 'الثقافة', originL: 'الأصل', playersL: 'اللاعبون', timeL: 'وقت اللغز' },
};
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const w = (k, o) => { let s = (W[A.LANG] || W.en)[k] || W.en[k]; if (o) s = s.replace(/\{(\w+)\}/g, (_, x) => o[x] != null ? o[x] : ''); return s; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
const T = (k, o) => A.t(k, o);
/* the boxes of the pages: d = the example (o: the lasers it fires, the first one shows the page's piece at work), u = the player's
   box. Every box is pinned down by its full probe (tools/test.js), and the example's lasers alone already settle it. 5×5: ports 0–4 top
   (left→right), 5–9 right, 10–14 bottom (right→left), 15–19 left (bottom→top). a: [cell, code] (engine codes: 1 ／ 2 ＼ 3 block,
   4/5 half mirror ／＼, +8 pink +16 cyan +24 yellow; one-way mirror 6/7 ／＼ silvered on the upper face, 14/15 on the lower). */
const PZ = {
  fire: { d: { w: 5, h: 5, a: [[12, 1]], o: [1, 2, 7] }, u: { w: 5, h: 5, a: [[18, 2]] } },
  m: { d: { w: 5, h: 5, a: [[11, 2]], o: [1, 2, 4] }, u: { w: 5, h: 5, a: [[6, 1]] } },
  mark: { d: { w: 5, h: 5, a: [[12, 1], [14, 1]], o: [10, 2, 3] }, u: { w: 5, h: 5, a: [[10, 1], [16, 2]] } },
  b: { d: { w: 5, h: 5, a: [[12, 3], [14, 1]], o: [4, 7, 12] }, u: { w: 5, h: 5, a: [[7, 1], [17, 3]] } },
  s: { d: { w: 5, h: 5, a: [[18, 4]], o: [3, 2, 14] }, u: { w: 5, h: 5, a: [[13, 1], [15, 4]] } },
  c: { d: { w: 5, h: 5, a: [[4, 9], [10, 18]], o: [19, 0, 3] }, u: { w: 5, h: 5, a: [[2, 18], [15, 9]] } },
  // the one-way mirror (2026-12-09): fired from below it passes the back and comes out on top; fired back from the top it meets the face
  // and turns left — not the way it came; from the right it passes the back again
  o: { d: { w: 5, h: 5, a: [[12, 6]], o: [12, 2, 7] }, u: { w: 5, h: 5, a: [[13, 7], [11, 2]] } },
  hero: { w: 6, h: 6, a: [[11, 2], [25, 4], [31, 1], [32, 10]], o: [18, 13, 15, 11, 0, 3, 5] },
};
// pages: t/b/k/ok = word keys (W) or, for the pieces, the game's own words (rule.x / rule.x.l)
const PAGES = [
  { id: 'intro' },
  { id: 'fire', t: 'f1t', b: 'f1b', k: 'f1k', ok: 'f1ok', sc: 'cyan' },
  { id: 'm', r: 'm', sc: 'magenta' },
  { id: 'mark', t: 'mkt', b: 'mkb', k: 'mkk', ok: 'ok', sc: 'lime' },
  { id: 'b', r: 'b', sc: 'amber' }, { id: 's', r: 's', sc: 'violet' }, { id: 'c', r: 'c', sc: 'ice' },
  { id: 'o', r: 'o', sc: 'magenta' },
  { id: '_finish' },
];
const pt = P => P.r ? T('rule.' + P.r) : w(P.t), pb = P => P.r ? T('rule.' + P.r + '.l') : w(P.b), pk = (P, o) => P.r ? w('tk') : w(P.k, o), pok = P => P.r ? w('ok') : w(P.ok);
const STORE = 'aicoding-neonmirror-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// what a laser did, in words (the course tells what the stages leave to the player to read)
function outcome(P, shot) {
  const r = HE.fire(P, shot.p);
  return !r.outs.length ? w('oH') : r.outs.length > 1 ? w('oSp') : r.outs[0][1] ? w('oC') : r.outs[0][0] === shot.p ? w('oR') : r.thru && !r.bends ? w('oT') : r.bends ? w('oB') : w('oS');
}

/* the view: a stage with the real board on one side (on PC the left half of the dialog, on phones between the text and the task),
   the words on the other, the steps as a line of dots. Every board page first SHOWS (a ghost fingertip sends the rays and sets
   the marks; the page's lamp glows first), then hands another box over (「あなたの番」). */
let page = 0, gen = 0, live = null, built = false, dir = 1, hero = null;
const R = {};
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
  // a press that lands just after the page turned by itself (a solved box moves on after 2.4 s) is not taken as a second 「次へ」
  R.prev.onclick = () => { if (Date.now() - goT > 700) go(page - 1); }; R.next.onclick = () => { if (Date.now() - goT > 700) go(page + 1); }; R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live) runDemo(P, gen); };
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { fitText(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
let fitW = 0;
function fitText() {
  if (!R.root || getComputedStyle(R.copy).display !== 'contents') { if (R.root) R.root.style.removeProperty('--txh'); fitW = 0; return; }
  const wd = R.head.clientWidth; if (!wd || wd === fitW) return; fitW = wd;
  const pr = document.createElement('div'); pr.className = 'hfr-head'; pr.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${wd}px;height:auto`;
  R.root.appendChild(pr); let mx = 0;
  PAGES.forEach((P, i) => { if (!P.t && !P.r) return; pr.innerHTML = headHtml(P, i); mx = Math.max(mx, pr.offsetHeight); });
  pr.remove(); R.root.style.setProperty('--txh', mx + 'px');
}
const two = i => String(i).padStart(2, '0');
function headHtml(P, i) { return `<div class="hfr-num" aria-hidden="true">${two(i + 1)}</div><h2>${P.r ? `<i class="hfr-ric">${A.RULE_IC[P.r] || ''}</i>` : ''}${TW(pt(P))}</h2><div class="hfr-body">${TW(pb(P))}</div>`; }
// (2026-12-09 ユーザー「数字の一桁目が暗すぎる」) the scene's sky colours start the gradient and are night-dark on the dark page: every stop is
// lifted toward white until it reads (relative luminance ≥ .42), keeping its hue
const lum = v => { const f = x => { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]); };
const lift = v => { let k = 0, w = v; while (lum(w) < .42 && k < 1) { k += .05; w = v.map(x => x + (255 - x) * k); } return w; };
const inkGrad = () => { const c = HB.stops(0, page).map(v => `rgb(${lift(v).map(x => Math.round(x)).join(',')})`); return `linear-gradient(90deg,${c.join(',')})`; };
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
  R.mode.hidden = P.id === 'intro' || P.id === '_finish'; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<path d="M2 15h10V3"/><path d="M7 20 17 10"/><path d="M12 15h10" stroke-dasharray="1.6 1.8"/>'], ['cult', u('cultL'), w('cult'), '<path d="M3 16c2-7 4-7 6 0s4 7 6 0 4-6 6-2"/><path d="M3 20h18"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    heroBoard(my, false);
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(w('finB'))}</p></div><div class="hfr-fin"><button type="button" class="go" data-act="play">${esc(u('play'))}</button><button type="button" data-act="close">${esc(u('close'))}</button></div>`;
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    heroBoard(my, true);
  } else {
    R.head.innerHTML = headHtml(P, page);
    const solve = P.id !== 'fire';
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.6"/><path d="M2 12h6.4"/><path d="M15.6 12H22" stroke-dasharray="1.6 1.8"/></svg><span class="hfr-qt">${TW(esc(pk(P, { m: 0 })))}</span>${solve ? `<button type="button" class="hfr-ck" disabled><span></span><sup class="num"></sup></button>` : ''}</div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    const ck = R.tk.querySelector('.hfr-ck'); if (ck) { ck.firstElementChild.textContent = T('g.check'); ck.onclick = () => check(P, my); }
    startBoard(P, my, !!d[P.id]);
  }
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  fitText(); R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
}
let goT = 0;
function go(i) { if (i < 0 || i >= PAGES.length || i === page) return; goT = Date.now(); dir = Math.sign(i - page) * (document.documentElement.lang === 'ar' ? -1 : 1); page = i; render(); }
function say(msg, cls) { const f = R.tk.querySelector('.hfr-fb'); if (!f) return; const s = f.firstElementChild; s.className = cls || ''; s.innerHTML = msg ? TW(esc(msg)) : ''; f.classList.toggle('on', !!msg); }
function setMode(m) { R.mode.dataset.m = m; R.mode.querySelector('b').textContent = u(m); R.replay.hidden = m !== 'turn'; if (live) requestAnimationFrame(() => live && live.b.resize()); }
// the check button: ready when the marks are as many as the holes; its number counts them
function ckState() {
  const ck = R.tk && R.tk.querySelector('.hfr-ck'); if (!ck || !live) return;
  const m = live.b.marked(), n = live.P.n, on = !demoOn && !live.b.cleared;
  ck.disabled = !on || m !== n; ck.classList.toggle('ready', on && m === n); ck.lastElementChild.textContent = m + '/' + n;
}
// the fire page: the task line counts the rays sent
function countLine(P) { const q = R.tk.querySelector('.hfr-qt'); if (q && live) q.innerHTML = TW(esc(pk(P, { m: Math.min(3, live.b.state.shots.length) }))); }

// ---------------------------------------------------------- the board of a page
let demoOn = false;
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
// the largest cell of the course's board: never less than a third of the stage (shared/pcscale.js RuleBoard), so small examples fill it
const RBC = cap => window.RuleBoard ? RuleBoard.cell(R.board, cap) : cap || 96;
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } if (hero) { hero.b.destroy(); hero = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><div class="pkit hfr-kit" role="toolbar"></div><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  // on a phone the board keeps only the room the 「お手本」 chip and the 「お手本を見る」 button really take
  const narrow = () => matchMedia('(max-width:760px)').matches;
  const b = HB.create(cv, { mini: true, get cellMax() { return RBC(innerWidth <= 760 ? 96 : 120 * ((window.PCZ && PCZ.k) || 1)); },   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) RuleBoard: the board fills the stage */ topGap: () => narrow() ? (R.mode.offsetTop + R.mode.offsetHeight + 2 || 42) : 60, topGapW: () => narrow() ? Math.max(R.mode.offsetLeft + R.mode.offsetWidth, R.replay.hidden ? 0 : R.stage.clientWidth - R.replay.offsetLeft) : 0, botGap: () => kitGap(), theme: P.sc || 'cyan', sound: SND, haptics: () => !demoOn && A.DB.vib,
    tool: () => R.tool, guide: () => A.DB.guide !== false,
    onMove: (st, ev) => {
      if (!live || gen !== my) return;
      if (ev.type === 'shot') { if (!demoOn) say(outcome(live.P, ev.shot)); if (P.id === 'fire') { countLine(P); if (!demoOn && st.shots.length >= 3) win(P, my); } }
      else if (ev.type === 'full' && !demoOn) say(T('g.full', { k: T('k.' + ev.k), n: live.P.inv[ev.k] || 0 }), 'ng');
      else if (ev.type === 'used' && !demoOn) say(T('g.used'));
      else if (ev.type === 'mark' && !demoOn) { const n = live.P.n, m = live.b.marked(); if (m === n) say(T('g.ready')); else if (R.tk.querySelector('.hfr-fb span').className === 'ng') say('');
        // the chosen kind is all placed: the kit moves on to a kind still to place
        if (ev.v && ev.v !== HE.XMARK && live.b.placedOf(R.tool) >= (live.P.inv[R.tool] || 0)) { const nx = live.P.kit.find(k => live.b.placedOf(k) < (live.P.inv[k] || 0)); if (nx) R.tool = nx; } }
      kitDraw(); ckState(); } });
  live = { b, P: HE.parse(PZ[P.id].d), page: P };
  R.tool = live.P.kit[0];
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); if (cleared) turn(P, my); else runDemo(P, my); });
}
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id].u); R.tool = live.P.kit[0]; kitBuild(); live.b.load(live.P); kitDraw(); /* the counts again once the new box is in (kitBuild read the example's marks) */ setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  if (P.id === 'fire') countLine(P);
  ckState();
}
function win(P, my) {
  if (gen !== my) return;
  mark(P.id); say(pok(P), 'ok');
  const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
  setTimeout(() => { if (gen === my && page === PAGES.indexOf(P)) go(page + 1); }, P.id === 'fire' ? 2000 : 3200);
}
function check(P, my) {
  if (!live || demoOn || live.b.cleared || live.b.busy) return;
  if (live.b.marked() !== live.P.n) return;
  const r = HE.check(live.P, live.b.state.marks);
  if (!r.ok) { live.b.shake(); if (A.SND.wrong) A.SND.wrong(); say(w('wr'), 'ng'); return; }
  live.b.reveal('win'); ckState(); win(P, my);
}
/* the example: the page's lamp glows, the fingertip taps it, the light answers (and the words say what it did); the other rays
   follow, then the fingertip marks the holes (on the marks page an × too) and the box opens to show the light's true ways */
async function tap(x, y, alive) {
  finger([x, y], true); await sleep(300); if (!alive()) return false;
  finger([x, y], false, true); await sleep(170); if (!alive()) return false;
  finger([x, y], false, false); return true;
}
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false; R.tk.querySelector('.hfr-again').hidden = true;
  const D = PZ[P.id].d; live.P = HE.parse(D); R.tool = live.P.kit[0]; kitBuild(); live.b.load(live.P); kitDraw(); finger(null); ckState();
  if (P.id === 'fire') countLine(P);
  const b = live.b, Pz = live.P;
  await sleep(600); if (!alive()) return;
  for (let i = 0; i < D.o.length; i++) {
    const p = D.o[i];
    if (i === 0 && P.r) { b.showHint({ kind: 'port', p }); await sleep(1100); if (!alive()) return; b.clearHint(); }
    const [x, y] = b.localPort(p); if (!(await tap(x, y, alive))) return;
    const shot = b.fire(p, 'demo'); finger(null);
    await sleep(1250); if (!alive()) return;
    if (shot) say(outcome(Pz, shot), i === 0 && P.r ? 'ok' : '');
    await sleep(i === 0 ? 1600 : 900); if (!alive()) return;
  }
  if (P.id === 'fire') { await sleep(900); if (!alive()) return; return turn(P, my); }
  // the pieces: on the placing page the whole tap cycle first on a cell the lasers proved empty (／ → ＼ → ×), then each piece —
  // its kind chosen in the kit, a tap, and a second tap when it faces the other way
  if (P.id === 'mark') { const kn = HE.known(Pz, obsOf(b), 4000); const e = kn ? [...kn.cells.keys()].find(c => kn.cells[c] === 0) : -1;
    if (e >= 0) { const [x, y] = b.localCell(e); for (const v of [1, 2, HE.XMARK]) { if (!(await tap(x, y, alive))) return; b.mark(e, v, 'force'); await sleep(420); if (!alive()) return; } await sleep(300); if (!alive()) return; } }
  for (const [c, v] of Pz.A) {
    const k = HE.kindOf(v), codes = HE.KIND_CODES[k];
    if (R.tool !== k) { const kb = R.board.querySelector(`.hfr-kit [data-k="${k}"]`); if (kb) { const br = kb.getBoundingClientRect(), bb = R.board.getBoundingClientRect(); if (!(await tap(br.left + br.width / 2 - bb.left, br.top + br.height / 2 - bb.top, alive))) return; } R.tool = k; kitDraw(); await sleep(260); if (!alive()) return; }
    const [x, y] = b.localCell(c);
    for (let i = 0; i <= codes.indexOf(v); i++) { if (!(await tap(x, y, alive))) return; b.mark(c, codes[i], 'force'); await sleep(i < codes.indexOf(v) ? 360 : 80); if (!alive()) return; }
    finger(null); kitDraw(); await sleep(460); if (!alive()) return; }
  say(T('g.ready')); await sleep(900); if (!alive()) return;
  b.reveal('show'); await sleep(3600); if (!alive()) return;
  turn(P, my);
}
const obsOf = b => { const o = []; b.state.shots.forEach(s => HE.addObs(o, b.puzzle, s.p, s)); return o; };
// where the kit goes: a column at the side when the stage is wide enough that the square board leaves room beside it (phones: the stage
// is a wide strip between the words and the task), else a row under the board (the board's bottom gap keeps the room for it)
function kitGap() {
  const k = R.board && R.board.querySelector('.hfr-kit'), pad = matchMedia('(max-width:760px)').matches ? 4 : 10;
  if (!k || k.hidden || !k.childElementCount) return pad;
  k.classList.remove('side'); const kw = k.offsetWidth, kh = k.offsetHeight;
  const W = R.board.clientWidth, H = R.board.clientHeight, n = k.childElementCount;
  // the side column: the kit's buttons one under another at the right; the board (square) gives up just the width the column takes on
  // each side (a smaller bottom gap than the row under it would take, so the board stays bigger)
  const colW = 66, colH = n * 74 + 10, top = R.mode && !R.mode.hidden ? R.mode.offsetTop + R.mode.offsetHeight : 0;
  const bSide = Math.min(H - Math.max(top, pad) - pad, W - 2 * (colW + 8)), bRow = H - Math.max(top, pad) - kh - 8 - pad;
  if (bSide > bRow && colH <= H - top - 8) { k.classList.add('side'); return Math.max(pad, H - Math.max(top, pad) - bSide); }
  return kh + 8 + pad;
}
// the kit under the page's board: one button per kind in the box (the count placed / in the box); the chosen kind glows
function kitBuild() {
  const el = R.board && R.board.querySelector('.hfr-kit'); if (!el || !live) return;
  const kit = live.P.kit; if (!kit.includes(R.tool)) R.tool = kit[0];
  el.innerHTML = kit.map(k => `<button type="button" data-k="${k}" aria-label="${esc(T('k.' + k))}">${A.KIT_IC[k]}<span class="kn">${esc(T('k.' + k))}</span><b class="num"></b></button>`).join('');
  el.classList.toggle('one', kit.length === 1); el.classList.toggle('many', kit.length >= 4); el.hidden = live.page.id === 'fire';   // the first page only fires
  el.querySelectorAll('[data-k]').forEach(bt => { bt.onclick = () => { if (demoOn) return; R.tool = bt.dataset.k; live.b.picked(); kitDraw(); }; });
  kitDraw(); requestAnimationFrame(() => { if (!live) return; live.b.resize();
    // a long name (片面ミラー, Einwegspiegel …) shrinks to fit its button, as in the game's own kit
    // (in the side column a name that still does not fit at the smallest size goes back to wrapping, between words)
    el.querySelectorAll('.kn').forEach(n => { n.style.fontSize = ''; n.style.whiteSpace = 'nowrap'; let f = parseFloat(getComputedStyle(n).fontSize); const f0 = f;
      while (n.scrollWidth > n.clientWidth + 1 && f > 10.5) { f -= .5; n.style.fontSize = f + 'px'; }
      if (n.scrollWidth > n.clientWidth + 1 && el.classList.contains('side')) { n.style.whiteSpace = ''; n.style.fontSize = f0 + 'px'; } }); });
}
function kitDraw() {
  const el = R.board && R.board.querySelector('.hfr-kit'); if (!el || !live || !live.b.state) return;
  el.querySelectorAll('[data-k]').forEach(bt => { const k = bt.dataset.k, n = live.P.inv[k] || 0, m = live.b.placedOf(k);
    bt.classList.toggle('on', k === R.tool); bt.classList.toggle('full', m >= n); bt.querySelector('b').textContent = m + '/' + n; });
}
function finger(p, appear, down) {
  const f = R.board.querySelector('.hfr-finger'); if (!f) return;
  if (!p) { f.classList.remove('on', 'dn'); return; }
  f.style.transform = `translate(${p[0]}px,${p[1]}px)`; f.classList.add('on'); f.classList.toggle('dn', !!down);
}
// the intro's and the finish's picture: a box that sends its rays by itself (silent), opens to show the holes and starts again
function heroBoard(my, fin) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = R.board.querySelector('canvas'), Pz = HE.parse(PZ.hero);
  const b = HB.create(cv, { mini: true, passive: true, get cellMax() { return RBC(0); }, theme: fin ? 'magenta' : 'cyan', sound: null });
  hero = { b };
  const ok = () => gen === my && hero && hero.b === b;
  const loop = async () => {
    if (!ok()) return; b.load(Pz); await sleep(700);
    for (const p of PZ.hero.o) { if (!ok()) return; b.fire(p, 'demo'); await sleep(fin ? 900 : 1500); }
    for (const [c, v] of Pz.A) { if (!ok()) return; b.mark(c, v, 'force'); await sleep(400); }
    if (!ok()) return; b.reveal('show'); await sleep(5200); loop();
  };
  requestAnimationFrame(() => { if (gen !== my) return; loop(); });
}
function playNow() { close(0, () => { const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } }); }
function open(p) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; histOpen(); requestAnimationFrame(() => wrap.classList.add('on'));
  if (!built) build();
  dir = 1; page = Math.max(0, Math.min(PAGES.length - 1, p | 0)); render();
}
// history (2026-12-04 ユーザー「戻るボタンが効かない」): the rules course is a layer with its own history entry, like the dialogs — the
// browser's back (the iPhone's edge swipe) closes it and nothing else (before, the screen under it changed while it stayed open, or
// the page was left from home); ✕ / the backdrop / Esc take the entry off again. then: what to do once the entry is gone (a screen
// it opens is pushed on the right entry — a back still on its way would take that new entry off instead)
let rHist = false, rId = '', rSkip = 0, rThen = null;
function histOpen() {
  if (rHist) return;
  try {
    rId = 'rl' + Date.now(); const st = history.state || {}, mw = document.getElementById('mw');
    // opened from a dialog that has just closed (the result card's 「ルール」): its entry, still there, becomes the course's
    if (st.hfModal && mw && mw.hidden) { const s2 = Object.assign({}, st, { hfRules: rId, mTop: rId }); delete s2.hfModal; history.replaceState(s2, ''); }
    else history.pushState(Object.assign({}, st, { hfRules: rId, mTop: rId }), '');
    rHist = true;
  } catch (e) {}
}
function runThen() { const f = rThen; rThen = null; if (f) f(); }
function close(how, then) {
  gen++; stopBoard(); const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true;
  const had = rHist; rHist = false; rThen = typeof then === 'function' ? then : null;
  if (how !== 'pop' && had && history.state && history.state.hfRules === rId) { rSkip = Date.now(); history.back(); setTimeout(runThen, 700); }
  else runThen();
}
addEventListener('popstate', e => {
  if (rSkip) { const t = rSkip; rSkip = 0; if (Date.now() - t < 1500) { e.stopImmediatePropagation(); runThen(); return; } }   // our own back (time-bounded: never left waiting)
  if (!rHist || (history.state && history.state.hfRules === rId)) return;
  if (visible()) { e.stopImmediatePropagation(); close('pop'); } else rHist = false;
}, true);
function visible() { const wr = $('#rulesWrap'); return wr && !wr.hidden; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
document.addEventListener('keydown', e => {
  if (!visible() || e.altKey || e.ctrlKey || e.metaKey) return;
  const rtl = document.documentElement.lang === 'ar';
  if (e.key === 'Escape') { e.preventDefault(); close(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.NeonMirrorRules = { open, close, get page() { return page; }, get live() { return live; }, PZ, PAGES };
})();
