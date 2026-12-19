/* PETTANTAN! – Dango Collector (ぺったんたん！; internal id 'mochi') — a single-screen action game for the BITBOX cabinet (YOKO 320×240).
   Tsukimi the moon rabbit climbs five stages to win back the Moon Mochi that Kurobane the crow tengu stole.
   Collect every dango on the screen: Kurobane drops the Moon Mochi and flees; touch it to clear the stage.
   A (jump) — variable height, coyote time and a jump buffer; Pyon has inertia. The playfield wraps left/right.
   The uchiwa fan is an item with a time limit: pick it up and B blows gusts that stun what they hit; touch a stunned
   small enemy to kick it off the screen (the kick chain doubles). Small enemies are fast but can be jumped over; the ONI
   is slow and too tall to jump — they chase Pyon along the floors and ladders, so you plan a route or get cornered.
   Game state S is plain JSON (seeded RNG in S.seed), so a game can be saved at any point and resumed exactly. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.MochiPhys, STAGES = window.MochiStages, TUT = window.MochiTutorial || [], BONUS = window.MochiBonus, SPR = window.MochiSprites;
const T = Ph.T, K = Ph.K;
const SW = 320, SH = 240, OY = 16;   // playfield drawn 16px below the HUD
BB.defSprites(SPR);

/* ---------------- tile art per theme (8×8, drawn procedurally into each stage's backdrop) ---------------- */
const THEMES = {
  bamboo: { sky: ['I', '2'], plat: ['g', 'h', 'h', 'h', 'i', 'i', 'j', '1'], node: 'j', ground: ['h', 'i', 'e', 'e', 'f', 'e', 'f', 'f'], lad: ['d', 'c'], pole: ['h', 'g', 'i'], accent: 'h' },
  shrine: { sky: ['I', '2'], plat: ['n', 'o', 'o', 'o', 'q', 'q', 'r', '1'], node: '1', ground: ['8', 'E', '8', '9', '8', '9', '9', '2'], lad: ['r', 'o'], pole: ['E', 'D', 'F'], accent: 'o' },
  workshop: { sky: ['f', 'e'], plat: ['G', 'c', 'c', 'd', 'c', 'd', 'e', 'f'], node: 'e', ground: ['c', 'd', 'd', 'e', 'd', 'e', 'e', 'f'], lad: ['e', 'c'], pole: ['E', 'D', 'F'], accent: 'n' },
  // stage 4: the oni castle at a blood-red dusk, kawara roofs with copper-green patina (こあ 2026-12-11「ステージ4と5の雰囲気をしっかり変えて」)
  castle: { sky: ['I', 'H'], plat: ['C', 'i', 'i', 'i', 'j', 'k', 'i', '1'], node: 'j', ground: ['8', '9', '9', '9', '9', '2', '9', '1'], lad: ['f', 'e'], pole: ['q', 'p', 'r'], accent: 'm', kawara: true, ishi: true, cloud: ['c', 'd', 'e'] },
  // stage 5: the Mochi King's palace on the moon itself: black sky, the Earth overhead, white jade and gold
  moon: { sky: ['0', 'I'], plat: ['7', 'm', 'D', 'D', 'E', 'E', 'n', '1'], node: 'E', ground: ['E', '8', '8', '9', '8', '9', '9', '2'], lad: ['n', 'm'], pole: ['q', 'p', 'r'], accent: 'x', regolith: true, cloud: ['D', 'm', 'n'] },
  // bonus stage: the old violet night under a big moon
  night: { sky: ['I', 'H'], plat: ['7', '6', 'w', 'w', '5', '4', '3', '2'], node: '6', ground: ['5', '4', '4', '3', '4', '3', '3', '2'], lad: ['8', '6'], pole: ['6', '7', '5'], accent: 'w' },
};
const WIND_T = 30;    // frames the gust's look lasts (the hit itself is S.gust, 16 frames)
// wind lines: [end y (from the feet), delay, length, curl (0 none, -1 up, 1 down)]
const WIND_L = [[-17, 0, 44, -1], [-11, 1, 50, 0], [-6, 0, 54, 0], [-1, 2, 46, 1], [-14, 3, 36, 0]];
const CURL = [[1, 0], [2, -1], [2, -2], [1, -3], [0, -3], [-1, -2], [-1, -1], [0, -1]];
const EXTRA = ['tanuki', 'oni', 'wisp', 'crow', 'tanuki'];   // the extra enemy each later round adds (round 2 → 1, round 3 → 2 …)
const KASA_REST = 30;  // frames a kasa-obake stands between hops
const WOB_T = 48;     // frames a daruma sits up and wobbles between runs
// the story (こあ 2026-12-11「ストーリーはもっとブラックに、Cuphead的な」→ カードで「餅の借金取り」): Pyon bit the Mochi
// King's full-moon mochi and must pay with her soul — unless she collects the dango (the yokai's souls, rolled up) that
// every yokai below owes him. Kurobane is his bailiff. After the fifth stage she chooses: serve him forever (BAD END)
// or tear the contract (he makes her pay it all again, with interest: the next round).
const OPENING = [
  { sc: 'bite', l: ['THE NIGHT OF THE FULL MOON.', 'TSUKIMI CREPT INTO THE MOON PALACE', 'AND BIT THE KING\'S OWN MOCHI.'] },
  { sc: 'king', l: ['MOCHI KING: A THIEF IN MY PALACE!', 'THAT BITE WILL COST YOU', 'YOUR SOUL, LITTLE RABBIT...'] },
  { sc: 'deal', l: ['...UNLESS YOU COLLECT MY DEBTS.', 'THE YOKAI BELOW WHO COULDN\'T PAY -', 'I ROLLED THEIR SOULS INTO DANGO.'] },
  { sc: 'sign', l: ['BRING BACK EVERY LAST ONE.', 'MY BAILIFF KUROBANE WILL WATCH.', 'NOW... SIGN HERE.'] },
];
// the opening's panels run on its song (music.js opening, こあ2 2026-12-19「OP曲をOP中に終わるような感じの構成に」): 4 bars
// (384 frames) each, the same in every language, so the song's close lands as the last panel turns (the ports keep it too)
const OP_T = 384;
const EC_LIM = 10 * 60;   // the contract: 10 s to serve or tear it up (こあ 2026-12-16)
const ENDING = { sc: 'throne', l: ['MOCHI KING: HA! THE DEBT IS PAID...', 'ALMOST. ONE SOUL IS STILL MISSING.', 'SERVE ME FOREVER - OR TEAR IT UP?'] };
const ENDS = {
  serve: { sc: 'serve', l: ['TSUKIMI BOWED AND KEPT HER WORD.', 'NOW SHE COLLECTS FOR THE KING,', 'AND NO ONE ON EARTH SEES HER SMILE.'] },
  tear: { sc: 'tear', l: ['TSUKIMI TORE THE CONTRACT APART!', 'MOCHI KING: INSOLENT RABBIT! THEN', 'PAY IT ALL AGAIN - WITH INTEREST!'] },
};
// from round 2 on, the King is rattled: she keeps bringing the debts back however many debtors he adds (こあ2 2026-12-14, B案).
// Same scenes as round 1 (sc), their own Japanese lines (jt).
const ENDING2 = { sc: 'throne', jt: 'throne2', l: ['MOCHI KING: GRR... YOU AGAIN?', 'MORE DEBTORS, AND YOU WON\'T QUIT.', 'SERVE ME FOREVER - OR TEAR AGAIN?'] };
const TEAR2 = { sc: 'tear', jt: 'tear2', l: ['TSUKIMI TORE IT UP ONCE MORE!', 'MOCHI KING: THIS STUBBORN RABBIT!', 'NEXT TIME YOU\'LL PAY EVEN MORE!'] };
// from round 3 on, his bluster peels away (こあ2 2026-12-14「3周目は大王が怯んでる、以降はそれが続く」B案)
const ENDING3 = { sc: 'throne', jt: 'throne3', l: ['MOCHI KING: WH-WHY WON\'T YOU QUIT?', 'I\'M THE ONE WHO WANTS TO QUIT...', 'SERVE ME FOREVER - OR TEAR AGAIN?'] };
const TEAR3 = { sc: 'tear', jt: 'tear3', l: ['TSUKIMI TORE IT UP YET AGAIN!', 'MOCHI KING: EEK! S-STOP IT...', 'I\'LL... CUT THE INTEREST...'] };
const ROUND_Q = r => 'ROUND ' + r + (r > 2 ? ': TH-THIS TIME FOR SURE...' : ': I FOUND MORE DEBTORS.');
// the Mochi King's crest in his seal on the stage card (game.js kingCrest): the daidai and its leaf, two cakes, the stand
const KING_CREST = ['........WW.....', '......WWW......', '.....WWWWW.....', '......WWW......', '...............', '....WWWWWWW....', '...WW.....WW...', '...WWWWWWWWW...',
  '...............', '.WWWWWWWWWWWWW.', 'WW...........WW', 'WW...........WW', '.WWWWWWWWWWWWW.', '...............', 'WWWWWWWWWWWWWWW', '.W....WWW....W.'];
const QUOTES = ['THE TANUKI OWE ME. TAKE IT ALL.', 'EVEN THE GODS PAY THEIR DEBTS.', 'POUND THEM FLAT IF YOU MUST.', 'THE ONI NEVER PAY. MAKE THEM.', 'COME HOME, LITTLE COLLECTOR.'];
// Japanese story, drawn with the DotGothic16 glyphs in jpfont.js (こあ 2026-12-11「日本語を選択してる時は日本語に」).
// After changing any text between the JA markers, run: python3 tools/bitbox-jpfont.py
/* JA */
const JA = {
  bite: ['満月の夜。', 'ツキミは月の宮殿にしのびこみ、', '大王の餅をかじってしまった。'],
  king: ['餅大王：わが宮殿にどろぼうめ！', 'そのひとくちの代わりに', 'おまえの魂をもらうぞ、子うさぎ…'],
  deal: ['…だが、取り立て役をやるなら別だ。', '地上の妖怪はみな、わしに借りがある。', '払えぬやつの魂は、団子に丸めてある。'],
  sign: ['ひとつ残らず持ってこい。', '見張りは取り立て人クロバネだ。', 'さあ…ここに判を押せ。'],
  throne: ['餅大王：はっは！借金は返った…', '…いや、魂がひとつ足りぬな。', '永遠に仕えるか、契約を破るか？'],
  serve: ['ツキミはひれ伏し、契約に従った。', 'いまは大王のために取り立てを続け、', '地上で笑うことは二度とない。'],
  tear: ['ツキミは契約書をびりびりに破った！', '餅大王：生意気なうさぎめ！ならば', '利息をつけて、ぜんぶ払い直せ！'],
  throne2: ['餅大王：ぐぬぬ…また集めてきたか。', '借り手を増やしても音を上げぬとは。', '永遠に仕えるか、また破るか？'],
  tear2: ['ツキミは契約書をまた破り捨てた！', '餅大王：ええい、しぶというさぎめ！', '次はもっと払わせてやる！'],
  throne3: ['餅大王：な、なぜ音を上げぬのだ…', 'わしの方が音を上げそうだ。', '永遠に仕えるか、また破るか？'],
  tear3: ['ツキミはまたも契約書を破った！', '餅大王：ひいっ！や、やめてくれ…', '利息は…ま、まけてやるから…'],
  quotes: ['たぬきどもの借りだ。根こそぎ取れ。', '神とて借りは返すものよ。', '払わぬなら、餅のようについてしまえ。', '鬼は決して払わぬ。払わせろ。', '帰ってこい、小さな取り立て人よ。'],
  title: 'ぺったんたん！',
  // digits: full-width, so the round number matches the 16px kana (koa 2026-12-11)
  tut: [['← → で歩いて、団子を取ろう'], ['{J} でジャンプ。長押しで高く跳べる'], ['はしごの前で ↑ を押すと登れる'], ['太鼓のジャンプ台に乗ると、', '上の階まで跳べる'], ['↓ を押しながら {J} で、', '床をすり抜けて下りる'],
    ['左右の端はつながっている。', '右へ抜けると左から出る'], ['小さい妖怪は跳び越せる。', 'たぬきのぽんたんを跳び越そう'], ['うちわを拾って {F} で風。', '止まった妖怪に触ると蹴り飛ばせる'], ['大きな鬼のあおべえは跳び越せない。', 'はしごで逃げながら団子を取ろう'], ['団子を全部取ると、天狗が', '「月の餅」を落とす。取ればクリア！']],
  tap: { tut1: ['画面の左半分を左右になぞって歩き、', '団子を取ろう'], tut2: ['画面の右半分をタップでジャンプ。', '長押しで高く跳べる'],
    tut3: ['はしごの前で、画面の左半分を', '↑ になぞると登れる'], tut5: ['左半分を ↓ になぞったまま、', '右半分をタップで床をすり抜けて下りる'] },
  keys: 'ＺＸＡＢ',
  cast: ['ツキミ', 'クロバネ', 'ゆらりん', 'ぽんたん', 'あおべえ', 'ころりん'],
  digits: '０１２３４５６７８９', round: '周目：借り手を増やしておいたぞ。', round3: '周目：こ、今度こそ逃がさぬぞ…', sig: '― 餅大王', serveW: '仕える', tearW: '破る',
};
/* /JA */
// on a touch screen (the halves of the screen, app.js mzone / jzone) the lessons that name a key have their own line
// saying where to slide or tap (JA.tap, i18n tut<N>t)
const TUT_TOUCH = Object.keys(JA.tap);
const HURRY_AT = 1000, TIME_REFILL = 2000;   // the stage timer: HURRY! at 1000 left, TIME OVER at 0; the life after a TIME OVER gets 2000 of TIME
const BONUS_DANGO = 100, BONUS_PERFECT = 10000;   // bonus stage: points per dango and for taking them all
const POW_T = 720;   // how long the fan lasts once picked up (12 s)
const ITEMS = ['kaki', 'momo', 'taiyaki', 'sakura', 'carrot'], ITEM_PTS = [500, 800, 1000, 2000, 5000];

/* ---------------- backdrops ---------------- */
// live: the browser game. The stalks and lanterns then sway in drawAmbient (scenery.js) and the tiles go on gf, above it.
// Without it (the Mega Drive / NEOGEO build tools: megadrive/mochi/tools/gfx.js, neogeo/mochi/tools/ngart.js) the old still
// picture is drawn, as those tools expect: the stalks and lanterns baked in, the tiles on g after gf is cleared.
function drawBackdrop(g, L, theme, stageNo, gf, live) {
  const prev = D.use(g); const th = THEMES[theme];
  const W = 320, H = 224;
  // sky: two-colour ordered dither, darker at the top
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y / H, bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]][y & 3][x & 3] / 16;
    g.fillStyle = BB.PAL[k * 0.9 > bayer ? th.sky[1] : th.sky[0]]; g.fillRect(x, y, 1, 1);
  }
  const R = rngLocal(stageNo * 977 + 13);
  const disc = (cx, cy, r, c) => { g.fillStyle = BB.PAL[c]; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
  if (theme !== 'workshop' && theme !== 'castle') for (let i = 0; i < 70; i++) { const x = R() * W | 0, y = R() * 150 | 0; D.px(x, y, R() < 0.2 ? '7' : R() < 0.5 ? '5' : '3'); }
  if (theme === 'bamboo') {
    disc(262, 40, 26, '6'); disc(262, 40, 24, 'D'); disc(254, 34, 5, 'E'); disc(270, 48, 4, 'E'); disc(266, 30, 2, 'E');
    if (!live) for (let i = 0; i < 14; i++) { // bamboo stalks in two depths (the browser game sways its own: MochiScenery.bamboo)
      const far = i % 2, x = (i * 23 + (far ? 9 : 0)) % W, w = far ? 3 : 5, c = far ? 'k' : 'j';
      D.rect(x, 0, w, H, c); for (let y = (i * 17) % 30; y < H; y += 30) { D.rect(x - 1, y, w + 2, 1, far ? 'j' : 'i'); }
      for (let y = 20 + i * 11 % 40; y < H; y += 46) { D.rect(x + w, y, 6, 2, c); D.rect(x + w + 4, y - 2, 5, 2, c); }
    }
  } else if (theme === 'shrine') {
    disc(60, 36, 20, '6'); disc(60, 36, 18, 'D');
    // seigaiha waves near the bottom
    for (let y = 150; y < H; y += 8) for (let x = ((y / 8) % 2) * 8; x < W; x += 16) for (let r = 7; r > 0; r -= 2) { g.fillStyle = BB.PAL[r % 4 === 3 ? '3' : '2']; for (let a = 0; a < 16; a++) { const t = Math.PI + a / 15 * Math.PI; g.fillRect(Math.round(x + 8 + Math.cos(t) * r), Math.round(y + 8 + Math.sin(t) * r), 1, 1); } }
    // a great torii behind the perch
    // a great torii behind the perch, modelled in light from the moon at the upper left (こあ 2026-12-11「鳥居に立体感が欲しい」)
    for (const px of [112, 199]) {   // pillars: rounded by a highlight and a shadow side, a slight taper, black kamaki at the foot
      for (let y = 30; y < 224; y++) { const t = (y - 30) / 194, ex = Math.round(t * 1.5), x0 = px - ex, w = 10 + ex * 2; D.rect(x0, y, w, 1, 'q'); D.rect(x0 + 2, y, 2, 1, 'p'); D.px(x0 + 2, y, 's'); D.rect(x0 + w - 5, y, 4, 1, 'r'); D.px(x0 + w - 5, y, (y & 1) ? 'r' : 'q'); D.px(x0, y, '1'); D.px(x0 + w - 1, y, '1'); }
      D.rect(px - 3, 206, 16, 18, '1'); D.rect(px - 2, 206, 3, 18, '9'); D.rect(px - 3, 205, 16, 1, '8');
    }
    // nuki (the lower beam) runs through the pillars; its underside in shadow, its ends poking out
    D.rect(99, 51, 122, 10, '1'); D.rect(100, 52, 120, 7, 'q'); D.rect(100, 52, 120, 1, 's'); D.rect(100, 53, 120, 1, 'p'); D.rect(100, 57, 120, 2, 'r'); D.rect(100, 52, 2, 7, 'r'); D.rect(218, 52, 2, 7, 'r');
    for (const px of [112, 199]) D.rect(px, 59, 10, 3, 'r');   // shadow of the beam on the pillars
    // gakuzuka strut and the plaque
    D.rect(155, 32, 10, 20, 'q'); D.rect(155, 32, 2, 20, 'p'); D.rect(162, 32, 3, 20, 'r');
    D.rect(151, 34, 18, 14, '1'); D.rect(152, 35, 16, 12, 'F'); D.rect(153, 36, 14, 10, '1'); D.rect(155, 38, 2, 6, 'm'); D.rect(159, 38, 2, 6, 'm'); D.rect(163, 38, 2, 6, 'm');
    // shimaki (red beam) under the kasagi, then the black kasagi with upturned ends; top face catches the light, the front sits in shade
    D.rect(89, 24, 142, 9, '1'); D.rect(90, 24, 140, 8, 'q'); D.rect(90, 25, 140, 1, 's'); D.rect(90, 26, 140, 1, 'p'); D.rect(90, 30, 140, 2, 'r');
    for (let x = 80; x < 240; x++) {
      const e = Math.max(0, Math.abs(x - 160) - 56), lift = Math.round(e * e / 70);   // the ends sweep up
      const y = 16 - lift; D.rect(x, y, 1, 2, '9'); D.rect(x, y + 2, 1, 6, '1'); D.px(x, y + 8, '0');
      if ((x & 7) === 0 && e === 0) D.px(x, y + 4, '2');
    }
    for (const px of [112, 199]) { D.rect(px - 1, 24, 12, 1, '1'); }
    for (const x of [30, 286]) { D.rect(x, 186, 12, 4, '9'); D.rect(x + 2, 178, 8, 8, '8'); D.rect(x + 3, 180, 6, 4, 'm'); D.rect(x - 2, 174, 16, 4, '9'); D.rect(x + 4, 190, 4, 26, '9'); }
  } else if (theme === 'workshop') {
    // asanoha lattice on the walls
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { g.fillStyle = BB.PAL.e; const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }; line(x, y, x + 16, y + 16); line(x + 16, y, x, y + 16); line(x + 8, y, x + 8, y + 16); }
    for (let x = 0; x < W; x += 64) D.rect(x, 0, 6, H, 'f');
    D.rect(0, 0, W, 6, 'f');
    if (!live) for (const [x, y] of [[40, 20], [150, 30], [270, 22], [96, 120], [230, 118]]) { D.rect(x + 3, 0, 1, y, '1'); disc(x + 4, y + 8, 7, 'n'); disc(x + 4, y + 8, 5, 'm'); D.rect(x, y + 1, 9, 2, '1'); D.rect(x, y + 14, 9, 2, '1'); }   // (live: they swing, MochiScenery.lanterns)
  } else if (theme === 'castle') {
    // a huge setting sun cut by bands of cloud, low on the horizon
    // (toned down: こあ 2026-12-11「4面がちょっとギラギラしてて見づらい」 — a dim, deep-red sun, no bright core)
    disc(214, 160, 54, 'r'); disc(214, 160, 48, 'q'); disc(214, 160, 36, 'o');
    // (live: the streaks and the smoke waver, MochiScenery.castleSky, and everything below goes on its own canvas in front)
    if (!live) for (const [y, h] of [[122, 2], [134, 3], [148, 3]]) D.rect(156, y, 118, h, 'r');
    // smoke drifting across the sky
    if (live) { const mid = document.createElement('canvas'); mid.width = W; mid.height = H; D.use(mid.getContext('2d')); window.MochiScenery.setCastleMid(mid); }
    else for (let i = 0; i < 5; i++) { const cy = 30 + i * 22, x0 = (i * 97) % W; for (let k = 0; k < 7; k++) disc((x0 + k * 11) % W, cy + (k % 3) - 1, 5 + (k % 2) * 2, i % 2 ? 'v' : 'r'); }
    // far mountains, then the town's roofs, all in silhouette against the glow
    // (both repeat every 320 px, so the scenery has no seam where it wraps: the Mega Drive version scrolls it around)
    for (let x = 0; x < W; x++) { const h = 40 + Math.sin(x * Math.PI / 128) * 12 + Math.sin(x * Math.PI / 8 / 4.25) * 5; D.rect(x, H - h - 30, 1, h + 30, 'I'); }
    for (let i = 0; i < 15; i++) for (const dx of [0, -W]) { const x = Math.round(i * 320 / 15) - 6 + (i % 3) * 3 + dx, y = 176 + (i * 7) % 12, w = 24 + (i % 2) * 6; for (let k = 0; k < 6; k++) D.rect(x - k, y + k, w + k * 2, 1, '1'); D.rect(x - 4, y + 6, w + 8, H - y, '1'); if (i % 3 === 1) D.rect(x + 8, y + 10, 3, 3, 'n'); }
    // the oni keep: black, gold shachihoko, every window burning
    const kx = 30;
    const roof = (x, y, w) => { for (let k = 0; k < 5; k++) D.rect(x - k, y + k, w + k * 2, 1, '1'); D.rect(x - 6, y + 5, 2, 1, 'm'); D.rect(x + w + 4, y + 5, 2, 1, 'm'); };
    D.rect(kx, 92, 56, 132, '1'); roof(kx - 4, 86, 64); D.rect(kx + 8, 62, 40, 26, '1'); roof(kx + 4, 56, 48); D.rect(kx + 16, 40, 24, 18, '1'); roof(kx + 12, 34, 32);
    D.rect(kx + 14, 30, 3, 4, 'm'); D.rect(kx + 39, 30, 3, 4, 'm'); D.px(kx + 13, 29, 'm'); D.px(kx + 42, 29, 'm');
    for (const [x, y] of [[kx + 14, 68], [kx + 26, 68], [kx + 38, 68], [kx + 8, 102], [kx + 20, 102], [kx + 32, 102], [kx + 44, 102], [kx + 24, 44]]) { D.rect(x, y, 4, 6, 'q'); D.rect(x + 1, y + 1, 2, 4, 'o'); }
    // stone base of the keep
    for (let y = 150; y < H; y += 6) for (let x = kx - 10 + ((y / 6) % 2) * 5; x < kx + 66; x += 10) { D.rect(x, y, 9, 5, '2'); D.rect(x, y, 9, 1, '9'); }
    // (the embers rising out of the town are animated: drawAmbient)
    // crows in the distance
    for (const [x, y] of [[120, 40], [132, 46], [146, 38], [268, 64], [280, 58]]) { D.px(x, y, '1'); D.px(x + 1, y + 1, '1'); D.px(x + 2, y, '1'); D.px(x - 1, y - 1, '1'); D.px(x + 3, y - 1, '1'); }
  } else if (theme === 'moon') {
    // more stars, a few of them bright crosses
    for (let i = 0; i < 90; i++) D.px(R() * W | 0, R() * 190 | 0, R() < 0.3 ? '7' : R() < 0.6 ? '6' : '4');
    for (let i = 0; i < 8; i++) { const x = 10 + R() * 300 | 0, y = 8 + R() * 120 | 0; D.px(x, y, '7'); D.px(x - 1, y, '6'); D.px(x + 1, y, '6'); D.px(x, y - 1, '6'); D.px(x, y + 1, '6'); }
    // the Earth, far away and half in shadow (live: it turns, MochiScenery.earth)
    const ex = 58, ey = 44, er = 22;
    if (!live) {
      disc(ex, ey, er + 2, 'A'); disc(ex, ey, er, 'z');
      for (const [x, y, r] of [[-8, -6, 7], [-2, 2, 6], [6, -10, 5], [9, 6, 6], [-12, 8, 4]]) disc(ex + x, ey + y, r, 'i');
      for (const [x, y, r] of [[-6, -4, 3], [8, 4, 3]]) disc(ex + x, ey + y, r, 'h');
      for (const [x, y, w] of [[-14, -14, 12], [-2, -2, 10], [-16, 12, 14], [4, 14, 8]]) D.rect(ex + x, ey + y, w, 2, 'D');
      // night side: everything under a disc shifted to the right goes dark, with a dim rim of blue
      for (let y = -er; y <= er; y++) for (let x = -er - 2; x <= er + 2; x++) { if (x * x + y * y > (er + 2) * (er + 2)) continue; const d = (x - 14) * (x - 14) + y * y; if (d < 18 * 18) D.px(ex + x, ey + y, x * x + y * y > er * er ? 'A' : d < 15 * 15 ? '2' : 'A'); }
    }
    // the Mochi King's palace: white jade walls, gold roofs, red pillars, far behind
    const px0 = 176;
    const groof = (x, y, w) => { for (let k = 0; k < 4; k++) D.rect(x - k, y + k, w + k * 2, 1, k ? 'H' : 'F'); D.rect(x - 6, y + 2, 3, 1, 'F'); D.rect(x + w + 3, y + 2, 3, 1, 'F'); };
    D.rect(px0, 120, 112, 80, '2'); D.rect(px0, 120, 112, 1, '3');
    for (let x = px0 + 6; x < px0 + 110; x += 14) D.rect(x, 124, 3, 76, 'r');
    groof(px0 - 4, 114, 120);
    D.rect(px0 + 24, 82, 64, 32, '2'); for (let x = px0 + 30; x < px0 + 86; x += 12) D.rect(x, 86, 3, 28, 'r'); groof(px0 + 20, 76, 72);
    D.rect(px0 + 40, 54, 32, 22, '2'); D.rect(px0 + 52, 60, 8, 10, 'n'); D.rect(px0 + 54, 62, 4, 6, 'm'); groof(px0 + 36, 48, 40);
    D.rect(px0 + 55, 36, 2, 12, 'n'); disc(px0 + 56, 34, 3, 'm');
    for (const x of [px0 + 18, px0 + 94]) { D.rect(x, 130, 1, 6, '1'); disc(x, 140, 4, 'q'); D.rect(x - 2, 137, 5, 1, 'p'); }
    // the lunar surface: grey regolith hills with craters, the Earth's blue light on their rims
    for (let x = 0; x < W; x++) { const h = 22 + Math.sin(x * Math.PI / 80) * 6 + Math.sin(x * Math.PI / 32 + 1) * 3; D.rect(x, H - h, 1, h, '9'); D.px(x, H - h, '8'); }   // (repeats every 320 px: no seam where the scenery wraps)
    for (let i = 0; i < 14; i++) { const cx = R() * W | 0, cy = 206 + R() * 14 | 0, r = 2 + R() * 4 | 0; for (const dx of [0, -W, W]) { disc(cx + dx, cy, r, '2'); D.rect(cx + dx - r + 1, cy - r, r * 2 - 1, 1, '8'); } }
  } else if (theme === 'night') {
    disc(160, 120, 92, '2'); disc(160, 120, 88, 'H'); disc(160, 120, 84, '3');
    for (let i = 0; i < 12; i++) disc(100 + R() * 120 | 0, 60 + R() * 120 | 0, 4 + R() * 9 | 0, '2');
    // kikkou (hexagon) lattice in the lower half
    g.fillStyle = BB.PAL.H; for (let y = 140; y < H; y += 12) for (let x = ((y / 12) % 2) * 10; x < W; x += 20) { g.fillRect(x + 3, y, 7, 1); g.fillRect(x, y + 6, 3, 1); g.fillRect(x + 10, y + 6, 3, 1); }
  }
  // tiles go on their own canvas so the background's life (drawAmbient) moves between the scenery and them (live only)
  D.use(gf); gf.clearRect(0, 0, W, H);
  const tg = live ? gf : g;
  for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) {
    const v = L.g[r * Ph.W + c], x = c * 8, y = r * 8;
    if (v === T.SOLID) drawTile(tg, x, y, th.ground, th, c, r);
    else if (v === T.PLAT || v === T.LTOP) drawTile(tg, x, y, th.plat, th, c, -1);
    // (sticky mochi is drawn every frame by drawDynTiles: it bubbles and drips)
    if (v === T.LAD || v === T.LTOP) drawLadder(tg, x, y, th, v === T.LTOP);
  }
  for (const p of L.poles) for (let r = p.r0; r <= p.r1; r++) drawPole(tg, p.c * 8, r * 8, th, r);
  for (const s of L.springs) { D.rect(s.x + 1, s.y - 1, 14, 1, '1'); }
  D.use(prev);
}
// the background's life (こあ 2026-12-11「背景を多重アニメーションするように。ただし派手すぎてゲームの邪魔にならないように」):
// drawn every frame between the baked sky/scenery and the baked tiles, in layers that move at different speeds
// (far mist slow, near things faster), all slow, small, half-transparent and close to the sky's own colours
const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const AMB_LANTERNS = { moon: [[194, 140], [270, 140]] };
const SC = window.MochiScenery;
const S_READY_SEED = 5;
const AMB_WINDOWS = [[44, 68], [56, 68], [68, 68], [38, 102], [50, 102], [62, 102], [74, 102], [54, 44]];
/* translucent light (claude/bitbox-spec.md §2; こあ 2026-12-16「半透明を使うとバエそうな部分に半透明を入れて」): soft radial glows
   and cones in palette colours, added over what is behind them ('screen') so that lamps, the moon, fire and souls read as
   light instead of flat discs; always save()/restore(). Browser only: the Mega Drive / NEOGEO tools run this code against a
   fake canvas with no gradients (megadrive/mochi/tools/mdart.js), so there soft() is false, the light is left out and the
   dims and shadows fall back to their old ordered dither. */
