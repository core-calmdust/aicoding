/* だつごくスライダー！ — texts for the 2026-10 rules (laser / heavy safe / shutters / lights / vents) and 10-cell time attack. 10 languages; wins over earlier files. */
(function () {
'use strict';
const I = window.JB_I18N = window.JB_I18N || {};
const add = (l, o) => { I[l] = Object.assign(I[l] || {}, o); };
add('ja', {
  'ta.perf': '最短で脱出',
  'mo.laser': 'レーザー', 'mo.laser.s': '赤い光線に囚人は入れない。', 'mo.laser.r': '壁の発射口から赤いレーザーが出ています。囚人はレーザーの上に入れません。ブロックや木箱を置けば光線をさえぎれます。',
  'mo.heavy': '重い金庫', 'mo.heavy.s': '金庫は1手に1マスしか動かない。', 'mo.heavy.r': '鉄の金庫はとても重く、1手で1マスしか動かせません。ほかのブロックは今までどおり何マスでも動かせます。',
  'mo.shutter': '交互シャッター', 'mo.shutter.s': '赤と青のシャッターが1手ごとに入れ替わる。', 'mo.shutter.r': '1手ごとに赤と青のシャッターが交互に閉まります（最初は赤が閉まっている）。閉まったマスには入れません。シャッターの上にいるブロックは閉じ込められず、そのまま動けます。',
  'mo.lights': '消灯スイッチ', 'mo.lights.s': 'スイッチを踏むと看守が回れ右。', 'mo.lights.r': 'ブロックや囚人がスイッチのマスに乗ると一瞬消灯！ 驚いた看守が全員その場で向きを反対にします。看守は1手ごとに歩きます。',
  'mo.vent': '通気ダクト', 'mo.vent.s': '小さな木箱はダクトでワープ。', 'mo.vent.r': '1マスの木箱がダクトの上で止まると、もう一方のダクトから出てきます（出口側がふさがっていなければ）。囚人は大きすぎて入れません。',
  'mo.ta': '10連タイムアタック', 'mo.ta.s': '10部屋を連続で脱出するタイムを競う。', 'mo.ta.r': 'だんだん難しくなる10部屋を続けて脱出し、合計タイムを競います。部屋は毎日変わり、全員同じ問題。ルール説明中は時間が止まります。',
  'in.laser': '囚人はレーザーに入れない。', 'in.heavy': '金庫は1手1マス。', 'in.shutter': '赤と青が1手ごとに入れ替わる。', 'in.lights': 'スイッチで看守が回れ右。', 'in.vent': '木箱はダクトでワープ。', 'in.ta': '10部屋をノンストップで！',
  'ex.laser': '木箱でレーザーをさえぎってから囚人を通そう。', 'ex.heavy': '金庫は1マスずつしか動かない。', 'ex.shutter': '赤が閉まっている間は、青のほうが通れる。', 'ex.lights': 'スイッチを踏むと看守が反対向きに。', 'ex.vent': '木箱がダクトに止まると反対側から出てくる。', 'ex.ta': '10部屋を脱出するまでのタイムを競う。',
  'tip.lights': '消灯！ 看守が回れ右した！', 'ta.q': '部屋', 'ach.ta1': '10連タイムアタックを完走', 'ach.ta60': '10連タイムアタックを60秒以内',
  'ach.modesAll': 'ルールモード全750問クリア',
});
add('en', {
  'ta.perf': 'Perfect escapes',
  'mo.laser': 'Lasers', 'mo.laser.s': 'Inmates can’t step into the red beam.', 'mo.laser.r': 'Emitters in the walls fire red lasers. Inmates can’t step into a beam. Put a block or crate in the way to cut it.',
  'mo.heavy': 'Heavy Safe', 'mo.heavy.s': 'The safe moves only one cell a move.', 'mo.heavy.r': 'The steel safe is very heavy: each move shifts it just one cell. Other blocks still slide as far as you like.',
  'mo.shutter': 'Shutters', 'mo.shutter.s': 'Red and blue shutters swap every move.', 'mo.shutter.r': 'Red and blue shutters close in turn with every move (red starts closed). Nothing can enter a closed one; a block already standing in one is not trapped.',
  'mo.lights': 'Lights Out', 'mo.lights.s': 'Hit the switch and the guards turn round.', 'mo.lights.r': 'When a block or an inmate lands on the switch, the lights go out for a moment and every guard turns round where he stands. Guards walk with every move.',
  'mo.vent': 'Air Vents', 'mo.vent.s': 'Small crates warp through the vent.', 'mo.vent.r': 'A one-cell crate that stops on a vent comes out of the other vent (if it is free). Inmates are too big to fit.',
  'mo.ta': '10-Cell Time Attack', 'mo.ta.s': 'Race through 10 cells in a row.', 'mo.ta.r': 'Escape 10 cells in a row, each a little harder, as fast as you can. The cells change every day and are the same for everyone. The clock stops while a rule is explained.',
  'in.laser': 'Inmates can’t enter a beam.', 'in.heavy': 'The safe moves one cell a move.', 'in.shutter': 'Red and blue swap every move.', 'in.lights': 'The switch turns the guards round.', 'in.vent': 'Crates warp through vents.', 'in.ta': '10 cells, non-stop!',
  'ex.laser': 'Block the beam with the crate, then walk the inmate out.', 'ex.heavy': 'The safe moves only one cell at a time.', 'ex.shutter': 'While red is shut, blue is open.', 'ex.lights': 'Step on the switch and the guard turns round.', 'ex.vent': 'A crate stopping on a vent pops out of the other one.', 'ex.ta': 'Your time over 10 escapes.',
  'tip.lights': 'Lights out! The guards turned round!', 'ta.q': 'Cell', 'ach.ta1': 'Finish a 10-cell time attack', 'ach.ta60': '10-cell time attack under 60 s',
  'ach.modesAll': 'Clear all 750 rule-mode stages',
});
add('zh', {
  'ta.perf': '最短逃脱',
  'mo.laser': '激光', 'mo.laser.s': '囚犯不能进入红色激光。', 'mo.laser.r': '墙上的发射口射出红色激光。囚犯不能走进激光。放一个方块或木箱就能挡住光线。',
  'mo.heavy': '沉重保险箱', 'mo.heavy.s': '保险箱每步只能移动1格。', 'mo.heavy.r': '铁保险箱非常重，每步只能移动1格。其他方块照常想滑多远都行。',
  'mo.shutter': '交替闸门', 'mo.shutter.s': '红蓝闸门每步交替开关。', 'mo.shutter.r': '每走一步，红色和蓝色闸门轮流关闭（一开始红色关闭）。关闭的格子不能进入；已经停在闸门上的方块不会被困住。',
  'mo.lights': '熄灯开关', 'mo.lights.s': '踩开关，看守就转身。', 'mo.lights.r': '方块或囚犯停到开关上时会瞬间熄灯，所有看守原地掉头。看守每步都会走。',
  'mo.vent': '通风管', 'mo.vent.s': '小木箱可以通过通风管传送。', 'mo.vent.r': '1格的木箱停在通风口上时，会从另一个通风口出来（如果那里空着）。囚犯太大钻不进去。',
  'mo.ta': '10连计时赛', 'mo.ta.s': '连续逃出10间牢房比速度。', 'mo.ta.r': '连续逃出10间逐渐变难的牢房，比较总用时。牢房每天更换，所有人题目相同。规则说明时计时暂停。',
  'in.laser': '囚犯不能进入激光。', 'in.heavy': '保险箱每步1格。', 'in.shutter': '红蓝每步交替。', 'in.lights': '开关让看守转身。', 'in.vent': '木箱通过通风管传送。', 'in.ta': '10间牢房不停歇！',
  'ex.laser': '先用木箱挡住激光，再让囚犯通过。', 'ex.heavy': '保险箱只能一格一格移动。', 'ex.shutter': '红色关闭时，蓝色是开着的。', 'ex.lights': '踩下开关，看守就会掉头。', 'ex.vent': '木箱停在通风口，会从另一头出来。', 'ex.ta': '比拼逃出10间牢房的时间。',
  'tip.lights': '熄灯！看守转身了！', 'ta.q': '牢房', 'ach.ta1': '完成10连计时赛', 'ach.ta60': '60秒内完成10连计时赛',
  'ach.modesAll': '通关全部750个规则模式关卡',
});
add('ko', {
  'ta.perf': '최단 탈출',
  'mo.laser': '레이저', 'mo.laser.s': '죄수는 빨간 광선에 들어갈 수 없다.', 'mo.laser.r': '벽의 발사구에서 빨간 레이저가 나온다. 죄수는 레이저 위로 들어갈 수 없다. 블록이나 나무상자를 놓으면 광선을 막을 수 있다.',
  'mo.heavy': '무거운 금고', 'mo.heavy.s': '금고는 한 수에 한 칸만.', 'mo.heavy.r': '철 금고는 아주 무거워서 한 수에 한 칸만 움직인다. 다른 블록은 평소처럼 몇 칸이든 움직일 수 있다.',
  'mo.shutter': '교대 셔터', 'mo.shutter.s': '빨강・파랑 셔터가 한 수마다 바뀐다.', 'mo.shutter.r': '한 수마다 빨강과 파랑 셔터가 번갈아 닫힌다(처음엔 빨강이 닫힘). 닫힌 칸에는 들어갈 수 없다. 이미 셔터 위에 있는 블록은 갇히지 않는다.',
  'mo.lights': '소등 스위치', 'mo.lights.s': '스위치를 밟으면 간수가 뒤로 돈다.', 'mo.lights.r': '블록이나 죄수가 스위치 칸에 올라가면 순간 소등! 놀란 간수가 모두 제자리에서 방향을 바꾼다. 간수는 한 수마다 걷는다.',
  'mo.vent': '환기 덕트', 'mo.vent.s': '작은 상자는 덕트로 워프.', 'mo.vent.r': '1칸 나무상자가 덕트 위에 멈추면 다른 덕트로 나온다(비어 있을 때). 죄수는 너무 커서 못 들어간다.',
  'mo.ta': '10연속 타임어택', 'mo.ta.s': '10개 감방을 연속 탈출하는 시간 승부.', 'mo.ta.r': '점점 어려워지는 10개 감방을 연속으로 탈출해 합계 시간을 겨룬다. 감방은 매일 바뀌고 모두 같은 문제. 규칙 설명 중에는 시간이 멈춘다.',
  'in.laser': '죄수는 레이저에 못 들어간다.', 'in.heavy': '금고는 한 수에 한 칸.', 'in.shutter': '빨강・파랑이 한 수마다 교대.', 'in.lights': '스위치로 간수가 뒤로 돈다.', 'in.vent': '상자는 덕트로 워프.', 'in.ta': '10개 감방 논스톱!',
  'ex.laser': '상자로 레이저를 막고 죄수를 통과시키자.', 'ex.heavy': '금고는 한 칸씩만 움직인다.', 'ex.shutter': '빨강이 닫힌 동안 파랑은 열려 있다.', 'ex.lights': '스위치를 밟으면 간수가 반대로.', 'ex.vent': '상자가 덕트에 멈추면 반대편에서 나온다.', 'ex.ta': '10개 감방 탈출 시간 승부.',
  'tip.lights': '소등! 간수가 뒤로 돌았다!', 'ta.q': '감방', 'ach.ta1': '10연속 타임어택 완주', 'ach.ta60': '10연속 타임어택 60초 이내',
  'ach.modesAll': '규칙 모드 750스테이지 전부 클리어',
});
add('es', {
  'ta.perf': 'Fugas perfectas',
  'mo.laser': 'Láseres', 'mo.laser.s': 'Los presos no pueden entrar en el rayo rojo.', 'mo.laser.r': 'Emisores en las paredes disparan láseres rojos. Un preso no puede entrar en un rayo. Pon un bloque o una caja delante para cortarlo.',
  'mo.heavy': 'Caja fuerte', 'mo.heavy.s': 'La caja fuerte avanza una casilla por jugada.', 'mo.heavy.r': 'La caja fuerte de acero pesa muchísimo: cada jugada la mueve solo una casilla. Los demás bloques se deslizan lo que quieras.',
  'mo.shutter': 'Persianas', 'mo.shutter.s': 'Las persianas roja y azul se turnan.', 'mo.shutter.r': 'Con cada jugada se cierran por turnos las persianas rojas y azules (al principio, la roja). Nada entra en una cerrada; un bloque que ya está encima no queda atrapado.',
  'mo.lights': 'Apagón', 'mo.lights.s': 'Pisa el interruptor y los guardias se giran.', 'mo.lights.r': 'Cuando un bloque o un preso cae en el interruptor, se apagan las luces un instante y todos los guardias se dan la vuelta. Los guardias andan con cada jugada.',
  'mo.vent': 'Conductos', 'mo.vent.s': 'Las cajas pequeñas se teletransportan.', 'mo.vent.r': 'Una caja de una casilla que se para en un conducto sale por el otro (si está libre). Los presos no caben.',
  'mo.ta': 'Contrarreloj de 10', 'mo.ta.s': 'Escapa de 10 celdas seguidas a toda prisa.', 'mo.ta.r': 'Escapa de 10 celdas seguidas, cada una algo más difícil, lo más rápido posible. Cambian cada día y son iguales para todos. El reloj se para mientras se explica una regla.',
  'in.laser': 'Los presos no entran en un rayo.', 'in.heavy': 'La caja fuerte, una casilla por jugada.', 'in.shutter': 'Roja y azul se turnan cada jugada.', 'in.lights': 'El interruptor gira a los guardias.', 'in.vent': 'Las cajas viajan por los conductos.', 'in.ta': '¡10 celdas sin parar!',
  'ex.laser': 'Corta el rayo con la caja y saca al preso.', 'ex.heavy': 'La caja fuerte va casilla a casilla.', 'ex.shutter': 'Mientras la roja está cerrada, la azul está abierta.', 'ex.lights': 'Pisa el interruptor y el guardia se gira.', 'ex.vent': 'La caja que para en un conducto sale por el otro.', 'ex.ta': 'Tu tiempo en 10 fugas.',
  'tip.lights': '¡Apagón! ¡Los guardias se han girado!', 'ta.q': 'Celda', 'ach.ta1': 'Termina una contrarreloj de 10', 'ach.ta60': 'Contrarreloj de 10 en menos de 60 s',
  'ach.modesAll': 'Supera las 750 fases de modos',
});
add('fr', {
  'ta.perf': 'Évasions parfaites',
  'mo.laser': 'Lasers', 'mo.laser.s': 'Les détenus ne peuvent pas entrer dans le rayon rouge.', 'mo.laser.r': 'Des émetteurs dans les murs tirent des lasers rouges. Un détenu ne peut pas entrer dans un rayon. Place un bloc ou une caisse devant pour le couper.',
  'mo.heavy': 'Coffre-fort', 'mo.heavy.s': 'Le coffre n’avance que d’une case par coup.', 'mo.heavy.r': 'Le coffre en acier est très lourd : chaque coup ne le déplace que d’une case. Les autres blocs glissent aussi loin que tu veux.',
  'mo.shutter': 'Volets', 'mo.shutter.s': 'Les volets rouges et bleus alternent.', 'mo.shutter.r': 'À chaque coup, les volets rouges et bleus se ferment à tour de rôle (le rouge est fermé au début). Rien n’entre dans un volet fermé ; un bloc déjà dessus n’est pas coincé.',
  'mo.lights': 'Coupure de courant', 'mo.lights.s': 'L’interrupteur fait demi-tour aux gardes.', 'mo.lights.r': 'Quand un bloc ou un détenu arrive sur l’interrupteur, la lumière s’éteint un instant et tous les gardes font demi-tour. Les gardes marchent à chaque coup.',
  'mo.vent': 'Conduits d’aération', 'mo.vent.s': 'Les petites caisses passent par les conduits.', 'mo.vent.r': 'Une caisse d’une case qui s’arrête sur un conduit ressort par l’autre (s’il est libre). Les détenus sont trop gros.',
  'mo.ta': 'Contre-la-montre 10', 'mo.ta.s': 'Évade-toi de 10 cellules d’affilée, vite.', 'mo.ta.r': 'Évade-toi de 10 cellules d’affilée, de plus en plus dures, le plus vite possible. Elles changent chaque jour et sont les mêmes pour tous. Le chrono s’arrête pendant l’explication d’une règle.',
  'in.laser': 'Les détenus n’entrent pas dans un rayon.', 'in.heavy': 'Le coffre : une case par coup.', 'in.shutter': 'Rouge et bleu alternent à chaque coup.', 'in.lights': 'L’interrupteur retourne les gardes.', 'in.vent': 'Les caisses passent par les conduits.', 'in.ta': '10 cellules sans pause !',
  'ex.laser': 'Coupe le rayon avec la caisse, puis fais sortir le détenu.', 'ex.heavy': 'Le coffre avance case par case.', 'ex.shutter': 'Quand le rouge est fermé, le bleu est ouvert.', 'ex.lights': 'Marche sur l’interrupteur et le garde fait demi-tour.', 'ex.vent': 'Une caisse arrêtée sur un conduit ressort de l’autre.', 'ex.ta': 'Ton temps sur 10 évasions.',
  'tip.lights': 'Coupure ! Les gardes ont fait demi-tour !', 'ta.q': 'Cellule', 'ach.ta1': 'Finir un contre-la-montre 10', 'ach.ta60': 'Contre-la-montre 10 en moins de 60 s',
  'ach.modesAll': 'Réussir les 750 niveaux des modes',
});
add('pt', {
  'ta.perf': 'Fugas perfeitas',
  'mo.laser': 'Lasers', 'mo.laser.s': 'Os presos não podem entrar no raio vermelho.', 'mo.laser.r': 'Emissores nas paredes disparam lasers vermelhos. Um preso não pode entrar num raio. Ponha um bloco ou caixa na frente para cortá-lo.',
  'mo.heavy': 'Cofre pesado', 'mo.heavy.s': 'O cofre anda só uma casa por jogada.', 'mo.heavy.r': 'O cofre de aço é muito pesado: cada jogada o move só uma casa. Os outros blocos deslizam quanto quiser.',
  'mo.shutter': 'Persianas', 'mo.shutter.s': 'Persianas vermelha e azul se alternam.', 'mo.shutter.r': 'A cada jogada, as persianas vermelhas e azuis fecham alternadamente (a vermelha começa fechada). Nada entra numa fechada; um bloco que já está nela não fica preso.',
  'mo.lights': 'Apagão', 'mo.lights.s': 'Pise no interruptor e os guardas se viram.', 'mo.lights.r': 'Quando um bloco ou preso para no interruptor, as luzes apagam por um instante e todos os guardas dão meia-volta. Os guardas andam a cada jogada.',
  'mo.vent': 'Dutos de ar', 'mo.vent.s': 'Caixas pequenas passam pelos dutos.', 'mo.vent.r': 'Uma caixa de uma casa que para num duto sai pelo outro (se estiver livre). Os presos são grandes demais.',
  'mo.ta': 'Contra o relógio 10', 'mo.ta.s': 'Fuja de 10 celas seguidas o mais rápido possível.', 'mo.ta.r': 'Fuja de 10 celas seguidas, cada uma um pouco mais difícil, o mais rápido possível. Mudam todo dia e são iguais para todos. O relógio para durante a explicação de uma regra.',
  'in.laser': 'Presos não entram num raio.', 'in.heavy': 'O cofre: uma casa por jogada.', 'in.shutter': 'Vermelha e azul se alternam.', 'in.lights': 'O interruptor vira os guardas.', 'in.vent': 'Caixas viajam pelos dutos.', 'in.ta': '10 celas sem parar!',
  'ex.laser': 'Corte o raio com a caixa e tire o preso.', 'ex.heavy': 'O cofre anda casa por casa.', 'ex.shutter': 'Enquanto a vermelha está fechada, a azul está aberta.', 'ex.lights': 'Pise no interruptor e o guarda se vira.', 'ex.vent': 'A caixa que para num duto sai pelo outro.', 'ex.ta': 'Seu tempo em 10 fugas.',
  'tip.lights': 'Apagão! Os guardas se viraram!', 'ta.q': 'Cela', 'ach.ta1': 'Termine um contra o relógio 10', 'ach.ta60': 'Contra o relógio 10 em menos de 60 s',
  'ach.modesAll': 'Passe as 750 fases dos modos',
});
add('de', {
  'ta.perf': 'Perfekte Ausbrüche',
  'mo.laser': 'Laser', 'mo.laser.s': 'Häftlinge dürfen nicht in den roten Strahl.', 'mo.laser.r': 'Sender in den Wänden schießen rote Laser. Häftlinge können nicht in einen Strahl gehen. Stell einen Block oder eine Kiste davor, um ihn zu unterbrechen.',
  'mo.heavy': 'Schwerer Tresor', 'mo.heavy.s': 'Der Tresor bewegt sich nur ein Feld pro Zug.', 'mo.heavy.r': 'Der Stahltresor ist sehr schwer: Jeder Zug schiebt ihn nur ein Feld. Andere Blöcke gleiten so weit du willst.',
  'mo.shutter': 'Rollgitter', 'mo.shutter.s': 'Rote und blaue Gitter wechseln jeden Zug.', 'mo.shutter.r': 'Mit jedem Zug schließen abwechselnd die roten und die blauen Gitter (zu Beginn das rote). In ein geschlossenes Gitter kommt nichts hinein; ein Block, der schon darauf steht, bleibt beweglich.',
  'mo.lights': 'Licht aus', 'mo.lights.s': 'Schalter drücken – die Wärter drehen um.', 'mo.lights.r': 'Landet ein Block oder Häftling auf dem Schalter, geht kurz das Licht aus und alle Wärter drehen auf der Stelle um. Wärter gehen mit jedem Zug.',
  'mo.vent': 'Lüftungsschacht', 'mo.vent.s': 'Kleine Kisten reisen durch den Schacht.', 'mo.vent.r': 'Eine 1-Feld-Kiste, die auf einem Schacht anhält, kommt aus dem anderen heraus (wenn er frei ist). Häftlinge sind zu groß.',
  'mo.ta': '10er-Zeitrennen', 'mo.ta.s': 'Flieh aus 10 Zellen hintereinander – auf Zeit.', 'mo.ta.r': 'Flieh aus 10 Zellen hintereinander, jede etwas schwerer, so schnell du kannst. Die Zellen wechseln täglich und sind für alle gleich. Während eine Regel erklärt wird, steht die Uhr.',
  'in.laser': 'Häftlinge nicht in den Strahl.', 'in.heavy': 'Tresor: ein Feld pro Zug.', 'in.shutter': 'Rot und Blau wechseln jeden Zug.', 'in.lights': 'Der Schalter dreht die Wärter um.', 'in.vent': 'Kisten reisen durch Schächte.', 'in.ta': '10 Zellen ohne Pause!',
  'ex.laser': 'Unterbrich den Strahl mit der Kiste, dann lauf raus.', 'ex.heavy': 'Der Tresor bewegt sich Feld für Feld.', 'ex.shutter': 'Solange Rot zu ist, ist Blau offen.', 'ex.lights': 'Tritt auf den Schalter und der Wärter dreht um.', 'ex.vent': 'Eine Kiste auf einem Schacht kommt aus dem anderen.', 'ex.ta': 'Deine Zeit für 10 Ausbrüche.',
  'tip.lights': 'Licht aus! Die Wärter haben umgedreht!', 'ta.q': 'Zelle', 'ach.ta1': 'Ein 10er-Zeitrennen beenden', 'ach.ta60': '10er-Zeitrennen unter 60 s',
  'ach.modesAll': 'Alle 750 Modusstufen lösen',
});
add('hi', {
  'ta.perf': 'सबसे कम चालों में',
  'mo.laser': 'लेज़र', 'mo.laser.s': 'कैदी लाल किरण में नहीं जा सकते।', 'mo.laser.r': 'दीवारों में लगे यंत्र लाल लेज़र छोड़ते हैं। कैदी किरण में नहीं जा सकता। किरण रोकने के लिए सामने कोई ब्लॉक या बक्सा रखो।',
  'mo.heavy': 'भारी तिजोरी', 'mo.heavy.s': 'तिजोरी एक चाल में सिर्फ़ एक खाना।', 'mo.heavy.r': 'स्टील की तिजोरी बहुत भारी है: हर चाल में वह सिर्फ़ एक खाना खिसकती है। बाकी ब्लॉक पहले की तरह जितना चाहो खिसकते हैं।',
  'mo.shutter': 'बदलते शटर', 'mo.shutter.s': 'लाल और नीले शटर हर चाल बदलते हैं।', 'mo.shutter.r': 'हर चाल पर लाल और नीले शटर बारी-बारी से बंद होते हैं (शुरू में लाल बंद)। बंद शटर में कुछ नहीं जा सकता; जो ब्लॉक पहले से उस पर है वह फँसता नहीं।',
  'mo.lights': 'बत्ती गुल', 'mo.lights.s': 'स्विच दबाओ, पहरेदार पलट जाएँगे।', 'mo.lights.r': 'जब कोई ब्लॉक या कैदी स्विच पर आता है तो पल भर बत्ती बुझती है और सारे पहरेदार वहीं पलट जाते हैं। पहरेदार हर चाल पर चलते हैं।',
  'mo.vent': 'हवा की नली', 'mo.vent.s': 'छोटे बक्से नली से निकल जाते हैं।', 'mo.vent.r': 'एक खाने का बक्सा नली पर रुके तो दूसरी नली से निकलता है (अगर वह खाली हो)। कैदी बहुत बड़े हैं।',
  'mo.ta': '10 कोठरी टाइम अटैक', 'mo.ta.s': 'लगातार 10 कोठरियों से भागो, समय के साथ।', 'mo.ta.r': 'लगातार 10 कोठरियों से, हर एक थोड़ी कठिन, जितनी जल्दी हो सके भागो। कोठरियाँ रोज़ बदलती हैं और सबके लिए एक जैसी। नियम समझाते समय घड़ी रुकी रहती है।',
  'in.laser': 'कैदी किरण में नहीं जाते।', 'in.heavy': 'तिजोरी: एक चाल, एक खाना।', 'in.shutter': 'लाल-नीला हर चाल बदलता है।', 'in.lights': 'स्विच पहरेदारों को पलटता है।', 'in.vent': 'बक्से नली से निकलते हैं।', 'in.ta': '10 कोठरियाँ, बिना रुके!',
  'ex.laser': 'बक्से से किरण रोको, फिर कैदी को निकालो।', 'ex.heavy': 'तिजोरी एक-एक खाना चलती है।', 'ex.shutter': 'जब लाल बंद हो, नीला खुला है।', 'ex.lights': 'स्विच दबाओ, पहरेदार पलट जाएगा।', 'ex.vent': 'नली पर रुका बक्सा दूसरी से निकलता है।', 'ex.ta': '10 भागने का कुल समय।',
  'tip.lights': 'बत्ती गुल! पहरेदार पलट गए!', 'ta.q': 'कोठरी', 'ach.ta1': '10 कोठरी टाइम अटैक पूरा करो', 'ach.ta60': '60 सेकंड में 10 कोठरी टाइम अटैक',
  'ach.modesAll': 'मोड के सभी 750 स्टेज पार करें',
});
add('ar', {
  'ta.perf': 'هروب مثالي',
  'mo.laser': 'الليزر', 'mo.laser.s': 'لا يدخل السجين الشعاع الأحمر.', 'mo.laser.r': 'تطلق أجهزة في الجدران أشعة ليزر حمراء. لا يستطيع السجين دخول الشعاع. ضع كتلة أو صندوقًا أمامه لقطعه.',
  'mo.heavy': 'الخزنة الثقيلة', 'mo.heavy.s': 'الخزنة تتحرك خانة واحدة فقط كل حركة.', 'mo.heavy.r': 'الخزنة الفولاذية ثقيلة جدًا: كل حركة تزيحها خانة واحدة فقط. أما بقية الكتل فتنزلق كما تشاء.',
  'mo.shutter': 'البوابات المتناوبة', 'mo.shutter.s': 'البوابات الحمراء والزرقاء تتبادل كل حركة.', 'mo.shutter.r': 'مع كل حركة تُغلق البوابات الحمراء والزرقاء بالتناوب (الحمراء مغلقة في البداية). لا يدخل شيء بوابة مغلقة، والكتلة الواقفة عليها أصلًا لا تُحبس.',
  'mo.lights': 'إطفاء الأنوار', 'mo.lights.s': 'اضغط المفتاح فيستدير الحراس.', 'mo.lights.r': 'عندما تقف كتلة أو سجين على المفتاح تنطفئ الأنوار لحظة ويستدير كل الحراس في أماكنهم. يمشي الحراس مع كل حركة.',
  'mo.vent': 'فتحات التهوية', 'mo.vent.s': 'الصناديق الصغيرة تنتقل عبر الفتحات.', 'mo.vent.r': 'الصندوق ذو الخانة الواحدة إذا توقف على فتحة يخرج من الأخرى (إن كانت فارغة). السجناء أكبر من أن يدخلوها.',
  'mo.ta': 'تحدي الوقت ١٠', 'mo.ta.s': 'اهرب من ١٠ زنازين متتالية بأسرع وقت.', 'mo.ta.r': 'اهرب من ١٠ زنازين متتالية، كل واحدة أصعب قليلًا، بأسرع ما يمكن. تتغير يوميًا وهي نفسها للجميع. يتوقف المؤقت أثناء شرح القاعدة.',
  'in.laser': 'لا يدخل السجين الشعاع.', 'in.heavy': 'الخزنة: خانة لكل حركة.', 'in.shutter': 'الأحمر والأزرق يتبادلان كل حركة.', 'in.lights': 'المفتاح يدير الحراس.', 'in.vent': 'الصناديق تنتقل عبر الفتحات.', 'in.ta': '١٠ زنازين بلا توقف!',
  'ex.laser': 'اقطع الشعاع بالصندوق ثم أخرج السجين.', 'ex.heavy': 'الخزنة تتحرك خانة خانة.', 'ex.shutter': 'ما دام الأحمر مغلقًا فالأزرق مفتوح.', 'ex.lights': 'قف على المفتاح فيستدير الحارس.', 'ex.vent': 'الصندوق المتوقف على فتحة يخرج من الأخرى.', 'ex.ta': 'وقتك في ١٠ عمليات هروب.',
  'tip.lights': 'انطفأت الأنوار! استدار الحراس!', 'ta.q': 'زنزانة', 'ach.ta1': 'أكمل تحدي الوقت ١٠', 'ach.ta60': 'تحدي الوقت ١٠ في أقل من ٦٠ ث',
  'ach.modesAll': 'أنهِ مراحل الأوضاع الـ750 كلها',
});
add('ru', {
  'ta.perf': 'Идеальные побеги',
  'mo.laser': 'Лазеры', 'mo.laser.s': 'Узник не может войти в красный луч.', 'mo.laser.r': 'Излучатели в стенах стреляют красными лазерами. Узник не может шагнуть в луч. Поставьте блок или ящик на пути, чтобы перекрыть его.',
  'mo.heavy': 'Тяжёлый сейф', 'mo.heavy.s': 'Сейф сдвигается лишь на 1 клетку за ход.', 'mo.heavy.r': 'Стальной сейф очень тяжёлый: за ход он сдвигается только на одну клетку. Остальные блоки скользят сколько угодно.',
  'mo.shutter': 'Шторки', 'mo.shutter.s': 'Красные и синие шторки меняются каждый ход.', 'mo.shutter.r': 'Красные и синие шторки закрываются по очереди с каждым ходом (сначала закрыты красные). В закрытую клетку не войти; блок, уже стоящий в ней, не заперт.',
  'mo.lights': 'Свет погас', 'mo.lights.s': 'Нажмите выключатель — охрана развернётся.', 'mo.lights.r': 'Когда блок или узник встаёт на выключатель, свет на миг гаснет, и все охранники разворачиваются на месте. Охрана ходит с каждым ходом.',
  'mo.vent': 'Вентиляция', 'mo.vent.s': 'Маленькие ящики телепортируются через шахту.', 'mo.vent.r': 'Ящик в одну клетку, остановившийся на вентиляции, выходит из другой (если она свободна). Узник слишком велик и не пролезет.',
  'mo.ta': 'Забег на 10 камер', 'mo.ta.s': 'Пройдите 10 камер подряд на время.', 'mo.ta.r': 'Сбегите из 10 камер подряд, каждая чуть сложнее, как можно быстрее. Камеры меняются каждый день и одинаковы для всех. Пока объясняется правило, время стоит.',
  'in.laser': 'Узник не может войти в луч.', 'in.heavy': 'Сейф — 1 клетка за ход.', 'in.shutter': 'Красные и синие меняются каждый ход.', 'in.lights': 'Выключатель разворачивает охрану.', 'in.vent': 'Ящики проходят через вентиляцию.', 'in.ta': '10 камер без остановки!',
  'ex.laser': 'Перекройте луч ящиком, затем выведите узника.', 'ex.heavy': 'Сейф двигается только на одну клетку за раз.', 'ex.shutter': 'Пока красные закрыты, синие открыты.', 'ex.lights': 'Встаньте на выключатель — охранник развернётся.', 'ex.vent': 'Ящик на вентиляции выскакивает из другой.', 'ex.ta': 'Ваше время на 10 побегов.',
  'tip.lights': 'Свет погас! Охрана развернулась!', 'ta.q': 'Камера', 'ach.ta1': 'Пройти забег на 10 камер', 'ach.ta60': 'Забег на 10 камер быстрее 60 с',
  'ach.modesAll': 'Пройти все 750 уровней с правилами',
});
add('zh-TW', {
  'ta.perf': '以最少步數逃出',
  'mo.laser': '雷射', 'mo.laser.s': '囚犯無法進入紅色光束。', 'mo.laser.r': '牆上的發射口射出紅色雷射。囚犯無法走進雷射。放上方塊或木箱就能擋住光束。',
  'mo.heavy': '沉重保險箱', 'mo.heavy.s': '保險箱1步只能移動1格。', 'mo.heavy.r': '鐵製保險箱非常重，1步只能移動1格。其他方塊照樣可以移動任意格數。',
  'mo.shutter': '交替鐵捲門', 'mo.shutter.s': '紅藍鐵捲門每一步輪流開關。', 'mo.shutter.r': '每走一步，紅色和藍色鐵捲門就輪流關上（一開始紅色是關的）。關上的格子無法進入。已經在鐵捲門上的方塊不會被關住，可以照常移動。',
  'mo.lights': '熄燈開關', 'mo.lights.s': '踩下開關，守衛就向後轉。', 'mo.lights.r': '方塊或囚犯踩上開關的格子時會瞬間熄燈！嚇一跳的守衛全都原地轉向。守衛每一步都會走。',
  'mo.vent': '通風管', 'mo.vent.s': '小木箱可以穿過通風管瞬移。', 'mo.vent.r': '1格的木箱停在通風管上時，會從另一個通風管出來（出口沒被擋住時）。囚犯太大鑽不進去。',
  'mo.ta': '10連計時挑戰', 'mo.ta.s': '比賽連續逃出10間的時間。', 'mo.ta.r': '連續逃出越來越難的10間牢房，比賽總時間。牢房每天更換，所有人題目相同。說明規則時計時會暫停。',
  'in.laser': '囚犯無法進入雷射。', 'in.heavy': '保險箱1步1格。', 'in.shutter': '紅藍每一步輪流切換。', 'in.lights': '開關讓守衛向後轉。', 'in.vent': '木箱可穿過通風管瞬移。', 'in.ta': '10間牢房一口氣衝！',
  'ex.laser': '先用木箱擋住雷射，再讓囚犯通過。', 'ex.heavy': '保險箱一次只能移動1格。', 'ex.shutter': '紅色關著時，藍色那邊可以通過。', 'ex.lights': '踩下開關，守衛就會轉向。', 'ex.vent': '木箱停在通風管上，就會從另一邊出來。', 'ex.ta': '比賽逃出10間牢房的時間。',
  'tip.lights': '熄燈！守衛向後轉了！', 'ta.q': '牢房', 'ach.ta1': '完成10連計時挑戰', 'ach.ta60': '10連計時挑戰在60秒內完成',
  'ach.modesAll': '規則模式全部750關通過',
});
add('id', {
  'ta.perf': 'Kabur sempurna',
  'mo.laser': 'Laser', 'mo.laser.s': 'Napi tak bisa masuk sinar merah.', 'mo.laser.r': 'Pemancar di dinding menembakkan laser merah. Napi tak bisa melangkah ke sinar. Taruh blok atau peti di jalurnya untuk memutusnya.',
  'mo.heavy': 'Brankas Berat', 'mo.heavy.s': 'Brankas hanya bergeser satu petak per langkah.', 'mo.heavy.r': 'Brankas baja sangat berat: tiap langkah hanya menggesernya satu petak. Blok lain tetap meluncur sejauh yang kamu mau.',
  'mo.shutter': 'Rolling Door', 'mo.shutter.s': 'Pintu merah dan biru bergantian tiap langkah.', 'mo.shutter.r': 'Pintu merah dan biru menutup bergantian tiap langkah (merah tertutup lebih dulu). Tak ada yang bisa masuk ke yang tertutup; blok yang sudah di sana tidak terkurung.',
  'mo.lights': 'Lampu Padam', 'mo.lights.s': 'Injak sakelar dan penjaga berbalik.', 'mo.lights.r': 'Saat blok atau napi mendarat di sakelar, lampu padam sesaat dan semua penjaga berbalik di tempat. Penjaga berjalan tiap langkah.',
  'mo.vent': 'Saluran Udara', 'mo.vent.s': 'Peti kecil berpindah lewat saluran.', 'mo.vent.r': 'Peti satu petak yang berhenti di saluran keluar dari saluran lainnya (jika kosong). Napi terlalu besar untuk masuk.',
  'mo.ta': 'Time Attack 10 Sel', 'mo.ta.s': 'Berpacu melewati 10 sel berturut-turut.', 'mo.ta.r': 'Kabur dari 10 sel berturut-turut, masing-masing sedikit lebih sulit, secepat mungkin. Selnya berganti tiap hari dan sama untuk semua. Jam berhenti saat aturan dijelaskan.',
  'in.laser': 'Napi tak bisa masuk sinar.', 'in.heavy': 'Brankas satu petak per langkah.', 'in.shutter': 'Merah dan biru bergantian tiap langkah.', 'in.lights': 'Sakelar membalikkan penjaga.', 'in.vent': 'Peti berpindah lewat saluran.', 'in.ta': '10 sel, tanpa henti!',
  'ex.laser': 'Halangi sinar dengan peti, lalu bawa napi keluar.', 'ex.heavy': 'Brankas hanya bergeser satu petak tiap kali.', 'ex.shutter': 'Saat merah tertutup, biru terbuka.', 'ex.lights': 'Injak sakelar dan penjaga berbalik.', 'ex.vent': 'Peti yang berhenti di saluran muncul dari saluran lain.', 'ex.ta': 'Waktumu untuk 10 pelarian.',
  'tip.lights': 'Lampu padam! Penjaga berbalik!', 'ta.q': 'Sel', 'ach.ta1': 'Selesaikan time attack 10 sel', 'ach.ta60': 'Time attack 10 sel di bawah 60 dtk',
  'ach.modesAll': 'Selesaikan semua 750 stage mode aturan',
});
add('tr', {
  'ta.perf': 'Kusursuz kaçışlar',
  'mo.laser': 'Lazerler', 'mo.laser.s': 'Mahkûm kırmızı ışına giremez.', 'mo.laser.r': 'Duvardaki yayıcılar kırmızı lazer atar. Mahkûm ışına adım atamaz. Işını kesmek için yoluna bir blok ya da sandık koy.',
  'mo.heavy': 'Ağır Kasa', 'mo.heavy.s': 'Kasa her hamlede yalnızca bir kare gider.', 'mo.heavy.r': 'Çelik kasa çok ağır: her hamle onu yalnızca bir kare kaydırır. Diğer bloklar istediğin kadar kayar.',
  'mo.shutter': 'Kepenkler', 'mo.shutter.s': 'Kırmızı ve mavi kepenkler her hamlede yer değiştirir.', 'mo.shutter.r': 'Kırmızı ve mavi kepenkler her hamlede sırayla kapanır (önce kırmızı kapalı). Kapalı olana hiçbir şey giremez; zaten içinde duran blok kapana kısılmaz.',
  'mo.lights': 'Işıklar Söndü', 'mo.lights.s': 'Şaltere bas, gardiyanlar geri dönsün.', 'mo.lights.r': 'Bir blok ya da mahkûm şaltere geldiğinde ışıklar bir an söner ve tüm gardiyanlar olduğu yerde geri döner. Gardiyanlar her hamlede yürür.',
  'mo.vent': 'Hava Kanalları', 'mo.vent.s': 'Küçük sandıklar kanaldan ışınlanır.', 'mo.vent.r': 'Bir kanalın üstünde duran tek karelik sandık diğer kanaldan çıkar (boşsa). Mahkûmlar sığmayacak kadar büyük.',
  'mo.ta': '10 Hücre Zamana Karşı', 'mo.ta.s': '10 hücreyi art arda geç, süreyle yarış.', 'mo.ta.r': 'Her biri biraz daha zor 10 hücreden art arda olabildiğince hızlı kaç. Hücreler her gün değişir ve herkes için aynıdır. Kural anlatılırken saat durur.',
  'in.laser': 'Mahkûm ışına giremez.', 'in.heavy': 'Kasa her hamlede bir kare.', 'in.shutter': 'Kırmızı ve mavi her hamlede değişir.', 'in.lights': 'Şalter gardiyanları döndürür.', 'in.vent': 'Sandıklar kanaldan ışınlanır.', 'in.ta': '10 hücre, durmadan!',
  'ex.laser': 'Işını sandıkla kes, sonra mahkûmu çıkar.', 'ex.heavy': 'Kasa her seferinde yalnızca bir kare gider.', 'ex.shutter': 'Kırmızı kapalıyken mavi açık.', 'ex.lights': 'Şaltere bas, gardiyan geri döner.', 'ex.vent': 'Kanalda duran sandık diğerinden fırlar.', 'ex.ta': '10 kaçıştaki toplam süren.',
  'tip.lights': 'Işıklar söndü! Gardiyanlar geri döndü!', 'ta.q': 'Hücre', 'ach.ta1': '10 hücre zamana karşıyı bitir', 'ach.ta60': '10 hücre zamana karşı 60 sn altında',
  'ach.modesAll': '750 kural modu bölümünün hepsini geç',
});
})();

