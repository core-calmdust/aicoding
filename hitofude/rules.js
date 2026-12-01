/* ひとふでライン — the hands-on rules (shared/ruletour.js): what it is (Euler, the house of Nicholas, sand drawings),
   trace the lines, each line once, where to start (the odd points), one-way lines, double lines, colour dips.
   Every page's board is the real drawing board (board.js, mini), checked by the engine. Words in 14 languages below. */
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
// the boards of the pages (packed puzzles)
const PZ = {
  draw: { n: [[50, 8], [8, 88], [92, 88]], e: [[0, 1], [1, 2], [2, 0]] },
  once: { n: [[50, 6], [12, 40], [88, 40], [26, 92], [74, 92]], e: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [1, 4]] },
  start: { n: [[50, 4], [10, 40], [90, 40], [10, 96], [90, 96]], e: [[3, 4], [3, 1], [4, 2], [1, 2], [3, 2], [4, 1], [1, 0], [2, 0]] },
  oneway: { n: [[12, 12], [88, 12], [88, 88], [12, 88]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2, '>']] },
  double: { n: [[14, 80], [86, 80], [50, 18]], e: [[0, 1, '2'], [1, 2], [2, 0]] },
  color: { n: [[14, 14], [86, 14], [86, 86], [14, 86], [50, 50]], e: [[0, 1], [1, 2], [2, 3, 'r'], [3, 0], [0, 4], [4, 2]], p: [[1, 1]] },
};
let live = null;
function mini(api, key, msgs) {
  if (live) { live.destroy(); live = null; }
  api.board.innerHTML = '<canvas class="hb-cv"></canvas>';
  const cv = api.board.querySelector('canvas');
  const P = HE.parse(PZ[key]);
  let used = new Set();
  const b = HB.create(cv, { mini: true, theme: A.theme, sound: A.SND, haptics: () => A.DB.vib,
    onMove: (st, ev) => { if (ev.type === 'start' && msgs.start && st.start != null && P.deg[st.start] % 2 === 0 && P.deg.some(d => d & 1)) api.say(msgs.start, 'ng'); },
    onDead: () => { if (!api.alive()) return; api.ng(msgs.ng, { reset: true, delay: 1900 }); },
    onDone: () => { if (!api.alive()) return; api.ok(msgs.ok); } });
  live = b;
  requestAnimationFrame(() => b.load(P));
}
let TOUR = null;
function tour() {
  if (TOUR) return TOUR;
  const pg = (id, t, b, k, key, ok, ng, start) => ({ id, title: () => w(t), body: () => w(b), task: () => w(k), setup(api) { mini(api, key, { ok: w(ok), ng: w(ng || 'ong'), start: start ? w(start) : null }); } });
  const pages = [
    { id: 'intro', title: () => w('intro'), body: '', html: () => RuleTour.intro({ lang: A.LANG, img: '../images/atlas/hitofude.webp', origin: w('origin'), players: w('players'), time: w('time'), history: w('hist'), win: w('win'), culture: w('cult') }) },
    pg('draw', 'dt', 'db', 'dk', 'draw', 'dok'),
    pg('once', 'ot', 'ob', 'ok1', 'once', 'ook'),
    pg('start', 'st', 'sb', 'sk', 'start', 'sok', 'sng', 'sng'),
    pg('oneway', 'wt', 'wb', 'wk', 'oneway', 'wok', 'wng'),
    pg('double', 'bt', 'bb', 'bk', 'double', 'bok', 'bng'),
    pg('color', 'ct', 'cb', 'ck', 'color', 'cok', 'cng'),
  ];
  TOUR = RuleTour.create({ mount: '#rulesBody', store: 'aicoding-hitofude-rules', lang: () => A.LANG, pages,
    close: () => close(), play: () => { close(); const G = A.G; if (!G && document.body.dataset.screen === 'home') { const b = document.getElementById('heroGo'); if (b) b.click(); } },
    sound: k => { if (k === 'ok') A.SND.hint(); } });
  return TOUR;
}
function open(page) {
  const wrap = $('#rulesWrap'); wrap.hidden = false; requestAnimationFrame(() => wrap.classList.add('on'));
  if (A.G && A.G.running) { /* the clock keeps running: the rules are part of the attempt */ }
  const T = tour(); T.open(page != null ? page : 0);
}
function close() { if (TOUR) TOUR.stop(); if (live) { live.destroy(); live = null; } const wrap = $('#rulesWrap'); wrap.classList.remove('on'); wrap.hidden = true; }
$('#rulesWrap').addEventListener('click', e => { if (e.target.id === 'rulesWrap') close(); });
window.HitoRules = { open, close };
})();