const soft = g => typeof g.createRadialGradient === 'function';
const rgba = (c, a) => { const v = BB.RGB[c]; return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + Math.max(0, Math.min(1, a)) + ')'; };
// stops: [[position 0..1, colour, alpha], ...]
function light(g, x, y, r, stops, op) {
  if (!(r > 0) || !soft(g)) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [p, c, a] of stops) gr.addColorStop(p, rgba(c, a));
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = op || 'screen'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
// a beam falling from (x, y0) to y1: w0 wide at the top, w1 at the bottom, fading toward its foot; four nested cones, so it
// is brightest along its middle and its edges are soft (a single cone shows a hard edge)
function cone(g, x, y0, y1, w0, w1, c, a, dx) {
  if (!soft(g)) return; const ex = x + (dx || 0);
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'screen';
  for (const [wk, ak] of [[1, 0.3], [0.76, 0.26], [0.52, 0.24], [0.3, 0.28]]) {
    const gr = g.createLinearGradient(0, y0, 0, y1), q = a * ak; gr.addColorStop(0, rgba(c, q)); gr.addColorStop(0.55, rgba(c, q * 0.5)); gr.addColorStop(1, rgba(c, 0));
    const h0 = w0 * wk / 2, h1 = w1 * wk / 2; g.fillStyle = gr;
    g.beginPath(); g.moveTo(x - h0, y0); g.lineTo(x + h0, y0); g.lineTo(ex + h1, y1); g.lineTo(ex - h1, y1); g.closePath(); g.fill();
  }
  g.restore();
}
window.MochiLight = { light, cone, rgba, soft };
function drawAmbient(g, theme, f) {
  const A = a => { g.globalAlpha = a; }, wrap = (v, m) => ((v % m) + m) % m;
  const disc = (cx, cy, r, c) => { g.fillStyle = BB.PAL[c]; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
  // a star now and then brightens into a small cross and fades back
  const twinkle = (n, ymax, sd) => {
    for (let i = 0; i < n; i++) {
      const per = 200 + (hsh(i, sd) * 260 | 0), ph = wrap(f + (hsh(i, sd + 1) * per | 0), per); if (ph > 30) continue;
      const x = hsh(i, sd + 2) * 320 | 0, y = hsh(i, sd + 3) * ymax | 0, peak = ph > 10 && ph < 20;
      A(peak ? 0.9 : 0.5); D.px(x, y, '7'); if (peak) { A(0.4); D.px(x - 1, y, '6'); D.px(x + 1, y, '6'); D.px(x, y - 1, '6'); D.px(x, y + 1, '6'); }
    }
  };
  // long soft bands drifting sideways (mist, smoke, thin cloud): the far layer
  const drift = (y, h, spd, c, a, sd, n) => {
    A(a);
    for (let i = 0; i < (n || 3); i++) { const w = 70 + (hsh(i, sd) * 80 | 0), x = Math.round(wrap(hsh(i, sd + 1) * 480 + f * spd, 320 + w) - w), yy = y + (hsh(i, sd + 2) * 18 | 0); D.rect(x + 5, yy, w - 10, 1, c); D.rect(x, yy + 1, w, h - 2, c); D.rect(x + 5, yy + h - 1, w - 10, 1, c); }
  };
  // small things falling (leaves, petals) or rising (embers, steam) with a sway: the near layer
  const motes = (n, sd, cols, vy, sway, a, y0, y1) => {
    const span = y1 - y0;
    for (let i = 0; i < n; i++) {
      const sp = Math.abs(vy) * (0.7 + hsh(i, sd) * 0.6), t = wrap(f * sp + hsh(i, sd + 1) * span, span);
      const y = Math.round(vy > 0 ? y0 + t : y1 - t), x = Math.round(wrap(hsh(i, sd + 2) * 320 + Math.sin((f + i * 61) / (34 + i * 3)) * sway, 320));
      const fade = Math.min(1, t / 20, (span - t) / 20); A(a * fade); g.fillStyle = BB.PAL[cols[i % cols.length]]; g.fillRect(x, y, 1, 1);
      if (vy > 0 && ((f + i * 17) >> 4) & 1) g.fillRect(x + 1, y, 1, 1); else if (vy > 0) g.fillRect(x, y + 1, 1, 1);   // a leaf or petal turning over
    }
  };
  const flick = i => 0.6 + 0.25 * Math.sin(f / 7 + i * 2.1) + 0.15 * Math.sin(f / 2.9 + i * 5.3);
  if (theme === 'bamboo') {
    light(g, 262, 40, 74, [[0.33, '6', 0.4], [0.46, '5', 0.2], [0.72, '4', 0.07], [1, '3', 0]]);   // the moon's halo, behind the stalks
    twinkle(10, 130, 1);
    // the grove in three depths, each bending in the same wind a beat later; mist between the depths
    SC.bamboo(g, f, 0); drift(138, 6, 0.05, '3', 0.16, 2); SC.bamboo(g, f, 1); drift(176, 8, 0.11, '3', 0.2, 3); SC.bamboo(g, f, 2);
    for (let i = 0; i < 5; i++) {   // fireflies wandering low among the stalks, glowing on and off
      const x = Math.round(wrap(hsh(i, 4) * 320 + Math.sin(f / (90 + i * 13) + i) * 30 + f * 0.04, 320)), y = Math.round(150 + hsh(i, 5) * 50 + Math.sin(f / (47 + i * 7) + i * 2) * 12);
      const on = Math.max(0, Math.sin(f / (40 + i * 9) + i * 1.7)); if (on <= 0.05) continue;
      light(g, x + 0.5, y + 0.5, 8, [[0, 'l', 0.6 * on], [0.35, 'g', 0.22 * on], [1, 'h', 0]]); A(0.9 * on); D.px(x, y, 'l');
    }
    motes(6, 6, ['i', 'h'], 0.22, 10, 0.7, -4, 224);
    SC.gustLeaves(g, f);
  } else if (theme === 'shrine') {
    light(g, 60, 36, 58, [[0.3, '6', 0.4], [0.44, '5', 0.18], [0.72, '4', 0.06], [1, '3', 0]]);   // the moon's halo
    twinkle(10, 120, 7);
    drift(26, 5, 0.05, '3', 0.35, 8, 2);   // thin cloud passing over the moon
    for (let i = 0; i < 7; i++) {   // moonlight glinting on the waves
      const row = 150 + (hsh(i, 9) * 9 | 0) * 8, x = Math.round(wrap(hsh(i, 10) * 320 + f * 0.15, 330)) - 5, a = Math.max(0, Math.sin(f / 50 + i * 2.3));
      A(0.45 * a); D.rect(x, row + 2, 3, 1, '4');
    }
    for (const [i, x] of [[0, 30], [1, 286]]) { const k = flick(i); light(g, x + 6, 182, 30, [[0, 'l', 0.7 * k], [0.2, 'm', 0.38 * k], [0.55, 'n', 0.12 * k], [1, 'o', 0]]); A(0.45 * k); D.rect(x + 3, 181, 6, 2, 'l'); }   // the stone lanterns' flames
    SC.sakura(g, f);
    motes(7, 11, ['s', 't'], 0.25, 12, 0.65, -4, 224);
  } else if (theme === 'workshop') {
    SC.mill(g, f);
    SC.lanterns(g, f);
    for (let i = 0; i < 5; i++) {
      // a slow, gentle breathing (こあ 2026-12-16「提灯の明るさ点滅周期を長くして、明るさも少しおさえて」: it was flick(), ~1 s, and brighter)
      const [x, y] = SC.lanternAt(i, f), k = 0.88 + 0.08 * Math.sin(f / 70 + i * 2.1) + 0.04 * Math.sin(f / 31 + i * 5.3);
      cone(g, x, y + 6, y + 80, 12, 64, 'n', 0.14 * k); light(g, x, y, 42, [[0, 'l', 0.45 * k], [0.2, 'm', 0.25 * k], [0.5, 'n', 0.08 * k], [1, 'o', 0]]);
    }   // the paper lanterns: a warm halo, light falling to the floor
    motes(12, 12, ['E', 'D'], -0.08, 18, 0.35, 10, 220);   // dust in the lantern light
    for (let i = 0; i < 3; i++) {   // steam drifting up from the floor
      const t = wrap(f * 0.25 + i * 40, 120), x = 60 + i * 100 + Math.round(Math.sin((f + i * 40) / 30) * 4), y = 214 - t, a = 0.18 * Math.min(1, t / 20) * (1 - t / 120);
      A(a); D.rect(x - 2, y, 5, 3, 'D'); D.rect(x - 1, y - 1, 3, 1, 'D');
    }
  } else if (theme === 'castle') {
    SC.castleSky(g, f);
    light(g, 214, 160, 110, [[0.3, 'n', 0.16], [0.5, 'o', 0.13], [0.75, 'q', 0.06], [1, 'r', 0]]);   // the low sun's glow in the smoky air, over the far hills (kept soft: 4面 was once too glaring)
    drift(44, 5, 0.06, 'v', 0.22, 13); drift(92, 6, 0.13, 'r', 0.2, 14);
    SC.streamer(g, f);
    AMB_WINDOWS.forEach(([x, y], i) => { const k = flick(i); A(0.35 * k); D.rect(x + 1, y + 1, 2, 4, 'o'); A(1); light(g, x + 2, y + 3, 11, [[0, 'm', 0.45 * k], [0.35, 'o', 0.18 * k], [1, 'r', 0]]); });   // every window burning
    motes(16, 15, ['o', 'q', 'n'], -0.3, 8, 0.8, 30, 214);   // embers rising out of the town
    for (let i = 0; i < 2; i++) {   // crows crossing the sky, slowly
      const x = Math.round(wrap(f * (0.18 + i * 0.07) + i * 170, 360)) - 20, y = 34 + i * 22 + Math.round(Math.sin(f / 60 + i) * 4), up = ((f >> 3) + i) & 1;
      A(0.85); D.px(x, y, '1'); D.px(x + 1, y, '1'); D.px(x - 1, y - (up ? 1 : 0), '1'); D.px(x + 2, y - (up ? 1 : 0), '1'); D.px(x - 2, y - (up ? 2 : -1), '1'); D.px(x + 3, y - (up ? 2 : -1), '1');
    }
  } else if (theme === 'moon') {
    twinkle(16, 180, 17);
    light(g, 58, 44, 40, [[0.55, 'x', 0.34], [0.66, 'y', 0.15], [1, 'A', 0]]);   // the Earth's thin blue air, lit by the sun
    SC.earth(g, f); SC.hoppers(g, f);
    const sp = wrap(f, 720); if (sp < 26) {   // a shooting star every 12 seconds, faint and short
      const n = (f / 720 | 0), x0 = 120 + (hsh(n, 18) * 160 | 0), y0 = 10 + (hsh(n, 19) * 40 | 0), k = sp / 26;
      for (let j = 0; j < 8; j++) { A(0.7 * (1 - j / 8) * (1 - k * 0.6)); D.px(Math.round(x0 - sp * 3 + j * 2), Math.round(y0 + sp * 1.5 - j), j ? '6' : '7'); }
    }
    AMB_LANTERNS.moon.forEach(([x, y], i) => { light(g, x, y, 20, [[0, 's', 0.6 * flick(i)], [0.3, 'p', 0.26 * flick(i)], [1, 'q', 0]]); });
    light(g, 230, 65, 16, [[0, 'l', 0.45 * flick(3)], [0.4, 'm', 0.15], [1, 'n', 0]]);   // the King's window
    drift(196, 3, 0.04, '8', 0.18, 20, 2);   // moon dust drifting along the surface
  } else if (theme === 'night') {
    twinkle(14, 200, 21);
    drift(70, 4, 0.06, 'H', 0.4, 22); drift(150, 5, 0.12, '2', 0.3, 23);
    SC.susuki(g, f);
  }
  A(1);
}
function rngLocal(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function drawTile(g, x, y, rows, th, c, r) {
  for (let i = 0; i < 8; i++) { g.fillStyle = BB.PAL[rows[i]]; g.fillRect(x, y + i, 8, 1); }
  const P = (k, px, py, w, h) => { g.fillStyle = BB.PAL[k]; g.fillRect(x + px, y + py, w || 1, h || 1); };
  if (r == null || r < 0) {
    if (th.kawara) { // kawara: two rows of round-ended tiles, a gold crest on every other end cap
      P('j', 0, 1, 1, 4); P('j', 4, 1, 1, 4); P('h', 1, 1, 1, 2); P('h', 5, 1, 1, 2);
      P('1', 3, 6, 2, 1); P('1', 7, 6, 1, 1); P('k', 0, 6); P('k', 4, 6);
      if ((c & 1) === 0) P('F', 1, 6, 2, 1);
      return;
    }
    if (th.regolith === true && rows === th.plat) { // white jade with a gold rail: a cloud scroll on every other tile
      if ((c & 1) === 0) { P('8', 2, 3, 2, 1); P('8', 4, 4, 2, 1); P('7', 1, 2); } else P('E', 7, 2, 1, 4);
      return;
    }
  } else {
    if (th.ishi) { // ishigaki: staggered dressed stones
      const off = (r & 1) * 4; P('2', (off + 3) & 7, 1, 1, 5); P('8', (off + 4) & 7, 1, 2, 1);
      return;
    }
    if (th.regolith) { // grey moon dust with tiny craters
      if ((c * 7 + r * 3) % 5 === 0) { P('9', 2, 2, 3, 2); P('2', 3, 3, 2, 1); P('E', 2, 1, 3, 1); }
      return;
    }
  }
  if ((c & 1) === 0) { g.fillStyle = BB.PAL[th.node]; g.fillRect(x + 7, y + 1, 1, 6); }
}
// sticky mochi floor: sakura-pink, glossy, lumpy on top, bubbling and dripping, so it reads as goo at a glance on every
// stage and never as just another floor (こあ 2026-12-11「5面の遅くなる床の色が普通の床とあまり変わらない」: the old
// cream slab was all but the moon palace's white jade). Drawn per frame; Lg tells where a run of goo starts and ends.
// a lacquer bowl of zenzai between two cushions (the bonus stage), seen a little from above as the Famicom's is: the far
// rim and the red inside of the bowl, the soup with its azuki beans, shiratama bobbing and a bubble now and then, the near
// rim, the black lacquer body narrowing to its foot (こあ2 2026-12-13「ファミコン版みたくぜんざいの中身が見えるように」).
// x0..x1 the bowl's width, i which bowl, f the frame. Everything moves on a 180-frame loop (ZZ.loop): the Mega Drive
// and NEOGEO bake their frames of it (one every 6 frames / with the 900-frame sway).
const ZZ = { cy: 200, b: 6, loop: 180,   // the opening: centre row and half height (an ellipse as wide as the bowl)
  // the shiratama on each bowl: [x from the centre, y from the centre row, big, phase] — not in a row, so no face looks back
  tama: [[[-17, -1, 1, 0], [-4, 1, 0, 40], [5, -2, 1, 75], [15, 1, 0, 20]], [[-15, 0, 0, 30], [-8, -2, 1, 60], [6, 1, 1, 10], [16, -2, 0, 50]]] };
function drawZenzai(x0, x1, i, f) {
  const w = x1 - x0, cx = (x0 + x1) / 2, a = w / 2, cy = ZZ.cy, b = ZZ.b, ia = a - 3, ib = b - 1.6, icy = cy + 0.6;
  const inO = (x, y) => { const u = (x + 0.5 - cx) / a, v = (y + 0.5 - cy) / (b + 0.5); return u * u + v * v <= 1; };
  const inI = (x, y) => { const u = (x + 0.5 - cx) / ia, v = (y + 0.5 - icy) / ib; return u * u + v * v <= 1; };
  // the body: black lacquer from the widest row down to the foot, a red band round it and a soft shine on the left
  for (let y = cy; y < 222; y++) {
    const k = (y - cy) / (222 - cy), ins = Math.round(k * k * 10), l = x0 + ins, r = x1 - ins;
    D.rect(l, y, r - l, 1, '1'); if (y < 219) D.rect(l + 1, y, r - l - 2, 1, y > 216 ? '1' : 'I');
    if (y === 211 || y === 212) D.rect(l + 2, y, r - l - 4, 1, y === 211 ? 'q' : 'r');
    if (y >= 207 && y <= 215 && y !== 211 && y !== 212) D.rect(l + 4, y, 2, 1, 'H');
  }
  D.rect(x0 + 13, 221, w - 26, 3, '1'); D.rect(x0 + 14, 222, w - 28, 1, 'r');
  // the opening: the rim's black edge, the far side's lip and the red lacquer inside, the soup in the middle
  for (let y = cy - b - 1; y <= cy + b + 1; y++) for (let x = x0; x < x1; x++) {
    if (!inO(x, y)) continue;
    const edge = !inO(x, y - 1) || !inO(x, y + 1) || !inO(x - 1, y) || !inO(x + 1, y);
    let c;
    if (edge) c = '1';
    else if (inI(x, y)) c = 'e';
    else if (y + 0.5 < icy) c = !inO(x, y - 2) ? 'p' : 'r';          // the far lip, then the inside wall
    else c = inO(x, y + 2) ? (inI(x, y - 1) ? 'q' : 'q') : 'r';      // the near lip
    D.px(x, y, c);
  }
  // the near lip's highlight just under the soup, and the soup's own shading: darker at the back, a shine in front
  for (let x = x0; x < x1; x++) for (let y = cy; y <= cy + b; y++) if (inO(x, y) && !inI(x, y) && inI(x, y - 1)) { D.px(x, y, 'p'); break; }
  for (let x = x0; x < x1; x++) { let top = -1; for (let y = cy - b; y <= cy + b; y++) if (inI(x, y)) { top = y; break; } if (top >= 0) D.px(x, top, 'f'); }
  const A = Math.PI * 2 / ZZ.loop, sh = Math.round(Math.sin(f * A + i) * 3);
  D.rect(cx - 15 + sh, cy + 2, 8, 1, 'd'); D.rect(cx + 6 - sh, cy + 3, 5, 1, 'd');
  // azuki beans: little red-brown ovals with a glint, a few in clusters
  for (let k = 0; k < 14; k++) {
    const bx = Math.round(cx - ia + 2 + ((k * 29 + i * 13) % Math.round(ia * 2 - 5))), by = cy - 3 + ((k * 3 + (k >> 2) + i * 2) % 7);
    if (!inI(bx, by) || !inI(bx + 1, by) || !inI(bx, by + 1)) continue;
    D.rect(bx, by, 2, 1, 'r'); D.rect(bx, by + 1, 2, 1, 'f'); D.px(bx + (k & 1), by, 'q'); if (k % 4 === 0) D.px(bx + 1 - (k & 1), by - 1, 'r');
  }
  // a bubble now and then: a ring that swells and pops
  { const n = (((f + i * 37) / 90) | 0) & 1, ph = (f + i * 37) % 90, bx = Math.round(cx - 10 + (n * 13 + i * 7) % 20), by = cy + 2;
    if (ph < 6) { D.px(bx, by, 'd'); D.px(bx + 1, by, 'd'); } else if (ph < 12) { D.px(bx - 1, by, 'd'); D.px(bx + 2, by, 'd'); D.px(bx, by - 1, 'c'); D.px(bx + 1, by - 1, 'd'); } else if (ph < 18) { D.px(bx - 1, by - 1, 'c'); D.px(bx + 2, by - 1, 'c'); } }
  // shiratama: soft white dumplings of two sizes, bobbing and drifting a little on the soup, each with its shadow
  for (const [ox, oy, big, ph] of ZZ.tama[i & 1]) {
    const mx = Math.round(cx + ox + Math.sin((f + ph) * A) * 1.5), my = cy + oy + (((f + ph) / 18 | 0) & 1);   // bob: 36 frames
    if (big) {
      D.rect(mx, my + 3, 7, 1, 'f'); D.rect(mx + 1, my - 1, 5, 1, 'D'); D.rect(mx, my, 7, 2, 'D'); D.rect(mx + 1, my + 2, 5, 1, 'E');
      D.rect(mx + 1, my, 2, 1, '7'); D.px(mx + 2, my - 1, '7'); D.px(mx + 6, my + 1, 'E');
    } else {
      D.rect(mx, my + 2, 5, 1, 'f'); D.rect(mx + 1, my - 1, 3, 1, 'D'); D.rect(mx, my, 5, 1, 'D'); D.rect(mx + 1, my + 1, 3, 1, 'E'); D.px(mx + 1, my, '7');
    }
  }
}
function drawSticky(g, x, y, c, r, f, Lg) {
  const P = (k, px, py, w, h) => { g.fillStyle = BB.PAL[k]; g.fillRect(x + px, y + py, w || 1, h || 1); };
  const at = cc => Lg[r * Ph.W + ((cc + Ph.W) % Ph.W)] === T.STICKY;
  const lEnd = !at(c - 1), rEnd = !at(c + 1);
  const body = ['s', 's', 't', 't', 't', 'u', 'u', 'r'];
  P(body[0], lEnd ? 1 : 0, 0, 8 - (lEnd ? 1 : 0) - (rEnd ? 1 : 0), 1);
  for (let i = 1; i < 8; i++) P(body[i], 0, i, 8, 1);
  // lumps bulging over the top edge
  const h1 = hsh(c, r * 3 + 1);
  if (h1 < 0.7) { const bx = 1 + (h1 * 10 | 0) % 4; P('s', bx, -1, 3, 1); P('D', bx + 1, -1); }
  // soft gloss: a short cream streak on the upper body, and pockets of air lower down
  P('D', 1 + (c * 3) % 4, 1, 2, 1);
  if (c % 2 === 0) { P('u', 2, 3); P('s', 2, 2); } else { P('u', 5, 4); P('s', 5, 3); }
  // a sheen that slides along the goo now and then (wet, not stone)
  const sx = ((f * 2) % 480) - 80 - c * 8;
  if (sx >= -1 && sx < 8) { P('D', Math.max(0, sx), 1, sx < 0 ? 1 : Math.min(2, 8 - sx), 1); if (sx + 1 < 8) P('7', sx + 1, 0); }
  // rounded ends: the goo slumps at the edge of its run
  if (lEnd) { P('t', 0, 1); P('u', 0, 8); }
  if (rEnd) { P('t', 7, 1); P('u', 7, 8); }
  // drips hanging from the underside, stretching slowly; each lets a drop go now and then
  const dh = hsh(c, r * 3 + 2);
  if (dh < 0.75) {
    const dx = 1 + (dh * 20 | 0) % 6, per = 150 + (dh * 120 | 0), ph = (f + (hsh(c, r * 3) * per | 0)) % per;
    const len = ph < per - 40 ? 1 + Math.floor(ph / ((per - 40) / 3)) : 1;   // 1 → 3 px, then it lets go
    P('u', dx, 8, 2, 1); if (len > 1) P('t', dx, 9, 1, len - 1); if (len > 2) P('u', dx + 1, 9, 1, len - 2);
    if (ph >= per - 40) { const t = ph - (per - 40), dy = 11 + Math.round(t * t * 0.03); if (dy < 40) P('t', dx, dy, 1, 2); }
  }
  // a bubble swells on the surface, shines, and pops
  const bh = hsh(c, r * 3 + 4);
  if (bh < 0.55) {
    const per = 200 + (bh * 200 | 0), ph = (f + (hsh(c, r * 5) * per | 0)) % per, bx = 2 + (bh * 30 | 0) % 4;
    if (ph < 24) P('s', bx, -1, 2, 1);
    else if (ph < 44) { P('s', bx - 1, -2, 4, 2); P('t', bx - 1, -1); P('D', bx, -2); }
    else if (ph < 52) { P('D', bx - 2, -3); P('D', bx + 3, -3); P('s', bx - 1, -2); P('s', bx + 2, -2); }
  }
}
function drawLadder(g, x, y, th, top) {
  g.fillStyle = BB.PAL[th.lad[0]]; g.fillRect(x + 1, y, 1, 8); g.fillRect(x + 6, y, 1, 8);
  // rungs every 4px in every tile, so the spacing stays even across tiles (こあ 2026-12-11「ハシゴが不均等」)
  g.fillStyle = BB.PAL[th.lad[1]]; for (let i = 2; i < 8; i += 4) g.fillRect(x + 2, y + i, 4, 1);
  g.fillStyle = BB.PAL['1']; g.fillRect(x, y, 1, 8); g.fillRect(x + 7, y, 1, 8);
}
function drawPole(g, x, y, th, r) {
  g.fillStyle = BB.PAL[th.pole[2]]; g.fillRect(x + 2, y, 4, 8);
  g.fillStyle = BB.PAL[th.pole[0]]; g.fillRect(x + 3, y, 2, 8);
  g.fillStyle = BB.PAL[th.pole[1]]; g.fillRect(x + 3, y, 1, 8);
  if (r % 2 === 0) { g.fillStyle = BB.PAL[th.pole[2]]; g.fillRect(x + 2, y + 3, 4, 1); }
  g.fillStyle = BB.PAL['1']; g.fillRect(x + 1, y, 1, 8); g.fillRect(x + 6, y, 1, 8);
}

/* ---------------- the game ---------------- */
const RECKEY = 'mochi';
const G = {
  id: 'mochi', name: 'PETTANTAN!', screen: 'yoko', w: SW, h: SH, color: '#ffd23f',
  // what the hall (app.js) asks of every game (spec §1)
  music: window.MochiMusic,
  get cab() { return window.MOCHI_CAB || null; },   // cab/cabinet.js loads after this file
  resumeSong(S) { return STAGES[S.stage].music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'jump', b: 'fan' },
  // keyboard: X jumps, Z fans (こあ2 2026-12-14「Xでジャンプ、Zで攻撃の方がいいかも」); Space still jumps, Shift / C still fan
  keys: { KeyX: 'a', KeyZ: 'b' },
  // touch (こあ2 2026-12-15「左半分は相対移動、右側どこでもタップでジャンプ、うちわだけボタン」): the left half of the screen is a
  // lever with nothing drawn (app.js mzone), four ways with sideways first so a thumb along a floor does not catch a
  // ladder (touch4); a tap anywhere on the right half jumps (jzone); only the fan keeps its button (B)
  halfTouch() { return this.playing(); },
  // outside the action (opening pages, menus, name entry…) A shows too, so it is plain what moves things on
  halfA() { const m = this.S && this.S.mode; return !['ready', 'play', 'intro', 'dying', 'clear', 'bintro', 'bplay', 'bend'].includes(m); },
  touch4: true,
  // where up or down does something (a ladder to climb or step down, a pole, or already on one): the left half turns up /
  // down more readily there (app.js mzAxis; こあ2 2026-12-15「ハシゴの近くで上を押しても登らなくなって逆に難しくなりました」)
  touchNear() {
    const S = this.S, P = S && S.P, L = this.L; if (!P || !L || S.mode !== 'play') return false;
    if (P.st === 'lad' || P.st === 'pole') return true;
    if (P.st !== 'ground') return !!Ph.poleAt(L, P.x, P.y);
    const up = Ph.ladderAt(L, P.x, P.y);
    return !!((up && Ph.ladderSpan(L, up.c, P.y).top < P.y) || Ph.ladderBelow(L, P.x, P.y) || Ph.poleAt(L, P.x, P.y));
  },
  howKeys(touch) {
    const t = k => (this.tutStr ? this.tutStr(k) : k);
    return touch ? [[t('tLeft'), 'kMoveT'], [t('tRight'), 'kJump'], ['B', 'kFan'], [t('tLeft') + ' ↑', 'kPole'], [t('tLeft') + ' ↓ + ' + t('tRightS'), 'kDrop']]
      : [['← → ↑ ↓ / WASD', 'kMove'], ['X / Space', 'kJump'], ['Z / Shift', 'kFan'], ['↓ + X', 'kDrop']];
  },
  S: null, L: null, bg: null, fg: null, bgStage: -1,
  bake(theme, n) { for (const k of ['bg', 'fg']) { this[k] = this[k] || document.createElement('canvas'); this[k].width = 320; this[k].height = 224; } drawBackdrop(this.bg.getContext('2d'), this.L, theme, n, this.fg.getContext('2d'), true); },
  boot() { this.S = this.attractState(); },
  def() { const S = this.S; return S.tut ? TUT[S.tut.i] : STAGES[S.stage]; },   // the stage being played (a tutorial lesson too)
  attractState() { return { mode: 'title', t: 0, page: 0 }; },
  // NORMAL and ARCADE keep separate tables (こあ 2026-12-11「アーケードモードとNORMALはスコアを分けて」)
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'PYN', s: 30000 }, { n: 'KRB', s: 25000 }, { n: 'MOC', s: 20000 }, { n: 'DNG', s: 15000 }, { n: 'USA', s: 10000 }, { n: 'TSK', s: 8000 }, { n: 'KAG', s: 6000 }, { n: 'NYA', s: 4000 }, { n: 'BIT', s: 2000 }, { n: 'BOX', s: 1000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  // NORMAL has continues, a limited stock that grows with the number of games played; ARCADE has none (こあ 2026-12-11)
  arcadeCont: true,   // ARCADE continues as NORMAL does (こあ2 2026-12-15; the test mode's warning, service.js)
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },   // at most 2 (こあ 2026-12-11「コンティニューは最大2回まで」)
  // EASY for people who rarely play games (こあ 2026-12-11「普段ゲームをやらない人向けのイージーモード。1周エンド」)
  // EASY / NORMAL / ARCADE / TUTORIAL; someone who has never played nor done the tutorial starts on TUTORIAL
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the bonus stage; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9,
    jump(i, o) { const S = this.S; S.bon = null; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [
      { l: 'BONUS STAGE', run(o) { this.newGame(o.mode); if (o.round) this.S.round = o.round; this.startBonus(); } },
      { l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.ec = 1; Chip.stop(); Chip.play('palace'); } },
    ],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    const S = { mode: 'intro', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 20000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'easy' ? 2 : this.contStock(), conts: 0 }; BB.dipRun(S, this.id);   // the operator's DIP settings (core.js)
    this.S = S; this.loadStage(true);
    S.mode = 'opening'; S.t = 0; S.sp = 0; S.opF = 0; S.typed = 0; Chip.stop(); Chip.play('opening');
  },
  loadStage(fresh) {
    const S = this.S, def = this.def();
    this.L = Ph.makeLevel(def);
    if (fresh) { S.got = this.L.dango.map(() => 0); S.bonus = def.bonus + (S.round - 1) * 1000; S.itemsShown = 0; S.moon = null; S.hurry = 0; S.tmode = 0; S.tover = 0; S.fanGot = this.L.fans.map(() => 0); }
    this.L.dango.forEach((d, i) => { d.got = !!S.got[i]; });
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame || 0;
    this.resetActors();
    const bk = S.tut ? 'T' + S.tut.i : S.stage;
    if (this.bgStage !== bk) { this.bake(def.theme, S.tut ? 20 + S.tut.i : S.stage + 1); this.bgStage = bk; }
    if (S.tut) { S.mode = 'ready'; S.t = 40; S.tut.ok = 0; S.tut.hop = 0; S.tut.kick = 0; if (this.onTut) this.onTut(); return; }   // a lesson starts at once, its music running on
    Chip.stop(); Chip.play('start');
  },
  resetActors() {
    const S = this.S, L = this.L;
    S.P = Ph.newPlayer(L); S.P.inv = 100;   // a short blink of safety at the start of a life
    // EASY: every other small yokai of each kind stays home (fewer chasers)
    const seen = {}, spawns = S.gm === 'easy' ? L.spawns.filter(s => s.type === 'oni' || s.type === 'crow' || (seen[s.type] = (seen[s.type] || 0) + 1) % 2 === 1) : L.spawns;
    S.en = spawns.map((s, i) => ({ id: i, type: s.type, x: s.x, y: s.y, dir: s.dir, st: s.type === 'crow' || s.type === 'oni' ? 'wait' : 'walk', t: 0, vx: 0, vy: 0, home: { x: s.x, y: s.y }, wait: s.type === 'crow' ? 240 : s.type === 'oni' ? (S.tut ? L.def.oniWait || 60 : Math.round((480 + i * 300) / this.oniHaste())) : 0 }));   // the oni come in after a while, one by one
    // later rounds bring more of them (こあ 2026-12-11「周回の難易度はもっと上げて良い・敵を増やしても良い」): from the tengu's perch, the extra oni from an oni door
    const oni = L.spawns.find(s => s.type === 'oni'), extra = EXTRA.slice(0, Math.max(0, S.round - 1));
    // ARCADE only: the kasa-obake (one from the start of every stage, two from round 3) — こあ「アーケードは専用のちょっと厄介な敵」
    if (S.gm === 'arcade') for (let k = 0; k < (S.round >= 3 ? 2 : 1); k++) S.en.push({ id: S.en.length, type: 'kasa', x: L.perch.x, y: L.perch.y, dir: k ? 1 : -1, st: 'wait', t: 0, vx: 0, vy: 0, home: { x: L.perch.x, y: L.perch.y }, wait: Math.round((360 + k * 600) / this.oniHaste()), hops: 0 });
    extra.forEach((type, k) => { const h = type === 'oni' && oni ? oni : L.perch; S.en.push({ id: S.en.length, type, x: h.x, y: h.y, dir: k % 2 ? 1 : -1, st: 'wait', t: 0, vx: 0, vy: 0, home: { x: h.x, y: h.y }, wait: Math.round((type === 'oni' ? 900 + k * 240 : type === 'crow' ? 420 : 300 + k * 200) / this.oniHaste()) }); });
    S.dar = []; S.fx = []; S.pops = []; S.item = null; S.chain = 0; S.chainT = 0; S.kick = 0; S.kickT = 0; S.pow = 0; S.gcd = 0; S.gust = null; S.winds = []; S.goo = null; if (!S.fanGot) S.fanGot = L.fans.map(() => 0);
    S.tengu = { st: 'idle', t: 0, next: 120, side: 1 }; S.onibi = null; S.over = 0; S.dieT = 0; S.clearT = 0; S.frame = S.frame || 0;
  },
  // round speed-up: 1.00 / 1.28 / 1.56 / 1.84 / 2.10 (was +0.18 a round up to 1.6; こあ「周回の難易度上昇はもっと上げて良い」)
  // from round 6 a gentle +0.05 a round up to 2.6 at round 15 (こあ 2026-12-16「6周目以降も緩やかに難易度が上昇するように」: a bot looped on for ever at a flat 2.1)
  spd() { const r = this.S.round; return (this.S.gm === 'easy' ? 0.72 : r <= 5 ? 1 + (r - 1) * 0.28 : Math.min(2.6, 2.1 + (r - 5) * 0.05)) * BB.rk(this.S, 0.08); },   // (× the DIP rank, core.js BB.rk)   // EASY: slower yokai, rarer daruma
  oniHaste() { return (this.S.gm === 'easy' ? 0.8 : 1 + (this.S.round - 1) * 0.2) * BB.rk(this.S, 0.08); },
  powT() { return this.S.gm === 'easy' ? POW_T * 1.5 : POW_T; },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife = S.nextLife >= 190000 ? 1e9 : S.nextLife + (S.nextLife === 20000 ? 30000 : S.nextLife === 50000 ? 40000 : 50000); Chip.sfx('oneup'); S.pops.push({ x: 160, y: 120, t: 80, n: '1UP!', c: 'm' }); }   // five at most: 20000 50000 90000 140000 190000 (19万点で打ち止め, こあ 2026-12-16)
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') this.overSfx();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : S.crushed ? 300 : 470) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }   // without a continue the bills come down first (screens.js)
    if (S.mode === 'opening' || S.mode === 'ending' || S.mode === 'eserve' || S.mode === 'etear') return this.stepStory();
    if (S.bon) return this.stepBonus();
    const L = this.L;
    S.frame++;
    Ph.stepClouds(L, S.frame);
    const bp = S.frame % 240; L.blinkOn = bp < 190; L.blinkWarn = bp >= 150 && bp < 190;
    if (S.mode === 'intro') { this.introSfx(S.t); if (S.t > 150) { S.mode = 'ready'; S.t = 0; } return; }
    if (S.mode === 'ready') { if (S.t === 1) Chip.play(this.def().music, { tempo: S.hurry ? 1.15 : 1 }); if (S.t > 70) { S.mode = 'play'; S.t = 0; } this.stepFx(); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    // ---- play ----
    const P = S.P;
    const inp = { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a') };
    const ox = P.x;
    const sup0 = P.st === 'ground' ? Ph.support(L, P.x, P.y) : null, onGoo = !!(sup0 && sup0.kind === T.STICKY);
    const ev = Ph.step(P, inp, L);
    // on sticky mochi: pink blobs squish out under her feet, and a jump off it pulls strings of mochi that snap
    if (onGoo && P.st === 'ground' && Math.abs(P.vx) > 0.2 && S.frame % 9 === 0) S.fx.push({ k: 'goo', x: P.x - P.face * 3, y: P.y - 1, vx: -P.face * 0.3, vy: -0.7, t: 14 });
    if (onGoo && P.st === 'air') S.goo = { x: P.x, y: P.y, t: 0 };
    else if (S.goo && (P.st !== 'air' || ++S.goo.t > 18)) S.goo = null;
    for (const e of ev) {
      if (e === 'jump') { Chip.sfx('jump'); this.dust(P.x, P.y, 3); }
      else if (e === 'land') { Chip.sfx('land'); this.dust(P.x, P.y, 4); }
      else if (e === 'spring') { Chip.sfx('spring'); }
    }
    if (ev.includes('climb') && S.frame % 10 === 0) Chip.sfx('climb');
    if (P.inv > 0) P.inv--;
    if (P.skid === 5 && P.st === 'ground') this.dust(P.x - P.face * 4, P.y, 3);
    // the fan: an item on the board, good for POW_T frames
    L.fans.forEach((f, i) => {
      if (S.fanGot[i]) return;
      if (Ph.canTake(L, P, f.x, f.y, 9, 18)) { S.fanGot[i] = 1; S.pow = this.powT(); S.gcd = 0; Chip.sfx('oneup'); this.sparkle(f.x, f.y - 8, 10); S.pops.push({ x: f.x, y: f.y - 20, t: 60, n: 'FAN!', c: 'x' }); }
    });
    if (S.pow > 0) { S.pow--; if (S.pow < 120 && S.pow % 30 === 0) Chip.sfx('tick'); if (S.pow === 0) Chip.sfx('bonk'); }
    if (S.gcd > 0) S.gcd--;
    if (IN.p('b') && S.pow > 0 && !S.gust && !S.gcd && P.st !== 'lad' && P.st !== 'pole') { S.gust = { x: P.x, y: P.y, dir: P.face, t: 0 }; S.gcd = 22; Chip.sfx('fan'); P.fanT = 16; this.blow(P); }
    if (P.fanT > 0) P.fanT--;
    if (S.gust) { S.gust.t++; if (S.gust.t > 16) S.gust = null; }
    // dango
    let gotAny = false;
    L.dango.forEach((d, i) => {
      if (d.got) return;
      if (Ph.canTake(L, P, d.x, d.y, 7, 14)) {
        d.got = true; S.got[i] = 1; gotAny = true;
        S.chain = S.chainT > 0 ? Math.min(99, S.chain + 1) : 1; S.chainT = 70;   // (no cap in play: a stage has at most 34, こあ 2026-12-16)
        Chip.sfx('dango' + Math.min(11, S.chain - 1));
        this.addScore(S.chain <= 10 ? 50 * S.chain : 500 + 10 * (S.chain - 10), d.x, d.y - 16, S.chain >= 5 ? 'm' : '7');   // 50 a step to x10, then 10 a step (こあ 2026-12-16)
        this.sparkle(d.x, d.y - 7, 6);
      }
    });
    if (S.chainT > 0) S.chainT--;
    const left = L.dango.filter(d => !d.got).length;
    // fruit appears after a third and two thirds of the dango
    const total = L.dango.length, taken = total - left;
    if (S.itemsShown < 2 && taken >= Math.floor(total * (S.itemsShown + 1) / 3) && L.items.length) { S.itemsShown++; const it = L.items[0]; S.item = { x: it.x, y: it.y, t: 600, kind: Math.min(4, S.stage) }; Chip.sfx('door'); }
    if (S.item) {
      S.item.t--; if (S.item.t <= 0) S.item = null;
      else if (Ph.canTake(L, P, S.item.x, S.item.y, 12, 16)) { this.addScore(ITEM_PTS[S.item.kind], S.item.x, S.item.y - 20, 'm'); Chip.sfx('item'); this.sparkle(S.item.x, S.item.y - 8, 10); S.item = null; }
    }
    // the tengu (in the tutorial only in the last lesson, and he throws nothing)
    if (!S.tut || this.def().goal === 'moon') this.stepTengu(left);
    // moon mochi
    if (S.moon) {
      S.moon.t++;
      if (S.moon.t > 30 && P.x + 4 > S.moon.x && P.x - 4 < S.moon.x + 16 && P.y - 13 < S.moon.y + 16 && P.y > S.moon.y) { S.mode = 'clear'; S.t = 0; if (S.tmode) S.bonus = 0; Chip.stop(); Chip.sfx('moon'); this.addScore(1000, S.moon.x + 8, S.moon.y - 8, 'm'); return; }
    }
    // bonus timer
    // (こあ2 2026-12-13「タイムオーバーで一機失う」): HURRY! (faster song and yokai, the onibi) comes as the warning at HURRY_AT
    // left; at 0 it is TIME OVER, a miss, and the next life gets TIME_REFILL as plain TIME (no bonus paid for it at the clear)
    if (S.frame % 100 === 0 && S.bonus > 0 && !S.tut) {
      S.bonus -= 100;
      if (S.bonus <= HURRY_AT && !S.hurry) { S.hurry = 1; Chip.tempo(1.15); Chip.sfx('warn'); S.pops.push({ x: 160, y: 100, t: 120, n: 'HURRY!', c: 'p' }); S.onibi = { x: 160, y: -10, st: 'chase', t: 0 }; }
      if (S.bonus <= 0) { S.bonus = 0; S.tover = 1; S.pops.push({ x: 160, y: 100, t: 190, n: 'TIME OVER', c: 'p', s: 2 }); return this.die(); }
    }
    // enemies
    this.stepEnemies(ox);
    this.stepFx();
    // hazards
    if (!P.inv) {
      const pb = { x0: P.x - 3, x1: P.x + 3, y0: P.y - 11, y1: P.y - 1 };
      let dead = false;
      const sp = Ph.tile(L, Math.floor(P.x / 8), Math.floor((P.y - 1) / 8)); if (sp === T.SPIKE) dead = true;
      for (const m of L.mallets) { if (this.malletDown(m) && pb.x1 > m.x + 2 && pb.x0 < m.x + 22 && pb.y1 > m.y - 22 && pb.y0 < m.y) dead = true; }
      if (P.y > 236) dead = true;
      if (dead) return this.die();
    }
    if (S.combo) S.combo--;
    if (S.tut) this.stepTut(left);
  },
  malletCycle(m) { return (this.S.frame + m.phase * 4) % 96; },
  malletDown(m) { const c = this.malletCycle(m); return c >= 70 && c < 84; },
  stepTengu(left) {
    const S = this.S, tg = S.tengu, def = this.def();
    tg.t++;
    if (left === 0 && tg.st !== 'angry' && tg.st !== 'fly' && tg.st !== 'gone') { tg.st = 'angry'; tg.t = 0; Chip.sfx('warn'); }
    if (tg.st === 'idle') {
      if (tg.t >= tg.next && !S.tut) { tg.st = 'wind'; tg.t = 0; }
    } else if (tg.st === 'wind') {
      if (tg.t === 24) {
        const L = this.L, side = rng(S) < 0.5 ? -1 : 1;
        S.dar.push({ x: L.perch.x + 12 + side * 6, y: L.perch.y, vx: side, vy: -1.6, st: 'air', t: 0, rot: 0, spd: (0.95 + S.stage * 0.06) * this.spd(), id: S.frame });   // a daruma rolls a little slower than Pyon runs
        Chip.sfx('throw');
      }
      if (tg.t > 40) { tg.st = 'idle'; tg.t = 0; tg.next = Math.round(def.throwEvery * 1.45 / this.spd() * (0.75 + rng(S) * 0.5) * (S.hurry ? 0.7 : 1)); }
    } else if (tg.st === 'angry') {
      if (tg.t === 50) { S.moon = { x: this.L.perch.x + 4, y: this.L.perch.y - 16, t: 0 }; Chip.sfx('door'); }
      if (tg.t > 60) { tg.st = 'fly'; tg.t = 0; }
    } else if (tg.st === 'fly') { if (tg.t > 90) tg.st = 'gone'; }
  },
  stepEnemies(ox) {
    const S = this.S, L = this.L, P = S.P, spd = this.spd();
    const all = S.en.concat(S.dar);
    // gust
    if (S.gust && S.gust.t >= 2 && S.gust.t <= 12) {
      const gx0 = S.gust.dir > 0 ? S.gust.x + 2 : S.gust.x - 46, gx1 = gx0 + 44, gy0 = S.gust.y - 18, gy1 = S.gust.y + 2;
      for (const e of all) {
        if (e.st === 'kicked' || e.st === 'stun' || e.st === 'wait' || e.st === 'spawn') continue;
        const ex = S.gust.x + Ph.wdx(e.x, S.gust.x), top = e.type === 'oni' ? 30 : 12;
        if (ex + 6 > gx0 && ex - 6 < gx1 && e.y > gy0 && e.y - top < gy1) {
          if (e.type === 'crow') { this.kickOff(e); continue; }
          if (e.st === 'fall') continue;
          if (e.type === 'oni') { this.stun(e, 170); this.sparkle(e.x, e.y - 28, 4); continue; }
          if (S.dar.includes(e)) { if (e.st === 'wob') e.st = 'roll'; e.vx = -e.vx; e.spd *= 1.6; e.back = 1; e.hot = 1; this.sparkle(e.x, e.y - 8, 3); continue; }
          this.stun(e, 200); this.sparkle(e.x, e.y - 12, 4);
        }
      }
    }
    for (const e of S.en) this.stepEnemy(e, spd);
    for (const d of S.dar) this.stepDaruma(d);
    S.dar = S.dar.filter(d => !d.dead);
    if (S.onibi) { const o = S.onibi; o.t++; const ang = Math.atan2(P.y - 8 - o.y, P.x - o.x); const sp = 0.42 * spd; o.x += Math.cos(ang) * sp; o.y += Math.sin(ang) * sp; if (o.stun > 0) { o.stun--; o.x -= Math.cos(ang) * sp; o.y -= Math.sin(ang) * sp; } }
    // a hot daruma (blown back by the fan) knocks out what it hits
    // the oni and the kasa-obake can't be beaten (こあ2 2026-12-15「からかさおばけもアオベエと同じく倒せない敵に」): a hot daruma only stuns them and bounces off
    for (const d of S.dar) if (d.hot) for (const e of S.en) if (e.st !== 'kicked' && e.st !== 'wait' && e.st !== 'spawn' && Math.abs(Ph.wdx(e.x, d.x)) < 12 && Math.abs(e.y - d.y) < 12) { if (e.type === 'oni' || e.type === 'kasa') { if (e.st !== 'stun' && e.st !== 'fall') this.stun(e, e.type === 'oni' ? 170 : 200); d.vx = -d.vx; } else this.kickOff(e); }
    // jump-over scoring
    if (P.st === 'air') {
      let n = 0;
      for (const e of all) {
        if (e.st === 'kicked' || e.st === 'wait' || e.type === 'oni' || e.jumped === S.frame) continue;
        // crossed: Pyon's side of it flipped since the last frame, whoever moved (she may jump straight up as it walks under)
        const a = e.rel != null ? e.rel : Ph.wdx(ox, e.x), b = Ph.wdx(P.x, e.x), crossed = a * b <= 0 && a !== b && Math.abs(a) < 40;
        if (crossed && P.y < e.y - 12 && P.y > e.y - 48 && !e.over) { e.over = 30; n++; }
        // the hop lesson passes on any clean jump over it, not only one high enough to score (こあ 2026-12-11「スコアが入る感じで飛ばないと進まない」)
        if (S.tut && crossed && P.y < e.y - 6 && P.y > e.y - 64) S.tut.hop = 1;
      }
      if (n) { const pts = n === 1 ? 100 : n === 2 ? 300 : 600; this.addScore(pts, P.x, P.y - 24, 'x'); Chip.sfx('item'); }
    }
    for (const e of all) { if (e.over > 0) e.over--; e.rel = Ph.wdx(P.x, e.x); }
    // contact
    if (P.inv) return;
    const hit = (e, r) => Math.abs(Ph.wdx(e.x, P.x)) < r && Math.abs((e.y - 6) - (P.y - 6)) < r + 1;
    for (const e of all) {
      if (e.st === 'kicked' || e.st === 'wait' || e.st === 'spawn') continue;
      if (e.type === 'oni') {   // tall: its body reaches higher than Pyon can jump
        if (Math.abs(Ph.wdx(e.x, P.x)) < 8.5 && P.y > e.y - 33 && P.y - 12 < e.y && e.st !== 'stun') return this.die();
        continue;
      }
      if (!hit(e, 6.5)) continue;
      if (e.st === 'stun') { if (e.type !== 'kasa') this.kickOff(e); continue; }   // a stunned kasa-obake is harmless but can't be kicked, like the oni
      if (e.hot) { this.kickOff(e); continue; }   // a daruma Pyon blew back is hers: touching it kicks it away (it used to kill her)
      return this.die();
    }
    if (S.onibi && Math.abs(Ph.wdx(S.onibi.x, P.x)) < 7 && Math.abs(S.onibi.y - (P.y - 7)) < 8 && !(S.onibi.stun > 0)) return this.die();
    if (S.onibi && S.gust && S.gust.t > 2 && S.gust.t < 12 && Math.abs(S.onibi.x - (S.gust.x + S.gust.dir * 22)) < 24 && Math.abs(S.onibi.y - (S.gust.y - 8)) < 14) S.onibi.stun = 120;
  },
  kickOff(e) {
    const S = this.S;
    S.kick = S.kickT > 0 ? Math.min(5, S.kick + 1) : 1; S.kickT = 180;
    const pts = 200 * Math.pow(2, S.kick - 1);
    this.addScore(pts, e.x, e.y - 20, S.kick >= 3 ? 'm' : 'x');
    if (S.tut) S.tut.kick = 1;
    e.st = 'kicked'; e.t = 0; e.vy = -3.2; e.vx = (Ph.wdx(e.x, S.P.x) < 0 ? -1.4 : 1.4); Chip.sfx('kick'); this.sparkle(e.x, e.y - 8, 6);
    if (S.dar.includes(e)) { e.dead = false; }
  },
  // where a chaser wants to go: Pyon herself when on the same floor, else the nearest ladder (reachable along this floor,
  // either way round the wrap) that leads toward her floor. {x, lad} or null.
  route(e) {
    const S = this.S, L = this.L, P = S.P, py = P.st === 'ground' || P.st === 'lad' || P.st === 'pole' ? P.y : P.y + 8;
    if (Math.abs(py - e.y) < 6) return { x: P.x };
    const up = py < e.y, cands = L.ladders.filter(l => up ? l.bot === e.y : l.top === e.y);
    let best = null, bd = 1e9;
    for (const l of cands) for (const dir of [-1, 1]) {
      let d = Ph.wdx(l.cx, e.x) * dir; if (d < 0) d += 320; if (d > 300) continue;
      let ok = true; for (let k = 4; k < d; k += 4) if (!Ph.support(L, Ph.wrapX(e.x + dir * k), e.y)) { ok = false; break; }
      // prefer the ladder whose far end is nearer to Pyon
      const cost = d + Math.abs(Ph.wdx(l.cx, P.x)) * 0.35;
      if (ok && cost < bd) { bd = cost; best = { x: l.cx, lad: l, dir }; }
    }
    return best;
  },
  stun(e, n) { if (e.st !== 'stun') e.pre = e.st; e.st = 'stun'; e.t = 0; e.stunT = n; Chip.sfx('stun'); },
  stepEnemy(e, spd) {
    const S = this.S, L = this.L, P = S.P;
    e.t++;
    if (S.kickT > 0) S.kickT--;
    if (e.st === 'kicked') { e.vy += 0.18; e.x += e.vx; e.y += e.vy; if (e.y > 270) { e.st = 'wait'; e.wait = 300; } return; }
    if (e.st === 'wait') { if (--e.wait <= 0) { if (e.type === 'crow') { e.st = 'fly'; e.dir = rng(S) < 0.5 ? 1 : -1; e.x = e.dir > 0 ? -12 : 332; e.y = 40 + rng(S) * 70; e.t = 0; } else if (e.type === 'oni') { e.st = 'spawn'; e.t = 0; e.x = e.home.x; e.y = e.home.y; Chip.sfx('door'); } else { e.st = 'spawn'; e.t = 0; e.x = L.perch.x + 12; e.y = L.perch.y; e.dir = rng(S) < 0.5 ? -1 : 1; } } return; }
    if (e.st === 'spawn') { if (e.t > 60) { e.st = 'walk'; e.dir = Ph.wdx(P.x, e.x) < 0 ? -1 : 1; } return; }
    // a stunned climber stays on its ladder and climbs on afterwards (it used to come round as 'walk' mid-ladder and stick)
    // a floor that blinks away under it (5面): stunned ones drop where they are, still stunned
    if (e.st === 'stun' && e.pre !== 'climb' && !Ph.support(L, e.x, e.y)) { const y0 = e.y; e.vy = Math.min(4, (e.vy || 0) + 0.3); e.y += e.vy; for (let r = Math.floor(y0 / 8) + 1; r * 8 <= e.y; r++) if (Ph.support(L, e.x, r * 8)) { e.y = r * 8; e.vy = 0; break; } if (e.y > 230) { e.y = 216; e.vy = 0; } }
    if (e.st === 'stun') { if (--e.stunT <= 0) { e.st = e.pre === 'climb' && e.lad ? 'climb' : 'walk'; e.pre = null; e.tgtT = 0; if (e.type === 'kasa' && !Ph.support(L, e.x, e.y)) { e.st = 'fall'; e.vy = 0; e.vx = 0; } } return; }
    if (e.type === 'crow') {
      if (e.st !== 'fly') { e.st = 'wait'; e.wait = 200; return; }
      e.x += e.dir * 1.0 * spd; e.y += Math.sin(e.t / 22) * 0.7;
      if (e.t > 60 && Math.abs(e.x - P.x) < 50 && P.y - 10 > e.y && !e.swoop) { e.swoop = 1; }
      if (e.swoop) { e.y += 0.6; if (e.y > P.y + 30) e.swoop = 0; }
      if (e.x < -20 || e.x > 340) { e.st = 'wait'; e.wait = 200 + (rng(S) * 160 | 0); e.swoop = 0; }
      return;
    }
    // small ones are quick; the oni is slow but never gives up
    const sp = (e.type === 'oni' ? 0.4 : e.type === 'wisp' ? 0.72 : 0.85) * spd * (S.hurry ? 1.2 : 1);
    if (e.st === 'climb') {
      const span = Ph.ladderSpan(L, e.lad.c, e.y + (e.cdir > 0 ? 1 : 0));
      e.y += e.cdir * sp * (e.type === 'oni' ? 0.9 : 0.8);
      if (e.cdir < 0 && e.y <= span.top) { e.y = span.top; e.st = 'walk'; e.cool = 24; e.tgtT = 0; }
      else if (e.cdir > 0 && e.y >= span.bot) { e.y = span.bot; e.st = 'walk'; e.cool = 24; e.tgtT = 0; }
      return;
    }
    // walking (or standing) on a floor that has just blinked away: drop, don't pace on thin air (こあ「穴が開いたら敵が落ちるべきなのに、その場で止まって高速で左右する」)
    if ((e.st === 'walk' || e.st === 'crouch') && !Ph.support(L, e.x, e.y)) { e.st = 'fall'; e.vy = 0; e.vx = 0; }
    if (e.st === 'fall') { e.vy = Math.min(4, e.vy + 0.3); const ny = e.y + e.vy; const r = Math.floor(ny / 8); if (ny >= r * 8 && Math.floor(e.y / 8) < r && Ph.support(L, e.x, r * 8)) { e.y = r * 8; e.st = e.roll > 0 ? 'roll' : 'walk'; e.vy = 0; } else e.y = ny; if (e.y > 230) { e.y = 216; e.st = 'walk'; } e.x = Ph.wrapX(e.x + e.vx); return; }
    // kasa-obake: stands, hops toward Pyon; every third hop is a big one — up a floor if she is above
    if (e.type === 'kasa') {
      if (e.st === 'hop') {
        e.vy = Math.min(4, e.vy + 0.3); const y0 = e.y; e.y += e.vy; e.x = Ph.wrapX(e.x + e.vx);
        if (Ph.isSolid(Ph.tile(L, Math.floor((e.x + Math.sign(e.vx) * 5) / 8), Math.floor((e.y - 4) / 8)))) e.vx = -e.vx;
        if (e.vy > 0) for (let r = Math.floor(y0 / 8) + 1; r * 8 <= e.y; r++) if (Ph.support(L, e.x, r * 8)) { e.y = r * 8; e.st = 'walk'; e.vy = 0; e.t = 0; break; }
        if (e.y > 230) { e.y = 216; e.st = 'walk'; e.t = 0; }
        return;
      }
      if (e.t >= Math.round(KASA_REST / Math.min(1.6, spd))) {
        e.hops = (e.hops || 0) + 1; const big = e.hops % 3 === 0, dx = Ph.wdx(P.x, e.x);
        if (rng(S) < 0.75) e.dir = dx < 0 ? -1 : 1;
        e.st = 'hop'; e.t = 0; e.vx = e.dir * (big ? 1.0 : 1.3) * Math.min(1.4, spd);
        e.vy = big && P.y < e.y - 8 ? -6.4 : big ? -3.8 : -2.4;
      }
      return;
    }
    if (e.type === 'tanuki') {
      if (e.st === 'crouch') { if (e.t > 22) { e.st = 'roll'; e.t = 0; e.roll = 80; Chip.sfx('throw'); } return; }
      if (e.st === 'roll') {
        e.roll--; e.x = Ph.wrapX(e.x + e.dir * 2.0 * spd);
        if (Ph.isSolid(Ph.tile(L, Math.floor((e.x + e.dir * 5) / 8), Math.floor((e.y - 4) / 8)))) e.dir = -e.dir;
        if (!Ph.support(L, e.x, e.y)) { e.st = 'fall'; e.vy = 0; e.vx = e.dir * 1.2; return; }
        if (e.roll <= 0) { e.st = 'walk'; e.t = 0; }
        return;
      }
      if (e.t > 50 && Math.abs(P.y - e.y) < 2 && Math.abs(Ph.wdx(P.x, e.x)) < 80 && Math.sign(Ph.wdx(P.x, e.x)) === e.dir && P.st === 'ground') { e.st = 'crouch'; e.t = 0; return; }
    }
    if (e.cool > 0) e.cool--;
    // chasers (wisp, oni) follow a route to Pyon, re-planned every so often; a wisp sometimes wanders instead
    if (e.type === 'wisp' || e.type === 'oni') {
      if (!(e.tgtT > 0)) {
        e.tgtT = e.type === 'oni' ? 40 : 60;
        // the first seconds of a life they only wander (a moment to get going); a wisp wanders now and then
        e.tgt = (S.mode === 'play' && S.t < 360) || (e.type === 'wisp' && rng(S) < 0.55) ? null : this.route(e);
        if (e.tgt) e.dir = e.tgt.dir || (Ph.wdx(e.tgt.x, e.x) < 0 ? -1 : 1);
      } else e.tgtT--;
      const g = e.tgt;
      if (g && g.lad && !e.cool && Math.abs(Ph.wdx(g.lad.cx, e.x)) <= sp + 0.5) {
        e.st = 'climb'; e.lad = { c: g.lad.c, cx: g.lad.cx }; e.x = g.lad.cx; e.cdir = g.lad.bot === e.y ? -1 : 1; if (e.cdir > 0) e.y += 1; e.tgt = null; e.tgtT = 0; return;
      }
      if (g && !g.lad && Math.abs(Ph.wdx(g.x, e.x)) < 2) { e.tgtT = 0; }
    }
    const nx = Ph.wrapX(e.x + e.dir * sp);
    const ahead = Ph.support(L, Ph.wrapX(nx + e.dir * 4), e.y);
    if (!ahead || Ph.isSolid(Ph.tile(L, Math.floor((nx + e.dir * 5) / 8), Math.floor((e.y - 4) / 8)))) { e.dir = -e.dir; e.tgtT = Math.min(e.tgtT || 0, 20); }
    else e.x = nx;
  },
  stepDaruma(d) {
    const S = this.S, L = this.L;
    d.t++;
    if (d.st === 'kicked') { d.vy += 0.18; d.x += d.vx; d.y += d.vy; if (d.y > 270) d.dead = true; return; }
    if (d.st === 'stun') { if (--d.stunT <= 0) d.st = 'roll'; return; }
    if (d.st === 'lad') {
      const span = Ph.ladderSpan(L, d.lad.c, d.y + 1); d.y += 1.6;
      if (d.y >= span.bot) { d.y = span.bot; d.st = 'roll'; d.vx = rng(S) < 0.5 ? -1 : 1; }
      return;
    }
    if (d.st === 'air') {
      d.vy = Math.min(4, d.vy + 0.25); const y0 = d.y; d.x = Ph.wrapX(d.x + d.vx * d.spd * 0.7); d.y += d.vy;
      if (d.vy > 0) for (let r = Math.floor(y0 / 8) + 1; r * 8 <= d.y; r++) { if (Ph.support(L, d.x, r * 8)) { d.y = r * 8; if (d.vy > 2.2) { d.vy = -1.4; Chip.sfx('bonk'); } else { d.vy = 0; d.st = 'roll'; } break; } }
      if (d.y > 236) d.dead = true;
      d.rot += d.vx * 0.2; return;
    }
    // okiagari-koboshi: after a run it stops, sits up and wobbles, then rolls on — often turning toward Pyon
    // (こあ 2026-12-11「ダルマ、やたら早く動くけどコンセプトは？」→ 起き上がりこぼしの動き)
    if (d.st === 'wob' && !Ph.support(L, d.x, d.y)) { d.st = 'air'; d.vy = 0; d.vx = d.vx || 1; }
    if (d.st === 'wob') {
      if (++d.wt >= WOB_T) { d.st = 'roll'; d.run = 0; if (rng(S) < 0.6) d.vx = Ph.wdx(S.P.x, d.x) < 0 ? -1 : 1; }
      return;
    }
    // rolling
    d.run = (d.run || 0) + 1;
    if (!d.hot && d.run > (d.runFor || (d.runFor = 70 + Math.floor(rng(S) * 50))) && Ph.support(L, d.x, d.y) && !Ph.ladderBelow(L, d.x, Math.round(d.y))) { d.st = 'wob'; d.wt = 0; d.runFor = 70 + Math.floor(rng(S) * 50); d.rot = 0; Chip.sfx('land'); return; }
    d.x += d.vx * d.spd; d.rot += d.vx * d.spd * 0.18;
    if (d.x < 6 || d.x > 314) { if (d.y >= 216) { d.dead = true; this.puff(Math.max(6, Math.min(314, d.x)), d.y - 8); return; } }
    d.x = Ph.wrapX(d.x);
    if (Ph.isSolid(Ph.tile(L, Math.floor((d.x + d.vx * 6) / 8), Math.floor((d.y - 4) / 8)))) d.vx = -d.vx;
    const la = Ph.ladderBelow(L, d.x, Math.round(d.y));
    if (la && Math.abs(d.x - la.cx) < d.spd && d.lastLad !== la.c * 100 + d.y && !d.back) { d.lastLad = la.c * 100 + d.y; if (rng(S) < 0.22) { d.st = 'lad'; d.lad = la; d.x = la.cx; d.y += 1; return; } }
    if (!Ph.support(L, d.x, d.y)) { d.st = 'air'; d.vy = 0; d.back = 0; }   // stays hot (harmless to Pyon) when it drops a floor (こあ「転がるダルマ：自分が当たっても死にます」)
  },
  die() {
    const S = this.S; S.mode = 'dying'; S.t = 0; if (!S.tut) Chip.stop(); Chip.sfx('die'); S.P.vy = -3; S.shake = 14;
  },
  stepDying() {
    const S = this.S, P = S.P;
    if (S.t > 40) { P.vy = Math.min(4, P.vy + 0.2); P.y += P.vy; }
    if (S.t === 50 && !S.tut) Chip.play('miss');
    if (S.tut && S.t > 130) { this.loadStage(true); return; }   // a lesson just starts again
    if (S.t > 200) {
      if (S.tover) { S.tover = 0; S.tmode = 1; S.bonus = TIME_REFILL; S.hurry = 0; }   // a little TIME for the next life (or after a continue)
      S.lives--;
      if (S.lives <= 0) { if (S.cont > 0) { S.mode = 'continue'; S.t = 0; Chip.stop(); } else { S.mode = 'gameover'; S.t = 0; Chip.play('over'); } return; }   // the continue countdown is just its ticks; the game-over jingle comes when it ends
      this.resetActors(); S.mode = 'ready'; S.t = 0;
    }
    this.stepFx();
  },
  /* ---- the tutorial: ten short lessons on the real game (stages.js TUT) ---- */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, tut: { i: 0, ok: 0, hop: 0, kick: 0 } };
    this.loadStage(true); Chip.hold(this.def().music, () => this.S.tut);
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  // the lesson's line, drawn on the screen itself (こあ 2026-12-11「ゲーム画面側で文字を出すようにしてほしい」): Japanese in the 16px glyphs,
  // other languages in the arcade font when every letter is in it (English, Indonesian); null leaves it to the page (accents, other scripts)
  tutLines() {
    const S = this.S; if (!S || !S.tut) return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'X', F: 'Z' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    if (this.ja()) { const fw = c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0), sj = s => s.replace(/\{J\}/g, fw(k.J)).replace(/\{F\}/g, fw(k.F)); return { ja: 1, l: ((k.touch && JA.tap[TUT[S.tut.i].key]) || JA.tut[S.tut.i]).map(sj) }; }
    const key = TUT[S.tut.i].key + (k.touch && TUT_TOUCH.includes(TUT[S.tut.i].key) ? 't' : ''), t = this.tutStr && this.tutStr(key); if (!t) return null;
    const u = sub(t).replace(/[\u2018\u2019]/g, "'").toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic) or too long for 3 lines: the hall's dot letters (js/tutfont.js)
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 296);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 37 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 3 ? BB.TF.lines(sub(t), 296) : { ja: 0, l };
  },
  drawTutCap() {
    const S = this.S, T = this.tutLines(); if (!T || S.mode === 'clear') return;
    const g = D.g, big = T.ja || T.u, lh = big ? 18 : 10, h = T.l.length * lh + (big ? 6 : 8);
    const w = Math.min(312, Math.max(...T.l.map(s => T.u ? BB.TF.w(s) : T.ja ? this.jw(s) : D.tw(s))) + 20), x = 160 - (w >> 1), y = 20;
    // see-through while Pyon is behind it
    const P = S.P, under = P && P.y > y - 4 && P.y - 18 < y + h && P.x > x - 8 && P.x < x + w + 8;
    g.globalAlpha = under ? 0.3 : 0.82; D.rect(x + 1, y, w - 2, h, '0'); D.rect(x, y + 1, w, h - 2, '0');
    g.globalAlpha = under ? 0.4 : 1;
    const bc = S.tut.ok ? 'm' : '4'; D.rect(x + 2, y, w - 4, 1, bc); D.rect(x + 2, y + h - 1, w - 4, 1, bc); D.rect(x, y + 2, 1, h - 4, bc); D.rect(x + w - 1, y + 2, 1, h - 4, bc);
    D.px(x + 1, y + 1, bc); D.px(x + w - 2, y + 1, bc); D.px(x + 1, y + h - 2, bc); D.px(x + w - 2, y + h - 2, bc);
    const c = S.tut.ok ? 'm' : '7';
    T.l.forEach((s, i) => { if (T.u) BB.TF.text(s, 160, y + 3 + i * lh, c, { a: 'c' }); else if (T.ja) this.jtext(s, 160, y + 3 + i * lh, c, { a: 'c' }); else D.text(s, 160, y + 5 + i * lh, c, { a: 'c' }); });
    g.globalAlpha = 1;
  },
  stepTut(left) {
    const S = this.S, T = S.tut, g = this.def().goal;
    if (!T.ok && S.mode === 'play' && ((g === 'dango' && left === 0) || (g === 'hop' && T.hop) || (g === 'kick' && T.kick))) {
      T.ok = 1; T.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: S.P.x, y: S.P.y - 26, t: 70, n: 'OK!', c: 'm' }); this.sparkle(S.P.x, S.P.y - 8, 10); if (this.onTut) this.onTut();
    }
    if (T.ok) S.P.inv = Math.max(S.P.inv || 0, 2);   // nothing can spoil a lesson already passed
    if (T.ok && ++T.okT > 75) { T.i++; S.got = null; this.loadStage(true); }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },
  stepClear() {
    const S = this.S;
    if (S.tut) { if (Chip.holding()) { Chip.release(); Chip.stop(); } if (S.t === 30) Chip.play('clear'); if (S.t > 260) { this.endTutorial(true); return; } this.stepFx(); return; }
    if (S.t === 30) Chip.play('clear');
    if (S.t === 26) Chip.sfx('scroll');   // the IOU unrolling (from 24; the Mega Drive's busy first frame wants the sound a little later)
    if (S.t > 230 && S.bonus > 0) { const k = Math.min(S.bonus, 100); S.bonus -= k; this.addScore(k); if (S.t % 3 === 0) Chip.sfx('bead'); }
    if (S.t > 230 && S.bonus <= 0 && !S.clearT) S.clearT = S.t;
    if (S.clearT && S.t === S.clearT + 6) Chip.sfx('stamp');   // the PAID seal comes down (screens.js drawClear: it shrinks onto the debt over 6 frames)
    if (S.clearT && S.t === S.clearT + 10) Chip.sfx('brush');  // the stroke through the stage's name
    if (S.clearT && S.t > S.clearT + 90) {
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.ec = 1; Chip.play('palace'); return; }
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
  // CONTINUE? 9..0 with a YES / NO choice (こあ 2026-12-11「YES NOの選択肢型に」): left/right moves, A/START decides;
  // YES goes on from this stage with 3 lives and the score back to 0; NO or the count running out ends the game
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    // YES: Tsukimi pays a coin into the censer, the bills burn, then play goes on (screens.js drawContinue)
    if (S.cyes != null) {
      S.cyes++;
      if (S.cyes === 12) Chip.sfx('paid');   // PAID! lands (its first letter), the coin rings in the censer
      if (S.cyes === 22) Chip.sfx('burn');   // the bills catch fire
      if (S.cyes > 56) { S.cyes = null; S.cend = null; S.cs = null; this.resetActors(); S.mode = 'ready'; S.t = 0; Chip.play(STAGES[S.stage].music); }
      return;
    }
    // the count ran out or NO: Kurobane cries PAY UP! and the bills come down on her, then GAME OVER
    if (S.crush != null) {
      S.crush++;
      this.crushSfx(S.crush);
      if (S.crush === 110) Chip.play('over');
      if (S.crush >= 170) { S.thrown = Math.min(9, Math.floor(S.cend / 60)); S.crush = null; S.cend = null; S.crushed = 1; S.mode = 'gameover'; S.t = 0; }
      return;
    }
    const lose = () => { S.cs = null; S.cont = 0; S.crush = 0; S.cend = S.t; Chip.stop(); Chip.sfx('throw'); };
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = 20000; S.cyes = 0; S.cend = S.t; Chip.sfx('coin'); return; }
      Chip.sfx('select'); lose(); return;
    }
    // countdown over: the incense is out (こあ2 2026-12-13「線香が落ち切ったら上から大量の請求書が降ってきて潰される」)
    if (n < 0) { lose(); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('flick');   // Kurobane flicks a bill at her (screens.js bailiff)
  },
  /* ---- the sounds of the scenes between stages (こあ2 2026-12-13「PAIDのスタンプを押すときなどに効果音が欲しい」), on the frames
     screens.js / drawIntro animate them; the Mega Drive and NEOGEO (megadrive/mochi/src/game.c bt_sfx) play the same */
  // the stage card: Kurobane swoops in and pulls the notice open, it rolls up, he flies off. The King's seal (T 44..50) lands
  // silently: the stamp sound is the PAID seal's alone (こあ2 2026-12-15「Paidで鳴らすハンコの音がステージ開始時にもなるのが気になる」)
  introSfx(t) {
    if (this.S.tut) return;
    if (t === 2 || t === 140) Chip.sfx('whoosh');
    else if (t === 20 || t === 132) Chip.sfx('scroll');
  },
  // the avalanche (u: frames since PAY UP!): the alarm, the bills pouring down, the PAST DUE notice landing on top
  crushSfx(u) {
    if (u === 24) Chip.sfx('warn');
    else if (u > 30 && u < 100 && u % 7 === 0) Chip.sfx('flutter');
    else if (u === 110) Chip.sfx('bonk');
  },
  // GAME OVER: (without a continue the avalanche first,) the King laughing HA HA HA, his seal slamming GAME OVER (v 40..46);
  // THE END: the fireworks going up and bursting (screens.js firework: every 22 frames from 24, bursting 16 frames up), the END seal
  overSfx() {
    const S = this.S, t = S.t;
    if (S.fin) {
      if (t >= 24 && (t - 24) % 22 === 0) Chip.sfx('launch');
      else if (t >= 40 && (t - 40) % 22 === 0) Chip.sfx('boom');
      if (t === 86) Chip.sfx('stamp');
      if (t >= this.POUND0 && (t - this.POUND0) % this.POUND === 0) Chip.sfx('bonk');   // pettan: the kine landing (screens.js pound)
      return;
    }
    const v = S.crushed ? t : t - 170;
    if (!S.crushed) this.crushSfx(t);
    if (v >= 30 && v <= 140 && (v - 30) % 22 === 0) Chip.sfx('laugh');
    if (v === 46) Chip.sfx('slam');
  },
  /* ---- the bonus stage between rounds: MOCHI BOUNCE (see stages.js) ---- */
  startBonus() {
    const S = this.S; this.L = Ph.makeLevel(BONUS);
    const dango = []; for (const [y, ...xs] of BONUS.rows) for (const x of xs) dango.push({ x, y, got: false });
    S.bon = { t: S.gm === 'easy' ? BONUS.time * 1.5 : BONUS.time, n: 0, res: null, lv: 0, aT: -99, sink: 0, best: 0, dango, pads: BONUS.pads.map(([x0, x1, c, k]) => ({ x0, x1, c, k, d: 0, v: 0 })) };
    S.P = { x: 160, y: BONUS.top, vx: 0, vy: 0, face: 1, st: 'sink', fanT: 0, inv: 0 };
    S.fx = []; S.pops = []; S.chain = 0; S.chainT = 0; S.pow = 0; S.winds = []; S.goo = null; S.en = []; S.dar = []; S.moon = null; S.onibi = null; S.item = null;
    S.mode = 'bintro'; S.t = 0;
    if (this.bgStage !== 'B') { this.bake(BONUS.theme, 6); this.bgStage = 'B'; }
    Chip.stop(); Chip.play('start');
  },
  endBonus(res) {
    const S = this.S; S.bon.res = res; S.mode = 'bend'; S.t = 0; Chip.stop();
    if (res === 'perfect') { Chip.play('clear'); this.addScore(BONUS_PERFECT); }
    else if (res === 'miss') { Chip.sfx('die'); this.splash(S.P.x); }
    else Chip.play('miss');
  },
  splash(x) { for (let i = 0; i < 14; i++) { const a = Math.PI * (0.15 + 0.7 * i / 13); this.S.fx.push({ k: 'soup', x, y: 204, vx: Math.cos(a) * (1 + (i % 3) * 0.5), vy: -Math.sin(a) * (2.2 + (i % 4) * 0.4), t: 30 }); } },
  padAt(x) { const B = this.S.bon; return B.pads.find(p => x > (p.x0 <= 8 ? 0 : p.x0 + 2) && x < (p.x1 >= 312 ? 320 : p.x1 - 2)); },   // the outer mochi reach the walls
  stepBonus() {
    const S = this.S, P = S.P, B = S.bon;
    S.frame++;
    // the cushions spring back on their own (a damped wobble) unless Pyon is pressing one down
    for (const p of B.pads) if (!(P.st === 'sink' && p === B.on)) { p.v += -0.28 * p.d - 0.16 * p.v; p.d += p.v; }
    if (S.mode === 'bintro') { if (S.t === 150) Chip.play(window.MochiMusic && window.MochiMusic.songs[BONUS.music] ? BONUS.music : 'st2'); if (S.t > 170) { S.mode = 'bplay'; S.t = 0; B.on = this.padAt(P.x); B.sink = 0; } this.stepFx(); return; }
    if (S.mode === 'bend') {
      if (B.res === 'miss') { P.y += 0.25; }
      else if (P.st === 'air') this.bonusMove(false);
      if (S.t > 260 || (S.t > 90 && (IN.p('a') || IN.p('st')))) {
        if (S.gm === 'easy') { S.bon = null; S.fin = true; S.mode = 'gameover'; S.t = 0; Chip.play('allclear'); return; }   // EASY ends after one round
        S.bon = null; S.round++; S.stage = 0; this.loadStage(true); return;
      }
      this.stepFx(); return;
    }
    if (IN.p('a')) B.aT = S.frame;
    this.bonusMove(true);
    if (S.mode !== 'bplay') return;
    for (const d of B.dango) {
      if (d.got || Math.abs(P.x - d.x) > 9 || P.y - 14 > d.y || P.y < d.y - 14) continue;
      d.got = true; B.n++;
      Chip.sfx('dango' + Math.min(11, (B.n - 1) % 12));
      this.addScore(BONUS_DANGO, d.x, d.y - 16, B.n % 10 === 0 ? 'm' : '7'); this.sparkle(d.x, d.y - 7, 6);
    }
    this.stepFx();
    if (B.n === B.dango.length) return this.endBonus('perfect');
    if (--B.t <= 0) return this.endBonus('time');
    if (B.t <= 300 && B.t % 60 === 0) Chip.sfx('tick');
  },
  // Pyon in the bonus stage: steer in the air, sink into a mochi, bounce out
  bonusMove(live) {
    const S = this.S, P = S.P, B = S.bon;
    if (P.st === 'sink') {
      B.sink++; const k = B.sink / 9, depth = Math.sin(Math.min(1, k) * Math.PI) * 8;
      if (B.on) { B.on.d = depth; B.on.v = 0; }
      P.y = BONUS.top + depth;
      if (live && IN.p('a')) B.aT = S.frame;
      if (B.sink >= 9) {
        // A pressed while sinking (or just before touching down): one step higher; DOWN: the smallest; otherwise one step lower
        const good = live && S.frame - B.aT <= (S.gm === 'easy' ? 16 : 10);
        if (good) { B.lv = Math.min(3, B.lv + 1); Chip.sfx('spring'); this.sparkle(P.x, P.y - 4, 8); S.pops.push({ x: P.x, y: P.y - 18, t: 40, n: B.lv === 3 ? 'MAX!' : 'NICE!', c: B.lv === 3 ? 'm' : 'x' }); }
        else { B.lv = live && IN.h('d') ? 0 : Math.max(0, B.lv - 1); Chip.sfx('jump'); }
        B.aT = -99; P.st = 'air'; P.vy = -BONUS.bounce[B.lv]; P.y = BONUS.top;
        if (B.on) B.on.v = -2.5;
        this.dust(P.x, P.y, 4);
      }
      return;
    }
    // air: gentle steering with momentum, the walls of the screen bounce her back
    const dir = live ? (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0) : 0;
    if (dir) { P.vx = Math.max(-1.5, Math.min(1.5, P.vx + dir * 0.12)); P.face = dir; } else P.vx *= 0.96;
    P.x += P.vx; if (P.x < 6) { P.x = 6; P.vx = Math.abs(P.vx) * 0.5; } if (P.x > 314) { P.x = 314; P.vx = -Math.abs(P.vx) * 0.5; }
    const wasAbove = P.y <= BONUS.top; P.vy = Math.min(5, P.vy + 0.15); P.y += P.vy;
    if (P.vy > 0 && wasAbove && P.y >= BONUS.top) {
      const pad = this.padAt(P.x);
      if (pad) { P.st = 'sink'; B.on = pad; B.sink = 0; P.y = BONUS.top; P.vx *= 0.6; Chip.sfx('land'); return; }
    }
    if (live && P.y > 206) this.endBonus('miss');   // into the zenzai
  },
  drawBonus() {
    const S = this.S, P = S.P, B = S.bon, ctx = D.g, top = BONUS.top;
    D.clear('0');
    ctx.save(); ctx.translate(0, OY);
    ctx.drawImage(this.bg, 0, 0); drawAmbient(ctx, BONUS.theme, S.frame); ctx.drawImage(this.fg, 0, 0);
    // bowls of zenzai in the gaps (drawZenzai), steam rising
    for (let i = 0; i + 1 < B.pads.length; i++) {
      const x0 = B.pads[i].x1 - 2, x1 = B.pads[i + 1].x0 + 2, w = x1 - x0, cx = (x0 + x1) / 2;
      for (let s = 0; s < 3; s++) { const sy = 190 - ((S.frame / 2 + s * 14 + i * 7) % 40), sx = cx - 8 + s * 8 + Math.round(Math.sin((S.frame + s * 30) / 12) * 2); ctx.globalAlpha = 0.5 * (1 - (190 - sy) / 40); D.rect(sx, sy, 1, 3, '8'); ctx.globalAlpha = 1; }
      drawZenzai(x0, x1, i, S.frame);
    }
    // the cushions: three huge soft mochi on red-and-white sanbo stands
    for (const p of B.pads) {
      const w = p.x1 - p.x0, d = Math.max(-4, p.d), cx = (p.x0 + p.x1) / 2, h = Math.max(8, 14 - d), half = w / 2 + Math.max(0, d) * 0.6, y0 = top + d;
      // the stand: a plain wooden sanbo with a round window, a red-and-white cord on its tray
      D.rect(p.x0 + 6, 214, w - 12, 10, '1'); D.rect(p.x0 + 7, 214, w - 14, 10, 'F'); D.rect(p.x0 + 7, 214, w - 14, 1, 'e');
      for (let k = -1; k <= 1; k += 2) { D.rect(cx + k * 16 - 5, 216, 10, 8, '1'); D.rect(cx + k * 16 - 4, 217, 8, 7, 'f'); D.rect(cx + k * 16 - 3, 216, 6, 1, '1'); }
      D.rect(p.x0 - 1, 209, w + 2, 6, '1'); D.rect(p.x0, 210, w, 4, 'E'); D.rect(p.x0, 210, w, 1, 'D');
      for (let x = p.x0 + 1; x < p.x1 - 1; x += 4) D.rect(x, 212, 2, 1, (x >> 2) & 1 ? 'q' : '7');
      // the mochi: a soft, flat dome that squashes wide and springs back
      for (let r = 0; r < h; r++) {
        const yy = y0 + r, f = r / h, ww = Math.round(half * Math.pow(1 - Math.pow(1 - Math.min(1, (r + 0.5) / (h * 0.7)), 3), 1 / 3));
        D.rect(cx - ww, yy, ww * 2, 1, r === 0 ? '1' : f > 0.78 ? p.k : p.c); D.px(cx - ww - 1, yy, '1'); D.px(cx + ww, yy, '1');
      }
      D.rect(cx - half * 0.6, y0 + 3, half * 0.55, 1, '7'); D.rect(cx - half * 0.5, y0 + 4, half * 0.25, 1, '7');
      D.rect(cx - half, y0 + h, half * 2, 1, '1');
    }
    // dango float in rows, a faint glow on the higher ones
    B.dango.forEach((d, i) => { if (d.got) return; const bob = Math.sin((S.frame + i * 9) / 14) > 0.6 ? 1 : 0; if (d.y < 60) D.spr('glow', d.x - 8, d.y - 18, { a: 0.25 + 0.15 * Math.sin((S.frame + i * 7) / 9) }); D.spr('dango_p', d.x - 4, d.y - 16 + bob); });
    // Pyon
    if (!(S.mode === 'bend' && B.res === 'miss' && S.t > 30)) {
      let name = P.st === 'sink' ? (B.sink < 5 ? 'py_fall' : 'py_stand') : P.vy < -1 ? 'py_jump' : P.vy > 1 ? 'py_fall' : 'py_cheer';
      if (S.mode === 'bend' && B.res === 'perfect') name = (S.t >> 4) & 1 ? 'py_cheer' : 'py_stand';
      if (S.mode === 'bend' && B.res === 'miss') name = 'py_ouch';
      ctx.save();
      if (S.mode === 'bend' && B.res === 'miss') { ctx.beginPath(); ctx.rect(0, 0, 320, ZZ.cy + 3); ctx.clip(); }
      D.spr(name, P.x - 8, P.y - 16, { flip: P.face < 0 });
      ctx.restore();
    }
    for (const f of S.fx) D.px(f.x, f.y, f.k === 'soup' ? (f.t & 4 ? 'q' : 'r') : f.k === 'dust' ? (f.t > 8 ? 'D' : 'E') : (f.t & 2 ? 'l' : '7'));
    for (const p of S.pops) D.text(p.n, p.x, p.y - 8, p.c, { a: 'c' });
    ctx.restore();
    // HUD: score, the bounce steps, dango count and the clock
    D.rect(0, 0, 320, 16, '0');
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(6, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    for (let i = 0; i < 4; i++) { const on = i <= B.lv; D.rect(64 + i * 7, 12 - i * 2, 5, 3 + i * 2, '1'); if (on) D.rect(65 + i * 7, 13 - i * 2, 3, 1 + i * 2, i === 3 ? 'm' : 'x'); }
    D.text('BONUS STAGE', 160, 0, 'm', { a: 'c' }); D.text(B.n + '/' + B.dango.length, 160, 8, '7', { a: 'c' });
    const sec = Math.ceil(B.t / 60);
    D.text('TIME', 312, 0, 'p', { a: 'r' }); D.text(String(sec).padStart(2, '0'), 312, 8, sec <= 5 && (S.frame >> 3) & 1 ? 'p' : '7', { a: 'r' });
    if (S.mode === 'bintro') {
      const k = Math.min(1, S.t / 20);
      D.rect(0, 76, 320, 88 * k, '0'); D.rect(0, 76, 320, 1, 'm'); D.rect(0, 76 + 88 * k - 1, 320, 1, 'm');
      if (S.t > 20) { D.text('BONUS STAGE', 160, 84, 'm', { a: 'c', s: 2 }); D.text(BONUS.name, 160, 106, '7', { a: 'c' }); }
      if (S.t > 60) { D.text('TAKE EVERY DANGO!', 160, 120, 'x', { a: 'c' }); D.text('PRESS A AS YOU SINK IN = HIGHER', 160, 132, '7', { a: 'c' }); D.text('FALL IN THE ZENZAI OR TIME UP = END', 160, 146, '8', { a: 'c' }); }
    }
    if (S.mode === 'bend') {
      const tx = B.res === 'perfect' ? 'PERFECT!' : B.res === 'miss' ? 'SPLASH!' : 'TIME UP';
      if (S.t > 20) this.banner(tx, B.res === 'perfect' ? 'm' : 'p', -16);
      if (S.t > 60) D.text(B.n + ' DANGO x ' + BONUS_DANGO + ' = ' + B.n * BONUS_DANGO, 160, 136, '7', { a: 'c' });
      if (S.t > 90 && B.res === 'perfect') D.text('PERFECT BONUS ' + BONUS_PERFECT, 160, 150, 'm', { a: 'c' });
    }
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; S.cur = 0; Chip.play('entry'); }   // the last name entered comes back (こあ 2026-12-11)
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]);
    if (IN.p('u') || IN.p('r')) { k = (k + 1) % AL.length; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('l')) { k = (k + AL.length - 1) % AL.length; Chip.sfx('move'); }
    S.name[S.ni] = AL[k];
    if (IN.p('st')) { Chip.sfx('select'); return this.commitEntry(); }   // START: take the name as it stands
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
    const S = this.S;
    const len = S.mode === 'title' ? 600 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  // particles
  dust(x, y, n) { for (let i = 0; i < n; i++) this.S.fx.push({ k: 'dust', x: x + (i - n / 2) * 3, y: y - 1, vx: (i - n / 2) * 0.25, vy: -0.3 - Math.random() * 0.3, t: 16 }); },
  sparkle(x, y, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, t: 20 }); } },
  puff(x, y) { for (let i = 0; i < 6; i++) this.S.fx.push({ k: 'dust', x: x + (i - 3) * 2, y, vx: (i - 3) * 0.3, vy: -0.6, t: 22 }); },
  // the fan's gust, as seen: a swoosh off the fan, wind lines that spread and curl, leaves swept along (こあ 2026-12-11「風が出てる感じをしっかり」)
  blow(P) {
    const S = this.S, d = P.face; (S.winds = S.winds || []).push({ x: P.x, y: P.y, dir: d, t: 0, seed: (S.frame * 7) % 5 });
    for (let i = 0; i < 7; i++) S.fx.push({ k: 'leaf', x: P.x + d * (6 + i * 2), y: P.y - 2 - ((i * 5) % 15), vx: d * (2.4 + (i % 3) * 0.5), vy: -0.3 + (i % 4) * 0.15, t: 26 + (i * 3) % 12, ph: i * 1.7, c: 'ghsDEgD'[i] });
    if (P.st === 'ground') for (let i = 0; i < 4; i++) S.fx.push({ k: 'dust', x: P.x + d * (4 + i * 3), y: P.y - 1, vx: d * (1.2 + i * 0.4), vy: -0.2 - i * 0.1, t: 14 });
  },
  drawWind(w) {
    const g = D.g, d = w.dir, t = w.t, ox = w.x + d * 8, oy = w.y - 6;
    const ease = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) * (1 - p);
    // 1. the swoosh: a bright crescent swept off the fan in the first frames
    if (t < 8) {
      const r = 6 + t * 1.6; g.globalAlpha = 1 - t / 9;
      for (let a = -1.25; a <= 1.25; a += 0.6 / r) { const x = ox - d * 5 + d * Math.cos(a) * r, y = oy + Math.sin(a) * r * 1.15; D.px(x, y, t < 3 ? '7' : 'x'); if (Math.abs(a) < 0.8) D.px(x - d, y, t < 3 ? 'x' : 'y'); }
      g.globalAlpha = 1;
    }
    // 2. wind lines: fan out from the fan, run ahead (head eases out, tail catches up), the outer ones curl at the end
    for (let i = 0; i < WIND_L.length; i++) {
      const [yt, dl, len, curl] = WIND_L[(i + w.seed) % WIND_L.length], k = t - dl - (i % 2);
      if (k <= 0) continue;
      const head = 1 + len * ease(k / 11), tail = 1 + len * ease((k - 5) / 11);
      if (head - tail < 1 && !(curl && k < 22)) continue;
      const yAt = x => oy + (yt - (oy - w.y)) * Math.min(1, x / 16) + (i % 2 ? Math.round(Math.sin((x + t * 1.5) / 6 + i) * 1.2) : 0);
      for (let x = tail; x <= head; x++) {
        const f = (x - tail) / Math.max(1, head - tail), c = f > 0.8 ? '7' : f > 0.25 ? 'x' : '5';
        D.px(ox + d * x, yAt(x), c);
      }
      if (curl && k > 7 && k < 24) {   // a little spiral where the line ends
        g.globalAlpha = k > 18 ? (24 - k) / 6 : 1;
        const hx = ox + d * head, hy = yAt(head), s = curl, n = Math.min(CURL.length, (k - 7) * 2);
        for (let j = 0; j < n; j++) D.px(hx + d * CURL[j][0], hy + s * CURL[j][1], j > n - 3 ? '7' : 'x');
        g.globalAlpha = 1;
      }
    }
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.k === 'dust' ? -0.01 : 0.04; f.t--; }
    for (const f of S.fx) if (f.k === 'leaf') { f.vx *= 0.95; f.vy = f.vy * 0.9 + 0.03 + Math.sin(f.t / 2.5 + f.ph) * 0.18; f.x = (f.x + 320) % 320; }
    S.fx = S.fx.filter(f => f.t > 0);
    if (S.winds) { for (const w of S.winds) w.t++; S.winds = S.winds.filter(w => w.t < WIND_T); }
    for (const p of S.pops) { p.t--; p.y -= p.t > 30 && !p.s ? 0.4 : 0; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.bon) return this.drawBonus();
    if (S.mode === 'opening' || S.mode === 'ending' || S.mode === 'eserve' || S.mode === 'etear') return this.drawStory();
    const L = this.L;
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    ctx.save(); ctx.translate(sh[0], OY + sh[1]);
    ctx.drawImage(this.bg, 0, 0); drawAmbient(ctx, this.def().theme, S.frame); ctx.drawImage(this.fg, 0, 0);
    this.drawDynTiles();
    // springs
    for (const s of L.springs) { const sq = s.hit > 0 ? (s.hit--, 2) : 0; D.rect(s.x + 1, s.y - 6 + sq, 14, 6 - sq, 'q'); D.rect(s.x + 1, s.y - 6 + sq, 14, 1, 'D'); D.rect(s.x + 1, s.y - 1, 14, 1, 'r'); D.rect(s.x, s.y - 6 + sq, 1, 6 - sq, '1'); D.rect(s.x + 15, s.y - 6 + sq, 1, 6 - sq, '1'); D.rect(s.x + 4, s.y - 4 + sq, 8, 2, 'm'); }
    // mallets
    for (const m of L.mallets) this.drawMallet(m);
    // dango
    L.dango.forEach((d, i) => { if (!d.got) { const bob = Math.sin((S.frame + i * 9) / 14) > 0.6 ? 1 : 0; D.spr('dango_p', d.x - 4, d.y - 16 + bob); } });
    if (S.item) { if (S.item.t > 120 || (S.item.t >> 3) % 2) D.spr(ITEMS[S.item.kind], S.item.x - 8, S.item.y - 16); }
    // fan pickups: a glowing uchiwa that bobs over its floor
    L.fans.forEach((f, i) => { if (S.fanGot && S.fanGot[i]) return; const b = Math.round(Math.sin((S.frame + i * 40) / 12) * 2); const pk = 0.75 + 0.25 * Math.sin(S.frame / 7); light(D.g, f.x, f.y - 11 + b, 20, [[0, 'l', 0.5 * pk], [0.4, 'm', 0.18 * pk], [1, 'n', 0]]); D.spr('glow', f.x - 8, f.y - 20 + b, { a: 0.35 + 0.25 * Math.sin(S.frame / 7) }); D.spr('fan', f.x - 8, f.y - 18 + b); });
    // tengu + moon
    if (!S.tut || this.def().goal === 'moon') this.drawTengu();
    if (S.moon) { const k = S.moon.t, my = S.moon.y + (k < 30 ? -30 + k : Math.round(Math.sin(k / 10) * 2)); light(D.g, S.moon.x + 8, my + 8, 30, [[0, 'l', 0.42], [0.3, 'm', 0.18 + 0.06 * Math.sin(k / 6)], [0.7, 'n', 0.05], [1, 'o', 0]]); D.spr('glow', S.moon.x, S.moon.y, { a: 0.5 + 0.5 * Math.sin(k / 6) }); D.spr('moon', S.moon.x, S.moon.y + (k < 30 ? -30 + k : Math.round(Math.sin(k / 10) * 2))); }
    // clouds
    for (const c of L.clouds) this.drawCloud(c);
    // actors — drawn again one screen to each side so that they slide through the wrap at the edges
    for (const wx of [0, -320, 320]) {
      if (wx) ctx.translate(wx, 0);
      for (const e of S.en) this.drawEnemy(e);
      for (const d of S.dar) this.drawDaruma(d);
      if (S.winds) for (const w of S.winds) this.drawWind(w);
      this.drawPlayer();
      if (wx) ctx.translate(-wx, 0);
    }
    if (S.onibi && !(S.onibi.stun > 0)) light(D.g, S.onibi.x, S.onibi.y, 20, [[0, 'l', 0.4], [0.3, 'n', 0.18 + 0.05 * Math.sin(S.frame / 3)], [1, 'o', 0]]);
    if (S.onibi) D.spr('onibi' + ((S.frame >> 3) & 1), S.onibi.x - 8, S.onibi.y - 8, { a: S.onibi.stun > 0 ? 0.5 : 1 });
    // particles & pops
    for (const f of S.fx) {
      if (f.k === 'leaf') { const c = f.t < 6 && (f.t & 1) ? '' : f.c; if (c) { if ((f.t >> 1) & 1) D.rect(f.x, f.y, 2, 1, c); else D.rect(f.x, f.y, 1, 2, c); } }
      else if (f.k === 'goo') { const big = f.t > 7; D.rect(f.x, f.y, big ? 2 : 1, big ? 2 : 1, big ? 's' : 't'); }
      else D.px(f.x, f.y, f.k === 'dust' ? (f.t > 8 ? 'E' : '8') : (f.t & 2 ? 'l' : '7'));
    }
    for (const p of S.pops) D.text(p.n, p.x, p.y - 8, p.c, { a: 'c', s: p.s });
    if (S.chainT > 0 && S.chain >= 2) D.text('x' + S.chain, S.P.x, S.P.y - 30, S.chain >= 5 ? 'm' : '6', { a: 'c' });
    ctx.restore();
    this.drawHud();
    if (S.tut) this.drawTutCap();
    // banners
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut) this.drawReady(S.t);
    if (S.mode === 'clear' && S.tut) { if (S.t > 30) this.banner('TUTORIAL CLEAR!', 'm', -16); if (S.t > 90) D.text('NOW PICK A MODE AND PLAY!', 160, 136, '7', { a: 'c' }); }
    else if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0');
    D.text('SELECT MODE', 160, 22, 'm', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'GENTLE YOKAI - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'UP TO 2'], ['ARCADE', 'CONTINUE x ' + this.contStock(), '+ KASA-OBAKE'], ['TUTORIAL', 'LEARN BY PLAYING', TUT.length + ' SHORT LESSONS']];
    rows.forEach((r, i) => {
      const y = 42 + i * 42, on = S.sel === i;
      D.rect(48, y, 224, 38, on ? '2' : '0'); D.frame(48, y, 224, 38, on ? 'm' : '9');
      if (on && (t >> 4) & 1) D.spr('py_cheer', 58, y + 11); else if (on) D.spr('py_stand', 58, y + 11);
      D.text(r[0], 84, y + 5, on ? 'm' : '8', { s: 2 }); D.text(r[1], 84, y + 21, on ? 'x' : '9'); D.text(r[2], 84, y + 29, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 212, '8', { a: 'c' });
  },
  /* READY! in the game's own dress (こあ 2026-12-16「READYのポップアップをもっとゲームのデザインに即したものに」): the King's
     paper scroll — the same paper, red bands and gold-capped rollers as STAGE CLEAR — unrolls from the middle, READY! drops in
     letter by letter in the gold lettering of CLEAR!, the King's round seal stamps GO in the corner, and the scroll rolls up
     again as play starts. Smooth on every frame (no blinking, spec §2); the ready phase is 70 frames (step: S.t > 70). */
  drawReady(t) {
    const K = BBCard, g = D.g, open = K.out(K.k(t, 0, 12)) * (1 - K.inn(K.k(t, 60, 70))), hw = Math.round(110 * open), y0 = 84, y1 = 140;
    if (hw < 3) return;
    const x0 = 160 - hw, x1 = 160 + hw;
    this.scrollPaper(x0, x1, y0, y1, S_READY_SEED);
    K.big('READY!', 152, y0 + 18, { s: 3, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: 'D', ol: 'f', ol2: 'e', sh: 'E', sd: 2, a: 'c', fx: i => { const k = K.k(t, 6 + i * 3, 18 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 14 }; } });
    if (t >= 34) this.sealRound(x1 - 22, y0 + 28, 11, ['GO'], K.k(t, 34, 40), 0.22);
    g.restore(); this.scrollRollers(x0, x1, y0, y1);
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  drawDynTiles() {
    const S = this.S, L = this.L, th = THEMES[(S.bon ? BONUS : this.def()).theme], g = D.g;
    for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) {
      const v = L.g[r * Ph.W + c], x = c * 8, y = r * 8;
      if (v === T.CONVL || v === T.CONVR) {
        D.rect(x, y, 8, 8, '9'); D.rect(x, y, 8, 1, '8'); D.rect(x, y + 7, 8, 1, '1');
        const ph = ((S.frame >> 2) * (v === T.CONVR ? 1 : -1)) & 7;
        for (let i = 0; i < 8; i += 4) { const xx = x + ((i + ph) & 7); D.rect(xx, y + 2, 2, 1, 'm'); D.rect(xx + (v === T.CONVR ? 1 : -1), y + 3, 2, 1, 'm'); D.rect(xx, y + 4, 2, 1, 'm'); }
        D.rect(x + 3, y + 6, 2, 1, '8');
      } else if (v === T.BLINK) {
        if (!L.blinkOn) { D.frame(x, y, 8, 3, '3'); continue; }
        if (L.blinkWarn && (S.frame >> 2) & 1) continue;
        drawTile(g, x, y, th.plat, th, c, -1); if ((c + (S.frame >> 4)) % 5 === 0) D.px(x + 3, y + 2, '7');
      } else if (v === T.STICKY) {
        drawSticky(g, x, y, c, r, S.frame, L.g);
      } else if (v === T.SPIKE) {
        for (let i = 0; i < 8; i += 4) { D.rect(x + i + 1, y + 4, 2, 4, '8'); D.rect(x + i + 1, y + 2, 2, 2, '6'); D.px(x + i + 1, y + 1, '7'); }
      }
    }
  },
  drawMallet(m) {
    const c = this.malletCycle(m);
    let h; if (c < 40) h = 4 + c * 0.55; else if (c < 70) h = 26; else if (c < 74) h = 26 - (c - 70) * 6.5; else if (c < 84) h = 0; else h = (c - 84) * 0.35;
    const x = m.x, y = m.y;
    // mortar (usu) with the mochi in its hollow; the kine (mallet) rises on its handle and slams down
    const down = c >= 70 && c < 84;
    D.spr('usu', x, y - 13);
    D.spr(down ? 'usu_mochi_flat' : 'usu_mochi', x + 3, y - 16 + (down ? 1 : 0));
    const hy = y - 22 - h;
    D.rect(x + 9, hy - 26, 5, 27, '1'); D.rect(x + 10, hy - 26, 3, 27, 'G'); D.rect(x + 12, hy - 26, 1, 27, 'c');
    D.spr('kine', x + 2, hy);
    if (c >= 70 && c < 76) { for (let i = 0; i < 4; i++) D.px(x + 2 + i * 7, y - 15 - (c - 70), '7'); this.S.shake = Math.max(this.S.shake || 0, c === 72 ? 3 : 0); if (c === 72) Chip.sfx('bonk'); }
  },
  drawCloud(c) {
    const x = Math.round(c.x), y = c.y, k = THEMES[(this.S.bon ? BONUS : this.def()).theme].cloud || ['D', '6', '5'];
    D.rect(x + 2, y, c.w - 4, 6, k[0]); D.rect(x, y + 2, c.w, 3, k[0]); D.rect(x + 4, y - 2, 8, 3, k[0]); D.rect(x + 12, y - 3, 7, 4, k[0]);
    D.rect(x + 2, y + 5, c.w - 4, 2, k[1]); D.rect(x + 4, y + 7, c.w - 8, 1, k[2]);
  },
  drawTengu() {
    const S = this.S, tg = S.tengu, L = this.L; if (tg.st === 'gone') return;
    let x = L.perch.x, y = L.perch.y - 24, name = 'tg_idle' + ((S.frame >> 4) & 1);
    if (tg.st === 'wind') name = tg.t < 24 ? 'tg_throw' : 'tg_idle0';
    if (tg.st === 'angry') { name = 'tg_angry'; x += (S.frame & 2) ? 1 : -1; }
    if (tg.st === 'fly') { name = 'tg_fly' + ((S.frame >> 2) & 1); y -= tg.t * tg.t * 0.03; x += tg.t * 0.6; }
    D.spr(name, x, y, { flip: S.P.x < x + 12 && tg.st !== 'fly' });
  },
  drawEnemy(e) {
    const S = this.S; if (e.st === 'wait') return;
    let name, flip = e.dir < 0, x = e.x - 8, y = e.y - 16, a = 1;
    // walking ones show their side and face where they go; on ladders, stunned or crouching they face us
    const side = e.st === 'walk' || e.st === 'fall';
    // Yurarin is a hitodama: a cold blue glow goes with it, breathing (translucent light, spec §2)
    if (e.type === 'wisp' && e.st !== 'spawn') { const k = 0.8 + 0.2 * Math.sin(e.t / 7); light(D.g, e.x, e.y - 8, 24, [[0, 'x', 0.5 * k], [0.3, 'y', 0.24 * k], [0.65, 'z', 0.08 * k], [1, 'A', 0]]); }
    if (e.type === 'oni') {
      const ox = e.x - 12, oy = e.y - 32, nm = side ? 'oni_s' + ((e.t >> 4) & 1) : e.st === 'climb' ? 'oni_b' + ((e.t >> 4) & 1) : 'oni0';
      if (e.st === 'spawn') { if ((e.t >> 2) & 1) D.spr(nm, ox, oy, { a: 0.5 }); return; }
      if (e.st === 'stun') { D.spr(nm, ox, oy, { a: e.stunT < 50 && (e.stunT >> 2) & 1 ? 0.5 : 1 }); D.spr('stars', ox + 4, oy - 6 - ((e.t >> 3) & 1)); return; }
      D.spr(nm, ox, oy + (e.st === 'walk' && (e.t >> 4) & 1 ? 0 : 0), { flip: e.dir < 0 }); return;
    }
    // on a ladder they climb with their back to us (こあ 2026-12-11「ハシゴを登る時は後ろ向きに」)
    if (e.st === 'climb' && (e.type === 'wisp' || e.type === 'tanuki')) { D.spr(e.type + '_b' + ((e.t >> 3) & 1), x, y + (e.type === 'wisp' ? Math.round(Math.sin(e.t / 9) * 1.5) - 1 : 0)); return; }
    if (e.type === 'wisp') { name = (side ? 'wisp_s' : 'wisp') + ((e.t >> 4) & 1); y += Math.round(Math.sin(e.t / 9) * 1.5) - 1; }
    else if (e.type === 'tanuki') { name = e.st === 'roll' || (e.st === 'fall' && e.roll) ? 'tanuki_ball' : e.st === 'crouch' ? 'tanuki1' : 'tanuki_s' + ((e.t >> 3) & 1); if (e.st === 'crouch') y += 1; }
    else if (e.type === 'crow') { name = 'crow' + ((e.t >> 3) & 1); flip = e.dir < 0; }
    else if (e.type === 'kasa') { name = e.st === 'hop' || e.st === 'fall' ? 'kasa1' : 'kasa0'; flip = e.dir < 0; }
    if (e.st === 'spawn') a = (e.t >> 2) & 1 ? 0.3 : 0.9;
    if (e.st === 'kicked') { D.spr(name, x, y, { flip, rot: e.t * 0.4 }); return; }
    if (e.st === 'stun') { D.spr(name, x, y, { flip: (e.t >> 3) & 1, a: e.stunT < 50 && (e.stunT >> 2) & 1 ? 0.5 : 1 }); D.spr('stars', x + 4, y - 6 - ((e.t >> 3) & 1)); return; }
    if (e.type === 'tanuki' && e.st === 'roll') { D.spr(name, x, y, { rot: e.t * 0.35 * e.dir }); return; }
    D.spr(name, x, y, { flip, a });
  },
  drawDaruma(d) {
    const x = d.x - 8, y = d.y - 16;
    if (d.st === 'lad') { D.spr('daruma_back', x, y); return; }   // going down a ladder: seen from behind
    if (d.st === 'wob') { const k = d.wt / WOB_T, sway = Math.sin(d.wt * 0.45) * 0.45 * (1 - k) * (1 - k); D.spr('daruma0', x, y, { rot: sway }); return; }
    const fr = ['daruma0', 'daruma_side', 'daruma_back', 'daruma_side'][((Math.floor(d.rot) % 4) + 4) % 4];
    D.spr(fr, x, y, { flip: ((Math.floor(d.rot) % 4) + 4) % 4 === 3, rot: d.st === 'kicked' ? d.t * 0.3 : 0 });
    if (d.hot && (this.S.frame & 2)) D.frame(x + 2, y + 2, 12, 12, 'm');
  },
  drawPlayer() {
    const S = this.S, P = S.P; if (P.inv && (S.frame & 2)) return;
    let name = 'py_stand';
    if (S.mode === 'dying') { D.spr('py_ouch', P.x - 8, P.y - 16, { rot: S.t > 40 ? S.t * 0.25 : 0 }); return; }
    if (S.mode === 'clear') { const bz = (S.t >> 3) & 3; D.spr('py_banzai' + bz, P.x - 8, P.y - 16 - (bz === 2 ? 1 : 0), { flip: P.face < 0 }); return; }   // banzai on the moon: the paws pump (16 wide), a little hop at the top
    else if (P.st === 'lad' || P.st === 'pole') name = 'py_climb' + ((Math.floor(P.y / 6)) & 1);
    else if (P.fanT > 0) name = 'py_fan';
    else if (P.st === 'air') name = P.vy < 0 ? 'py_jump' : 'py_fall';
    else if (Math.abs(P.vx) > 0.2) name = 'py_run' + ((S.frame >> 3) & 3);
    else if ((S.frame % 200) > 192) name = 'py_blink';
    // strings of mochi pulled up off a sticky floor: they stretch with her, thin out and snap (S.goo, set in the step)
    if (S.goo && S.mode === 'play') {
      const G0 = S.goo, t = G0.t, snap = t > 9;
      for (const o of [-3, 2]) {   // one thin string from each foot, bowing out a little as it stretches
        const x0 = G0.x + o, y0 = G0.y, x1 = P.x + o, y1 = P.y - 2, n = Math.max(1, Math.ceil(y0 - y1)), cut = snap ? 0.3 * (1 - (t - 10) / 9) : 1;
        for (let i = 0; i <= n; i++) {
          const k = i / n; if (k > cut && k < 1 - cut) continue;
          const bow = Math.round(Math.sin(k * Math.PI) * Math.min(2, n / 8)) * (o < 0 ? -1 : 1);
          D.px(x0 + (x1 - x0) * k + bow, y0 + (y1 - y0) * k, (i + (t >> 1)) % 5 === 0 ? 'D' : 's');
        }
        if (t < 8) D.rect(x0 - 1, y0 - 1, 3, 1, 't');   // where it pulls off the floor
      }
    }
    D.spr(name, P.x - 8, P.y - 16, { flip: P.face < 0 });
    // holding the fan: it rides on her back and flickers as time runs out
    if (S.pow > 0 && P.fanT <= 0 && P.st !== 'lad' && P.st !== 'pole' && (S.pow > 120 || (S.frame >> 2) & 1)) D.spr('fan_ico', P.x - (P.face > 0 ? 11 : -3), P.y - 15);
    // a small fan meter over her head, cyan → yellow → red as it runs out (こあ 2026-12-11「うちわのメーターはプレイヤーの頭上にも、小さめで色が変わる」)
    if (S.pow > 0) {
      const k = S.pow / this.powT(), c = k > 0.5 ? 'x' : k > 0.2 ? 'm' : 'p', bx = Math.round(P.x) - 7, by = Math.round(P.y) - 21;
      if (k > 0.2 || (S.frame >> 2) & 1) { D.rect(bx, by, 14, 4, '1'); D.rect(bx + 1, by + 1, 12, 2, '2'); D.rect(bx + 1, by + 1, Math.max(1, Math.ceil(12 * k)), 2, c); }
    }
  },
  drawHud() {
    const S = this.S;
    D.rect(0, 0, 320, 16, '0');
    if (S.tut) {   // the lesson count instead of score / lives / bonus
      D.text('TUTORIAL', 8, 4, 'm'); D.text((S.tut.i + 1) + ' / ' + TUT.length, 312, 4, '7', { a: 'r' });
      for (let i = 0; i < TUT.length; i++) D.rect(112 + i * 10, 6, 7, 4, i < S.tut.i || (i === S.tut.i && S.tut.ok) ? 'm' : i === S.tut.i ? '7' : '2');
      if (S.pow > 0) { const pk = S.pow / this.powT(); D.spr('fan_ico', 228, 4); D.rect(238, 6, 24, 4, '1'); D.rect(238, 6, Math.ceil(24 * pk), 4, pk > 0.5 ? 'x' : pk > 0.2 ? 'm' : 'p'); }
      return;
    }
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(6, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    // the centre takes turns (こあ 2026-12-11「ステージ表記をちゃんとした表記に。HI-SCOREとSTAGEが交互に」): STAGE n (ROUND-STAGE
    // from round 2) with the stage's name, then HI-SCORE, about 3 seconds each; a new stage opens on its STAGE side
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(this.def().name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    D.text(S.tmode ? 'TIME' : 'BONUS', 312, 0, 'p', { a: 'r' }); D.text(D.num(S.bonus, 4), 312, 8, S.bonus <= 1000 && (S.frame >> 4) & 1 ? 'p' : '7', { a: 'r' });
    if (S.pow > 0) { const on = S.pow > 120 || (S.frame >> 2) & 1; D.spr('fan_ico', 64, 8, { a: on ? 1 : 0.4 }); D.rect(74, 10, 28, 4, '1'); const pk = S.pow / this.powT(); D.rect(74, 10, Math.ceil(28 * pk), 4, pk > 0.5 ? 'x' : pk > 0.2 ? 'm' : 'p'); }
  },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): a hand scroll unrolls
  // from the middle over the dimmed field: seigaiha borders, the stage number in red lacquer dropping in letter by letter,
  // the Mochi King on the left, his red seal stamped on the right with the stage number, the stage's name on an indigo
  // ribbon and his word on the debt. It rolls back up as READY! comes
  drawIntro() {
    const S = this.S, def = STAGES[S.stage], t = S.t, ja = this.ja(), K = BBCard, g = D.g;
    // Kurobane the bailiff swoops in, takes the right roller in his talons and pulls the notice open (こあ2 2026-12-13「演出をよりリッチに」)
    const y0 = 44, y1 = ja ? 198 : 182, open = K.out(K.k(t, 18, 38)) * (1 - K.inn(K.k(t, 132, 150))), hw = Math.round(148 * open);
    { const lv = 9 * K.k(t, 0, 12) * (1 - K.k(t, 134, 150)); if (!soft(D.g)) K.dim(SW, SH, '1', lv, OY, SH); else if (lv > 0) { D.g.save(); D.g.globalAlpha = lv / 16; D.rect(0, OY, SW, SH - OY, '1'); D.g.restore(); } }   // the dim, translucent (spec §2)
    const tengu = () => {
      // in: from the top right to the closed scroll's top; then he rides the roller out and sits on its cap; out: away to the top left
      let x, y, fly = true;
      if (t < 18) { const k = K.out(t / 18); x = 330 - (330 - 152) * k; y = -24 + (y0 - 24 + 24) * k - Math.sin(k * Math.PI) * 10; }
      else if (t < 140) { x = 160 + hw - 20; y = y0 - 26 + (t > 40 ? Math.round(Math.sin(t / 10)) : 0); fly = t < 40 || t > 132; }
      else { const k = K.inn(K.k(t, 140, 150)); x = 160 + hw - 20 - k * 120; y = y0 - 26 - k * 70; }
      D.spr(fly ? ((t >> 2) & 1 ? 'tg_fly0' : 'tg_fly1') : ((t >> 4) & 1 ? 'tg_idle1' : 'tg_idle0'), x, y, { flip: true });
    };
    if (hw < 2) { if (t < 20 || t > 140) tengu(); return; }
    const x0 = 160 - hw, x1 = 160 + hw;
    // the paper, its borders, then everything on it clipped to the unrolled part
    D.rect(x0, y0 + 4, hw * 2, y1 - y0 - 8, 'D');
    g.save(); g.beginPath(); g.rect(x0, y0, hw * 2, y1 - y0); g.clip();
    D.rect(x0, y0 + 4, hw * 2, 1, 'E'); D.rect(x0, y1 - 5, hw * 2, 1, 'E');
    g.drawImage(this.cardStrip(), 0, 0, 320, 10, 0, y0 + 2, 320, 10); g.drawImage(this.cardStrip(), 0, 0, 320, 10, 0, y1 - 12, 320, 10);
    D.rect(0, y0 + 13, SW, 1, 'q'); D.rect(0, y0 + 15, SW, 1, 'q'); D.rect(0, y1 - 14, SW, 1, 'q'); D.rect(0, y1 - 16, SW, 1, 'q');
    for (let x = (S.stage * 37) % 23; x < SW; x += 23) { D.px(x, y0 + 30 + (x * 7) % 80, 'E'); D.px(x + 9, y0 + 24 + (x * 13) % 90, 'E'); }   // fibres in the washi
    const st = 'STAGE ' + (S.stage + 1), sty = { s: 3, kern: 9, kernSp: 18, ref: 'STAGE 2', fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2 };
    if (S.round > 1) D.text('ROUND ' + S.round, 160, y0 + 18, 'e', { a: 'c', sh: false });
    const by = y0 + (S.round > 1 ? 28 : 24), T = t - 16;   // T: the card's own clock, after the swoop
    K.big(st, 160, by, Object.assign(sty, { a: 'c', fx: i => { const k = K.k(T, 16 + i * 3, 30 + i * 3); return k <= 0 ? { hide: 1 } : { dy: -(1 - K.bounce(k)) * 18 }; } }));
    // the king (talking while his word is being shown) and his seal, slammed down
    if (T > 26) D.spr(T > 50 && T < 120 && (T >> 3) & 1 ? 'king1' : 'king0', 22, by - 6);
    if (T > 44) {
      const k = K.k(T, 44, 50), sz = Math.round(24 + (1 - k) * 14), sx = 274 - (sz >> 1), sy = by + 10 - (sz >> 1);
      if (k < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
      D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D'); D.px(sx, sy, 'D'); D.px(sx + sz - 1, sy + sz - 1, 'D'); D.px(sx + sz - 1, sy + 3, 'p'); D.px(sx + 4, sy + sz - 1, 'p');
      if (k >= 1) { this.kingCrest(274, by + 10); D.rect(sx + 5, sy + 6, 1, 3, 'p'); D.rect(sx + sz - 7, sy + sz - 9, 2, 1, 'p'); }
    }
    // the stage's name on a swallowtail ribbon
    if (T > 34) {
      const ry = by + 28, w = D.tw(def.name) + 28, k = K.out(K.k(T, 34, 46)), rw = Math.round(w * k), rx = 160 - (rw >> 1);
      D.rect(rx, ry, rw, 13, 'H'); D.rect(rx, ry + 1, rw, 1, 'm'); D.rect(rx, ry + 11, rw, 1, 'm');
      for (let i = 0; i < 6; i++) { D.rect(rx - 8 + i, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx - 8 + i, ry + 11 - i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 1 + i, 8 - i, 1, 'I'); D.rect(rx + rw, ry + 11 - i, 8 - i, 1, 'I'); }
      if (k >= 1) D.text(def.name, 160, ry + 3, 'm', { a: 'c', sh: 'I' });
    }
    // the Mochi King's word on each debt (later rounds: the interest), in ink
    const qy = by + 48;
    if (T > 52) {
      if (ja) { const q = S.round > 1 && S.stage === 0 ? String(S.round).replace(/\d/g, d => JA.digits[d]) + (S.round > 2 ? JA.round3 : JA.round) : JA.quotes[S.stage]; this.jtext(K.type(q, T - 52, 0.5), 160, qy - 2, 'f', { a: 'c', layers: [['E', 1, 1], ['f', 0, 0]] }); if (T > 90) this.jtext(JA.sig, 300, qy + 18, 'q', { a: 'r', layers: [['q', 0, 0]] }); }
      else { const q = S.round > 1 && S.stage === 0 ? ROUND_Q(S.round) : QUOTES[S.stage]; D.text(K.type(q, T - 52, 0.8), 160, qy, 'f', { a: 'c', sh: 'E' }); if (T > 96) D.text('- MOCHI KING', 300, qy + 13, 'q', { a: 'r', sh: false }); }
    }
    // what is owed here: the dango to bring back, and the faces of the debtors (mugshots that drop in one by one)
    if (T > 60 && this.L) {
      const ry = qy + (ja ? 40 : 28), debt = this.debtors(), n = this.L.dango.length, lw = 8 + 4 + D.tw('X' + n), w = lw + 14 + debt.length * 21 - 3, rx = 160 - (w >> 1);
      if (T > 60) { D.spr('dango_p', rx, ry + 1); D.text('X' + n, rx + 12, ry + 6, 'q', { sh: 'E' }); }
      debt.forEach((sp, i) => {
        const k = K.k(T, 66 + i * 5, 74 + i * 5); if (k <= 0) return;
        const mx = rx + lw + 14 + i * 21, my = ry - Math.round((1 - K.bounce(k)) * 10);
        D.rect(mx + 1, my + 1, 18, 18, 'E'); D.rect(mx, my, 18, 18, 'F'); D.rect(mx + 1, my + 1, 16, 16, '9');
        const c = BB.sprCanvas(sp), big = c.width > 16;
        g.save(); g.beginPath(); g.rect(mx + 1, my + 1, 16, 16); g.clip(); g.drawImage(c, big ? 4 : 0, big ? 1 : 0, 16, 16, mx + 1, my + 1 + (big ? 0 : 1), 16, 16); g.restore();
        D.px(mx + 8, my - 1, 'F');   // the pin it hangs from
      });
    }
    g.restore();
    // the wooden rollers at both ends, with gold caps
    for (const rx of [x0 - 4, x1 - 4]) {
      D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
      D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
      D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n');
    }
    tengu();
  },
  // the kinds of yokai on this stage (a sprite each, for the stage card's mugshots): the ones placed on the map, the daruma
  // Kurobane throws, the kasa-obake in ARCADE and the extra yokai of later rounds
  debtors() {
    const S = this.S, L = this.L, seen = new Set(L.spawns.map(s => s.type)), out = [];
    EXTRA.slice(0, Math.max(0, S.round - 1)).forEach(ty => seen.add(ty));
    if (S.gm === 'arcade') seen.add('kasa');
    const SP = { tanuki: 'tanuki0', wisp: 'wisp0', crow: 'crow0', oni: 'oni0', kasa: 'kasa0' };
    for (const ty of ['tanuki', 'wisp', 'crow', 'kasa', 'oni']) if (seen.has(ty)) out.push(SP[ty]);
    out.push('daruma0');
    return out;
  },
  // ---- the screens between stages (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // drawn in the stage card's picture-scroll style — washi, the seigaiha border, the Mochi King's vermilion seal
  // the scroll's paper and borders (call, draw on it, then g.restore() and scrollRollers): clipped to the unrolled part
  scrollPaper(x0, x1, y0, y1, seed) {
    const g = D.g, w = x1 - x0;
    D.rect(x0 + 3, y0 + 7, w, y1 - y0 - 8, '0');
    D.rect(x0, y0 + 4, w, y1 - y0 - 8, 'D');
    g.save(); g.beginPath(); g.rect(x0, y0, w, y1 - y0); g.clip();
    D.rect(x0, y0 + 4, w, 1, 'E'); D.rect(x0, y1 - 5, w, 1, 'E');
    g.drawImage(this.cardStrip(), 0, 0, 320, 10, 0, y0 + 2, 320, 10); g.drawImage(this.cardStrip(), 0, 0, 320, 10, 0, y1 - 12, 320, 10);
    D.rect(0, y0 + 13, SW, 1, 'q'); D.rect(0, y0 + 15, SW, 1, 'q'); D.rect(0, y1 - 14, SW, 1, 'q'); D.rect(0, y1 - 16, SW, 1, 'q');
    for (let x = (seed * 37) % 23; x < SW; x += 23) { D.px(x, y0 + 24 + (x * 7) % Math.max(1, y1 - y0 - 44), 'E'); D.px(x + 9, y0 + 22 + (x * 13) % Math.max(1, y1 - y0 - 40), 'E'); }
  },
  scrollRollers(x0, x1, y0, y1) {
    for (const rx of [x0 - 4, x1 - 4]) {
      D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
      D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
      D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n');
    }
  },
  // the Mochi King's round vermilion seal, slammed down (k: 0 → 1 over the slam), a word or two inside the ring
  /* the Mochi King's crest cut in his square seal (こあ2 2026-12-15「STAGE2の横に2が出てるのは何か意味が？」→ the stage's number
     beside STAGE n read as a stray 2): a kagami mochi, two cakes and the daidai on its stand, in white lines on the red */
  kingCrest(cx, cy) {
    for (let j = 0; j < KING_CREST.length; j++) for (let i = 0; i < 15; i++) if (KING_CREST[j][i] === 'W') D.px(cx - 7 + i, cy - 8 + j, 'D');
  },
  sealRound(cx, cy, r, words, k, rot) {
    const K = BBCard, g = D.g, sc = 1 + (1 - k) * 1.3;
    g.save(); g.translate(cx, cy); g.rotate(rot || -0.18); g.scale(sc, sc); if (k < 1) g.globalAlpha = 0.55;
    K.ring(0, 0, r, 'q'); K.ring(0, 0, r - 1, 'q'); K.ring(0, 0, r - 4, 'q');
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2; D.px(Math.cos(a) * (r - 2.5), Math.sin(a) * (r - 2.5), 'q'); }
    words.forEach((w, i) => D.text(w, 0, -words.length * 5 + i * 10 + 1, 'q', { a: 'c', sh: false }));
    g.restore();
    if (k >= 1) { const r2 = K.rnd(cx * 7 + cy); for (let i = 0; i < 7; i++) { const a = r2() * 6.3, d = r + 3 + r2() * 6; D.px(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 'q'); } }
  },
  // a skewer of three dango (pink, white, green), each popping on as k passes its third
  skewer(x, y, k, s) {
    s = s || 1; const r = 4 * s;
    D.rect(x - 2, y + r, (r * 2 + 1) * 3 + 10, s, 'F'); D.rect(x - 2, y + r + s, (r * 2 + 1) * 3 + 10, 1, 'e');
    [['s', 't', 'D'], ['D', 'E', '7'], ['g', 'h', 'l']].forEach(([c, c2, hi], i) => {
      const kk = BBCard.k(k, i / 3, (i + 1) / 3); if (kk <= 0) return; const rr = Math.max(1, Math.round(r * BBCard.back(kk))), cx = x + r + i * (r * 2 + 1);
      BBCard.disc(cx + 1, y + r + 1, rr, '1'); BBCard.disc(cx, y + r, rr, c2); BBCard.disc(cx - Math.max(0, s - 1), y + r - Math.max(0, s - 1), rr - s, c); D.rect(cx - (rr >> 1), y + r - (rr >> 1), s, s, hi);
    });
  },
  // the scroll's seigaiha border (indigo waves with a gold rim), drawn once
  cardStrip() {
    if (this._strip) return this._strip;
    const c = document.createElement('canvas'); c.width = 320; c.height = 10; const prev = D.use(c.getContext('2d'));
    D.rect(0, 0, 320, 10, 'H');
    for (let y = 0; y < 10; y++) for (let x = 0; x < 320; x++) {
      let best = 99; for (const [cx, cy] of [[((x + 8) >> 4) * 16, 12], [(x >> 4) * 16 + 8, 18]]) { const d = Math.hypot(x - cx, y - cy); if (d < 12 && cy === 12) best = Math.min(best, d); else if (best === 99 && d < 12) best = d; }
      if (best === 99) continue;
      const r = Math.floor(best / 2); D.px(x, y, r === 5 ? 'm' : r % 2 ? '4' : 'H');
    }
    D.rect(0, 0, 320, 1, 'm'); D.rect(0, 9, 320, 1, 'm');
    D.use(prev); return (this._strip = c);
  },
  /* ---- the story: opening, the throne at the end of a round, and its two endings ---- */
  ja() { return this.lang === 'ja' && window.MochiJP; },
  storyLines(pn) { return this.ja() ? JA[pn.jt || pn.sc] : pn.l; },
  // a line of mixed text: kanji/kana as 16×16 glyphs, ASCII in the 8×8 arcade font (centred in the 16px row)
  jw(str, sc) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w * (sc || 1); },
  jtext(str, x, y, c, o) {
    o = o || {}; const sc = o.s || 1, w = this.jw(str, sc), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    const layers = o.layers || [['0', 1, 1], [c, 0, 0]];   // [colour, dx, dy, rows] drawn in order: a drop shadow, then the face
    for (const ch of str) {
      const half = ch.charCodeAt(0) < 128, hx = MochiJP.g[ch];   // ASCII (digits, key letters): half-width glyphs at the kana's height (こあ2 2026-12-13「矢印・Zなどの大きさを揃える」)
      if (half && !hx) { D.text(ch, x0, y + 4 * sc, c, { s: sc }); x0 += 8 * sc; continue; }
      if (hx) for (const [col, dx, dy, clip] of layers) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < (clip || 16); r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b * sc + dx, y + r * sc + dy, sc, sc); }
      }
      x0 += (half ? 8 : 16) * sc;
    }
  },
  storyPanel() { const S = this.S, r = S.round; return S.mode === 'opening' ? OPENING[S.sp] : S.mode === 'ending' ? (r > 2 ? ENDING3 : r > 1 ? ENDING2 : ENDING) : S.mode === 'eserve' ? ENDS.serve : r > 2 ? TEAR3 : r > 1 ? TEAR2 : ENDS.tear; },
  stepStory() {
    const S = this.S, pn = this.storyPanel(), full = this.storyLines(pn).join('').length * 2 + 20, a = IN.p('a');
    if (S.mode === 'opening') {
      if (IN.p('st') && S.t > 10) { this.toFirstStage(); return; }
      // each panel is one 4-bar phrase of its song (music.js opening): it turns as the phrase ends, so the song closes with
      // the last panel. S.opF is where the song is; when A has hurried a panel (its text, or the panel itself), the song
      // jumps to the next panel's phrase, to stay with the pictures
      // A while the lines type out shows them whole (S.typed) and leaves the pictures running on with the song
      S.opF = (S.opF || 0) + 1;
      const end = (S.sp + 1) * OP_T;
      if ((a && (S.t > full || S.typed)) || S.opF >= end) {
        S.sp++; S.t = 0; S.typed = 0; if (S.sp === 3) Chip.sfx('door'); if (S.sp >= OPENING.length) { this.toFirstStage(); return; }
        if (S.opF < end) { S.opF = S.sp * OP_T; Chip.play('opening', { at: S.opF }); }
        return;
      }
      if (a && S.t < full) S.typed = 1;
      if (S.sp === 3 && S.t === 120) { Chip.sfx('stamp'); S.shake = 8; }   // the paw stamp
      if (S.shake > 0) S.shake--;
      return;
    }
    if (S.mode === 'ending') {
      if (a && S.t < full) { S.t = full; return; }
      if (S.t <= full) return;
      if (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d')) { S.ec ^= 1; Chip.sfx('move'); }
      // 10 s to choose (こあ 2026-12-16), on the name entry's clock; at 0 the one the cursor is on is taken (TEAR IT UP unless moved)
      if (a || IN.p('st') || BBSel.limTick(S.t - full, EC_LIM)) {
        Chip.stop();
        if (S.ec === 0) { S.mode = 'eserve'; S.t = 0; Chip.play('over'); }
        else { S.mode = 'etear'; S.t = 0; S.shake = 20; Chip.sfx('bonk'); Chip.sfx('kick'); }
      }
      return;
    }
    if (S.shake > 0) S.shake--;
    if (a && S.t < full) { S.t = full; return; }
    if ((a && S.t > full + 30) || S.t > full + 260) {
      if (S.mode === 'eserve') { S.mode = 'gameover'; S.t = 300; this.afterGame(); }   // BAD END: the game is over
      else this.startBonus();                                                         // torn: pay it all again
    }
  },
  toFirstStage() { const S = this.S; S.mode = 'intro'; S.t = 0; S.sp = 0; S.typed = 0; Chip.stop(); Chip.play('start'); },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに」): Tsukimi tiptoes through the moon
     palace to the king's own mochi and bites it; the hall goes red and the king crashes down on her; his debtors' souls float
     up as dango over the village below; the contract unrolls, Kurobane holds the ink, and her paw comes down on it ---- */
  // shade: the hall's darkness as a translucent veil over the walls (0 none), drawn before the lantern light so the lamps
  // still glow through it; moon: the full moon looking in at the top (the bite)
  palace(t, red, shade, moon) {
    const C = BBCard, g = D.g;
    D.rect(0, 0, 320, 150, red ? 'r' : '1'); C.dith(0, 0, 320, 150, red ? 'q' : '2', 4, 0);
    for (let i = 0; i < 5; i++) { const x = 8 + i * 72; D.rect(x, 10, 14, 140, red ? 'q' : '3'); D.rect(x + 2, 10, 3, 140, red ? 'p' : '4'); D.rect(x - 3, 10, 20, 6, 'e'); D.rect(x - 3, 140, 20, 10, 'e'); }
    D.rect(0, 0, 320, 10, 'f'); D.rect(0, 8, 320, 2, 'e');
    // the lanterns swing on their cords: each drawn once into a small canvas and turned round the cord's top, smoothly
    // (a whole-dot step every few frames read as jerky, こあ2 2026-12-13)
    const key = red ? 'r' : 'n'; this._lan = this._lan || {};
    if (!this._lan[key]) { const c = document.createElement('canvas'); c.width = 20; c.height = 32; const pv = D.use(c.getContext('2d')); D.rect(9, 0, 1, 14, '9'); C.disc(9, 20, 8, red ? 'p' : 'q'); C.disc(7, 18, 3, red ? 't' : 'p'); D.rect(5, 12, 9, 2, '1'); D.rect(5, 27, 9, 2, '1'); D.use(pv); this._lan[key] = c; }
    const lc = this._lan[key], sm = D.g.imageSmoothingEnabled; D.g.imageSmoothingEnabled = true;
    for (let i = 0; i < 4; i++) { const x = 44 + i * 72, a = Math.sin(t / 30 + i) * 0.09; D.g.save(); D.g.translate(x + 0.5, 10); D.g.rotate(a); D.g.drawImage(lc, -9.5, 0); D.g.restore(); }
    D.g.imageSmoothingEnabled = sm;
    if (moon) {   // the moon at the top, its cold light falling across the hall onto the King's mochi (translucent, spec §2)
      C.disc(160, -10, 60, '4');
      if (!soft(g)) C.dith(0, 0, 320, 150, '0', 3, 0); else if (shade) { g.save(); g.globalAlpha = shade; D.rect(0, 0, 320, 150, '0'); g.restore(); }
      light(g, 160, -10, 120, [[0.46, '6', 0.3], [0.56, '5', 0.14], [0.8, '4', 0.04], [1, '3', 0]]);
      cone(g, 166, -10, 150, 64, 150, '5', 0.5, 56); cone(g, 170, -10, 150, 30, 76, '6', 0.36, 54);
    } else if (shade && !soft(g)) C.dith(0, 0, 320, 150, '0', 6, 0);
    else if (shade) { g.save(); g.globalAlpha = shade; D.rect(0, 0, 320, 150, '0'); g.restore(); }
    // the lanterns' own light on the walls: warm in the night, a hot pink when the hall goes red; it flickers a little
    for (let i = 0; i < 4; i++) {
      const x = 44 + i * 72, a = Math.sin(t / 30 + i) * 0.09, lx = x + 0.5 - Math.sin(a) * 20, ly = 10 + Math.cos(a) * 20, k = (0.85 + 0.1 * Math.sin(t / 5 + i * 2.3) + 0.05 * Math.sin(t / 2.1 + i)) * (moon ? 0.85 : 1);
      light(g, lx, ly, 46, red ? [[0, 's', 0.55 * k], [0.22, 't', 0.28 * k], [0.55, 'p', 0.09 * k], [1, 'q', 0]] : [[0, 'l', 0.5 * k], [0.22, 'n', 0.26 * k], [0.55, 'o', 0.08 * k], [1, 'q', 0]]);
    }
    D.rect(0, 150, 320, 18, 'f'); for (let x = 0; x < 320; x += 24) D.rect(x, 150, 1, 18, 'e');
  },
  openArt(sc, t) {
    // every piece moves on each of the 60 frames (こあ2 2026-12-13「OPのアニメは滑らかに」): eased walks and arcs, words
    // that pop in and fade (C.pop / C.ftext) instead of blinking, sine bobs, and the king's zoom drawn smoothly (C.zspr)
    const C = BBCard, g = D.g, kf = (t >> 4) & 1;
    if (sc === 'bite') {
      // the palace hall by moonlight; Tsukimi tiptoes in to the giant mochi on its stand, looks about, and CHOMP
      this.palace(t, false, 0.3, true);
      D.rect(190, 136, 60, 14, 'e'); D.rect(186, 132, 68, 5, 'd'); D.rect(196, 140, 6, 10, 'f'); D.rect(238, 140, 6, 10, 'f');
      // the mochi wobbles when bitten
      const wob = t >= 90 ? C.swing(t - 90, 14, 24) : 0;
      const fm = BB.sprCanvas('fullmoon'), fs = 3 * (1 + wob * 0.06); C.zspr('fullmoon', 196 + fm.width * 1.5 - fm.width * fs / 2, 84 + fm.height * 3 - fm.height * fs, fs);
      // tiptoe: eased in and out (no sudden stop), each step a little rise and fall in time with the run cycle
      const sneak = C.k(t, 0, 72), e = sneak * sneak * (3 - 2 * sneak), x = 20 + e * 140, step = Math.abs(Math.sin(t / 12 * Math.PI)) * 3 * (1 - C.k(t, 60, 72));
      if (t < 72) D.spr('py_run' + (Math.floor(t / 6) & 3), x, 104 - step, { s: 3 });
      else if (t < 90) { const look = t < 80 ? 0 : 1; D.spr(t >= 84 && t < 88 ? 'py_blink' : 'py_stand', 160, 104 + C.bob(t, 18, 1), { s: 3, flip: look }); }
      else { // a hop up to the mochi: a real arc, then the cheer with a little bounce as she chews
        const h = t < 106 ? Math.sin(C.k(t, 90, 106) * Math.PI) * 14 : Math.abs(Math.sin((t - 106) / 10 * Math.PI)) * 2;
        D.spr(t < 106 ? 'py_jump' : 'py_cheer', 160, 104 - h, { s: 3 });
      }
      C.ftext('TIPTOE...', x + 24, 92 + C.bob(t, 24, 2), '6', t, 6, 70, { a: 'c', sh: '1' });
      if (t >= 74 && t < 92) C.pop('?', 184, 94, '7', t - 74, 18, { s: 2, sh: '1' });
      if (t >= 90) { g.fillStyle = BB.PAL['0']; for (const [bx, by, r] of [[200, 100, 7], [205, 92, 5], [200, 110, 5]]) { g.beginPath(); g.arc(bx, by, r * C.out(C.k(t, 90, 96)), 0, 7); g.fill(); } }
      if (t >= 90 && t < 140) {
        C.pop('CHOMP!', 200, 66, 'm', t - 90, 50, { s: 2, sh: '1', rise: 10 });
        for (let i = 0; i < 6; i++) { const q = t - 90, a = 1 - C.k(q, 20, 40); C.alpha(a, () => D.rect(196 + Math.cos(i) * q * 1.2, 100 + Math.sin(i * 2) * q * 0.7 + q * q * 0.02, 2, 2, '7')); }
      }
      if (t > 136) C.pop('NOM NOM', 176, 84 + C.bob(t, 30, 2), '7', t - 136, 0, { sh: '1', squash: 1 });
      return;
    }
    if (sc === 'king') {
      // the hall flashes red; the king drops out of the ceiling — THOOM — and leans in over her, getting bigger
      const red = t > 6; this.palace(t, red);
      C.alpha(1 - C.k(t, 2, 22), () => D.rect(0, 0, 320, 150, 't'));   // the flash, dying away
      const drop = C.bounce(C.k(t, 6, 30)), zoom = 2 + C.out(C.k(t, 60, 130)) * 1.4 + Math.sin(t / 40) * 0.03 * C.k(t, 130, 160);
      const ky = -100 + drop * 120 + (zoom - 2) * 6 + (t > 30 ? Math.sin(t / 22) * 1.5 : 0);
      C.zspr('king' + kf, 160 - 16 * zoom, ky, zoom);
      if (t >= 28 && t < 60) { C.pop('THOOM!', 160, 134, 'D', t - 28, 32, { s: 2, sh: '1' }); for (let i = 0; i < 10; i++) { const q = t - 28; C.alpha(1 - C.k(q, 12, 26), () => D.rect(100 + i * 12 + (i - 4.5) * q * 0.6, 146 - q * (1.4 + (i & 1) * 0.8) + q * q * 0.04, 4, 3, 'e')); } }
      // Tsukimi trembles (a fast small shake that eases off as she freezes), the sweat drops slide down
      const tr = Math.sin(t * 1.3) * (t < 40 ? 1.5 : 0.8);
      D.spr('py_ouch', 30 + tr, 112, { s: 2 });
      if (t > 30) { const d = ((t - 30) % 40) / 40; C.alpha(1 - d, () => { D.rect(62, 116 + d * 10, 3, 3, 'D'); D.rect(67, 120 + d * 12, 2, 2, 'D'); }); }
      if (t > 50) C.pop('GULP', 46, 102 + C.bob(t, 36, 2), '7', t - 50, 0, { sh: '1' });
      return;
    }
    if (sc === 'deal') {
      // the king's grin fills the sky; below, the village of yokai — and their souls rise up as dango and drift into his palm
      D.rect(0, 0, 320, 150, '1');
      for (let i = 0; i < 40; i++) C.alpha(C.pulse(t + i * 23, 90 + (i % 5) * 17, 0.2), () => D.px((i * 97 + 13) % 320, (i * 61 + 7) % 90, i % 6 ? '2' : '3'));
      light(g, 250, 40, 70, [[0.38, 'p', 0.3], [0.5, 'q', 0.16], [0.75, 'r', 0.06], [1, 'r', 0]]); C.disc(250, 40, 30, 'r'); C.disc(250, 40, 26, 'q');
      C.zspr('king' + kf, 186, 2 + Math.sin(t / 28) * 2, 2);
      for (let i = 0; i < 6; i++) { const x = i * 56 - 4, h = 16 + (i * 7) % 8; D.rect(x, 150 - h, 44, h, '2'); for (let k = 0; k < 54; k++) D.rect(x - 5 + k, 150 - h - Math.round(Math.min(k, 54 - k) * 0.3), 1, Math.round(Math.min(k, 54 - k) * 0.3) + 1, '2'); D.rect(x + 16, 150 - h + 5, 5, 5, 'm'); }
      const yk = ['tanuki0', 'wisp0', 'kasa0', 'oni0', 'daruma0'];
      // the yokai sway and sag as their souls are drawn out of them
      yk.forEach((n, i) => { const x = 20 + i * 52, bob = C.bob(t, 40, 2, i * 0.23); D.spr(n, x, (n === 'oni0' ? 118 : 134) - bob); });
      for (let i = 0; i < 5; i++) {
        const q = ((t + i * 30) % 150) / 150, sx = 28 + i * 52, ex = 214, ey = 52, x = sx + (ex - sx) * q, y = 128 - q * 76 - Math.sin(q * Math.PI) * 30 + Math.sin(q * 12 + i) * 2;
        if (t > i * 20) { const a = Math.min(1, q * 8, (1 - q) * 6); C.alpha(a, () => { light(g, x, y - 2, 14, [[0, 'D', 0.4 * a], [0.35, 's', 0.16 * a], [1, 't', 0]]); D.spr('glow', x - 6, y - 6, { a: 0.4 }); C.zspr('dango_p', x - 4, y - 8, 1); }); }   // the souls glow as they rise
      }
      if (t > 60) C.pop('HEH HEH HEH', 218, 76 + C.bob(t, 32, 2), 'p', t - 60, 0, { sh: '1', squash: 1 });
      D.rect(0, 150, 320, 18, '1');
      return;
    }
    if (sc === 'sign') {
      // the contract unrolls down from the king's hand; Kurobane offers the ink pad; Tsukimi gulps and — STAMP — her paw goes down; then she sobs
      // (こあ2 2026-12-14「笑えない状況なので」: py_sad, a 1 px sob every 28 frames, not the old happy hop)
      this.palace(t, true, 0.34);
      const un = C.out(C.k(t, 0, 30)), ch = Math.round(36 * 2 * un);
      g.save(); g.beginPath(); g.rect(124, 70, 96, ch); g.clip(); D.spr('contract', 124, 70, { s: 2 }); g.restore();
      D.rect(120, 64, 104, 8, 'c'); D.rect(120, 64, 104, 2, 'G'); D.rect(120, 70 + ch - 2, 104, 6, 'c');
      D.spr('tg_idle' + kf, 250, 96 + C.bob(t, 34, 2), { s: 2, flip: true }); D.rect(236, 128, 14, 6, '1'); D.rect(237, 129, 12, 4, 'q');
      if (t > 40 && t < 112) C.alpha(C.fa(t, 40, 112, 10) * C.pulse(t, 40, 0.55), () => D.text('PRESS HERE!', 274, 84 + C.bob(t, 40, 2), '7', { a: 'c', sh: '1' }));
      // she edges forward, eased, with small hesitant steps
      const r = C.k(t, 60, 116), reach = r * r * (3 - 2 * r), px = 60 + reach * 40, hes = t > 60 && t < 116 ? Math.abs(Math.sin((t - 60) / 14 * Math.PI)) * 2 : 0;
      D.spr(t < 116 ? 'py_stand' : 'py_sad', px, 112 - hes + (t >= 116 && (t - 116) % 28 < 6 ? 1 : 0), { s: 2 });
      if (t > 70 && t < 112) C.ftext('GULP...', px + 16, 98, '7', t, 70, 112, { a: 'c', sh: '1' });
      if (t >= 108 && t < 120) { const k = C.k(t, 108, 120); D.spr('paw', 186 + k * 2, 118 - (1 - k * k) * 44, { s: 2 }); }
      if (t >= 120) { const sq = C.swing(t - 120, 10, 12); D.spr('paw', 188, 118 + sq * 2, { s: 2 }); if (t < 152) { C.pop('STAMP!', 196, 100, 'p', t - 120, 32, { s: 2, sh: '1', rise: 8 }); C.alpha(1 - C.k(t, 136, 152), () => C.ring(198, 128, 6 + (t - 120) * 1.2, 'p')); } }
      if (t > 150) { for (let i = 0; i < 6; i++) { const a = t / 10 + i; D.px(172 + Math.cos(a) * 54, 106 + Math.sin(a) * 40, 'p'); } C.pop('KA-KAAA!', 274, 86 + C.bob(t, 30, 2), 'p', t - 150, 0, { sh: '1', squash: 1 }); }
      return;
    }
  },
  drawStory() {
    const S = this.S, pn = this.storyPanel(), t = S.t, sc = pn.sc, g = D.g;
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    g.save(); g.translate(sh[0], sh[1]);
    // a dark stage: deep night, a blood-red moon for the king's scenes
    for (let i = 0; i < 50; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 150; BBCard.alpha(BBCard.pulse(t + i * 29, 100 + (i % 7) * 13, 0.15), () => D.px(x, y, i % 3 ? '2' : '3')); }
    const red = sc !== 'bite', mx = 160, my = 70;
    const opening = sc === 'bite' || sc === 'king' || sc === 'deal' || sc === 'sign';
    if (!opening) {
      light(g, mx, my, 100, red ? [[0.48, 'p', 0.26], [0.56, 'q', 0.14], [0.78, 'r', 0.05], [1, 'r', 0]] : [[0.48, '6', 0.26], [0.56, '5', 0.14], [1, '3', 0]]);   // the moon's halo
      g.fillStyle = BB.PAL[red ? 'r' : '4']; g.beginPath(); g.arc(mx, my, 52, 0, 7); g.fill();
      g.fillStyle = BB.PAL[red ? 'q' : '6']; g.beginPath(); g.arc(mx, my, 48, 0, 7); g.fill();
      D.rect(0, 150, 320, 18, '1');
    } else this.openArt(sc, t);
    const kf = (t >> 4) & 1;
    if (sc === 'throne') { D.spr('king' + kf, 112, 30, { s: 3 }); D.spr('py_stand', 40, 118, { s: 2 }); D.spr('tg_idle' + kf, 260, 104, { s: 2, flip: true }); }
    if (sc === 'serve') { D.spr('king' + kf, 112, 34, { s: 3 }); D.spr('py_stand', 136, 104, { s: 3, tint: 'r' }); }
    if (sc === 'tear') {
      D.spr('king' + kf, 20, 50 + (S.shake ? (S.frame & 2) : 0), { s: 2 });
      const k = Math.min(1, t / 40);
      for (const [side, cx, w] of [[-1, 124, 48], [1, 172, 48]]) {   // the contract, torn in two
        g.save(); g.translate(side * k * 22, k * (side < 0 ? 26 : 34)); g.translate(cx + 24, 106); g.rotate(side * k * 0.35); g.translate(-(cx + 24), -106);
        g.beginPath(); g.rect(cx, 60, w, 90); g.clip(); D.spr('contract', 124, 70, { s: 2 }); g.restore();
      }
      D.spr('py_cheer', 240, 112, { s: 2 });
    }
    g.restore();
    // the text box, typed out
    D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, sc === 'bite' ? '5' : 'q');
    let n = S.typed ? 1e9 : Math.floor(t / 2); const jp = this.ja(), lines = this.storyLines(pn);   // (S.typed: A showed the opening's lines whole)
    lines.forEach((ln, i) => {
      const v = [...ln].slice(0, Math.max(0, n)).join(''); n -= [...ln].length; if (!v) return;
      const c = i === 0 && /[:：]/.test(ln) ? 'p' : '7';
      if (jp) this.jtext(v, 18, 173 + i * 18, c); else D.text(v, 18, 178 + i * 14, c);
    });
    const full = lines.join('').length * 2 + 20;
    if (S.mode === 'opening') D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false });
    if (S.mode === 'ending' && t > full) {
      D.rect(60, 138, 200, 26, '0'); D.frame(60, 138, 200, 26, 'm');
      (jp ? [[JA.serveW, 110], [JA.tearW, 210]] : [['SERVE', 110], ['TEAR IT UP', 210]]).forEach(([w, x], i) => {
        const on = S.ec === i, ww = jp ? this.jw(w) : D.tw(w);
        if (jp) this.jtext(w, x, 143, on ? 'm' : '8', { a: 'c' }); else D.text(w, x, 147, on ? 'm' : '8', { a: 'c' });
        if (on && (t >> 3) & 1) D.text('>', x - ww / 2 - 10, 147, 'm');
      });
    }
    if (S.mode === 'ending' && t > full) BBSel.limClock(this, t - full, EC_LIM);   // the 10 s to choose
    if (S.mode === 'eserve' && t > full) this.banner('BAD END', 'q', -60);
  },
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0');
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    if (S.mode === 'title') {
      // the moon and the logo
      const g = D.g; g.fillStyle = BB.PAL['6']; g.beginPath(); g.arc(160, 74, 46, 0, 7); g.fill(); g.fillStyle = BB.PAL.D; g.beginPath(); g.arc(160, 74, 43, 0, 7); g.fill();
      g.fillStyle = BB.PAL.E; for (const [x, y, r] of [[146, 60, 7], [176, 82, 5], [170, 56, 3], [150, 92, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      this.logo(160, 52);
      // Tsukimi's hands go up and down with Kurobane's blink (こあ2 2026-12-13): the same beat, (t >> 4) & 1
      const kf = (t >> 4) & 1;
      D.spr(kf ? 'py_cheer1' : 'py_cheer', 92, 112, { s: 2 });
      D.spr('tg_idle' + kf, 196, 96, { s: 2, flip: true });
      for (let i = 0; i < 5; i++) D.spr('dango_p', 128 + i * 14, 140 + ((i + (t >> 3)) % 2));
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 178, 'm', { a: 'c' });
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 196, 'x', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      D.text('- CAST -', 160, 12, 'm', { a: 'c', s: 2 });
      const rows = [['py_stand', 'TSUKIMI', 'THE MOON RABBIT', 'x'], ['tg_idle0', 'KUROBANE', 'THE MOCHI KING\'S BAILIFF', 'p'], ['wisp0', 'YURARIN', 'HITODAMA - FAST, FOLLOWS YOU', 'y'], ['tanuki0', 'PONTAN', 'TANUKI - ROLLS AT YOU', 'c'], ['oni0', 'AOBEE', 'ONI - TOO BIG TO JUMP OVER', 'x'], ['daruma0', 'KORORIN', 'DARUMA - JUMP OVER 100', 'q']];
      rows.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 40 + i * 28; D.spr(r[0], r[0] === 'oni0' ? 36 : r[0][0] === 't' && r[0][1] === 'g' ? 36 : 40, y - (r[0] === 'oni0' ? 8 : r[0][1] === 'g' ? 6 : 0)); if (this.ja()) { this.jtext(JA.cast[i], 76, y - 4, r[3]); D.text(r[2], 76, y + 13, '8'); } else { D.text(r[1], 76, y + 1, r[3]); D.text(r[2], 76, y + 10, '8'); } });
      if (t > 220) { D.text('GET THE FAN - B = GUST', 160, 212, 'm', { a: 'c' }); D.text('200  400  800  1600  3200', 160, 224, '7', { a: 'c' }); }
    } else {
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'x', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  // the title (こあ 2026-12-11 改題「ぺったんたん！」/ 英語版「PETTANTAN! – Dango Collector」)
  // dot-art copy of the printed logo (こあ 2026-12-11「ゲーム内タイトルも今のロゴっぽく」): the cabinet's own logo() drawn small,
  // then every pixel snapped to the palette (no blending: half-covered edge pixels are dropped or kept whole)
  dotLogo(ja) {
    const CA = window.MOCHI_CAB, key = ja ? 'ja' : 'en';
    if (this._dl && this._dl.k === key) return this._dl.c;
    if (!CA || !CA.logo || !CA.ready) return null;
    const W = 300, H = 92, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const was = CA.lang; CA.lang = key; try { CA.logo(g, W / 2, 50, 236, ja ? 46 : 42); } finally { CA.lang = was; }
    const im = g.getImageData(0, 0, W, H), d = im.data, keys = '17spqrlmnoxyz6', pal = [...keys].map(k => BB.RGB[k]);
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
    // the right nudge is in MOCHI_CAB.logo itself
    if (dl) { D.g.drawImage(dl, Math.round(cx - dl.width / 2), y - 46); D.text('DANGO COLLECTOR', cx, y + 30, 'm', { a: 'c' }); return; }
    if (this.ja()) {
      this.jtext(JA.title, cx, y - 8, 'p', { a: 'c', s: 2, layers: [['1', 3, 3], ['1', 4, 3], ['r', 2, 2], ['r', 3, 2], ['p', 0, 0], ['p', 1, 0], ['s', 0, 0, 5], ['s', 1, 0, 5], ['7', 0, 0, 2], ['7', 1, 0, 2]] });
      D.text('DANGO COLLECTOR', cx, y + 28, 'm', { a: 'c' });
      return;
    }
    const txt = 'PETTANTAN!', s = 3, w = D.tw(txt, s), x = Math.round(cx - w / 2);
    D._t(txt, x + 3, y + 3, '1', s); D._t(txt, x + 2, y + 2, 'r', s); D._t(txt, x, y, 'p', s);
    const g = D.g; g.save(); g.beginPath(); g.rect(x, y, w, 9); g.clip(); D._t(txt, x, y, 's', s); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, w, 3); g.clip(); D._t(txt, x, y, '7', s); g.restore();
    D.text('DANGO COLLECTOR', cx, y + 28, 'm', { a: 'c' });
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
  restore(S) { if (S.gm === 'easy' && S.cont > 2) S.cont = 2;   // saves from when EASY had unlimited continues
    this.S = S; this.L = Ph.makeLevel(STAGES[S.stage]); this.L.dango.forEach((d, i) => { d.got = !!S.got[i]; }); this.bgStage = -1; this.bake(STAGES[S.stage].theme, S.stage + 1); this.bgStage = S.stage; S.mode = 'ready'; S.t = 0; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && (m === 'play' || m === 'ready'); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
  // bezel art: drawn into the cabinet's side panels (2D canvas, its own size)
  bezel(g, w, h, side) {
    const prev = D.use(g);
    D.clear('2');
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 * 4; x < w; x += 8) D.rect(x, y, 2, 2, '3');
    const y0 = Math.round(h * 0.34), bx = 8, bw = w - 16;
    if (side === 'L') {
      D.spr('py_cheer', w / 2 - 48, Math.round(h * 0.06), { s: 6 });
      D.rect(bx, y0, bw, 112, '0'); D.frame(bx, y0, bw, 112, 'm');
      D.text('COLLECT ALL', w / 2, y0 + 10, 'm', { a: 'c' }); D.text('DANGO!', w / 2, y0 + 22, 'm', { a: 'c' });
      D.spr('dango_p', bx + 12, y0 + 40); D.text('50 x CHAIN', bx + 30, y0 + 46, '7');
      D.spr('fan', bx + 10, y0 + 62); D.text('FAN 12 SEC', bx + 34, y0 + 66, '7');
      D.spr('life', bx + 12, y0 + 86, { s: 2 }); D.text('20000 50000', bx + 34, y0 + 84, '7'); D.text('90000 +50000', bx + 34, y0 + 94, '7');
      D.spr('moon', w / 2 - 32, Math.round(h * 0.72), { s: 4 });
    } else {
      D.spr('tg_idle0', w / 2 - 48, Math.round(h * 0.05), { s: 4, flip: true });
      D.rect(bx, y0, bw, 124, '0'); D.frame(bx, y0, bw, 124, 'p');
      D.text('BONUS ITEMS', w / 2, y0 + 8, 'p', { a: 'c' });
      ITEMS.forEach((it, i) => { D.spr(it, bx + 10, y0 + 20 + i * 20); D.text(String(ITEM_PTS[i]), w - 20, y0 + 26 + i * 20, '7', { a: 'r' }); });
      const yb = Math.round(h * 0.74);
      D.spr('oni0', w / 2 - 72, yb - 24, { s: 2 }); D.spr('tanuki0', w / 2 - 16, yb, { s: 2 }); D.spr('wisp0', w / 2 + 40, yb, { s: 2 });
    }
    D.use(prev);
  },
};
// the screens between stages (STAGE CLEAR, CONTINUE?, GAME OVER, THE END) are in screens.js
Object.assign(G, window.MochiScreens || {});
BB.add(G);
})();