/* 2026-10-28: four more mix courses (Fremantle 初級, Dartmoor 中級, Colditz / Lecumberri 上級); Abashiri becomes 超上級 */
(function () {
const I = window.JB_I18N = window.JB_I18N || {};
const add = (l, o) => { I[l] = Object.assign(I[l] || {}, o); };
add('ja', {"cs.fremantle": "フリーマントル", "cs.fremantle.d": "西オーストラリアの石灰岩の刑務所。いろいろなルールが混ざる、やさしい初級コース。", "cs.dartmoor": "ダートムーア", "cs.dartmoor.d": "霧の荒野に建つイギリスの石の刑務所。いろいろなルールが混ざる中級コース。", "cs.colditz": "コルディッツ", "cs.colditz.d": "丘の上のおとぎ話の城が舞台の上級ミックスコース。レーザーや重い金庫、シャッター、消灯スイッチ、通気口など新ギミックが勢ぞろい！", "cs.lecumberri": "レクンベリ", "cs.lecumberri.d": "メキシコシティの「黒い宮殿」。レーザー・重い金庫・シャッター・消灯スイッチ・通気口の新ギミックが入りまじる上級ミックスコース。", "cs.abashiri.d": "北海道・最果ての監獄。長い手順の脱出が続く超上級コース。"});
add('en', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "A limestone prison in Western Australia. An easy, beginner course where different rules start to mix.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "A granite prison on England’s misty moor — a medium course where the rules start to mix.", "cs.colditz": "Colditz", "cs.colditz.d": "A hard mixed-rule course in a fairy-tale hilltop castle, packed with the newer gadgets: lasers, heavy safes, shutters, lights-out switches and air vents!", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "Mexico City's \"Black Palace\": a hard mixed-rule course where lasers, heavy safes, shutters, lights-out switches and air vents all appear."});
add('zh', {"cs.fremantle": "弗里曼特尔", "cs.fremantle.d": "西澳大利亚的石灰岩监狱。各种规则混在一起的轻松初级路线。", "cs.dartmoor": "达特穆尔", "cs.dartmoor.d": "坐落在英格兰雾中荒原上的花岗岩监狱。各种规则混在一起的中级路线。", "cs.colditz": "科尔迪茨", "cs.colditz.d": "童话般山顶城堡里的高级混合规则关卡，激光、重型保险箱、卷帘门、熄灯开关、通风口等新机关全部登场！", "cs.lecumberri": "莱昆贝里", "cs.lecumberri.d": "墨西哥城的“黑色宫殿”：激光、重型保险箱、卷帘门、熄灯开关和通风口等新机关齐登场的高级混合规则路线。", "cs.abashiri.d": "北海道最东端的监狱。步骤漫长的超高级路线。"});
add('ko', {"cs.fremantle": "프리맨틀", "cs.fremantle.d": "서호주의 석회암 교도소. 여러 규칙이 섞이는 쉬운 초급 코스.", "cs.dartmoor": "다트무어", "cs.dartmoor.d": "안개 낀 잉글랜드 황야에 선 화강암 교도소. 여러 규칙이 섞이는 중급 코스.", "cs.colditz": "콜디츠", "cs.colditz.d": "동화 같은 언덕 위 성이 무대인 상급 혼합 코스. 레이저, 무거운 금고, 셔터, 소등 스위치, 환기구 등 새 장치가 총출동!", "cs.lecumberri": "레쿰베리", "cs.lecumberri.d": "멕시코시티의 ‘검은 궁전’. 레이저·무거운 금고·셔터·소등 스위치·환기구 등 새 장치가 뒤섞인 상급 혼합 코스.", "cs.abashiri.d": "홋카이도 끝자락의 감옥. 긴 수순의 탈출이 이어지는 최상급 코스."});
add('es', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Una prisión de piedra caliza en Australia Occidental. Un recorrido fácil de nivel inicial donde se mezclan reglas.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "Una prisión de granito en un páramo inglés lleno de niebla: curso intermedio donde las reglas se mezclan.", "cs.colditz": "Colditz", "cs.colditz.d": "Un recorrido difícil de reglas mixtas en un castillo de cuento sobre una colina, con los nuevos artilugios: láseres, cajas fuertes pesadas, persianas, interruptores de apagón y conductos de aire.", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "El “Palacio Negro” de Ciudad de México: un recorrido difícil de reglas mixtas con láseres, cajas fuertes pesadas, cortinas metálicas, interruptores de apagón y ductos de ventilación."});
add('fr', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Une prison en calcaire d’Australie-Occidentale. Un parcours facile pour débutants où les règles commencent à se mêler.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "Une prison de granit sur la lande brumeuse anglaise : un parcours intermédiaire où les règles se mélangent.", "cs.colditz": "Colditz", "cs.colditz.d": "Un parcours difficile aux règles mixtes dans un château de conte perché sur sa colline, avec tous les nouveaux gadgets : lasers, coffres lourds, volets, interrupteurs d’extinction et bouches d’aération !", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "Le « Palais noir » de Mexico : un parcours difficile aux règles mixtes, avec lasers, coffres lourds, volets, interrupteurs d’extinction et conduits d’aération."});
add('pt', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Uma prisão de calcário na Austrália Ocidental. Um percurso fácil, nível iniciante, onde várias regras se misturam.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "Uma prisão de granito na charneca enevoada da Inglaterra: curso intermediário onde as regras se misturam.", "cs.colditz": "Colditz", "cs.colditz.d": "Um percurso difícil de regras mistas num castelo de conto de fadas no alto do morro, com as novas engenhocas: lasers, cofres pesados, persianas, interruptores de apagão e dutos de ar!", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "O “Palácio Negro” da Cidade do México: um percurso difícil de regras mistas com lasers, cofres pesados, portas de aço, interruptores de apagão e dutos de ar."});
add('de', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Ein Kalksteingefängnis in Westaustralien. Ein leichter Einsteigerkurs, in dem sich verschiedene Regeln mischen.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "Ein Granitgefängnis im nebligen englischen Moor – ein mittlerer Kurs, in dem sich die Regeln mischen.", "cs.colditz": "Colditz", "cs.colditz.d": "Ein schwerer Kurs mit gemischten Regeln in einem Märchenschloss auf dem Hügel – mit allen neuen Kniffen: Laser, schwere Tresore, Rollläden, Lichtschalter und Lüftungsschächte!", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "Der „Schwarze Palast“ von Mexiko-Stadt: ein schwerer Kurs mit gemischten Regeln – Laser, schwere Tresore, Rollläden, Lichtschalter und Lüftungsschächte."});
add('hi', {"cs.fremantle": "फ़्रीमैंटल", "cs.fremantle.d": "पश्चिमी ऑस्ट्रेलिया की चूना-पत्थर की जेल। आसान शुरुआती कोर्स, जहाँ अलग-अलग नियम मिलने लगते हैं।", "cs.dartmoor": "डार्टमूर", "cs.dartmoor.d": "इंग्लैंड के धुंधले बंजर पर बना ग्रेनाइट का जेल — मध्यम स्तर का कोर्स, जहाँ नियम आपस में मिलने लगते हैं।", "cs.colditz": "कोल्डिट्ज़", "cs.colditz.d": "पहाड़ी पर बने परीकथा जैसे महल में कठिन मिश्रित-नियम कोर्स, जिसमें सारे नए उपकरण हैं: लेज़र, भारी तिजोरियाँ, शटर, बत्ती-बुझाने वाले स्विच और हवा के रोशनदान!", "cs.lecumberri": "लेकुम्बेरी", "cs.lecumberri.d": "मेक्सिको सिटी का “काला महल”: लेज़र, भारी तिजोरियाँ, शटर, बत्ती-बुझाऊ स्विच और हवा की नलियों वाला कठिन मिश्रित-नियम कोर्स।"});
add('ar', {"cs.fremantle": "فريمانتل", "cs.fremantle.d": "سجن من الحجر الجيري في غرب أستراليا. مسار سهل للمبتدئين تختلط فيه قواعد مختلفة.", "cs.dartmoor": "دارتمور", "cs.dartmoor.d": "سجن من الغرانيت على مستنقعات إنجلترا الضبابية، مسار متوسط تبدأ فيه القواعد بالاختلاط.", "cs.colditz": "كولديتس", "cs.colditz.d": "مسار صعب بقواعد مختلطة في قلعة خيالية على قمة تل، تجتمع فيه الأدوات الجديدة: الليزر والخزائن الثقيلة والمصاريع ومفاتيح إطفاء الأنوار وفتحات التهوية!", "cs.lecumberri": "ليكومبيري", "cs.lecumberri.d": "«القصر الأسود» في مدينة مكسيكو: مسار صعب بقواعد مختلطة تظهر فيه أشعة الليزر والخزائن الثقيلة والمصاريع ومفاتيح إطفاء الأنوار وفتحات التهوية."});
add('ru', {"cs.fremantle": "Фримантл", "cs.fremantle.d": "Известняковая тюрьма в Западной Австралии. Лёгкий курс для начинающих, где правила начинают смешиваться.", "cs.dartmoor": "Дартмур", "cs.dartmoor.d": "Гранитная тюрьма на туманных пустошах Англии — средний курс со смешанными правилами.", "cs.colditz": "Кольдиц", "cs.colditz.d": "Сказочный замок на холме. Сложно — появляются лазеры и другие новые механики.", "cs.lecumberri": "Лекумберри", "cs.lecumberri.d": "«Чёрный дворец» Мехико. Сложно, со всеми новыми механиками вперемешку.", "cs.abashiri.d": "Японская тюрьма на краю Хоккайдо. Курс Эксперт+ с длинными побегами."});
add('zh-TW', {"cs.fremantle": "費利曼圖", "cs.fremantle.d": "西澳的石灰岩監獄。各種規則混在一起的輕鬆初級路線。", "cs.dartmoor": "達特穆爾", "cs.dartmoor.d": "矗立在英格蘭霧中荒原的花崗岩監獄。各種規則混在一起的中級路線。", "cs.colditz": "柯爾迪茲", "cs.colditz.d": "山丘上童話般的城堡。雷射等新機關也會登場的高級路線。", "cs.lecumberri": "萊昆貝里", "cs.lecumberri.d": "墨西哥城的「黑色宮殿」。新機關混在一起的高級路線。", "cs.abashiri.d": "北海道最邊陲的監獄。步驟漫長的超高級路線。"});
add('id', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Penjara batu kapur di Australia Barat. Rute mudah untuk pemula, tempat berbagai aturan mulai bercampur.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "Penjara granit di padang berkabut Inggris — rute sedang tempat aturan mulai bercampur.", "cs.colditz": "Colditz", "cs.colditz.d": "Kastel dongeng di atas bukit. Sulit — laser dan gimik baru lainnya ikut muncul.", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "“Istana Hitam” Kota Meksiko. Sulit, dengan semua gimik baru bercampur.", "cs.abashiri.d": "Penjara Jepang di ujung Hokkaido. Rute Ahli+ dengan pelarian panjang."});
add('tr', {"cs.fremantle": "Fremantle", "cs.fremantle.d": "Batı Avustralya’da kireçtaşından bir hapishane. Farklı kuralların karışmaya başladığı kolay bir başlangıç parkuru.", "cs.dartmoor": "Dartmoor", "cs.dartmoor.d": "İngiltere’nin sisli bozkırında granit bir hapishane — kuralların karıştığı orta seviye parkur.", "cs.colditz": "Colditz", "cs.colditz.d": "Tepe üstünde masalsı bir şato. Zor — lazerler ve diğer yeni mekanikler de katılır.", "cs.lecumberri": "Lecumberri", "cs.lecumberri.d": "Meksiko’nun “Kara Sarayı”. Zor, tüm yeni mekanikler karışık.", "cs.abashiri.d": "Hokkaido’nun en ucundaki Japon hapishanesi. Uzun firarlarla dolu Uzman+ parkuru."});
add('ja', { 'cs.colditz.d': '丘の上のおとぎ話のような城。レーザーなど新ギミックも登場する上級コース。', 'cs.lecumberri.d': 'メキシコシティの「黒い宮殿」。新ギミックが入りまじる上級コース。' });
add('en', { 'cs.colditz.d': 'A fairy-tale castle on a hill. Hard — lasers and the other new gadgets join in.', 'cs.lecumberri.d': 'Mexico City’s “Black Palace”. Hard, with all the new gadgets mixed in.' });
// Google sign-in + cloud sync (settings / profile)
add('ja', {"sync.google": "Googleでログイン", "sync.on": "Google連携中", "sync.title": "Google連携・クラウド同期", "sync.desc": "Googleでログインすると、クリアしたステージ・★・コイン・囚人などの記録を他の端末と同期できます。", "sync.on2": "{e} で同期中。進めた記録は自動で保存されます。", "sync.now": "今すぐ同期", "sync.logout": "ログアウト", "sync.logout.q": "ログアウトしますか？（この端末の記録は残ります）", "sync.done": "同期しました", "sync.err": "同期できませんでした。時間をおいてもう一度試してください", "sync.out": "ログアウトしました", "sync.ing": "同期中…", "sync.last": "最終同期 {t}"});
add('en', {"sync.google": "Sign in with Google", "sync.on": "Linked to Google", "sync.title": "Google account & cloud sync", "sync.desc": "Sign in with Google to sync cleared stages, stars, coins and inmates across your devices.", "sync.on2": "Syncing as {e}. Your progress is saved automatically.", "sync.now": "Sync now", "sync.logout": "Sign out", "sync.logout.q": "Sign out? (Records on this device are kept)", "sync.done": "Synced", "sync.err": "Couldn’t sync. Please try again later", "sync.out": "Signed out", "sync.ing": "Syncing…", "sync.last": "Last synced {t}"});
add('zh', {"sync.google": "使用Google登录", "sync.on": "已关联Google", "sync.title": "Google账号·云同步", "sync.desc": "使用Google登录后，已通关的关卡、星星、金币和囚犯等记录可在多台设备间同步。", "sync.on2": "正在以 {e} 同步，进度会自动保存。", "sync.now": "立即同步", "sync.logout": "退出登录", "sync.logout.q": "要退出登录吗？（本设备记录会保留）", "sync.done": "已同步", "sync.err": "同步失败，请稍后再试", "sync.out": "已退出登录", "sync.ing": "同步中…", "sync.last": "上次同步 {t}"});
add('ko', {"sync.google": "Google로 로그인", "sync.on": "Google 연동 중", "sync.title": "Google 연동·클라우드 동기화", "sync.desc": "Google로 로그인하면 클리어한 스테이지·별·코인·죄수 등의 기록을 다른 기기와 동기화할 수 있어요.", "sync.on2": "{e}로 동기화 중. 진행 기록은 자동으로 저장돼요.", "sync.now": "지금 동기화", "sync.logout": "로그아웃", "sync.logout.q": "로그아웃할까요? (이 기기의 기록은 남아요)", "sync.done": "동기화했어요", "sync.err": "동기화하지 못했어요. 잠시 후 다시 시도해 주세요", "sync.out": "로그아웃했어요", "sync.ing": "동기화 중…", "sync.last": "마지막 동기화 {t}"});
add('es', {"sync.google": "Iniciar sesión con Google", "sync.on": "Vinculado a Google", "sync.title": "Cuenta de Google y sincronización", "sync.desc": "Inicia sesión con Google para sincronizar fases superadas, estrellas, monedas y presos entre dispositivos.", "sync.on2": "Sincronizando como {e}. Tu progreso se guarda automáticamente.", "sync.now": "Sincronizar ahora", "sync.logout": "Cerrar sesión", "sync.logout.q": "¿Cerrar sesión? (Se conservan los datos de este dispositivo)", "sync.done": "Sincronizado", "sync.err": "No se pudo sincronizar. Inténtalo más tarde", "sync.out": "Sesión cerrada", "sync.ing": "Sincronizando…", "sync.last": "Última sincronización {t}"});
add('fr', {"sync.google": "Se connecter avec Google", "sync.on": "Associé à Google", "sync.title": "Compte Google et synchronisation", "sync.desc": "Connectez-vous avec Google pour synchroniser niveaux réussis, étoiles, pièces et détenus entre vos appareils.", "sync.on2": "Synchronisé avec {e}. Votre progression est enregistrée automatiquement.", "sync.now": "Synchroniser", "sync.logout": "Se déconnecter", "sync.logout.q": "Se déconnecter ? (Les données de cet appareil sont conservées)", "sync.done": "Synchronisé", "sync.err": "Échec de la synchronisation. Réessayez plus tard", "sync.out": "Déconnecté", "sync.ing": "Synchronisation…", "sync.last": "Dernière synchro {t}"});
add('pt', {"sync.google": "Entrar com Google", "sync.on": "Vinculado ao Google", "sync.title": "Conta Google e sincronização", "sync.desc": "Entre com Google para sincronizar fases concluídas, estrelas, moedas e detentos entre dispositivos.", "sync.on2": "Sincronizando como {e}. Seu progresso é salvo automaticamente.", "sync.now": "Sincronizar agora", "sync.logout": "Sair", "sync.logout.q": "Sair? (Os dados deste dispositivo são mantidos)", "sync.done": "Sincronizado", "sync.err": "Não foi possível sincronizar. Tente mais tarde", "sync.out": "Você saiu", "sync.ing": "Sincronizando…", "sync.last": "Última sincronização {t}"});
add('de', {"sync.google": "Mit Google anmelden", "sync.on": "Mit Google verknüpft", "sync.title": "Google-Konto & Cloud-Sync", "sync.desc": "Mit Google anmelden, um gelöste Stufen, Sterne, Münzen und Häftlinge geräteübergreifend zu synchronisieren.", "sync.on2": "Synchronisiert als {e}. Dein Fortschritt wird automatisch gespeichert.", "sync.now": "Jetzt synchronisieren", "sync.logout": "Abmelden", "sync.logout.q": "Abmelden? (Daten auf diesem Gerät bleiben erhalten)", "sync.done": "Synchronisiert", "sync.err": "Synchronisieren fehlgeschlagen. Später erneut versuchen", "sync.out": "Abgemeldet", "sync.ing": "Synchronisiere…", "sync.last": "Zuletzt synchronisiert {t}"});
add('hi', {"sync.google": "Google से साइन इन करें", "sync.on": "Google से जुड़ा", "sync.title": "Google खाता और क्लाउड सिंक", "sync.desc": "Google से साइन इन करें और पार किए स्टेज, सितारे, सिक्के व क़ैदी दूसरे डिवाइस पर सिंक करें।", "sync.on2": "{e} के रूप में सिंक हो रहा है। आपकी प्रगति अपने आप सहेजी जाती है।", "sync.now": "अभी सिंक करें", "sync.logout": "साइन आउट", "sync.logout.q": "साइन आउट करें? (इस डिवाइस के रिकॉर्ड बने रहेंगे)", "sync.done": "सिंक हो गया", "sync.err": "सिंक नहीं हो सका। बाद में फिर कोशिश करें", "sync.out": "साइन आउट हो गया", "sync.ing": "सिंक हो रहा है…", "sync.last": "अंतिम सिंक {t}"});
add('ar', {"sync.google": "تسجيل الدخول عبر Google", "sync.on": "مرتبط بـ Google", "sync.title": "حساب Google والمزامنة السحابية", "sync.desc": "سجّل الدخول عبر Google لمزامنة المراحل المجتازة والنجوم والعملات والسجناء بين أجهزتك.", "sync.on2": "تتم المزامنة باسم {e}. يُحفظ تقدّمك تلقائيًا.", "sync.now": "مزامنة الآن", "sync.logout": "تسجيل الخروج", "sync.logout.q": "تسجيل الخروج؟ (تبقى بيانات هذا الجهاز)", "sync.done": "تمت المزامنة", "sync.err": "تعذّرت المزامنة. حاول لاحقًا", "sync.out": "تم تسجيل الخروج", "sync.ing": "جارٍ المزامنة…", "sync.last": "آخر مزامنة {t}"});
add('ru', {"sync.google": "Войти через Google", "sync.on": "Привязано к Google", "sync.title": "Аккаунт Google и облако", "sync.desc": "Войдите через Google, чтобы синхронизировать пройденные уровни, звёзды, монеты и узников между устройствами.", "sync.on2": "Синхронизация: {e}. Прогресс сохраняется автоматически.", "sync.now": "Синхронизировать", "sync.logout": "Выйти", "sync.logout.q": "Выйти? (Данные на этом устройстве сохранятся)", "sync.done": "Синхронизировано", "sync.err": "Не удалось синхронизировать. Попробуйте позже", "sync.out": "Вы вышли", "sync.ing": "Синхронизация…", "sync.last": "Последняя синхронизация: {t}"});
add('zh-TW', {"sync.google": "使用Google登入", "sync.on": "已連結Google", "sync.title": "Google帳號・雲端同步", "sync.desc": "使用Google登入後，已過關的關卡、星星、金幣和囚犯等紀錄可在多台裝置間同步。", "sync.on2": "正在以 {e} 同步，進度會自動儲存。", "sync.now": "立即同步", "sync.logout": "登出", "sync.logout.q": "要登出嗎？（本裝置的紀錄會保留）", "sync.done": "已同步", "sync.err": "同步失敗，請稍後再試", "sync.out": "已登出", "sync.ing": "同步中…", "sync.last": "上次同步 {t}"});
add('id', {"sync.google": "Masuk dengan Google", "sync.on": "Tertaut ke Google", "sync.title": "Akun Google & sinkron cloud", "sync.desc": "Masuk dengan Google untuk menyinkronkan stage yang selesai, bintang, koin, dan napi antar perangkat.", "sync.on2": "Sinkron sebagai {e}. Progresmu disimpan otomatis.", "sync.now": "Sinkronkan", "sync.logout": "Keluar", "sync.logout.q": "Keluar? (Data di perangkat ini tetap disimpan)", "sync.done": "Tersinkron", "sync.err": "Gagal sinkron. Coba lagi nanti", "sync.out": "Sudah keluar", "sync.ing": "Menyinkronkan…", "sync.last": "Sinkron terakhir {t}"});
add('tr', {"sync.google": "Google ile giriş yap", "sync.on": "Google'a bağlı", "sync.title": "Google hesabı ve bulut eşitleme", "sync.desc": "Geçtiğin bölümleri, yıldızları, jetonları ve mahkûmları cihazlar arasında eşitlemek için Google ile giriş yap.", "sync.on2": "{e} olarak eşitleniyor. İlerlemen otomatik kaydedilir.", "sync.now": "Şimdi eşitle", "sync.logout": "Çıkış yap", "sync.logout.q": "Çıkış yapılsın mı? (Bu cihazdaki veriler kalır)", "sync.done": "Eşitlendi", "sync.err": "Eşitlenemedi. Lütfen sonra tekrar dene", "sync.out": "Çıkış yapıldı", "sync.ing": "Eşitleniyor…", "sync.last": "Son eşitleme {t}"});
})();

