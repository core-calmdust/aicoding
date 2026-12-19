/* GHOST TRAIN (internal id 'ghost') — a side-scrolling action game for the BITBOX cabinet (YOKO 320×240).
   claude/bitbox-ghost-spec.md. Stella rides the runaway ghost train through a closed amusement park at midnight:
   A jumps the broken rails, B shines the flashlight, ↑↓ aim it (and pick the route at a fork), ←→ brake / speed up.
   Ghosts caught in the light freeze and are sucked in; the battery runs down and the beam shrinks with it.
   Game state S is plain JSON (seeded RNG in S.seed), so a game can be saved and resumed exactly. */
(function () {
'use strict';
const { D, IN, rng } = BB;
const Ph = window.GhostPhys, ST = window.GhostStages;
BB.defSprites(window.GhostSprites);
// ghost-count tiers: [share of the stage's ghosts caught, the bonus that tier adds at the station]. ★5 is every ghost of
// the stage (こあ 2026-12-15「各ステージおばけを全部倒したら星5」→「全ステージそのスタイルで」); a ghost counts once,
// however often it is caught again after a miss, and the boss's own ghosts and ARCADE's extra peekaboos are not in it
// the bulb letters on the STAGE n and STAGE CLEAR signs are set by eye (こあ2 2026-12-19「STAGEとステージクリア時の文字をカーニング」):
// one bulb of dark between the letters' bodies (the font's own gap, now the same for every pair) and five across a
// space, in place of the 8-dot pitch that left STAGE 1 with a hole before the T and a wide gap before the 1, and CLEAR
// with the L far from the C. (Two bulbs read airy, and cost the SFC's STAGE CLEAR 15 more tiles than its VRAM has.)
// STAGE n is centred as if every digit were a 2 (o.ref), so the letters of STAGE stand still from stage to stage and the
// NEOGEO's stage cards keep sharing their pictures (tools/ngscr.js)
const CARD_KERN = (s, txt) => { const o = { kern: s, kernSp: 5 * s }; if (txt && /^STAGE [\d-]+$/.test(txt)) o.ref = txt.replace(/\d/g, '2'); return o; };
const GTIERS = [[0.2, 1000], [0.4, 2000], [0.6, 3000], [0.8, 4000], [1, 5000]];
// extends: 50000, then every 200000 — 200000, 400000, … (こあ 2026-12-16「エクステンドがボーナスが増えたのもあって増えすぎ」「10万エブリも増やしすぎ」;
// a good round 1 scores about 630000, so 4 lives at most, was 7 with 20000 · 100000 every 100000)
// capped at five (こあ 2026-12-16「2週目まででどのくらいのスコアになるか…そこで打ち止め」: the bot ends round 1 at about 600000 and
// round 2 at about 1.2 million) → 50000, 250000, 500000, 750000, 1000000 and no more
const EXT1 = 50000, EXTN = 250000, EXTLAST = 1000000;
const TK_ALL = 5000;
const STORM_OPEN = 48, STORM_OPEN_EASY = 64;   // THUNDERHEAD: frames its heart is bare after each bolt it calls (stepStorm)
const BOSS_HEAL = 0.1;   // a miss in a boss fight: NORMAL/EASY heal the boss this much of its full HP, ARCADE heals it whole (bossReset)
const TIME_OVER = 100;   // per second over the stage's par, taken back at the station (capped by what the tally adds)   // ALL TICKETS: every ticket one ride can take on the stage (stages.js L.tkMax), paid at the station
const tierN = (L, i) => Math.max(1, Math.ceil(L.total * GTIERS[i][0] - 1e-9));   // ghosts needed for tier i on this stage
const SW = 320, SH = 240, PY = 16, PH = 212, CARTX = 100;
const PAL = BB.PAL;
const AIM = { u: -0.72, n: -0.2, d: 0.32 };
// ghosts: capture frames, points, hit radius
const GH = {
  sheet: { cap: 14, pts: 200, r: 7, spr: 'sheet' },
  pop: { cap: 6, pts: 100, r: 4, spr: 'pop' },
  imp: { cap: 20, pts: 300, r: 6, spr: 'imp' },
  peek: { cap: 12, pts: 500, r: 7, spr: 'peek' },
  bal: { cap: 10, pts: 300, r: 6, spr: 'bal' },
  // the newer faces, one or two to a stage from the 2nd floor on (こあ 2026-12-15「ステージごとにギミックや敵キャラを新たに」)
  splash: { cap: 10, pts: 300, r: 6, spr: 'splash' },   // SPLASHY: leaps out of the lake in an arc (SWAN LAKE)
  comet: { cap: 6, pts: 800, r: 5, spr: 'comet' },      // COMET: streaks across the sky, fast (STAR COASTER)
  frame: { cap: 12, pts: 400, r: 7, spr: 'frame' },     // THE SITTER: leaves its portrait and swoops (MANOR HALLS)
  spider: { cap: 8, pts: 300, r: 5, spr: 'spider' },    // DANGLER: yo-yos down on its thread over the rail (THE ATTIC)
  orb: { cap: 4, pts: 50, r: 4 },
};
const ITEM_PTS = { tk: 10, candy: 500, apple: 1000 };
const RECKEY = 'ghost';
const OPENING = [
  // why Stella rides (こあ 2026-12-16「ステラがお化けを戻す動機が弱い」): it is her grandpa's park, and the ghosts ran off with its lights
  // (こあ2 2026-12-19: the ghosts meant no harm, they were jolted awake and only startled: the ending's second panel answers it)
  { sc: 'park', l: ['MIDNIGHT AT MOONLIGHT LAND,', "THE PARK STELLA'S GRANDPA BUILT.", 'IT HAS BEEN DARK FOR YEARS...'] },
  { sc: 'train', l: ['BUT ONE NIGHT MR. MIDNIGHT WOKE', 'THE GHOST TRAIN, AND ITS GHOSTS', "RAN OFF WITH THE PARK'S LIGHTS!"] },
  { sc: 'lumi', l: ["STELLA TOOK GRANDPA'S FLASHLIGHT.", '"I\'LL BRING EVERY GHOST HOME,', 'AND LIGHT UP HIS PARK AGAIN!"'] },
];
// THE END closes as its song ('fin', 768 frames, its last chord gone by ~795) does
const FIN_T = 800;
const ENDING = [
  { sc: 'lights', l: ['THE MANOR FELL WITH A SIGH.', 'ONE BY ONE, THE LIGHTS OF', "GRANDPA'S PARK CAME BACK ON."] },
  { sc: 'party', l: ['THE GHOSTS WERE NEVER BAD.', 'THEY JUST GOT A LITTLE SPOOKED.', 'SEE YOU AGAIN AT MIDNIGHT!'] },
];
/* JA */
// the Japanese lines (game.lang === 'ja'): drawn in the 16×16 glyphs of jpfont.js (tools/bitbox-jpfont.py ghost keeps only these characters)
const JA = {
  park: ['真夜中のムーンライトランド。', 'ステラのおじいちゃんが作った', '遊園地は、もう何年も真っ暗…'],
  train: ['ところがある晩、おばけ列車が', 'ミスター・ミッドナイトに起こされ、', 'おばけ達は明かりを持ってどこかへ！'],
  lumi: ['おじいちゃんのライトをにぎって', 'ステラはトロッコに飛びのる。', '「明かり、かえしてもらうからね！」'],
  lights: ['屋敷は大きなため息をひとつ。', 'おじいちゃんの遊園地に明かりが', 'ひとつ、またひとつともっていく。'],
  party: ['おばけ達に悪気はなくて、', 'ただびっくりしちゃっただけ。', 'また真夜中に会おうね！'],
  intro: ['出発進行！全部つかまえろ！', 'ぐるぐる回るよ、どこまでも！', '見えるものが本物とはかぎらない…', 'ショーはつづくよ！',
    '水の中で何かが動いた…', 'ライトを消すな！', '一秒もむだにできない！', '真夜中の鐘が鳴る！',
    'ここは高いぞ、しっかりつかまれ！', '星の中を走りぬけろ！', '今夜は花火にうってつけ！', '嵐がやってくる！',
    'おやすみ？今夜はそうはいかない！', 'だれかに見られている…', '上の階で物音がした…', '屋敷が目を覚ました！'],
  again: 'もう一度！',
  nw: { splash: ['スプラッシー', '湖から跳びだすおばけ。', '波紋が見えたら要注意！'], cog: ['転がる歯車', 'レールを転がってくる。', 'ジャンプか、ライトで止めろ！'],
    comet: ['コメット', '星空をかけるすばやいおばけ。', 'つかまえれば800点！'], shell: ['花火の火の粉', '火の粉がレールに降ってくる。', 'ライトで消してしまえ！'],
    hand: ['墓の手', 'レールの下から手がのびる。', 'ジャンプか、照らして沈めろ！'], frame: ['シッター', '額縁からとびだすおばけ。', '目が赤く光ったら来るぞ！'],
    spider: ['ダングラー', '糸でおりてくるクモ。', '下を通るときは気をつけて！'] },
  more: '他にもまだ見ぬおばけが…！？',
  bonus: 'ライトが切れる前につかまえろ！',
  keys: 'ＺＸＡＢ',   // {J}/{F} in the lesson lines become these (keyboard Z/X, touch and pads A/B/X)
  cast: { STELLA: 'ステラ', FUWARIN: 'フワリン', POPCORN: 'ポップコーン', BOLTON: 'ボルトン', PEEKABOO: 'ピーカブー', BALLOON: 'バルーン', 'MR. MIDNIGHT': 'ミスター・ミッドナイト' },
  tut: [
    ['→で加速、←でブレーキ。', '駅までトロッコで走ろう！'],
    ['切れたレールは{J}でジャンプ！', '長押しで高く跳べる。'],
    ['{F}を押すとライトがつく。', 'おばけを照らし続けてつかまえよう！'],
    ['↑↓でライトの向きが変わる。', '上と下のおばけもつかまえよう！'],
    ['ライトを消さずに続けてつかまえると', '得点が倍々！3匹まとめてねらおう。'],
    ['電池が減ると光が短くなる。', '電池を拾ってパワーを回復しよう！'],
    ['分かれ道は↑↓で選べる。', '↑を押して上の道を通ろう！'],
    ['ピーカブーは光の中でしか見えない。', 'ライトで照らして探し出そう！'],
    ['ボルトンはレールの上で跳ねる。', '{J}でよけるか、照らしてつかまえよう。'],
    ['これで準備OK！おばけを', 'つかまえながら駅まで走りきろう！'],
  ],
};
/* /JA */
/* the NEW! plate under the stage card, the first time a stage with a new face is ridden (stages.js nw): name, two lines */
// the dark stages (o.dark: 6 TUNNEL OF TERROR, 15 THE ATTIC): how black the dark is (lv by the attic's lightning level 0..3)
// and a faint wide spill of light round the cart (radius, strength), so the far dark is deeper than the cart's
// surroundings (こあ 2026-12-18「暗いステージ：もっと暗くできないか」: 0.86 → 0.95, the spill added)
const DARK = { lv: [0.95, 0.66, 0.4, 0.12], near: [84, 0.12], far: [88, 144], win: 0.7, shaft: [[0, 0.24], [5, 0.12]] };   // win/shaft: the attic's round windows and their moonlight (was 0.8, 0.3/0.15)
const NWF = {
  splash: ['SPLASHY', 'LEAPS OUT OF THE LAKE.', 'WATCH FOR THE RIPPLES!', 'x'],
  cog: ['ROLLING COGS', 'THEY ROLL DOWN THE RAIL.', 'JUMP THEM OR LIGHT THEM!', 'n'],
  comet: ['COMET', 'A FAST GHOST OF THE STARS.', 'CATCH IT FOR 800!', 'm'],
  shell: ['FIREWORKS', 'EMBERS RAIN ON THE RAIL.', 'LIGHT THEM AWAY!', 'p'],
  hand: ['GRAVE HANDS', 'THEY CLAW UP FROM BELOW.', 'JUMP, OR LIGHT TO SINK THEM!', 'C'],
  frame: ['THE SITTER', 'IT LEAVES ITS PORTRAIT', 'WHEN ITS EYES GLOW RED!', 'p'],
  spider: ['DANGLER', 'A SPIDER ON A THREAD.', 'DO NOT RIDE UNDER IT!', 's'],
};
const INTRO_Q = ['ALL ABOARD! CATCH THEM ALL!', 'NOTHING IS WHAT IT SEEMS...', 'THE SHOW MUST GO ON!', 'KEEP THE LIGHT ON!', 'THE MANOR IS AWAKE!'];

/* ================= backgrounds ================= */
function fill(g, c) { g.fillStyle = PAL[c] || c; }
function R(g, x, y, w, h, c) { fill(g, c); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function disc(g, x, y, r, c) { fill(g, c); for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - w), Math.round(y + dy), w * 2 + 1, 1); } }
function line(g, x0, y0, x1, y1, c, w) { fill(g, c); const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; w = w || 1; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w, w); } }
function dither(g, x, y, w, h, c, ph) { fill(g, c); for (let yy = 0; yy < h; yy++) for (let xx = ((yy + (ph || 0)) & 1); xx < w; xx += 2) g.fillRect(x + xx, y + yy, 1, 1); }
// translucent light (bitbox-spec §2): a palette colour whose opacity alone varies, made once as a 64x64 soft disc
// (full in the middle third, then an eased falloff to nothing at the rim) and drawn scaled with smoothing on.
// glow() adds it to the night with 'screen'; haze() lays it on normally (mist, a dark aura); rgba() for gradients.
const GLOWC = {};
// the station's stone, brick and wood, baked once (drawn in game.drawGate with its live lights on top)
function bakeStation() {
  const W = 300, H = 200, ox = 150, oy = 182, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const x = ox, y = oy, PT = y - 14, BM = y - 76, h = hsh, old = D.use(g);
  const lean = k => Math.round(k * 0.14);
  // the hall: brick courses, offset joints, a few bricks picked out lighter, rain streaks and moss low down
  R(g, x - 96, BM - 2, 192, PT - BM + 2, 'H');
  for (let yy = BM + 2; yy < PT - 12; yy += 4) { R(g, x - 96, yy, 192, 1, 'I'); for (let xx = x - 96 + ((yy >> 2) & 1) * 4; xx < x + 96; xx += 8) { R(g, xx, yy - 3, 1, 3, 'I'); if (h(xx, yy) < 0.12) R(g, xx + 1, yy - 3, 7, 3, 'v'); else if (h(xx, yy + 1) < 0.08) R(g, xx + 1, yy - 3, 7, 3, 'I'); } }
  for (let k = 0; k < 14; k++) { const sx = x - 92 + Math.floor(h(k, 7) * 184), sl = 10 + Math.floor(h(k, 8) * 30); for (let t = 0; t < sl; t++) if (h(sx, t + k) < 0.7) R(g, sx, BM + 4 + t, 1, 1, 'I'); }
  // fallen-out patches: the lath and studs behind
  for (const [px, py, pw, ph] of [[-40, 10, 18, 11], [24, 30, 14, 9], [-90, 34, 10, 14]]) {
    const X = x + px, Y = BM + py;
    for (let r = 0; r < ph; r++) { const j0 = Math.floor(h(px, r) * 3), j1 = Math.floor(h(py, r) * 3); R(g, X + j0, Y + r, pw - j0 - j1, 1, '1'); }
    for (let r = 1; r < ph - 1; r += 2) R(g, X + 2, Y + r, pw - 4, 1, 'f');
    R(g, X + (pw >> 1), Y + 1, 2, ph - 2, 'e');
    for (let k = 0; k < pw; k += 3) R(g, X + k, Y - 1 + (k % 2), 2, 1, 'v');
  }
  // cracks
  for (const [cx0, cy0, n] of [[-20, 4, 22], [60, 8, 18], [-70, 18, 14], [40, 40, 10]]) { let px = x + cx0, py = BM + cy0; for (let i = 0; i < n; i++) { R(g, px, py, 1, 1, '1'); py++; px += h(cx0, i) < 0.4 ? 1 : h(cy0, i) < 0.3 ? -1 : 0; if (i % 5 === 3) R(g, px + 1, py, 1, 1, '1'); } }
  // the plinth, green with moss along its top
  R(g, x - 96, PT - 12, 192, 12, 'I'); R(g, x - 96, PT - 12, 192, 1, 'v');
  for (let xx = x - 96; xx < x + 96; xx++) { const m = h(xx, 3); if (m < 0.5) R(g, xx, PT - 12 - (m < 0.15 ? 1 : 0), 1, 1 + (m < 0.25 ? 1 : 0), m < 0.2 ? 'h' : 'i'); }
  // windows: [-80] boarded, [-58] lit with a cracked pane, [58] smashed and dark, [80] lit
  for (const wx of [-80, -58, 58, 80]) {
    const X = x + wx, top = BM + 12;
    R(g, X - 8, top + 2, 16, 26, 'E'); disc(g, X, top + 2, 8, 'E'); R(g, X - 7, top + 3, 14, 24, '1'); disc(g, X, top + 3, 7, '1');
    R(g, X - 2, top - 7, 4, 4, 'D');                                                    // keystone
    if (wx === -80) {   // boarded up: planks nailed across at angles
      R(g, X - 5, top + 3, 10, 22, '2'); disc(g, X, top + 3, 5, '2');
      for (const [a, b, d] of [[-9, 4, 3], [-8, 14, -2], [-9, 20, 2]]) { for (let k = 0; k < 18; k++) R(g, X + a + k, top + b + Math.round(k * d / 18), 1, 4, k % 6 ? 'd' : 'e'); R(g, X + a + 2, top + b + 1, 1, 1, '8'); R(g, X + a + 15, top + b + 1 + d, 1, 1, '8'); }
    } else if (wx === 58) {   // smashed: shards round a dark hole, a curtain rag
      R(g, X - 5, top + 3, 10, 22, '1'); disc(g, X, top + 3, 5, '1');
      for (let k = 0; k < 12; k++) { const sx = X - 5 + Math.floor(h(k, 2) * 10), sy = top + 3 + Math.floor(h(k, 9) * 20); if (Math.abs(sx - X) + Math.abs(sy - top - 12) > 6) R(g, sx, sy, 1 + (k & 1), 2, '4'); }
      for (let k = 0; k < 14; k++) R(g, X + 2 + Math.round(Math.sin(k / 3)), top + 4 + k, 2, 1, 'r');
      R(g, X - 1, top - 2, 1, 27, '1'); R(g, X - 5, top + 9, 4, 1, '1');
    } else {
      R(g, X - 5, top + 3, 10, 22, 'n'); disc(g, X, top + 3, 5, 'n'); R(g, X - 5, top + 13, 10, 12, 'm');
      R(g, X - 1, top - 2, 1, 27, '1'); R(g, X - 5, top + 9, 10, 1, '1');
      R(g, X - 5, top + 3, 2, 18, 'q'); R(g, X + 3, top + 3, 2, 10, 'q'); R(g, X + 3, top + 13, 1, 6, 'q');
      if (wx === -58) line(g, X - 4, top + 15, X + 3, top + 21, 'o');
    }
    R(g, X - 9, top + 26, 18, 2, 'E'); if (wx === 58) R(g, X + 3, top + 26, 6, 2, 'H');   // a broken sill
  }
  // the doorway: a stone arch, its fanlight broken, the right door hanging off its top hinge
  { const top = BM + 14; R(g, x - 15, top, 30, PT - top, 'E'); disc(g, x, top, 15, 'E'); R(g, x - 12, top, 24, PT - top, '1'); disc(g, x, top, 12, '1');
    R(g, x - 9, top + 6, 18, PT - top - 6, 'm'); disc(g, x, top + 3, 8, 'n'); for (let k = -2; k <= 2; k++) if (k !== 1) R(g, x + k * 3, top - 4 + Math.abs(k), 1, 7 - Math.abs(k), '1');
    R(g, x - 3, top - 2, 5, 3, '1');
    R(g, x - 9, top + 6, 4, PT - top - 6, 'e'); R(g, x - 8, top + 8, 2, PT - top - 12, 'f');
    for (let r = 0; r < PT - top - 6; r++) R(g, x + 5 + Math.round(r * 0.18), top + 6 + r, 4, 1, r % 7 ? 'e' : 'f');   // the hanging door
    R(g, x - 2, top - 15, 4, 5, 'D'); R(g, x - 16, top + 4, 2, 2, 'H'); R(g, x + 13, top + 18, 3, 4, 'H'); }
  // the platform: a cracked coping with the old yellow line, a chunk bitten out on the right, stone blocks below
  R(g, x - 104, PT, 208, 3, 'E'); R(g, x - 104, PT, 208, 1, 'D');
  for (let xx = x - 102; xx < x + 102; xx += 6) if (h(xx, 11) < 0.7) R(g, xx, PT + 1, 3, 1, h(xx, 12) < 0.3 ? 'F' : 'm');
  R(g, x - 104, PT + 3, 208, 8, '9'); R(g, x - 104, PT + 3, 208, 1, '8');
  for (let xx = x - 104; xx < x + 104; xx += 13) R(g, xx, PT + 4, 1, 7, '2');
  R(g, x - 104, PT + 7, 208, 1, '2');
  for (let r = 0; r < 9; r++) R(g, x + 60 - r, PT + r, 18 + r * 2 - Math.floor(h(r, 4) * 4), 1, '1');            // the bite
  for (const [a, b] of [[-30, 0], [10, 1], [-80, 0], [90, 0]]) { let px = x + a; for (let r = 0; r < 8; r++) { R(g, px, PT + b + r, 1, 1, '2'); px += h(a, r) < 0.5 ? 1 : 0; } }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) R(g, x + s * (104 + k * 4) - (s < 0 ? 4 : 0), PT + 3 + k * 3, 4, 11 - k * 3, k & 1 ? '8' : '9');
  // weeds along the platform edge and in the cracks
  for (let k = 0; k < 26; k++) { const wx = x - 100 + Math.floor(h(k, 21) * 200), hh = 2 + Math.floor(h(k, 22) * 5); for (let t = 0; t < hh; t++) R(g, wx + (t > 2 ? (k & 1 ? 1 : -1) : 0), PT - t, 1, 1, t > hh - 2 ? 'g' : 'h'); }
  // rubble: brick chunks and a fallen slate pile at the hall's foot, a crate and a barrel, the broken bench
  for (let k = 0; k < 30; k++) { const rx = x + 40 + Math.floor(h(k, 31) * 40) - 20, ry = PT - 1 - Math.floor(h(k, 32) * h(k, 33) * 8); R(g, rx, ry, 2 + (k % 3), 2, ['v', 'I', 'E', 'H'][k % 4]); }
  for (let k = 0; k < 14; k++) { const rx = x - 104 + Math.floor(h(k, 34) * 30), ry = PT - 1 - Math.floor(h(k, 35) * 5); R(g, rx, ry, 3, 2, ['v', 'I', '9'][k % 3]); }
  { const X = x - 64; R(g, X, PT - 7, 30, 2, 'd'); for (let k = 0; k < 30; k++) R(g, X + k, PT - 12 + Math.round(k * 0.12), 1, 2, k % 9 ? 'd' : 'e'); R(g, X + 2, PT - 5, 2, 5, '1'); R(g, X + 24, PT - 3, 2, 3, '1'); R(g, X + 27, PT - 2, 5, 2, 'e'); }
  { const X = x + 30; R(g, X, PT - 12, 12, 12, 'd'); R(g, X, PT - 12, 12, 1, 'c'); R(g, X + 1, PT - 11, 1, 10, 'e'); R(g, X + 10, PT - 11, 1, 10, 'e'); line(g, X + 1, PT - 11, X + 10, PT - 2, 'e'); R(g, X + 5, PT - 7, 3, 2, '1');
    R(g, X + 14, PT - 14, 10, 14, 'e'); R(g, X + 14, PT - 11, 10, 1, '9'); R(g, X + 14, PT - 4, 10, 1, '9'); R(g, X + 15, PT - 14, 2, 14, 'd'); }
  // cast-iron columns, rusting; the right inner one bent where the beam broke, ivy up the left one
  const cols = [-92, -46, 46, 92];
  for (const cx0 of cols) {
    const X = x + cx0, bend = cx0 === 46;
    R(g, X - 4, PT - 4, 8, 4, 'A'); R(g, X - 3, PT - 5, 6, 1, 'z');
    for (let yy = BM + 6; yy < PT - 4; yy++) { const d = bend && yy < BM + 30 ? Math.round((BM + 30 - yy) * 0.16) : 0; R(g, X - 2 - d, yy, 4, 1, 'A'); R(g, X - 1 - d, yy, 1, 1, 'z'); R(g, X + 1 - d, yy, 1, 1, '1'); if (h(X, yy) < 0.08) R(g, X - 2 - d, yy, 2, 2, h(yy, X) < 0.5 ? 'd' : 'o'); }
    const d0 = bend ? 4 : 0;
    R(g, X - 4 - d0, BM + 3, 8, 3, 'A'); R(g, X - 3 - d0, BM + 3, 6, 1, 'y');
    for (const s of [-1, 1]) { if ((cx0 === -92 && s < 0) || (cx0 === 92 && s > 0) || (bend && s < 0)) continue;
      for (let a = 0; a <= 8; a++) { if (cx0 === -46 && a > 5 && s > 0) continue; const t = a / 8 * Math.PI / 2; R(g, X - d0 + s * Math.round(2 + 12 - Math.cos(t) * 12), BM + 1 + Math.round(12 - Math.sin(t) * 12), 1, 1, 'z'); }
      for (let k = 1; k < 4; k++) R(g, X - d0 + s * (3 + k * 3), BM + 1 + Math.round(k * 1.5), 1, 1, 'y'); }
    if (cx0 === -92 || cx0 === 92) for (let yy = BM + 4; yy < PT - 4; yy += 2) { const vx = X + Math.round(Math.sin(yy / 5 + cx0) * 3); R(g, vx, yy, 1, 2, 'i'); if (h(yy, cx0) < 0.4) { R(g, vx - 2, yy, 2, 2, 'h'); R(g, vx - 2, yy, 1, 1, 'g'); } }
    // cobwebs in the bracket corners
    if (cx0 === -92 || cx0 === 46) for (let k = 0; k < 7; k++) { R(g, X + 3 + k, BM + 1, 1, 1, '8'); R(g, X + 3, BM + 1 + k, 1, 1, '8'); if (k > 1) R(g, X + 3 + k, BM + 8 - k, 1, 1, '9'); }
  }
  // the canopy: its beam broken just right of centre, so it sags there; striped awning, torn scallops, holes to the sky
  const sag = xx => { const d = xx - (x + 20); return xx > x - 46 && xx < x + 92 ? Math.round(Math.max(0, 8 - Math.abs(d) * 0.11) + (d > 0 ? 0 : 0)) : 0; };
  for (let xx = x - 108; xx < x + 108; xx++) {
    const s0 = sag(xx), hole = (xx > x - 30 && xx < x - 18) || (xx > x + 74 && xx < x + 80);
    R(g, xx, BM - 16 + s0, 1, 2, 'q'); R(g, xx, BM - 14 + s0, 1, 10, (xx - x) % 4 ? 'r' : 'f');
    if (hole) R(g, xx, BM - 13 + s0 + ((xx * 7) % 3), 1, 6 - ((xx * 5) % 3), '1');
    R(g, xx, BM - 5 + s0, 1, 1, '1');
  }
  for (let i = 0; i < 36; i++) {
    const X = x - 108 + i * 6, cc = i & 1 ? 'E' : 'q', s0 = sag(X + 3), torn = h(i, 51) < 0.2, rag = i === 13 || i === 27;
    R(g, X, BM - 4 + s0, 6, 4, cc); R(g, X, BM - 4 + s0, 6, 1, i & 1 ? 'D' : 'p');
    if (rag) { for (let k = 0; k < 12; k++) R(g, X + 1 + Math.round(Math.sin(k / 2.5)), BM + s0 + k, 3 - (k >> 2), 1, cc); }
    else if (!torn) disc(g, X + 3, BM + 1 + s0, 2, cc);
    else { R(g, X + 1, BM + s0, 1, 2, cc); R(g, X + 4, BM + s0, 1, 1, cc); }
  }
  // the beam's break: splintered ends pointing down
  for (let k = 0; k < 4; k++) { R(g, x + 18 + k, BM - 4 + 8 + k, 1, 2, 'f'); R(g, x + 23 - k, BM - 4 + 8 + k, 1, 2, 'f'); }
  // the pediment, leaning a little right; its upper left corner has fallen away to bare rafters
  const PB = BM - 16;
  for (let k = 0; k <= 34; k++) { const w = Math.round(48 * (1 - k / 34)), dx = lean(k), Y = PB - k;
    const cut = k > 12 && k < 30 ? Math.round(Math.sin((k - 12) / 18 * Math.PI) * 13 + hsh(k, 60) * 3) : 0;   // a bite out of the left slope (rows 13–29)
    R(g, x - w + dx + cut, Y, w * 2 - cut, 1, k < 2 ? 'm' : 'v');
    if (!cut) R(g, x - w + dx - 1, Y, 2, 1, h(k, 61) < 0.25 ? 'F' : 'm');
    else { R(g, x - w + dx, Y, cut, 1, '1'); for (let xx = x - w + dx; xx < x - w + dx + cut; xx++) if ((xx - x) % 5 === 0) R(g, xx, Y, 1, 1, 'e'); if (k % 5 === 0) R(g, x - w + dx, Y, cut, 1, 'f'); R(g, x - w + dx + cut, Y, 1, 1, '3'); }
    R(g, x + w + dx - 1, Y, 2, 1, h(k, 62) < 0.2 ? 'F' : 'm');
    if (k > 3 && k % 4 === 0) for (let xx = x - w + dx + cut + 2; xx < x + w + dx - 2; xx += 6) R(g, xx, Y, 1, 1, 'u');
  }
    for (let k = 0; k < 8; k++) R(g, x - 40 + Math.floor(h(k, 63) * 20), PB - 1 - Math.floor(h(k, 64) * 3), 2, 2, ['v', 'u', 'm'][k % 3]);   // its bits on the canopy
  { const CX = x + lean(14), CY = PB - 14;
    disc(g, CX, CY, 10, 'm'); disc(g, CX, CY, 9, 'F'); disc(g, CX, CY, 8, 'D');
    for (let hh = 0; hh < 12; hh++) { const a = hh / 12 * Math.PI * 2; R(g, CX + Math.round(Math.sin(a) * 6.5), CY - Math.round(Math.cos(a) * 6.5), 1, 1, hh % 3 ? '9' : '1'); }
    line(g, CX - 6, CY - 4, CX - 1, CY + 1, '9'); line(g, CX - 1, CY + 1, CX + 2, CY + 7, '9'); line(g, CX - 1, CY + 1, CX + 5, CY - 2, '9');   // the cracked glass
    R(g, CX, CY - 6, 1, 6, '1'); R(g, CX, CY, 1, 6, '1'); disc(g, CX, CY, 1, 'q');   // a hand hangs straight down
    R(g, CX - 11, CY + 7, 3, 2, 'F'); }
  const AP = PB - 34;
  R(g, x + lean(48), AP - 14, 1, 14, '9'); disc(g, x + lean(48), AP - 1, 2, 'm');
  // a crow on the right shoulder of the gable
  { const X = x + 30 + lean(10), Y = PB - 12; R(g, X, Y - 4, 6, 4, '0'); R(g, X + 5, Y - 6, 3, 3, '0'); R(g, X + 8, Y - 5, 2, 1, 'n'); R(g, X - 3, Y - 3, 3, 2, '0'); R(g, X + 2, Y, 1, 2, '1'); R(g, X + 4, Y, 1, 2, '1'); R(g, X + 6, Y - 5, 1, 1, 'p'); }
  // bunting: what is left of it (the middle string snapped and hangs)
  for (let i = 0; i < cols.length - 1; i++) {
    const a = x + cols[i], b = x + cols[i + 1];
    for (let k = 1; k < 12; k++) { if (i === 1 && k > 4) break; const q = k / 12, bx = a + (b - a) * q, by = BM + 4 + Math.sin(q * Math.PI) * 9 + (i === 1 ? k * k * 0.6 : 0) + sag(Math.round(bx)) * 0.5;
      R(g, bx, by, 1, 1, '8'); if (k % 2 && h(k, i + 70) < 0.75) { const c2 = ['q', 'n', 'z', 'i'][(k >> 1) % 4]; R(g, bx - 1, by + 1, 3, 1, c2); R(g, bx, by + 2, 1, 2, c2); } }
  }
  // the STATION board: hanging from its left chain, the right one snapped; letters faded, the A knocked crooked
  { const by = BM + 10, tilt = c => Math.round(c * 0.16);
    R(g, x - 30, BM + 1, 1, 9, '9'); R(g, x + 29, BM + 1, 1, 4, '9'); R(g, x + 28, BM + 5, 1, 1, '8');
    for (let c = 0; c < 80; c++) { const Y = by + tilt(c); R(g, x - 40 + c, Y, 1, 16, '1'); R(g, x - 40 + c, Y + 1, 1, 14, c % 17 === 3 ? 'n' : 'm'); if (c > 1 && c < 78) R(g, x - 40 + c, Y + 3, 1, 10, h(c, 81) < 0.1 ? 'e' : 'r'); }
    for (let i = 0; i < 19; i++) { const bx = x - 38 + i * 4; R(g, bx, by + 1 + tilt(i * 4 + 2), 2, 1, hsh(i, 41) < 0.3 ? '9' : 'n'); R(g, bx, by + 14 + tilt(i * 4 + 2), 2, 1, hsh(i, 41) < 0.3 ? '9' : 'n'); }
    const word = 'STATION'; for (let i = 0; i < word.length; i++) { const lx = x - 28 + i * 8, ly = by + 4 + tilt(lx - x + 40) + (i === 2 ? 1 : 0); if (i === 2) { g.save(); g.translate(lx + 4, ly + 4); g.rotate(0.3); D.text(word[i], -4, -4, 'n', { sh: '1' }); g.restore(); } else D.text(word[i], lx, ly, i === 5 ? 'n' : 'm', { sh: '1' }); } }
  D.use(old);
  return { c, ox, oy };
}
function glowSpr(c) {
  if (GLOWC[c]) return GLOWC[c];
  const [cv, g] = canvas(64, 64), rgb = BB.RGB[c], gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 12; i++) { const u = i / 12, e = u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.7), a = e * e * (3 - 2 * e); gr.addColorStop(u, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GLOWC[c] = cv);
}
function rgba(c, a) { return 'rgba(' + BB.RGB[c] + ',' + a + ')'; }
function softBlit(g, c, x, y, w, h, a, op) {
  if (a <= 0.004 || w < 1 || h < 1) return;
  g.save(); g.globalCompositeOperation = op || 'source-over'; g.globalAlpha = Math.min(1, a); g.imageSmoothingEnabled = true;
  g.drawImage(glowSpr(c), x - w / 2, y - h / 2, w, h); g.restore();
}
function glow(g, x, y, r, c, a) { softBlit(g, c, x, y, r * 2, r * 2, a, 'screen'); }
function haze(g, x, y, w, h, c, a) { softBlit(g, c, x, y, w, h, a); }
// a shaft of light from the segment (x0..x1 at y0) to (x2..x3 at y1), fading out down its length, added with 'screen'
function shaft(g, x0, x1, y0, x2, x3, y1, c, a) {
  g.save(); g.globalCompositeOperation = 'screen';
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.55, rgba(c, a * 0.5)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; for (const [k, f] of [[0, 1], [3, 0.5]]) { g.globalAlpha = f; g.beginPath(); g.moveTo(x0 - k, y0); g.lineTo(x1 + k, y0); g.lineTo(x3 + k * 2, y1); g.lineTo(x2 - k * 2, y1); g.closePath(); g.fill(); }
  g.restore();
}
// a short horizontal glint of light on water: bright in the middle, fading to nothing at both ends (and a faint line
// above and below), added with 'screen'
function streakSpr(c) {
  const key = 'st' + c; if (GLOWC[key]) return GLOWC[key];
  const [cv, g] = canvas(64, 3), rgb = BB.RGB[c];
  for (const [y, m] of [[0, 0.22], [1, 1], [2, 0.22]]) { const gr = g.createLinearGradient(0, 0, 64, 0);
    for (let i = 0; i <= 8; i++) { const u = i / 8, e = 1 - Math.abs(u - 0.5) * 2, a = e * e * (3 - 2 * e) * m; gr.addColorStop(u, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, y, 64, 1); }
  return (GLOWC[key] = cv);
}
function streak(g, x, y, w, c, a) {
  if (a <= 0.004 || w < 1) return;
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(1, a); g.imageSmoothingEnabled = true;
  g.drawImage(streakSpr(c), Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 3); g.restore();
}
// a crisp polygon (scanline, no anti-aliasing), and one with a 1px outline
function poly(g, pts, c) {
  fill(g, c); let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.round(y0); y < Math.round(y1); y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) { const l = Math.round(xs[k]), r = Math.round(xs[k + 1]); if (r > l) g.fillRect(l, y, r - l, 1); }
  }
}
function opoly(g, pts, c, o) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) poly(g, pts.map(p => [p[0] + dx, p[1] + dy]), o || '1'); poly(g, pts, c); }
// a crescent: the disc (x, y, r) less the disc shifted by (ox, oy)
function crescent(g, x, y, r, ox, oy, c) { fill(g, c); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r && (dx - ox) ** 2 + (dy - oy) ** 2 > r * r) g.fillRect(x + dx, y + dy, 1, 1); }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// a seeded hash for baked detail
// Stella blinks: about every two seconds, unevenly, and now and then twice in a row; each one lasts 8 frames
const blinkAt = (f) => { const k = ((f | 0) % 420 + 420) % 420; return (k >= 70 && k < 78) || (k >= 200 && k < 208) || (k >= 214 && k < 222) || (k >= 330 && k < 338); };
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function skyBands(g, h, cols) {
  const n = cols.length, bh = h / n;
  for (let i = 0; i < n; i++) { R(g, 0, Math.floor(i * bh), 320, Math.ceil(bh) + 1, cols[i]); if (i + 1 < n) dither(g, 0, Math.floor((i + 1) * bh) - 3, 320, 3, cols[i + 1], i); }
}
function stars(g, h, n, seed) { for (let i = 0; i < n; i++) { const x = Math.floor(hsh(i, seed) * 320), y = Math.floor(hsh(seed, i) * h); g.fillStyle = PAL[i % 5 ? '3' : i % 2 ? '5' : '6']; g.fillRect(x, y, 1, 1); } }
// a moon with a soft translucent halo (a wide faint glow and a brighter close one, added to the sky)
function moon(g, x, y, r) {
  glow(g, x, y, r + 34, '4', 0.55); glow(g, x, y, r + 14, '5', 0.5); glow(g, x, y, r + 5, '6', 0.45);
  disc(g, x, y, r, 'E'); disc(g, x - 1, y - 1, r - 1, 'D');
  for (const [cx, cy, cr] of [[-5, -4, 4], [5, 3, 3], [2, -7, 2], [-4, 6, 2]]) { disc(g, x + cx, y + cy, cr, 'E'); }
}
// a carousel horse, prancing to the right: o outline, b body, s its shade, m mane and tail, d saddle, g its gold
const HORSE = [
  '...................oo....',
  '..................ommo...',
  '.................ommbbo...',
  '................ommbbbbo..',
  '...............ommbbobbbo.',
  '..............ommbbbbbbbbo',
  '..............ommbbbsoooo.',
  '.oo..........ommbbbbo.....',
  'ommo........ommbbbbo......',
  'ommooooooooobbbbbbbo......',
  '.ommbbbbbbbbbbbbbbbo......',
  '..ombbddddddbbbbbbo.......',
  '..obbbdggggdbbbbbbo.......',
  '..obbbbddddbbbbbbbo.......',
  '...ossssssssssssso........',
  '...obo..obo..obbobo.......',
  '..obo...obo..obo.obbo.....',
  '.obo....obo.obo...ooo.....',
  '.oo.....oo..oo............',
];
function horseCanvas(body, shade, mane, dim) {
  const w = HORSE[0].length, [c, g] = canvas(w, HORSE.length), M = dim ? { o: '1', b: '2', s: '1', m: '1', d: '1', g: '2' } : { o: '1', b: body, s: shade, m: mane, d: 'q', g: 'm' };
  HORSE.forEach((row, y) => { for (let x = 0; x < w; x++) { const k = row[x]; if (k !== '.') R(g, x, y, 1, 1, M[k]); } });
  return c;
}
// a swan boat, swimming to the right: o outline, w white, s its shade, r the red seat, k the eye, n the beak
const SWAN = [
  '.......................ooo.....',
  '......................owwwo....',
  '......................owwkwoo..',
  '.......................owwwnno.',
  '........................owoooo.',
  '........................owo....',
  '.......................owwo....',
  '..oo..................owwo.....',
  '.owwo................owwo......',
  '.owwwo..............owwwo......',
  '..owwwoooooooooooooowwwo.......',
  '..owwwwrrrrrrrrrrrrwwwwo.......',
  '...owwwwwwwwwwwwwwwwwwo........',
  '...owwsswwwwwssswwwwwwo........',
  '....owwwsswwwwwwsswwwo.........',
  '.....osssssssssssssso..........',
  '......oooooooooooooo...........',
];
// a gear, baked at one angle: teeth round the rim, spokes, a hub; lit from the upper left. P = [outline, body, light, shade]
function gearCanvas(r, teeth, spokes, ang, P) {
  // a cog drawn smooth (AA, こあ 2026-12-16「部分的にAA」): trapezoid teeth, the body shaded from the lit upper left (P[2]) to
  // the shadowed lower right (P[3]), windows cut between the spokes, a dark edge (P[0]) all round, a boss at the hub
  const S2 = Math.ceil(r * 2 + 10), [c, g] = canvas(S2, S2), o = S2 / 2, th = Math.PI * 2 / teeth, TAU = Math.PI * 2, tip = r + 3;
  g.imageSmoothingEnabled = true; g.lineJoin = 'round';
  const outline = () => { g.beginPath(); for (let i = 0; i < teeth; i++) { const a0 = ang + i * th; for (const [f, rr] of [[0, r], [0.18, tip], [0.48, tip], [0.66, r]]) { const a = a0 + f * th; g.lineTo(o + Math.cos(a) * rr, o + Math.sin(a) * rr); } } g.closePath(); };
  let gr = g.createLinearGradient(o - r, o - r, o + r, o + r); gr.addColorStop(0, PAL[P[2]]); gr.addColorStop(0.45, PAL[P[1]]); gr.addColorStop(1, PAL[P[3]]);
  outline(); g.fillStyle = gr; g.fill(); g.strokeStyle = PAL[P[0]]; g.lineWidth = 1.2; g.stroke();
  // the windows between the spokes
  const rim = r - Math.max(3, r * 0.14), hub = Math.max(3, r * 0.24), sw = Math.max(1.3, r * 0.075);
  const win = (k) => { const a0 = ang + k / spokes * TAU, a1 = ang + (k + 1) / spokes * TAU; g.beginPath(); g.arc(o, o, rim, a0 + sw / rim, a1 - sw / rim); g.arc(o, o, hub + 1.5, a1 - sw / (hub + 1.5), a0 + sw / (hub + 1.5), true); g.closePath(); };
  if (r >= 8) for (let k = 0; k < spokes; k++) { win(k); g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(); g.restore(); win(k); g.strokeStyle = PAL[P[0]]; g.lineWidth = 1; g.stroke(); }
  // a lit line round the rim's upper left, the hub's boss
  g.strokeStyle = rgba(P[2], 0.7); g.lineWidth = 0.8; g.beginPath(); g.arc(o, o, rim + 1, Math.PI * 1.05, Math.PI * 1.65); g.stroke();
  gr = g.createRadialGradient(o - hub * 0.4, o - hub * 0.4, 0.5, o, o, hub); gr.addColorStop(0, PAL[P[2]]); gr.addColorStop(1, PAL[P[3]]);
  g.fillStyle = PAL[P[0]]; g.beginPath(); g.arc(o, o, hub + 0.8, 0, TAU); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(o, o, hub, 0, TAU); g.fill();
  g.fillStyle = PAL[P[0]]; g.beginPath(); g.arc(o, o, Math.max(1, hub * 0.35), 0, TAU); g.fill();
  return c;
}
const THEMES = {
  midway: { sky: ['0', '1', 'I', 'H'], ground: ['k', 'j'], post: ['2', '3'], rail: ['8', '7', '9'], tie: 'e', far: '2', mid: '1' },
  mirror: { sky: ['0', '1', '2', 'H'], ground: ['3', '2'], post: ['4', '5'], rail: ['8', '7', '9'], tie: 'u', far: 'H', mid: '1' },
  circus: { sky: ['r', 'q', 'r', 'f'], ground: ['f', 'e'], post: ['e', 'd'], rail: ['m', 'l', 'n'], tie: 'f', far: 'r', mid: 'f' },
  tunnel: { sky: ['0', '0', '1', '1'], ground: ['1', '0'], post: ['1', '2'], rail: ['8', '7', '9'], tie: '1', far: '1', mid: '0' },
  carousel: { sky: ['0', '1', '1', 'A'], ground: ['k', '1'], post: ['1', 'f'], rail: ['m', 'l', 'n'], tie: 'f', far: 'k', mid: '1' },
  lake: { sky: ['0', '1', '1', '2'], ground: ['A', 'z'], post: ['1', 'f'], rail: ['8', '7', '9'], tie: 'f', far: '1', mid: '0' },
  storm: { sky: ['0', '1', '1', '2'], ground: ['1', '0'], post: ['2', '1'], rail: ['8', '7', '9'], tie: '1', far: '2', mid: '1' },
  pier: { sky: ['0', '1', 'A', 'z'], ground: ['A', '1'], post: ['f', '1'], rail: ['8', '7', '9'], tie: 'f', far: '1', mid: 'f' },
  stars: { sky: ['0', '0', '1', 'I'], ground: ['3', '2'], post: ['3', '2'], rail: ['8', '7', '9'], tie: '2', far: '3', mid: '4' },
  ferris: { sky: ['0', '1', 'H', 'v'], ground: ['1', '0'], post: ['2', '1'], rail: ['8', '7', '9'], tie: '1', far: '1', mid: 'H' },
  belfry: { sky: ['0', '1', 'I', 'H'], ground: ['1', '0'], post: ['2', '1'], rail: ['m', 'l', 'n'], tie: '1', far: '1', mid: '2' },
  clock: { sky: ['0', 'f', 'f', 'e'], ground: ['f', '0'], post: ['f', 'e'], rail: ['m', 'l', 'n'], tie: '1', far: 'e', mid: '1' },
  grave: { sky: ['0', '1', 'k', 'j'], ground: ['k', 'j'], post: ['1', '2'], rail: ['8', '7', '9'], tie: 'f', far: 'k', mid: '1' },
  halls: { sky: ['0', '1', 'r', 'f'], ground: ['f', 'e'], post: ['f', 'e'], rail: ['8', '7', '9'], tie: '1', far: 'f', mid: '1' },
  attic: { sky: ['0', '1', 'f', 'f'], ground: ['f', '1'], post: ['f', 'e'], rail: ['8', '7', '9'], tie: '1', far: 'f', mid: '1' },
  manor: { sky: ['0', '1', 'I', 'v'], ground: ['j', 'k'], post: ['2', '1'], rail: ['8', '7', '9'], tie: 'e', far: '1', mid: '0' },
};
// baked layers: sky (fixed), and three parallax strips 640 wide that repeat
// THE BELFRY (stage 8), drawn again with detail (こあ 2026-12-15「時計塔：ディティールが不足しすぎているのでしっかり書き込みを」)
// ashlar: courses of dressed stone blocks, each with a lit top-left edge, a shaded bottom-right, mortar, a few chipped,
// stained or mossy; tone: [base, light, dark, mortar]
function ashlar(g, x0, y0, w, h, seed, tone) {
  const [b, l, d, m] = tone || ['3', '4', '2', '1'];
  for (let row = 0, y = y0; y < y0 + h; row++, y += 8) {
    const off = (row & 1) ? -7 : 0;
    for (let x = x0 + off; x < x0 + w; x += 14) {
      const bw = 14, bh = 8, r = hsh(Math.floor(x / 14) + row * 31, seed);
      R(g, x, y, bw, bh, m); R(g, x, y, bw - 1, bh - 1, r < 0.18 ? d : b);
      R(g, x, y, bw - 1, 1, l); R(g, x, y, 1, bh - 1, l); R(g, x + 1, y + bh - 2, bw - 2, 1, d); R(g, x + bw - 2, y + 1, 1, bh - 2, d);
      if (r > 0.82) { R(g, x + 3 + Math.floor(r * 7), y + 2, 2, 1, d); R(g, x + 4 + Math.floor(r * 7), y + 3, 1, 1, m); }   // a chip
      if (r > 0.6 && r < 0.66) dither(g, x + 1, y + 1, bw - 3, bh - 3, d, row);   // a stain
      if (r > 0.4 && r < 0.44) { R(g, x + 2, y + bh - 2, 4, 1, 'j'); R(g, x + 3, y + bh - 3, 2, 1, 'i'); }   // moss in the joint
    }
  }
}
function belfryFar(fg) {
  // hills beyond the town, the river with the moon on it, then the roofs: gables with tiles, chimneys with smoke, lit
  // windows, a church with a spire and a clock, a few dark trees
  for (let x = 0; x < 640; x++) { const h = 22 + Math.round(Math.sin(x / 70) * 6 + Math.sin(x / 23 + 1) * 3); R(fg, x, 176 - h, 1, h + 64, 'I'); if (x % 3 === 0) R(fg, x, 176 - h, 1, 1, '2'); }
  R(fg, 0, 206, 640, 6, 'A'); for (let i = 0; i < 60; i++) { const x = Math.floor(hsh(i, 17) * 640), y = 207 + (i % 4); R(fg, x, y, 3 + (i % 5) * 2, 1, i % 3 ? 'z' : 'x'); }
  for (let x = 0; x < 640;) {
    const w = 14 + Math.floor(hsh(x, 3) * 16), h = 12 + Math.floor(hsh(3, x) * 16), top = 200 - h, roof = 5 + Math.floor(w * 0.35), fl = hsh(x, 9);
    R(fg, x, top, w, 240 - top, '1'); R(fg, x, top, 1, 240 - top, '2');
    if (fl < 0.6) { for (let k = 0; k < roof; k++) { const ww = Math.round(w * (k + 1) / roof / 2); R(fg, x + Math.floor(w / 2) - ww, top - roof + k, ww * 2, 1, '1'); if (k % 2 === 1) R(fg, x + Math.floor(w / 2) - ww + 1, top - roof + k, ww * 2 - 2, 1, 'I'); } R(fg, x + Math.floor(w / 2) - 1, top - roof, 1, roof, '2'); }
    else { R(fg, x - 1, top - 2, w + 2, 2, '1'); for (let k = 2; k < w - 2; k += 3) R(fg, x + k, top - 1, 1, 1, '2'); }
    if (hsh(x, 13) < 0.5) { const cxh = x + 3 + Math.floor(hsh(x, 14) * (w - 6)); R(fg, cxh, top - roof - 4, 3, roof + 4, '1'); R(fg, cxh - 1, top - roof - 5, 5, 1, '1'); for (let k = 0; k < 4; k++) dither(fg, cxh - 1 + k * 2 + Math.round(Math.sin(k) * 1), top - roof - 9 - k * 4, 4, 3, '3', k); }
    for (let wy = top + 4; wy < 198; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) { const v = hsh(wx * 3 + wy, 41); if (v < 0.34) { R(fg, wx, wy, 2, 3, v < 0.12 ? 'n' : 'm'); R(fg, wx, wy, 2, 1, 'l'); } else if (v < 0.5) R(fg, wx, wy, 2, 3, '2'); }
    x += w + (hsh(x, 5) < 0.2 ? 4 : 0);
  }
  for (const sx of [150, 470]) { R(fg, sx - 14, 150, 28, 90, '1'); R(fg, sx - 14, 150, 1, 90, '2'); for (let k = 0; k < 44; k++) R(fg, sx - Math.round(k * 0.23), 106 + k, Math.round(k * 0.46) + 1, 1, '1'); R(fg, sx, 96, 1, 10, '2'); R(fg, sx - 3, 99, 7, 1, '2');
    R(fg, sx - 6, 140, 12, 10, '1'); disc(fg, sx, 132, 6, '1'); disc(fg, sx, 132, 5, 'E'); R(fg, sx, 128, 1, 4, '1'); R(fg, sx, 132, 3, 1, '1'); for (let k = 0; k < 3; k++) { R(fg, sx - 8 + k * 6, 162, 3, 8, 'n'); R(fg, sx - 8 + k * 6, 162, 3, 2, 'l'); } }
  for (let i = 0; i < 12; i++) { const tx = Math.floor(hsh(i, 77) * 640), ty = 196 + (i % 3) * 3; for (let k = 0; k < 4; k++) disc(fg, tx + (k % 2) * 4 - 2, ty - 4 - k * 3, 4 - (k >> 1), 'k'); R(fg, tx, ty, 1, 6, 'k'); }
  for (let i = 0; i < 26; i++) { const lx = Math.floor(hsh(i, 91) * 640), ly = 200 + (i % 5) * 2; R(fg, lx, ly, 1, 1, 'l'); dither(fg, lx - 1, ly - 1, 3, 3, 'n', i); }
}
function belfryMid(mg) {
  // the belfry's top: under the roof timbers, a cornice, then a stone arcade of four round arches on piers; the arches
  // have voussoirs and a carved keystone, a stone balustrade fills their feet, and the floor is boards with a trapdoor
  const P = 160, AW = 138, AR = 69, SPR = 106;   // pier spacing, arch span, radius, the springing line
  // the roof inside: rafters and a purlin, the boarding between them
  R(mg, 0, 0, 640, 40, 'I'); for (let x = 0; x < 640; x += 3) R(mg, x, 0, 1, 40, (x % 9) ? 'I' : '1');
  for (let x = -40; x < 680; x += 40) { line(mg, x, 0, x + 40, 38, '1', 4); line(mg, x + 1, 0, x + 41, 38, 'f', 2); line(mg, x + 1, 1, x + 41, 39, 'e'); }
  R(mg, 0, 14, 640, 6, '1'); R(mg, 0, 15, 640, 4, 'f'); R(mg, 0, 15, 640, 1, 'e');
  // the great beam of the bell frame, with iron straps and bolts
  R(mg, 0, 30, 640, 11, '1'); R(mg, 0, 31, 640, 9, 'e'); R(mg, 0, 31, 640, 1, 'd'); R(mg, 0, 38, 640, 2, 'f');
  for (let x = 0; x < 640; x += 3) if (hsh(x, 51) < 0.5) R(mg, x, 33 + (x % 4), 2 + (x % 3), 1, 'f');
  for (let x = 6; x < 640; x += 32) { R(mg, x, 30, 5, 11, '9'); R(mg, x, 30, 5, 1, '8'); R(mg, x + 1, 32, 1, 1, '1'); R(mg, x + 3, 37, 1, 1, '1'); }
  // the wall: ashlar everywhere, then the openings cut out
  ashlar(mg, 0, 41, 640, 160, 7);
  mg.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < 640; x += P) { const ax = x + 24 + AW / 2; disc(mg, ax, SPR, AR, '0'); R(mg, x + 24, SPR, AW, 90, '0'); if (x === 480) { disc(mg, ax - 640, SPR, AR, '0'); } }
  mg.globalCompositeOperation = 'source-over';
  // the cornice under the beam: a moulding and dentils
  R(mg, 0, 41, 640, 5, '1'); R(mg, 0, 41, 640, 1, '5'); R(mg, 0, 42, 640, 2, '4'); for (let x = 0; x < 640; x += 5) { R(mg, x, 46, 3, 3, '4'); R(mg, x, 48, 3, 1, '2'); R(mg, x + 3, 46, 2, 3, '1'); }
  for (let x = 0; x < 640; x += P) {
    const ax = x + 24 + AW / 2;
    // the voussoirs round the arch: alternate light and dark stones, a keystone with a carved face of the moon
    for (let k = 0; k < 15; k++) { const t0 = k / 15 * Math.PI, t1 = (k + 1) / 15 * Math.PI, c = k === 7 ? '5' : (k & 1) ? '4' : '3';
      fill(mg, c); for (let t = t0; t < t1; t += 0.004) for (let r = AR; r < AR + 10; r++) mg.fillRect(Math.round(ax - Math.cos(t) * r), Math.round(SPR - Math.sin(t) * r), 1, 1);
      fill(mg, '1'); for (let r = AR; r < AR + 10; r++) mg.fillRect(Math.round(ax - Math.cos(t0) * r), Math.round(SPR - Math.sin(t0) * r), 1, 1); }
    fill(mg, '1'); for (let t = 0; t <= Math.PI; t += 0.004) { mg.fillRect(Math.round(ax - Math.cos(t) * (AR + 10)), Math.round(SPR - Math.sin(t) * (AR + 10)), 1, 1); mg.fillRect(Math.round(ax - Math.cos(t) * (AR - 1)), Math.round(SPR - Math.sin(t) * (AR - 1)), 1, 1); }
    fill(mg, '2'); for (let t = 0.05; t <= Math.PI - 0.05; t += 0.004) mg.fillRect(Math.round(ax - Math.cos(t) * AR), Math.round(SPR - Math.sin(t) * AR), 1, 1);
    { const ky = SPR - AR - 6; R(mg, ax - 6, ky - 6, 13, 14, '1'); R(mg, ax - 5, ky - 5, 11, 12, '5'); R(mg, ax - 5, ky - 5, 11, 1, '6'); crescent(mg, ax, ky + 1, 4, 2, -1, '8'); R(mg, ax - 2, ky, 1, 1, '1'); }
    // the pier: capital (abacus, echinus), shaft of ashlar, base mouldings
    const px = x; R(mg, px - 3, SPR - 8, 30, 3, '1'); R(mg, px - 2, SPR - 8, 28, 2, '5'); R(mg, px - 2, SPR - 8, 28, 1, '6');
    R(mg, px - 1, SPR - 5, 26, 3, '1'); R(mg, px, SPR - 5, 24, 2, '4'); for (let k = 0; k < 24; k += 3) R(mg, px + k, SPR - 3, 2, 1, '2');
    R(mg, px + 23, SPR - 2, 1, 98, '1'); R(mg, px, SPR - 2, 1, 98, '1');
    R(mg, px - 2, 186, 28, 4, '1'); R(mg, px - 1, 186, 26, 3, '4'); R(mg, px - 1, 186, 26, 1, '5'); R(mg, px - 3, 190, 30, 6, '1'); R(mg, px - 2, 190, 28, 5, '3'); R(mg, px - 2, 190, 28, 1, '4');
    // ivy creeping up one pier in three
    if (x % 480 === 160) for (let k = 0; k < 70; k++) { const iy = 190 - k * 1.3, ix = px + 4 + Math.round(Math.sin(k / 6) * 6 + k * 0.1); R(mg, ix, Math.round(iy), 1, 2, 'k'); if (k % 3 === 0) { const s0 = (k % 6) ? 1 : -1; R(mg, ix + s0 * 2, Math.round(iy) - 1, 3, 2, k % 9 ? 'i' : 'h'); R(mg, ix + s0 * 2, Math.round(iy) - 1, 1, 1, 'g'); } }
    // the balustrade across the arch's foot: a coping, turned balusters, a plinth
    const bx0 = x + 24, bx1 = x + 24 + AW;
    R(mg, bx0, 164, AW, 5, '1'); R(mg, bx0, 164, AW, 1, '6'); R(mg, bx0, 165, AW, 2, '5'); R(mg, bx0, 167, AW, 1, '3');
    for (let bx = bx0 + 4; bx < bx1 - 3; bx += 8) { R(mg, bx, 169, 5, 21, '1'); R(mg, bx + 1, 169, 3, 2, '4'); R(mg, bx + 2, 171, 1, 3, '3'); disc(mg, bx + 2, 178, 2, '4'); R(mg, bx + 1, 178, 1, 2, '5'); R(mg, bx + 2, 182, 1, 5, '3'); R(mg, bx + 1, 187, 3, 3, '4'); }
    R(mg, bx0, 190, AW, 6, '1'); R(mg, bx0, 190, AW, 1, '4'); R(mg, bx0, 191, AW, 4, '3');
    // cobwebs in the arch's upper corners, a sleeping pigeon or two on the capital
    for (const s0 of [-1, 1]) { const cx0 = s0 < 0 ? bx0 + 1 : bx1 - 2, cy0 = SPR - 4; for (let k = 0; k < 4; k++) line(mg, cx0, cy0 - 24 + k * 2, cx0 + s0 * (6 + k * 5), cy0 - 24 + k * 7, '5'); for (let r = 6; r <= 18; r += 6) for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; mg.fillStyle = PAL['4']; mg.fillRect(Math.round(cx0 + s0 * Math.sin(a) * r), Math.round(cy0 - 24 + Math.cos(a) * r * 0.6 + r * 0.4), 1, 1); } }
    if (x % 320 === 0) for (const [dx, c] of [[4, '8'], [13, '9']]) { const qx = px + dx, qy = SPR - 14; disc(mg, qx, qy, 3, '1'); disc(mg, qx, qy, 2, c); R(mg, qx + 2, qy - 3, 3, 3, '1'); R(mg, qx + 2, qy - 3, 2, 2, c); R(mg, qx + 4, qy - 2, 1, 1, 'n'); R(mg, qx - 3, qy, 2, 1, '1'); R(mg, qx, qy + 1, 2, 1, 's'); }
  }
  // the floor: boards with nail heads, a trapdoor with an iron ring, a ladder's top showing through it
  R(mg, 0, 196, 640, 44, '1'); for (let y = 197; y < 240; y += 5) { R(mg, 0, y, 640, 4, y % 10 ? 'f' : 'e'); R(mg, 0, y, 640, 1, 'e'); for (let x = (y * 7) % 23; x < 640; x += 23 + (y % 3)) { R(mg, x, y, 1, 4, '1'); R(mg, x + 2, y + 1, 1, 1, '9'); } }
  { const tx = 300; R(mg, tx, 201, 40, 24, '1'); R(mg, tx + 1, 202, 38, 22, 'e'); for (let k = 0; k < 38; k += 6) R(mg, tx + 1 + k, 202, 1, 22, 'f'); R(mg, tx + 4, 206, 32, 2, '9'); R(mg, tx + 4, 218, 32, 2, '9'); disc(mg, tx + 20, 213, 3, '9'); disc(mg, tx + 20, 213, 2, 'e'); }
}
// CLOCKWORK HALL (stage 7), drawn again with detail (こあ 2026-12-15「時計塔：ディティールが不足しすぎている」)
function clockSky(sg) {
  // the hall's back wall: riveted copper plates above, carved wood panelling below, a cornice between; the great clock
  // window (the tower clock's face seen from inside, the moon behind it) with stained-glass segments and numeral plates
  R(sg, 0, 0, 320, 240, '1');
  for (let y = 0; y < 150; y += 25) for (let x = ((y / 25) & 1) * 20; x < 320; x += 40) { R(sg, x, y, 39, 24, '0'); R(sg, x + 1, y + 1, 37, 22, 'I'); R(sg, x + 1, y + 1, 37, 1, 'H'); R(sg, x + 1, y + 1, 1, 22, 'H'); R(sg, x + 1, y + 22, 37, 1, '1'); dither(sg, x + 2, y + 12, 36, 10, '1', (x + y) >> 2); for (const [rx, ry] of [[3, 3], [35, 3], [3, 20], [35, 20], [19, 3], [19, 20]]) { R(sg, x + rx, y + ry, 2, 2, '9'); R(sg, x + rx, y + ry, 1, 1, '8'); } }
  dither(sg, 0, 0, 320, 30, '0', 0); R(sg, 0, 0, 320, 12, '0');
  R(sg, 0, 150, 320, 8, '0'); R(sg, 0, 151, 320, 2, 'F'); R(sg, 0, 151, 320, 1, 'E'); for (let x = 0; x < 320; x += 6) { R(sg, x, 154, 4, 3, 'e'); R(sg, x, 156, 4, 1, '1'); }
  for (let x = 0; x < 320; x += 40) { R(sg, x, 158, 40, 82, '1'); R(sg, x + 2, 160, 36, 80, 'e'); R(sg, x + 6, 166, 28, 40, '1'); R(sg, x + 7, 167, 26, 38, 'f'); R(sg, x + 7, 167, 26, 1, 'd'); R(sg, x + 7, 167, 1, 38, 'd'); R(sg, x + 9, 169, 22, 34, 'e'); dither(sg, x + 9, 169, 22, 34, 'f', 1); R(sg, x + 2, 160, 1, 80, 'd'); }
  // the great clock window, drawn smooth (AA): seen from inside the tower, the moon behind the glass, a brass bezel, two
  // rings of stained glass round a clear night centre, the leading, the numeral plates and the hands' shadows (mirrored)
  const cx0 = 160, cy0 = 72, rr = 50, TAU = Math.PI * 2;
  sg.save(); sg.imageSmoothingEnabled = true;
  sg.fillStyle = PAL['0']; sg.beginPath(); sg.arc(cx0, cy0, rr + 8, 0, TAU); sg.fill();
  let gr = sg.createLinearGradient(cx0 - rr, cy0 - rr, cx0 + rr, cy0 + rr); gr.addColorStop(0, PAL.l); gr.addColorStop(0.3, PAL.m); gr.addColorStop(0.65, PAL.n); gr.addColorStop(1, PAL.e);
  sg.strokeStyle = gr; sg.lineWidth = 5; sg.beginPath(); sg.arc(cx0, cy0, rr + 4, 0, TAU); sg.stroke();
  sg.strokeStyle = PAL.e; sg.lineWidth = 1; sg.beginPath(); sg.arc(cx0, cy0, rr + 1.5, 0, TAU); sg.stroke(); sg.strokeStyle = rgba('l', 0.6); sg.beginPath(); sg.arc(cx0, cy0, rr + 6.4, Math.PI * 1.05, Math.PI * 1.6); sg.stroke();
  for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; sg.fillStyle = k % 4 ? PAL.e : PAL.l; sg.beginPath(); sg.arc(cx0 + Math.cos(a) * (rr + 4), cy0 + Math.sin(a) * (rr + 4), k % 4 ? 0.7 : 1, 0, TAU); sg.fill(); }
  sg.save(); sg.beginPath(); sg.arc(cx0, cy0, rr, 0, TAU); sg.clip();
  // the night through the glass, lightest round the moon
  gr = sg.createRadialGradient(cx0 + 14, cy0 - 12, 4, cx0 + 6, cy0 - 4, rr + 10); gr.addColorStop(0, PAL['5']); gr.addColorStop(0.25, PAL['4']); gr.addColorStop(0.55, PAL['3']); gr.addColorStop(1, PAL.I);
  sg.fillStyle = gr; sg.fillRect(cx0 - rr, cy0 - rr, rr * 2, rr * 2);
  gr = sg.createRadialGradient(cx0 + 14, cy0 - 12, 8, cx0 + 14, cy0 - 12, 26); gr.addColorStop(0, rgba('6', 0.6)); gr.addColorStop(1, rgba('6', 0)); sg.fillStyle = gr; sg.fillRect(cx0 - rr, cy0 - rr, rr * 2, rr * 2);
  gr = sg.createRadialGradient(cx0 + 12, cy0 - 14, 1, cx0 + 14, cy0 - 12, 10); gr.addColorStop(0, PAL['7']); gr.addColorStop(0.6, PAL.D); gr.addColorStop(1, PAL.E); sg.fillStyle = gr; sg.beginPath(); sg.arc(cx0 + 14, cy0 - 12, 10, 0, TAU); sg.fill();
  sg.fillStyle = rgba('E', 0.8); for (const [mx, my, mr] of [[10, -16, 2], [18, -8, 2.4], [15, -14, 1.2]]) { sg.beginPath(); sg.arc(cx0 + mx, cy0 + my, mr, 0, TAU); sg.fill(); }
  // stained glass: the outer ring in alternate violet and plum panes, the second ring amber and teal, translucent over the night
  for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = (i + 1) / 24 * TAU; sg.fillStyle = rgba(i % 2 ? 'H' : 'u', 0.72); sg.beginPath(); sg.arc(cx0, cy0, rr, a0, a1); sg.arc(cx0, cy0, rr - 11, a1, a0, true); sg.closePath(); sg.fill();
    sg.fillStyle = rgba(i % 4 === 0 ? 'm' : i % 2 ? 'z' : 'w', 0.42); sg.beginPath(); sg.arc(cx0, cy0, rr - 11, a0, a1); sg.arc(cx0, cy0, rr - 20, a1, a0, true); sg.closePath(); sg.fill(); }
  gr = sg.createLinearGradient(cx0 - rr, cy0 - rr, cx0 + rr * 0.3, cy0 + rr * 0.3); gr.addColorStop(0, rgba('7', 0.18)); gr.addColorStop(0.5, rgba('7', 0.04)); gr.addColorStop(1, rgba('7', 0)); sg.fillStyle = gr; sg.fillRect(cx0 - rr, cy0 - rr, rr * 2, rr * 2);   // the old glass's sheen
  sg.restore();
  // the leading: rings and twelve spokes, smooth, dark
  sg.strokeStyle = PAL['1']; sg.lineCap = 'round';
  for (const [r0, w] of [[rr - 11, 1.6], [rr - 20, 1.2], [18, 1.6], [rr - 0.5, 1.4]]) { sg.lineWidth = w; sg.beginPath(); sg.arc(cx0, cy0, r0, 0, TAU); sg.stroke(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r0 = i % 2 ? rr - 20 : 18; sg.lineWidth = i % 2 ? 0.9 : 1.6; sg.beginPath(); sg.moveTo(cx0 + Math.cos(a) * r0, cy0 + Math.sin(a) * r0); sg.lineTo(cx0 + Math.cos(a) * (rr - 1), cy0 + Math.sin(a) * (rr - 1)); sg.stroke(); }
  // the numeral plates (back to front), small brass plates in the outer ring
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2, px = cx0 + Math.cos(a) * (rr - 5.5), py = cy0 + Math.sin(a) * (rr - 5.5);
    sg.save(); sg.translate(px, py); sg.rotate(a + Math.PI / 2); sg.fillStyle = PAL['1']; sg.fillRect(-4, -3.5, 8, 7); sg.fillStyle = PAL.F; sg.fillRect(-3.3, -2.8, 6.6, 5.6); sg.fillStyle = PAL['1'];
    const n = i === 0 ? 12 : i; const bars = n <= 3 ? n : n === 4 ? 2 : n < 9 ? 1 + (n - 5) : n === 9 ? 2 : n === 12 ? 3 : 1 + (n - 10); for (let k = 0; k < bars; k++) sg.fillRect(-2.5 + k * 1.6, -2, 0.8, 4); sg.restore(); }
  // the hands, seen from behind as silhouettes on the glass (the hour at eleven, the minute near twelve: midnight close)
  const hand = (a, len, w) => { const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; sg.beginPath(); sg.moveTo(cx0 - ca * 8 + px * w * 0.6, cy0 - sa * 8 + py * w * 0.6); sg.lineTo(cx0 + ca * len * 0.7 + px * w, cy0 + sa * len * 0.7 + py * w); sg.lineTo(cx0 + ca * len, cy0 + sa * len); sg.lineTo(cx0 + ca * len * 0.7 - px * w, cy0 + sa * len * 0.7 - py * w); sg.lineTo(cx0 - ca * 8 - px * w * 0.6, cy0 - sa * 8 - py * w * 0.6); sg.closePath(); sg.fill(); };
  sg.fillStyle = rgba('0', 0.85); hand(-Math.PI / 2 - Math.PI / 6 * 1.05, 30, 2.6); hand(-Math.PI / 2 + 0.12, 42, 1.8);
  gr = sg.createRadialGradient(cx0 - 2, cy0 - 2, 1, cx0, cy0, 6); gr.addColorStop(0, PAL.l); gr.addColorStop(0.5, PAL.n); gr.addColorStop(1, PAL.e); sg.fillStyle = PAL['1']; sg.beginPath(); sg.arc(cx0, cy0, 6.5, 0, TAU); sg.fill(); sg.fillStyle = gr; sg.beginPath(); sg.arc(cx0, cy0, 5.5, 0, TAU); sg.fill();
  sg.restore();
  // chains with counterweights hanging down the wall either side
  for (const chx of [40, 278]) { for (let y = 0; y < 128; y += 3) { R(sg, chx, y, 2, 2, (y % 6) ? 'F' : 'e'); R(sg, chx, y, 1, 1, 'E'); } R(sg, chx - 5, 128, 12, 20, '1'); R(sg, chx - 4, 129, 10, 18, 'e'); R(sg, chx - 4, 129, 2, 18, 'F'); for (let y = 132; y < 146; y += 4) R(sg, chx - 4, y, 10, 1, '1'); }
}
// a clock face drawn smooth (anti-aliased: こあ 2026-12-16「7面はもうちょっと時計を綺麗に…部分的にAA」): a brass bezel lit from
// the upper left, an ivory enamel face shaded toward the rim, the chapter ring with hour batons and minute dots, slender
// spade hands, the centre boss, and a sheen of glass across it. hm: the time as [hour, minute] (the hands' angles).
function clockFace(g, x, y, r, hm, o) {
  o = o || {}; const [h, m] = hm || [10, 9], TAU = Math.PI * 2;
  g.save(); g.imageSmoothingEnabled = true;
  let gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, PAL.l); gr.addColorStop(0.35, PAL.m); gr.addColorStop(0.7, PAL.n); gr.addColorStop(1, PAL.e);
  g.fillStyle = PAL['0']; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.fill();
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  const fr = r * (o.bez || 0.8);
  gr = g.createRadialGradient(x - fr * 0.3, y - fr * 0.35, fr * 0.1, x, y, fr); gr.addColorStop(0, PAL.D); gr.addColorStop(0.75, PAL.D); gr.addColorStop(1, PAL.E);
  g.fillStyle = PAL.F; g.beginPath(); g.arc(x, y, fr + 0.7, 0, TAU); g.fill();
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, fr, 0, TAU); g.fill();
  if (r >= 9) { g.strokeStyle = rgba('1', 0.55); g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, fr * 0.84, 0, TAU); g.stroke(); }
  g.strokeStyle = PAL['1'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, big = i % 3 === 0; g.lineWidth = r >= 9 ? (big ? 1.4 : 0.9) : 0.8; const r0 = fr * (big ? 0.66 : 0.74), r1 = fr * 0.92; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); }
  if (r >= 14) { g.fillStyle = rgba('1', 0.6); for (let i = 0; i < 60; i++) if (i % 5) { const a = i / 60 * TAU; g.fillRect(x + Math.cos(a) * fr * 0.88 - 0.3, y + Math.sin(a) * fr * 0.88 - 0.3, 0.6, 0.6); } }
  const hand = (a, len, w, c) => { const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; g.fillStyle = c; g.beginPath(); g.moveTo(x - ca * len * 0.18 + px * w * 0.5, y - sa * len * 0.18 + py * w * 0.5); g.lineTo(x + ca * len * 0.72 + px * w, y + sa * len * 0.72 + py * w); g.lineTo(x + ca * len, y + sa * len); g.lineTo(x + ca * len * 0.72 - px * w, y + sa * len * 0.72 - py * w); g.lineTo(x - ca * len * 0.18 - px * w * 0.5, y - sa * len * 0.18 - py * w * 0.5); g.closePath(); g.fill(); };
  const am = m / 60 * TAU - Math.PI / 2, ah = (h % 12 + m / 60) / 12 * TAU - Math.PI / 2;
  hand(ah, fr * 0.55, Math.max(0.7, r * 0.07), PAL['1']); hand(am, fr * 0.82, Math.max(0.55, r * 0.05), PAL['1']);
  if (o.sec != null) { const as = o.sec / 60 * TAU - Math.PI / 2; g.strokeStyle = PAL.q; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - Math.cos(as) * fr * 0.2, y - Math.sin(as) * fr * 0.2); g.lineTo(x + Math.cos(as) * fr * 0.86, y + Math.sin(as) * fr * 0.86); g.stroke(); }
  g.fillStyle = PAL.n; g.beginPath(); g.arc(x, y, Math.max(1, r * 0.09), 0, TAU); g.fill();
  // the glass: a soft sheen across the upper left, translucent
  gr = g.createLinearGradient(x - fr, y - fr, x + fr * 0.2, y + fr * 0.2); gr.addColorStop(0, rgba('7', 0.32)); gr.addColorStop(0.5, rgba('7', 0.08)); gr.addColorStop(1, rgba('7', 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, fr, Math.PI * 0.85, Math.PI * 1.75); g.quadraticCurveTo(x - fr * 0.1, y - fr * 0.1, x + Math.cos(Math.PI * 0.85) * fr, y + Math.sin(Math.PI * 0.85) * fr); g.fill();
  g.restore();
}
// a wall clock of the gallery: k 0 a regulator (long case, pendulum window), 1 a sunburst clock, 2 a lantern clock
function wallClock(g, x, y, k) {
  if (k === 0) { R(g, x - 9, y - 22, 19, 58, '0'); R(g, x - 8, y - 21, 17, 56, 'e'); R(g, x - 8, y - 21, 1, 56, 'd'); poly(g, [[x - 10, y - 21], [x, y - 29], [x + 10, y - 21]], '0'); poly(g, [[x - 8, y - 22], [x, y - 27], [x + 8, y - 22]], 'e'); R(g, x - 1, y - 32, 3, 3, 'F');
    clockFace(g, x, y - 11, 7, [1, 50]);
    R(g, x - 5, y - 1, 11, 30, '0'); R(g, x - 4, y, 9, 28, '1'); dither(g, x - 4, y, 9, 28, 'f', 0); R(g, x - 4, y, 1, 28, '3'); R(g, x - 3, y + 30, 7, 3, 'e'); R(g, x - 1, y + 36, 3, 3, '0'); }
  else if (k === 1) { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r1 = i & 1 ? 13 : 17; line(g, x, y, x + Math.cos(a) * r1, y + Math.sin(a) * r1, i & 1 ? 'F' : 'n'); R(g, Math.round(x + Math.cos(a) * r1), Math.round(y + Math.sin(a) * r1), 1, 1, i & 1 ? 'n' : 'l'); }
    disc(g, x, y, 8, '0'); disc(g, x, y, 7, 'F'); disc(g, x, y, 6, 'D'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(g, Math.round(x + Math.cos(a) * 5), Math.round(y + Math.sin(a) * 5), 1, 1, i % 3 ? 'E' : '1'); } line(g, x, y, x - 3, y - 3, '1'); line(g, x, y, x + 4, y + 1, '1'); }
  else { R(g, x - 6, y - 8, 13, 16, '0'); R(g, x - 5, y - 7, 11, 14, 'F'); R(g, x - 5, y - 7, 11, 1, 'n'); R(g, x - 5, y - 7, 1, 14, 'n'); disc(g, x, y, 4, 'D'); R(g, x, y - 3, 1, 3, '1'); R(g, x, y, 3, 1, '1'); R(g, x - 7, y - 10, 15, 2, '0'); R(g, x - 6, y - 10, 13, 1, 'n'); poly(g, [[x - 5, y - 10], [x, y - 17], [x + 5, y - 10]], 'F'); disc(g, x, y - 18, 2, 'n'); R(g, x - 4, y + 8, 2, 4, 'F'); R(g, x + 3, y + 8, 2, 4, 'F'); R(g, x, y + 8, 1, 12, 'F'); disc(g, x, y + 21, 2, 'n'); }
}
function clockFar(fg) {
  // the gallery: cuckoo clocks (their doors drawn live), regulators, sunburst and lantern clocks on the wall; a wooden
  // balustrade (dark, not brass: nothing that looks like a rail), shelves with hourglasses
  for (let x = 0; x < 640; x += 128) { const cx0 = x + 40, y0 = 104; poly(fg, [[cx0 - 17, y0], [cx0, y0 - 15], [cx0 + 17, y0]], '0'); poly(fg, [[cx0 - 14, y0 - 1], [cx0, y0 - 12], [cx0 + 14, y0 - 1]], 'e');
    for (let k = 0; k < 4; k++) R(fg, cx0 - 12 + k * 3, y0 - 3 - k * 2, 24 - k * 6, 1, 'f');
    R(fg, cx0 - 12, y0, 24, 26, '0'); R(fg, cx0 - 11, y0, 22, 25, 'e'); R(fg, cx0 - 11, y0, 1, 25, 'd'); for (let k = 0; k < 5; k++) { disc(fg, cx0 - 9 + k * 4.5, y0 + 25, 2, '0'); disc(fg, cx0 - 9 + k * 4.5, y0 + 25, 1, 'd'); }
    clockFace(fg, cx0, y0 + 14, 7, [x / 128 * 2 + 1, (x / 4) % 60], { bez: 0.86 });
    for (const s0 of [-1, 1]) { R(fg, cx0 + s0 * 11, y0 + 4, 2, 2, 'i'); R(fg, cx0 + s0 * 12, y0 + 7, 2, 2, 'h'); }
    R(fg, cx0 - 4, y0 + 2, 8, 6, '0');
    for (const dx of [-4, 4]) { for (let yy = y0 + 27; yy < y0 + 40; yy += 2) R(fg, cx0 + dx, yy, 1, 1, 'F'); R(fg, cx0 + dx - 1, y0 + 40, 3, 6, 'F'); R(fg, cx0 + dx - 1, y0 + 40, 1, 6, 'n'); }
    const ox = x + 104; wallClock(fg, ox, 96, (x / 128) % 3); }
  for (let x = 0; x < 640; x += 128) { const sx = x + 76; R(fg, sx - 12, 136, 26, 3, '0'); R(fg, sx - 11, 136, 24, 1, 'd'); for (let k = 0; k < 2; k++) { const hx = sx - 6 + k * 13; R(fg, hx - 3, 125, 7, 2, 'e'); R(fg, hx - 3, 134, 7, 2, 'e'); for (let yy = 0; yy < 7; yy++) { const w = Math.abs(yy - 3); R(fg, hx - w, 127 + yy, w * 2 + 1, 1, yy > 3 ? 'm' : '3'); } R(fg, hx - 3, 127, 1, 7, 'F'); R(fg, hx + 3, 127, 1, 7, 'F'); } }
  // under the gallery: the well of the tower going down into the dark: the floor joists, great posts with X braces,
  // a tie beam, the clock's driving weights on their chains (the pendulums and the lanterns are drawn live: drawPit)
  R(fg, 0, 164, 640, 76, '0'); for (let y = 164; y < 196; y++) for (let x = (y & 1); x < 640; x += 2) if (hsh(x >> 3, y) < 0.62 - (y - 164) / 52) R(fg, x, y, 1, 1, '1');
  for (let x = 0; x < 640; x += 8) { R(fg, x + 1, 164, 5, 4, '1'); R(fg, x + 2, 164, 3, 3, 'f'); }
  for (let x = 0; x < 640; x += 64) { for (const [a, b] of [[[x + 6, 172], [x + 64, 232]], [[x + 64, 172], [x + 6, 232]]]) { line(fg, a[0], a[1], b[0], b[1], '0', 4); line(fg, a[0], a[1], b[0], b[1], 'f', 2); line(fg, a[0], a[1] - 1, b[0], b[1] - 1, 'f'); } }
  R(fg, 0, 199, 640, 6, '0'); R(fg, 0, 200, 640, 4, 'f'); R(fg, 0, 200, 640, 1, 'e'); R(fg, 0, 203, 640, 1, '1'); for (let x = 10; x < 640; x += 32) { R(fg, x, 201, 2, 2, '9'); R(fg, x, 201, 1, 1, '8'); }
  for (let x = 0; x < 640; x += 64) { R(fg, x - 1, 164, 10, 76, '0'); R(fg, x, 164, 8, 76, 'f'); R(fg, x, 164, 1, 76, 'e'); R(fg, x + 6, 164, 2, 76, '1'); for (let y = 168; y < 240; y += 9) R(fg, x + 2, y, 3, 1, '1'); for (const y of [174, 214]) { R(fg, x + 2, y, 2, 2, '9'); R(fg, x + 2, y, 1, 1, '8'); } }
  for (let y = 214; y < 240; y++) for (let x = (y & 1); x < 640; x += 2) if (y > 226 || (x + (y >> 1)) % 4 === 0) R(fg, x, y, 1, 1, '0');
  for (const wx of [150, 470, 600]) { for (let y = 164; y < 206; y += 3) { R(fg, wx, y, 2, 2, (y % 6) ? 'F' : 'e'); R(fg, wx, y, 1, 1, 'E'); } R(fg, wx - 5, 206, 12, 22, '0'); R(fg, wx - 4, 207, 10, 20, 'e'); R(fg, wx - 4, 207, 2, 20, 'F'); R(fg, wx - 2, 207, 1, 20, 'n'); for (let y = 211; y < 227; y += 5) R(fg, wx - 4, y, 10, 1, '1'); R(fg, wx - 3, 228, 8, 2, '0'); }
  R(fg, 0, 146, 640, 4, '0'); R(fg, 0, 147, 640, 2, 'e'); R(fg, 0, 147, 640, 1, 'd');
  for (let x = 0; x < 640; x += 8) { R(fg, x + 2, 150, 4, 14, '0'); R(fg, x + 3, 151, 2, 3, 'e'); disc(fg, x + 4, 156, 1, 'e'); R(fg, x + 3, 159, 2, 4, 'e'); }
  for (let x = 0; x < 640; x += 64) { R(fg, x, 140, 6, 24, '0'); R(fg, x + 1, 141, 4, 22, 'e'); R(fg, x + 1, 141, 1, 22, 'd'); disc(fg, x + 3, 139, 3, '0'); disc(fg, x + 3, 139, 2, 'F'); }
  R(fg, 0, 162, 640, 2, 'f');
}
// a grandfather clock of the hall: hood with a broken pediment and finials, the arched dial with the moon disc, turned
// columns, the trunk door's glass (the pendulum is drawn live behind it), a carved base on bracket feet
function grandClock(mg, cx0) {
  R(mg, cx0 - 15, 120, 30, 120, '0');
  R(mg, cx0 - 13, 147, 26, 63, 'e'); R(mg, cx0 - 13, 147, 2, 63, 'd'); R(mg, cx0 + 10, 147, 3, 63, 'f'); for (let y = 150; y < 208; y += 3) R(mg, cx0 - 10 + (y % 7), y, 3, 1, 'f');
  R(mg, cx0 - 8, 149, 16, 50, '0'); R(mg, cx0 - 7, 150, 14, 48, '1'); dither(mg, cx0 - 7, 150, 14, 48, 'f', 1); R(mg, cx0 - 7, 150, 1, 48, '3'); R(mg, cx0 - 5, 151, 1, 12, '4'); R(mg, cx0 - 4, 152, 1, 6, '5');
  disc(mg, cx0 - 5, 192, 2, 'F'); disc(mg, cx0 + 5, 190, 2, 'F'); for (let y = 152; y < 189; y += 3) { R(mg, cx0 - 5, y, 1, 2, 'F'); R(mg, cx0 + 5, y, 1, 2, 'F'); }
  R(mg, cx0 - 15, 208, 30, 32, '0'); R(mg, cx0 - 14, 209, 28, 31, 'e'); R(mg, cx0 - 14, 209, 28, 1, 'd'); R(mg, cx0 - 10, 213, 20, 18, 'f'); R(mg, cx0 - 9, 214, 18, 16, 'e'); R(mg, cx0 - 9, 214, 18, 1, 'd'); R(mg, cx0 - 9, 214, 1, 16, 'd'); disc(mg, cx0, 222, 4, 'f'); disc(mg, cx0, 222, 2, 'F');
  R(mg, cx0 - 16, 206, 32, 3, '0'); R(mg, cx0 - 15, 206, 30, 1, 'd');
  R(mg, cx0 - 15, 145, 30, 3, '0'); R(mg, cx0 - 14, 145, 28, 1, 'd');
  // the hood
  R(mg, cx0 - 15, 116, 30, 30, '0'); R(mg, cx0 - 14, 117, 28, 28, 'e'); R(mg, cx0 - 14, 117, 28, 1, 'd');
  for (const s0 of [-1, 1]) { const px = cx0 + s0 * 12 - (s0 > 0 ? 1 : 0); R(mg, px - 1, 118, 3, 27, '0'); for (let y = 119; y < 144; y++) R(mg, px, y, 1, 1, (y >> 1) & 1 ? 'n' : 'F'); R(mg, px - 1, 118, 3, 1, 'm'); R(mg, px - 1, 144, 3, 1, 'm'); }
  // the dial: square brass plate with spandrels, the arch above with the moon disc
  R(mg, cx0 - 10, 124, 20, 20, '0'); R(mg, cx0 - 9, 125, 18, 18, 'n'); for (const [dx, dy] of [[-8, 126], [6, 126], [-8, 140], [6, 140]]) { R(mg, cx0 + dx, dy, 2, 2, 'm'); R(mg, cx0 + dx, dy, 1, 1, 'l'); }
  clockFace(mg, cx0, 134, 9, [11, 58], { bez: 0.86 });
  for (let dy = 0; dy < 8; dy++) { const w = Math.round(Math.sqrt(64 - (8 - dy) ** 2)); R(mg, cx0 - w, 117 + dy, w * 2, 1, dy > 6 ? '0' : 'A'); } disc(mg, cx0 + 3, 121, 2, 'D'); R(mg, cx0 - 4, 119, 1, 1, '6'); R(mg, cx0 - 6, 122, 1, 1, '6');
  // the broken pediment, three gilt finials
  poly(mg, [[cx0 - 17, 117], [cx0 - 4, 106], [cx0 - 4, 110], [cx0 - 13, 117]], '0'); poly(mg, [[cx0 + 17, 117], [cx0 + 4, 106], [cx0 + 4, 110], [cx0 + 13, 117]], '0');
  line(mg, cx0 - 15, 116, cx0 - 5, 108, 'd'); line(mg, cx0 + 15, 116, cx0 + 5, 108, 'e');
  for (const [dx, y] of [[-16, 112], [0, 103], [16, 112]]) { R(mg, cx0 + dx - 1, y + 3, 3, 3, '0'); disc(mg, cx0 + dx, y, 2, '0'); disc(mg, cx0 + dx, y, 1, 'm'); R(mg, cx0 + dx, y - 3, 1, 2, 'n'); R(mg, cx0 + dx, y + 3, 1, 2, 'n'); }
  R(mg, cx0 - 18, 236, 6, 4, '0'); R(mg, cx0 + 12, 236, 6, 4, '0');
}
function clockMid(mg) {
  for (let x = 0; x < 640; x += 213) grandClock(mg, x + 70);
  // the clockmaker's bench: a dark top, a vice, an open movement, a magnifier lamp, tools on a rack
  const bx = 180; R(mg, bx - 2, 205, 74, 5, '0'); R(mg, bx - 1, 206, 72, 3, 'e'); R(mg, bx - 1, 206, 72, 1, 'd'); for (let k = 0; k < 72; k += 9) R(mg, bx + k, 207, 4, 1, 'f');
  R(mg, bx + 3, 210, 4, 30, '0'); R(mg, bx + 4, 210, 2, 30, 'e'); R(mg, bx + 63, 210, 4, 30, '0'); R(mg, bx + 64, 210, 2, 30, 'e'); R(mg, bx + 6, 226, 58, 3, '0'); R(mg, bx + 6, 226, 58, 1, 'e');
  R(mg, bx + 2, 198, 9, 7, '0'); R(mg, bx + 3, 199, 7, 5, '9'); R(mg, bx + 3, 199, 7, 1, '8'); R(mg, bx + 5, 194, 3, 5, '9');
  disc(mg, bx + 24, 200, 6, '0'); disc(mg, bx + 24, 200, 5, 'F'); disc(mg, bx + 24, 200, 3, 'n'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; R(mg, Math.round(bx + 24 + Math.cos(a) * 5), Math.round(200 + Math.sin(a) * 5), 1, 1, 'm'); }
  for (let i = 0; i < 4; i++) { disc(mg, bx + 36 + i * 6, 203, 2 + (i & 1), '0'); disc(mg, bx + 36 + i * 6, 203, 1 + (i & 1), i & 1 ? 'F' : 'n'); }
  line(mg, bx + 62, 205, bx + 56, 186, '0', 2); line(mg, bx + 56, 186, bx + 46, 182, '0', 2); disc(mg, bx + 42, 184, 5, '0'); disc(mg, bx + 42, 184, 4, '5'); disc(mg, bx + 41, 183, 2, '6'); R(mg, bx + 40, 182, 1, 1, '7');
  fill(mg, 'e'); for (let yy = 189; yy < 205; yy++) for (let xx = -(yy - 188) * 0.7; xx <= (yy - 188) * 0.7; xx++) if (((Math.round(xx) + yy) & 1) === 0 && (yy % 2 === 0)) mg.fillRect(bx + 42 + Math.round(xx), yy, 1, 1);
  R(mg, bx - 4, 170, 30, 3, '0'); R(mg, bx - 3, 170, 28, 1, 'e'); for (let k = 0; k < 5; k++) { R(mg, bx + k * 5, 173, 1, 8 + (k % 3) * 2, '9'); R(mg, bx + k * 5 - 1, 173, 3, 2, '0'); }
}
// THE HAUNTED MANOR's grounds (stage 16), drawn again with detail (こあ 2026-12-15「新ステージはそういう面で見直し」):
// a storm over the estate. Sky: torn storm clouds lit from below by a moon half lost in them. Far: the estate's ridge,
// its broken boundary wall, a glasshouse with smashed panes, a gazebo with a lamp still burning, a stone bridge over a
// gully, and dead trees and a cypress walk against the sky. Mid: the iron railings along the drive with stone gate
// piers and urns, gnarled dead oaks, overgrown topiary, a dry fountain with a hooded figure, lamp posts, leaves.
// a bank of storm cloud: lumps along its top, a lit rim where it faces the moon (mx, my), its belly dark and ragged
function stormCloud(g, x0, y0, w, h, seed, mx, my, tone) {
  const [body, rim, belly] = tone || ['2', '4', '1'];
  const top = []; for (let x = 0; x < w; x++) { const u = x / w; top.push(Math.round(y0 + h * 0.55 - Math.sin(u * Math.PI) * h * 0.55 - Math.sqrt(Math.max(0, Math.sin(x / (8 + seed % 5) + seed))) * h * 0.3)); }
  for (let x = 0; x < w; x++) { const yt = top[x], yb = y0 + h - Math.round(Math.abs(Math.sin(x / 7 + seed * 3)) * 4 + hsh(x >> 2, seed) * 3); if (yb <= yt) continue;
    R(g, x0 + x, yt, 1, yb - yt, body);
    const d = Math.hypot(x0 + x - mx, yt - my), lit = d < 110 ? 2 : d < 170 ? 1 : 0;
    if (lit) { R(g, x0 + x, yt, 1, 1, lit === 2 ? '5' : rim); if (lit === 2 && (x & 1)) R(g, x0 + x, yt + 1, 1, 1, rim); }
    for (let y = yb - 4; y < yb; y++) if (((x + y) & 1) === 0) R(g, x0 + x, y, 1, 1, belly);
    if (hsh(x, seed + 7) < 0.12) R(g, x0 + x, yt + 3 + ((x * 7) % Math.max(1, yb - yt - 6)), 1, 1, belly); }
}
// a dead tree, gnarled: each limb splits in two or three, thinning; the side towards the moon (up-right) catches a rim
function deadLimb(g, x, y, a, len, w, depth, seed, rim) {
  const segs = 3; let px = x, py = y;
  for (let s = 0; s < segs; s++) { const aa = a + (hsh(seed, s + depth * 7) - 0.5) * 0.5, nx = px + Math.cos(aa) * len / segs, ny = py + Math.sin(aa) * len / segs;
    if (rim) line(g, px + 1, py - 1, nx + 1, ny - 1, rim, Math.max(1, w)); line(g, px, py, nx, ny, '0', Math.max(1, w)); px = nx; py = ny; }
  if (depth <= 0 || len < 5) { if (hsh(seed, 91) < 0.5) line(g, px, py, px + Math.cos(a - 0.6) * 3, py + Math.sin(a - 0.6) * 3, '0'); return; }
  const n = hsh(seed, 3) < 0.35 ? 3 : 2;
  for (let i = 0; i < n; i++) { const sp = n === 3 ? (i - 1) * 0.55 : (i ? 0.42 : -0.48); deadLimb(g, px, py, a + sp + (hsh(seed, i + 11) - 0.5) * 0.3, len * (0.62 + hsh(seed, i + 5) * 0.16), w - 1, depth - 1, seed * 3 + i + 1, rim); }
}
function deadTree(g, x, yb, h, seed, rim) {
  const tw = Math.max(2, Math.round(h / 14));
  // roots spreading into the ground, the trunk leaning a little, a hollow
  for (const s of [-1, 1]) { line(g, x, yb - 3, x + s * (tw + 6), yb + 1, '0', 2); line(g, x + s * 2, yb - 5, x + s * (tw + 3), yb, '0', 2); }
  deadLimb(g, x, yb, -Math.PI / 2 + (hsh(seed, 1) - 0.5) * 0.2, h * 0.45, tw, 0, seed, rim);
  const ty = yb - h * 0.45, tx = x + Math.cos(-Math.PI / 2 + (hsh(seed, 1) - 0.5) * 0.2) * h * 0.45;
  deadLimb(g, tx, ty, -Math.PI / 2 - 0.55, h * 0.42, tw - 1, 3, seed + 1, rim); deadLimb(g, tx, ty, -Math.PI / 2 + 0.5, h * 0.46, tw - 1, 3, seed + 2, rim); deadLimb(g, tx, ty + 6, -Math.PI / 2 + 1.15, h * 0.3, tw - 2, 2, seed + 3, rim);
  if (h > 60) { disc(g, x + 1, yb - h * 0.22, 2, '1'); R(g, x, yb - h * 0.22 - 3, 3, 1, '1'); }
}
function manorSky(sg) {
  stars(sg, 70, 34, 9);
  moon(sg, 236, 50, 15);
  // the clouds: high torn streaks across the moon, then the heavy banks lower down, darker as they go
  stormCloud(sg, -20, 20, 150, 22, 3, 236, 50, ['1', '3', '0']);
  stormCloud(sg, 196, 54, 120, 16, 5, 236, 50, ['2', '4', '1']);
  stormCloud(sg, 250, 26, 90, 12, 8, 236, 50, ['2', '4', '1']);
  stormCloud(sg, 60, 60, 140, 26, 11, 236, 50, ['1', '3', '0']);
  stormCloud(sg, -30, 84, 200, 38, 13, 236, 50, ['I', '3', '1']);
  stormCloud(sg, 150, 80, 200, 40, 17, 236, 50, ['I', '3', '1']);
  for (let x = 0; x < 320; x++) { const y = 118 + Math.round(Math.sin(x / 23) * 3); dither(sg, x, y, 1, 30, '1', x); R(sg, x, y + 30, 1, 100, '1'); }
  // a pale shaft of moonlight down through a gap
  fill(sg, '3'); for (let y = 70; y < 150; y++) { const w = 6 + (y - 70) * 0.25, x0 = 222 + (y - 70) * 0.3; for (let x = Math.round(x0); x < x0 + w; x++) if (((x + y) & 3) === 0) sg.fillRect(x, y, 1, 1); }
}
function manorFar(fg) {
  const ridge = x => 152 - Math.round(Math.sin(x / 640 * Math.PI * 2) * 10 + Math.sin(x / 640 * Math.PI * 6 + 1) * 5 + Math.sin(x / 29) * 1.2);
  for (let x = 0; x < 640; x++) { const y = ridge(x); R(fg, x, y, 1, 240 - y, '1'); R(fg, x, y, 1, 1, '2'); if (hsh(x, 41) < 0.3) R(fg, x, y - 1, 1, 1, '1'); }
  // the boundary wall along the ridge: coped stone with piers, fallen in places
  for (let x = 0; x < 640; x++) { const y = ridge(x), gap = (x > 150 && x < 176) || (x > 452 && x < 470); if (gap) { if (hsh(x, 3) < 0.5) R(fg, x, y - 2, 1, 2, '2'); continue; }
    R(fg, x, y - 7, 1, 7, '2'); R(fg, x, y - 8, 1, 1, '3'); if ((x >> 2) % 3 === 0 && hsh(x >> 2, 9) < 0.4) R(fg, x, y - 5, 1, 1, '1'); if (x % 32 === 0) { R(fg, x - 2, y - 11, 5, 11, '2'); R(fg, x - 3, y - 12, 7, 1, '3'); disc(fg, x, y - 14, 1, '2'); } }
  // the glasshouse: a cast-iron frame, arched roof, panes catching the moon, some smashed
  { const gx = 92, y0 = ridge(gx) - 6, w = 64, h = 22;
    R(fg, gx - w / 2, y0 - h, w, h, '1'); for (let i = 0; i <= w; i += 4) R(fg, gx - w / 2 + i, y0 - h, 1, h, '3');
    for (let r = 0; r <= 1; r++) for (let a = 0; a <= 40; a++) { const t = a / 40 * Math.PI, x = gx + Math.cos(t) * (w / 2 - r * 6), y = y0 - h - Math.sin(t) * (14 - r * 4); R(fg, x, y, 1, 1, '3'); }
    for (let yy = 0; yy < 14; yy++) { const hw = Math.round(Math.sqrt(1 - (yy / 14) ** 2) * (w / 2)); for (let x = gx - hw + 1; x < gx + hw; x++) if ((x + yy) % 4 === 0 && hsh(x, yy) < 0.8) R(fg, x, y0 - h - yy, 1, 1, hsh(yy, x) < 0.2 ? '5' : '2'); }
    for (let i = 2; i < w; i += 4) for (let yy = 2; yy < h - 2; yy += 5) { const k = hsh(i, yy + 1); if (k < 0.18) continue; R(fg, gx - w / 2 + i, y0 - h + yy, 3, 4, k < 0.3 ? '4' : '2'); if (k > 0.85) R(fg, gx - w / 2 + i, y0 - h + yy, 1, 1, '6'); }
    R(fg, gx - 4, y0 - 12, 8, 12, '0'); R(fg, gx - w / 2 - 2, y0 - 1, w + 4, 2, '2'); }
  // the gazebo on its knoll: an ogee roof with a finial, slim posts, a lamp left burning
  { const zx = 300, y0 = ridge(zx) - 4; poly(fg, [[zx - 18, y0 - 22], [zx, y0 - 40], [zx + 18, y0 - 22]], '1'); poly(fg, [[zx - 16, y0 - 23], [zx, y0 - 38], [zx + 16, y0 - 23]], '2');
    R(fg, zx, y0 - 45, 1, 6, '2'); disc(fg, zx, y0 - 46, 1, '3'); R(fg, zx - 19, y0 - 23, 38, 2, '3');
    for (let k = -2; k <= 2; k++) R(fg, zx + k * 8, y0 - 21, 1, 19, '2'); R(fg, zx - 18, y0 - 8, 36, 1, '2'); for (let k = -17; k < 18; k += 3) R(fg, zx + k, y0 - 7, 1, 5, '2');
    R(fg, zx - 2, y0 - 19, 4, 5, 'f'); R(fg, zx - 1, y0 - 18, 2, 3, 'm'); for (const [dx, dy] of [[-4, -17], [4, -17], [-3, -21], [3, -21], [-3, -13], [3, -13], [0, -22], [0, -12]]) R(fg, zx + dx, y0 + dy, 1, 1, 'n'); R(fg, zx - 22, y0 - 2, 44, 2, '2'); }
  // the stone bridge over the gully: three arches, a parapet, a lantern at each end
  { const bx = 470, by = ridge(bx) - 8;
    for (let x = bx - 50; x < bx + 50; x++) { R(fg, x, by - 6, 1, 4, '2'); if (x % 3 === 0) R(fg, x, by - 7, 1, 1, '3'); }
    R(fg, bx - 50, by - 2, 100, 14, '2'); for (const ax of [-30, 0, 30]) for (let a = 0; a <= 20; a++) { const t = a / 20 * Math.PI, hw = Math.round(Math.cos(t) * 11); R(fg, bx + ax + hw, by + 12 - Math.round(Math.sin(t) * 10), 1, 30, '0'); }
    for (const ax of [-30, 0, 30]) { R(fg, bx + ax - 11, by + 2, 22, 1, '3'); for (let i = -10; i <= 10; i += 5) R(fg, bx + ax + i, by + 1, 1, 2, '3'); }
    for (const ex of [-50, 50]) { R(fg, bx + ex - 1, by - 16, 3, 10, '2'); R(fg, bx + ex - 2, by - 19, 5, 3, '1'); R(fg, bx + ex - 1, by - 18, 3, 2, 'm'); } }
  // cypresses along the walk, dead trees against the sky
  const cyp = (x, h) => { const y0 = ridge(x) - 2; for (let yy = 0; yy < h; yy++) { const w = Math.round(Math.sin(Math.min(1, yy / h * 1.2) * Math.PI) * h / 10 + 1); R(fg, x - w, y0 - h + yy, w * 2 + 1, 1, '0'); if (yy % 3 === 1) R(fg, x + w, y0 - h + yy, 1, 1, '2'); } };
  for (const [x, h] of [[200, 30], [212, 24], [224, 30], [236, 24], [560, 34], [574, 26]]) cyp(x, h);
  for (const [x, h, s] of [[30, 46, 5], [390, 54, 8], [620, 40, 12], [255, 30, 15]]) deadTree(fg, x, ridge(x), h, s, '2');
  // crows on the wall
  for (const x of [40, 52, 334, 530]) { const y = ridge(x) - 9; R(fg, x, y - 2, 3, 2, '0'); R(fg, x + 2, y - 3, 2, 1, '0'); R(fg, x - 1, y - 1, 1, 1, '0'); }
}
function manorMid(mg) {
  // the ground along the drive: wet grass, leaves, gravel catching the moon
  R(mg, 0, 216, 640, 24, 'k'); for (let x = 0; x < 640; x += 2) { const h = 1 + Math.floor(hsh(x, 77) * 4); R(mg, x, 216 - h, 1, h, hsh(77, x) < 0.5 ? 'j' : 'k'); }
  for (let i = 0; i < 70; i++) { const x = Math.floor(hsh(i, 5) * 640), y = 218 + Math.floor(hsh(5, i) * 20); R(mg, x, y, 2, 1, i % 3 ? 'd' : 'n'); if (i % 4 === 0) R(mg, x + 1, y - 1, 1, 1, 'e'); }
  for (let x = 0; x < 640; x += 3) if (hsh(x, 19) < 0.4) R(mg, x, 228 + (x % 7), 1, 1, '9');
  // dead oaks first (behind the railings)
  deadTree(mg, 84, 216, 150, 21, '2'); deadTree(mg, 436, 216, 128, 33, '2');
  // a crow on a limb of each, and a rope swing gone to rot on the first
  for (const [x, y] of [[118, 120], [470, 108]]) { R(mg, x - 2, y - 3, 5, 3, '0'); R(mg, x + 2, y - 5, 3, 2, '0'); R(mg, x + 4, y - 4, 2, 1, 'n'); R(mg, x - 4, y - 2, 2, 1, '0'); R(mg, x - 1, y, 1, 2, '0'); }
  line(mg, 60, 130, 58, 196, '9'); line(mg, 74, 128, 72, 196, '9'); R(mg, 55, 196, 20, 2, 'e'); R(mg, 55, 196, 20, 1, 'd');
  // overgrown topiary: a peacock gone shaggy and a pair of cones on the lawn
  const shrub = (x, y, w, h, cone) => { for (let yy = 0; yy < h; yy++) { const k = yy / h, hw = Math.round(cone ? w / 2 * k + 1 : Math.sin(Math.max(0.15, k) * Math.PI) * w / 2); for (let xx = -hw; xx <= hw; xx++) { const c = xx > hw - 2 ? 'j' : hsh(x + xx, yy) < 0.07 ? 'i' : hsh(yy, x + xx) < 0.12 ? 'j' : 'k'; R(mg, x + xx, y + yy, 1, 1, c); } }
    for (let i = 0; i < 10; i++) { const a = hsh(i, x) * Math.PI, sx = x + Math.cos(a) * w * 0.5, sy = y + h * 0.4 - Math.sin(a) * h * 0.5; line(mg, sx, sy, sx + (hsh(x, i) - 0.5) * 6, sy - 3 - hsh(i, i) * 4, 'k'); } };
  shrub(250, 180, 30, 36, false); shrub(242, 158, 12, 24, false); R(mg, 247, 152, 6, 3, 'k'); R(mg, 252, 150, 3, 3, 'j');
  shrub(560, 176, 16, 40, true); shrub(586, 184, 12, 32, true); R(mg, 556, 214, 26, 2, '9');
  // the dry fountain: a stepped basin, a cracked bowl on a stem, a hooded stone figure with an urn, stains of old water
  { const fx = 330; R(mg, fx - 34, 204, 68, 12, '9'); R(mg, fx - 34, 204, 68, 2, '8'); R(mg, fx - 30, 206, 60, 1, '6'); R(mg, fx - 34, 214, 68, 2, '3'); for (let x = fx - 32; x < fx + 32; x += 9) R(mg, x, 207, 1, 6, '3');
    poly(mg, [[fx - 18, 182], [fx + 18, 182], [fx + 10, 190], [fx - 10, 190]], '9'); R(mg, fx - 18, 182, 36, 2, '8'); R(mg, fx - 4, 190, 8, 14, '3'); R(mg, fx - 3, 190, 2, 14, '9'); line(mg, fx + 6, 183, fx + 9, 189, '2');
    poly(mg, [[fx - 7, 181], [fx - 5, 158], [fx, 150], [fx + 5, 158], [fx + 7, 181]], '3'); poly(mg, [[fx - 5, 181], [fx - 3, 160], [fx, 153], [fx + 1, 160], [fx, 181]], '9');
    disc(mg, fx, 155, 3, '3'); R(mg, fx - 1, 155, 2, 3, '1'); R(mg, fx - 9, 162, 4, 6, '9'); R(mg, fx - 10, 161, 6, 2, '8'); R(mg, fx - 10, 167, 6, 1, '3');
    for (let y = 162; y < 181; y += 2) R(mg, fx + 3, y, 1, 1, '2'); for (let x = fx - 16; x < fx + 16; x += 5) R(mg, x, 191 + (x & 3), 1, 3, 'k'); }
  // the railings along the drive: spear-headed bars, two rails, scrollwork at the foot; stone piers with urns; a bent bar or two
  for (let x = 0; x < 640; x += 5) { const lean = (x > 380 && x < 400) ? Math.round((x - 380) / 6) : 0, gone = x > 536 && x < 552; if (gone) continue;
    line(mg, x, 214, x + lean, 192, '0'); R(mg, x - 1 + lean, 190, 3, 1, '0'); R(mg, x + lean, 188, 1, 2, '0'); R(mg, x + lean + 1, 191, 1, 22, '2'); }
  for (let x = 0; x < 640; x++) if (!(x > 536 && x < 552)) { R(mg, x, 196, 1, 2, '0'); R(mg, x, 209, 1, 2, '0'); if (x % 5 === 2) { R(mg, x - 1, 211, 1, 1, '0'); R(mg, x + 1, 211, 1, 1, '0'); } R(mg, x, 196, 1, 1, '2'); }
  for (const px of [20, 180, 340 + 60, 500, 620]) { R(mg, px - 7, 176, 14, 40, '3'); R(mg, px - 6, 176, 3, 40, '9'); R(mg, px + 5, 176, 2, 40, '2'); for (let y = 182; y < 214; y += 7) R(mg, px - 7, y, 14, 1, '2');
    R(mg, px - 9, 172, 18, 4, '9'); R(mg, px - 9, 172, 18, 1, '8'); R(mg, px - 3, 168, 6, 4, '3'); disc(mg, px, 162, 5, '3'); disc(mg, px - 1, 161, 3, '9'); R(mg, px - 6, 160, 12, 1, '2'); R(mg, px - 1, 155, 2, 3, '3');
    R(mg, px + 3, 185, 2, 8, 'j'); R(mg, px + 4, 192, 2, 10, 'k'); }
  // lamp posts by the drive (their flames flicker in drawAmbient: manorLamps)
  for (const lx of [140, 470, 600]) { R(mg, lx - 1, 150, 3, 66, '0'); R(mg, lx, 150, 1, 66, '2'); R(mg, lx - 3, 212, 7, 4, '0'); line(mg, lx, 156, lx + 6, 152, '0'); R(mg, lx - 4, 140, 9, 2, '0'); poly(mg, [[lx - 4, 140], [lx, 134], [lx + 4, 140]], '0');
    R(mg, lx - 3, 142, 7, 8, '0'); R(mg, lx - 2, 143, 5, 6, 'n'); R(mg, lx - 1, 144, 3, 4, 'm'); R(mg, lx, 145, 1, 2, 'l'); R(mg, lx - 4, 150, 9, 1, '0'); }
}
// STAR COASTER (stage 10), drawn again with detail (こあ 2026-12-15「新ステージはそういう面で見直し」): a ringed planet
// and a faint nebula in the sky; out on the cloud sea, an observatory on its own cloud island with its telescope out
// and a star beacon tower; by the track, star signs in bulb-studded frames on braced posts and little star lamps.
function star5(g, x, y, r, c, r2) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI * 2, b = a + Math.PI / 5; poly(g, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * (r2 || r * 0.42), y + Math.sin(b) * (r2 || r * 0.42)]], c); poly(g, [[x, y], [x + Math.cos(b) * (r2 || r * 0.42), y + Math.sin(b) * (r2 || r * 0.42)], [x + Math.cos(a + Math.PI * 0.4) * r, y + Math.sin(a + Math.PI * 0.4) * r]], c); } }
function starSky(sg) {
  // a soft nebula, violet and teal, along the Milky Way
  for (let i = 0; i < 700; i++) { const x = Math.floor(hsh(i, 171) * 200) + 10, y = Math.round(52 + x * 0.35 + (hsh(171, i) - 0.5) * 34 * Math.sin(x / 200 * Math.PI)); if (((x + y) & 1) === 0) R(sg, x, y, 1, 1, i % 3 ? 'I' : i % 2 ? 'H' : 'A'); }
  // the ringed planet: banded, shaded away from the moon, the ring in front crossing it
  const px = 70, py = 44, r = 13;
  for (let a = 0; a < 200; a++) { const t = a / 200 * Math.PI * 2, x = Math.round(px + Math.cos(t) * 26), y = Math.round(py + Math.sin(t) * 6 - Math.cos(t) * 3); if (Math.sin(t) < 0) R(sg, x, y, 1, 1, '5'); }
  for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); for (let dx = -w; dx <= w; dx++) { const band = Math.floor((dy + r + Math.round(dx * 0.25)) / 4) % 4, sh = dx + dy * 0.3 < -r * 0.45; R(sg, px + dx, py + dy, 1, 1, sh ? (band & 1 ? 'v' : 'H') : ['w', 'u', 'w', 's'][band]); } }
  for (let a = 0; a < 200; a++) { const t = a / 200 * Math.PI * 2, x = Math.round(px + Math.cos(t) * 26), y = Math.round(py + Math.sin(t) * 6 - Math.cos(t) * 3); if (Math.sin(t) >= 0) { R(sg, x, y, 1, 1, '6'); if (a % 3) R(sg, x, y + 1, 1, 1, '4'); } }
  R(sg, px + 6, py - 9, 2, 1, 'D');
}
function starFar(fg) {
  // the observatory on a cloud island: a domed tower, the dome's slit open and the telescope out, a lit door and window
  const isle = (x, y, w) => { for (let i = 0; i <= w; i += 5) { const rr = 5 + Math.round(Math.sin(i / w * Math.PI) * 7 + hsh(i, x) * 3); disc(fg, x + i, y, rr, '3'); disc(fg, x + i - 1, y - 1, rr - 1, '4'); } for (let i = 0; i <= w; i += 3) { R(fg, x + i, y + 4, 3, 3, '3'); if (hsh(i, w) < 0.5) R(fg, x + i, y - 8 + Math.round(hsh(w, i) * 3), 1, 1, '5'); } };
  { const ox = 150, oy = 160; isle(ox - 34, oy + 6, 70);
    R(fg, ox - 12, oy - 28, 24, 30, '1'); R(fg, ox - 11, oy - 27, 22, 28, '2'); R(fg, ox - 11, oy - 27, 3, 28, '3'); for (let y = oy - 22; y < oy; y += 5) R(fg, ox - 11, y, 22, 1, '1');
    for (let dy = 0; dy <= 14; dy++) { const w = Math.round(Math.sqrt(1 - (dy / 14) ** 2) * 15); R(fg, ox - w, oy - 28 - dy, w * 2, 1, dy > 12 ? '1' : '5'); R(fg, ox - w, oy - 28 - dy, 2, 1, '6'); R(fg, ox + w - 3, oy - 28 - dy, 3, 1, '4'); }
    R(fg, ox + 2, oy - 42, 4, 14, '1'); line(fg, ox + 3, oy - 36, ox + 18, oy - 50, '9', 3); line(fg, ox + 3, oy - 37, ox + 18, oy - 51, '8'); R(fg, ox + 17, oy - 53, 4, 4, '9');
    R(fg, ox - 16, oy - 29, 32, 2, '1'); R(fg, ox - 4, oy - 10, 7, 12, '1'); R(fg, ox - 3, oy - 9, 5, 11, 'n'); R(fg, ox - 2, oy - 8, 3, 9, 'm'); R(fg, ox - 9, oy - 21, 4, 5, 'm'); R(fg, ox + 5, oy - 21, 4, 5, 'n');
    for (let i = 0; i < 6; i++) R(fg, ox - 30 + i * 3, oy - 2 - i, 3, 1, '2'); }
  // the star beacon: a slim lattice tower on its own cloud with a great star lamp at the top
  { const bx = 470, by = 170; isle(bx - 26, by + 4, 52);
    for (let y = by - 70; y < by; y++) { const w = 2 + Math.round((y - (by - 70)) / 12); R(fg, bx - w, y, 1, 1, '2'); R(fg, bx + w, y, 1, 1, '2'); if (y % 8 === 0) line(fg, bx - w, y, bx + w, y + 8, '2'); if (y % 8 === 4) line(fg, bx + w, y, bx - w, y + 8, '2'); }
    R(fg, bx - 5, by - 74, 11, 4, '2'); star5(fg, bx, by - 84, 9, 'n'); star5(fg, bx, by - 84, 7, 'm'); star5(fg, bx - 1, by - 85, 3, 'l'); }
}
function starSigns(mg) {
  for (let x = 80; x < 640; x += 210) {
    // braced posts, the frame round the sign with bulbs, a navy field, a shaded gold star, the word under it
    R(mg, x - 10, 122, 2, 92, '1'); R(mg, x + 10, 122, 2, 92, '1'); R(mg, x - 9, 122, 1, 92, '3'); R(mg, x + 11, 122, 1, 92, '3');
    for (let y = 130; y < 210; y += 16) { line(mg, x - 9, y, x + 10, y + 16, '2'); line(mg, x + 10, y, x - 9, y + 16, '2'); }
    R(mg, x - 20, 96, 42, 28, '0'); R(mg, x - 19, 97, 40, 26, 'n'); R(mg, x - 17, 99, 36, 22, 'A'); R(mg, x - 17, 99, 36, 2, 'z');
    for (let i = 0; i < 9; i++) { R(mg, x - 18 + i * 4 + 1, 97, 1, 1, 'l'); R(mg, x - 18 + i * 4 + 1, 122, 1, 1, 'l'); } for (let j = 0; j < 6; j++) { R(mg, x - 19, 99 + j * 4, 1, 1, 'l'); R(mg, x + 20, 99 + j * 4, 1, 1, 'l'); }
    star5(mg, x + 1, 108, 7, 'n'); star5(mg, x + 1, 108, 6, 'm'); star5(mg, x, 107, 3, 'l'); for (let i = 0; i < 18; i += 3) R(mg, x - 8 + i, 117, 2, 2, 'x');
    // a little star lamp on a pole halfway to the next
    const lx = x + 105; R(mg, lx, 160, 1, 54, '2'); R(mg, lx - 2, 212, 5, 2, '1'); star5(mg, lx, 156, 5, 'n'); star5(mg, lx, 156, 3, 'l'); }
}
function bakeTheme(th) {
  const T = THEMES[th], o = {};
  const [sky, sg] = canvas(320, 240); o.sky = sky;
  skyBands(sg, 240, T.sky);
  if (th === 'midway') { stars(sg, 150, 90, 3); moon(sg, 258, 46, 15); }
  if (th === 'manor') manorSky(sg);
  if (th === 'mirror') { // a hall: panelled wall, arches
    for (let x = 0; x < 320; x += 40) { R(sg, x, 0, 2, 240, '1'); R(sg, x + 2, 0, 1, 240, '3'); }
    for (let i = 0; i < 8; i++) { const x = i * 40 + 20; for (let a = 0; a < 20; a++) { const yy = 30 - Math.round(Math.sin(a / 19 * Math.PI) * 10); R(sg, x - 19 + a * 2, yy, 2, 2, '3'); } }
  }
  if (th === 'circus') { // the tent seen from inside: stripes running up to the king pole
    for (let i = -10; i < 22; i++) { const c = i & 1 ? 'r' : 'q'; fill(sg, c); for (let y = 0; y < 240; y++) { const k = y / 240, x0 = 160 + (i * 32 - 160) * (0.25 + k * 1.2), x1 = 160 + ((i + 1) * 32 - 160) * (0.25 + k * 1.2); sg.fillRect(Math.round(x0), y, Math.ceil(x1 - x0), 1); } }
    dither(sg, 0, 0, 320, 240, '1', 0); R(sg, 156, 0, 8, 240, 'e'); R(sg, 157, 0, 2, 240, 'd');
    for (let i = 0; i < 30; i++) { const x = (i * 53) % 320, y = 10 + (i * 37) % 60; R(sg, x, y, 1, 1, i % 3 ? 'm' : 'l'); }
  }
  if (th === 'carousel') { // a teal night over the pleasure garden: stars, a low moon, swags of bunting across the top
    stars(sg, 140, 80, 13); moon(sg, 60, 58, 13);
    for (let k = 0; k < 4; k++) { const x0 = k * 80; for (let i = 0; i <= 80; i++) { const y = 8 + Math.round(Math.sin(i / 80 * Math.PI) * 12); R(sg, x0 + i, y, 1, 1, '1'); if (i % 8 === 4 && i < 80) poly(sg, [[x0 + i - 3, y + 1], [x0 + i + 3, y + 1], [x0 + i, y + 7]], 'qnvAj'[(i / 8 + k) % 5 | 0]); } }
  }
  if (th === 'lake') { // a still lake under the moon: the sky above the far shore, the water below it with the moon's road on it
    skyBands(sg, 138, ['0', '1', '1', '2']); stars(sg, 130, 150, 21); moon(sg, 226, 44, 14);
    R(sg, 0, 138, 320, 102, '1'); dither(sg, 0, 138, 320, 6, '2', 0); for (let y = 144; y < 240; y += 1) { const k = (y - 144) / 96; if (hsh(y, 5) < 0.5 - k * 0.3) { const x = Math.floor(hsh(y, 9) * 320), w = 6 + Math.floor(hsh(9, y) * 30); R(sg, x, y, w, 1, '2'); } }
  }
  if (th === 'storm') { // a storm high up: low heavy cloud, no stars, a sick moon glow behind the cloud
    for (let k = 3; k >= 1; k--) { fill(sg, k === 3 ? '2' : k === 2 ? '3' : '4'); for (let dy = -40; dy <= 40; dy++) for (let dx = -40; dx <= 40; dx++) { const d = Math.hypot(dx, dy); if (d < 12 + k * 9 && ((dx + dy) & 1) === 0 && (k === 3 || ((dx >> 1) + dy) & 1)) sg.fillRect(250 + dx, 40 + dy, 1, 1); } }
    for (let i = 0; i < 9; i++) { const y = 10 + i * 16, x0 = (i * 71) % 320; for (let k = -1; k < 6; k++) { const cx0 = x0 + k * 64, r = 14 + ((i + k) % 3) * 5; disc(sg, cx0, y + 6, r, i < 4 ? '1' : '2'); disc(sg, cx0 - 4, y + 2, r - 4, i < 4 ? '2' : '3'); } }
  }
  if (th === 'pier') { // the seaside at night: a deep blue sky going teal at the horizon, the sea below it
    skyBands(sg, 150, ['0', '1', 'A', 'z']); stars(sg, 110, 90, 101);
    R(sg, 0, 150, 320, 90, 'A'); R(sg, 0, 150, 320, 1, 'x'); dither(sg, 0, 151, 320, 4, 'z', 0);
    for (let y = 154; y < 240; y++) for (let i = 0; i < 6; i++) { const x = Math.floor(hsh(y, i + 3) * 320), w = 3 + Math.floor(hsh(i, y) * (6 + (y - 150) * 0.3)); if (hsh(y * 7, i) < 0.6) R(sg, x, y, w, 1, (y + i) % 3 ? '1' : 'z'); }
  }
  if (th === 'stars') { // above the clouds: the Milky Way across the sky, dense stars, a great moon rising out of the cloud sea
    for (let i = 0; i < 900; i++) { const t = hsh(i, 71), x = Math.floor(t * 360) - 20, band = 40 + (x * 0.35) + (hsh(71, i) - 0.5) * 60 * (0.4 + hsh(i, 3)); if (band > 0 && band < 200) R(sg, x, Math.round(band), 1, 1, i % 7 === 0 ? '5' : i % 3 ? '2' : '3'); }
    for (let i = 0; i < 260; i++) { const t = hsh(i, 72), x = Math.floor(t * 340) - 10, band = 40 + (x * 0.35) + (hsh(72, i) - 0.5) * 26; R(sg, x, Math.round(band), 1, 1, i % 5 ? '4' : '6'); }
    starSky(sg);
    stars(sg, 200, 220, 73); for (let i = 0; i < 14; i++) { const x = Math.floor(hsh(i, 74) * 320), y = Math.floor(hsh(74, i) * 170); R(sg, x - 1, y, 3, 1, '6'); R(sg, x, y - 1, 1, 3, '6'); R(sg, x, y, 1, 1, '7'); }
    { const mx = 236, my = 172, r = 46; for (let k = 3; k >= 1; k--) { fill(sg, k === 3 ? '2' : k === 2 ? '3' : '4'); for (let dy = -r - k * 7; dy <= 0; dy++) for (let dx = -r - k * 7; dx <= r + k * 7; dx++) { const d = Math.hypot(dx, dy); if (d < r + k * 7 && d >= r + (k - 1) * 7 && ((dx + dy) & 1) === 0) sg.fillRect(mx + dx, my + dy, 1, 1); } }
      disc(sg, mx, my, r, 'E'); disc(sg, mx - 2, my - 2, r - 2, 'D'); for (const [cx0, cy0, cr] of [[-18, -20, 8], [10, -30, 5], [22, -10, 9], [-6, -8, 4], [-30, -4, 5], [6, -40, 3]]) { disc(sg, mx + cx0, my + cy0, cr, 'E'); R(sg, mx + cx0 - cr + 2, my + cy0 - 1, 2, 2, 'D'); } }
  }
  if (th === 'grave') { // a green-black night over the old cemetery garden: a great pale moon in a ring of haze, thin cloud across it
    stars(sg, 120, 60, 31); moon(sg, 232, 58, 19);
    { const gr = sg.createRadialGradient(232, 58, 30, 232, 58, 50); gr.addColorStop(0, rgba('C', 0)); gr.addColorStop(0.45, rgba('C', 0.16)); gr.addColorStop(0.6, rgba('B', 0.2)); gr.addColorStop(1, rgba('C', 0));   // the moon's ring of haze (a halo)
      sg.save(); sg.globalCompositeOperation = 'screen'; sg.fillStyle = gr; sg.fillRect(182, 8, 100, 100); sg.restore(); }
    for (const [x0, y0, w] of [[150, 52, 150], [196, 66, 120], [40, 34, 90], [250, 44, 70]]) { R(sg, x0, y0, w, 2, '1'); R(sg, x0 + 12, y0 - 1, w - 30, 1, '1'); R(sg, x0 + 8, y0 + 2, w - 20, 1, 'k'); for (let i = 0; i < w; i += 3) if (Math.abs(x0 + i - 232) < 22 && Math.abs(y0 - 58) < 20) R(sg, x0 + i, y0 - 1, 2, 1, '9'); }
  }
  if (th === 'halls') { // the long gallery's far wall: dark red damask between gilt-edged pilasters, a carved cornice, the wainscot below
    R(sg, 0, 0, 320, 240, '1');
    for (let y = 14; y < 176; y++) for (let x = 0; x < 320; x++) { const u = x % 20, v = (y - 14) % 28, d = Math.abs(u - 10) / 10 + Math.abs(v - 14) / 14, m = Math.abs(Math.sin(u / 20 * Math.PI * 2) * 5 - (v - 14) * 0.4);
      if ((d > 0.55 && d < 0.75) || (d < 0.28 && m < 2.2)) { if ((x + y) & 1) R(sg, x, y, 1, 1, 'r'); } }
    for (let x = 0; x < 320; x += 80) { R(sg, x, 14, 10, 162, 'f'); R(sg, x + 1, 14, 1, 162, 'F'); R(sg, x + 8, 14, 1, 162, 'e'); for (let y = 26; y < 170; y += 24) R(sg, x + 3, y, 4, 8, 'e'); }
    R(sg, 0, 0, 320, 10, 'f'); R(sg, 0, 10, 320, 2, 'F'); R(sg, 0, 12, 320, 2, 'e'); for (let x = 2; x < 320; x += 6) R(sg, x, 6, 3, 4, 'e'); R(sg, 0, 4, 320, 1, 'e');
    R(sg, 0, 176, 320, 64, 'f'); R(sg, 0, 176, 320, 2, 'F'); R(sg, 0, 180, 320, 1, 'e'); for (let x = 6; x < 320; x += 40) { R(sg, x, 186, 30, 40, 'e'); R(sg, x + 1, 187, 28, 38, 'f'); R(sg, x + 1, 187, 28, 1, 'F'); }
  }
  if (th === 'attic') { // under the roof: rafters rising to the ridge beam, the boards between them, the purlins across
    R(sg, 0, 0, 320, 240, '1');
    for (let x = 0; x < 320; x += 4) for (let y = 0; y < 240; y++) if (hsh(x, y >> 3) < 0.5 && (y & 1)) R(sg, x, y, 1, 1, 'f');
    for (let x = 0; x < 320; x += 4) R(sg, x, 0, 1, 240, '0');
    for (let i = -4; i < 10; i++) { const x0 = i * 48; line(sg, x0, 240, x0 + 90, 0, '0', 6); line(sg, x0 + 1, 240, x0 + 91, 0, 'e', 3); line(sg, x0 + 1, 240, x0 + 91, 0, 'F', 1); }
    for (const y of [40, 110]) { R(sg, 0, y, 320, 8, '0'); R(sg, 0, y + 1, 320, 5, 'e'); R(sg, 0, y + 1, 320, 1, 'F'); }
    R(sg, 0, 0, 320, 10, '0'); R(sg, 0, 2, 320, 5, 'e'); R(sg, 0, 2, 320, 1, 'F');
  }
  if (th === 'ferris') { // high over the park: a violet night with a glow low down from the lights below, a crescent moon
    stars(sg, 150, 170, 47); crescent(sg, 70, 46, 12, 5, -3, 'D'); for (let k = 2; k >= 1; k--) { fill(sg, k === 2 ? '2' : '3'); for (let dy = -22; dy <= 22; dy++) for (let dx = -22; dx <= 22; dx++) { const d = Math.hypot(dx, dy); if (d > 13 + (k - 1) * 4 && d < 13 + k * 5 && ((dx + dy) & 1) === 0 && Math.hypot(dx - 5, dy + 3) > 12) sg.fillRect(70 + dx, 46 + dy, 1, 1); } }
    dither(sg, 0, 196, 320, 44, 'u', 0); dither(sg, 0, 214, 320, 26, 's', 1);
  }
  if (th === 'belfry') { // the night over the town, seen from the top of the clock tower
    stars(sg, 170, 160, 31); moon(sg, 250, 52, 16);
    for (let i = 0; i < 4; i++) { const y = 40 + i * 22, x = (i * 113 + 30) % 320, w = 60 + (i * 37) % 50; fill(sg, '2'); for (let k = 0; k < w; k += 2) sg.fillRect(x + k, y + Math.round(Math.sin(k / 9 + i) * 2), 2, 1); dither(sg, x + 6, y + 2, w - 12, 2, '2', i); }
  }
  if (th === 'clock') clockSky(sg);   // inside the clock tower: copper plates, panelling, the great clock window
  if (th === 'tunnel') { for (let y = 0; y < 240; y += 8) for (let x = ((y / 8) & 1) * 8; x < 320; x += 16) { R(sg, x, y, 15, 7, '1'); R(sg, x, y, 15, 1, '2'); } }
  // far strip
  const [far, fg] = canvas(640, 240); o.far = far;
  const [mid, mg] = canvas(640, 240); o.mid = mid;
  if (th === 'midway') {
    // a big coaster lattice far away
    for (let x = 0; x < 640; x++) { const y = 140 - Math.round(Math.sin(x / 640 * Math.PI * 4) * 22 + Math.sin(x / 640 * Math.PI * 2) * 14); R(fg, x, y, 1, 2, '2'); if (x % 12 === 0) R(fg, x, y, 1, 240 - y, '2'); for (let yy = y + 18; yy < 240; yy += 22) R(fg, x, yy, 1, 1, '2'); }
    // tents
    // tents: a striped cone roof with a pennant, striped walls, a warm glow in the doorway
    const tent = (g, x, w, a, b) => {
      const top = 112, eave = 146;
      for (let y = top; y < eave; y++) { const k = (y - top) / (eave - top), ww = Math.round(w * k); for (let s = -ww; s < ww; s++) { const band = Math.floor((s / Math.max(1, ww) + 1) * 4); R(g, x + s, y, 1, 1, band & 1 ? a : b); } }
      for (let i = -w; i < w; i += 8) { R(g, x + i, eave, 8, 3, (i / 8 & 1) ? a : b); disc(g, x + i + 4, eave + 3, 3, (i / 8 & 1) ? a : b); }
      for (let i = -w + 2; i < w - 2; i += 6) R(g, x + i, eave + 4, 6, 240 - eave, (i / 6 & 1) ? '1' : 'H');
      R(g, x - 9, eave + 30, 18, 240, '0'); R(g, x - 7, eave + 32, 14, 240, 'f'); dither(g, x - 7, eave + 32, 14, 12, 'e', 0); R(g, x - 4, eave + 40, 8, 240, 'e'); dither(g, x - 4, eave + 52, 8, 40, 'n', 1);
      R(g, x, top - 12, 1, 12, '8'); R(g, x + 1, top - 12, 6, 2, 'p'); R(g, x + 1, top - 10, 4, 2, 'p');
    };
    tent(mg, 90, 46, 'r', 'H'); tent(mg, 300, 34, 'v', 'H'); tent(mg, 500, 56, 'r', '1');
    // booths with a scalloped awning and a lit counter
    const booth = (g, x) => {
      R(g, x, 166, 56, 74, '1'); R(g, x + 4, 176, 48, 16, 'n'); R(g, x + 4, 176, 48, 2, 'm');
      for (let i = 0; i < 6; i++) { R(g, x + 6 + i * 8, 182, 4, 10, 'pxCwlh'[i]); R(g, x + 6 + i * 8, 180, 4, 2, '7'); }
      R(g, x + 2, 192, 52, 3, 'e');
      for (let i = 0; i < 7; i++) { R(g, x + i * 8, 158, 8, 8, i & 1 ? 'q' : 'D'); disc(g, x + i * 8 + 4, 166, 4, i & 1 ? 'q' : 'D'); }
      R(g, x - 2, 156, 60, 2, '1');
    };
    booth(mg, 170); booth(mg, 380); booth(mg, 580);
    // lamp posts
    for (let x = 0; x < 640; x += 160) { R(mg, x + 140, 120, 2, 120, '1'); disc(mg, x + 141, 118, 3, 'm'); disc(mg, x + 141, 118, 1, 'l'); }
  } else if (th === 'mirror') {
    // mirror panes on the wall: silver frames, glass with a slanted shine
    // arched mirrors in gilt frames: the glass darkens downwards, a short gleam in the top corner says "glass"
    const arch = (g, cx, top, bot, rad, c) => { fill(g, c); for (let y = top; y < bot; y++) { const dy = top + rad - y, hw = dy > 0 ? Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy))) : rad; g.fillRect(cx - hw, y, hw * 2, 1); } };
    for (let x = 0; x < 640; x += 80) {
      const cx = x + 40;
      arch(fg, cx, 44, 172, 30, '1'); arch(fg, cx, 45, 171, 29, 'n'); arch(fg, cx, 46, 170, 28, 'm'); arch(fg, cx, 49, 167, 25, 'n'); arch(fg, cx, 50, 166, 24, '5');
      fill(fg, '4'); for (let y = 92; y < 166; y++) for (let xx = cx - 24; xx < cx + 24; xx++) if (y > 104 || ((xx + y) & 1)) fg.fillRect(xx, y, 1, 1);
      fill(fg, '3'); for (let y = 132; y < 166; y++) for (let xx = cx - 24; xx < cx + 24; xx++) if (y > 146 || ((xx + y) & 1)) fg.fillRect(xx, y, 1, 1);
      line(fg, cx - 16, 70, cx - 8, 60, '6', 2); line(fg, cx - 18, 80, cx - 14, 75, '6'); R(fg, cx - 9, 60, 1, 1, '7');
      // the crest on top and the feet
      disc(fg, cx, 40, 4, 'n'); disc(fg, cx, 40, 3, 'm'); R(fg, cx - 1, 38, 1, 1, 'l'); line(fg, cx - 10, 44, cx - 4, 40, 'm'); line(fg, cx + 10, 44, cx + 4, 40, 'm');
      R(fg, cx - 30, 170, 60, 3, 'n'); R(fg, cx - 30, 170, 60, 1, 'm');
    }
  } else if (th === 'circus') {
    // the stands: rows of seats with a crowd of glowing eyes (ghost audience)
    for (let x = 0; x < 640; x++) { const y = 150 + Math.round(Math.sin(x / 640 * Math.PI * 2) * 4); R(fg, x, y, 1, 240 - y, 'f'); }
    for (let r = 0; r < 5; r++) for (let x = (r & 1) * 6; x < 640; x += 12) { const y = 160 + r * 10; R(fg, x, y, 10, 3, 'e'); if (hsh(x, r) < 0.45) { R(fg, x + 2, y - 6, 7, 6, '1'); R(fg, x + 3, y - 4, 1, 1, '7'); R(fg, x + 6, y - 4, 1, 1, '7'); } }
    // trapeze poles and ropes
    // (the trapeze rig is drawn live in drawAmbient so the bar can swing)
  } else if (th === 'carousel') {
    // far: the garden's hedges as a dark wall clipped into balls and spirals, a little bandstand lit by a ring of bulbs
    for (let x = 0; x < 640; x++) { const y = 160 + Math.round(Math.sin(x / 37) * 2 + Math.sin(x / 11) * 1); R(fg, x, y, 1, 240 - y, 'k'); if (hsh(x, 3) < 0.3) R(fg, x, y, 1, 1, 'j'); }
    dither(fg, 0, 184, 640, 14, '1', 0); R(fg, 0, 198, 640, 42, '1'); dither(fg, 0, 198, 640, 10, 'k', 1);
    for (let x = 30; x < 640; x += 96) { if (x > 420 && x < 520) continue; R(fg, x - 1, 146, 3, 16, '1'); disc(fg, x, 140, 8, 'k'); disc(fg, x - 3, 137, 3, 'j'); disc(fg, x, 124, 5, 'k'); disc(fg, x - 2, 122, 2, 'j'); R(fg, x, 114, 1, 6, 'k'); }
    { const bx = 470; fill(fg, 'k'); fg.beginPath(); fg.arc(bx, 122, 30, Math.PI, 0); fg.fill(); R(fg, bx - 34, 121, 68, 4, '1'); R(fg, bx - 32, 150, 64, 14, '1');
      dither(fg, bx - 28, 126, 56, 24, 'f', 0); for (let i = 0; i < 6; i++) R(fg, bx - 28 + i * 11, 125, 2, 26, 'F'); R(fg, bx - 32, 149, 64, 2, 'F');
      R(fg, bx - 1, 86, 2, 8, 'F'); for (let i = 0; i < 9; i++) R(fg, bx - 32 + i * 8, 126, 1, 1, 'l'); for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) / 7 * Math.PI; R(fg, Math.round(bx + Math.cos(a) * 26), Math.round(122 + Math.sin(a) * 26), 1, 1, 'm'); } }
    // mid: a ticket booth, a balloon seller's cart, a band organ on wheels with brass pipes, lamp posts with glowing globes —
    // dark shapes in the night, lit only where a lamp, a window or the brass catches the light
    const kiosk = (g, x) => { R(g, x, 170, 34, 70, '1'); R(g, x + 2, 172, 30, 68, 'r'); for (let xx = x + 4; xx < x + 32; xx += 5) R(g, xx, 172, 1, 68, 'f'); R(g, x + 7, 182, 20, 13, '1'); R(g, x + 8, 183, 18, 11, 'n'); R(g, x + 8, 183, 18, 3, 'm'); R(g, x + 12, 186, 6, 8, '1'); R(g, x + 13, 185, 4, 3, '1'); dither(g, x + 2, 196, 30, 8, 'f', 0);
      poly(g, [[x - 5, 172], [x + 17, 152], [x + 39, 172]], '1'); poly(g, [[x - 2, 170], [x + 17, 155], [x + 36, 170]], 'r'); for (let i = 0; i < 5; i++) { R(g, x - 1 + i * 8, 170, 4, 3, i & 1 ? 'r' : 'E'); } R(g, x + 16, 146, 2, 7, 'F'); R(g, x + 18, 146, 4, 3, 'q'); };
    const organ = (g, x) => { R(g, x, 178, 56, 46, '1'); R(g, x + 2, 180, 52, 42, 'r'); R(g, x + 6, 184, 44, 22, '1'); for (let i = 0; i < 7; i++) { const h = 16 - Math.abs(i - 3) * 3; R(g, x + 8 + i * 6, 205 - h, 4, h, 'n'); R(g, x + 8 + i * 6, 205 - h, 1, h, 'm'); R(g, x + 8 + i * 6, 205 - h, 4, 1, 'l'); }
      R(g, x + 2, 210, 52, 2, 'F'); for (const wx of [x + 12, x + 44]) { disc(g, wx, 226, 8, '1'); disc(g, wx, 226, 6, 'f'); disc(g, wx, 226, 2, 'F'); for (let k = 0; k < 6; k++) line(g, wx, 226, wx + Math.cos(k) * 5, 226 + Math.sin(k) * 5, 'F'); }
      poly(g, [[x - 2, 180], [x + 28, 164], [x + 58, 180]], '1'); poly(g, [[x + 1, 179], [x + 28, 167], [x + 55, 179]], 'F'); disc(g, x + 28, 174, 3, 'n'); R(g, x + 27, 173, 1, 1, 'l'); };
    const balloons = (g, x) => { R(g, x, 210, 24, 16, '1'); R(g, x + 1, 211, 22, 14, 'H'); R(g, x + 1, 217, 22, 2, 'v'); for (const wx of [x + 5, x + 19]) disc(g, wx, 227, 4, '1'); for (let i = 0; i < 5; i++) { const bx = x + 2 + i * 5, by = 168 + (i % 2) * 7; line(g, x + 12, 210, bx, by + 5, '2'); disc(g, bx, by, 5, '1'); disc(g, bx, by, 4, 'qvAjr'[i]); R(g, bx - 2, by - 2, 1, 1, 'puzhq'[i]); } };
    kiosk(mg, 60); balloons(mg, 236); organ(mg, 360); kiosk(mg, 540);
    for (let x = 0; x < 640; x += 160) { const lx = x + 150; R(mg, lx, 138, 2, 102, '1'); R(mg, lx + 1, 138, 1, 102, 'F'); R(mg, lx - 3, 236, 8, 4, '1'); R(mg, lx - 2, 140, 6, 1, '1'); fill(mg, 'f'); for (let yy = -12; yy <= 12; yy++) for (let xx = -12; xx <= 12; xx++) { const d = Math.hypot(xx, yy); if (d > 4 && d < 12 && ((xx + yy) & 1) === 0 && (d < 8 || ((xx >> 1) + (yy >> 1) & 1))) mg.fillRect(lx + xx, 132 + yy, 1, 1); } disc(mg, lx + 1, 132, 4, '1'); disc(mg, lx + 1, 132, 3, 'D'); R(mg, lx, 131, 2, 2, '7'); R(mg, lx - 2, 128, 7, 1, '1'); }
  } else if (th === 'lake') {
    // far: the far shore: low wooded hills, willows, a lit boathouse and a little domed pavilion, all mirrored in the water
    const shore = (x) => 150 - Math.round(10 + Math.sin(x / 640 * Math.PI * 4) * 8 + Math.sin(x / 47) * 2);
    for (let x = 0; x < 640; x++) { const y = shore(x); R(fg, x, y, 1, 152 - y, '0'); if (hsh(x, 7) < 0.25) R(fg, x, y, 1, 1, '1'); }
    const willow = (x, h) => { const top = 152 - h; R(fg, x - 1, top + 6, 3, h - 6, '0'); for (let dx = -18; dx <= 18; dx++) { const ct = top + Math.round((dx * dx) / 40), len = 14 + Math.round((1 - Math.abs(dx) / 18) * 10) + (hsh(dx + x, 2) * 6 | 0); for (let k = 0; k < len; k++) { const yy = ct + k; if (yy > 151) break; R(fg, x + dx + (k > len - 5 && dx < 0 ? -1 : 0), yy, 1, 1, (k > 2 && hsh(dx + x, k) < 0.18) ? 'k' : '0'); } if (hsh(dx, x) < 0.5) R(fg, x + dx, ct, 1, 1, 'k'); } };
    for (const [x, h] of [[40, 34], [170, 28], [330, 38], [520, 30], [610, 26]]) willow(x, h);
    { const bx = 250; R(fg, bx - 30, 122, 60, 30, '0'); poly(fg, [[bx - 36, 124], [bx, 104], [bx + 36, 124]], '0'); R(fg, bx - 34, 123, 68, 2, 'f'); for (let i = 0; i < 4; i++) { R(fg, bx - 24 + i * 14, 130, 6, 8, i === 1 ? 'n' : 'm'); R(fg, bx - 24 + i * 14, 130, 6, 2, 'l'); } R(fg, bx - 12, 142, 24, 10, 'f'); R(fg, bx - 10, 144, 20, 8, '1'); }
    { const px = 440; R(fg, px - 18, 140, 36, 3, 'E'); for (let i = 0; i < 5; i++) R(fg, px - 16 + i * 8, 124, 2, 16, 'E'); fill(fg, 'E'); fg.beginPath(); fg.arc(px, 124, 20, Math.PI, 0); fg.fill(); fill(fg, '9'); fg.beginPath(); fg.arc(px + 4, 124, 16, Math.PI * 1.4, 0); fg.fill(); R(fg, px - 21, 123, 42, 2, '9'); R(fg, px, 98, 1, 6, 'E'); dither(fg, px - 14, 126, 28, 14, 'l', 0); }
    // the reflections: the shore line mirrored and broken by ripples, the lit windows as long smears
    for (let y = 152; y < 186; y++) { const d = y - 152, off = Math.round(Math.sin(y * 0.9) * (1 + d * 0.06)); for (let x = 0; x < 640; x++) { const sy = 152 - d; if (shore(x) <= sy && ((x + y) & 1) === 0 && hsh(x, y) < 0.7 - d * 0.02) R(fg, x + off, y, 1, 1, '0'); } }
    for (let i = 0; i < 4; i++) for (let d = 0; d < 22; d++) if (hsh(i, d) < 0.75 - d * 0.03) R(fg, 250 - 24 + i * 14 + Math.round(Math.sin(d) * 1.5), 154 + d, 6 - (d >> 3), 1, d < 5 ? 'n' : 'f');
    for (let d = 0; d < 26; d++) if (hsh(d, 3) < 0.7 - d * 0.025) R(fg, 440 - 16 + Math.round(Math.sin(d * 1.3)), 156 + d, 32, 1, d < 10 ? 'E' : '9');
    // mid: reeds and cattails in clumps, lily pads with white flowers, a stone lantern on a rock, mooring posts
    const reeds = (x, n) => { for (let i = 0; i < n; i++) { const rx = x + i * 3 + (i % 2), h = 26 + ((i * 7) % 13); line(mg, rx, 240, rx + ((i % 3) - 1) * 3, 240 - h, i % 3 ? 'k' : '0'); if (i % 3 === 1) { R(mg, rx + ((i % 3) - 1) * 3 - 1, 240 - h - 1, 3, 6, 'e'); R(mg, rx + ((i % 3) - 1) * 3, 240 - h - 3, 1, 2, 'k'); } } };
    for (const x of [20, 150, 300, 420, 590]) reeds(x, 9 + (x % 4));
    const lily = (x, y, w) => { fill(mg, 'k'); mg.beginPath(); mg.ellipse(x, y, w, w * 0.35, 0, 0.3, Math.PI * 2); mg.lineTo(x, y); mg.fill(); R(mg, x - w + 2, y - 1, w, 1, 'j'); };
    for (const [x, y, w] of [[90, 214, 8], [104, 220, 6], [240, 210, 9], [256, 218, 5], [370, 222, 7], [500, 212, 8], [520, 219, 6]]) { lily(x, y, w); if ((x >> 2) & 1) { R(mg, x - 2, y - 4, 5, 3, 'D'); R(mg, x - 1, y - 5, 3, 1, '7'); R(mg, x, y - 3, 1, 1, 'm'); } }
    { const sx = 470; poly(mg, [[sx - 20, 240], [sx - 14, 220], [sx + 12, 218], [sx + 22, 240]], '1'); R(mg, sx - 6, 196, 12, 4, '2'); R(mg, sx - 4, 200, 8, 8, '1'); R(mg, sx - 3, 201, 6, 5, 'n'); R(mg, sx - 2, 202, 4, 2, 'l'); poly(mg, [[sx - 10, 196], [sx, 186], [sx + 10, 196]], '2'); R(mg, sx - 3, 208, 6, 10, '2'); R(mg, sx - 7, 216, 14, 3, '2'); dither(mg, sx - 9, 194, 18, 18, 'f', 0); }
    for (const x of [60, 340, 560]) { R(mg, x, 196, 4, 44, '1'); R(mg, x + 1, 196, 1, 44, 'f'); R(mg, x - 1, 194, 6, 3, '1'); line(mg, x + 4, 204, x + 30, 214, '9'); }
  } else if (th === 'storm') {
    // far: towers of cloud with dark bellies; mid: torn scud racing by, a broken weather vane and a lightning rod mast
    // each billow: a dark belly, its body, and a rim on top lit by the glow behind the storm (brightest on the crowns)
    const billow = (g, X, Y, r, hi) => { disc(g, X + 2, Y + 4, r, '1'); disc(g, X, Y, r, hi ? '3' : '2'); disc(g, X - Math.round(r * 0.25), Y - Math.round(r * 0.25), Math.round(r * 0.7), hi ? '4' : '3');
      fill(g, hi ? '6' : '4'); for (let a2 = 0; a2 < r * 3; a2++) { const t = Math.PI * (1.1 + a2 / (r * 3) * 0.7); g.fillRect(Math.round(X + Math.cos(t) * (r - 1)), Math.round(Y + Math.sin(t) * (r - 1)), 1, 1); if (hi && a2 % 2) g.fillRect(Math.round(X + Math.cos(t) * (r - 2)), Math.round(Y + Math.sin(t) * (r - 2)), 1, 1); }
      fill(g, '1'); for (let yy = Math.round(r * 0.45); yy < r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy < r * r && ((xx + yy) & 1) === 0) g.fillRect(X + xx, Y + yy, 1, 1); };
    for (let i = 0; i < 9; i++) { const x = i * 72 + 20, top = 110 + (i * 37) % 40; for (let k = 5; k >= 0; k--) { const r = 18 + ((i + k) * 7) % 12; for (const ox of [0, 640]) billow(fg, x + ox + (k % 2 ? 10 : -10), top + k * 18, r, k < 2); } }
    R(fg, 0, 200, 640, 40, '2'); dither(fg, 0, 196, 640, 4, '2', 0);
    for (let i = 0; i < 14; i++) { const x = (i * 47) % 640, y = 140 + (i * 29) % 70, w = 40 + (i * 13) % 50; for (const ox of [0, 640]) { R(mg, x + ox, y, w, 3, '1'); R(mg, x + ox + 6, y - 2, w - 18, 2, '1'); dither(mg, x + ox - 6, y + 3, w + 10, 2, '1', 0); } }
    for (const mx of [150, 470]) { R(mg, mx, 120, 2, 120, '0'); line(mg, mx + 1, 120, mx - 20, 240, '0'); line(mg, mx + 1, 120, mx + 22, 240, '0'); R(mg, mx - 6, 118, 14, 2, '0'); R(mg, mx, 104, 1, 14, '9'); R(mg, mx - 1, 102, 3, 2, '9'); }
  } else if (th === 'pier') {
    // far: the headland across the bay with a lighthouse, the town's lights along the shore, moored boats
    for (let x = 0; x < 640; x++) { const y = 160 - Math.round(Math.max(0, Math.sin(x / 640 * Math.PI * 2 + 0.6)) * 22 + Math.sin(x / 29) * 2); if (y < 162) R(fg, x, y, 1, 164 - y, '1'); }
    { const lx = 92; R(fg, lx - 4, 112, 8, 30, '7'); for (let yy = 116; yy < 142; yy += 8) R(fg, lx - 4, yy, 8, 4, 'q'); R(fg, lx - 6, 108, 12, 4, '1'); R(fg, lx - 3, 102, 6, 6, 'l'); R(fg, lx - 4, 99, 8, 3, '1'); }
    for (let i = 0; i < 60; i++) { const x = 300 + Math.floor(hsh(i, 111) * 300), y = 156 + Math.floor(hsh(111, i) * 6); R(fg, x, y, 1, 1, i % 4 ? 'm' : 'n'); R(fg, x, y + 3, 1, 2, 'f'); }
    for (let x = 300; x < 600; x++) if (hsh(x, 9) < 0.3) R(fg, x, 160 + Math.floor(hsh(9, x) * 3), 1, 1, '1');
    for (const bx of [200, 470, 560]) { poly(fg, [[bx - 10, 170], [bx + 10, 170], [bx + 7, 174], [bx - 7, 174]], '1'); R(fg, bx, 150, 1, 20, '1'); poly(fg, [[bx + 1, 152], [bx + 9, 166], [bx + 1, 166]], '2'); R(fg, bx - 1, 168, 2, 1, 'm'); }
    // mid: the pier's stalls along the boardwalk (striped awnings, lit counters), lamp posts with paper lanterns strung
    const stall = (g, x, c1) => { R(g, x, 176, 44, 64, '1'); R(g, x + 2, 178, 40, 62, 'f'); R(g, x + 4, 186, 36, 14, 'n'); R(g, x + 4, 186, 36, 2, 'l'); for (let i = 0; i < 6; i++) R(g, x + 6 + i * 6, 190, 3, 8, 'pxmCls'[i]); R(g, x + 2, 200, 40, 3, 'e');
      for (let i = 0; i < 6; i++) { R(g, x - 2 + i * 8, 168, 8, 8, i & 1 ? c1 : 'D'); disc(g, x + 2 + i * 8, 176, 4, i & 1 ? c1 : 'D'); } R(g, x - 3, 166, 50, 2, '1'); };
    stall(mg, 60, 'q'); stall(mg, 260, 'z'); stall(mg, 470, 'q');
    for (let x = 0; x < 640; x += 100) { R(mg, x + 30, 140, 2, 100, '1'); R(mg, x + 27, 140, 8, 2, '1'); }
    for (let k = 0; k < 7; k++) { const x0 = k * 100 + 31; for (let i = 0; i <= 100; i++) { const y = 142 + Math.round(Math.sin(i / 100 * Math.PI) * 12); R(mg, x0 + i, y, 1, 1, '1'); if (i % 14 === 7) { R(mg, x0 + i - 2, y + 1, 5, 6, '1'); R(mg, x0 + i - 1, y + 2, 3, 4, 'pnq'[(i / 14 + k) % 3 | 0]); R(mg, x0 + i - 1, y + 2, 1, 2, 'l'); } } }
  } else if (th === 'stars') {
    // far: the sea of cloud below: billows lit by the moon on top, shadowed in their folds (both strips wrap at 640)
    const puffs = (g, y0, n, rmin, rmax, seed, cs) => { for (let i = 0; i < n; i++) { const x = (i / n) * 640 + hsh(i, seed) * 20, r = rmin + Math.floor(hsh(seed, i) * (rmax - rmin)), y = y0 + Math.floor(hsh(i, seed + 1) * 10); for (const ox of [0, 640, -640]) { const X = x + ox; disc(g, X, y + 3, r, cs[0]); disc(g, X + r * 0.6, y + 5, Math.round(r * 0.7), cs[0]); disc(g, X - 1, y + 1, r - 1, cs[1]); disc(g, X + r * 0.6 - 1, y + 4, Math.round(r * 0.7) - 1, cs[1]); fill(g, cs[2]); for (let a2 = 0; a2 < 40; a2++) { const t = Math.PI * (1.05 + a2 / 40 * 0.75); for (let k = 1; k <= 2; k++) g.fillRect(Math.round(X - 1 + Math.cos(t) * (r - k - 1)), Math.round(y + 1 + Math.sin(t) * (r - k - 1)), 1, 1); } } } };
    starFar(fg); puffs(fg, 186, 46, 9, 20, 81, ['2', '3', '4']); R(fg, 0, 198, 640, 42, '3'); for (let i = 0; i < 300; i++) R(fg, Math.floor(hsh(i, 82) * 640), 200 + Math.floor(hsh(82, i) * 40), 2, 1, i % 3 ? '2' : '4');
    // mid: nearer billows rolling at the foot of the trestles, bright where the moon catches them
    puffs(mg, 214, 30, 12, 26, 91, ['3', '4', '5']); R(mg, 0, 228, 640, 12, '4'); for (let i = 0; i < 120; i++) { const x = Math.floor(hsh(i, 92) * 640), y = 200 + Math.floor(hsh(92, i) * 20); R(mg, x, y, 1, 1, '6'); }
    starSigns(mg);
  } else if (th === 'ferris') {
    // far: the park far below: rows of tiny tents and rides, string lights between them, the path lamps, a dark hill line
    for (let x = 0; x < 640; x++) { const y = 186 + Math.round(Math.sin(x / 90) * 4 + Math.sin(x / 23) * 1.5); R(fg, x, y, 1, 240 - y, '1'); }
    for (let i = 0; i < 22; i++) { const x = (i * 61 + 13) % 640, w = 6 + (i % 4) * 2, top = 186 - w; for (let yy = 0; yy < w; yy++) R(fg, x - Math.round(yy * 0.8), top + yy, Math.round(yy * 1.6) + 1, 1, (i % 3) ? 'r' : 'H'); R(fg, x - w + 1, 186, w * 2 - 2, 4, '0'); R(fg, x, top - 3, 1, 3, '8'); }
    for (let i = 0; i < 120; i++) { const x = Math.floor(hsh(i, 61) * 640), y = 188 + Math.floor(hsh(61, i) * 46); R(fg, x, y, 1, 1, 'lmpxC'[i % 5]); }
    for (let k = 0; k < 10; k++) { const x0 = k * 64 + 10; for (let i = 0; i <= 40; i++) { const y = 180 + Math.round(Math.sin(i / 40 * Math.PI) * 5); if (i % 4 === 0) R(fg, x0 + i, y, 1, 1, 'ml'[(i >> 2) & 1]); } }
    // mid: drifting cloud banks at the height of the cart, lit from below in violet
    const cloud = (g, x, y, w) => { for (let i = 0; i <= w; i += 4) { const r = 4 + Math.round(Math.sin(i / w * Math.PI) * 8 + hsh(i, x) * 4); disc(g, x + i, y - r * 0.5, r, '2'); } for (let i = 4; i <= w - 4; i += 5) { const r = 3 + Math.round(Math.sin(i / w * Math.PI) * 6 + hsh(i, x + 1) * 3); disc(g, x + i - 1, y - r * 0.5 - 2, r, '3'); } for (let i = 0; i <= w; i += 3) { const r = 2 + Math.round(Math.sin(i / w * Math.PI) * 3); R(g, x + i, y + 1, 3, 2, 'H'); if (hsh(i, y) < 0.4) R(g, x + i, y - r - 8 + Math.round(Math.sin(i / 9) * 2), 2, 1, '4'); } dither(g, x - 4, y + 3, w + 8, 3, 'H', 0); };
    cloud(mg, 40, 128, 110); cloud(mg, 300, 104, 70); cloud(mg, 470, 140, 130); cloud(mg, 220, 160, 50);
  } else if (th === 'belfry') {
    belfryFar(fg); belfryMid(mg);
  } else if (th === 'clock') {
    clockFar(fg); clockMid(mg);
  } else if (th === 'tunnel') {
    for (let x = 0; x < 640; x += 64) { for (let y = 0; y < 240; y++) R(fg, x + Math.round(Math.sin(y / 40) * 3), y, 6, 1, '1'); R(fg, x + 2, 0, 2, 240, '2'); }
    for (let x = 20; x < 640; x += 150) { disc(mg, x, 90, 9, '1'); disc(mg, x - 3, 88, 2, '2'); disc(mg, x + 3, 88, 2, '2'); R(mg, x - 3, 94, 6, 1, '2'); }
  } else if (th === 'grave') {
    // far: the cemetery hill against the sky: a crooked chapel with a lit rose window, cypresses like dark flames along
    // the ridge, rows of little crosses and a mausoleum or two, the ridge edged where the moon catches it
    const hill = x => 148 - Math.round(Math.max(0, Math.sin(x / 640 * Math.PI * 2 + 0.3)) * 20 + Math.sin(x / 640 * Math.PI * 6) * 5 + Math.sin(x / 37) * 1.5);
    for (let x = 0; x < 640; x++) { const y = hill(x); R(fg, x, y, 1, 240 - y, '1'); R(fg, x, y, 1, 1, 'j'); if (x % 3 === 0) R(fg, x, y + 1, 1, 1, 'k'); }
    const cypress = (x, h) => { const y0 = hill(x); for (let yy = 0; yy < h; yy++) { const w = Math.round(Math.sin(Math.min(1, yy / h * 1.15) * Math.PI) * (h / 9) + 1); R(fg, x - w, y0 - h + yy, w * 2 + 1, 1, '0'); if (yy > 2 && yy % 3 === 0) R(fg, x - w, y0 - h + yy, 1, 1, 'k'); } };
    for (const [x, h] of [[40, 34], [52, 26], [180, 40], [196, 30], [300, 22], [520, 38], [534, 28], [600, 30]]) cypress(x, h);
    { const cx0 = 410, y0 = hill(cx0); R(fg, cx0 - 26, y0 - 34, 52, 36, '0'); poly(fg, [[cx0 - 30, y0 - 34], [cx0, y0 - 52], [cx0 + 30, y0 - 34]], '0'); R(fg, cx0 + 14, y0 - 76, 14, 44, '0'); poly(fg, [[cx0 + 12, y0 - 76], [cx0 + 21, y0 - 100], [cx0 + 30, y0 - 76]], '0');
      R(fg, cx0 + 20, y0 - 110, 2, 12, '0'); R(fg, cx0 + 16, y0 - 106, 10, 2, '0'); disc(fg, cx0 - 4, y0 - 24, 7, '1'); disc(fg, cx0 - 4, y0 - 24, 6, 'n'); for (let a = 0; a < 8; a++) line(fg, cx0 - 4, y0 - 24, cx0 - 4 + Math.cos(a * 0.785) * 6, y0 - 24 + Math.sin(a * 0.785) * 6, 'e'); disc(fg, cx0 - 4, y0 - 24, 2, 'l');
      R(fg, cx0 + 19, y0 - 66, 4, 8, 'n'); R(fg, cx0 + 20, y0 - 65, 2, 3, 'l'); R(fg, cx0 + 6, y0 - 14, 6, 14, 'f'); for (let i = 0; i < 3; i++) R(fg, cx0 - 22 + i * 9, y0 - 18, 3, 8, i === 1 ? 'e' : 'f'); }
    for (const x0 of [90, 250, 470, 570]) for (let i = 0; i < 7; i++) { const x = x0 + i * 9, y = hill(x); R(fg, x, y - 7, 1, 7, '0'); R(fg, x - 2, y - 5, 5, 1, '0'); }
    for (const x of [130, 330]) { const y = hill(x); R(fg, x - 10, y - 16, 20, 16, '0'); poly(fg, [[x - 12, y - 16], [x, y - 23], [x + 12, y - 16]], '0'); R(fg, x - 3, y - 11, 6, 11, 'k'); }
    // mid: the garden of graves: a pillared mausoleum with a weeping angel on its roof, a weeping willow, an iron
    // fence with spear-tipped posts, old stones of every shape (moonlit on the left, mossy at the foot), clipped
    // yews, and lamp posts burning with a cold green flame
    R(mg, 0, 214, 640, 26, 'k'); for (let x = 0; x < 640; x += 2) { const h = 1 + Math.floor(hsh(x, 141) * 4); R(mg, x, 214 - h, 1, h, hsh(141, x) < 0.5 ? 'j' : 'k'); }
    const stone = (g, x, k) => { const y = 214;
      if (k === 0) { R(g, x, y - 22, 14, 22, '1'); R(g, x + 1, y - 20, 12, 20, '9'); disc(g, x + 7, y - 20, 6, '1'); disc(g, x + 7, y - 20, 5, '9'); R(g, x + 1, y - 20, 2, 20, '8'); R(g, x + 4, y - 14, 6, 1, '1'); R(g, x + 4, y - 11, 6, 1, '1'); R(g, x + 6, y - 22, 2, 4, '1'); R(g, x + 5, y - 21, 4, 1, '1'); }
      else if (k === 1) { R(g, x + 5, y - 30, 4, 30, '1'); R(g, x - 1, y - 24, 16, 4, '1'); R(g, x + 6, y - 29, 2, 29, '9'); R(g, x, y - 23, 14, 2, '9'); R(g, x + 6, y - 29, 1, 29, '8'); R(g, x, y - 23, 14, 1, '8'); }
      else if (k === 2) { poly(g, [[x + 2, y], [x + 5, y - 38], [x + 9, y - 38], [x + 12, y]], '1'); poly(g, [[x + 3, y], [x + 6, y - 36], [x + 8, y - 36], [x + 11, y]], '9'); R(g, x + 6, y - 36, 1, 36, '8'); poly(g, [[x + 5, y - 38], [x + 7, y - 43], [x + 9, y - 38]], '8'); R(g, x, y - 4, 14, 4, '1'); }
      else { R(g, x - 2, y - 14, 18, 14, '1'); R(g, x - 1, y - 13, 16, 13, '9'); poly(g, [[x - 2, y - 14], [x + 7, y - 20], [x + 16, y - 14]], '1'); poly(g, [[x, y - 14], [x + 7, y - 18], [x + 14, y - 14]], '8'); R(g, x - 1, y - 13, 2, 13, '8'); R(g, x + 4, y - 9, 6, 1, '1'); }
      fill(g, 'i'); for (let i = 0; i < 9; i++) g.fillRect(x + Math.floor(hsh(i, x) * 14), y - 1 - Math.floor(hsh(x, i) * 6), 1, 1); };
    const fence = (g, x0, x1) => { R(g, x0, 190, x1 - x0, 1, '0'); R(g, x0, 206, x1 - x0, 1, '0'); for (let x = x0; x <= x1; x += 6) { R(g, x, 186, 1, 28, '0'); poly(g, [[x - 1, 187], [x, 182], [x + 2, 187]], '0'); R(g, x, 184, 1, 1, '9'); } for (const x of [x0, x1]) { R(g, x - 2, 178, 5, 36, '0'); disc(g, x, 176, 3, '0'); R(g, x - 1, 175, 1, 1, '9'); } };
    const yew = (g, x, r) => { disc(g, x + 1, 214 - r + 1, r, '0'); disc(g, x, 214 - r, r, 'j'); disc(g, x - 2, 214 - r - 2, r - 3, 'i'); for (let i = 0; i < 12; i++) R(g, x - r + Math.floor(hsh(i, x) * r * 2), 214 - r * 2 + Math.floor(hsh(x, i) * r * 2), 1, 1, 'k'); };
    const lamp = (g, x) => { R(g, x, 150, 2, 64, '0'); R(g, x - 3, 210, 8, 4, '0'); R(g, x - 4, 146, 10, 2, '0'); R(g, x - 3, 136, 8, 10, '0'); R(g, x - 2, 137, 6, 8, 'C'); R(g, x - 1, 139, 4, 5, 'B'); R(g, x, 140, 2, 3, '7'); poly(g, [[x - 5, 136], [x + 1, 130], [x + 7, 136]], '0');
      fill(g, 'C'); for (let dy = -16; dy <= 16; dy++) for (let dx = -16; dx <= 16; dx++) { const d = Math.hypot(dx, dy); if (d > 7 && d < 16 && ((dx + dy) & 1) === 0 && (((dx >> 1) + dy) & 1) === 0 && d < 9 + hsh(dx, dy) * 7) g.fillRect(x + 1 + dx, 141 + dy, 1, 1); } };
    const willow = (g, x) => { R(g, x - 3, 140, 7, 74, '1'); R(g, x - 2, 140, 2, 74, 'f'); line(g, x, 150, x - 24, 128, '1', 3); line(g, x, 146, x + 26, 126, '1', 3); line(g, x, 142, x + 4, 116, '1', 3);
      for (let i = 0; i < 40; i++) { const sx = x - 44 + i * 2.2, top = 118 + Math.round(Math.abs(i - 20) * 0.6 + hsh(i, 5) * 6), len = 34 + Math.floor(hsh(5, i) * 40); for (let yy = 0; yy < len; yy++) R(g, Math.round(sx + Math.sin(yy / 14) * 2), top + yy, 1, 1, yy < 4 ? 'i' : i % 3 ? 'j' : 'k'); } };
    const mausoleum = (g, x) => { R(g, x - 6, 208, 76, 6, '1'); R(g, x - 6, 208, 76, 1, '8'); R(g, x - 2, 202, 68, 6, '9'); R(g, x - 2, 202, 68, 1, '8'); R(g, x, 152, 64, 50, '1'); R(g, x + 2, 154, 60, 48, '9');
      for (const c of [4, 16, 42, 54]) { R(g, x + c, 158, 6, 44, '8'); R(g, x + c + 4, 158, 2, 44, '9'); R(g, x + c - 1, 156, 8, 3, 'E'); R(g, x + c - 1, 199, 8, 3, 'E'); }
      R(g, x + 24, 166, 16, 36, '0'); disc(g, x + 32, 166, 8, '0'); for (let i = 0; i < 4; i++) R(g, x + 26 + i * 4, 160, 1, 42, '9'); R(g, x + 24, 180, 16, 1, '9'); R(g, x + 31, 188, 2, 2, 'm');
      poly(g, [[x - 4, 152], [x + 32, 132], [x + 68, 152]], '1'); poly(g, [[x, 151], [x + 32, 135], [x + 64, 151]], '9'); poly(g, [[x, 151], [x + 32, 135], [x + 32, 151]], '8'); R(g, x - 4, 150, 72, 3, 'E'); disc(g, x + 32, 145, 4, '1'); disc(g, x + 32, 145, 3, '9');
      // the angel: head bowed into its hands, wings folded high behind
      const ax = x + 32, ay = 132; poly(g, [[ax - 3, ay], [ax - 14, ay - 26], [ax - 8, ay - 30], [ax - 2, ay - 12]], '9'); poly(g, [[ax + 3, ay], [ax + 14, ay - 26], [ax + 8, ay - 30], [ax + 2, ay - 12]], '8');
      for (let i = 0; i < 4; i++) { R(g, ax - 12 + i * 2, ay - 24 + i * 5, 1, 3, 'E'); R(g, ax + 11 - i * 2, ay - 24 + i * 5, 1, 3, '9'); }
      poly(g, [[ax - 5, ay], [ax - 3, ay - 16], [ax + 3, ay - 16], [ax + 5, ay]], 'E'); R(g, ax - 2, ay - 15, 2, 15, 'D'); disc(g, ax, ay - 19, 3, 'E'); R(g, ax - 2, ay - 21, 2, 2, 'D'); R(g, ax - 2, ay - 17, 5, 3, '8'); };
    mausoleum(mg, 60); willow(mg, 300); fence(mg, 150, 250); fence(mg, 380, 470);
    yew(mg, 140, 9); yew(mg, 262, 8); yew(mg, 486, 10); lamp(mg, 30); lamp(mg, 360); lamp(mg, 600);
    [[160, 0], [184, 1], [206, 3], [232, 2], [394, 1], [414, 0], [440, 3], [500, 2], [520, 0], [548, 1], [576, 3], [620, 0]].forEach(([x, k]) => stone(mg, x, k));
  } else if (th === 'halls') {
    // far: tall arched windows down the gallery, the moon and the night garden through the panes, red velvet curtains
    // drawn back with gold tassels
    const win = (g, x) => { const y0 = 52, w = 44, h = 110; R(g, x - 4, y0 - 4, w + 8, h + 8, '1'); R(g, x - 3, y0 - 3, w + 6, h + 6, 'F'); fill(g, 'F'); g.beginPath(); g.arc(x + w / 2, y0, w / 2 + 3, Math.PI, 0); g.fill(); fill(g, '1'); g.beginPath(); g.arc(x + w / 2, y0, w / 2 + 4, Math.PI, 0); g.lineWidth = 1; g.strokeStyle = PAL['1']; g.stroke();
      fill(g, 'I'); g.beginPath(); g.arc(x + w / 2, y0, w / 2, Math.PI, 0); g.fill(); R(g, x, y0, w, h, 'I'); for (let yy = y0 + 40; yy < y0 + h; yy++) R(g, x, yy, w, 1, yy > y0 + 80 ? 'k' : (yy & 1) ? 'H' : 'I');
      disc(g, x + 30, y0 + 4, 7, 'E'); disc(g, x + 29, y0 + 3, 6, 'D'); for (let i = 0; i < 12; i++) R(g, x + 3 + (i * 37) % (w - 6), y0 - 14 + (i * 23) % 40, 1, 1, '5');
      for (let xx = x; xx < x + w; xx += 3) { const t = Math.sin(xx / 7) * 4; R(g, xx, Math.round(y0 + 84 + t), 3, h - 84 - Math.round(t), '0'); }
      R(g, x + w / 2 - 1, y0 - w / 2, 2, h + w / 2, '1'); for (let yy = y0 + 4; yy < y0 + h; yy += 22) R(g, x, yy, w, 2, '1'); R(g, x + w / 4 - 1, y0, 1, h, '1'); R(g, x + w * 3 / 4, y0, 1, h, '1');
      R(g, x - 6, y0 + h + 2, w + 12, 4, 'F'); R(g, x - 6, y0 + h + 2, w + 12, 1, 'E');
      for (const [cx0, d] of [[x - 6, 1], [x + w + 6, -1]]) { for (let yy = y0 - 26; yy < y0 + h + 6; yy++) { const tie = y0 + 70, pull = yy < tie ? (yy - y0 + 26) / (tie - y0 + 26) : 1 - (yy - tie) / 60, wd = Math.round(8 + pull * 10); for (let k = 0; k < wd; k++) R(g, cx0 + d * k - (d < 0 ? 1 : 0), yy, 1, 1, (k + (yy >> 3)) % 4 === 0 ? 'r' : k === wd - 1 ? '1' : 'q'); }
        R(g, cx0 + d * 10 - 3, y0 + 68, 6, 4, 'm'); R(g, cx0 + d * 10 - 1, y0 + 72, 2, 8, 'n'); }
      R(g, x - 14, y0 - 30, w + 28, 5, 'F'); R(g, x - 14, y0 - 30, w + 28, 1, 'l'); disc(g, x - 14, y0 - 28, 3, 'm'); disc(g, x + w + 14, y0 - 28, 3, 'm'); };
    for (const x of [60, 220, 380, 540]) win(fg, x);
    // mid: portraits in heavy gilt frames (their eyes are drawn live, and follow the cart), suits of armour with
    // halberds, marble busts on pedestals, side tables with candelabra, and a red runner down the gallery floor
    R(mg, 0, 214, 640, 26, 'r'); R(mg, 0, 214, 640, 2, 'm'); R(mg, 0, 218, 640, 1, 'n'); for (let x = 0; x < 640; x += 8) R(mg, x + 2, 222, 4, 1, 'q');
    const frame = (g, x, y, w, h) => { R(g, x - 5, y - 5, w + 10, h + 10, '1'); R(g, x - 4, y - 4, w + 8, h + 8, 'n'); R(g, x - 3, y - 3, w + 6, h + 6, 'm'); R(g, x - 2, y - 2, w + 4, h + 4, 'F'); R(g, x - 4, y - 4, w + 8, 1, 'l'); R(g, x - 4, y - 4, 1, h + 8, 'l');
      for (let i = 0; i < w + 8; i += 4) { R(g, x - 4 + i, y - 4, 2, 1, 'n'); R(g, x - 4 + i, y + h + 3, 2, 1, 'n'); } for (const [cx0, cy0] of [[x - 4, y - 4], [x + w + 3, y - 4], [x - 4, y + h + 3], [x + w + 3, y + h + 3]]) disc(g, cx0, cy0, 2, 'm'); R(g, x, y, w, h, '1'); };
    const lady = (g, x, y) => { frame(g, x, y, 34, 44); R(g, x, y, 34, 44, 'A'); dither(g, x, y, 34, 44, '1', 0); disc(g, x + 17, y + 6, 10, 'f'); disc(g, x + 17, y + 2, 7, 'e'); R(g, x + 9, y + 36, 16, 8, 'u'); poly(g, [[x + 6, y + 44], [x + 11, y + 32], [x + 23, y + 32], [x + 28, y + 44]], 'u'); R(g, x + 14, y + 26, 6, 7, 'b'); disc(g, x + 17, y + 18, 7, 'b'); R(g, x + 10, y + 12, 14, 4, 'f'); R(g, x + 10, y + 12, 3, 12, 'f'); R(g, x + 21, y + 12, 3, 12, 'f'); R(g, x + 15, y + 24, 4, 1, 'q'); R(g, x + 13, y + 32, 8, 1, 'D'); for (let i = 0; i < 4; i++) R(g, x + 13 + i * 2, y + 33, 1, 1, 'D'); };
    const lord = (g, x, y) => { frame(g, x, y, 34, 44); R(g, x, y, 34, 44, 'j'); dither(g, x, y, 34, 44, '1', 1); poly(g, [[x + 2, y + 44], [x + 8, y + 30], [x + 26, y + 30], [x + 32, y + 44]], '1'); R(g, x + 14, y + 30, 6, 14, 'D'); R(g, x + 16, y + 32, 2, 8, 'q'); disc(g, x + 17, y + 18, 8, 'b'); R(g, x + 9, y + 9, 16, 5, '9'); R(g, x + 9, y + 9, 3, 10, '9'); R(g, x + 22, y + 9, 3, 10, '9'); R(g, x + 12, y + 23, 10, 2, '8'); R(g, x + 10, y + 22, 3, 2, '8'); R(g, x + 21, y + 22, 3, 2, '8'); R(g, x + 15, y + 26, 4, 1, 'd'); R(g, x + 11, y + 14, 4, 1, '9'); R(g, x + 19, y + 14, 4, 1, '9'); };
    const elder = (g, x, y) => { frame(g, x, y, 30, 38); R(g, x, y, 30, 38, 'f'); dither(g, x, y, 30, 38, '1', 0); poly(g, [[x + 1, y + 38], [x + 6, y + 27], [x + 24, y + 27], [x + 29, y + 38]], 'v'); disc(g, x + 15, y + 16, 8, 'a'); R(g, x + 8, y + 18, 14, 8, 'E'); R(g, x + 10, y + 26, 10, 4, 'E'); R(g, x + 9, y + 8, 12, 3, 'E'); R(g, x + 13, y + 21, 4, 1, 'e'); };
    const hound = (g, x, y) => { frame(g, x, y, 40, 30); R(g, x, y, 40, 30, 'k'); dither(g, x, y, 40, 30, '1', 1); R(g, x + 6, y + 14, 22, 10, 'F'); R(g, x + 8, y + 24, 3, 6, 'F'); R(g, x + 22, y + 24, 3, 6, 'F'); R(g, x + 26, y + 8, 10, 9, 'F'); R(g, x + 34, y + 12, 5, 4, 'F'); R(g, x + 26, y + 7, 3, 8, 'e'); R(g, x + 38, y + 13, 1, 1, '0'); R(g, x + 3, y + 12, 4, 2, 'F'); };
    const armour = (g, x) => { const y = 214; R(g, x - 8, y - 6, 18, 6, '1'); R(g, x - 7, y - 5, 16, 4, 'F'); R(g, x - 4, y - 30, 3, 24, '9'); R(g, x + 2, y - 30, 3, 24, '9'); R(g, x - 4, y - 30, 1, 24, '8'); R(g, x - 5, y - 8, 4, 2, '8'); R(g, x + 2, y - 8, 4, 2, '8');
      poly(g, [[x - 7, y - 30], [x - 8, y - 50], [x + 9, y - 50], [x + 8, y - 30]], '9'); R(g, x - 6, y - 50, 3, 20, '8'); R(g, x - 7, y - 34, 16, 3, '8'); R(g, x - 12, y - 52, 6, 6, '9'); R(g, x + 7, y - 52, 6, 6, '9'); R(g, x - 12, y - 52, 6, 1, 'E'); R(g, x - 12, y - 46, 3, 14, '9'); R(g, x + 10, y - 46, 3, 14, '9');
      disc(g, x, y - 58, 6, '9'); R(g, x - 6, y - 58, 13, 6, '9'); R(g, x - 4, y - 59, 9, 2, '1'); R(g, x - 3, y - 60, 7, 1, '1'); R(g, x - 5, y - 62, 3, 3, '8'); R(g, x - 1, y - 66, 3, 4, 'q'); R(g, x, y - 69, 2, 3, 'q');
      R(g, x + 12, y - 92, 2, 92, 'F'); poly(g, [[x + 13, y - 100], [x + 10, y - 92], [x + 16, y - 92]], '8'); poly(g, [[x + 14, y - 90], [x + 22, y - 86], [x + 14, y - 80]], '8'); R(g, x + 9, y - 88, 3, 4, '8'); };
    const bust = (g, x) => { const y = 214; R(g, x - 6, y - 40, 12, 40, '8'); R(g, x - 6, y - 40, 3, 40, 'E'); R(g, x - 8, y - 42, 16, 3, 'E'); R(g, x - 8, y - 3, 16, 3, 'E'); poly(g, [[x - 9, y - 42], [x - 6, y - 50], [x + 6, y - 50], [x + 9, y - 42]], 'E'); disc(g, x, y - 56, 6, 'E'); R(g, x - 6, y - 56, 3, 6, 'D'); R(g, x - 3, y - 57, 2, 1, '8'); R(g, x + 2, y - 57, 2, 1, '8'); R(g, x - 5, y - 63, 10, 3, '8'); };
    const table = (g, x) => { const y = 214; R(g, x - 16, y - 30, 32, 4, '1'); R(g, x - 15, y - 29, 30, 2, 'e'); R(g, x - 15, y - 29, 30, 1, 'F'); for (const lx of [x - 13, x + 11]) { R(g, lx, y - 26, 2, 26, 'f'); R(g, lx - 1, y - 2, 4, 2, 'F'); } R(g, x - 14, y - 26, 28, 5, 'f');
      R(g, x - 1, y - 48, 2, 18, 'n'); R(g, x - 4, y - 32, 8, 2, 'm'); for (const dx of [-8, 0, 8]) { R(g, x + dx - 1, y - 52 + (dx ? 4 : 0), 3, 3, 'm'); R(g, x + dx, y - 58 + (dx ? 4 : 0), 1, 6, 'D'); } R(g, x - 8, y - 46, 16, 2, 'n'); };
    lady(mg, 40, 112); lord(mg, 210, 112); elder(mg, 420, 116); hound(mg, 540, 120);
    armour(mg, 130); armour(mg, 330); bust(mg, 480); bust(mg, 610); table(mg, 270); table(mg, 590); table(mg, 30);
  } else if (th === 'attic') {
    // far: round windows in the gable ends, the storm outside them, and the clutter piled under the eaves in silhouette
    // (trunks, stacked chairs, a dressmaker's dummy, a cradle); the windows' light is opened in the dark (drawDark)
    const rwin = (g, x, y) => { disc(g, x, y, 22, '0'); disc(g, x, y, 20, 'F'); disc(g, x, y, 18, '1'); disc(g, x, y, 16, 'A'); for (let yy = -16; yy <= 16; yy++) if (yy > 2) { const w = Math.floor(Math.sqrt(256 - yy * yy)); R(g, x - w, y + yy, w * 2 + 1, 1, yy > 9 ? 'k' : '2'); }
      disc(g, x - 6, y - 6, 5, 'E'); disc(g, x - 7, y - 7, 4, 'D'); R(g, x - 16, y - 1, 33, 2, '1'); R(g, x - 1, y - 16, 2, 33, '1'); for (let a = 0; a < 8; a++) line(g, x, y, x + Math.cos(a * 0.785) * 16, y + Math.sin(a * 0.785) * 16, '1'); disc(g, x, y, 3, '1');
      for (let i = 0; i < 9; i++) line(g, x - 12 + i * 3, y - 12 + (i * 7) % 8, x - 14 + i * 3, y - 6 + (i * 7) % 8, '5'); };
    rwin(fg, 120, 80); rwin(fg, 440, 80);
    const pile = (g, x, h) => { for (let i = 0; i < 3; i++) { const w = 30 - i * 6, y = 214 - (i + 1) * h; R(g, x - w / 2 + i * 3, y, w, h, '0'); R(g, x - w / 2 + i * 3, y, w, 1, 'f'); R(g, x - w / 2 + i * 3 + 2, y + 3, 2, 2, 'F'); } };
    pile(fg, 40, 10); pile(fg, 260, 12); pile(fg, 560, 9);
    for (const x of [190, 360]) { R(fg, x, 160, 2, 54, '0'); R(fg, x + 14, 160, 2, 54, '0'); R(fg, x, 186, 16, 3, '0'); R(fg, x, 160, 16, 2, '0'); R(fg, x + 2, 144, 2, 18, '0'); R(fg, x + 12, 144, 2, 18, '0'); R(fg, x + 2, 144, 12, 2, '0'); R(fg, x + 3, 132, 2, 14, '0'); R(fg, x + 11, 132, 2, 14, '0'); }
    { const x = 500; R(fg, x - 1, 170, 2, 44, '0'); R(fg, x - 6, 212, 12, 2, '0'); poly(fg, [[x - 8, 170], [x - 10, 150], [x - 6, 130], [x + 6, 130], [x + 10, 150], [x + 8, 170]], '0'); disc(fg, x, 128, 4, '0'); }
    // mid: the attic's lumber, under dust sheets and cobwebs: sheeted chairs and a sheeted wardrobe, a rocking horse
    // (drawn live: it rocks), a dressmaker's dummy with a dress pinned on it, a birdcage, old trunks with straps, a
    // stack of framed canvases, and a broom
    R(mg, 0, 214, 640, 26, 'e'); for (let x = 0; x < 640; x += 12) { R(mg, x, 214, 1, 26, 'f'); R(mg, x + 4, 216 + (x * 7) % 18, 2, 1, 'F'); } R(mg, 0, 214, 640, 1, 'F');
    const sheet = (g, x, w, h) => { const y = 214; poly(g, [[x - 2, y], [x, y - h + 6], [x + 6, y - h], [x + w - 6, y - h], [x + w, y - h + 6], [x + w + 2, y]], '9'); R(g, x + 2, y - h + 2, 3, h - 4, '8'); for (let i = 0; i < 4; i++) line(g, x + 8 + i * (w - 16) / 3, y - h + 6, x + 4 + i * (w - 8) / 3, y, i & 1 ? '8' : '1');
      for (let i = 0; i < w + 4; i += 4) R(g, x - 2 + i, y - 2 + ((i >> 2) & 1), 3, 2, '1'); R(g, x + 6, y - h, w - 12, 1, 'E'); };
    const dummy = (g, x) => { const y = 214; R(g, x - 1, y - 40, 2, 40, 'f'); R(g, x - 8, y - 2, 16, 2, 'f'); poly(g, [[x - 7, y - 40], [x - 9, y - 58], [x - 6, y - 70], [x + 6, y - 70], [x + 9, y - 58], [x + 7, y - 40]], 'F'); disc(g, x, y - 73, 3, 'f');
      poly(g, [[x - 6, y - 62], [x + 6, y - 62], [x + 14, y - 26], [x - 14, y - 26]], 'v'); R(g, x - 6, y - 62, 12, 3, 'u'); for (let i = 0; i < 5; i++) R(g, x - 12 + i * 6, y - 30, 2, 4, 'u'); R(g, x - 4, y - 50, 1, 20, 'H'); R(g, x + 4, y - 48, 1, 18, 'H'); };
    const trunk = (g, x, w) => { const y = 214; R(g, x, y - 20, w, 20, '1'); R(g, x + 1, y - 19, w - 2, 18, 'e'); fill(g, 'e'); g.beginPath(); g.ellipse(x + w / 2, y - 20, w / 2, 6, 0, Math.PI, 0); g.fill(); R(g, x + 1, y - 20, w - 2, 1, 'F'); for (const sx of [x + 6, x + w - 9]) R(g, sx, y - 25, 3, 25, 'f'); R(g, x + w / 2 - 2, y - 14, 4, 4, 'm'); R(g, x, y - 10, w, 1, 'f'); };
    const cage = (g, x) => { const y = 154; R(g, x, y - 30, 1, 30, '9'); disc(g, x, y + 2, 2, '9'); for (let i = -8; i <= 8; i += 3) { line(g, x, y + 2, x + i, y + 10, '9'); R(g, x + i, y + 10, 1, 18, '9'); } R(g, x - 9, y + 28, 19, 2, '9'); R(g, x - 4, y + 18, 9, 1, 'F'); };
    const canv = (g, x) => { for (let i = 0; i < 4; i++) { const w = 26 - i * 2, h = 34 - i * 3, xx = x + i * 5; R(g, xx, 214 - h, w, h, i & 1 ? 'F' : 'e'); R(g, xx + 2, 214 - h + 2, w - 4, h - 4, ['A', 'j', 'r', 'H'][i]); R(g, xx + 2, 214 - h + 2, w - 4, 1, '1'); } };
    const broom = (g, x) => { line(g, x, 214 - 6, x + 18, 214 - 70, 'F', 2); poly(g, [[x - 6, 214], [x - 2, 200], [x + 4, 202], [x + 6, 214]], 'n'); for (let i = 0; i < 5; i++) R(g, x - 4 + i * 2, 204, 1, 10, 'e'); };
    sheet(mg, 20, 40, 40); sheet(mg, 140, 30, 64); sheet(mg, 330, 56, 30); sheet(mg, 470, 34, 44); dummy(mg, 110); dummy(mg, 610); trunk(mg, 200, 40); trunk(mg, 410, 34); trunk(mg, 540, 46); cage(mg, 260); cage(mg, 520); canv(mg, 280); broom(mg, 395);
    // cobwebs in the corners where the rafters meet the purlin
    const web = (g, x, y, r) => { for (let a = 0; a < 5; a++) line(g, x, y, x + Math.cos(a * 0.39) * r, y + Math.sin(a * 0.39) * r, '8'); for (let k = 1; k <= 3; k++) for (let a = 0; a < 4; a++) line(g, x + Math.cos(a * 0.39) * r * k / 3.4, y + Math.sin(a * 0.39) * r * k / 3.4, x + Math.cos((a + 1) * 0.39) * r * k / 3.4, y + Math.sin((a + 1) * 0.39) * r * k / 3.4, '9'); };
    for (const x of [50, 230, 430, 600]) web(mg, x, 108, 22);
  } else if (th === 'manor') {
    manorFar(fg); manorMid(mg);
  }
  if (th === 'halls') {   // the gallery by night: the wall and the windows sink into the dark, the near props a little less (こあ 2026-12-16「背景が明るい」)
    for (const [cv, a0, a1] of [[o.sky, 0.42, 0.5], [o.far, 0.34, 0.42], [o.mid, 0.16, 0.24]]) { const g = cv.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, rgba('0', a0)); gr.addColorStop(0.6, rgba('1', a0 * 0.8)); gr.addColorStop(1, rgba('0', a1)); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); g.restore(); }
    { const g = o.far.getContext('2d'); for (const x of [60, 220, 380, 540]) { disc(g, x + 30, 56, 7, 'E'); disc(g, x + 29, 55, 6, 'D'); } }   // (the moons stay bright)
  }
  return o;
}

/* ================= the game ================= */
const G = {
  id: 'ghost', name: 'GHOST TRAIN', screen: 'yoko', w: SW, h: SH, color: '#7ee8ff',
  arcadeCont: true,   // ARCADE continues as NORMAL does (こあ 2026-12-16; the test mode's warning, service.js)
  music: window.GhostMusic,
  padLabels: { a: 'jump', b: 'gLight' },
  get cab() { return window.GHOST_CAB || null; },   // cab/cabinet.js loads after this file
  i18n: {
    ja: { gLight: 'ライト', gAim: 'ライトの向き・分岐', gSpeed: 'ブレーキ・加速', gTut1: "→で加速、←でブレーキ。駅までトロッコで走ろう！", gTut2: "切れたレールは{J}でジャンプ！長押しで高く跳べる。", gTut3: "{F}を押すとライトがつく。おばけを照らし続けてつかまえよう！", gTut4: "↑↓でライトの向きが変わる。上と下のおばけもつかまえよう！", gTut5: "ライトを消さずに続けてつかまえると得点が倍々！3匹まとめてねらおう。", gTut6: "電池が減ると光が短くなる。電池を拾ってパワーを回復しよう！", gTut7: "分かれ道は↑↓で選べる。↑を押して上の道を通ろう！", gTut8: "ピーカブーは光の中でしか見えない。ライトで照らして探し出そう！", gTut9: "ボルトンはレールの上で跳ねる。{J}でよけるか、照らしてつかまえよう。", gTut10: "これで準備OK！おばけをつかまえながら駅まで走りきろう！" },
    en: { gLight: 'Light', gAim: 'Aim the light · pick the route', gSpeed: 'Brake · speed up', gTut1: "Ride with → to speed up and ← to brake. Roll on to the station!", gTut2: "Jump the broken rails with {J}. Hold it to jump higher.", gTut3: "Hold {F} for the light. Keep a ghost in the beam to catch it!", gTut4: "↑ and ↓ swing the light. Catch the high and low ghosts too!", gTut5: "Keep the light on to catch several in a row: x2, x4, x8! Catch 3 in one beam.", gTut6: "A weak battery means a short beam. Grab batteries to power up!", gTut7: "At a fork, ↑ or ↓ picks the track. Hold ↑ to take the high road!", gTut8: "Peekaboo only shows in the light. Sweep the beam to find it!", gTut9: "Boltons hop on the track. Jump over them with {J}, or catch them!", gTut10: "All set! Catch ghosts and ride all the way to the station!" },
    zh: { gLight: '手电筒', gAim: '手电筒方向・选择路线', gSpeed: '刹车・加速', gTut1: "按→加速，按←刹车。坐着矿车跑到车站吧！", gTut2: "断掉的轨道按{J}跳过去！按住可以跳得更高。", gTut3: "按住{F}打开手电筒。一直照住幽灵就能抓住它！", gTut4: "↑↓可以改变手电筒的方向。上面和下面的幽灵也抓住吧！", gTut5: "手电筒不关、连续抓住，分数一路翻倍！一道光抓住3只吧。", gTut6: "电池越少光越短。捡电池恢复电量吧！", gTut7: "岔路口用↑↓选择。按住↑走上面的路吧！", gTut8: "躲猫猫只有在光里才看得见。用手电筒照着找出来！", gTut9: "波尔顿会在轨道上蹦跳。按{J}躲开，或者照住抓住它！", gTut10: "准备完毕！一边抓幽灵，一边跑到车站吧！" },
    'zh-TW': { gLight: '手電筒', gAim: '手電筒方向・選擇路線', gSpeed: '剎車・加速', gTut1: "按→加速，按←煞車。坐著礦車跑到車站吧！", gTut2: "斷掉的軌道按{J}跳過去！按住可以跳得更高。", gTut3: "按住{F}打開手電筒。一直照住幽靈就能抓住它！", gTut4: "↑↓可以改變手電筒的方向。上面和下面的幽靈也抓住吧！", gTut5: "手電筒不關、連續抓住，分數一路翻倍！一道光抓住3隻吧。", gTut6: "電池越少光越短。撿電池恢復電量吧！", gTut7: "岔路口用↑↓選擇。按住↑走上面的路吧！", gTut8: "躲貓貓只有在光裡才看得見。用手電筒照著找出來！", gTut9: "波爾頓會在軌道上蹦跳。按{J}躲開，或者照住抓住它！", gTut10: "準備完畢！一邊抓幽靈，一邊跑到車站吧！" },
    ko: { gLight: '손전등', gAim: '손전등 방향 · 갈림길 선택', gSpeed: '브레이크 · 가속', gTut1: "→로 가속, ←로 브레이크. 수레를 타고 역까지 달리자!", gTut2: "끊어진 레일은 {J}로 점프! 길게 누르면 높이 뛴다.", gTut3: "{F}를 누르면 손전등이 켜진다. 유령을 계속 비춰서 잡자!", gTut4: "↑↓로 손전등 방향을 바꾼다. 위아래 유령도 잡자!", gTut5: "불을 끄지 않고 연달아 잡으면 점수가 두 배씩! 한 번에 3마리를 노리자.", gTut6: "건전지가 줄면 빛이 짧아진다. 건전지를 주워 충전하자!", gTut7: "갈림길은 ↑↓로 고른다. ↑를 눌러 위쪽 길로 가자!", gTut8: "까꿍이는 빛 속에서만 보인다. 손전등으로 비춰 찾아내자!", gTut9: "볼턴은 레일 위에서 뛴다. {J}로 피하거나 비춰서 잡자!", gTut10: "준비 완료! 유령을 잡으며 역까지 달려가자!" },
    es: { gLight: 'Linterna', gAim: 'Apuntar la luz · elegir ruta', gSpeed: 'Frenar · acelerar', gTut1: "Acelera con → y frena con ←. ¡Rueda hasta la estación!", gTut2: "Salta los rieles rotos con {J}. Mantenlo para saltar más alto.", gTut3: "Mantén {F} para la linterna. ¡Ilumina a un fantasma hasta atraparlo!", gTut4: "↑ y ↓ mueven la luz. ¡Atrapa también los fantasmas de arriba y abajo!", gTut5: "Sin apagar la luz, atrapa varios seguidos: ¡x2, x4, x8! Atrapa 3 en un haz.", gTut6: "Con poca batería el haz es corto. ¡Recoge pilas para recargar!", gTut7: "En un desvío, ↑ o ↓ elige la vía. ¡Mantén ↑ para ir por arriba!", gTut8: "Cucú solo se ve con la luz. ¡Barre con el haz para encontrarlo!", gTut9: "Los Bolton saltan en la vía. ¡Esquívalos con {J} o atrápalos!", gTut10: "¡Listo! Atrapa fantasmas y llega hasta la estación." },
    fr: { gLight: 'Lampe', gAim: 'Viser la lampe · choisir la voie', gSpeed: 'Freiner · accélérer', gTut1: "→ pour accélérer, ← pour freiner. Roule jusqu’à la gare !", gTut2: "Saute les rails cassés avec {J}. Maintiens pour sauter plus haut.", gTut3: "Maintiens {F} pour la lampe. Garde un fantôme dans le faisceau pour l’attraper !", gTut4: "↑ et ↓ orientent la lampe. Attrape aussi les fantômes en haut et en bas !", gTut5: "Sans éteindre, attrape-en plusieurs d’affilée : x2, x4, x8 ! Attrape-en 3 d’un coup.", gTut6: "Pile faible, faisceau court. Ramasse des piles pour recharger !", gTut7: "À un aiguillage, ↑ ou ↓ choisit la voie. Maintiens ↑ pour passer en haut !", gTut8: "Coucou n’apparaît que dans la lumière. Balaie avec la lampe pour le trouver !", gTut9: "Les Bolton sautent sur la voie. Évite-les avec {J} ou attrape-les !", gTut10: "C’est parti ! Attrape les fantômes et file jusqu’à la gare !" },
    pt: { gLight: 'Lanterna', gAim: 'Mirar a luz · escolher a rota', gSpeed: 'Frear · acelerar', gTut1: "→ acelera, ← freia. Siga até a estação!", gTut2: "Pule os trilhos quebrados com {J}. Segure para pular mais alto.", gTut3: "Segure {F} para a lanterna. Mantenha o fantasma na luz para pegá-lo!", gTut4: "↑ e ↓ movem a luz. Pegue também os fantasmas de cima e de baixo!", gTut5: "Sem apagar a luz, pegue vários seguidos: x2, x4, x8! Pegue 3 num só feixe.", gTut6: "Bateria fraca, luz curta. Pegue pilhas para recarregar!", gTut7: "Na bifurcação, ↑ ou ↓ escolhe o trilho. Segure ↑ para ir por cima!", gTut8: "Achou só aparece na luz. Varra com a lanterna para encontrá-lo!", gTut9: "Os Bolton pulam nos trilhos. Desvie com {J} ou pegue-os!", gTut10: "Tudo pronto! Pegue fantasmas e vá até a estação!" },
    de: { gLight: 'Lampe', gAim: 'Lampe richten · Weg wählen', gSpeed: 'Bremsen · beschleunigen', gTut1: "→ beschleunigt, ← bremst. Fahr bis zum Bahnhof!", gTut2: "Spring mit {J} über kaputte Schienen. Halten für höhere Sprünge.", gTut3: "Halte {F} für die Lampe. Halte einen Geist im Licht, um ihn zu fangen!", gTut4: "↑ und ↓ richten die Lampe. Fang auch die Geister oben und unten!", gTut5: "Lass das Licht an und fang mehrere hintereinander: x2, x4, x8! Fang 3 in einem Lichtkegel.", gTut6: "Schwache Batterie, kurzer Lichtkegel. Sammle Batterien zum Aufladen!", gTut7: "An der Weiche wählt ↑ oder ↓ das Gleis. Halte ↑ für den oberen Weg!", gTut8: "Kuckuck ist nur im Licht zu sehen. Such ihn mit dem Lichtkegel!", gTut9: "Boltons hüpfen auf dem Gleis. Spring mit {J} drüber oder fang sie!", gTut10: "Alles klar! Fang Geister und fahr bis zum Bahnhof!" },
    ru: { gLight: 'Фонарик', gAim: 'Направить свет · выбрать путь', gSpeed: 'Тормоз · ускорение', gTut1: "→ — разгон, ← — тормоз. Доедь до станции!", gTut2: "Перепрыгивай сломанные рельсы кнопкой {J}. Держи — прыжок выше.", gTut3: "Держи {F} — фонарик горит. Держи призрака в луче, чтобы поймать!", gTut4: "↑ и ↓ направляют свет. Лови и верхних, и нижних призраков!", gTut5: "Не гаси свет и лови подряд: x2, x4, x8! Поймай 3 одним лучом.", gTut6: "Батарейка садится — луч короче. Собирай батарейки!", gTut7: "На развилке ↑ или ↓ выбирает путь. Держи ↑, чтобы ехать поверху!", gTut8: "Ку-ку видно только в свете. Води лучом, чтобы найти!", gTut9: "Болтоны прыгают по путям. Перепрыгни их кнопкой {J} или поймай!", gTut10: "Готово! Лови призраков и доедь до станции!" },
    tr: { gLight: 'Fener', gAim: 'Feneri çevir · yolu seç', gSpeed: 'Fren · hızlan', gTut1: "→ hızlandırır, ← fren yapar. İstasyona kadar sür!", gTut2: "Kırık rayları {J} ile atla. Basılı tutarsan daha yükseğe zıplarsın.", gTut3: "Fener için {F}’ye basılı tut. Hayaleti ışıkta tutarak yakala!", gTut4: "↑ ve ↓ ışığı çevirir. Yukarıdaki ve aşağıdaki hayaletleri de yakala!", gTut5: "Işığı kapatmadan art arda yakala: x2, x4, x8! Tek ışıkta 3 tane yakala.", gTut6: "Pil azalınca ışık kısalır. Pilleri toplayıp şarj et!", gTut7: "Ayrımda ↑ ya da ↓ hattı seçer. Üst yoldan gitmek için ↑’ye bas!", gTut8: "Ce-ee yalnızca ışıkta görünür. Işıkla tarayıp bul!", gTut9: "Boltonlar rayda zıplar. {J} ile üstlerinden atla ya da yakala!", gTut10: "Hazırsın! Hayaletleri yakalayıp istasyona kadar git!" },
    id: { gLight: 'Senter', gAim: 'Arahkan senter · pilih jalur', gSpeed: 'Rem · percepat', gTut1: "→ untuk ngebut, ← untuk rem. Melaju sampai stasiun!", gTut2: "Lompati rel yang putus dengan {J}. Tahan untuk lompat lebih tinggi.", gTut3: "Tahan {F} untuk senter. Sorot hantu terus untuk menangkapnya!", gTut4: "↑ dan ↓ mengarahkan senter. Tangkap juga hantu di atas dan bawah!", gTut5: "Jangan matikan senter, tangkap beruntun: x2, x4, x8! Tangkap 3 dalam satu sinar.", gTut6: "Baterai lemah, sinar pendek. Ambil baterai untuk mengisi!", gTut7: "Di persimpangan, ↑ atau ↓ memilih jalur. Tahan ↑ untuk lewat atas!", gTut8: "Cilukba hanya terlihat dalam cahaya. Sapu dengan senter untuk menemukannya!", gTut9: "Bolton melompat di rel. Lompati dengan {J} atau tangkap!", gTut10: "Siap! Tangkap hantu dan melaju sampai stasiun!" },
    hi: { gLight: 'टॉर्च', gAim: 'टॉर्च की दिशा · रास्ता चुनें', gSpeed: 'ब्रेक · तेज़', gTut1: "→ से तेज़, ← से ब्रेक। स्टेशन तक चलो!", gTut2: "टूटी पटरी को {J} से कूदो। दबाए रखो तो ऊँची छलाँग।", gTut3: "टॉर्च के लिए {F} दबाए रखो। भूत को रोशनी में रखो और पकड़ो!", gTut4: "↑ और ↓ से टॉर्च घुमाओ। ऊपर-नीचे के भूत भी पकड़ो!", gTut5: "रोशनी बुझाए बिना लगातार पकड़ो: x2, x4, x8! एक रोशनी में 3 पकड़ो।", gTut6: "बैटरी कम तो रोशनी छोटी। बैटरी उठाकर चार्ज करो!", gTut7: "दोराहे पर ↑ या ↓ से रास्ता चुनो। ऊपर के रास्ते के लिए ↑ दबाए रखो!", gTut8: "झाँकू सिर्फ़ रोशनी में दिखता है। टॉर्च घुमाकर ढूँढो!", gTut9: "बोल्टन पटरी पर उछलते हैं। {J} से कूदकर बचो या पकड़ लो!", gTut10: "तैयार! भूत पकड़ते हुए स्टेशन तक पहुँचो!" },
    ar: { gLight: 'مصباح', gAim: 'توجيه الضوء · اختيار المسار', gSpeed: 'فرملة · تسريع', gTut1: "→ للتسريع و← للفرملة. انطلق حتى المحطة!", gTut2: "اقفز فوق القضبان المكسورة بـ {J}. اضغط مطوّلًا لتقفز أعلى.", gTut3: "اضغط {F} باستمرار ليضيء المصباح. أبقِ الشبح في الضوء لتصطاده!", gTut4: "↑ و↓ يوجّهان الضوء. اصطد أشباح الأعلى والأسفل أيضًا!", gTut5: "لا تطفئ الضوء واصطد عدة أشباح متتالية: x2 وx4 وx8! اصطد 3 بضوء واحد.", gTut6: "البطارية الضعيفة تعني ضوءًا قصيرًا. التقط البطاريات لتشحن!", gTut7: "عند التفرع يختار ↑ أو ↓ المسار. اضغط ↑ لتسلك الطريق العلوي!", gTut8: "بيكابو لا يظهر إلا في الضوء. حرّك الضوء لتجده!", gTut9: "بولتون يقفز على السكة. اقفز فوقه بـ {J} أو اصطده!", gTut10: "جاهز! اصطد الأشباح وانطلق حتى المحطة!" },
  },
  howKeys(touch) {
    return touch ? [['✚ ← →', 'gSpeed'], ['✚ ↑ ↓', 'gAim'], ['A', 'jump'], ['B', 'gLight']]
      : [['← → / A D', 'gSpeed'], ['↑ ↓ / W S', 'gAim'], ['Z / Space', 'jump'], ['X / Shift', 'gLight'], ['Enter / P / Esc', 'kPause'], ['F', 'kFull']];
  },
  S: null, L: null, bgs: {},
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0 }; },
  bg(th) { return this.bgs[th] || (this.bgs[th] = bakeTheme(th)); },
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'LMI', s: 50000 }, { n: 'BOO', s: 40000 }, { n: 'GHO', s: 30000 }, { n: 'STT', s: 25000 }, { n: 'POP', s: 20000 }, { n: 'IMP', s: 15000 }, { n: 'PEK', s: 10000 }, { n: 'BAL', s: 8000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 3000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },
  // the mode select: EASY / NORMAL / ARCADE / TUTORIAL (someone who has never played starts on TUTORIAL)
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the bonus parade; the ending
  dbg: {
    stages() { return ST.DEFS.map(d => d.name); }, rounds: 9, hold: { lives: 'lives', time: 'bat' }, timeWord: 'INFINITE BATTERY', invOf(S) { return S.C; },
    jump(i, o) { const S = this.S; S.bonusRun = 0; S.bonusOut = 0; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [
      { l: 'BONUS STAGE', run(o) { this.newGame(o.mode); const S = this.S; if (o.round) S.round = o.round; S.stage = ST.count - 1; S.caught = 0; S.bonusRun = 1; S.caught0 = 0; this.loadStage(true); } },
      { l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = ST.count - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('fin'); } },
    ],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: EXT1, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'easy' ? 2 : this.contStock(), conts: 0, frame: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    Chip.stop(); Chip.play('story');
    if (this.onStart) this.onStart();
  },
  // per-mode and per-round tuning
  easy() { return this.S.gm === 'easy'; },
  // ARCADE continues as NORMAL does and is told apart by its pace (こあ 2026-12-16「AC版もコンテニューはノーマルと揃えて、難易度の差で対応したい」):
  // ghosts 15 % faster, bosses 20 % tougher, and the peekaboo waves. Weighed with the human-like bot (tools/ghost/bot.js, lag
  // 35/50, 6 seeds, round 1): NORMAL 0–2 misses and never a continue; ARCADE 2–6 misses and a continue in about half the runs.
  // The battery and the catch time are left alone: 10 % more of either ended the bot on stage 1 (they compound).
  arc() { return this.S.gm === 'arcade'; },
  arcK: { spd: 1.15, cap: 1, drain: 1, boss: 1.2 },
  spd() { return (this.easy() ? 0.8 : Math.min(2, 1 + (this.S.round - 1) * 0.2) * (this.arc() ? this.arcK.spd : 1)) * BB.rk(this.S, 0.08); },   // (× the DIP rank, core.js BB.rk)
  capMul() { return this.easy() ? 0.7 : (1 + (this.S.round - 1) * 0.15) * (this.arc() ? this.arcK.cap : 1); },
  drain() { if (this.S.bonusRun) return 0.5; return 0.3 * (this.easy() ? 0.7 : (1 + (this.S.round - 1) * 0.1) * (this.arc() ? this.arcK.drain : 1)) * BB.rk(this.S, 0.06); },
  bossHp(n, e) { return this.easy() ? e : this.arc() ? Math.round(n * this.arcK.boss) : n; },
  loadStage(fresh) {
    const S = this.S;
    this.L = S.tut ? ST.buildTut(S.tut.i) : S.bonusRun ? ST.buildBonus() : ST.build(S.stage); ST.setSpeeds(this.L, S.tut || S.bonusRun ? 1 : S.round, this.easy());
    if (fresh) { S.got = this.L.items.map(() => 0); S.cp = -200; S.cpi = 0; S.tickets = 0; S.tkFx = null; S.caught = 0; S.uniq = 0; S.gotG = new Array(this.L.total || 0).fill(0); S.miss = 0; S.boss = null; S.bat = 100; S.tPlay = 0; }
    if (S.tut) {   // a lesson starts at once, its music running on
      const d = ST.TUT[S.tut.i]; S.bat = d.bat != null ? d.bat : 100; this.spawnAt(S.cp); S.bat = d.bat != null ? d.bat : 100;
      Object.assign(S.tut, { ok: 0, okT: 0, c: 0, bat: 0 }); S.mode = 'intro'; S.t = 70; S.stageF = S.frame; if (this.onTut) this.onTut(); return;
    }
    this.spawnAt(S.cp);
    if (fresh && S.round > 1 && !S.bonusRun && !this.easy()) S.pops.push({ x: S.C.x + 60, y: S.C.y - 64, t: 150, n: 'SPEED UP!', c: 'p' });   // (the cart is faster: say so)
    S.mode = 'intro'; S.t = 0; S.stageF = S.frame;
    Chip.stop(); Chip.play('start');
  },
  // put the cart at x (the start or a checkpoint) with a clean screen
  spawnAt(x) {
    const S = this.S, L = this.L;
    // a miss after the boss fell: start again on the straight just before the station, past every boss lap (they look
    // all alike, so riding even one of them again after the boss is gone reads as an endless loop: こあ 2026-12-13
    // 「倒した直後に落下死すると、復活後ボスが出ずにループする」)
    if (S.boss && S.boss.dead && L.lap) x = Math.max(x, L.goal ? L.goal - 90 : L.bossX + 5 * L.lap + 16);   // (こあ「復活で7秒だと長く感じるかも」: the station a second away)
    S.C = Ph.newCart(L, x); S.C.inv = 90;
    S.cam = { x: S.C.x - CARTX, y: Math.max(0, Math.min(L.H - PH, S.C.y - 140)) }; S.wrapX = 0;
    S.gh = []; S.fx = []; S.pops = []; S.shots = []; S.flash = 0; S.shake = 0;
    S.wi = 0; while (S.wi < L.waves.length && L.waves[S.wi][0] < x + 260) S.wi++; S.cogQ = 0; S.shellQ = 0; S.pkW = 0;
    S.aim = AIM.n; S.lit = 0; S.chain = 0; S.litT = 0; S.bat = Math.max(S.bat, 60); S.tchain = 0; S.tchainT = 0; S.dead = 0;
    if (S.boss && !S.boss.dead) this.bossReset();
  },
  addScore(n, x, y, c) {
    const S = this.S; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    if (S.score >= S.nextLife * BB.ext(S)) { S.lives++; S.nextLife = S.nextLife >= EXTLAST ? 1e12 : S.nextLife + (S.nextLife === EXT1 ? EXTN - EXT1 : EXTN); Chip.sfx('oneup'); S.pops.push({ x: S.cam.x + 160, y: S.cam.y + 90, t: 80, n: '1UP!', c: 'm' }); }
  },
  resumeSong(S) { return S.boss && !S.boss.dead && S.boss.st !== 'wait' ? 'boss' : ST.DEFS[S.stage].music; },   // (no saving in the tutorial or the bonus stage)
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.stepAttract();
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') return this.stepSelect();
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'map') { S.frame++; if (S.t === 40 && S.stage > 0) Chip.sfx('battery'); if (S.t > 70 && S.t < 150 && S.t % 10 === 0) Chip.sfx('tick'); if (S.t === 150) Chip.sfx('cp'); if (S.t > 330 || (S.t > 40 && (IN.p('a') || IN.p('st')))) this.loadStage(true); return; }
    if (S.mode === 'opening' || S.mode === 'ending') return this.stepStory();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? FIN_T : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    S.frame++;
    this.stepFx();
    if (S.mode === 'intro') { this.stepCam(); if (S.t > 130 + this.nwE()) { S.mode = 'play'; S.t = 0; if (!S.tut && !(S.boss && S.boss.dead)) Chip.play(this.def().music); } return; }   // (the boss gone: the station is a second away, the jingle rings on into the clear's)
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepPlay();
  },
  stepPlay() {
    const S = this.S, L = this.L, C = S.C;
    if (!S.tut && !S.bonusRun) S.tPlay = (S.tPlay || 0) + 1;   // the stage clock (play only; a miss costs the time back to the checkpoint)
    const inp = { l: IN.h('l'), r: IN.h('r'), u: IN.h('u'), d: IN.h('d'), jp: IN.p('a'), jh: IN.h('a') };
    const ev = Ph.step(C, inp, L);
    for (const e of ev) {
      if (e === 'jump') { Chip.sfx('jump'); this.sparks(C.x - 10, C.y, 4, '8'); }
      else if (e === 'land') { Chip.sfx('land'); this.sparks(C.x - 6, C.y, 5, 'm'); S.shake = Math.max(S.shake || 0, 2); }
      else if (e === 'fork') Chip.sfx('fork');
      else if (e === 'clack' && C.vx > 0.9) Chip.sfx(S.frame & 32 ? 'clack' : 'clack2');
    }
    if (C.inv > 0) C.inv--;
    if (S.bonusRun) C.inv = 2;   // nothing hurts in the parade
    // the light
    const want = IN.h('u') ? AIM.u : IN.h('d') ? AIM.d : AIM.n;
    S.aim += Math.max(-0.12, Math.min(0.12, want - S.aim));
    const on = IN.h('b') && S.bat > 0;
    if (IN.p('b')) { if (S.bat > 0) Chip.sfx('click'); else Chip.sfx('dud'); S.chain = 0; }
    if (on && !S.lit) S.chain = 0;
    S.lit = on ? 1 : 0;
    if (on) { S.bat = Math.max(0, S.bat - this.drain()); S.litT++; if (S.bat === 0) Chip.sfx('dud'); if (S.litT % 20 === 0) Chip.sfx('hum'); }
    else { S.litT = 0; if (S.bat < 25 && !S.bonusRun) S.bat = Math.min(25, S.bat + 0.05); }
    if (S.bat < 20 && on && S.frame % 40 === 0) Chip.sfx('low');
    // checkpoints
    while (S.cpi < L.cps.length && C.x >= L.cps[S.cpi]) { S.cp = L.cps[S.cpi]; S.cpi++; Chip.sfx('cp'); S.pops.push({ x: S.cp, y: C.y - 70, t: 60, n: 'CHECK!', c: 'C' }); }
    // items
    L.items.forEach((it, i) => {
      if (S.got[i]) return;
      if (Math.abs(it.x - C.x) < 14 && it.y > C.y - 34 && it.y < C.y + 4) {
        S.got[i] = 1;
        if (it.k === 'tk') { S.tickets++; S.tchain = S.tchainT > 0 ? Math.min(11, S.tchain + 1) : 0; S.tchainT = 50; Chip.sfx('tk' + S.tchain); this.sparks(it.x, it.y, 3, 's');
          // every ticket a ride can take (stages.js L.tkMax): ALL TICKETS, paid at the station (shown now, as the ghost tiers)
          if (this.allTk() && !S.tkFx) { S.tkFx = { f: Math.max(S.frame, S.tierFx && S.tierFx.f + 120 > S.frame ? S.tierFx.f + 120 : 0) };   // (after a ghost plaque still up)
            Chip.sfx('tier'); this.sparks(it.x, it.y, 24, 's'); } }   // each ticket is 100 at the station
        else if (it.k === 'bat') { if (S.tut) S.tut.bat = 1; S.bat = Math.min(100, S.bat + 35); Chip.sfx('battery'); S.pops.push({ x: it.x, y: it.y - 8, t: 60, n: 'POWER!', c: 'h' }); this.sparks(it.x, it.y, 10, 'h'); }
        else { this.addScore(ITEM_PTS[it.k], it.x, it.y - 10, 'm'); Chip.sfx('item'); this.sparks(it.x, it.y, 10, 'm'); }
      }
    });
    if (S.tchainT > 0) S.tchainT--;
    // ghost waves
    while (S.wi < L.waves.length && L.waves[S.wi][0] < S.cam.x + 340) { this.spawnWave(L.waves[S.wi], L.gi0 && L.gi0[S.wi]); S.wi++; }
    // stage hazards waiting for a fair moment: a cog rolled down the rail (CLOCKWORK HALL), a firework shell (FIREWORK PIER)
    if (S.cogQ > 0) { const c = this.cogLaunch(); if (c) { S.shots.push(c); S.cogQ--; S.cogQt = 0; Chip.sfx('toss'); } else if (++S.cogQt > 240) S.cogQ = 0; }
    if (S.shellQ > 0) { const c = this.shellLaunch(); if (c) { S.shots.push(c); S.shellQ--; S.shellQt = 0; Chip.sfx('spit'); } else if (++S.shellQt > 240) S.shellQ = 0; }
    // ARCADE's extra peekaboo, every 420 frames. Near a BIG JUMP (from 520 px before its lip to 260 px past it) it waits:
    // it homes in and meets the cart about 200 px on, which would be on the run-up or in the air, where the lamp can't
    // reach a ghost coming down from straight above (and let go at the lip + 120 it piled onto the Bolton past the landing) (こあ 2026-12-19, tools/bitbox-ghost-bigjump.js)
    if (S.gm === 'arcade' && !S.boss && !S.bonusRun) {
      if (S.frame % 420 === 210) S.pkW = 1;
      if (S.pkW && C.x >= (L.goal || 1e9) - 400) S.pkW = 0;
      if (S.pkW && !(L.gaps || []).some(g => g.big && C.x > g.x - 520 && C.x < g.x + 260)) { S.pkW = 0; this.spawnWave([0, 'peek', S.cam.y + 40 + (rng(S) * 80 | 0)]); }
    }
    // the boss
    if (L.boss && !S.boss && C.x >= L.bossX) this.bossStart();
    if (S.boss) this.stepBoss();
    this.stepGhosts(on);
    this.stepShots(on);
    this.stepCam();
    // fell off
    if (C.y > L.H + 24) return this.die('fall');
    if (S.tut) return this.stepTut();
    if (S.bonusRun) return this.stepBonus();
    // the goal
    if (L.goal && C.x >= L.goal && (!S.boss || S.boss.dead)) { S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear'); S.tally = this.tally(); }
  },
  stepCam() {
    const S = this.S, L = this.L, C = S.C;
    const tx = C.x - CARTX + (C.vx - 1.6) * 18;
    S.cam.x += (tx - S.cam.x) * 0.12;
    const ty = Math.max(0, Math.min(L.H - PH, C.y - 132));
    S.cam.y += (ty - S.cam.y) * 0.08;
    if (S.boss && S.boss.lap && !S.boss.dead && C.x > L.bossX + 3 * L.lap) this.shiftWorld(-2 * L.lap);
    // and once he is gone the cart is never more than a lap from the station, whatever happened (a safety net)
    else if (S.boss && S.boss.lap && S.boss.dead && C.x > L.bossX && C.x < L.bossX + 5 * L.lap) this.shiftWorld(Math.ceil((L.bossX + 5 * L.lap - C.x) / L.lap) * L.lap);
  },
  // the boss loop: the course repeats lap after lap, so everything slides back two laps at once
  shiftWorld(dx) {
    const S = this.S, L = this.L, C = S.C; C.x += dx; S.cam.x += dx;
    S.wrapX = (S.wrapX || 0) + dx;   // the scenery behind the rails does not jump with it (bgX): it keeps rolling on, so the lap does not show (こあ 2026-12-16「ループしてる感が出ちゃってる」)
    // the cart moves onto the same piece of rail one or more laps away (the laps are copies of each other)
    if (C.rail >= 0) { const r = L.rails[C.rail], i = L.rails.findIndex(q => Math.abs(q.x0 - (r.x0 + dx)) < 1 && Math.abs(q.x1 - (r.x1 + dx)) < 1 && Math.abs(q.y0 - r.y0) < 1); if (i >= 0) C.rail = i; else { const rb = Ph.railBelow(L, C.x, C.y - 4); C.rail = rb ? L.rails.indexOf(rb.r) : -1; } }
    for (const a of [S.gh, S.fx, S.pops, S.shots]) for (const o of a) { o.x += dx; if (o.lx != null) o.lx += dx; }
    if (S.boss && S.boss.wx != null) S.boss.wx += dx;
    if (S.boss && S.boss.strikes) for (const k of S.boss.strikes) k.x += dx;   // THUNDERHEAD's marked spots go with the rail (they were left behind, and vanished, at the wrap)
  },
  spawnWave(w, gi) {   // gi: the stage's number of the wave's first ghost (L.gi0), for the ★ count; none for extras
    const S = this.S, L = this.L, [x, k, y, o] = w, sp = this.spd(), cy = S.cam.y, n0 = S.gh.length;
    const ex = S.cam.x + 336;
    if (k === 'sheet') S.gh.push({ k, x: ex + ((o && o.dx) || 0), y, by: y, t: 0, cap: 0, ph: o && o.fix ? (x % 7) : rng(S) * 6, sp, fix: o && o.fix });
    else if (k === 'pop') { const n = (o && o.n) || 4; S.pack = (S.pack || 0) + 1; for (let i = 0; i < n; i++) S.gh.push({ k, x: ex + i * 16, y, by: y, t: -i * 8, cap: 0, i, pack: S.pack, n, sp }); }
    else if (k === 'peek') S.gh.push({ k, x: ex, y, t: 0, cap: 0, sp });
    else if (k === 'bal') { }
    else if (k === 'splash') { const sx = S.cam.x + 250 + ((o && o.dx) || 0); let ry = null; for (const r of L.rails) if (sx >= r.x0 && sx < r.x1) { const yy = Ph.yAt(r, sx); if (ry == null || yy > ry) ry = yy; } if (ry == null) ry = cy + 160; S.gh.push({ k, x: sx, y: ry + 40, by: ry + 40, peak: ry - ((o && o.h) || 62), st: 'wait', t: 0, cap: 0, sp }); }
    else if (k === 'comet') S.gh.push({ k, x: S.cam.x + 340, y, by: y, t: 0, cap: 0, sp, vx: -2.1 * sp, vy: ((o && o.dy) || 0.45) * sp });
    else if (k === 'frame') { const fx = S.cam.x + 290 + ((o && o.dx) || 0); S.gh.push({ k, x: fx, y, fx, fy: y, st: 'frame', t: 0, cap: 0, sp }); }
    else if (k === 'spider') { const sx = S.cam.x + 300 + ((o && o.dx) || 0), rb = Ph.railBelow(L, sx, cy - 40), ry = rb ? rb.y : cy + 160; S.gh.push({ k, x: sx, y: cy - 8, ty: cy - 30, ry, st: 'drop', t: 0, cap: 0, sp, ph: (o && o.ph) || 0 }); }
    else if (k === 'cog') { S.cogQ = (S.cogQ || 0) + 1; S.cogQt = 0; }
    else if (k === 'shell') { S.shellQ = (S.shellQ || 0) + 1; S.shellQt = 0; }
    else if (k === 'hand') { const hx = S.cam.x + 290 + ((o && o.dx) || 0), rb = Ph.railBelow(L, hx, cy - 40); if (rb && !L.marks.some(m => m.k === 'gap' && m.x + m.w > hx - 50 && m.x < hx + 50)) S.shots.push({ k: 'hand', x: hx, y: rb.y, t: 0, cap: 0, ph: hx % 3 }); }
    else if (k === 'balloon') { const sx = 210 + ((o && o.dx) || 0); S.gh.push({ k: 'bal', x: S.cam.x + sx, sx, y: cy - 30, t: 0, cap: 0, st: 'down', sp }); }
    else if (k === 'imp') {
      const ix = x + 40, pick = (o && o.route === 'down') ? (a, b) => b > a : (a, b) => b < a;
      let ry = null; for (const r of L.rails) if (ix >= r.x0 && ix < r.x1) { const yy = Ph.yAt(r, ix); if (ry == null || pick(ry, yy)) ry = yy; }
      if (ry == null) return;
      S.gh.push({ k, x: ix, y: ry, t: 0, cap: 0, st: 'sit', vy: 0, sp });
    }
    if (gi != null) for (let i = n0; i < S.gh.length; i++) S.gh[i].gi = gi + i - n0;
  },
  // the cart's box and the lamp
  cartBox() { const C = this.S.C; return { x0: C.x - 14, x1: C.x + 16, y0: C.y - 26, y1: C.y - 2 }; },
  lamp() { const S = this.S, C = S.C, a = S.aim; return { x: C.x + 3 + Math.cos(a) * 10, y: C.y - 18 + Math.sin(a) * 10, a }; },
  beamLen() { return 40 + this.S.bat * 0.9; },
  beamHalf() { return (10 + this.S.bat * 0.08) * Math.PI / 180; },
  inBeam(x, y, r) {
    const S = this.S; if (!S.lit) return false;
    const o = this.lamp(), dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
    if (d > this.beamLen() + r) return false;
    if (d < r + 2) return true;
    let da = Math.atan2(dy, dx) - o.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    return Math.abs(da) <= this.beamHalf() + Math.asin(Math.min(1, r / d));
  },
  hitsCart(x, y, r) { const b = this.cartBox(); return x + r > b.x0 && x - r < b.x1 && y + r > b.y0 && y - r < b.y1; },
  stepGhosts(on) {
    const S = this.S, C = S.C, L = this.L, cm = this.capMul();
    for (const g of S.gh) {
      g.t++;
      const D0 = GH[g.k];
      if (g.st === 'caught') { const o = this.lamp(); g.x += (o.x - g.x) * 0.25; g.y += (o.y - g.y) * 0.25; g.ct++; if (g.ct > 14) g.gone = 1; continue; }
      if (g.k === 'splash' && g.st === 'wait') { if (g.t >= 70 || (g.t >= 24 && g.x - C.x <= ((C.vx || 0) + 0.55) * Math.sqrt(2 * (g.y - g.peak) / 0.1))) { g.st = 'air'; if (C.rail >= 0) g.peak = Math.min(g.peak, C.y - (g.by - 40 - g.peak)); /* (over the cart's own rail when it rides a higher one) */ g.vy = -Math.sqrt(2 * 0.1 * (g.y - g.peak)); const tu = -g.vy / 0.1; g.vx = Math.max(-2, Math.min(0.4, (C.x + 2 + (C.vx || 0) * tu - g.x) / tu)); /* (aimed to top out right over the cart as it rides on, so it comes down behind it: light it, or keep riding; braking under it is what gets the cart hit) */ Chip.sfx('boing'); this.sparks(g.x, g.y - 30, 8, 'x'); } continue; }   // (under the water: the ripples warn of it)
      const gy = g.k === 'imp' ? g.y - 6 : g.y, lit = on && this.inBeam(g.x, gy, D0.r);
      g.lit = lit;
      if (lit) {
        g.cap += 1; if (g.cap === 1) Chip.sfx('freeze');
        if (g.cap >= D0.cap * cm) { this.catchGhost(g); continue; }
        if (g.k === 'imp' && g.st === 'hop') { g.vy += 0.3; g.y += g.vy; this.impLand(g); }
        if (g.k === 'bal' && g.st === 'down') g.st = 'float';
        continue;   // frozen in the light
      }
      g.cap = Math.max(0, g.cap - 0.5);
      if (g.t < 0) continue;
      const sp = g.sp;
      if (g.k === 'sheet') {
        g.x -= 0.45 * sp; if (!g.fix) g.by += Math.sign(C.y - 20 - g.by) * 0.12 * sp * (g.x > C.x ? 1 : 0);
        g.y = g.by + Math.sin(g.t / 18 + g.ph) * 9;
      } else if (g.k === 'pop') {
        g.x -= 0.9 * sp; g.y = g.by + Math.sin((g.t) / 13) * 18;
      } else if (g.k === 'peek') {
        const dx = C.x + 4 - g.x, dy = C.y - 18 - g.y, d = Math.hypot(dx, dy) || 1;
        if (g.x > C.x - 10) { g.x += dx / d * 0.55 * sp - 0.1; g.y += dy / d * 0.55 * sp; } else g.x -= 0.4;
      } else if (g.k === 'bal') {
        if (g.st === 'down') { g.x = S.cam.x + g.sx; g.y += 1.1 * sp; const rb = Ph.railBelow(L, g.x, g.y); const floor = rb ? rb.y - 26 : S.cam.y + 150; if (g.y >= floor) { g.st = 'float'; g.by = g.y; } }
        else { g.x -= 0.35 * sp; g.y = g.by + Math.sin(g.t / 22) * 5; }
      } else if (g.k === 'splash') {
        g.x += g.vx; g.y += g.vy; g.vy += 0.1; if (g.vy > 0 && g.y > g.by - 30) { g.gone = 1; this.sparks(g.x, g.y, 8, 'x'); }
      } else if (g.k === 'comet') {
        g.x += g.vx; g.y += g.vy; if (g.x < S.cam.x - 30 || g.y > S.cam.y + PH + 20) g.gone = 1;
      } else if (g.k === 'frame') {
        // waits in its frame (eyes glowing) for 50 frames, then sweeps out in a long dip that stays clear of the cart's
        // roof (rail − 44 at the bottom; shallower near a broken rail, where the cart may be jumping), then away up
        if (g.st === 'frame') { if (g.t >= 50) { g.st = 'fly'; g.t2 = 0; g.y0 = g.y; const bx = g.x - 40 * 1.05 * sp, rb = Ph.railBelow(L, bx, g.y); let yd = rb ? rb.y - 44 : g.y + 40; const cp = this.cartPath(90); if (L.marks.some(m => m.k === 'gap' && m.x + m.w > bx - 70 && m.x < bx + 70) || cp.slice(10, 90).some(p => !p || p.air) || L.marks.some(m => m.k === 'gap' && cp.slice(10, 90).some(p => p && m.x + m.w > p.x - 40 && m.x < p.x + 40))) yd = g.y + (yd - g.y) * 0.35; g.yd = Math.max(g.y, yd); Chip.sfx('spit'); } }
        else { g.t2++; g.x -= 1.05 * sp; const q = g.t2 / 80; g.y = q < 1 ? g.y0 + (g.yd - g.y0) * Math.sin(Math.PI * q) : g.y0 - (g.t2 - 80) * 0.4; if (Math.abs(g.x - C.x) < 44) g.y = Math.min(g.y, C.y - 40); /* (it never swoops into a cart that jumps up at it: it keeps over the roof) */ }
      } else if (g.k === 'spider') {
        // drops on its thread to its perch high over the rail, then yo-yos: down to the rail (the cart must not be under
        // it then: brake, or light it and it freezes), up again; a cycle of 140 frames
        const hy = g.ry - 62, lo = g.ry - 13;
        if (g.st === 'drop') { g.y = Math.min(hy, g.y + 2); if (g.y >= hy) { g.st = 'yo'; g.t0 = g.t - g.ph; } }
        else { const c = (g.t - g.t0) % 140; g.y = c < 50 ? hy + Math.sin(c / 8) * 2 : c < 68 ? hy + (lo - hy) * ((c - 50) / 18) ** 2 : c < 104 ? lo : lo + (hy - lo) * ((c - 104) / 36); }
      } else if (g.k === 'imp') {
        if (g.st === 'sit') { if (g.x - C.x < 150) { g.st = 'hop'; g.vy = -2.6; Chip.sfx('boing'); } }
        else { g.x -= 0.7 * sp; g.vy += 0.18; g.y += g.vy; this.impLand(g); }
      }
      if (!C.inv && S.mode === 'play' && this.hitsCart(g.x, g.k === 'imp' ? g.y - 6 : g.y, D0.r - 1)) { this.die('ghost'); return; }
    }
    S.gh = S.gh.filter(g => !g.gone && g.x > S.cam.x - 60 && g.y < S.cam.y + PH + 120);
  },
  impLand(g) {
    if (g.vy < 0) return;
    const rb = Ph.railBelow(this.L, g.x, g.y - 6);
    if (rb && g.y >= rb.y) { g.y = rb.y; g.vy = -2.4 - (g.t % 3) * 0.3; if (g.x - this.S.cam.x < 330) Chip.sfx('boing'); }
    if (!rb && g.y > this.S.cam.y + PH + 40) g.gone = 1;
  },
  catchGhost(g) {
    const S = this.S, D0 = GH[g.k];
    g.st = 'caught'; g.ct = 0;
    const mult = Math.min(16, 1 << S.chain); S.chain++;
    const pts = D0.pts * mult; this.addScore(pts, g.x, g.y - 12, mult >= 4 ? 'm' : '7');
    S.pops.push({ x: g.x, y: g.y - 22, t: 40, n: 'GOTCHA!', c: 'x' });
    S.bat = Math.min(100, S.bat + (S.bonusRun ? 7 : 4)); S.caught++;
    // ghost-count tiers: each fifth of the stage's ghosts raises the bonus paid at the station (shown now, paid in the tally)
    if (!S.tut && !S.bonusRun && g.gi != null && S.gotG && !S.gotG[g.gi]) {
      S.gotG[g.gi] = 1; S.uniq++;
      const k = GTIERS.findIndex((t, i) => tierN(this.L, i) === S.uniq && (i === 0 || tierN(this.L, i - 1) < S.uniq));
      if (k >= 0) { S.tierFx = { k, p: GTIERS[k][1], f: Math.max(S.frame, S.tkFx && S.tkFx.f + 120 > S.frame ? S.tkFx.f + 120 : 0) }; Chip.sfx('tier'); this.sparks(g.x, g.y, 24, 'm'); }
    }
    if (S.tut) { const d = ST.TUT[S.tut.i]; if (!d.kind || d.kind === g.k) S.tut.c++; }
    Chip.sfx('catch' + Math.min(4, S.chain - 1));
    this.sparks(g.x, g.y, 10, 'l');
    if (g.k === 'pop') { const left = S.gh.filter(o => o.pack === g.pack && o.k === 'pop' && o !== g && o.st !== 'caught').length; S.packCaught = S.packCaught || {}; S.packCaught[g.pack] = (S.packCaught[g.pack] || 0) + 1; if (S.packCaught[g.pack] === g.n) { this.addScore(1000, g.x, g.y - 34, 'm'); S.pops.push({ x: g.x, y: g.y - 44, t: 70, n: 'ALL CAUGHT!', c: 'm' }); Chip.sfx('item'); } }
  },
  // boss shots: juggling balls, ectoplasm orbs. Lit shots fizzle.
  stepShots(on) {
    const S = this.S;
    for (const b of S.shots) {
      b.t++;
      if (b.t <= 0) continue;   // still in the juggler's hand: not thrown yet, cannot hit
      if (b.k === 'cell') { b.sx -= 0.55; b.x = S.cam.x + b.sx + 2 * Math.sin(b.t / 12); b.y = Math.min(b.y + b.vy, S.C.y - 18); if (Math.abs(b.x - S.C.x) < 16 && b.y > S.C.y - 34 && b.y < S.C.y + 4) { b.gone = 1; S.bat = Math.min(100, S.bat + 35); Chip.sfx('battery'); S.pops.push({ x: b.x, y: b.y - 8, t: 60, n: 'POWER!', c: 'h' }); this.sparks(b.x, b.y, 10, 'h'); } if (b.sx < -20) b.gone = 1; continue; }
      if (b.k === 'furn') {
        // in the air it follows its throw; once down it sits on the rail. Light it to smash it; touch it and the cart
        // is wrecked (a jump must clear it)
        const W = b.kind === 'robe' ? 16 : 12, H = b.kind === 'robe' ? 24 : 12, need = b.kind === 'robe' ? (this.easy() ? 10 : 18) : (this.easy() ? 5 : 10);
        if (!b.land) { b.x += b.vx; b.vy += b.g; b.y += b.vy; b.rot += b.kind === 'robe' ? 0.12 : 0.25; if (b.t >= b.T) { b.land = 1; b.x = b.tx; b.y = b.ty; b.rot = 0; b.bump = 6; S.shake = Math.max(S.shake, 4); Chip.sfx('thud'); this.sparks(b.x, b.y - 2, 6, '9'); } }
        else if (b.bump > 0) b.bump--;
        if (on && this.inBeam(b.x, b.y - H / 2, W / 2 + 3)) { b.cap++; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (b.cap >= need) { b.gone = 1; this.addScore(b.kind === 'robe' ? 500 : 200, b.x, b.y - H - 6); this.sparks(b.x, b.y - H / 2, b.kind === 'robe' ? 18 : 10, 'F'); Chip.sfx('glass'); continue; } }
        if (b.land && !S.C.inv && S.mode === 'play') { const c = this.cartBox(); if (c.x1 > b.x - W / 2 && c.x0 < b.x + W / 2 && c.y1 > b.y - H && c.y0 < b.y) { this.die('ghost'); return; } }
        if (b.x < S.cam.x - 40) b.gone = 1;
        continue;
      }
      if (b.k === 'hand') {
        // a hand bursts up through the rail: cracks and a green glow for 50 frames, up from 52 to 118 (jump it, brake, or
        // light it 8 frames and it sinks back), down by 126
        if (on && b.t > 30 && b.t < 118 && this.inBeam(b.x, b.y - 8, 7)) { b.cap++; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (b.cap >= (this.easy() ? 4 : 8)) { b.t = 118; this.addScore(200, b.x, b.y - 20); this.sparks(b.x, b.y - 8, 8, 'C'); Chip.sfx('fizz'); } }
        if (b.t === 50) { Chip.sfx('thud'); S.shake = Math.max(S.shake, 3); this.sparks(b.x, b.y - 2, 6, '9'); }
        if (b.t >= 52 && b.t <= 118 && !S.C.inv && S.mode === 'play') { const c = this.cartBox(), hh = Math.min(16, (b.t - 50) * 3); if (c.x1 > b.x - 5 && c.x0 < b.x + 5 && c.y1 > b.y - hh && c.y0 < b.y) { this.die('ghost'); return; } }
        if (b.t > 126 || b.x < S.cam.x - 30) b.gone = 1;
        continue;
      }
      if (b.k === 'shell') {
        if (b.t <= 40) b.y = b.y0 + (b.by - b.y0) * (1 - (1 - b.t / 40) ** 2);
        if (b.t === 40) { S.flash = 3; Chip.sfx('thud'); this.sparks(b.x, b.by, 16, b.c);
          for (let i = 0; i < 7; i++) S.shots.push({ k: 'ember', x: b.x, y: b.by, vx: (i - 3) * 0.16 + (rng(S) - 0.5) * 0.06, vy: -0.55 + rng(S) * 0.1, t: 0, c: b.c }); }
        if (b.t > 150 || b.x < S.cam.x - 30) b.gone = 1;
        continue;
      }
      if (b.k === 'ember') {
        if (on && this.inBeam(b.x, b.y, 5)) { b.cap = (b.cap || 0) + 1; if (b.cap >= (this.easy() ? 2 : 3)) { b.gone = 1; this.addScore(50, b.x, b.y - 8); this.sparks(b.x, b.y, 4, b.c); Chip.sfx('fizz'); continue; } }
        b.x += b.vx; b.vy = Math.min(0.8, b.vy + 0.022); b.y += b.vy;
        const rb = Ph.railBelow(this.L, b.x, b.y - 2); if (rb && b.y >= rb.y - 1) { b.gone = 1; this.sparks(b.x, rb.y - 1, 3, b.c); continue; }
        if (!S.C.inv && S.mode === 'play' && this.hitsCart(b.x, b.y, 2)) { this.die('ghost'); return; }
        if (b.y > S.cam.y + PH + 20 || b.x < S.cam.x - 30) b.gone = 1;
        continue;
      }
      if (b.k === 'cog') {
        if (on && this.inBeam(b.x, b.y - 9, 9)) { b.cap = (b.cap || 0) + 1; if (b.cap >= (this.easy() ? 3 : 6)) { b.gone = 1; this.addScore(100, b.x, b.y - 16); this.sparks(b.x, b.y - 7, 8, 'n'); Chip.sfx('fizz'); continue; } }
        b.x += b.vx; b.rot += b.vx / 7;
        const rb = Ph.railBelow(this.L, b.x, b.y - 12); if (rb && rb.y - b.y < 10) { b.y = rb.y; b.vy = 0; } else { b.vy += 0.2; b.y += b.vy; }
        if (!S.C.inv && S.mode === 'play' && this.hitsCart(b.x, b.y - 9, 6)) { this.die('ghost'); return; }
        if (b.x < S.cam.x - 30 || b.y > S.cam.y + PH + 30) b.gone = 1;
        continue;
      }
      if (on && this.inBeam(b.x, b.y, b.k === 'ball' ? 10 : 5)) { b.cap = (b.cap || 0) + 1; if (b.cap >= (b.k === 'ball' ? (this.easy() ? 3 : 6) : 4)) {   /* (a ball takes 6 frames of light (8 on 12-15, eased 12-18): lighting them costs time at his face) */ b.gone = 1; this.addScore(50, b.x, b.y - 8); this.sparks(b.x, b.y, 6, b.k === 'ball' ? 'm' : 'B'); Chip.sfx('fizz'); continue; } }
      // (12-15, stronger 4F boss) a juggling ball that reaches the rail unlit does not drop through it: it bounces back along
      // the rail towards the cart in low hops, so it must still be lit, or jumped
      if (b.k === 'ball' && b.vy > 0 && b.t > 0) { const rb = Ph.railBelow(this.L, b.x, b.y - 10); if (rb && b.y >= rb.y - 4 && b.y - b.vy <= rb.y + 2) { b.y = rb.y - 4; b.hop = (b.hop || 0) + 1; b.lx = null; b.vy = -1.7; b.vx = -0.7; b.g = 0.12; Chip.sfx('boing'); } }
      b.x += b.vx + (b.ride ? S.C.vx : 0); b.y += b.vy; b.vy += b.g || 0;   // (ride: drifts at its own pace across the screen, carried along with the house and the cart)
      if (!S.C.inv && S.mode === 'play' && this.hitsCart(b.x, b.y, 3)) { this.die('ghost'); return; }
      if (b.y > S.cam.y + PH + 30 || b.x < S.cam.x - 30 || b.x > S.cam.x + 360) b.gone = 1;
    }
    S.shots = S.shots.filter(b => !b.gone);
  },

  /* ---------------- bosses ---------------- */
  bossStart() {
    const S = this.S, L = this.L;
    S.boss = L.boss === 'storm'
      ? { k: 'storm', st: 'enter', t: 0, hp: this.bossHp(400, 280), max: this.bossHp(400, 280), sx: 380, sy: 20, lap: true, hit: 0, cyc: 0, strikes: [], open: 0, op0: 1 }
      : L.boss === 'clock'
      ? { k: 'clock', st: 'enter', t: 0, hp: this.bossHp(360, 260), max: this.bossHp(360, 260), sx: 360, sy: 30, lap: true, hit: 0, cyc: 0, pa: 0, pv: 0 }
      : L.boss === 'ring'
      ? { k: 'ring', st: 'enter', t: 0, hp: this.bossHp(210, 120), max: this.bossHp(210, 120), sx: 360, sy: 50, lap: true, hit: 0, cyc: 0 }
      : { k: 'manor', st: 'enter', t: 0, hp: 3, max: 3, core: this.bossHp(120, 120), coreMax: this.bossHp(120, 120), wx: S.cam.x - 140, sx: -140, sy: 0, lap: true, hit: 0, win: [1, 1, 1], wo: -1, wcap: [0, 0, 0], open: 0, fn: 0 };
    Chip.stop(); Chip.play('boss'); Chip.sfx('roar');
    S.pops.push({ x: S.cam.x + 160, y: S.cam.y + 70, t: 120, n: L.boss === 'ring' ? 'MR. MIDNIGHT!' : L.boss === 'clock' ? 'KING CUCKOO!' : L.boss === 'storm' ? 'THUNDERHEAD!' : 'THE MANOR AWAKES!', c: 'p' });
  },
  // a miss in a boss fight (こあ 2026-12-17、全機種共通): NORMAL and EASY keep what the light took off and the boss heals
  // only BOSS_HEAL of its full HP (THE MANOR: its eye's core, and each unbroken window's crack; broken windows stay
  // broken); ARCADE brings it back whole (every window too)
  bossReset() {
    const B = this.S.boss, H = BOSS_HEAL;
    if (this.arc()) { B.hp = B.max; if (B.k === 'manor') { B.core = B.coreMax; B.win = [1, 1, 1]; B.wcap = [0, 0, 0]; } }
    else if (B.k !== 'manor') B.hp = Math.min(B.max, B.hp + B.max * H);
    else { B.core = Math.min(B.coreMax, B.core + B.coreMax * H); B.wcap = B.wcap.map((c, i) => B.win[i] ? Math.max(0, c - 75 * H) : c); }
    if (B.k === 'manor') { B.wo = -1; B.open = 0; }
    if (B.k === 'ring' || B.k === 'clock' || B.k === 'storm') { B.st = 'enter'; B.t = 0; B.sx = 360; B.strikes = []; B.open = 0; }
    else { B.st = B.hp > 0 ? 'win' : 'door'; B.t = 0; B.sx = 360; B.fpend = 0; B.fw = 0; }
    B.waitLap = true;
  },
  stepBoss() {
    const S = this.S, B = S.boss, C = S.C, L = this.L;
    if (B.waitLap) { if (C.x < L.bossX) return; B.waitLap = false; Chip.play('boss'); }
    B.t++; if (B.hit > 0) B.hit--;
    if (!B.dead && S.frame % 360 === 200 && S.bat < 70) { S.shots.push({ k: 'cell', sx: 230 + rng(S) * 60, x: 0, y: S.cam.y - 10, vx: 0, vy: 0.8, g: 0, t: 0 }); }
    if (B.dead) { B.t2 = (B.t2 || 0) + 1; return; }
    if (B.k === 'ring') return this.stepRing(B);
    if (B.k === 'clock') return this.stepClock(B);
    if (B.k === 'storm') return this.stepStorm(B);
    return this.stepManor(B);
  },
  stepRing(B) {
    const S = this.S, C = S.C;
    // he floats in the upper right, keeping pace with the cart
    const csy = S.C.y - S.cam.y, open = B.st === 'open', tx = open ? 178 : 220, ty = Math.max(-6, csy - (open ? 86 : 108)) + Math.sin(B.t / 40) * (open ? 3 : 8);
    if (B.st === 'enter') { B.sx += (tx - B.sx) * 0.04; B.sy = ty; if (B.t > 90) { B.st = 'closed'; B.t = 0; } return; }
    B.sx += (tx + Math.sin(B.t / 70) * (open ? 6 : 24) - B.sx) * 0.06; B.sy += (ty - B.sy) * 0.08;
    const fast = B.hp < B.max / 2;
    const wx = S.cam.x + B.sx, wy = S.cam.y + B.sy;
    if (B.st === 'closed') {
      // tricks: juggling balls lobbed at the cart, or a cape full of popcorn
      // the balls go up in a slow, high lob, a beat apart, and only the first is aimed at the cart: the others land
      // short and long of it, so braking or speeding up (or the light) always gets through. Two balls, three when angry.
      // (こあ 2026-12-11「ジャンプと合わせて回避しづらい」) a throw is announced: a wind-up of WIND frames (the juggling
      // speeds up, the balls glow, a "!" over his hand), then each ball is timed to come down while the cart is on whole
      // rail: its flight time is stretched or shortened (56..118 frames) so that, at the cart's speed, the cart is nowhere
      // near a broken rail as it arrives. Dodging (or lighting) a ball never has to share a jump. A ball that cannot be
      // timed so is not thrown. Each ball marks on the track where it will come down.
      const WIND = 26;
      // (こあ 2026-12-13「だいぶ緩くなったので、もう少し強化しても良い」) two throws every round of tricks (EASY: one until
      // he is angry), popcorn every round (five kernels when angry), and a shorter look at his face
      const hard = !this.easy();
      // (こあ 2026-12-18「難易度をもう少し下げる」) eased on every platform: HP 210 (EASY 150), the hat stays up 88 frames
      // (angry 72, EASY 116), a ball breaks after 6 frames of light.
      // (こあ 2026-12-19「イージーモードはもう少し難易度抑えた方がいい」) EASY on every platform: HP 120, the hat up 130
      // frames, and never more than two balls a throw (angry too).
      // (こあ 2026-12-15「4ボスは弱くなりすぎてるので強化」) HP 250, a shorter look at his face, three balls in the second
      // throw, and when angry a third throw whose balls come down while his hat is up (light his face or the balls?)
      if (B.t === 40 - WIND || ((fast || hard) && B.t === (fast ? 92 : 125) - WIND) || (fast && hard && B.t === 145 - WIND)) { B.wind = WIND; B.nth = B.t < 60 ? 0 : B.t < 130 ? 1 : 2; Chip.sfx('hat'); }
      if (B.wind > 0 && --B.wind === 0) {
        const n = hard && (fast || B.nth >= 1) ? 3 : 2, path = this.cartPath(200); let thrown = 0;
        for (let i = 0; i < n; i++) {
          // the first ball comes down on the front of the cart, the others a little and well ahead of it: all of them
          // in front of the lamp, where the light can reach them (a ball dropping behind the cart could not be lit)
          const tt = this.ringFlight(70 + i * 8, i * 24, path); if (!tt) continue;
          const at = path[tt + i * 24], lx = at.x + [8, 56, 100][i], dx = lx - (wx - 30), dy = (at.y - 16) - (wy + 30);
          S.shots.push({ k: 'ball', x: wx - 30, y: wy + 30, vx: dx / tt, vy: (dy - 0.5 * 0.03 * tt * tt) / tt, g: 0.03, t: -i * 24, c: 'pmx'[i], lx, ly: at.y }); thrown++;
        }
        if (thrown) Chip.sfx('toss');
      }
      // the popcorn waits in the cape until the cart has a long run of whole rail ahead: it reaches the cart about a
      // second later, and a jump over a broken rail is no time to have to light it (or B.pend runs out with the tricks)
      if (B.t === (fast ? 128 : hard ? 165 : 120) && (B.cyc % 2 === 1 || fast || hard)) B.pend = 1;
      if (B.pend && this.popClear()) { B.pend = 0; const n = fast && hard ? 5 : 4; S.pack = (S.pack || 0) + 1; for (let i = 0; i < n; i++) S.gh.push({ k: 'pop', x: wx - 10 + i * 6, y: wy + 30, by: wy + 40 + i * 6, t: -i * 6, cap: 0, i, pack: S.pack, n, sp: this.spd() * 1.1 }); Chip.sfx('cape'); }
      if (B.t > (fast ? 150 : 190) + (B.pend ? 30 : 0)) { B.st = 'open'; B.t = 0; B.pend = 0; Chip.sfx('hat'); }
    } else if (B.st === 'open') {
      // hat raised: his face is the weak point
      if (this.inBeam(wx, wy + 18, 12)) { B.hp -= this.easy() ? 1.2 : 1; B.hit = 4; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (S.frame % 4 === 0) this.sparks(wx + (rng(S) * 20 - 10), wy + 18, 2, 'l'); }
      if (B.hp <= 0) return this.bossDie(B, wx, wy + 18);
      if (B.t > (this.easy() ? 130 : fast ? 72 : 88)) { B.st = 'closed'; B.t = 0; B.cyc++; }
    }
  },
  /* THUNDERHEAD (the 3F boss, stage 12 of the 16-stage run): a storm cloud with a face that rides the sky over the
     track. It strikes the rail ahead with lightning: a spot on the rail is marked (a ring of sparks and a dotted line
     from the cloud) and counts down; when the bolt falls the cart must not be on it. Jumping is no use: the bolt is a
     column. Speed up (→) to be past it, or brake (←) to arrive after it. A strike is only called when either way
     gets clear of it even for a player who reacts REACT frames late, with no broken rail near the spot or on the way.
     Its weak point: while it charges a strike, its heart glows through a rent in the cloud: light it then. */
  stormHeart(B) { return { x: this.S.cam.x + B.sx, y: this.S.cam.y + B.sy + 30 }; },
  stepStorm(B) {
    const S = this.S, C = S.C, csy = C.y - S.cam.y, fast = B.hp < B.max / 2, hard = !this.easy();
    // while it drifts it rides high; to charge it comes down over the cart (kept at its side, whatever the pace), so the
    // heart it bares is in reach of the light even on a low battery or with → / ← held (こあ 2026-12-16「移動ボタンを
    // 入れているとダメージが入りません」: the heart rode 100 px off, past a short beam, and the cart's place on the screen
    // shifts with its pace)
    const ch = B.st === 'charge', csx = C.x - S.cam.x;
    const tx = ch ? csx + 60 : 188, ty = (ch ? csy - 90 : Math.max(16, csy - 112)) + Math.sin(B.t / 37) * (ch ? 3 : 5);
    for (const k of B.strikes) { k.t--; if (k.t === 0) { k.bolt = 10; S.flash = 6; S.shake = 6; Chip.sfx('thud'); } if (k.bolt > 0) { k.bolt--; if (!C.inv && S.mode === 'play' && Math.abs(C.x - k.x) < 13) { this.die('ghost'); return; } } }
    B.strikes = B.strikes.filter(k => k.t > 0 || k.bolt > 0);
    if (B.st === 'enter') { B.sx += (tx - B.sx) * 0.04; B.sy = ty; if (B.t > 90) { B.st = 'drift'; B.t = 0; } return; }
    B.sx += (tx + Math.sin(B.t / 90) * (ch ? 8 : 22) - B.sx) * (ch ? 0.07 : 0.04); B.sy += (ty - B.sy) * 0.06;
    if (B.st === 'drift') {
      if (B.t > (fast ? 45 : 70)) { B.st = 'charge'; B.t = 0; B.n = fast && hard ? 4 : 3; B.callT = -99; Chip.sfx('hat'); }
    } else if (B.st === 'charge') {
      // the heart glows through the cloud for a moment each time it calls a bolt (STORM_OPEN frames): light it then
      // (こあ 2026-12-19「攻撃できる時間が長すぎて当て続ける＋1ミスで倒せてしまう」: it was bare the whole charge, ~80% of
      // the fight, and fell in about two charges)
      const h = this.stormHeart(B);
      if (B.open > 0) B.open--;
      if (B.open > 0 && this.inBeam(h.x, h.y, 10)) { B.hp -= this.easy() ? 1.4 : 1; B.hit = 4; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (S.frame % 4 === 0) this.sparks(h.x + (rng(S) * 14 - 7), h.y, 2, 'l'); }
      if (B.hp <= 0) { B.strikes = []; return this.bossDie(B, h.x, h.y); }
      // call the strikes, one at a time, each when it can be dodged fairly
      // (the next may be called while one is still to fall, once that one is close: its bolt is kept off the way out
      // of the new one). When angry, every other call may be a pair: one bolt where speeding up would take the cart
      // and one where braking would, so the way through is to hold the pace.
      if (B.n > 0 && B.t > 20 && B.t - B.callT > 50 && !B.strikes.some(k => k.t > 45)) {
        const ks = this.stormCall(fast && B.n % 2 === 0 && !B.strikes.length);
        if (ks) { B.strikes.push(...ks); B.n--; B.callT = B.t; B.open = B.op0 = this.easy() ? STORM_OPEN_EASY : STORM_OPEN; Chip.sfx('spit'); }
      }
      if (B.t > 150 && !B.strikes.length && (B.n === 0 || B.t > 340)) { B.st = 'drift'; B.t = 0; B.cyc++; B.open = 0; }
    }
  },
  // where to strike: the spot where the cart would be T frames on at its present pace, so it has to change pace; only
  // if speeding up or braking (starting REACT frames late) gets it CLR px clear of the spot at T on whole rail, and the
  // rail round the spot and on all three ways there is whole
  stormCall(pair) {
    const S = this.S, L = this.L, REACT = 22, CLR = 26, gaps = L.marks.filter(m => m.k === 'gap'), curIn = IN.h('r') ? { r: 1 } : IN.h('l') ? { l: 1 } : {};   // (for REACT frames the player is still on the old pace)
    const run = (inp, n, c0) => { const C = Object.assign({}, S.C), out = []; for (let i = 0; i <= n; i++) { out.push({ x: C.x, air: C.rail < 0 }); Ph.step(C, i < REACT ? (c0 || curIn) : inp, L); } return out; };
    const bad = (p, a, b) => { for (let k = a; k <= b; k++) { const q = p[k]; if (!q || q.air || gaps.some(m => m.x + m.w > q.x - 30 && m.x < q.x + 30)) return true; } return false; };
    // a way that runs into a bolt already called (while it falls, with room to spare) is no way out
    const hit = p => B0.some(k => { for (let i = Math.max(0, k.t - 2); i <= k.t + 12 && i < p.length; i++) if (Math.abs(p[i].x - k.x) < 20) return true; return false; });
    const B0 = S.boss.strikes;
    // aimed at the pace the cart is held at now (こあ 2026-12-16「ずっとFASTにしてると狙いがズレて初見で倒せました」: it
    // used to aim at the cruise, so a cart kept on → was never there): the way out is a change of pace, faster or slower
    const cur = IN.h('r') ? { r: 1 } : IN.h('l') ? { l: 1 } : {}, other = cur.r ? [{}, { l: 1 }] : cur.l ? [{ r: 1 }, {}] : [{ r: 1 }, { l: 1 }];
    for (const T of [110, 100, 120, 90, 130, 140, 150]) {
      const n = run(cur, T + 14), o = other.map(q => run(q, T + 14)), x = n[T].x;
      const f = o.reduce((a, b) => b[T].x > a[T].x ? b : a), sl = o.reduce((a, b) => b[T].x < a[T].x ? b : a);
      if (bad(n, 10, T + 14)) continue;
      const spot = sx => !gaps.some(m => m.x + m.w > sx - 40 && m.x < sx + 40) && Ph.railBelow(L, sx, S.cam.y - 60);
      if (pair) {
        // the pair: where speeding up and where braking would take the cart, holding the pace keeps clear of both
        const fx = f[T].x, bx = sl[T].x; if (fx - x < CLR + 6 || x - bx < CLR + 6) continue;
        const a = spot(fx), b = spot(bx); if (!a || !b || !spot(x)) continue;
        return [{ x: fx, y: a.y, t: T, T, bolt: 0 }, { x: bx, y: b.y, t: T, T, bolt: 0 }];
      }
      const fOk = f[T].x - x > CLR && !bad(f, 10, T + 14) && !hit(f), sOk = x - sl[T].x > CLR && !bad(sl, 10, T + 14) && !hit(sl);
      if (!fOk && !sOk) continue;
      const rb = spot(x); if (!rb) continue;
      return [{ x, y: rb.y, t: T, T, bolt: 0 }];
    }
    return null;
  },
  /* KING CUCKOO (the 2F boss, stage 8 of the 16-stage run): a haunted cuckoo clock that floats over the track. Its
     weak point is the brass bob of its pendulum, swinging in a wide arc under it: keep the light on the bob as it
     swings (↑↓ follow it) while it glows. On the hour it strikes: the bob goes dark, the cuckoo bursts out of its door
     and kicks cogs down onto the rail ahead, and they roll back along it at the cart, to be jumped or lit. A cog is
     only let go when it can meet the cart on whole rail with room to jump it (like Mr. Midnight's balls). */
  clockPivot(B) { return { x: this.S.cam.x + B.sx, y: this.S.cam.y + B.sy + 52 }; },
  clockBob(B) { const p = this.clockPivot(B), L0 = 50; return { x: p.x + Math.sin(B.pa) * L0, y: p.y + Math.cos(B.pa) * L0 }; },
  stepClock(B) {
    const S = this.S, C = S.C, csy = C.y - S.cam.y, fast = B.hp < B.max / 2, hard = !this.easy();
    const tx = 196, ty = Math.max(24, csy - 124) + Math.sin(B.t / 46) * 4;
    // the pendulum: a free swing, kept going (wider and quicker when angry); on the hour it is held still a moment
    const amp = (fast ? 0.95 : 0.8), per = fast ? 96 : 120;
    if (B.st !== 'chime') { B.ph = (B.ph || 0) + Math.PI * 2 / per; B.pa = Math.sin(B.ph) * amp; }
    else B.pa *= 0.9;
    if (B.st === 'enter') { B.sx += (tx - B.sx) * 0.04; B.sy = ty; if (B.t > 90) { B.st = 'swing'; B.t = 0; } return; }
    B.sx += (tx + Math.sin(B.t / 80) * 14 - B.sx) * 0.05; B.sy += (ty - B.sy) * 0.08;
    const bob = this.clockBob(B), body = { x: S.cam.x + B.sx, y: S.cam.y + B.sy };
    if (B.st === 'swing') {
      if (this.inBeam(bob.x, bob.y, 9)) { B.hp -= this.easy() ? 1.4 : 1; B.hit = 4; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (S.frame % 4 === 0) this.sparks(bob.x + (rng(S) * 12 - 6), bob.y, 2, 'l'); }
      if (B.hp <= 0) return this.bossDie(B, bob.x, bob.y);
      if (B.t % 60 === 0) Chip.sfx('tick');
      if (B.t > (fast ? 200 : 250)) { B.st = 'chime'; B.t = 0; B.cog = fast && hard ? 3 : 2; B.cogT = 0; Chip.sfx('hat'); }
    } else if (B.st === 'chime') {
      // the cuckoo bursts out (frames 10..), then kicks the cogs out one by one: each only when it can be met fairly
      if (B.t === 12) { Chip.sfx('cape'); S.pops.push({ x: body.x - 4, y: body.y - 20, t: 50, n: 'CUCKOO!', c: 'l' }); }
      if (B.t > 24 && B.cog > 0 && B.t - B.cogT > 26) { const c = this.cogLaunch(); if (c) { S.shots.push(c); B.cog--; B.cogT = B.t; Chip.sfx('toss'); } }
      if (B.t > 24 + 26 * 3 + 40 || (B.cog === 0 && B.t - B.cogT > 30)) { B.st = 'swing'; B.t = 0; B.cyc++; B.cog = 0; }
    }
  },
  // a cog to roll at the cart: it appears on the rail at the right edge and rolls left along it at COG px a frame. It
  // must meet the cart on whole rail (no broken rail from 30 frames before to 12 after, as ringFlight), and the rail it
  // rolls along from the edge to there must be whole too (a cog never falls into a gap on the way). null if not now.
  cogLaunch() {
    const S = this.S, L = this.L, COG = 0.9, path = this.cartPath(150), gaps = L.marks.filter(m => m.k === 'gap');
    const sx = S.cam.x + SW + 8;
    for (let t = 50; t < 140; t++) {
      const q = path[t]; if (!q) break;
      const meet = sx - COG * t; if (Math.abs(meet - q.x) > 6) continue;
      let ok = true;
      for (let k = Math.max(0, t - 30); k <= Math.min(path.length - 1, t + 12) && ok; k++) { const p = path[k]; if (p.air || gaps.some(m => m.x + m.w > p.x - 28 && m.x < p.x + 28)) ok = false; }
      if (!ok || gaps.some(m => m.x + m.w > meet - 20 && m.x < sx + 10)) continue;
      if (S.gh.some(g => g.k === 'imp' && g.st !== 'caught' && Math.abs(g.x - meet) < 120)) continue;   // (not where a bolton is hopping in too: two jumps at once)
      const rb = Ph.railBelow(L, sx, S.cam.y - 40); if (!rb) continue;
      return { k: 'cog', x: sx, y: rb.y, vx: -COG, vy: 0, g: 0, t: 0, rot: 0 };
    }
    return null;
  },
  // a firework shell: it rises from the sea at the spot where the cart would be ~130 frames on if it just rode, bursts at
  // frame 40 and lets its embers drift down over ~90 px of rail, reaching it around frame 125-140. Riding on, the cart
  // meets them; braking lets them land first, full speed is past before they come down (or light them away). The spot
  // needs whole rail from 30 frames before to 20 after (no jump to share), else not now.
  shellLaunch() {
    const S = this.S, L = this.L, path = this.cartPath(170), gaps = L.marks.filter(m => m.k === 'gap');
    for (let T = 130; T <= 160; T += 5) {
      let ok = !!path[T + 20];
      for (let k = T - 30; k <= T + 20 && ok; k++) { const p = path[k]; if (!p || p.air || gaps.some(m => m.x + m.w > p.x - 40 && m.x < p.x + 40)) ok = false; }
      if (!ok) continue;
      const q = path[T], rb = Ph.railBelow(L, q.x, q.y - 4); if (!rb) continue;
      return { k: 'shell', x: q.x, y: S.cam.y + PH + 10, y0: S.cam.y + PH + 10, ry: rb.y, by: rb.y - 84, t: 0, c: 'pmxC'[S.frame % 4] };
    }
    return null;
  },
  /* THE MANOR (the last boss, stage 5 of the short run and 16 of the 16-stage run). (こあ 2026-12-15「5ボスのRUNなどは
     全然緊張感ない、もっと面白いボスに」) The house overtakes the cart with a leap and runs on ahead of it down the track,
     opening its windows one at a time (light the ghost in the open one until the glass shatters), and as it runs it
     throws its furniture back onto the rail in front of the cart: chairs, to be jumped (a held jump) or smashed with
     the light; and once a window is broken, wardrobes, too tall for anything but a well-timed full jump, so better
     burnt away with the light before the cart gets there, which takes the light off the window. Each piece is marked
     where it will land, lands well before the cart arrives, and only ever on whole rail with no broken rail near it
     before or after (furnLaunch). With the three windows gone it turns at bay and the eye in its door opens. */
  stepManor(B) {
    const S = this.S, C = S.C, my = C.y - S.cam.y - 92;
    B.my = B.my == null ? my : B.my + (my - B.my) * 0.05;
    if (B.st === 'enter') {
      // it comes up from behind and leaps clean over the cart, to land on the track ahead
      const k = Math.min(1, B.t / 110), e = k * k * (3 - 2 * k); B.sx = -140 + (146 + 140) * e; B.sy = -Math.sin(k * Math.PI) * 76; B.wx = S.cam.x + B.sx;
      if (B.t === 50) Chip.sfx('roar');
      if (B.t >= 110) { B.st = 'win'; B.t = 0; S.shake = 14; Chip.sfx('thud'); }
      return;
    }
    if (B.st === 'win' || B.st === 'door') {
      B.sx += ((B.st === 'door' ? 124 : 146) + Math.sin(B.t / 50) * (B.st === 'door' ? 4 : 10) - B.sx) * 0.05; B.sy = B.st === 'door' ? Math.sin(B.t / 23) * 3 : -Math.abs(Math.sin(B.t / 7)) * 3; B.wx = S.cam.x + B.sx;   // (in the door the eye comes within reach of a weak light)
      const hx = S.cam.x + B.sx, hy = S.cam.y + this.manorY();
      if (B.st === 'win') {
        // the windows open one at a time: light the ghost face in an open one until it shatters
        if (B.wo < 0 && B.t % 70 === 30 && B.t >= (B.next || 0)) { const left = [0, 1, 2].filter(i => B.win[i]); B.wo = left[(B.t / 70 | 0) % left.length]; B.open = 0; Chip.sfx('creak'); }
        if (B.wo >= 0) {
          B.open++;
          const w = this.manorWin(B.wo), wx = hx + w.x, wy = hy + w.y;
          if (B.open > 12 && this.inBeam(wx, wy, 10)) { B.wcap[B.wo] += this.easy() ? 1.4 : 1; B.hit = 3; if (S.frame % 6 === 0) Chip.sfx('bosshit'); }
          if (B.wcap[B.wo] >= 75) { B.next = B.t + 90; B.win[B.wo] = 0; this.sparks(wx, wy, 16, '6'); Chip.sfx('glass'); this.addScore(2000, wx, wy - 10, 'm'); B.wo = -1; B.hp--; S.shake = 8; if (B.hp <= 0) { B.st = 'door'; B.t = 0; Chip.sfx('roar'); } }
          else if (B.open === 60 && this.clearAhead(90)) { S.gh.push({ k: 'sheet', x: wx, y: wy, by: wy, t: 0, ph: 0, cap: 0, sp: this.spd() * 1.4 }); Chip.sfx('spit'); }
          else if (B.open > 160) { B.wo = -1; }
        }
        // the furniture: a throw every THROW frames (sooner as the windows go); the house winds up (FW frames: it
        // rears back, its door gapes), then throws the piece when furnLaunch finds a fair place for it
        const broke = 3 - B.hp, THROW = [170, 140, 120][broke], FW = 20;
        if (B.t % THROW === THROW - 40) B.fpend = 1;
        if (B.fpend && !B.fw && B.t % 3 === 0) { const kind = broke > 0 && !this.easy() && B.fn % 3 === 2 ? 'robe' : 'chair', p = this.furnLaunch(kind, FW); if (p) { B.fpend = 0; B.fw = FW; B.fq = p; Chip.sfx('creak'); } }
        if (B.fw > 0 && --B.fw === 0) { const p = B.fq, hx = S.cam.x + B.sx + 48, hy = S.cam.y + this.manorY() + 40; p.x = hx; p.y = hy; p.vx = (p.tx - hx) / p.T; p.vy = (p.ty - hy - 0.5 * p.g * p.T * p.T) / p.T; S.shots.push(p); B.fq = null; B.fn++; Chip.sfx('toss'); }
      } else {
        // the door: a great eye at the heart of the house
        const open = B.t > 40;
        // the eye blinks red for DWIND frames, then spits three orbs one after another, slowly, straight at the lamp:
        // a light kept on the eye burns them on the way (the spread of three used to wall off the cart)
        const DWIND = 24;
        if (open && B.t % 100 === 60) B.pend = 1;
        if (B.pend && !B.dwind && !B.dq && this.clearAhead(DWIND + 130)) { B.pend = 0; B.dwind = DWIND; Chip.sfx('hat'); }
        if (B.dwind > 0 && --B.dwind === 0) { B.dq = 3; B.dqt = 0; }
        if (B.dq > 0 && B.dqt++ % 18 === 0) {   // (one at a time, from the eye as it is now: the house rolls on with the cart)
          const o = this.lamp(), ex = hx + 48, ey = hy + 70, d = Math.hypot(o.x - ex, o.y - ey) || 1;
          S.shots.push({ k: 'orb', x: ex, y: ey, vx: (o.x - ex) / d * 1.1, vy: (o.y - ey) / d * 1.1, g: 0, t: 0, ride: 1 }); B.dq--; Chip.sfx('spit');
        }
        if (open && this.inBeam(hx + 48, hy + 70, 15)) { B.core -= this.easy() ? 1.4 : 1; B.hit = 4; if (S.frame % 6 === 0) Chip.sfx('bosshit'); if (S.frame % 4 === 0) this.sparks(hx + 48 + rng(S) * 16 - 8, hy + 70, 2, 'l'); }
        if (B.core <= 0) return this.bossDie(B, hx + 48, hy + 60);
      }
    }
  },
  // a piece of furniture for the house to throw after `wait` frames: it lands FL frames after the throw, on the rail at
  // the spot the cart reaches about T frames from now at its present pace (it must land at least 50px in front of the
  // cart). Only where the rail is whole for 80px before the spot and 50px after, the cart is on the rail for 40 frames
  // before it gets there, and no other piece lies within 90px. null if there is no such spot now.
  furnLaunch(kind, wait) {
    const S = this.S, L = this.L, B = S.boss, FL = 44, path = this.cartPath(170), gaps = L.marks.filter(m => m.k === 'gap');
    const hx = S.cam.x + B.sx + 48, hy = S.cam.y + this.manorY() + 40;
    for (const T of [100, 90, 112, 82, 124, 136]) {
      const q = path[T]; if (!q) continue;
      const x = Math.round(q.x + 34), land = path[wait + FL]; if (!land || x - land.x < 70) continue;
      if (gaps.some(m => m.x + m.w > x - 80 && m.x < x + 50)) continue;
      let ok = true; for (let k = Math.max(0, T - 40); k <= T + 8 && ok; k++) if (!path[k] || path[k].air) ok = false; if (!ok) continue;
      if (S.shots.some(b => b.k === 'furn' && Math.abs(b.tx - x) < 90)) continue;
      const rb = Ph.railBelow(L, x, S.cam.y - 60); if (!rb) continue;
      const tt = FL, y0 = hy, vx = (x - hx) / tt, g = 0.12, vy = (rb.y - y0 - 0.5 * g * tt * tt) / tt;
      return { k: 'furn', kind, x: hx, y: y0, vx, vy, g, t: 0, T: FL, tx: x, ty: rb.y, land: 0, cap: 0, rot: 0 };
    }
    return null;
  },
  // the house's face, baked (12-15「他のボスでディティールが弱いものも」): weathered clapboard with peeling patches and nail
  // heads, corner boards, a dentil frieze under the eaves, a fieldstone foundation, ivy up the left corner, and a split
  // board; drawn over the siding (canvas 96x64 = walls x+2.., y+26..)
  manorFace(g) {
    R(g, 2, 2, 92, 4, '1'); for (let x = 4; x < 90; x += 3) R(g, x, 4, 2, 2, 'w'); R(g, 4, 6, 86, 1, 'H');
    for (let k = 0; k < 8; k++) { const y = 7 + k * 7; R(g, 4, y, 86, 1, 'u'); for (let x = 9 + (k % 2) * 11; x < 86; x += 22) R(g, x, y + 3, 1, 1, '2'); }
    for (let i = 0; i < 26; i++) { const x = 6 + Math.floor(hsh(i, 61) * 78), y = 8 + Math.floor(hsh(61, i) * 48), w = 2 + Math.floor(hsh(i, 62) * 6); R(g, x, y, w, 2, i % 3 ? 'H' : '2'); if (i % 3 === 0) R(g, x, y, w, 1, 'u'); }
    R(g, 4, 6, 3, 50, 'w'); R(g, 5, 6, 1, 50, '6'); R(g, 84, 6, 4, 50, '2'); R(g, 84, 6, 1, 50, 'H');
    R(g, 74, 16, 1, 12, '1'); line(g, 74, 22, 77, 27, '1'); R(g, 75, 17, 2, 3, '0');
    R(g, 2, 54, 92, 9, '9'); for (let r = 0; r < 2; r++) for (let x = 2 + r * 4; x < 92; x += 9) { R(g, x, 55 + r * 4, 7, 3, hsh(x, r) < 0.3 ? '8' : '3'); R(g, x, 55 + r * 4, 7, 1, '8'); } R(g, 2, 54, 92, 1, '1');
    for (let y = 54; y > 18; y -= 2) { const x = 8 + Math.round(Math.sin(y / 5) * 2 + (54 - y) * 0.06); R(g, x, y, 1, 2, 'j'); if (y % 4 === 0) { R(g, x - 2, y, 2, 2, 'i'); R(g, x - 1, y, 1, 1, 'h'); } if (y % 6 === 1) { R(g, x + 1, y + 1, 2, 2, 'i'); R(g, x + 2, y + 1, 1, 1, 'h'); } if (y < 40 && y % 8 === 0) line(g, x, y, x + 6, y - 3, 'j'); }
  },
  manorY() { const B = this.S.boss; return Math.round((B && B.my != null ? B.my : 30) + (B ? B.sy : 0)); },
  manorWin(i) { return [{ x: 20, y: 34 }, { x: 76, y: 34 }, { x: 48, y: 14 }][i]; },
  bossDie(B, x, y) {
    const S = this.S; B.dead = 1; B.t2 = 0; S.shots = []; for (const g of S.gh) { if (g.st !== 'caught') { g.st = 'caught'; g.ct = 0; } }
    this.addScore(B.k === 'ring' ? 10000 : B.k === 'clock' ? 15000 : B.k === 'storm' ? 18000 : 20000, x, y - 20, 'm'); Chip.stop(); Chip.sfx('bossdie'); S.shake = 30;
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; S.fx.push({ k: 'conf', x, y, vx: Math.cos(a) * (1 + (i % 4) * 0.6), vy: Math.sin(a) * (1 + (i % 3) * 0.7) - 1, t: 60 + (i % 5) * 10, c: 'pmxCls'[i % 6] }); }
    S.pops.push({ x, y: y - 40, t: 120, n: B.k === 'ring' ? 'BRAVO!' : B.k === 'clock' ? "TIME'S UP!" : B.k === 'storm' ? 'CLEAR SKIES!' : 'THE MANOR FALLS!', c: 'm' });
    // skip ahead to the last lap so the station comes soon (everything moves together: nothing seen jumps)
    const L = this.L, lapN = Math.floor((S.C.x - L.bossX) / L.lap), jump = Math.max(0, 5 - lapN) * L.lap;
    if (jump) this.shiftWorld(jump);
    setTimeout(() => { if (this.S === S && S.mode === 'play') Chip.play(ST.DEFS[S.stage].music); }, 2500);
  },

  /* ---------------- the bonus stage between rounds (stages.js bonus) ---------------- */
  stepBonus() {
    const S = this.S, L = this.L, C = S.C;
    if (S.bat <= 0 && !S.lit && !S.bonusOut) { S.bonusOut = 1; S.pops.push({ x: C.x + 70, y: C.y - 60, t: 100, n: 'OUT OF POWER!', c: 'p' }); Chip.sfx('dud'); }
    if (S.bonusOut && ++S.bonusOut > 80 || (L.goal && C.x >= L.goal)) { S.mode = 'clear'; S.t = 0; Chip.stop(); Chip.play('clear'); S.tally = this.tally(); }
  },
  tallyBonus() {
    const S = this.S, n = S.caught - S.caught0, rows = [['GHOSTS', n, 500]];
    if (n >= this.L.total) rows.push(['PERFECT!', 1, 20000]);
    return { rows, i: 0, sh: 0 };
  },
  /* ---------------- the tutorial: ten short lessons on real track (stages.js TUT) ---------------- */
  startTutorial() {
    this.S = { mode: 'intro', t: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 1e9, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, frame: 0, tut: { i: 0 } };
    this.loadStage(true); Chip.hold('st1', () => this.S.tut);
  },
  tutInfo() { const S = this.S; return S && S.tut && S.mode !== 'clear' ? { key: ST.TUT[S.tut.i].key, n: S.tut.i + 1, of: ST.TUT.length, ok: !!S.tut.ok } : null; },
  // the lesson's line, drawn on the screen itself: Japanese in the 16px glyphs, other languages in the arcade font when every
  // letter is in it (English, Indonesian…); null leaves it to the page's caption (accents, other scripts)
  tutLines() {
    const S = this.S; if (!S || !S.tut || S.mode === 'clear') return null;
    const k = (this.tutKeys && this.tutKeys()) || { J: 'Z', F: 'X' }, sub = s => s.replace(/\{J\}/g, k.J).replace(/\{F\}/g, k.F);
    if (this.ja()) { const fw = c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0), sj = s => s.replace(/\{J\}/g, fw(k.J)).replace(/\{F\}/g, fw(k.F)); return { ja: 1, l: JA.tut[S.tut.i].map(sj) }; }
    const t = this.tutStr && this.tutStr(ST.TUT[S.tut.i].key); if (!t) return null;
    const u = sub(t).replace(/[\u2018\u2019]/g, "'").toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic) or too long for 3 lines: the hall's dot letters (js/tutfont.js)
    for (const ch of u) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(sub(t), 296);
    const l = []; let cur = '';
    for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 37 && cur) { l.push(cur); cur = w; } else cur = n; }
    if (cur) l.push(cur);
    return l.length > 3 ? BB.TF.lines(sub(t), 296) : { ja: 0, l };
  },
  drawTutCap() {
    const S = this.S, T = this.tutLines(); if (!T) return;
    const g = D.g, big = T.ja || T.u, lh = big ? 18 : 10, h = T.l.length * lh + (big ? 6 : 8);
    const w = Math.min(312, Math.max(...T.l.map(s => T.u ? BB.TF.w(s) : T.ja ? this.jw(s) : D.tw(s))) + 20), x = 160 - (w >> 1), y = 20;
    // see-through while the cart or a ghost is behind it
    const C = S.C, cy = C ? C.y - S.cam.y + PY : 999, under = cy - 30 < y + h;
    g.globalAlpha = under ? 0.35 : 0.82; D.rect(x + 1, y, w - 2, h, '0'); D.rect(x, y + 1, w, h - 2, '0');
    g.globalAlpha = under ? 0.5 : 1;
    const bc = S.tut.ok ? 'm' : '4'; D.rect(x + 2, y, w - 4, 1, bc); D.rect(x + 2, y + h - 1, w - 4, 1, bc); D.rect(x, y + 2, 1, h - 4, bc); D.rect(x + w - 1, y + 2, 1, h - 4, bc);
    D.px(x + 1, y + 1, bc); D.px(x + w - 2, y + 1, bc); D.px(x + 1, y + h - 2, bc); D.px(x + w - 2, y + h - 2, bc);
    const c = S.tut.ok ? 'm' : '7';
    T.l.forEach((s, i) => { if (T.u) BB.TF.text(s, 160, y + 3 + i * lh, c, { a: 'c' }); else if (T.ja) this.jtext(s, 160, y + 3 + i * lh, c, { a: 'c' }); else D.text(s, 160, y + 5 + i * lh, c, { a: 'c' }); });
    g.globalAlpha = 1;
  },
  // the lesson's goal; once met: OK!, nothing can spoil it, and the next lesson starts a little later
  stepTut() {
    const S = this.S, T = S.tut, d = ST.TUT[T.i], L = this.L, C = S.C;
    const atGoal = L.goal && C.x >= L.goal;
    let met = false;
    if (d.goal === 'goal') met = atGoal;
    else if (d.goal === 'catch') met = T.c >= d.n;
    else if (d.goal === 'chain') met = S.chain >= d.n;
    else if (d.goal === 'bat') met = !!T.bat;
    else if (d.goal === 'up') met = (L.tups || []).some(u => C.x > u.x && C.x < u.x + 160 && C.y < u.y + 12);
    if (!T.ok && met) {
      T.ok = 1; T.okT = 0; Chip.sfx('oneup'); S.pops.push({ x: C.x, y: C.y - 44, t: 70, n: 'OK!', c: 'm' }); this.sparks(C.x, C.y - 20, 12, 'm'); if (this.onTut) this.onTut();
    }
    if (T.ok) { C.inv = Math.max(C.inv || 0, 2); if (++T.okT > 75) { if (T.i + 1 >= ST.TUT.length) { S.mode = 'clear'; S.t = 0; Chip.release(); Chip.stop(); Chip.play('clear'); if (this.onTut) this.onTut(); return; } T.i++; S.cp = -200; S.cpi = 0; this.loadStage(true); } return; }
    // at the station without the goal: the lesson starts again
    if (atGoal) { S.cp = -200; S.cpi = 0; this.loadStage(true); S.pops.push({ x: S.C.x + 60, y: S.C.y - 50, t: 90, n: 'TRY AGAIN!', c: 'p' }); Chip.sfx('dud'); }
  },
  endTutorial(done) {
    if (done) { const r = BB.load(); r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.selectMode(); if (done) this.S.sel = 1; Chip.stop(); Chip.play('title'); if (this.onTut) this.onTut();
  },

  /* ---------------- miss, clear, continue ---------------- */
  die(why) {
    const S = this.S; if (S.mode !== 'play' || (S.tut && S.tut.ok)) return;
    S.mode = 'dying'; S.t = 0; S.why = why; S.miss++;
    if (!S.tut) Chip.stop(); Chip.sfx(why === 'fall' ? 'fall' : 'scream');
    S.C.dvx = 1.2; S.C.dvy = why === 'fall' ? 0 : -3.5; S.C.rot = 0;
  },
  stepDying() {
    const S = this.S, C = S.C;
    if (S.t === 30 && !S.tut) Chip.play('miss');
    if (S.tut && S.t > 100) { S.cp = -200; S.cpi = 0; S.got = null; this.loadStage(true); return; }   // a lesson just starts again
    if (S.why !== 'fall') { C.x += C.dvx; C.y += C.dvy; C.dvy += 0.18; C.rot += 0.15; }
    for (const g of S.gh) g.t++;
    if (S.t > 150) {
      S.lives--;
      if (S.lives <= 0) {
        if (S.cont > 0) { S.mode = 'continue'; S.t = 0; S.cs = 0; Chip.stop(); return; }
        return this.gameOver();
      }
      this.spawnAt(S.cp); S.mode = 'intro'; S.t = S.boss && S.boss.dead ? 100 : 60; Chip.play('again');   // (after the boss: a short READY; 'again': the start jingle's ending alone, which ends inside the READY)
    }
  },
  gameOver() { const S = this.S; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); },
  stepContinue() {
    const S = this.S;
    if (IN.p('l') || IN.p('r')) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t % 60 === 1) Chip.sfx('tick');
    if (IN.p('a') || IN.p('st')) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = EXT1; Chip.sfx('coin'); this.spawnAt(S.cp); S.mode = 'intro'; S.t = 60; Chip.play('again'); return; }
      return this.gameOver();
    }
    if (IN.p('b') || S.t > 600) this.gameOver();
  },
  allTk() { const S = this.S, L = this.L; return !S.tut && !S.bonusRun && L && L.tkMax > 0 && S.tickets >= L.tkMax; },
  tally() {
    const S = this.S; if (S.bonusRun) return this.tallyBonus();
    // the station tally (ticket rows are worth 100 each here); the time bonus: every second under the stage's par is 200
    const rows = [['TICKETS', S.tickets, 100], ['GHOSTS', S.caught, 50], ['BATTERY', Math.round(S.bat), 10]];
    const sec = Math.floor((S.tPlay || 0) / 60), left = Math.max(0, this.par() - sec);
    if (left > 0) rows.push(['TIME BONUS', left, 200]);
    const tiers = GTIERS.filter((t, i) => (S.uniq || 0) >= tierN(this.L, i));
    if (tiers.length) rows.push(['GHOST BONUS', 1, tiers.reduce((a, t) => a + t[1], 0), tiers.length]);
    if (this.allTk()) rows.push(['ALL TICKETS', 1, TK_ALL]);
    if (!S.miss) rows.push(['NO MISS', 1, 5000]);
    // over par: every second past it takes 100 back from the bonus (こあ 2026-12-16「パーを超えるとボーナスから減点するようにしたい」),
    // never more than the tally adds, so a slow ride still keeps its score. The line goes in after the time line's place.
    const over = sec - this.par();
    if (over > 0 && !S.bonusRun && !S.tut) {
      const pos = rows.reduce((a, r) => a + r[1] * r[2], 0), pen = Math.min(over * TIME_OVER, pos);
      if (pen > 0) rows.splice(3, 0, ['TIME OVER', over, -TIME_OVER, pen]);
    }
    return { rows, i: 0, sh: 0 };
  },
  stepClear() {
    const S = this.S, T = S.tally;
    if (S.tut) { Ph.step(S.C, {}, this.L); this.stepCam(); if (S.t > 260 || (S.t > 90 && IN.p('a'))) this.endTutorial(true); return; }
    // the cart rolls on through the station gate
    Ph.step(S.C, {}, this.L); this.stepCam();
    if (S.t > 90 && T.i < T.rows.length && S.t % 24 === 0) { const r = T.rows[T.i]; this.addScore(r[0] === 'TIME OVER' ? -r[3] : r[1] * r[2]); T.i++; Chip.sfx('tally'); }
    if (S.t > 90 + 24 * T.rows.length + 120 || (S.t > 120 && T.i >= T.rows.length && IN.p('a'))) {
      if (S.bonusRun) { S.bonusRun = 0; S.bonusOut = 0; S.round++; S.stage = 0; this.loadStage(true); return; }
      if (S.stage + 1 >= ST.count) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('fin'); return; }   // ('fin': the ending tune once, closing with the two panels)
      S.stage++;
      if (ST.MAP16) { S.mode = 'map'; S.t = 0; return; }   // the manor map first, then the next stage
      this.loadStage(true);
    }
  },
  /* ---------------- the story ---------------- */
  storyPanel() { const S = this.S; return S.mode === 'opening' ? OPENING[S.sp] : ENDING[S.sp]; },
  stepStory() {
    const S = this.S, pn = this.storyPanel(), full = pn.l.join('').length * 2 + 20, a = IN.p('a');
    const panels = S.mode === 'opening' ? OPENING : ENDING;
    if (S.mode === 'opening' && IN.p('st') && S.t > 10) { S.stage = 0; this.loadStage(true); return; }
    if (a && S.t < full) { S.t = full; return; }
    if ((a && S.t > full) || S.t > full + 220) {
      S.sp++; S.t = 0;
      if (S.sp >= panels.length) {
        if (S.mode === 'opening') { S.stage = 0; this.loadStage(true); }
        else if (this.easy()) { S.mode = 'gameover'; S.t = 0; S.fin = 1; Chip.play('fin'); }
        else { S.bonusRun = 1; S.caught0 = 0; this.loadStage(true); }   // the parade, then the next round (its catches from 0: loadStage clears S.caught)
      }
    }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('coin'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); }
    else if (IN.p('b')) { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  afterGame() {
    const S = this.S, sc = this.scores();
    if (S.score > sc[sc.length - 1].s) { S.mode = 'entry'; S.t = 0; const last = BB.load().name; S.name = (typeof last === 'string' && last.length === 3 ? last : 'AAA').split(''); S.ni = 0; Chip.play('entry'); }
    else { this.S = this.attractState(); Chip.play('title'); if (this.onEnd) this.onEnd(); }
  },
  stepEntry() {
    const S = this.S, AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.-♥★';
    let k = AL.indexOf(S.name[S.ni]); if (k < 0) k = 0;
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
    const sc = this.scores().concat([{ n: S.name.join(''), s: S.score }]).sort((a, b) => b.s - a.s).slice(0, 10);
    r.scores[this.boardKey(S.gm)] = sc; r.name = S.name.join(''); BB.save(r);
    this.S = this.attractState(); this.S.mode = 'scores'; this.S.board = S.gm; this.S.hl = S.name.join('') + S.score;
    Chip.play('title'); if (this.onEnd) this.onEnd();
  },
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 660 : 480;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  // particles
  sparks(x, y, n, c) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (this.S.frame || 0); this.S.fx.push({ k: 'sp', x, y, vx: Math.cos(a) * 1.3, vy: Math.sin(a) * 1.3 - 0.5, t: 18 + (i % 3) * 4, c }); } },
  stepFx() {
    const S = this.S; if (!S.fx) return;
    for (const f of S.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.k === 'conf' ? 0.05 : 0.06; if (f.k === 'conf') f.vx *= 0.97; f.t--; }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; if (p.t > 25) p.y -= 0.4; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--;
    if (S.flash > 0) S.flash--;   // (here for every flash: the firework shells' flash used to be left on as a white haze, only the storm counted it down)
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    if (S.mode === 'map') return this.drawMap(D.g, S.stage, S.t);
    if (S.mode === 'gameover' && S.fin) return this.drawTheEnd();
    D.clear('0');
    const sh = S.shake ? [(S.frame * 7 % 5) - 2, (S.frame * 3 % 5) - 2] : [0, 0];
    ctx.save(); ctx.beginPath(); ctx.rect(0, PY, SW, PH); ctx.clip();
    ctx.translate(sh[0], PY + sh[1]);
    this.drawWorld(ctx);
    ctx.restore();
    this.drawHud();
    if (S.tut) {
      this.drawTutCap();
      if (S.mode === 'intro' && S.t > 74) D.text('LESSON ' + (S.tut.i + 1), 160, 120, (S.t >> 3) & 1 ? 'm' : '7', { a: 'c', s: 2 });
      if (S.mode === 'clear') { if (S.t > 30) this.banner('TUTORIAL CLEAR!', 'm', -16); if (S.t > 90) D.text('NOW PICK A MODE AND RIDE!', 160, 136, '7', { a: 'c' }); }
      return;
    }
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'clear') this.drawClear();
    if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  drawWorld(ctx) {
    const S = this.S, L = this.L, th = this.def().theme, T = THEMES[th], B = this.bg(th), cx = this.bgX(), cy = S.cam.y, g = ctx;   // cx: the scenery's camera (bgX) down to the ground; the rails and all on them use S.cam.x (wx)
    // sky and parallax strips
    g.drawImage(B.sky, 0, -Math.round(cy * 0.05));
    if (th === 'midway') this.drawFerris(g, 70 - ((cx * 0.08) % 900), 96 - cy * 0.08);
    if (th === 'carousel') { const ox = ((cx * 0.13) % 1020 + 1020) % 1020, rides = [this.drawCarousel, this.drawSwinger, this.drawHelter]; for (let k = 0; k < 4; k++) rides[k % 3].call(this, g, 200 - ox + k * 340, 64 - cy * 0.13, 1); }
    if (th === 'clock') this.drawGears(g, cx, cy);
    if (th === 'ferris') { const ox = ((cx * 0.2) % 900 + 900) % 900; for (const k of [0, 1]) this.drawBigWheel(g, 170 - ox + k * 900, 118 - cy * 0.2); }
    const strip = (c, p, oy) => { const ox = -Math.floor((cx * p) % 640); g.drawImage(c, ox, oy - Math.round(cy * p)); g.drawImage(c, ox + 640, oy - Math.round(cy * p)); };
    strip(B.far, 0.15, -14);
    if (th === 'clock') this.drawPit(g, cx, cy);
    if (th === 'grave') { const ox = ((cx * 0.25) % 880 + 880) % 880; for (const k of [0, 1]) this.drawGraveGate(g, 250 - ox + k * 880, 216 - 12 - Math.round(cy * 0.25), S.frame); }
    const SC = this.scenery || (this.scenery = window.GhostScenery ? window.GhostScenery({ R, fill, disc, line, dither, poly, opoly, glow, haze, shaft, hsh, canvas, PAL, clockFace }) : null);
    if (SC) SC.draw(this, g, th, 'far');   // the big ruins the ride passes (scenery.js)
    strip(B.mid, 0.35, -12);
    if (SC) SC.draw(this, g, th, 'mid');
    this.drawAmbient(g, th);
    // ground at the bottom of the world
    const gy = Math.round(L.H - cy);
    R(g, 0, gy, SW, 40, T.ground[0]); R(g, 0, gy, SW, 1, T.ground[1]);
    for (let x = -((cx | 0) % 16); x < SW; x += 16) R(g, x, gy + 3, 8, 1, T.ground[1]);
    const wx = S.cam.x;
    // the station, behind the rails
    if (L.goal) this.drawGate(g, L.goal - wx, cy);
    // rails, ties, trestles
    for (const r of L.rails) this.drawRail(g, r, T);
    // gap lamps, signs, checkpoints, the goal
    for (const gp of L.gaps) { const lx = gp.x - 6 - wx; if (lx < -10 || lx > SW + 10) continue; const rb = Ph.railBelow(L, gp.x - 6, -999); if (!rb) continue; const y = rb.y - cy; R(g, lx, y - 22, 2, 22, '9'); const ph = (S.frame % 32) / 32, on = ph < 0.5, k = Math.max(0, Math.sin(ph * Math.PI * 2)); disc(g, lx + 1, y - 24, 3, '1'); disc(g, lx + 1, y - 24, 2, on ? 'p' : 'r'); if (k > 0.05) glow(g, lx + 1, y - 24, 9 + 3 * k, 'p', 0.35 * k); if (on) R(g, lx + 1, y - 25, 1, 1, '7'); }   // the warning lamp by a broken rail: a slow blink whose glow swells and fades (こあ 2026-12-16「地面のチカチカ」: it used to flash its glow hard on and off 4 times a second)
    // the BIG JUMP sign (physics.js big): full speed (→) and hold A all the way; its chevrons run toward the gap
    for (const sg of L.dashes || []) { const x = Math.round(sg.x - wx); if (x < -50 || x > SW + 50) continue; const y = Math.round(sg.y - cy);
      R(g, x - 22, y - 30, 2, 30, '9'); R(g, x + 21, y - 30, 2, 30, '9'); R(g, x - 22, y - 30, 1, 30, '8'); R(g, x + 21, y - 30, 1, 30, '8');
      glow(g, x, y - 44, 40, 'n', 0.14 + 0.06 * Math.sin(S.frame / 10));
      R(g, x - 36, y - 60, 73, 31, '1'); R(g, x - 35, y - 59, 71, 29, 'n'); R(g, x - 33, y - 57, 67, 25, '1'); R(g, x - 35, y - 59, 71, 1, 'l');
      for (let i = 0; i < 14; i++) { const on = ((S.frame >> 2) + i) % 5 === 0; R(g, x - 34 + i * 5, y - 59, 2, 1, on ? '7' : 'm'); R(g, x - 34 + i * 5, y - 31, 2, 1, on ? '7' : 'm'); }
      D.text('BIG JUMP', x - 32, y - 55, 'm', { sh: false });
      for (let k = 0; k < 3; k++) { const on = ((S.frame >> 3) % 3) === k, ax = x - 28 + k * 7; for (let d = 0; d < 4; d++) { R(g, ax + d, y - 45 + d, 2, 1, on ? 'l' : 'o'); R(g, ax + d, y - 38 - d, 2, 1, on ? 'l' : 'o'); } }
      D.text('+', x - 4, y - 45, 'D', { sh: false }); disc(g, x + 14, y - 41, 6, '1'); disc(g, x + 14, y - 41, 5, 'q'); disc(g, x + 13, y - 42, 4, 'p'); D.text('A', x + 11, y - 45, '7', { sh: false }); }
    for (const sg of L.signs) { const x = sg.x - wx; if (x < -30 || x > SW + 30) continue; const y = sg.y - cy; R(g, x, y - 34, 2, 34, '8'); R(g, x - 12, y - 46, 26, 14, '1'); R(g, x - 11, y - 45, 24, 12, 'm'); D.text('↑', x - 8, y - 43, '1', { sh: false }); D.text('↓', x + 4, y - 43, '1', { sh: false }); }
    L.cps.forEach((x0, i) => { const x = x0 - wx; if (x < -20 || x > SW + 20) return; const rb = Ph.railBelow(L, x0, -999); if (!rb) return; const y = rb.y - cy, done = S.cpi > i; this.drawCP(g, Math.round(x), Math.round(y), done); });
    // items
    L.items.forEach((it, i) => {
      if (S.got[i]) return; const x = it.x - wx, y = it.y - cy; if (x < -16 || x > SW + 16) return;
      const bob = Math.round(Math.sin((S.frame + i * 7) / 10) * 1.5);
      if (it.k === 'tk') D.spr((S.frame >> 4) + i & 1 ? 'ticket' : 'ticket1', x - 4, y - 3 + bob);
      else if (it.k === 'bat') { D.spr('glow', x - 7, y - 7 + bob, { a: 0.25 + 0.15 * Math.sin(S.frame / 6), tint: 'g' }); D.spr('battery', x - 4, y - 6 + bob); }
      else D.spr(it.k, x - (it.k === 'candy' ? 6 : 5), y - 6 + bob);
    });
    // boss behind the track things
    if (S.boss) this.drawBoss(g);
    // ghosts
    const dark = L.dark;
    for (const gh of S.gh) this.drawGhost(g, gh);
    for (const b of S.shots) this.drawShot(g, b);
    // the cart
    this.drawCart(g);
    // particles, pops
    for (const f of S.fx) { const x = f.x - wx, y = f.y - cy; if (f.k === 'conf') R(g, x, y, (f.t >> 2) & 1 ? 2 : 1, (f.t >> 2) & 1 ? 1 : 2, f.c); else R(g, x, y, 1, 1, f.t > 8 ? f.c : '7'); }
    if (dark) this.drawDark(g);
    if (S.flash > 0) { g.globalAlpha = S.flash / 10; R(g, 0, 0, SW, PH, '7'); g.globalAlpha = 1; }
    // the beam goes on top of the dark
    if (S.lit && (S.mode === 'play')) this.drawBeam(g);
    for (const p of S.pops) D.text(p.n, p.x - wx, p.y - cy - 8, p.c, { a: 'c' });
    if (S.tchainT > 0 && S.tchain >= 3) D.text('x' + (S.tchain + 1), S.C.x - wx, S.C.y - cy - 44, 'm', { a: 'c' });
  },
  par() { return Math.round(ST.DEFS[this.S.stage].par * (Ph.K.CRUISE / ((this.L && this.L.cruise) || Ph.K.CRUISE))); },   // seconds (EASY rides slower)
  clock(f) { const s = Math.floor(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  // the extra frames the stage card stays up for its NEW! plate: the first ride of the stage in the first round only
  nwE() { const S = this.S, d = this.def(); return !S.tut && !S.bonusRun && S.round === 1 && !S.miss && d && d.nw && NWF[d.nw] ? 84 : 0; },
  def() { return this.S.tut || this.S.bonusRun ? this.L : ST.DEFS[this.S.stage]; },
  ja() { return this.lang === 'ja' && window.GhostJP; },
  // a line of mixed text: kanji/kana as 16×16 glyphs, ASCII in the 8×8 arcade font (centred in the 16px row)
  jw(str, sc) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w * (sc || 1); },
  jtext(str, x, y, c, o) {
    o = o || {}; const sc = o.s || 1, w = this.jw(str, sc), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
    const layers = o.layers || [['0', 1, 1], [c, 0, 0]];
    for (const ch of str) {
      const half = ch.charCodeAt(0) < 128, hx = GhostJP.g[ch];   // ASCII (digits, key letters): half-width glyphs at the kana's height (こあ2 2026-12-13「矢印・Zなどの大きさを揃える」)
      if (half && !hx) { D.text(ch, x0, y + 4 * sc, c, { s: sc }); x0 += 8 * sc; continue; }
      if (hx) for (const [col, dx, dy] of layers) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < 16; r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b * sc + dx, y + r * sc + dy, sc, sc); }
      }
      x0 += (half ? 8 : 16) * sc;
    }
  },
  // the carousel: a striped canopy with a scalloped valance of bulbs, a mirrored centre column, horses on brass poles
  // going round and up and down (the back ones in shadow, behind the column), a skirt of bulbs on the platform. It is
  // the only lit thing in the garden: a warm haze around it, light falling on the near horses, the rest in the night.
  drawCarousel(g, x, y, sc) {
    if (x < -150 || x > SW + 150) return;
    const f = this.S.frame || 0, a0 = f / 160, Rr = 74, base = y + 82;
    // the haze of its lights
    { const B0 = this.baked('carHaze', 244, 124, 122, 10, (g, x, y) => { for (let k = 2; k >= 1; k--) { fill(g, k === 2 ? 'f' : 'e'); const rx = 100 + k * 10, ry = 34 + k * 9, cy0 = y + 46; for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx += 1) { const d = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry); if (d < 1 && ((xx + yy) & 1) === 0 && (k === 2 ? (d > 0.55 || ((xx >> 1) + yy & 1) === 0) : ((xx >> 1) + yy & 1) === 0 && d > 0.7)) g.fillRect(x + xx, cy0 + yy, 1, 1); } } }); g.drawImage(B0, x - 122, y - 10); }
    const HC = this._horseC || (this._horseC = {});
    const horse = (hx, hy, c, dim, dir) => {
      R(g, hx, y + 28, 1, base - y - 28, dim ? '2' : 'm'); if (!dim) R(g, hx + 1, y + 28, 1, base - y - 28, 'n');
      const key = c + (dim ? 'd' : ''), im = HC[key] || (HC[key] = horseCanvas(c, c === 'E' ? 'F' : c === 's' ? 'u' : c === 'D' ? 'E' : '9', c === 's' ? 'D' : c === 'x' ? 'A' : 'n', dim));
      const w = im.width, top = hy - 10;
      if (dir > 0) g.drawImage(im, hx - 11, top); else { g.save(); g.translate(hx + 11 + 1, top); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore(); }
      R(g, hx, top + 9, 1, 1, dim ? '2' : 'm'); R(g, hx + 1, top + 9, 1, 1, dim ? '2' : 'n');
    };
    const pos = []; for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * Math.PI * 2; pos.push({ i, a, s: Math.sin(a) }); }
    pos.sort((p, q) => p.s - q.s);
    const drawH = (p) => { const hx = Math.round(x + Math.cos(p.a) * Rr), dim = p.s < -0.15, hy = Math.round(y + 52 + Math.sin(f / 18 + p.i * 1.3) * 6 + (p.s < 0 ? -3 : 3)); horse(hx, hy, 'DsExDsEx'[p.i], dim, Math.cos(p.a + Math.PI / 2) > 0 ? 1 : -1); };
    // the platform and the dark inside under the canopy
    R(g, x - 92, y + 26, 184, base - y - 26, '1'); dither(g, x - 92, y + 26, 184, 12, 'f', 0);
    R(g, x - 86, base - 4, 172, 8, '1'); R(g, x - 84, base - 3, 168, 4, 'f'); R(g, x - 84, base - 3, 168, 1, 'e');
    pos.filter(p => p.s < 0).forEach(drawH);
    // the centre column: brass edges, mirror panes catching the bulbs
    R(g, x - 11, y + 24, 22, base - y - 24, '1'); R(g, x - 9, y + 24, 18, base - y - 24, 'f'); R(g, x - 9, y + 24, 1, base - y - 24, 'n'); R(g, x + 8, y + 24, 1, base - y - 24, 'F');
    for (let yy = y + 30; yy < base - 8; yy += 11) { R(g, x - 6, yy, 12, 8, '3'); R(g, x - 6, yy, 12, 1, 'n'); R(g, x - 5, yy + 1, 10, 6, '4'); R(g, x - 4, yy + 2, 2, 2, ((yy >> 3) + (f >> 4)) & 1 ? '7' : '6'); dither(g, x - 5, yy + 4, 10, 3, '3', 0); }
    pos.filter(p => p.s >= 0).forEach(drawH);
    // the platform's skirt of bulbs, chasing
    R(g, x - 90, base + 2, 180, 4, '1'); R(g, x - 88, base + 3, 176, 2, 'F'); for (let i = 0; i < 22; i++) R(g, x - 86 + i * 8, base + 3, 2, 1, (i + (f >> 3)) % 3 ? 'n' : 'l');
    // the canopy: a low cone of stripes (red and cream, the cream lit warm), the scalloped valance with bulbs, the pennant
    { const B0 = this.baked('carTop', 220, 28, 110, 2, (g, x, y) => { for (let yy = 0; yy < 22; yy++) { const w = Math.round(10 + yy * 4.4); for (let s2 = -w; s2 < w; s2++) { const band = Math.floor((s2 / w + 1) * 6), lit = Math.abs(s2) < w * 0.45; R(g, x + s2, y + yy, 1, 1, band & 1 ? (lit ? 'q' : 'r') : (lit ? 'E' : 'F')); } } }); g.drawImage(B0, x - 110, y - 2); }
    for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; line(g, x, y, x - 106 + t * 212, y + 21, '1'); }
    R(g, x - 108, y + 21, 216, 3, 'F'); R(g, x - 108, y + 21, 216, 1, 'm');
    for (let i = 0; i < 18; i++) { const vx = x - 102 + i * 12, far = Math.abs(i - 8.5) > 6; disc(g, vx, y + 25, 6, '1'); disc(g, vx, y + 24, 5, i & 1 ? (far ? 'r' : 'q') : (far ? 'F' : 'E')); R(g, vx - 6, y + 22, 12, 2, i & 1 ? (far ? 'r' : 'q') : (far ? 'F' : 'E')); const on = ((i + (f >> 3)) % 4) !== 0; R(g, vx, y + 29, 1, 1, on ? 'l' : 'n'); if (on) R(g, vx, y + 30, 1, 1, 'n'); }
    for (let i = 0; i < 14; i++) { const t = i / 13, bx = Math.round(x - 70 + t * 140), by = Math.round(y + 2 + Math.abs(t - 0.5) * 36); R(g, bx, by, 1, 1, ((i + (f >> 4)) & 1) ? 'l' : 'n'); }
    disc(g, x, y - 1, 4, '1'); disc(g, x, y - 1, 3, 'n'); R(g, x - 1, y - 3, 1, 1, 'l');
    R(g, x, y - 16, 1, 13, 'F'); const fl = (f >> 3) & 1; poly(g, [[x + 1, y - 16], [x + 9, y - 14 + fl], [x + 1, y - 11]], 'q');
  },
  // the chair swing: a tower with a spinning crown, chairs on long chains flung out as it turns (the far ones in shadow)
  drawSwinger(g, x, y) {
    if (x < -150 || x > SW + 150) return;
    const f = this.S.frame || 0, a0 = f / 70, base = y + 84, top = y + 6, Rr = 70;
    // the haze of its lights
    { const B0 = this.baked('swHaze', 200, 84, 100, 4, (g, x, y) => { fill(g, 'f'); for (let yy = -36; yy <= 36; yy++) for (let xx = -96; xx <= 96; xx++) { const d = (xx * xx) / 9216 + (yy * yy) / 1296; if (d < 1 && d > 0.5 && ((xx + yy) & 1) === 0 && ((xx >> 1) + yy & 1) === 0) g.fillRect(x + xx, y + 36 + yy, 1, 1); } }); g.drawImage(B0, x - 100, y - 4); }
    const chairs = []; for (let i = 0; i < 12; i++) { const a = a0 + i / 12 * Math.PI * 2; chairs.push({ i, a, s: Math.sin(a) }); }
    chairs.sort((p, q) => p.s - q.s);
    const crownY = top + 14 + Math.round(Math.sin(f / 90) * 3);
    const chair = (c) => { const dim = c.s < 0, cx2 = Math.round(x + Math.cos(c.a) * Rr), hx = Math.round(x + Math.cos(c.a) * 34), cy2 = crownY + 40 + Math.round(c.s * 4);
      line(g, hx, crownY + 4, cx2, cy2, dim ? '2' : '9'); line(g, hx + (cx2 > hx ? -2 : 2), crownY + 4, cx2 + (cx2 > x ? -2 : 2), cy2, dim ? '1' : '8');
      R(g, cx2 - 3, cy2, 7, 3, '1'); R(g, cx2 - 2, cy2, 5, 2, dim ? '2' : 'xCpmsx'[c.i % 6]); R(g, cx2 - 3, cy2 - 3, 1, 4, '1'); if (!dim && c.i % 3 === 0) { R(g, cx2 - 1, cy2 - 4, 3, 3, '1'); R(g, cx2, cy2 - 3, 1, 2, '7'); } };
    chairs.filter(c => c.s < 0).forEach(chair);
    // the tower: a lattice mast, lit at the joints
    R(g, x - 5, crownY, 10, base - crownY, '1'); R(g, x - 4, crownY, 8, base - crownY, 'H'); for (let yy = crownY + 4; yy < base; yy += 8) { line(g, x - 4, yy, x + 3, yy + 7, '1'); line(g, x + 3, yy, x - 4, yy + 7, '1'); R(g, x - 4, yy, 1, 1, ((yy >> 3) + (f >> 4)) & 1 ? 'l' : 'n'); R(g, x + 3, yy, 1, 1, ((yy >> 3) + (f >> 4)) & 1 ? 'n' : 'l'); }
    R(g, x - 22, base - 4, 44, 6, '1'); R(g, x - 20, base - 3, 40, 3, 'f'); R(g, x - 20, base - 3, 40, 1, 'F');
    chairs.filter(c => c.s >= 0).forEach(chair);
    // the crown: a scalloped umbrella that turns, a ring of bulbs, a star on the top
    for (let yy = 0; yy < 12; yy++) { const w = Math.round(6 + yy * 2.6); for (let s2 = -w; s2 < w; s2++) { const band = Math.floor(((s2 / w) * 0.5 + 0.5 + a0 / 6.283 * 2) * 8) & 1, lit = Math.abs(s2) < w * 0.5; R(g, x + s2, crownY - 10 + yy, 1, 1, band ? (lit ? 'w' : 'v') : (lit ? 'E' : 'F')); } }
    R(g, x - 38, crownY + 2, 76, 2, '1'); for (let i = 0; i < 10; i++) { const vx = x - 34 + i * 7.5; disc(g, Math.round(vx), crownY + 4, 3, i & 1 ? 'v' : 'F'); R(g, Math.round(vx), crownY + 6, 1, 1, ((i + (f >> 3)) % 3) ? 'l' : 'n'); }
    R(g, x, crownY - 16, 1, 6, 'F'); R(g, x - 1, crownY - 18, 3, 3, 'm'); R(g, x, crownY - 19, 1, 5, 'l'); R(g, x - 2, crownY - 17, 5, 1, 'l');
  },
  // the helter-skelter: a striped tower with a mat slide winding down round it, a lamp in each window, a flag on top
  drawHelter(g, x, y) {
    if (x < -80 || x > SW + 80) return;
    const f = this.S.frame || 0, top = y + 4, base = y + 84;
    { const B0 = this.baked('hsHaze', 88, 104, 44, 4, (g, x, y) => { fill(g, 'f'); for (let yy = -46; yy <= 46; yy++) for (let xx = -40; xx <= 40; xx++) { const d = (xx * xx) / 1600 + (yy * yy) / 2116; if (d < 1 && d > 0.45 && ((xx + yy) & 1) === 0 && ((xx >> 1) + yy & 1) === 0) g.fillRect(x + xx, y + 48 + yy, 1, 1); } }); g.drawImage(B0, x - 44, y - 4); }
    // the slide behind the tower first, then the tower, then the slide in front
    const turn = (i, front) => { const y0 = top + 14 + i * 17, w = 17 + i * 2; for (let dx = -w; dx <= w; dx++) { const c0 = Math.acos(Math.max(-1, Math.min(1, -dx / w))), a = front ? c0 : Math.PI * 2 - c0, sy = Math.round(y0 + a / (Math.PI * 2) * 17 + Math.sin(a) * 4), sx = x + dx, edge = Math.abs(dx) > w - 3; R(g, sx, sy - 1, 1, 5, '1'); if (front) { R(g, sx, sy, 1, 2, edge ? 'E' : 'D'); R(g, sx, sy + 2, 1, 1, 'F'); } else R(g, sx, sy, 1, 2, '2'); } };
    for (let i = 0; i < 4; i++) turn(i, false);
    for (let yy = top; yy < base; yy++) { const w = 8 + Math.round((yy - top) * 0.05), b = ((yy - top) >> 3) & 1; R(g, x - w, yy, w * 2, 1, '1'); R(g, x - w + 1, yy, w * 2 - 2, 1, b ? 'q' : 'E'); R(g, x + w - 4, yy, 3, 1, b ? 'r' : 'F'); R(g, x - w + 1, yy, 1, 1, b ? 's' : 'D'); }
    for (let i = 0; i < 4; i++) { const wy = top + 10 + i * 17; R(g, x - 3, wy, 5, 6, '1'); R(g, x - 2, wy + 1, 3, 4, ((i + (f >> 5)) % 4) ? 'm' : 'l'); }
    R(g, x - 8, base - 9, 16, 9, '1'); R(g, x - 3, base - 8, 6, 8, 'n'); R(g, x - 2, base - 7, 4, 2, 'l');
    for (let i = 0; i < 4; i++) turn(i, true);
    // the slide's run-out at the bottom
    R(g, x - 30, base - 3, 18, 2, '1'); R(g, x - 30, base - 3, 18, 1, 'E');
    poly(g, [[x - 11, top + 1], [x, top - 22], [x + 11, top + 1]], '1'); poly(g, [[x - 9, top], [x, top - 20], [x + 9, top]], 'q'); poly(g, [[x, top - 20], [x + 9, top], [x + 3, top]], 'r');
    R(g, x, top - 30, 1, 10, 'F'); const fl = (f >> 3) & 1; poly(g, [[x + 1, top - 30], [x + 8, top - 28 + fl], [x + 1, top - 25]], 'C');
  },
  // a swan boat on the lake: a white swan's body as the hull, its neck curved up at the front, a lantern on a pole, a
  // ghost passenger now and then, and its reflection broken by ripples under it
  drawSwanBoat(g, x, y, k, f) {
    if (x < -40 || x > SW + 40) return;
    const im = this._swanC || (this._swanC = (() => { const [c, cg] = canvas(SWAN[0].length, SWAN.length), M = { o: '1', w: 'D', s: 'E', r: 'q', k: '1', n: 'n' }; SWAN.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) if (row[xx] !== '.') R(cg, xx, yy, 1, 1, M[row[xx]]); }); return c; })());
    const bob = Math.round(Math.sin(f / 22 + k * 2) * 1), x0 = x - 15, y0 = y - 16 + bob;
    // the reflection, broken by ripples
    for (let d = 0; d < 10; d++) if (((d + (f >> 3)) & 1) === 0 || d < 3) R(g, x0 + 3 + d + Math.round(Math.sin(f / 9 + d)), y0 + 17 + d, 18 - d, 1, d < 4 ? '6' : '3');
    for (let d = 0; d < 8; d += 2) R(g, x0 + 22 + Math.round(Math.sin(f / 7 + d)), y0 + 18 + d, 3, 1, '3');
    // a ghost passenger on two of them, the lantern on its pole at the tail
    if (k !== 1) { const gy = y0 + 4 + ((f >> 4) & 1); R(g, x0 + 10, gy, 8, 8, '1'); R(g, x0 + 11, gy + 1, 6, 7, '7'); R(g, x0 + 11, gy + 1, 1, 1, '1'); R(g, x0 + 16, gy + 1, 1, 1, '1'); R(g, x0 + 13, gy + 3, 1, 2, '1'); R(g, x0 + 15, gy + 3, 1, 2, '1'); }
    g.drawImage(im, x0, y0);
    R(g, x0 + 3, y0 - 6, 1, 14, '1'); R(g, x0 + 1, y0 - 10, 5, 5, '1'); R(g, x0 + 2, y0 - 9, 3, 3, ((f >> 4) + k) % 5 ? 'm' : 'l'); R(g, x0 + 2, y0 - 11, 3, 1, '1');
    fill(g, 'n'); for (const [dx, dy] of [[-2, -8], [6, -8], [3, -13], [3, -3], [-1, -11], [5, -11], [-1, -5], [5, -5]]) g.fillRect(x0 + 1 + dx, y0 + dy, 1, 1);
  },
  // the clockwork behind the walls: big brass wheels turning, meshed in pairs (one turns the other the other way)
  // the giant wheel the cart climbs past: a double rim of lattice with chasing bulbs, sixteen spokes, the hub with a
  // star, and gondolas hanging level as it turns (lit windows, a ghost riding in some), on two great A-frame legs
  // the cemetery gate: two stone piers with urns, an iron arch with a crest of a ring and a cross, and the two iron
  // leaves, standing half open and creaking to and fro
  drawGraveGate(g, x, y, f) {
    if (x < -90 || x > SW + 90) return;
    const P = this.baked('gate', 150, 112, 75, 108, (b, ox, oy) => {
      for (const sx of [-60, 46]) { R(b, ox + sx, oy - 60, 16, 60, '1'); R(b, ox + sx + 1, oy - 58, 14, 58, '9'); R(b, ox + sx + 1, oy - 58, 3, 58, '8'); for (let yy = oy - 50; yy < oy; yy += 10) R(b, ox + sx + 1, yy, 14, 1, '1');
        R(b, ox + sx - 2, oy - 64, 20, 5, '1'); R(b, ox + sx - 1, oy - 63, 18, 3, 'E'); R(b, ox + sx + 4, oy - 72, 8, 8, '1'); R(b, ox + sx + 5, oy - 71, 6, 6, '9'); R(b, ox + sx + 5, oy - 71, 2, 6, '8'); R(b, ox + sx + 3, oy - 74, 10, 3, '1'); fill(b, 'i'); for (let i = 0; i < 10; i++) b.fillRect(ox + sx + 1 + Math.floor(hsh(i, sx + 60) * 14), oy - 1 - Math.floor(hsh(sx + 60, i) * 12), 1, 1); }
      for (let i = 0; i <= 92; i++) { const t = i / 92, ax = ox - 46 + i, ay = oy - 60 - Math.round(Math.sin(t * Math.PI) * 22); R(b, ax, ay, 1, 2, '0'); if (i % 2 === 0 && t < 0.6) R(b, ax, ay - 1, 1, 1, '9'); R(b, ax, ay + 8 + Math.round(Math.sin(t * Math.PI) * 2), 1, 1, '0'); if (i % 8 === 4) for (let k = 0; k < 4; k++) R(b, ax, ay + 2 + k * 2, 1, 1, '0'); }
      // the crest at the top of the arch: an iron ring with a cross in it and scrolls either side (no plank: nothing
      // up there may look like a rail), its edges catching the moon
      for (let a2 = 0; a2 < 40; a2++) { const t = a2 / 40 * Math.PI * 2; R(b, Math.round(ox + Math.cos(t) * 7), Math.round(oy - 90 + Math.sin(t) * 7), 1, 1, '0'); if (t > Math.PI * 1.1 && t < Math.PI * 1.7) R(b, Math.round(ox + Math.cos(t) * 8), Math.round(oy - 90 + Math.sin(t) * 8), 1, 1, '9'); }
      R(b, ox, oy - 96, 1, 12, '0'); R(b, ox - 4, oy - 93, 9, 1, '0'); R(b, ox, oy - 104, 1, 8, '0'); R(b, ox - 2, oy - 102, 5, 1, '0'); R(b, ox - 1, oy - 104, 1, 1, '9');
      for (const d of [-1, 1]) for (let a2 = 0; a2 < 24; a2++) { const t = a2 / 24 * Math.PI * 1.6; R(b, Math.round(ox + d * (12 + a2 * 0.7) + d * Math.cos(t) * 3), Math.round(oy - 86 + Math.sin(t) * 3), 1, 1, '0'); }
    });
    g.drawImage(P, x - 75, y - 108);
    // the leaves: each a frame of bars with a spear-tipped top, foreshortened as it swings on its hinge
    const a = 0.55 + Math.sin(f / 70) * 0.18;
    for (const [hx, dir, ph] of [[x - 44, 1, 0], [x + 44, -1, 1.3]]) { const w = Math.round(44 * Math.cos(a + ph * 0.15) * dir);
      fill(g, '0'); for (let k = 0; k <= 7; k++) { const bx = hx + Math.round(w * k / 7); g.fillRect(bx, y - 52, 1, 52); g.fillRect(bx - 1, y - 55, 3, 2); g.fillRect(bx, y - 57, 1, 2); } fill(g, '9'); for (let k = 0; k <= 7; k += 2) g.fillRect(hx + Math.round(w * k / 7), y - 57, 1, 1); fill(g, '0');
      for (const yy of [y - 46, y - 24, y - 4]) { const x0 = Math.min(hx, hx + w); g.fillRect(x0, yy, Math.abs(w) + 1, 2); }
      R(g, hx + Math.round(w * 0.5) - 3, y - 36, 7, 7, '0'); R(g, hx + Math.round(w * 0.5) - 2, y - 35, 5, 5, '1'); R(g, hx + Math.round(w * 0.5), y - 33, 1, 1, '9'); }
  },
  // lightning outside the attic windows: a double flash every so often, as a level 0..3 (3 = brightest), from the frame
  // count alone (nothing is stepped: drawn the same in the run-ahead)
  atticFlash() { const t = this.S.frame % 420; return t < 4 ? 3 : t < 8 ? 1 : t > 14 && t < 18 ? 2 : t >= 18 && t < 26 ? 1 : 0; },
  // the rocking horse: dappled grey on red rockers, a mane of string, rocking by angle a
  drawRockHorse(g, x, y, a) {
    g.save(); g.translate(x, y - 4); g.rotate(a);
    fill(g, 'q'); g.beginPath(); g.ellipse(0, -6, 30, 10, 0, 0.15, Math.PI - 0.15); g.lineWidth = 3; g.strokeStyle = PAL['q']; g.stroke(); g.lineWidth = 1; g.strokeStyle = PAL['r']; g.beginPath(); g.ellipse(0, -4, 30, 10, 0, 0.2, Math.PI - 0.2); g.stroke();
    for (const lx of [-16, -10, 10, 16]) R(g, lx - 1, -24, 3, 18, '8');
    R(g, -18, -34, 36, 12, '1'); R(g, -17, -33, 34, 10, 'E'); for (let i = 0; i < 7; i++) R(g, -14 + i * 5, -31 + (i & 1) * 3, 2, 2, '9');
    poly(g, [[12, -32], [20, -48], [26, -50], [30, -44], [24, -40], [20, -30]], 'E'); R(g, 25, -47, 2, 2, '0'); R(g, 28, -43, 2, 1, '9'); for (let i = 0; i < 6; i++) R(g, 16 + i, -48 + i * 3, 2, 3, 'F');
    R(g, -24, -32, 7, 2, 'F'); R(g, -26, -30, 3, 6, 'F'); R(g, -6, -36, 12, 3, 'q'); R(g, -4, -38, 8, 2, 'n');
    g.restore();
  },
  drawBigWheel(g, x, y) {
    const R0 = 104, f = this.S.frame, a0 = f / 900;
    if (x < -R0 - 30 || x > SW + R0 + 30) return;
    // the legs and the rims (they look the same at any angle): drawn once
    { const B0 = this.baked('wheel', 240, 330, 120, 112, (g, x, y) => {
        for (const s of [-1, 1]) { line(g, x, y, x + s * 62, y + 190, '1', 4); line(g, x + s * 2, y, x + s * 64, y + 190, '2', 1); for (let k = 1; k < 6; k++) { const t = k / 6; line(g, x + s * 62 * t - s * 4, y + 190 * t, x + s * 62 * (t + 0.08), y + 190 * (t + 0.08), '1'); } }
        line(g, x - 40, y + 122, x + 40, y + 122, '1', 2);
        const rim = (r, c, w) => { fill(g, c); const n = Math.ceil(r * 10); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), w || 1, w || 1); } };
        rim(R0 + 1, '1', 2); rim(R0, '4', 2); rim(R0 - 8, '3'); rim(R0 - 30, '2'); });
      g.drawImage(B0, x - 120, y - 112); }
    for (let k = 0; k < 16; k++) { const a = a0 + k / 16 * Math.PI * 2; line(g, x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * (R0 - 1), y + Math.sin(a) * (R0 - 1), '3'); }
    for (let k = 0; k < 48; k++) { const a = a0 + (k + 0.5) / 48 * Math.PI * 2; line(g, x + Math.cos(a) * (R0 - 8), y + Math.sin(a) * (R0 - 8), x + Math.cos(a + 0.065) * R0, y + Math.sin(a + 0.065) * R0, '3'); }
    for (let k = 0; k < 64; k++) { const a = a0 + k / 64 * Math.PI * 2, on = (k + (f >> 3)) % 8, bx = Math.round(x + Math.cos(a) * (R0 + 3)), by = Math.round(y + Math.sin(a) * (R0 + 3)); R(g, bx, by, 2, 2, on === 0 ? '7' : on < 4 ? 'l' : on < 6 ? 'm' : 'n'); }
    for (let k = 0; k < 32; k++) { const a = a0 + k / 32 * Math.PI * 2; R(g, Math.round(x + Math.cos(a) * (R0 - 30)), Math.round(y + Math.sin(a) * (R0 - 30)), 1, 1, (k + (f >> 4)) & 1 ? 'x' : 'w'); }
    disc(g, x, y, 9, '1'); disc(g, x, y, 7, '2'); for (let k = 0; k < 8; k++) { const a = -a0 * 3 + k / 8 * Math.PI * 2; line(g, x, y, x + Math.cos(a) * (k & 1 ? 4 : 7), y + Math.sin(a) * (k & 1 ? 4 : 7), 'm'); } R(g, x - 1, y - 1, 2, 2, 'l');
    // the gondolas
    for (let k = 0; k < 16; k++) { const a = a0 + k / 16 * Math.PI * 2, gx = Math.round(x + Math.cos(a) * R0), gy = Math.round(y + Math.sin(a) * R0), sw = Math.round(Math.sin(f / 40 + k) * 1);
      R(g, gx, gy, 1, 4, '1'); R(g, gx - 6 + sw, gy + 4, 13, 2, '1'); R(g, gx - 5 + sw, gy + 6, 11, 8, '1'); R(g, gx - 4 + sw, gy + 6, 9, 6, k % 3 ? 'H' : 'r'); R(g, gx - 3 + sw, gy + 7, 7, 3, (k + (f >> 6)) % 4 ? 'n' : 'l'); R(g, gx - 5 + sw, gy + 13, 11, 1, '2');
      if (k % 5 === 2) { R(g, gx - 2 + sw, gy + 7, 4, 3, '7'); R(g, gx - 1 + sw, gy + 8, 1, 1, '1'); R(g, gx + 1 + sw, gy + 8, 1, 1, '1'); } }
  },
  // the well under the clock gallery (clockFar): two great pendulums swing slowly in the dark, their bobs catching the
  // light, and oil lanterns hang from the joists with warm translucent glows (drawn before the near strip)
  drawPit(g, cx, cy) {
    const f = this.S.frame, fo = -Math.floor((cx * 0.15) % 640), fy = -14 - Math.round(cy * 0.15);
    for (const base of [fo, fo + 640]) {
      for (const [px, ph] of [[96, 0], [416, 1.7]]) { const x = base + px, y = 167 + fy; if (x < -40 || x > SW + 40) continue;
        const a = Math.sin(f / 52 + ph) * 0.24, ex = x + Math.sin(a) * 54, ey = y + Math.cos(a) * 54;
        R(g, x - 4, y - 3, 9, 4, '0'); R(g, x - 3, y - 3, 7, 2, 'F'); line(g, x, y, ex, ey, '0', 3); line(g, x, y, ex, ey, 'F', 1);
        glow(g, ex, ey, 16, 'n', 0.22 + 0.1 * Math.abs(Math.cos(f / 52 + ph)));
        disc(g, Math.round(ex), Math.round(ey), 9, '0'); disc(g, Math.round(ex), Math.round(ey), 8, 'F'); disc(g, Math.round(ex) - 1, Math.round(ey) - 1, 6, 'n'); disc(g, Math.round(ex) - 2, Math.round(ey) - 2, 3, 'm'); R(g, Math.round(ex) - 3, Math.round(ey) - 4, 2, 1, 'l'); }
      for (const lx of [32, 256, 352, 544]) { const x = base + lx, y = 164 + fy; if (x < -30 || x > SW + 30) continue; const fl = 0.9 + 0.1 * Math.sin(f / 7 + lx) * Math.sin(f / 13 + lx * 2);
        R(g, x, y, 1, 10, '9'); glow(g, x, y + 15, 26 * fl, 'n', 0.3); glow(g, x, y + 15, 9, 'm', 0.45 * fl);
        R(g, x - 3, y + 10, 7, 2, '0'); R(g, x - 3, y + 11, 7, 1, 'F'); R(g, x - 3, y + 12, 7, 8, '0'); R(g, x - 2, y + 12, 5, 8, 'n'); R(g, x - 1, y + 13, 3, 6, 'l'); R(g, x, y + 14, 1, 3, '7'); R(g, x - 3, y + 15, 7, 1, '0'); R(g, x - 3, y + 20, 7, 2, '0'); R(g, x - 2, y + 20, 5, 1, 'F'); }
    }
    // depth: a cold dusty air laid over the gallery and the well, thicker low down, so the near clocks stand in front (translucent)
    { const gr = g.createLinearGradient(0, 80, 0, SH); gr.addColorStop(0, rgba('I', 0)); gr.addColorStop(0.45, rgba('I', 0.22)); gr.addColorStop(1, rgba('0', 0.38)); g.fillStyle = gr; g.fillRect(0, 80, SW, SH - 80); }
  },
  drawGears(g, cx, cy) {
    const f = this.S.frame, GC = this._gearC || (this._gearC = {}), P0 = ['0', 'F', 'n', 'e'], P1 = ['0', 'e', 'F', 'f'];
    const pre = !GC.done; GC.done = 1;
    const gear = (x, y, r, teeth, spokes, speed, P, key) => { if (pre) for (let j = 0; j < 32; j++) if (!GC[key + j]) GC[key + j] = gearCanvas(r, teeth, spokes, j / 32 * Math.PI * 2 / spokes, P); if (x < -r - 8 || x > SW + r + 8) return; const per = Math.PI * 2 / spokes, n = 32, a = ((f * speed) % per + per) % per, i = Math.floor(a / per * n) % n, k = key + i; const im = GC[k] || (GC[k] = gearCanvas(r, teeth, spokes, i / n * per, P)); g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); };
    // far wheels, dim, slow (parallax 0.08)
    const ox = ((cx * 0.08) % 600 + 600) % 600, oy = -cy * 0.08;
    g.save(); g.globalAlpha = 0.55;   // (depth: the far wheels show through as if behind dusty air, translucent)
    for (const k of [0, 1]) { const b = k * 600 - ox; gear(b + 60, 150 + oy, 54, 24, 6, 0.004, P1, 'A'); gear(b + 60 + 84, 150 + oy - 50, 28, 12, 6, -0.008, P1, 'B'); gear(b + 330, 70 + oy, 40, 18, 6, -0.005, P1, 'C'); gear(b + 330 + 62, 70 + oy + 22, 20, 9, 3, 0.01, P1, 'D'); gear(b + 480, 190 + oy, 60, 24, 6, 0.0035, P1, 'E'); }
    g.restore();
    // nearer wheels, brass (parallax 0.12)
    const ox2 = ((cx * 0.12) % 760 + 760) % 760, oy2 = -cy * 0.12;
    for (const k of [0, 1]) { const b = k * 760 - ox2; gear(b + 220, 150 + oy2, 44, 20, 5, 0.006, P0, 'F'); gear(b + 220 + 70, 150 + oy2 - 18, 24, 10, 5, -0.012, P0, 'G'); gear(b + 600, 110 + oy2, 36, 16, 4, -0.0075, P0, 'H'); }
  },
  // a static piece of a ride (a haze, a canopy) drawn once into its own canvas, x/y at (ox, oy) inside it
  baked(key, w, h, ox, oy, fn) { const B = this._baked || (this._baked = {}); if (!B[key]) { const [c, g] = canvas(w, h); fn(g, ox, oy); B[key] = c; } return B[key]; },
  drawFerris(g, x, y) {
    const S = this.S, R0 = 52, a0 = S.frame / 600, lit = S.stage > 0 || S.mode === 'ending';
    fill(g, '2');
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * R0), Math.round(y + Math.sin(a) * R0), 2, 2); }
    for (let k = 0; k < 10; k++) { const a = a0 + k / 10 * Math.PI * 2, ex = x + Math.cos(a) * R0, ey = y + Math.sin(a) * R0; line(g, x, y, ex, ey, '2'); R(g, ex - 4, ey + 1, 8, 6, '2'); R(g, ex - 3, ey + 2, 6, 2, lit && (k + (S.frame >> 5)) % 3 === 0 ? 'm' : '1'); }
    line(g, x, y, x - 30, y + 110, '2', 2); line(g, x, y, x + 30, y + 110, '2', 2); disc(g, x, y, 4, '3');
  },
  // a crystal chandelier: chain, a gilt bowl, two tiers of curled arms, candles with flickering flames, hanging drops
  drawChandelier(g, x, y, k) {
    const f = this.S.frame;
    for (let i = 0; i < 18; i += 3) { R(g, x, y + i, 1, 2, '8'); R(g, x - 1, y + i + 2, 3, 1, '9'); }
    const by = y + 26;
    const arm = (dx, dy, len) => { for (const s of [-1, 1]) { for (let i = 0; i <= len; i++) { const t = i / len; R(g, x + s * Math.round(dx * t), Math.round(by + dy * t * t - 2 * t + 1), 1, 1, 'n'); } const cxp = x + s * dx, cyp = by + dy - 1; R(g, cxp - 2, cyp, 5, 2, 'm'); R(g, cxp - 2, cyp + 1, 5, 1, 'n');
      R(g, cxp - 1, cyp - 5, 3, 5, 'D'); R(g, cxp - 1, cyp - 5, 1, 5, '7'); const fl = ((f >> 2) + cxp) & 3;
      glow(g, cxp, cyp - 8, 9 + (fl === 0 ? 1 : 0), 'm', 0.5); glow(g, cxp, cyp - 8, 4, 'l', 0.55); R(g, cxp, cyp - 8 - (fl === 0 ? 1 : 0), 1, 3, 'l'); R(g, cxp, cyp - 6, 1, 1, 'n');
      R(g, cxp, cyp + 3, 1, 2, (f >> 4) + k & 1 ? 'x' : '6'); } };
    arm(22, 8, 22); arm(12, 0, 12);
    R(g, x - 6, by - 3, 13, 2, 'm'); R(g, x - 5, by - 1, 11, 3, 'n'); R(g, x - 4, by - 1, 4, 1, 'l'); R(g, x - 3, by + 2, 7, 2, 'n'); R(g, x - 1, by + 4, 3, 3, 'm');
    R(g, x, by + 8, 1, 3, 'x'); R(g, x, by + 11, 1, 1, '7');
    R(g, x - 1, by - 9, 3, 6, 'D'); R(g, x - 1, by - 9, 1, 6, '7'); glow(g, x, by - 12, 10 + ((f >> 3) & 1), 'm', 0.5); glow(g, x, by - 12, 4, 'l', 0.55); R(g, x, by - 12 - ((f >> 3) & 1), 1, 3, 'l');
  },
  // the trapeze rig in the big top: candy-striped masts with platforms, a wire between them, a bar that swings
  drawTrapeze(g, x, y, k) {
    const f = this.S.frame, span = 150, top = y + 30;
    for (const mx of [x, x + span]) {
      for (let yy = top - 8; yy < y + 240; yy += 4) R(g, mx - 1, yy, 3, 4, ((yy - top) >> 2) & 1 ? 'q' : 'D');
      R(g, mx - 1, top - 8, 1, 248, 'r'); disc(g, mx, top - 11, 3, 'n'); disc(g, mx, top - 11, 2, 'm');
      R(g, mx - 10, top + 30, 21, 3, 'm'); R(g, mx - 10, top + 33, 21, 1, 'n'); for (let i = -8; i <= 8; i += 4) R(g, mx + i, top + 24, 1, 6, 'E'); R(g, mx - 9, top + 23, 19, 1, 'E');
      R(g, mx + 2, top - 6, 7, 4, 'p'); R(g, mx + 2, top - 6, 7, 1, 's');
    }
    for (let i = 0; i <= span; i += 2) R(g, x + i, top - 4 + Math.round(Math.sin(i / span * Math.PI) * 3), 1, 1, 'E');
    const ax = x + span / 2, a = Math.sin(f / 46 + k * 2) * 0.6, len = 58, bx = ax + Math.sin(a) * len, byy = top + Math.cos(a) * len;
    line(g, ax - 8, top - 1, bx - 8, byy, 'E'); line(g, ax + 8, top - 1, bx + 8, byy, 'E');
    R(g, Math.round(bx) - 10, Math.round(byy), 21, 2, 'm'); R(g, Math.round(bx) - 10, Math.round(byy) + 1, 21, 1, 'n');
  },
  // the camera for the scenery behind the rails: the boss loop's jumps back by whole laps taken out
  bgX() { const S = this.S; return S.cam.x - (S.wrapX || 0); },
  drawAmbient(g, th) {
    const S = this.S, f = S.frame, cx = this.bgX();
    if (S.bonusRun) {   // the parade: fireworks over the park, now that its lights are back on
      for (let k = 0; k < 3; k++) {
        const per = 150 + k * 37, t = (f + k * 61) % per, n = Math.floor((f + k * 61) / per), x = 40 + ((n * 97 + k * 83) % 240), y = 30 + ((n * 53 + k * 29) % 50), col = 'pmxlCt'[(n + k) % 6];
        if (t < 24) { for (let i = 0; i < t; i += 3) R(g, x, y + 70 - i * 3, 1, 2, '8'); }
        else if (t < 80) { const r = Math.min(22, (t - 24) * 1.2), a = 1 - Math.max(0, t - 56) / 24; glow(g, x, y, 30, col, 0.4 * Math.max(0, 1 - (t - 24) / 50) ** 2); g.globalAlpha = a; for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; R(g, x + Math.cos(an) * r, y + Math.sin(an) * r + (t - 24) * 0.1, 2, 2, col); R(g, x + Math.cos(an) * r * 0.6, y + Math.sin(an) * r * 0.6, 1, 1, '7'); } g.globalAlpha = 1; }
      }
    }
    if (th === 'midway') { // string lights swinging over the midway
      for (let k = 0; k < 6; k++) { const x0 = ((k * 90 - cx * 0.5) % 540 + 540) % 540 - 60; for (let i = 0; i < 9; i++) { const x = x0 + i * 10, y = 30 + Math.round(Math.sin(i / 8 * Math.PI) * 10); R(g, x, y, 1, 1, '1'); if (i % 2 === 0) R(g, x - 1, y + 1, 3, 3, ((i + k + (f >> 4)) % 4 === 0) ? 'l' : 'pmxC'[(i + k) % 4]); } }
    } else if (th === 'storm') {
      // rain across the whole sky, slanting; lightning flickers deep in the far clouds
      const ln = (f % 211), lx = 40 + ((f / 211 | 0) * 113) % 240;
      if (ln < 10 && ln % 4 < 2) { g.globalAlpha = 0.35; R(g, 0, 0, SW, 120, '4'); g.globalAlpha = 1; let bx = lx, by = 0; for (let k = 0; k < 8; k++) { const nx = bx + ((k * 13 + lx) % 11) - 5, ny = by + 12; line(g, bx, by, nx, ny, '6'); bx = nx; by = ny; } }
      fill(g, '4'); for (let i = 0; i < 70; i++) { const rx = (i * 53 + f * 3 - (cx * 0.6 | 0)) % 340, ry = (i * 97 + f * 7) % 230; g.fillRect(((rx % 340) + 340) % 340 - 10 - (ry >> 2), ry, 1, 5); }
    } else if (th === 'pier') {
      // fireworks over the bay (a rocket's trail, a burst that blooms and droops), each mirrored in the sea below
      const sy = -Math.round(S.cam.y * 0.05);
      for (let k = 0; k < 4; k++) {
        const per = 120 + k * 29, t = (f + k * 47) % per, n = Math.floor((f + k * 47) / per), x = 30 + ((n * 97 + k * 71) % 260), y = 28 + ((n * 41 + k * 23) % 60) + sy, col = 'pmxlCwt'[(n + k) % 7], col2 = 'qnzmhvs'[(n + k) % 7], big = (n + k) % 3 === 0;
        if (t < 26) { for (let i = 0; i < 6; i++) { const ty = 150 + sy - (t - i) * ((150 - y) / 26); if (t - i >= 0) R(g, x + Math.round(Math.sin((t - i) / 3)), Math.round(ty), 1, 2, i ? 'n' : 'l'); } }
        else if (t < 90) { const u = t - 26, r = Math.min(big ? 40 : 28, u * (big ? 1.8 : 1.4)), fade = u > 40 ? (u - 40) / 24 : 0, nn = big ? 28 : 18;
          glow(g, x, y, (big ? 46 : 34) + u * 0.3, col, 0.5 * Math.max(0, 1 - u / 40) ** 2); if (u < 6) glow(g, x, y, 18 - u * 2, '7', 0.7);
          for (let i = 0; i < nn; i++) { const a = i / nn * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r + u * u * 0.004 * 3; if (fade > 0 && hsh(i, u) < fade) continue; R(g, Math.round(px), Math.round(py), 2, 2, u < 30 ? col : col2); if (u < 34) R(g, Math.round(x + Math.cos(a) * r * 0.82), Math.round(y + Math.sin(a) * r * 0.82 + u * u * 0.01), 1, 1, col); R(g, Math.round(x + Math.cos(a) * r * 0.6), Math.round(y + Math.sin(a) * r * 0.6 + u * u * 0.006), 1, 1, u < 20 ? '7' : col);
            const ry = 150 + sy + (150 + sy - py) * 0.5 + 4; if (ry < 212 && (u + i) % 3) R(g, Math.round(px), Math.round(ry), 2, 1, col2); } }
      }
    } else if (th === 'stars') {
      // shooting stars now and then; constellations that sparkle along their lines
      for (let k = 0; k < 2; k++) { const per = 170 + k * 90, t = (f + k * 77) % per, n = Math.floor((f + k * 77) / per); if (t < 26) { const x0 = 40 + ((n * 131 + k * 70) % 260), y0 = 14 + ((n * 47) % 70); for (let i = 0; i < 12; i++) { const tt = t - i * 0.7; if (tt < 0) break; R(g, Math.round(x0 + tt * 4.2), Math.round(y0 + tt * 1.6), 1, 1, i < 2 ? '7' : i < 5 ? '6' : '4'); } } }
      const C2 = [[[30, 40], [44, 30], [60, 36], [72, 24], [88, 30]], [[150, 70], [166, 58], [180, 66], [170, 80], [150, 70]], [[220, 20], [236, 34], [254, 28], [270, 44]]], sy = -Math.round(S.cam.y * 0.05) - Math.round((cx * 0.02) % 1);
      C2.forEach((c, ci) => { for (let i = 0; i + 1 < c.length; i++) { const on = ((f >> 4) + ci) % 6 === i; if (on) line(g, c[i][0], c[i][1] + sy, c[i + 1][0], c[i + 1][1] + sy, '4'); } for (const [x0, y0] of c) { R(g, x0, y0 + sy, 1, 1, '7'); if (((f >> 3) + x0) % 5 === 0) { R(g, x0 - 1, y0 + sy, 3, 1, '6'); R(g, x0, y0 + sy - 1, 1, 3, '6'); } } });
    } else if (th === 'belfry') {
      // the bells hang in the arches and swing; on the hour (the boss strikes) they swing wide and ring
      const mo = -Math.floor((cx * 0.35) % 640), my = -12 - Math.round(S.cam.y * 0.35), B = S.boss, ring = B && B.k === 'clock' && B.st === 'chime';
      for (const base of [mo, mo + 640]) for (let x = 0; x < 640; x += 160) {
        const bx = base + x + 91, by = 50 + my; if (bx < -30 || bx > SW + 30) continue;
        const sw = Math.sin(f / (ring ? 10 : 40) + x) * (ring ? 0.5 : 0.12);
        // the frame's hangers down from the great beam, the bell's wheel turning with it, the rope down to the floor with
        // its striped sally
        R(g, bx - 13, by - 21, 3, 15, '1'); R(g, bx - 12, by - 21, 1, 15, 'e'); R(g, bx + 11, by - 21, 3, 15, '1'); R(g, bx + 12, by - 21, 1, 15, 'f');
        { const wx = bx + 20, wy = by + 2, wr = 13, wa = sw * 2.2;
          g.drawImage(this.baked('bellWheel', 32, 32, 16, 16, (h, x0, y0) => { fill(h, '1'); for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; h.fillRect(Math.round(x0 + Math.cos(a) * wr) - 1, Math.round(y0 + Math.sin(a) * wr) - 1, 3, 3); } fill(h, 'e'); for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; h.fillRect(Math.round(x0 + Math.cos(a) * wr), Math.round(y0 + Math.sin(a) * wr), 1, 1); } }), wx - 16, wy - 16);
          for (let k = 0; k < 6; k++) { const a = wa + k / 6 * Math.PI * 2; line(g, wx, wy, wx + Math.cos(a) * (wr - 1), wy + Math.sin(a) * (wr - 1), 'f'); }
          disc(g, wx, wy, 2, '9'); R(g, wx, wy, 1, 1, '8');
          const ra = wa + Math.PI * 0.5, rx = Math.round(wx + Math.cos(ra) * wr), ry = Math.round(wy + Math.sin(ra) * wr), sway = Math.round(Math.sin(f / 37 + x) * 2 + sw * 18);
          for (let yy = ry; yy < by + 120; yy += 4) { const t = (yy - ry) / 120, xx = rx + Math.round(sway * t * t); if (yy > by + 70 && yy < by + 92) R(g, xx - 1, yy, 3, 4, ((yy - by) >> 2) % 3 === 0 ? 'q' : ((yy - by) >> 2) % 3 === 1 ? 'D' : 'A'); else { R(g, xx, yy, 1, 3, 'F'); R(g, xx, yy + 3, 1, 1, 'E'); } } }
        R(g, bx - 14, by - 7, 29, 5, '1'); R(g, bx - 13, by - 6, 27, 3, 'e'); R(g, bx - 13, by - 6, 27, 1, 'd'); R(g, bx - 9, by - 5, 1, 1, '9'); R(g, bx + 9, by - 5, 1, 1, '9');
        g.save(); g.translate(bx, by); g.rotate(sw);
        // the bell: crown, shoulder, waist, sound bow and lip; bands cast round it; lit from the moon on the left
        R(g, -3, -3, 7, 4, '1'); R(g, -2, -2, 5, 2, 'F');
        poly(g, [[-6, 0], [6, 0], [9, 4], [9, 14], [15, 24], [16, 27], [-16, 27], [-15, 24], [-9, 14], [-9, 4]], '1');
        poly(g, [[-5, 1], [5, 1], [8, 5], [8, 14], [14, 24], [14, 26], [-14, 26], [-14, 24], [-8, 14], [-8, 5]], 'n');
        poly(g, [[-5, 1], [0, 1], [-1, 14], [-4, 25], [-14, 26], [-14, 24], [-8, 14], [-8, 5]], 'm');
        poly(g, [[-4, 2], [-2, 2], [-4, 13], [-9, 24], [-12, 24], [-7, 13], [-7, 5]], 'l');
        poly(g, [[4, 2], [5, 2], [8, 6], [8, 14], [14, 25], [9, 25], [6, 14]], 'o');
        for (const [yy, w] of [[5, 8], [8, 8], [19, 12]]) R(g, -w, yy, w * 2 + 1, 1, 'F');
        R(g, -15, 25, 31, 2, 'F'); R(g, -15, 25, 31, 1, 'n'); R(g, -15, 27, 31, 1, 'f');
        R(g, -1, 27, 3, 4, '1'); disc(g, 0, 31, 2, '1'); R(g, 0, 27, 1, 3, '9');
        g.restore();
      }
    } else if (th === 'clock') {
      // the grandfather clocks' pendulums swing in step (tick, tock), the cuckoo doors fly open on the hour
      const mo = -Math.floor((cx * 0.35) % 640), my = -12 - Math.round(S.cam.y * 0.35), fo = -Math.floor((cx * 0.15) % 640), fy = -14 - Math.round(S.cam.y * 0.15);
      const sw = Math.sin(f / 30 * Math.PI) * 0.32;
      { const sy = -Math.round(S.cam.y * 0.05);   // moonlight from the great clock window: a cool halo, two shafts falling across the hall, dust turning in them
        glow(g, 160, 72 + sy, 66, '4', 0.2); glow(g, 174, 60 + sy, 22, '6', 0.25);
        shaft(g, 118, 176, 100 + sy, 10, 150, 240 + sy, '5', 0.13); shaft(g, 150, 196, 104 + sy, 170, 290, 240 + sy, '5', 0.08);
        fill(g, '6'); for (let i = 0; i < 26; i++) { const t = ((i * 37 + f * 0.25) % 140) / 140, lane = hsh(i, 33), x = 120 + lane * 60 + t * (-80 + lane * 40) + Math.sin(f / 40 + i) * 3, y = 104 + t * 136 + sy; if (((f >> 4) + i) % 4) { g.globalAlpha = 0.7 * Math.sin(t * Math.PI); g.fillRect(Math.round(x), Math.round(y), 1, 1); } } g.globalAlpha = 1; }
      for (const base of [mo, mo + 640]) for (let x = 0; x < 640; x += 213) { const px = base + x + 70, py = 150 + my; if (px < -20 || px > SW + 20) continue; const ex = px + Math.sin(sw) * 34, ey = py + Math.cos(sw) * 34; line(g, px, py, ex, ey, 'n'); disc(g, Math.round(ex), Math.round(ey), 5, '1'); disc(g, Math.round(ex), Math.round(ey), 4, 'n'); disc(g, Math.round(ex) - 1, Math.round(ey) - 1, 2, 'm'); R(g, Math.round(ex) - 2, Math.round(ey) - 2, 1, 1, 'l'); }
      const cuck = (f % 240) < 60;
      for (const base of [fo, fo + 640]) for (let x = 0; x < 640; x += 128) { const cx0 = base + x + 40, y0 = 104 + fy; if (cx0 < -20 || cx0 > SW + 20) continue; if (cuck) { const out = Math.min(6, (f % 240) >> 1, (60 - f % 240) >> 1); R(g, cx0 - 5, y0 + 2, 1, 6, 'F'); R(g, cx0 + 4, y0 + 2, 1, 6, 'F'); R(g, cx0 - 1, y0 + 3 - 0, 4 + out, 1, '9'); R(g, cx0 + out - 1, y0, 6, 6, '1'); R(g, cx0 + out, y0 + 1, 5, 4, 'D'); R(g, cx0 + out + 3, y0 + 2, 1, 1, '1'); R(g, cx0 + out + 5, y0 + 3, 2, 1, 'n'); } }
    } else if (th === 'lake') {
      // the moon's road: a soft column of moonlight on the water, widening toward the shore, and on it (and thinner across
      // the whole lake) glints of light that swell and fade on the ripples, translucent and added with 'screen'
      const sy = -Math.round(S.cam.y * 0.05);
      for (let y = 141; y < 240; y += 6) { const k = (y - 141) / 98; softBlit(g, '5', 226 + Math.sin(f / 50 + y * 0.3) * k * 2, y + 3 + sy, 16 + k * 70, 9, 0.13 - k * 0.06, 'screen'); }
      glow(g, 226, 141 + sy, 14, '6', 0.3);
      for (let i = 0; i < 80; i++) { const y = 141 + Math.floor(hsh(i, 61) * 98), k = (y - 141) / 98, half = 5 + k * 27,
          ph = f / (34 + (i % 7) * 6) + hsh(61, i) * 6.3, life = Math.sin(ph), a = life * life * life;   // each glint swells and dies away
        if (life <= 0.15) continue;
        const x = 226 + (hsh(i, 62) * 2 - 1) * half * 0.9 + Math.sin(f / 40 + i * 1.3) * (1 + k * 3), w = 4 + k * 16 + hsh(i, 63) * 10;
        streak(g, x, y + sy, w, i % 5 === 0 ? 'D' : i % 2 ? '6' : '5', 0.9 * a);
        if (a > 0.45) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = (a - 0.45) * 1.4; fill(g, i % 3 ? '6' : 'D'); g.fillRect(Math.round(x - w * 0.18), y + sy, Math.max(1, Math.round(w * 0.36)), 1); g.restore(); }
        if (i % 6 === 0 && a > 0.7) { glow(g, x, y + sy, 5 + k * 3, '6', 0.4 * a); R(g, Math.round(x), y + sy, 1, 1, '7'); } }
      for (let i = 0; i < 36; i++) { const y = 144 + Math.floor(hsh(i, 71) * 95), k = (y - 144) / 95, life = Math.sin(f / (50 + (i % 5) * 9) + hsh(71, i) * 6.3);   // the moon caught on ripples out across the lake
        if (life <= 0.3) continue; const span = 460, x = ((hsh(i, 72) * span - cx * (0.06 + k * 0.1) + Math.sin(f / 60 + i) * 2) % span + span) % span - 70;
        if (Math.abs(x - 226) < 24 + k * 26) continue; streak(g, x, y + sy, 5 + k * 12, k > 0.5 ? '5' : '4', 0.45 * (life - 0.3) / 0.7); }
      // mist drifting low over the water
      for (let k = 0; k < 5; k++) { const mx = ((k * 130 + f * (0.15 + k * 0.02) - cx * 0.2) % 560 + 560) % 560 - 120, my = 150 + k * 6 + sy - Math.round(S.cam.y * 0.15), mw = 110 + k * 24; haze(g, mx + mw / 2, my, mw * 1.3, 14 + k * 2, '5', 0.22 + 0.05 * Math.sin(f / 70 + k)); haze(g, mx + mw * 0.4, my + 1, mw * 0.7, 8, '6', 0.14); }
      for (let k = 0; k < 3; k++) { const span = 760, x = ((k * 270 + f * (0.12 + k * 0.03) - cx * 0.22) % span + span) % span - 120, y = 168 + k * 9 + sy - Math.round(S.cam.y * 0.15); this.drawSwanBoat(g, Math.round(x), y, k, f); }
      for (let i = 0; i < 10; i++) { const fx = ((i * 97 - cx * 0.35 + Math.sin(f / 50 + i) * 20) % 360 + 360) % 360 - 20, fy = 150 + (i * 23) % 50 + Math.sin(f / 23 + i * 2) * 6 - Math.round(S.cam.y * 0.35); { const ph = ((f + i * 13) % 90) / 90, k = Math.max(0, Math.sin(ph * Math.PI * 1.5)); if (k > 0.05) { glow(g, fx, fy, 6, 'g', 0.55 * k); R(g, Math.round(fx), Math.round(fy), 1, 1, 'l'); } } }
    } else if (th === 'mirror') {
      // funhouse mirrors: the panes show Stella and her cart, stretched tall
      const ox = -Math.floor((cx * 0.15) % 640), oy = -14 - Math.round(S.cam.y * 0.15), C = S.C;
      if (C && S.mode !== 'dying') {
        const px = C.x - S.cam.x, py = C.y - S.cam.y;
        for (let k = -1; k < 9; k++) {
          const gx = ox + k * 80 + 16, gy = oy + 54;
          if (px + 18 < gx || px - 18 > gx + 48) continue;
          g.save(); g.beginPath(); g.rect(gx, gy, 48, 112); g.clip(); g.globalAlpha = 0.3;
          g.translate(px, gy + 92); g.scale(-1, 1.5 + 0.25 * Math.sin(f / 20 + k));
          D.spr('lumi', -15, -28); D.spr('cart0', -16, -14, { tint: { q: '5', p: '6', r: '4', m: '7', s: '7', n: '6' } });
          g.restore(); g.globalAlpha = 1;
        }
      }
      for (let k = 0; k < 3; k++) this.drawChandelier(g, ((k * 192 + 96 - cx * 0.3) % 576 + 576) % 576 - 128, -Math.round(S.cam.y * 0.3) + 12, k);
    } else if (th === 'circus') { // the trapeze rig, then two spotlights sweep the ring
      for (let k = 0; k < 2; k++) this.drawTrapeze(g, ((k * 320 + 40 - cx * 0.35) % 640 + 640) % 640 - 200, -Math.round(S.cam.y * 0.35) - 12, k);
      for (let k = 0; k < 2; k++) { const a = Math.sin(f / 90 + k * 2) * 0.6 + Math.PI / 2, ox = k ? 280 : 40;
        g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(ox, 0, 4, ox, 0, 300); gr.addColorStop(0, rgba('l', 0.3)); gr.addColorStop(0.6, rgba('l', 0.14)); gr.addColorStop(1, rgba('l', 0)); g.fillStyle = gr;
        for (const [w, al] of [[0.12, 1], [0.16, 0.45]]) { g.globalAlpha = al; g.beginPath(); g.moveTo(ox, 0); g.lineTo(ox + Math.cos(a - w) * 300, Math.sin(a - w) * 300); g.lineTo(ox + Math.cos(a + w) * 300, Math.sin(a + w) * 300); g.fill(); }
        g.restore(); }
    } else if (th === 'grave') {
      // mist creeping between the stones, will-o'-the-wisps bobbing over the graves, crows crossing the moon
      const sy = -Math.round(S.cam.y * 0.35);
      for (let k = 0; k < 6; k++) { const mx = ((k * 110 + f * (0.2 + k * 0.05) - cx * 0.45) % 560 + 560) % 560 - 120, my = 190 + (k % 3) * 9 + sy, mw = 110 + k * 18;
        haze(g, mx + mw / 2, my + 4, mw * 1.3, 20, '8', 0.2 + 0.06 * Math.sin(f / 60 + k * 1.7)); haze(g, mx + mw * 0.45, my + 6, mw * 0.6, 9, 'B', 0.08); }
      for (let i = 0; i < 7; i++) { const wx = ((i * 113 - cx * 0.35 + Math.sin(f / 60 + i) * 14) % 380 + 380) % 380 - 30, wy = 176 + (i * 17) % 30 + Math.sin(f / 19 + i * 2) * 5 + sy, fl = (f + i * 5) % 9 < 5;
        for (let t = 1; t < 5; t++) R(g, Math.round(wx - Math.sin(f / 60 + i) * t), Math.round(wy + t * 2), 1, 1, t < 3 ? 'C' : 'i');
        glow(g, wx, wy, fl ? 13 : 11, 'C', 0.45); glow(g, wx, wy, 5, 'B', 0.5); disc(g, Math.round(wx), Math.round(wy), fl ? 3 : 2, 'i'); disc(g, Math.round(wx), Math.round(wy) - 1, 2, 'C'); R(g, Math.round(wx), Math.round(wy) - (fl ? 4 : 3), 1, 2, 'B'); R(g, Math.round(wx), Math.round(wy) - 1, 1, 1, '7'); }
      for (let k = 0; k < 3; k++) { const per = 520 + k * 130, t = (f + k * 190) % per, x = SW + 20 - t * 0.9, y = 40 + k * 14 + Math.sin(t / 30 + k) * 4 - Math.round(S.cam.y * 0.05); if (x < -20) continue; const up = ((f >> 3) + k) & 1;
        R(g, Math.round(x) - 2, Math.round(y), 5, 2, '0'); R(g, Math.round(x) - 4, Math.round(y), 2, 1, '0'); line(g, Math.round(x), Math.round(y), Math.round(x) + 3, Math.round(y) + (up ? -4 : 3), '0'); line(g, Math.round(x), Math.round(y), Math.round(x) - 2, Math.round(y) + (up ? -4 : 3), '0'); R(g, Math.round(x) + 3, Math.round(y), 2, 1, '0'); }
    } else if (th === 'halls') {
      // moonlight falls through the windows in long shafts with dust turning in it, the candles flicker, and the eyes
      // in the portraits follow the cart down the gallery
      const fo = -Math.floor((cx * 0.15) % 640), fy = -14 - Math.round(S.cam.y * 0.15), mo = -Math.floor((cx * 0.35) % 640), my = -12 - Math.round(S.cam.y * 0.35);
      for (const base of [fo, fo + 640]) for (const wx of [60, 220, 380, 540]) { const x0 = base + wx; if (x0 < -160 || x0 > SW + 20) continue; const y = 60 + fy; shaft(g, x0 + 4, x0 + 40, y, x0 + 4 + 108, x0 + 40 + 108, y + 120, '6', 0.15); }
      fill(g, '6'); for (let i = 0; i < 24; i++) { const base = fo + (i % 2) * 640, wx = [60, 220, 380, 540][i % 4], yy = (i * 29 + (f >> 1)) % 120, x = base + wx + 8 + yy * 0.9 + (i * 13) % 28 + Math.sin(f / 40 + i) * 2, y = 60 + fy + yy; if (x > -2 && x < SW + 2 && ((f >> 4) + i) % 3) g.fillRect(Math.round(x), Math.round(y), 1, 1); }
      for (const base of [mo, mo + 640]) for (const tx of [270, 590, 30]) { const x = base + tx; if (x < -20 || x > SW + 20) continue; for (const dx of [-8, 0, 8]) { const y = 214 - 58 + (dx ? 4 : 0) + my, k = (f + dx * 3 + tx) % 11 < 5; R(g, x + dx, y - 3, 1, 3, k ? 'n' : 'm'); R(g, x + dx, y - 2, 1, 2, 'l'); if (k) R(g, x + dx + (dx < 0 ? -1 : 1) * 0, y - 4, 1, 1, 'n');
        glow(g, x + dx, y - 2, k ? 11 : 10, 'm', 0.42); } }
      const ccx = S.C.x - S.cam.x, ccy = S.C.y - S.cam.y - 14;
      for (const base of [mo, mo + 640]) for (const [px, py, sep] of [[40 + 13, 112 + 18, 8], [210 + 13, 112 + 17, 8], [420 + 11, 116 + 15, 8], [540 + 30, 120 + 11, 0]]) { const x = base + px, y = py + my; if (x < -20 || x > SW + 20) continue;
        const dx = Math.max(-1, Math.min(1, Math.round((ccx - x) / 50))), dy = Math.max(0, Math.min(1, Math.round((ccy - y) / 60)));
        for (const ex of sep ? [0, sep] : [0]) { R(g, x + ex - 1, y, 3, 2, 'D'); R(g, x + ex + dx, y + dy, 1, 1, '0'); } }
    } else if (th === 'attic') {
      // the storm beats on the round windows (rain streaming down the glass, a flash now and then: the flash lights
      // the whole attic for a moment, drawDark), dust turns in the moonlight under them, the rocking horse rocks on its
      // own, and a spider lets itself down on its thread
      const fo = -Math.floor((cx * 0.15) % 640), fy = -14 - Math.round(S.cam.y * 0.15), mo = -Math.floor((cx * 0.35) % 640), my = -12 - Math.round(S.cam.y * 0.35), fl = this.atticFlash();
      for (const base of [fo, fo + 640]) for (const wx of [120, 440]) { const x = base + wx, y = 80 + fy; if (x < -40 || x > SW + 40) continue;
        if (fl) { disc(g, x, y, 16, fl > 2 ? '7' : '6'); R(g, x - 16, y - 1, 33, 2, '1'); R(g, x - 1, y - 16, 2, 33, '1'); }
        fill(g, '5'); for (let i = 0; i < 10; i++) { const rx = x - 14 + (i * 7) % 28, ry = y - 14 + ((f * 2 + i * 13) % 28); if ((rx - x) ** 2 + (ry - y) ** 2 < 196) g.fillRect(rx, ry, 1, 3); }
        shaft(g, x - 14, x + 14, y + 16, x - 14 - 110 * 0.35, x + 14 + 110 * 0.05, y + 126, '6', fl ? 0.4 : 0.24); if (fl) glow(g, x, y, 40, '6', fl > 2 ? 0.6 : 0.4);
        fill(g, '6'); for (let i = 0; i < 10; i++) { const yy = (i * 23 + (f >> 1)) % 110, dx = (i * 11) % 28 + Math.sin(f / 30 + i) * 3; if (((f >> 4) + i) % 3) g.fillRect(Math.round(x - 14 - yy * 0.35 + dx), y + 16 + yy, 1, 1); } }
      for (const base of [mo, mo + 640]) { const x = base + 300, y = 214 + my; if (x > -40 && x < SW + 40) this.drawRockHorse(g, x, y, Math.sin(f / 22) * 0.22); }
      for (const base of [mo, mo + 640]) for (const [sx, ph] of [[70, 0], [450, 90]]) { const x = base + sx, t = (f + ph) % 360, d = t < 180 ? t / 180 : 1 - (t - 180) / 180, y0 = 110 + my, y = y0 + Math.round(d * 60); if (x < -10 || x > SW + 10) continue; R(g, x, y0, 1, y - y0, '9'); R(g, x - 2, y, 5, 3, '0'); R(g, x - 1, y - 1, 3, 1, '0'); for (const lx of [-4, -3, 3, 4]) R(g, x + lx, y + ((f >> 3) + lx & 1), 1, 2, '0'); R(g, x - 1, y + 1, 1, 1, 'p'); R(g, x + 1, y + 1, 1, 1, 'p'); }
    } else if (th === 'manor') { // rain and the odd flash of lightning (a forked bolt in the sky with it), lamps flickering, crows
      const lf = f % 400;
      if (lf < 14) { const bx = 40 + ((f / 400 | 0) * 97) % 240, sy = -Math.round(S.cam.y * 0.05); if (lf < 10 && lf % 4 < 3) { let x = bx, y = 20 + sy; fill(g, lf < 3 ? '7' : '6'); for (let i = 0; i < 14; i++) { const nx = x + (hsh(i, bx) - 0.5) * 12, ny = y + 6; line(g, x, y, nx, ny, lf < 3 ? '7' : '6'); if (i === 5) { let x2 = nx, y2 = ny; for (let j = 0; j < 5; j++) { const q = x2 + 4 + hsh(j, bx + 1) * 5; line(g, x2, y2, q, y2 + 5, '5'); x2 = q; y2 += 5; } } x = nx; y = ny; } } }
      if (lf < 6 && lf % 3 < 2) { g.globalAlpha = 0.25; R(g, 0, 0, SW, PH, '6'); g.globalAlpha = 1; }
      { const ox = ((cx * 0.35) % 640 + 640) % 640, ly = 146 - 12 - Math.round(S.cam.y * 0.35);
        for (const lx0 of [140, 470, 600]) for (const k of [0, 640]) { const lx = lx0 + k - ox; if (lx < -20 || lx > SW + 20) continue; const fl = ((f >> 2) + lx0) % 7 === 0 ? 0 : 1, r = 8 + fl * 2 + (((f >> 3) + lx0) % 3 === 0 ? 1 : 0);
          glow(g, lx, ly, r * 1.8, 'n', 0.45); glow(g, lx, ly, r * 0.7, 'm', 0.45);
          if (fl) R(g, Math.round(lx), ly, 1, 1, 'l'); } }
      for (let k = 0; k < 2; k++) { const per = 700 + k * 230, t = (f + k * 300) % per; if (t > 260) continue; const x = SW + 10 - t * 1.4, y = 46 + k * 22 + Math.sin(t / 20) * 6 - Math.round(S.cam.y * 0.05), w = (t >> 3) & 1; R(g, x, y, 4, 2, '0'); R(g, x - 1, y, 1, 1, '0'); R(g, x + 1, y - 1 - w * 2 + 1, 2, 1, '0'); R(g, x + 2 + 0, y - 2 + w * 2, 3, 1, '0'); R(g, x - 3, y + 1 - w, 3, 1, '0'); }
      for (let i = 0; i < 40; i++) { const x = (i * 83 + f * 3) % 340 - 10, y = (i * 47 + f * 7) % 230 - 10; R(g, x, y, 1, 4, '4'); }
    } else if (th === 'tunnel') { for (let i = 0; i < 8; i++) { const x = ((i * 120 - cx * 0.35) % 960 + 960) % 960 - 60, on = ((f >> 3) + i * 5) % 37 < 3; if (on) { R(g, x, 70, 2, 2, 'm'); R(g, x + 6, 70, 2, 2, 'm'); } } }
  },
  drawRail(g, r, T) {
    const S = this.S, cx = S.cam.x, cy = S.cam.y, L = this.L;
    const x0 = Math.max(Math.floor(r.x0), Math.floor(cx) - 2), x1 = Math.min(Math.ceil(r.x1), Math.ceil(cx) + SW + 2);
    if (x1 <= x0) return;
    const gy = L.H - cy;
    // trestles every 32 world px
    for (let wx = Math.ceil(x0 / 32) * 32; wx < x1; wx += 32) {
      const y = Ph.yAt(r, wx) - cy, x = wx - cx;
      R(g, x - 1, y + 3, 3, gy - y - 3, T.post[0]); R(g, x - 1, y + 3, 1, gy - y - 3, T.post[1]);
      // a wooden coaster's bent: ledgers parallel to the rail every 28 px, a faint X brace in each panel
      if (wx + 32 < r.x1) {
        const y2 = Ph.yAt(r, wx + 32) - cy;
        for (let k = 0; ; k++) {
          const a = y + 12 + k * 28, b = y2 + 12 + k * 28; if (Math.min(a, b) > gy - 4) break;
          for (let i = 2; i <= 30; i++) { const yy = Math.round(a + (b - a) * i / 32); if (yy < gy) R(g, x + i, yy, 1, 1, T.post[0]); }
          for (let i = 3; i <= 29; i += 2) { const t = i / 32, y1 = a + (b - a) * t, ya = Math.round(y1 + 2 + 24 * t), yb = Math.round(y1 + 26 - 24 * t); if (ya < gy - 1) R(g, x + i, ya, 1, 1, T.post[0]); if (yb < gy - 1) R(g, x + i, yb, 1, 1, T.post[0]); }
        }
      }
    }
    for (let wx = x0; wx < x1; wx++) {
      const y = Math.round(Ph.yAt(r, wx) - cy), x = wx - cx;
      R(g, x, y - 2, 1, 1, T.rail[1]); R(g, x, y - 1, 1, 1, T.rail[0]); R(g, x, y, 1, 1, T.rail[2]);
      if (wx % 8 < 2) R(g, x, y + 1, 1, 2, T.tie);
    }
    // the ends of a broken rail: a bent stub
    if (!Ph.nexts(L, r).length && r.x1 < L.x1 - 1) { const x = r.x1 - cx, y = r.y1 - cy; R(g, x, y - 3, 2, 2, T.rail[0]); R(g, x + 1, y - 4, 2, 1, T.rail[2]); }
    if (L.rails.indexOf(r) && !L.rails.some(q => q !== r && Math.abs(q.x1 - r.x0) < 1.5 && Math.abs(q.y1 - r.y0) < 1.5)) { const x = r.x0 - cx, y = r.y0 - cy; R(g, x - 2, y - 2, 2, 3, T.rail[2]); }
  },
  // a checkpoint: a tall pole with a waving pennant and a CHECK plate. Red with a star until passed, then green with a tick.
  drawCP(g, x, y, done) {
    const f = this.S.frame, top = y - 52;
    R(g, x - 5, y - 3, 12, 3, '1'); R(g, x - 4, y - 3, 10, 1, '9');
    R(g, x, top, 2, y - top - 3, '9'); R(g, x, top, 1, y - top - 3, '7');
    glow(g, x + 1, top - 2, done ? 8 : 11, done ? 'C' : 'l', done ? 0.35 : 0.5 + 0.2 * Math.sin(f / 8));
    disc(g, x + 1, top - 2, 2, done ? 'C' : 'm'); R(g, x, top - 3, 1, 1, '7');
    // the pennant: 24 x 14, each column lifted by the wave
    const W = 24, H = 14, body = done ? 'h' : 'p', edge = done ? 'i' : 'q';
    for (let c = 0; c < W; c++) {
      const k = c / W, dy = Math.round(Math.sin(c / 4 - f / 7) * 2 * k), hh = Math.round(H - k * 3);
      R(g, x + 2 + c, top + dy + Math.round(k * 1.5), 1, hh, body); R(g, x + 2 + c, top + dy + Math.round(k * 1.5) + hh - 1, 1, 1, edge);
      if (c === W - 1 || (c > W - 4 && c % 2)) R(g, x + 2 + c, top + dy + 1, 1, hh - 2, edge);
    }
    // the mark on the pennant (rides the wave at its column)
    const mx = x + 9, my = top + Math.round(Math.sin(7 / 4 - f / 7) * 2 * 7 / W) + 3;
    if (done) { for (const [px, py] of [[0, 4], [1, 5], [2, 6], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1]]) R(g, mx + px, my + py, 2, 2, '7'); }
    else { fill(g, 'l'); for (const [px, py, w] of [[3, 0, 1], [3, 1, 1], [0, 2, 7], [1, 3, 5], [2, 4, 3], [1, 5, 2], [4, 5, 2], [0, 6, 1], [6, 6, 1]]) g.fillRect(mx + px, my + py, w, 1); }
    // the plate
    const py = y - 30; R(g, x - 21, py, 44, 11, '0'); R(g, x - 20, py + 1, 42, 9, done ? 'j' : 'r');
    D.text('CHECK', x + 1, py + 2, done ? 'C' : (f >> 4) & 1 ? 'l' : 'm', { a: 'c' });
  },
  // the station (こあ 2026-12-16「ステーションをもっと立派な感じに」→「メタルスラッグ的な崩した建物が良い」): the park's grand
  // terminus, years after it closed. A brick hall with bricks fallen out (lath behind), cracks, rain streaks and moss; one
  // window still lit, one boarded, one smashed; a door hanging off its hinge on a warm hall; a cracked platform with a bite
  // out of its edge, weeds, rubble, crates and a broken bench; cast-iron columns, rusting, one bent, ivy up another; the
  // striped awning sagging where the beam broke, torn scallops, holes to the sky; the pediment leaning, a corner fallen
  // away to bare rafters, the clock cracked with a hand hanging; the STATION board on one chain with a letter askew; a
  // crow on the ridge. The stone and wood are baked once (bakeStation); the lights, bulbs, lanterns and pennant live.
  drawGate(g, x, cy) {
    if (x < -140 || x > SW + 140) return;
    const L = this.L, rb = Ph.railBelow(L, L.goal, -999), y = Math.round((rb ? rb.y : 150) - cy), S = this.S, f = S.frame;
    x = Math.round(x);
    const B = this._stn || (this._stn = bakeStation());
    g.drawImage(B.c, x - B.ox, y - B.oy);
    const PT = y - 14, BM = y - 76;
    // lit windows and the doorway: warm glows that breathe a little (an old bulb inside)
    const fl = 0.85 + 0.15 * Math.sin(f / 7) * Math.sin(f / 23);
    glow(g, x + 80, BM + 24, 15, 'n', 0.34 * fl); glow(g, x - 58, BM + 24, 12, 'n', 0.22);
    glow(g, x + 3, PT - 12, 24, 'm', 0.34 * fl);
    // bulbs on the gable edges: most dead, the rest chasing; one sputters
    const AP = BM - 50, lean = k => Math.round(k * 0.14);
    for (let i = 0; i < 9; i++) { const k = 3 + i * 3.6, w = Math.round(48 * (1 - k / 34)) + 2;
      for (const s of [-1, 1]) { if (s < 0 && k > 11 && k < 31) continue; const dead = hsh(i, s + 5) < 0.35, bx = x + s * w + lean(k) - 1, by = BM - 16 - k - 2;
        const on = !dead && ((i + (f >> 3)) % 3 !== 0) && !(i === 4 && s > 0 && (f % 37) < 9);
        R(g, bx, by, 2, 2, on ? 'l' : dead ? '9' : 'n'); if (on) glow(g, bx + 1, by + 1, 4, 'l', 0.4); } }
    // the clock's glow (one tube left behind the face)
    glow(g, x + lean(14), BM - 30, 15, 'l', 0.2 * fl);
    // the torn pennant on the finial (leaning with the gable)
    const fx = x + lean(48), fy = AP - 14;
    for (let c = 0; c < 10; c++) { if (c === 6 || c === 8) continue; const dy = Math.round(Math.sin(c / 3 - f / 6) * 1.5 * c / 10); R(g, fx + 1 + c, fy + dy + (c > 6 ? 2 : 0), 1, 5 - (c >> 2), c > 7 ? 'q' : 'p'); }
    // lanterns: the left one still on its hook, the right one dropped to its chain's end and swinging
    { const lx = x - 69, ly = BM + 22; R(g, lx, BM + 1, 1, ly - BM - 1, '9'); R(g, lx - 2, ly, 5, 1, '1'); R(g, lx - 2, ly + 1, 5, 6, 'l'); R(g, lx - 1, ly + 2, 3, 4, '7'); R(g, lx - 2, ly + 7, 5, 1, '1'); glow(g, lx, ly + 4, 13 + Math.sin(f / 9) * 1.5, 'l', 0.48); }
    { const a = Math.sin(f / 26) * 0.35, ax = x + 69, ay = BM + 4, len = 30, lx = Math.round(ax + Math.sin(a) * len), ly = Math.round(ay + Math.cos(a) * len);
      line(g, ax, ay, lx, ly, '9'); R(g, lx - 2, ly, 5, 1, '1'); R(g, lx - 2, ly + 1, 5, 6, 'n'); R(g, lx - 1, ly + 2, 3, 4, (f % 53) < 4 ? 'n' : 'l'); R(g, lx - 2, ly + 7, 5, 1, '1');
      if ((f % 53) >= 4) glow(g, lx, ly + 4, 12, 'l', 0.42); }
    // the STATION board: hung from its left chain only, the right end dropped; the bulbs that still work chase
    { const by = BM + 10, tilt = c => Math.round(c * 0.16);
      for (let i = 0; i < 19; i++) { const bx = x - 38 + i * 4, dead = hsh(i, 41) < 0.3, on = !dead && (i + (f >> 3)) % 3 === 0; if (on) { R(g, bx, by + 1 + tilt(i * 4), 2, 1, '7'); R(g, bx, by + 14 + tilt(i * 4), 2, 1, '7'); } }
      glow(g, x, by + 12, 30, 'm', 0.15 * fl); }
  },
  drawCart(g) {
    const S = this.S, C = S.C, cx = S.cam.x, cy = S.cam.y, x = C.x - cx, y = C.y - cy;
    if (S.mode === 'dying' && S.why === 'fall' && y > PH + 30) return;
    if (S.mode === 'continue' || S.mode === 'gameover') return;   // she is in the story under the sign (drawContinue / drawOver)
    if (C.inv > 0 && S.mode === 'play' && (C.inv >> 2) & 1) return;
    const rail = C.rail >= 0 ? this.L.rails[C.rail] : null;
    let ang = rail ? Math.atan(Ph.at(rail, C.x).s) : Math.max(-0.5, Math.min(0.5, Math.atan2(C.vy, C.vx) * 0.6));
    if (S.mode === 'dying' && S.why !== 'fall') ang = C.rot;
    ang = Math.round(ang / 0.09) * 0.09;
    g.save(); g.translate(Math.round(x), Math.round(y - 7)); g.rotate(ang);
    // Stella, then her arm and the flashlight, then the cart in front
    const air = C.rail < 0, blink = blinkAt(S.frame);
    const spr = S.mode === 'dying' ? 'lumi_ouch' : air ? (blink ? 'lumi_jump_blink' : 'lumi_jump') : blink ? 'lumi_blink' : 'lumi';
    // through the station gate she stands up in the cart and cheers (arms up on the beat), the light put away
    const cheer = S.mode === 'clear' && !S.tut && S.t > 16;
    if (cheer) D.spr((S.t >> 4) & 1 ? 'lumi_cheer' : 'lumi_full', -15, -29 - ((S.t >> 4) & 1 ? 2 : 0));
    else D.spr(spr, -15, -21 - (air ? 1 : 0) + (S.frame >> 3 & 1 && C.rail >= 0 && C.vx > 2 ? 1 : 0));
    if (S.mode !== 'dying' && !cheer) {
      const a = S.aim - ang, sx = 2, sy = -8, ex = sx + Math.cos(a) * 9, ey = sy + Math.sin(a) * 9;
      line(g, sx, sy, ex, ey, 'm', 2); line(g, sx, sy + 1, ex, ey + 1, 'n');
      g.save(); g.translate(ex, ey); g.rotate(a); R(g, -1, -2, 6, 4, '1'); R(g, 0, -1, 4, 2, '8'); R(g, 4, -2, 2, 4, S.lit ? 'l' : '9'); g.restore();
    }
    D.spr((S.frame >> 2) & 1 && C.rail >= 0 ? 'cart1' : 'cart0', -16, -7);
    g.restore();
    // a headlamp glow on the chrome-ringed lamp at the nose (sprites.js CART, cols 26-29)
    if (C.rail >= 0 && S.mode === 'play') { const k = 0.85 + 0.1 * Math.sin(S.frame * 0.3); glow(g, x + 14, y - 9, 12, 'l', 0.4 * k); glow(g, x + 12, y - 9, 4, '7', 0.7 * k); }
    // sparks off the wheels when she races (fast) or brakes hard: a few hot dots kicked back along the rail
    if (C.rail >= 0 && S.mode === 'play' && (C.vx > Ph.K.FAST - 0.15 || (IN.h('l') && C.vx > Ph.K.SLOW + 0.3))) {
      glow(g, x - 12, y, 5, 'n', 0.35); glow(g, x + 8, y, 5, 'n', 0.35);
      for (const wx of [-12, 8]) for (let i = 0; i < 5; i++) {
        const born = S.frame - ((S.frame + i * 2) % 10), h = hsh(born + i * 31, wx + 50), age = S.frame - born; if (h > 0.8) continue;
        const sx = Math.round(x + wx - 1 - age * (1.2 + h * 1.8)), sy = Math.round(y - 1 - age * (0.4 + h * 0.9) + age * age * 0.09);
        R(g, sx, sy, age < 3 ? 2 : 1, 1, age < 2 ? '7' : age < 5 ? 'l' : age < 8 ? 'm' : 'n');
      }
    }
  },
  // the flashlight as a real light: one smooth falloff (bright hotspot down the middle and near the lens, soft rim, dim far end),
  // drawn per pixel as translucent light (no dither: the opacity itself fades) and added to the scene with 'screen', plus a
  // faint living flicker. Computed once a frame;
  // drawDark uses the same field to open a soft hole in the dark (stage 4).
  beamField() {
    const S = this.S, L = this.L, dark = !!L.dark;
    const o = this.lamp(), cx = S.cam.x, cy = S.cam.y, len = this.beamLen(), h = this.beamHalf();
    const key = S.frame + ',' + dark + ',' + (o.x - cx) + ',' + (o.y - cy) + ',' + o.a + ',' + len;
    if (this._bfK === key) return this._bf;
    this._bfK = key;
    // flicker: a slow breathing of a few percent, a short dip now and then; weaker cells wobble more
    const f = S.frame, low = S.bat < 30 ? (30 - S.bat) / 30 : 0;
    let m = 0.96 + 0.03 * Math.sin(f * 0.23) * Math.sin(f * 0.071 + 1) + 0.015 * Math.sin(f * 1.7);
    if (hsh(f >> 2, 77) < 0.03 + low * 0.12) m -= 0.1 + low * 0.15;
    return (this._bf = this.beamPix(o.x - cx, o.y - cy, o.a, len, h, m, S.bat < 25, dark, PH));
  },
  // the light itself, into this._bc (and the hole in the dark into this._hc): lamp at (ox, oy), angle a, length len,
  // half-angle h, brightness m, warm = a weak cell, rows 0..maxY. Returns the box that was drawn.
  beamPix(ox, oy, a, len, h, m, warm, dark, maxY) {
    if (!this._bc) { this._bc = canvas(SW, SH); this._bi = this._bc[1].createImageData(SW, SH); this._hc = canvas(SW, SH); this._hi = this._hc[1].createImageData(SW, SH); }
    const ca = Math.cos(a), sa = Math.sin(a), tH = Math.tan(h), R2 = len * 1.1;
    // bounding box of the cone with its soft rim (apex + far arc)
    let x0 = ox, x1 = ox, y0 = oy, y1 = oy;
    for (let k = -4; k <= 4; k++) { const t = a + h * 1.4 * k / 4, px = ox + Math.cos(t) * R2, py = oy + Math.sin(t) * R2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(SW, Math.ceil(x1) + 1); y1 = Math.min(maxY, Math.ceil(y1) + 1);
    const bf = { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
    if (!bf.w || !bf.h) return bf;
    // brightness 0 … 1 (v / 8) → a colour and an opacity, in 256 steps: pale yellow light that turns cream and then white
    // in the hotspot, its opacity rising with it (the palette colours layered, never dithered). A weak cell burns warmer
    // (orange → yellow → cream, no white core).
    const B = this._bi.data, H = dark ? this._hi.data : null;
    if (!this._blv) this._blv = [['l', 'l', 'D', '7', 0.66], ['m', 'l', 'l', 'D', 0.58]].map(([c0, c1, c2, c3, top]) => {
      const T = new Uint8ClampedArray(256 * 4), K = [[0, c0], [0.45, c1], [0.72, c2], [1, c3]];
      for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < 2 && t > K[k + 1][0]) k++; const u = (t - K[k][0]) / (K[k + 1][0] - K[k][0]), A = BB.RGB[K[k][1]], Bc = BB.RGB[K[k + 1][1]];
        for (let j = 0; j < 3; j++) T[i * 4 + j] = A[j] + (Bc[j] - A[j]) * u; T[i * 4 + 3] = Math.round(255 * top * Math.pow(t, 0.9)); }
      return T;
    });
    const LV = this._blv[warm ? 1 : 0];
    // lookup tables: across the beam (u = offset / half-width) and along it (r² = (distance / length)²)
    if (!this._blu) {
      const U = this._blu = new Float32Array(72), Q = this._blr = new Float32Array(130);
      for (let i = 0; i < 72; i++) { const u = i / 50, e = u < 0.55 ? 1 : u > 1.4 ? 0 : (1.4 - u) / 0.85; U[i] = 0.5 * e * e * (3 - 2 * e) + 0.62 * Math.exp(-u * u * 7); }   // soft body + narrow hotspot
      for (let i = 0; i < 130; i++) { const r = Math.sqrt(i / 100), z = r > 0.84 ? Math.max(0, (1.1 - r) / 0.26) : 1; Q[i] = z * z * (3 - 2 * z) / (1 + r * r * 1.9); }   // inverse-square-like falloff, soft far end
    }
    const U = this._blu, Q = this._blr, iL2 = 100 / (len * len), iT = 50 / tH, k8 = 8.6 * m / 8 * 255, kH = 13.6 * m / 4 * 255;
    const T = 1.4 * tH, a1 = sa + T * ca, c1 = ca - T * sa, a2 = sa - T * ca, c2 = ca + T * sa, R2s = R2 * R2;
    for (let y = y0; y < y1; y++) {
      const dy = y + 0.5 - oy;
      B.fill(0, (y * SW + x0) * 4, (y * SW + x1) * 4); if (H) H.fill(0, (y * SW + x0) * 4, (y * SW + x1) * 4);
      // this row's span inside the wedge (two edge half-planes) and the far circle
      const q = R2s - dy * dy; if (q <= 0) continue;
      let lo = -Math.sqrt(q), hi = -lo;
      const b1 = dy * c1; if (a1 > 1e-6) lo = Math.max(lo, b1 / a1); else if (a1 < -1e-6) hi = Math.min(hi, b1 / a1); else if (b1 >= 0) continue;
      const b2 = dy * c2; if (a2 > 1e-6) hi = Math.min(hi, b2 / a2); else if (a2 < -1e-6) lo = Math.max(lo, b2 / a2); else if (b2 <= 0) continue;
      const xs = Math.max(x0, Math.floor(ox + lo - 0.5)), xe = Math.min(x1, Math.ceil(ox + hi + 0.5));
      let p = (y * SW + xs) * 4;
      for (let x = xs; x < xe; x++, p += 4) {
        const dx = x + 0.5 - ox, al = dx * ca + dy * sa;
        if (al <= 0.5) continue;
        const ui = Math.abs(dy * ca - dx * sa) / al * iT;
        if (ui >= 70) continue;
        const ri = (dx * dx + dy * dy) * iL2;
        if (ri >= 121) continue;
        const I = U[ui | 0] * Q[ri | 0];
        let v = (I * k8) | 0; if (v > 255) v = 255;
        if (v > 0) { const q = v << 2; B[p] = LV[q]; B[p + 1] = LV[q + 1]; B[p + 2] = LV[q + 2]; B[p + 3] = LV[q + 3]; }
        if (H) { const w = I * kH; H[p + 3] = w > 255 ? 255 : w; }
      }
    }
    this._bc[1].putImageData(this._bi, 0, 0, x0, y0, bf.w, bf.h);
    if (H) this._hc[1].putImageData(this._hi, 0, 0, x0, y0, bf.w, bf.h);
    return bf;
  },
  beamOn() { const S = this.S; return S.lit && !(S.bat < 15 && S.frame % 7 < 2); },
  drawBeam(g) {
    const S = this.S;
    if (!this.beamOn()) return;
    const bf = this.beamField();
    if (bf.w && bf.h) { g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(this._bc[0], bf.x, bf.y, bf.w, bf.h, bf.x, bf.y, bf.w, bf.h); g.restore(); }
    // dust motes drifting in the light, brightest down the middle
    const o = this.lamp(), len = this.beamLen(), h = this.beamHalf(), ox = o.x - S.cam.x, oy = o.y - S.cam.y;
    for (let i = 0; i < 7; i++) { const d = ((i * 37 + S.frame * (0.6 + i * 0.1)) % len), q = ((i * 53) % 17) / 8.5 - 1, t = o.a + h * q * 0.8; if (d > len * 0.9 || ((S.frame + i * 5) % 40 < 3)) continue; R(g, ox + Math.cos(t) * d, oy + Math.sin(t) * d, 1, 1, Math.abs(q) < 0.5 ? '7' : 'D'); }
  },
  drawDark(g) {
    // darkness with holes: the cart's headlamp, the flashlight's cone, the warning lamps and a faint glow round ghosts
    const S = this.S, cx = S.cam.x, cy = S.cam.y, L = this.L;
    if (!this._dk) this._dk = canvas(SW, PH);
    const [c, d] = this._dk;
    // (the attic: a lightning flash outside thins the dark for a moment, all over)
    const afl = L.attic ? this.atticFlash() : 0;
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, SW, PH); d.globalAlpha = DARK.lv[afl]; fill(d, '0'); d.fillRect(0, 0, SW, PH); d.globalAlpha = 1;
    d.globalCompositeOperation = 'destination-out';
    // the holes are soft (a lamp's pool of light fades out at its rim), wedges fade along their length
    d.imageSmoothingEnabled = true;
    const hole = (x, y, r, a) => { d.globalAlpha = a; const R2 = r * 1.35; d.drawImage(glowSpr('7'), x - R2, y - R2, R2 * 2, R2 * 2); };
    const wedge = (x0, y0, pts, a) => { const [xe, ye] = pts[pts.length >> 1], gr = d.createLinearGradient(x0, y0, xe, ye); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.globalAlpha = a; d.beginPath(); d.moveTo(x0, y0); for (const q of pts) d.lineTo(q[0], q[1]); d.closePath(); d.fill(); };
    const C = S.C;
    // the attic's round windows, and the moonlight falling from them in a slanting shaft
    if (L.attic) { const fo = -Math.floor((cx * 0.15) % 640), fy = -14 - Math.round(cy * 0.15); for (const base of [fo, fo + 640]) for (const wx of [120, 440]) { const x = base + wx, y = 80 + fy; if (x < -90 || x > SW + 60) continue; hole(x, y, 22, DARK.win); for (const [k, a] of DARK.shaft) { const gr = d.createLinearGradient(0, y + 12, 0, y + 126); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); d.fillStyle = gr; d.globalAlpha = a; d.beginPath(); d.moveTo(x - 14 - k, y + 12); d.lineTo(x + 14 + k, y + 12); d.lineTo(x + 14 - 110 * 0.35 + 44 + k * 2, y + 126); d.lineTo(x - 14 - 110 * 0.35 - k * 2, y + 126); d.closePath(); d.fill(); } } }
    hole(C.x - cx, C.y - cy - 14, DARK.near[0], DARK.near[1]);   // a faint spill round the cart: the rail close by stays readable, the far dark is deeper
    hole(C.x - cx, C.y - cy - 14, 20, 0.85);
    { const hx = C.x - cx + 16, hy = C.y - cy - 6; for (const [l, w, a] of [[104, 0.26, 0.25], [96, 0.2, 0.3], [70, 0.14, 0.45]]) wedge(hx, hy, [[hx + l, hy - l * w], [hx + l, hy + l * w * 0.3], [hx + l, hy + l * w * 1.6]], a); }
    if (this.beamOn()) { const bf = this.beamField(); d.globalAlpha = 1; if (bf.w && bf.h) d.drawImage(this._hc[0], bf.x, bf.y, bf.w, bf.h, bf.x, bf.y, bf.w, bf.h); }
    for (const gp of L.gaps) { const x = gp.x - 6 - cx; if (x < -40 || x > SW + 40) continue; const rb = Ph.railBelow(L, gp.x - 6, -999); if (rb && S.frame % 32 < 16) hole(x + 1, rb.y - cy - 24, 16, 0.7); }
    L.cps.forEach(x0 => { const x = x0 - cx; if (x < -40 || x > SW + 40) return; const rb = Ph.railBelow(L, x0, -999); if (rb) { hole(x + 1, rb.y - cy - 34, 24, 0.75); hole(x + 1, rb.y - cy - 34, 14, 0.9); } });
    // a ghost's glow hole fades with its distance from the cart's light (こあ 2026-12-19「遠くの敵は見えないくらい暗く、そこそこ
    // 近くなるにつれて今くらい見えるように」): whole within DARK.far[0] px, none from DARK.far[1] (lit or caught: whole); the
    // peeker's eye glint stays at any distance, so it can still be found
    for (const gh of S.gh) {
      const dd = Math.hypot(gh.x - C.x, gh.y - C.y + 14), u = Math.min(1, Math.max(0, (DARK.far[1] - dd) / (DARK.far[1] - DARK.far[0]))), k = gh.lit || gh.st === 'caught' ? 1 : u * u * (3 - 2 * u);
      if (gh.k !== 'peek') { if (k > 0) hole(gh.x - cx, gh.y - cy, 9, 0.45 * k); } else if (gh.t % 24 < 4) { if (k > 0) hole(gh.x - cx, gh.y - cy, 9, 0.7 * k); } else if ((gh.t >> 2) & 1) hole(gh.x - cx, gh.y - cy - 1, 4, 0.8);
    }
    for (const b of S.shots) hole(b.x - cx, b.y - cy, 6, 0.6);
    L.items.forEach((it, i) => { if (!S.got[i] && it.k === 'bat') hole(it.x - cx, it.y - cy, 8, 0.6); });
    d.globalAlpha = 1; d.globalCompositeOperation = 'source-over'; d.imageSmoothingEnabled = false;
    g.drawImage(c, 0, 0);
  },
  drawGhost(g, gh) {
    const S = this.S, x = gh.x - S.cam.x, y = gh.y - S.cam.y, D0 = GH[gh.k];
    if (x < -24 || x > SW + 24) return;
    const shake = gh.lit ? ((S.frame & 2) ? 1 : -1) : 0, f = (gh.t >> 3) & 1;
    // a faint spectral aura round every ghost (its own colour, breathing), warm and bright while it is in the light
    const AU = { sheet: '6', pop: 's', imp: 't', peek: 'x', bal: 'w', splash: 'x', comet: 'l', frame: 'w', spider: 'w' }, aw = Math.sin(gh.t / 11 + gh.x * 0.01);
    if (gh.st === 'caught') { const k = 1 - gh.ct / 15; glow(g, x, y, 10 + 14 * (1 - k), 'x', 0.6 * k); glow(g, x, y, 6 * k + 2, '7', 0.8 * k); g.globalAlpha = Math.max(0.2, k); D.spr(D0.spr + '_lit', x - 8 * k, y - 8 * k, { s: Math.max(0.3, k) }); g.globalAlpha = 1; return; }
    if (gh.k === 'peek') {
      // seen only in the light, and for a moment every 0.4 s as a shimmer (its eyes glint in between, so it can be found)
      const shimmer = (gh.t % 24) < 4;
      if (!gh.lit && !shimmer) { if ((gh.t >> 2) & 1) { R(g, x - 3, y - 2, 1, 2, 'x'); R(g, x + 2, y - 2, 1, 2, 'x'); } return; }
      if (!gh.lit) { glow(g, x, y, 14, 'x', 0.3); g.globalAlpha = 0.45; D.spr('peek0', x - 8, y - 8); g.globalAlpha = 1; return; }
    }
    if (gh.k === 'splash' && gh.st === 'wait') {
      // under the water: rings spreading on the surface over it, bubbles, two eyes glinting up through the water
      const wy = y - 34, k = gh.t;
      for (let r = 0; r < 3; r++) { const rr = ((k + r * 15) % 45) / 45 * 14 + 2; fill(g, r === 0 ? 'x' : 'y'); for (let a = 0; a < 20; a++) { const t = a / 20 * Math.PI * 2; if (a % 2) g.fillRect(Math.round(x + Math.cos(t) * rr), Math.round(wy + Math.sin(t) * rr * 0.3), 1, 1); } }
      if ((k >> 2) & 1) { R(g, x - 3, wy + 3, 1, 1, 'B'); R(g, x + 2, wy + 3, 1, 1, 'B'); } if (k % 9 < 3) R(g, x + ((k * 7) % 9) - 4, wy - (k % 9), 1, 1, 'x');
      if (k > 10 && (k >> 2) & 1) D.text('!', x - 3, wy - 16, 'x');
      return;
    }
    if (gh.k === 'frame') {
      // its portrait: a gilt frame on the wall (dark canvas once it has left it)
      const px = Math.round(gh.fx - S.cam.x), py = Math.round(gh.fy - S.cam.y);
      g.drawImage(this.baked('sitterFrame', 26, 30, 13, 15, (h, cx, cy) => { R(h, cx - 13, cy - 15, 26, 30, '1'); R(h, cx - 12, cy - 14, 24, 28, 'n'); R(h, cx - 12, cy - 14, 24, 1, 'l'); R(h, cx - 12, cy - 14, 1, 28, 'm'); R(h, cx + 11, cy - 14, 1, 28, 'F'); R(h, cx - 12, cy + 13, 24, 1, 'F'); for (let i = 0; i < 6; i++) { R(h, cx - 10 + i * 4, cy - 14, 2, 1, 'm'); R(h, cx - 10 + i * 4, cy + 13, 2, 1, 'n'); } R(h, cx - 9, cy - 11, 18, 22, '1'); R(h, cx - 8, cy - 10, 16, 20, 'r'); dither(h, cx - 8, cy - 10, 16, 20, 'f', 0); R(h, cx - 2, cy - 17, 4, 3, 'm'); }), px - 13, py - 15);
      if (gh.st === 'frame' && !gh.lit) { if ((gh.t >> 3) & 1 || gh.t > 34) { R(g, px - 4, py - 3, 2, 2, 'p'); R(g, px + 2, py - 3, 2, 2, 'p'); } if (gh.t > 34 && (gh.t >> 2) & 1) D.text('!', px - 3, py - 26, 'p'); return; }
    }
    if (gh.k === 'spider') { const ty = Math.round(gh.ty - S.cam.y); fill(g, '8'); for (let yy = Math.max(-4, ty); yy < y - 5; yy += 2) g.fillRect(Math.round(x), yy, 1, 1); }
    if (gh.k === 'comet') { for (let i = 1; i < 9; i++) { const tx = Math.round(x - gh.vx * i * 2.2), ty = Math.round(y - gh.vy * i * 2.2); R(g, tx - (i < 4 ? 1 : 0), ty, i < 4 ? 3 : 2, i < 6 ? 2 : 1, i < 3 ? 'l' : i < 6 ? 'm' : 'n'); } }
    if (gh.k === 'bal' && gh.st !== 'caught') { const bx = x, by = y - 16; line(g, x, y - 6, bx + Math.sin(gh.t / 15) * 2, by + 6, '8'); disc(g, bx, by, 6, gh.lit ? 'p' : 'u'); disc(g, bx - 2, by - 2, 2, gh.lit ? 's' : 'w'); R(g, bx - 1, by + 6, 2, 2, gh.lit ? 'p' : 'u'); }
    const w = gh.k === 'pop' ? 4 : gh.k === 'comet' ? 5 : gh.k === 'imp' || gh.k === 'bal' || gh.k === 'splash' || gh.k === 'spider' ? 6 : 8;
    if (gh.lit) { glow(g, x, y, w + 14, 'l', 0.5); glow(g, x, y, w + 4, '7', 0.35); }
    else if (AU[gh.k]) glow(g, x, y - (gh.k === 'imp' ? 6 : 0), w + 9 + aw * 1.5, AU[gh.k], 0.26 + 0.08 * aw);
    D.spr(D0.spr + (gh.lit ? '_lit' : f && BB.SPR[D0.spr + '1'] ? '1' : '0'),   /* bal has one frame */ x - w + shake, y - w - (gh.k === 'imp' ? 6 : 0) + (gh.k === 'imp' ? 0 : 0), { flip: false });
    // the capture ring fills round a ghost in the light
    if (gh.cap > 0) { const k = gh.cap / (D0.cap * this.capMul()), rr = w + 4, y = gh.k === 'imp' ? gh.y - S.cam.y - 6 : gh.y - S.cam.y; fill(g, 'x'); for (let i = 0; i < 24 * k; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr), 1, 1); } }
  },
  // the manor's furniture, drawn once: a high-backed dining chair, and a tall wardrobe with carved doors; hot = being lit
  furnCanvas(kind, hot) {
    const key = kind + (hot ? 'h' : ''), FC = this._furnC || (this._furnC = {}); if (FC[key]) return FC[key];
    const robe = kind === 'robe', [c, g] = canvas(robe ? 18 : 14, robe ? 26 : 22), o = hot ? 'n' : '0', w = hot ? 'm' : 'd', d = hot ? 'n' : 'e', l = hot ? 'l' : 'c';
    if (robe) { R(g, 0, 2, 18, 24, o); R(g, 1, 3, 16, 22, w); R(g, 0, 0, 18, 3, o); R(g, 1, 1, 16, 1, l); R(g, 8, 4, 2, 20, o); for (const x of [2, 10]) { R(g, x + 1, 6, 4, 7, d); R(g, x + 1, 15, 4, 7, d); R(g, x + 1, 6, 4, 1, l); R(g, x + 1, 15, 4, 1, l); } R(g, 6, 13, 1, 2, 'm'); R(g, 11, 13, 1, 2, 'm'); R(g, 1, 24, 2, 2, o); R(g, 15, 24, 2, 2, o); }
    else { R(g, 1, 0, 3, 22, o); R(g, 2, 1, 1, 20, l); R(g, 1, 0, 9, 3, o); R(g, 2, 1, 7, 1, w); R(g, 3, 4, 2, 6, w); R(g, 6, 4, 2, 6, w); R(g, 1, 11, 13, 3, o); R(g, 2, 11, 11, 1, l); R(g, 2, 12, 11, 1, 'q'); R(g, 11, 14, 2, 8, o); R(g, 2, 14, 2, 8, o); R(g, 3, 17, 9, 1, o); }
    return FC[key] = c;
  },
  drawShot(g, b) {
    const S = this.S, x = b.x - S.cam.x, y = b.y - S.cam.y; if (b.t < 0 && b.k !== 'ball') return;
    if (b.k === 'cell') { const k = (S.frame >> 3) & 1; line(g, x, y - 14, x - 6, y - 6, '8'); line(g, x, y - 14, x + 6, y - 6, '8'); disc(g, x, y - 16, 6, k ? '7' : 'D'); D.spr('battery', x - 4, y - 6); return; }
    if (b.k === 'hand') {
      // cracks in the ground and a green glow, then a bony hand clawing up (lit: it glows hot and shrinks back)
      const t = b.t, xr = Math.round(x), yr = Math.round(y), hot = b.cap > 0 && (S.frame & 2);
      if (t < 126) { const k = Math.min(1, t / 30); fill(g, '1'); for (let i = -6; i <= 6; i++) if (Math.abs(i) < 6 * k) g.fillRect(xr + i, yr - 1 + (i & 1), 1, 1); R(g, xr - 2, yr - 3, 1, 2, '1'); R(g, xr + 3, yr - 2, 1, 1, '1'); }
      if (t < 52) { glow(g, xr, yr - 3, 12 + Math.sin(t / 3) * 2, 'C', 0.35 + 0.25 * Math.sin(t / 4) ** 2); if (t > 26 && (t >> 2) & 1) D.text('!', xr - 3, yr - 22, 'C'); return; }
      const hh = Math.min(16, (t - 50) * 3, Math.max(0, (126 - t) * 2)), c0 = hot ? 'l' : 'B', c1 = hot ? 'm' : 'C';
      if (hh <= 0) return;
      g.save(); g.beginPath(); g.rect(xr - 10, yr - 30, 20, 30); g.clip();
      const by = yr - hh, wv = Math.round(Math.sin(S.frame / 5 + b.ph) * 1);
      R(g, xr - 3, by + 7, 7, hh, '1'); R(g, xr - 2, by + 7, 5, hh, c1); R(g, xr - 2, by + 7, 1, hh, c0);
      R(g, xr - 5, by + 1, 11, 8, '1'); R(g, xr - 4, by + 2, 9, 6, c0); R(g, xr - 4, by + 6, 9, 2, c1);
      for (let i = 0; i < 4; i++) { const fx = xr - 4 + i * 3 + (i === 0 ? wv : 0); R(g, fx - 0, by - 4 + (i === 0 || i === 3 ? 2 : 0), 2, 6, '1'); R(g, fx, by - 3 + (i === 0 || i === 3 ? 2 : 0), 1, 4, c0); }
      R(g, xr + 5, by + 3, 3, 2, '1'); R(g, xr + 5, by + 3, 2, 1, c0);
      g.restore(); return;
    }
    if (b.k === 'shell') {
      // the rocket's trail up from the sea, a warning ring of dots on the rail under where it will burst
      const tx = Math.round(x), ry = Math.round(b.ry - S.cam.y), on = (S.frame >> 2) & 1;
      if (b.t < 140) { fill(g, on ? 'p' : 'n'); for (let i = -44; i <= 44; i += 4) g.fillRect(tx + i, ry - 2, 2, 1); R(g, tx - 45, ry - 5, 1, 4, on ? 'p' : 'n'); R(g, tx + 45, ry - 5, 1, 4, on ? 'p' : 'n'); }
      if (b.t <= 40) { for (let i = 0; i < 10; i++) R(g, tx + (i & 1), Math.round(y) + i * 3, 1, 2, i < 3 ? 'l' : i < 6 ? 'n' : 'o'); disc(g, tx, Math.round(y), 2, '7'); }
      else if (b.t < 52) { const r = (b.t - 40) * 2; fill(g, b.c); for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; g.fillRect(Math.round(tx + Math.cos(t) * r), Math.round(b.by - S.cam.y + Math.sin(t) * r), 2, 2); } }
      return;
    }
    if (b.k === 'ember') { const xr = Math.round(x), yr = Math.round(y), k = (S.frame + (b.vx * 100 | 0)) & 3; R(g, xr - 1, yr - 1, 3, 3, b.cap ? '7' : b.c); R(g, xr, yr, 1, 1, '7'); if (k < 2) { R(g, xr, yr - 3, 1, 2, b.c); } R(g, xr - Math.round(b.vx * 4), yr - 4, 1, 1, 'l'); return; }
    if (b.k === 'furn') {
      // where it will land: a blinking cross of warning on the rail and a "!" over it, until it is down
      if (!b.land) { const tx = Math.round(b.tx - S.cam.x), ty = Math.round(b.ty - S.cam.y), on = (S.frame >> 2) & 1, W2 = b.kind === 'robe' ? 10 : 8;
        fill(g, on ? 'p' : 'q'); for (let i = -W2; i <= W2; i += 2) g.fillRect(tx + i, ty - 2, 1, 1); R(g, tx - W2 - 1, ty - 4, 1, 4, on ? 'p' : 'q'); R(g, tx + W2 + 1, ty - 4, 1, 4, on ? 'p' : 'q');
        R(g, tx - 1, ty - 26, 3, 10, on ? 'p' : 'l'); R(g, tx - 1, ty - 13, 3, 3, on ? 'p' : 'l'); }
      const im = this.furnCanvas(b.kind, b.cap > 0 && (S.frame & 2));
      g.save(); g.translate(Math.round(x), Math.round(y) - (b.land ? 0 : im.height / 2) + (b.bump ? -Math.round(Math.sin(b.bump / 6 * Math.PI) * 3) : 0)); if (!b.land) g.rotate(b.rot);
      g.drawImage(im, -Math.round(im.width / 2), b.land ? -im.height : -Math.round(im.height / 2)); g.restore();
      if (b.cap > 0) { const need = b.kind === 'robe' ? (this.easy() ? 10 : 18) : (this.easy() ? 5 : 10), w = 14; R(g, x - w / 2, y - im.height - 6, w, 2, '1'); R(g, x - w / 2, y - im.height - 6, Math.round(w * b.cap / need), 2, 'l'); }
      return;
    }
    if (b.k === 'cog') { const GC = this._cogC || (this._cogC = []), i = ((Math.floor(-b.rot * 8 / (Math.PI * 2 / 4)) % 8) + 8) % 8, im = GC[i] || (GC[i] = gearCanvas(8, 8, 4, i / 8 * Math.PI * 2 / 4, ['1', 'm', 'l', 'n'])); g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - 9 - im.height / 2)); if (b.cap) { R(g, x - 5, y - 20, 10, 2, '1'); R(g, x - 5, y - 20, Math.round(10 * b.cap / (this.easy() ? 3 : 6)), 2, 'l'); } return; }
    if (b.k === 'ball') {
      // where it will come down: a blinking target on the track
      if (b.lx != null) { const tx = Math.round(b.lx - S.cam.x), ty = Math.round(b.ly - S.cam.y) - 2, on = (S.frame >> 2) & 1;
        const c1 = on ? 'l' : 'q', c2 = on ? 'q' : 'l', by = ty - 10 - ((S.frame >> 3) & 1) * 2;
        for (let k = -8; k <= 8; k += 2) R(g, tx + k, ty - (Math.abs(k) > 5 ? 0 : 1), 2, 1, (k >> 1) & 1 ? c1 : c2);
        R(g, tx - 5, ty + 1, 11, 1, '1');
        R(g, tx - 4, by, 9, 2, '1'); R(g, tx - 3, by, 7, 1, c1); R(g, tx - 2, by + 2, 5, 2, '1'); R(g, tx - 1, by + 2, 3, 1, c1); R(g, tx, by + 4, 1, 1, c1); }
      if (b.t >= 0) { disc(g, x, y, 4, '1'); disc(g, x, y, 3, b.c); R(g, x - 1, y - 2, 2, 1, '7'); } }
    else { const k = (S.frame >> 2) & 1; disc(g, x, y, 5, '1'); disc(g, x, y, 4, k ? 'B' : 'C'); disc(g, x - 1, y - 1, 2, '7'); }
  },
  drawBoss(g) {
    const S = this.S, B = S.boss;
    if (B.waitLap) return;
    if (B.dead && B.t2 > 90) return;
    const fl = B.hit && (S.frame & 2);
    if (B.k === 'storm') {
      if (B.dead) g.globalAlpha = Math.max(0, 1 - B.t2 / 90);
      this.drawThunder(g, Math.round(B.sx), Math.round(B.sy), B, fl);
      g.globalAlpha = 1;
      if (!B.dead && !B.hit && B.st === 'charge' && B.open > 6 && (S.frame >> 3) & 1 && S.mode === 'play') {
        const h = this.stormHeart(B), tx = Math.round(h.x - S.cam.x) - 16, ty = Math.round(h.y - S.cam.y);
        fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
        fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
        R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm');
        if (B.cyc < 2) D.text('LIGHT IT!', tx - 12, ty + 12, 'm', { a: 'c' });
      }
      if (!B.dead) this.bossBar('THUNDERHEAD', B.hp / B.max);
    } else if (B.k === 'clock') {
      if (B.dead) g.globalAlpha = Math.max(0, 1 - B.t2 / 90);
      this.drawCuckoo(g, Math.round(B.sx), Math.round(B.sy), B, fl);
      g.globalAlpha = 1;
      if (!B.dead && !B.hit && B.st === 'swing' && (S.frame >> 3) & 1 && S.mode === 'play') {
        const b = this.clockBob(B), tx = Math.round(b.x - S.cam.x) - 13, ty = Math.round(b.y - S.cam.y);
        fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
        fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
        R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm');
        if (B.cyc < 2) D.text('LIGHT IT!', tx - 12, ty + 12, 'm', { a: 'c' });
      }
      if (!B.dead) this.bossBar('KING CUCKOO', B.hp / B.max);
    } else if (B.k === 'ring') {
      const x = Math.round(B.sx), y = Math.round(B.sy), open = B.st === 'open', o = this.ringOpen(B);
      if (B.dead) { g.globalAlpha = Math.max(0, 1 - B.t2 / 90); }
      this.drawMidnight(g, x, y, B, open, o, fl);
      g.globalAlpha = 1;
      if (!B.dead) this.bossBar('MR. MIDNIGHT', B.hp / B.max);
    } else {
      const x = Math.round(B.sx), y = this.manorY(), h = 96, fx = B.dead ? Math.min(1, B.t2 / 80) : 0;
      if (B.dead) { g.globalAlpha = 1 - fx; }
      const run = B.st === 'win' || B.st === 'enter', wob = run ? Math.sin(S.frame / 4) * 1.5 : 0;
      // the house: purple boards, a crooked roof, three windows, the door-mouth
      R(g, x + 4, y + 26 + fx * 30, 88, h - 34, '1'); R(g, x + 6, y + 28 + fx * 30, 84, h - 38, fl ? 'w' : 'v');
      for (let k = 0; k < 10; k++) R(g, x + 6, y + 32 + k * 7 + fx * 30, 84, 1, 'H');
      fill(g, '1'); g.beginPath(); g.moveTo(x - 4, y + 30); g.lineTo(x + 48, y - 8 + wob); g.lineTo(x + 100, y + 30); g.fill();
      fill(g, '2'); g.beginPath(); g.moveTo(x + 2, y + 28); g.lineTo(x + 48, y - 4 + wob); g.lineTo(x + 94, y + 28); g.fill();
      // shingles in rows on the roof, a lit ridge, the siding lit down its left side and shadowed down its right
      fill(g, '1'); for (let r = 0; r < 4; r++) { const yy = y + 2 + r * 7 + wob * (1 - r / 4), half = 12 + r * 11; for (let xx = -half; xx < half; xx += 5) g.fillRect(x + 48 + xx + (r & 1) * 2, Math.round(yy), 3, 1); }
      line(g, x + 2, y + 28, x + 48, y - 4 + wob, '3'); line(g, x + 48, y - 4 + wob, x + 94, y + 28, '1');
      R(g, x + 6, y + 28 + fx * 30, 2, h - 38, fl ? '7' : 'w'); R(g, x + 86, y + 28 + fx * 30, 4, h - 38, 'H');
      if (!fl) g.drawImage(this.baked('manorFace', 96, 64, 0, 0, mh => this.manorFace(mh)), x + 2, y + 26 + fx * 30);
      // the roof's trim: a scalloped bargeboard down both edges, missing shingles, a rooster vane on the ridge
      fill(g, '4'); for (let k = 2; k < 44; k += 3) { const u = k / 46; g.fillRect(Math.round(x + 2 + 46 * u), Math.round(y + 28 - 32 * u + wob * u) + 2 + (k % 6 === 2 ? 1 : 0), 1, 1); g.fillRect(Math.round(x + 94 - 46 * u), Math.round(y + 28 - 32 * u + wob * u) + 2 + (k % 6 === 2 ? 1 : 0), 1, 1); }
      for (const [hx, hy] of [[30, 16], [58, 8], [72, 20], [40, 22]]) { R(g, x + hx, y + hy + Math.round(wob * 0.5), 4, 2, '0'); R(g, x + hx, y + hy + Math.round(wob * 0.5), 4, 1, '1'); }
      { const vx = x + 48, vy = y - 8 + Math.round(wob); R(g, vx, vy - 10, 1, 10, '1'); R(g, vx - 4, vy - 6, 9, 1, '1'); const sw = Math.round(Math.sin(S.frame / 23) * 2); R(g, vx - 3 + sw, vy - 14, 6, 3, '1'); R(g, vx + 2 + sw, vy - 16, 2, 2, '1'); R(g, vx - 4 + sw, vy - 16, 2, 3, '1'); R(g, vx + 3 + sw, vy - 15, 1, 1, 'p'); }
      R(g, x + 66, y - 2, 8, 20, '1'); R(g, x + 67, y - 1, 6, 18, 'e'); R(g, x + 65, y - 4, 10, 3, '1'); R(g, x + 66, y - 3, 8, 1, 'F');
      // smoke from the chimney, thicker while it runs
      if (!B.dead) for (let k = 0; k < 4; k++) { const t = (S.frame + k * 12) % 48, r = 2 + (t >> 4) + (run ? 1 : 0); g.globalAlpha = 0.6 - t / 96; disc(g, x + 70 - t * (run ? 0.9 : 0.3), y - 6 - t * 0.5, r, '9'); } g.globalAlpha = B.dead ? 1 - fx : 1;
      const open0 = i => B.wo === i && B.st === 'win';
      for (let i = 0; i < 3; i++) {
        const w = this.manorWin(i), wx = x + w.x, wy = y + w.y;
        R(g, wx - 9, wy - 9, 18, 18, '1'); if (i < 2) for (const sd of [-15, 10]) { R(g, wx + sd, wy - 9, 5, 18, '1'); R(g, wx + sd + 1, wy - 8, 3, 16, open0(i) ? 'u' : 'H'); for (let k = 0; k < 4; k++) R(g, wx + sd + 1, wy - 6 + k * 4, 3, 1, '1'); }
        if (!B.win[i]) { R(g, wx - 8, wy - 8, 16, 16, '0'); line(g, wx - 8, wy - 8, wx + 2, wy + 4, '6'); line(g, wx + 7, wy - 8, wx - 1, wy + 7, '6'); continue; }
        const open = B.wo === i && B.st === 'win';
        R(g, wx - 8, wy - 8, 16, 16, open ? 'l' : 'I');
        if (open) { D.spr('sheet_lit', wx - 8, wy - 8, { tint: B.hit ? 'l' : null }); const k = B.wcap[i] / 75; R(g, wx - 8, wy + 10, 16, 2, '1'); R(g, wx - 8, wy + 10, 16 * k, 2, 'x'); }
        else { R(g, wx - 8, wy - 1, 16, 2, '1'); R(g, wx - 1, wy - 8, 2, 16, '1'); R(g, wx - 7, wy - 7, 6, 6, (S.frame >> 4) % 3 === i ? 'm' : 'n'); }
      }
      // the door: a mouth with teeth in the chase, an eye in the end
      const dx = x + 38, dy = y + 54;
      R(g, dx - 2, dy - 2, 24, 40, '1'); poly(g, [[dx - 8, dy - 2], [dx + 10, dy - 10], [dx + 28, dy - 2]], '1'); poly(g, [[dx - 5, dy - 3], [dx + 10, dy - 8], [dx + 25, dy - 3]], '2'); R(g, dx - 6, dy - 2, 2, 36, '1'); R(g, dx + 24, dy - 2, 2, 36, '1');
      if (B.st === 'door' && B.t > 40) { R(g, dx, dy, 20, 36, '0'); const r = 9; if (B.dwind > 0 && (S.frame >> 2) & 1) disc(g, dx + 10, dy + 16, r + 2, 'p'); disc(g, dx + 10, dy + 16, r, '7'); disc(g, dx + 10 + Math.sign(S.C.x - (S.cam.x + dx)) * 2, dy + 17, 5, fl ? 'l' : 'q'); disc(g, dx + 10 + Math.sign(S.C.x - (S.cam.x + dx)) * 2, dy + 17, 2, '0'); }
      else {
        // the door is a mouth: it gapes as the house winds up a throw, with the piece of furniture showing in it
        const m = B.fw > 0 ? Math.min(16, (20 - B.fw) * 2 + 4) : B.st === 'enter' ? 10 : 2 + Math.abs(Math.sin(S.frame / 11)) * 3;
        R(g, dx, dy, 20, 36, 'e'); R(g, dx, dy + 14 - m / 2, 20, m + 4, '0');
        if (B.fw > 0 && B.fq) { const im = this.furnCanvas(B.fq.kind); g.drawImage(im, dx + 10 - (im.width >> 1), dy + 16 - (im.height >> 1) + Math.round(B.fw / 3)); }
        for (let k = 0; k < 4; k++) { R(g, dx + 1 + k * 5, dy + 14 - m / 2, 3, 3, '7'); R(g, dx + 1 + k * 5, dy + 15 + m / 2, 3, 3, '7'); }
      }
      // wheels, and while it runs, sparks and dust thrown up behind them
      for (const wx of [x + 18, x + 78]) { const a = S.frame / (run ? 3 : 5); disc(g, wx, y + h - 6, 9, '1'); disc(g, wx, y + h - 6, 7, '9'); for (let k = 0; k < 4; k++) line(g, wx, y + h - 6, wx + Math.cos(a + k * 1.57) * 6, y + h - 6 + Math.sin(a + k * 1.57) * 6, '8');
        if (run && !B.dead) for (let k = 0; k < 3; k++) { const t = (S.frame + k * 5 + wx) % 15; R(g, wx - 10 - t, y + h - 4 - (t >> 2), 1, 1, t < 5 ? 'l' : '9'); } }
      g.globalAlpha = 1;
      // where to shine (こあ 2026-12-15「奥の部屋にどうやって攻撃すればいいのかわからない」): a blinking arrow and LIGHT IT!
      // at the open window or the eye in the door, while it is not being lit
      if (!B.dead && !B.hit && (S.frame >> 3) & 1 && S.mode === 'play') {
        let tx = null, ty = 0;
        if (B.st === 'win' && B.wo >= 0 && B.open > 12) { const w = this.manorWin(B.wo); tx = x + w.x - 12; ty = y + w.y; }
        if (B.st === 'door' && B.t > 40) { tx = dx - 4; ty = dy + 16; }
        if (tx != null) {
          fill(g, '1'); g.beginPath(); g.moveTo(tx + 1, ty); g.lineTo(tx - 9, ty - 7); g.lineTo(tx - 9, ty + 7); g.fill();
          fill(g, 'm'); g.beginPath(); g.moveTo(tx - 1, ty); g.lineTo(tx - 8, ty - 5); g.lineTo(tx - 8, ty + 5); g.fill();
          R(g, tx - 16, ty - 2, 8, 4, '1'); R(g, tx - 15, ty - 1, 7, 2, 'm');
          D.text('LIGHT IT!', tx - 12, ty - 18, 'm', { a: 'c' });
        }
      }
      if (!B.dead) {
        if (B.st === 'door') this.bossBar('THE MANOR', B.core / B.coreMax);
        else this.bossBar('THE MANOR', B.hp / B.max);
      }
    }
  },
  // THUNDERHEAD: a great storm cloud with a scowling face, dark underneath, rain sheeting from it; when it charges its
  // heart glows yellow through a rent and sparks crawl over it. The strikes: a marked spot on the rail counting down, a
  // dotted line of charge down to it, then the bolt.
  drawThunder(g, x, y, B, fl) {
    const S = this.S, f = S.frame, ch = B.st === 'charge', cxo = S.cam.x, cyo = S.cam.y;
    // rain
    fill(g, '3'); for (let i = 0; i < 40; i++) { const rx = x - 60 + ((i * 37 + f * 2) % 120), ry = y + 30 + ((i * 53 + f * 5) % 120); g.fillRect(rx - ((ry - y) >> 3), ry, 1, 4); }
    // the cloud
    const puffs = [[-44, 18, 18], [-24, 8, 22], [2, 2, 26], [28, 8, 22], [48, 18, 17], [-30, 26, 18], [0, 28, 22], [30, 26, 18]];
    for (const [dx, dy, r] of puffs) disc(g, x + dx, y + dy + 3, r + 1, '1');
    for (const [dx, dy, r] of puffs) disc(g, x + dx, y + dy, r, fl ? '5' : ch ? '3' : '2');
    for (const [dx, dy, r] of puffs.slice(0, 5)) disc(g, x + dx - Math.round(r * 0.3), y + dy - Math.round(r * 0.3), Math.round(r * 0.55), fl ? '6' : ch ? '4' : '3');
    // a rim of light along its crowns, and while it charges, lightning flickering inside it
    fill(g, fl ? '7' : ch ? '6' : '4'); for (const [dx, dy, r] of puffs.slice(0, 5)) for (let a2 = 0; a2 < 24; a2++) { const t = Math.PI * (1.08 + a2 / 24 * 0.8); g.fillRect(Math.round(x + dx + Math.cos(t) * (r - 1)), Math.round(y + dy + Math.sin(t) * (r - 1)), 1, 1); }
    if (ch && (f % 23 < 3 || f % 37 < 2)) { const k0 = (f / 23 | 0) % 5, [dx, dy, r] = puffs[k0]; let bx = x + dx - 8, by = y + dy - 6; for (let k = 0; k < 4; k++) { const nx = bx + 5, ny = by + ((k * 7 + f) % 7) - 3; line(g, bx, by, nx, ny, '7'); bx = nx; by = ny; } }
    R(g, x - 60, y + 38, 120, 8, '1'); dither(g, x - 58, y + 34, 116, 4, '1', 0);
    // the face: heavy brows, eyes, a jagged frown
    // (12-15「他のボスでディティールが弱いものも」) puffed cheeks, sunken sockets with eyes that follow the cart, wispy
    // brows, and a snarl full of hailstone teeth that glows inside while it charges
    const ey = y + 12, eye = ch ? 'l' : 'x', look = Math.sign(S.C.x - cxo - x) || 1, blink = !ch && f % 260 < 6;
    for (const sd of [-1, 1]) { disc(g, x + sd * 25, y + 21, 5, fl ? '6' : ch ? '4' : '3'); haze(g, x + sd * 25, y + 20, 12, 6, fl ? '7' : '5', 0.6); }
    for (const sd of [-1, 1]) { const ex = sd < 0 ? x - 22 : x + 12; poly(g, [[ex - 2, ey - 1], [ex + 5, ey - 3], [ex + 12, ey - 1], [ex + 11, ey + 7], [ex - 1, ey + 7]], '1');
      if (blink) { R(g, ex, ey + 3, 10, 1, eye); continue; }
      R(g, ex, ey, 10, 5, eye); R(g, ex, ey, 10, 1, ch ? 'n' : 'y'); R(g, ex + 4 + look * 2, ey + 1, 3, 3, '1'); R(g, ex + 4 + look * 2, ey + 1, 1, 1, '7'); R(g, ex, ey + 4, 10, 1, '1'); }
    for (const sd of [-1, 1]) { poly(g, [[x + sd * 28, ey - 9], [x + sd * 7, ey - 2], [x + sd * 8, ey + 1], [x + sd * 27, ey - 4]], '1'); for (let k = 0; k < 3; k++) line(g, x + sd * (26 + k), ey - 8 + k * 2, x + sd * (31 + k * 2), ey - 12 + k * 3, '1'); }
    const my = y + 21, mo = ch ? 2 : 0;
    poly(g, [[x - 19, my + 5], [x - 11, my], [x, my - 1], [x + 11, my], [x + 19, my + 5], [x + 12, my + 8 + mo], [x, my + 9 + mo], [x - 12, my + 8 + mo]], '1');
    poly(g, [[x - 16, my + 5], [x - 10, my + 2], [x, my + 1], [x + 10, my + 2], [x + 16, my + 5], [x + 11, my + 7 + mo], [x, my + 8 + mo], [x - 11, my + 7 + mo]], ch ? 'q' : '0');
    if (ch) { glow(g, x, my + 5, 14, 'n', 0.55 + 0.15 * Math.sin(f / 3)); haze(g, x, my + 5, 18, 5, 'l', 0.6); }
    for (let i = -3; i <= 3; i++) { const tx = x + i * 4, ty = my + 1 + Math.round(Math.abs(i) * 0.6); poly(g, [[tx - 2, ty], [tx + 2, ty], [tx, ty + 3]], fl ? '7' : '6'); }
    for (let i = -2; i <= 2; i++) { const tx = x + i * 5 + 2, ty = my + 7 + mo - Math.round(Math.abs(i) * 0.6); poly(g, [[tx - 2, ty + 1], [tx + 2, ty + 1], [tx, ty - 2]], fl ? '7' : '5'); }
    // the heart in a rent of the cloud, bared a moment each time it calls a bolt (B.open): it swells out over 5 frames
    // and shrinks back over the last 8; between calls only the snarl glows
    const op = B.dead ? 1 : B.open > 0 ? Math.min(1, B.open / 8, (B.op0 - B.open + 1) / 5) : 0;
    if (op > 0) { const hx = x, hy = y + 30, k = (f >> 2) & 1, r = Math.max(2, Math.round(9 * op)); glow(g, hx, hy, (30 + Math.sin(f / 5) * 3) * op, 'm', 0.5); disc(g, hx, hy, r + 1, '1'); disc(g, hx, hy, r, fl ? '7' : k ? 'l' : 'm'); if (r > 5) disc(g, hx - 2, hy - 2, Math.round(4 * op), '7'); if (op > 0.6) for (let i = 0; i < 4; i++) { const a = f / 7 + i * 1.57; line(g, hx + Math.cos(a) * 11, hy + Math.sin(a) * 11, hx + Math.cos(a + 0.4) * 17, hy + Math.sin(a + 0.4) * 17, 'l'); } }
    // the strikes
    for (const k of B.strikes) {
      const sx = Math.round(k.x - cxo), sy = Math.round(k.y - cyo);
      if (k.bolt > 0) {
        // the bolt: a jagged white-hot core in a yellow glow, a fork or two, and a burst of sparks where it hits
        const pts = [], by = y + 40, hot = k.bolt > 5; let bx = x;
        for (let yy = by; yy < sy; yy += 8) { const nx = Math.round(sx + (x - sx) * (1 - (yy + 8 - by) / Math.max(1, sy - by)) + (yy + 8 < sy ? ((yy * 7 + f * 3) % 11) - 5 : 0)); pts.push([bx, yy, nx, Math.min(sy, yy + 8)]); bx = nx; }
        g.globalAlpha = hot ? 0.45 : 0.25; for (const [a, b, c, d] of pts) line(g, a, b, c, d, 'l', 7); g.globalAlpha = 1;
        for (const [a, b, c, d] of pts) line(g, a, b, c, d, 'l', hot ? 4 : 3);
        for (const [a, b, c, d] of pts) line(g, a, b, c, d, '7', hot ? 2 : 1);
        for (let j = 2; j < pts.length - 1; j += 3) { const [a, b] = pts[j], dir = (j + (k.x | 0)) & 1 ? 1 : -1; let fx = a, fy = b; for (let m = 0; m < 3; m++) { const nx = fx + dir * (5 + m * 2), ny = fy + 6; line(g, fx, fy, nx, ny, hot ? '7' : 'l'); fx = nx; fy = ny; } }
        disc(g, sx, sy - 2, hot ? 9 : 6, 'l'); disc(g, sx, sy - 2, hot ? 5 : 3, '7');
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI - Math.PI, rr = 10 + (10 - k.bolt) * 2; R(g, Math.round(sx + Math.cos(a) * rr), Math.round(sy - 3 + Math.sin(a) * rr * 0.6), 2, 2, i & 1 ? 'l' : '7'); }
        continue; }
      const u = 1 - k.t / k.T, on = (f >> (u > 0.7 ? 1 : 2)) & 1;
      // what the mark means, read at a glance (こあ 2026-12-16「サンダーヘッドの攻撃が意味わからない」): the column the bolt
      // will fill, exactly as wide as the strike (|x| < 13), reddening as it nears; the cart's outline standing in it ("at
      // this pace you will be here"); and the count down to the fall
      { const top = y + 40, hgt = sy - top, a0 = 0.06 + 0.22 * u * u + (u > 0.75 && on ? 0.08 : 0);
        if (hgt > 0) { g.fillStyle = rgba('p', a0); g.fillRect(sx - 13, top, 26, hgt); g.fillStyle = rgba('p', Math.min(0.7, a0 * 2.2)); g.fillRect(sx - 13, top, 1, hgt); g.fillRect(sx + 12, top, 1, hgt); }
        const gx = sx - 14, gy = sy - 26, dash = (x0, y0, w, h) => { for (let i = 0; i < w; i += 3) { R(g, x0 + i, y0, 2, 1, 'p'); R(g, x0 + i, y0 + h - 1, 2, 1, 'p'); } for (let i = 0; i < h; i += 3) { R(g, x0, y0 + i, 1, 2, 'p'); R(g, x0 + w - 1, y0 + i, 1, 2, 'p'); } };
        if (on || u < 0.7) { g.globalAlpha = 0.85; dash(gx + 2, gy + 10, 26, 13); disc(g, gx + 8, gy + 23, 3, '1'); disc(g, gx + 22, gy + 23, 3, '1'); g.globalAlpha = 1; }
        const n = Math.max(1, Math.ceil(k.t / 40)); D.text(String(n), sx, sy - 34, u > 0.7 ? 'p' : 'l', { a: 'c' }); }
      // the air over the spot starts to crackle: a faint column of light that thickens as the bolt nears
      if (u > 0.45) { fill(g, u > 0.75 && on ? 'l' : 'n'); const w = u > 0.75 ? 4 : 2; for (let yy = y + 46; yy < sy - 4; yy += 2) if (((yy >> 1) + (f >> 1)) % (u > 0.75 ? 2 : 4) === 0) g.fillRect(sx - w + ((yy * 5 + f) % (w * 2 + 1)), yy, 1, 1); }
      for (let yy = y + 44; yy < sy - 6; yy += 6) { const t2 = (yy - y) / Math.max(1, sy - y), px = Math.round(x + (sx - x) * t2); if (((yy >> 1) + (f >> 1)) % 3 === 0) R(g, px, yy, 1, 2, u > 0.6 ? 'l' : '5'); }
      const rr = 12 - Math.round(u * 4); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + f / 10; R(g, Math.round(sx + Math.cos(a) * rr), Math.round(sy - 3 + Math.sin(a) * rr * 0.4), 1, 1, on ? 'l' : 'n'); }
      R(g, sx - 1, sy - 22, 3, 12, on ? 'l' : 'n'); R(g, sx - 1, sy - 8, 3, 3, on ? 'l' : 'n');
      if (B.cyc < 2) { D.text('← SLOW   FAST →', sx, sy - 48, 'l', { a: 'c' }); }   // the first two rounds of strikes, every bolt
    }
  },
  // KING CUCKOO: a carved cuckoo clock house (gabled roof with leaves and a bird, a door for the cuckoo, a dial with
  // angry eyes and a toothy grin), pine-cone weights on chains, and the pendulum with its brass bob, the weak point
  // a brass pine-cone weight of a cuckoo clock: rows of scales, lit from the left
  pineCone(g, x, y) {
    R(g, x - 2, y, 5, 2, '1'); R(g, x - 1, y, 3, 1, 'n');
    for (let r = 0; r < 9; r++) { const w = Math.round(5 - Math.abs(r - 3.2) * (r > 3 ? 0.62 : 0.45)), yy = y + 2 + r * 2; R(g, x - w - 1, yy, w * 2 + 3, 3, '1');
      for (let k = -w; k <= w; k += 2) { const kk = k + (r & 1); if (Math.abs(kk) > w) continue; R(g, x + kk, yy, 2, 2, kk < 0 ? 'n' : kk === 0 ? 'F' : 'e'); R(g, x + kk, yy, 1, 1, kk < 0 ? 'l' : 'n'); } }
    R(g, x, y + 20, 1, 2, '1');
  },
  // KING CUCKOO's house, baked (fl: the white flash when lit): a steep shingled roof with carved bargeboards and a crown on
  // the ridge, the gable with the cuckoo's arched door and two shuttered windows, a planked front between twisted corner
  // posts, oak leaves and acorns carved round the dial, a balcony with a railing, and a fringe of carved leaves below
  cuckooHouse(g, X, y, fl) {
    const W = (c) => fl ? (c === '1' ? 'E' : '7') : c;
    // roof: the dark underside first, then rows of scalloped shingles getting wider down the slope
    poly(g, [[X - 47, y + 19], [X, y - 18], [X + 47, y + 19]], W('1'));
    for (let row = 0; row < 9; row++) { const yy = y - 13 + row * 4, hw = Math.round(5 + (yy - (y - 15)) * 1.2);
      for (let xx = -hw; xx < hw; xx += 4) { const sx = X + xx + ((row & 1) ? 2 : 0); if (sx + 4 > X + hw || sx < X - hw) continue; const left = sx < X;
        R(g, sx, yy, 4, 4, W(left ? 'e' : 'f')); R(g, sx, yy + 3, 4, 1, W('1')); R(g, sx + 3, yy, 1, 3, W('1')); if (left) R(g, sx, yy, 2, 1, W('d')); else R(g, sx, yy, 1, 1, W('e')); } }
    // the bargeboards: a carved band along both eaves, leaves cut into it, and a drop at each end
    for (let t = 0; t <= 46; t++) for (const s0 of [-1, 1]) { const bx = X + s0 * t, by = y - 16 + Math.round(t * 0.8);
      R(g, bx, by, 1, 4, W('1')); R(g, bx, by + 1, 1, 2, W(s0 < 0 ? 'c' : 'd')); if (t % 6 === 3) { R(g, bx, by + 4, 1, 2, W('1')); R(g, bx - s0, by + 4, 1, 1, W('i')); } if (t % 6 === 0) R(g, bx, by + 1, 1, 1, W('e')); }
    for (const s0 of [-1, 1]) { const ex = X + s0 * 46, ey = y + 21; R(g, ex - 2, ey, 5, 6, W('1')); R(g, ex - 1, ey + 1, 3, 4, W('d')); R(g, ex - 1, ey + 5, 3, 3, W('1')); R(g, ex, ey + 6, 1, 1, W('n')); }
    // the crown on the ridge: a gold band, five points with jewels, a cross on top
    { const cy = y - 24; R(g, X - 9, cy + 4, 19, 6, W('1')); R(g, X - 8, cy + 5, 17, 4, W('m')); R(g, X - 8, cy + 8, 17, 1, W('n')); R(g, X - 8, cy + 5, 17, 1, W('l'));
      for (const [dx, h] of [[-8, 6], [-4, 4], [0, 8], [4, 4], [8, 6]]) { R(g, X + dx - 1, cy + 4 - h, 3, h, W('1')); R(g, X + dx, cy + 5 - h, 1, h - 1, W('m')); disc(g, X + dx, cy + 3 - h, 1, W('l')); }
      R(g, X - 5, cy + 6, 2, 2, W('q')); R(g, X - 1, cy + 6, 3, 2, W('y')); R(g, X + 4, cy + 6, 2, 2, W('C')); R(g, X - 1, cy - 9, 3, 1, W('m')); }
    // the gable wall (planks) behind the cuckoo's door, with a shuttered window each side
    poly(g, [[X - 30, y + 16], [X, y - 6], [X + 30, y + 16]], W('1'));
    poly(g, [[X - 28, y + 15], [X, y - 4], [X + 28, y + 15]], W('d'));
    for (let xx = -26; xx <= 26; xx += 4) R(g, X + xx, y - 2 + Math.round(Math.abs(xx) * 0.73), 1, 18, W('e'));
    poly(g, [[X + 1, y - 3], [X + 28, y + 15], [X + 1, y + 15]], W('e')); for (let xx = 2; xx <= 26; xx += 4) R(g, X + xx, y - 1 + Math.round(xx * 0.73), 1, 16, W('f'));
    for (const s0 of [-1, 1]) { const wx = X + s0 * 17, wy = y + 7; R(g, wx - 3, wy, 7, 7, W('1')); R(g, wx - 2, wy + 1, 5, 5, W('n')); R(g, wx, wy + 1, 1, 5, W('1')); R(g, wx - 2, wy + 3, 5, 1, W('1'));
      R(g, wx - 6, wy - 1, 3, 9, W('1')); R(g, wx - 5, wy, 1, 7, W('i')); R(g, wx + 4, wy - 1, 3, 9, W('1')); R(g, wx + 5, wy, 1, 7, W('j')); R(g, wx - 4, wy + 7, 9, 2, W('F')); }
    // the arched frame of the cuckoo's door
    R(g, X - 8, y + 1, 16, 14, W('1')); disc(g, X, y + 1, 8, W('1')); disc(g, X, y + 1, 7, W('F')); R(g, X - 7, y + 1, 14, 13, W('F')); R(g, X - 7, y + 1, 1, 13, W('E'));
    // the front: planks between twisted corner posts, darker to the right
    R(g, X - 31, y + 15, 62, 38, W('1'));
    for (let xx = -30; xx < 30; xx++) { const pl = Math.floor((xx + 30) / 6); R(g, X + xx, y + 16, 1, 36, W(xx > 14 ? 'f' : (pl & 1) ? 'e' : 'd')); if ((xx + 30) % 6 === 0) R(g, X + xx, y + 16, 1, 36, W('f')); }
    for (let i = 0; i < 26; i++) { const gx = X - 29 + Math.floor(hsh(i, 88) * 58), gy = y + 18 + Math.floor(hsh(88, i) * 30); R(g, gx, gy, 1, 3 + (i % 3), W(gx > X + 14 ? 'f' : 'e')); }
    dither(g, X + 15, y + 16, 15, 36, W('f'), 0); dither(g, X - 30, y + 16, 60, 4, W('e'), 1);
    for (const s0 of [-1, 1]) { const px = X + s0 * 30 - (s0 > 0 ? 3 : 0); R(g, px - 1, y + 14, 6, 40, W('1')); for (let yy = 0; yy < 38; yy++) { const ph = (yy >> 1) & 3; R(g, px, y + 15 + yy, 4, 1, W(ph === 0 ? 'l' : ph === 1 ? 'm' : ph === 2 ? 'n' : 'F')); } R(g, px - 2, y + 13, 8, 3, W('1')); R(g, px - 1, y + 13, 6, 1, W('n')); }
    // oak leaves and acorns carved round the dial (dial: X, y + 31, radius 13)
    const leaf = (lx, ly, a, c1, c2) => { const ca = Math.cos(a), sa = Math.sin(a); for (let t = -4; t <= 4; t++) { const w = Math.round(2.2 * Math.cos(t / 4.6 * Math.PI / 2) + (Math.abs(t) === 2 ? 0.8 : 0)); for (let u = -w; u <= w; u++) R(g, Math.round(lx + ca * t - sa * u), Math.round(ly + sa * t + ca * u), 1, 1, W(u === 0 ? c2 : c1)); } };
    for (let k = 0; k < 14; k++) { const a = -Math.PI * 0.95 + k / 13 * Math.PI * 1.9 + Math.PI / 2, r = 17 + (k & 1) * 2, lx = X + Math.cos(a) * r, ly = y + 31 + Math.sin(a) * r; leaf(lx + 0.5, ly + 0.5, a + 1.2, 'f', 'f'); leaf(lx, ly, a + 1.2, (k & 1) ? 'c' : 'b', 'd'); if (k % 4 === 1) R(g, Math.round(lx) - 1, Math.round(ly) - 1, 1, 1, W('b')); }
    for (const [ax, ay] of [[-20, 20], [20, 20], [-15, 46], [15, 46], [0, 49]]) { disc(g, X + ax, y + ay + 1, 2, W('1')); disc(g, X + ax, y + ay + 1, 1, W('n')); R(g, X + ax - 2, y + ay - 1, 5, 2, W('e')); R(g, X + ax - 1, y + ay - 1, 2, 1, W('F')); }
    // the dial's carved bezel (the face itself is drawn live)
    disc(g, X, y + 31, 15, W('1')); disc(g, X, y + 31, 14, W('F')); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; R(g, Math.round(X + Math.cos(a) * 14), Math.round(y + 31 + Math.sin(a) * 14), 1, 1, W(a > Math.PI * 0.6 && a < Math.PI * 1.6 ? 'n' : 'e')); }
    // the balcony: a ledge, a railing with turned balusters, the dancers' turntable (dancers drawn live)
    R(g, X - 34, y + 50, 68, 3, W('1')); R(g, X - 33, y + 50, 66, 1, W('c')); R(g, X - 33, y + 51, 66, 1, W('e'));
    R(g, X - 34, y + 43, 68, 2, W('1')); R(g, X - 33, y + 43, 66, 1, W('d'));
    for (let xx = -32; xx <= 32; xx += 4) if (Math.abs(xx) > 7) { R(g, X + xx, y + 45, 2, 5, W('1')); R(g, X + xx, y + 46, 1, 3, W('c')); }
    // the fringe under the balcony: carved leaves hanging, a scalloped valance
    for (let i = 0; i < 12; i++) { const vx = X - 33 + i * 6; disc(g, vx + 3, y + 53, 3, W('1')); disc(g, vx + 3, y + 53, 2, W(i & 1 ? 'd' : 'e')); if (i % 3 === 1) { leaf(vx + 3.5, y + 59.5, Math.PI / 2, 'f', 'f'); leaf(vx + 3, y + 59, Math.PI / 2, i & 1 ? 'c' : 'b', 'd'); } }
  },
  drawCuckoo(g, x, y, B, fl) {
    const S = this.S, f = S.frame, chime = B.st === 'chime', ang = B.hp < B.max / 2;
    // a ghostly glow round it
    fill(g, 'v'); for (let yy = -6; yy < 66; yy++) for (let xx = -44; xx <= 44; xx++) { const d = (xx * xx) / 1936 + ((yy - 28) * (yy - 28)) / 1296; if (d < 1 && d > 0.62 && ((xx + yy + (f >> 3)) & 1) === 0 && ((xx >> 1) + yy & 1)) g.fillRect(x + xx, y + yy, 1, 1); }
    // the weights on their chains (they bob as it floats)
    for (const [dx, ph] of [[-15, 0], [15, 2]]) { const wy = y + 70 + Math.round(Math.sin(f / 30 + ph) * 3); for (let yy = y + 54; yy < wy - 2; yy += 3) { R(g, x + dx, yy, 1, 2, '8'); R(g, x + dx, yy + 2, 1, 1, '9'); } R(g, x + dx - 1, wy - 3, 3, 3, '9'); g.drawImage(this.baked('pinecone', 12, 22, 6, 0, (h, cx) => this.pineCone(h, cx, 0)), x + dx - 6, wy); }
    // the pendulum
    const p = this.clockPivot(B), b = this.clockBob(B), px = Math.round(p.x - S.cam.x), py = Math.round(p.y - S.cam.y), bx = Math.round(b.x - S.cam.x), by = Math.round(b.y - S.cam.y);
    line(g, px, py, bx, by, '1', 2); line(g, px, py, bx, by, 'F');
    const live = B.st === 'swing' && !B.dead;
    if (live) { glow(g, bx, by, 24 + Math.sin(f / 6) * 2, 'm', 0.5); glow(g, bx, by, 14, 'l', 0.45); }
    disc(g, bx, by, 9, '1'); disc(g, bx, by, 8, fl ? '7' : live ? 'm' : 'F'); disc(g, bx - 2, by - 2, 4, fl ? '7' : live ? 'l' : 'n'); disc(g, bx + 2, by + 3, 3, live ? 'n' : 'f');
    // the ghost in the bob: two eyes and an O mouth (it winces when lit)
    if (B.hit) { R(g, bx - 4, by - 1, 3, 1, '1'); R(g, bx + 2, by - 1, 3, 1, '1'); R(g, bx - 1, by + 3, 3, 1, '1'); }
    else { R(g, bx - 4, by - 2, 2, 3, '1'); R(g, bx + 2, by - 2, 2, 3, '1'); R(g, bx - 1, by + 2, 3, 3, '1'); R(g, bx, by + 3, 1, 1, live ? 'q' : 'e'); }
    // the house (baked: a grand Black Forest cuckoo clock, こあ 2026-12-15「デザインはしっかり書き込んで」)
    const wob = chime ? Math.round(Math.sin(f / 2) * 1) : 0, X = x + wob;
    g.drawImage(this.baked(fl ? 'cuckooF' : 'cuckoo', 120, 104, 60, 34, (h, cx, cy) => this.cuckooHouse(h, cx, cy, fl)), X - 60, y - 34);
    // the crown's jewels twinkle; the roof's carved bird is now the king's crown on the ridge
    if (((f >> 3) % 5) === 0) { R(g, X - 1, y - 30, 3, 1, '7'); R(g, X, y - 31, 1, 3, '7'); }
    // the little ghost dancers on the balcony turn round on the hour
    { const tw = chime ? f / 6 : f / 40; for (const s0 of [-1, 1]) { const dx = Math.round(Math.sin(tw + (s0 > 0 ? Math.PI : 0)) * 6), fx = X + s0 * 17 + dx, fy = y + 50; R(g, fx - 2, fy - 7, 5, 6, '1'); R(g, fx - 1, fy - 7, 3, 5, '7'); R(g, fx - 2, fy - 2, 5, 1, '6'); R(g, fx - 1, fy - 5, 1, 1, '1'); R(g, fx + 1, fy - 5, 1, 1, '1'); R(g, fx - 1, fy - 1, 3, 1, '9'); } }
    // the cuckoo's door, and the cuckoo bursting out of it on the hour
    const out = chime ? Math.max(0, Math.min(14, (B.t - 8) * 2, (24 + 26 * 3 + 40 - B.t) * 2)) : 0;
    R(g, X - 6, y + 1, 12, 12, '1'); R(g, X - 5, y + 2, 10, 10, out ? '0' : 'F');
    if (!out) { R(g, X - 1, y + 2, 1, 10, '1'); R(g, X - 4, y + 6, 1, 2, 'n'); R(g, X + 2, y + 6, 1, 2, 'n'); }
    else { const cx0 = X - out; for (let k = 0; k < out; k += 3) R(g, X - k, y + 9 + ((k / 3) & 1), 2, 1, '9'); const op = (f >> 2) & 1;
      // the cuckoo: a ghost bird, white, red eyes, a beak shrieking open
      R(g, cx0 - 10, y - 1, 16, 13, '1'); R(g, cx0 - 9, y, 14, 11, '7'); R(g, cx0 - 9, y + 8, 14, 3, '6'); R(g, cx0 + 2, y - 4, 3, 4, '1'); R(g, cx0 + 3, y - 3, 1, 3, '7'); R(g, cx0 - 1, y - 3, 3, 4, '1'); R(g, cx0, y - 2, 1, 3, '7');
      R(g, cx0 - 7, y + 2, 3, 3, '1'); R(g, cx0 - 6, y + 3, 1, 1, 'p'); poly(g, [[cx0 - 10, y + 4], [cx0 - 19, y + 3 - op * 3], [cx0 - 10, y + 7]], 'n'); poly(g, [[cx0 - 10, y + 7], [cx0 - 17, y + 10 + op * 3], [cx0 - 10, y + 9]], 'o'); R(g, cx0 + 4, y + 6, 4, 3, '6');
      // the king's little crown
      R(g, cx0 - 9, y - 3, 7, 3, '1'); R(g, cx0 - 8, y - 2, 5, 1, 'm'); for (const k of [0, 2, 4]) { R(g, cx0 - 9 + k, y - 6, 3, 3, '1'); R(g, cx0 - 8 + k, y - 5, 1, 3, k === 2 ? 'l' : 'm'); } R(g, cx0 - 6, y - 2, 1, 1, 'q'); }
    // the dial: brass ring, cream face, the hands spinning, two angry eyes and a grin
    const dx0 = X, dy0 = y + 31;
    disc(g, dx0, dy0, 13, '1'); disc(g, dx0, dy0, 12, 'n'); disc(g, dx0, dy0, 10, fl ? '7' : 'D'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(g, Math.round(dx0 + Math.cos(a) * 8.5), Math.round(dy0 + Math.sin(a) * 8.5), 1, 1, 'F'); }
    const eye = ang || chime ? 'p' : 'q';
    poly(g, [[dx0 - 8, dy0 - 4], [dx0 - 2, dy0 - 1], [dx0 - 3, dy0 + 2], [dx0 - 8, dy0 + 1]], '1'); poly(g, [[dx0 + 8, dy0 - 4], [dx0 + 2, dy0 - 1], [dx0 + 3, dy0 + 2], [dx0 + 8, dy0 + 1]], '1');
    R(g, dx0 - 6, dy0 - 1, 3, 2, eye); R(g, dx0 + 4, dy0 - 1, 3, 2, eye); R(g, dx0 - 6, dy0 - 1, 1, 1, 'l'); R(g, dx0 + 4, dy0 - 1, 1, 1, 'l');
    R(g, dx0 - 5, dy0 + 4, 11, 4, '1'); for (let i = 0; i < 4; i++) { R(g, dx0 - 4 + i * 3, dy0 + 4, 2, 2, '7'); R(g, dx0 - 3 + i * 3, dy0 + 6, 1, 2, '7'); }
    const ma = f / (chime ? 3 : 12), ha = f / 70; line(g, dx0, dy0, dx0 + Math.cos(ma) * 9, dy0 + Math.sin(ma) * 9, '1'); line(g, dx0, dy0, dx0 + Math.cos(ha) * 6, dy0 + Math.sin(ha) * 6, '1', 2); R(g, dx0, dy0, 1, 1, 'n');
  },
  ringOpen(B) { return B.st === 'open' ? B.t : 0; },
  // where the cart will be over the next n frames if the player lets it ride (the real physics on a copy of the cart)
  cartPath(n, inp) { const C = Object.assign({}, this.S.C), out = [{ x: C.x, y: C.y, air: C.rail < 0 }]; for (let i = 0; i < n; i++) { Ph.step(C, inp || {}, this.L); out.push({ x: C.x, y: C.y, air: C.rail < 0 }); } return out; },
  // no broken rail and no jump in the cart's next n frames (inp: how the player is riding, e.g. { r: 1 } running from the manor)
  clearAhead(n, inp) {
    const path = this.cartPath(n, inp), gaps = this.L.marks.filter(m => m.k === 'gap');
    return path.every((q, k) => k < 10 || (!q.air && !gaps.some(m => m.x + m.w > q.x - 28 && m.x < q.x + 28)));
  },
  // no broken rail and no jump in the cart's next 120 frames (the popcorn's flight and a little more)
  popClear() { return this.clearAhead(120); },
  // a flight time near tt (frames) for a ball thrown after `wait` frames, such that the cart is on whole rail from 30
  // frames before it comes down until 12 after, with no broken rail anywhere near. 0 if there is none.
  ringFlight(tt, wait, path) {
    const gaps = this.L.marks.filter(m => m.k === 'gap');
    const clear = (t) => { for (let k = Math.max(0, t - 30); k <= Math.min(path.length - 1, t + 12); k++) { const q = path[k]; if (q.air || gaps.some(m => m.x + m.w > q.x - 28 && m.x < q.x + 28)) return false; } return t < path.length; };
    for (let d = 0; d <= 48; d += 2) for (const t of [tt + d, tt - d]) if (t >= 56 && t <= 118 && clear(t + wait)) return t;
    return 0;
  },
  // MR. MIDNIGHT: the showman of the dark. A ghost in a towering moon-banded top hat, a high red collar, a tattered
  // midnight cape over a purple waistcoat, a cane topped with a crescent moon. Hat down: only his eyes glow under the
  // brim and he grins with a mouthful of fangs. Hat up (the weak point): wide red eyes and a roar.
  drawMidnight(g, x, y, B, open, o, fl) {
    const f = this.S.frame, w = Math.sin(f / 9), w2 = Math.sin(f / 9 + 1.3);
    // a dark aura
    haze(g, x, y + 38, 150 + Math.sin(f / 23) * 6, 140, 'I', 0.9); haze(g, x, y + 30, 90, 100, 'v', 0.18 + 0.06 * Math.sin(f / 17));
    // the cape: wide, its hem torn into points that flutter
    const hem = (s, x0, x1, y0, n, d) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, xx = x0 + (x1 - x0) * t; pts.push([xx, y0 + (i % 2 ? 0 : d) + Math.sin(f / 8 + i * 1.7) * 2 * s]); } return pts; };
    const cape = [[x - 14, y + 28], [x + 14, y + 28], [x + 38, y + 46], [x + 50 + w * 2, y + 88]].concat(hem(1, x + 46, x - 46, y + 84, 8, 10)).concat([[x - 50 - w2 * 2, y + 88], [x - 38, y + 46]]);
    opoly(g, cape, 'I');
    poly(g, [[x - 34, y + 50], [x - 40, y + 60], [x - 44 - w2, y + 84], [x - 38, y + 70]], 'H'); poly(g, [[x + 34, y + 50], [x + 40, y + 60], [x + 44 + w, y + 84], [x + 38, y + 70]], 'H');
    // the red lining, seen where the cape falls open
    poly(g, [[x - 12, y + 34], [x + 12, y + 34], [x + 30, y + 80]].concat(hem(0.7, x + 28, x - 28, y + 80, 6, 8)).concat([[x - 30, y + 80]]), 'r');
    poly(g, [[x - 10, y + 36], [x + 10, y + 36], [x + 24, y + 76], [x - 24, y + 76]], 'q');
    // a ghostly tail curling out under the waistcoat
    opoly(g, [[x - 9, y + 66], [x + 9, y + 66], [x + 5 + w * 3, y + 84], [x - 1 + w * 6, y + 98], [x - 5 + w * 2, y + 84]], '5');
    poly(g, [[x - 6, y + 68], [x + 2, y + 68], [x - 1 + w * 3, y + 86], [x - 4 + w * 2, y + 80]], '6');
    // the waistcoat, shirt front, gold buttons and a red bow tie
    opoly(g, [[x - 12, y + 30], [x + 12, y + 30], [x + 10, y + 64], [x, y + 72], [x - 10, y + 64]], 'v');
    poly(g, [[x + 4, y + 32], [x + 11, y + 32], [x + 9, y + 63], [x + 2, y + 69]], 'H');
    poly(g, [[x - 6, y + 30], [x + 6, y + 30], [x, y + 46]], 'D');
    for (let i = 0; i < 3; i++) { R(g, x - 1, y + 49 + i * 7, 3, 3, '1'); R(g, x - 1, y + 49 + i * 7, 2, 2, 'm'); }
    opoly(g, [[x - 9, y + 32], [x - 1, y + 35], [x - 9, y + 38]], 'q'); opoly(g, [[x + 9, y + 32], [x + 1, y + 35], [x + 9, y + 38]], 'q'); R(g, x - 2, y + 33, 4, 4, '1'); R(g, x - 1, y + 34, 2, 2, 'p');
    // the high collar, standing up behind his head
    opoly(g, [[x - 8, y + 31], [x - 20, y + 30], [x - 36, y - 2], [x - 27, y + 2], [x - 16, y + 16]], 'q'); poly(g, [[x - 11, y + 29], [x - 19, y + 28], [x - 31, y + 4], [x - 17, y + 18]], 'r');
    opoly(g, [[x + 8, y + 31], [x + 20, y + 30], [x + 36, y - 2], [x + 27, y + 2], [x + 16, y + 16]], 'q'); poly(g, [[x + 11, y + 29], [x + 19, y + 28], [x + 31, y + 4], [x + 17, y + 18]], 'r');
    // the cane, its head a crescent moon
    line(g, x + 31, y + 40, x + 36, y + 94, '1', 3); line(g, x + 32, y + 40, x + 37, y + 94, 'E'); R(g, x + 34, y + 90, 4, 4, 'm');
    disc(g, x + 31, y + 33, 7, '1'); crescent(g, x + 31, y + 33, 6, 3, -2, 'm'); crescent(g, x + 30, y + 34, 4, 3, -2, 'l');
    // white gloves out of the cape: the right on the cane, the left juggling
    const glove = (gx, gy) => { disc(g, gx, gy, 5, '1'); disc(g, gx, gy, 4, 'D'); R(g, gx - 2, gy - 3, 2, 2, '7'); R(g, gx - 4, gy + 4, 9, 3, '1'); R(g, gx - 3, gy + 4, 7, 2, 'q'); };
    line(g, x - 13, y + 34, x - 28, y + 46, '1', 4); line(g, x - 13, y + 35, x - 27, y + 46, 'I', 2); glove(x - 30, y + 44);
    line(g, x + 12, y + 34, x + 30, y + 52, '1', 4); line(g, x + 13, y + 35, x + 29, y + 52, 'I', 2); glove(x + 33, y + 50);
    // the head: a pale ghost face with a pointed beard
    poly(g, [[x - 5, y + 28], [x + 5, y + 28], [x, y + 39]], '1'); poly(g, [[x - 3, y + 29], [x + 3, y + 29], [x, y + 36]], '2');
    const fc = fl ? 'l' : '6', fh = fl ? 'l' : '7';
    disc(g, x, y + 17, 16, '1'); disc(g, x, y + 17, 15, fc); disc(g, x - 3, y + 14, 11, fh); if (!fl) { R(g, x + 9, y + 20, 2, 6, '5'); R(g, x + 6, y + 27, 4, 2, '5'); }
    if (!open) {
      // under the brim: a shadow, two glowing eyes, a fanged grin
      R(g, x - 14, y + 10, 28, 4, '5'); R(g, x - 13, y + 10, 26, 2, '4');
      const gl = (f >> 3) & 1 ? 'l' : 'm';
      poly(g, [[x - 12, y + 12], [x - 3, y + 15], [x - 4, y + 18], [x - 11, y + 15]], '0'); poly(g, [[x - 10, y + 13], [x - 5, y + 15], [x - 5, y + 16], [x - 10, y + 14]], gl);
      poly(g, [[x + 12, y + 12], [x + 3, y + 15], [x + 4, y + 18], [x + 11, y + 15]], '0'); poly(g, [[x + 10, y + 13], [x + 5, y + 15], [x + 5, y + 16], [x + 10, y + 14]], gl);
      for (let dx = -11; dx <= 11; dx++) { const k = 1 - (dx / 12) ** 2, t = y + 22 + Math.round(1.5 * k) - (Math.abs(dx) > 9 ? 1 : 0), b = y + 22 + Math.round(6 * k); R(g, x + dx, t, 1, Math.max(1, b - t + 1), '0'); if (b - t >= 2 && (dx + 12) % 3 !== 0) R(g, x + dx, t, 1, (dx + 12) % 3 === 1 ? 2 : 1, '7'); }
    } else {
      // hat raised: angry brows, wide red eyes, a roar
      line(g, x - 13, y + 8, x - 3, y + 12, '1', 2); line(g, x + 3, y + 12, x + 13, y + 8, '1', 2);
      disc(g, x - 7, y + 15, 4, '0'); disc(g, x + 7, y + 15, 4, '0'); disc(g, x - 7, y + 15, 2, fl ? 'l' : 'p'); disc(g, x + 7, y + 15, 2, fl ? 'l' : 'p'); R(g, x - 8, y + 14, 1, 1, '7'); R(g, x + 6, y + 14, 1, 1, '7');
      const m = 5 + Math.round(Math.abs(Math.sin(f / 6)) * 2);
      R(g, x - 7, y + 22, 14, m + 2, '1'); R(g, x - 6, y + 23, 12, m, '0'); R(g, x - 4, y + 22 + m - 1, 8, 2, 'q');
      for (let i = 0; i < 4; i++) { R(g, x - 6 + i * 3, y + 23, 2, 2, '7'); R(g, x - 5 + i * 3, y + 21 + m, 2, 2, '7'); }
    }
    // the long curled moustache
    line(g, x - 1, y + 21, x - 9, y + 22, '1', 2); line(g, x - 9, y + 22, x - 14, y + 19, '1', 2); line(g, x - 14, y + 19, x - 15, y + 15, '1', 2); R(g, x - 13, y + 15, 2, 2, '1');
    line(g, x, y + 21, x + 8, y + 22, '1', 2); line(g, x + 8, y + 22, x + 13, y + 19, '1', 2); line(g, x + 13, y + 19, x + 14, y + 15, '1', 2); R(g, x + 12, y + 15, 2, 2, '1');
    // the towering top hat, low over the eyes or raised high, banded with a crescent moon
    const hy = open ? y - 22 - Math.min(10, o) : y + 4, tl = open ? Math.sin(f / 7) * 1.5 : 0;
    opoly(g, [[x - 12 + tl, hy - 30], [x + 12 + tl, hy - 30], [x + 10, hy + 4], [x - 10, hy + 4]], '2');
    poly(g, [[x - 10 + tl, hy - 28], [x - 7 + tl, hy - 28], [x - 6, hy + 2], [x - 8, hy + 2]], '3');
    R(g, x - 10, hy - 6, 21, 6, 'v'); R(g, x - 10, hy - 6, 21, 1, 'w'); crescent(g, x + 1, hy - 3, 3, 2, -1, 'm');
    R(g, x - 21, hy + 3, 42, 5, '1'); R(g, x - 20, hy + 4, 40, 2, '2'); R(g, x - 22, hy + 2, 3, 2, '1'); R(g, x + 19, hy + 2, 3, 2, '1');
    // juggling while the hat is down (the balls leave his hand when he throws)
    // (the wind-up before a throw: faster, higher, glowing)
    const wind = B.wind > 0;
    if (wind && !B.dead) { const ex = x - 32, ey = y - 6 - ((f >> 2) & 1); disc(g, ex, ey, 7, '1'); disc(g, ex, ey, 6, (f >> 2) & 1 ? 'q' : 'p'); R(g, ex - 1, ey - 4, 3, 5, '7'); R(g, ex - 1, ey + 2, 3, 2, '7'); }
    // (こあ 2026-12-19「弾が消えることがある」) a ball still waiting its turn to be thrown (t < 0) stays in his hand: it
    // used to be drawn nowhere until it flew, so the second and third balls blinked out for 24 / 48 frames
    const bs = B.dead ? [] : this.S.shots.filter(b => b.k === 'ball');
    if (!B.dead) for (let k = 0; k < 3; k++) {
      if (bs.length ? !bs.some(b => b.c === 'pmx'[k] && b.t < 0) : open) continue;
      const a = f / (wind ? 3 : 7) + k * 2.09, bx = x - 32 + Math.cos(a) * (wind ? 9 : 7), by = y + (wind ? 20 : 28) + Math.sin(a) * (wind ? 16 : 12);
      if (wind) { disc(g, bx, by, 5, (f >> 1) & 1 ? 'l' : 'm'); }
      disc(g, bx, by, 3, '1'); disc(g, bx, by, 2, 'pmx'[k]); R(g, bx - 1, by - 1, 1, 1, '7');
    }
  },
  bossBar(name, k, c) { D.text(name, 8, 4, c || 'p'); D.rect(8, 13, 104, 5, '1'); D.rect(9, 14, Math.max(0, Math.round(102 * k)), 3, c === 'p' ? 'm' : 'p'); },

  drawHud() {
    const S = this.S, L = this.L;
    D.rect(0, 0, SW, 16, '0');
    if (S.tut) {   // the lesson count instead of score / lives / stage
      D.text('TUTORIAL', 8, 4, 'm'); D.text((S.tut.i + 1) + ' / ' + ST.TUT.length, 312, 4, '7', { a: 'r' });
      for (let i = 0; i < ST.TUT.length; i++) D.rect(112 + i * 10, 6, 7, 4, i < S.tut.i || (i === S.tut.i && S.tut.ok) ? 'm' : i === S.tut.i ? '7' : '2');
    } else {
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 36 + i * 9, 0);
    D.text(D.num(S.score), 8, 8, '7');
    if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text(S.bonusRun ? 'BONUS STAGE' : 'STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(L.name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'x', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    if (!S.bonusRun) { const over = (S.tPlay || 0) >= this.par() * 60; D.text('TIME', 226, 0, 'l'); D.text(this.clock(S.tPlay || 0), 226, 8, over ? '8' : '7'); }
    const tf = S.tierFx && S.frame >= S.tierFx.f && S.frame - S.tierFx.f < 120 ? S.frame - S.tierFx.f : -1;
    D.text('GHOSTS', 312, 0, 'C', { a: 'r' }); D.text(S.bonusRun ? (S.caught - S.caught0) + '/' + L.total : (S.uniq || 0) + '/' + L.total, 312, 8, tf >= 0 && (tf >> 2) & 1 ? 'm' : '7', { a: 'r' });
    // a ghost-count tier reached: a plaque drops under the HUD, its stars show how far up the ladder this stage is
    if (tf >= 0 && S.mode === 'play') {
      const yy = 18 + Math.min(0, tf - 8) * 3 + (tf > 104 ? (tf - 104) * -3 : 0), w = 168, x = 160 - w / 2, k = S.tierFx.k;
      D.rect(x, yy, w, 28, '0'); D.frame(x, yy, w, 28, (tf >> 3) & 1 ? 'm' : 'n');
      D.text(k === GTIERS.length - 1 ? 'ALL GHOSTS!' : Math.round(GTIERS[k][0] * 100) + '% GHOSTS!', x + 8, yy + 5, 'C');
      for (let i = 0; i < GTIERS.length; i++) D.text('★', x + w - 48 + i * 8, yy + 5, i <= k ? 'm' : '9');
      D.text('STATION BONUS +' + S.tierFx.p, 160, yy + 16, (tf >> 2) & 1 ? 'l' : '7', { a: 'c' });
    }
    // every ticket taken: the same plaque, in the tickets' pink (after a ghost plaque that is still up, if both come at once)
    const kf = S.tkFx ? S.frame - S.tkFx.f : -1;
    if (kf >= 0 && kf < 120 && S.mode === 'play') {
      const yy = 18 + Math.min(0, kf - 8) * 3 + (kf > 104 ? (kf - 104) * -3 : 0), w = 168, x = 160 - w / 2;
      D.rect(x, yy, w, 28, '0'); D.frame(x, yy, w, 28, (kf >> 3) & 1 ? 's' : 't');
      D.spr('ticket', x + 8, yy + 5); D.text('ALL TICKETS!', x + 20, yy + 5, 's'); D.text(L.tkMax + '/' + L.tkMax, x + w - 8, yy + 5, 'm', { a: 'r' });
      D.text('STATION BONUS +' + TK_ALL, 160, yy + 16, (kf >> 2) & 1 ? 'l' : '7', { a: 'c' });
    }
    }
    // bottom: the battery, the speed, the route ahead
    const by = 228; D.rect(0, by, SW, 12, '0'); D.rect(0, by, SW, 1, '2');
    const low = S.bat < 20, c = S.bat > 50 ? 'h' : S.bat > 20 ? 'm' : 'p';
    D.text('BATTERY', 4, by + 3, low && (S.frame >> 3) & 1 ? 'p' : 'l');
    D.rect(64, by + 3, 62, 7, '1'); D.rect(65, by + 4, 60, 5, '2'); D.rect(65, by + 4, Math.round(60 * S.bat / 100), 5, c); D.rect(126, by + 5, 2, 3, '1');
    for (let i = 0; i < 6; i++) D.rect(65 + i * 10 + 9, by + 4, 1, 5, '1');
    // the ticket count, and out of how many one ride can take (gold, glinting, once they are all in)
    { const all = this.allTk(), tkf = S.tkFx && S.frame >= S.tkFx.f ? S.frame - S.tkFx.f : 999, mx = !S.tut && !S.bonusRun && L.tkMax ? L.tkMax : 0;
      D.spr('ticket', 140, by + 4); D.text((mx ? '' : 'x') + String(S.tickets).padStart(mx ? 2 : 3, '0') + (mx ? '/' + mx : ''), 150, by + 3, all ? (tkf < 60 && (tkf >> 2) & 1 ? '7' : 'm') : 's'); }
    const sp = S.C ? S.C.vx : 1.6, n = Math.max(1, Math.min(5, Math.round((sp - 0.6) * 2)));
    D.text('SPEED', 206, by + 3, '8'); for (let i = 0; i < 5; i++) D.text('>', 250 + i * 7, by + 3, i < n ? (n >= 4 ? 'p' : 'x') : '2', { sh: false });
    const pr = L.goal ? Math.max(0, Math.min(1, S.C.x / L.goal)) : 0; D.rect(292, by + 6, 24, 1, '3'); D.rect(292 + Math.round(22 * pr), by + 4, 3, 5, 'm');
  },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): a midnight-park marquee
  // drops on its chains with chasing bulbs round the edge and the stage number in light-bulb letters that switch on one by
  // one, a ghost peeks out from behind it, and a ride ticket (ADMIT ONE, the stage's name) slides in under it
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, K = BBCard, again = !S.bonusRun && (S.miss || S.t0), E = this.nwE();
    if (t > 110 + E) return;
    const out = K.inn(K.k(t, 94 + E, 110 + E)), drop = K.out(K.k(t, 0, 18));
    const head = S.bonusRun ? 'BONUS STAGE' : 'STAGE ' + K.num(S);
    const lit = Object.assign({ s: 3, bulb: 2.8, fill: ['l'], hi: 'D', ol: 'n' }, CARD_KERN(3, head)), dim = { s: 3, bulb: 2.8, fill: ['e'], ol: 'f' }, hot = { s: 3, bulb: 2.8, fill: ['D'], ol: 'l' };
    const tw = K.w(head, lit), pw = tw + 40, px = 160 - (pw >> 1), ph = 44;
    const py = Math.round(62 - (1 - drop) * 110 - out * 120 + (drop < 1 ? 0 : K.swing(t - 18, 40, 30) * 1.5));
    // chains up to the top of the screen
    for (const cx of [px + 18, px + pw - 19]) for (let y = py - 2; y > PY - 8; y -= 4) { D.rect(cx - 1, y - 3, 3, 3, '9'); D.px(cx, y - 2, '1'); }
    // the board: a red frame round a dark panel, bulbs chasing round its edge
    D.rect(px, py, pw, ph, 'q'); D.rect(px + 1, py + 1, pw - 2, 1, 'p'); D.rect(px + 3, py + 3, pw - 6, ph - 6, 'm'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'I'); D.rect(px, py + ph, pw, 2, 'r');
    let n = 0; const chase = t >> 2;
    const bulb = (x, y) => { const on = (n++ + chase) % 3 !== 0; D.rect(x - 1, y, 3, 1, on ? 'l' : 'd'); D.rect(x, y - 1, 1, 3, on ? 'l' : 'd'); if (on) D.px(x, y, 'D'); };
    for (let x = px + 4; x < px + pw - 2; x += 6) bulb(x, py + 1);
    for (let y = py + 7; y < py + ph - 2; y += 6) bulb(px + pw - 2, y);
    for (let x = px + pw - 4; x > px + 2; x -= 6) bulb(x, py + ph - 2);
    for (let y = py + ph - 7; y > py + 2; y -= 6) bulb(px + 1, y);
    // the letters switch on one by one, then a flash runs through them now and then
    const on0 = again ? -99 : 18, sweep = ((t - 50) / 3 | 0) % 24;
    if (S.round > 1 && !S.bonusRun) D.text('ROUND ' + S.round, 160, py + 6, 'x', { a: 'c', sh: false });
    K.big(head, 160, py + (S.round > 1 && !S.bonusRun ? 16 : 12), Object.assign(lit, { a: 'c', fx: i => t < on0 + i * 4 ? { c: dim } : t < on0 + i * 4 + 3 || (t > 50 && sweep === i) ? { c: hot } : null }));
    // a ghost peeks round the board's right edge
    if (t > 30) { const k = K.out(K.k(t, 30, 44)); D.spr((t >> 4) & 1 ? 'sheet1' : 'sheet0', px + pw - 12 + Math.round(k * 10), py - 10 + Math.round(Math.sin(t / 8) * 2), { flip: true }); }
    // the ticket
    if (t > 26) {
      const k = K.back(K.k(t, 26, 42)), tw2 = Math.max(D.tw('MOONLIGHT LAND'), D.tw(def.name)) + 74, th = 38;
      const tx = Math.round(160 - (tw2 >> 1) + (1 - k) * 260 - out * 300), ty = py + ph + 12;
      D.rect(tx + 2, ty + 2, tw2, th, '1');
      D.rect(tx, ty, tw2, th, 'D'); D.frame(tx + 2, ty + 2, tw2 - 4, th - 4, 'q'); D.frame(tx + 3, ty + 3, tw2 - 6, th - 6, 's');
      for (const [cx, cy] of [[tx, ty], [tx + tw2 - 1, ty], [tx, ty + th - 1], [tx + tw2 - 1, ty + th - 1]]) K.disc(cx, cy, 3, '1');   // punched corners
      const sx = tx + 44; for (let y = ty + 3; y < ty + th - 3; y += 3) D.px(sx, y, 'F');   // the tear line
      K.disc(sx, ty - 1, 3, '1'); K.disc(sx, ty + th, 3, '1');
      D.text('ADMIT', tx + 23, ty + 7, 'q', { a: 'c', sh: false }); D.text('ONE', tx + 23, ty + 16, 'q', { a: 'c', sh: false });
      D.text('No.' + (S.bonusRun ? '7' : String(S.stage + 1)), tx + 23, ty + 27, 'F', { a: 'c', sh: false });
      D.text(def.name, sx + (tx + tw2 - sx) / 2, ty + 9, 'r', { a: 'c', sh: false });
      D.rect(sx + 10, ty + 20, tx + tw2 - sx - 20, 1, 'E');
      // the stage's time par, printed on the ticket (こあ 2026-12-16「ステージ開始時に時間のパーがいくらか出るようにして欲しい」)
      if (S.bonusRun || S.tut) D.text('MOONLIGHT LAND', sx + (tx + tw2 - sx) / 2, ty + 25, 'F', { a: 'c', sh: false });
      else { const a = 'TIME PAR ', b = this.clock(this.par() * 60), x0 = Math.round(sx + (tx + tw2 - sx) / 2 - (D.tw(a + b) >> 1)); D.text(a, x0, ty + 25, 'F', { sh: false }); D.text(b, x0 + D.tw(a), ty + 25, 'q', { sh: false }); }
      // the conductor (Fuwarin in a peaked cap) swoops in and punches it: the ride is on
      const hx = tx + tw2 - 14, hy = ty + 8, fresh = !(S.bonusRun || again), pt = 64;
      if (!fresh || t >= pt) K.disc(hx, hy, 3, '1');
      if (fresh && t > 46) {
        const k = K.out(K.k(t, 46, 60)), lv = K.inn(K.k(t, 76, 94)), gx = hx + 14 + (1 - k) * 90 + lv * 80, gy = hy - 12 - (1 - k) * 30 - lv * 40 + (t >= pt && t < pt + 4 ? 4 : 0);
        this.conductor(gx, gy, t, t >= pt - 2 && t < pt + 4);
        if (t >= pt && t < pt + 18) { D.text('CLICK!', hx + 40, hy - 8 - ((t - pt) >> 2), 'x', { a: 'c', sh: '1' }); D.rect(hx - 1, hy + 4 + (t - pt) * 1.5, 2, 2, 'D'); }
      }
    }
    // the line under it
    if (t > 46 && t < 96) {
      const y = py + ph + 58, q = S.bonusRun ? (this.ja() ? JA.bonus : 'CATCH THEM BEFORE THE LIGHT RUNS OUT!') : again ? (this.ja() ? JA.again : 'TRY AGAIN!') : (this.ja() && JA.intro[S.stage] ? JA.intro[S.stage] : ST.DEFS[S.stage].q || INTRO_Q[S.stage] || INTRO_Q[0]);
      const blink = t < 52 && (t >> 1) & 1;
      const qw = (this.ja() ? this.jw(q) : D.tw(q)) + 16; D.rect(160 - (qw >> 1), y - 5, qw, 17, '1'); K.dith(160 - (qw >> 1) - 4, y - 5, 4, 17, '1', 8); K.dith(160 + (qw >> 1), y - 5, 4, 17, '1', 8);
      if (!blink) { if (this.ja()) this.jtext(q, 160, y - 4, 'm', { a: 'c' }); else D.text(q, 160, y, 'm', { a: 'c' }); }
    }
    if (E && t > 96) this.nwPlate(def.nw, t - 96, py + ph + (this.ja() ? 50 : 54), out);
  },
  // the NEW! plate: a gilt-edged board that swings up from below the ticket with the new face acting in a little window
  // (its real drawing, at work: the ripples and the leap, the cog rolling, the embers falling...), its name and how to deal with it
  nwPlate(k, t, y0, out) {
    const S = this.S, K = BBCard, g = D.g, ja = this.ja(), N = NWF[k], J = ja ? JA.nw[k] : N;
    const tw = ja ? Math.max(this.jw(J[1]), this.jw(J[2]), this.jw(J[0]) + 40) : Math.max(D.tw(J[1]), D.tw(J[2]), D.tw(J[0]) + 40), pw = tw + 62, ph = ja ? 61 : 42;
    const px = Math.max(14, 160 - (pw >> 1)), py = Math.round(y0 + (1 - K.back(K.k(t, 0, 16))) * 120 + out * 140);
    // the board: shadow, gold edge, dark plum panel with a faint diagonal weave
    D.rect(px + 3, py + 3, pw, ph, '1'); D.rect(px, py, pw, ph, 'n'); D.rect(px + 1, py + 1, pw - 2, 1, 'l'); D.rect(px + 1, py + ph - 2, pw - 2, 1, 'F');
    D.rect(px + 2, py + 2, pw - 4, ph - 4, '1'); D.rect(px + 3, py + 3, pw - 6, ph - 6, 'I'); fill(g, 'H'); for (let y = py + 4; y < py + ph - 4; y++) for (let x = px + 4 + ((y * 3) % 6); x < px + pw - 4; x += 6) g.fillRect(x, y, 1, 1);
    for (const [cx, cy] of [[px + 4, py + 4], [px + pw - 5, py + 4], [px + 4, py + ph - 5], [px + pw - 5, py + ph - 5]]) { R(g, cx - 1, cy - 1, 3, 3, 'F'); R(g, cx, cy, 1, 1, 'l'); }   // the screws
    // the window the new face plays in
    const wx = px + 8, wy = py + 6, ww = 44, wh = ph - 12;
    D.rect(wx - 1, wy - 1, ww + 2, wh + 2, 'F'); D.rect(wx, wy, ww, wh, '0');
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); this.nwActor(k, t, wx, wy, ww, wh); g.restore();
    D.rect(wx, wy, ww, 1, '2');
    // the words
    const tx = wx + ww + 8, c = N[3];
    if (ja) { this.jtext(J[0], tx, py + 5, c); this.jtext(J[1], tx, py + 23, '7'); this.jtext(J[2], tx, py + 40, 'E'); }
    else { D.text(J[0], tx, py + 7, c); D.text(J[1], tx, py + 19, '7'); D.text(J[2], tx, py + 29, 'E'); }
    // the NEW! tag, pinned on at the top left at an angle, blinking
    const nx = px - 10, ny = py - 9, on = t < 20 ? (t >> 1) & 1 : (t >> 4) % 4 !== 3;
    g.save(); g.translate(nx + 18, ny + 7); g.rotate(-0.16); R(g, -18, -7, 36, 14, '1'); R(g, -17, -6, 34, 12, on ? 'q' : 'r'); R(g, -17, -6, 34, 1, 's'); R(g, -17, 5, 34, 1, 'r');
    g.restore(); D.text('NEW!', nx + 18, ny + 2, on ? 'D' : 'E', { a: 'c', sh: '1' });
  },
  // the new face at work inside the plate's window (its own drawing from the ride: drawGhost / drawShot on a stand-in)
  nwActor(k, t, wx, wy, ww, wh) {
    const S = this.S, g = D.g, cx = S.cam.x, cy = S.cam.y, ry = wy + wh - 6, at = (x, y) => [cx + x, cy + y];
    const rail = (col) => { R(g, wx, ry, ww, 2, col || '9'); R(g, wx, ry + 2, ww, 1, '1'); for (let x = wx + ((t >> 1) % 6); x < wx + ww; x += 6) R(g, x, ry + 3, 2, 3, '2'); };
    const lt = t % 120;
    if (k === 'splash') {
      R(g, wx, ry + 1, ww, wh, 'A'); for (let x = wx; x < wx + ww; x += 3) R(g, x, ry + 1 + ((x + t) >> 2 & 1), 2, 1, 'B'); rail();
      const T = lt % 80; if (T < 30) this.drawGhost(g, { k: 'splash', st: 'wait', t: T + 12, x: cx + wx + 28, y: cy + ry + 34, sp: 1 });
      else { const q = (T - 30) / 50, [x, y] = at(wx + 34 - q * 22, ry + 2 - Math.sin(q * Math.PI) * 26); this.drawGhost(g, { k: 'splash', st: 'air', t: T, x, y, sp: 1 }); }
    } else if (k === 'cog') {
      rail('n'); const x = wx + ww + 10 - (lt * 0.6) % (ww + 20); this.drawShot(g, { k: 'cog', x: cx + x, y: cy + ry, rot: -lt * 0.6 / 7, t: 1 });
    } else if (k === 'comet') {
      for (let i = 0; i < 9; i++) R(g, wx + (i * 17) % ww, wy + (i * 11) % (wh - 8), 1, 1, i % 3 ? '6' : '7');
      const q = (lt % 60) / 60, [x, y] = at(wx + ww + 8 - q * (ww + 20), wy + 6 + q * 16); this.drawGhost(g, { k: 'comet', t: lt, x, y, vx: -2.1, vy: 0.5 });
    } else if (k === 'shell') {
      R(g, wx, ry + 1, ww, wh, 'z'); rail('8'); const T = lt % 90, bx = wx + 24, by = wy + 8;
      if (T < 20) this.drawShot(g, { k: 'shell', x: cx + bx, y: cy + ry - (ry - by) * (T / 20), by: cy + by, ry: cy + ry, t: T * 2, c: 'p' });
      else { if (T < 26) { fill(g, 'D'); for (let a = 0; a < 12; a++) g.fillRect(Math.round(bx + Math.cos(a) * (T - 18) * 2), Math.round(by + Math.sin(a) * (T - 18) * 2), 1, 1); }
        for (let i = 0; i < 5; i++) { const u = T - 20, x = bx + (i - 2) * 0.3 * u, y = by - 0.5 * u + 0.011 * u * u; if (y < ry - 1) this.drawShot(g, { k: 'ember', x: cx + x, y: cy + y, vx: (i - 2) * 0.3, t: u, c: 'pmxC'[i % 4] }); } }
    } else if (k === 'hand') {
      rail(); this.drawShot(g, { k: 'hand', x: cx + wx + 22, y: cy + ry, t: 20 + (lt % 110), cap: 0, ph: 0 });
    } else if (k === 'frame') {
      R(g, wx, wy, ww, wh, 'e'); for (let x = wx + 3; x < wx + ww; x += 8) R(g, x, wy, 1, wh, 'c'); rail('F');
      const T = lt % 100, fx = wx + 30, fy = wy + 15;
      if (T < 50) this.drawGhost(g, { k: 'frame', st: 'frame', t: T, fx: cx + fx, fy: cy + fy, x: cx + fx, y: cy + fy, sp: 1 });
      else { const q = (T - 50) / 50; this.drawGhost(g, { k: 'frame', st: 'fly', t: T, fx: cx + fx, fy: cy + fy, x: cx + fx - q * 36, y: cy + fy + Math.sin(q * Math.PI) * 12, sp: 1 }); }
    } else if (k === 'spider') {
      R(g, wx, wy, ww, wh, '2'); rail('d'); const c = lt % 70, y = c < 25 ? wy + 8 : c < 34 ? wy + 8 + (ry - 14 - wy) * ((c - 25) / 9) ** 2 : c < 52 ? ry - 6 : ry - 6 - (ry - 14 - wy) * ((c - 52) / 18);
      this.drawGhost(g, { k: 'spider', st: 'yo', t: lt, x: cx + wx + 22, y: cy + y, ty: cy + wy - 4, sp: 1 });
    }
  },


  // ---- the screens between rides (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // all of them are built from the park's own pieces — the bulb sign on chains of the stage card, the ADMIT ONE ticket, Fuwarin
  // a bulb sign: a red board with bulbs chasing round its edge and the word in bulb letters. o: { s, on0 (letters light one by
  // one from this frame), lit/dim/hot (the bulb styles), dead(i) (letter i is out), chains }; returns the board's box
  bulbSign(txt, py, t, o) {
    const K = BBCard, s = o.s || 3, lit = Object.assign(o.lit || { s, bulb: s - 0.2, fill: ['l'], hi: 'D', ol: 'n' }, o.kern ? CARD_KERN(s) : null), dim = o.dim || { s, bulb: s - 0.2, fill: ['e'], ol: 'f' }, hot = o.hot || { s, bulb: s - 0.2, fill: ['D'], ol: 'l' };
    const tw = K.w(txt, lit), pw = tw + (o.padX || 40), px = 160 - (pw >> 1), ph = 14 + 7 * s + (o.padY || 9);
    py = Math.round(py);
    if (o.chains !== false) for (const cx of [px + 18, px + pw - 19]) for (let y = py - 2; y > PY - 8; y -= 4) { D.rect(cx - 1, y - 3, 3, 3, '9'); D.px(cx, y - 2, '1'); }
    D.rect(px + 2, py + 2, pw, ph + 2, '1');
    D.rect(px, py, pw, ph, o.frame || 'q'); D.rect(px + 1, py + 1, pw - 2, 1, o.frameHi || 'p'); D.rect(px + 3, py + 3, pw - 6, ph - 6, 'm'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'I'); D.rect(px, py + ph, pw, 2, 'r');
    let n = 0; const chase = t >> 2, off = o.bulbOff || (() => false);
    const bulb = (x, y) => { const k = n++, on = !off(k) && (k + chase) % 3 !== 0; D.rect(x - 1, y, 3, 1, on ? 'l' : 'd'); D.rect(x, y - 1, 1, 3, on ? 'l' : 'd'); if (on) D.px(x, y, 'D'); };
    for (let x = px + 4; x < px + pw - 2; x += 6) bulb(x, py + 1);
    for (let y = py + 7; y < py + ph - 2; y += 6) bulb(px + pw - 2, y);
    for (let x = px + pw - 4; x > px + 2; x -= 6) bulb(x, py + ph - 2);
    for (let y = py + ph - 7; y > py + 2; y -= 6) bulb(px + 1, y);
    const on0 = o.on0 == null ? -99 : o.on0, sweep = ((t - on0 - 40) / 3 | 0) % (txt.length + 10), dead = o.dead || (() => false);
    K.big(txt, 160, py + ((ph - 7 * s) >> 1) + 1, Object.assign(lit, { a: 'c', fx: i => dead(i) || t < on0 + i * 4 ? { c: dim } : t < on0 + i * 4 + 3 || (t > on0 + 40 && sweep === i) ? { c: hot } : null }));
    return { px, pw, py, ph };
  },
  // a paper ticket: punched corners, a dotted tear line, ADMIT ONE on the stub
  ticketCard(tx, ty, tw, th, stub, o) {
    const K = BBCard; o = o || {};
    D.rect(tx + 2, ty + 2, tw, th, '1');
    D.rect(tx, ty, tw, th, o.paper || 'D'); D.frame(tx + 2, ty + 2, tw - 4, th - 4, o.ink || 'q'); D.frame(tx + 3, ty + 3, tw - 6, th - 6, o.ink2 || 's');
    for (const [cx, cy] of [[tx, ty], [tx + tw - 1, ty], [tx, ty + th - 1], [tx + tw - 1, ty + th - 1]]) K.disc(cx, cy, 3, o.bg || '1');
    if (stub) { const sx = tx + stub; for (let y = ty + 3; y < ty + th - 3; y += 3) D.px(sx, y, 'F'); K.disc(sx, ty - 1, 3, o.bg || '1'); K.disc(sx, ty + th, 3, o.bg || '1'); }
  },
  // the STAGE CLEAR / PARADE OVER sign's options: the letters kerned (CARD_KERN), and both boards 206 wide as they were
  // before the kerning, so the two signs are the same size (the SFC keeps one box for both and lays the tally out under
  // it: tools/tally.js)
  clearSign(head) { return { s: 2, on0: 44, padX: 206 - BBCard.w(head, Object.assign({ s: 2 }, CARD_KERN(2))), kern: true }; },
  // STAGE CLEAR: the sign drops in on its chains and lights letter by letter, then the ride's ticket slides up and the
  // station's conductor punches a hole for every line of the tally as it is added; NO MISS / PERFECT is a red rubber stamp
  drawClear() {
    const S = this.S, T = S.tally, t = S.t, K = BBCard;
    if (t < 24) return;
    K.dim(SW, SH, '1', Math.min(9, (t - 24) / 2), PY, PY + PH);
    const drop = K.out(K.k(t, 30, 48)), sy = Math.round(26 - (1 - drop) * 90 + (drop < 1 ? 0 : K.swing(t - 48, 40, 30) * 1.5));
    const head = S.bonusRun ? 'PARADE OVER' : 'STAGE CLEAR';
    const sg = this.bulbSign(head, sy, t, this.clearSign(head));
    if (t > 46) { const k = K.out(K.k(t, 46, 60)); D.spr((t >> 4) & 1 ? 'sheet1' : 'sheet0', sg.px - 14 + Math.round((1 - k) * 18), sg.py + 6 + Math.round(Math.sin(t / 9) * 2)); }
    if (t > 52) for (let i = 0; i < 6; i++) { const ph = (t + i * 17) % 50; if (ph < 14) { const r = K.rnd(i * 31 + ((t + i * 17) / 50 | 0)); K.spark(sg.px + r() * sg.pw, sg.py - 4 + r() * (sg.ph + 8), ph < 7 ? 2 : 1, 'l', 'm'); } }
    if (t < 70) return;
    // the ticket
    const rows = T.rows, tm = !S.bonusRun, th = 44 + rows.length * 12 + (tm ? 10 : 0), tw = 268, tx = 160 - tw / 2;
    const ty = Math.round(sg.py + sg.ph + 12 + (1 - K.out(K.k(t, 70, 88))) * 160);
    this.ticketCard(tx, ty, tw, th, 50);
    for (let i = 0; i < 2; i++) { const yy = ty + 9 + i * 9; D.text(['ADMIT', 'ONE'][i], tx + 25, yy, 'q', { a: 'c', sh: false }); }
    D.text('No.' + (S.bonusRun ? '7' : String(S.stage + 1)), tx + 25, ty + th - 14, 'F', { a: 'c', sh: false });
    for (let i = 0; i < 3; i++) D.spr(i === 1 ? 'ticket1' : 'ticket', tx + 17, ty + 30 + i * 11);
    const lx = tx + 62, rx = tx + tw - 9;
    D.text(S.bonusRun ? 'GHOST PARADE' : this.def().name, lx, ty + 8, 'r', { sh: false });
    let y = ty + 20;
    if (tm) { D.text('TIME ' + this.clock(S.tPlay || 0), lx, y, 'F', { sh: false }); D.text('PAR ' + this.clock(this.par() * 60), rx, y, 'F', { a: 'r', sh: false }); y += 10; }
    D.rect(lx, y, rx - lx, 1, 'E'); y += 5;
    rows.forEach((r, i) => {
      const yy = y + i * 12, done = i < T.i, stamp = r[0] === 'NO MISS' || r[0] === 'PERFECT!';
      // the hole punched beside the line once it has been added (a ring of torn paper for a few frames)
      const ago = done ? (S.t - (90 + 24 * (i + 1))) : -1;
      if (done) { K.disc(lx - 6, yy + 3, 2, '1'); if (ago >= 0 && ago < 6) K.ring(lx - 6, yy + 3, 3 + (ago >> 1), 'E'); } else K.ring(lx - 6, yy + 3, 2, 'E');
      D.text(r[0], lx, yy, done ? (r[0] === 'GHOST BONUS' ? 'u' : r[0] === 'ALL TICKETS' ? 'u' : 'f') : 'E', { sh: false });
      if (r[0] === 'GHOST BONUS' && done) { D.rect(lx, yy + 8, 87, 1, 'D'); }
      if (!done) return;
      if (r[0] === 'GHOST BONUS') for (let k = 0; k < GTIERS.length; k++) D.text('★', lx + 96 + k * 8, yy, k < r[3] ? 'n' : 'E', { sh: false });
      else if (r[0] === 'ALL TICKETS') D.text(S.tickets + '/' + this.L.tkMax, rx - 48, yy, 'F', { a: 'r', sh: false });
      else if (!stamp) D.text(r[1] + ' x ' + Math.abs(r[2]), rx - 48, yy, 'F', { a: 'r', sh: false });
      D.text(r[0] === 'TIME OVER' ? '-' + r[3] : String(r[1] * r[2]), rx, yy, r[0] === 'TIME OVER' ? 'A' : 'q', { a: 'r', sh: false });
    });
    // the rubber stamp, slammed on askew once the last line is in
    const st = rows.find(r => r[0] === 'NO MISS' || r[0] === 'PERFECT!'), tEnd = 90 + 24 * rows.length + 10;
    if (st && T.i >= rows.length && t > tEnd) {
      const k = K.k(t, tEnd, tEnd + 6), sc = 1 + (1 - k) * 1.4, g = D.g, w = D.tw(st[0]) + 14;
      g.save(); g.translate(tx + tw - 60, ty + th - 11); g.rotate(-0.1); g.scale(sc, sc); g.globalAlpha = k < 1 ? 0.6 : 0.9;
      D.frame(-w / 2, -8, w, 16, 'q'); D.frame(-w / 2 + 2, -6, w - 4, 12, 'q'); D.text(st[0], 0, -3, 'q', { a: 'c', sh: false });
      g.restore();
    }
    if (T.i >= rows.length && t > tEnd + 20 && (t >> 4) & 1) D.text('A  NEXT RIDE', lx, ty + th - 12, 'F', { sh: false });
    // the conductor floats down the ticket from line to line and punches each one as it is added
    if (t > 80) {
      const punch = T.i > 0 && t > 114 && t % 24 < 4 && t - (t % 24) <= 90 + 24 * rows.length, row = punch ? T.i - 1 : Math.min(T.i, rows.length - 1);
      const tyR = y + row * 12 + 3, k = K.out(K.k(t, 80, 92)), gx = lx - 20 - (1 - k) * 60, gy = tyR - (1 - k) * 40;
      this.conductor(gx, gy + (punch ? 2 : 0), t, punch, true);
    }
  },
  // ---- the little story told under the signs (こあ2 2026-12-12「演出をよりリッチに…全てのゲームでそう言う指針に」, bitbox-spec §2):
  // CONTINUE? — Stella's cart has stalled on the track at the left; every second the booth's ring loses a bulb, one more ghost
  // drifts out of the dark and the ring of them closes in, her flashlight beam shrinks and stutters, and from 5 the grin of
  // Mr. Midnight shows in the black above her. GAME OVER picks up the same moment: the ghosts pounce, tip Stella out onto
  // the gravel and ride off in her cart squealing WHEEE!, the dropped flashlight dies, the dark closes in round her and the
  // grin laughs; the sign comes down and the chain with CLOSED swings across the track.
  storyRail(ry, x0, x1) {
    const g = D.g; R(g, x0, ry, x1 - x0, 1, '7'); R(g, x0, ry + 1, x1 - x0, 1, '8'); for (let x = x0 - (x0 % 8); x < x1; x += 8) R(g, x, ry + 2, 2, 3, 'e'); R(g, x0, ry + 5, x1 - x0, 1, '2');
  },
  // Fuwarin as the ride's conductor: a peaked red cap with a gold band, a ticket punch in hand (shut on `punch`)
  conductor(x, y, t, punch, right) {
    const g = D.g; x = Math.round(x); y = Math.round(y); const m = right ? -1 : 1, X = (dx, w) => right ? x - dx - w : x + dx;
    this.ghostAt(x, y, t, 3, { flip: !right });
    const by = y - 8 + Math.round(Math.sin(t / 9 + 5.1) * 2);
    R(g, x - 5, by - 4, 10, 4, '1'); R(g, x - 4, by - 3, 8, 3, 'q'); R(g, x - 4, by - 1, 8, 1, 'm'); R(g, X(-7, 8), by, 8, 2, '1'); D.px(x - m, by - 2, 'D');
    R(g, X(-13, 6), y + 1, 6, 3, '1'); R(g, X(-12, 4), y + 2, 4, 1, '9'); R(g, X(-15, 4), y + (punch ? 3 : 0), 4, 2, '1'); R(g, X(-14, 2), y + (punch ? 3 : 0), 2, 1, 'E');
  },
  // a beam of light from (ox, oy) at angle a, length len, half-angle h (translucent, as in play)
  storyBeam(ox, oy, a, len, h, lv) {
    // the same light as in play (beamPix), at the scene's brightness lv (7 = full), breathing a little
    this._bfK = null;
    const f = this.S ? this.S.frame : 0, bf = this.beamPix(ox, oy, a, len, h * 0.8, (lv / 7) * (0.97 + 0.03 * Math.sin(f * 0.23)), false, false, SH);
    if (bf.w && bf.h) { const g = D.g; g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(this._bc[0], bf.x, bf.y, bf.w, bf.h, bf.x, bf.y, bf.w, bf.h); g.restore(); }
  },
  // Stella in her stalled cart at (x, rail ry); aim, beam length (0 = off)
  storyCart(x, ry, t, o) {
    const g = D.g; x = Math.round(x);
    if (o.beam > 0) this.storyBeam(x + 9, ry - 21, o.aim, o.beam, 0.32, o.lv || 7);
    D.spr(o.spr || 'lumi', x - 15, ry - 28);
    if (o.light !== false) {
      const a = o.aim, sx = x + 2, sy = ry - 15, ex = sx + Math.cos(a) * 9, ey = sy + Math.sin(a) * 9;
      line(g, sx, sy, ex, ey, 'm', 2); line(g, sx, sy + 1, ex, ey + 1, 'n');
      g.save(); g.translate(ex, ey); g.rotate(a); R(g, -1, -2, 6, 4, '1'); R(g, 0, -1, 4, 2, '8'); R(g, 4, -2, 2, 4, o.beam > 0 ? 'l' : '9'); g.restore();
    }
    D.spr(o.roll ? ((t >> 2) & 1 ? 'cart1' : 'cart0') : 'cart0', x - 16, ry - 14);
  },
  // where the nine ghosts of the crowd float round a cart at (x, ry): spread over the dark above it, tighter as k → 1
  crowdAt(i, x, ry, k) {
    const a = -Math.PI + 0.25 + i * (Math.PI - 0.5) / 8, r = (36 + (i % 2) * 12) * (1 - 0.35 * k);
    return [x + Math.cos(a) * r * 1.25, ry - 22 + Math.sin(a) * r * 0.95];
  },
  ghostAt(x, y, t, i, o) {
    o = o || {}; const fr = ((t + i * 5) >> 4) & 1;
    D.spr(o.lit ? 'sheet_lit' : fr ? 'sheet1' : 'sheet0', Math.round(x) - 8, Math.round(y) - 8 + Math.round(Math.sin(t / 9 + i * 1.7) * 2), { flip: !!o.flip });
  },
  // the grin of Mr. Midnight in the dark: the brim of his hat, two eyes, a fanged smile; lv 0..16 how far out of the dark
  midnightGrin(x, y, lv, t) {
    if (lv <= 0) return; const g = D.g, K = BBCard;
    // first only the eyes open in the black; then the hat and the grin come out of it
    const gl = lv < 8 ? 'n' : (t >> 3) & 1 ? 'l' : 'm';
    if (lv < 8) { if ((t >> 2) % 9 === 0) return; poly(g, [[x - 12, y - 3], [x - 3, y], [x - 4, y + 3], [x - 11, y]], gl); poly(g, [[x + 12, y - 3], [x + 3, y], [x + 4, y + 3], [x + 11, y]], gl); return; }
    R(g, x - 10, y - 21, 21, 13, '1'); R(g, x - 9, y - 20, 19, 12, '2'); R(g, x - 9, y - 12, 19, 3, 'v'); R(g, x - 18, y - 10, 37, 4, '1'); R(g, x - 17, y - 9, 35, 2, '2'); R(g, x - 8, y - 19, 2, 9, '3');
    poly(g, [[x - 12, y - 3], [x - 3, y], [x - 4, y + 3], [x - 11, y]], gl); poly(g, [[x + 12, y - 3], [x + 3, y], [x + 4, y + 3], [x + 11, y]], gl);
    R(g, x - 7, y, 2, 1, '1'); R(g, x + 6, y, 2, 1, '1');
    for (let dx = -11; dx <= 11; dx++) { const k = 1 - (dx / 12) ** 2, tp = y + 7 + Math.round(1.5 * k), b = y + 7 + Math.round(6 * k); R(g, x + dx, tp, 1, Math.max(1, b - tp + 1), '1'); if (b - tp >= 2 && (dx + 12) % 3 !== 0) R(g, x + dx, tp, 1, (dx + 12) % 3 === 1 ? 2 : 1, '7'); }
  },
  // CONTINUE?: the ticket booth of the park (moved right of centre: Stella's stalled cart and the closing ring of ghosts are at
  // the left). Its bulb sign asks, the seconds are a ring of ten bulbs round the big number in the window (one goes dark every
  // second, the next one flickers), and YES / NO are two tickets on the counter
  drawContinue() {
    const S = this.S, t = S.t, K = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, g = D.g;
    K.dim(SW, SH, '1', Math.min(12, t), PY, PY + PH);
    // the story at the left
    const ry = 206, cx0 = 58, k = 1 - n / 9;
    this.storyRail(ry, 0, SW);
    this.midnightGrin(46, 74, n <= 5 ? Math.min(16, (t - (4 - Math.min(4, n)) * 60 - 240) / 3 + 4 * (5 - n)) : 0, t);
    if (n <= 5 && (t >> 5) & 1 && n > 0) D.text('HEH HEH', 46, 46, 'v', { a: 'c', sh: '1' });
    // the beam sweeps nervously from ghost to ghost, shorter and shakier as the bulbs go out
    const aim = -0.7 + Math.sin(t / 23) * 0.45 + Math.sin(t / 7) * (0.05 + k * 0.12), flick = n <= 3 && ((t * 7) % 13 < 3 + (3 - n) * 2);
    const beam = n === 0 || flick ? 0 : 22 + n * 5;
    this.storyCart(cx0, ry, t, { aim, beam, lv: 4 + Math.round(n / 2), spr: n <= 3 ? 'lumi_ouch' : blinkAt(t) ? 'lumi_blink' : 'lumi' });
    if (n <= 5 && (t >> 4) & 1) { R(g, cx0 - 12, ry - 33 + ((t >> 2) & 3), 2, 3, 'C'); D.px(cx0 - 12, ry - 34 + ((t >> 2) & 3), '7'); }
    for (let i = 0; i < 9; i++) {
      const at = 24 + i * 60, a = K.out(K.k(t, at, at + 50)); if (a <= 0) continue;
      const [hx, hy] = this.crowdAt(i, cx0, ry, k), sx = i & 1 ? 150 : -24, sy = 40 + (i * 37) % 80;
      const x = sx + (hx - sx) * a, y = sy + (hy - sy) * a, lit = beam > 0 && Math.abs(Math.atan2(y - (ry - 21), x - cx0 - 9) - aim) < 0.3 && Math.hypot(x - cx0, y - ry) < beam + 12;
      this.ghostAt(x, y, t, i, { flip: x > cx0, lit });
    }
    g.save(); g.translate(48, 0);
    const up = K.out(K.k(t, 0, 16)), by = Math.round(58 + (1 - up) * 170), bx = 92, bw = 136;
    // the booth: a striped awning, a wooden body, the window
    D.rect(bx + 6, by + 4, bw - 12, 108, 'e'); D.rect(bx + 6, by + 4, 2, 108, 'd'); D.rect(bx + bw - 8, by + 4, 2, 108, 'f');
    for (let i = 0; i < 9; i++) { const x = bx + i * 16 - 4; D.rect(x, by - 8, 16, 12, i & 1 ? 'D' : 'q'); for (let k = 0; k < 4; k++) D.rect(x + 2 + k * 3, by + 4, 3 - (k & 1), 2 + (k & 1), i & 1 ? 'D' : 'q'); }
    D.rect(bx - 4, by - 10, bw + 8, 2, 'r'); D.rect(bx - 4, by + 7, bw + 8, 1, 'f');
    const wx = bx + 18, wy = by + 12, ww = bw - 36, wh = 66;
    D.rect(wx - 2, wy - 2, ww + 4, wh + 4, 'm'); D.rect(wx, wy, ww, wh, '1'); K.dith(wx, wy, ww, wh, '2', 5);
    const cx = 160, cy = wy + 33;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, x = cx + Math.round(Math.cos(a) * 27), y = cy + Math.round(Math.sin(a) * 27);
      const on = i < n || (i === n && (f < 0.6 || ((t >> 2) & 1)));
      if (on) { K.disc(x, y, 3, '2'); K.disc(x, y, 2, 'n'); D.rect(x - 1, y - 1, 2, 2, 'l'); D.px(x - 1, y - 1, 'D'); } else { K.disc(x, y, 2, 'f'); D.px(x - 1, y - 1, 'e'); }
    }
    const late = n <= 3, ns = { s: 4, bulb: 3.6, fill: [late ? 'p' : 'l'], hi: 'D', ol: late ? 'r' : 'n' };
    const pop = f < 0.12 ? 1 - f / 0.12 : 0;
    K.big(String(n), cx + 1, cy - 14 - Math.round(pop * 3), Object.assign(ns, { a: 'c' }));
    // counter, tickets
    D.rect(bx, by + 84, bw, 6, 'F'); D.rect(bx, by + 84, bw, 1, 'E'); D.rect(bx, by + 90, bw, 1, 'f');
    D.text('CREDIT ' + BB.contN(S), 160, by + 98, 'm', { a: 'c', sh: 'f' });
    [['YES', 120], ['NO', 200]].forEach(([w, x], i) => {
      const on = cs === i, lift = on ? 3 + Math.round(Math.sin(t / 6)) : 0, tx = x - 26, ty = by + 116 - lift;
      this.ticketCard(tx, ty, 52, 22, 14, { paper: on ? 'D' : 'E', ink: on ? 'q' : '9', ink2: on ? 's' : 'E' });
      D.text(w, tx + 33, ty + 8, on ? 'q' : '9', { a: 'c', sh: false });
      D.px(tx + 7, ty + 7, on ? 'q' : '9'); D.px(tx + 7, ty + 11, on ? 'q' : '9'); D.px(tx + 7, ty + 15, on ? 'q' : '9');
      if (on && (t >> 3) & 1) D.text('>', tx - 10, ty + 8, 'm');
    });
    this.bulbSign('CONTINUE?', by - 46, t, { s: 2, padX: 28, chains: true });
    g.restore();
  },
  // GAME OVER: the ghosts that closed in during CONTINUE? pounce. Stella is tipped out of her cart and lands on the gravel, her
  // flashlight skids off and stutters, and the ghosts pile into the cart and ride away squealing — they only ever wanted a
  // ride. The sign comes down and dies letter by letter, the dark closes round Stella, Mr. Midnight's grin laughs over her,
  // and a chain with a CLOSED plate swings across the track
  drawOver() {
    const S = this.S, t = S.t, K = BBCard, g = D.g, ry = 204, cx0 = 58;
    K.dim(SW, SH, '1', Math.min(11, t / 2), PY, PY + PH);
    this.storyRail(ry, 0, SW);
    // the cart: stands while the ghosts pile in, then rolls off to the right, faster and faster
    const go = Math.max(0, t - 46), cartX = cx0 + go * go * 0.028 + go * 0.3;
    // the flashlight: knocked out of her hand at 24, skids along the gravel, lies there with its beam stuttering, then dies
    const fk = K.k(t, 24, 44), fx = cx0 + 4 - 34 * K.out(fk), fy = ry - 18 + 15 * fk * fk - Math.sin(fk * Math.PI) * 10;
    // the dark closes round Stella (a hole in a dither, shrinking)
    const tossed = t >= 24, sk = K.k(t, 24, 46), sx = cx0 - 2 - 40 * sk, sy = ry - 26 - Math.sin(sk * Math.PI) * 30 + (sk >= 1 ? 0 : 0);
    if (tossed && fk >= 1) { const on = t < 190 && !((t * 5) % 11 < (t > 140 ? 6 : 2)); if (on) this.storyBeam(fx + 3, fy + 1, 0.06, 26 + Math.max(0, 140 - t) * 0.2, 0.22, 6); }
    // Stella: in the cart until 24, then tumbling through the air, then sat on the gravel, then up and peering after the cart
    if (!tossed) this.storyCart(cx0, ry, t, { aim: -0.5 - K.k(t, 0, 20) * 0.3, beam: t < 14 && (t & 2) ? 20 : 0, spr: 'lumi_ouch' });
    else {
      D.spr((t >> 2) & 1 ? 'cart1' : 'cart0', Math.round(cartX) - 16, ry - 14);
      if (sk < 1) { g.save(); g.translate(Math.round(sx), Math.round(sy)); g.rotate(-sk * 5.6); D.spr('lumi_ouch', -10, -13); g.restore(); }
      else {
        const sit = t < 110, sprN = sit ? 'lumi_ouch' : blinkAt(t) ? 'lumi_blink' : 'lumi';
        D.spr(sprN, Math.round(sx) - 10, ry - 18 + (sit ? 0 : -2), { flip: false });
        if (!sit) { R(g, Math.round(sx) - 6, ry - 2, 4, 2, 'q'); R(g, Math.round(sx) + 3, ry - 2, 4, 2, 'q'); }
        if (t > 46 && t < 70) for (let i = 0; i < 3; i++) { const a = t / 6 + i * 2.1; D.text('★', Math.round(sx) + Math.cos(a) * 10, ry - 30 + Math.sin(a) * 3, 'm', { sh: false }); }
        if (t > 120) { const k2 = ((t - 120) >> 4) & 1; R(g, Math.round(sx) + 8, ry - 22 + k2, 2, 3, 'C'); }
      }
      if (fk < 1) { g.save(); g.translate(Math.round(fx), Math.round(fy)); g.rotate(fk * 9); R(g, -3, -2, 7, 4, '1'); R(g, -2, -1, 5, 2, '8'); R(g, 3, -2, 1, 4, 'l'); g.restore(); }
      else { R(g, fx - 3, fy - 1, 7, 4, '1'); R(g, fx - 2, fy, 5, 2, '8'); R(g, fx + 3, fy - 1, 1, 4, t < 190 ? 'l' : '9'); }
    }
    // the ghosts: in from their ring, a pounce onto the cart, then three ride in it and the rest hang on behind, waving
    for (let i = 0; i < 9; i++) {
      const [hx, hy] = this.crowdAt(i, cx0, ry, 1), pk = K.inn(K.k(t, 4 + (i % 3) * 3, 22 + (i % 3) * 3));
      const seat = i < 3, px = seat ? -9 + i * 9 : -18 - (i - 3) * 13, py = seat ? -20 : -14 - ((i * 5) % 3) * 6 - Math.round(Math.sin(t / 5 + i) * 2);
      let x, y;
      if (t < 30) { x = hx + (cx0 + px * 0.6 - hx) * pk; y = hy + (ry - 22 - hy) * pk; }
      else { const k2 = K.out(K.k(t, 30, 46)); x = cx0 + px * 0.6 + (cartX + px - cx0 - px * 0.6) * k2; y = ry - 22 + (ry + py - ry + 22) * k2; }
      if (x < -20 || x > SW + 20) continue;
      this.ghostAt(x, y, t, i, { flip: false });
    }
    if (tossed && cartX < SW + 10) { const ty = ry - 44 - ((t >> 2) & 1); if (t < 60) D.text('BOO!', cx0, ry - 50, 'x', { a: 'c', sh: '1' }); else D.text('WHEEE!', Math.min(SW - 30, cartX), ty, 'x', { a: 'c', sh: '1' }); }
    // the dark, closing round Stella once the cart has gone
    if (t > 120) {
      const r = Math.max(30, 200 - (t - 120) * 1.6), lv = Math.min(12, (t - 120) / 6), cxh = Math.round(sx + 6), cyh = ry - 14;
      g.save(); g.beginPath(); g.rect(0, PY, SW, PH); g.arc(cxh, cyh, r, 0, Math.PI * 2, true); g.clip('evenodd'); K.dith(0, PY, SW, PH, '0', lv); g.restore();
      this.midnightGrin(cxh + 30, cyh - 56, Math.min(16, (t - 170) / 2), t);
      if (t > 190 && (t >> 4) & 1) D.text('HA HA HA!', cxh + 30, cyh - 88, 'v', { a: 'c', sh: '1' });
    }
    // the sign
    const drop = K.bounce(K.k(t, 50, 78)), sgy = Math.round(56 - (1 - drop) * 120);
    const rr = K.rnd(17), deadAt = [...'GAME OVER'].map(() => 120 + (rr() * 90 | 0));
    if (t > 50) this.bulbSign('GAME OVER', sgy, t, { s: 3, padX: 34, lit: { s: 3, bulb: 2.8, fill: ['p'], hi: 's', ol: 'r' }, hot: { s: 3, bulb: 2.8, fill: ['D'], ol: 'p' },
      dead: i => t > deadAt[i] + 30 ? (i % 4 === 1) : t > deadAt[i] ? ((t >> 1) + i) % 5 < 2 : false, bulbOff: k => t > 110 && (k * 7) % 11 < Math.min(8, (t - 110) / 20) });
    // the chain across the track
    if (t > 150) {
      const k = K.out(K.k(t, 150, 170)), sw = K.swing(t - 150, 50, 50) * 5, y0 = 152, x0 = -10, x1 = Math.round(-10 + 340 * k);
      for (let x = x0; x < x1; x += 4) { const u = (x - x0) / 340, y = y0 + Math.round(Math.sin(u * Math.PI) * (16 + sw)); D.rect(x, y - 1, 3, 3, '8'); D.px(x + 1, y, '1'); }
      if (k >= 1) {
        const py = y0 + 16 + Math.round(sw), a = K.swing(t - 170, 46, 60) * 0.25;
        g.save(); g.translate(180, py); g.rotate(a);
        D.rect(-1, 0, 3, 6, '8'); D.rect(-34, 6, 68, 18, '1'); D.rect(-33, 5, 68, 18, 'q'); D.frame(-31, 7, 64, 14, 'D'); D.text('CLOSED', 1, 10, 'D', { a: 'c', sh: false });
        g.restore();
      }
    }
    if (S.score > 0 && t > 70) D.text('SCORE ' + D.num(S.score), 200, 214, '7', { a: 'c', sh: '1' });
  },
  // THE END: the lights of Moonlight Land come back on, lamp by lamp along the track; fireworks over the wheel; the sign in
  // full chase; Stella cheering in the front cart, and behind her the ghosts riding a train of carts of their own — all they
  // ever wanted was a ride; the score on a ticket
  drawTheEnd() {
    const S = this.S, g = D.g, t = S.t, K = BBCard; D.clear('0');
    const B = this.bg('midway'); g.drawImage(B.sky, 0, -40); this.drawFerris(g, 160, 100);
    for (let i = 0; i < 5; i++) {
      const per = 70 + i * 9, cyc = (t + i * 23) / per | 0, ph = (t + i * 23) % per, x = 24 + (i * 67 + cyc * 113) % 272, y = 22 + (i * 29 + cyc * 41) % 80, c = 'lpxCw'[(i + ((t + i * 23) / per | 0)) % 5];
      if (ph < 12) { D.rect(x, y + (12 - ph) * 4, 1, 3, 'm'); continue; }
      const k = (ph - 12) / (per - 12), rad = 4 + K.out(k) * 22; if (k > 0.85 && (t & 1)) continue;
      for (let a = 0; a < 20; a++) { const an = a * Math.PI / 10, d = rad; D.rect(x + Math.cos(an) * d, y + Math.sin(an) * d + k * k * 10, 2, 2, k < 0.5 ? c : (a & 1 ? c : '9')); D.px(x + Math.cos(an) * d * 0.78, y + Math.sin(an) * d * 0.78 + k * k * 8, k < 0.4 ? 'D' : c); if (k < 0.5) D.px(x + Math.cos(an) * d * 0.5, y + Math.sin(an) * d * 0.5 + k * 4, 'D'); }
      if (k < 0.15) K.disc(x, y, 3 - k * 18, 'D');
    }
    // the lamps along the track, switching on one after another (a pop of light as each comes on)
    for (let i = 0; i < 6; i++) {
      const lx = 26 + i * 54, on = t > 24 + i * 14, k = K.k(t, 24 + i * 14, 34 + i * 14);
      R(g, lx, 140, 2, 40, '8'); R(g, lx - 3, 138, 8, 3, '9'); R(g, lx + 2, 140, 1, 40, '1');
      if (on) { g.save(); g.beginPath(); g.ellipse(lx + 1, 150, 15, 30, 0, 0, Math.PI * 2); g.clip(); K.dith(lx - 14, 120, 30, 60, 'l', k < 1 ? 8 - k * 4 : 3 + ((t >> 3) + i) % 2); g.restore(); K.disc(lx + 1, 134, 4, 'n'); K.disc(lx + 1, 134, 3, 'l'); D.px(lx, 133, 'D'); if (k < 1) K.ring(lx + 1, 134, 6 + k * 8, 'm'); }
      else { K.disc(lx + 1, 134, 3, '9'); }
    }
    this.bulbSign('THE END', 26, t, { s: 4, on0: 10, padX: 36, chains: false });
    for (let x = 0; x < SW; x++) { const y = 180; R(g, x, y - 1, 1, 1, '7'); R(g, x, y, 1, 1, '8'); if (x % 8 < 2) R(g, x, y + 1, 1, 3, 'e'); }
    // the train: Stella's cart in front, three ghost carts coupled behind, each with a passenger waving
    const kx = Math.min(196, -40 + t * 1.6);
    for (let c = 3; c >= 1; c--) {
      const x = kx - c * 40; if (x < -40) continue;
      R(g, x + 16, 170, 8, 2, '9');
      for (let p = 0; p < 2; p++) this.ghostAt(x - 6 + p * 12, 160 - ((t + c * 7 + p * 9) >> 4 & 1) * 2, t, c * 2 + p, { flip: false });
      D.spr((t >> 2) & 1 ? 'cart1' : 'cart0', Math.round(x) - 16, 166, { tint: { q: '5', p: '6', r: '4', m: '7', s: '7', n: '6' } });
    }
    g.save(); g.translate(kx + 16, 173); D.spr((t >> 4) & 1 ? 'lumi_cheer' : 'lumi_full', -15, -29); D.spr((t >> 2) & 1 ? 'cart1' : 'cart0', -16, -7); g.restore();
    if (t > 60) {
      const k = K.back(K.k(t, 60, 76)), tx = Math.round(62 + (1 - k) * 260), ty = 194;
      this.ticketCard(tx, ty, 196, 30, 48, { bg: '0' });
      D.text('ADMIT', tx + 24, ty + 7, 'q', { a: 'c', sh: false }); D.text('ONE', tx + 24, ty + 17, 'q', { a: 'c', sh: false });
      D.text('THANKS FOR RIDING!', tx + 122, ty + 7, 'r', { a: 'c', sh: false }); D.text('SCORE ' + D.num(S.score), tx + 122, ty + 17, 'F', { a: 'c', sh: false });
    }
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0');
    this.nightBack(t);
    D.text('SELECT MODE', 160, 22, 'x', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'SLOWER GHOSTS - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'THE REAL RIDE'], ['ARCADE', 'CONTINUE x ' + this.contStock(), 'FAST GHOSTS + PEEKABOO'], ['TUTORIAL', '10 SHORT LESSONS', 'LEARN BY PLAYING']];
    rows.forEach((r, i) => {
      const y = 44 + i * 41, on = S.sel === i;
      D.rect(48, y, 224, 38, on ? '2' : '0'); D.frame(48, y, 224, 38, on ? (i === 3 ? 'C' : 'x') : '9');
      D.spr(on ? ((t >> 4) & 1 ? 'lumi_jump' : 'lumi') : 'lumi_blink', 54, y + 9, { a: on ? 1 : 0.5 });
      D.text(r[0], 84, y + 4, on ? 'm' : '8', { s: 2 }); D.text(r[1], 84, y + 20, on ? 'x' : '9'); D.text(r[2], 84, y + 29, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 212, '8', { a: 'c' });
  },
  nightBack(t) { for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if (((t >> 4) + i) % 7) D.px(x, y, i % 3 ? '2' : '4'); } },
  // dot-art copy of the printed logo (as ぺったんたん！ does): the cabinet's own logo() drawn small and snapped to the
  // palette by BB.snapLogo (drawn 4× big, each dot the majority colour: no stray edge dots)
  dotLogo() {
    const CA = window.GHOST_CAB;
    if (this._dl) return this._dl;
    if (!CA || !CA.logo || !CA.ready) return null;
    const dl = BB.snapLogo(g => CA.logo(g, 125, 46, 214, 40, true, { noTrack: true }), 250, 112, '17ghiBClmnoe8');
    this.dotTrack(dl, CA.logo.track, 125, 46);
    return (this._dl = dl);
  },
  // the track under TRAIN laid dot by dot (snapping the printed one left the ties ragged): two steel rails on brown ties,
  // every tie the same shape, the rails stepping a dot where the logo's tilt says; over the letters' shadow, under their
  // white rims, with an ink edge and drop shadow as the letters have (こあ2 2026-12-19「白い部分は不要」「線路っぽく」)
  dotTrack(c, T, cx, cy) {
    if (!T) return;
    const W = c.width, H = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data;
    const ca = Math.cos(T.a), sa = Math.sin(T.a), at = (lx, ly) => [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
    const tr = new Array(W * H).fill(null), put = (x, y, k) => { if (x >= 0 && y >= 0 && x < W && y < H) tr[y * W + x] = k; };
    const [ax] = at(T.x0, T.rf), [bx] = at(T.x1, T.rf), X0 = Math.round(ax), X1 = Math.round(bx);
    const gap = Math.max(7, Math.round(T.rn - T.rf));   // far rail to near rail, in dots
    const yf = x => Math.round(cy + (x - cx) * Math.tan(T.a) + T.rf / ca);   // the far rail's top dot at column x
    // ties: 5 dots across at the far rail widening to 7 at the near one, 2 dark rows for the front edge
    T.ties.forEach(lx => { const [tx] = at(lx, T.rf), x = Math.round(tx), y0 = yf(x);
      for (let y = y0 - 2; y <= y0 + gap + 4; y++) { const f = y > y0 + gap + 2, h = f || y > y0 + gap / 2 ? 3 : 2; for (let u = -h; u <= h; u++) put(x + u, y, f ? 'e' : 'd'); } });
    // rails: far one 2 dots (shine, steel), near one 3 (shine, steel, foot)
    for (let x = X0; x <= X1; x++) { const y = yf(x); put(x, y, '6'); put(x, y + 1, '8'); put(x, y + gap, '6'); put(x, y + gap + 1, '8'); put(x, y + gap + 2, '9'); }
    // the ink: an edge round every dot of it, then the drop shadow 1 right, 2 down
    const edge = tr.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (tr[y * W + x]) continue; let n = false;
      for (let v = -1; v <= 1 && !n; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < H && tr[Y * W + X]) { n = true; break; } }
      if (n) edge[y * W + x] = '1'; }
    // the bed under the ties filled with ink, from rail end to rail end: the track is one dark band (and on the ports the
    // big wheel turning behind the logo does not show through between the ties: a new picture of the band every step)
    for (let x = X0 - 1; x <= X1 + 1; x++) { const y0 = yf(x); for (let y = y0 - 3; y <= y0 + gap + 5; y++) if (x >= 0 && y >= 0 && x < W && y < H && !edge[y * W + x]) edge[y * W + x] = '1'; }
    const all = edge.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y - 2) * W + (x - 1); if (!all[y * W + x] && y >= 2 && x >= 1 && edge[s]) all[y * W + x] = '1'; }
    // lay it where the logo is empty or ink; keep an ink dot between the rails and the letters' white rims
    const ink = BB.RGB['1'], isInk = o => d[o + 3] && d[o] === ink[0] && d[o + 1] === ink[1] && d[o + 2] === ink[2];
    const logoAt = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = y * W + x, o = i * 4; return d[o + 3] && !isInk(o); };
    const out = all.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = i * 4; if (!out[i] || (d[o + 3] && !isInk(o))) { out[i] = null; continue; }
      if (out[i] !== '1' && (logoAt(x - 1, y) || logoAt(x + 1, y) || logoAt(x, y - 1) || logoAt(x, y + 1))) out[i] = '1'; }
    for (let i = 0; i < W * H; i++) { const k = out[i]; if (!k) continue; const q = BB.RGB[k], o = i * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; }
    g.putImageData(im, 0, 0);
  },
  // the logo: the printed one in dots (once the cabinet's fonts are in); before that big letters with a ghostly wobble
  logo(cx, y) {
    const dl = this.dotLogo();
    if (dl) { D.g.drawImage(dl, Math.round(cx - dl.width / 2), y - 12); return; }
    const S = this.S || { t: 0 }, t = S.t || 0;
    const word = (txt, yy, s, c1, c2, c3, wob) => {
      const w = D.tw(txt, s); let x = Math.round(cx - w / 2);
      [...txt].forEach((ch, i) => {
        const dy = wob ? Math.round(Math.sin(t / 12 + i * 0.8) * 2) : 0;
        D._t(ch, x + s, yy + dy + s, '1', s); D._t(ch, x + 1, yy + dy + 1, c3, s); D._t(ch, x, yy + dy, c1, s);
        const g = D.g; g.save(); g.beginPath(); g.rect(x, yy + dy, 8 * s, 3 * s); g.clip(); D._t(ch, x, yy + dy, c2, s); g.restore();
        x += 8 * s;
      });
    };
    word('GHOST', y, 4, '6', '7', '3', true); word('TRAIN', y + 34, 4, 'p', 's', 'r', false);
  },
  drawAttract() {
    const S = this.S, t = S.t;
    D.clear('0'); const g = D.g;
    if (S.mode === 'title') {
      const B = this.bg('midway'); g.drawImage(B.sky, 0, -30);
      this.S.frame = t; this.S.stage = 0;
      this.drawFerris(g, 60, 150);
      g.drawImage(B.mid, -((t * 0.3) % 640), 40); g.drawImage(B.mid, 640 - ((t * 0.3) % 640), 40);
      R(g, 0, 214, SW, 26, '0');
      // a little loop of track with Stella riding it
      for (let x = 0; x < SW; x++) { const y = 206 + Math.round(Math.sin((x + t * 1.6) / 40) * 4); R(g, x, y - 1, 1, 1, '7'); R(g, x, y, 1, 1, '8'); R(g, x, y + 1, 1, 1, '9'); if ((x + (t * 1.6 | 0)) % 8 < 2) R(g, x, y + 2, 1, 2, 'e'); }
      const kx = (t * 1.2) % 420 - 50, ky = 206 + Math.round(Math.sin((kx + t * 1.6) / 40) * 4);
      g.save(); g.translate(kx, ky - 7); D.spr(blinkAt(t) ? 'lumi_blink' : 'lumi', -15, -21); D.spr((t >> 2) & 1 ? 'cart1' : 'cart0', -16, -7); g.restore();
      for (let i = 0; i < 3; i++) { const gx = (kx + 60 + i * 26) % 420 - 50, gy = 170 + Math.sin(t / 15 + i) * 8; D.spr((t >> 3) & 1 ? 'sheet1' : 'sheet0', gx, gy - i * 10); }
      if (!this.dotLogo()) R(g, 40, 14, 240, 84, '0');
      this.logo(160, 22);
      // the best scores under the logo and PUSH START further down, over the midway (こあ2 2026-12-19「PUSH STARTの位置は下の方がいいかも」)
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 122, 'x', { a: 'c' });
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 146, 'm', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 226, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 226, '9', { a: 'r', sh: false });
    } else if (S.mode === 'cast') {
      this.nightBack(t);
      D.text('- CAST -', 160, 10, 'x', { a: 'c', s: 2 });
      const rows = [['lumi', 'STELLA', 'GHOST CATCHER - B = LIGHT', 'm', 0], ['sheet0', 'FUWARIN', 'DRIFTS IN WAVES', '7', 200], ['pop0', 'POPCORN', 'FLIES IN A FLOCK - ALL 1000', 'l', 100], ['imp0', 'BOLTON', 'HOPS ON RAILS - LIGHT OR JUMP', 'C', 300], ['peek0', 'PEEKABOO', 'SEEN ONLY IN THE LIGHT', 'x', 500], ['bal0', 'BALLOON', 'DROPS IN FROM ABOVE', 'w', 300]];
      rows.forEach((r, i) => { if (t < 20 + i * 30) return; const y = 33 + i * 25, w = r[0] === 'pop0' ? 4 : r[0] === 'imp0' || r[0] === 'bal0' ? 2 : 0; if (r[0] === 'bal0') { disc(g, 48, y - 5, 4, 'u'); R(g, 46, y - 7, 1, 1, 's'); line(g, 48, y - 1, 48, y + 2, '8'); } D.spr(r[0], 40 + w - (r[0] === 'lumi' ? 4 : 0), y + w - (r[0] === 'lumi' ? 2 : 0)); if (this.ja()) this.jtext(JA.cast[r[1]], 76, y - 6, r[3]); else D.text(r[1], 76, y + 1, r[3]); D.text(r[2], 76, y + 11, '8'); if (r[4]) D.text(String(r[4]), 304, y + 1, '7', { a: 'r' }); });
      // and the faces still to come, only as shadows (こあ 2026-12-15「他にもまだみぬ敵が！？みたいな感じで省略しても良い」)
      if (t > 200) { ['splash0', 'frame0', 'spider0'].forEach((k, i) => { const bob = Math.round(Math.sin(t / 14 + i * 2) * 1.5); D.spr(k, 34 + i * 18, 182 + bob, { tint: '3' }); if (((t >> 4) + i) % 3 === 0) D.text('?', 44 + i * 18, 178 + bob, 'x', { sh: '1' }); });
        if (this.ja()) this.jtext(JA.more, 96, 182, 'x'); else D.text('AND MORE YET UNSEEN...!?', 96, 186, 'x'); }
      if (t > 220) { D.text('CATCH IN ONE BEAM = x2 x4 x8 x16', 160, 212, 'm', { a: 'c' }); D.text('MIND THE BATTERY!', 160, 224, 'l', { a: 'c' }); }
    } else {
      this.nightBack(t);
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'x', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'm', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  /* ---------------- the manor map between stages (こあ 2026-12-15「ステージマップみたいなのを見せる（屋敷を模した物）」) ----
     MOONLIGHT MANOR seen from the front: four floors of four windows, one window for each stage. The ghost train climbs
     the manor on a rail along the ledges (1F left→right, 2F right→left, …, a stair of track up the side between floors).
     A cleared window glows and its ghosts are home again; the stage just cleared lights up as its ghosts fly in, then
     the cart rides on to the next window. A skips. (ST.MAP16: only with the sixteen stages) */
  mapWin(i) {   // the window of stage i (0-15): its centre and its ledge
    const fl = i >> 2, k = i & 3, col = fl & 1 ? 3 - k : k;
    return { x: 82 + col * 52, y: 186 - fl * 34, ly: 199 - fl * 34, fl, col };
  },
  // the cart's way from stage a's window to stage b's (along the ledge, up the stair of track at the side)
  mapPath(a, b) {
    const pts = []; for (let i = a; i <= b; i++) { const w = this.mapWin(i); pts.push([w.x, w.ly]); if (i < b && (i & 3) === 3) { const sx = (w.fl & 1) ? 44 : 276; pts.push([sx, w.ly], [sx, w.ly - 34]); } }
    let len = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
    return { pts, seg, len, at(k) { let d = k * len; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } d -= seg[i]; } return pts[pts.length - 1]; } };
  },
  // the still parts, baked once (こあ 2026-12-16「メタルスラッグレベルの究極の書き込み」「建物の感じも崩していい」): a
  // storm-worn Victorian manor, every board, stone, slate and brick drawn, with the damage of a hundred years: boards torn
  // off to the lath and studs, a corner of the roof caved in on its rafters, a toppled chimney, cracked quoins, rubble and
  // planks at its feet, ivy over the left wing. Behind it the dark park the ghosts ran from, before it the old graveyard.
  // The windows, the ledges the track runs on, the side stairs and the plaques keep their places (mapWin / mapPath).
  bakeMap() {
    const [c, g] = canvas(SW, SH), P = (x, y, k) => { fill(g, k); g.fillRect(x, y, 1, 1); }, rnd = (a, b) => hsh(a * 7 + 3, b * 13 + 5);
    // ---- the sky: night bands, a faint purple veil, stars, the moon with its halo, ragged clouds lit from below
    skyBands(g, 240, ['0', 'I', 'I', 'H']);
    haze(g, 220, 70, 260, 70, 'v', 0.25); haze(g, 90, 110, 240, 50, 'H', 0.35);
    stars(g, 150, 110, 21); stars(g, 100, 40, 33);
    for (const [sx, sy] of [[118, 14], [300, 30], [210, 8]]) { P(sx, sy, '7'); P(sx - 1, sy, '5'); P(sx + 1, sy, '5'); P(sx, sy - 1, '5'); P(sx, sy + 1, '5'); }
    moon(g, 40, 38, 14);
    const cloud = (x0, y0, w, seed, lit) => { for (let i = 0; i < w; i++) { const t = i / w, h = Math.round(Math.sin(t * Math.PI) * (5 + rnd(seed, i >> 3) * 4) + rnd(seed, i) * 1.5); for (let k = 0; k < h; k++) P(x0 + i, y0 - k, k === h - 1 ? lit : k < 2 ? '1' : '2'); P(x0 + i, y0 + 1, 'I'); } };
    cloud(4, 58, 90, 1, '4'); cloud(60, 46, 50, 2, '5'); cloud(236, 26, 80, 3, '3'); cloud(190, 52, 46, 4, '3'); cloud(-10, 74, 60, 5, '3');
    // ---- far off: the dark park (a ferris wheel with spokes broken, a coaster's lift hill), a ruined tower, dead trees
    { const fx = 296, fy = 132, fr = 34; fill(g, '1'); for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180; g.fillRect(Math.round(fx + Math.cos(r) * fr), Math.round(fy + Math.sin(r) * fr), 1, 1); g.fillRect(Math.round(fx + Math.cos(r) * (fr - 3)), Math.round(fy + Math.sin(r) * (fr - 3)), 1, 1); }
      for (let k = 0; k < 16; k++) { if (k === 3 || k === 9) continue; const r = k / 16 * Math.PI * 2; line(g, fx, fy, fx + Math.cos(r) * (k === 12 ? 20 : fr), fy + Math.sin(r) * (k === 12 ? 20 : fr), '1'); if (k % 2 === 0) { const gx = Math.round(fx + Math.cos(r) * fr), gy = Math.round(fy + Math.sin(r) * fr); R(g, gx - 2, gy + 1, 5, 4, '1'); } }
      line(g, fx - 16, 206, fx, fy, '1'); line(g, fx + 16, 206, fx, fy, '1'); line(g, fx - 14, 206, fx, fy + 2, '1'); }
    for (let x = 0; x < 50; x++) { const y = 206 - Math.round(Math.max(0, 50 - Math.abs(x - 18) * 2.2)); P(x, y, '1'); if (x % 6 === 0) line(g, x, y, x, 206, '1'); }   // the coaster's lift hill
    for (let x = 0; x < 50; x += 4) { const y = 206 - Math.round(Math.max(0, 50 - Math.abs(x - 18) * 2.2)); line(g, x, y + 1, x + 4, 206, '1'); }
    { const tx = 262; R(g, tx, 150, 10, 56, '1'); for (let y = 150; y < 156; y++) for (let x = tx; x < tx + 10; x++) if (rnd(x, y) < 0.45) P(x, y - 4, '1'); R(g, tx + 3, 160, 3, 5, 'I'); }
    // ---- the hill, and the trees of the grounds behind the house
    for (let x = 0; x < 320; x++) { const h = 14 + Math.round(Math.sin(x / 37) * 4 + Math.sin(x / 11 + 2) * 2 + rnd(x, 1) * 2); R(g, x, 206 - h, 1, h, 'I'); }
    for (let x = 0; x < 320; x += 6) { const h = 16 + hsh(x, 5) * 18; R(g, x, 206 - h, 7, h, '1'); disc(g, x + 3, 206 - h, 4, '1'); if (hsh(x, 6) < 0.5) disc(g, x + 1, 206 - h - 3, 2, '1'); }
    // a dead tree on each side, its limbs forking out (crows on the left one)
    const limb = (x, y, a, len, w, d) => { const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; for (let i = 0; i <= len; i++) { const t = i / len, px = x + (ex - x) * t + Math.sin(i * 0.7 + d) * 0.6, py = y + (ey - y) * t, ww = Math.max(1, Math.round(w * (1 - t * 0.6))); R(g, px - (ww >> 1), py, ww, 1, '0'); }
      if (d < 4 && len > 5) { limb(ex, ey, a - 0.45 - rnd(d, len) * 0.3, len * 0.68, w * 0.6, d + 1); limb(ex, ey, a + 0.4 + rnd(len, d) * 0.3, len * 0.62, w * 0.6, d + 1); } };
    limb(16, 214, -Math.PI / 2 - 0.08, 46, 6, 0); limb(306, 214, -Math.PI / 2 + 0.1, 40, 5, 0);
    for (const [bx, by] of [[10, 160], [24, 152], [296, 168]]) { R(g, bx - 2, by, 5, 3, '0'); R(g, bx + 2, by - 2, 2, 2, '0'); P(bx + 4, by - 1, 'n'); R(g, bx - 4, by + 1, 2, 1, '0'); P(bx - 1, by + 3, '0'); P(bx + 1, by + 3, '0'); }
    // ---- the house
    const X0 = 54, X1 = 266, Y0 = 64, Y1 = 206, wins = [];
    for (let i = 0; i < 16; i++) { const w = this.mapWin(i); wins.push([w.x - 13, w.y - 26, w.x + 13, w.y + 15], [w.x + 11, w.y - 2, w.x + 27, w.y + 9]); }
    const inWin = (x, y, m) => wins.some(b => x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m);
    R(g, X0 - 1, Y0, X1 - X0 + 2, Y1 - Y0, '1');
    // clapboard siding: 3 px boards, each with its own tone, a lit top edge, a dark lap, joints, knots and grain
    for (let y = Y0 + 1; y < Y1; y++) {
      const b = (y - Y0 - 1) / 3 | 0, r = (y - Y0 - 1) % 3, jx = (b * 37) % 41;
      for (let x = X0; x < X1; x++) {
        const tone = rnd(b, (x + jx) / 41 | 0), joint = (x + jx) % 41 === 0, n = rnd(x, y);
        // moonlight falls from the upper left: the boards' top edges catch it most on the left, least in the far right
        const lit = Math.max(0, 1 - (x - X0) / 230) * 0.55 + (tone < 0.2 ? 0.2 : 0);
        let k = r === 0 ? (n < lit ? 'u' : 'v') : r === 2 ? 'I' : (tone < 0.3 ? 'H' : n < 0.06 ? 'v' : 'H');
        if (r === 1 && tone > 0.8 && n < 0.5) k = 'v'; if (r === 0 && n > 0.97) k = 'w'; if (joint) k = 'I';
        P(x, y, k);
      }
    }
    // weather: dark streaks running down from every ledge and sill, green-black damp along the bottom
    for (let i = 0; i < 70; i++) { const x = X0 + 2 + Math.floor(rnd(i, 50) * (X1 - X0 - 4)), fl = i & 3, y0 = 202 - fl * 34 - 34 + 3, len = 6 + Math.floor(rnd(i, 51) * 18); for (let k = 0; k < len; k++) if (rnd(i, k) < 0.75 - k / len * 0.5) P(x + (k > len / 2 && rnd(k, i) < 0.2 ? 1 : 0), y0 + k, (y0 + k) % 3 === 0 ? 'v' : 'H'); }
    for (let x = X0; x < X1; x++) for (let y = 186; y < 196; y++) if (rnd(x, y + 9) < (y - 186) / 14) P(x, y, (x + y) & 1 ? 'H' : 'j');
    // torn-off boards: holes to the lath and the studs behind, splintered ends, a dark room beyond
    const hole = (hx, hy, hw, hh, seed) => {
      for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) {
        const u = (x - hx) / hw, v = (y - hy) / hh, edge = Math.min(u, 1 - u, v * 1.4, (1 - v) * 1.4) + (rnd(x + seed, y) - 0.5) * 0.18;
        if (edge < 0.04) continue;
        let k = '0'; if ((x - hx + seed) % 9 < 2) k = (x - hx + seed) % 9 === 0 ? 'f' : 'e';   // studs
        else if ((y - hy) % 4 === 1) k = rnd(x, y) < 0.15 ? '0' : (rnd(x >> 2, y) < 0.5 ? 'F' : 'd');   // lath strips
        else if (rnd(x, y + seed) < 0.12) k = 'I';
        P(x, y, k);
      }
      for (let x = hx; x < hx + hw; x++) { const t = (x - hx) / hw; if (rnd(x, seed) < 0.55) { const s = 1 + Math.floor(rnd(seed, x) * 3); for (let k = 0; k < s; k++) P(x, hy + Math.round(Math.sin(t * Math.PI) * -1) + k + Math.round(Math.min(t, 1 - t) * hh * 0.2) - 1, k ? 'u' : 'w'); } }   // splinters on the top edge
      for (let y = hy; y < hy + hh; y += 3) P(hx + 1 + Math.round(Math.sin(y) * 1), y, 'w');
    };
    for (const [hx, hy, hw, hh, s] of [[103, 158, 18, 24, 1], [205, 164, 18, 22, 2], [155, 124, 19, 22, 4], [205, 92, 18, 28, 5], [103, 70, 18, 20, 6], [258, 136, 8, 26, 7], [155, 80, 19, 26, 8], [103, 128, 16, 12, 9]]) hole(hx, hy, hw, hh, s);
    // a hanging board, half torn off, and nails left behind
    for (const [bx, by, a] of [[118, 158, 0.5], [218, 94, -0.6], [64, 128, 0.35]]) { const ex = bx + Math.cos(a + Math.PI / 2) * 16, ey = by + Math.sin(a + Math.PI / 2) * 16; line(g, bx, by, ex, ey, 'v', 3); line(g, bx, by, ex, ey, 'u'); line(g, bx + 2, by, ex + 2, ey, 'I'); P(bx, by, '8'); }
    // planks nailed across two of the holes, crooked
    for (const [hx, hy, hw, hh] of [[103, 158, 18, 24], [205, 92, 18, 28]]) for (const [x0, y0, x1, y1] of [[hx - 2, hy + 4, hx + hw + 2, hy + hh - 6], [hx - 1, hy + hh - 3, hx + hw + 1, hy + 6]]) { line(g, x0, y0, x1, y1, '1', 4); line(g, x0 + 1, y0 + 1, x1 - 1, y1 + 1, 'F', 2); line(g, x0 + 1, y0 + 1, x1 - 1, y1 + 1, 'E'); P(x0 + 2, y0 + 1, '8'); P(x1 - 2, y1 + 1, '8'); }
    // shutters: slatted, one still on both hinges, one hanging by the top one, one fallen askew
    const shutter = (sx, sy, a, flip) => { g.save(); g.translate(sx, sy); g.rotate(a); if (flip) g.scale(-1, 1); R(g, 0, 0, 7, 22, '1'); R(g, 1, 1, 5, 20, 'j'); for (let k = 2; k < 21; k += 2) R(g, 1, k, 5, 1, 'k'); R(g, 1, 1, 1, 20, 'i'); R(g, 1, 10, 5, 1, '1'); g.restore(); };
    { const w9 = this.mapWin(9), w6 = this.mapWin(6), w13 = this.mapWin(13); shutter(w9.x - 19, w9.y - 18, 0, false); shutter(w6.x - 19, w6.y - 19, 0.32, false); shutter(w13.x - 18, w13.y - 16, -0.12, false); }
    // cracks in the siding
    const crack = (x, y, n, s) => { for (let i = 0; i < n; i++) { P(x, y, '0'); if (rnd(i, s) < 0.15 && i > 3) crack(x, y, Math.floor(n / 3), s + i); x += rnd(s, i) < 0.5 ? -1 : 1; y += 1; } };
    crack(150, 66, 20, 1); crack(240, 100, 14, 2); crack(120, 104, 18, 3); crack(176, 138, 16, 4); crack(70, 168, 12, 5);
    // quoins: stone blocks up both corners, chipped, some fallen out to the bricks
    for (const qx of [X0 - 2, X1 - 6]) for (let y = Y0 + 2, i = 0; y < Y1 - 10; y += 9, i++) {
      const w = i & 1 ? 6 : 8, x = qx + (qx < 100 ? 0 : 8 - w);
      if (rnd(qx, i) < 0.18) { for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < w; xx++) P(x + xx, y + yy, (yy % 3 === 2) ? '1' : ((xx + (yy / 3 | 0) * 2) % 5 === 4 ? '1' : rnd(xx, yy + i) < 0.5 ? 'd' : 'e')); continue; }   // the stone is gone: brick behind
      R(g, x, y, w, 8, '1'); R(g, x + 1, y + 1, w - 2, 6, '8'); R(g, x + 1, y + 1, w - 2, 1, 'E'); R(g, x + 1, y + 6, w - 2, 1, '9');
      for (let k = 0; k < 4; k++) P(x + 1 + Math.floor(rnd(i, k) * (w - 2)), y + 2 + Math.floor(rnd(k, i) * 4), '9');
      if (rnd(i, qx) < 0.4) { P(x + (qx < 100 ? 0 : w - 1), y + 1, '1'); P(x + (qx < 100 ? 0 : w - 1), y + 2, '1'); }   // a chip off the edge
    }
    // the cornice under each ledge: dentils, and carved brackets holding the ledge up (where the track runs)
    for (let fl = 0; fl < 4; fl++) { const y = 199 - fl * 34;
      R(g, X0, y + 4, X1 - X0, 1, '1'); for (let x = X0 + 1; x < X1; x += 4) { if (rnd(x, fl) < 0.1) continue; R(g, x, y + 5, 2, 2, 'H'); P(x, y + 5, 'v'); }
      for (let x = 58; x < 266; x += 24) { R(g, x, y + 4, 4, 6, '1'); R(g, x + 1, y + 4, 2, 4, '9'); P(x + 1, y + 4, '8'); R(g, x + 1, y + 8, 2, 1, '1'); }
      g.save(); g.globalAlpha = 0.35; R(g, X0, y + 7, X1 - X0, 3, '0'); g.restore(); }   // the ledge's shadow on the wall
    // ledges (the track runs on them): stone slabs with joints, worn edges
    for (let fl = 0; fl < 4; fl++) { const y = 199 - fl * 34; R(g, 50, y + 1, 220, 3, '1'); R(g, 50, y + 1, 220, 1, 'e'); R(g, 50, y - 1, 220, 2, '9'); R(g, 50, y - 1, 220, 1, '8');
      for (let x = 50; x < 270; x += 18 + Math.floor(rnd(x, fl) * 10)) { P(x, y - 1, '1'); P(x, y, '1'); }
      for (let x = 50; x < 270; x++) if (rnd(x, fl + 40) < 0.07) P(x, y - 1, 'E'); }
    // the stairs of track up the sides: 1F→2F on the right, 2F→3F on the left, 3F→4F on the right (iron, riveted)
    for (let fl = 0; fl < 3; fl++) { const sx = fl & 1 ? 44 : 276, y = 199 - fl * 34; R(g, sx - 2, y - 34, 4, 36, '1'); R(g, sx - 1, y - 33, 2, 34, '9'); P(sx - 1, y - 33, '8'); for (let k = 0; k < 34; k += 4) { R(g, sx - 3, y - k, 6, 1, 'e'); P(sx - 3, y - k, 'F'); } for (let k = 2; k < 34; k += 6) P(sx, y - k, '8');
      R(g, (fl & 1) ? sx : 266, y - 1, 10, 2, '9'); R(g, (fl & 1) ? sx : 266, y - 35, 10, 2, '9'); line(g, (fl & 1) ? sx + 2 : 272, y - 33, (fl & 1) ? sx + 9 : 266, y - 26, '1'); }
    // the foundation: rough stones, moss in the joints, a cellar grate
    for (let y = 196, row = 0; y < 207; y += 5, row++) for (let x = X0 - 2 + (row & 1) * 6, i = 0; x < X1 + 2; i++) { const w = 7 + Math.floor(rnd(i, row) * 6); if (x + w > X1 + 2) break; R(g, x, y, w, 5, '1'); R(g, x + 1, y + 1, w - 2, 3, rnd(i, row + 9) < 0.5 ? '9' : '8'); R(g, x + 1, y + 1, w - 2, 1, rnd(i, 3) < 0.5 ? '8' : 'E'); if (rnd(i, row + 5) < 0.4) P(x + 1 + Math.floor(rnd(row, i) * (w - 2)), y + 4, 'i'); x += w; }
    for (const gx of [96, 216]) { R(g, gx, 198, 12, 7, '1'); for (let k = 1; k < 12; k += 2) R(g, gx + k, 199, 1, 5, '9'); }
    // ---- the roof: a mansard of slates (each one shaded), iron cresting along the ridge, a caved-in corner on the right
    poly(g, [[46, 66], [70, 40], [250, 40], [274, 66]], '1'); poly(g, [[50, 64], [72, 42], [248, 42], [270, 64]], '2');
    for (let y = 43; y < 64; y += 3) { const row = (y - 43) / 3 | 0, l = 72 - (y - 42) * 1.05, r = 248 + (y - 42) * 1.05;
      for (let x = Math.ceil(l) + (row & 1) * 3; x + 5 < r; x += 6) { const n = rnd(x, row); R(g, x, y, 5, 3, n < 0.2 ? 'H' : n < 0.75 ? '2' : '3'); R(g, x, y + 2, 5, 1, '1'); P(x, y, n < 0.5 ? '4' : '3'); if (n > 0.93) { R(g, x, y, 5, 3, 'I'); P(x + 2, y + 1, 'e'); } } }
    for (let x = 72; x < 248; x += 3) { R(g, x, 37, 1, 3, '1'); P(x, 36, (x / 3 | 0) % 3 ? '1' : '9'); } R(g, 70, 39, 180, 1, '9');
    // the caved-in corner: slates gone, the battens and rafters broken, the dark attic and the sky through it
    { const cx0 = 212, cy0 = 42; for (let y = cy0; y < 64; y++) for (let x = cx0; x < 262; x++) { const d = Math.hypot((x - 236) / 22, (y - 52) / 11) + (rnd(x, y) - 0.5) * 0.2; if (d < 1 && x < 248 + (y - 42) * 1.05) P(x, y, d < 0.55 && y < 50 ? (rnd(x, y + 3) < 0.6 ? 'H' : 'I') : '0'); }
      for (const [x0, y0, x1, y1] of [[214, 46, 240, 62], [222, 43, 232, 56], [236, 42, 252, 58], [244, 44, 238, 54], [226, 52, 258, 53]]) { line(g, x0, y0, x1, y1, 'f', 2); line(g, x0, y0, x1, y1, 'e'); }
      for (let x = 216; x < 258; x += 7) { R(g, x, 47 + ((x * 3) % 5), 5, 1, 'F'); }
      for (let k = 0; k < 10; k++) { const sx = 216 + Math.floor(rnd(k, 60) * 44), sy = 44 + Math.floor(rnd(60, k) * 16); R(g, sx, sy, 3, 2, '1'); P(sx, sy, '3'); } }
    // the gables with their round windows (one pane broken)
    for (const gx of [92, 228]) { poly(g, [[gx - 16, 46], [gx, 26], [gx + 16, 46]], '1'); poly(g, [[gx - 13, 45], [gx, 29], [gx + 13, 45]], 'H');
      for (let y = 31; y < 45; y += 3) for (let x = gx - 13; x < gx + 13; x++) if (Math.abs(x - gx) < (y - 29) * 0.82 && rnd(x, y) < 0.8) P(x, y, 'v');
      line(g, gx - 16, 46, gx, 26, '9'); line(g, gx, 26, gx + 16, 46, '9'); for (let k = 0; k < 16; k += 3) { P(gx - 16 + k, 46 - k * 1.25 + 1, '1'); P(gx + 16 - k, 46 - k * 1.25 + 1, '1'); }
      disc(g, gx, 39, 5, '1'); disc(g, gx, 39, 4, 'I'); R(g, gx - 4, 39, 9, 1, '1'); R(g, gx, 35, 1, 9, '1'); P(gx - 2, 37, '4'); P(gx + 2, 41, gx > 200 ? '0' : '3'); if (gx > 200) { P(gx + 1, 40, '0'); P(gx + 3, 40, '0'); P(gx + 2, 42, '0'); }
      R(g, gx - 1, 24, 2, 3, '1'); P(gx, 23, '9'); }
    // chimneys: the left one smoking, the right one broken off, its bricks scattered down the slates
    const brick = (x, y, w, h) => { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const row = yy >> 1, j = (xx + (row & 1) * 2) % 5 === 4 || (yy & 1) === 1; P(x + xx, y + yy, j ? 'f' : rnd(x + xx >> 2, y + yy >> 1) < 0.3 ? 'd' : 'e'); } };
    R(g, 67, 20, 11, 24, '1'); brick(68, 21, 9, 22); R(g, 66, 18, 13, 3, '1'); R(g, 67, 18, 11, 1, '9'); R(g, 68, 15, 3, 3, '1'); R(g, 74, 14, 3, 4, '1');
    R(g, 243, 30, 11, 14, '1'); for (let x = 243; x < 254; x++) { const t = 30 - Math.floor(rnd(x, 70) * 4) - (x < 247 ? 3 : 0); R(g, x, t, 1, 30 - t, '1'); } brick(244, 28, 9, 15);
    for (let x = 243; x < 254; x++) { const t = 27 - Math.floor(rnd(x, 70) * 4) - (x < 247 ? 3 : 0); P(x, t + 1, 'e'); }
    for (const [bx, by] of [[256, 48], [262, 56], [258, 60], [252, 52], [266, 62]]) { R(g, bx, by, 3, 2, 'e'); P(bx, by, 'd'); P(bx + 2, by + 1, 'f'); }
    // gutters along the eaves, sagging on the right, dripping
    R(g, 46, 66, 228, 2, '1'); R(g, 46, 66, 228, 1, '9'); for (let x = 230; x < 274; x++) P(x, 67 + Math.round(Math.sin((x - 230) / 44 * Math.PI) * 2), '9');
    for (const dx of [60, 112, 168, 204, 262]) { P(dx, 69, '4'); P(dx, 71, '4'); }
    // ---- the tower: siding, a crack, the clock (cracked glass, its hands at midnight), a spire of slates, a bent weathervane
    R(g, 142, 14, 36, 54, '1');
    for (let y = 16; y < 66; y++) { const r = (y - 16) % 3; for (let x = 144; x < 176; x++) { const nn = rnd(x, y + 70); P(x, y, r === 0 ? (nn < 0.45 - (x - 144) / 80 ? 'u' : 'v') : r === 2 ? 'I' : nn < 0.07 ? 'v' : 'H'); } }
    for (let y = 16; y < 66; y++) { P(144, y, y % 3 ? 'v' : 'u'); P(175, y, 'I'); P(174, y, 'I'); }
    crack(170, 48, 16, 9);
    poly(g, [[138, 16], [160, -6], [182, 16]], '1'); poly(g, [[141, 15], [160, -3], [179, 15]], '2');
    for (let y = -2; y < 15; y += 3) for (let x = 141; x < 180; x += 4) if (Math.abs(x + 2 - 160) < (y + 4) * 1.0) { R(g, x, y, 3, 2, rnd(x, y) < 0.3 ? '3' : '2'); P(x, y + 2, '1'); }
    R(g, 136, 15, 48, 2, '1'); R(g, 137, 15, 46, 1, '9');
    R(g, 159, -10, 2, 8, '1'); line(g, 160, -8, 166, -10, '8'); R(g, 155, -7, 5, 1, '8'); P(167, -10, '8'); P(166, -11, '8');
    disc(g, 160, 34, 12, '1'); disc(g, 160, 34, 11, '9'); disc(g, 160, 34, 10, 'F'); disc(g, 160, 34, 9, 'E'); disc(g, 160, 34, 8, 'D');
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; R(g, 160 + Math.round(Math.cos(a) * 7), 34 + Math.round(Math.sin(a) * 7), 1, k % 3 ? 1 : 2, '1'); }
    line(g, 160, 34, 159, 28, '1'); line(g, 160, 34, 161, 27, '1'); P(160, 34, 'q');
    line(g, 163, 27, 166, 33, '8'); line(g, 166, 33, 163, 39, '8'); line(g, 166, 33, 168, 36, '8');   // a crack across the glass
    haze(g, 156, 30, 8, 6, '7', 0.5);
    // ---- the porch: steps, columns, a pediment that has slipped, two lanterns
    R(g, 144, 166, 32, 3, '1'); poly(g, [[142, 168], [160, 156], [178, 168]], '1'); poly(g, [[145, 167], [160, 158], [175, 167]], 'H'); line(g, 142, 168, 160, 156, '9'); line(g, 160, 156, 178, 168, '8');
    P(160, 162, 'm'); R(g, 159, 163, 3, 1, 'n');
    for (const px of [146, 172]) { R(g, px - 2, 169, 4, 37, '1'); R(g, px - 1, 169, 2, 37, 'E'); P(px - 1, 169, 'D'); for (let y = 173; y < 204; y += 4) P(px, y, '8'); R(g, px - 2, 169, 4, 2, '9'); }
    R(g, 150, 176, 20, 30, '1'); R(g, 152, 178, 16, 28, 'e'); R(g, 159, 178, 2, 28, 'f'); disc(g, 160, 178, 8, '1'); disc(g, 160, 178, 6, 'e');
    for (const dx of [153, 162]) { R(g, dx, 182, 5, 9, 'f'); R(g, dx + 1, 183, 3, 7, 'd'); R(g, dx, 194, 5, 9, 'f'); R(g, dx + 1, 195, 3, 7, 'd'); }
    R(g, 165, 192, 2, 2, 'm'); P(165, 192, 'l');
    for (let k = 0; k < 4; k++) R(g, 146 - k * 2, 206 + k * 2, 28 + k * 4, 2, k & 1 ? '9' : '8');
    for (const lx of [140, 180]) { R(g, lx - 1, 178, 3, 1, '1'); R(g, lx - 2, 179, 5, 6, '1'); R(g, lx - 1, 180, 3, 4, 'm'); P(lx, 181, 'l'); R(g, lx - 2, 185, 5, 1, '1'); }
    // plaques under the windows with the stage numbers (brass, with screws)
    const prev = D.use(g);
    for (let i = 0; i < 16; i++) { const w = this.mapWin(i), px = w.x + 19; R(g, px - 7, w.y - 1, 14, 9, '1'); R(g, px - 6, w.y, 12, 7, 'F'); R(g, px - 6, w.y, 12, 1, 'E'); P(px - 6, w.y + 6, 'f'); P(px - 5, w.y + 1, 'f'); P(px + 4, w.y + 1, 'f'); D.text(String(i + 1), px + 1, w.y + 1, 'D', { a: 'c' }); }
    D.use(prev);
    // ---- ivy: thick over the left wing, leaves in three greens, lit on their upper left
    const leaf = (x, y, s) => { const n = rnd(x, y + s); R(g, x, y, 3, 2, n < 0.3 ? 'k' : 'j'); P(x + 1, y, n < 0.5 ? 'i' : 'h'); if (n > 0.7) P(x, y, 'g'); P(x + 2, y + 1, 'k'); };
    for (let k = 0; k < 380; k++) { const y = 206 - Math.pow(rnd(k, 1), 0.8) * 150, spread = 4 + (206 - y) * -0.02 + rnd(k, 2) * 14, x = 52 + Math.sin(y / 9) * 3 + rnd(k, 3) * spread; if (inWin(x, y, -2) && rnd(k, 4) < 0.85) continue; leaf(Math.round(x), Math.round(y), k); }
    for (let k = 0; k < 40; k++) { const y = 200 - k * 3.6; P(Math.round(56 + Math.sin(k / 3) * 3), Math.round(y), 'F'); }
    for (let k = 0; k < 60; k++) { const a = k / 59 * Math.PI, x = 160 + Math.cos(a) * 12, y = 178 - Math.sin(a) * 12; leaf(Math.round(x - 1), Math.round(y - 1), k + 900); }
    for (let k = 0; k < 6; k++) { const x = 70 + k * 31 + Math.floor(rnd(k, 8) * 10); for (let y = 68; y < 68 + 6 + rnd(k, 9) * 12; y++) { P(x + Math.round(Math.sin(y / 3)), y, 'j'); if (y % 3 === 0) P(x + 1 + Math.round(Math.sin(y / 3)), y, 'i'); } }   // trailing tendrils from the gutter
    // cobwebs in the corners under the eaves
    for (const [wx, wy, sx] of [[56, 69, 1], [264, 69, -1], [146, 17, 1]]) { g.save(); g.globalAlpha = 0.5; for (let k = 0; k < 4; k++) line(g, wx, wy, wx + sx * (10 - k * 3), wy + k * 3, '8'); for (let r = 3; r < 10; r += 3) for (let k = 0; k < 4; k++) P(Math.round(wx + sx * r * Math.cos(k * 0.4)), Math.round(wy + r * Math.sin(k * 0.4)), '6'); g.restore(); }
    // ---- the ground: the drive of cracked flags up to the steps, rubble and fallen planks at the walls, dead grass
    for (let y = 206; y < 240; y++) for (let x = 0; x < 320; x++) { const n = rnd(x, y); P(x, y, n < 0.08 ? 'j' : n < 0.12 ? 'I' : 'k'); }
    for (let y = 214; y < 240; y++) { const hw = 14 + (y - 214) * 1.1; for (let x = Math.round(160 - hw); x < 160 + hw; x++) { const rowH = 4 + ((y - 214) >> 3), fy = (y - 214) % rowH, fx = Math.floor((x - 160 + hw * 3) / (8 + ((y - 214) >> 2))); P(x, y, fy === 0 || rnd(fx, y / rowH | 0) < 0.02 ? '1' : (rnd(fx, (y - 214) / rowH | 0) < 0.4 ? '9' : '8')); if (rnd(x, y + 5) < 0.04) P(x, y, 'j'); } }
    crack(150, 222, 14, 21); crack(170, 228, 10, 22);
    const rubble = (x0, n, seed) => { for (let k = 0; k < n; k++) { const x = x0 + Math.floor((rnd(k, seed) - 0.5) * 26), y = 212 - Math.floor(rnd(seed, k) * 8) + Math.floor(Math.abs(x - x0) / 5); const w = 2 + Math.floor(rnd(k, seed + 1) * 4); const kind = rnd(k, seed + 2); if (kind < 0.4) { R(g, x, y, w, 2, '1'); R(g, x, y, w - 1, 1, kind < 0.2 ? 'e' : 'd'); } else { R(g, x, y, w, 2, '1'); R(g, x, y, w - 1, 1, kind < 0.7 ? '8' : '9'); } } };
    rubble(66, 40, 1); rubble(256, 46, 2); rubble(224, 20, 3);
    for (const [x0, y0, x1, y1] of [[44, 212, 74, 202], [250, 210, 282, 214], [236, 212, 258, 200]]) { line(g, x0, y0, x1, y1, '1', 3); line(g, x0, y0 - 1, x1, y1 - 1, 'v'); line(g, x0, y0, x1, y1, 'H'); }   // fallen boards
    for (let k = 0; k < 120; k++) { const x = Math.floor(rnd(k, 30) * 320), y = 207 + Math.floor(rnd(30, k) * 30); if (Math.abs(x - 160) < 14 + (y - 214) * 1.1 && y > 213) continue; const h = 2 + Math.floor(rnd(k, 31) * 4); for (let i = 0; i < h; i++) P(x + (i > 1 && k & 1 ? 1 : 0), y - i, i === h - 1 ? 'F' : 'e'); }
    // the graves: headstones of different shapes, tilted and cracked, mossy at the foot
    const stone = (x, y, w, h, shape, tilt) => { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const ox = Math.round(tilt * (h - yy) / h); let inS = true; if (shape === 0 && yy < w / 2) inS = Math.hypot(xx - (w - 1) / 2, yy - w / 2) <= w / 2; if (shape === 1 && yy < 3) inS = Math.abs(xx - (w - 1) / 2) <= yy + 1; if (!inS) continue; const edge = xx === 0 || xx === w - 1 || yy === 0 || (shape === 0 && yy < w / 2 && Math.hypot(xx - (w - 1) / 2, yy - w / 2) > w / 2 - 1); P(x + xx + ox, y + yy, edge ? '1' : xx < 2 ? 'E' : yy > h - 3 && rnd(xx, yy) < 0.5 ? 'i' : rnd(xx + x, yy) < 0.15 ? '9' : '8'); } };
    stone(8, 196, 9, 14, 0, -1); stone(30, 200, 7, 11, 1, 1); stone(286, 197, 9, 13, 0, 1); stone(306, 201, 7, 10, 2, -1); stone(238, 216, 8, 12, 0, 2);
    { const cx = 22, cy = 188; R(g, cx - 1, cy, 3, 18, '1'); R(g, cx, cy + 1, 1, 16, '8'); R(g, cx - 5, cy + 4, 11, 3, '1'); R(g, cx - 4, cy + 5, 9, 1, '8'); }
    // the iron fence: bars with spear tips, rails, stone posts with urns, a few bars bent or gone, the gate open on the drive
    for (let x = 0; x < 320; x += 5) { if (Math.abs(x - 160) < 22) continue; if (rnd(x, 77) < 0.08) continue; const bend = rnd(x, 78) < 0.08 ? 2 : 0; line(g, x, 228, x + bend, 214, '1'); P(x + bend, 213, '1'); P(x + bend - 1, 214, '1'); P(x + bend + 1, 214, '1'); P(x + bend, 212, '9'); }
    for (const y of [218, 225]) { R(g, 0, y, 138, 1, '1'); R(g, 182, y, 138, 1, '1'); }
    for (const px of [0, 136, 182, 318]) { R(g, px - 3, 208, 8, 22, '1'); R(g, px - 2, 209, 6, 21, '9'); R(g, px - 2, 209, 6, 1, 'E'); R(g, px - 2, 209, 1, 20, '8'); disc(g, px + 1, 205, 3, '1'); disc(g, px + 1, 205, 2, '9'); P(px, 204, 'E'); }
    for (const [gx, dir] of [[139, -1], [181, 1]]) for (let k = 0; k < 4; k++) { const x = gx + dir * (6 + k * 3), y0 = 214 + k * 2; line(g, x, y0, x, y0 + 13, '1'); P(x, y0 - 1, '9'); }
    // ground mist, and the moon's cold light over everything from the upper left
    haze(g, 80, 214, 220, 16, '5', 0.28); haze(g, 250, 220, 200, 14, '5', 0.22); haze(g, 160, 236, 320, 12, '4', 0.3);
    g.save(); g.globalCompositeOperation = 'screen'; const ml = g.createRadialGradient(40, 38, 10, 40, 38, 300); ml.addColorStop(0, rgba('5', 0.22)); ml.addColorStop(0.5, rgba('4', 0.08)); ml.addColorStop(1, rgba('4', 0)); g.fillStyle = ml; g.fillRect(0, 0, SW, SH); g.restore();
    return c;
  },
  drawMapWin(g, i, st, t) {
    // st: 0 not yet, 1 the next stage (the ghosts are in there), 2 home again (lit)
    const w = this.mapWin(i), x = w.x, y = w.y, boss = ST.MAP16 && ST.MAP16.boss.includes(i), h = (a, b) => hsh(a + i * 31, b + 7);
    // a stone arch round the window: wedge stones (voussoirs) with a keystone, a boss's painted red; a cracked sill
    R(g, x - 12, y - 14, 24, 29, '1'); disc(g, x, y - 8, 12, '1');
    for (let k = 0; k < 9; k++) { const a0 = Math.PI + k / 9 * Math.PI, a1 = Math.PI + (k + 1) / 9 * Math.PI, c = k === 4 ? (boss ? 'm' : 'E') : boss ? (k & 1 ? 'q' : 'r') : (k & 1 ? '8' : '9');
      fill(g, c); for (let r = 9; r <= 11; r++) for (let a = a0 + 0.04; a < a1 - 0.04; a += 0.05) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 8 + Math.sin(a) * r), 1, 1); }
    if (!boss) { P0(x, y - 20, 'D'); } else P0(x, y - 20, 'l');
    for (const sx of [-12, 10]) for (let yy = y - 8; yy < y + 12; yy += 4) { R(g, x + sx, yy, 2, 3, boss ? (yy & 4 ? 'q' : 'r') : (yy & 4 ? '8' : '9')); P0(x + sx, yy, boss ? 'p' : 'E'); }
    R(g, x - 9, y - 8, 18, 20, '1'); disc(g, x, y - 8, 9, '1');
    function P0(px, py, c) { fill(g, c); g.fillRect(px, py, 1, 1); }
    const glass = (c) => { R(g, x - 8, y - 8, 16, 19, c); disc(g, x, y - 8, 8, c); };
    const sill = () => { R(g, x - 11, y + 11, 22, 3, '1'); R(g, x - 10, y + 11, 20, 1, 'E'); R(g, x - 10, y + 12, 20, 1, '9'); if (h(1, 1) < 0.5) { P0(x - 3 + Math.floor(h(2, 2) * 8), y + 12, '1'); P0(x - 2 + Math.floor(h(2, 2) * 8), y + 13, '1'); } };
    if (st === 2) {
      // warm light pouring out (translucent, added to the night), drawn curtains, a ghost at home
      glow(g, x, y - 2, 30, 'n', 0.42 + 0.04 * Math.sin(t / 9 + i)); glow(g, x, y - 2, 16, 'm', 0.3);
      glass('m'); R(g, x - 8, y + 3, 16, 8, 'n'); disc(g, x, y - 8, 6, 'l'); R(g, x - 6, y - 8, 12, 8, 'l');
      R(g, x - 8, y - 12, 3, 23, 'q'); R(g, x + 5, y - 12, 3, 23, 'q'); R(g, x - 8, y - 12, 1, 23, 'r'); R(g, x + 7, y - 12, 1, 23, 'r'); for (let yy = y - 10; yy < y + 11; yy += 3) { P0(x - 6, yy, 'r'); P0(x + 5, yy, 'r'); }
      R(g, x - 8, y - 14, 16, 2, 'r'); for (let xx = x - 8; xx < x + 8; xx += 2) P0(xx, y - 12, 'q');
      const b = (t >> 4) & 1;
      disc(g, x, y - 1 + b, 4, '7'); R(g, x - 4, y - 1 + b, 9, 6, '7'); R(g, x - 4, y + 5 + b, 2, 1, 'l'); R(g, x, y + 5 + b, 2, 1, 'l'); R(g, x + 3, y + 5 + b, 2, 1, 'l');
      R(g, x - 2, y - 1 + b, 1, 1, '1'); R(g, x + 2, y - 1 + b, 1, 1, '1'); R(g, x - 1, y + 1 + b, 3, 1, 't');
      R(g, x - 1, y + 11, 2, 1, '1'); sill();
    } else {
      // dark panes: the room's gloom, the moon's reflection slanting across, a broken pane or a cobweb here and there
      glass('I'); for (let yy = y - 16; yy < y + 11; yy++) for (let xx = x - 8; xx < x + 8; xx++) if (((xx + yy) & 1) === 0 && h(xx, yy) < 0.35 && (Math.hypot(xx - x, yy - y + 8) < 8 || yy >= y - 8)) P0(xx, yy, '2');
      g.save(); g.beginPath(); g.rect(x - 8, y - 8, 16, 19); g.arc(x, y - 8, 8, Math.PI, 0); g.clip(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.22; fill(g, '5'); g.beginPath(); g.moveTo(x - 8, y + 2); g.lineTo(x - 8, y - 2); g.lineTo(x + 8, y - 14); g.lineTo(x + 8, y - 10); g.fill(); g.restore();
      if (h(3, 3) < 0.3) { const bx = x + (h(4, 4) < 0.5 ? -6 : 2), by = y - 6 + Math.floor(h(5, 5) * 10); for (let k = 0; k < 5; k++) R(g, bx + k, by + Math.abs(k - 2), 1, 5 - Math.abs(k - 2), '0'); }
      if (h(6, 6) < 0.3) { g.save(); g.globalAlpha = 0.5; const cx = h(7, 7) < 0.5 ? x - 8 : x + 7, sx = cx < x ? 1 : -1; for (let k = 0; k < 3; k++) line(g, cx, y + 10, cx + sx * (6 - k * 2), y + 10 - k * 3, '8'); g.restore(); }
      R(g, x - 1, y - 16, 2, 28, '1'); R(g, x - 8, y + 1, 16, 2, '1'); P0(x - 1, y - 16, '9'); P0(x - 8, y + 1, '9');
      if (st === 1) {
        // the ghosts of the next stage peek out
        const on = (t >> 3) & 1; glow(g, x, y - 2, 22, 'u', on ? 0.35 : 0.2); glass(on ? 'u' : 'v'); dither(g, x - 8, y - 4, 16, 14, 'H', i);
        R(g, x - 1, y - 16, 2, 28, '1'); R(g, x - 8, y + 1, 16, 2, '1');
        for (const [ex, ey] of [[-5, -6], [3, 5], [4, -9]]) if (((t + ex * 7) % 50) > 6) { R(g, x + ex, y + ey, 1, 2, 'x'); R(g, x + ex + 2, y + ey, 1, 2, 'x'); }
      }
      sill();
    }
    if (boss && st !== 2) { // a crest over a boss's window: a red star
      const c = st === 1 && (t >> 3) & 1 ? 'm' : 'p'; poly(g, [[x, y - 24], [x + 2, y - 20], [x + 6, y - 20], [x + 3, y - 17], [x + 4, y - 13], [x, y - 15], [x - 4, y - 13], [x - 3, y - 17], [x - 6, y - 20], [x - 2, y - 20]], c);
    }
  },
  // the map screen: done = stages cleared this loop (the window done-1 lights up now), t = frames shown
  drawMap(g, done, t) {
    if (!this._map) this._map = this.bakeMap();
    g.drawImage(this._map, 0, 0);
    // bats wheel round the tower
    for (let k = 0; k < 4; k++) { const a = t / 40 + k * 1.6, bx = 160 + Math.cos(a) * (40 + k * 9), by = 20 + Math.sin(a * 1.3) * 10 + k * 3, f = ((t >> 2) + k) & 1; R(g, bx - 1, by, 3, 2, '1'); R(g, bx - 4, by - (f ? 2 : 0), 3, 1, '1'); R(g, bx + 2, by - (f ? 2 : 0), 3, 1, '1'); }
    const lightAt = 40, rideA = 70, rideB = 150, just = done - 1;
    for (let i = 0; i < 16; i++) {
      const st = i < just || (i === just && t >= lightAt) ? 2 : i === done && t >= rideB ? 1 : (i === done && done === 0) ? 1 : 0;
      this.drawMapWin(g, i, st, t);
    }
    // the ghosts of the stage just cleared fly home into their window, with a flash as it lights
    if (just >= 0 && t < lightAt + 10) {
      const w = this.mapWin(just);
      for (let k = 0; k < 6; k++) { const f = Math.max(0, Math.min(1, (t - k * 4) / 30)); if (f <= 0 || f >= 1) continue; const sx = 160 + (k - 2.5) * 24, sy = 250, px = sx + (w.x - sx) * f, py = sy + (w.y - sy) * f - Math.sin(f * Math.PI) * 30; D.spr((t >> 3) & 1 ? 'sheet1' : 'sheet0', px - 4, py - 4, { s: 0.5 }); }
      if (t >= lightAt && t < lightAt + 10) { g.globalAlpha = 1 - (t - lightAt) / 10; disc(g, w.x, w.y - 2, 16, 'l'); g.globalAlpha = 1; }
    }
    // the cart: rides from the window just cleared to the next one
    const from = Math.max(0, just), to = Math.min(15, done), P = this.mapPath(from, to);
    const k = done === 0 ? 1 : Math.max(0, Math.min(1, (t - rideA) / (rideB - rideA))), e = k * k * (3 - 2 * k), [cx, cy] = P.at(e);
    const bob = k > 0 && k < 1 ? ((t >> 2) & 1) : 0;
    R(g, cx - 6, cy - 6 - bob, 12, 5, '1'); R(g, cx - 5, cy - 5 - bob, 10, 3, 'q'); R(g, cx - 5, cy - 5 - bob, 10, 1, 'p');
    R(g, cx - 4, cy - 1 - bob, 2, 2, '1'); R(g, cx + 2, cy - 1 - bob, 2, 2, '1');
    R(g, cx - 2, cy - 10 - bob, 5, 4, '1'); R(g, cx - 1, cy - 9 - bob, 3, 3, 'G'); R(g, cx - 2, cy - 11 - bob, 6, 2, 'm'); R(g, cx - 4, cy - 9 - bob, 2, 3, 'd');
    if (this.S.lit !== undefined && k >= 1 && (t >> 4) & 1) { g.globalAlpha = 0.5; fill(g, 'l'); g.beginPath(); g.moveTo(cx + 3, cy - 8); g.lineTo(cx + 18, cy - 13); g.lineTo(cx + 18, cy - 3); g.fill(); g.globalAlpha = 1; }
    // the titles
    D.text('MOONLIGHT MANOR', 160, 2, 'm', { a: 'c' });
    if (this.S.round > 1) D.text('ROUND ' + this.S.round, 300, 2, 'x', { a: 'r' });
    if (t >= (done ? rideB : 10)) {
      const d = ST.DEFS[Math.min(done, ST.count - 1)], fl = ['1F', '2F', '3F', '4F'][done >> 2];
      R(g, 40, 228, 240, 12, '1'); D.text(fl + '  STAGE ' + (done + 1) + '  ' + d.name, 160, 230, (t >> 4) & 1 ? 'l' : '7', { a: 'c' });
    }
  },
  drawStory() {
    const S = this.S, pn = this.storyPanel(), t = S.t, sc = pn.sc, g = D.g;
    D.clear('0');
    const B = this.bg('midway');
    S.frame = (S.frame || 0) + 1;
    if (sc === 'park' || sc === 'train' || sc === 'lumi') this.openArt(sc, t, B);
    else if (sc === 'lights' || sc === 'party') {
      g.drawImage(B.sky, 0, -40); S.stage = sc === 'park' ? 0 : 5; this.drawFerris(g, 160, 100);
      g.drawImage(B.mid, -60, 10);
      if (sc !== 'park') { for (let i = 0; i < 30; i++) { const x = (i * 41) % 320, y = 40 + (i * 23) % 100; if ((i + (t >> 3)) % 4) R(g, x, y, 2, 2, 'lmpxC'[i % 5]); } }
      if (sc === 'party') { for (let i = 0; i < 5; i++) D.spr((t >> 3) & 1 ? 'sheet1' : 'sheet0', 40 + i * 56, 120 + Math.sin(t / 15 + i) * 6); D.spr('lumi_cheer', 148, 124); }
    }
    D.rect(8, 170, 304, 60, '0'); D.frame(8, 170, 304, 60, 'x');
    let n = Math.floor(t / 2);
    if (this.ja()) { const L = JA[sc]; n = Math.floor(t / 3); L.forEach((ln, i) => { const v = [...ln].slice(0, Math.max(0, n)).join(''); n -= [...ln].length; if (v) this.jtext(v, 18, 174 + i * 18, i === 0 ? 'x' : '7'); }); }
    else pn.l.forEach((ln, i) => { const v = ln.slice(0, Math.max(0, n)); n -= ln.length; if (v) D.text(v, 18, 178 + i * 14, i === 0 ? 'x' : '7'); });
    if (S.mode === 'opening') D.text('START = SKIP', 312, 232, '9', { a: 'r', sh: false });
  },

  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに」): the dead park at midnight with the
     CLOSED sign swinging on the gate; the old ghost train's lamp flicking on, the cart rattling and racing off with the ghosts
     popping out of it; Stella clicking her flashlight on, the beam scattering ghosts, and riding off after them ---- */
  openArt(sc, t, B) {
    const g = D.g, K = BBCard;
    g.drawImage(B.sky, 0, -40);
    if (sc === 'park') {
      this.S.stage = 0;
      { const fx = 160 - t * 0.1, fr = fx - Math.round(fx); g.save(); g.translate(fr, 0); this.drawFerris(g, Math.round(fx), 100); g.restore(); }   // (a fraction of a dot each frame: it drifts, never hops)
      g.drawImage(B.mid, -60, 10);
      // a lamp that flickers once and dies
      R(g, 60, 70, 2, 80, '2'); R(g, 54, 66, 14, 5, '2'); const fl = t > 90 && t < 120 && ((t * 7) % 11) < 5;
      if (fl) { K.disc(61, 74, 10, 'n'); K.disc(61, 74, 4, 'l'); }
      K.ftext('...', 74, 62, '8', t, 120, 170, { sh: '1', f: 12 });
      // the gate in front: two posts, an arch with the park's name gone dark, the chain and the CLOSED sign swinging in the wind
      R(g, 196, 60, 8, 92, '1'); R(g, 296, 60, 8, 92, '1'); R(g, 192, 52, 116, 10, '1'); R(g, 194, 54, 112, 6, '2');
      D.text('MOONLIGHT LAND', 250, 54, '3', { a: 'c', sh: false });
      for (let x = 204; x < 296; x += 10) R(g, x, 66, 2, 86, '1');
      const sw = Math.sin(t / 18) * 0.25; g.save(); g.translate(250, 98); g.rotate(sw);
      for (let x = -46; x <= 46; x += 4) R(g, x, Math.round(Math.abs(x) * 0.12) - 6, 3, 2, '9');
      R(g, -22, 0, 44, 16, '1'); R(g, -21, 1, 42, 14, 'q'); D.text('CLOSED', 0, 5, 'D', { a: 'c', sh: false }); g.restore();
      K.alpha(K.clamp((Math.abs(Math.sin(t / 18)) - 0.8) / 0.15, 0, 1), () => D.text('CREAK...', 250, 128, '8', { a: 'c', sh: '1' }));
      // leaves and a bat
      for (let i = 0; i < 8; i++) { const x = (i * 47 + t * (0.8 + i * 0.1)) % 340 - 10, y = 30 + (i * 31 + Math.sin(t / 14 + i) * 10) % 120; R(g, x, y, 2, 1, i & 1 ? 'f' : 'e'); }
      { const bx = 340 - (t * 1.4) % 420, by = 40 + Math.sin(t / 6) * 6, w = (t >> 2) & 1; R(g, bx, by, 4, 3, '1'); R(g, bx - 5, by - w * 2, 5, 2, '1'); R(g, bx + 4, by - w * 2, 5, 2, '1'); }
      return;
    }
    if (sc === 'train') {
      // the station: the cart sits dark; its lamp flicks on, it rattles, and away it goes — ghosts popping out as it races off
      g.drawImage(B.mid, -60, 10); K.dith(0, 0, 320, 150, '0', 5, 0);
      this.storyRail(151, 0, SW);
      R(g, 20, 100, 70, 52, '1'); R(g, 22, 102, 66, 48, '2'); for (let i = 0; i < 3; i++) R(g, 28 + i * 20, 112, 12, 16, '0'); R(g, 14, 92, 82, 10, '1'); D.text('GHOST TRAIN', 55, 93, '3', { a: 'c', sh: false });
      const on = t > 20 && !(t < 34 && (t & 4)), go = Math.max(0, t - 60), x = 110 + go * go * 0.03 + go * 0.4, shake = t > 34 && t < 60 ? Math.sin(t * 1.9) * 1.5 : 0;
      if (on && x < 360) this.storyBeam(x + 42, 133, 0, 90, 0.18, 6);
      if (x < 360) { D.spr('cart0', x - 16 + shake, 124 - (shake ? Math.abs(Math.sin(t * 1.3)) * 1.5 : 0), { s: 2 }); if (on) { K.disc(x + 39, 133, 2, 'l'); } }
      if (t > 34 && t < 66) K.pop('RATTLE RATTLE', 140 + shake, 108, '7', t - 34, 32, { sh: '1', squash: 1 });
      // ghosts pop out of the cart one after another and swoop off into the sky
      for (let i = 0; i < 6; i++) {
        const t0 = 64 + i * 12; if (t < t0) continue; const q = t - t0, gx0 = 110 + (t0 - 60) ** 2 * 0.03 + (t0 - 60) * 0.4 + 10;
        const gx = gx0 + q * (0.5 + (i % 3) * 0.3) * (i & 1 ? -1 : 1), gy = 128 - q * 1.2 + Math.sin(q / 8 + i) * 6;
        if (gy > -20) this.ghostAt(gx, gy, t, i);
        if (q < 24) K.pop(i % 2 ? 'BOO!' : 'WHEE!', gx, gy - 12, 'D', q, 24, { sh: '1' });
      }
      if (t > 150) this.midnightGrin(250, 40, Math.min(16, (t - 150) / 3), t);
      return;
    }
    if (sc === 'lumi') {
      // Stella at the gate: CLICK — the flashlight comes on, the beam sweeps, the ghosts in it scatter; she hops into a cart
      // and rides off after them
      g.drawImage(B.mid, -60, 10); K.dith(0, 0, 320, 150, '0', 4, 0);
      this.storyRail(151, 0, SW);
      const ride = Math.max(0, t - 130), cx = 90 + ride * ride * 0.04 + ride * 0.5;
      const a = -0.35 + Math.sin(t / 22) * 0.35, on = t > 20;
      // the ghosts in the dark: they flee as the beam passes over them
      for (let i = 0; i < 5; i++) {
        const hx = 170 + i * 30, hy = 60 + (i * 23) % 70, ang = Math.atan2(hy - 136, hx - 122), hit = on && Math.abs(ang - a) < 0.3;
        const run = on ? Math.min(1, Math.max(0, (t - 30 - i * 15) / 50)) : 0;
        this.ghostAt(hx + run * 140, hy - run * 30, t, i, { lit: hit });
        if (run > 0 && run < 0.4) K.alpha(Math.min(1, run * 12, (0.4 - run) * 10), () => D.text('EEK!', hx + run * 140, hy - 20 - run * 10, 'D', { a: 'c', sh: '1' }));
      }
      if (t < 130) {
        if (on) this.storyBeam(122, 136, a, 220, 0.28, 7);
        D.spr(blinkAt(t + 30) ? 'lumi_full_blink' : 'lumi_full', 80, 96, { s: 2 });
        R(g, 116, 132, 8, 6, '1'); R(g, 117, 133, 6, 4, '8');
        if (t > 18 && t < 44) K.pop('CLICK!', 140, 112, 'm', t - 18, 26, { sh: '1' });
        if (t > 90) K.pop("HERE I COME!", 100, 88 + K.bob(t, 30, 2), 'x', t - 90, 40, { sh: '1' });
        D.spr('cart0', 150, 124, { s: 2 });
      } else {
        this.storyCart(cx + 16, 151, t, { aim: -0.1, beam: 120, roll: true, spr: 'lumi_cheer' });
        if (ride < 50) K.pop('ALL ABOARD!', cx + 20, 100, 'x', ride, 50, { sh: '1' });
      }
      return;
    }
  },

  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.nightBack(t);
    D.text('CONGRATULATIONS!', 160, 38, 'x', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'm', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('lumi_cheer', 148, 190);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  // ---- save support ----
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.L = ST.build(S.stage); ST.setSpeeds(this.L, S.round, S.gm === 'easy'); this.spawnAt(S.cp); S.mode = 'intro'; S.t = 60; },
  canSave() { const m = this.S && this.S.mode; return !this.S.tut && !this.S.bonusRun && (m === 'play' || m === 'intro') && !(this.S.boss && !this.S.boss.dead); },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores'].includes(m); },
  noPause: ['entry', 'select', 'continue', 'opening', 'ending'],
};
BB.add(G);
})();
