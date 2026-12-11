'use strict';
// Shogi variants (おまけ) on the same page and board: 5五将棋 / はさみ将棋 / 平安将棋 (8×8, 9×8, 9×9) / 二玉将棋 /
// ランダム将棋 (将棋79394515200) / ジャドケンス将棋 / ゴロゴロ将棋 / マイクロ将棋.
// index.html keeps only small hooks (window.Variants.*); the rules live in variants/mini.js, variants/hasami.js and
// variants/vshogi.js (the others), the AI (variants/search.js) runs in variants/worker.js. ランダム将棋 is standard
// shogi from a shuffled start, so it uses the page's own engine (eng() is '' for it). A game record carries
// game.variant (the ids of START); 本将棋 records have none, so everything else stays exactly as before.
(() => {
const V = '20261030sv';
const VS = window.VShogi ? VShogi.CFG : {};
const START = { mini: MiniShogi.START, hasami: HasamiShogi.START, random: 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1' };
for (const v in VS) START[v] = VS[v].start;
// ランダム将棋: the 18 squares of the two back ranks hold king, rook, bishop, 2 golds, 2 silvers, 2 knights, 2 lances
// (shuffled; gote point-symmetric) — 18!/(7!·2!·2!·2!·2!) = 79,394,515,200 setups (shogitter's 将棋79394515200)
// the setup comes from a seed (ルール tab; empty = a new random seed), shown during the game so it can be replayed
let lastSeed = '';
function rngOf(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function randomStart(seed) {
  seed = String(seed == null ? '' : seed).trim().slice(0, 32);
  if (!seed) seed = String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
  lastSeed = seed;
  const rnd = rngOf(seed);
  const a = 'KRBGGSSNNLL'.split('').concat(Array(7).fill(''));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
  const row = cells => { let o = '', e = 0; for (const c of cells) { if (!c) { e++; continue; } if (e) { o += e; e = 0; } o += c; } return o + (e || ''); };
  const r8 = a.slice(0, 9), r9 = a.slice(9);   // ranks 8 / 9, files 9 → 1
  const g1 = r9.slice().reverse().map(c => c.toLowerCase()), g2 = r8.slice().reverse().map(c => c.toLowerCase());
  return `${row(g1)}/${row(g2)}/ppppppppp/9/9/9/PPPPPPPPP/${row(r8)}/${row(r9)} b - 1`;
}
const startOf = (v, seed) => v === 'random' ? randomStart(seed !== undefined ? seed : (typeof settings !== 'undefined' ? settings.rseed : '')) : START[v];
// the variant's engine ('' = the page's own: 本将棋 and ランダム将棋)
const eng = v => (v && v !== 'random' && START[v]) ? v : '';
const MODES = ['ai', 'pvp', 'watch', 'rated'];   // modes a variant can be played in (rated: since 2026-12-10 one rating for every variant)

// ---------------------------------------------------------------- texts (10 languages)
const TX = {
  ja: { honD: '9×9の盤に20枚ずつ並べる標準の将棋。取った駒は持ち駒として自分の駒に使えます。', miniD: '5×5の盤に玉・飛・角・金・銀・歩を1枚ずつ。敵陣は奥の1段だけで、すぐに戦いが始まります。', hasamiD: '歩9枚どうしを飛車の動きで動かし、相手の駒を縦か横ではさんで取ります。5枚差をつけたら勝ち。', label: '種目', hon: '本将棋', mini: '5五将棋', hasami: 'はさみ将棋', rules: 'ルール', noteS: 'おまけの2種目は平手のみ（AIと対局・二人で対局・AI同士）。', note: '5五将棋・はさみ将棋は平手のみで、AIと対局・二人で対局・AI同士で遊べます（レーティング戦・レッスン・詰将棋・局面編集・オンラインは本将棋のみ）。', lvd: 'AIの読み：最大{d}手', toHon: '本将棋のルールへ',
    'res.sennichiteMini': '千日手：5五将棋では先手の負けです', 'res.hasami5': '取った駒が5枚差になりました', 'res.nomove': '動かせる駒がなくなりました', 'res.hmax': '300手に達したため、取った枚数で判定しました',
    miniT: '5五将棋のルール', miniR: ['5×5の盤で、玉・飛・角・金・銀・歩を1枚ずつ図のように並べます。', '駒の動き・持ち駒・王手・詰ませたら勝ちなど、基本は本将棋と同じです。', '敵陣はいちばん奥の1段だけ。そこへの出入りや中での移動で成れます。歩はそこで必ず成ります。', '二歩・打ち歩詰め・奥の段への歩打ちは反則です。', '千日手（同じ局面4回）は先手の負け。連続王手の千日手は王手をかけた側の負けです。'], miniH: '1970年ごろ楠本茂信が考案。盤が狭く、すぐに戦いが始まります。',
    hasamiT: 'はさみ将棋のルール', hasamiR: ['先手は歩9枚、後手はと9枚を手前の段に並べ、先手から1手ずつ交互に動かします。', '駒はすべて飛車の動き（縦横に何マスでも。飛び越えは不可）。', '動かした駒と自分の駒で、相手の駒を縦か横にはさむと取れます（一列まとめても可、ななめは無効）。', '隅の駒は、となりの2マスをふさぐと取れます。', '自分からはさまれる位置に入っても取られません。', '取った数で相手に5枚差をつけるか、相手が動けなくなったら勝ち。', '同じ局面4回は引き分け。300手で決着しなければ取った数の多い方の勝ち（同数は引き分け）。'], hasamiW: '勝ち方は地域でさまざまですが、ここでは長引きにくい「5枚差」を採用しています。' },
  en: { honD: 'The standard game: 20 pieces each on a 9×9 board. Captured pieces can be dropped back in as your own.', miniD: 'A 5×5 board with one king, rook, bishop, gold, silver and pawn each. Promotion is only on the last rank, so the fight starts at once.', hasamiD: 'Nine pieces each that all move like rooks. Sandwich enemy pieces in a line to take them; a five-capture lead wins.', label: 'Game', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Rules', noteS: 'Even games only (vs AI, two players, AI vs AI).', note: 'Minishogi and Hasami shogi are played even (no handicap): vs AI, two players or AI vs AI (rated games, lessons, tsume, editor and online are for standard shogi).', lvd: 'AI looks up to {d} moves ahead', toHon: 'Standard shogi rules',
    'res.sennichiteMini': 'Repetition: in Minishogi the first player (sente) loses', 'res.hasami5': 'One player is 5 captures ahead', 'res.nomove': 'No piece can move', 'res.hmax': 'Move 300 reached: decided by the number of captures',
    miniT: 'Minishogi (5×5) rules', miniR: ['A 5×5 board; each side has a king, rook, bishop, gold, silver and pawn, set up as shown.', 'Moves, drops, check and winning by mate work as in shogi.', 'The zone is only the farthest rank: entering, leaving or moving inside it may promote. A pawn must promote there.', 'Illegal: two pawns on a file, pawn-drop mate, dropping a pawn on the farthest rank.', 'Sennichite (same position 4 times) loses for sente; after perpetual check, the checking side loses.'], miniH: 'Created around 1970 by Shigenobu Kusumoto. The tiny board means the fight starts at once.',
    hasamiT: 'Hasami shogi rules', hasamiR: ['Sente sets 9 pawns (歩), gote 9 tokin (と) on their nearest rank. Sente starts; one piece moves per turn.', 'Every piece moves like a rook: any distance straight, no jumping.', 'Trap enemy pieces in a straight line between the moved piece and another of yours to capture them (not diagonally).', 'A piece in a corner is captured by occupying both squares next to it.', 'Moving into the gap between two enemy pieces is safe.', 'Win with 5 more captures than your opponent, or when they cannot move.', 'Four repetitions: draw. After 300 moves, more captures wins (equal: draw).'], hasamiW: 'House rules vary; here a 5-piece lead decides, so games don’t drag on.' },
  zh: { honD: '标准将棋：9×9棋盘，双方各20枚。吃掉的棋子可作为持驹打入，为己方所用。', miniD: '5×5棋盘，玉・飞・角・金・银・步各1枚。敌阵只有最里一行，开局即交战。', hasamiD: '双方各9枚，都按飞车的走法移动。横向或纵向夹住对方棋子即可吃掉，领先5枚获胜。', label: '棋种', hon: '本将棋', mini: '五五将棋', hasami: '夹将棋', rules: '规则', noteS: '仅限平手（人机对局・双人对局・AI对弈）。', note: '五五将棋和夹将棋只有平手，可以人机对局、双人对局或AI对弈（等级分赛、课程、诘将棋、局面编辑和在线对局仅限本将棋）。', lvd: 'AI最多计算{d}步', toHon: '本将棋规则',
    'res.sennichiteMini': '千日手：五五将棋中先手负', 'res.hasami5': '吃子数相差5枚', 'res.nomove': '没有可以移动的棋子了', 'res.hmax': '已到300手，按吃子数判定',
    miniT: '五五将棋规则', miniR: ['5×5棋盘，双方各有玉、飞、角、金、银、步1枚，按图摆放。', '走法、打入持驹、将军、将死获胜等，基本与本将棋相同。', '敌阵只有最远的1行：进入、离开或在其中移动时可升变。步到那里必须升变。', '二步、打步诘、把步打在最远一行都是犯规。', '千日手（同一局面4次）先手负；连续将军造成的千日手，将军方负。'], miniH: '约1970年由楠本茂信创制。棋盘很小，一开局就交战。',
    hasamiT: '夹将棋规则', hasamiR: ['先手在最近的一行摆9枚步，后手摆9枚と。先手先走，每次走1枚。', '所有棋子都像飞车：横竖走任意空格，不能跳过棋子。', '用走动的棋子和自己另一枚棋子横向或纵向夹住对方棋子即可吃掉（成排也可，斜向无效）。', '角落的棋子，占住相邻的2格即可吃掉。', '主动走进对方两子之间不会被吃。', '吃子数比对方多5枚，或对方无棋可走即获胜。', '同一局面4次为和棋。300步未分胜负时吃子多者胜（相同则和）。'], hasamiW: '各地规则不一，这里采用不易拖延的“领先5枚”获胜。' },
  ko: { honD: '9×9 판에 각 20개를 놓는 표준 쇼기. 잡은 말은 내 말로 다시 놓을 수 있습니다.', miniD: '5×5 판에 왕·비차·각행·금·은·보를 1개씩. 적진은 맨 끝 1줄뿐이라 바로 싸움이 시작됩니다.', hasamiD: '각 9개의 말이 모두 비차처럼 움직입니다. 상대 말을 가로나 세로로 끼우면 잡으며, 5개 차이로 앞서면 승리.', label: '종목', hon: '쇼기', mini: '5五 쇼기', hasami: '하사미 쇼기', rules: '규칙', noteS: '평수만 가능 (AI 대국·2인 대국·AI끼리).', note: '5五 쇼기와 하사미 쇼기는 평수만 가능하며 AI 대국·2인 대국·AI끼리 대국으로 즐길 수 있습니다 (레이팅전·레슨·츠메쇼기·국면 편집·온라인은 일반 쇼기 전용).', lvd: 'AI가 최대 {d}수 앞까지 읽습니다', toHon: '일반 쇼기 규칙',
    'res.sennichiteMini': '천일수: 5五 쇼기에서는 선수의 패배입니다', 'res.hasami5': '잡은 말이 5개 차이가 났습니다', 'res.nomove': '움직일 수 있는 말이 없습니다', 'res.hmax': '300수에 도달하여 잡은 말 수로 판정했습니다',
    miniT: '5五 쇼기 규칙', miniR: ['5×5 판에서 옥·비차·각행·금장·은장·보를 1개씩 그림처럼 놓습니다.', '말의 움직임, 지닌 말, 장군, 외통으로 승리 등은 일반 쇼기와 같습니다.', '적진은 가장 먼 1단뿐. 들어가거나 나오거나 안에서 움직일 때 승격할 수 있고, 보는 반드시 승격합니다.', '이보, 타보외통, 가장 먼 단에 보 놓기는 반칙입니다.', '천일수(같은 국면 4번)는 선수의 패배. 연속 장군에 의한 천일수는 장군한 쪽의 패배입니다.'], miniH: '1970년경 구스모토 시게노부가 고안. 판이 좁아 바로 싸움이 시작됩니다.',
    hasamiT: '하사미 쇼기 규칙', hasamiR: ['선수는 보 9개, 후수는 토킨 9개를 가장 가까운 단에 놓고, 선수부터 한 수씩 둡니다.', '모든 말은 비차처럼 가로세로로 빈 칸을 몇 칸이든 갑니다(뛰어넘기 불가).', '움직인 말과 내 다른 말로 상대 말을 가로나 세로로 끼우면 잡습니다(한 줄 여러 개도 가능, 대각선 불가).', '구석의 말은 옆 2칸을 막으면 잡힙니다.', '스스로 상대 말 사이에 들어가면 잡히지 않습니다.', '잡은 수가 상대보다 5개 많거나, 상대가 움직일 수 없으면 승리.', '같은 국면 4번은 무승부. 300수까지 승부가 안 나면 많이 잡은 쪽 승리(같으면 무승부).'], hasamiW: '규칙은 지역마다 다르지만, 여기서는 오래 끌지 않는 "5개 차"를 씁니다.' },
  es: { honD: 'El juego estándar: 20 piezas por bando en un tablero de 9×9. Las piezas capturadas se pueden lanzar como propias.', miniD: 'Tablero de 5×5 con un rey, torre, alfil, oro, plata y peón por bando. Solo se promociona en la última fila: la lucha empieza enseguida.', hasamiD: 'Nueve piezas por bando que se mueven como torres. Se captura encerrando piezas rivales en línea; gana quien saque cinco de ventaja.', label: 'Variante', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Reglas', noteS: 'Solo sin hándicap (contra IA, dos jugadores, IA contra IA).', note: 'Minishogi y Hasami shogi se juegan sin hándicap: contra la IA, dos jugadores o IA contra IA (clasificatorias, lecciones, tsume, editor y en línea son solo para el shogi normal).', lvd: 'La IA calcula hasta {d} jugadas', toHon: 'Reglas del shogi normal',
    'res.sennichiteMini': 'Repetición: en Minishogi pierde el primer jugador (sente)', 'res.hasami5': 'Un jugador lleva 5 capturas de ventaja', 'res.nomove': 'No queda ninguna pieza que pueda moverse', 'res.hmax': 'Se llegó a la jugada 300: decide el número de capturas',
    miniT: 'Reglas del Minishogi (5×5)', miniR: ['Tablero 5×5; cada bando tiene rey, torre, alfil, oro, plata y peón, como en el diagrama.', 'Movimientos, lanzamientos, jaque y victoria por mate son como en el shogi.', 'La zona es solo la última fila: al entrar, salir o moverse en ella se puede promocionar. El peón debe hacerlo.', 'Prohibido: dos peones en una columna, mate con peón lanzado, lanzar un peón en la última fila.', 'Sennichite (misma posición 4 veces): pierde sente; si hubo jaque perpetuo, pierde quien da jaque.'], miniH: 'Creado hacia 1970 por Shigenobu Kusumoto. El tablero es tan pequeño que la lucha empieza enseguida.',
    hasamiT: 'Reglas del Hasami shogi', hasamiR: ['Sente pone 9 peones (歩) y gote 9 tokin (と) en su fila más cercana. Empieza sente; una pieza por turno.', 'Todas mueven como una torre: en línea recta, sin saltar.', 'Encierra piezas rivales en línea recta entre la pieza movida y otra tuya para capturarlas (no en diagonal).', 'Una pieza en una esquina se captura ocupando las dos casillas vecinas.', 'Meterse entre dos piezas rivales es seguro.', 'Ganas con 5 capturas más que el rival o si este no puede mover.', 'Cuatro repeticiones: tablas. Tras 300 jugadas gana quien capturó más (igual: tablas).'], hasamiW: 'Las reglas caseras varían; aquí decide una ventaja de 5 piezas para que la partida no se alargue.' },
  fr: { honD: 'Le jeu standard : 20 pièces par camp sur un plateau 9×9. Les pièces prises peuvent être parachutées pour votre camp.', miniD: 'Plateau 5×5 avec un roi, une tour, un fou, un or, un argent et un pion par camp. Promotion sur la dernière rangée seulement : le combat commence aussitôt.', hasamiD: 'Neuf pièces par camp, toutes se déplaçant comme des tours. On prend en encadrant les pièces adverses en ligne ; cinq prises d’avance gagnent.', label: 'Variante', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Règles', noteS: 'Sans handicap uniquement (contre l’IA, à deux, IA contre IA).', note: 'Le Minishogi et le Hasami shogi se jouent sans handicap : contre l’IA, à deux ou IA contre IA (parties classées, leçons, tsume, éditeur et en ligne : shogi standard uniquement).', lvd: 'L’IA calcule jusqu’à {d} coups', toHon: 'Règles du shogi standard',
    'res.sennichiteMini': 'Répétition : au Minishogi, le premier joueur (sente) perd', 'res.hasami5': 'Un joueur a 5 prises d’avance', 'res.nomove': 'Plus aucune pièce ne peut bouger', 'res.hmax': 'Coup 300 atteint : décision au nombre de prises',
    miniT: 'Règles du Minishogi (5×5)', miniR: ['Plateau 5×5 ; chaque camp a roi, tour, fou, or, argent et pion, placés comme sur le schéma.', 'Marche, parachutage, échec et victoire par mat : comme au shogi.', 'La zone n’est que la dernière rangée : y entrer, en sortir ou y bouger permet de promouvoir. Le pion y promeut forcément.', 'Interdits : deux pions sur une colonne, mat par pion parachuté, pion posé sur la dernière rangée.', 'Sennichite (même position 4 fois) : sente perd ; après un échec perpétuel, celui qui donne échec perd.'], miniH: 'Créé vers 1970 par Shigenobu Kusumoto. Le plateau est si petit que le combat commence aussitôt.',
    hasamiT: 'Règles du Hasami shogi', hasamiR: ['Sente place 9 pions (歩), gote 9 tokin (と) sur sa rangée la plus proche. Sente commence ; une pièce par tour.', 'Toutes les pièces vont comme une tour : en ligne droite, sans sauter.', 'Coincez des pièces adverses en ligne entre la pièce jouée et une autre des vôtres pour les prendre (pas en diagonale).', 'Une pièce dans un coin est prise en occupant les deux cases voisines.', 'Se placer entre deux pièces adverses est sans danger.', 'On gagne avec 5 prises d’avance ou si l’adversaire ne peut plus bouger.', 'Quatre répétitions : nulle. Après 300 coups, le plus de prises gagne (égalité : nulle).'], hasamiW: 'Les règles varient ; ici, 5 prises d’avance décident, pour éviter les parties interminables.' },
  pt: { honD: 'O jogo padrão: 20 peças por lado num tabuleiro 9×9. As peças capturadas podem ser lançadas de volta como suas.', miniD: 'Tabuleiro 5×5 com um rei, torre, bispo, ouro, prata e peão por lado. Só se promove na última fileira, então a luta começa logo.', hasamiD: 'Nove peças por lado, todas movendo-se como torres. Captura-se cercando peças rivais em linha; cinco capturas de vantagem vencem.', label: 'Variante', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Regras', noteS: 'Só sem handicap (contra IA, dois jogadores, IA contra IA).', note: 'Minishogi e Hasami shogi são jogados sem handicap: contra a IA, dois jogadores ou IA contra IA (ranqueadas, lições, tsume, editor e online só no shogi normal).', lvd: 'A IA calcula até {d} lances', toHon: 'Regras do shogi normal',
    'res.sennichiteMini': 'Repetição: no Minishogi o primeiro jogador (sente) perde', 'res.hasami5': 'Um jogador tem 5 capturas de vantagem', 'res.nomove': 'Nenhuma peça pode se mover', 'res.hmax': 'Lance 300 atingido: decide o número de capturas',
    miniT: 'Regras do Minishogi (5×5)', miniR: ['Tabuleiro 5×5; cada lado tem rei, torre, bispo, ouro, prata e peão, como no diagrama.', 'Movimentos, largar peças, xeque e vitória por mate são como no shogi.', 'A zona é só a última fileira: entrar, sair ou mover-se nela permite promover. O peão deve promover ali.', 'Proibido: dois peões numa coluna, mate com peão largado, largar peão na última fileira.', 'Sennichite (mesma posição 4 vezes): sente perde; com xeque perpétuo, perde quem dá xeque.'], miniH: 'Criado por volta de 1970 por Shigenobu Kusumoto. O tabuleiro é tão pequeno que a luta começa logo.',
    hasamiT: 'Regras do Hasami shogi', hasamiR: ['Sente põe 9 peões (歩) e gote 9 tokin (と) na fileira mais próxima. Sente começa; uma peça por vez.', 'Todas as peças andam como a torre: em linha reta, sem pular.', 'Prenda peças adversárias em linha reta entre a peça movida e outra sua para capturá-las (não na diagonal).', 'Uma peça no canto é capturada ocupando as duas casas vizinhas.', 'Entrar entre duas peças adversárias é seguro.', 'Vence quem capturar 5 a mais que o rival, ou se ele não puder mover.', 'Quatro repetições: empate. Após 300 lances, vence quem capturou mais (igual: empate).'], hasamiW: 'As regras caseiras variam; aqui decide uma vantagem de 5 peças, para a partida não se arrastar.' },
  de: { honD: 'Das Standardspiel: je 20 Steine auf einem 9×9-Brett. Geschlagene Steine dürfen als eigene wieder eingesetzt werden.', miniD: '5×5-Brett mit je einem König, Turm, Läufer, Gold, Silber und Bauern. Umgewandelt wird nur auf der letzten Reihe – der Kampf beginnt sofort.', hasamiD: 'Je neun Steine, die alle wie Türme ziehen. Gegnerische Steine werden durch Einschließen in einer Linie geschlagen; fünf Schläge Vorsprung gewinnen.', label: 'Variante', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami-Shogi', rules: 'Regeln', noteS: 'Nur ohne Vorgabe (gegen KI, zu zweit, KI gegen KI).', note: 'Minishogi und Hasami-Shogi werden ohne Vorgabe gespielt: gegen die KI, zu zweit oder KI gegen KI (Ranglistenpartien, Lektionen, Tsume, Editor und Online nur im normalen Shogi).', lvd: 'Die KI rechnet bis zu {d} Züge voraus', toHon: 'Regeln des normalen Shogi',
    'res.sennichiteMini': 'Zugwiederholung: Im Minishogi verliert der Anziehende (Sente)', 'res.hasami5': 'Ein Spieler hat 5 Schläge Vorsprung', 'res.nomove': 'Kein Stein kann mehr ziehen', 'res.hmax': 'Zug 300 erreicht: die Zahl der geschlagenen Steine entscheidet',
    miniT: 'Minishogi-Regeln (5×5)', miniR: ['5×5-Brett; jede Seite hat König, Turm, Läufer, Gold, Silber und Bauer, aufgestellt wie im Bild.', 'Zugweisen, Einsetzen, Schach und Sieg durch Matt wie im Shogi.', 'Die Zone ist nur die letzte Reihe: Wer hinein-, heraus- oder darin zieht, darf umwandeln. Bauern müssen dort umwandeln.', 'Verboten: zwei Bauern auf einer Linie, Bauernsatz-Matt, einen Bauern auf die letzte Reihe setzen.', 'Sennichite (4-mal dieselbe Stellung): Sente verliert; bei Dauerschach verliert, wer Schach gibt.'], miniH: 'Um 1970 von Shigenobu Kusumoto erfunden. Das Brett ist so klein, dass der Kampf sofort beginnt.',
    hasamiT: 'Hasami-Shogi-Regeln', hasamiR: ['Sente stellt 9 Bauern (歩), Gote 9 Tokin (と) auf die eigene Grundreihe. Sente beginnt; ein Stein pro Zug.', 'Alle Steine ziehen wie ein Turm: gerade, beliebig weit, ohne Springen.', 'Schließe gegnerische Steine in einer Linie zwischen dem gezogenen und einem eigenen Stein ein, um sie zu schlagen (nicht diagonal).', 'Ein Stein in der Ecke wird geschlagen, wenn du beide Nachbarfelder besetzt.', 'Zwischen zwei gegnerische Steine zu ziehen ist sicher.', 'Sieg mit 5 geschlagenen Steinen Vorsprung oder wenn der Gegner nicht ziehen kann.', 'Viermalige Wiederholung: Remis. Nach 300 Zügen gewinnt, wer mehr geschlagen hat (gleich: Remis).'], hasamiW: 'Hausregeln variieren; hier entscheidet ein Vorsprung von 5 Steinen, damit nichts endlos dauert.' },
  hi: { honD: 'मानक शोगी: 9×9 बोर्ड पर दोनों ओर 20-20 मोहरे। पकड़े गए मोहरे अपने मोहरों की तरह फिर बोर्ड पर रखे जा सकते हैं।', miniD: '5×5 बोर्ड पर राजा, रथ, बिशप, स्वर्ण, रजत और प्यादा एक-एक। प्रमोशन केवल आख़िरी पंक्ति में, इसलिए लड़ाई तुरंत शुरू होती है।', hasamiD: 'दोनों ओर 9 मोहरे, सभी रथ की तरह चलते हैं। विरोधी मोहरे को सीधी रेखा में दोनों ओर से घेरकर पकड़ें; 5 की बढ़त पर जीत।', label: 'खेल', hon: 'शोगी', mini: 'मिनीशोगी', hasami: 'हासामी शोगी', rules: 'नियम', noteS: 'केवल बिना हैंडीकैप (AI के साथ, दो खिलाड़ी, AI बनाम AI)।', note: 'मिनीशोगी और हासामी शोगी बिना हैंडीकैप खेले जाते हैं: AI के साथ, दो खिलाड़ी या AI बनाम AI (रेटेड, पाठ, त्सुमे, संपादक और ऑनलाइन सिर्फ़ सामान्य शोगी के लिए)।', lvd: 'AI अधिकतम {d} चालें आगे तक सोचता है', toHon: 'सामान्य शोगी के नियम',
    'res.sennichiteMini': 'दोहराव: मिनीशोगी में पहला खिलाड़ी (सेन्ते) हारता है', 'res.hasami5': 'एक खिलाड़ी 5 मोहरे ज़्यादा पकड़ चुका है', 'res.nomove': 'कोई मोहरा नहीं चल सकता', 'res.hmax': '300वीं चाल पूरी: पकड़े गए मोहरों की संख्या से फ़ैसला',
    miniT: 'मिनीशोगी (5×5) के नियम', miniR: ['5×5 बोर्ड; हर पक्ष के पास राजा, रथ, ऊँट, सोना, चाँदी और प्यादा एक-एक, चित्र की तरह।', 'चालें, हाथ के मोहरे रखना, शह और मात से जीत — सब सामान्य शोगी जैसे।', 'प्रमोशन क्षेत्र सिर्फ़ आख़िरी पंक्ति है: उसमें आते, निकलते या चलते समय प्रमोट कर सकते हैं। प्यादा वहाँ ज़रूर प्रमोट होता है।', 'मना: एक खड़ी पंक्ति में दो प्यादे, प्यादा रखकर मात, आख़िरी पंक्ति पर प्यादा रखना।', 'सेन्निचिते (एक स्थिति 4 बार) में सेन्ते हारता है; लगातार शह से हुआ हो तो शह देने वाला हारता है।'], miniH: 'लगभग 1970 में शिगेनोबु कुसुमोतो ने बनाया। बोर्ड छोटा है, इसलिए लड़ाई तुरंत शुरू होती है।',
    hasamiT: 'हासामी शोगी के नियम', hasamiR: ['सेन्ते 9 प्यादे (歩) और गोते 9 तोकिन (と) अपनी सबसे पास की पंक्ति में रखते हैं। सेन्ते पहले; हर बारी एक मोहरा।', 'सभी मोहरे रथ की तरह चलते हैं: सीधे, कितने भी खाली खाने, कूदे बिना।', 'चले हुए मोहरे और अपने दूसरे मोहरे के बीच सीधी रेखा में विरोधी मोहरों को घेरकर मारें (तिरछा नहीं)।', 'कोने का मोहरा उसके दोनों पड़ोसी खानों पर कब्ज़ा करके मारा जाता है।', 'ख़ुद दो विरोधी मोहरों के बीच जाना सुरक्षित है।', 'विरोधी से 5 मोहरे ज़्यादा मारने पर, या विरोधी के चल न पाने पर जीत।', 'चार बार दोहराव: बराबरी। 300 चालों के बाद ज़्यादा मारने वाला जीतता है (बराबर: बराबरी)।'], hasamiW: 'घरेलू नियम अलग-अलग हैं; यहाँ 5 मोहरों की बढ़त से फ़ैसला होता है ताकि खेल लंबा न खिंचे।' },
  ar: { honD: 'الشوغي القياسية: 20 قطعة لكل لاعب على رقعة 9×9. يمكن إعادة القطع المأسورة إلى الرقعة لصالحك.', miniD: 'رقعة 5×5 فيها ملك ورخ وفيل وذهب وفضة وجندي لكل لاعب. الترقية في الصف الأخير فقط، فيبدأ القتال فورًا.', hasamiD: 'تسع قطع لكل لاعب تتحرك كلها كالرخ. تُؤسر قطعة الخصم بمحاصرتها في خط مستقيم، ومن يتقدم بخمس أسرات يفوز.', label: 'النوع', hon: 'شوغي', mini: 'ميني شوغي', hasami: 'هاسامي شوغي', rules: 'القواعد', noteS: 'بلا أفضلية فقط (ضد الذكاء الاصطناعي، لاعبان، ذكاء ضد ذكاء).', note: 'يُلعب ميني شوغي وهاسامي شوغي بلا أفضلية: ضد الذكاء الاصطناعي أو لاعبَين أو ذكاء ضد ذكاء (المباريات المصنّفة والدروس والتسومي والمحرر واللعب عبر الإنترنت للشوغي العادي فقط).', lvd: 'يحسب الذكاء الاصطناعي حتى {d} نقلات', toHon: 'قواعد الشوغي العادي',
    'res.sennichiteMini': 'التكرار: في ميني شوغي يخسر اللاعب الأول (سينتي)', 'res.hasami5': 'تقدّم أحد اللاعبين بـ5 قطع مأسورة', 'res.nomove': 'لا توجد قطعة يمكنها الحركة', 'res.hmax': 'بلغت النقلة 300: الحكم بعدد القطع المأسورة',
    miniT: 'قواعد ميني شوغي (5×5)', miniR: ['رقعة 5×5؛ لكل طرف ملك ورخ وفيل وذهب وفضة وبيدق، مرتبة كما في الشكل.', 'الحركة والإسقاط والكش والفوز بالمات كما في الشوغي.', 'منطقة الترقية هي الصف الأخير فقط: الدخول إليه أو الخروج منه أو التحرك فيه يسمح بالترقية، والبيدق يُرقّى فيه إلزامًا.', 'ممنوع: بيدقان في عمود، المات بإسقاط بيدق، إسقاط بيدق في الصف الأخير.', 'السينيتشيتي (الوضع نفسه 4 مرات) يخسر فيه سينتي؛ وإن كان بكش متواصل يخسر من يكش.'], miniH: 'ابتكرها شيغينوبو كوسوموتو نحو 1970. الرقعة صغيرة فيبدأ القتال فورًا.',
    hasamiT: 'قواعد هاسامي شوغي', hasamiR: ['يضع سينتي 9 بيادق (歩) وغوتي 9 توكين (と) في أقرب صف إليه. يبدأ سينتي، وقطعة واحدة في كل دور.', 'تتحرك كل القطع كالرخ: في خط مستقيم أي مسافة دون قفز.', 'احصر قطع الخصم في خط مستقيم بين القطعة التي حرّكتها وقطعة أخرى لك لتأسرها (ليس قطريًا).', 'القطعة في الزاوية تُؤسر باحتلال المربعين المجاورين لها.', 'الدخول بين قطعتين للخصم آمن.', 'تفوز إذا أسرت 5 قطع أكثر من خصمك، أو إذا لم يستطع التحرك.', 'تكرار الوضع 4 مرات تعادل. بعد 300 نقلة يفوز صاحب الأسرات الأكثر (التساوي تعادل).'], hasamiW: 'تختلف القواعد المحلية؛ هنا يحسم فارق 5 قطع حتى لا تطول المباراة.' },
  ru: { honD: 'Стандартная игра: по 20 фигур на доске 9×9. Взятые фигуры можно сбрасывать обратно как свои.', miniD: 'Доска 5×5, у каждого по королю, ладье, слону, золоту, серебру и пешке. Превращение только на последнем ряду, поэтому бой начинается сразу.', hasamiD: 'По девять фигур, и все ходят как ладья. Зажмите фигуру соперника по линии, чтобы взять её; побеждает перевес в пять взятий.', label: 'Игра', hon: 'Сёги', mini: 'Мини-сёги', hasami: 'Хасами-сёги', rules: 'Правила', noteS: 'Только без форы (против ИИ, 2 игрока, ИИ против ИИ).', note: 'Мини-сёги и хасами-сёги играются без форы: против ИИ, вдвоём или ИИ против ИИ (рейтинговые партии, уроки, цумэ, редактор и онлайн — только для обычных сёги).', lvd: 'ИИ считает до {d} ходов вперёд', toHon: 'Правила обычных сёги', 'res.sennichiteMini': 'Повторение: в мини-сёги проигрывает первый игрок (сэнтэ)', 'res.hasami5': 'У одного игрока перевес в 5 взятий', 'res.nomove': 'Ни одна фигура не может пойти', 'res.hmax': 'Достигнут 300-й ход: решает число взятий', miniT: 'Правила мини-сёги (5×5)', miniR: ['Доска 5×5; у каждой стороны король, ладья, слон, золото, серебро и пешка, расставленные как показано.', 'Ходы, сбросы, шах и победа матом — как в сёги.', 'Зона — только дальний ряд: при входе, выходе или ходе внутри неё можно превратиться. Пешка там обязана превратиться.', 'Запрещено: две пешки на вертикали, мат сбросом пешки, сброс пешки на дальний ряд.', 'Сэннитэ (одна позиция 4 раза) — поражение сэнтэ; при вечном шахе проигрывает шахующая сторона.'], miniH: 'Создана около 1970 года Сигэнобу Кусумото. На крошечной доске бой начинается сразу.', hasamiT: 'Правила хасами-сёги', hasamiR: ['Сэнтэ ставит 9 пешек (歩), готэ — 9 токинов (と) на ближний к себе ряд. Начинает сэнтэ; за ход двигается одна фигура.', 'Каждая фигура ходит как ладья: на любое расстояние по прямой, без прыжков.', 'Зажмите фигуру соперника по прямой между сходившей фигурой и другой своей, чтобы взять её (не по диагонали).', 'Фигура в углу берётся, если занять оба соседних с ней поля.', 'Встать в промежуток между двумя фигурами соперника безопасно.', 'Побеждает тот, у кого на 5 взятий больше, или если соперник не может ходить.', 'Четыре повторения — ничья. После 300 ходов побеждает тот, у кого больше взятий (поровну — ничья).'], hasamiW: 'Домашние правила различаются; здесь решает перевес в 5 фигур, чтобы партии не затягивались.' },
  'zh-TW': { honD: '標準的將棋：9×9棋盤，雙方各20枚棋子。吃到的棋子可以當作自己的打回盤上。', miniD: '5×5棋盤，雙方各有王、飛、角、金、銀、步各一枚。只有最後一排能升變，所以一開局就短兵相接。', hasamiD: '雙方各9枚棋子，全部走法同飛車。在直線上夾住對方棋子即可吃掉；領先5枚即獲勝。', label: '遊戲', hon: '將棋', mini: '迷你將棋', hasami: '夾將棋', rules: '規則', noteS: '僅限平手（對AI、雙人、AI對AI）。', note: '迷你將棋與夾將棋只能平手對局：對AI、雙人或AI對AI（積分戰、課程、詰將棋、編輯與線上僅限一般將棋）。', lvd: 'AI最多讀{d}手', toHon: '一般將棋的規則', 'res.sennichiteMini': '千日手：迷你將棋中先手判負', 'res.hasami5': '一方領先吃5枚', 'res.nomove': '沒有棋子可以移動', 'res.hmax': '達到第300手：以吃子數決定勝負', miniT: '迷你將棋（5×5）規則', miniR: ['5×5棋盤；雙方各有王、飛、角、金、銀、步，如圖擺放。', '走法、打入、將軍與將死獲勝都和將棋相同。', '敵陣只有最遠的一排：進入、離開或在其中移動時可升變。步兵到達時必須升變。', '禁手：二步、打步詰、把步兵打在最遠一排。', '千日手（相同局面4次）先手判負；連續將軍的千日手則將軍方負。'], miniH: '約1970年由楠本茂信所創。棋盤很小，一開局就開戰。', hasamiT: '夾將棋規則', hasamiR: ['先手在最靠近自己的一排擺9枚步（歩），後手擺9枚と金（と）。先手先走，每回合移動一枚棋子。', '每枚棋子走法都同飛車：直線走任意格，不能跳。', '用移動的棋子和自己另一枚棋子在直線上夾住對方棋子即可吃掉（斜向不算）。', '角落的棋子，只要佔住它旁邊的兩格就能吃掉。', '走進對方兩枚棋子之間的空隙是安全的。', '比對手多吃5枚，或對手無子可動時獲勝。', '重複四次為和局。超過300手時吃子較多者勝（相同則和）。'], hasamiW: '各地規則不同；這裡採用領先5枚定勝負，避免對局拖太久。' },
  id: { honD: 'Permainan standar: masing-masing 20 bidak di papan 9×9. Bidak tawanan bisa ditaruh kembali sebagai milikmu.', miniD: 'Papan 5×5 dengan masing-masing satu raja, benteng, gajah, emas, perak, dan pion. Promosi hanya di baris terakhir, jadi pertarungan langsung dimulai.', hasamiD: 'Masing-masing sembilan bidak yang semuanya bergerak seperti benteng. Apit bidak lawan dalam satu garis untuk memakannya; unggul lima tangkapan menang.', label: 'Permainan', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Aturan', noteS: 'Hanya tanpa handikap (lawan AI, dua pemain, AI vs AI).', note: 'Minishogi dan Hasami shogi dimainkan tanpa handikap: lawan AI, dua pemain, atau AI vs AI (permainan berperingkat, pelajaran, tsume, editor, dan online hanya untuk shogi standar).', lvd: 'AI melihat hingga {d} langkah ke depan', toHon: 'Aturan shogi standar', 'res.sennichiteMini': 'Pengulangan: di Minishogi pemain pertama (sente) kalah', 'res.hasami5': 'Satu pemain unggul 5 tangkapan', 'res.nomove': 'Tidak ada bidak yang bisa bergerak', 'res.hmax': 'Langkah 300 tercapai: ditentukan jumlah tangkapan', miniT: 'Aturan Minishogi (5×5)', miniR: ['Papan 5×5; tiap pihak punya raja, benteng, gajah, emas, perak, dan pion, disusun seperti gambar.', 'Gerakan, menaruh, skak, dan menang dengan mat sama seperti shogi.', 'Zona hanya baris terjauh: masuk, keluar, atau bergerak di dalamnya boleh promosi. Pion wajib promosi di sana.', 'Ilegal: dua pion di satu lajur, mat taruh pion, menaruh pion di baris terjauh.', 'Sennichite (posisi sama 4 kali) berarti sente kalah; setelah skak abadi, pihak yang men-skak kalah.'], miniH: 'Diciptakan sekitar 1970 oleh Shigenobu Kusumoto. Papannya kecil sehingga pertarungan langsung dimulai.', hasamiT: 'Aturan Hasami shogi', hasamiR: ['Sente menaruh 9 pion (歩), gote 9 tokin (と) di baris terdekat masing-masing. Sente mulai; satu bidak bergerak per giliran.', 'Setiap bidak bergerak seperti benteng: jarak berapa pun lurus, tanpa melompat.', 'Apit bidak lawan dalam garis lurus antara bidak yang digerakkan dan bidakmu yang lain untuk memakannya (tidak diagonal).', 'Bidak di sudut dimakan dengan menempati kedua petak di sebelahnya.', 'Masuk ke celah di antara dua bidak lawan itu aman.', 'Menang dengan 5 tangkapan lebih banyak dari lawan, atau saat lawan tidak bisa bergerak.', 'Empat pengulangan: seri. Setelah 300 langkah, tangkapan lebih banyak menang (sama: seri).'], hasamiW: 'Aturan setempat berbeda-beda; di sini unggul 5 bidak menentukan, agar permainan tidak berlarut-larut.' },
  tr: { honD: 'Standart oyun: 9×9 tahtada her tarafta 20 taş. Alınan taşlar sizinmiş gibi geri bırakılabilir.', miniD: '5×5 tahta; her tarafta birer şah, kale, fil, altın, gümüş ve piyon. Terfi yalnızca son sırada, bu yüzden savaş hemen başlar.', hasamiD: 'Her tarafta kale gibi giden dokuz taş. Rakip taşları bir hat üzerinde sıkıştırarak alın; beş taş öne geçen kazanır.', label: 'Oyun', hon: 'Shogi', mini: 'Minishogi', hasami: 'Hasami shogi', rules: 'Kurallar', noteS: 'Yalnızca handikapsız (YZ\'ye karşı, iki oyuncu, YZ - YZ).', note: 'Minishogi ve Hasami shogi handikapsız oynanır: YZ\'ye karşı, iki oyuncu veya YZ - YZ (dereceli oyunlar, dersler, tsume, düzenleyici ve çevrimiçi yalnızca standart shogi için).', lvd: 'YZ en fazla {d} hamle ileriyi okur', toHon: 'Standart shogi kuralları', 'res.sennichiteMini': 'Tekrar: Minishogi\'de ilk oyuncu (sente) kaybeder', 'res.hasami5': 'Bir oyuncu 5 taş önde', 'res.nomove': 'Hiçbir taş hareket edemiyor', 'res.hmax': '300. hamleye ulaşıldı: alınan taş sayısı belirler', miniT: 'Minishogi (5×5) kuralları', miniR: ['5×5 tahta; her tarafta şah, kale, fil, altın, gümüş ve piyon gösterildiği gibi dizilir.', 'Hamleler, bırakmalar, şah ve matla kazanma shogi\'deki gibidir.', 'Bölge yalnızca en uzak sıradır: girerken, çıkarken veya içinde giderken terfi edilebilir. Piyon orada terfi etmek zorundadır.', 'Kuraldışı: bir sütunda iki piyon, piyon bırakma matı, en uzak sıraya piyon bırakmak.', 'Sennichite (aynı konum 4 kez) sente için yenilgidir; sürekli şahta şah çeken taraf kaybeder.'], miniH: '1970 civarında Shigenobu Kusumoto tarafından yaratıldı. Küçük tahta sayesinde savaş hemen başlar.', hasamiT: 'Hasami shogi kuralları', hasamiR: ['Sente 9 piyonu (歩), gote 9 tokini (と) kendine en yakın sıraya dizer. Sente başlar; her sırada bir taş oynanır.', 'Her taş kale gibi gider: düz istediği kadar, atlamadan.', 'Rakip taşı, oynattığınız taş ile başka bir taşınız arasında düz bir hatta sıkıştırarak alın (çapraz olmaz).', 'Köşedeki taş, yanındaki iki kare de tutularak alınır.', 'İki rakip taşın arasındaki boşluğa girmek güvenlidir.', 'Rakipten 5 taş fazla alarak ya da rakip hareket edemeyince kazanın.', 'Dört tekrar: beraberlik. 300 hamleden sonra daha çok taş alan kazanır (eşitse beraberlik).'], hasamiW: 'Ev kuralları değişir; burada oyunlar uzamasın diye 5 taş fark belirler.' },
};
if (window.VTX) for (const l in VTX) Object.assign(TX[l] || (TX[l] = {}), VTX[l]);
for (const l in TX) {
  const d = I18N[l] || (I18N[l] = {});
  for (const k in TX[l]) d[k.startsWith('res.') ? k : 'vr.' + k] = TX[l][k];
}
// post-game review notes (generic: no openings / castles / entering king — only what fits the variant's rules)
const RV = {
  ja: { mateMiss: '詰みを逃しました。最善手から詰ませられます。', winMiss: '勝ちを決める手を逃しました。', lostM: 'この手のあと、詰まされる形になりました。', lostH: 'この手のあと、負けが決まる形になりました。', capMiss: '相手の駒を取れる手がありました。', capMissH: '{n}枚取れる手を見逃しました。', hang: '次に相手に駒を取られる形になりました。', hangH: '挟まれる位置に駒が残り、次に{n}枚取られる形になりました。', sumBad: 'いちばん形勢を損ねたのは{i}手目 {m}（最善は {b}）。' },
  en: { mateMiss: 'There was a forced mate starting with the best move.', winMiss: 'A move that wins at once was missed.', lostM: 'After this move, the king gets mated.', lostH: 'After this move, the game is lost.', capMiss: 'An enemy piece could have been captured.', capMissH: 'A move capturing {n} piece(s) was missed.', hang: 'This lets the opponent capture a piece next.', hangH: 'Pieces are left where they can be sandwiched: the opponent can capture {n} next.', sumBad: 'The biggest swing: move {i}, {m} (best: {b}).' },
  zh: { mateMiss: '错过了杀棋：从最佳着法开始可以将死对方。', winMiss: '错过了一举获胜的着法。', lostM: '这步棋之后会被将死。', lostH: '这步棋之后已成败局。', capMiss: '本可以吃掉对方的棋子。', capMissH: '错过了能吃{n}枚的着法。', hang: '这步之后，对方下一手可以吃子。', hangH: '棋子留在会被夹住的位置，对方下一手可吃{n}枚。', sumBad: '形势变化最大的是第{i}手 {m}（最佳：{b}）。' },
  ko: { mateMiss: '외통을 놓쳤습니다. 최선수부터 외통으로 몰 수 있었습니다.', winMiss: '단번에 이기는 수를 놓쳤습니다.', lostM: '이 수 뒤에 외통을 당하는 형태가 되었습니다.', lostH: '이 수 뒤에 패배가 정해지는 형태가 되었습니다.', capMiss: '상대 말을 잡을 수 있는 수가 있었습니다.', capMissH: '{n}개를 잡는 수를 놓쳤습니다.', hang: '다음에 상대에게 말을 잡히는 형태가 되었습니다.', hangH: '끼워질 위치에 말이 남아, 다음에 {n}개를 잡히는 형태가 되었습니다.', sumBad: '형세가 가장 크게 기운 수: {i}수째 {m} (최선: {b}).' },
  es: { mateMiss: 'Había mate forzado empezando por la mejor jugada.', winMiss: 'Se escapó una jugada que ganaba al instante.', lostM: 'Tras esta jugada, el rey recibe mate.', lostH: 'Tras esta jugada, la partida está perdida.', capMiss: 'Se podía capturar una pieza rival.', capMissH: 'Se escapó una jugada que capturaba {n} pieza(s).', hang: 'Esto permite al rival capturar una pieza a continuación.', hangH: 'Quedan piezas donde pueden ser encerradas: el rival puede capturar {n} a continuación.', sumBad: 'El mayor cambio: jugada {i}, {m} (mejor: {b}).' },
  fr: { mateMiss: 'Il y avait un mat forcé à partir du meilleur coup.', winMiss: 'Un coup gagnant immédiat a été manqué.', lostM: 'Après ce coup, le roi est maté.', lostH: 'Après ce coup, la partie est perdue.', capMiss: 'Une pièce adverse pouvait être prise.', capMissH: 'Un coup prenant {n} pièce(s) a été manqué.', hang: 'Cela permet à l’adversaire de prendre une pièce au coup suivant.', hangH: 'Des pièces restent là où elles peuvent être coincées : l’adversaire peut en prendre {n} au coup suivant.', sumBad: 'Le plus gros basculement : coup {i}, {m} (meilleur : {b}).' },
  pt: { mateMiss: 'Havia mate forçado começando pelo melhor lance.', winMiss: 'Um lance que vencia na hora foi perdido.', lostM: 'Depois deste lance, o rei leva mate.', lostH: 'Depois deste lance, a partida está perdida.', capMiss: 'Era possível capturar uma peça adversária.', capMissH: 'Um lance que capturava {n} peça(s) foi perdido.', hang: 'Isso deixa o adversário capturar uma peça no lance seguinte.', hangH: 'Ficam peças onde podem ser cercadas: o adversário pode capturar {n} no lance seguinte.', sumBad: 'A maior virada: lance {i}, {m} (melhor: {b}).' },
  de: { mateMiss: 'Mit dem besten Zug gab es ein erzwungenes Matt.', winMiss: 'Ein sofort gewinnender Zug wurde verpasst.', lostM: 'Nach diesem Zug wird der König mattgesetzt.', lostH: 'Nach diesem Zug ist die Partie verloren.', capMiss: 'Ein gegnerischer Stein hätte geschlagen werden können.', capMissH: 'Ein Zug, der {n} Stein(e) schlägt, wurde verpasst.', hang: 'Damit kann der Gegner im nächsten Zug einen Stein schlagen.', hangH: 'Steine bleiben einschließbar stehen: Der Gegner kann im nächsten Zug {n} schlagen.', sumBad: 'Größter Umschwung: Zug {i}, {m} (am besten: {b}).' },
  hi: { mateMiss: 'सबसे अच्छी चाल से शुरू होकर ज़बरदस्ती मात थी।', winMiss: 'तुरंत जिताने वाली चाल छूट गई।', lostM: 'इस चाल के बाद राजा को मात हो जाती है।', lostH: 'इस चाल के बाद खेल हार में बदल जाता है।', capMiss: 'विरोधी का मोहरा पकड़ा जा सकता था।', capMissH: '{n} मोहरे पकड़ने वाली चाल छूट गई।', hang: 'इससे विरोधी अगली चाल में मोहरा पकड़ सकता है।', hangH: 'मोहरे घिरने की जगह पर रह गए: विरोधी अगली चाल में {n} पकड़ सकता है।', sumBad: 'सबसे बड़ा बदलाव: चाल {i}, {m} (सबसे अच्छी: {b})।' },
  ar: { mateMiss: 'كان هناك كش مات إجباري يبدأ بأفضل نقلة.', winMiss: 'فاتت نقلة تحسم الفوز فورًا.', lostM: 'بعد هذه النقلة يتعرض الملك للكش مات.', lostH: 'بعد هذه النقلة أصبحت المباراة خاسرة.', capMiss: 'كان يمكن أسر قطعة للخصم.', capMissH: 'فاتت نقلة تأسر {n} قطعة.', hang: 'هذا يسمح للخصم بأسر قطعة في النقلة التالية.', hangH: 'بقيت قطع في موضع يمكن حصرها فيه: يستطيع الخصم أسر {n} في النقلة التالية.', sumBad: 'أكبر تحوّل: النقلة {i}، <bdi>{m}</bdi> (الأفضل: <bdi>{b}</bdi>).' },
  ru: { mateMiss: 'Был форсированный мат, начинающийся с лучшего хода.', winMiss: 'Пропущен ход, сразу выигрывающий партию.', lostM: 'После этого хода королю ставят мат.', lostH: 'После этого хода партия проиграна.', capMiss: 'Можно было взять фигуру соперника.', capMissH: 'Пропущен ход, берущий фигур: {n}.', hang: 'Это позволяет сопернику следующим ходом взять фигуру.', hangH: 'Фигуры оставлены там, где их можно зажать: соперник следующим ходом возьмёт {n}.', sumBad: 'Самый большой перелом: ход {i}, {m} (лучший: {b}).' },
  'zh-TW': { mateMiss: '從最佳著開始有強制詰。', winMiss: '錯過了立即獲勝的著法。', lostM: '這步之後王會被將死。', lostH: '這步之後就輸了。', capMiss: '本可以吃掉對方的棋子。', capMissH: '錯過了能吃{n}枚的著法。', hang: '這讓對手下一步能吃子。', hangH: '棋子留在會被夾的位置：對手下一步能吃{n}枚。', sumBad: '最大轉折：第{i}手 {m}（最佳：{b}）。' },
  id: { mateMiss: 'Ada mat paksa yang dimulai dengan langkah terbaik.', winMiss: 'Langkah yang langsung menang terlewat.', lostM: 'Setelah langkah ini, raja kena mat.', lostH: 'Setelah langkah ini, permainan kalah.', capMiss: 'Bidak lawan bisa dimakan.', capMissH: 'Langkah yang memakan {n} bidak terlewat.', hang: 'Ini membuat lawan bisa memakan bidak berikutnya.', hangH: 'Bidak dibiarkan di tempat yang bisa diapit: lawan bisa memakan {n} berikutnya.', sumBad: 'Perubahan terbesar: langkah {i}, {m} (terbaik: {b}).' },
  tr: { mateMiss: 'En iyi hamleyle başlayan zorunlu bir mat vardı.', winMiss: 'Hemen kazandıran bir hamle kaçırıldı.', lostM: 'Bu hamleden sonra şah mat olur.', lostH: 'Bu hamleden sonra oyun kaybedilmiş olur.', capMiss: 'Bir rakip taş alınabilirdi.', capMissH: '{n} taş alan bir hamle kaçırıldı.', hang: 'Bu, rakibin sonraki hamlede taş almasına izin verir.', hangH: 'Taşlar sıkıştırılabilecekleri yerde bırakıldı: rakip sonraki hamlede {n} alabilir.', sumBad: 'En büyük kırılma: {i}. hamle, {m} (en iyisi: {b}).' },
};
for (const l in RV) { const d = I18N[l] || (I18N[l] = {}); for (const k in RV[l]) d['vr.rv.' + k] = RV[l][k]; }
const tx = k => t('vr.' + k);
// display name of a game variant id (平安将棋: with its board)
const HB = { heian8: '8', heian98: '98', heian9: '9' };
const vName = v => !v ? tx('hon') : HB[v] ? tx('heian') + ' ' + tx('heianB' + HB[v]) : tx(v);

// ---------------------------------------------------------------- positions
function pos(v) { return v === 'mini' ? new MiniShogi() : v === 'hasami' ? new HasamiShogi() : (window.VShogi && VShogi.make(v)) || null; }
// board size of a game variant
function dims(v) { return v === 'mini' ? [5, 5] : VS[v] ? [VS[v].W, VS[v].H] : [9, 9]; }
// the variant of a position by its SFEN ('' for 本将棋 / ランダム将棋): the current game's variant when the size fits
// (平安将棋 9×9 looks like a handicap game), otherwise by the board size / kings
function sfenVariant(sfen) {
  const b = String(sfen || '').split(' ')[0]; if (!b) return '';
  const rows = b.split('/'), H = rows.length, W = rows[0].replace(/\+/g, '').split('').reduce((n, c) => n + (c >= '1' && c <= '9' ? +c : 1), 0);
  const gv = typeof game !== 'undefined' && game && game.variant;
  if (gv && eng(gv)) { const d = dims(gv); if (d[0] === W && d[1] === H) return gv; }
  if (H === 5) return W === 4 ? 'micro' : 'mini';
  if (H === 6) return W === 5 ? 'goro' : 'judkins';
  if (H === 8) return W === 8 ? 'heian8' : 'heian98';
  if (!/k/i.test(b)) return 'hasami';
  if ((b.match(/K/g) || []).length === 2 && (b.match(/k/g) || []).length === 2) return 'nigyoku';
  return '';
}
// win-rate scale of the evaluation (piece values close to 本将棋; hasami: one capture = 100 and a 5-capture lead wins)
const WR = { mini: 600, hasami: 160 };
for (const v in VS) WR[v] = 600;
// the variant a new game uses (settings.variant is the card: 'heian' + settings.heianB for the board)
const cardOf = v => HB[v] ? 'heian' : v || '';
const gameOf = (card, hb) => card === 'heian' ? 'heian' + ({ 8: '8', 98: '98', 9: '9' }[hb] || '8') : card;
const forGame = rated => { if (!MODES.includes(settings.mode)) return ''; const v = gameOf(settings.variant, settings.heianB); return START[v] ? v : ''; };

// ---------------------------------------------------------------- board geometry (W×H inside the 9×9 grid of cells)
let gKey = '';
function geom(p) {
  const v = p && p.variant, d = v === 'mini' ? [5, 5] : VS[v] ? dims(v) : [9, 9], w = d[0], h = d[1], fl = !!flip;
  const c0 = fl ? 0 : 9 - w, r0 = fl ? 9 - h : 0, key = w + 'x' + h + ':' + fl, full = w === 9 && h === 9;
  let changed = false;
  if (key !== gKey) {
    gKey = key; changed = true;
    const b = document.getElementById('board');
    b.classList.toggle('vg', !full); b.classList.remove('v5');
    b.style.setProperty('--vw', w); b.style.setProperty('--vhh', h);
    document.body.style.setProperty('--vw', w); document.body.style.setProperty('--vhh', h);   // (the 3D full version sizes the whole board frame from them)
    sqEls.forEach((c, i) => {
      const r = (i / 9) | 0, col = i % 9, on = full || (r >= r0 && r < r0 + h && col >= c0 && col < c0 + w);
      c.classList.toggle('voff', !on);
      c.classList.toggle('vr', !full && col === c0 + w - 1);
      c.classList.toggle('vb', !full && r === r0 + h - 1);
    });
    const a = document.getElementById('arrows');
    if (a) a.setAttribute('viewBox', full ? '0 0 900 990' : `${c0 * 100} ${r0 * 110} ${w * 100} ${h * 110}`);
    try { document.dispatchEvent(new CustomEvent('shogi-geom', { detail: { n: w, w, h } })); } catch (e) {}
  }
  const vg = !!(game && game.variant && !lesson && (typeof edit === 'undefined' || !edit));
  document.body.classList.toggle('variant', vg);
  document.body.classList.toggle('variant-hasami', vg && game.variant === 'hasami');
  return { n: w, w, h, c0, r0, changed };
}
// promotion zone test of a position (kifu: 成 / 不成)
const zoneOf = p => (p && p.inZone ? (c, s) => p.inZone(c, s) : MiniShogi.inZone);

// ---------------------------------------------------------------- notation
const W_SQ = s => (9 - (s % 9)) + 'abcdefghi'[(s / 9) | 0];
function hasamiName(pos, m, ja) {
  const f = m & 127, to = (m >> 7) & 127, n = pos.capCount ? pos.capCount(f, to) : 0;
  if (ja) return sqZen(f) + '→' + sqZen(to) + (n ? '（' + n + '枚取り）' : '');
  return W_SQ(f) + '-' + W_SQ(to) + (n ? ' x' + n : '');
}

// ---------------------------------------------------------------- end of game
function checkEnd(g, p) {
  const n = g.moves.length;
  if (p.variant === 'hasami') {
    const r = p.result(0);
    if (r != null) { g.over = { winner: p.side ^ 1, reason: 'hasami5', ply: n }; return; }
  }
  if (p.cfg && p.cfg.kk && p.result() === 0) { g.over = { winner: -1, reason: 'kk', ply: n }; return; }   // 平安将棋: 玉対玉
  if (!p.legalMoves().length) { g.over = { winner: p.side ^ 1, reason: p.variant === 'hasami' || !p.inCheck() ? 'nomove' : 'mate', ply: n }; return; }
  let reps = 0;
  for (let i = p.hn - 1; i >= 0; i -= 2) if (p.histL[i] === p.hl && p.histH[i] === p.hh) reps++;
  if (reps >= 4) {
    if (p.variant === 'hasami') { g.over = { winner: -1, reason: 'sennichite', ply: n }; return; }
    let first = -1;
    for (let i = p.hn - 1; i >= 0; i -= 2) if (p.histL[i] === p.hl && p.histH[i] === p.hh) first = i;
    let usChecked = true, themChecked = true;
    for (let j = first; j < p.hn; j += 2) if (!p.histChk[j]) usChecked = false;
    for (let j = first + 1; j < p.hn; j += 2) if (!p.histChk[j]) themChecked = false;
    if (usChecked) g.over = { winner: p.side, reason: 'perpetual', ply: n };
    else if (themChecked) g.over = { winner: p.side ^ 1, reason: 'perpetual', ply: n };
    else if (p.variant === 'mini') g.over = { winner: 1, reason: 'sennichiteMini', ply: n };   // 5五将棋: 千日手は先手の負け
    else g.over = { winner: -1, reason: 'sennichite', ply: n };
    return;
  }
  if (p.variant === 'hasami' && n >= HasamiShogi.MAX_PLY) { const a = p.hand[1], b = p.hand[9]; g.over = { winner: a > b ? 0 : b > a ? 1 : -1, reason: 'hmax', ply: n }; return; }
  if (n >= 512) g.over = { winner: -1, reason: 'max', ply: n };
}

// ---------------------------------------------------------------- AI: strength steps → depth / time / noise
// the slider keeps its 19 steps; weak steps search 1–3 plies and choose loosely among moves up to `noise` worse
const LV = {
  mini: { d: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9, 10, 12], n: [450, 280, 300, 190, 120, 150, 90, 55, 70, 35, 22, 10, 0, 0, 0, 0, 0, 0, 0] },
  hasami: { d: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7], n: [320, 220, 130, 200, 130, 90, 55, 60, 35, 20, 10, 0, 0, 0, 0, 0, 0, 0, 0] },
  big: { d: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 8, 9, 10], n: [450, 280, 300, 190, 120, 150, 90, 55, 70, 35, 22, 10, 0, 0, 0, 0, 0, 0, 0] },
};
const LV_TIME = [500, 500, 500, 600, 600, 700, 700, 800, 900, 1000, 1100, 1200, 1400, 1600, 1900, 2300, 2800, 3500, 4500];
function levelOpts(i, v) { const L = LV[v] || (VS[v] && VS[v].big ? LV.big : LV.mini); i = Math.max(0, Math.min(18, i | 0)); return { depth: L.d[i], noise: L.n[i], time: LV_TIME[i] }; }
const lvName = i => 'Lv.' + ((i | 0) + 1);
function lvDesc(i, v) { return tx('lvd').replace('{d}', levelOpts(i, v).depth); }

// ---------------------------------------------------------------- worker
const W = {}, wId = {};
function worker(kind, onmsg) {
  if (!W[kind]) {
    const w = new Worker('variants/worker.js?v=' + V);
    w.onmessage = onmsg;
    // (a worker terminated while it was still loading reports an error too: only the current one counts)
    w.onerror = e => { if (W[kind] !== w) return; console.warn('variant worker error', e.message); const id = wId[kind]; kill(kind); onmsg({ data: { type: 'result', id, error: true, score: 0, list: [] } }); };
    W[kind] = w;
  }
  return W[kind];
}
// a separate worker for the post-game analysis (index.html runs several at once)
const newWorker = () => new Worker('variants/worker.js?v=' + V);

// ---------------------------------------------------------------- post-game review notes
const VMATE = 30000, WIN = VMATE - 200;
function capOf(p, u) {   // pieces a move captures
  const m = p.fromUsi(u), f = m & 127, to = (m >> 7) & 127;
  if (p.variant === 'hasami') return p.capCount(f, to);
  return f <= 80 && p.board[to] ? 1 : 0;
}
// a, b: analysis of the position before / after the move played ({s, bm, pv}); returns '' or <p> lines
function rvNote(sfen, played, best, a, b, q) {
  if (!a || !b || played === best) return '';
  const v = sfenVariant(sfen), H = v === 'hasami', p = pos(v); if (!p) return '';
  const out = [];
  try {
    p.setSfen(sfen);
    if (a.s >= WIN && -b.s < WIN) out.push(t('vr.rv.' + (H ? 'winMiss' : 'mateMiss')));
    else if (-b.s <= -WIN && a.s > -WIN) out.push(t('vr.rv.' + (H ? 'lostH' : 'lostM')));
    else if (q === 'dubious' || q === 'bad') {
      const cb = capOf(p, best), cp = capOf(p, played);
      if (cb > cp) out.push(H ? t('vr.rv.capMissH', { n: cb }) : t('vr.rv.capMiss'));
      // the opponent's best reply after the move played captures (more than after the best move)
      const reply = (u, r) => { if (!r) return 0; p.doMove(p.fromUsi(u)); let n = 0; try { n = capOf(p, r); } catch (e) {} p.undoMove(); return n; };
      const hp = reply(played, b.pv && b.pv[0]), hb = a.pv && a.pv[0] === best ? reply(best, a.pv[1]) : 0;
      if (hp > hb) out.push(H ? t('vr.rv.hangH', { n: hp }) : t('vr.rv.hang'));
    }
  } catch (e) { return ''; }
  return out.map(x => `<p class="vrn">${x}</p>`).join('');
}
// feature tags of a move (index.html rvFeat): はさみ将棋 names already say 「n枚取り」
function rvFeat(sfen, u) {
  const v = sfenVariant(sfen), p = pos(v); if (!p || v === 'hasami') return [];
  p.setSfen(sfen); const m = p.fromUsi(u), f = [];
  if ((m & 127) > 80) f.push(t('rv.f.drop'));
  else { if (p.board[(m >> 7) & 127]) f.push(t('rv.f.cap')); if (u.endsWith('+')) f.push(t('rv.f.prom')); }
  p.doMove(m); if (p.inCheck()) f.push(t('rv.f.check'));
  return f;
}
function kill(kind) { if (W[kind]) { const w = W[kind]; delete W[kind]; w.onmessage = null; w.terminate(); } }
// aiCall / anaCall: returns the variant worker (and tags the message) when the current game is a variant
function wk(msg, kind, onmsg, id) {
  if (!game || !eng(game.variant) || (lesson && !game.lessonGame)) return null;   // (the review of a variant game's mistakes runs as a lesson)
  msg.variant = game.variant;
  if (msg.opts && msg.opts.top) msg.opts = { ...msg.opts, time: Math.min(msg.opts.time || 1500, 1500) };
  wId[kind] = id;
  return worker(kind, onmsg);
}

// ---------------------------------------------------------------- new-game dialog: 種目 next to 手合い
let pendingUrl = (() => { try { const v = new URLSearchParams(location.search).get('variant'); return START[v] || v === 'hon' ? v : v === 'heian' ? 'heian8' : null; } catch (e) { return null; } })();
const CSS = `
.vr-rl{font-size:11.5px;letter-spacing:0;margin-inline-start:6px;color:var(--accent);text-decoration:underline;text-underline-offset:2px;padding:0}
.vr-rl[hidden]{display:none}
/* PC (no tabs): the three cards stay low — art beside the name and the description */
@media (min-width: 600px){
  .modal:not(.ngt-on) #segVariant .ngt-gcard{display:grid;grid-template-columns:50px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:10px;row-gap:2px;align-items:start;padding:8px 10px}
  .modal:not(.ngt-on) #segVariant .gart{grid-row:1 / 3;min-height:0;padding:0}
  .modal:not(.ngt-on) #segVariant .gart svg{width:50px;height:50px}
  .modal:not(.ngt-on) #segVariant b{font-size:14px;padding-inline-end:22px}
  .modal:not(.ngt-on) #segVariant p{font-size:11px;line-height:1.5}
}
#segHandi.vr-lock button{opacity:.35;pointer-events:none}
#segHandi.vr-lock button.sel{opacity:.8}
#segMode button.vr-off{opacity:.35;pointer-events:none}
/* smaller / other boards (5×5, 4×5, 5×6, 6×6, 8×8, 9×8): the same frame and size, W×H larger cells (cells outside the
   board are taken out of the grid); pieces keep the 1 : 1.1 shape of the largest box that fits a cell */
.board.vg{grid-template-columns:repeat(var(--vw),1fr);grid-template-rows:repeat(var(--vhh),1fr);--cw:min(calc(var(--bw) / var(--vw)), calc(var(--bh) / var(--vhh) / 1.1));--ch:calc(var(--cw) * 1.1)}
.board.vg .pc{inset:0;margin:auto;width:var(--cw);height:var(--ch)}
.board .sq.voff{display:none}
.board.vg .star{display:none}
.board.vg .sq.vr{border-right:none}
.board.vg .sq.vb{border-bottom:none}
.board.vg .sq:not(.vr){border-right:1px solid rgba(40,22,5,.75)}
.board.vg .sq:not(.vb){border-bottom:1px solid rgba(40,22,5,.75)}
body.skin-metal .board.vg .sq:not(.vr){border-right-color:rgba(20,28,34,.7)}
body.skin-metal .board.vg .sq:not(.vb){border-bottom-color:rgba(20,28,34,.7)}
body.skin-ink .board.vg .sq:not(.vr){border-right-color:rgba(214,180,110,.35)}
body.skin-ink .board.vg .sq:not(.vb){border-bottom-color:rgba(214,180,110,.35)}
/* the ゲーム tab: the マイクロ系 group heading */
#segVariant .vr-gh{display:none!important}
#vrLbl{display:none}
#fVariant > label[hidden]{display:none}
#segVariant .vr-rl{position:absolute;right:14px;bottom:12px;margin:0;padding:4px 12px;border-radius:999px;border:1px solid color-mix(in srgb, var(--accent,#d8b56a) 55%, transparent);background:rgba(0,0,0,.25);font-size:12px;text-decoration:none;cursor:pointer}
#segVariant .vr-rl:hover{background:color-mix(in srgb, var(--accent,#d8b56a) 18%, transparent)}
[dir=rtl] #segVariant .vr-rl{right:auto;left:14px}
.modal.ngt-on #segVariant .ngt-gcard.sel:has(.vr-rl:not([hidden])){padding-bottom:40px}
.modal.ngt-on #segVariant p{font-size:13px!important;line-height:1.6}
.modal.ngt-on #segVariant .ngt-gcard:not(.sel){background:linear-gradient(180deg, rgba(226,194,117,.055), rgba(0,0,0,.16) 55%, rgba(0,0,0,.24))}
/* group tabs: only the chosen group's cards; on PC they are big (art on the left, name and description beside it) */
.vr-gtabs{margin:0 0 12px}
.vr-gtabs button.has:not(.sel)::after{content:'';display:inline-block;width:6px;height:6px;margin-inline-start:7px;vertical-align:2px;border-radius:50%;background:var(--accent,#d8b56a)}
#segVariant[data-g="0"] .ngt-gcard:not([data-g="0"]),#segVariant[data-g="1"] .ngt-gcard:not([data-g="1"]),#segVariant[data-g="2"] .ngt-gcard:not([data-g="2"]){display:none!important}
@media (min-width: 600px){
  .modal:not(.ngt-on) #segVariant{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px!important}
  .modal:not(.ngt-on) #segVariant[data-n="1"]{grid-template-columns:minmax(0,1fr)!important}
  .modal:not(.ngt-on) #segVariant .ngt-gcard{grid-template-columns:150px minmax(0,1fr)!important;grid-template-rows:1fr auto auto 1fr!important;column-gap:20px!important;row-gap:6px!important;padding:20px 22px 40px!important;min-height:210px;border-radius:16px}
  .modal:not(.ngt-on) #segVariant b{grid-column:2;grid-row:2}
  .modal:not(.ngt-on) #segVariant p{grid-column:2;grid-row:3}
  .modal:not(.ngt-on) #segVariant .gart{grid-row:1 / 5!important;align-self:center;border-radius:12px;padding:10px!important;background:color-mix(in srgb, var(--panel,#21170f) 70%, transparent);box-shadow:inset 0 0 0 1px var(--line,rgba(255,255,255,.12))}
  .modal:not(.ngt-on) #segVariant .gart svg{width:128px!important;height:128px!important;max-height:none!important}
  .modal:not(.ngt-on) #segVariant b{font-size:20px!important}
  .modal:not(.ngt-on) #segVariant p{font-size:15px!important;line-height:1.75!important;color:color-mix(in srgb, var(--text,#eee) 78%, transparent)}
  .modal:not(.ngt-on) #segVariant .ngt-gcard{border-color:color-mix(in srgb, var(--brass,#c9a961) 26%, var(--line,#45321f));background:linear-gradient(180deg, color-mix(in srgb, var(--accent) 7%, var(--panel2)), var(--panel) 70%);box-shadow:inset 0 1px 0 rgba(255,255,255,.04), 0 10px 30px -18px rgba(0,0,0,.8)}
  .modal:not(.ngt-on) #segVariant .ngt-gcard.sel{border-color:var(--accent,#d8b56a);background:linear-gradient(180deg, color-mix(in srgb, var(--accent,#d8b56a) 18%, var(--panel2,#2b1f15)), color-mix(in srgb, var(--accent,#d8b56a) 6%, var(--panel,#21170f)) 70%)}
  .modal:not(.ngt-on) #segVariant .gpick{top:12px;right:12px;width:24px;height:24px;font-size:13px}
}
#segVariant .vr-gh{grid-column:1 / -1;font-size:12px;letter-spacing:.12em;color:var(--muted);margin:6px 2px 0;padding-top:6px;border-top:1px dashed var(--line,rgba(255,255,255,.14))}
#vrOverlay .vr-tabs{flex-wrap:wrap}
#vrOverlay .vr-tabs button{flex:1 1 auto;white-space:nowrap}
#vrOverlay .vr-hb{margin-bottom:8px}#vrOverlay .vr-hb button{flex:1 1 0;padding:5px 6px;font-size:12px}
body.variant #btnEdit,body.variant #btnShare,body.variant #btnCopy,body.variant #senkei{display:none!important}
.rv-ex p.vrn{color:#e8c98a}
#btnVRules{display:none}
body.variant #btnVRules{display:inline-block}
/* rules of the variants */
#vrOverlay .modal{width:min(880px,100%);display:flex;flex-direction:column}
#vrOverlay .vr-body{flex:1 1 auto;min-height:0;overflow-y:auto}
#vrOverlay .modal-actions{flex:none;margin-top:14px}
@media (min-width: 760px) and (min-height: 600px){ #vrOverlay .modal{height:min(680px, calc(var(--vh) - 32px))} }
#vrOverlay .vr-tabs{margin-bottom:14px}
#vrOverlay .vr-body{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:start}
#vrOverlay ol{margin:0;padding-inline-start:20px;font-size:14px;line-height:1.75;color:#d8cdbb}
#vrOverlay ol li{margin-bottom:6px}
#vrOverlay .vr-h{font-size:12.5px;color:var(--muted);line-height:1.7;margin-top:10px;border-left:2px solid var(--brass2);padding-left:10px}
.vr-dia{display:grid;grid-template-columns:repeat(var(--n),var(--cw));background:linear-gradient(170deg,#ecc67f 0%,#e2b66b 45%,#d6a55a 100%);border:2px solid #2b1a0a;border-radius:3px;direction:ltr}
.vr-dia > div{position:relative;width:var(--cw);height:var(--ch);border-right:1px solid rgba(40,22,5,.75);border-bottom:1px solid rgba(40,22,5,.75)}
.vr-dia > div.r{border-right:none}.vr-dia > div.b{border-bottom:none}
/* phones: the diagram floats beside the rules so the page fits without scrolling */
@media (max-width: 560px){ #vrOverlay .modal{padding:14px 16px;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px)}#vrOverlay .vr-tabs{margin-bottom:8px}#vrOverlay h2{font-size:17px;margin:0 0 6px}
  #vrOverlay .vr-body{display:block}#vrDia{float:left;margin:3px 12px 4px 0}
  #vrOverlay ol{font-size:13px;line-height:1.5;padding-inline-start:0;list-style-position:inside}#vrOverlay ol li{margin-bottom:3px}
  #vrOverlay .vr-h{display:flow-root;font-size:12px;line-height:1.5;margin-top:6px}#vrOverlay .modal-actions{margin-top:10px}
  html[lang=ar] #vrDia{float:right;margin:3px 0 4px 12px} }
html[lang=ar] #vrOverlay ol,html[lang=ar] #vrOverlay .vr-h{direction:rtl;text-align:right}
`;
{ const st = document.createElement('style'); st.id = 'variantCss'; st.textContent = CSS; document.head.appendChild(st); }

// the ゲーム tab (shared/ngtabs.js; on PC cards under the mode): 本将棋 / 平安将棋 / 二玉将棋 / ランダム将棋 / はさみ将棋,
// then the マイクロ系 group (5五将棋 / ジャドケンス将棋 / ゴロゴロ将棋 / マイクロ将棋), each with a small original board
// picture and a short description. 平安将棋's board (8×8 / 9×8 / 9×9) is a rule field (ルール tab) shown only for it.
const ART_SETUP = {   // [files, ranks, pieces of the near side as [col, row] from the top-left, mirrored for the far side]
  '': [9, 9, 'std'], heian: [9, 9, 'heian'], nigyoku: [9, 9, 'std', [[3, 8], [5, 8]]], random: [9, 9, 'rnd'], hasami: [9, 9, 'hasami'],
  mini: [5, 5, [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [0, 3]]], judkins: [6, 6, [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [0, 4]]],
  goro: [5, 6, [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [1, 3], [2, 3], [3, 3]]], micro: [4, 5, [[0, 4], [1, 4], [2, 4], [3, 4], [3, 3]]],
};
function vArt(v) {
  const a = ART_SETUP[v] || ART_SETUP[''], W = a[0], H = a[1], u = 52 / Math.max(W, H * 1.05), bw = u * W, bh = u * H * 1.05, ox = (60 - bw) / 2, oy = (60 - bh) / 2, uy = bh / H;
  let s = `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="${ox - 3}" y="${oy - 3}" width="${bw + 6}" height="${bh + 6}" rx="4" fill="#e2b66b" stroke="#2b1a0a" stroke-width="1.4"/>`;
  for (let i = 0; i <= W; i++) s += `<path d="M${ox + i * u} ${oy}V${oy + bh}" stroke="#4a2e10" stroke-width="${i % W ? .45 : .9}"/>`;
  for (let i = 0; i <= H; i++) s += `<path d="M${ox} ${oy + i * uy}H${ox + bw}" stroke="#4a2e10" stroke-width="${i % H ? .45 : .9}"/>`;
  const pc = (c, r, up, red, gold) => { const x = ox + (c + .5) * u, y = oy + (r + .5) * uy, w = u * .36, h = uy * .42, d = up ? 1 : -1;
    return `<path d="M${x} ${y - h * d}L${x + w * .8} ${y - h * .45 * d}L${x + w} ${y + h * d}L${x - w} ${y + h * d}L${x - w * .8} ${y - h * .45 * d}Z" fill="${gold ? '#ffd76a' : red ? '#f7e1c2' : '#f4e3bd'}" stroke="${red ? '#b3261e' : '#5a3a14'}" stroke-width=".6"/>`; };
  const both = (c, r, red, gold) => pc(c, r, true, red, gold) + pc(W - 1 - c, H - 1 - r, false, red, gold);
  if (a[2] === 'hasami') { for (let c = 0; c < 9; c++) s += pc(c, 0, false, true) + pc(c, 8, true); }
  else if (a[2] === 'std' || a[2] === 'heian' || a[2] === 'rnd') {
    for (let c = 0; c < 9; c++) s += both(c, 6);
    if (a[2] === 'rnd') { for (const [c, r] of [[0, 8], [2, 7], [3, 8], [5, 8], [6, 7], [8, 8], [1, 7], [4, 7], [7, 8], [8, 7], [1, 8]]) s += both(c, r); }
    else { for (let c = 0; c < 9; c++) s += both(c, 8, false, a[3] && a[3].some(x => x[0] === c)); if (a[2] === 'std') s += both(1, 7) + both(7, 7); }
  } else for (const [c, r] of a[2]) s += both(c, r);
  return s + '</svg>';
}
const CARDS = ['', 'heian', 'nigyoku', 'random'], MICRO = ['mini', 'judkins', 'goro', 'micro'], ISHU = ['hasami'], vKey = v => v || 'hon';
const fH = document.getElementById('fHandi'), fMode = document.getElementById('segMode') && document.getElementById('segMode').closest('.field');
let segV = null, rulesLink = null, fVar = null, fHB = null, fSD = null;
const GRP = v => CARDS.includes(v) ? 0 : MICRO.includes(v) ? 1 : 2;
let gTab = 0;
const GSTD = { ja: '本将棋系', en: 'Standard', zh: '本将棋系列', ko: '본쇼기 계열', es: 'Estándar', fr: 'Standard', pt: 'Padrão', de: 'Standard', hi: 'मानक', ar: 'القياسي', ru: 'Обычные', 'zh-TW': '標準', id: 'Standar', tr: 'Standart' };
const lang = () => (document.documentElement.lang || 'ja').slice(0, 2);
const card = v => `<button type="button" class="ngt-gcard" data-v="${v}" data-g="${GRP(v)}"><span class="gart">${vArt(v)}</span><b></b><p></p><span class="gpick"></span></button>`;
if (fH && fMode) {
  fVar = document.createElement('div'); fVar.className = 'field'; fVar.id = 'fVariant'; fVar.dataset.ng = 'game';
  fVar.innerHTML = `<label hidden><span id="vrLbl"></span></label><span class="vr-rl" id="vrRulesLink" role="button" tabindex="0"></span><div class="seg vr-gtabs" id="vrGTabs"><button type="button" data-g="0"></button><button type="button" data-g="1"></button><button type="button" data-g="2"></button></div><div class="ngt-gcards" id="segVariant" style="--ngt-cols:3">${CARDS.map(card).join('')}<div class="vr-gh" id="vrGMicro"></div>${MICRO.map(card).join('')}<div class="vr-gh" id="vrGIshu"></div>${ISHU.map(card).join('')}</div>`;
  fMode.after(fVar);
  segV = fVar.querySelector('#segVariant'); rulesLink = fVar.querySelector('#vrRulesLink');
  // the three groups (種目 / マイクロ系 / 異種遊戯) are tabs: one group of big cards at a time
  fVar.querySelector('#vrGTabs').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; gTab = +b.dataset.g; updDialog(); };
  segV.onclick = e => { const b = e.target.closest('.ngt-gcard'); if (!b) return; dlg.variant = b.dataset.v; if (dlg.variant && !MODES.includes(dlg.mode)) dlg.mode = 'ai'; updDialog(); };
  // (the rules link sits inside the chosen card, so the layout does not move when it shows)
  rulesLink.onclick = e => { e.preventDefault(); e.stopPropagation(); openRules(dlg.variant ? gameOf(dlg.variant, dlg.heianB) : 'mini'); };
  rulesLink.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') rulesLink.onclick(e); };
  // the ルール button on every card (shared/ngtabs.js, always shown): 本将棋 → the shogi rules tutorial, a variant → its rules page
  segV.ngtRules = v => { if (v) openRules(gameOf(v, dlg.heianB)); else { try { lsTab = 'rules'; openLessons(); } catch (e) {} } };
  // 平安将棋: the board size (ルール tab)
  fHB = document.createElement('div'); fHB.className = 'field hidden'; fHB.id = 'fHeianB';
  fHB.innerHTML = `<label id="vrHBLbl"></label><div class="seg" id="segHeianB"><button type="button" data-b="8"></button><button type="button" data-b="98"></button><button type="button" data-b="9"></button></div>`;
  fH.after(fHB);
  fHB.querySelector('#segHeianB').onclick = e => { const b = e.target.closest('button'); if (!b) return; dlg.heianB = b.dataset.b; updDialog(); };
  // ランダム将棋: the seed (ルール tab)
  fSD = document.createElement('div'); fSD.className = 'field hidden'; fSD.id = 'fRSeed';
  fSD.innerHTML = `<label id="vrSdLbl" for="vrSeedIn"></label><input type="text" id="vrSeedIn" maxlength="32" autocomplete="off" inputmode="text" style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(0,0,0,.25);color:var(--text);font:inherit;font-size:15px">`;
  fHB.after(fSD);
}
function dlgOpen() {
  const c = cardOf(settings.variant);
  dlg.variant = START[gameOf(c, settings.heianB)] ? c : '';
  dlg.heianB = { 8: '8', 98: '98', 9: '9' }[settings.heianB] || '8';
  gTab = GRP(dlg.variant);
  { const inp = document.getElementById('vrSeedIn'); if (inp) inp.value = settings.rseed || ''; }
  if (pendingUrl) { const u = pendingUrl; pendingUrl = null; if (u === 'hon') dlg.variant = ''; else { dlg.variant = cardOf(u); if (HB[u]) dlg.heianB = HB[u]; } gTab = GRP(dlg.variant); }
}
function dlgUpdate() {
  if (!segV) return;
  const gv = gameOf(dlg.variant, dlg.heianB), v = MODES.includes(dlg.mode) && START[gv] ? gv : '';
  document.getElementById('vrLbl').textContent = tx('label');
  fVar.classList.toggle('hidden', !MODES.includes(dlg.mode));   // (variants: vs AI / two players / AI vs AI only)
  segV.querySelectorAll('.ngt-gcard').forEach(b => {
    const k = vKey(b.dataset.v), nm = b.querySelector('b'), p = b.querySelector('p');
    if (nm.textContent !== tx(k)) nm.textContent = tx(k); if (p.textContent !== tx(k + 'D')) p.textContent = tx(k + 'D');
    b.classList.toggle('sel', b.dataset.v === (START[gv] ? dlg.variant : ''));
  });
    segV.dataset.g = gTab; segV.dataset.n = segV.querySelectorAll(`.ngt-gcard[data-g="${gTab}"]`).length;
  fVar.querySelectorAll('#vrGTabs [data-g]').forEach(b => { const k = ['gStd', 'gMicro', 'gIshu'][b.dataset.g], tt = k === 'gStd' ? (GSTD[lang()] || GSTD.en) : tx(k); if (b.textContent !== tt) b.textContent = tt; b.classList.toggle('sel', +b.dataset.g === gTab); b.classList.toggle('has', segV.querySelector(`.ngt-gcard.sel[data-g="${b.dataset.g}"]`) !== null); });
  const gh = segV.querySelector('#vrGMicro'); if (gh.textContent !== tx('gMicro')) gh.textContent = tx('gMicro');
  const gi = segV.querySelector('#vrGIshu'); if (gi && gi.textContent !== tx('gIshu')) gi.textContent = tx('gIshu');
  if (fHB) {
    fHB.classList.toggle('hidden', !(v && dlg.variant === 'heian'));
    fHB.querySelector('#vrHBLbl').textContent = tx('heianB');
    fHB.querySelectorAll('button').forEach(b => { b.textContent = tx('heianB' + b.dataset.b); b.classList.toggle('sel', b.dataset.b === dlg.heianB); });
  }
  if (fSD) {
    fSD.classList.toggle('hidden', !(v && dlg.variant === 'random'));
    fSD.querySelector('#vrSdLbl').textContent = tx('seed');
    const inp = fSD.querySelector('#vrSeedIn'); if (inp.placeholder !== tx('seedPh')) inp.placeholder = tx('seedPh');
  }
  // (the old link inside the chosen card is replaced by the shared ルール button on every card: segV.ngtRules below)
  rulesLink.textContent = tx('rules'); rulesLink.hidden = true;
  const sh = document.getElementById('segHandi'), note = document.getElementById('handiNote');
  sh.classList.toggle('vr-lock', !!v);
  if (v) { sh.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === '0')); note.textContent = tx('noteS'); note.title = tx('note'); note.classList.remove('hidden'); }
  else { note.textContent = t('ng.handiNote'); note.title = ''; }
  document.querySelectorAll('#segMode button').forEach(b => b.classList.toggle('vr-off', !!v && !MODES.includes(b.dataset.v)));
  if (v && eng(v)) {   // (ランダム将棋 keeps the page's AI levels and their names)
    document.querySelectorAll('#csWrap1, #csWrap2').forEach(w => w.classList.add('hidden'));
    const lv = +document.getElementById('rngLevel').value, lv2 = +document.getElementById('rngLevel2').value;
    document.getElementById('levelName').innerHTML = `${lvName(lv)}<small>${lvDesc(lv, v)}</small>`;
    document.getElementById('levelName2').innerHTML = `${lvName(lv2)}<small>${lvDesc(lv2, v)}</small>`;
    document.getElementById('lvNote').classList.add('hidden');
  } else if (v) document.querySelectorAll('#csWrap1, #csWrap2').forEach(w => w.classList.add('hidden'));
}
// the record's variant when the dialog starts a game
function dlgRead() {
  { const inp = document.getElementById('vrSeedIn'); if (inp) settings.rseed = inp.value.trim(); }
  if (dlg.heianB) settings.heianB = dlg.heianB;
  settings.variant = MODES.includes(dlg.mode) && START[gameOf(dlg.variant, dlg.heianB)] ? dlg.variant : (MODES.includes(dlg.mode) ? '' : settings.variant || '');
}

