/* にょろろんアナゴン — the rule course (the frame of ひとふでライン's course: a stage with the real board on one side, the words on the other,
   steps as a line of dots): what it is (Hamiltonian paths, the Icosian game), stretch, fill everything (and tap the body to go
   back), pipes, one-way floors, straight / corner floors, rugs, snacks, and the finish. Every page's board is the real board
   (board.js, mini); each is first shown by an example (a ghost fingertip leads the character along an answer), then handed over. */
(function () {
'use strict';
const A = window.NobiApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'にょろろんアナゴンとは', origin: '19世紀・数学（ハミルトン路）', players: '1人', time: '1問 30秒〜5分',
    hist: 'マス目を1回ずつ全部通る道は、数学で「ハミルトン路」と呼ばれます。1857年、数学者ハミルトンは正十二面体の頂点を1回ずつめぐる「イコシアン・ゲーム」を考えました。',
    win: '顔から指でなぞって体をのばし、床のマスを<b>全部うめたら</b>クリア。壁や自分の体の上には進めません。',
    cult: '体がのびていくキャラのゲームは1976年のアーケードゲームから始まり、1997年には携帯電話に入って世界中で遊ばれるようになりました。',
    mt: 'のばしてみよう', mb: '顔から指でなぞると<b>体がのびます</b>。PCはドラッグか矢印キーでも。', mk: '部屋を全部うめよう', mok: 'できました！',
    ft: '全部うめる', fb: '<b>床を全部うめたら</b>クリア。行き止まりになったら<b>体をタップ</b>すると、そこまで戻れます。来た道へ戻ると一手戻ります。', fk: 'ブロックをよけて全部うめよう', fok: 'お見事！',
    pt: 'どかん', pb: 'どかんに入ると、<b>同じ色のどかん</b>から出てきます。', pk: 'どかんを通って下の部屋もうめよう', pok: 'どかんを使いこなしました！',
    at: '一方通行', ab: '矢印の床は<b>矢印の向きにまっすぐ</b>通ります。', ak: '矢印に気をつけて全部うめよう', aok: '矢印の向きどおり！',
    st: 'まっすぐ・まがり', sb: '<b>十字の床</b>はまっすぐ通りぬけ、<b>角の床</b>では曲がります。', sk: '十字の床をまっすぐ通ろう', sok: 'まっすぐ通れました！',
    rt: 'じゅうたん', rb: 'じゅうたんに乗ったら、<b>全部うめるまで降りられません</b>。', rk: 'じゅうたんを一気にうめよう', rok: 'ふかふか、全部うまりました！',
    nt: 'おやつ', nb: 'おやつは<b>番号の順</b>に食べます。1の次に2。', nk: '1から順に食べて全部うめよう', nok: 'ごちそうさま！',
    ng: '行き止まり。もう一度やってみよう' },
  en: { intro: 'What is Nyororon Anagon?', origin: '19th c. · mathematics (Hamiltonian path)', players: '1 player', time: '30 s–5 min a puzzle',
    hist: 'A path that visits every cell exactly once is called a Hamiltonian path. In 1857 the mathematician William Rowan Hamilton devised the Icosian game: a tour visiting each corner of a dodecahedron once.',
    win: 'Drag from the face to stretch the body and <b>fill every floor cell</b>. You can’t move onto walls or your own body.',
    cult: 'Games with a character whose body keeps growing began with an arcade game in 1976, and from 1997 they were played all over the world on mobile phones.',
    mt: 'Stretch it', mb: 'Drag from the face and <b>the body stretches</b>. On a PC, drag or use the arrow keys.', mk: 'Fill the whole room', mok: 'Done!',
    ft: 'Fill it all', fb: 'Clear the room by <b>filling every floor cell</b>. Stuck? <b>Tap the body</b> to go back to that spot. Moving back the way you came takes one step back.', fk: 'Go round the block and fill everything', fok: 'Well done!',
    pt: 'Pipes', pb: 'Step into a pipe and come out of <b>the pipe of the same colour</b>.', pk: 'Go through the pipe and fill the lower room too', pok: 'Pipe master!',
    at: 'One-way', ab: 'Cross an arrow floor <b>straight, in the arrow’s direction</b>.', ak: 'Mind the arrow and fill everything', aok: 'Just as the arrow says!',
    st: 'Straight & turn', sb: 'Go straight across a <b>cross floor</b>, and turn on a <b>corner floor</b>.', sk: 'Cross the cross floor straight', sok: 'Straight through!',
    rt: 'Rugs', rb: 'Once on a rug, <b>you can’t step off until it is filled</b>.', rk: 'Fill the rug in one go', rok: 'All snug and filled!',
    nt: 'Snacks', nb: 'Eat the snacks <b>in number order</b>: 1, then 2.', nk: 'Eat from 1 and fill everything', nok: 'Yum!',
    ng: 'Stuck. Try again' },
  zh: { intro: '什么是扭扭阿纳贡？', origin: '19世纪·数学（哈密顿路径）', players: '1人', time: '每题30秒〜5分钟',
    hist: '每个格子恰好经过一次的路径，在数学上叫“哈密顿路径”。1857年，数学家哈密顿设计了“周游世界游戏”：沿正十二面体的每个顶点各走一次。',
    win: '从脸开始拖动，让身体伸长，<b>填满所有地板</b>就过关。不能走到墙上或自己的身体上。',
    cult: '身体不断变长的角色游戏始于1976年的街机游戏，1997年进入手机后风靡全世界。',
    mt: '伸长看看', mb: '从脸开始拖动，<b>身体就会伸长</b>。电脑上也可以拖动或用方向键。', mk: '把房间填满', mok: '完成了！',
    ft: '全部填满', fb: '<b>填满所有地板</b>就过关。走不通时，<b>点一下身体</b>就能退回到那里。往来的方向走就会退回一步。', fk: '绕开方块全部填满', fok: '太棒了！',
    pt: '管道', pb: '进入管道后，会从<b>同色的管道</b>出来。', pk: '穿过管道，把下面的房间也填满', pok: '管道用得真好！',
    at: '单行道', ab: '箭头地板要<b>沿箭头方向直行</b>通过。', ak: '注意箭头，全部填满', aok: '完全按箭头走！',
    st: '直行·转弯', sb: '<b>十字地板</b>要直行通过，<b>弯角地板</b>要转弯。', sk: '直行通过十字地板', sok: '笔直通过！',
    rt: '地毯', rb: '踩上地毯后，<b>填满之前不能下来</b>。', rk: '一口气填满地毯', rok: '软绵绵地填满了！',
    nt: '点心', nb: '点心要<b>按编号顺序</b>吃：先1后2。', nk: '从1开始吃，全部填满', nok: '吃饱了！',
    ng: '走不通了，再试一次' },
  'zh-TW': { intro: '什麼是扭扭阿納貢？', origin: '19世紀·數學（哈密頓路徑）', players: '1人', time: '每題30秒〜5分鐘',
    hist: '每個格子恰好經過一次的路徑，在數學上叫「哈密頓路徑」。1857年，數學家哈密頓設計了「周遊世界遊戲」：沿正十二面體的每個頂點各走一次。',
    win: '從臉開始拖動，讓身體伸長，<b>填滿所有地板</b>就過關。不能走到牆上或自己的身體上。',
    cult: '身體不斷變長的角色遊戲始於1976年的街機遊戲，1997年進入手機後風靡全世界。',
    mt: '伸長看看', mb: '從臉開始拖動，<b>身體就會伸長</b>。電腦上也可以拖動或用方向鍵。', mk: '把房間填滿', mok: '完成了！',
    ft: '全部填滿', fb: '<b>填滿所有地板</b>就過關。走不通時，<b>點一下身體</b>就能退回到那裡。往來的方向走就會退回一步。', fk: '繞開方塊全部填滿', fok: '太棒了！',
    pt: '管道', pb: '進入管道後，會從<b>同色的管道</b>出來。', pk: '穿過管道，把下面的房間也填滿', pok: '管道用得真好！',
    at: '單行道', ab: '箭頭地板要<b>沿箭頭方向直行</b>通過。', ak: '注意箭頭，全部填滿', aok: '完全按箭頭走！',
    st: '直行·轉彎', sb: '<b>十字地板</b>要直行通過，<b>彎角地板</b>要轉彎。', sk: '直行通過十字地板', sok: '筆直通過！',
    rt: '地毯', rb: '踩上地毯後，<b>填滿之前不能下來</b>。', rk: '一口氣填滿地毯', rok: '軟綿綿地填滿了！',
    nt: '點心', nb: '點心要<b>按編號順序</b>吃：先1後2。', nk: '從1開始吃，全部填滿', nok: '吃飽了！',
    ng: '走不通了，再試一次' },
  ko: { intro: '뇨로롱 아나곤이란?', origin: '19세기·수학(해밀턴 경로)', players: '1명', time: '1문제 30초〜5분',
    hist: '모든 칸을 한 번씩 지나는 길을 수학에서 ‘해밀턴 경로’라고 해요. 1857년 수학자 해밀턴은 정십이면체의 꼭짓점을 한 번씩 도는 ‘이코시안 게임’을 만들었어요.',
    win: '얼굴부터 드래그해 몸을 늘리고 <b>바닥을 모두 채우면</b> 클리어. 벽이나 자기 몸 위로는 갈 수 없어요.',
    cult: '몸이 계속 길어지는 캐릭터 게임은 1976년 아케이드 게임에서 시작해, 1997년 휴대전화에 들어가며 전 세계에서 즐기게 되었어요.',
    mt: '늘려 보자', mb: '얼굴부터 드래그하면 <b>몸이 늘어나요</b>. PC는 드래그나 방향키로도.', mk: '방을 모두 채워요', mok: '성공!',
    ft: '모두 채우기', fb: '<b>바닥을 모두 채우면</b> 클리어. 막히면 <b>몸을 탭</b>해서 거기까지 돌아가요. 온 길로 되돌아가면 한 수 물러나요.', fk: '블록을 피해 모두 채워요', fok: '훌륭해요!',
    pt: '파이프', pb: '파이프에 들어가면 <b>같은 색 파이프</b>로 나와요.', pk: '파이프를 지나 아래 방도 채워요', pok: '파이프 마스터!',
    at: '일방통행', ab: '화살표 바닥은 <b>화살표 방향으로 곧장</b> 지나가요.', ak: '화살표에 주의하며 모두 채워요', aok: '화살표대로!',
    st: '직진·회전', sb: '<b>십자 바닥</b>은 곧장 지나가고, <b>모서리 바닥</b>에서는 꺾어요.', sk: '십자 바닥을 곧장 지나가요', sok: '쭉 지나갔어요!',
    rt: '카펫', rb: '카펫에 올라가면 <b>다 채울 때까지 내려올 수 없어요</b>.', rk: '카펫을 한 번에 채워요', rok: '폭신폭신 다 채웠어요!',
    nt: '간식', nb: '간식은 <b>번호 순서대로</b> 먹어요. 1 다음 2.', nk: '1부터 먹으며 모두 채워요', nok: '잘 먹었습니다!',
    ng: '막혔어요. 다시 해 봐요' },
  es: { intro: '¿Qué es Nyororon Anagon?', origin: 'Siglo XIX · matemáticas (camino hamiltoniano)', players: '1 jugador', time: '30 s–5 min por puzle',
    hist: 'Un camino que pasa una vez por cada casilla se llama camino hamiltoniano. En 1857 el matemático William Rowan Hamilton creó el juego icosiano: recorrer cada vértice de un dodecaedro una sola vez.',
    win: 'Arrastra desde la cara para estirar el cuerpo y <b>llena todo el suelo</b>. No puedes pasar por paredes ni por tu cuerpo.',
    cult: 'Los juegos de un personaje cuyo cuerpo no deja de crecer empezaron con un arcade de 1976 y, desde 1997, se jugaron en móviles de todo el mundo.',
    mt: 'Estírate', mb: 'Arrastra desde la cara y <b>el cuerpo se estira</b>. En PC, arrastra o usa las flechas.', mk: 'Llena toda la sala', mok: '¡Hecho!',
    ft: 'Llénalo todo', fb: 'Superas la sala al <b>llenar todo el suelo</b>. ¿Sin salida? <b>Toca el cuerpo</b> para volver ahí. Volver por donde viniste deshace un paso.', fk: 'Rodea el bloque y llénalo todo', fok: '¡Muy bien!',
    pt: 'Tubos', pb: 'Entras por un tubo y sales por <b>el tubo del mismo color</b>.', pk: 'Pasa por el tubo y llena la sala de abajo', pok: '¡Maestro de tubos!',
    at: 'Sentido único', ab: 'El suelo con flecha se cruza <b>recto, hacia la flecha</b>.', ak: 'Cuidado con la flecha y llénalo todo', aok: '¡Como dice la flecha!',
    st: 'Recto y giro', sb: 'Cruza recto el <b>suelo de cruz</b> y gira en el <b>de esquinas</b>.', sk: 'Cruza recto el suelo de cruz', sok: '¡Todo recto!',
    rt: 'Alfombras', rb: 'Sobre una alfombra <b>no puedes bajar hasta llenarla</b>.', rk: 'Llena la alfombra de una vez', rok: '¡Bien mullida y llena!',
    nt: 'Meriendas', nb: 'Come las meriendas <b>en orden</b>: 1 y luego 2.', nk: 'Come desde el 1 y llénalo todo', nok: '¡Qué rico!',
    ng: 'Sin salida. Inténtalo otra vez' },
  fr: { intro: 'Qu’est-ce que Nyororon Anagon ?', origin: 'XIXe s. · mathématiques (chemin hamiltonien)', players: '1 joueur', time: '30 s à 5 min par énigme',
    hist: 'Un chemin qui passe une fois par chaque case s’appelle un chemin hamiltonien. En 1857, le mathématicien William Rowan Hamilton inventa le jeu icosien : visiter une seule fois chaque sommet d’un dodécaèdre.',
    win: 'Glissez depuis la tête pour étirer le corps et <b>remplissez tout le sol</b>. Impossible de passer sur les murs ou sur son corps.',
    cult: 'Les jeux d’un personnage dont le corps grandit sans cesse sont nés avec un jeu d’arcade en 1976, puis ont conquis le monde sur les téléphones dès 1997.',
    mt: 'Étirez-vous', mb: 'Glissez depuis la tête et <b>le corps s’étire</b>. Sur PC, glissez ou utilisez les flèches.', mk: 'Remplissez toute la salle', mok: 'Réussi !',
    ft: 'Tout remplir', fb: 'La salle est réussie quand <b>tout le sol est rempli</b>. Bloqué ? <b>Touchez le corps</b> pour revenir là. Revenir sur ses pas annule un coup.', fk: 'Contournez le bloc et remplissez tout', fok: 'Bravo !',
    pt: 'Tuyaux', pb: 'On entre dans un tuyau et on sort par <b>le tuyau de même couleur</b>.', pk: 'Passez par le tuyau et remplissez la salle du bas', pok: 'Maître des tuyaux !',
    at: 'Sens unique', ab: 'Un sol fléché se traverse <b>tout droit, dans le sens de la flèche</b>.', ak: 'Attention à la flèche, remplissez tout', aok: 'Comme la flèche l’indique !',
    st: 'Tout droit et virage', sb: 'Traversez une <b>croix</b> tout droit et tournez sur un <b>sol à coins</b>.', sk: 'Traversez la croix tout droit', sok: 'Tout droit !',
    rt: 'Tapis', rb: 'Sur un tapis, <b>impossible d’en sortir avant de l’avoir rempli</b>.', rk: 'Remplissez le tapis d’un coup', rok: 'Moelleux et rempli !',
    nt: 'Goûters', nb: 'Mangez les goûters <b>dans l’ordre</b> : 1 puis 2.', nk: 'Mangez à partir du 1 et remplissez tout', nok: 'Miam !',
    ng: 'Bloqué. Réessayez' },
  pt: { intro: 'O que é Nyororon Anagon?', origin: 'Séc. XIX · matemática (caminho hamiltoniano)', players: '1 jogador', time: '30 s–5 min por enigma',
    hist: 'Um caminho que passa uma vez por cada casa chama-se caminho hamiltoniano. Em 1857, o matemático William Rowan Hamilton criou o jogo icosiano: visitar uma vez cada vértice de um dodecaedro.',
    win: 'Arraste a partir do rosto para esticar o corpo e <b>preencha todo o chão</b>. Não dá para passar por paredes nem pelo próprio corpo.',
    cult: 'Jogos de um personagem cujo corpo não para de crescer começaram num fliperama de 1976 e, a partir de 1997, foram jogados no mundo todo em celulares.',
    mt: 'Estique', mb: 'Arraste a partir do rosto e <b>o corpo estica</b>. No PC, arraste ou use as setas.', mk: 'Preencha a sala toda', mok: 'Pronto!',
    ft: 'Preencher tudo', fb: 'A sala acaba quando <b>todo o chão está preenchido</b>. Sem saída? <b>Toque no corpo</b> para voltar até ali. Voltar pelo caminho de onde veio desfaz um passo.', fk: 'Contorne o bloco e preencha tudo', fok: 'Muito bem!',
    pt: 'Canos', pb: 'Entre num cano e saia pelo <b>cano da mesma cor</b>.', pk: 'Passe pelo cano e preencha a sala de baixo', pok: 'Mestre dos canos!',
    at: 'Mão única', ab: 'O piso com seta é atravessado <b>reto, no sentido da seta</b>.', ak: 'Cuidado com a seta e preencha tudo', aok: 'Como a seta manda!',
    st: 'Reto e curva', sb: 'Atravesse reto o <b>piso em cruz</b> e vire no <b>piso de cantos</b>.', sk: 'Atravesse reto o piso em cruz', sok: 'Direto!',
    rt: 'Tapetes', rb: 'Num tapete, <b>só sai depois de preenchê-lo</b>.', rk: 'Preencha o tapete de uma vez', rok: 'Fofinho e cheio!',
    nt: 'Lanches', nb: 'Coma os lanches <b>na ordem</b>: 1 e depois 2.', nk: 'Coma a partir do 1 e preencha tudo', nok: 'Delícia!',
    ng: 'Sem saída. Tente de novo' },
  de: { intro: 'Was ist Nyororon Anagon?', origin: '19. Jh. · Mathematik (Hamiltonweg)', players: '1 Person', time: '30 s–5 min pro Rätsel',
    hist: 'Ein Weg, der jedes Feld genau einmal besucht, heißt Hamiltonweg. 1857 erfand der Mathematiker William Rowan Hamilton das Icosian-Spiel: jede Ecke eines Dodekaeders genau einmal besuchen.',
    win: 'Vom Gesicht aus ziehen, den Körper strecken und <b>jedes Bodenfeld füllen</b>. Wände und der eigene Körper sind tabu.',
    cult: 'Spiele mit einer Figur, deren Körper immer länger wird, begannen 1976 mit einem Arcade-Spiel und wurden ab 1997 auf Handys in aller Welt gespielt.',
    mt: 'Strecken', mb: 'Vom Gesicht aus ziehen – <b>der Körper streckt sich</b>. Am PC auch Pfeiltasten.', mk: 'Fülle den ganzen Raum', mok: 'Geschafft!',
    ft: 'Alles füllen', fb: 'Geschafft, wenn <b>jedes Bodenfeld gefüllt</b> ist. Festgefahren? <b>Tippe auf den Körper</b>, um dorthin zurückzugehen. Zurück in die Richtung, aus der du kamst, nimmt einen Schritt zurück.', fk: 'Um den Block herum alles füllen', fok: 'Super!',
    pt: 'Röhren', pb: 'Rein in eine Röhre, raus aus <b>der gleichfarbigen Röhre</b>.', pk: 'Durch die Röhre, auch den unteren Raum füllen', pok: 'Röhrenprofi!',
    at: 'Einbahn', ab: 'Pfeilfelder <b>gerade in Pfeilrichtung</b> überqueren.', ak: 'Pfeil beachten und alles füllen', aok: 'Genau wie der Pfeil!',
    st: 'Gerade & Kurve', sb: 'Über ein <b>Kreuzfeld</b> geradeaus, auf einem <b>Eckfeld</b> abbiegen.', sk: 'Über das Kreuzfeld geradeaus', sok: 'Schnurgerade!',
    rt: 'Teppiche', rb: 'Auf einem Teppich: <b>erst ganz füllen, dann runter</b>.', rk: 'Den Teppich in einem Zug füllen', rok: 'Kuschelig gefüllt!',
    nt: 'Snacks', nb: 'Snacks <b>der Reihe nach</b> essen: erst 1, dann 2.', nk: 'Ab 1 essen und alles füllen', nok: 'Lecker!',
    ng: 'Sackgasse. Noch einmal' },
  ru: { intro: 'Что такое «Нёророн Анагон»?', origin: 'XIX в. · математика (гамильтонов путь)', players: '1 игрок', time: '30 с–5 мин на задачу',
    hist: 'Путь, проходящий каждую клетку ровно один раз, называют гамильтоновым. В 1857 году математик Уильям Роуэн Гамильтон придумал икосиановую игру: обойти каждую вершину додекаэдра по одному разу.',
    win: 'Тяните от мордочки, вытягивайте тело и <b>заполните весь пол</b>. На стены и на своё тело ходить нельзя.',
    cult: 'Игры о персонаже, чьё тело всё растёт, начались с аркадного автомата 1976 года, а с 1997 года в них играли на мобильных телефонах по всему миру.',
    mt: 'Потянитесь', mb: 'Тяните от мордочки — <b>тело вытягивается</b>. На ПК — мышью или стрелками.', mk: 'Заполните комнату', mok: 'Готово!',
    ft: 'Заполнить всё', fb: 'Комната пройдена, когда <b>весь пол заполнен</b>. Тупик? <b>Нажмите на тело</b>, чтобы вернуться туда. Шаг назад туда, откуда пришли, отменяет один ход.', fk: 'Обойдите блок и заполните всё', fok: 'Отлично!',
    pt: 'Трубы', pb: 'Войдя в трубу, выйдете из <b>трубы того же цвета</b>.', pk: 'Пройдите трубу и заполните нижнюю комнату', pok: 'Мастер труб!',
    at: 'Одностороннее', ab: 'Клетку со стрелкой проходят <b>прямо по стрелке</b>.', ak: 'Следите за стрелкой и заполните всё', aok: 'Точно по стрелке!',
    st: 'Прямо и поворот', sb: '<b>Крест</b> проходите прямо, на <b>уголках</b> поворачивайте.', sk: 'Пройдите крест прямо', sok: 'Прямо насквозь!',
    rt: 'Ковры', rb: 'Встав на ковёр, <b>не сойдёте, пока не заполните его</b>.', rk: 'Заполните ковёр за раз', rok: 'Мягко и полностью!',
    nt: 'Угощения', nb: 'Ешьте угощения <b>по порядку</b>: 1, потом 2.', nk: 'Ешьте с 1 и заполните всё', nok: 'Вкуснятина!',
    ng: 'Тупик. Попробуйте снова' },
  tr: { intro: 'Nyororon Anagon nedir?', origin: '19. yy · matematik (Hamilton yolu)', players: '1 oyuncu', time: 'Bulmaca başına 30 sn–5 dk',
    hist: 'Her kareden tam bir kez geçen yola Hamilton yolu denir. 1857’de matematikçi William Rowan Hamilton, bir onikiyüzlünün her köşesini bir kez dolaşan İkosyan oyununu tasarladı.',
    win: 'Yüzden sürükleyip gövdeyi uzat ve <b>tüm zemini doldur</b>. Duvarlara ve kendi gövdene gidemezsin.',
    cult: 'Gövdesi uzayıp duran karakter oyunları 1976’daki bir atari oyunuyla başladı; 1997’den itibaren cep telefonlarında tüm dünyada oynandı.',
    mt: 'Uzat', mb: 'Yüzden sürükle, <b>gövde uzar</b>. PC’de sürükle ya da ok tuşlarını kullan.', mk: 'Odanın tamamını doldur', mok: 'Oldu!',
    ft: 'Hepsini doldur', fb: '<b>Tüm zemin dolunca</b> oda biter. Takıldın mı? Oraya dönmek için <b>gövdeye dokun</b>. Geldiğin yöne geri gitmek bir hamleyi geri alır.', fk: 'Bloğu dolaşıp her yeri doldur', fok: 'Harika!',
    pt: 'Borular', pb: 'Bir boruya gir, <b>aynı renkli borudan</b> çık.', pk: 'Borudan geçip alt odayı da doldur', pok: 'Boru ustası!',
    at: 'Tek yön', ab: 'Oklu zemin <b>ok yönünde düz</b> geçilir.', ak: 'Oka dikkat edip her yeri doldur', aok: 'Tam okun dediği gibi!',
    st: 'Düz ve dönüş', sb: '<b>Artı zemininden</b> düz geç, <b>köşe zemininde</b> dön.', sk: 'Artı zemininden düz geç', sok: 'Dümdüz!',
    rt: 'Halılar', rb: 'Halıya çıkınca <b>dolmadan inemezsin</b>.', rk: 'Halıyı bir seferde doldur', rok: 'Yumuşacık doldu!',
    nt: 'Atıştırmalık', nb: 'Atıştırmalıkları <b>sırayla</b> ye: önce 1, sonra 2.', nk: '1’den başlayıp her yeri doldur', nok: 'Afiyet olsun!',
    ng: 'Çıkmaz. Tekrar dene' },
  id: { intro: 'Apa itu Nyororon Anagon?', origin: 'Abad ke-19 · matematika (lintasan Hamilton)', players: '1 pemain', time: '30 dtk–5 mnt per teka-teki',
    hist: 'Lintasan yang melewati setiap petak tepat sekali disebut lintasan Hamilton. Pada 1857, matematikawan William Rowan Hamilton membuat permainan Icosian: mengunjungi tiap sudut dodekahedron sekali.',
    win: 'Seret dari wajah untuk memanjangkan badan dan <b>penuhi semua lantai</b>. Tak bisa melewati dinding atau badan sendiri.',
    cult: 'Permainan tokoh yang badannya terus memanjang dimulai dari gim arkade tahun 1976, lalu sejak 1997 dimainkan di ponsel di seluruh dunia.',
    mt: 'Panjangkan', mb: 'Seret dari wajah, <b>badan pun memanjang</b>. Di PC bisa seret atau tombol panah.', mk: 'Penuhi seluruh ruang', mok: 'Berhasil!',
    ft: 'Penuhi semua', fb: 'Ruang selesai saat <b>semua lantai terisi</b>. Buntu? <b>Ketuk badan</b> untuk kembali ke sana. Bergerak kembali ke arah datangmu membatalkan satu langkah.', fk: 'Hindari balok dan penuhi semua', fok: 'Hebat!',
    pt: 'Pipa', pb: 'Masuk pipa, keluar dari <b>pipa yang sewarna</b>.', pk: 'Lewati pipa dan penuhi ruang bawah juga', pok: 'Jago pipa!',
    at: 'Satu arah', ab: 'Lantai panah dilewati <b>lurus searah panah</b>.', ak: 'Perhatikan panah dan penuhi semua', aok: 'Sesuai arah panah!',
    st: 'Lurus & belok', sb: '<b>Lantai silang</b> dilewati lurus, di <b>lantai sudut</b> wajib belok.', sk: 'Lewati lantai silang lurus', sok: 'Lurus terus!',
    rt: 'Karpet', rb: 'Di atas karpet, <b>tak bisa turun sebelum penuh</b>.', rk: 'Penuhi karpet sekaligus', rok: 'Empuk dan penuh!',
    nt: 'Camilan', nb: 'Makan camilan <b>sesuai urutan</b>: 1 lalu 2.', nk: 'Makan mulai dari 1 dan penuhi semua', nok: 'Nyam!',
    ng: 'Buntu. Coba lagi' },
  hi: { intro: 'न्योरोरोन आनागोन क्या है?', origin: '19वीं सदी · गणित (हैमिल्टनी पथ)', players: '1 खिलाड़ी', time: 'हर पहेली 30 सेकंड–5 मिनट',
    hist: 'हर खाने से ठीक एक बार गुज़रने वाले रास्ते को हैमिल्टनी पथ कहते हैं। 1857 में गणितज्ञ विलियम रोवन हैमिल्टन ने इकोसियन खेल बनाया: द्वादशफलक के हर कोने पर एक बार जाना।',
    win: 'चेहरे से खींचकर शरीर लंबा करें और <b>पूरा फ़र्श भरें</b>। दीवारों या अपने शरीर पर नहीं जा सकते।',
    cult: 'लगातार लंबे होते शरीर वाले पात्र के खेल 1976 के एक आर्केड खेल से शुरू हुए और 1997 से मोबाइल फ़ोन पर दुनिया भर में खेले गए।',
    mt: 'खींचकर देखें', mb: 'चेहरे से खींचें, <b>शरीर लंबा होता है</b>। PC पर खींचें या तीर कुंजियाँ।', mk: 'पूरा कमरा भरें', mok: 'हो गया!',
    ft: 'सब भरें', fb: '<b>पूरा फ़र्श भरते ही</b> कमरा पूरा। अटक गए? <b>शरीर पर टैप</b> करके वहाँ लौटें। जिस रास्ते से आए उसी पर लौटने से एक चाल वापस होती है।', fk: 'ब्लॉक से बचकर सब भरें', fok: 'शाबाश!',
    pt: 'पाइप', pb: 'पाइप में जाएँ, <b>उसी रंग के पाइप</b> से निकलें।', pk: 'पाइप से होकर नीचे का कमरा भी भरें', pok: 'पाइप के उस्ताद!',
    at: 'एकतरफ़ा', ab: 'तीर वाले फ़र्श को <b>तीर की दिशा में सीधे</b> पार करें।', ak: 'तीर का ध्यान रखकर सब भरें', aok: 'ठीक तीर के मुताबिक़!',
    st: 'सीधा और मोड़', sb: '<b>क्रॉस फ़र्श</b> सीधे पार करें, <b>कोने वाले फ़र्श</b> पर मुड़ें।', sk: 'क्रॉस फ़र्श सीधे पार करें', sok: 'एकदम सीधे!',
    rt: 'कालीन', rb: 'कालीन पर चढ़ने के बाद <b>पूरा भरे बिना उतर नहीं सकते</b>।', rk: 'कालीन एक बार में भरें', rok: 'नरम और भरा हुआ!',
    nt: 'नाश्ता', nb: 'नाश्ता <b>क्रम से</b> खाएँ: पहले 1, फिर 2।', nk: '1 से खाते हुए सब भरें', nok: 'वाह, स्वादिष्ट!',
    ng: 'रास्ता बंद। फिर कोशिश करें' },
  ar: { intro: 'ما هي لعبة نيورورون أناغون؟', origin: 'القرن 19 · رياضيات (مسار هاميلتون)', players: 'لاعب واحد', time: '30 ث–5 د لكل لغز',
    hist: 'المسار الذي يمر بكل خانة مرة واحدة يُسمّى مسار هاميلتون. في عام 1857 ابتكر عالم الرياضيات ويليام روان هاميلتون اللعبة الإيكوسية: زيارة كل رأس من رؤوس ثنائي الاثني عشر وجهًا مرة واحدة.',
    win: 'اسحب من الوجه لتمديد الجسم و<b>املأ الأرضية كلها</b>. لا يمكنك المرور على الجدران أو على جسمك.',
    cult: 'بدأت ألعاب الشخصية التي يطول جسمها باستمرار بلعبة أركيد عام 1976، ومنذ 1997 لُعبت على الهواتف المحمولة حول العالم.',
    mt: 'تمدّد', mb: 'اسحب من الوجه <b>فيتمدد الجسم</b>. على الحاسوب اسحب أو استخدم الأسهم.', mk: 'املأ الغرفة كلها', mok: 'تم!',
    ft: 'املأ الكل', fb: 'تنتهي الغرفة عندما <b>تمتلئ الأرضية كلها</b>. علقت؟ <b>انقر على الجسم</b> للعودة إلى هناك. الرجوع في الطريق الذي جئت منه يلغي خطوة واحدة.', fk: 'تجنّب الكتلة واملأ الكل', fok: 'أحسنت!',
    pt: 'الأنابيب', pb: 'ادخل أنبوبًا واخرج من <b>الأنبوب الذي بلونه</b>.', pk: 'مُرّ عبر الأنبوب واملأ الغرفة السفلى', pok: 'خبير الأنابيب!',
    at: 'اتجاه واحد', ab: 'أرضية السهم تُعبَر <b>مستقيمًا باتجاه السهم</b>.', ak: 'انتبه للسهم واملأ الكل', aok: 'تمامًا كما يقول السهم!',
    st: 'مستقيم ومنعطف', sb: 'اعبر <b>أرضية الصليب</b> مستقيمًا، وانعطف على <b>أرضية الزوايا</b>.', sk: 'اعبر الصليب مستقيمًا', sok: 'مستقيم تمامًا!',
    rt: 'السجاد', rb: 'فوق السجادة <b>لا تنزل حتى تملأها</b>.', rk: 'املأ السجادة دفعة واحدة', rok: 'ناعمة وممتلئة!',
    nt: 'الوجبات', nb: 'كُل الوجبات <b>بالترتيب</b>: 1 ثم 2.', nk: 'كُل من 1 واملأ الكل', nok: 'لذيذ!',
    ng: 'طريق مسدود. حاول مجددًا' },
};
const FINB = { ja: 'ルールはここまで。まずはステージ1から、にょろをのばしてみましょう。', en: 'That’s all the rules. Start with stage 1 and stretch away.', zh: '规则就是这些。先从第1关开始，让妞罗伸长吧。', 'zh-TW': '規則就是這些。先從第1關開始，讓妞羅伸長吧。', ko: '규칙은 여기까지. 스테이지 1부터 뇨로를 늘려 봐요.', es: 'Esas son las reglas. Empieza por la fase 1 y a estirarse.', fr: 'C’est tout pour les règles. Commencez au niveau 1 et étirez-vous.', pt: 'São essas as regras. Comece pela fase 1 e estique à vontade.', de: 'Das sind alle Regeln. Fang mit Stufe 1 an und streck dich.', ru: 'Вот и все правила. Начните с этапа 1 и тянитесь.', tr: 'Kurallar bu kadar. 1. bölümden başla ve uza.', id: 'Itulah semua aturannya. Mulai dari tahap 1 dan memanjanglah.', hi: 'नियम बस इतने हैं। चरण 1 से शुरू करें और खिंचते जाएँ।', ar: 'هذه كل القواعد. ابدأ بالمرحلة 1 وتمدّد.' };
const w = k => k && k[0] === '@' ? esc(A.t(k.slice(1))) : (W[A.LANG] || W.en)[k] || W.en[k];   // ('@key': the game's own words, i18n.js)
const U = {
  ja: { prev: '前へ', next: '次へ', close: '閉じる', again: 'もう一度', demo: 'お手本', turn: 'あなたの番', replay: 'お手本を見る', finT: '準備ができました！', finB: 'ルールはここまで。まずはステージ1から、ひと筆で描いてみましょう。', play: '遊んでみる', step: 'ステップ', odd: '線が奇数本の点', hist: '歴史', winL: '勝ち方', cultL: '文化', originL: '発祥', playersL: '人数', timeL: '1問の目安' },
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
const u = k => k === 'finB' ? (FINB[A.LANG] || FINB.en) : (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
// the rooms of the pages (small, quick to fill; checked by tools/test.js)
const PZ = {
  move: { w: 3, h: 3, g: '....#....', s: 0 },
  fill: { w: 4, h: 4, g: '.........#......', s: 0 },
  pipe: { w: 5, h: 3, g: '....a#####a....', s: 0 },
  arrow: { w: 4, h: 3, g: '.....>......', s: 0 },
  str: { w: 4, h: 3, g: '.....+......', s: 0 },
  rug: { w: 4, h: 3, g: '.....AA.....', s: 0 },
  snack: { w: 4, h: 3, g: '...1......2.', s: 0 },
  star: { w: 4, h: 3, g: '.*..........', s: 8 },
  tunnel: { w: 4, h: 3, g: '.....T..#...', s: 1 },
  rock: { w: 4, h: 3, g: 'q..S.##r....', s: 4 },
};
// the pages: the intro, seven hands-on boards, the finish
const PAGES = [
  { id: 'intro' },
  { id: 'move', t: 'mt', b: 'mb', k: 'mk', ok: 'mok', ng: 'ng' },
  { id: 'fill', t: 'ft', b: 'fb', k: 'fk', ok: 'fok', ng: 'ng' },
  { id: 'pipe', t: 'pt', b: 'pb', k: 'pk', ok: 'pok', ng: 'ng', rule: 'w' },
  { id: 'arrow', t: 'at', b: 'ab', k: 'ak', ok: 'aok', ng: 'ng', rule: 'o' },
  { id: 'str', t: 'st', b: 'sb', k: 'sk', ok: 'sok', ng: 'ng', rule: 's' },
  { id: 'rug', t: 'rt', b: 'rb', k: 'rk', ok: 'rok', ng: 'ng', rule: 'z' },
  { id: 'snack', t: 'nt', b: 'nb', k: 'nk', ok: 'nok', ng: 'ng', rule: 'f' },
  // (2026-12-07) the newer rules: their words are the game's own rule texts
  { id: 'star', t: '@rule.g', b: '@rule.g.l', k: '@rule.g.s', ok: 'mok', ng: 'ng', rule: 'g' },
  { id: 'tunnel', t: '@rule.t', b: '@rule.t.l', k: '@rule.t.s', ok: 'mok', ng: 'ng', rule: 't' },
  { id: 'rock', t: '@rule.k', b: '@rule.k.l', k: '@rule.k.s', ok: 'mok', ng: 'ng', rule: 'k' },
  { id: '_finish' },
];
const pageOf = r => Math.max(0, PAGES.findIndex(p => p.rule === r));
const STORE = 'aicoding-nobiru-rules';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
const mark = id => { const d = done(); if (d[id]) return; d[id] = 1; try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));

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
  R.root = m.querySelector('.hfr'); R.prog.style.setProperty('--n', PAGES.length);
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
const inkGrad = () => { const S = HB.SCENES.sakura; return `linear-gradient(90deg,${S.rim},${HB.SCENES.lilac.rim},${HB.SCENES.mint.rim})`; };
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
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<path d="M5 19V9h8V5h6"/><rect x="16" y="3" width="5" height="5" rx="1"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    R.board.innerHTML = ''; R.board.appendChild(heroPic('house'));
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(u('finB'))}</p></div><div class="hfr-fin"><button type="button" data-act="prev">${esc(u('prev'))}</button><button type="button" data-act="close">${esc(u('close'))}</button><button type="button" class="go" data-act="play">${esc(u('play'))}</button></div>`;   // (2026-12-07 ユーザー「前へ｜閉じる｜遊んでみる として一列に」)
    R.head.querySelector('[data-act=prev]').onclick = () => go(page - 1);
    R.head.querySelector('[data-act=play]').onclick = playNow; R.head.querySelector('[data-act=close]').onclick = () => close();
    R.board.innerHTML = ''; R.board.appendChild(heroPic('fin'));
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
const SND = new Proxy({}, { get: (_, k) => { const f = A.SND[k]; if (typeof f !== 'function') return f; return (...a) => demoOn ? undefined : f.apply(A.SND, a); } });
const scOf = P => HB.SC_KEYS[(PAGES.indexOf(P) + 1) % HB.SC_KEYS.length];
function stopBoard() { demoOn = false; if (live) { live.b.destroy(); live = null; } }
function startBoard(P, my, cleared) {
  R.board.innerHTML = '<canvas class="hb-cv"></canvas><i class="hfr-finger" aria-hidden="true"></i><div class="hfr-shield" hidden></div>';
  const cv = R.board.querySelector('canvas');
  const b = HB.create(cv, { mini: true, theme: scOf(P), sound: SND, haptics: () => !demoOn && A.DB.vib, skin: A.skinId,
    onDead: () => { if (demoOn || gen !== my) return; say(w(P.ng), 'ng'); setTimeout(() => { if (gen === my && live && !live.b.cleared) turn(P, my); }, 1900); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(w(P.ok), 'ok'); A.SND.hint();
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2000); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P);
    if (cleared) turn(P, my); else runDemo(P, my); });
}
// hand the board over: a fresh room, the task's words
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
}
// the example: a ghost fingertip leads the character along an answer, cell by cell
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); finger(null);
  const b = live.b, Pz = live.P, sol = HE.solve(Pz); if (!sol) return turn(P, my);
  await sleep(500); if (!alive()) return;
  finger(b.cellXY(sol[0]), true); await sleep(420); if (!alive()) return; finger(b.cellXY(sol[0]), false, true);
  for (let i = 1; i < sol.length; i++) {
    if (Pz.warp[sol[i - 1]] === sol[i] && !HE.isAdj(Pz, sol[i - 1], sol[i])) { await sleep(260); continue; }
    const h = b.state.path[b.state.path.length - 1];
    b.go(HE.dirOf(Pz, h, sol[i]), true); finger(b.cellXY(sol[i]), false, true);
    await sleep(Pz.food[sol[i]] ? 420 : 300); if (!alive()) return;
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
function place() {}
// the intro's and the finish's pictures: a little room filled by the character (a still of the real board)
function heroPic(kind) {
  const cv = document.createElement('canvas'); cv.className = 'hfr-hero nhero';
  setTimeout(() => { if (!cv.isConnected) return; const J = kind === 'fin' ? { w: 4, h: 3, g: '............', s: 0, sol: 'RRRDLLLDRRR' } : { w: 4, h: 4, g: '.....#..........', s: 12, sol: 'UUURRRDDDLUL' }; HB.thumb(cv, HE.parse(J), kind === 'fin' ? 'mint' : 'sakura', { ink: 1, skin: A.skinId(), pad: 4 }); }, 30);
  return cv;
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
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }   // (only the rules close: not the play screen's Esc = back too)
  // (2026-12-05 ユーザー「ルールコース：キーボードが効かない」) on a page with a board that is the player's turn, the same keys as the game
  // move the character (arrows / WASD; Backspace・Z = one step back, R = start over); the example (demo) is skipped by the first key.
  // Pages turn with PageUp / PageDown, Enter (focus on nothing), and the arrows on the pages without a board or once it is cleared.
  const tg = e.target && e.target.tagName, onBtn = tg === 'BUTTON' || tg === 'A' || tg === 'INPUT';
  const AK = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
  const P = PAGES[page], play = live && live.page === P && !live.b.cleared;
  if (play && (AK[e.key] != null || /^(Backspace|Delete|z|Z|r|R| )$/.test(e.key)) && !(onBtn && (e.key === ' '))) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (demoOn) { demoOn = false; turn(P, gen); if (AK[e.key] == null) return; }
    if (AK[e.key] != null) live.b.go(AK[e.key]);
    else if (e.key === 'r' || e.key === 'R') turn(P, gen);
    else if (e.key !== ' ') live.b.undo();
    return;
  }
  if (e.key === 'PageDown' || (e.key === 'Enter' && !onBtn)) { e.preventDefault(); e.stopImmediatePropagation(); go(page + 1); }
  else if (e.key === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); go(page - 1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? -1 : 1)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); go(page + (rtl ? 1 : -1)); }
}, true);
window.NobiRules = { open, close, pageOf, get page() { return page; } };
})();