/* 2026-12-02: the month record under the daily calendar (medals of the month, searchlight best) */
(function () {
const I = window.JB_I18N = window.JB_I18N || {};
const add = (l, o) => { I[l] = Object.assign(I[l] || {}, o); };
add('ja', { 'cal.rec': '月の記録', 'cal.slb': 'サーチライト ベスト' });
add('en', { 'cal.rec': 'Month record', 'cal.slb': 'Searchlight best' });
add('zh', { 'cal.rec': '月度记录', 'cal.slb': '探照灯最佳' });
add('ko', { 'cal.rec': '월간 기록', 'cal.slb': '서치라이트 베스트' });
add('es', { 'cal.rec': 'Récord del mes', 'cal.slb': 'Mejor reflector' });
add('fr', { 'cal.rec': 'Bilan du mois', 'cal.slb': 'Meilleur projecteur' });
add('pt', { 'cal.rec': 'Registro do mês', 'cal.slb': 'Melhor holofote' });
add('de', { 'cal.rec': 'Monatsbilanz', 'cal.slb': 'Bester Scheinwerfer' });
add('hi', { 'cal.rec': 'महीने का रिकॉर्ड', 'cal.slb': 'सर्चलाइट बेस्ट' });
add('ar', { 'cal.rec': 'سجل الشهر', 'cal.slb': 'أفضل نتيجة للكشاف' });
add('ru', { 'cal.rec': 'Итоги месяца', 'cal.slb': 'Лучший прожектор' });
add('zh-TW', { 'cal.rec': '月度紀錄', 'cal.slb': '探照燈最佳' });
add('id', { 'cal.rec': 'Catatan bulanan', 'cal.slb': 'Lampu sorot terbaik' });
add('tr', { 'cal.rec': 'Aylık kayıt', 'cal.slb': 'Işıldak en iyi' });
})();