// ---------------------------------------------------------------- rules dialog
const RTABS = ['heian', 'nigyoku', 'random', 'hasami', 'mini', 'judkins', 'goro', 'micro'];
const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'vrOverlay';
ov.innerHTML = `<div class="modal"><div class="seg vr-tabs" id="vrTabs">${RTABS.map(v => `<button data-v="${v}"></button>`).join('')}</div><h2 id="vrTitle"></h2><div class="vr-body"><div id="vrDia"></div><div><ol id="vrList"></ol><div class="vr-h" id="vrHist"></div></div></div><div class="modal-actions"><button class="mbtn" id="vrToHon"></button><button class="mbtn go" id="vrClose"></button></div></div>`;
document.body.appendChild(ov);
let rulesV = 'mini', rulesHB = '8';
function diagram(v) {
  const gv = v === 'heian' ? 'heian' + rulesHB : v, p = pos(gv) || new E.Position();
  p.setSfen(startOf(gv));
  const d = dims(gv), W = d[0], H = d[1], ph = innerWidth <= 560;
  const cw = Math.round(Math.min(ph ? 130 : 270, ph ? 150 : 300) / Math.max(W, H * 1.1)), f0 = flip; let h = '';
  flip = false;
  try {
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const s = r * 9 + 9 - W + c, code = p.board[s]; h += `<div class="${c === W - 1 ? 'r' : ''} ${r === H - 1 ? 'b' : ''}">${code ? pieceEl(code).outerHTML : ''}</div>`; }
  } finally { flip = f0; }
  return `<div class="vr-dia" style="--n:${W};--cw:${cw}px;--ch:${Math.round(cw * 1.1)}px">${h}</div>`;
}
function paintRules() {
  const v = rulesV;
  ov.querySelectorAll('#vrTabs button').forEach(b => { b.textContent = tx(b.dataset.v); b.classList.toggle('sel', b.dataset.v === v); });
  ov.querySelector('#vrTitle').textContent = tx(v + 'T') + (v === 'heian' ? ' · ' + tx('heianB' + rulesHB) : '');
  ov.querySelector('#vrDia').innerHTML = (v === 'heian' ? `<div class="seg vr-hb">${['8', '98', '9'].map(b => `<button type="button" data-hb="${b}" class="${b === rulesHB ? 'sel' : ''}">${tx('heianB' + b)}</button>`).join('')}</div>` : '') + diagram(v);
  const list = t('vr.' + v + 'R');
  ov.querySelector('#vrList').innerHTML = (Array.isArray(list) ? list : []).map(x => `<li>${String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</li>`).join('');
  ov.querySelector('#vrHist').textContent = tx(v === 'hasami' ? 'hasamiW' : v + 'H');
  ov.querySelector('#vrToHon').textContent = tx('toHon');
  ov.querySelector('#vrClose').textContent = t('close');
}
function openRules(v) {
  if (HB[v]) rulesHB = HB[v]; else if (v === 'heian') rulesHB = { 8: '8', 98: '98', 9: '9' }[settings.heianB] || '8';
  v = cardOf(v); rulesV = RTABS.includes(v) ? v : 'mini'; paintRules(); ov.classList.add('show');
}
ov.querySelector('#vrDia').onclick = e => { const b = e.target.closest('[data-hb]'); if (b) { rulesHB = b.dataset.hb; paintRules(); } };
ov.querySelector('#vrTabs').onclick = e => { const b = e.target.closest('button'); if (b) { rulesV = b.dataset.v; paintRules(); } };
ov.querySelector('#vrClose').onclick = () => ov.classList.remove('show');
ov.querySelector('#vrToHon').onclick = () => { ov.classList.remove('show'); try { if (document.getElementById('newOverlay').classList.contains('show')) document.getElementById('newOverlay').classList.remove('show'); lsTab = 'rules'; openLessons(); } catch (e) {} };
ov.addEventListener('click', e => { if (e.target === ov) ov.classList.remove('show'); });
// the header's ルール button and a ルール button in the record card open these rules while a variant game is shown
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#btnRules'); if (!b || !game || !game.variant || lesson) return;
  e.preventDefault(); e.stopImmediatePropagation(); openRules(game.variant);
}, true);
{
  const btnPaste = document.getElementById('btnPaste');
  if (btnPaste) { const b = document.createElement('button'); b.id = 'btnVRules'; b.onclick = () => openRules(game && game.variant); btnPaste.parentElement.insertBefore(b, btnPaste); }
}
function relabel() { const b = document.getElementById('btnVRules'); if (b) b.textContent = tx('rules'); if (ov.classList.contains('show')) paintRules(); }
document.getElementById('langSel').addEventListener('change', () => setTimeout(relabel, 0));
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', relabel); else setTimeout(relabel, 0);

function showSeed(g) {
  let el = document.getElementById('vrSeedTag');
  const on = !!(g && g.variant === 'random' && g.seed);
  if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'vrSeedTag'; el.style.cssText = 'text-align:center;font-size:12px;color:var(--muted);letter-spacing:.04em;margin:2px 0 0;user-select:text;-webkit-user-select:text'; const ba = document.querySelector('.board-area'); if (!ba) return; ba.appendChild(el); }
  el.hidden = !on; if (!on) return;
  const t = tx('seedTag') + ' ' + g.seed; if (el.textContent !== t) el.textContent = t;
}
window.Variants = { label: () => tx('label'), gName: i => i ? tx(['', 'gMicro', 'gIshu'][i]) : (GSTD[lang()] || GSTD.en), dlgKey: () => { const v = gameOf(dlg.variant, dlg.heianB); return START[v] ? v : ''; }, seed: () => lastSeed, showSeed, START, MODES, WR, pos, startOf, eng, vName, dims, sfenVariant, newWorker, rvNote, rvFeat, forGame, geom, hasamiName, inZone: MiniShogi.inZone, zoneOf, checkEnd, levelOpts, lvName, worker, wk, kill, dlgOpen, dlgUpdate, dlgRead, openRules, relabel };
})();
