/* PETTATATAN! – Vine Climber (ぺったんたたん！; internal id 'tatan') — the sequel to PETTANTAN! for the BITBOX cabinet
   (YOKO 320×240, single screens). claude/bitbox-tatan-spec.md is the spec.
   Tsukimi climbs from the earth to the Moon the Mochi King hauled away: vines (two side by side climb fast), monkey
   bars, swinging ropes, lifts and elevators. Take every dango on the screen and the Moon Mochi comes down on its thread
   at the top: touch it to clear. Hanging fruit drops when touched and knocks out what it falls on (the chain doubles).
   The uchiwa fan of the first game is back as an item: B blows a gust that stuns; touch a stunned yokai to kick it.
   Stage 3 and stage 6 are boss stages (Kurobane, the Mochi King). Game state S is plain JSON (seeded RNG in S.seed). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.TatanPhys, STAGES = window.TatanStages, TUT = window.TatanTutorial || [], BONUS = window.TatanBonus, SPR = window.TatanSprites;
const T = Ph.T, K = Ph.K;
const SW = 320, SH = 240, OY = 16;   // playfield drawn 16px below the HUD
BB.defSprites(SPR);

/* ---------------- tile art per theme ---------------- */
const THEMES = {
  creek: { sky: ['I', '2'], plat: ['g', 'h', 'h', 'h', 'i', 'i', 'j', '1'], node: 'j', ground: ['h', 'i', 'e', 'e', 'f', 'e', 'f', 'f'], vine: ['g', 'h', 'C'], bar: ['g', 'h', 'i'], water: ['A', 'z', 'y'], log: true },
  falls: { sky: ['I', 'A'], plat: ['E', '8', '8', '9', '9', '9', '2', '1'], node: '2', ground: ['8', '9', '9', '2', '9', '2', '2', '1'], vine: ['g', 'h', 'C'], bar: ['G', 'c', 'd'], water: ['A', 'z', 'x'], log: true, rock: true },
  cedar: { sky: ['H', 'v'], plat: ['c', 'd', 'd', 'd', 'e', 'e', 'f', '1'], node: 'f', ground: ['i', 'j', 'e', 'f', 'e', 'f', 'f', '1'], vine: ['h', 'i', 'g'], bar: ['c', 'd', 'e'], water: ['A', 'z', 'y'] },
  tower: { sky: ['f', 'e'], plat: ['n', 'd', 'd', 'd', 'e', 'e', 'f', '1'], node: 'f', ground: ['9', '2', '2', '1', '2', '1', '1', '1'], vine: ['h', 'i', 'g'], bar: ['m', 'n', 'o'], water: ['A', 'z', 'y'], plank: true },
  cloud: { sky: ['0', 'I'], plat: ['7', 'D', 'D', 'E', 'E', '8', '9', '1'], node: '8', ground: ['D', 'E', 'E', '8', 'E', '8', '8', '9'], vine: ['B', 'C', 'B'], bar: ['m', 'n', 'F'], water: ['3', '4', '5'], cloudy: true },
  mortar: { sky: ['0', 'I'], plat: ['7', 'm', 'D', 'D', 'E', 'E', 'n', '1'], node: 'E', ground: ['E', '8', '8', '9', '8', '9', '9', '2'], vine: ['B', 'C', 'B'], bar: ['m', 'n', 'F'], water: ['3', '4', '5'], regolith: true },
  night: { sky: ['I', 'H'], plat: ['7', '6', 'w', 'w', '5', '4', '3', '2'], node: '6', ground: ['5', '4', '4', '3', '4', '3', '3', '2'], vine: ['B', 'C', 'B'], bar: ['m', 'n', 'F'], water: ['r', 'q', 'o'] },
};
const WIND_T = 30;
const WIND_L = [[-17, 0, 44, -1], [-11, 1, 50, 0], [-6, 0, 54, 0], [-1, 2, 46, 1], [-14, 3, 36, 0]];
const CURL = [[1, 0], [2, -1], [2, -2], [1, -3], [0, -3], [-1, -2], [-1, -1], [0, -1]];
const EXTRA = ['wisp', 'tanuki', 'crow', 'wisp', 'spider'];   // the extra yokai each later round adds
const KASA_REST = 30;
const WOB_T = 48;
const FRUITS = ['kaki', 'momo'], FRUIT_PTS = [400, 800, 1600, 3200, 6400];
const ITEMS = ['kaki', 'momo', 'taiyaki', 'sakura', 'carrot'], ITEM_PTS = [500, 800, 1000, 2000, 5000];
const POW_T = 720;   // the fan lasts 12 s
const BONUS_DANGO = 100, BONUS_PERFECT = 10000;
// the story (the sequel to the first game's contract): Tsukimi tore up the Mochi King's contract; in his rage he took
// hold of the Moon and hauled it up past the sky. "If you want to go home, climb — and bring the interest."
const OPENING = [
  { sc: 'rage', l: ['TSUKIMI TORE UP THE CONTRACT.', 'IN HIS RAGE THE MOCHI KING GRABBED', 'THE MOON AND HAULED IT AWAY!'] },
  { sc: 'king', l: ['MOCHI KING: WANT TO GO HOME, BUNNY?', 'THEN CLIMB! AND BRING THE INTEREST -', 'EVERY LAST DANGO ON THE WAY!'] },
  { sc: 'vine', l: ['A MOON VINE GREW UP TO THE SKY.', 'PETTAN, TATAN... THERE IS NO', 'OTHER WAY. TSUKIMI STARTS TO CLIMB.'] },
  { sc: 'kuro', l: ['KUROBANE THE BAILIFF IS BACK.', 'AND THIS TIME HE MEANS TO', 'STOP HER FOR GOOD.'] },
];
const ENDING = [
  { sc: 'pound', l: ['THE GREAT KINE CAME DOWN.', 'PETTAN! TATAN!', 'THE KING WAS POUNDED INTO MOCHI.'] },
  { sc: 'home', l: ['THE MOON CAME HOME TO THE SKY,', 'AND IT RAINED DANGO ON THE VILLAGE.', '...BUT MOCHI CAN ALWAYS BE KNEADED AGAIN.'] },
];
const QUOTES = ['CLIMB, LITTLE RABBIT. IF YOU CAN.', 'MIND THE ROPES. THEY SWING BACK.', 'KUROBANE! STOP HER!', 'MY TOWER TICKS FOR NO RABBIT.', 'THE SKY IS A LONG WAY DOWN.', 'COME. I WILL POUND YOU MYSELF.'];
// Japanese (drawn with the DotGothic16 glyphs in jpfont.js). After changing text between the JA markers, run:
//   python3 tools/bitbox-jpfont.py <@fontsource/dotgothic16 files> tatan
/* JA */
const JA = {
  rage: ['ツキミは契約書をやぶりすてた。', '怒った餅大王は月をつかみ、', '空のかなたへ持ちさってしまった！'],
  king: ['餅大王：帰りたくば登ってこい、', '子うさぎ。利息の団子も', 'ひとつ残らずそえてな！'],
  vine: ['月までとどく「月見のつた」。', 'ぺったん、たたん…ほかに道はない。', 'ツキミは登りはじめた。'],
  kuro: ['見張りはふたたびクロバネ。', 'こんどは本気で', '行く手をふさぐつもりだ。'],
  pound: ['大きな杵がふりおろされた。', 'ぺったん！たたん！', '大王はまんまるの餅になった。'],
  home: ['月は空のもとの場所へもどり、', '月見の里に団子の雨がふった。', '…でも餅は、何度でもつき直せる。'],
  quotes: ['登ってこい、子うさぎ。登れるものならな。', 'つなに気をつけろ。もどってくるぞ。', 'クロバネ！あやつを止めよ！', 'わがからくり櫓は待ってはくれぬ。', '空の上から落ちれば、長いぞ。', '来い。わし自ら、ついてくれよう。'],
  title: 'ぺったんたたん！',
  tut: [['← → で歩いて、団子を取ろう'], ['{J} でジャンプ。長押しで高く跳べる', '水に落ちないように！'], ['つたの前で ↑ を押すと登れる', '1本のつたは、ゆっくり登る'], ['つたが2本ならんでいたら ← → で', '両手でつかむ。すいすい登れる！'], ['つたから ← → を押しながら {J} で', '次のつたへ飛びうつる'],
    ['うんていに飛びついてぶら下がる', '← → で進んで、↓ で手をはなす'], ['ブランコのつなに飛びつこう', '{J} で手をはなすと、いきおいで飛ぶ'], ['つるされた果物にさわると落ちる', '下のたぬきに落としてやっつけよう'], ['団子を全部取ると、月の餅が', 'おりてくる。取ればクリア！']],
  keys: 'ＺＸＡＢ',
  cast: ['ツキミ', 'クロバネ', 'ゆらりん', 'ぽんたん', 'ぶらりん', 'あおべえ'],
  digits: '０１２３４５６７８９', round: '周目：利息がふくらんだぞ。', sig: '― 餅大王',
};
/* /JA */

/* ---------------- backdrops ---------------- */
const disc = (g, cx, cy, r, c) => { g.fillStyle = BB.PAL[c]; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
function rngLocal(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function drawBackdrop(g, L, theme, stageNo, gf) {
  const prev = D.use(g); const th = THEMES[theme];
  const W = 320, H = 224;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y / H, bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]][y & 3][x & 3] / 16;
    g.fillStyle = BB.PAL[k * 0.9 > bayer ? th.sky[1] : th.sky[0]]; g.fillRect(x, y, 1, 1);
  }
  const R = rngLocal(stageNo * 977 + 13);
  if (theme !== 'tower') for (let i = 0; i < 70; i++) { const x = R() * W | 0, y = R() * 150 | 0; D.px(x, y, R() < 0.2 ? '7' : R() < 0.5 ? '5' : '3'); }
  if (theme === 'creek') {
    // a low moon behind a bamboo thicket, far hills, the creek's far bank
    disc(g, 70, 46, 24, '6'); disc(g, 70, 46, 22, 'D'); disc(g, 63, 40, 5, 'E'); disc(g, 78, 52, 4, 'E');
    for (let x = 0; x < W; x++) { const h = 30 + Math.sin(x / 37) * 10 + Math.sin(x / 13 + 2) * 4; D.rect(x, 168 - h, 1, h + 40, '2'); }
    // the bamboo stays dark and far (the climbable vines in front must read at a glance)
    for (let i = 0; i < 12; i++) {
      const far = i % 2, x = (i * 27 + (far ? 13 : 0)) % W, w = far ? 3 : 5, c = far ? '2' : 'k';
      D.rect(x, 0, w, 200, c); for (let y = (i * 17) % 34; y < 200; y += 34) D.rect(x - 1, y, w + 2, 1, far ? '3' : 'j');
      if (!far) for (let y = 24 + i * 11 % 40; y < 190; y += 52) { D.rect(x + w, y, 6, 1, c); D.rect(x + w + 4, y - 1, 5, 1, c); }
    }
    for (let x = 0; x < W; x += 2) D.rect(x, 192 + ((x * 7) % 5 === 0 ? 1 : 0), 2, 8, '1');   // reeds on the far bank
  } else if (theme === 'falls') {
    // a great waterfall in the middle, cliffs either side, the moon over the lip
    disc(g, 252, 30, 16, '6'); disc(g, 252, 30, 14, 'D');
    for (let x = 0; x < W; x++) { const c = x < 92 || x > 228 ? '2' : null; if (c) { const top = 20 + Math.abs(Math.sin(x / 23)) * 30 + (x % 7); D.rect(x, top, 1, H - top, c); if (x % 5 === 0) D.rect(x, top + 6, 1, H, '3'); } }
    for (let x = 96; x < 226; x++) { const k = (x * 13) % 7; D.rect(x, 10, 1, 190, k < 2 ? '5' : k < 5 ? '4' : '6'); }
    D.rect(90, 6, 140, 6, '1'); D.rect(90, 4, 140, 2, '9');
    for (let i = 0; i < 40; i++) { const x = 96 + R() * 130 | 0, y = 186 + R() * 14 | 0; D.rect(x, y, 3, 2, '7'); }
  } else if (theme === 'cedar') {
    // dusk among giant cedars, a tengu shrine roof far above
    disc(g, 160, 196, 70, 'v'); disc(g, 160, 196, 54, 'u');
    for (let i = 0; i < 7; i++) { const x = 8 + i * 48 + (i % 2) * 10, w = 14 + (i % 3) * 4; D.rect(x, 0, w, H, '1'); D.rect(x + 2, 0, 2, H, 'f'); for (let y = 10 + i * 9; y < H; y += 26) { D.rect(x - 10, y, w + 20, 3, 'k'); D.rect(x - 16, y + 3, w + 32, 3, 'j'); } }
    for (let k = 0; k < 4; k++) D.rect(120 - k * 4, 6 + k, 80 + k * 8, 1, '1');
  } else if (theme === 'tower') {
    // inside the Mochi King's clockwork tower: lattice, a great gear, lanterns
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { D.rect(x, y, 16, 1, 'e'); D.rect(x, y, 1, 16, 'e'); D.px(x + 8, y + 8, 'd'); }
    for (const [cx, cy, r] of [[250, 70, 40], [70, 150, 30]]) { disc(g, cx, cy, r, 'e'); disc(g, cx, cy, r - 6, 'f'); for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; D.rect(cx + Math.cos(t) * (r + 2) - 3, cy + Math.sin(t) * (r + 2) - 3, 6, 6, 'e'); } disc(g, cx, cy, 6, 'd'); }
    for (let x = 0; x < W; x += 64) D.rect(x, 0, 6, H, '1');
    for (const [x, y] of [[40, 24], [160, 30], [280, 22]]) { D.rect(x + 3, 0, 1, y, '1'); disc(g, x + 4, y + 8, 7, 'n'); disc(g, x + 4, y + 8, 5, 'm'); D.rect(x, y + 1, 9, 2, '1'); D.rect(x, y + 14, 9, 2, '1'); }
  } else if (theme === 'cloud') {
    // above the clouds: the stars close, the Moon huge and near, a sea of cloud far below
    for (let i = 0; i < 90; i++) D.px(R() * W | 0, R() * 170 | 0, R() < 0.3 ? '7' : R() < 0.6 ? '6' : '4');
    disc(g, 230, 60, 46, '6'); disc(g, 230, 60, 43, 'D'); for (const [x, y, r] of [[214, 46, 9], [246, 74, 6], [240, 40, 4], [220, 76, 5]]) disc(g, x, y, r, 'E');
    for (let x = 0; x < W; x++) { const h = 26 + Math.sin(x / 19) * 6 + Math.sin(x / 7 + 1) * 3; D.rect(x, H - h, 1, h, '5'); D.px(x, H - h, '6'); }
    for (let x = 0; x < W; x++) { const h = 14 + Math.sin(x / 13 + 2) * 4; D.rect(x, H - h, 1, h, '6'); }
  } else if (theme === 'mortar') {
    // the moon itself: the Earth far away, the King's hall with a giant mortar
    for (let i = 0; i < 90; i++) D.px(R() * W | 0, R() * 150 | 0, R() < 0.3 ? '7' : '4');
    const ex = 50, ey = 36, er = 18; disc(g, ex, ey, er + 2, 'A'); disc(g, ex, ey, er, 'z'); disc(g, ex - 6, ey - 4, 6, 'i'); disc(g, ex + 5, ey + 5, 5, 'i');
    for (let y = -er; y <= er; y++) for (let x = -er; x <= er; x++) if (x * x + y * y <= er * er && (x - 12) * (x - 12) + y * y < 15 * 15) D.px(ex + x, ey + y, '0');
    for (let x = 60; x < 260; x += 22) { D.rect(x, 40, 6, 160, 'r'); D.rect(x + 1, 40, 2, 160, 'q'); }
    for (let k = 0; k < 5; k++) D.rect(50 - k * 3, 34 + k, 220 + k * 6, 1, k ? 'H' : 'F');
    for (let x = 0; x < W; x++) { const h = 14 + Math.sin(x / 29) * 4; D.rect(x, H - h, 1, h, '9'); D.px(x, H - h, '8'); }
  } else if (theme === 'night') {
    disc(g, 160, 100, 80, '2'); disc(g, 160, 100, 76, 'H'); disc(g, 160, 100, 72, '3');
  }
  // the scenery's tiles, vines and bars go on their own canvas (drawAmbient moves between the sky and them)
  D.use(gf); gf.clearRect(0, 0, W, H);
  for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) {
    const v = L.g[r * Ph.W + c], x = c * 8, y = r * 8;
    if (v === T.SOLID) drawTile(gf, x, y, (r > 0 && L.g[(r - 1) * Ph.W + c] === T.SOLID) ? th.ground : th.plat, th, c, r);
    else if (v === T.PLAT) drawTile(gf, x, y, th.plat, th, c, -1);
  }
  for (const v of L.vines) {
    // a vine with no floor at its top hangs from a branch stub
    if (!Ph.isTop(Ph.tile(L, Math.floor(v.x / 8), v.top / 8), L)) { const F = (c, x, y, w, h) => { gf.fillStyle = BB.PAL[c]; gf.fillRect(x, y, w, h); }; F('1', v.x - 9, v.top - 4, 19, 5); F('e', v.x - 8, v.top - 3, 17, 3); F('c', v.x - 8, v.top - 3, 17, 1); F('d', v.x - 6, v.top - 1, 3, 1); F('1', v.x + 9, v.top - 6, 3, 3); F(th.vine[2], v.x + 10, v.top - 5, 2, 1); }
    drawVine(gf, v, th);
  }
  for (const b of L.bars) drawBar(gf, b, th);
  for (const s of L.swings) { D.rect(s.ax - 5, s.ay, 11, 3, '1'); D.rect(s.ax - 4, s.ay, 9, 2, th.bar[1]); }
  for (const e of L.elevs) { D.rect(e.x - 2, e.yt - 6, 2, e.yb - e.yt + 12, '1'); D.rect(e.x + e.w, e.yt - 6, 2, e.yb - e.yt + 12, '1'); for (let y = e.yt - 6; y < e.yb + 6; y += 6) { D.px(e.x - 2, y, '9'); D.px(e.x + e.w + 1, y, '9'); } }
  for (const s of L.springs) D.rect(s.x + 1, s.y - 1, 14, 1, '1');
  D.use(prev);
}
function drawTile(g, x, y, rows, th, c, r) {
  for (let i = 0; i < 8; i++) { g.fillStyle = BB.PAL[rows[i]]; g.fillRect(x, y + i, 8, 1); }
  const P = (k, px, py, w, h) => { g.fillStyle = BB.PAL[k]; g.fillRect(x + px, y + py, w || 1, h || 1); };
  if (rows === th.plat) {
    if (th.cloudy) { if ((c & 1) === 0) { P('7', 2, 1, 3, 1); P('8', 1, 5, 4, 1); } return; }
    if (th.regolith) { if ((c & 1) === 0) { P('8', 2, 3, 2, 1); P('8', 4, 4, 2, 1); P('7', 1, 2); } else P('E', 7, 2, 1, 4); return; }
    if (th.plank) { P('1', 7, 1, 1, 6); P('m', 1, 2); P('f', 3, 5); return; }
    if (th.rock) { P('7', (c * 3) & 7, 1, 2, 1); P('2', (c * 5 + 2) & 7, 4, 2, 1); return; }
    if ((c & 1) === 0) { g.fillStyle = BB.PAL[th.node]; g.fillRect(x + 7, y + 1, 1, 6); }
    return;
  }
  if (th.regolith) { if ((c * 7 + r * 3) % 5 === 0) { P('9', 2, 2, 3, 2); P('2', 3, 3, 2, 1); } return; }
  if (th.rock || th.log) { const off = (r & 1) * 4; P('1', (off + 3) & 7, 1, 1, 5); P(th.ground[0], (off + 4) & 7, 1, 2, 1); }
}
// a vine: a twisting stem with a leaf every few pixels, alternating sides; the end curls
function drawVine(g, v, th) {
  const [c0, c1, c2] = th.vine, F = (c, x, y, w, h) => { g.fillStyle = BB.PAL[c]; g.fillRect(x, y, w, h); };
  for (let y = v.top; y < v.bot; y++) {
    const w = Math.round(Math.sin((y + v.x) / 9) * 0.8);
    F('1', v.x - 2 + w, y, 5, 1); F(c1, v.x - 1 + w, y, 3, 1); F(c0, v.x - 1 + w, y, 1, 1);
    if (((y + v.x) % 7) === 0) F('i', v.x + 1 + w, y, 1, 1);
  }
  // leaves: a pair every 12px, alternating sides, each with a dark edge and a light vein
  for (let y = v.top + 6, k = 0; y < v.bot - 2; y += 12, k++) {
    const w = Math.round(Math.sin((y + v.x) / 9) * 0.8), s = k % 2 ? 1 : -1, lx = s > 0 ? v.x + 2 + w : v.x - 6 + w;
    F('1', lx, y - 1, 5, 4); F(c2, lx + (s > 0 ? 0 : 1), y, 4, 2); F(c0, lx + (s > 0 ? 1 : 1), y, 2, 1);
  }
  F('1', v.x - 2, v.bot, 4, 3); F(c1, v.x - 1, v.bot, 2, 2); F(c1, v.x + 1, v.bot + 2, 2, 1); F(c2, v.x + 2, v.bot + 1, 1, 1);
}
function drawBar(g, b, th) {
  const [c0, c1, c2] = th.bar;
  g.fillStyle = BB.PAL['1']; g.fillRect(b.x0, b.y - 2, b.x1 - b.x0, 4);
  g.fillStyle = BB.PAL[c1]; g.fillRect(b.x0, b.y - 1, b.x1 - b.x0, 2);
  g.fillStyle = BB.PAL[c0]; g.fillRect(b.x0, b.y - 1, b.x1 - b.x0, 1);
  for (let x = b.x0 + 3; x < b.x1; x += 8) { g.fillStyle = BB.PAL[c2]; g.fillRect(x, b.y - 1, 1, 2); }
  for (const x of [b.x0, b.x1 - 3]) { g.fillStyle = BB.PAL['1']; g.fillRect(x, b.y - 5, 3, 7); g.fillStyle = BB.PAL[c2]; g.fillRect(x + 1, b.y - 4, 1, 5); }
}
// the backdrop's life, drawn every frame between the baked sky and the baked tiles (small, slow, close to the sky's colours)
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
function drawAmbient(g, theme, f) {
  const A = a => { g.globalAlpha = a; }, wrap = (v, m) => ((v % m) + m) % m;
  const twinkle = (n, ymax, sd) => {
    for (let i = 0; i < n; i++) {
      const per = 200 + (hsh(i, sd) * 260 | 0), ph = wrap(f + (hsh(i, sd + 1) * per | 0), per); if (ph > 30) continue;
      const x = hsh(i, sd + 2) * 320 | 0, y = hsh(i, sd + 3) * ymax | 0, peak = ph > 10 && ph < 20;
      A(peak ? 0.9 : 0.5); D.px(x, y, '7'); if (peak) { A(0.4); D.px(x - 1, y, '6'); D.px(x + 1, y, '6'); D.px(x, y - 1, '6'); D.px(x, y + 1, '6'); }
    }
  };
  const drift = (y, h, spd, c, a, sd, n) => {
    A(a);
    for (let i = 0; i < (n || 3); i++) { const w = 70 + (hsh(i, sd) * 80 | 0), x = Math.round(wrap(hsh(i, sd + 1) * 480 + f * spd, 320 + w) - w), yy = y + (hsh(i, sd + 2) * 18 | 0); D.rect(x + 5, yy, w - 10, h, c); D.rect(x, yy + 1, w, h - 2, c); }
  };
  const motes = (n, sd, cols, vy, sway, a, y0, y1) => {
    const span = y1 - y0;
    for (let i = 0; i < n; i++) {
      const sp = Math.abs(vy) * (0.7 + hsh(i, sd) * 0.6), t = wrap(f * sp + hsh(i, sd + 1) * span, span);
      const y = Math.round(vy > 0 ? y0 + t : y1 - t), x = Math.round(wrap(hsh(i, sd + 2) * 320 + Math.sin((f + i * 61) / (34 + i * 3)) * sway, 320));
      const fade = Math.min(1, t / 20, (span - t) / 20); A(a * fade); g.fillStyle = BB.PAL[cols[i % cols.length]]; g.fillRect(x, y, 1, 1);
      if (vy > 0 && ((f + i * 17) >> 4) & 1) g.fillRect(x + 1, y, 1, 1); else if (vy > 0) g.fillRect(x, y + 1, 1, 1);
    }
  };
  if (theme === 'creek') {
    twinkle(10, 120, 1); drift(150, 6, 0.06, '3', 0.18, 2);
    for (let i = 0; i < 6; i++) {   // fireflies over the water
      const x = Math.round(wrap(hsh(i, 4) * 320 + Math.sin(f / (90 + i * 13) + i) * 30 + f * 0.05, 320)), y = Math.round(150 + hsh(i, 5) * 40 + Math.sin(f / (47 + i * 7) + i * 2) * 12);
      const on = Math.max(0, Math.sin(f / (40 + i * 9) + i * 1.7)); if (on <= 0.05) continue;
      A(0.14 * on); disc(g, x, y, 2, 'l'); A(0.85 * on); D.px(x, y, 'l');
    }
    motes(6, 6, ['i', 'h'], 0.22, 10, 0.7, -4, 200);
  } else if (theme === 'falls') {
    A(0.5); for (let i = 0; i < 22; i++) { const x = 96 + (hsh(i, 30) * 128 | 0), y = wrap(f * (2.2 + hsh(i, 31)) + hsh(i, 32) * 200, 200) + 10; D.rect(x, y, 1, 6, '7'); }
    A(0.25); for (let i = 0; i < 10; i++) { const x = 90 + (hsh(i, 33) * 140 | 0) + Math.sin(f / 20 + i) * 3, y = 184 + Math.sin(f / 13 + i * 2) * 4; disc(g, Math.round(x), Math.round(y), 4, '6'); }
    twinkle(8, 60, 7);
  } else if (theme === 'cedar') {
    drift(40, 6, 0.05, 'u', 0.2, 13); drift(120, 7, 0.1, 'v', 0.2, 14);
    motes(10, 15, ['c', 'd', 'n'], 0.25, 14, 0.7, -4, 224);
  } else if (theme === 'tower') {
    motes(12, 12, ['E', 'D'], -0.08, 18, 0.35, 10, 220);
    for (const [x, y] of [[40, 24], [160, 30], [280, 22]]) { A(0.07 * (0.8 + 0.2 * Math.sin(f / 7 + x))); disc(g, x + 4, y + 8, 14, 'm'); }
  } else if (theme === 'cloud') {
    twinkle(18, 170, 17); drift(176, 5, 0.08, '6', 0.25, 20); drift(196, 6, 0.16, '7', 0.2, 21);
  } else if (theme === 'mortar') {
    twinkle(14, 150, 17);
    const sp = wrap(f, 720); if (sp < 26) { const n = (f / 720 | 0), x0 = 120 + (hsh(n, 18) * 160 | 0), y0 = 10 + (hsh(n, 19) * 40 | 0); for (let j = 0; j < 8; j++) { A(0.7 * (1 - j / 8)); D.px(Math.round(x0 - sp * 3 + j * 2), Math.round(y0 + sp * 1.5 - j), j ? '6' : '7'); } }
  } else if (theme === 'night') {
    twinkle(14, 200, 21); drift(70, 4, 0.06, 'H', 0.4, 22);
  }
  A(1);
}

