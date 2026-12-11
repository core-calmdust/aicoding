/* ひとふでライン — the rule course (its own view since 2026-12-02; before, shared/ruletour.js): what it is (Euler, the house of
   Nicholas, sand drawings), trace the lines, each line once, where to start (the odd points), one-way lines, double lines, colour
   dips, and the finish. Every page's board is the real drawing board (board.js, mini), checked by the engine; each one is first
   shown by an example (a ghost fingertip drawing it), then handed over. Words in 14 languages below. */
(function () {
'use strict';
const A = window.HitoApp, HE = A.E, HB = A.B, $ = s => document.querySelector(s);
const W = {
  ja: { intro: 'ひとふでラインとは', origin: '18世紀・ケーニヒスベルク（数学）', players: '1人', time: '1問 1〜5分',
    hist: '「すべての線を1回ずつ、ペンを離さずに描けるか」は、1736年に数学者オイラーがケーニヒスベルクの7つの橋の問題として解き明かしました。線が奇数本集まる点が0個か2個なら描ける、という答えは、のちのグラフ理論の出発点になりました。',
    win: '点を押して、指を離さずにすべての線を1回ずつなぞれたらクリア。同じ線を2回通ることはできません。',
    cult: 'ドイツでは子どもが「ニコラウスの家」を8本の線で一筆書きする遊びが親しまれています。南太平洋のバヌアツには、指1本で砂に一続きの線を描く砂絵の伝統があり、ユネスコの無形文化遺産に登録されています。',
    dt: 'なぞってつなぐ', db: '点を押して、<b>指を離さずに</b>線をなぞります。次の点に着くと線が塗られます。', dk: '三角形をひと筆で描こう', dok: 'できました！ 全部の線を1回ずつ通りました。',
    ot: '同じ線は1回だけ', ob: '一度塗った線は<b>もう通れません</b>。行き止まりになったら、指を来た線の上に戻すと巻き戻せます。', ok1: '全部の線をひと筆で描こう', ook: 'お見事！', ong: '行き止まり。もう一度挑戦しよう',
    st: 'どこから始める？', sb: '線が<b>奇数本集まる点</b>が2つあるときは、その<b>どちらかから始めて</b>もう一方で終わります。どの点も偶数本なら、どこから始めても大丈夫。', sk: '「ニコラウスの家」を描こう（下の角から！）', sok: 'ニコラウスの家、完成！', sng: '奇数本の線が集まる点（下の角）から始めよう',
    wt: '一方通行', wb: '<b>矢印のついた線</b>は、矢印の向きにしか描けません。', wk: '矢印に気をつけて全部描こう', wok: '矢印の向きどおり！', wng: '矢印の線は逆には進めません。もう一度',
    bt: '二重線', bb: '<b>二重線は2回</b>なぞります。1回ごとに並んだ線が1本ずつ塗られます。', bk: '二重線を2回通って全部描こう', bok: '2回ともなぞれました！', bng: '二重線は2回通ります。もう一度',
    ct: '色かえ', cb: '<b>色の点</b>を通るとペンがその色になります。<b>色の線（破線）</b>は同じ色のペンでしか描けません。', ck: '色の点でインクをつけてから色の線へ', cok: 'インクの色を使いこなしました！', cng: '色の線は同じ色のペンで。もう一度' },
  en: { intro: 'What is One Stroke Line?', origin: '18th c. · Königsberg (mathematics)', players: '1 player', time: '1–5 min a puzzle',
    hist: 'Can you draw every line exactly once without lifting the pen? In 1736 the mathematician Leonhard Euler settled the question as the puzzle of the seven bridges of Königsberg. His answer — it works when no point, or exactly two points, have an odd number of lines — became the starting point of graph theory.',
    win: 'Press a dot and trace every line exactly once without lifting your finger. No line may be drawn twice.',
    cult: 'German children draw “the house of Nicholas” in eight strokes without lifting the pencil. In Vanuatu in the South Pacific, sand drawings are traced as one continuous line with a single finger — a tradition on UNESCO’s list of intangible heritage.',
    dt: 'Trace the lines', db: 'Press a dot and trace a line <b>without lifting your finger</b>. Reach the next dot and the line fills with ink.', dk: 'Draw the triangle in one stroke', dok: 'Done! Every line once.',
    ot: 'Each line only once', ob: 'An inked line <b>can’t be used again</b>. At a dead end, slide back along the line you came by to rewind it.', ok1: 'Draw all the lines in one stroke', ook: 'Well done!', ong: 'Dead end. Try again',
    st: 'Where to start?', sb: 'When <b>two points have an odd number of lines</b>, start at one of them and finish at the other. If every point has an even number, start anywhere.', sk: 'Draw the house of Nicholas (from a bottom corner!)', sok: 'The house of Nicholas — done!', sng: 'Start at a point with an odd number of lines (a bottom corner)',
    wt: 'One way', wb: 'A line <b>with arrows</b> can only be drawn in the arrow’s direction.', wk: 'Mind the arrows and draw them all', wok: 'Right along the arrows!', wng: 'An arrow line can’t be drawn backwards. Try again',
    bt: 'Double lines', bb: 'A <b>double line is traced twice</b>; each pass fills one of its two lanes.', bk: 'Pass the double line twice and draw it all', bok: 'Both passes done!', bng: 'The double line needs two passes. Try again',
    ct: 'Color dips', cb: 'Passing a <b>colored dot</b> dips your pen in that ink. A <b>colored (dashed) line</b> takes only the same ink.', ck: 'Dip your pen at the colored dot, then take the colored line', cok: 'You have mastered the inks!', cng: 'Colored lines need the same ink. Try again' },
  zh: { intro: '什么是一笔画连线', origin: '18世纪・柯尼斯堡（数学）', players: '1人', time: '每题1〜5分钟',
    hist: '“能否不离笔、每条线只画一次地画完？”1736年，数学家欧拉以柯尼斯堡七桥问题解答了它。线数为奇数的点有0个或2个时就能画完——这个答案成了图论的起点。',
    win: '按住一个点，不松手把所有线各描一次就过关。同一条线不能走两次。',
    cult: '在德国，孩子们会用8笔一笔画出“尼古拉斯的房子”。南太平洋的瓦努阿图有用一根手指在沙上画出连绵一线的沙画传统，已列入联合国教科文组织非物质文化遗产。',
    dt: '沿线描画', db: '按住一个点，<b>不松手</b>沿线描。到达下一个点，这条线就会被涂上颜色。', dk: '一笔画出三角形', dok: '完成！每条线都走了一次。',
    ot: '每条线只能走一次', ob: '涂过的线<b>不能再走</b>。走进死路时，把手指沿来时的线退回就能倒回去。', ok1: '一笔画完所有的线', ook: '漂亮！', ong: '走不通了，再试一次',
    st: '从哪里开始？', sb: '有<b>两个点连着奇数条线</b>时，从<b>其中一个开始</b>，在另一个结束。所有点都是偶数条时，从哪里开始都可以。', sk: '画出“尼古拉斯的房子”（从下面的角开始！）', sok: '尼古拉斯的房子，完成！', sng: '从连着奇数条线的点（下面的角）开始吧',
    wt: '单行道', wb: '<b>带箭头的线</b>只能沿箭头方向画。', wk: '注意箭头，全部画完', wok: '完全顺着箭头！', wng: '箭头线不能逆着走，再试一次',
    bt: '双线', bb: '<b>双线要描两遍</b>，每描一遍涂满其中一条。', bk: '双线走两遍，全部画完', bok: '两遍都描好了！', bng: '双线要走两遍，再试一次',
    ct: '换颜色', cb: '经过<b>彩色点</b>，笔就蘸上那种颜色。<b>彩色（虚线）的线</b>只能用同色的笔画。', ck: '先在彩色点蘸墨，再去画彩色的线', cok: '墨水运用自如！', cng: '彩色的线要用同色的笔，再试一次' },
  'zh-TW': { intro: '什麼是一筆畫連線', origin: '18世紀・柯尼斯堡（數學）', players: '1人', time: '每題1〜5分鐘',
    hist: '「能否不離筆、每條線只畫一次地畫完？」1736年，數學家歐拉以柯尼斯堡七橋問題解答了它。線數為奇數的點有0個或2個時就能畫完——這個答案成了圖論的起點。',
    win: '按住一個點，不放開把所有線各描一次就過關。同一條線不能走兩次。',
    cult: '在德國，孩子們會用8筆一筆畫出「尼古拉斯的房子」。南太平洋的萬那杜有用一根手指在沙上畫出連綿一線的沙畫傳統，已列入聯合國教科文組織非物質文化遺產。',
    dt: '沿線描畫', db: '按住一個點，<b>不放開</b>沿線描。到達下一個點，這條線就會塗上顏色。', dk: '一筆畫出三角形', dok: '完成！每條線都走了一次。',
    ot: '每條線只能走一次', ob: '塗過的線<b>不能再走</b>。走進死路時，把手指沿來時的線退回就能倒回去。', ok1: '一筆畫完所有的線', ook: '漂亮！', ong: '走不通了，再試一次',
    st: '從哪裡開始？', sb: '有<b>兩個點連著奇數條線</b>時，從<b>其中一個開始</b>，在另一個結束。所有點都是偶數條時，從哪裡開始都可以。', sk: '畫出「尼古拉斯的房子」（從下面的角開始！）', sok: '尼古拉斯的房子，完成！', sng: '從連著奇數條線的點（下面的角）開始吧',
    wt: '單行道', wb: '<b>帶箭頭的線</b>只能沿箭頭方向畫。', wk: '注意箭頭，全部畫完', wok: '完全順著箭頭！', wng: '箭頭線不能逆著走，再試一次',
    bt: '雙線', bb: '<b>雙線要描兩遍</b>，每描一遍塗滿其中一條。', bk: '雙線走兩遍，全部畫完', bok: '兩遍都描好了！', bng: '雙線要走兩遍，再試一次',
    ct: '換顏色', cb: '經過<b>彩色點</b>，筆就沾上那種顏色。<b>彩色（虛線）的線</b>只能用同色的筆畫。', ck: '先在彩色點沾墨，再去畫彩色的線', cok: '墨水運用自如！', cng: '彩色的線要用同色的筆，再試一次' },
  ko: { intro: '한붓그리기 라인이란', origin: '18세기・쾨니히스베르크(수학)', players: '1명', time: '한 문제 1〜5분',
    hist: '“펜을 떼지 않고 모든 선을 한 번씩 그릴 수 있을까?” 1736년 수학자 오일러가 쾨니히스베르크의 일곱 다리 문제로 이 물음을 풀었습니다. 홀수 개의 선이 모이는 점이 0개나 2개면 그릴 수 있다는 답은 그래프 이론의 출발점이 되었습니다.',
    win: '점을 누르고 손가락을 떼지 않은 채 모든 선을 한 번씩 그으면 클리어. 같은 선을 두 번 지날 수는 없습니다.',
    cult: '독일에서는 아이들이 ‘니콜라우스의 집’을 8획으로 한붓에 그리는 놀이를 즐깁니다. 남태평양 바누아투에는 손가락 하나로 모래 위에 이어진 한 줄을 그리는 모래 그림 전통이 있으며, 유네스코 무형문화유산에 올라 있습니다.',
    dt: '따라 긋기', db: '점을 누르고 <b>손가락을 떼지 않고</b> 선을 따라 그어요. 다음 점에 닿으면 선이 칠해집니다.', dk: '세모를 한붓에 그려 보세요', dok: '성공! 모든 선을 한 번씩 지났어요.',
    ot: '같은 선은 한 번만', ob: '칠한 선은 <b>다시 지날 수 없어요</b>. 막다른 길이면 온 선을 따라 손가락을 되돌려 되감을 수 있어요.', ok1: '모든 선을 한붓에 그려 보세요', ook: '훌륭해요!', ong: '막다른 길. 다시 도전해요',
    st: '어디서 시작할까?', sb: '<b>홀수 개의 선이 모이는 점</b>이 2개면 그중 <b>하나에서 시작해</b> 다른 하나에서 끝나요. 모든 점이 짝수 개면 어디서 시작해도 괜찮아요.', sk: '‘니콜라우스의 집’을 그려 보세요(아래 모서리부터!)', sok: '니콜라우스의 집 완성!', sng: '홀수 개의 선이 모이는 점(아래 모서리)에서 시작해요',
    wt: '일방통행', wb: '<b>화살표가 있는 선</b>은 화살표 방향으로만 그을 수 있어요.', wk: '화살표에 주의하며 모두 그어요', wok: '화살표 방향 그대로!', wng: '화살표 선은 거꾸로 갈 수 없어요. 다시',
    bt: '이중선', bb: '<b>이중선은 두 번</b> 긋습니다. 한 번 그을 때마다 나란한 줄이 하나씩 칠해져요.', bk: '이중선을 두 번 지나 모두 그어요', bok: '두 번 모두 그었어요!', bng: '이중선은 두 번 지나요. 다시',
    ct: '색 바꾸기', cb: '<b>색 점</b>을 지나면 펜이 그 색이 됩니다. <b>색 선(점선)</b>은 같은 색 펜으로만 그을 수 있어요.', ck: '색 점에서 잉크를 묻힌 뒤 색 선으로', cok: '잉크를 자유자재로!', cng: '색 선은 같은 색 펜으로. 다시' },
  es: { intro: '¿Qué es Línea de un trazo?', origin: 'Siglo XVIII · Königsberg (matemáticas)', players: '1 jugador', time: '1–5 min por reto',
    hist: '¿Se pueden trazar todas las líneas una sola vez sin levantar la pluma? En 1736 el matemático Leonhard Euler lo resolvió con el problema de los siete puentes de Königsberg. Su respuesta —se puede si ningún punto, o exactamente dos, reúnen un número impar de líneas— fue el punto de partida de la teoría de grafos.',
    win: 'Pulsa un punto y recorre todas las líneas una vez sin levantar el dedo. Ninguna línea se puede trazar dos veces.',
    cult: 'En Alemania los niños dibujan «la casa de Nicolás» con ocho trazos sin levantar el lápiz. En Vanuatu, en el Pacífico Sur, los dibujos en la arena se trazan con un solo dedo en una línea continua, una tradición inscrita como patrimonio inmaterial por la UNESCO.',
    dt: 'Traza las líneas', db: 'Pulsa un punto y recorre una línea <b>sin levantar el dedo</b>. Al llegar al siguiente punto, la línea se llena de tinta.', dk: 'Dibuja el triángulo de un trazo', dok: '¡Hecho! Cada línea una vez.',
    ot: 'Cada línea una sola vez', ob: 'Una línea entintada <b>ya no se puede usar</b>. En un callejón sin salida, vuelve el dedo por la línea de llegada para rebobinarla.', ok1: 'Dibuja todas las líneas de un trazo', ook: '¡Muy bien!', ong: 'Sin salida. Inténtalo otra vez',
    st: '¿Dónde empezar?', sb: 'Si <b>dos puntos reúnen un número impar de líneas</b>, empieza en uno y termina en el otro. Si todos son pares, empieza donde quieras.', sk: 'Dibuja la casa de Nicolás (¡desde una esquina de abajo!)', sok: '¡La casa de Nicolás, lista!', sng: 'Empieza en un punto con un número impar de líneas (una esquina de abajo)',
    wt: 'Sentido único', wb: 'Una línea <b>con flechas</b> solo se traza en el sentido de la flecha.', wk: 'Fíjate en las flechas y trázalo todo', wok: '¡Justo como indican las flechas!', wng: 'Una línea con flecha no va al revés. Otra vez',
    bt: 'Líneas dobles', bb: 'Una <b>línea doble se traza dos veces</b>; cada pasada rellena una de sus dos franjas.', bk: 'Pasa dos veces por la línea doble y trázalo todo', bok: '¡Las dos pasadas!', bng: 'La línea doble necesita dos pasadas. Otra vez',
    ct: 'Cambio de tinta', cb: 'Al pasar por un <b>punto de color</b>, la pluma toma esa tinta. Una <b>línea de color (discontinua)</b> solo admite esa tinta.', ck: 'Moja la pluma en el punto de color y luego ve a la línea de color', cok: '¡Dominas las tintas!', cng: 'Las líneas de color piden la misma tinta. Otra vez' },
  fr: { intro: 'Ligne d’un seul trait, c’est quoi ?', origin: 'XVIIIe s. · Königsberg (mathématiques)', players: '1 joueur', time: '1 à 5 min par défi',
    hist: 'Peut-on tracer chaque ligne une seule fois sans lever le crayon ? En 1736, le mathématicien Leonhard Euler a tranché la question avec le problème des sept ponts de Königsberg. Sa réponse — c’est possible si aucun point, ou exactement deux, ne réunit un nombre impair de lignes — a fondé la théorie des graphes.',
    win: 'Appuyez sur un point et suivez chaque ligne une fois sans lever le doigt. Aucune ligne ne se trace deux fois.',
    cult: 'En Allemagne, les enfants dessinent « la maison de saint Nicolas » en huit traits sans lever le crayon. Au Vanuatu, dans le Pacifique Sud, les dessins sur le sable se tracent d’un seul doigt en une ligne continue, une tradition inscrite au patrimoine immatériel de l’UNESCO.',
    dt: 'Suivre les lignes', db: 'Appuyez sur un point et suivez une ligne <b>sans lever le doigt</b>. Au point suivant, la ligne se remplit d’encre.', dk: 'Tracez le triangle d’un seul trait', dok: 'Réussi ! Chaque ligne une fois.',
    ot: 'Chaque ligne une seule fois', ob: 'Une ligne encrée <b>ne peut plus servir</b>. Dans une impasse, revenez du doigt le long de la ligne pour la rembobiner.', ok1: 'Tracez toutes les lignes d’un seul trait', ook: 'Bravo !', ong: 'Impasse. Réessayez',
    st: 'Par où commencer ?', sb: 'Si <b>deux points réunissent un nombre impair de lignes</b>, partez de l’un et finissez sur l’autre. Si tous sont pairs, partez de n’importe où.', sk: 'Tracez la maison de saint Nicolas (depuis un coin du bas !)', sok: 'La maison de saint Nicolas est finie !', sng: 'Partez d’un point au nombre impair de lignes (un coin du bas)',
    wt: 'Sens unique', wb: 'Une ligne <b>fléchée</b> ne se trace que dans le sens de la flèche.', wk: 'Attention aux flèches, tracez tout', wok: 'Dans le sens des flèches !', wng: 'Une ligne fléchée ne se remonte pas. Réessayez',
    bt: 'Lignes doubles', bb: 'Une <b>ligne double se trace deux fois</b> ; chaque passage remplit l’une de ses deux voies.', bk: 'Passez deux fois sur la ligne double et tracez tout', bok: 'Les deux passages !', bng: 'La ligne double demande deux passages. Réessayez',
    ct: 'Changer d’encre', cb: 'En passant sur un <b>point coloré</b>, votre plume prend cette encre. Une <b>ligne colorée (en tirets)</b> n’accepte que cette encre.', ck: 'Trempez la plume au point coloré, puis prenez la ligne colorée', cok: 'Vous maîtrisez les encres !', cng: 'Les lignes colorées veulent la même encre. Réessayez' },
  pt: { intro: 'O que é Linha de um traço?', origin: 'Séc. XVIII · Königsberg (matemática)', players: '1 jogador', time: '1–5 min por desafio',
    hist: 'Dá para traçar cada linha uma única vez sem tirar a caneta do papel? Em 1736 o matemático Leonhard Euler resolveu a questão com o problema das sete pontes de Königsberg. A resposta — dá certo se nenhum ponto, ou exatamente dois, reunir um número ímpar de linhas — foi o ponto de partida da teoria dos grafos.',
    win: 'Toque num ponto e trace todas as linhas uma vez sem levantar o dedo. Nenhuma linha pode ser traçada duas vezes.',
    cult: 'Na Alemanha as crianças desenham “a casa de São Nicolau” em oito traços sem tirar o lápis. Em Vanuatu, no Pacífico Sul, os desenhos na areia são feitos com um só dedo numa linha contínua, tradição inscrita como patrimônio imaterial pela UNESCO.',
    dt: 'Trace as linhas', db: 'Toque num ponto e siga a linha <b>sem levantar o dedo</b>. Ao chegar ao próximo ponto, a linha se enche de tinta.', dk: 'Desenhe o triângulo de um traço só', dok: 'Pronto! Cada linha uma vez.',
    ot: 'Cada linha só uma vez', ob: 'Uma linha com tinta <b>não pode ser usada de novo</b>. Num beco sem saída, volte o dedo pela linha por onde veio para rebobinar.', ok1: 'Desenhe todas as linhas de um traço só', ook: 'Muito bem!', ong: 'Sem saída. Tente de novo',
    st: 'Por onde começar?', sb: 'Quando <b>dois pontos reúnem um número ímpar de linhas</b>, comece num deles e termine no outro. Se todos forem pares, comece onde quiser.', sk: 'Desenhe a casa de São Nicolau (de um canto de baixo!)', sok: 'A casa de São Nicolau está pronta!', sng: 'Comece num ponto com número ímpar de linhas (um canto de baixo)',
    wt: 'Mão única', wb: 'Uma linha <b>com setas</b> só pode ser traçada no sentido da seta.', wk: 'Cuidado com as setas e trace tudo', wok: 'Bem no sentido das setas!', wng: 'Linha com seta não vai ao contrário. De novo',
    bt: 'Linhas duplas', bb: 'Uma <b>linha dupla é traçada duas vezes</b>; cada passada preenche uma das duas faixas.', bk: 'Passe duas vezes pela linha dupla e trace tudo', bok: 'As duas passadas!', bng: 'A linha dupla precisa de duas passadas. De novo',
    ct: 'Troca de tinta', cb: 'Ao passar por um <b>ponto colorido</b>, a caneta pega essa tinta. Uma <b>linha colorida (tracejada)</b> só aceita essa tinta.', ck: 'Molhe a caneta no ponto colorido e depois vá à linha colorida', cok: 'Você domina as tintas!', cng: 'Linhas coloridas pedem a mesma tinta. De novo' },
  de: { intro: 'Was ist Linie in einem Zug?', origin: '18. Jh. · Königsberg (Mathematik)', players: '1 Person', time: '1–5 Min. pro Rätsel',
    hist: 'Kann man jede Linie genau einmal zeichnen, ohne den Stift abzusetzen? 1736 klärte der Mathematiker Leonhard Euler die Frage am Königsberger Brückenproblem. Seine Antwort – es geht, wenn kein Punkt oder genau zwei Punkte eine ungerade Zahl von Linien haben – wurde zum Ausgangspunkt der Graphentheorie.',
    win: 'Drück auf einen Punkt und zieh jede Linie genau einmal, ohne den Finger abzuheben. Keine Linie darf doppelt gezogen werden.',
    cult: 'In Deutschland zeichnen Kinder „das Haus vom Nikolaus“ in acht Strichen, ohne abzusetzen. In Vanuatu im Südpazifik werden Sandzeichnungen mit einem Finger in einer durchgehenden Linie gezogen – eine Tradition auf der UNESCO-Liste des immateriellen Kulturerbes.',
    dt: 'Linien nachziehen', db: 'Drück auf einen Punkt und zieh die Linie nach, <b>ohne den Finger abzuheben</b>. Am nächsten Punkt füllt sich die Linie mit Tinte.', dk: 'Zeichne das Dreieck in einem Zug', dok: 'Geschafft! Jede Linie einmal.',
    ot: 'Jede Linie nur einmal', ob: 'Eine gezogene Linie <b>ist danach gesperrt</b>. In einer Sackgasse den Finger auf der Linie zurückführen – sie spult zurück.', ok1: 'Zeichne alle Linien in einem Zug', ook: 'Sehr gut!', ong: 'Sackgasse. Noch einmal',
    st: 'Wo anfangen?', sb: 'Haben <b>zwei Punkte eine ungerade Zahl von Linien</b>, beginnst du an einem und endest am anderen. Sind alle gerade, ist der Start egal.', sk: 'Zeichne das Haus vom Nikolaus (von einer unteren Ecke!)', sok: 'Das Haus vom Nikolaus steht!', sng: 'Starte an einem Punkt mit ungerader Linienzahl (unten an einer Ecke)',
    wt: 'Einbahnstraße', wb: 'Eine Linie <b>mit Pfeilen</b> darf nur in Pfeilrichtung gezogen werden.', wk: 'Achte auf die Pfeile und zieh alles', wok: 'Genau in Pfeilrichtung!', wng: 'Pfeillinien gehen nicht rückwärts. Noch einmal',
    bt: 'Doppellinien', bb: 'Eine <b>Doppellinie wird zweimal gezogen</b>; jeder Durchgang füllt eine ihrer zwei Spuren.', bk: 'Zieh die Doppellinie zweimal und zeichne alles', bok: 'Beide Durchgänge geschafft!', bng: 'Die Doppellinie braucht zwei Durchgänge. Noch einmal',
    ct: 'Farbwechsel', cb: 'Über einen <b>Farbpunkt</b> taucht der Stift in diese Tinte. Eine <b>farbige (gestrichelte) Linie</b> nimmt nur diese Tinte.', ck: 'Tauch den Stift am Farbpunkt ein und nimm dann die farbige Linie', cok: 'Die Tinten hast du im Griff!', cng: 'Farbige Linien brauchen dieselbe Tinte. Noch einmal' },
  ru: { intro: 'Что такое «Линия одним росчерком»', origin: 'XVIII в. · Кёнигсберг (математика)', players: '1 игрок', time: '1–5 мин на задачу',
    hist: 'Можно ли провести каждую линию ровно один раз, не отрывая пера? В 1736 году математик Леонард Эйлер решил этот вопрос на задаче о семи кёнигсбергских мостах. Его ответ — можно, если точек с нечётным числом линий нет или их ровно две — стал началом теории графов.',
    win: 'Нажмите на точку и проведите все линии по одному разу, не отрывая пальца. Ни одну линию нельзя пройти дважды.',
    cult: 'В Германии дети рисуют «домик Николая» восемью линиями, не отрывая карандаша. На Вануату в южной части Тихого океана рисунки на песке ведут одним пальцем одной непрерывной линией — эта традиция внесена ЮНЕСКО в список нематериального наследия.',
    dt: 'Ведите по линиям', db: 'Нажмите на точку и ведите по линии, <b>не отрывая пальца</b>. У следующей точки линия заливается чернилами.', dk: 'Нарисуйте треугольник одним росчерком', dok: 'Готово! Каждая линия по разу.',
    ot: 'Каждая линия один раз', ob: 'Закрашенную линию <b>больше нельзя пройти</b>. В тупике верните палец назад по линии — она отмотается.', ok1: 'Нарисуйте все линии одним росчерком', ook: 'Отлично!', ong: 'Тупик. Попробуйте ещё раз',
    st: 'С чего начать?', sb: 'Если у <b>двух точек нечётное число линий</b>, начните с одной и закончите в другой. Если у всех чётное — начинайте где угодно.', sk: 'Нарисуйте домик Николая (с нижнего угла!)', sok: 'Домик Николая готов!', sng: 'Начните с точки с нечётным числом линий (нижний угол)',
    wt: 'Одностороннее', wb: 'Линию <b>со стрелками</b> можно провести только по стрелке.', wk: 'Следите за стрелками и нарисуйте всё', wok: 'Точно по стрелкам!', wng: 'Против стрелки нельзя. Ещё раз',
    bt: 'Двойные линии', bb: '<b>Двойную линию проводят дважды</b>: каждый проход закрашивает одну из двух дорожек.', bk: 'Пройдите двойную линию дважды и нарисуйте всё', bok: 'Оба прохода готовы!', bng: 'Двойной линии нужны два прохода. Ещё раз',
    ct: 'Смена чернил', cb: 'Проходя через <b>цветную точку</b>, перо набирает эти чернила. <b>Цветную (пунктирную) линию</b> можно провести только ими.', ck: 'Наберите чернила в цветной точке, затем — к цветной линии', cok: 'Чернила вам подвластны!', cng: 'Цветные линии — только тем же цветом. Ещё раз' },
  tr: { intro: 'Tek Çizgi nedir?', origin: '18. yy · Königsberg (matematik)', players: '1 kişi', time: 'Bulmaca başına 1–5 dk',
    hist: 'Kalemi kaldırmadan her çizgiyi tam bir kez çizebilir misin? 1736’da matematikçi Leonhard Euler bu soruyu Königsberg’in yedi köprüsü problemiyle çözdü. Cevabı — tek sayıda çizginin buluştuğu nokta hiç yoksa ya da tam iki tane varsa mümkündür — çizge kuramının başlangıcı oldu.',
    win: 'Bir noktaya bas ve parmağını kaldırmadan her çizgiyi bir kez izle. Hiçbir çizgi iki kez çizilemez.',
    cult: 'Almanya’da çocuklar “Nikolaus’un evi”ni kalemi kaldırmadan sekiz çizgiyle çizer. Güney Pasifik’teki Vanuatu’da kum resimleri tek parmakla, kesintisiz tek bir çizgiyle çizilir; bu gelenek UNESCO somut olmayan kültürel miras listesindedir.',
    dt: 'Çizgileri izle', db: 'Bir noktaya bas ve <b>parmağını kaldırmadan</b> çizgiyi izle. Sonraki noktaya varınca çizgi mürekkeple dolar.', dk: 'Üçgeni tek çizgide çiz', dok: 'Oldu! Her çizgi bir kez.',
    ot: 'Her çizgi yalnızca bir kez', ob: 'Mürekkeplenen çizgi <b>bir daha kullanılamaz</b>. Çıkmazda parmağını geldiğin çizgi boyunca geri götürürsen geri sarılır.', ok1: 'Tüm çizgileri tek çizgide çiz', ook: 'Harika!', ong: 'Çıkmaz. Tekrar dene',
    st: 'Nereden başlamalı?', sb: '<b>İki noktada tek sayıda çizgi</b> buluşuyorsa birinden başla, ötekinde bitir. Hepsi çiftse istediğin yerden başlayabilirsin.', sk: 'Nikolaus’un evini çiz (alt köşeden!)', sok: 'Nikolaus’un evi tamam!', sng: 'Tek sayıda çizginin buluştuğu noktadan (alt köşe) başla',
    wt: 'Tek yön', wb: '<b>Oklu çizgi</b> yalnızca ok yönünde çizilebilir.', wk: 'Oklara dikkat ederek hepsini çiz', wok: 'Tam ok yönünde!', wng: 'Oklu çizgide geri gidilmez. Tekrar',
    bt: 'Çift çizgi', bb: '<b>Çift çizgi iki kez çizilir</b>; her geçiş iki şeritten birini doldurur.', bk: 'Çift çizgiden iki kez geçip hepsini çiz', bok: 'İki geçiş de tamam!', bng: 'Çift çizgi iki geçiş ister. Tekrar',
    ct: 'Renk değiştir', cb: '<b>Renkli noktadan</b> geçince kalem o mürekkebe batar. <b>Renkli (kesikli) çizgi</b> yalnızca aynı renkle çizilir.', ck: 'Kalemi renkli noktada batır, sonra renkli çizgiye geç', cok: 'Mürekkeplerin ustası oldun!', cng: 'Renkli çizgi aynı renk ister. Tekrar' },
  id: { intro: 'Apa itu Garis Satu Goresan?', origin: 'Abad ke-18 · Königsberg (matematika)', players: '1 orang', time: '1–5 menit per soal',
    hist: 'Bisakah setiap garis digambar tepat sekali tanpa mengangkat pena? Pada 1736 matematikawan Leonhard Euler menjawabnya lewat soal tujuh jembatan Königsberg. Jawabannya — bisa bila tak ada titik, atau tepat dua titik, yang bertemu garis berjumlah ganjil — menjadi titik awal teori graf.',
    win: 'Tekan sebuah titik dan telusuri semua garis tepat sekali tanpa mengangkat jari. Tak ada garis yang boleh dilewati dua kali.',
    cult: 'Anak-anak Jerman menggambar “rumah Nikolaus” dengan delapan goresan tanpa mengangkat pensil. Di Vanuatu, Pasifik Selatan, gambar pasir dibuat dengan satu jari sebagai satu garis bersambung — tradisi yang tercatat sebagai warisan budaya takbenda UNESCO.',
    dt: 'Telusuri garis', db: 'Tekan sebuah titik dan telusuri garis <b>tanpa mengangkat jari</b>. Sampai di titik berikutnya, garis terisi tinta.', dk: 'Gambar segitiga dengan satu goresan', dok: 'Berhasil! Tiap garis sekali.',
    ot: 'Tiap garis hanya sekali', ob: 'Garis yang sudah bertinta <b>tak bisa dilewati lagi</b>. Di jalan buntu, gerakkan jari kembali di garis tadi untuk memutar mundur.', ok1: 'Gambar semua garis dengan satu goresan', ook: 'Bagus sekali!', ong: 'Jalan buntu. Coba lagi',
    st: 'Mulai dari mana?', sb: 'Bila <b>dua titik bertemu garis berjumlah ganjil</b>, mulailah dari salah satunya dan berakhir di yang lain. Bila semuanya genap, mulai dari mana saja.', sk: 'Gambar rumah Nikolaus (dari sudut bawah!)', sok: 'Rumah Nikolaus selesai!', sng: 'Mulai dari titik dengan garis berjumlah ganjil (sudut bawah)',
    wt: 'Satu arah', wb: 'Garis <b>berpanah</b> hanya bisa digambar searah panah.', wk: 'Perhatikan panah dan gambar semuanya', wok: 'Tepat searah panah!', wng: 'Garis berpanah tak bisa dibalik. Coba lagi',
    bt: 'Garis ganda', bb: '<b>Garis ganda digores dua kali</b>; setiap lintasan mengisi salah satu dari dua jalurnya.', bk: 'Lewati garis ganda dua kali dan gambar semuanya', bok: 'Dua lintasan beres!', bng: 'Garis ganda perlu dua lintasan. Coba lagi',
    ct: 'Ganti warna', cb: 'Melewati <b>titik berwarna</b> membuat penamu memakai tinta itu. <b>Garis berwarna (putus-putus)</b> hanya menerima tinta yang sama.', ck: 'Celupkan pena di titik berwarna, lalu ambil garis berwarna', cok: 'Kamu menguasai tintanya!', cng: 'Garis berwarna perlu tinta yang sama. Coba lagi' },
  hi: { intro: 'एक लकीर क्या है', origin: '18वीं सदी · कोनिग्सबर्ग (गणित)', players: '1 खिलाड़ी', time: 'हर पहेली 1–5 मिनट',
    hist: 'क्या क़लम उठाए बिना हर रेखा ठीक एक बार खींची जा सकती है? 1736 में गणितज्ञ लियोनहार्ड ऑयलर ने कोनिग्सबर्ग के सात पुलों की समस्या से इसका उत्तर दिया। उनका उत्तर — अगर विषम रेखाओं वाला कोई बिंदु न हो या ठीक दो हों, तो संभव है — ग्राफ़ सिद्धांत की शुरुआत बना।',
    win: 'किसी बिंदु को दबाएँ और उँगली उठाए बिना हर रेखा पर एक बार चलें। कोई रेखा दो बार नहीं खींची जा सकती।',
    cult: 'जर्मनी में बच्चे पेंसिल उठाए बिना आठ रेखाओं में “निकोलस का घर” बनाते हैं। दक्षिण प्रशांत के वानुअतु में रेत-चित्र एक उँगली से एक ही अटूट रेखा में बनाए जाते हैं — यह परंपरा यूनेस्को की अमूर्त विरासत सूची में है।',
    dt: 'रेखाओं पर चलें', db: 'बिंदु दबाएँ और <b>उँगली उठाए बिना</b> रेखा पर चलें। अगले बिंदु पर पहुँचते ही रेखा स्याही से भर जाती है।', dk: 'त्रिभुज को एक लकीर में बनाएँ', dok: 'हो गया! हर रेखा एक बार।',
    ot: 'हर रेखा सिर्फ़ एक बार', ob: 'स्याही वाली रेखा <b>फिर से नहीं ली जा सकती</b>। रास्ता बंद हो तो उँगली उसी रेखा पर वापस लाएँ, वह पीछे लौट जाएगी।', ok1: 'सारी रेखाएँ एक लकीर में बनाएँ', ook: 'शाबाश!', ong: 'रास्ता बंद। फिर कोशिश करें',
    st: 'शुरुआत कहाँ से?', sb: 'अगर <b>दो बिंदुओं पर विषम संख्या में रेखाएँ</b> मिलती हों, तो एक से शुरू करें और दूसरे पर ख़त्म। सब सम हों तो कहीं से भी शुरू करें।', sk: '“निकोलस का घर” बनाएँ (नीचे के कोने से!)', sok: 'निकोलस का घर तैयार!', sng: 'विषम रेखाओं वाले बिंदु (नीचे का कोना) से शुरू करें',
    wt: 'एकतरफ़ा', wb: '<b>तीर वाली रेखा</b> सिर्फ़ तीर की दिशा में खिंचती है।', wk: 'तीरों का ध्यान रखकर सब बनाएँ', wok: 'ठीक तीरों की दिशा में!', wng: 'तीर वाली रेखा उल्टी नहीं चलती। फिर से',
    bt: 'दोहरी रेखा', bb: '<b>दोहरी रेखा दो बार</b> खींची जाती है; हर बार उसकी दो पट्टियों में से एक भरती है।', bk: 'दोहरी रेखा से दो बार गुज़रकर सब बनाएँ', bok: 'दोनों बार हो गया!', bng: 'दोहरी रेखा को दो बार चाहिए। फिर से',
    ct: 'रंग बदलो', cb: '<b>रंगीन बिंदु</b> से गुज़रने पर क़लम उस स्याही में डूब जाती है। <b>रंगीन (टूटी) रेखा</b> सिर्फ़ उसी रंग से खिंचती है।', ck: 'रंगीन बिंदु पर स्याही लें, फिर रंगीन रेखा पर जाएँ', cok: 'स्याही पर आपकी पकड़ है!', cng: 'रंगीन रेखा को वही रंग चाहिए। फिर से' },
  ar: { intro: 'ما «بخطٍّ واحد»؟', origin: 'القرن 18 · كونيغسبرغ (الرياضيات)', players: 'لاعب واحد', time: '1–5 دقائق لكل لغز',
    hist: 'هل يمكن رسم كل خط مرة واحدة تمامًا دون رفع القلم؟ في عام 1736 حسم الرياضي ليونهارت أويلر السؤال بمسألة جسور كونيغسبرغ السبعة. وجوابه — يمكن ذلك إذا لم توجد نقطة تلتقي عندها خطوط بعدد فردي أو وُجدت نقطتان بالضبط — كان نقطة انطلاق نظرية المخططات.',
    win: 'اضغط نقطة وتتبّع كل الخطوط مرة واحدة دون رفع إصبعك. لا يجوز رسم خط مرتين.',
    cult: 'يرسم الأطفال في ألمانيا «بيت نيكولاوس» بثمانية خطوط دون رفع القلم. وفي فانواتو جنوب المحيط الهادئ تُرسم رسوم الرمل بإصبع واحد في خط متصل، وهو تقليد مُدرج في قائمة اليونسكو للتراث غير المادي.',
    dt: 'تتبّع الخطوط', db: 'اضغط نقطة وتتبّع الخط <b>دون رفع إصبعك</b>. عند الوصول إلى النقطة التالية يمتلئ الخط بالحبر.', dk: 'ارسم المثلث بخط واحد', dok: 'تمّ! كل خط مرة واحدة.',
    ot: 'كل خط مرة واحدة فقط', ob: 'الخط المحبَّر <b>لا يمكن المرور به ثانية</b>. عند الطريق المسدود أعد إصبعك على الخط الذي جئت منه ليُلفّ للخلف.', ok1: 'ارسم كل الخطوط بخط واحد', ook: 'أحسنت!', ong: 'طريق مسدود. حاول مجددًا',
    st: 'من أين أبدأ؟', sb: 'إذا التقت عند <b>نقطتين خطوط بعدد فردي</b> فابدأ من إحداهما وانتهِ عند الأخرى. وإذا كانت كلها زوجية فابدأ من أي مكان.', sk: 'ارسم بيت نيكولاوس (من زاوية سفلية!)', sok: 'اكتمل بيت نيكولاوس!', sng: 'ابدأ من نقطة تلتقي عندها خطوط بعدد فردي (زاوية سفلية)',
    wt: 'اتجاه واحد', wb: 'الخط <b>ذو الأسهم</b> لا يُرسم إلا في اتجاه السهم.', wk: 'انتبه للأسهم وارسم الكل', wok: 'تمامًا مع الأسهم!', wng: 'خط السهم لا يُعكس. حاول مجددًا',
    bt: 'خطوط مزدوجة', bb: '<b>الخط المزدوج يُرسم مرتين</b>؛ كل مرور يملأ أحد مساريه.', bk: 'مُرّ على الخط المزدوج مرتين وارسم الكل', bok: 'تمّ المروران!', bng: 'الخط المزدوج يحتاج مرورين. حاول مجددًا',
    ct: 'تغيير الحبر', cb: 'المرور بـ<b>نقطة ملوّنة</b> يغمس قلمك في حبرها. <b>الخط الملوّن (المتقطع)</b> لا يقبل إلا الحبر نفسه.', ck: 'اغمس القلم عند النقطة الملوّنة ثم اذهب إلى الخط الملوّن', cok: 'أتقنت الأحبار!', cng: 'الخط الملوّن يحتاج الحبر نفسه. حاول مجددًا' },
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
const u = k => (U[A.LANG] || U.en)[k] || U.en[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TW = x => window.TapWord ? TapWord.fix(x, A.LANG) : x;   // スマホ＝タップ、PC＝クリック
// the boards of the pages (packed puzzles)
const PZ = {
  draw: { n: [[50, 8], [8, 88], [92, 88]], e: [[0, 1], [1, 2], [2, 0]] },
  once: { n: [[50, 6], [12, 40], [88, 40], [26, 92], [74, 92]], e: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4]] },
  start: { n: [[50, 4], [10, 40], [90, 40], [10, 96], [90, 96]], e: [[3, 4], [3, 1], [4, 2], [1, 2], [3, 2], [4, 1], [1, 0], [2, 0]] },
  oneway: { n: [[12, 12], [88, 12], [88, 88], [12, 88]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2, '>']] },
  double: { n: [[14, 80], [86, 80], [50, 18]], e: [[0, 1, '2'], [1, 2], [2, 0]] },
  color: { n: [[14, 14], [86, 14], [86, 86], [14, 86], [50, 50]], e: [[0, 1], [1, 2], [2, 3, 'r'], [3, 0], [0, 4], [4, 2]], p: [[1, 1]] },
};
// the pages: the intro, six hands-on boards, the finish
const PAGES = [
  { id: 'intro' },
  { id: 'draw', t: 'dt', b: 'db', k: 'dk', ok: 'dok', ng: 'ong' },
  { id: 'once', t: 'ot', b: 'ob', k: 'ok1', ok: 'ook', ng: 'ong' },
  { id: 'start', t: 'st', b: 'sb', k: 'sk', ok: 'sok', ng: 'sng', start: 'sng', odd: true },
  { id: 'oneway', t: 'wt', b: 'wb', k: 'wk', ok: 'wok', ng: 'wng' },
  { id: 'double', t: 'bt', b: 'bb', k: 'bk', ok: 'bok', ng: 'bng' },
  { id: 'color', t: 'ct', b: 'cb', k: 'ck', ok: 'cok', ng: 'cng' },
  { id: '_finish' },
];
const STORE = 'aicoding-hitofude-rules';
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
  R.prev.onclick = () => go(page - 1); R.next.onclick = () => PAGES[page].id === '_finish' ? playNow() : go(page + 1); R.x.onclick = () => close();
  R.replay.onclick = () => { const P = PAGES[page]; if (live && P.k) runDemo(P, gen); };
  // phones: a swipe on the words turns the page (never on the board)
  let sx = null;
  R.root.addEventListener('touchstart', e => { sx = e.target.closest('.hfr-stage, button') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  R.root.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page + ((dx < 0) !== (document.documentElement.lang === 'ar') ? 1 : -1)); }, { passive: true });
  new ResizeObserver(() => { place(); moreMark(); }).observe(R.root);
  [R.head, R.copy].forEach(el => el.addEventListener('scroll', moreMark, { passive: true }));   // (2026-12-06) the fade under words that scroll
  built = true;
}
// the words that do not fit scroll; while there is more below, their lower edge fades (.more) so a reader sees the rest is there
function moreMark() { if (!R.root) return; [R.head, R.copy].forEach(el => { const cs = getComputedStyle(el), sc = cs.display !== 'contents' && /auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2; el.classList.toggle('more', sc && el.scrollTop + el.clientHeight < el.scrollHeight - 4); }); }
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
  // (2026-12-08 ユーザー「ボタンが縦に3並びになってるので、コンパクトにせいぜい二列に」) the last page has no buttons of its own: the
  // bottom row becomes 前へ ・ ステージで遊ぶ (閉じる is the ✕ at the top), one row on every screen
  R.next.textContent = u(P.id === '_finish' ? 'play' : 'next'); R.next.hidden = false;
  R.prog.style.setProperty('--f', page / (PAGES.length - 1));
  R.prog.querySelectorAll('[data-go]').forEach((b, i) => { b.className = (i === page ? 'cur ' : '') + (d[PAGES[i].id] ? 'ok' : ''); b.setAttribute('aria-label', `${u('step')} ${i + 1}`); if (i === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  R.mode.hidden = !P.k; R.replay.hidden = true; R.replay.textContent = '↺ ' + u('replay');
  R.tk.innerHTML = '';
  if (P.id === 'intro') {
    mark('intro');
    R.head.innerHTML = `<h2>${esc(w('intro'))}</h2><div class="hfr-facts"><span><small>${esc(u('originL'))}</small>${esc(w('origin'))}</span><span><small>${esc(u('playersL'))}</small>${esc(w('players'))}</span><span><small>${esc(u('timeL'))}</small>${esc(w('time'))}</span></div>` +
      [['hist', u('hist'), w('hist'), '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6"/>'], ['win', u('winL'), TW(w('win')), '<path d="M4 18C8 6 13 6 20 16"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="16" r="2"/>'], ['cult', u('cultL'), w('cult'), '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>']]
        .map(([c, h, b, ic]) => `<section class="hfr-sec ${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${esc(h)}</b><p>${b}</p></section>`).join('');
    R.board.innerHTML = heroSvg('house');
  } else if (P.id === '_finish') {
    mark('_finish');
    R.head.innerHTML = `<h2>${esc(u('finT'))}</h2><div class="hfr-body"><p>${esc(u('finB'))}</p></div>`;
    R.board.innerHTML = heroSvg('fin');
  } else {
    R.head.innerHTML = headHtml(P, page);
    R.tk.innerHTML = `<div class="hfr-q"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l3.5-1 11-11-2.5-2.5-11 11z"/><path d="M14.5 6.5 17 9"/></svg><span>${TW(w(P.k))}</span></div><div class="hfr-fb" aria-live="polite"><span></span><button type="button" class="hfr-again" hidden>↺ ${esc(u('again'))}</button></div>`;
    R.tk.querySelector('.hfr-again').onclick = () => { if (live) turn(P, my); };
    startBoard(P, my, !!d[P.id]);
  }
  // the page comes in from the side it is heading to (the dialog itself stays)
  [R.head, R.tk, R.board].forEach(el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); });
  R.head.scrollTop = 0; R.copy.scrollTop = 0; moreMark(); requestAnimationFrame(moreMark);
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
  // (2026-12-08 ユーザー「ルールコース、スマホだと盤面が小さくて触りにくいので大きくしてください」) on a phone the figure grows to the
  // board's room (the cap on its closest points' gap lifted); a page that shows the counts of lines keeps room at the sides for the
  // counts (set beside their points, see place) and a band at the foot for the legend (線が奇数本の点), so neither ever sits on a point
  const ph = () => innerWidth <= 760;
  const b = HB.create(cv, { mini: true, gapMax: () => .62,   /* (2026-12-11 ユーザー「ルールコースの盤が小さいのも共通で修正」) PC too: a small figure grows to fill its stage */ pad: () => ph() ? (P.odd ? 50 : 26) : 0, padTop: () => ph() ? 28 : 0, botGap: () => ph() && P.odd ? 58 : 0, theme: A.theme, onLayout: () => requestAnimationFrame(place), sound: SND, haptics: () => !demoOn && A.DB.vib,
    onMove: (st, ev) => { if (demoOn || !live) return; if (ev.type === 'start') { say(''); if (P.start && st.start != null && live.P.deg[st.start] % 2 === 0 && live.P.deg.some(x => x & 1)) say(w(P.start), 'ng'); } },
    onDead: () => { if (demoOn || gen !== my) return; say(w(P.ng), 'ng'); setTimeout(() => { if (gen === my && live) turn(P, my); }, 1900); },
    onDone: () => { if (demoOn || gen !== my) return; mark(P.id); say(w(P.ok), 'ok'); A.SND.hint();
      const bt = R.prog.querySelector(`[data-go="${page}"]`); if (bt) bt.classList.add('ok'); R.tk.querySelector('.hfr-again').hidden = false;
      setTimeout(() => { if (gen === my) go(page + 1); }, 2200); } });
  live = { b, P: HE.parse(PZ[P.id]), page: P };
  R.board.querySelector('.hfr-shield').addEventListener('pointerdown', e => { e.preventDefault(); if (demoOn) { demoOn = false; turn(P, my); } });
  requestAnimationFrame(() => { if (gen !== my) return; live.b.load(live.P); place();
    if (cleared) turn(P, my); else runDemo(P, my); });
}
// hand the board over: a fresh figure, the task's words; on 「どこから始める？」 the odd points keep a soft ring
function turn(P, my) {
  if (gen !== my || !live) return;
  demoOn = false; R.board.querySelector('.hfr-shield').hidden = true; finger(null);
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); setMode('turn'); say(''); R.tk.querySelector('.hfr-again').hidden = true;
  overlay(P.odd ? 'odd' : '');
}
// the example: the counts of lines (start page), then a ghost fingertip draws the answer along the real lines
async function runDemo(P, my) {
  if (gen !== my || !live) return;
  const alive = () => gen === my && demoOn && live;
  demoOn = true; setMode('demo'); say(''); R.board.querySelector('.hfr-shield').hidden = false;
  live.P = HE.parse(PZ[P.id]); live.b.load(live.P); overlay(''); finger(null);
  const b = live.b, Pz = live.P, sol = HE.solve(Pz); if (!sol) return turn(P, my);
  await sleep(450); if (!alive()) return;
  if (P.odd) { overlay('deg'); await sleep(1700); if (!alive()) return; overlay('odd'); await sleep(900); if (!alive()) return; }
  const [sx, sy] = b.localXY(sol.start); finger([sx, sy], true); await sleep(380); if (!alive()) return;
  b.synth('down', sx, sy); finger([sx, sy], false, true);
  const side = R.board.clientWidth || 300, speed = side / 1150;   // px per ms: a calm, even hand
  for (const m of sol.path) {
    const pts = b.lanePts(m.e, m.from); let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const dur = Math.max(260, L / speed), t0 = performance.now();
    await new Promise(res => { const f = () => { if (!alive()) return res(); const q = Math.min(1, (performance.now() - t0) / dur), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      let s = e * L, i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; } const f2 = seg[i] ? Math.min(1, s / seg[i]) : 1, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f2, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f2;
      b.synth('move', x, y); finger([x, y], false, true); if (q < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    if (!alive()) return; await sleep(110); if (!alive()) return;
  }
  b.synth('up'); finger(null);
  await sleep(1900); if (!alive()) return;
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
  const W = R.board.clientWidth, H = R.board.clientHeight, Pz = live.P, b = live.b; sv.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!ovMode) { sv.innerHTML = ''; return; }
  const { NR } = b.metrics; let h = '';
  Pz.nodes.forEach((_, i) => { if (!Pz.deg[i]) return; const [x, y] = b.localXY(i), odd = Pz.deg[i] % 2 === 1;
    if (odd) h += `<g class="odd" transform="translate(${x} ${y})"><circle r="${NR * 2.6}"/><circle class="p" r="${NR * 2.6}"/></g>`;
    // the count sits off its point, outwards: on the diagonal, or on a phone straight to the side (the board is wide there and the
    // figure fills its height, so above and below a point there is no room)
    if (ovMode === 'deg') { const rB = Math.max(11, NR * 1.7), side = innerWidth <= 760, o = side ? NR * 2.6 + rB + 3 : (NR * 2.6 + rB) * .74, dx = x < W / 2 ? -1 : 1, dy = side ? 0 : y < H / 2 ? -1 : 1, bx = x + dx * o, by = y + dy * o;
      h += `<g transform="translate(${bx} ${by})"><g class="deg${odd ? ' o' : ''}" style="--d:${i * 90}ms"><circle r="${rB}"/><text dy=".35em">${Pz.deg[i]}</text></g></g>`; } });
  if (ovMode === 'odd' || ovMode === 'deg') h += `<foreignObject x="0" y="${H - 30}" width="${W}" height="30"><div xmlns="http://www.w3.org/1999/xhtml" class="hfr-leg"><i></i>${esc(u('odd'))}</div></foreignObject>`;
  sv.innerHTML = h;
}
// the intro's and the finish's pictures: the ink draws itself (SVG stroke, CSS only)
function heroSvg(kind) {
  const c = HB.stops(A.theme).map(v => `rgb(${v.map(x => Math.round(x)).join(',')})`), grad = `<linearGradient id="hfrG" x1="0" y1="1" x2="1" y2="0">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  if (kind === 'house') {
    const N = [[50, 4], [10, 40], [90, 40], [10, 96], [90, 96]], E = PZ.start.e, d = 'M10 96L90 96L10 40L50 4L90 40L10 40L10 96L90 40L90 96';
    return `<svg class="hfr-hero house" viewBox="-14 -14 128 128" aria-hidden="true"><defs>${grad}<radialGradient id="hfrB" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".4" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient></defs>
      <g class="gd">${E.map(([a, b2]) => `<path d="M${N[a]}L${N[b2]}"/>`).join('')}</g><path class="ink" pathLength="1" d="${d}"/><path class="gl" pathLength="1" d="${d}"/>
      ${N.map(([x, y], i) => `<g class="nd${i >= 3 ? ' odd' : ''}" transform="translate(${x} ${y})"><circle class="r" r="9"/><circle r="4.6"/><circle class="gz" r="4.6"/></g>`).join('')}</svg>`;
  }
  const d = 'M6 31C12 7 25 6 32 20S50 35 58 9';
  return `<svg class="hfr-hero fin" viewBox="-4 -6 72 50" aria-hidden="true"><defs>${grad}</defs><path class="gd" d="${d}"/><path class="ink" pathLength="1" d="${d}"/><path class="gl" pathLength="1" d="${d}"/>
    ${[[6, 31], [32, 20], [58, 9]].map(([x, y]) => `<circle class="nd" cx="${x}" cy="${y}" r="3.4"/>`).join('')}
    ${[[14, 6, 0], [50, 30, 1], [60, -1, 2], [28, 36, 3], [-1, 14, 4]].map(([x, y, i]) => `<path class="sp" style="--d:${1.5 + i * .22}s" transform="translate(${x} ${y})" d="M0-3.2L.7-.7 3.2 0 .7.7 0 3.2-.7.7-3.2 0-.7-.7z"/>`).join('')}</svg>`;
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
window.HitoRules = { open, close, get page() { return page; } };
})();