/* ---------------- the game ---------------- */
const RECKEY = 'tatan';
const G = {
  id: 'tatan', name: 'PETTATATAN!', screen: 'yoko', w: SW, h: SH, color: '#ffd23f',
  music: window.TatanMusic,
  get cab() { return window.TATAN_CAB || null; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'jump', b: 'fan' },
  // keyboard: X jumps, Z fans (こあ2 2026-12-14「Xでジャンプ、Zで攻撃の方がいいかも」); Space still jumps, Shift / C still fan
  keys: { KeyX: 'a', KeyZ: 'b' },
  howKeys(touch) {
    return touch ? [['✚', 'tkMove'], ['A', 'tkJump'], ['B', 'kFan'], ['← →', 'tkTwo']]
      : [['← → ↑ ↓ / WASD', 'tkMove'], ['X / Space', 'tkJump'], ['Z / Shift', 'kFan'], ['← →', 'tkTwo']];
  },
  i18n: window.TatanI18n || {},
  tutNote: 'ttNote',
  S: null, L: null, bg: null, fg: null, bgStage: -1,
  bake(theme, n) { for (const k of ['bg', 'fg']) { this[k] = this[k] || document.createElement('canvas'); this[k].width = 320; this[k].height = 224; } drawBackdrop(this.bg.getContext('2d'), this.L, theme, n, this.fg.getContext('2d')); },
  boot() { this.S = this.attractState(); },
  def() { const S = this.S; return S.bon ? BONUS : S.tut ? TUT[S.tut.i] : STAGES[S.stage]; },
  attractState() { return { mode: 'title', t: 0, page: 0 }; },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'TSK', s: 40000 }, { n: 'KRB', s: 32000 }, { n: 'VIN', s: 25000 }, { n: 'DNG', s: 20000 }, { n: 'USA', s: 15000 }, { n: 'TAT', s: 10000 }, { n: 'PET', s: 8000 }, { n: 'NYA', s: 5000 }, { n: 'BIT', s: 3000 }, { n: 'BOX', s: 1000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the bonus stage; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9,
    jump(i, o) { const S = this.S; S.bon = null; S.tut = null; S.got = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [
      { l: 'BONUS STAGE', run(o) { this.newGame(o.mode); const S = this.S; if (o.round) S.round = o.round; S.stage = STAGES.length - 1; this.loadStage(true); this.startBonus(); } },
      { l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('story'); } },
    ],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const S = { mode: 'intro', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 20000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'arcade' ? 0 : gm === 'easy' ? 2 : this.contStock(), conts: 0 }; BB.dipRun(S, this.id);   // the operator's DIP settings (core.js)
    this.S = S; this.loadStage(true);
    S.mode = 'opening'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('story');
  },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(def);
    if (fresh) { S.got = this.L.dango.map(() => 0); S.bonus = (def.bonus || 5000) + (S.round - 1) * 1000; S.itemsShown = 0; S.moon = null; S.hurry = 0; S.fanGot = this.L.fans.map(() => 0); S.frame = 0; S.boss = null; }
    this.L.dango.forEach((d, i) => { d.got = !!S.got[i]; });
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame || 0;
    this.resetActors();
    const bk = S.bon ? 'B' : S.tut ? 'T' + S.tut.i : S.stage;
    if (this.bgStage !== bk) { this.bake(def.theme, S.tut ? 20 + S.tut.i : S.stage + 1); this.bgStage = bk; }
    if (S.tut) { S.mode = 'ready'; S.t = 40; S.tut.ok = 0; S.tut.hop = 0; S.tut.kick = 0; S.tut.fruit = 0; if (this.onTut) this.onTut(); return; }
    Chip.stop(); Chip.play('start');
  },
  resetActors() {
    const S = this.S, L = this.L;
    S.P = Ph.newPlayer(L); S.P.inv = 100;
    // EASY: every other small yokai of each kind stays home
    const seen = {}, spawns = S.gm === 'easy' ? L.spawns.filter(s => s.type === 'oni' || (seen[s.type] = (seen[s.type] || 0) + 1) % 2 === 1) : L.spawns;
    S.en = spawns.map((s, i) => this.mkEnemy(s, i));
    // later rounds bring more of them; ARCADE adds the hopping kasa-obake
    const extra = S.tut ? [] : EXTRA.slice(0, Math.max(0, S.round - 1));
    extra.forEach((type, k) => { const sp = this.extraSpawn(type, k); if (sp) S.en.push(this.mkEnemy(sp, S.en.length, 300 + k * 240)); });
    if (S.gm === 'arcade' && !S.tut && !this.def().boss) for (let k = 0; k < (S.round >= 3 ? 2 : 1); k++) { const sp = this.extraSpawn('kasa', k); if (sp) S.en.push(this.mkEnemy(sp, S.en.length, 360 + k * 600)); }
    S.fr = L.fruit.map(f => ({ x: f.x, y: f.y, y0: f.y, kind: f.kind, st: 'hang', t: 0, vy: 0 }));
    S.dar = []; S.fx = []; S.pops = []; S.item = null; S.chain = 0; S.chainT = 0; S.kick = 0; S.kickT = 0; S.fch = 0; S.fchT = 0; S.pow = 0; S.gcd = 0; S.gust = null; S.winds = []; if (!S.fanGot) S.fanGot = L.fans.map(() => 0);
    S.onibi = null; S.dieT = 0; S.clearT = 0; S.frame = S.frame || 0;
    if (this.def().boss && this.bossReset) this.bossReset();
  },
  // where an extra yokai of a later round comes in: a vine for a wisp, a floor for the walkers, the sky for a crow
  extraSpawn(type, k) {
    const L = this.L, S = this.S;
    if (type === 'crow') return { type, x: 0, y: 60, dir: 1 };
    if (type === 'wisp' || type === 'spider') { const vs = L.vines.filter(v => v.bot - v.top > 60); if (!vs.length) return null; const v = vs[(k * 3 + S.stage) % vs.length]; return type === 'wisp' ? { type, x: v.x, y: v.top + 20, dir: 1, mode: 'patrol', vine: L.vines.indexOf(v) } : { type, x: v.x + 12, y: 4, dir: 1, y1: Math.min(170, v.bot), per: 220, ph: k * 0.37 }; }
    // walkers: the widest floor that is not the start's
    let best = null, bw = 0;
    for (let r = 2; r < Ph.H; r++) { let c = 0; while (c < Ph.W) { if (!Ph.isTop(Ph.tile(L, c, r), L)) { c++; continue; } let e = c; while (e + 1 < Ph.W && Ph.isTop(Ph.tile(L, e + 1, r), L) && !Ph.isTop(Ph.tile(L, e + 1, r - 1), L)) e++; const w = e - c + 1; const hasStart = Math.abs(r * 8 - L.start.y) < 2 && L.start.x >= c * 8 && L.start.x <= e * 8 + 8; if (w > bw && w >= 6 && !hasStart) { bw = w; best = { type, x: (c + e) * 4 + 4, y: r * 8, dir: k % 2 ? 1 : -1 }; } c = e + 1; } }
    return best;
  },
  mkEnemy(s, i, wait) {
    const L = this.L, e = { id: i, type: s.type, x: s.x, y: s.y, dir: s.dir || 1, st: 'walk', t: 0, vx: 0, vy: 0, home: { x: s.x, y: s.y }, mode: s.mode, pace: s.pace, wait: wait || 0 };
    if (s.type === 'wisp') { e.vi = s.vine != null ? s.vine : Ph.vineAt(L, s.x, s.y - 14, 12, -1); if (e.vi < 0) e.vi = 0; e.pair = s.pair ? Ph.partner(L, e.vi, 1, s.y - 14) : -1; e.st = 'vine'; e.hold = 0; }
    if (s.type === 'spider') { e.y0 = s.y; e.y1 = s.y1 || 150; e.per = s.per || 240; e.ph = s.ph || 0; e.st = 'hang'; }
    if (s.type === 'crow') { e.st = 'wait'; e.wait = wait || 240; }
    if (wait) { e.st0 = e.st; e.st = 'wait'; }
    return e;
  },
  spd() { return (this.S.gm === 'easy' ? 0.65 : Math.min(1.8, 0.85 + (this.S.round - 1) * 0.2)) * BB.rk(this.S, 0.08); },   // (× the DIP rank, core.js BB.rk)   // gentler than the first game (こあ 2026-12-12「難易度が上がりすぎ」)
  powT() { return this.S.gm === 'easy' ? POW_T * 1.5 : POW_T; },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife += S.nextLife === 20000 ? 30000 : 50000; Chip.sfx('oneup'); S.pops.push({ x: 160, y: 120, t: 80, n: '1UP!', c: 'm' }); }
  },
  water() { return this.def().water || 999; },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'bintro' || S.mode === 'bend') return this.stepBonusTitle();
    const L = this.L;
    S.frame++;
    Ph.setTime(L, S.frame);
    if (S.mode === 'intro') { if (S.t > 150) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.def().music, { tempo: S.hurry ? 1.15 : 1 }); if (S.t > 70) { S.mode = 'play'; S.t = 0; } this.stepFx(); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    // ---- play ----
    const P = S.P;
    const inp = { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a') };
    if (P.dizzy > 0) { P.dizzy--; inp.l = inp.r = inp.u = inp.jp = false; }
    const ox = P.x, st0 = P.st;
    const ev = Ph.step(P, inp, L);
    for (const e of ev) {
      if (e === 'jump') { Chip.sfx('jump'); if (st0 === 'ground') this.dust(P.x, P.y, 3); }
      else if (e === 'land') { Chip.sfx('land'); this.dust(P.x, P.y, 4); }
      else if (e === 'spring') Chip.sfx('spring');
      else if (e === 'grab' || e === 'reach') { Chip.sfx('grab'); this.leafs(P.x, P.y - 14, 3); }
      else if (e === 'drop') Chip.sfx('let');
      else if (e === 'mount') Chip.sfx('climb');
    }
    if (ev.includes('climb') && S.frame % 10 === 0) Chip.sfx('climb');
    if (ev.includes('slide') && S.frame % 6 === 0) { Chip.sfx('slide'); if (P.vine2 < 0 && P.st === 'vine') this.leafs(P.x, P.y - 10, 1); }
    if (ev.includes('hand') && S.frame % 12 === 0) Chip.sfx('climb');
    if (P.inv > 0) P.inv--;
    if (P.skid === 5 && P.st === 'ground') this.dust(P.x - P.face * 4, P.y, 3);
    // the fan
    L.fans.forEach((f, i) => {
      if (S.fanGot[i]) return;
      if (Ph.canTake(L, P, f.x, f.y, 9, 18)) { S.fanGot[i] = 1; S.pow = this.powT(); S.gcd = 0; Chip.sfx('oneup'); this.sparkle(f.x, f.y - 8, 10); S.pops.push({ x: f.x, y: f.y - 20, t: 60, n: 'FAN!', c: 'x' }); }
    });
    if (S.pow > 0) { S.pow--; if (S.pow < 120 && S.pow % 30 === 0) Chip.sfx('tick'); if (S.pow === 0) Chip.sfx('bonk'); }
    if (S.gcd > 0) S.gcd--;
    if (IN.p('b') && S.pow > 0 && !S.gust && !S.gcd && P.st !== 'swing') { S.gust = { x: P.x, y: P.y, dir: P.face, t: 0 }; S.gcd = 22; Chip.sfx('fan'); P.fanT = 16; this.blow(P); }
    if (P.fanT > 0) P.fanT--;
    if (S.gust) { S.gust.t++; if (S.gust.t > 16) S.gust = null; }
    // dango
    L.dango.forEach((d, i) => {
      if (d.got) return;
      if (Ph.canTake(L, P, d.x, d.y, 7, 14)) {
        d.got = true; S.got[i] = 1;
        S.chain = S.chainT > 0 ? Math.min(12, S.chain + 1) : 1; S.chainT = 70;
        Chip.sfx('dango' + Math.min(11, S.chain - 1));
        this.addScore(50 * Math.min(10, S.chain), d.x, d.y - 16, S.chain >= 5 ? 'm' : '7');
        this.sparkle(d.x, d.y - 7, 6);
      }
    });
    if (S.chainT > 0) S.chainT--;
    const left = L.dango.filter(d => !d.got).length, total = L.dango.length, taken = total - left;
    if (S.itemsShown < 2 && L.items.length && total && taken >= Math.floor(total * (S.itemsShown + 1) / 3)) { S.itemsShown++; const it = L.items[0]; S.item = { x: it.x, y: it.y, t: 600, kind: Math.min(4, S.stage % 5) }; Chip.sfx('door'); }
    if (S.item) {
      S.item.t--; if (S.item.t <= 0) S.item = null;
      else if (Ph.canTake(L, P, S.item.x, S.item.y, 12, 16)) { this.addScore(ITEM_PTS[S.item.kind], S.item.x, S.item.y - 20, 'm'); Chip.sfx('item'); this.sparkle(S.item.x, S.item.y - 8, 10); S.item = null; }
    }
    this.stepFruit();
    // the bonus stage: every dango before the time runs out (no Moon Mochi)
    if (S.bon) { S.bon.t--; if (left === 0) return this.endBonus('perfect'); if (S.bon.t <= 0) return this.endBonus('time'); }
    // the Moon Mochi comes down on its thread once every dango is taken
    if (L.goal && left === 0 && !S.moon && (!S.tut || this.def().goal === 'moon')) { S.moon = { x: L.goal.x, y: L.goal.y - 16, t: 0 }; Chip.sfx('door'); S.pops.push({ x: 160, y: 96, t: 90, n: 'THE MOON MOCHI!', c: 'm' }); }
    if (S.moon) {
      S.moon.t++;
      if (S.moon.t > 50 && P.x + 5 > S.moon.x && P.x - 5 < S.moon.x + 16 && P.y - 14 < S.moon.y + 16 && P.y > S.moon.y) { S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.sfx('moon'); this.addScore(1000, S.moon.x + 8, S.moon.y - 8, 'm'); return; }
    }
    if (S.frame % 140 === 0 && S.bonus > 0 && !S.tut && !this.def().boss) { S.bonus -= 100; if (S.bonus <= 0) { S.bonus = 0; S.hurry = 1; Chip.tempo(1.15); Chip.sfx('warn'); S.pops.push({ x: 160, y: 100, t: 120, n: 'HURRY!', c: 'p' }); S.onibi = { x: 160, y: -10, t: 0 }; } }
    this.stepEnemies(ox);
    if (this.def().boss && this.bossStep) this.bossStep();
    this.stepFx();
    if (S.mode !== 'play') return;
    if (!P.inv) {
      let dead = false;
      if (P.st === 'ground' && Ph.tile(L, Math.floor(P.x / 8), Math.floor((P.y - 1) / 8)) === T.SPIKE) dead = true;
      if (P.y > this.water() + 4) { dead = true; this.splash(P.x, this.water()); }
      if (P.y > 236) dead = true;
      if (dead) return this.die();
    }
    if (S.tut) this.stepTut(left);
  },
  /* ---- hanging fruit: touch it and it drops; what it falls on is knocked out (the chain doubles) ---- */
  stepFruit() {
    const S = this.S, L = this.L, P = S.P, regrow = this.def().regrow;
    if (S.fchT > 0) S.fchT--; else S.fch = 0;
    for (const f of S.fr) {
      f.t++;
      if (f.st === 'hang') {
        if (Math.abs(P.x - f.x) < 9 && P.y - K.BODY - 2 < f.y + 6 && P.y > f.y - 6 && f.kind === 2) { f.st = 'gone'; f.t = 0; Chip.sfx('pluck'); this.leafs(f.x, f.y - 4, 3); if (this.bossKnot) this.bossKnot(S.fr.indexOf(f)); continue; }   // a knot (final boss): its kine comes down
        if (Math.abs(P.x - f.x) < 9 && P.y - K.BODY - 2 < f.y + 6 && P.y > f.y - 6) { f.st = 'fall'; f.vy = 0; f.t = 0; Chip.sfx('pluck'); this.leafs(f.x, f.y - 6, 4); }
        continue;
      }
      if (f.st === 'fall') {
        f.vy = Math.min(5, f.vy + 0.22); const y0 = f.y; f.y += f.vy;
        for (const e of S.en) {
          if (e.st === 'kicked' || e.st === 'wait' || e.st === 'spawn') continue;
          const top = e.type === 'oni' ? 32 : 14;
          if (Math.abs(e.x - f.x) < 10 && f.y > e.y - top && y0 - 8 < e.y) {
            if (e.type === 'oni') { if (e.st !== 'stun') { this.stun(e, 200); this.fruitScore(f); } continue; }
            this.fruitScore(f); this.kickOff(e, true);
          }
        }
        if (this.bossFruit) this.bossFruit(f, y0);
        if (f.st !== 'fall') continue;
        // it stops on a floor (or in the water)
        for (let r = Math.floor(y0 / 8) + 1; r * 8 <= f.y; r++) if (Ph.support(L, f.x, r * 8)) { f.y = r * 8; f.st = 'gone'; f.t = 0; Chip.sfx('splat'); this.splat(f.x, f.y, f.kind); break; }
        if (f.st === 'fall' && f.y > this.water()) { f.st = 'gone'; f.t = 0; this.splash(f.x, this.water()); }
        if (f.st === 'fall' && f.y > 230) { f.st = 'gone'; f.t = 0; }
        continue;
      }
      if (f.st === 'gone' && regrow && f.t > regrow) { f.st = 'grow'; f.t = 0; f.y = f.y0; }
      if (f.st === 'grow' && f.t > 40) { f.st = 'hang'; f.t = 0; }
    }
  },
  fruitScore(f) {
    const S = this.S; S.fch = S.fchT > 0 ? Math.min(FRUIT_PTS.length, S.fch + 1) : 1; S.fchT = 90;
    this.addScore(FRUIT_PTS[S.fch - 1], f.x, f.y - 16, S.fch >= 3 ? 'm' : 'x');
    if (S.tut) S.tut.fruit = 1;
  },
  stepEnemies(ox) {
    const S = this.S, L = this.L, P = S.P, spd = this.spd();
    const all = S.en.concat(S.dar);
    if (S.gust && S.gust.t === 4 && this.bossGust) this.bossGust(S.gust);
    if (S.gust && S.gust.t >= 2 && S.gust.t <= 12) {
      const gx0 = S.gust.dir > 0 ? S.gust.x + 2 : S.gust.x - 46, gx1 = gx0 + 44, gy0 = S.gust.y - 20, gy1 = S.gust.y + 2;
      for (const e of all) {
        if (e.st === 'kicked' || e.st === 'stun' || e.st === 'wait' || e.st === 'spawn') continue;
        const top = e.type === 'oni' ? 30 : 12;
        if (e.x + 6 > gx0 && e.x - 6 < gx1 && e.y > gy0 && e.y - top < gy1) {
          if (e.type === 'crow') { this.kickOff(e); continue; }
          if (e.type === 'oni') { this.stun(e, 170); this.sparkle(e.x, e.y - 28, 4); continue; }
          if (S.dar.includes(e)) { if (e.st === 'wob') e.st = 'roll'; e.vx = -e.vx; e.spd *= 1.6; e.hot = 1; this.sparkle(e.x, e.y - 8, 3); continue; }
          this.stun(e, 200); this.sparkle(e.x, e.y - 12, 4);
        }
      }
    }
    for (const e of S.en) this.stepEnemy(e, spd);
    for (const d of S.dar) this.stepDaruma(d);
    S.dar = S.dar.filter(d => !d.dead);
    if (S.kickT > 0) S.kickT--;
    if (S.onibi) { const o = S.onibi; o.t++; const ang = Math.atan2(P.y - 8 - o.y, Ph.wdx(P.x, o.x)), sp = 0.32 * spd; if (o.stun > 0) o.stun--; else { o.x += Math.cos(ang) * sp; o.y += Math.sin(ang) * sp; } }
    for (const d of S.dar) if (d.hot) for (const e of S.en) if (e.st !== 'kicked' && e.st !== 'wait' && e.st !== 'spawn' && Math.abs(e.x - d.x) < 12 && Math.abs(e.y - d.y) < 12) { if (e.type === 'oni') { if (e.st !== 'stun') this.stun(e, 170); d.vx = -d.vx; } else this.kickOff(e); }
    // jump-over scoring (small yokai on the floors)
    if (P.st === 'air') {
      let n = 0;
      for (const e of all) {
        if (e.st === 'kicked' || e.st === 'wait' || e.type === 'oni' || e.type === 'crow' || e.type === 'spider' || e.st === 'vine') continue;
        const a = e.rel != null ? e.rel : ox - e.x, b = P.x - e.x, crossed = a * b <= 0 && a !== b && Math.abs(a) < 40;
        if (crossed && P.y < e.y - 12 && P.y > e.y - 48 && !e.over) { e.over = 30; n++; }
        if (S.tut && crossed && P.y < e.y - 6 && P.y > e.y - 64) S.tut.hop = 1;
      }
      if (n) { const pts = n === 1 ? 100 : n === 2 ? 300 : 600; this.addScore(pts, P.x, P.y - 24, 'x'); Chip.sfx('item'); }
    }
    for (const e of all) { if (e.over > 0) e.over--; e.rel = P.x - e.x; }
    if (P.inv || S.mode !== 'play') return;
    for (const e of all) {
      if (e.st === 'kicked' || e.st === 'wait' || e.st === 'spawn') continue;
      if (e.type === 'oni') { if (Math.abs(Ph.wdx(e.x, P.x)) < 8.5 && P.y > e.y - 33 && P.y - 12 < e.y && e.st !== 'stun') return this.die(); continue; }
      const ey = e.type === 'spider' ? e.y + 6 : e.y;
      if (!(Math.abs(Ph.wdx(e.x, P.x)) < 6.5 && Math.abs((ey - 6) - (P.y - 6)) < 7.5)) continue;
      if (e.st === 'stun' || e.hot) { this.kickOff(e); continue; }
      return this.die();
    }
    if (S.onibi && Math.abs(Ph.wdx(S.onibi.x, P.x)) < 7 && Math.abs(S.onibi.y - (P.y - 7)) < 8 && !(S.onibi.stun > 0)) return this.die();
    if (S.onibi && S.gust && S.gust.t > 2 && S.gust.t < 12 && Math.abs(S.onibi.x - (S.gust.x + S.gust.dir * 22)) < 24 && Math.abs(S.onibi.y - (S.gust.y - 8)) < 14) S.onibi.stun = 120;
  },
  kickOff(e, byFruit) {
    const S = this.S;
    if (!byFruit) { S.kick = S.kickT > 0 ? Math.min(5, S.kick + 1) : 1; S.kickT = 180; const pts = 200 * Math.pow(2, S.kick - 1); this.addScore(pts, e.x, e.y - 20, S.kick >= 3 ? 'm' : 'x'); }
    if (S.tut) S.tut.kick = 1;
    e.st = 'kicked'; e.t = 0; e.vy = -3.2; e.vx = (e.x < S.P.x ? -1.4 : 1.4); Chip.sfx('kick'); this.sparkle(e.x, e.y - 8, 6);
  },
  stun(e, n) { if (e.st !== 'stun') e.pre = e.st; e.st = 'stun'; e.t = 0; e.stunT = n; Chip.sfx('stun'); },
  // what a vine-wisp holds: one vine, or two side by side
  wispX(e) { const L = this.L, a = L.vines[e.vi]; return e.pair >= 0 ? (a.x + L.vines[e.pair].x) / 2 : a.x; },
  wispRange(e) { const L = this.L, a = L.vines[e.vi], b = e.pair >= 0 ? L.vines[e.pair] : a, bot = Math.min(a.bot, b.bot); return { top: Math.max(a.top, b.top) + 18, bot: bot + (Ph.support(L, a.x, bot) ? 0 : 12) }; },
  stepEnemy(e, spd) {
    const S = this.S, L = this.L, P = S.P;
    e.t++;
    if (e.st === 'kicked') { e.vy += 0.18; e.x += e.vx; e.y += e.vy; if (e.y > 270) { e.st = 'wait'; e.wait = 420; e.st0 = e.type === 'wisp' ? 'vine' : e.type === 'spider' ? 'hang' : e.type === 'crow' ? 'wait' : 'walk'; } return; }
    if (e.st === 'wait') {
      if (--e.wait > 0) return;
      if (e.type === 'crow') { e.st = 'fly'; e.dir = rng(S) < 0.5 ? 1 : -1; e.x = e.dir > 0 ? -12 : 332; e.y = 30 + rng(S) * 80; e.t = 0; e.swoop = 0; return; }
      e.st = 'spawn'; e.t = 0; e.x = e.home.x; e.y = e.home.y; if (e.type === 'wisp') { e.x = this.wispX(e); e.y = this.wispRange(e).top; e.dir = 1; } Chip.sfx('door'); return;
    }
    if (e.st === 'spawn') { if (e.t > 60) { e.st = e.st0 || (e.type === 'wisp' ? 'vine' : e.type === 'spider' ? 'hang' : 'walk'); e.st0 = null; } return; }
    if (e.st === 'stun') {
      // stunned off a vine or thread: it drops
      if (e.pre === 'vine' || e.pre === 'hang') { e.vy = Math.min(4, (e.vy || 0) + 0.25); e.y += e.vy; if (e.y > 240) { e.st = 'wait'; e.wait = 360; e.st0 = e.pre; e.vy = 0; } return; }
      if (--e.stunT <= 0) { e.st = e.pre || 'walk'; e.pre = null; } return;
    }
    const hurry = S.hurry ? 1.2 : 1;
    if (e.type === 'crow') {
      if (e.st !== 'fly') { e.st = 'wait'; e.wait = 200; return; }
      e.x += e.dir * 1.0 * spd; e.y += Math.sin(e.t / 22) * 0.7;
      if (e.t > 60 && Math.abs(e.x - P.x) < 50 && P.y - 10 > e.y && !e.swoop) e.swoop = 1;
      if (e.swoop) { e.y += 0.6; if (e.y > P.y + 30) e.swoop = 0; }
      if (e.x < -20 || e.x > 340) { e.st = 'wait'; e.wait = 200 + (rng(S) * 160 | 0); e.swoop = 0; }
      return;
    }
    if (e.type === 'spider') {   // up and down on its thread on the stage clock: a beat to learn, never a surprise
      const k = ((S.frame / (e.per / Math.min(1.5, spd)) + e.ph) % 1 + 1) % 1, s = Math.max(0, Math.min(1, 0.5 - 0.62 * Math.cos(k * Math.PI * 2)));
      e.x = e.home.x; e.y = Math.round(e.y0 + 8 + (e.y1 - e.y0 - 8) * s); return;
    }
    if (e.type === 'wisp') {   // up and down its vine (or two), turning toward Tsukimi when she is on it too
      const R = this.wispRange(e); e.x = this.wispX(e);
      if (e.hold > 0) { e.hold--; return; }
      if ((P.st === 'vine' && (P.vine === e.vi || P.vine2 === e.vi)) && Math.abs(P.y - e.y) < 64 && e.t % 30 === 0) e.dir = P.y > e.y ? 1 : -1;
      const sp = (e.dir > 0 ? 0.55 : 0.42) * spd * hurry;
      e.y += e.dir * sp;
      if (e.y >= R.bot) { e.y = R.bot; e.dir = -1; e.hold = 40; }
      if (e.y <= R.top) { e.y = R.top; e.dir = 1; e.hold = 40; }
      return;
    }
    if (e.st === 'fall') { e.vy = Math.min(4, e.vy + 0.3); const y0 = e.y; e.y += e.vy; e.x += e.vx; for (let r = Math.floor(y0 / 8) + 1; r * 8 <= e.y; r++) if (Ph.support(L, e.x, r * 8)) { e.y = r * 8; e.st = e.roll > 0 ? 'roll' : 'walk'; e.vy = 0; break; } if (e.y > this.water() || e.y > 236) { this.splash(e.x, Math.min(this.water(), 224)); e.st = 'wait'; e.wait = 360; e.st0 = 'walk'; } return; }
    if (e.st === 'walk' && !Ph.support(L, e.x, e.y)) { e.st = 'fall'; e.vy = 0; e.vx = 0; return; }
    if (e.type === 'kasa') {
      if (e.st === 'hop') {
        e.vy = Math.min(4, e.vy + 0.3); const y0 = e.y; e.y += e.vy; e.x = Ph.wrapX(e.x + e.vx);
        if (Ph.isSolid(Ph.tile(L, Math.floor((e.x + Math.sign(e.vx) * 5) / 8), Math.floor((e.y - 4) / 8)))) e.vx = -e.vx;
        if (e.vy > 0) for (let r = Math.floor(y0 / 8) + 1; r * 8 <= e.y; r++) if (Ph.support(L, e.x, r * 8)) { e.y = r * 8; e.st = 'walk'; e.vy = 0; e.t = 0; break; }
        if (e.y > this.water() || e.y > 236) { e.st = 'wait'; e.wait = 300; e.st0 = 'walk'; }
        return;
      }
      if (e.t >= Math.round(KASA_REST / Math.min(1.6, spd))) {
        e.hops = (e.hops || 0) + 1; const big = e.hops % 3 === 0;
        if (rng(S) < 0.75) e.dir = P.x < e.x ? -1 : 1;
        // it never hops off into the water: turn back at the edge of its floor
        if (!Ph.support(L, e.x + e.dir * 20, e.y)) e.dir = -e.dir;
        e.st = 'hop'; e.t = 0; e.vx = e.dir * (big ? 1.0 : 1.2) * Math.min(1.4, spd); e.vy = big && P.y < e.y - 8 ? -6.2 : big ? -3.8 : -2.4;
      }
      return;
    }
    if (e.type === 'tanuki') {
      if (e.st === 'crouch') { if (e.t > 22) { e.st = 'roll'; e.t = 0; e.roll = 80; Chip.sfx('throw'); } return; }
      if (e.st === 'roll') {
        e.roll--; const nx = e.x + e.dir * 2.0 * spd;
        if (Ph.isSolid(Ph.tile(L, Math.floor((nx + e.dir * 5) / 8), Math.floor((e.y - 4) / 8)))) e.dir = -e.dir; else e.x = Ph.wrapX(nx);
        if (!Ph.support(L, e.x, e.y)) { e.st = 'fall'; e.vy = 0; e.vx = e.dir * 1.2; e.roll = 0; return; }
        if (e.roll <= 0) { e.st = 'walk'; e.t = 0; }
        return;
      }
      if (e.t > 50 && Math.abs(P.y - e.y) < 2 && Math.abs(P.x - e.x) < 80 && Math.sign(P.x - e.x) === e.dir && P.st === 'ground') { e.st = 'crouch'; e.t = 0; return; }
    }
    // walkers: pace their floor, turning at its ends (the oni turns toward Tsukimi on its floor)
    const sp = (e.type === 'oni' ? 0.4 : 0.85) * spd * hurry;
    if (e.type === 'oni' && Math.abs(P.y - e.y) < 4 && e.t % 40 === 0) e.dir = P.x < e.x ? -1 : 1;
    const nx = e.x + e.dir * sp;
    const lim = e.pace ? [e.pace[0] * 8, e.pace[1] * 8 + 8] : [-1e9, 1e9];   // the sides wrap: a walker walks on round
    const ahead = Ph.support(L, nx + e.dir * 6, e.y);
    if (!ahead || nx < lim[0] || nx > lim[1] || Ph.isSolid(Ph.tile(L, Math.floor((nx + e.dir * 5) / 8), Math.floor((e.y - 4) / 8)))) e.dir = -e.dir;
    else e.x = Ph.wrapX(nx);
  },
  stepDaruma(d) {
    const S = this.S, L = this.L;
    d.t++;
    if (d.st === 'kicked') { d.vy += 0.18; d.x += d.vx; d.y += d.vy; if (d.y > 270) d.dead = true; return; }
    if (d.st === 'stun') { if (--d.stunT <= 0) d.st = 'roll'; return; }
    if (d.boss && d.t > 330 && d.st !== 'air') { d.dead = true; this.puff(d.x, d.y - 8); return; }   // Kurobane's daruma crumble after a while
    if (d.st === 'air') {
      d.vy = Math.min(4, d.vy + 0.25); const y0 = d.y; d.x += d.vx * d.spd * 0.7; d.y += d.vy;
      if (d.vy > 0) for (let r = Math.floor(y0 / 8) + 1; r * 8 <= d.y; r++) { if (Ph.support(L, d.x, r * 8)) { d.y = r * 8; if (d.vy > 2.2) { d.vy = -1.4; Chip.sfx('bonk'); } else { d.vy = 0; d.st = 'roll'; } break; } }
      if (d.y > 236 || d.y > this.water()) d.dead = true;
      d.rot += d.vx * 0.2; return;
    }
    if (d.st === 'wob' && !Ph.support(L, d.x, d.y)) { d.st = 'air'; d.vy = 0; d.vx = d.vx || 1; }
    if (d.st === 'wob') { if (++d.wt >= WOB_T) { d.st = 'roll'; d.run = 0; if (rng(S) < 0.6) d.vx = S.P.x < d.x ? -1 : 1; } return; }
    d.run = (d.run || 0) + 1;
    if (!d.hot && d.run > (d.runFor || (d.runFor = 70 + Math.floor(rng(S) * 50))) && Ph.support(L, d.x, d.y)) { d.st = 'wob'; d.wt = 0; d.runFor = 70 + Math.floor(rng(S) * 50); d.rot = 0; Chip.sfx('land'); return; }
    d.x += d.vx * d.spd; d.rot += d.vx * d.spd * 0.18;
    d.x = Ph.wrapX(d.x);
    if (Ph.isSolid(Ph.tile(L, Math.floor((d.x + d.vx * 6) / 8), Math.floor((d.y - 4) / 8)))) d.vx = -d.vx;
    if (!Ph.support(L, d.x, d.y)) { d.st = 'air'; d.vy = 0; }
  },
  die() { const S = this.S; S.mode = 'dying'; S.t = 0; if (!S.tut) Chip.stop(); Chip.sfx('die'); S.P.vy = -3; S.shake = 14; },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t > 40) { P.vy = Math.min(4, P.vy + 0.2); P.y += P.vy; }
    if (S.t === 50 && !S.tut) Chip.play('miss');
    if (S.tut && S.t > 130) { this.loadStage(true); return; }
    if (S.t > 200) {
      if (S.bon) { this.endBonus('miss'); return; }
      S.lives--;
      if (S.lives <= 0) { if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); } return; }
      this.resetActors(); S.mode = 'ready'; S.t = 0;
    }
    this.stepFx();
  },
  /* ---- the tutorial ---- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, tut: { i: 0, ok: 0, hop: 0, kick: 0, fruit: 0 } };
    this.loadStage(true); Chip.hold(this.def().music, () => this.S.tut);
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'X', F: 'Z' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    if (this.ja()) { const fw = c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0), sj = s => s.replace(/\{J\}/g, fw(k.J)).replace(/\{F\}/g, fw(k.F)); return { ja: 1, l: JA.tut[S.tut.i].map(sj) }; }
    const t = this.tutStr && this.tutStr(TUT[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[‘’]/g, "'").toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic) or too long for 3 lines: the hall's dot letters (js/tutfont.js)
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 296);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 37 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 3 ? BB.TF.lines(sub(t), 296) : { ja: 0, l };
  },
  drawTutCap() {
    const S = this.S, TL = this.tutLines(); if (!TL || S.mode === 'clear') return;
    const g = D.g, big = TL.ja || TL.u, lh = big ? 18 : 10, h = TL.l.length * lh + (big ? 6 : 8);
    const w = Math.min(312, Math.max(...TL.l.map(s => TL.u ? BB.TF.w(s) : TL.ja ? this.jw(s) : D.tw(s))) + 20), x = 160 - (w >> 1), y = 20;
    const P = S.P, under = P && P.y + OY > y - 4 && P.y + OY - 18 < y + h && P.x > x - 8 && P.x < x + w + 8;
    g.globalAlpha = under ? 0.3 : 0.82; D.rect(x + 1, y, w - 2, h, '0'); D.rect(x, y + 1, w, h - 2, '0');
    g.globalAlpha = under ? 0.4 : 1;
    const bc = S.tut.ok ? 'm' : '4'; D.rect(x + 2, y, w - 4, 1, bc); D.rect(x + 2, y + h - 1, w - 4, 1, bc); D.rect(x, y + 2, 1, h - 4, bc); D.rect(x + w - 1, y + 2, 1, h - 4, bc);
    const c = S.tut.ok ? 'm' : '7';
    TL.l.forEach((s, i) => { if (TL.u) BB.TF.text(s, 160, y + 3 + i * lh, c, { a: 'c' }); else if (TL.ja) this.jtext(s, 160, y + 3 + i * lh, c, { a: 'c' }); else D.text(s, 160, y + 5 + i * lh, c, { a: 'c' }); });
    g.globalAlpha = 1;
  },
  stepTut(left) {
    const S = this.S, Tt = S.tut, g = this.def().goal;
    if (!Tt.ok && S.mode === 'play' && ((g === 'dango' && left === 0) || (g === 'hop' && Tt.hop) || (g === 'fruit' && Tt.fruit) || (g === 'kick' && Tt.kick))) {
      Tt.ok = 1; Tt.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 26, t: 70, n: 'OK!', c: 'm' }); this.sparkle(S.P.x, S.P.y - 8, 10); if (this.onTut) this.onTut();
    }
    if (Tt.ok) S.P.inv = Math.max(S.P.inv || 0, 2);
    if (Tt.ok && ++Tt.okT > 75) { Tt.i++; S.got = null; if (Tt.i >= TUT.length) { S.mode = 'clear'; S.t = 0; Tt.i = TUT.length - 1; return; } this.loadStage(true); }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },
  stepClear() {
    const S = this.S;
    if (S.tut) { if (Chip.holding()) { Chip.release(); Chip.stop(); } if (S.t === 30) Chip.play('clear'); if (S.t > 260) { this.endTutorial(true); return; } this.stepFx(); return; }
    if (S.t === 30) Chip.play('clear');
    if (S.t > 230 && S.bonus > 0) { const k = Math.min(S.bonus, 100); S.bonus -= k; this.addScore(k); if (S.t % 3 === 0) Chip.sfx('tick'); }
    if (S.t > 230 && S.bonus <= 0 && !S.clearT) S.clearT = S.t;
    if (S.clearT && S.t > S.clearT + 90) {
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('story'); return; }
      S.stage++; this.loadStage(true);
    }
    this.stepFx();
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 20000; S.cs = null; Chip.sfx('coin'); this.resetActors(); S.mode = 'ready'; S.t = 0; return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  /* ---- the bonus stage between rounds (stages.js TatanBonus): ropes over the zenzai, 30 seconds ---- */
  startBonus() {
    const S = this.S;
    if (!BONUS) return this.nextRound();
    S.bon = { t: S.gm === 'easy' ? BONUS.time * 1.5 : BONUS.time, n: 0, res: null };
    S.got = null; this.loadStage(true); S.mode = 'bintro'; S.t = 0; Chip.stop(); Chip.play('start');
  },
  stepBonusTitle() {
    const S = this.S;
    if (S.mode === 'bintro') { if (S.t > 150 || (S.t > 30 && IN.p('a'))) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.t === 20 && S.bon.res === 'perfect') Chip.sfx('oneup');
    if (S.t > 200 || (S.t > 60 && IN.p('a'))) this.nextRound();
  },
  endBonus(res) {
    const S = this.S, B0 = S.bon; if (B0.res) return;
    B0.res = res; B0.n = this.L.dango.filter(d => d.got).length;
    this.addScore(B0.n * BONUS_DANGO); if (res === 'perfect') this.addScore(BONUS_PERFECT);
    S.mode = 'bend'; S.t = 0; Chip.stop(); Chip.play(res === 'perfect' ? 'clear' : 'over');
  },
  nextRound() { const S = this.S; S.bon = null; if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; } S.round++; S.stage = 0; S.got = null; this.loadStage(true); },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]);
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; Chip.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { Chip.sfx('select'); return this.commitEntry(); }
    if (IN.p('a')) { Chip.sfx('select'); S.ni++; if (S.ni >= 3) return this.commitEntry(); }
    if (IN.p('b') && S.ni > 0) { S.ni--; Chip.sfx('move'); }
    if (BBSel.entryTick(S)) this.commitEntry();   // 20 s, then the name as it stands (js/modesel.js)
  },
  commitEntry() {
    const S = this.S, r = BB.load(); r.scores = r.scores || {};
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score, me: 1 }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc.map(x => ({ n: x.n, s: x.s })); r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  // particles
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 1, vx: (i - n / 2) * 0.25, vy: -0.3 - Math.random() * 0.3, t: 16 }); },
  sparkle(x, y, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, t: 20 }); } },
  puff(x, y) { for (let i = 0; i < 6; i++) this.S.fx.push({ k: 'dust', x: x + (i - 3) * 2, y, vx: (i - 3) * 0.3, vy: -0.6, t: 22 }); },
  leafs(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'leaf', x: x + (i - n / 2) * 3, y, vx: (i - n / 2) * 0.5 + (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.5, t: 26 + i * 4, ph: i * 1.7, c: 'ghhig'[i % 5] }); },
  splash(x, y) { for (let i = 0; i < 12; i++) { const a = Math.PI * (0.15 + 0.7 * i / 11); this.S.fx.push({ k: 'drop', x, y: y - 1, vx: Math.cos(a) * (0.8 + (i % 3) * 0.4), vy: -Math.sin(a) * (2 + (i % 4) * 0.4), t: 28 }); } Chip.sfx('splash'); },
  splat(x, y, kind) { const c = kind ? 's' : 'n'; for (let i = 0; i < 8; i++) { const a = Math.PI * (0.1 + 0.8 * i / 7); this.S.fx.push({ k: 'juice', c, x, y: y - 2, vx: Math.cos(a) * 1.4, vy: -Math.sin(a) * 1.6, t: 20 }); } },
  blow(P) {
    const S = this.S, d = P.face; (S.winds = S.winds || []).push({ x: P.x, y: P.y, dir: d, t: 0, seed: (S.frame * 7) % 5 });
    for (let i = 0; i < 7; i++) S.fx.push({ k: 'leaf', x: P.x + d * (6 + i * 2), y: P.y - 2 - ((i * 5) % 15), vx: d * (2.4 + (i % 3) * 0.5), vy: -0.3 + (i % 4) * 0.15, t: 26 + (i * 3) % 12, ph: i * 1.7, c: 'ghsDEgD'[i] });
  },
  drawWind(w) {
    const g = D.g, d = w.dir, t = w.t, ox = w.x + d * 8, oy = w.y - 6;
    const ease = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) * (1 - p);
    if (t < 8) { const r = 6 + t * 1.6; g.globalAlpha = 1 - t / 9; for (let a = -1.25; a <= 1.25; a += 0.6 / r) { const x = ox - d * 5 + d * Math.cos(a) * r, y = oy + Math.sin(a) * r * 1.15; D.px(x, y, t < 3 ? '7' : 'x'); } g.globalAlpha = 1; }
    for (let i = 0; i < WIND_L.length; i++) {
      const [yt, dl, len, curl] = WIND_L[(i + w.seed) % WIND_L.length], k = t - dl - (i % 2);
      if (k <= 0) continue;
      const head = 1 + len * ease(k / 11), tail = 1 + len * ease((k - 5) / 11);
      if (head - tail < 1 && !(curl && k < 22)) continue;
      const yAt = x => oy + (yt - (oy - w.y)) * Math.min(1, x / 16) + (i % 2 ? Math.round(Math.sin((x + t * 1.5) / 6 + i) * 1.2) : 0);
      for (let x = tail; x <= head; x++) { const f = (x - tail) / Math.max(1, head - tail); D.px(ox + d * x, yAt(x), f > 0.8 ? '7' : f > 0.25 ? 'x' : '5'); }
      if (curl && k > 7 && k < 24) { g.globalAlpha = k > 18 ? (24 - k) / 6 : 1; const hx = ox + d * head, hy = yAt(head), n = Math.min(CURL.length, (k - 7) * 2); for (let j = 0; j < n; j++) D.px(hx + d * CURL[j][0], hy + curl * CURL[j][1], j > n - 3 ? '7' : 'x'); g.globalAlpha = 1; }
    }
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.k === 'dust' ? -0.01 : f.k === 'drop' || f.k === 'juice' ? 0.15 : 0.04; f.t--; }
    for (const f of S.fx) if (f.k === 'leaf') { f.vx *= 0.95; f.vy = f.vy * 0.9 + 0.03 + Math.sin(f.t / 2.5 + f.ph) * 0.18; }
    S.fx = S.fx.filter(f => f.t > 0);
    if (S.winds) { for (const w of S.winds) w.t++; S.winds = S.winds.filter(w => w.t < WIND_T); }
    for (const p of S.pops) { p.t--; p.y -= p.t > 30 ? 0.4 : 0; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    const L = this.L, th = THEMES[this.def().theme];
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    ctx.save(); ctx.translate(sh[0], OY + sh[1]);
    ctx.drawImage(this.bg, 0, 0); drawAmbient(ctx, this.def().theme, S.frame); ctx.drawImage(this.fg, 0, 0);
    this.drawDynTiles(th);
    for (const s of L.springs) { const sq = s.hit > 0 ? (s.hit--, 2) : 0; D.rect(s.x + 1, s.y - 6 + sq, 14, 6 - sq, 'q'); D.rect(s.x + 1, s.y - 6 + sq, 14, 1, 'D'); D.rect(s.x + 1, s.y - 1, 14, 1, 'r'); D.rect(s.x, s.y - 6 + sq, 1, 6 - sq, '1'); D.rect(s.x + 15, s.y - 6 + sq, 1, 6 - sq, '1'); D.rect(s.x + 4, s.y - 4 + sq, 8, 2, 'm'); }
    for (const c of L.lifts) this.drawLift(c, th);
    for (const s of L.swings) this.drawRope(s, th);
    L.dango.forEach((d, i) => { if (!d.got) { const bob = Math.sin((S.frame + i * 9) / 14) > 0.6 ? 1 : 0; D.spr('dango_p', d.x - 4, d.y - 16 + bob); } });
    if (S.item) { if (S.item.t > 120 || (S.item.t >> 3) % 2) D.spr(ITEMS[S.item.kind], S.item.x - 8, S.item.y - 16); }
    L.fans.forEach((f, i) => { if (S.fanGot && S.fanGot[i]) return; const b = Math.round(Math.sin((S.frame + i * 40) / 12) * 2); D.spr('glow', f.x - 8, f.y - 20 + b, { a: 0.35 + 0.25 * Math.sin(S.frame / 7) }); D.spr('fan', f.x - 8, f.y - 18 + b); });
    for (const f of S.fr) this.drawFruit(f);
    if (S.moon) this.drawMoon();
    if (this.def().boss && this.bossDraw) this.bossDraw();
    for (const e of S.en) this.wrapped(e.x, () => this.drawEnemy(e));
    for (const d of S.dar) this.wrapped(d.x, () => this.drawDaruma(d));
    if (S.winds) for (const w of S.winds) this.drawWind(w);
    this.wrapped(S.P.x, () => this.drawPlayer());
    if (S.onibi) D.spr('onibi' + ((S.frame >> 3) & 1), S.onibi.x - 8, S.onibi.y - 8, { a: S.onibi.stun > 0 ? 0.5 : 1 });
    if (this.def().water) this.drawWater(th);
    for (const f of S.fx) {
      if (f.k === 'leaf') { const c = f.t < 6 && (f.t & 1) ? '' : f.c; if (c) { if ((f.t >> 1) & 1) D.rect(f.x, f.y, 2, 1, c); else D.rect(f.x, f.y, 1, 2, c); } }
      else if (f.k === 'drop') D.px(f.x, f.y, f.t > 14 ? '7' : th.water[2]);
      else if (f.k === 'juice') D.rect(f.x, f.y, f.t > 10 ? 2 : 1, 1, f.c);
      else D.px(f.x, f.y, f.k === 'dust' ? (f.t > 8 ? 'E' : '8') : (f.t & 2 ? 'l' : '7'));
    }
    for (const p of S.pops) D.text(p.n, p.x, p.y - 8, p.c, { a: 'c' });
    if (S.chainT > 0 && S.chain >= 2) D.text('x' + S.chain, S.P.x, S.P.y - 30, S.chain >= 5 ? 'm' : '6', { a: 'c' });
    ctx.restore();
    this.drawHud();
    if (S.tut) this.drawTutCap();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.mode === 'clear' && S.tut) { if (S.t > 30) this.banner('TUTORIAL CLEAR!', 'm', -16); if (S.t > 90) D.text('NOW PICK A MODE AND PLAY!', 160, 136, '7', { a: 'c' }); }
    else if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'bintro' || S.mode === 'bend') this.drawBonusTitle();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  drawDynTiles(th) {
    const S = this.S, L = this.L, g = D.g;
    for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) {
      const v = L.g[r * Ph.W + c], x = c * 8, y = r * 8;
      if (v === T.BLINK) {
        if (!L.blinkOn) { D.frame(x, y, 8, 3, '3'); continue; }
        if (L.blinkWarn && (S.frame >> 2) & 1) continue;
        drawTile(g, x, y, th.plat, th, c, -1); if ((c + (S.frame >> 4)) % 5 === 0) D.px(x + 3, y + 2, '7');
      } else if (v === T.SPIKE) {
        for (let i = 0; i < 8; i += 4) { D.rect(x + i + 1, y + 4, 2, 4, '8'); D.rect(x + i + 1, y + 2, 2, 2, '6'); D.px(x + i + 1, y + 1, '7'); }
      }
    }
  },
  drawWater(th) {
    const S = this.S, wy = this.water(), g = D.g, f = S.frame;
    g.globalAlpha = 0.78; D.rect(0, wy + 2, 320, 224 - wy, th.water[0]); g.globalAlpha = 1;
    for (let x = 0; x < 320; x++) { const h = Math.round(Math.sin(x / 9 + f / 14) * 1.2 + Math.sin(x / 4 - f / 9) * 0.6); D.px(x, wy + 1 + h, th.water[1]); if ((x + (f >> 2)) % 23 < 3) D.px(x, wy + 1 + h, th.water[2]); }
    g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const x = ((i * 41 + (f >> 1)) % 340) - 10, y = wy + 6 + (i * 5) % (220 - wy); D.rect(x, y, 6, 1, th.water[1]); } g.globalAlpha = 1;
  },
  drawLift(c, th) {
    if (!c.on) return;
    const x = Math.round(c.x), y = c.y, w = c.w;
    if (th.cloudy) { D.rect(x + 2, y, w - 4, 6, 'D'); D.rect(x, y + 2, w, 3, 'D'); D.rect(x + 4, y - 2, 8, 3, 'D'); D.rect(x + 12, y - 3, 7, 4, '7'); D.rect(x + 2, y + 5, w - 4, 2, '6'); return; }
    if (c.elev || th.plank) { D.rect(x, y, w, 5, '1'); D.rect(x + 1, y, w - 2, 3, 'n'); D.rect(x + 1, y, w - 2, 1, 'm'); for (let i = 4; i < w; i += 8) D.px(x + i, y + 1, 'e'); D.rect(x + 2, y + 3, w - 4, 1, 'd'); return; }
    // a floating log: bark, a cut end, a ripple under it on the water
    D.rect(x, y, w, 6, '1'); D.rect(x + 1, y + 1, w - 2, 4, 'd'); D.rect(x + 1, y + 1, w - 2, 1, 'c'); for (let i = 3; i < w - 3; i += 5) D.px(x + i, y + 3, 'e');
    D.rect(x + w - 4, y + 1, 3, 4, 'G'); D.px(x + w - 3, y + 2, 'c');
  },
  drawRope(s, th) {
    const p = Ph.ropePt(s, s.len), n = Math.ceil(s.len);
    for (let i = 3; i <= n; i++) { const q = Ph.ropePt(s, i); D.rect(q.x - 1, q.y, 3, 1, '1'); }
    for (let i = 3; i <= n; i++) { const q = Ph.ropePt(s, i); D.px(q.x, q.y, (i >> 2) & 1 ? 'G' : 'c'); }
    D.rect(p.x - 3, p.y - 1, 7, 5, '1'); D.rect(p.x - 2, p.y, 5, 3, 'c'); D.rect(p.x - 2, p.y, 5, 1, 'G');
  },
  drawFruit(f) {
    const S = this.S, nm = FRUITS[f.kind % FRUITS.length];
    if (f.st === 'gone') return;
    if (f.kind === 2) { D.spr('knot', f.x - 4, f.y - 4, { a: f.st === 'grow' ? f.t / 40 : 1 }); if (f.st === 'hang' && (S.frame >> 4) % 3 === 0) D.spr('glow', f.x - 8, f.y - 8, { a: 0.3 }); return; }
    if (f.st === 'grow') { const k = f.t / 40; D.spr(nm, f.x - 8, f.y - 8, { a: k }); return; }
    const sway = f.st === 'hang' ? Math.round(Math.sin((S.frame + f.x) / 20)) : 0;
    if (f.st === 'hang') { D.rect(f.x + sway, f.y - 12, 1, 5, 'i'); }
    D.spr(nm, f.x - 8 + sway, f.y - 8);
  },
  drawMoon() {
    const S = this.S, M = S.moon, k = M.t, y = k < 50 ? M.y - (50 - k) * 3 : M.y + Math.round(Math.sin(k / 10) * 2);
    D.rect(M.x + 8, -16, 1, y + 16, 'E');
    D.spr('glow', M.x, y, { a: 0.5 + 0.5 * Math.sin(k / 6) }); D.spr('moon', M.x, y);
  },
  drawEnemy(e) {
    const S = this.S; if (e.st === 'wait') return;
    let name, flip = e.dir < 0, x = e.x - 8, y = e.y - 16, a = e.st === 'spawn' ? ((e.t >> 2) & 1 ? 0.3 : 0.9) : 1;
    if (e.type === 'oni') {
      const ox = e.x - 12, oy = e.y - 32, nm = e.st === 'walk' ? 'oni_s' + ((e.t >> 4) & 1) : 'oni0';
      if (e.st === 'stun') { D.spr(nm, ox, oy, { a: e.stunT < 50 && (e.stunT >> 2) & 1 ? 0.5 : 1 }); D.spr('stars', ox + 4, oy - 6 - ((e.t >> 3) & 1)); return; }
      D.spr(nm, ox, oy, { flip: e.dir < 0, a }); return;
    }
    if (e.type === 'spider') {
      if (e.st !== 'kicked') { D.rect(e.x, e.y0, 1, e.y - e.y0 + 1, '6'); }
      name = 'spider' + ((S.frame >> 4) & 1); y = e.y;
      if (e.st === 'kicked') { D.spr(name, x, y, { rot: e.t * 0.4 }); return; }
      if (e.st === 'stun') { D.spr(name, x, y, { a: 0.7 }); D.spr('stars', x + 4, y - 6); return; }
      D.spr(name, x, y, { a }); return;
    }
    if (e.type === 'wisp') {
      // on a vine: climbing with its back to us
      if (e.st === 'vine' || e.st === 'spawn') { D.spr('wisp_b' + ((e.t >> 3) & 1), x, y + Math.round(Math.sin(e.t / 9) * 1.5) - 1, { a }); return; }
      name = 'wisp' + ((e.t >> 4) & 1);
    } else if (e.type === 'tanuki') { name = e.st === 'roll' || (e.st === 'fall' && e.roll) ? 'tanuki_ball' : e.st === 'crouch' ? 'tanuki1' : 'tanuki_s' + ((e.t >> 3) & 1); if (e.st === 'crouch') y += 1; }
    else if (e.type === 'crow') { name = 'crow' + ((e.t >> 3) & 1); }
    else if (e.type === 'kasa') { name = e.st === 'hop' ? 'kasa1' : 'kasa0'; }
    if (e.st === 'kicked') { D.spr(name, x, y, { flip, rot: e.t * 0.4 }); return; }
    if (e.st === 'stun') { D.spr(name, x, y, { flip: (e.t >> 3) & 1, a: e.stunT < 50 && (e.stunT >> 2) & 1 ? 0.5 : 1 }); D.spr('stars', x + 4, y - 6 - ((e.t >> 3) & 1)); return; }
    if (e.type === 'tanuki' && e.st === 'roll') { D.spr(name, x, y, { rot: e.t * 0.35 * e.dir }); return; }
    D.spr(name, x, y, { flip, a });
  },
  drawDaruma(d) {
    const x = d.x - 8, y = d.y - 16;
    if (d.st === 'wob') { const k = d.wt / WOB_T, sway = Math.sin(d.wt * 0.45) * 0.45 * (1 - k) * (1 - k); D.spr('daruma0', x, y, { rot: sway }); return; }
    const fr = ['daruma0', 'daruma_side', 'daruma_back', 'daruma_side'][((Math.floor(d.rot) % 4) + 4) % 4];
    D.spr(fr, x, y, { flip: ((Math.floor(d.rot) % 4) + 4) % 4 === 3, rot: d.st === 'kicked' ? d.t * 0.3 : 0 });
    if (d.hot && (this.S.frame & 2)) D.frame(x + 2, y + 2, 12, 12, 'm');
  },
  // the sides wrap: an actor near one edge is drawn on the other side too
  wrapped(x, f) { f(); const g = D.g; if (x < 14 || x > 306) { g.save(); g.translate(x < 14 ? 320 : -320, 0); f(); g.restore(); } },
  drawPlayer() {
    const S = this.S, P = S.P; if (P.inv && (S.frame & 2) && S.mode === 'play') return;
    let name = 'py_stand', dx = 0, flip = P.face < 0;
    if (S.mode === 'dying') { D.spr('py_ouch', P.x - 8, P.y - 16, { rot: S.t > 40 ? S.t * 0.25 : 0 }); return; }
    if (S.mode === 'clear') name = (S.t >> 4) & 1 ? 'py_cheer' : 'py_stand';
    else if (P.st === 'mount') { name = P.mt < K.MOUNT / 2 ? 'py_climb' + ((P.mt >> 2) & 1) : 'py_jump'; }
    else if (P.st === 'vine' && P.vine2 < 0) { name = 'py_climb' + ((Math.floor(P.y / 5)) & 1); flip = false; }
    else if (P.st === 'vine' || P.st === 'bar' || P.st === 'swing') { name = 'py_hang' + ((Math.floor((P.st === 'bar' ? P.x : P.y) / 6)) & 1); flip = false; }
    else if (P.fanT > 0) name = 'py_fan';
    else if (P.st === 'air') name = P.vy < 0 ? 'py_jump' : 'py_fall';
    else if (Math.abs(P.vx) > 0.2) name = 'py_run' + ((S.frame >> 3) & 3);
    else if ((S.frame % 200) > 192) name = 'py_blink';
    if (P.dizzy > 0) { name = 'py_ouch'; dx = (S.frame & 4) ? 1 : -1; }
    if (P.st === 'swing') { const s = this.L.swings[P.sw]; D.spr(name, P.x - 8, P.y - 16, { rot: -s.th * 0.8 }); }
    else D.spr(name, P.x - 8 + dx, P.y - 16, { flip });
    if (P.dizzy > 0) D.spr('stars', P.x - 4, P.y - 22 - ((S.frame >> 3) & 1));
    if (S.pow > 0 && P.fanT <= 0 && P.st === 'ground' && (S.pow > 120 || (S.frame >> 2) & 1)) D.spr('fan_ico', P.x - (P.face > 0 ? 11 : -3), P.y - 15);
    if (S.pow > 0) {
      const k = S.pow / this.powT(), c = k > 0.5 ? 'x' : k > 0.2 ? 'm' : 'p', bx = Math.round(P.x) - 7, by = Math.round(P.y) - 21;
      if (k > 0.2 || (S.frame >> 2) & 1) { D.rect(bx, by, 14, 4, '1'); D.rect(bx + 1, by + 1, 12, 2, '2'); D.rect(bx + 1, by + 1, Math.max(1, Math.ceil(12 * k)), 2, c); }
    }
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, 320, 16, '0');
    if (S.tut) {
      D.text('TUTORIAL', 8, 4, 'm'); D.text((S.tut.i + 1) + ' / ' + TUT.length, 312, 4, '7', { a: 'r' });
      for (let i = 0; i < TUT.length; i++) D.rect(112 + i * 10, 6, 7, 4, i < S.tut.i || (i === S.tut.i && S.tut.ok) ? 'm' : i === S.tut.i ? '7' : '2');
      return;
    }
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(6, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    if (S.bon) { D.text('BONUS STAGE', 160, 0, 'm', { a: 'c' }); D.text(this.L.dango.filter(d => d.got).length + ' / ' + this.L.dango.length, 160, 8, '7', { a: 'c' }); D.text('TIME', 312, 0, 'p', { a: 'r' }); D.text(String(Math.ceil(Math.max(0, S.bon.t) / 60)), 312, 8, S.bon.t < 600 && (S.frame >> 3) & 1 ? 'p' : '7', { a: 'r' }); return; }
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(this.def().name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    if (this.def().boss) { const B0 = S.boss; if (B0) { D.text(this.def().bossName, 312, 0, 'p', { a: 'r' }); for (let i = 0; i < B0.max; i++) D.rect(312 - (B0.max - i) * 7, 9, 5, 5, i < B0.hp ? 'p' : '2'); } }
    else { D.text('BONUS', 312, 0, 'p', { a: 'r' }); D.text(D.num(S.bonus, 4), 312, 8, S.bonus <= 1000 && (S.frame >> 4) & 1 ? 'p' : '7', { a: 'r' }); }
    if (S.pow > 0) { const on = S.pow > 120 || (S.frame >> 2) & 1; D.spr('fan_ico', 64, 8, { a: on ? 1 : 0.4 }); D.rect(74, 10, 28, 4, '1'); const pk = S.pow / this.powT(); D.rect(74, 10, Math.ceil(28 * pk), 4, pk > 0.5 ? 'x' : pk > 0.2 ? 'm' : 'p'); }
  },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): a plank signboard in a
  // bamboo frame drops on two vines and swings to rest, the stage number hops onto it letter by letter in white paint,
  // a smaller plank with the stage's name dangles under it a beat behind, Tsukimi climbs the left vine, and the Mochi
  // King's word sits under it all. The sign is yanked back up as READY! comes
  drawIntro() {
    const S = this.S, def = STAGES[S.stage], t = S.t, C = BBCard, ja = this.ja();
    C.dim(SW, SH, '1', 9 * C.k(t, 0, 12) * (1 - C.k(t, 134, 150)), OY, SH);
    const drop = C.out(C.k(t, 0, 16)), up = C.inn(C.k(t, 130, 146));
    const sway = t >= 16 ? Math.round(C.swing(t - 16, 34, 26) * 6) : 0;
    const W = 212, H = 50, sx = 160 - W / 2 + sway, sy = Math.round(54 - (1 - drop) * 120 - up * 140 + (t >= 16 && t < 22 ? 2 : 0));
    if (sy + H + 40 < OY) return;
    const g = D.g; g.save(); g.beginPath(); g.rect(0, OY, SW, SH - OY); g.clip();
    // Kurobane the bailiff swoops across the treetops after her, behind the sign
    if (t > 56 && t < 130) { const k = (t - 56) / 74, x = Math.round(330 - k * 380), y = Math.round(sy - 34 + Math.sin(k * Math.PI) * 14); D.spr('tg_fly' + ((t >> 2) & 1), x, y, { s: 2, flip: true }); if (k > 0.15 && k < 0.5) D.text('KAAA!', x + 24, y - 6, 'p', { a: 'c', sh: '1' }); }
    // the vines, with leaves
    for (const vx of [sx + 26, sx + W - 27]) {
      const x0 = vx - sway; for (let y = OY; y < sy + 2; y++) { const x = Math.round(x0 + (vx - x0) * (y - OY) / Math.max(1, sy - OY)); D.rect(x, y, 2, 1, (y >> 2) & 1 ? 'i' : 'h'); if (y % 11 === 0) { D.rect(x + 2, y - 1, 4, 2, 'g'); D.px(x + 5, y - 2, 'h'); } if (y % 11 === 6) { D.rect(x - 4, y, 4, 2, 'h'); D.px(x - 5, y + 1, 'g'); } }
    }
    // the board: three planks with grain, nails, a bamboo frame
    D.rect(sx + 3, sy + 3, W, H, '0');
    for (let i = 0; i < 3; i++) { const py = sy + 4 + i * 14; D.rect(sx, py, W, 13, i === 1 ? 'c' : 'd'); D.rect(sx, py, W, 1, 'b'); D.rect(sx, py + 13, W, 1, 'f'); for (let k = 0; k < 5; k++) { const gx = sx + 10 + ((i * 53 + k * 41) % (W - 30)); D.rect(gx, py + 3 + (k % 3) * 3, 12 + (k * 7) % 10, 1, 'e'); } }
    for (const by of [sy, sy + H - 4]) { D.rect(sx - 4, by, W + 8, 4, 'h'); D.rect(sx - 4, by, W + 8, 1, 'g'); D.rect(sx - 4, by + 3, W + 8, 1, 'i'); for (let x = sx + 8; x < sx + W; x += 26) D.rect(x, by, 1, 4, 'j'); }
    for (const bx of [sx - 4, sx + W]) { D.rect(bx, sy, 4, H, 'h'); D.rect(bx, sy, 1, H, 'g'); D.rect(bx + 3, sy, 1, H, 'i'); }
    for (const [nx, ny] of [[sx + 6, sy + 8], [sx + W - 7, sy + 8], [sx + 6, sy + H - 10], [sx + W - 7, sy + H - 10]]) { D.rect(nx - 1, ny - 1, 3, 3, '9'); D.px(nx - 1, ny - 1, '8'); }
    // the stage number hops on
    if (S.round > 1) D.text('ROUND ' + S.round, 160 + sway, sy + 6, 'l', { a: 'c', sh: 'e' });
    const head = 'STAGE ' + C.num(S), sty = { s: 3, sp: head.length > 7 ? -2 : 0, fill: ['7', 'D', 'D', 'a', 'a', 'G', 'b'], ol: 'f', sh: 'e', sd: 2, a: 'c' };
    C.big(head, 160 + sway, sy + (S.round > 1 ? 16 : 14), Object.assign(sty, { fx: i => { const k = C.k(t, 14 + i * 4, 24 + i * 4); return k <= 0 ? { hide: 1 } : k < 1 ? { dx: -(1 - k) * 18, dy: -Math.sin(k * Math.PI) * 14 } : null; } }));
    // the name plank, a beat behind the big sign
    if (t > 30) {
      const s2 = t >= 34 ? Math.round(C.swing(t - 34, 30, 22) * 8) : 0, nw = D.tw(def.name) + 20, ny = sy + H + 10 + Math.round((1 - C.out(C.k(t, 30, 40))) * -12), nx = 160 - (nw >> 1) + sway + s2;
      for (const rx of [nx + 6, nx + nw - 7]) for (let y = sy + H; y < ny; y++) D.px(rx + Math.round((sway - (sway + s2)) * (ny - y) / 14), y, (y & 1) ? 'F' : 'E');
      D.rect(nx + 2, ny + 2, nw, 13, '0'); D.rect(nx, ny, nw, 13, 'e'); D.rect(nx, ny, nw, 1, 'd'); D.rect(nx, ny + 12, nw, 1, 'f');
      D.text(def.name, nx + (nw >> 1), ny + 3, 'l', { a: 'c', sh: 'f' });
    }
    // Tsukimi climbing the left vine
    if (t > 20) { const k = C.k(t, 20, 120), vx = sx + 27 - Math.round(sway * 0.3), vy = Math.round(sy - 18 - k * 14); D.spr((t >> 3) & 1 ? 'py_climb0' : 'py_climb1', vx - 8, vy); }
    g.restore();
    // the Mochi King's word, on a dark band
    if (t > 50 && t < 132) {
      const by = 150, bh = ja ? 40 : 30;
      D.rect(0, by, SW, bh, '0'); D.rect(0, by, SW, 1, 'h'); D.rect(0, by + bh - 1, SW, 1, 'h');
      if (ja) { const q = S.round > 1 && S.stage === 0 ? String(S.round).replace(/\d/g, d => JA.digits[d]) + JA.round : JA.quotes[S.stage % JA.quotes.length]; this.jtext(C.type(q, t - 50, 0.5), 160, by + 4, 'p', { a: 'c' }); if (t > 90) this.jtext(JA.sig, 312, by + 22, '8', { a: 'r' }); }
      else { const q = S.round > 1 && S.stage === 0 ? 'ROUND ' + S.round + ': THE INTEREST HAS GROWN.' : QUOTES[S.stage % QUOTES.length]; D.text(C.type(q, t - 50, 0.8), 160, by + 6, 'p', { a: 'c' }); if (t > 96) D.text('- MOCHI KING', 312, by + 18, '8', { a: 'r' }); }
    }
  },
  // ---- the screens between stages (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // built from the stage card's jungle pieces — a plank board in a bamboo frame on two vines, name planks on ropes
  // a vine from the top of the playfield down to (x, y), leaning from x0 at the top; leaves every few pixels
  vine(x0, x, y) {
    for (let yy = OY; yy < y; yy++) { const xx = Math.round(x0 + (x - x0) * (yy - OY) / Math.max(1, y - OY)); D.rect(xx, yy, 2, 1, (yy >> 2) & 1 ? 'i' : 'h'); if (yy % 11 === 0) { D.rect(xx + 2, yy - 1, 4, 2, 'g'); D.px(xx + 5, yy - 2, 'h'); } if (yy % 11 === 6) { D.rect(xx - 4, yy, 4, 2, 'h'); D.px(xx - 5, yy + 1, 'g'); } }
  },
  // the board: planks with grain in a bamboo frame, nailed at the corners (drawn at x, y: callers may translate/rotate)
  plankBoard(sx, sy, W, H, seed) {
    D.rect(sx + 3, sy + 3, W, H, '0');
    const n = Math.max(1, Math.round((H - 8) / 14)), ph = (H - 8) / n;
    for (let i = 0; i < n; i++) { const py = Math.round(sy + 4 + i * ph), h = Math.round(sy + 4 + (i + 1) * ph) - py - 1; D.rect(sx, py, W, h, (i + seed) % 2 ? 'c' : 'd'); D.rect(sx, py, W, 1, 'b'); D.rect(sx, py + h, W, 1, 'f'); for (let k = 0; k < 5; k++) { const gx = sx + 10 + ((i * 53 + k * 41 + seed * 17) % Math.max(1, W - 30)); D.rect(gx, py + 3 + (k % 3) * 3, 12 + (k * 7) % 10, 1, 'e'); } }
    for (const by of [sy, sy + H - 4]) { D.rect(sx - 4, by, W + 8, 4, 'h'); D.rect(sx - 4, by, W + 8, 1, 'g'); D.rect(sx - 4, by + 3, W + 8, 1, 'i'); for (let x = sx + 8; x < sx + W; x += 26) D.rect(x, by, 1, 4, 'j'); }
    for (const bx of [sx - 4, sx + W]) { D.rect(bx, sy, 4, H, 'h'); D.rect(bx, sy, 1, H, 'g'); D.rect(bx + 3, sy, 1, H, 'i'); }
    for (const [nx, ny] of [[sx + 6, sy + 8], [sx + W - 7, sy + 8], [sx + 6, sy + H - 10], [sx + W - 7, sy + H - 10]]) { D.rect(nx - 1, ny - 1, 3, 3, '9'); D.px(nx - 1, ny - 1, '8'); }
  },
  // a small plank on two cords, hung from y0 (the cords lean with sw)
  namePlank(cx, y0, y, txt, c, sw) {
    const nw = D.tw(txt) + 20, nx = Math.round(cx - nw / 2 + sw);
    for (const rx of [nx + 6, nx + nw - 7]) for (let yy = y0; yy < y; yy++) D.px(rx - Math.round(sw * (y - yy) / Math.max(1, y - y0)), yy, (yy & 1) ? 'F' : 'E');
    D.rect(nx + 2, y + 2, nw, 13, '0'); D.rect(nx, y, nw, 13, 'e'); D.rect(nx, y, nw, 1, 'd'); D.rect(nx, y + 12, nw, 1, 'f');
    D.text(txt, nx + (nw >> 1), y + 3, c || 'l', { a: 'c', sh: 'f' });
  },
  // the Mochi King's vermilion seal (as in PETTANTAN!), slammed down as k goes 0 → 1
  sealRound(cx, cy, r, words, k, rot) {
    const K = BBCard, g = D.g, sc = 1 + (1 - k) * 1.3;
    g.save(); g.translate(cx, cy); g.rotate(rot || -0.18); g.scale(sc, sc); if (k < 1) g.globalAlpha = 0.55;
    K.disc(0, 0, r, 'D'); K.ring(0, 0, r, 'q'); K.ring(0, 0, r - 1, 'q'); K.ring(0, 0, r - 4, 'q');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2; D.px(Math.cos(a) * (r - 2.5), Math.sin(a) * (r - 2.5), 'q'); }
    words.forEach((w, i) => D.text(w, 0, -words.length * 5 + i * 10 + 1, 'q', { a: 'c', sh: false }));
    g.restore();
  },
  leaves(t, n, seed) { for (let i = 0; i < n; i++) { const x = (i * 71 + seed * 13 + Math.sin(t / 17 + i) * 14 + t * 0.2) % 330 - 5, y = OY + (i * 43 + t * (0.6 + (i % 3) * 0.25)) % (SH - OY); D.rect(x, y, 3, 2, i % 3 ? 'h' : 'g'); D.px(x + ((t >> 3) + i & 1 ? 3 : -1), y + 1, 'i'); } },
  // STAGE CLEAR: the moon mochi shines up behind the treetops, the board drops in on its vines and STAGE CLEAR hops on letter by
  // letter; Tsukimi climbs up and cheers on top, the bonus plank is counted into the score and the king's seal says PAID
  drawClear() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    K.dim(SW, SH, '1', 11 * K.k(t, 6, 26), OY, SH);
    if (t < 20) return;
    // the moon mochi, rising behind
    const mk = K.out(K.k(t, 20, 60)), my = Math.round(150 - mk * 90);
    K.disc(160, my, 40, '2'); K.disc(160, my, 34, '3'); K.disc(160, my, 28, 'E'); K.disc(158, my - 2, 26, 'D');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.01, r0 = 44 + ((t + i * 5) % 20) * 0.6; if ((t + i) % 3) D.rect(160 + Math.cos(a) * r0, my + Math.sin(a) * r0, 2, 2, 'm'); }
    g.save(); g.beginPath(); g.rect(0, OY, SW, SH - OY); g.clip();
    const drop = K.out(K.k(t, 30, 46)), sway = t >= 46 ? Math.round(K.swing(t - 46, 34, 26) * 6) : 0;
    const W = 236, H = 42, sx = 160 - W / 2 + sway, sy = Math.round(74 - (1 - drop) * 120);
    for (const vx of [sx + 26, sx + W - 27]) this.vine(vx - sway, vx, sy + 2);
    this.plankBoard(sx, sy, W, H, 1);
    const sty = { s: 2, fill: ['7', 'D', 'D', 'a', 'a', 'G', 'b'], ol: 'f', sh: 'e', sd: 2, a: 'c' };
    K.big('STAGE CLEAR', 160 + sway, sy + 14, Object.assign(sty, { fx: i => { const k = K.k(t, 44 + i * 3, 54 + i * 3); return k <= 0 ? { hide: 1 } : k < 1 ? { dx: -(1 - k) * 14, dy: -Math.sin(k * Math.PI) * 12 } : null; } }));
    // Tsukimi climbs the left vine and sits on the board, cheering
    if (t > 50) { const k = K.k(t, 50, 110); if (k < 1) D.spr((t >> 3) & 1 ? 'py_climb0' : 'py_climb1', sx + 18, Math.round(sy + 30 - k * 46)); else D.spr((t >> 4) & 1 ? 'py_cheer' : 'py_stand', sx + 40, sy - 15); }
    // the bonus plank, a beat behind
    if (t > 80) {
      const s2 = t >= 84 ? Math.round(K.swing(t - 84, 30, 22) * 8) : 0, ny = sy + H + 10 + Math.round((1 - K.out(K.k(t, 80, 90))) * -12);
      this.namePlank(160 + sway, sy + H, ny, 'BONUS ' + D.num(Math.max(0, S.bonus), 5), S.bonus > 0 ? 'l' : 'E', s2);
      if (S.clearT) { this.namePlank(160 + sway, ny + 13, ny + 28, 'SCORE ' + D.num(S.score, 7), 'D', Math.round(K.swing(t - S.clearT, 28, 20) * 6)); this.sealRound(160 + sway + 80, ny + 24, 15, ['PAID'], K.k(t, S.clearT, S.clearT + 6), 0.2); }
    }
    if (t > 46) this.leaves(t, 10, 3);
    // Kurobane, beaten again: stamps his feet by the board, then gives up and flaps off, shedding feathers
    if (t > 70) {
      const fly = Math.max(0, t - 160), bx = 258 + fly * 2, by = 164 - (fly ? fly * 2 + fly * fly * 0.04 : Math.abs(Math.sin(t / 5)) * 4 | 0);
      if (by > -50) D.spr(fly ? 'tg_fly' + ((t >> 2) & 1) : 'tg_angry', Math.round(bx), Math.round(by), { s: 2, flip: !fly });
      if (!fly && (t >> 4) & 1) D.text('GRRR!', 282, 150, 'p', { a: 'c', sh: '1' });
      if (fly) for (let i = 0; i < 4; i++) { const ft = fly - i * 7; if (ft > 0) D.rect(Math.round(270 + i * 9 + Math.sin(ft / 6 + i) * 6), Math.round(150 + ft * 0.6), 4, 2, i & 1 ? '3' : '4'); }
    }
    g.restore();
  },
  // CONTINUE? (こあ 2026-12-12「幕間は物語に沿った動きのある演出に」): Tsukimi dangles on one vine over the Mochi King's mortar.
  // Kurobane the bailiff, perched on the branch it is tied to, pecks a strand through every second (the countdown's tick);
  // the king waits by the mortar with his kine and lifts it high once three seconds are left. The board asks, YES / NO
  // hang from a branch
  drawContinue() {
    const S = this.S, t = S.t, K = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, g = D.g;
    K.dim(SW, SH, '1', Math.min(13, t / 1.5), OY, SH);
    g.save(); g.beginPath(); g.rect(0, OY, SW, SH - OY); g.clip();
    const drop = K.out(K.k(t, 0, 14)), sway = t >= 14 ? Math.round(K.swing(t - 14, 34, 26) * 4) : 0;
    const W = 176, H = 76, sx = 160 - W / 2 + sway, sy = Math.round(30 - (1 - drop) * 110);
    for (const vx of [sx + 24, sx + W - 25]) this.vine(vx - sway, vx, sy + 2);
    this.plankBoard(sx, sy, W, H, 0);
    K.big('CONTINUE?', 160 + sway, sy + 9, { s: 2, fill: ['7', 'D', 'D', 'a', 'a', 'G', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
    const late = n <= 3, pop = f < 0.1 ? 1 - f / 0.1 : 0;
    K.big(String(n), 160 + sway, sy + 30 - Math.round(pop * 4), { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['g', 'g', 'h', 'h', 'h', 'i', 'i'], hi: late ? 't' : 'l', ol: 'k', ol2: late ? 'D' : 'D', sh: '0', sd: 2, a: 'c' });
    // the story: Kurobane pecks one strand of Tsukimi's vine through every second, the Mochi King waits under her with his kine
    const peck = f < 0.16 ? f / 0.16 : 0;
    this.perch(t, n, peck, -1);
    this.kingMortar(t, late ? 0.62 + Math.sin(t / 5) * 0.06 : 0.3, null, 0);
    const hx = 44 + Math.sin(t / 22) * 5, quake = late && (t >> 2) & 1 ? 1 : 0;
    this.dangle(48, 70, Math.round(hx - 20 + quake), 126, (t >> 4) & 1 ? 'py_hang0' : 'py_hang1');
    if (late) for (let i = 0; i < 2; i++) { const k = ((t + i * 20) % 40) / 40; D.rect(Math.round(hx - 20 - i * 22 + i * 40 + k * (i ? 6 : -6)), Math.round(124 + k * 14), 2, 3, 'x'); }
    if (n <= 3 && t % 60 < 40) D.text(n <= 1 ? 'EEK!' : '!', Math.round(hx + 14), 112, 'p', { a: 'c', sh: '1' });
    // the branch with YES / NO
    const ry = 128; D.rect(84, ry, 152, 3, 'e'); D.rect(84, ry, 152, 1, 'd'); D.rect(232, ry - 4, 6, 3, 'h'); D.rect(80, ry + 1, 6, 3, 'h');
    [['YES', 128], ['NO', 192]].forEach(([w, x], i) => {
      const on = cs === i, sw = on ? Math.round(Math.sin(t / 7) * 2) : 0;
      this.namePlank(x, ry + 3, ry + 12 + (on ? 2 : 0), w, on ? 'l' : '8', sw);
      if (on && (t >> 3) & 1) D.text('>', x - 26 + sw, ry + 17, 'l', { sh: 'f' });
    });
    D.text('CREDIT ' + BB.contN(S), 278, 222, 'g', { a: 'c', sh: 'k' });
    g.restore();
  },
  // ---- the story pieces of CONTINUE? / GAME OVER ----
  // the branch at the top left, the vine's knot on it, and Kurobane perched beside it. strands: what is left of the vine
  // under his beak (9 → 0); peck 0..1 is one peck; snap >= 0: frames since the vine gave way (a stub swings from the knot)
  perch(t, strands, peck, snap, away) {
    const kx = 48, ky = 64;
    D.rect(-2, ky - 4, 64, 5, '1'); D.rect(-2, ky - 4, 62, 4, 'e'); D.rect(-2, ky - 4, 62, 1, 'd'); D.rect(56, ky - 7, 2, 4, 'e'); D.rect(58, ky - 9, 4, 2, 'h'); D.rect(10, ky, 5, 2, 'h'); D.px(14, ky + 2, 'g');
    D.rect(kx - 3, ky - 4, 7, 5, 'i'); D.rect(kx - 2, ky - 3, 5, 3, 'h'); D.px(kx - 1, ky - 3, 'g');   // the knot
    if (snap >= 0) {   // the stub left on the knot, swinging, its frayed end shedding fibres
      const a = Math.sin(snap / 5) * 0.5 * Math.max(0.2, 1 - snap / 60);
      for (let i = 0; i < 10; i++) D.rect(Math.round(kx + Math.sin(a) * i), ky + 1 + Math.round(Math.cos(a) * i), 2, 1, (i >> 1) & 1 ? 'i' : 'h');
      for (let i = 0; i < 3; i++) D.px(Math.round(kx + Math.sin(a) * 10) + i - 1, ky + 11 + (i & 1), 'g');
    }
    // the frayed bit under the knot: two strands → one → a few threads
    else if (strands < 9) for (let y = ky + 1; y < ky + 7; y++) { const thin = strands <= 3 ? (y + (t >> 2)) & 1 : 0; D.rect(kx + (strands <= 6 ? 1 : 0) - thin, y, strands <= 6 ? 1 : 2, 1, strands <= 3 ? 'g' : 'h'); if (strands <= 6 && y % 2) { D.px(kx - 1, y, 'g'); D.px(kx + 3, y + 1, 'g'); } }
    // Kurobane: leans in and jabs at the knot with his long nose
    const jab = peck > 0 ? Math.sin(peck * Math.PI) : 0, bx = Math.round(-6 + jab * 8), by = Math.round(ky - 49 + jab * 6);
    if (!away) D.spr(jab > 0.3 ? 'tg_throw' : snap >= 0 && snap < 50 ? 'tg_angry' : 'tg_idle' + ((t >> 4) & 1), bx, by, { s: 2 });
    if (peck > 0 && peck < 0.8) { for (let i = 0; i < 4; i++) { const k = peck * 1.2; D.px(kx + 2 + i * 2 + k * (4 + i * 3), ky + 3 - k * (6 - i * 3) + k * k * 10, i & 1 ? 'h' : 'g'); } D.text(strands > 0 ? 'PECK!' : 'SNAP!', kx - 22, ky + 8 - Math.round(peck * 6), strands > 0 ? 'D' : 'p', { a: 'c', sh: '1' }); }
  },
  // Tsukimi hanging (at 2x) from a vine that runs down from (x0, y0) to her paws
  dangle(x0, y0, px, py, spr) {
    const hx = px + 16;
    for (let y = y0; y < py + 6; y++) { const x = Math.round(x0 + (hx - x0) * (y - y0) / Math.max(1, py + 6 - y0)); D.rect(x, y, 2, 1, (y >> 2) & 1 ? 'i' : 'h'); if (y % 13 === 0) { D.rect(x + 2, y - 1, 4, 2, 'g'); D.px(x + 5, y - 2, 'h'); } }
    D.spr(spr, px, py, { s: 2 });
  },
  // the Mochi King by his mortar at the bottom left, the kine in his paws at angle ang (0 = upright, -1.62 = on the mortar);
  // mochi: what is in the mortar (null = a lump of mochi, else a function that draws it); laugh: he shakes with it
  kingMortar(t, ang, mochi, laugh) {
    const ux = 18, uy = 204, kx = 70, ky = 168 + (laugh ? Math.round(Math.abs(Math.sin(t / 3)) * -3) : (t >> 4) & 1);
    D.spr('king' + (laugh ? (t >> 2) & 1 : (t >> 4) & 1), kx, ky, { s: 2, flip: true });
    if (mochi) mochi(); else D.spr('usu_mochi', ux + 6, uy - 8, { s: 2 });
    D.spr('usu', ux, uy, { s: 2 });
    const g = D.g, px = 81, py = 188, L = 30;
    g.save(); g.translate(px, py); g.rotate(ang);
    D.rect(-1, -L, 3, L + 6, '1'); D.rect(0, -L, 1, L + 6, 'c'); D.spr('kine', -10, -L - 9);
    g.restore();
    D.spr('paw', px - 5, py - 3); D.spr('paw', px - 3, py + 3);
  },
  // GAME OVER (the punch line of CONTINUE?): Kurobane's last peck snaps the vine, Tsukimi drops straight into the mortar, and the
  // king pounds her — PETTAN! TATAN! PETTAN! — into a rabbit-eared mochi. Kurobane slaps the contract down with an UNPAID seal,
  // the GAME OVER board drops in on its vines
  drawOver() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    K.dim(SW, SH, '1', Math.min(13, 6 + t / 2), OY, SH);
    // the pounding: wind up, then three blows 24 frames apart
    const HIT = [42, 66, 90], down = -1.62;
    let ang = 0.3 + K.k(t, 24, 38) * 0.5, hits = 0, shake = 0;
    for (const h of HIT) {
      if (t >= h - 6 && t < h + 18) { const p = t - (h - 6); ang = p < 6 ? 0.8 + (down - 0.8) * K.inn(p / 6) : p < 9 ? down : down + (0.8 - down) * K.out(K.k(p, 9, 18)); }
      if (t >= h) hits++;
      if (t >= h && t < h + 5) shake = (t & 1) ? 2 : -2;
    }
    if (t >= HIT[2] + 18) ang = 0.8 - K.out(K.k(t, HIT[2] + 18, HIT[2] + 34)) * 0.5;
    g.save(); g.beginPath(); g.rect(0, OY, SW, SH - OY); g.clip(); g.translate(0, shake);
    const snap = 6, peck = t < 10 ? t / 10 : 0;
    this.perch(t, 0, peck, t >= snap ? t - snap : -1, t >= 100);
    // Tsukimi drops into the mortar, the cut vine falling with her
    const x0 = 24, fall = Math.max(0, t - snap), py = Math.min(184, 126 + 0.35 * fall * fall), land = 126 + 0.35 * fall * fall >= 184;
    const flat = () => {
      if (!hits) { D.spr('py_ouch', x0 + 2, py + (land ? Math.round(Math.sin(t) * 1) : 0), { s: 2, rot: land ? 0 : fall * 0.12 }); if (land) D.spr('stars', x0 + 12, 172 - ((t >> 3) & 1)); return; }
      // pounded flat: a mochi with two rabbit ears poking out, flopping lower after each blow, stars circling
      const ux = 22, uy = 198, ear = [16, 12, 8][Math.min(2, hits - 1)], fl = Math.round(Math.sin(t / 4) * 1);
      for (const [ex, lean] of [[ux + 12, -1], [ux + 28, 1]]) for (let i = 0; i < ear; i++) { const xx = ex + Math.round(lean * i * (hits > 1 ? 0.7 : 0.3)) + (i > ear - 4 ? fl * lean : 0), top = i === ear - 1; D.rect(xx - 1, uy - i, 6, 1, '1'); if (!top) { D.rect(xx, uy - i, 4, 1, '7'); if (i > 1 && i < ear - 2) D.rect(xx + 1, uy - i, 2, 1, 's'); } }
      // the slab: a rabbit pounded flat, dizzy eyes and a pink nose
      D.rect(ux + 1, uy - 1, 42, 8, '1'); D.rect(ux, uy + 1, 44, 5, '1'); D.rect(ux + 2, uy, 40, 6, '7'); D.rect(ux + 1, uy + 2, 42, 3, '7'); D.rect(ux + 3, uy, 36, 1, 'D');
      for (const ex of [ux + 14, ux + 26]) { D.px(ex, uy + 1, '1'); D.px(ex + 2, uy + 1, '1'); D.px(ex + 1, uy + 2, '1'); D.px(ex, uy + 3, '1'); D.px(ex + 2, uy + 3, '1'); }
      D.rect(ux + 20, uy + 3, 3, 1, 's'); D.rect(ux + 9, uy + 3, 2, 1, 's'); D.rect(ux + 32, uy + 3, 2, 1, 's');
      const a = t / 6; for (let i = 0; i < 3; i++) D.spr('stars', ux + 18 + Math.round(Math.cos(a + i * 2.1) * 18), uy - 22 + Math.round(Math.sin(a + i * 2.1) * 4));
    };
    if (!land) { const hx = x0 + 18; for (let y = Math.max(OY, Math.round(py - 30)); y < py + 6; y++) D.rect(hx + Math.round(Math.sin(y / 6) * 2), y, 2, 1, (y >> 2) & 1 ? 'i' : 'h'); D.spr('py_ouch', x0, py, { s: 2, rot: fall * 0.12 }); }
    this.kingMortar(t, ang, land ? flat : null, t >= HIT[2] + 20);
    if (land && t < HIT[0]) D.text('PLOP!', 42, 160 - Math.round(K.out(K.k(t, 26, 40)) * 6), 'D', { a: 'c', sh: '1' });
    HIT.forEach((h, i) => { if (t >= h && t < h + 30) { const k = (t - h) / 30; D.text(['PETTAN!', 'TATAN!', 'PETTAN!'][i], 64 + i * 6, Math.round(150 - k * 16), i === 1 ? 'm' : 'D', { a: 'c', s: k < 0.15 ? 2 : 1, sh: '1' }); for (let j = 0; j < 6; j++) { const a = j * 1.05 + i, r = 8 + k * 26; if (k < 0.6) D.px(42 + Math.cos(a) * r, 196 + Math.sin(a) * r * 0.5, j & 1 ? '7' : 'E'); } } });
    if (t >= HIT[2] + 24 && t < HIT[2] + 90) D.text((t >> 3) & 1 ? 'MOCHI-MOCHI!' : 'HO HO HO!', 186, 190, 'p', { a: 'c', sh: '1' });
    // Kurobane glides down with the contract and slaps it on the ground; the king's seal comes down on it
    if (t >= 100) {
      const k = K.inn(K.k(t, 100, 128)), cx = Math.round(-6 + k * 250), cy = Math.round(16 + k * 162 - Math.sin(k * Math.PI) * 40);
      if (t < 128) { D.spr('contract', cx + 6, cy + 30); D.spr('tg_fly' + ((t >> 2) & 1), cx + 6, cy - 14, { s: 2 }); }
      else {
        const up = t - 128; D.spr('contract', 250, 186);
        if (up < 40) D.spr('tg_fly' + ((t >> 2) & 1), 256 + up * 2, 170 - up * 4 - 30, { s: 2 });
        if (t > 134) this.sealRound(282, 206, 16, ['DEBT'], K.k(t, 134, 140), -0.25);
      }
    }
    // the board drops in on its vines
    const W = 200, H = 46, sway = t >= 76 ? Math.round(K.swing(t - 76, 34, 26) * 5) : 0, sx = 160 - W / 2 + sway + 20, sy = Math.round(58 - (1 - K.out(K.k(t, 60, 76))) * 130);
    if (t > 56) { for (const vx of [sx + 26, sx + W - 27]) this.vine(vx - sway, vx, sy + 2); this.plankBoard(sx, sy, W, H, 1); K.big('GAME OVER', sx + W / 2, sy + 15, { s: 2, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', sh: 'e', sd: 2, a: 'c' }); }
    if (t > 150) D.text('POUNDED INTO MOCHI...', 180, 116, (t >> 5) & 1 ? 'E' : '8', { a: 'c', sh: '1' });
    if (S.score > 0 && t > 150) D.text('SCORE ' + D.num(S.score), 180, 130, '7', { a: 'c', sh: '1' });
    g.restore();
  },
  // THE END: a night jungle under the full moon, fireflies; THE END on the board, Tsukimi swinging across on a vine
  drawTheEnd() {
    const S = this.S, t = S.t, K = BBCard, g = D.g;
    D.rect(0, 0, 320, 240, '1'); K.dim(320, 240, '2', 9, 0, 140);
    for (let i = 0; i < 50; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 140; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    K.disc(236, 62, 40, '2'); K.disc(236, 62, 34, '3'); K.disc(236, 62, 28, 'E'); K.disc(234, 60, 26, 'D'); K.disc(226, 52, 5, 'E'); K.disc(244, 70, 4, 'E');
    // bamboo and canopy silhouettes
    for (let i = 0; i < 9; i++) { const x = 6 + i * 38 + (i * 13) % 11, h = 120 + (i * 29) % 60; D.rect(x, SH - h, 5, h, 'k'); for (let y = SH - h + 10; y < SH; y += 18) D.rect(x - 1, y, 7, 1, 'j'); }
    for (let x = 0; x < SW; x += 2) { const y = 196 + Math.round(Math.sin(x / 13) * 5 + Math.sin(x / 5) * 2); D.rect(x, y, 2, SH - y, 'k'); }
    for (let i = 0; i < 16; i++) { const x = (i * 59 + Math.sin(t / 30 + i) * 20 + 400) % 320, y = 120 + (i * 37) % 80 + Math.sin(t / 19 + i * 2) * 8; if (((t >> 3) + i) % 5) { D.px(x, y, 'g'); if (((t >> 3) + i) % 5 === 1) { D.px(x - 1, y, 'h'); D.px(x + 1, y, 'h'); D.px(x, y - 1, 'h'); D.px(x, y + 1, 'h'); } } }
    // Tsukimi swinging on a long vine from the top
    const a = Math.sin(t / 34) * 0.7, px = 70 + Math.sin(a) * 100, py = -10 + Math.cos(a) * 100;
    for (let i = 0; i < 40; i++) { const u = i / 40; D.rect(70 + (px - 70) * u, -10 + (py + 10) * u, 2, 3, i & 1 ? 'h' : 'i'); }
    D.spr((t >> 4) & 1 ? 'py_hang0' : 'py_hang1', px - 7, py - 2);
    // on the moon, in silhouette (the moon rabbit's place, taken over): Kurobane pounds the king, a lump of mochi in the mortar
    { const ph = t % 48, ang = ph < 8 ? 0.7 - K.inn(ph / 8) * 2.3 : ph < 12 ? -1.6 : -1.6 + K.out(K.k(ph, 12, 48)) * 2.3, ux = 212, uy = 76;
      g.save(); g.translate(ux + 12, uy + 2); g.scale(1, ph >= 8 && ph < 14 ? 0.7 : 1); D.spr('king' + ((t >> 4) & 1), -12, -14, { s: 0.75, tint: '3' }); g.restore();
      D.spr('usu', ux, uy, { tint: '3' }); D.spr('tg_idle0', 238, 54, { flip: true, tint: '3' });
      g.save(); g.translate(244, 68); g.rotate(ang); D.rect(-1, -18, 2, 20, '3'); D.rect(-7, -24, 14, 7, '3'); g.restore();
      if (ph >= 8 && ph < 26) D.text(((t / 48) | 0) & 1 ? 'TATAN!' : 'PETTAN!', 196, 30 - ((ph - 8) >> 2), 'E', { a: 'c', sh: '2' }); }
    // the board
    const drop = K.out(K.k(t, 10, 26)), sway = t >= 26 ? Math.round(K.swing(t - 26, 34, 26) * 5) : 0, W = 176, H = 46, sx = 160 - W / 2 + sway, sy = Math.round(118 - (1 - drop) * 140);
    for (const vx of [sx + 24, sx + W - 25]) { const x0 = vx - sway; for (let yy = 0; yy < sy + 2; yy++) { const xx = Math.round(x0 + (vx - x0) * yy / Math.max(1, sy)); D.rect(xx, yy, 2, 1, (yy >> 2) & 1 ? 'i' : 'h'); if (yy % 11 === 0) D.rect(xx + 2, yy - 1, 4, 2, 'g'); if (yy % 11 === 6) D.rect(xx - 4, yy, 4, 2, 'h'); } }
    this.plankBoard(sx, sy, W, H, 0);
    K.big('THE END', 160 + sway, sy + 12, { s: 3, sp: -1, fill: ['7', 'D', 'D', 'a', 'a', 'G', 'b'], ol: 'f', sh: 'e', sd: 2, a: 'c', fx: i => { const k = K.k(t, 24 + i * 4, 34 + i * 4); return k <= 0 ? { hide: 1 } : k < 1 ? { dy: -Math.sin(k * Math.PI) * 12 } : null; } });
    if (t > 60) { const s2 = Math.round(K.swing(t - 60, 30, 22) * 6); this.namePlank(160 + sway, sy + H, sy + H + 10, 'THANK YOU FOR PLAYING!', 'l', s2); this.namePlank(160 + sway, sy + H + 23, sy + H + 32, 'SCORE ' + D.num(S.score), 'D', s2); }
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0');
    D.text('SELECT MODE', 160, 22, 'm', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'GENTLE YOKAI - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'UP TO 2'], ['ARCADE', 'NO CONTINUE', '+ KASA-OBAKE'], ['TUTORIAL', 'LEARN BY PLAYING', TUT.length + ' SHORT LESSONS']];
    rows.forEach((r, i) => {
      const y = 42 + i * 42, on = S.sel === i;
      D.rect(48, y, 224, 38, on ? '2' : '0'); D.frame(48, y, 224, 38, on ? 'm' : '9');
      D.spr(on ? ((t >> 4) & 1 ? 'py_hang0' : 'py_hang1') : 'py_stand', 58, y + 11);
      D.text(r[0], 84, y + 5, on ? 'm' : '8', { s: 2 }); D.text(r[1], 84, y + 21, on ? 'x' : '9'); D.text(r[2], 84, y + 29, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 212, '8', { a: 'c' });
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  drawBonusTitle() {
    const S = this.S, B0 = S.bon;
    D.rect(40, 70, 240, 100, '0'); D.frame(40, 70, 240, 100, 'm');
    if (S.mode === 'bintro') {
      if (S.t > 10) { D.text('BONUS STAGE', 160, 80, 'm', { a: 'c', s: 2 }); D.text(BONUS.name, 160, 102, '7', { a: 'c' }); }
      if (S.t > 40) { D.text('TAKE EVERY DANGO!', 160, 120, 'x', { a: 'c' }); D.text('FALL IN OR TIME UP = END', 160, 136, '8', { a: 'c' }); }
      return;
    }
    const tx = B0.res === 'perfect' ? 'PERFECT!' : B0.res === 'miss' ? 'SPLASH!' : 'TIME UP';
    D.text(tx, 160, 82, B0.res === 'perfect' ? 'm' : 'p', { a: 'c', s: 2 });
    if (S.t > 40) D.text(B0.n + ' DANGO x ' + BONUS_DANGO + ' = ' + B0.n * BONUS_DANGO, 160, 118, '7', { a: 'c' });
    if (S.t > 70 && B0.res === 'perfect') D.text('PERFECT BONUS ' + BONUS_PERFECT, 160, 136, 'm', { a: 'c' });
  },
  /* ---- the story ---- */
  ja() { return this.lang === 'ja' && window.TatanJP; },
  storyLines(pn) { return this.ja() ? JA[pn.sc] : pn.l; },
  jw(str, sc) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w * (sc || 1); },
  jtext(str, x, y, c, o) {
    o = o || {}; const sc = o.s || 1, w = this.jw(str, sc), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    const layers = o.layers || [['0', 1, 1], [c, 0, 0]];
    for (const ch of str) {
      const half = ch.charCodeAt(0) < 128, hx = TatanJP.g[ch];   // ASCII (digits, key letters): half-width glyphs at the kana's height (こあ2 2026-12-13「矢印・Zなどの大きさを揃える」)
      if (half && !hx) { D.text(ch, x0, y + 4 * sc, c, { s: sc }); x0 += 8 * sc; continue; }
      if (hx) for (const [col, dx, dy, clip] of layers) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < (clip || 16); r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b * sc + dx, y + r * sc + dy, sc, sc); }
      }
      x0 += (half ? 8 : 16) * sc;
    }
  },
  storyPanel() { const S = this.S; return S.mode === 'opening' ? OPENING[S.sp] : ENDING[S.sp]; },
  stepStory() {
    const S = this.S, pn = this.storyPanel(), full = this.storyLines(pn).join('').length * 2 + 20, a = IN.p('a');
    const list = S.mode === 'opening' ? OPENING : ENDING;
    if (IN.p('st') && S.t > 10) { if (S.mode === 'opening') this.toFirstStage(); else this.startBonus(); return; }
    if ((a && S.t > full) || S.t > full + 220) { S.sp++; S.t = 0; if (S.sp >= list.length) { if (S.mode === 'opening') this.toFirstStage(); else this.startBonus(); } return; }
    if (a && S.t < full) S.t = full;
    if (S.mode === 'ending' && S.sp === 0 && S.t === 70) { Chip.sfx('bonk'); S.shake = 10; }
    if (S.shake > 0) S.shake--;
  },
  toFirstStage() { const S = this.S; S.mode = 'intro'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('start'); },
  drawStory() {
    const S = this.S, pn = this.storyPanel(), t = S.t, sc = pn.sc, g = D.g;
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    g.save(); g.translate(sh[0], sh[1]);
    for (let i = 0; i < 50; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 150; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '2' : '3'); }
    const kf = (t >> 4) & 1;
    const moon = (x, y, r, red) => { g.fillStyle = BB.PAL[red ? 'r' : '4']; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill(); g.fillStyle = BB.PAL[red ? 'q' : '6']; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    D.rect(0, 150, 320, 18, '1');
    if (sc === 'rage' || sc === 'king' || sc === 'vine' || sc === 'kuro') this.openArt(sc, t);
    if (sc === 'pound') { D.spr('king' + kf, 112, 70, { s: 3 }); const k = Math.min(1, t / 70); D.spr('kine', 130, -20 + k * 70, { s: 3 }); if (t > 70) D.text('PETTAN!', 160, 30, 'm', { a: 'c', s: 2 }); }
    if (sc === 'home') { moon(160, 70, 40, false); for (let i = 0; i < 12; i++) D.spr('dango_p', (i * 53 + t) % 320, (i * 37 + t * 1.2) % 150); D.spr('py_cheer', 150, 120, { s: 2 }); }
    g.restore();
    D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, sc === 'king' || sc === 'rage' ? 'q' : '5');
    let n = Math.floor(t / 2); const jp = this.ja(), lines = this.storyLines(pn);
    lines.forEach((ln, i) => {
      const v = [...ln].slice(0, Math.max(0, n)).join(''); n -= [...ln].length; if (!v) return;
      const c = i === 0 && /[:：]/.test(ln) ? 'p' : '7';
      if (jp) this.jtext(v, 18, 173 + i * 18, c); else D.text(v, 18, 178 + i * 14, c);
    });
    D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false });
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに」): each page is a short animated
     scene over the night village, timed to the words — the contract torn, the king hauling the moon off, the camera tilting up
     the sky to him, the moon vine shooting up with Tsukimi after it, Kurobane diving in ---- */
  village(y, t, dark) {
    const C = BBCard;
    for (let i = 0; i < 7; i++) { const x = i * 50 - 10, w = 40 + (i * 13) % 14, h = 18 + (i * 7) % 10; D.rect(x, y - h, w, h, '1'); for (let k = 0; k < w + 10; k++) D.rect(x - 5 + k, y - h - Math.round(Math.min(k, w + 10 - k) * 0.35), 1, Math.round(Math.min(k, w + 10 - k) * 0.35) + 1, '1'); if (!dark && (i + (t >> 5)) % 3) D.rect(x + 10, y - h + 6, 5, 5, 'm'); }
    D.rect(0, y, 320, 168 - y, '1');
    for (let i = 0; i < 4; i++) { const x = 16 + i * 86, h = 50 + (i * 17) % 30; D.rect(x, y - h, 3, h, 'k'); for (let k = 0; k < 4; k++) D.rect(x - 6 + (k & 1) * 9, y - h + k * 10, 6, 2, 'j'); }
    C.dith(0, y - 6, 320, 6, '2', 4, 0);
  },
  openArt(sc, t) {
    const C = BBCard, g = D.g, kf = (t >> 4) & 1;
    const moon = (x, y, r, red) => { C.disc(x, y, r + 4, red ? 'r' : '4'); C.disc(x, y, r, red ? 'q' : 'E'); C.disc(x - 2, y - 2, r - 2, red ? 'p' : 'D'); C.disc(x - r * 0.35, y - r * 0.3, r * 0.18, red ? 'q' : 'E'); C.disc(x + r * 0.3, y + r * 0.25, r * 0.14, red ? 'q' : 'E'); };
    if (sc === 'rage') {
      // Tsukimi tears up the contract — RIIIP! — the king blows his top, leaps, grabs the moon and hauls it away; the sky goes dark
      const grab = C.k(t, 90, 120), gone = C.inn(C.k(t, 120, 170));
      if (t < 170) moon(230 - gone * 40, 44 - gone * 120 + (grab > 0 && grab < 1 ? Math.sin(t) * 2 : 0), 24, false);
      if (t > 120) C.alpha(C.k(t, 120, 184) * 0.55, () => D.rect(0, 0, 320, 150, '0'));   // the sky darkening, smoothly
      this.village(150, t, t > 140);
      // the king: furious, steam out of his ears, then a leap up to the moon and off with it
      const jump = C.out(C.k(t, 76, 96)), kx = 196 + jump * 18, ky = 70 - jump * 40 - gone * 120 + (t < 76 && t > 40 ? Math.round(Math.sin(t * 1.3) * 2) : 0);
      if (ky > -100) { D.spr('king' + kf, kx, ky, { s: 2 }); if (t > 40 && t < 90) for (let i = 0; i < 2; i++) { const q = (t * 2 + i * 14) % 28; C.disc(kx + 8 + i * 48 + (i ? q / 3 : -q / 3), ky + 6 - q, 2 + q / 7, q < 18 ? '7' : '6'); } if (t > 44 && t < 90) C.pop('GRRRR!', kx + 32, ky - 10, 'p', t - 44, 46, { sh: '1', squash: 1 }); if (t > 120 && t < 164) C.pop('MINE NOW!', kx + 32, ky - 10, 'q', t - 120, 44, { sh: '1' }); }
      if (t >= 120) { for (let i = 0; i < 6; i++) D.rect(kx + 10 + i * 8, ky + 66 + (t + i * 5) % 24, 1, 8, '6'); }   // the wind of the leap
      // Tsukimi and the contract: she holds it up, rips it, the halves flutter down
      const rip = t >= 24, px = 70, py = 118;
      D.spr(t > 120 ? 'py_ouch' : rip ? 'py_cheer' : 'py_stand', px, py, { s: 2 });
      const sm0 = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;   // (the scaled paper drawn smoothly: no crawling dots as it moves)
      if (!rip) { const k = C.out(C.k(t, 0, 12)); g.save(); g.translate(px + 44, py - 8 - k * 10 + C.bob(t, 10, 1)); g.scale(0.7, 0.7); D.spr('contract', -24, -18); g.restore(); }
      else for (const s of [-1, 1]) { const q = t - 24, x = px + 44 + s * (6 + q * 0.9), y = py - 18 + q * 0.5 + Math.sin(q / 6 + s) * 4; if (y < 150) { g.save(); g.translate(x, y); g.rotate(s * q * 0.06); g.scale(0.35, 0.7); g.drawImage(BB.sprCanvas('contract'), s < 0 ? -48 : 0, -18); g.restore(); } }
      g.imageSmoothingEnabled = sm0;
      if (rip && t < 60) { for (let i = 0; i < 8; i++) { const q = t - 24; D.rect(px + 44 + Math.cos(i) * q * 1.4, py - 18 + Math.sin(i * 1.7) * q - q * 0.3 + q * q * 0.02, 2, 2, i & 1 ? 'D' : '7'); } } if (rip && t < 64) C.pop('RIIIP!', px + 46, py - 42, '7', t - 24, 40, { s: 2, sh: '1', rise: 8 });
      if (t > 124 && t < 176) C.pop('MY MOON!', px + 16, py - 12 + C.bob(t, 12, 2), '7', t - 124, 52, { sh: '1' });
      return;
    }
    if (sc === 'king') {
      // the camera tilts up from Tsukimi on the ground, past the clouds, to the king squatting on the moon with an abacus
      const H = 340, pan = C.inn(C.k(t, 10, 90)) * (H - 150);
      g.save(); g.translate(0, pan - (H - 150));
      for (let i = 0; i < 60; i++) C.alpha(C.pulse(t + i * 31, 90 + (i % 5) * 19, 0.25), () => D.px((i * 97 + 13) % 320, (i * 61 + 7) % H, i % 6 ? '3' : '5'));
      moon(160, 60, 34, true);
      D.spr('king' + kf, 128, 6 + Math.round(Math.sin(t / 10) * 2), { s: 2 });
      // he flicks the beads of an abacus as he talks: the interest
      D.rect(196, 52, 34, 20, 'e'); D.frame(196, 52, 34, 20, '1'); for (let r = 0; r < 3; r++) { D.rect(197, 56 + r * 5, 32, 1, 'f'); for (let b = 0; b < 4; b++) { const p = (t / 8 + b + r) % 7, sl = p < 2 ? 6 * Math.sin(Math.min(1, p) * Math.PI / 2) * (p < 1.5 ? 1 : 1 - (p - 1.5) * 2) : 0; D.rect(199 + b * 7 + sl, 54 + r * 5, 4, 4, 'p'); } }
      if (t > 100) C.alpha(C.pulse(t, 16, 0.5), () => C.pop('CLACK CLACK', 250, 36 + C.bob(t, 16, 1), 'D', t - 100, 0, { sh: '1' }));
      for (let i = 0; i < 5; i++) { const cy = 120 + i * 40, cx = ((i * 83 + t * (0.3 + i * 0.1)) % 400) - 40; C.disc(cx, cy, 14, '3'); C.disc(cx + 14, cy + 2, 10, '3'); C.disc(cx - 12, cy + 3, 9, '3'); }
      this.village(H, t, true);
      D.spr('py_stand', 60, H - 32, { s: 2 }); if (t > 30) C.pop('?!', 100, H - 40, '7', t - 30, 0, { sh: '1' });
      g.restore();
      // a dango rains past now and then: the interest he wants
      if (t > 110) for (let i = 0; i < 4; i++) { const q = (t - 110 + i * 30) % 120; D.spr('dango_p', 30 + i * 80, -10 + q * 1.5); }
      return;
    }
    if (sc === 'vine') {
      // a sprout breaks the ground, the moon vine shoots up into the sky curling and putting out leaves, Tsukimi looks up,
      // spits on her paws and starts to climb (PETTAN, TATAN)
      moon(260, 26, 14, false);
      this.village(150, t, true);
      const h = C.out(C.k(t, 16, 100)) * 150;
      for (let y = 150 - h; y < 150; y++) { const w = Math.round(Math.sin(y / 9 + t / 30) * 3); D.rect(155 + w, y, 6, 1, '1'); D.rect(156 + w, y, 4, 1, 'h'); D.px(157 + w, y, 'g'); if (y % 12 === 0) { D.rect(161 + w, y - 1, 6, 3, 'g'); D.px(166 + w, y - 2, 'i'); } if (y % 12 === 6) { D.rect(149 + w, y, 6, 3, 'h'); D.px(149 + w, y + 1, 'g'); } }
      if (t > 12 && t < 40) { for (let i = 0; i < 8; i++) D.rect(158 + Math.cos(i) * (t - 12) * 1.5, 150 - Math.abs(Math.sin(i * 2)) * (t - 12) * 1.2 + (t - 12) * (t - 12) * 0.05, 2, 2, 'e'); } if (t > 12 && t < 50) C.pop('BOOM!', 158, 124, 'm', t - 12, 38, { s: 2, sh: '1', rise: 10 });
      if (t > 16 && t < 100) for (let i = 0; i < 3; i++) D.rect(150 + i * 6, 150 - h - 10 - ((t * 2 + i * 7) % 16), 1, 6, '7');
      if (t < 120) { const look = t > 40 && t < 58; D.spr(look ? 'py_jump' : 'py_stand', 110, 118 - (look ? Math.sin(C.k(t, 40, 58) * Math.PI) * 12 : 0), { s: 2 }); if (t > 100) C.pop('PTUI!', 140, 108, 'D', t - 100, 20, { sh: '1' }); }
      else {   // she climbs in pulls: each pull of the arms lifts her smoothly, in time with the swap of the climbing frames
        const k = t - 120, n = Math.floor(k / 16), f = (k % 16) / 16, cy = 118 - Math.min(90, (n + f * f * (3 - 2 * f)) * 11.2);
        D.spr('py_climb' + (n & 1), 142, cy, { s: 2 });
        const w = Math.floor(k / 32); C.pop(w & 1 ? 'TATAN!' : 'PETTAN!', 226, cy + 12, 'm', k - w * 32, 32, { sh: '1' });
      }
      return;
    }
    if (sc === 'kuro') {
      // speed lines; Kurobane dives in out of the moon, lands on a branch in a burst of feathers and spreads his wings
      for (let i = 0; i < 26; i++) { const a = i * 0.24 + 0.1, r0 = 40 + ((t * 6 + i * 37) % 160); g.save(); g.translate(200, 70); g.rotate(a); D.rect(r0, 0, 30, 1, i % 3 ? '2' : '3'); g.restore(); }
      moon(250, 30, 18, false);
      D.rect(150, 104, 170, 6, '1'); D.rect(150, 104, 170, 4, 'e'); D.rect(150, 104, 170, 1, 'd'); for (let x = 160; x < 320; x += 26) { D.rect(x, 98, 6, 6, 'h'); D.px(x + 5, 97, 'g'); }
      const k = C.inn(C.k(t, 0, 30)), land = t >= 30, bx = Math.round(330 - k * 130), by = Math.round(-40 + k * 96 + (land ? Math.max(0, C.swing(t - 30, 14, 10)) * 5 : 0));
      D.spr(land ? (t > 50 && t < 120 ? 'tg_angry' : 'tg_idle' + kf) : 'tg_fly' + ((t >> 2) & 1), bx, by, { s: 3, flip: true });
      if (land && t < 70) for (let i = 0; i < 8; i++) { const q = t - 30, x = bx + 36 + Math.cos(i * 0.8) * q * 1.6, y = by + 50 + Math.sin(i * 0.8) * q * 0.6 + q * q * 0.04; D.rect(x, y, 4, 2, i & 1 ? '3' : '4'); }
      if (t > 34 && t < 84) C.pop('KAAAA!', bx + 36, by - 8, 'p', t - 34, 50, { s: 2, sh: '1', squash: 1 });
      D.spr(t > 60 && t < 78 ? 'py_jump' : 'py_stand', 50, 118 - (t > 60 && t < 78 ? Math.sin(C.k(t, 60, 78) * Math.PI) * 12 : 0), { s: 2 });   // startled: a hop if (t > 90) C.pop('HMPH!', 66, 108 + C.bob(t, 40, 1), '7', t - 90, 0, { sh: '1' });
      D.rect(0, 150, 320, 18, '1');
      return;
    }
  },
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0');
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    if (S.mode === 'title') {
      const g = D.g; g.fillStyle = BB.PAL['6']; g.beginPath(); g.arc(160, 64, 40, 0, 7); g.fill(); g.fillStyle = BB.PAL.D; g.beginPath(); g.arc(160, 64, 37, 0, 7); g.fill();
      g.fillStyle = BB.PAL.E; for (const [x, y, r] of [[148, 52, 6], [174, 72, 5], [168, 48, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      // the moon vine climbing up past the logo
      for (let y = 100; y < 184; y++) { const w = Math.round(Math.sin(y / 9 + t / 30) * 2); D.rect(98 + w, y, 3, 1, '1'); D.rect(99 + w, y, 1, 1, 'h'); if (y % 12 === 0) D.rect(101 + w, y, 4, 2, 'g'); }
      this.logo(160, 52);
      D.spr('py_climb' + ((t >> 4) & 1), 92, 140 - ((t >> 2) % 40));
      D.spr('tg_idle' + ((t >> 4) & 1), 210, 116, { s: 2, flip: true });
      for (let i = 0; i < 5; i++) D.spr('dango_p', 128 + i * 14, 140 + ((i + (t >> 3)) % 2));
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 178, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 196, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 160, 12, 'm', { a: 'c', s: 2 });
      const rows = [['py_hang0', 'TSUKIMI', 'THE MOON RABBIT - CLIMBS ANYTHING', 'x'], ['tg_idle0', 'KUROBANE', 'THE MOCHI KING\'S BAILIFF', 'p'], ['wisp_b0', 'YURARIN', 'HITODAMA - RIDES THE VINES', 'y'], ['tanuki0', 'PONTAN', 'TANUKI - ROLLS AT YOU', 'c'], ['spider0', 'BURARIN', 'SPIDER - UP AND DOWN ITS THREAD', 'w'], ['oni0', 'AOBEE', 'ONI - TOO BIG TO JUMP OVER', 'x']];
      rows.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 40 + i * 28; D.spr(r[0], r[0] === 'oni0' || r[0] === 'tg_idle0' ? 36 : 40, y - (r[0] === 'oni0' ? 8 : r[0] === 'tg_idle0' ? 6 : 0)); if (this.ja()) { this.jtext(JA.cast[i], 76, y - 4, r[3]); D.text(r[2], 76, y + 13, '8'); } else { D.text(r[1], 76, y + 1, r[3]); D.text(r[2], 76, y + 10, '8'); } });
      if (t > 220) { D.text('DROP THE FRUIT ON THEM!', 160, 212, 'm', { a: 'c' }); D.text('400  800  1600  3200', 160, 224, '7', { a: 'c' }); }
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'x', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  // the in-game logo: the printed one (cab/cabinet.js TATAN_CAB.logo) snapped to the palette, else dot letters
  dotLogo(ja) {
    const CA = window.TATAN_CAB, key = ja ? 'ja' : 'en';
    if (this._dl && this._dl.k === key) return this._dl.c;
    if (!CA || !CA.logo || !CA.ready) return null;
    const W = 300, H = 92, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const was = CA.lang; CA.lang = key; try { CA.logo(g, W / 2, 50, 250, ja ? 42 : 40); } finally { CA.lang = was; }
    const im = g.getImageData(0, 0, W, H), d = im.data, keys = '17spqrlmnoxyzghi6', pal = [...keys].map(k => BB.RGB[k]);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
      const a = d[i + 3] / 255, r = d[i] / a, gg = d[i + 1] / a, b = d[i + 2] / a; let best = 0, bd = 1e9;
      pal.forEach((q, j) => { const e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < bd) { bd = e; best = j; } });
      d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    this._dl = { k: key, c }; return c;
  },
  logo(cx, y) {
    const dl = this.dotLogo(this.ja());
    if (dl) { D.g.drawImage(dl, Math.round(cx - dl.width / 2), y - 46); D.text('VINE CLIMBER', cx, y + 30, 'm', { a: 'c' }); return; }
    if (this.ja()) { this.jtext(JA.title, cx, y - 8, 'p', { a: 'c', s: 2, layers: [['1', 3, 3], ['r', 2, 2], ['p', 0, 0], ['s', 0, 0, 5], ['7', 0, 0, 2]] }); D.text('VINE CLIMBER', cx, y + 28, 'm', { a: 'c' }); return; }
    const txt = 'PETTATATAN!', s = 3, w = D.tw(txt, s), x = Math.round(cx - w / 2);
    D._t(txt, x + 3, y + 3, '1', s); D._t(txt, x + 2, y + 2, 'r', s); D._t(txt, x, y, 'p', s);
    const g = D.g; g.save(); g.beginPath(); g.rect(x, y, w, 9); g.clip(); D._t(txt, x, y, 's', s); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, w, 3); g.clip(); D._t(txt, x, y, '7', s); g.restore();
    D.text('VINE CLIMBER', cx, y + 28, 'm', { a: 'c' });
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0');
    D.text('CONGRATULATIONS!', 160, 38, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'x', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('py_cheer', 152, 190);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = Ph.makeLevel(this.def()); this.L.dango.forEach((d, i) => { d.got = !!(S.got && S.got[i]); }); Ph.setTime(this.L, S.frame || 0); this.bgStage = -1; this.bake(this.def().theme, S.stage + 1); this.bgStage = S.stage; S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.bon && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
};
window.TatanGame = G;
BB.add(G);
})();
