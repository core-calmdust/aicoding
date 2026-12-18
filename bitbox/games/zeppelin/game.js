/* IRON ZEPPELIN — a side-scrolling shooter with a ship too big to dodge. claude/bitbox-zeppelin-spec.md.
   The ALBATROSS is a quarter of the screen long and heavy on the lever. Its two turrets fire on their own; holding B drops
   the anchor and turns them toward the lever (all the way round). A fires the broadside when its gauge is full. Hits wear the
   HULL down and knock out the station they land on (upper gun, lower gun, engine): a crewman runs out along the rigging to fix
   it, and a hit there while he works blows him off the ship (he can be caught again under his parachute).
   The bosses live in bosses.js (attached to this object). */
(function () {
'use strict';
const { D, IN, rng } = BB;
const STAGES = window.ZepStages, TRAIN = window.ZepTrain, SC = window.ZepScenery;
const SW = 320, SH = 240, OY = 16, PH = 212;
const RECKEY = 'zeppelin';

/* ---------------- tuning ---------------- */
const SCROLL = 0.5;
const LIVES_MAX = 5;   // extends stop at five ships (こあ 2026-12-12「5機になったらそれ以上増えない」)
// the stage and its tune keep one clock (こあ 2026-12-12「曲の切れ目でちょうど良いタイミングでボスが出るように」): the stage tune
// starts when the camera stands at MUS_CAM, one tick of it to every frame (half a pixel of scroll), so a stage of
// def.bars bars of its tune brings the boss in on that bar line — and a new ship after a miss picks the tune up where the
// camera is, so the meeting still falls on the bar line
const MUS_CAM = 75.5;   // 151 frames of the stage card at half a pixel each
for (const st of STAGES) if (st.bars) st.len = SW + MUS_CAM + st.bars * 8 * window.ZepMusic.songs[st.music].t16;
const ACC = 0.15, VMAX = 1.75, DRAG = 0.86, ANCHOR = 0.8;     // the ship: heavy, but quick enough to slip between shots (was 0.1 / 1.25 / 0.9)
const TURN = 0.09;                                             // turret turn, radians a frame (half a turn ≈ 0.6 s)
const GUN_T = 10, SHELL_V = 5.5;                               // each turret fires every 10 frames (the two alternate)
const HULL_MAX = 100, CREW_MAX = 6, CREW_START = 4;
const BS_T = 8 * 60;                                           // broadside gauge: 8 s to fill
const FIX_T = 210;                                             // a repair: 3.5 s (a little less with crew to spare)
// こあ 2026-12-12「5機以上残して初見で全クリできた、耐久性が高すぎるのもあるかも」: an arcade first run should not see the end —
// hits cost about 40% more, the crew patches the hull at a third of the old speed, pickups mend less, extends come later
// the wait between enemy shots on the way, by stage (bigger = slower). こあ 2026-12-12「道中はそこまで難しくないので、もう少しハードル上げても」: was 1.45 1.2 1.05 1 0.95
// the way to each boss (こあ 2026-12-12「2、3面はもう少し道中が難しくて良い」「4、5ははっきり道中が難しくて良い」): the wait between
// shots shrinks and, from the 2面 on, the shells fly a little faster
// the 2nd round on: the guns of the way fire this much more often, more of the small planes shoot, and twice; their
// return fire comes more often (こあ2 2026-12-14「2周目はもう少し敵が球を多く打つように」)
const LOOP_FIRE = [0.5, 0.55, 0.74, 0.72, 0.76], LOOP_SHOOT = 0.32, LOOP_RET = 0.5;   // (LOOP_FIRE by stage: the early stages fire little, so they gain the most)
// ARCADE's first round holds the 2nd round's extra fire back (こあ2 2026-12-15「1面はやはり難しすぎるので、全体的にもう少し球数を抑えて」
// 「特に1面の開幕はいきなり弾が多すぎて呆気にとられるので、だいぶ抑えて良い」): how much of it is let through, by stage, and the 1面's
// opening, which starts at ARC_OPEN[0] and reaches the stage's share by the time the camera has come ARC_OPEN[1] px (0.5 px a frame)
// …then (こあ2 2026-12-16「AC1週目：少し緩くなりすぎたので、もうちょっとだけ引き締める」) a little more let through: was [0.45, 0.7…], [0.05, 1100]
const ARC_Q = [0.55, 0.8, 0.8, 0.8, 0.8], ARC_OPEN = [0.1, 950];
// ARCADE from its 2nd round: the road a little busier (こあ2 2026-12-16「2週目ももう少し（ボスはいい感じに強いので現状のままでOK）」):
// the wait between shots ×ARC_R2[0] and more of the small planes shoot (+ARC_R2[1]). Bosses do not use fireMul, so they are as they were
const ARC_R2 = [0.9, 0.06];
const STAGE_FIRE = [1.05, 0.86, 0.76, 0.6, 0.54], STAGE_BV = [1, 1.03, 1.06, 1.12, 1.16];
const DMG = { ebul: 6, ebulB: 7, shard: 4, bomb: 14, flak: 8, ram: 7, bolt: 16, big: 12 };

/* ---------------- pixel helpers (palette fills only) ---------------- */
// an ellipse in rows. Each size and colour is filled once into a little canvas and stamped after that (the bullets alone
// took some 700 fills a frame; frame rate, 2026-12-13): the rows land on the same pixels, as long as nothing is turned.
// TURNED is raised wherever the canvas is rotated or scaled round a drawing made of ellipses (the story's ship, the cargo, the brass plate, the cast's corvette)
const ELLS = new Map(); let ELLN = 0, TURNED = 0;
function ellRows(cx, cy, rx, ry, c) { for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01)))); D.rect(cx - w, cy + dy, w * 2 + 1, 1, c); } }
function ell(cx, cy, rx, ry, c) {
  cx = Math.round(cx); cy = Math.round(cy);
  let m = ELLS.get(c); if (!m) ELLS.set(c, m = new Map());
  let m2 = m.get(rx); if (!m2) m.set(rx, m2 = new Map());
  let e = m2.get(ry);
  if (!e) {
    if (++ELLN > 800 || rx > 60 || ry > 60) return ellRows(cx, cy, rx, ry, c);
    const ox = Math.ceil(rx) + 1, oy = Math.ceil(ry) + 1, cv = BB.cv(ox * 2 + 1, oy * 2 + 1);
    const prev = D.use(cv.getContext('2d')); ellRows(ox, oy, rx, ry, c); D.use(prev); m2.set(ry, e = { cv, ox, oy });
  }
  if (TURNED) return ellRows(cx, cy, rx, ry, c);
  D.g.drawImage(e.cv, cx - e.ox, cy - e.oy);
}
const disc = (x, y, r, c) => ell(x, y, r, r, c);
// a disc in a 50% checker of one colour: the soft edge of fire glow and smoke
const PAT = {};
function ddisc(cx, cy, r, c) {
  const g = D.g; if (!PAT[c]) { const cv = BB.cv(2, 2); const x = cv.getContext('2d'); x.fillStyle = BB.PAL[c]; x.fillRect(0, 0, 1, 1); x.fillRect(1, 1, 1, 1); PAT[c] = g.createPattern(cv, 'repeat'); }
  g.fillStyle = PAT[c]; cx = Math.round(cx); cy = Math.round(cy); const R = Math.round(r);
  for (let dy = -R; dy <= R; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); g.fillRect(cx - w, cy + dy, w * 2 + 1, 1); }
}
function ring(cx, cy, r, c, step) { const n = Math.max(12, Math.round(r * 6.3 / (step || 1))); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); } }
function line(x0, y0, x1, y1, c, w) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / (n || 1), y = y0 + (y1 - y0) * i / (n || 1); if (w > 1) D.rect(x - (w >> 1), y - (w >> 1), w, w, c); else D.px(x, y, c); } }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hsh = SC.hsh;
// a fireball, dot by dot (こあ2 2026-12-13「爆発演出もリアルに」): a boiling ball of fire — white-hot in the heart, yellow,
// orange, red at the rim, its edge torn by two octaves of noise that roll upward as it burns — which cools from the outside in
// and turns to smoke, dark below and lit above, that thins away in an ordered dither. Each radius × phase (FB_N steps) ×
// seed is worked out once into a little canvas and stamped after that: one drawImage a fireball, cheaper than the discs.
let FB_WARM = 0;
const FB_N = 20, FB_SEEDS = 4, FBC = new Map(), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const vnoise = (x, y, sd) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hsh(a * 131 + b * 977 + sd * 7919, 3);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
function fireball(R, ph, sd) {
  const key = R * 1000 + ph * 10 + sd; let e = FBC.get(key); if (e) return e;
  const k = ph / (FB_N - 1), o = Math.ceil(R * 1.75) + 2, n = o * 2 + 1, cv = BB.cv(n, n), g = cv.getContext('2d'), im = g.createImageData(n, n), u = new Uint32Array(im.data.buffer);
  const col = c => { const r = BB.RGB[c]; return ((255 << 24) | (r[2] << 16) | (r[1] << 8) | r[0]) >>> 0; };
  const FIRE = ['r', 'o', 'n', 'm', 'l', '7'].map(col), SMK = ['1', '2', '9', '8'].map(col);
  // the ball swells fast, then slowly as it cools; the heat falls away; smoke takes over from the rim inward and finally thins
  const rr = R * (0.42 + 0.7 * (1 - Math.pow(1 - Math.min(1, k * 2.2), 3)) + 0.3 * Math.max(0, k - 0.45));
  const heat = Math.max(0, 1.35 - k * 2.1), fade = Math.max(0, (k - 0.72) / 0.28), sc = 3.2 / Math.max(3, rr), rise = k * 2.2;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const dx = px - o, dy = py - o, d = Math.hypot(dx, dy * 1.08) / rr;
    if (d > 1.6) continue;
    const nz = vnoise(dx * sc + sd * 5.3, dy * sc + rise + sd * 2.1, sd) * 0.65 + vnoise(dx * sc * 2.3 + 9, dy * sc * 2.3 + rise * 1.7, sd + 11) * 0.35;
    const edge = 0.78 + 0.5 * nz - d;   // > 0 inside the torn outline
    if (edge <= 0) continue;
    const b = BAY[(py & 3) * 4 + (px & 3)] / 16;
    if (fade > 0 && b < fade * 1.05) continue;   // the smoke thinning away
    const T = heat * (1 - d * 0.85) + (nz - 0.5) * 0.55 * heat + (edge < 0.12 ? -0.15 : 0);
    let c;
    if (T > 0.08) { const f = Math.min(5.99, T * 6.2) + (b - 0.5) * 0.9; c = FIRE[Math.max(0, Math.min(5, f | 0))]; }
    else {   // smoke: lit from above, sooty below and at the rim
      const lit = 0.55 - dy / (rr * 2.2) + (nz - 0.5) * 0.8 - (edge < 0.1 ? 0.35 : 0) + (b - 0.5) * 0.5;
      c = SMK[lit > 0.75 ? 3 : lit > 0.45 ? 2 : lit > 0.15 ? 1 : 0];
    }
    u[py * n + px] = c;
  }
  g.putImageData(im, 0, 0); e = { cv, o }; FBC.set(key, e); return e;
}
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/* ---------------- the ALBATROSS: geometry (relative to its centre) ---------------- */
// こあ 2026-12-12「今の弾幕密度で今の自機サイズだと弾の回避がほぼ無理」: the ship was drawn about 0.7 times smaller (66×36 with
// fins and turrets, was 92×50), and the part that takes hits is its core — the gasbag inside its outline and the gondola,
// not the fins, the rigging or the gun barrels — so a bullet that grazes the edge goes by, as in a dodging shooter
const ENV_RX = 28, ENV_RY = 9;
const STN = { up: { x: 2, y: -10, r: 8 }, lo: { x: 1, y: 16, r: 7 }, eng: { x: -22, y: 8, r: 8 } };
const GUN = { up: { x: 2, y: -10 }, lo: { x: 1, y: 17 } };
const HATCH = { x: -3, y: 11 };
// the routes a crewman takes from the gondola hatch to each station
const ROUTE = { up: [[-3, 11], [-6, 6], [-4, -1], [-1, -7], [1, -10]], lo: [[-3, 11], [-1, 14], [1, 15]], eng: [[-3, 11], [-10, 10], [-16, 9], [-21, 8]] };
const envHalfW = dy => ENV_RX * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dy) / (ENV_RY + 0.5), 2.4)), 1 / 2.4);
function inShip(dx, dy) {
  if (Math.abs(dy) <= ENV_RY - 2 && Math.abs(dx) <= envHalfW(dy) - 3) return true;       // the gasbag, inside its outline
  if (dx > -11 && dx < 10 && dy > 8 && dy < 14) return true;                              // the gondola
  return Math.hypot(dx - STN.lo.x, dy - STN.lo.y) < 3 || Math.hypot(dx + 22, dy - 8) < 3;   // lower turret, engine pod
}

/* ---------------- texts ---------------- */
const OPENING = [
  { sc: 'fleet', l: ['THE BLACK SQUALL CAME OUT', 'OF THE STORM AND SWALLOWED', 'THE SKY ROUTES.'] },
  { sc: 'dock', l: ['ONE SHIP WAS LEFT IN THE DOCKS:', 'THE IRON-CLAD AIRSHIP', 'ALBATROSS.'] },
  { sc: 'launch', l: ['CAPTAIN VERA HALE, CAST OFF!', '', 'ALL GUNS - FIRE AT WILL!'] },
];
const ENDING = [
  { sc: 'fall', l: ['THE STORMCROWN WENT DOWN', 'BURNING INTO THE CLOUDS.', 'THE SKY ROUTES ARE OPEN.'] },
  { sc: 'home', l: ['THE ALBATROSS SAILS HOME', 'AT DAWN, HER CREW ON DECK.', ''] },
  { sc: 'storm', l: ['BUT FAR ON THE HORIZON...', 'ANOTHER STORM IS GATHERING.', ''] },
];
const BOSSNAME = { thunder: 'THUNDERHEAD', maelstrom: 'MAELSTROM', goliath: 'IRON GOLIATH', hive: 'HIVE MOTHER', crown: 'STORMCROWN' };

/* ---------------- TRAINING ---------------- */
const TUT = [
  { key: 'zTut1', goal: 'kill', n: 5 },     // the guns fire on their own: move and shoot
  { key: 'zTut2', keyT: 'zTut2T', keyP: 'zTut2T', goal: 'aim', n: 3 },   // planes from behind, aim with the twin stick: the mouse (or B + lever) on a PC, the right stick on a pad (keyP) or a touch screen (keyT)
  { key: 'zTut3', keyT: 'zTut3T', keyP: 'zTut3P', goal: 'bside', n: 1 },    // broadside (A or a click; on a pad A, on a touch screen a double tap of the right stick), catch 3 in one
  { key: 'zTut4', goal: 'fix', n: 1 },      // a gun is hit, the crew fixes it: keep fire off that spot
  { key: 'zTut5', goal: 'man', n: 2 },      // catch the airmen
  { key: 'zTut6', goal: 'item', n: 1 },     // the carrier's P crate
];
/* JA */
// the lessons in Japanese (game.lang === 'ja'), drawn on the screen in the 16x16 glyphs of jpfont.js
// (こあ 2026-12-12「トレーニングの言葉はもっとゲームのフォントっぽく」; tools/bitbox-jpfont.py … zeppelin keeps only these characters)
const JA = {
  tutT: { 1: ['後ろから敵機！', '右のスティックを後ろへ向けると', '砲塔が回る。３機落とそう'], 2: ['メーターが満タン。右のスティックを', '２回タップでブロードサイド！', '一度に３機巻き込もう'] },   // on a touch screen (the aim stick)
  tutP: { 1: ['後ろから敵機！', '右のスティックを後ろへ向けると', '砲塔が回る。３機落とそう'], 2: ['メーターが満タン。', '{J}でブロードサイド！', '一度に３機巻き込もう'] },   // with a pad (the right stick aims)
  tut: [
    ['砲塔は自動で撃つ。', '船を動かして５機落とそう'],
    ['後ろから敵機！マウスを後ろへ向けると', '砲塔が回る（{F}＋レバーでも）', '３機落とそう'],
    ['メーターが満タン。', '{J}かクリックでブロードサイド！', '一度に３機巻き込もう'],
    ['上の砲塔が被弾！乗組員が直しに走る', '直るまでそこに弾を当てさせないで'],
    ['飛行士が脱出した！', '船で触れて救助しよう。乗組員が増える'],
    ['補給気球を撃って', 'Ｐの箱を取ろう。砲が強くなる'],
  ],
  // the opening and ending captions (こあ 2026-12-12「OP,EDの字幕は日本語と切り替えられるようにしたい」): same pages as OPENING / ENDING
  op: [
    ['嵐の中から黒い艦隊', 'ブラックスコールが現れ、', '空の航路をのみ込んだ。'],
    ['ドックに残った船は、ただ一隻。', '鋼鉄の飛行船', 'アルバトロス号。'],
    ['艦長ヴェラ・ヘイル、出航！', '', '全砲門、撃ち方はじめ！'],
  ],
  ed: [
    ['ストームクラウンは炎に包まれ', '雲の海へ沈んでいった。', '空の航路は取り戻された。'],
    ['夜明けの空を', 'アルバトロス号が帰っていく。', '甲板には乗組員たちの姿。'],
    ['だが、はるか水平線の向こうで', 'また新たな嵐が', '生まれようとしていた……'],
  ],
};
/* /JA */

/* =====================================================================================================
   enemies. e: x (world), y, vx, vy, hp, t, face, flash, k. E[k]: hp, pts, hit half-size
   ===================================================================================================== */
const KITE_RISE = 80;   // (the boss's kite mines rising into place: e.rise counts down from e.riseN)
const E = {
  gnat: { hp: 1, pts: 100, hw: 8, hh: 4 },
  hornet: { hp: 3, pts: 200, hw: 10, hh: 5 },
  gyro: { hp: 7, pts: 300, hw: 9, hh: 7 },
  kite: { hp: 3, pts: 150, hw: 9, hh: 6 },
  flak: { hp: 8, pts: 400, hw: 9, hh: 6 },
  rock: { hp: 2, pts: 250, hw: 6, hh: 7 },
  corv: { hp: 40, pts: 1500, hw: 30, hh: 10 },
  carr: { hp: 14, pts: 800, hw: 22, hh: 10 },
};

/* ---------------- twin-stick aiming (spec §2) ----------------
   B + lever (anchor and turn) works on every device. Where there is a second stick the turrets can also be aimed while
   the ship keeps moving: a pad's right stick, the mouse over the screen on a PC (the guns follow the pointer, a click is
   the broadside), or a finger dragged on the screen on a phone (a stick that starts where the finger lands). These are
   read here, outside the seeded state; stepPlayer turns the guns toward what they give. */
const TWIN = { mode: null, a: 0, mx: 0, my: 0, t: 0, click: 0, live: 0 };
(function () {
  const el = () => document.getElementById('disp');
  let tid = null, tx = 0, ty = 0;
  const on = () => performance.now() - TWIN.live < 200;   // only while this game is being played
  // the system pointer is hidden over the screen while the guns follow the mouse: the crosshair drawn in the game is the
  // pointer then (こあ 2026-12-12「マウスポインタだけ画面のマウスオーバーしてる時は消えるように」); it comes back off the
  // screen, out of play, and when the pointer goes idle on another control
  const hide = h => { const d = el(); if (d && (d.style.cursor === 'none') !== h) d.style.cursor = h ? 'none' : ''; };
  setInterval(() => hide(on() && TWIN.mode === 'mouse'), 100);
  addEventListener('pointermove', e => {
    const d = el(); if (!d || !on()) { hide(false); return; }
    if (e.pointerType === 'mouse') {
      if (document.body.classList.contains('rot')) return;
      const r = d.getBoundingClientRect(); if (!r.width) return;
      const x = (e.clientX - r.left) / r.width * SW, y = (e.clientY - r.top) / r.height * SH - OY;
      if (x < -20 || x > SW + 20 || y < -40 || y > PH + 40) return;
      TWIN.mode = 'mouse'; TWIN.mx = x; TWIN.my = y; TWIN.t = performance.now();
    } else if (e.pointerId === tid) {
      let dx = e.clientX - tx, dy = e.clientY - ty; if (document.body.classList.contains('rot')) [dx, dy] = [dy, -dx];
      if (dx * dx + dy * dy > 100) { TWIN.mode = 'touch'; TWIN.a = Math.atan2(dy, dx); TWIN.t = performance.now(); }
    }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    const d = el(); if (!d || !on() || !d.contains(e.target)) return;
    if (e.pointerType === 'mouse') { if (TWIN.mode === 'mouse' && e.button === 0) TWIN.click = 1; return; }
    tid = e.pointerId; tx = e.clientX; ty = e.clientY;
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === tid) tid = null; });
})();
// a touch screen in use (as app.js isTouch): there the pad shows the aim stick in B's place while playing (twinTouch)
const touchNow = () => IN.last === 'touch' || matchMedia('(pointer:coarse)').matches;
function readTwin(P) {
  TWIN.live = performance.now();
  // the touch pad's aim stick (app.js, IN.aim2): held, it is read afresh every step
  // the way is eased a little (a thumb's jitter on the glass), and the turn speed follows the push (stepPlayer)
  if (IN.aim2 != null) { TWIN.a = TWIN.mode === 'stick' ? TWIN.a + angDiff(TWIN.a, IN.aim2) * 0.5 : IN.aim2; TWIN.mode = 'stick'; TWIN.t = performance.now(); }
  const ps = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const q of ps) if (q && q.connected && q.axes.length >= 4) {
    const ax = q.axes[2] || 0, ay = q.axes[3] || 0;
    if (ax * ax + ay * ay > 0.16) { TWIN.mode = 'pad'; TWIN.a = Math.atan2(ay, ax); TWIN.t = performance.now(); }
    break;
  }
  if (TWIN.mode === 'mouse') return Math.atan2(TWIN.my - P.y, TWIN.mx - P.x);
  if (TWIN.mode && performance.now() - TWIN.t < 120) return TWIN.a;
  return null;
}

const G = {
  id: RECKEY, name: 'IRON ZEPPELIN', screen: 'yoko', w: SW, h: SH, color: '#f29b1d',
  S: null, music: window.ZepMusic, shipC: null,
  _h: { ell, disc, ring, line, clamp, hsh, angDiff, SW, PH, SCROLL, STAGE_FIRE },

  /* ---------------- app.js contract ---------------- */
  boot() { this.S = this.attractState(); },
  attractState() { return { mode: 'title', t: 0, frame: 0 }; },
  playing() { const m = this.S && this.S.mode; return !!m && !['title', 'cast', 'scores', 'howplay'].includes(m); },
  canSave() { const S = this.S; return !!S && !S.tut && !S.boss && (S.mode === 'play' || S.mode === 'ready'); },
  snapshot() { return JSON.parse(JSON.stringify(this.S)); },
  restore(S) { this.S = S; this.loadStage(false); S.mode = 'ready'; S.t = 0; },
  resumeSong(S) { return this.def().music; },
  saveLabel(S) { return 'STAGE ' + (S.stage + 1) + (S.round > 1 ? ' / ROUND ' + S.round : ''); },
  padLabels: { a: 'zBS', b: 'zAim' },
  // on a touch screen while the ship is flown (こあ2 2026-12-13「スマホ→ツインスティック」, 12-15「左半分で相対移動・右レバーダブルタップで
  // ブロードサイド」): the left half of the screen moves it (no lever drawn), the aim stick turns the guns, a double tap on it
  // fires the broadside (app.js twinCheck). Menus, entry and continue keep the lever, A and B
  twinTouch() { const m = this.S && this.S.mode; return m === 'play' || m === 'ready' || m === 'dying' || m === 'intro' || m === 'clear'; },
  padR: 'a',   // RB / RT / R3 fire the broadside too (こあ 2026-12-12), with the right stick aiming

  howKeys(touch) {
    return touch ? [['☝ L', 'zMoveT'], ['R ◎', 'zTwinS'], ['R ◎ ×2', 'zBST']]
      : [['← → ↑ ↓ / WASD', 'zMoveL'], ['X / Shift + ← → ↑ ↓', 'zAimL'], ['🖱 / R-STICK', 'zTwinM'], ['Z / Space / 🖱 CLICK / R1 R2 R3', 'zBSL'], ['Enter / P / Esc', 'kPause'], ['F', 'kFull']];
  },
  tutNote: 'zTutNote',
  logoAt: [160, 58],
  get cab() { return window.ZEP_CAB || null; },   // cab/cabinet.js loads after this file

  /* ---------------- records ---------------- */
  arcadeCont: true,   // ARCADE continues as NORMAL does (こあ2 2026-12-15; the test mode's warning, service.js)
  boardKey(gm) { return gm === 'arcade' ? RECKEY + '-arcade' : gm === 'easy' ? RECKEY + '-easy' : RECKEY; },
  scores(gm) { if (gm == null) gm = this.S && this.S.gm || 'normal'; const r = BB.load(); return (r.scores && r.scores[this.boardKey(gm)]) || [{ n: 'VRA', s: 60000 }, { n: 'ALB', s: 50000 }, { n: 'IRN', s: 40000 }, { n: 'ZEP', s: 30000 }, { n: 'SKY', s: 25000 }, { n: 'GNT', s: 20000 }, { n: 'HRN', s: 15000 }, { n: 'GYR', s: 10000 }, { n: 'BIT', s: 5000 }, { n: 'BOX', s: 2000 }]; },
  hi(gm) { return this.scores(gm)[0].s; },
  contStock() { const r = BB.load(), n = (r.plays && r.plays[RECKEY]) || 0; return Math.min(2, 1 + Math.floor(n / 3)); },

  /* ---------------- game flow ---------------- */
  selectMode() { const r = BB.load(), g = r.gm && r.gm[RECKEY], fresh = !(r.plays && r.plays[RECKEY]) && !(r.tut && r.tut[RECKEY]); this.S = { mode: 'select', t: 0, frame: 0, sel: fresh ? 3 : g === 'easy' ? 0 : g === 'arcade' ? 2 : 1 }; Chip.play('title'); },
  // the DEBUG MENU (js/debug.js, F3 in a build still being made): any stage, any round; the ending
  dbg: {
    stages() { return STAGES.map(s => s.name); }, rounds: 9, hold: { lives: 'lives', time: 'hull' }, timeWord: 'INFINITE HULL',
    jump(i, o) { const S = this.S; S.tut = null; S.stage = i; if (o.round) S.round = o.round; this.loadStage(true); },
    extra: [{ l: 'ENDING', run(o) { this.newGame(o.mode); const S = this.S; S.stage = STAGES.length - 1; this.loadStage(true); S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.stop(); Chip.play('ending'); } }],
  },
  newGame(gm) {
    gm = gm === 'arcade' || gm === 'easy' ? gm : 'normal';
    const r = BB.load(); r.plays = r.plays || {}; r.plays[RECKEY] = (r.plays[RECKEY] || 0) + 1; r.gm = r.gm || {}; r.gm[RECKEY] = gm; BB.save(r);
    this.S = { mode: 'opening', t: 0, sp: 0, stage: 0, round: 1, score: 0, lives: 3, nextLife: 100000, seed: (Math.random() * 2 ** 32) >>> 0, sid: Date.now(), gm, cont: gm === 'easy' ? 2 : this.contStock(), conts: 0, power: 1, crew: CREW_START, hull: HULL_MAX, frame: 0 }; BB.dipRun(this.S, this.id);   // the operator's DIP settings (core.js)
    this.loadStage(true); this.S.mode = 'opening'; this.S.t = 0;
    Chip.stop(); Chip.play('story');
  },
  def() { return this.S.tut ? TRAIN : STAGES[this.S.stage]; },
  loadStage(fresh) {
    const S = this.S;
    S.cam = 0; S.si = 0; S.en = []; S.shots = []; S.hv = []; S.eb = []; S.items = []; S.men = []; S.fx = []; S.pops = []; S.warn = []; S.bolts = []; S.workers = [];
    S.boss = null; S.bossDone = 0; S.storm = 0; S.spot = 0; S.bside = null; S.flash = 0; S.shake = 0; S.kills = 0; S.hits = 0; S.miss = 0;
    S.st = { up: { hp: 2, broken: 0 }, lo: { hp: 2, broken: 0 }, eng: { hp: 2, broken: 0 } };
    S.P = { x: 96, y: 96, vx: 0, vy: 0, aim: 0, inv: 120, gun: 0, prop: 0, anchor: 0, hitT: 0 };
    S.bs = S.bs == null ? 0.5 : Math.max(S.bs, 0.5); S.hull = S.hull == null ? HULL_MAX : S.hull; if (fresh) S.hull = HULL_MAX;
    S.frame = S.frame || 0; S.stageF = S.frame; S.mode = 'intro'; S.t = 0; S.patch = 0;
    if (S.crew == null) S.crew = CREW_START;
    if (!S.tut) { Chip.stop(); Chip.play('start'); }
  },
  // the music for the moment: the stage's, or the boss's once it has come in (a new ship after a miss goes on with it)
  tune() { const S = this.S, B = S.boss; return !B || S.bossDone ? this.def().music : S.warnT > 0 ? 'warning' : B.k === 'crown' ? 'final' : 'boss'; },
  // the pressure level (こあ 2026-12-12「今の2週目がEASYの難易度くらいで良い」「3週目〜の難易度がNORMALとARCADEにいい」):
  // EASY plays as the old second round, NORMAL and ARCADE as the old third, and each later round adds half a step;
  // then (こあ 2026-12-12「EASYの難易度を今の2周目と同じで良い（つまりNORMALなどはあげて）」) everything one round and a half up again:
  // EASY = the NORMAL second round of #6103, NORMAL and ARCADE one step above it
  // up to the 3rd round played (ARCADE's 2nd) +0.3 a round, then only +0.1 a round, at most +0.5 (no extends, so the later rounds
  // must stay clearable, but still climb: こあ 2026-12-15「打ち止めでいいかも」→「3週目以降も緩やかに難易度が上がる感じに」)
  lv() { const S = this.S, d = this.dRound(); return S.tut ? 0 : (S.gm === 'easy' ? 2.5 : 3.5) + 0.3 * (Math.min(3, d) - 1) + 0.1 * Math.min(5, Math.max(0, d - 3)); },
  // the round the enemies play at: ARCADE starts at the 2nd round's (こあ2 2026-12-15「アーケードモードは、コンティニューはOKにして、
  // 難易度を2周目相当（Pが揃ってない序盤だけやや下げる、ステージの色は1周目）」). The scenery keeps S.round (its colours)
  dRound() { const S = this.S; return (S.round || 1) + (S.gm === 'arcade' ? 1 : 0); },
  // …and its first two stages ease off a little while the guns are not at full power (on top of pRank, all modes)
  arcEase() { const S = this.S; return S.gm === 'arcade' && !S.tut && S.round === 1 && S.stage <= 1 ? this.pRank() : 0; },
  // …and ARCADE's first round lets only part of the 2nd round's extra fire through (ARC_Q; 1 = all of it): fewer small planes shoot and
  // fewer return fire, the pairs become single shots, the waves doubled less often, and a longer wait between shots
  arcQ() { const S = this.S; if (S.gm !== 'arcade' || S.tut || S.round !== 1 || (S.boss && !S.bossDone)) return 1;
    const q = ARC_Q[S.stage]; return S.stage === 0 ? q * Math.min(1, ARC_OPEN[0] + (1 - ARC_OPEN[0]) * S.cam / ARC_OPEN[1]) : q; },   // the rounds add new patterns (loopN), so the pace climbs less
  // a boss's patterns are built to be dodged: the level speeds its shells up only a little (the rest goes into its armour)
  bulletV() { const S = this.S, boss = S.boss && !S.bossDone; return (1 + (boss ? 0.05 : 0.15) * this.lv()) * (S.gm === 'arcade' ? (boss ? 1.05 : 1.1) : 1) * (boss || S.tut ? 1 : STAGE_BV[S.stage]) * [1, 0.98, 0.96][this.arcEase()] * BB.rk(S, 0.05); },   // (× the operator's DIP rank, core.js BB.rk — not pRank, the run's own)
  // the round (こあ 2026-12-12「周回してもボスや敵の弾幕パターンはあまり変わらない？それを入れた方がはっきり難易度上昇を感じる」):
  // from the second round the patterns themselves change — enemies return fire as they fall, more guns join — not only the pace
  loopN() { const S = this.S; return S.tut ? 1 : this.dRound(); },
  bossLock() { const S = this.S, B = S.boss; return B && B.st === 'fight' && S.mode === 'play' && B.lock > 0 ? B.lock : 0; },
  fireMul() { const S = this.S; return (S.gm === 'arcade' ? 0.85 * (S.round >= 2 ? ARC_R2[0] : 1) : 1) / (1 + 0.18 * this.lv()) * STAGE_FIRE[S.stage] * (this.loopN() >= 2 ? LOOP_FIRE[S.stage] : 1) * (S.spot > 0 ? 0.5 : 1) * this.rkMul([1, 1.05, 1.12]) * [1, 1.06, 1.12][this.arcEase()] / (0.4 + 0.6 * this.arcQ()) / BB.rk(S, 0.09); },   // the rank: fewer guns, a little more time between their shots (bosses.js pRank)   // a longer wait between shots early on
  // a hit costs more on NORMAL and ARCADE: the way between the bosses should be tense too (こあ「被弾に大きなダメージがあると良いかも」)
  dmgMul() { const S = this.S; return S.tut ? 1 : S.gm === 'easy' ? 1 : S.gm === 'arcade' ? 1.4 : 1.3; },
  addScore(n, x, y, c) {
    const S = this.S; if (S.tut) return; S.score += n; if (x != null) S.pops.push({ x, y, t: 50, n: String(n), c: c || '7' });
    // at 100000, 300000 and 500000 only: three a game, the continues included (こあ 12-12「1UPは3回まで」)
    if (S.score >= S.nextLife * BB.ext(S) && (S.exts || 0) < 3) { S.exts = (S.exts || 0) + 1; S.nextLife = S.exts < 3 ? S.nextLife + 200000 : Infinity; if (S.lives >= LIVES_MAX) return; S.lives++   /* こあ 12-12「残機増える量が多すぎる。倍のスコアで」 */; Chip.sfx('oneup'); S.pops.push({ x: S.cam + 160, y: 90, t: 80, n: '1UP!', c: 'm' }); }
  },

  /* ================= step ================= */
  step() {
    const S = this.S; S.t++;
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') { S.frame++; return this.stepAttract(); }
    if (S.mode === 'entry') return this.stepEntry();
    if (S.mode === 'select') { S.frame++; return this.stepSelect(); }
    if (S.mode === 'continue') return this.stepContinue();
    if (S.mode === 'gameover') { if (S.t > (S.fin ? 900 : 300) || (S.t > (S.fin ? 150 : 60) && (IN.p('a') || IN.p('st')))) this.afterGame(); return; }
    if (S.mode === 'opening' || S.mode === 'ending') { S.frame++; return this.stepStory(); }
    S.frame++;
    if (S.mode === 'intro') { this.warm(); if (S.t > 150) { S.mode = 'ready'; S.t = 0; } this.stepWorld(false); return; }
    if (S.mode === 'ready') { if (S.t === 1) { const k = this.tune(); Chip.play(k, k === this.def().music && !S.tut ? { at: Math.max(0, Math.round((S.cam - MUS_CAM) * 2)) } : null); } if (S.t > 60) { S.mode = 'play'; S.t = 0; } this.stepWorld(true); return; }
    if (S.mode === 'dying') return this.stepDying();
    if (S.mode === 'clear') return this.stepClear();
    this.stepWorld(true);
  },
  stepWorld(live) {
    const S = this.S, def = this.def();
    const stopAt = def.len - SW;
    if (S.cam < stopAt) S.cam = Math.min(stopAt, S.cam + SCROLL);
    else if (!S.boss && !S.bossDone && def.boss && !S.tut) this.startBoss();
    this.spawn();
    const play = live && S.mode === 'play';
    // the ship answers the lever under the stage card too (こあ 2026-12-12「STAGE看板が出ている最中でも飛行船は動けるように」),
    // but not while a new ship is still flying in from the left edge
    if (play || ((S.mode === 'intro' || S.mode === 'ready') && S.P.x >= 36 && !S.tut)) this.stepPlayer(); else this.drift();
    this.stepGuns(play || (live && S.mode === 'ready'));
    this.stepShots();
    // the broadside comes ready — however the gauge filled (time, a kill, a new ship): a loading clack and a bright double
    // ring that cuts through the guns, BROADSIDE READY! over the ship and the gauge flashing (こあ2 2026-12-13
    // 「READYになったときにわかりやすいような効果音」)
    const rd = S.bs >= 1 && !S.bside;
    if (rd && S.bsRd === false && play) { Chip.sfx('ready'); S.rdT = 40; S.pops.push({ x: S.cam + S.P.x, y: S.P.y - 20, t: 50, n: 'BROADSIDE READY!', c: 'l' }); }
    S.bsRd = rd; if (S.rdT > 0) S.rdT--;
    for (const e of S.en) this.stepEnemy(e);
    S.en = S.en.filter(e => !e.gone);
    if (S.boss) this.stepBoss();
    this.stepBullets(play);
    this.stepItems(play);
    this.stepHazards(play);
    this.stepCrew(play);
    this.stepFx();
    if (play) {
      if (S.P.inv > 0) S.P.inv--;
      if (S.P.hitT > 0) S.P.hitT--;
      // a small plane (or a rocketeer) that runs into the ship
      for (const e of S.en) if (!e.dead && !(e.rise > 0) && e.k !== 'corv' && e.k !== 'carr' && e.k !== 'flak' && this.touches(e)) { this.damage(DMG.ram, e.x, e.y); this.kill(e, false, true); }
      if (S.boss && this.bossRam) this.bossRam();
      if (S.hull <= 0) return this.die();
      if (S.tut) this.stepTut();
    }
  },

  /* ---- the ship ---- */
  stepPlayer() {
    const S = this.S, P = S.P, st = S.st;
    const ix = (IN.h('r') ? 1 : 0) - (IN.h('l') ? 1 : 0), iy = (IN.h('d') ? 1 : 0) - (IN.h('u') ? 1 : 0);
    P.anchor = IN.h('b') ? 1 : 0;
    const tw = this.replaying ? null : readTwin(P);
    let turn = TURN;
    if (P.anchor) {
      // anchored: the ship settles, the lever turns the turrets
      P.vx *= ANCHOR; P.vy *= ANCHOR;
      if (ix || iy) { P.aimT = Math.atan2(iy, ix); if (TWIN.mode === 'mouse') TWIN.mode = null; }
    } else if (tw != null) { P.aimT = tw; turn = TWIN.mode === 'stick' ? TURN * (0.4 + 0.6 * IN.aim2m) : TURN * 1.5; }   // the second stick: aim while moving (the touch stick: a light push turns slowly for fine aim, a full one at B's speed)
    if (!P.anchor) {
      const k = ix && iy ? 0.7071 : 1, mx = VMAX * (st.eng.broken ? 0.55 : 1) * k;
      if (ix) P.vx = clamp(P.vx + ix * ACC, -mx, mx); else P.vx *= DRAG;
      if (iy) P.vy = clamp(P.vy + iy * ACC, -mx, mx); else P.vy *= DRAG;
    }
    if (P.aimT != null) { const d = angDiff(P.aim, P.aimT); P.aim += clamp(d, -turn, turn); if (Math.abs(d) < 0.001) P.aim = P.aimT; }
    if (Math.abs(P.vx) < 0.02) P.vx = 0; if (Math.abs(P.vy) < 0.02) P.vy = 0;
    P.x = clamp(P.x + P.vx, 36, SW - 32); P.y = clamp(P.y + P.vy, 15, PH - 20);
    if (P.x === 36 || P.x === SW - 32) P.vx = 0; if (P.y === 15 || P.y === PH - 20) P.vy = 0;
    P.prop = (P.prop + (st.eng.broken ? 0 : 1 + Math.abs(P.vx) * 0.5)) % 8;
    // the broadside
    const click = TWIN.click; TWIN.click = 0;
    if ((IN.p('a') || click) && S.mode === 'play') { if (S.bs >= 1 && !S.bside) this.broadside(); else Chip.sfx('nope'); }
  },
  // not under control (the stage intro, a new ship coming in): ease to a stop
  drift() { const P = this.S.P; P.vx *= 0.9; P.vy *= 0.9; P.x += P.vx; P.y += P.vy; P.prop = (P.prop + 1) % 8; },
  // the turrets: always firing, the two alternating; a broken turret is silent
  stepGuns(on) {
    const S = this.S, P = S.P;
    if (S.bs < 1 && !S.bside) { S.bs = Math.min(1, S.bs + 1 / (S.tut ? BS_T * 0.65 : BS_T)); }
    if (!on) return;
    P.gun = (P.gun + 1) % GUN_T;
    if (P.gun === 0) this.fire('up'); if (P.gun === GUN_T >> 1) this.fire('lo');
  },
  fire(which) {
    const S = this.S, P = S.P; if (S.st[which].broken) return;
    const g = GUN[which], a = P.aim, ox = S.cam + P.x + g.x + Math.cos(a) * 8, oy = P.y + g.y + Math.sin(a) * 8;
    const put = (da, off) => { const aa = a + da; S.shots.push({ x: ox - Math.sin(a) * off, y: oy + Math.cos(a) * off, vx: Math.cos(aa) * SHELL_V + SCROLL, vy: Math.sin(aa) * SHELL_V, t: 0 }); };
    if (S.power >= 3) { put(0, 0); put(-0.13, 0); put(0.13, 0); }
    else if (S.power === 2) { put(0, -2); put(0, 2); }
    else put(0, 0);
    S.fx.push({ k: 'muz', x: ox, y: oy, t: 4, a });
    Chip.sfx('gun');
  },
  stepShots() {
    const S = this.S;
    for (const s of S.shots) {
      s.x += s.vx; s.y += s.vy; s.t++;
      if (s.x > S.cam + SW + 8 || s.x < S.cam - 8 || s.y < -6 || s.y > PH + 6) { s.dead = 1; continue; }
      for (const e of S.en) {
        const ty = E[e.k]; if (e.dead || e.rise > 0 || Math.abs(e.x - s.x) > ty.hw + 2 || Math.abs(e.y - s.y) > ty.hh + 2) { if (!(e.k === 'kite' && !(e.rise > 0) && Math.abs(e.x - s.x) < 6 && Math.abs(e.y + 22 - s.y) < 6)) continue; }
        s.dead = 1; this.hurt(e, this.pBite(true)); break;
      }
      if (!s.dead && S.boss && this.bossShot(s.x, s.y, this.pBite())) s.dead = 1;
      // flak shells and bombs can be shot: a shell bursts early (away from the ship), a bomb breaks up
      if (!s.dead) for (const b of S.eb) {
        if ((b.k !== 'flak' && b.k !== 'bomb') || b.dead || Math.abs(b.x - s.x) > 5 || Math.abs(b.y - s.y) > 5) continue;
        s.dead = 1; if (b.k === 'flak') b.fuse = b.t; else { b.dead = 1; this.boom(b.x, b.y, 0); this.addScore(50, b.x, b.y - 8, '7'); } break;
      }
    }
    S.shots = S.shots.filter(s => !s.dead);
    // broadside shells: heavy, they burst where they hit or at the end of their run
    for (const h of S.hv) {
      if (h.wait > 0) { h.wait--; if (h.wait === 0) { const P = S.P; h.x = S.cam + P.x + h.ox; h.y = P.y + h.oy; S.fx.push({ k: 'muzB', x: h.x, y: h.y, t: 6, a: h.a }); Chip.sfx('bside'); } continue; }
      h.x += h.vx; h.y += h.vy; h.t++;
      let hit = h.t > h.life;
      if (!hit) for (const e of S.en) { const ty = E[e.k]; if (!e.dead && !(e.rise > 0) && Math.abs(e.x - h.x) < ty.hw + 3 && Math.abs(e.y - h.y) < ty.hh + 3) { hit = true; break; } }
      if (!hit && S.boss && this.bossParts().some(p => Math.hypot(p.x - h.x, p.y - h.y) < p.r + 2)) hit = true;
      if (hit) { h.dead = 1; this.burst(h.x, h.y); }
      if (h.x > S.cam + SW + 20 || h.x < S.cam - 20 || h.y < -20 || h.y > PH + 20) h.dead = 1;
    }
    S.hv = S.hv.filter(h => !h.dead);
    if (S.bside) { S.bside.t++; if (S.bside.t > 80 && !S.hv.length) this.endBroadside(); }
  },
  broadside() {
    const S = this.S, P = S.P, a = P.aim;
    S.bs = 0; S.bside = { t: 0, n: 0 }; S.shake = 8; S.flash = 2;
    // the gun ports along the gondola and the envelope, fired in a ripple
    const ports = [[-10, 12], [-5, 12], [0, 12], [4, 12], [8, 12], [-18, 3], [-11, 4], [-4, 5], [4, 5], [11, 4], [18, 3], [-14, -4], [0, -6], [14, -4]];
    ports.forEach(([ox, oy], i) => {
      const k = i / (ports.length - 1), aa = a + (k - 0.5) * 1.7 + Math.sin(i * 2.3) * 0.05, v = 5.2 + (i % 3) * 0.4;
      S.hv.push({ ox, oy, a: aa, x: 0, y: 0, vx: Math.cos(aa) * v + SCROLL, vy: Math.sin(aa) * v, t: 0, life: 22 + (i % 4) * 3, wait: 1 + i * 2 });
    });
    // the blast blows away the enemy fire around the ship
    const px = S.cam + P.x, py = P.y;
    for (const b of S.eb) if (Math.hypot(b.x - px, b.y - py) < 82) { b.dead = 1; S.fx.push({ k: 'puff', x: b.x, y: b.y, t: 10 }); }
    S.eb = S.eb.filter(b => !b.dead);
    S.pops.push({ x: px, y: py - 30, t: 60, n: 'BROADSIDE!', c: 'l' });
    Chip.sfx('bsFire');
    if (S.tut) S.tut.bsK = 0;
  },
  endBroadside() {
    const S = this.S, v = S.bside; S.bside = null;
    if (S.tut && TUT[S.tut.i].goal === 'bside' && v.n >= 3) S.tut.cnt = 1;
    if (v.n >= 5) { const b = v.n * 500; this.addScore(b, S.cam + 160, 70, 'm'); S.pops.push({ x: S.cam + 160, y: 56, t: 90, n: 'FULL BROADSIDE!', c: 'l' }); Chip.sfx('perfect'); }
  },
  // a heavy shell's burst: hurts everything inside
  burst(x, y) {
    const S = this.S, R = 22;
    S.fx.push({ k: 'flash', x, y, t: 12, r: R }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.random(); S.fx.push({ k: 'chunk', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, t: 14, c: 'lmno'[i % 4] }); }
    for (const e of S.en) { if (e.dead || e.rise > 0) continue; const ty = E[e.k]; if (Math.abs(e.x - x) < R + ty.hw && Math.abs(e.y - y) < R + ty.hh) this.hurt(e, 6, true); }
    if (S.boss) this.bossBurst(x, y, R);
    Chip.sfx('boom');
  },

  /* ---- what hits the ship ---- */
  touches(e) { const S = this.S, P = S.P, ty = E[e.k], dx = e.x - (S.cam + P.x), dy = e.y - P.y; return inShip(dx, dy) || inShip(dx - ty.hw * 0.6, dy) || inShip(dx + ty.hw * 0.6, dy) || inShip(dx, dy - ty.hh * 0.6) || inShip(dx, dy + ty.hh * 0.6); },
  hitsShip(x, y) { const S = this.S, P = S.P; return inShip(x - (S.cam + P.x), y - P.y); },
  // crates and airmen are caught by the whole drawn ship and a little more: only the bullets need the small core
  nearShip(x, y) { const S = this.S, P = S.P, dx = x - (S.cam + P.x), dy = y - P.y; return (Math.abs(dy) <= ENV_RY + 4 && Math.abs(dx) <= envHalfW(Math.min(Math.abs(dy), ENV_RY)) + 5) || (dx > -16 && dx < 15 && dy > 4 && dy < 22); },
  // damage at a point of the ship: the hull, and the station the point is on
  damage(n, wx, wy) {
    const S = this.S, P = S.P; if (P.inv > 0 || S.mode !== 'play') return;
    if (S.bossDone || (S.boss && S.boss.st === 'die')) return;   // the boss is down: nothing touches the ship until the next stage
    if (P.hitT > 0) n = Math.ceil(n / 2);            // a burst of shards landing together does not shred the ship
    S.hull = Math.max(0, S.hull - Math.round(n * this.dmgMul())); P.hitT = 8; S.hits++; S.patch = -180;
    S.fx.push({ k: 'hitF', x: wx, y: wy, t: 8 }); S.shake = Math.max(S.shake, 4); Chip.sfx('hurt');
    const dx = wx - (S.cam + P.x), dy = wy - P.y;
    for (const k in STN) {
      const s = STN[k], st = S.st[k]; if (Math.hypot(dx - s.x, dy - s.y) > s.r) continue;
      const w = S.workers.find(w => w.k === k);
      if (w && w.state === 'fix') { this.blowOff(w); continue; }
      if (st.broken) continue;
      st.hp--; if (st.hp <= 0) this.breakStation(k);
    }
    if (S.tut && TUT[S.tut.i].goal === 'fix' && !S.tut.cnt) S.tut.hurt = 1;
  },
  breakStation(k) {
    const S = this.S, st = S.st[k]; st.broken = 1; st.hp = 0; st.fix = 0;
    Chip.sfx('break'); const P = S.P; S.pops.push({ x: S.cam + P.x + STN[k].x, y: P.y + STN[k].y - 14, t: 70, n: k === 'eng' ? 'ENGINE HIT!' : k === 'up' ? 'UPPER GUN HIT!' : 'LOWER GUN HIT!', c: 'p' });
    for (let i = 0; i < 6; i++) S.fx.push({ k: 'chunk', x: S.cam + P.x + STN[k].x, y: P.y + STN[k].y, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 2, t: 16, c: 'nmo9'[i % 4] });
  },
  // a crewman blown off his station: he falls, opens his parachute, and can be caught again
  blowOff(w) {
    const S = this.S, P = S.P, pos = this.workerPos(w);
    S.workers = S.workers.filter(q => q !== w); S.crew = Math.max(0, S.crew - 1); S.st[w.k].fix = 0;
    S.men.push({ x: S.cam + P.x + pos[0], y: P.y + pos[1], vx: -1.2 + P.vx * 0.5, vy: -1.6, t: 0, fall: 1, nocatch: 80, ours: 1 });
    Chip.sfx('blown'); S.pops.push({ x: S.cam + P.x + pos[0], y: P.y + pos[1] - 10, t: 60, n: 'MAN OVERBOARD!', c: 'p' });
  },
  /* ---- the crew: one man to each broken station, one at a time; spare hands patch the hull ---- */
  stepCrew(live) {
    const S = this.S, P = S.P;
    for (const k of ['up', 'eng', 'lo']) {
      const st = S.st[k];
      if (st.broken && !S.workers.some(w => w.k === k) && S.workers.length < S.crew) S.workers.push({ k, i: 0, p: 0, state: 'walk', t: 0 });
    }
    const spare = S.crew - S.workers.length;
    for (const w of S.workers) {
      w.t++;
      const R = ROUTE[w.k];
      if (w.state === 'walk') {
        const a = R[w.i], b = R[w.i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        w.p += 0.55 / d; if (w.p >= 1) { w.p = 0; w.i++; if (w.i >= R.length - 1) { w.state = 'fix'; w.t = 0; } }
      } else if (w.state === 'fix') {
        const st = S.st[w.k], need = Math.max(120, FIX_T - Math.max(0, spare) * 18)
        st.fix = (st.fix || 0) + 1 / need;
        if (w.t % 14 === 0) { Chip.sfx('wrench'); const pos = this.workerPos(w); S.fx.push({ k: 'spark', x: S.cam + P.x + pos[0] + 3, y: P.y + pos[1] - 2, t: 6 }); }
        if (st.fix >= 1) { st.broken = 0; st.hp = 2; st.fix = 0; w.state = 'back'; w.i = R.length - 1; w.p = 0; Chip.sfx('fixed'); S.pops.push({ x: S.cam + P.x + STN[w.k].x, y: P.y + STN[w.k].y - 12, t: 50, n: 'FIXED!', c: 'C' }); if (S.tut && TUT[S.tut.i].goal === 'fix') S.tut.cnt = 1; }
      } else {
        const a = R[w.i], b = R[w.i - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        w.p += 0.7 / d; if (w.p >= 1) { w.p = 0; w.i--; if (w.i <= 0) w.done = 1; }
      }
    }
    S.workers = S.workers.filter(w => !w.done);
    // patching the hull when nothing is broken
    if (live && S.crew > 0 && !S.workers.length && S.hull < HULL_MAX) { S.patch++; if (S.patch >= 240 - 20 * S.crew) { S.patch = 0; S.hull++; } } else if (S.patch > 0) S.patch = 0;   // spare hands patch faster; a hit stops them a while
  },
  workerPos(w) {
    const R = ROUTE[w.k];
    if (w.state === 'fix') return R[R.length - 1];
    const a = R[w.i], b = w.state === 'back' ? R[Math.max(0, w.i - 1)] : R[Math.min(R.length - 1, w.i + 1)];
    return [a[0] + (b[0] - a[0]) * w.p, a[1] + (b[1] - a[1]) * w.p];
  },

  /* ---- what flies in ---- */
  spawn() {
    const S = this.S, def = this.def(), sp = def.spawn;
    while (S.si < sp.length && sp[S.si][0] <= S.cam) {
      const [x, kind, y, opt] = sp[S.si++];
      this.put(kind, y, opt);
      if (S.gm === 'arcade' && S.si % 5 === 0 && (kind === 'gnW' || kind === 'gyro') && (S.round !== 1 || S.stage > 0 || S.cam > ARC_OPEN[1])) this.put(kind, clamp(y + 40, 40, 170), opt);
    }
  },
  put(kind, y, opt) {
    const S = this.S, wx = S.cam + SW + 16;
    const xs = Math.min(0.85, 0.1 * S.stage + 0.08 * (this.lv() - 2) + (this.loopN() >= 2 ? LOOP_SHOOT * this.arcQ() : 0) + (S.gm === 'arcade' && S.round >= 2 ? ARC_R2[1] : 0) - (this.arcQ() < 1 ? 0.12 * (1 - this.arcQ()) : 0)), sh = c => c || (!S.tut && rng(S) < xs);   // extra gnats that shoot (こあ「道中が簡単なのは敵弾が少ない」)
    const mk = (k, x, yy, o) => { const e = Object.assign({ id: (S.eid = (S.eid || 0) + 1), k, x, y: yy, vx: 0, vy: 0, hp: Math.round(E[k].hp * (k === 'corv' || k === 'carr' ? 1 + 0.25 * this.lv() : 1)), t: 0, face: -1, y0: yy, flash: 0 }, o || {}); S.en.push(e); return e; };
    switch (kind) {
      case 'gnW': for (let i = 0; i < 5; i++) mk('gnat', wx + i * 18, y, { path: 'wave', ph: i * 0.8, shoot: sh(i === 2) }); return;
      case 'gnL': for (let i = 0; i < 5; i++) mk('gnat', wx + i * 20, y, { path: 'loop', loopX: 170 + (y > 110 ? 10 : 0), shoot: sh(i === 0 || i === 4) }); return;
      case 'gnS': for (let i = 0; i < 5; i++) mk('gnat', wx - 60 + i * 22, -12 - i * 12, { path: 'swoop', ty: 70 + i * 16, shoot: sh(i % 2 === 0) }); return;
      case 'gnB': S.warn.push({ y, t: 0, kind: 'gnB' }); Chip.sfx('alert'); return;
      case 'hor': for (let i = 0; i < (opt || 2); i++) mk('hornet', wx + 10 + i * 34, -14 - i * 6, { st: 'in', delay: i * 24 }); return;
      case 'gyro': mk('gyro', wx, y, { hx: opt || 230, st: 'in' }); return;
      case 'kite': mk('kite', wx, y); return;
      case 'flak': mk('flak', wx, SC.groundY(this.def()) - 5, { cd: S.stage >= 2 && !S.tut ? (this.loopN() >= 2 ? 40 : 22) : 70 }); return;   // stages 3–5 open fire sooner
      case 'rock': for (let i = 0; i < (opt || 3); i++) mk('rock', wx + i * 26, y + (i % 2 ? 16 : -16), { ph: i * 1.3 }); return;
      case 'corv': mk('corv', wx + 30, y, { cd: S.stage >= 2 && !S.tut ? (this.loopN() >= 2 ? 48 : 26) : 80 }); return;
      case 'carr': mk('carr', wx + 10, y, { item: opt || 'P' }); return;
      case 'man': S.men.push({ x: S.cam + 200 + (S.si * 37) % 90, y: -22, vx: 0, vy: 0.32, t: 0, fall: 0 }); return;
      case 'bolt': S.bolts.push({ sx: opt || 200, t: 0 }); Chip.sfx('charge'); return;
    }
  },
  stepEnemy(e) {
    const S = this.S, P = S.P, px = S.cam + P.x, fm = this.fireMul(); e.t++;
    if (e.flash > 0) e.flash--;
    const sx = e.x - S.cam, on = sx > 8 && sx < SW - 8;
    // stages 3–5 open fire sooner (こあ2 2026-12-15「3〜5面：敵の弾の撃ち始めがもっと早くて良い（先に殲滅したら弾があまり出ない）」):
    // the first shot comes a few frames after the enemy shows on the screen, not after its timer from the spawn point
    const early = S.stage >= 2 && !S.tut, late = this.loopN() >= 2; if (on) e.ot = (e.ot || 0) + 1;   // (from the 2nd round — and ARCADE — a little
    // later than the 1st: that round already fires more and its small planes shoot twice, and the 1st round's timing on top was too
    // much — こあ2 2026-12-15「2周目もある程度早く打ち始めても良いが、さっきのは強すぎたので方向性はそのままでちょっと抑えて」)
    switch (e.k) {
      case 'gnat': {
        if (e.path === 'wave') { e.vx = -1.25; e.vy = Math.cos(e.t / 16 + e.ph) * 1.2; }
        else if (e.path === 'loop') {
          if (!e.lp && sx < e.loopX) { e.lp = 1; e.la = 0; }
          if (e.lp === 1) { e.la += 0.075; e.vx = -Math.cos(e.la) * 1.6; e.vy = -Math.sin(e.la) * 1.6; if (e.la >= Math.PI * 2) e.lp = 2; } else { e.vx = -1.6; e.vy = 0; }
        } else if (e.path === 'swoop') { e.vx = -0.9; e.vy = e.y < e.ty ? 1.6 : Math.max(0, e.vy - 0.08); if (e.y >= e.ty) e.vx = -1.7; }
        else if (e.path === 'behind') { e.vx = 2.3; e.vy = Math.sin(e.t / 20 + e.ph) * 0.5; }
        e.x += e.vx + (e.path === 'behind' ? 0 : SCROLL * 0.2); e.y += e.vy;
        if (e.shoot && on && (early ? e.ot > (late ? 20 : 10) : e.t > 40) && (e.shot || 0) < (S.stage >= 3 && !S.tut ? 2 : 1) + (this.loopN() >= 2 && this.arcQ() > 0.75 ? 1 : 0) && e.t - (e.lastShot || -99) > 60 && Math.abs(sx - P.x) > 70 && rng(S) < (early && !e.shot ? (late ? 0.05 : 0.1) : 0.03) / fm) { e.shot = (e.shot || 0) + 1; e.lastShot = e.t; if (this.loopN() >= 2 && S.stage < 2 && rng(S) < this.arcQ()) this.spread(e.x, e.y, 2, 0.2, 'ebul', 1); else this.aimed(e.x, e.y, 'ebul', 1); }   // the 2nd round: a pair in the early stages (the later ones already fire hard)
        break;
      }
      case 'hornet': {
        if (e.delay > 0) { e.delay--; e.x += SCROLL; break; }
        if (e.st === 'in') { e.vx = -1.3; e.vy = 0.55; if (e.x - px < 110 && e.y > 10) { e.st = 'dive'; const dx = px - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; e.vx = dx / d * 2.4; e.vy = Math.max(1.2, dy / d * 2.4); Chip.sfx('dive'); } }
        else if (e.st === 'dive') { if (e.y > P.y - 46 || Math.hypot(e.x - px, e.y - P.y) < 62 || e.y > PH - 40) { e.st = 'up'; S.eb.push({ x: e.x, y: e.y + 6, vx: e.vx * 0.45, vy: e.vy * 0.4, k: 'bomb', g: 0.05 * this.bulletV(), t: 0 }); Chip.sfx('drop'); } }
        else { e.vy -= 0.12; e.vx += (-2 - e.vx) * 0.06; }
        e.x += e.vx; e.y += e.vy;
        break;
      }
      case 'gyro': {
        if (e.st === 'in') {
          const tx = S.cam + e.hx; e.x += (tx - e.x) * 0.03 - 0.4; if (Math.abs(tx - e.x) < 4) { e.st = 'hold'; e.ht = 0; }
          if (early && !late && e.ot === 20) { this.spread(e.x - 6, e.y + 2, this.loopN() >= 2 ? 4 : 3, 0.28, 'ebulB', 1); Chip.sfx('pop'); }   // a volley on its way in
        }
        else if (e.st === 'hold') {
          e.x += SCROLL; e.ht++; e.y = e.y0 + Math.sin(e.ht / 30) * 6;
          const per = Math.round(80 * fm); if (e.ht % per === Math.min(early ? (late ? 26 : 14) : 40, per - 1) && on) { this.spread(e.x - 6, e.y + 2, this.loopN() >= 4 ? 5 : this.loopN() >= 2 ? 4 : 3, this.loopN() >= 2 ? 0.25 : 0.28, 'ebulB', 1); Chip.sfx('pop'); }
          if (e.ht > 330) e.st = 'out';
        } else { e.vy -= 0.03; e.y += e.vy; e.x += SCROLL + 0.5; }
        e.rot = (e.rot || 0) + 0.6;
        break;
      }
      case 'kite': e.y = e.y0 + Math.sin(e.t / 50 + e.id) * 5;   // tethered: it stays with the clouds
        // the boss's mines come up out of the cloud sea (こあ2 2026-12-16「パッと出るのではなく下からスルッと」): RISE frames, slowing as
        // they come; see-through and not to be hit (or hit by them) until they are up
        if (e.rise > 0) { e.rise--; const q = 1 - e.rise / (e.riseN || KITE_RISE), u = 1 - (1 - q) ** 3; e.y += (PH + 14 - e.y0) * (1 - u); }
        break;
      case 'flak': {
        if (on && sx < SW - 20) { e.cd--; if (e.cd <= 0) { e.cd = Math.round(150 * fm); this.flakShot(e); if (this.loopN() >= 3) e.cd2 = 24; } if (e.cd2 > 0 && --e.cd2 === 0) this.flakShot(e); }
        e.aim = Math.atan2(P.y - e.y, px - e.x);
        break;
      }
      case 'rock': {
        e.vx = -1.5; const ty = P.y + Math.sin(e.t / 14 + e.ph) * 30; e.vy += clamp(ty - e.y, -1, 1) * 0.05; e.vy = clamp(e.vy, -1.4, 1.4) * 0.98;
        e.x += e.vx; e.y += e.vy; e.face = -1;
        if (on && (early ? e.ot === (late ? 22 : 12) : e.t === 46) && sx > P.x + 40) this.aimed(e.x - 4, e.y, 'ebul', 1.1);
        if (e.t % 3 === 0) S.fx.push({ k: 'smoke', x: e.x + 6, y: e.y + 6, vx: 0.4, vy: 0.3, t: 14, c: '8' });
        break;
      }
      case 'corv': {
        e.x += 0.12; e.y = e.y0 + Math.sin(e.t / 60) * 8;
        if (on && sx < SW - 30 && sx > 30) {
          e.cd--;
          if (e.cd <= 0) { e.cd = Math.round(110 * fm); e.burst = 3; e.bt = 0; }
          if (e.burst > 0 && (e.bt++ % 7) === 0) { const gx = e.x - 16 + (3 - e.burst) * 14; this.aimed(gx, e.y + 10, 'ebul', 1); e.burst--; Chip.sfx('pop'); }
          if (e.t % Math.round(220 * fm) === 120) { this.spread(e.x, e.y - 12, 5, 0.35, 'ebulB', 0.9); }
          if (this.loopN() >= 4 && e.t % Math.round(220 * fm) === 30) { this.radial(e.x, e.y, 10, 'ebul', 0.7, e.t * 0.05); }
        }
        if (e.t % 4 === 0 && e.hp < E.corv.hp * 0.4) S.fx.push({ k: 'smoke', x: e.x + 20, y: e.y - 4, vx: 0.3, vy: -0.3, t: 24, c: '9' });
        break;
      }
      case 'carr': e.x += 0.1; e.y = e.y0 + Math.sin(e.t / 50) * 6; break;
    }
    if (e.k === 'gnat' || e.k === 'hornet' || e.k === 'rock') e.face = e.vx > 0 ? 1 : -1;
    if (e.x < S.cam - 70 || e.x > S.cam + SW + 260 || e.y < -80 || e.y > PH + 60) e.gone = 1;
  },
  aimed(x, y, k, spd) {
    const S = this.S, P = S.P, dx = S.cam + P.x - x, dy = P.y - y, d = Math.hypot(dx, dy) || 1, v = 1.45 * spd * this.bulletV();
    S.eb.push({ x, y, vx: dx / d * v, vy: dy / d * v, k, t: 0 });
  },
  spread(x, y, n, gap, k, spd) {
    const S = this.S, P = S.P, a0 = Math.atan2(P.y - y, S.cam + P.x - x), v = 1.35 * spd * this.bulletV();
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * gap; S.eb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k, t: 0 }); }
  },
  radial(x, y, n, k, spd, a0) { const S = this.S, v = 1.2 * spd * this.bulletV(); for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * Math.PI * 2; S.eb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k, t: 0 }); } },
  // a flak shell: flies toward where the ship is and bursts a little short of it, blinking as it goes
  flakShot(e) {
    const S = this.S, P = S.P, tx = S.cam + P.x + P.vx * 30, ty = P.y + 4, dx = tx - e.x, dy = ty - (e.y - 8), d = Math.hypot(dx, dy) || 1, v = 2.1 * this.bulletV();
    S.eb.push({ x: e.x, y: e.y - 8, vx: dx / d * v, vy: dy / d * v, k: 'flak', t: 0, fuse: Math.max(24, Math.round((d - 46) / v)) });
    e.recoil = 6; Chip.sfx('flak');
  },
  hurt(e, n, byBS) {
    const S = this.S; e.hp -= n; e.flash = 4;
    if (e.hp > 0) { Chip.sfx('hit'); return; }
    this.kill(e, byBS);
  },
  kill(e, byBS, rammed) {
    const S = this.S; if (e.dead) return; e.dead = 1; e.gone = 1; S.kills++;
    let pts = E[e.k].pts;
    if (byBS && S.bside) { const k = ++S.bside.n; pts *= Math.min(8, k); if (k >= 2) S.pops.push({ x: e.x, y: e.y - 18, t: 50, n: 'x' + Math.min(8, k), c: 'l' }); }
    if (!rammed) this.addScore(pts, e.x, e.y - 10, byBS ? 'm' : '7');
    if (!S.bside) S.bs = Math.min(1, S.bs + 0.03);
    const big = e.k === 'corv' || e.k === 'carr' ? 2 : e.k === 'gyro' || e.k === 'kite' || e.k === 'flak' ? 1 : 0;
    this.boom(e.x, e.y, big);
    // the return fire of the later rounds: a slow shot at the ship as it falls (half the small ones in the 2nd round, all of them
    // from the 3rd, a three-way from the 4th); never from close by, never at the edge where it could not be seen coming
    const L = this.loopN(), sx0 = e.x - S.cam;
    if (L >= 2 && !rammed && !S.boss && (e.k === 'gnat' || e.k === 'hornet' || e.k === 'rock') && sx0 > 24 && sx0 < SW - 8 && Math.hypot(sx0 - S.P.x, e.y - S.P.y) > 80 && (rng(S) < (L >= 3 ? 0.7 : LOOP_RET) * [1, 0.9, 0.8][this.arcEase()] * this.arcQ())) {
      // one aimed shot in every round: the three-way from the 4th made the ARCADE 3rd round uncleareable for the bot
      // (こあ 2026-12-15「それ以上難易度向上させてもクリア不可能な場合は打ち止めでいいかも」)
      this.aimed(e.x, e.y, 'ebul', 0.62);
    }
    if (e.k === 'kite') { this.radial(e.x, e.y + 22, 8, 'shard', 0.9, 0.2); S.fx.push({ k: 'flash', x: e.x, y: e.y + 22, t: 12, r: 16 }); }
    if (e.k === 'carr') S.items.push({ k: e.item || 'P', x: e.x, y: e.y + 12, t: 0 });
    if (e.k === 'corv') { S.wrecks = S.wrecks || []; S.fx.push({ k: 'wreck', x: e.x, y: e.y, vx: -0.2, vy: 0.2, t: 120, kind: 'corv' }); }
    if (e.k === 'gnat' || e.k === 'hornet' || e.k === 'gyro') S.fx.push({ k: 'fall', x: e.x, y: e.y, vx: e.vx * 0.4, vy: -0.6, t: 50, spr: e.k === 'gnat' ? 'gnat0' : e.k === 'hornet' ? 'hornet' : 'gyro', flip: e.face > 0 });
    if (S.tut && S.tut.cnt != null) { const L = TUT[S.tut.i]; if (L.goal === 'kill' || (L.goal === 'aim' && e.behind)) S.tut.cnt++; }
  },
  stepBullets(play) {
    const S = this.S;
    for (const b of S.eb) {
      b.t++; if (b.g) b.vy += b.g; b.x += b.vx; b.y += b.vy;
      if (b.k === 'flak' && b.t >= b.fuse) { b.dead = 1; this.radial(b.x, b.y, 6, 'shard', 0.85, b.t * 0.3); S.fx.push({ k: 'flash', x: b.x, y: b.y, t: 10, r: 12 }); Chip.sfx('burst'); continue; }
      if (b.x < S.cam - 12 || b.x > S.cam + SW + 12 || b.y < -12 || b.y > PH + 12) { b.dead = 1; continue; }
      if (play && this.hitsShip(b.x, b.y)) { b.dead = 1; this.damage(DMG[b.k] || 6, b.x, b.y); if (b.k === 'bomb') { S.fx.push({ k: 'flash', x: b.x, y: b.y, t: 12, r: 14 }); Chip.sfx('boom'); } }
    }
    S.eb = S.eb.filter(b => !b.dead);
  },
  /* ---- crates and airmen ---- */
  stepItems(play) {
    const S = this.S, P = S.P;
    if (S.supply > 0 && --S.supply === 0 && S.boss && !S.bossDone) { S.items.push({ k: 'P', x: S.cam + 84, y: -10, t: 0, sup: 1 }); S.pops.push({ x: S.cam + 84, y: 22, t: 70, n: 'SUPPLY!', c: 'p' }); Chip.sfx('drop'); }
    for (const it of S.items) {
      it.t++; it.y += it.sup ? 0.3 : 0.35; it.x += (it.sup ? 0 : SCROLL) + Math.sin(it.t / 20) * 0.3;
      if (play && (this.nearShip(it.x, it.y) || this.nearShip(it.x, it.y - 8))) {
        it.dead = 1;
        if (it.k === 'R') { S.hull = Math.min(HULL_MAX, S.hull + 20); Chip.sfx('repair'); S.pops.push({ x: it.x, y: it.y - 12, t: 60, n: 'REPAIR +20', c: 'C' }); }
        else if (S.power < 3) { S.power++; Chip.sfx('power'); S.pops.push({ x: it.x, y: it.y - 12, t: 60, n: 'POWER UP!', c: 'p' }); }
        else { this.addScore(3000, it.x, it.y - 12, 'm'); Chip.sfx('power'); }
        if (S.tut && TUT[S.tut.i].goal === 'item') S.tut.cnt = 1;
      }
      if (it.y > PH + 20) it.dead = 1;
    }
    S.items = S.items.filter(i => !i.dead);
    for (const m of S.men) {
      m.t++;
      if (m.fall) { m.vy += 0.08; m.vx *= 0.98; if (m.t > 26) { m.fall = 0; m.vy = 0.34; m.vx = 0; } }
      m.x += m.vx + SCROLL + Math.sin(m.t / 24) * 0.25; m.y += m.vy; if (m.nocatch > 0) m.nocatch--;
      if (play && !m.nocatch && !m.fall && (this.nearShip(m.x, m.y + 6) || this.nearShip(m.x, m.y - 4))) {
        m.dead = 1;
        if (S.crew < CREW_MAX) { S.crew++; S.pops.push({ x: m.x, y: m.y - 14, t: 60, n: 'CREW +1', c: 'x' }); } else { S.hull = Math.min(HULL_MAX, S.hull + 10); S.pops.push({ x: m.x, y: m.y - 14, t: 60, n: 'HULL +10', c: 'C' }); }
        this.addScore(500, m.x, m.y - 4, 'x'); Chip.sfx('rescue');
        if (S.tut && TUT[S.tut.i].goal === 'man') S.tut.cnt++;
      }
      if (m.y > PH + 24) m.dead = 1;
    }
    S.men = S.men.filter(m => !m.dead);
  },
  /* ---- warnings from behind, lightning, searchlights ---- */
  stepHazards(play) {
    const S = this.S, P = S.P, def = this.def();
    for (const w of S.warn) {
      w.t++; if (w.t === 36) Chip.sfx('alert');   // the second call, as they close
      if (w.t === 70) { for (let i = 0; i < 4; i++) S.en.push({ id: (S.eid = (S.eid || 0) + 1), k: 'gnat', x: S.cam - 24 - i * 22, y: w.y + (i % 2 ? 10 : -10), vx: 2.3, vy: 0, hp: 1, t: 0, face: 1, y0: w.y, flash: 0, path: 'behind', ph: i, behind: 1, shoot: i === 1 }); w.done = 1; }
    }
    S.warn = S.warn.filter(w => !w.done);
    for (const b of S.bolts) {
      b.t++;
      if (b.t === 70) { S.storm = 8; S.shake = 6; Chip.sfx('thunder'); b.path = []; let x = b.sx; for (let y = 0; y < PH; y += 6) { b.path.push([x, y]); x = clamp(x + (Math.random() - 0.5) * 10, b.sx - 7, b.sx + 7); } }   // it forks about, but stays in the warned column
      if (b.t >= 70 && b.t < 84 && play && Math.abs(P.x - (b.path && b.path[clamp(Math.round(P.y / 6), 0, b.path.length - 1)] || [b.sx])[0]) < ENV_RX - 4) {
        if (!b.hit) { b.hit = 1; this.damage(DMG.bolt, S.cam + b.sx, P.y); }
      }
      if (b.t > 90) b.done = 1;
    }
    S.bolts = S.bolts.filter(b => !b.done);
    // the sky lights up now and then in the storm
    if (def.theme === 'storm' && !S.tut && S.frame % 431 === 200) S.storm = 5;
    if (S.storm > 0) S.storm--;
    // the searchlights of the armada
    if (def.theme === 'night' && play) {
      for (const bm of SC.beams(def, S.cam, S.frame)) {
        const dx = P.x - bm.x, dy = P.y - bm.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        if (d < 260 && Math.abs(angDiff(bm.a, a)) < bm.w + 0.06) {
          // caught in a searchlight (こあ 2026-12-12「SPOTTED のデメリットがよくわからない」): every gun in sight answers at once
          // with an aimed volley, and for the next 3 s the whole armada fires twice as often (fireMul) — a red frame, a
          // siren and the HUD say so the whole time
          if (S.spot <= 0) {
            Chip.sfx('alert'); S.pops.push({ x: S.cam + P.x, y: P.y - 26, t: 60, n: 'SPOTTED!', c: 'p' });
            for (const e of S.en) if (!e.dead && e.x > S.cam + 8 && e.x < S.cam + SW - 8 && e.y > 4 && e.y < PH - 4) this.aimed(e.x, e.y, 'ebul', 1.05);
          }
          S.spot = 180;
        }
      }
    }
    if (S.spot > 0) { S.spot--; if (S.spot % 45 === 44) Chip.sfx('alert'); }
  },
  /* ---- effects ---- */
  // an explosion in stages (こあ 2026-12-12「爆発エフェクトをもっとリアルな感じにしたい」): a white flash; a cluster of fireballs
  // that bloom one after another (white-hot core, yellow, orange, red), each lit from above with a darker rim, and cool into
  // billowing smoke that rises and drifts; embers flung out on arcs, falling and fading through orange to red with a short
  // trail; dark debris tumbling down; on the big ones a pressure ring, and the smoke lingers longer
  boom(x, y, big) {
    const S = this.S, R = big === 2 ? 1.9 : big ? 1.35 : 1, rnd = Math.random;
    S.fx.push({ k: 'flash', x, y, t: big ? 8 : 6, r: big === 2 ? 30 : big ? 18 : 11 });
    if (big) S.fx.push({ k: 'shock', x, y, t: big === 2 ? 16 : 11, L: big === 2 ? 16 : 11, r: big === 2 ? 46 : 26 });
    // fireballs are the costly part to draw: past ~28 at once (a boss going down) each new blast gets fewer (BITBOX heat)
    let live = 0; for (const f of S.fx) if (f.k === 'fb') live++;
    const np = Math.max(1, Math.min(big === 2 ? 7 : big ? 5 : 3, 28 - live));
    for (let i = 0; i < np; i++) {
      const a = rnd() * Math.PI * 2, d = i ? (3 + rnd() * 7) * R : 0, L = Math.round((30 + rnd() * 16) * (big ? 1.25 : 1));
      S.fx.push({ k: 'fb', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, vx: Math.cos(a) * 0.22 * R, vy: Math.sin(a) * 0.18 * R - 0.12, t: L + i * 3, L, dl: i * 3,
        r: (i ? 4.5 + rnd() * 3 : 6.5) * R, s: rnd() * 6.3, sd: rnd() * FB_SEEDS | 0 });
    }
    const ne = big === 2 ? 16 : big ? 10 : 6;
    for (let i = 0; i < ne; i++) { const a = rnd() * Math.PI * 2, v = (0.9 + rnd() * 1.6) * (big ? 1.3 : 1); S.fx.push({ k: 'ember', x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.8, t: 24 + (rnd() * 16 | 0), L: 40 }); }
    for (let i = 0; i < (big === 2 ? 5 : big ? 3 : 1); i++) { const a = rnd() * Math.PI * 2, v = 0.8 + rnd() * 1.2; S.fx.push({ k: 'deb', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t: 40, sz: 1 + (rnd() * 2 | 0), sp: rnd() }); }
    Chip.sfx(big === 2 ? 'boomL' : 'boom'); if (big === 2) S.shake = 10;
  },
  stepFx() {
    const S = this.S;
    for (const f of S.fx) {
      f.t--; if (f.vx != null) { f.x += f.vx; f.y += f.vy; }
      if (f.k === 'chunk') { f.vx *= 0.93; f.vy = f.vy * 0.93 + 0.05; }
      if (f.k === 'smoke') { f.vx *= 0.97; f.x += SCROLL * 0.6; }
      if (f.k === 'fb') { const age = f.L - f.t; f.vx *= 0.94; f.vy = f.vy * 0.94 - (age > f.L * 0.45 ? 0.012 : 0); f.x += SCROLL * 0.5; }
      if (f.k === 'ember') { f.px = f.x - f.vx; f.py = f.y - f.vy; f.vx *= 0.96; f.vy = f.vy * 0.96 + 0.07; }
      if (f.k === 'deb') { f.vx *= 0.985; f.vy += 0.09; f.tx = f.x - f.vx * 2; f.ty = f.y - f.vy * 2; }
      if (f.k === 'fall') { f.vy += 0.07; if (f.t % 4 === 0) S.fx.push({ k: 'smoke', x: f.x, y: f.y, vx: 0, vy: -0.2, t: 20, c: '9' }); }
      if (f.k === 'wreck') { f.vy += 0.015; if (f.t % 5 === 0) { S.fx.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 40, y: f.y - 6, vx: 0, vy: -0.3, t: 30, c: '9' }); } if (f.t % 18 === 0) this.boom(f.x + (Math.random() - 0.5) * 40, f.y, 0); }
    }
    S.fx = S.fx.filter(f => f.t > 0);
    for (const p of S.pops) { p.t--; p.y -= p.t > 30 ? 0.4 : 0; }
    S.pops = S.pops.filter(p => p.t > 0);
    if (S.shake > 0) S.shake--; if (S.flash > 0) S.flash--;
    // smoke from a broken station, fire when the hull is low
    const P = S.P;
    if (P && S.mode !== 'clear') {
      for (const k in STN) if (S.st[k].broken && S.frame % 6 === 0) S.fx.push({ k: 'smoke', x: S.cam + P.x + STN[k].x, y: P.y + STN[k].y - 2, vx: -0.6, vy: -0.4, t: 34, c: k === 'eng' ? '1' : '9' });
      if (S.hull < 35 && S.frame % 9 === 0 && S.mode === 'play') S.fx.push({ k: 'fire', x: S.cam + P.x - 16 + Math.random() * 30, y: P.y - 5 + Math.random() * 8, vx: -0.5, vy: -0.5, t: 16 });
    }
  },
  /* ---- losing the ship ---- */
  die() {
    const S = this.S; S.mode = 'dying'; S.t = 0; S.hull = 0;
    Chip.stop(); Chip.sfx('die'); S.bside = null; S.hv = [];
    // a ship lost at the boss gives it time to patch itself (こあ 2026-12-12「ボスで一機落としたらボスのHPがいくらか回復するように」):
    // a fifth of its whole armour back, into the parts still standing (what was shot away stays gone)
    const B = S.boss;
    if (B && !S.bossDone && B.st === 'fight' && !S.tut) {
      let h = Math.round(B.max * 0.2);
      for (const p of B.parts) if (p.hp > 0 && h > 0) { const a = Math.min(p.max - p.hp, h); p.hp += a; h -= a; }
      this.bossSum(); S.pops.push({ x: S.cam + B.sx, y: Math.max(20, B.sy - 34), t: 110, n: 'REPAIRED', c: 'p' });
    }
  },
  stepDying() {
    const S = this.S, P = S.P; S.frame++;
    this.stepWorld(false);
    P.y += 0.25 + S.t * 0.012; P.x -= 0.3; P.tilt = Math.min(0.45, S.t * 0.004);
    if (S.t % 7 === 0) this.boom(S.cam + P.x + (Math.random() - 0.5) * 70, P.y + (Math.random() - 0.5) * 20, S.t % 21 === 0 ? 2 : 1);
    if (S.t === 40) Chip.play('miss');
    if (S.t === 170) {
      if (S.tut) { this.respawn(); S.mode = 'ready'; S.t = 30; return; }
      S.lives--; S.miss = (S.miss || 0) + 1;
      if (S.lives <= 0) {
        if (S.cont > 0 && S.round === 1) { S.mode = 'continue'; S.t = 0; Chip.play('cont'); return; }   // no continues from the second loop on (こあ 12-12)
        S.mode = 'gameover'; S.t = 0; Chip.play('over'); return;
      }
      this.respawn(); S.mode = 'ready'; S.t = 0;
    }
  },
  respawn() {
    const S = this.S, P = S.P;
    Object.assign(P, { x: -50, y: 96, vx: 2.6, vy: 0, inv: 170, tilt: 0, hitT: 0 });
    S.hull = HULL_MAX; S.crew = Math.max(S.crew, CREW_START); S.workers = []; S.eb = [];
    S.st = { up: { hp: 2, broken: 0 }, lo: { hp: 2, broken: 0 }, eng: { hp: 2, broken: 0 } };
    S.power = Math.max(1, S.power - 1); S.bs = 1;
    // a ship lost at the boss: the crew's supply chute follows the new ship in with a power-up (one for every ship lost there)
    if (S.boss && !S.bossDone && S.boss.st === 'fight' && !S.tut && S.power < 3) S.supply = 150;
  },
  stepContinue() {
    const S = this.S, n = 9 - Math.floor(S.t / 60);
    if (S.cs == null) S.cs = 0;
    if (S.t > 20 && (IN.p('l') || IN.p('r') || IN.p('u') || IN.p('d'))) { S.cs ^= 1; Chip.sfx('move'); }
    if (S.t > 30 && (IN.p('a') || IN.p('st'))) {
      if (S.cs === 0) { S.cont--; S.conts++; S.lives = S.lv0 || 3; S.score = 0; S.nextLife = (S.exts || 0) < 3 ? 100000 + 200000 * (S.exts || 0) : Infinity; S.cs = null; Chip.sfx('coin'); this.respawn(); S.power = 1; S.crew = CREW_START; S.mode = 'ready'; S.t = 0; return; }
      S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.sfx('select'); Chip.stop(); Chip.play('over'); return;
    }
    if (n < 0) { S.cs = null; S.cont = 0; S.mode = 'gameover'; S.t = 0; Chip.stop(); Chip.play('over'); return; }
    if (S.t % 60 === 0 && S.t > 0) Chip.sfx('tick');
  },
  stepClear() {
    const S = this.S, P = S.P; S.frame++;
    this.stepFx(); this.stepShots(); this.stepBullets(false); this.stepCrew(false);   // the shells in flight keep going and leave the screen
    if (S.t > 60) { P.x += 0.4 + (S.t - 60) * 0.03; P.y += (96 - P.y) * 0.02; P.aim += angDiff(P.aim, 0) * 0.05; }
    P.prop = (P.prop + 2) % 8;
    if (S.t === 20) Chip.play('clear');
    // the tally: hull, then crew
    if (S.t === 160) { S.hb = S.hull * 100; S.cb = S.crew * 1000; S.nb = !S.miss ? 10000 : 0; /* NO MISS: no ship lost on the stage (こあ 12-12「NO DAMAGEじゃなくてNO MISS」) */ this.addScore(S.hb + S.cb + S.nb); Chip.sfx('tally'); }
    if (S.t === 188 || (S.t === 216 && !S.nb) || (S.t === 228 && S.nb)) Chip.sfx('tally');
    if (S.t > 400 || (S.t > 200 && IN.p('a'))) {
      S.hb = S.cb = S.nb = 0;
      if (S.stage === STAGES.length - 1) { S.mode = 'ending'; S.t = 0; S.sp = 0; Chip.play('ending'); return; }
      S.stage++; this.loadStage(true);
    }
  },
  stepStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING;
    if (IN.p('st') || (S.t > 30 && IN.p('a'))) { if (IN.p('st')) S.sp = pages.length; else S.sp++; S.t = 0; Chip.sfx('move'); }
    else if (S.t > 400) { S.sp++; S.t = 0; }
    if (S.sp >= pages.length) {
      if (S.mode === 'opening') { this.loadStage(true); return; }
      if (S.gm === 'easy') { S.mode = 'gameover'; S.fin = 1; S.t = 0; Chip.play('allclear'); return; }
      S.round++; S.stage = 0; this.loadStage(true);
    }
  },
  /* ---- the attract loop, the mode select, the name entry ---- */
  stepAttract() {
    const S = this.S, len = S.mode === 'title' ? 600 : S.mode === 'howplay' ? 600 : 420;
    if (S.t > len) { S.mode = S.mode === 'title' ? 'howplay' : S.mode === 'howplay' ? 'cast' : S.mode === 'cast' ? 'scores' : 'title'; S.t = 0; if (S.mode === 'scores') S.board = ['normal', 'arcade', 'easy'][(this.boardTurn = (this.boardTurn || 0) + 1) % 3]; }
  },
  stepSelect() {
    const S = this.S;
    if (IN.p('u') || IN.p('l')) { S.sel = (S.sel + 3) % 4; Chip.sfx('move'); }
    if (IN.p('d') || IN.p('r')) { S.sel = (S.sel + 1) % 4; Chip.sfx('move'); }
    if ((IN.p('a') || IN.p('st')) && S.t > 6) { Chip.sfx('select'); if (S.sel === 3) { this.startTutorial(); return; } this.newGame(['easy', 'normal', 'arcade'][S.sel]); if (this.onStart) this.onStart(); }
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

  /* ================= TRAINING ================= */
  startTutorial() {
    this.S = { mode: 'ready', t: 0, stage: 0, round: 1, score: 0, lives: 99, nextLife: 1e12, seed: 7, sid: Date.now(), gm: 'normal', cont: 0, conts: 0, power: 1, crew: CREW_START, hull: HULL_MAX, frame: 0, tut: { i: 0, cnt: 0, ok: 0, okT: 0 } };
    this.loadStage(true); this.S.mode = 'ready'; this.S.t = 0; this.lesson(0); Chip.hold('train', () => this.S.tut);
    if (this.onTut) this.onTut();
  },
  lesson(i) {
    const S = this.S, tu = S.tut; tu.i = i; tu.cnt = 0; tu.ok = 0; tu.okT = 0; tu.wave = 0; tu.hurt = 0;
    S.en = []; S.eb = []; S.items = []; S.men = []; S.warn = []; S.hull = HULL_MAX; S.P.aimT = null;
    const L = TUT[i];
    if (L.goal === 'aim') { S.P.aim = 0; }
    if (L.goal === 'bside') S.bs = 1;
    if (L.goal === 'fix') { S.st.up.broken = 0; this.breakStation('up'); }
    if (L.goal === 'item') S.power = 1;
    if (this.onTut) this.onTut();
  },
  stepTut() {
    const S = this.S, tu = S.tut, L = TUT[tu.i];
    tu.wave++;
    const live = S.en.length;
    if (L.goal === 'kill' && live < 3 && tu.wave % 100 === 0) this.put('gnW', 60 + (tu.wave / 100 % 3) * 45);
    if (L.goal === 'aim' && !S.warn.length && live < 2 && tu.wave % 150 === 30) this.put('gnB', tu.wave % 300 < 150 ? 60 : 150);
    if (L.goal === 'bside') { if (live < 4 && tu.wave % 120 === 0) { this.put('gnW', 70); this.put('gnW', 130); } if (S.bs < 1 && !S.bside && tu.wave % 60 === 0) S.bs = 1; }
    if (L.goal === 'fix' && live < 2 && tu.wave % 160 === 0) this.put('gnW', S.P.y > 106 ? 50 : 170);
    if (L.goal === 'fix' && !S.st.up.broken && !tu.cnt) this.breakStation('up');
    if (L.goal === 'man' && S.men.length < 1 && tu.wave % 90 === 0) this.put('man');
    if (L.goal === 'item' && !live && !S.items.length && tu.wave % 120 === 0) this.put('carr', 90, 'P');
    if (!tu.ok && tu.cnt >= L.n) { tu.ok = 1; tu.okT = 0; Chip.sfx('ok'); if (this.onTut) this.onTut(); }
    if (tu.ok) { tu.okT++; S.P.inv = Math.max(S.P.inv, 2); if (tu.okT > 75) { if (tu.i + 1 >= TUT.length) return this.endTutorial(true); this.lesson(tu.i + 1); } }
  },
  endTutorial(done) {
    const r = BB.load(); if (done) { r.tut = r.tut || {}; r.tut[RECKEY] = 1; BB.save(r); }
    this.S = { mode: 'select', t: 0, frame: 0, sel: 1 }; Chip.play('clear'); this.S.tutDone = 120;
    if (this.onTut) this.onTut();
  },
  tutInfo() { const S = this.S; return S && S.tut ? { key: TUT[S.tut.i].key, n: S.tut.i + 1, of: TUT.length, ok: !!S.tut.ok } : null; },
  tutLines() {
    const S = this.S; if (!S || !S.tut || !this.tutStr) return null;
    const keys = this.tutKeys ? this.tutKeys() : { J: 'Z', F: 'X' };
    const tw = touchNow(), pad = !tw && IN.last === 'pad', i = S.tut.i;   // the twin stick differs by device: mouse (PC), right stick (pad), aim stick (touch)
    if (this.ja()) return { ja: 1, l: (tw && JA.tutT[i] || pad && JA.tutP[i] || JA.tut[i]).map(l => l.replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F)) };
    const raw = this.tutStr(tw && TUT[i].keyT || pad && TUT[i].keyP || TUT[i].key).replace(/\{J\}/g, keys.J).replace(/\{F\}/g, keys.F), s = raw.toUpperCase();
    // letters the arcade font lacks (hangul, hanzi, devanagari, arabic): the hall's dot letters (js/tutfont.js, { u: 1, l })
    for (const ch of s) if (ch !== ' ' && !BB.FONT[ch]) return BB.TF.lines(raw, 296);
    const out = []; let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > 37) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur); return out;
  },
  ja() { return this.lang === 'ja' && window.ZepJP; },
  // a line of mixed text: kanji/kana as 16×16 glyphs, ASCII in the 8×8 arcade font (centred in the 16px row)
  jw(str) { let w = 0; for (const ch of str) w += ch.charCodeAt(0) < 128 ? 8 : 16; return w; },
  jtext(str, x, y, c, o) {
    o = o || {}; const w = this.jw(str), g = D.g; let x0 = Math.round(o.a === 'c' ? x - w / 2 : x);
    for (const ch of str) {
      const half = ch.charCodeAt(0) < 128, hx = ZepJP.g[ch];   // ASCII (digits, key letters): half-width glyphs at the kana's height (こあ2 2026-12-13「矢印・Zなどの大きさを揃える」)
      if (half && !hx) { D.text(ch, x0, y + 4, c); x0 += 8; continue; }
      if (hx) for (const [col, dx, dy] of [['0', 1, 1], [c, 0, 0]]) {
        g.fillStyle = BB.PAL[col];
        for (let r = 0; r < 16; r++) { const bits = parseInt(hx.substr(r * 4, 4), 16); if (bits) for (let b = 0; b < 16; b++) if (bits & (0x8000 >> b)) g.fillRect(x0 + b + dx, y + r + dy, 1, 1); }
      }
      x0 += (half ? 8 : 16);
    }
  },

  /* ================= draw ================= */
  draw(ctx) {
    const S = this.S; D.use(ctx);
    if (S.mode === 'title' || S.mode === 'cast' || S.mode === 'scores' || S.mode === 'howplay') return this.drawAttract();
    if (S.mode === 'entry') return this.drawEntry();
    if (S.mode === 'select') return this.drawSelect();
    if (S.mode === 'opening' || S.mode === 'ending') return this.drawStory();
    const sh = S.shake ? [(Math.random() * 4 - 2) | 0, (Math.random() * 4 - 2) | 0] : [0, 0];
    D.clear('0');
    ctx.save(); ctx.translate(sh[0], OY + sh[1]);
    ctx.beginPath(); ctx.rect(0, 0, SW, PH); ctx.clip();
    // the world is drawn from a camera at whole dots: the camera runs half a dot a frame, and rounding each thing's own
    // x − cam split the difference differently from the scrolled ground, so a flak gun shivered a dot against the canyon
    // floor every other frame (frame rate, 2026-12-13). The near clouds still read the camera as it is (camR)
    const camR = S.cam; this.camR = camR; S.cam = Math.floor(camR);
    try { this.drawScene(); } finally { S.cam = camR; }
    // spotted: the screen edge pulses red while the armada has the ship in its sights
    const lock = this.bossLock();   // a boss's searchlight has locked on (HIVE MOTHER): the same red edge, quickening
    if (lock > 0 && ((S.frame >> (lock < 24 ? 1 : 2)) & 1)) { D.rect(0, 0, SW, 2, 'p'); D.rect(0, PH - 2, SW, 2, 'p'); D.rect(0, 0, 2, PH, 'p'); D.rect(SW - 2, 0, 2, PH, 'p'); }
    else if (S.spot > 0 && ((S.frame >> 2) & 1 || S.spot > 160)) { const c = S.spot > 60 ? 'p' : 'q'; D.rect(0, 0, SW, 2, c); D.rect(0, PH - 2, SW, 2, c); D.rect(0, 0, 2, PH, c); D.rect(SW - 2, 0, 2, PH, c); }
    // …and a sight closes round the ship as the guns come to bear (corner brackets, from wide to tight)
    if (lock > 0) { const P = S.P, k = lock / (S.boss.lock0 || 54), w = Math.round(32 + 22 * k), h = Math.round(16 + 14 * k), c = (S.frame >> 1) & 1 ? 'p' : 'l', x = Math.round(P.x), y = Math.round(P.y);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { D.rect(sx < 0 ? x - w : x + w - 5, y + sy * h, 6, 1, c); D.rect(x + sx * w, sy < 0 ? y - h : y + h - 5, 1, 6, c); } }
    // the mouse sight (twin-stick on a PC)
    if (TWIN.mode === 'mouse' && S.mode === 'play') { const x = Math.round(TWIN.mx), y = Math.round(TWIN.my), c = (S.frame >> 3) & 1 ? 'l' : 'm'; ring(x, y, 5, '0'); ring(x, y, 4, c); D.rect(x - 8, y, 3, 1, c); D.rect(x + 6, y, 3, 1, c); D.rect(x, y - 8, 1, 3, c); D.rect(x, y + 6, 1, 3, c); }
    ctx.restore();
    this.drawHud(); this.drawGauges();
    if (S.tut) this.drawTutCap();
    if (S.mode === 'intro') this.drawIntro();
    if (S.mode === 'ready' && !S.tut && (S.t >> 3) % 4 !== 3) this.banner('READY!', 'm');
    if (S.warnT > 0) this.drawBossWarn();
    if (S.mode === 'clear') this.drawTally();
    if (S.mode === 'gameover' && S.fin) this.drawTheEnd();
    else if (S.mode === 'gameover') this.drawOver();
    if (S.mode === 'continue') this.drawContinue();
  },
  // while the stage card is up, the whole voyage's sky is drawn once off screen, a few camera positions a frame: the
  // landmarks, the sky's steps and the puffs are made then, not the first time each comes into view (that cost 10–25 ms in
  // the middle of play — a visible hitch on a phone; frame rate, 2026-12-13)
  warm() {
    const S = this.S, def = this.def();
    SC.round = S.tut ? 1 : S.round || 1;
    if (this.warmK !== def || this.warmR !== SC.round) { this.warmK = def; this.warmR = SC.round; this.warmQ = []; for (let c = 0; c <= def.len + 40; c += 24) this.warmQ.push(c); }
    // the fireball frames too, a few a frame, once for the whole run (they would otherwise be made in the middle of a battle)
    if (FB_WARM < 16 * FB_N * FB_SEEDS) for (let n = 0; n < 9 && FB_WARM < 16 * FB_N * FB_SEEDS; n++, FB_WARM++) fireball(3 + (FB_WARM / (FB_N * FB_SEEDS) | 0), (FB_WARM / FB_SEEDS | 0) % FB_N, FB_WARM % FB_SEEDS);
    if (!this.warmQ.length) return;
    if (!this.warmC) { this.warmC = BB.cv(SW, PH); }
    const prev = D.use(this.warmC.getContext('2d'));
    for (let n = 0; n < 2 && this.warmQ.length; n++) { const c = this.warmQ.shift(), fk = { storm: (c / 24) & 1 ? 6 : 0 }; SC.back(def, c, c * 2, fk); SC.front(def, c, c * 2); }
    D.use(prev);
  },
  drawScene() {
    const S = this.S, def = this.def(), cam = S.cam, f = S.frame;
    SC.round = S.tut ? 1 : S.round || 1;   // the 2nd round on: the scenery in other colours (scenery.js LOOP_PAL)
    SC.back(def, cam, f, S);
    // lightning warnings behind everything that flies; the bolt itself in front
    for (const b of S.bolts) if (b.t < 70) { const on = (b.t >> 2) & 1; for (let y = 0; y < PH; y += 2) if (((y >> 1) + (b.t >> 1)) % 3 === 0) D.rect(b.sx - 7, y, 15, 1, on ? '5' : '4'); D.text('!', b.sx - 3, 4, on ? 'l' : 'p'); }
    for (const fx of S.fx) if (fx.k === 'wreck' || fx.k === 'fall') this.drawFx(fx, cam);
    if (S.boss) this.drawBoss();
    for (const e of S.en) this.drawEnemy(e);
    for (const m of S.men) this.drawMan(m);
    for (const it of S.items) D.spr(it.k === 'R' ? 'itemR' : 'itemP', it.x - cam - 8, it.y - 14);
    if (S.mode !== 'dying' || S.t < 150) this.drawShip();
    for (const s of S.shots) D.spr('shell', s.x - cam - 2, s.y - 1);
    for (const h of S.hv) if (!h.wait) { D.rect(h.x - cam - 2, h.y - 2, 5, 5, '1'); D.rect(h.x - cam - 1, h.y - 1, 3, 3, (f >> 1) & 1 ? 'l' : 'm'); D.px(h.x - cam - h.vx * 0.6, h.y - h.vy * 0.6, 'n'); }
    for (const fx of S.fx) if (fx.k !== 'wreck' && fx.k !== 'fall') this.drawFx(fx, cam);
    for (const b of S.eb) this.drawBullet(b, cam);
    // the bolt: a see-through glow round it in the wet air, then the stroke itself
    for (const b of S.bolts) if (b.t >= 70 && b.t < 84 && b.path) { const g = D.g, k = 1 - (b.t - 70) / 14; g.save(); g.globalCompositeOperation = 'screen'; g.lineJoin = 'round';
      for (const [lw, c, a] of [[22, '4', 0.18], [12, 'x', 0.22], [6, '6', 0.35]]) { g.strokeStyle = BB.PAL[c]; g.globalAlpha = a * k; g.lineWidth = lw; g.beginPath(); b.path.forEach(([x, y], i) => i ? g.lineTo(x + 0.5, y) : g.moveTo(x + 0.5, y)); g.stroke(); }
      g.restore(); }
    for (const b of S.bolts) if (b.t >= 70 && b.t < 84 && b.path) { for (let i = 1; i < b.path.length; i++) { line(b.path[i - 1][0], b.path[i - 1][1], b.path[i][0], b.path[i][1], '7', 3); line(b.path[i - 1][0], b.path[i - 1][1], b.path[i][0], b.path[i][1], b.t & 2 ? 'x' : '6'); } }
    SC.front(def, cam, f, this.camR);
    // the turrets' sight while anchored
    const P = S.P;
    if ((P.anchor || (TWIN.mode === 'stick' && IN.aim2 != null)) && S.mode === 'play') { for (let r = 16; r < 120; r += 6) { const x = P.x + Math.cos(P.aim) * r, y = P.y + Math.sin(P.aim) * r; if (((r / 6) + (f >> 2)) & 1) D.px(x, y, 'l'); } const tx = P.x + Math.cos(P.aim) * 124, ty = P.y + Math.sin(P.aim) * 124; ring(tx, ty, 4, 'l', 2); D.px(tx, ty, 'm'); }
    // warnings: planes coming from behind
    for (const w of S.warn) this.drawWarn(w);
    for (const p of S.pops) D.text(p.n, p.x - cam, p.y - 8, p.c, { a: 'c' });
    // the white of a broadside and the lightning over the sky: see-through flashes over everything (bitbox-spec §2; were lines)
    { const g = D.g, a = (S.flash ? 0.3 : 0) + (S.storm > 5 ? 0.12 + 0.05 * (S.storm - 5) : 0);
      if (a > 0) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(0.6, a); D.rect(0, 0, SW, PH, S.flash ? '7' : '6'); g.restore(); } }
    if (S.boss && S.boss.st !== 'enter') { const B = S.boss; D.rect(110, 2, 100, 4, '1'); D.rect(110, 2, Math.ceil(100 * B.hp / B.max), 4, B.hp < B.max * 0.3 ? 'p' : 'n'); D.frame(109, 1, 102, 6, '9'); }
  },
  // the boss's WARNING (こあ2 2026-12-16「グラフィック的に物足りなく…もっとヤバいのがクル！といった感じに」; was a blinking banner):
  // over its 150 frames the sky goes red with the siren's beat, the edges darken to blood, a scan bar sweeps down, two
  // hazard tapes slam across from either side, the great WARNING crashes in big and white and shudders in red and cyan
  // on each beat, the boss's name types out under it with the range closing to nothing, and it all pulls away at the end
  drawBossWarn() {
    const S = this.S, g = D.g, t = 150 - S.warnT, out = Math.max(0, (t - 130) / 20), k = 1 - out * out, beat = (t % 30) / 30, pul = (1 - beat) * (1 - beat);
    const e = 1 - Math.pow(1 - Math.min(1, t / 12), 3), R = BB.RGB;
    g.save();
    // the red alarm over the whole sky, beating; the edges darker
    g.globalAlpha = 0.25 * k; D.rect(0, 0, SW, PH, '0'); g.globalAlpha = (0.12 + 0.24 * pul) * k; D.rect(0, 0, SW, PH, 'q'); g.globalAlpha = 1;
    const vg = g.createRadialGradient(160, 120, 70, 160, 120, 210), r = R.r; vg.addColorStop(0, `rgba(${r[0]},${r[1]},${r[2]},0)`); vg.addColorStop(1, `rgba(${r[0]},${r[1]},${r[2]},${(0.5 + 0.3 * pul) * k})`); g.fillStyle = vg; g.fillRect(0, 0, SW, PH);
    // a scan bar running down the screen
    { const sy = (t * 4) % (PH + 60) - 30, p = R.p, sg = g.createLinearGradient(0, sy - 18, 0, sy + 4); sg.addColorStop(0, `rgba(${p[0]},${p[1]},${p[2]},0)`); sg.addColorStop(1, `rgba(${p[0]},${p[1]},${p[2]},${0.35 * k})`);
      g.globalCompositeOperation = 'screen'; g.fillStyle = sg; g.fillRect(0, sy - 18, SW, 22); g.globalCompositeOperation = 'source-over'; D.rect(0, sy + 3, SW, 1, 'p'); }
    // the hazard tapes: across from the left above, from the right below, their stripes running opposite ways
    const tape = this._tape || (this._tape = (() => { const c = BB.cv(16, 10), x = c.getContext('2d'); for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 16; xx++) { x.fillStyle = BB.PAL[((xx + yy) >> 3) & 1 ? '0' : 'm']; x.fillRect(xx, yy, 1, 1); } return g.createPattern(c, 'repeat'); })());
    const tw = Math.round(SW * e * k);
    for (const [ty, dir] of [[56, 1], [154, -1]]) {
      const x0 = dir > 0 ? 0 : SW - tw; if (tw <= 0) continue;
      D.rect(x0, ty - 2, tw, 14, '0'); g.save(); g.beginPath(); g.rect(x0, ty, tw, 10); g.clip(); g.translate(((t * 2 * dir) % 16) - 16, ty); g.fillStyle = tape; g.fillRect(x0 - 16 + 16, 0, tw + 32, 10); g.restore();
      D.rect(x0, ty - 2, tw, 1, 'p'); D.rect(x0, ty + 11, tw, 1, 'p');
    }
    // WARNING: crashes in big (scale 7 → 4) with a white flash, then shudders in red and cyan on the beat
    if (t > 3) {
      const sc = t < 6 ? 7 : t < 9 ? 6 : t < 12 ? 5 : 4, y = 104 - sc * 4 - (sc - 4) * 2, j = pul > 0.55 ? Math.round((Math.sin(t * 7.3) + 1) * 1.5) + 1 : 0;
      g.globalAlpha = k;
      if (j) { g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.7 * k; D.text('WARNING', 160 - j, y, 'p', { a: 'c', s: sc, sh: false }); D.text('WARNING', 160 + j, y + (t & 1), 'y', { a: 'c', s: sc, sh: false }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = k; }
      D.text('WARNING', 160, y, t < 10 || pul > 0.7 ? '7' : 'p', { a: 'c', s: sc, sh: '0' });
      // the name, typed out; the range closing
      if (t > 18) {
        const nm = BOSSNAME[this.def().boss], n = Math.min(nm.length, Math.floor((t - 18) / 2));
        D.text(nm.slice(0, n) + (n < nm.length && (t >> 1) & 1 ? '_' : ''), 160, 124, 'l', { a: 'c', s: 2 });
        if (n >= nm.length) { D.text('APPROACHING', 22, 142, (t >> 3) & 1 ? 'p' : 'q', {}); D.text('RANGE ' + String(Math.max(0, Math.round((128 - t) * 24))).padStart(4, '0') + 'M', 298, 142, 'l', { a: 'r' }); }
      }
      g.globalAlpha = 1;
    }
    if (t < 6) { g.globalAlpha = (1 - t / 6) * 0.7; D.rect(0, 0, SW, PH, '7'); }
    g.restore();
  },
  // planes coming from behind (こあ2 2026-12-15「敵が後ろから来る時のWARNINGをもっとかっこよく」): a hazard-striped WARNING plate slides
  // in at the left edge on the lane they will fly along, the lane is marked out with dashes, chevrons stream down it the way
  // they will come, the edge of the screen glows red, and in the last frames it all turns white-hot as they burst in
  drawWarn(w) {
    const t = w.t, y = Math.round(w.y), hot = t >= 58, bl = (t >> 2) & 1, k = Math.min(1, t / 9), e = 1 - (1 - k) * (1 - k) * (1 - k);
    // the red glow at the edge, beating
    const gl = bl || hot ? ['p', 'q', 'r'] : ['q', 'r', '1'];
    for (let i = 0; i < 3; i++) D.rect(i, y - 22 + i * 3, 1, 44 - i * 6, gl[i]);
    // the lane: dashes above and below that run the way the planes will, unrolling out of the plate
    const lx = Math.min(SW, 80 + Math.max(0, t - 4) * 8);
    for (const dy of [-15, 14]) for (let x = ((t * 3) % 12) - 12; x < lx; x += 12) D.rect(x, y + dy, 6, 1, hot ? '7' : bl ? 'p' : 'q');
    // chevrons streaming right, a bright wave running through them
    if (t > 4) for (let i = 0; i < 9; i++) {
      const cx = 84 + i * 12 + ((t * 2) % 12); if (cx > lx) break;
      const ph = (i * 3 - (t >> 1)) & 7, c = hot ? (ph < 4 ? '7' : 'l') : ph === 0 ? 'l' : ph < 2 ? 'p' : ph < 4 ? 'q' : 'r';
      D.g.drawImage(this.warnArt('v' + c), cx, y - 6);
    }
    // the plate: black, a red frame, yellow-and-black hazard stripes top and bottom, the word, and the arrow
    const px = Math.round(-80 + e * 82), W = 78, H = 24, top = y - 12;
    D.rect(px, top, W, H, '0'); D.frame(px, top, W, H, hot && bl ? '7' : 'p'); D.frame(px + 1, top + 1, W - 2, H - 2, 'r');
    const st = this.warnArt('s'), so = 5 - ((t >> 1) % 6); for (const sy of [top + 2, top + H - 5]) D.g.drawImage(st, so, 0, W - 4, 3, px + 2, sy, W - 4, 3);
    D.text('WARNING', px + 4, top + 8, hot ? (bl ? '7' : 'l') : bl ? 'p' : 'q', { sh: false });
    D.text('→', px + W - 14, top + 8, bl || hot ? 'l' : 'm', { sh: false });
  },
  // the warning's pieces, drawn once: a chevron in each colour ('v' + colour, 9×13) and the hazard stripe ('s', 84×3)
  warnArt(k) {
    const M = this._wa || (this._wa = {}); if (M[k]) return M[k];
    const prev = D.use(null);
    if (k === 's') { const cv = BB.cv(84, 3); D.use(cv.getContext('2d')); D.rect(0, 0, 84, 3, '1'); for (let x = 0; x < 84; x += 6) for (let r = 0; r < 3; r++) D.rect(x + 2 - r, r, 3, 1, 'm'); M[k] = cv; }
    else { const c = k.slice(1), cv = BB.cv(9, 13); D.use(cv.getContext('2d')); D.rect(0, 0, 3, 1, '1'); D.rect(0, 12, 3, 1, '1');
      for (let j = 0; j < 6; j++) { D.rect(j, 1 + j, 3, 1, c); D.rect(j, 11 - j, 3, 1, c); D.px(j + 3, 1 + j, '1'); D.px(j + 3, 11 - j, '1'); } M[k] = cv; }
    D.use(prev); return M[k];
  },
  /* ---- the ALBATROSS (drawn into its own canvas, so it can heel over when it goes down) ---- */
  drawShip() {
    const S = this.S, P = S.P, f = S.frame;
    if (P.inv > 0 && (f >> 2) & 1 && S.mode === 'play') return;
    if (S.mode === 'continue' || S.mode === 'gameover') return;   // she is in the story under the dial / the plate
    if (!this.shipC) { this.shipC = BB.cv(112, 64); this.shipG = this.shipC.getContext('2d'); }
    const g = this.shipG, prev = D.use(g); g.clearRect(0, 0, 112, 64);
    this.paintShip(56, 26, { aim: P.aim, prop: P.prop, st: S.st, hurt: P.hitT > 4, f, workers: S.workers, anchor: P.anchor, fire: P.gun, ws: w => this.workerPos(w) });
    D.use(prev);
    const x = Math.round(P.x), y = Math.round(P.y);
    if (P.tilt) { D.g.save(); D.g.translate(x, y); D.g.rotate(P.tilt); D.g.drawImage(this.shipC, -56, -26); D.g.restore(); }
    else D.g.drawImage(this.shipC, x - 56, y - 26);
  },
  // the ship itself at (cx, cy): o = { aim, prop, st, hurt, f, workers, ws }
  paintShip(cx, cy, o) {
    const f = o.f || 0, st = o.st || { up: {}, lo: {}, eng: {} }, hurt = o.hurt;
    const C = c => hurt ? (c === '1' || c === '0' ? c : '7') : c;
    // rigging and struts under the envelope
    line(cx - 10, cy + 6, cx - 12, cy + 8, C('1')); line(cx + 8, cy + 6, cx + 10, cy + 8, C('1'));
    line(cx - 15, cy + 5, cx - 20, cy + 7, C('9'));
    // the engine pod (aft, below) and its propeller
    ell(cx - 22, cy + 8, 5, 2, C('1')); ell(cx - 22, cy + 8, 4, 1, C('9')); D.rect(cx - 25, cy + 7, 7, 1, C('8')); D.rect(cx - 17, cy + 7, 1, 2, C('m'));
    if (st.eng.broken) { line(cx - 28, cy + 4, cx - 27, cy + 12, C('9')); }
    else { const pf = (o.prop | 0) >> 1; if (pf & 1) { line(cx - 28, cy + 3, cx - 28, cy + 13, C('8')); D.px(cx - 28, cy + 3, C('6')); D.px(cx - 28, cy + 13, C('6')); } else { for (let k = -4; k <= 4; k += 2) D.px(cx - 28, cy + 8 + k, C('6')); D.px(cx - 29, cy + 8, C('9')); } }
    // tail fins: upper, lower, the stabiliser — red with a white stripe
    for (let k = 0; k < 8; k++) { D.rect(cx - 32 + k * 0.4, cy - 5 - k, 7 - k * 0.5, 1, C(k === 4 ? '7' : 'q')); D.rect(cx - 32 + k * 0.4, cy + 5 + k, 7 - k * 0.5, 1, C(k === 4 ? '7' : 'q')); }
    D.rect(cx - 33, cy - 13, 2, 27, C('1')); D.rect(cx - 32, cy - 12, 1, 25, C('r'));
    D.rect(cx - 34, cy - 1, 9, 3, C('1')); D.rect(cx - 33, cy, 7, 1, C('8'));
    // the envelope: outline, banded shading lit from above, iron nose and tail caps, ribs, a riveted seam
    for (let dy = -ENV_RY - 1; dy <= ENV_RY + 1; dy++) { const w = Math.round(envHalfW(dy * ENV_RY / (ENV_RY + 1)) + 1); D.rect(cx - w, cy + dy, w * 2 + 1, 1, C('1')); }
    for (let dy = -ENV_RY; dy <= ENV_RY; dy++) {
      const w = Math.round(envHalfW(dy)); if (w <= 0) continue;
      const c = dy < -7 ? '7' : dy < -5 ? '6' : dy < 3 ? '8' : dy < 6 ? '9' : dy < 8 ? '2' : '1';
      D.rect(cx - w, cy + dy, w * 2 + 1, 1, C(c));
      if (dy >= -5 && dy < -1) for (let x = -w; x <= w; x++) if (SC.dith(cx + x, cy + dy, 0.35)) D.px(cx + x, cy + dy, C('6'));
      if (dy >= 3 && dy < 6) for (let x = -w; x <= w; x++) if (SC.dith(cx + x, cy + dy, 0.4)) D.px(cx + x, cy + dy, C('8'));
      // the iron caps
      const nose = Math.max(0, w - 22), tail = Math.max(0, w - 23);
      if (nose > 0) { D.rect(cx + w - nose, cy + dy, nose, 1, C(dy < -4 ? '6' : dy < 3 ? '9' : '2')); D.rect(cx - w, cy + dy, tail + 2, 1, C(dy < -4 ? '8' : dy < 3 ? '9' : '2')); }
    }
    for (let x = -21; x <= 21; x += 7) { const hw = ENV_RY * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / ENV_RX, 2.4))); for (let dy = -hw + 1; dy < hw - 1; dy++) D.px(cx + x, cy + dy, C(dy < -5 ? '8' : dy < 3 ? '9' : '2')); }
    for (let x = -24; x <= 24; x += 3) D.px(cx + x, cy - 3 + Math.round(x * x / 600), C('6'));
    D.rect(cx + 22, cy - 6, 1, 12, C('m')); D.rect(cx - 23, cy - 6, 1, 12, C('m'));
    // the roundel: red ring, white, a gold wing through it
    disc(cx + 11, cy - 1, 3, C('1')); disc(cx + 11, cy - 1, 2, C('q')); D.rect(cx + 10, cy - 2, 3, 3, C('7')); D.px(cx + 11, cy - 1, C('q')); D.rect(cx + 5, cy - 2, 3, 1, C('m')); D.rect(cx + 15, cy - 2, 3, 1, C('m'));
    // the gondola: dark iron with lit brass windows, a glazed bridge at the front, the hatch
    D.rect(cx - 13, cy + 8, 25, 8, C('1')); D.rect(cx - 12, cy + 9, 23, 6, C('e')); D.rect(cx - 12, cy + 9, 23, 1, C('d')); D.rect(cx - 12, cy + 13, 23, 2, C('f'));
    for (let k = 0; k < 4; k++) { D.rect(cx - 10 + k * 5, cy + 10, 2, 2, C('1')); D.px(cx - 9 + k * 5, cy + 11, C(((f >> 5) + k) % 5 ? 'm' : 'l')); D.px(cx - 10 + k * 5, cy + 10, C('n')); }
    D.rect(cx + 9, cy + 9, 3, 6, C('1')); D.rect(cx + 10, cy + 10, 2, 4, C('x')); D.px(cx + 10, cy + 10, C('7'));
    D.rect(cx - 3, cy + 10, 2, 4, C('f')); D.px(cx - 2, cy + 12, C('m'));
    for (let k = -12; k < 11; k += 3) D.px(cx + k, cy + 15, C('9'));
    // the turrets: an armoured dome each, the barrels pointing where they aim
    const tur = (gx, gy, up, broken, firing) => {
      const a = broken ? (up ? -2.4 : 2.4) : o.aim, bx = cx + gx, by = cy + gy;
      const L = broken ? 5 : 8 - (firing ? 2 : 0), ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L;
      line(bx, by, ex, ey, C('1'), 3); line(bx, by, ex, ey, C(broken ? '9' : '8'));
      if (up) { ell(bx, by + 1, 4, 3, C('1')); ell(bx, by + 1, 3, 2, C(broken ? '2' : '9')); D.rect(bx - 2, by, 3, 1, C(broken ? '9' : '6')); D.rect(bx - 4, by + 3, 9, 1, C('1')); }
      else { ell(bx, by - 1, 4, 3, C('1')); ell(bx, by - 1, 3, 2, C(broken ? '2' : '9')); D.px(bx - 1, by - 2, C(broken ? '9' : '8')); }
      if (broken && (f >> 3) & 1) D.px(bx, by + (up ? 1 : -1), 'p');
    };
    tur(GUN.lo.x, GUN.lo.y, false, st.lo.broken, (o.fire | 0) >= 5 && (o.fire | 0) < 7);
    tur(GUN.up.x, GUN.up.y, true, st.up.broken, (o.fire | 0) < 2);
    // the crew out on the rigging
    for (const w of o.workers || []) {
      const [wx, wy] = o.ws(w), x = Math.round(cx + wx) - 2, y = Math.round(cy + wy) - 7;
      if (w.state !== 'fix') line(cx + HATCH.x, cy + HATCH.y, cx + wx, cy + wy - 3, '1');
      D.spr(w.state === 'fix' ? 'crew' : ((f >> 3) & 1 ? 'crewW' : 'crew'), x, y);
      if (w.state === 'fix' && (f >> 2) & 1) D.px(x + 5, y + 2, 'l');
    }
  },
  drawEnemy(e, tnt) {
    const S = this.S, x = Math.round(e.x - S.cam), y = Math.round(e.y), f = S.frame;
    if (x < -60 || x > SW + 60) return;
    const tint = e.flash ? '7' : null;
    switch (e.k) {
      case 'gnat': case 'hornet': case 'rock': {
        const nm = e.k === 'gnat' ? 'gnat' + ((f >> 1) & 1) : e.k === 'hornet' ? 'hornet' : 'rocket', sp = BB.SPR[nm];
        let rot = 0; const fl = e.vx > 0;
        if (e.k !== 'rock' && (e.vx || e.vy)) rot = fl ? Math.atan2(e.vy, e.vx) : Math.atan2(e.vy, e.vx) - Math.PI;
        if (e.k === 'gnat' && e.lp === 1) rot = Math.atan2(e.vy, e.vx) - Math.PI;
        D.spr(nm, x - (sp.w >> 1), y - (sp.h >> 1), { flip: fl && !(e.k === 'gnat' && e.lp === 1), tint, rot: Math.abs(rot) > 0.02 ? rot : 0 });
        if (e.k === 'rock') { D.rect(x + 3, y + 6, 2, 2 + ((f >> 1) & 1) * 2, 'm'); D.px(x + 3, y + 9 + ((f >> 1) & 1) * 2, 'l'); }
        break;
      }
      case 'gyro': {
        D.spr('gyro', x - 11, y - 8, { tint });
        const r = 13, a = e.rot || 0; for (let k = -r; k <= r; k++) { const w = Math.abs(Math.cos(a)); D.px(x + k * w, y - 8 - Math.abs(k) * 0.05, k % 3 ? '8' : '9'); }
        D.rect(x - 1, y - 9, 2, 2, '1');
        break;
      }
      case 'kite': {
        // the cable runs down into the cloud sea; the mine hangs on it
        const ga = e.rise > 0 ? 0.3 + 0.55 * (1 - e.rise / (e.riseN || KITE_RISE)) : 1; if (ga < 1) { D.g.save(); D.g.globalAlpha = ga; }   // (rising: see-through)
        for (let yy = y + 6; yy < PH; yy += 2) D.px(x + Math.sin((yy + f) / 30) * 1.5, yy, '1');
        D.spr('kite', x - 11, y - 7, { tint }); D.spr('mine', x - 4, y + 18, { tint: tint || ((f >> 4) & 1 ? null : { q: 'p' }) });
        if (ga < 1) D.g.restore();
        break;
      }
      case 'flak': {
        // a squall tank (こあ2 2026-12-15「地上砲台はチープすぎるので戦車っぽい感じに」): tracks on five road wheels and a
        // sprocket, a sloped navy hull with its red stripe, rivets, track guards and a spare link, a domed turret with the
        // commander's cupola and a whip aerial; the long gun with its muzzle brake turns to its aim and kicks back when it fires.
        // Hull and turret are each one stamp; the barrel goes between them
        const a = e.aim || -1.2, rc = e.recoil > 0 ? e.recoil-- : 0, L = 13 - rc * 0.6, ca = Math.cos(a), sa = Math.sin(a), px = x - 1, py = y - 3;
        D.g.drawImage(this.body('tankH', tint, 32, 12, 16, 3, (C, x, y) => {
          // the tracks: the run of links on top, the wheels inside, the sprocket at the front, the idler at the back
          D.rect(x - 14, y, 29, 6, '1'); D.rect(x - 15, y + 1, 31, 4, '1');
          D.rect(x - 13, y + 1, 27, 4, C('2'));
          for (let k = -13; k < 14; k += 2) { D.px(x + k, y, C('9')); D.px(x + k + 1, y + 5, C('9')); }
          for (const wx of [-10, -5, 0, 5, 10]) { D.rect(wx + x - 2, y + 2, 4, 3, '1'); D.rect(wx + x - 1, y + 2, 2, 2, C('8')); D.px(wx + x - 1, y + 2, C('6')); D.px(wx + x, y + 3, C('9')); }
          D.rect(x - 15, y + 2, 3, 3, '1'); D.px(x - 14, y + 3, C('9')); D.rect(x + 13, y + 2, 3, 3, '1'); D.px(x + 14, y + 3, C('8'));
          // the hull: glacis sloping to the front, the track guard over the tracks, the side plates, the red stripe
          D.rect(x - 12, y - 3, 25, 3, '1'); D.rect(x - 14, y - 1, 29, 2, '1');
          D.rect(x - 11, y - 2, 23, 1, C('4')); D.rect(x - 13, y - 1, 27, 1, C('3')); D.px(x - 13, y - 1, C('4')); D.px(x - 12, y - 2, C('5'));
          D.rect(x - 11, y - 3, 22, 1, '1');
          for (let k = -10; k <= 10; k += 4) D.px(x + k, y - 1, C('5'));
          D.rect(x - 8, y - 2, 16, 1, C('q')); D.px(x - 8, y - 2, C('p'));
          D.rect(x + 6, y - 4, 5, 1, '1'); D.rect(x + 7, y - 4, 3, 1, C('9'));   // the spare link
          D.rect(x + 12, y - 4, 2, 2, '1'); D.px(x + 12, y - 4, C('8'));          // the exhaust
        }), x - 16, y + 1);
        // the gun (between hull and turret): a dark barrel with a lit top edge, a band, the muzzle brake
        line(px, py, px + ca * L, py + sa * L, '1', 3); line(px, py, px + ca * (L - 1), py + sa * (L - 1), tint || '9');
        line(px - sa * 0.6, py + ca * 0.6 - 0.6, px + ca * (L - 2) - sa * 0.6, py + sa * (L - 2) + ca * 0.6 - 0.6, tint || '8');
        line(px + ca * 6, py + sa * 6, px + ca * 7, py + sa * 7, '1');
        D.rect(px + ca * L - 2, py + sa * L - 2, 4, 4, '1'); D.rect(px + ca * L - 1, py + sa * L - 1, 2, 2, tint || '8'); D.px(px + ca * L - 1, py + sa * L - 1, tint || '6');
        // the turret: a dome lit from the top left, the mantlet, the cupola with its open hatch, the squall's mark, the aerial
        D.g.drawImage(this.body('tankT', tint, 16, 10, 8, 6, (C, x, y) => {
          ell(x, y, 7, 4, '1'); D.rect(x - 7, y + 1, 15, 3, '1');
          ell(x, y, 6, 3, C('3')); D.rect(x - 6, y + 1, 13, 2, C('2'));
          ell(x - 1, y - 1, 4, 1.5, C('4')); D.rect(x - 3, y - 2, 3, 1, C('5')); D.px(x - 3, y - 2, C('6'));
          D.rect(x - 6, y + 2, 13, 1, C('1')); for (let k = -5; k <= 5; k += 3) D.px(x + k, y + 1, C('3'));
          disc(x + 1, y + 1, 1.5, C('7')); D.px(x + 1, y + 1, C('1'));
          D.rect(x + 1, y - 5, 4, 2, '1'); D.rect(x + 2, y - 5, 2, 1, C('4')); D.rect(x + 4, y - 6, 2, 1, C('9'));
        }), x - 8, y - 7);
        line(x + 4, y - 5, x + 6 + Math.round(Math.sin(f / 9 + e.x) * 1.2), y - 15, '1');
        break;
      }
      case 'corv': this.paintCorvette(x, y, f, tint, e); break;
      case 'carr': this.paintCarrier(x, y, f, tint, e); break;
    }
  },
  // the still parts of the bigger enemies (こあ2 2026-12-15「敵機もディティールが甘い」): drawn once into a little canvas per tint
  // (none, or the white of a hit) and stamped, so the plating, rivets and rigging cost one drawImage a frame
  body(key, tint, w, h, ox, oy, fn) {
    const k = key + (tint || ''), B = this._bodies || (this._bodies = {});
    if (!B[k]) { const cv = BB.cv(w, h), prev = D.use(cv.getContext('2d')); fn(c => tint || c, ox, oy); D.use(prev); B[k] = cv; }
    return B[k];
  },
  // the Black Squall's corvette: a black hull plated and riveted, a red stripe, a lit row of ports, a conning tower with its
  // mast and pennant, red tail fins with a white chevron, a gondola with three gun blisters under the keel
  paintCorvette(x, y, f, tint, e) {
    const cv = this.body('corv', tint, 80, 46, 40, 24, (C, x, y) => {
      ell(x, y, 31, 11, '1'); ell(x, y, 30, 10, C('2')); ell(x + 2, y - 3, 26, 6, C('3')); ell(x + 4, y - 6, 18, 2, C('4')); ell(x + 6, y - 7, 8, 1, C('5'));
      // the plating: frames down the hull, a seam along it, rivets on every frame
      for (let k = -22; k <= 22; k += 7) { const hh = Math.round(10 * Math.sqrt(1 - (k / 31) ** 2)); D.rect(x + k, y - hh + 2, 1, hh - 1, C('2')); D.rect(x + k, y + 3, 1, hh - 4, C('1')); for (let r = -hh + 3; r < 0; r += 3) D.px(x + k + 1, y + r, C('5')); }
      for (let k = -26; k <= 26; k++) if (k & 1) D.px(x + k, y - 5 + Math.round((k / 26) ** 2 * 3), C('1'));
      // the stripe and the lit ports along it
      D.rect(x - 28, y + 1, 58, 2, C('q')); D.rect(x - 28, y + 1, 58, 1, C('p'));
      for (let k = -20; k <= 20; k += 6) { D.rect(x + k, y - 2, 2, 1, C('1')); D.px(x + k, y - 2, C('n')); }
      // the nose cap: a steel dome, banded, with its own rivets
      ell(x - 29, y, 4, 7, '1'); ell(x - 29, y, 3, 6, C('9')); ell(x - 30, y - 2, 1, 3, C('8')); D.px(x - 30, y - 3, C('6')); for (let r = -4; r <= 4; r += 2) D.px(x - 26, y + r, C('1'));
      // the tail: top and bottom fins in red with a white chevron, the stern fin edge-on
      for (const sg of [-1, 1]) { for (let i = 0; i < 9; i++) D.rect(x + 22 + i * 0.6, y + sg * (8 + i), 10 - i * 0.6, 1, '1'); for (let i = 0; i < 8; i++) D.rect(x + 23 + i * 0.6, y + sg * (8 + i), 8 - i * 0.6, 1, C(i === 3 || i === 4 ? '7' : 'r')); D.px(x + 24, y + sg * 9, C('q')); }
      D.rect(x + 26, y - 4, 7, 8, '1'); D.rect(x + 27, y - 3, 5, 6, C('r')); D.rect(x + 27, y - 3, 5, 1, C('q')); D.rect(x + 22, y - 1, 12, 3, '1');
      // the gondola: a long cabin with a window band, and three gun blisters with their barrels
      D.rect(x - 18, y + 9, 36, 6, '1'); D.rect(x - 17, y + 10, 34, 4, C('2')); D.rect(x - 17, y + 10, 34, 1, C('3')); D.rect(x - 17, y + 13, 34, 1, C('1'));
      for (let k = -16; k <= 16; k += 8) D.px(x + k, y + 12, C('9'));
      for (let k = 0; k < 3; k++) { const gx = x - 16 + k * 14; ell(gx, y + 16, 3, 2, '1'); ell(gx, y + 16, 2, 1, C('9')); D.px(gx - 1, y + 15, C('8')); line(gx, y + 16, gx - 5, y + 19, '1'); D.px(gx - 5, y + 19, C('9')); }
      // the conning tower: plated, a window, a railing, the mast with the squadron's pennant
      D.rect(x - 5, y - 17, 9, 8, '1'); D.rect(x - 4, y - 16, 7, 7, C('2')); D.rect(x - 4, y - 16, 7, 1, C('4')); D.rect(x - 3, y - 14, 5, 1, C('n')); D.rect(x - 3, y - 14, 1, 1, C('l'));
      for (let k = -7; k <= 6; k += 2) D.px(x + k, y - 10, C('9')); D.rect(x - 7, y - 9, 14, 1, '1');
      D.rect(x - 2, y - 23, 1, 7, '1'); D.rect(x - 1, y - 23, 4, 1, C('q')); D.rect(x - 1, y - 22, 3, 1, C('r')); D.px(x + 2, y - 22, C('q'));
    });
    D.g.drawImage(cv, x - 40, y - 24);
    // the lit cabin windows, the props at the stern
    for (let k = 0; k < 5; k++) D.px(x - 14 + k * 7, y + 11, tint || ((f >> 4) + k & 1 ? 'n' : 'o'));
    const p = (f >> 1) & 1; line(x + 35, y - 6 + p * 2, x + 35, y + 6 - p * 2, '8'); D.px(x + 34, y, '1');
  },
  // a supply carrier: a fat grey gasbag with its gores, a banded nose cap, striped fins, the crate slung under it in a net
  paintCarrier(x, y, f, tint, e) {
    const cv = this.body('carr' + (e.item === 'R' ? 'R' : 'P'), tint, 60, 42, 30, 14, (C, x, y) => {
      ell(x, y, 23, 10, '1'); ell(x, y, 22, 9, C('8')); ell(x, y + 3, 21, 6, C('9')); ell(x, y, 21, 7, C('8')); ell(x - 1, y - 3, 18, 5, C('6')); ell(x - 3, y - 6, 9, 1, C('7')); D.px(x - 12, y - 4, C('7'));
      // the gores: seams that bow with the envelope, a rivet where each meets the band
      for (let k = -16; k <= 16; k += 8) for (let dy = -8; dy <= 8; dy++) { const hw = 9 * Math.sqrt(Math.max(0, 1 - k * k / 600)); if (Math.abs(dy) < hw) D.px(x + k + Math.round(k / 16 * (1 - (dy / 9) ** 2) * 2), y + dy, C('9')); }
      for (let k = -18; k <= 18; k++) D.px(x + k, y + 4 + Math.round((k / 22) ** 2 * 3), C(k & 1 ? '9' : '1'));
      // the nose cap and the fins (red and white)
      ell(x - 21, y, 2, 5, '1'); ell(x - 21, y, 1, 4, C('E')); D.px(x - 22, y - 1, C('D'));
      D.rect(x + 20, y - 10, 6, 20, '1'); D.rect(x + 21, y - 9, 4, 18, C('9')); D.rect(x + 21, y - 9, 4, 3, C('q')); D.rect(x + 21, y + 6, 4, 3, C('q')); D.rect(x + 21, y - 1, 4, 2, C('7'));
      // the net and the crate: planks, iron corners, the letter
      line(x - 10, y + 8, x - 6, y + 14, '1'); line(x + 10, y + 8, x + 6, y + 14, '1'); line(x - 3, y + 9, x - 3, y + 14, '1'); line(x + 3, y + 9, x + 3, y + 14, '1');
      const R = e.item === 'R';
      D.rect(x - 8, y + 14, 16, 11, '1'); D.rect(x - 7, y + 15, 14, 9, C(R ? 'j' : 'r')); D.rect(x - 7, y + 15, 14, 1, C(R ? 'i' : 'q'));
      for (let k = 0; k < 3; k++) D.rect(x - 7, y + 18 + k * 3, 14, 1, C(R ? 'k' : 'f'));
      for (const [cx, cy] of [[-7, 15], [6, 15], [-7, 23], [6, 23]]) D.px(x + cx, y + cy, C('m'));
      D.text(R ? 'R' : 'P', x - 3, y + 16, tint || (R ? '7' : 'm'), { sh: false });
    });
    D.g.drawImage(cv, x - 30, y - 14);
    if ((f >> 4) & 1) D.px(x - 23, y, 'p');
  },
  drawMan(m) {
    const S = this.S, x = Math.round(m.x - S.cam), y = Math.round(m.y);
    if (m.fall) { D.spr('crew', x - 2, y - 3, { rot: m.t * 0.4 }); return; }
    D.spr('chute', x - 7, y - 12);
    if (!m.nocatch && ((S.frame >> 4) & 1)) { D.px(x - 9, y - 4, 'l'); D.px(x + 9, y - 4, 'l'); }
  },
  drawBullet(b, cam) {
    const x = b.x - cam, y = b.y, f = this.S.frame;
    // enemy shots are drawn large, with a dark rim and a pulsing halo, so they read against cloud and sky alike
    // (こあ 2026-12-12「敵の球を大きく表示（弾幕シューみたいになるので）」); the hit test is still the centre point
    if (b.k === 'ebul' || b.k === 'ebulB') {
      const [c1, c2, c3] = b.k === 'ebul' ? ['r', 'p', 's'] : ['A', 'y', 'x'], ph = (f + b.t) >> 2 & 1;
      if (ph) ring(x, y, 6, c1, 1);
      disc(x, y, 5, '1'); disc(x, y, 4, c1); disc(x, y, 3, ph ? c2 : c3); disc(x, y, 1, '7'); D.px(x - 2, y - 2, '7');
    } else if (b.k === 'shard') { disc(x, y, 3, '1'); disc(x, y, 2, (f >> 1) & 1 ? 'n' : 'm'); D.px(x, y, '7'); }
    else if (b.k === 'bomb') D.spr('bomb', x - 1, y - 3);
    else if (b.k === 'flak') { D.spr('flak', x - 2, y - 2, { tint: (b.fuse - b.t < 20 ? (b.t >> 1) & 1 : (b.t >> 3) & 1) ? { o: 'p', m: '7' } : null }); }
    else if (b.k === 'big') { if ((f >> 2) & 1) ring(x, y, 8, 'o', 1); disc(x, y, 7, '1'); disc(x, y, 6, 'o'); disc(x, y, 4, (f >> 2) & 1 ? 'p' : 'n'); disc(x, y, 2, 'l'); D.px(x - 2, y - 2, '7'); }
  },
  drawFx(fx, cam) {
    const x = fx.x - cam, y = fx.y;
    switch (fx.k) {
      case 'chunk': D.px(x, y, fx.t > 6 ? fx.c : '9'); break;
      case 'fb': {   // a fireball that cools into smoke (fireball(): stamped from the frames worked out once)
        const age = fx.L - fx.t; if (age < 0) break;
        const ph = Math.min(FB_N - 1, Math.floor(age / fx.L * FB_N)), e = fireball(Math.max(3, Math.min(18, Math.round(fx.r))), ph, fx.sd);
        D.g.drawImage(e.cv, Math.round(x) - e.o, Math.round(y) - e.o);
        break;
      }
      case 'ember': { const k = 1 - fx.t / fx.L, c = k < 0.25 ? 'l' : k < 0.5 ? 'm' : k < 0.75 ? 'n' : 'o'; D.px(fx.px - cam, fx.py, k < 0.5 ? 'n' : 'r'); D.px(x, y, c); if (k < 0.5) { D.px(x + 1, y, c); D.px(x, y + 1, c); D.px(x + 1, y + 1, k < 0.25 ? '7' : c); } break; }
      case 'deb': { const sp = (this.S.frame * 0.3 + fx.sp * 6) | 0; if (fx.tx != null) D.px(fx.tx - cam, fx.ty, '9'); if (fx.sz > 1) { D.rect(x - 1, y - 1, (sp & 1) ? 3 : 2, (sp & 1) ? 2 : 3, '1'); D.px(x, y - 1, '9'); } else { D.px(x, y, '1'); D.px(x + ((sp & 1) ? 1 : 0), y + ((sp & 1) ? 0 : 1), '9'); } break; }
      case 'shock': { const k = 1 - fx.t / fx.L, r = fx.r * (1 - (1 - k) * (1 - k)); ring(x, y, r, k < 0.4 ? '7' : k < 0.7 ? '6' : '8', k < 0.5 ? 1 : 2); break; }
      case 'smoke': { const r = fx.t > 20 ? 1 : fx.t > 10 ? 2 : 3; ell(x, y, r, r, fx.t > 10 ? fx.c : (fx.c === '1' ? '2' : '8')); break; }
      case 'fire': D.px(x, y, fx.t > 10 ? 'l' : fx.t > 5 ? 'n' : 'o'); D.px(x, y - 1, fx.t > 8 ? 'm' : 'o'); break;
      case 'flash': { const r = fx.r * (1 - fx.t / 18), k = Math.min(1, fx.t / 8);
        SC.zGlow(x, y, fx.r * 2.4 * (1.1 - k * 0.3), [[0, 'l', 0.55 * k], [0.35, 'n', 0.3 * k], [1, 'o', 0]]);   // the blast lights the air round it (translucent)
        disc(x, y, Math.max(1, Math.round(r * 0.6)), fx.t > 8 ? '7' : 'l'); ring(x, y, r, fx.t > 6 ? 'm' : 'o', 1); break; }
      case 'hitF': if (fx.t > 4) { disc(x, y, 3, '7'); } else ring(x, y, 4, 'n', 1); break;
      case 'muz': { const a = fx.a; D.px(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 'l'); if (fx.t > 2) { disc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2, '7'); } break; }
      case 'muzB': disc(x + Math.cos(fx.a) * 3, y + Math.sin(fx.a) * 3, fx.t > 3 ? 4 : 2, fx.t > 3 ? '7' : 'l'); ring(x, y, 8 - fx.t, 'n', 2); break;
      case 'puff': ring(x, y, 5 - fx.t / 3, '8', 2); break;
      case 'spark': D.px(x, y, 'l'); D.px(x + 1, y - 1, '7'); D.px(x - 1, y + 1, 'm'); break;
      case 'fall': D.spr(fx.spr, x - 10, y - 6, { rot: (50 - fx.t) * 0.12 * (fx.flip ? 1 : -1), flip: fx.flip, tint: { q: 'r', p: 'r', i: 'j', E: '9' } }); break;
      case 'wreck': { this.paintCorvette(x, y, this.S.frame, null, {}); for (let i = 0; i < 4; i++) D.px(x - 20 + i * 12 + Math.random() * 4, y - 6 + Math.random() * 10, 'n'); break; }
    }
  },

  /* ---- HUD, gauges ---- */
  drawHud() {
    const S = this.S, def = this.def();
    D.rect(0, 0, SW, OY, '0');
    if (S.tut) {
      D.text('TRAINING', 8, 4, 'n'); D.text((S.tut.i + 1) + ' / ' + TUT.length, 312, 4, '7', { a: 'r' });
      for (let i = 0; i < TUT.length; i++) D.rect(124 + i * 12, 6, 9, 4, i < S.tut.i || (i === S.tut.i && S.tut.ok) ? 'm' : i === S.tut.i ? '7' : '2');
      return;
    }
    D.text('1UP', 8, 0, 'p'); for (let i = 0; i < Math.min(5, S.lives - 1); i++) D.spr('life', 36 + i * 16, 0);
    D.text(D.num(S.score), 8, 8, '7');
    const lock = this.bossLock();
    if (lock > 0) { if ((S.frame >> 2) & 1) D.text('LOCKED ON', 160, 0, 'p', { a: 'c' }); D.text('BREAK THE BEAM', 160, 8, '7', { a: 'c' }); }
    else if (S.spot > 0) { D.text('SPOTTED', 160, 0, 'p', { a: 'c' }); if ((S.frame >> 3) & 1) D.text('FIRE x2', 160, 8, 'p', { a: 'c' }); }
    else if (((S.frame - (S.stageF || 0)) / 180 | 0) % 2 === 0) { D.text('STAGE ' + (S.round > 1 ? S.round + '-' : '') + (S.stage + 1), 160, 0, 'm', { a: 'c' }); D.text(def.name, 160, 8, '7', { a: 'c' }); }
    else { D.text('HI-SCORE', 160, 0, 'n', { a: 'c' }); D.text(D.num(Math.max(S.score, this.hi())), 160, 8, '7', { a: 'c' }); }
    D.text(S.gm === 'arcade' ? 'ARCADE' : S.gm === 'easy' ? 'EASY' : 'NORMAL', 312, 0, '9', { a: 'r', sh: false });
  },
  drawGauges() {
    const S = this.S, y = OY + PH, f = S.frame;
    D.rect(0, y, SW, 12, '0'); D.rect(0, y, SW, 1, '2');
    // HULL
    const hk = S.hull / HULL_MAX, low = hk < 0.3;
    D.text('HULL', 4, y + 3, low && (f >> 3) & 1 ? 'p' : 'E');
    D.rect(38, y + 3, 62, 7, '1'); D.rect(39, y + 4, Math.ceil(60 * hk), 5, low ? 'p' : hk < 0.6 ? 'm' : 'h'); for (let i = 1; i < 5; i++) D.rect(38 + i * 12, y + 4, 1, 5, '0');
    // CREW
    D.text('CREW', 106, y + 3, 'x');
    for (let i = 0; i < CREW_MAX; i++) { const x = 140 + i * 6, on = i < S.crew, busy = on && i >= S.crew - S.workers.length; D.rect(x + 1, y + 3, 3, 2, on ? 'b' : '2'); D.rect(x, y + 5, 5, 3, on ? (busy ? 'n' : 'A') : '2'); D.rect(x + 1, y + 8, 3, 2, on ? 'F' : '2'); }
    // the stations: upper gun, lower gun, engine
    [['up', 'U'], ['lo', 'L'], ['eng', 'E']].forEach(([k, ch], i) => {
      const s = S.st[k], x = 180 + i * 10, c = s.broken ? (S.workers.some(w => w.k === k && w.state === 'fix') ? ((f >> 3) & 1 ? 'm' : 'n') : ((f >> 2) & 1 ? 'p' : 'q')) : 'h';
      D.rect(x, y + 2, 9, 9, c); D.text(ch, x + 1, y + 3, '0', { sh: false });
      if (s.broken && s.fix) D.rect(x, y + 10, Math.round(9 * s.fix), 1, 'C');
    });
    // BROADSIDE: three barrels, then the gauge; full, it flashes READY
    const ready = S.bs >= 1 && !S.bside;
    for (let i = 0; i < 3; i++) { D.rect(212, y + 3 + i * 3, 9, 2, ready ? 'm' : '8'); D.px(221, y + 3 + i * 3, ready && (f >> 2) & 1 ? 'l' : '9'); }
    D.rect(224, y + 2, 56, 9, '1'); D.rect(225, y + 3, Math.ceil(54 * S.bs), 7, ready ? ((f >> 3) & 1 ? 'l' : 'm') : 'o');
    if (ready) D.text('READY', 252, y + 3, '0', { a: 'c', sh: false });
    if (S.rdT > 0 && (S.rdT >> 2) & 1) D.frame(222, y, 60, 13, '7');
    // POWER
    D.text('P', 286, y + 3, 'p'); for (let i = 0; i < 3; i++) D.rect(295 + i * 8, y + 4, 6, 5, i < S.power ? 'p' : '2');
  },
  banner(txt, c, dy) { const w = D.tw(txt, 2) + 24; D.rect(160 - w / 2, 104 + (dy || 0), w, 26, '0'); D.frame(160 - w / 2, 104 + (dy || 0), w, 26, c); D.text(txt, 160, 110 + (dy || 0), c, { a: 'c', s: 2 }); },
  // the stage card (こあ 2026-12-11「STAGE1とかのUIをゲームのデザインに合わせて凝ったグラフィックに」): two riveted steel blast
  // shutters slam shut across the sky with a jolt (hazard stripes on their edges), a bolted brass plate carries the stage
  // number in heavy brass letters and the area's name stamped into it, two pressure gauges swing up to the mark, and the
  // captain's orders tick out on a teleprinter strip. The plate lifts away and the shutters part as READY! comes
  drawIntro() {
    const S = this.S, def = this.def(), t = S.t, C = BBCard;
    if (S.tut) return;
    const Y0 = 60, Y1 = 170, cl = C.inn(C.k(t, 0, 12)), op = C.out(C.k(t, 134, 150));
    const half = Math.round(160 * cl * (1 - op)), jolt = t >= 12 && t < 20 ? ((t & 1) ? 2 : -1) : 0, y0 = Y0 + jolt;
    if (half <= 0) return;
    // the shutters: plates, rivets, a seam and hazard stripes along the top and bottom
    for (const side of [0, 1]) {
      const x0 = side ? SW - half : 0, w = half;
      D.rect(x0, y0, w, Y1 - Y0, '9');
      for (let px = side ? SW - 40 : 0; side ? px > x0 - 40 : px < x0 + w; px += side ? -40 : 40) {
        const a = Math.max(x0, px), b = Math.min(x0 + w, px + 40); if (b <= a) continue;
        D.rect(a, y0 + 12, b - a, 1, '8'); D.rect(a, Y1 + jolt - 13, b - a, 1, '2');
        if (px + 39 < x0 + w && px + 39 >= x0) D.rect(px + 39, y0 + 12, 1, Y1 - Y0 - 24, '2');
        for (let ry = y0 + 16; ry < Y1 + jolt - 14; ry += 10) for (const rx of [px + 4, px + 35]) if (rx >= a && rx < b - 1) { D.px(rx, ry, '8'); D.px(rx + 1, ry + 1, '2'); }
      }
      for (let x = x0; x < x0 + w; x++) for (const yy of [y0, Y1 + jolt - 10]) for (let k = 0; k < 10; k++) D.px(x, yy + k, ((x + k + (side ? 0 : 5)) >> 3) & 1 ? 'm' : '0');
      const ex = side ? x0 : x0 + w - 2; D.rect(ex, y0, 2, Y1 - Y0, side ? '8' : '2');
    }
    if (cl < 1) return;
    // the brass plate (it rides up and away before the shutters open)
    const lift = Math.round(C.inn(C.k(t, 122, 136)) * 140), px = 52, pw = 216, py = y0 + 14 - lift, ph = 66, pk = C.out(C.k(t, 12, 22));
    if (py + ph > 0 && pk > 0) {
      const g = D.g; g.save(); g.beginPath(); g.rect(160 - pw / 2 * pk, OY, pw * pk, PH); g.clip();
      D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'n'); D.rect(px + 1, py + 1, pw - 2, 1, 'l'); D.rect(px + 1, py + ph - 2, pw - 2, 1, 'd'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'm');
      D.rect(px + 5, py + 5, pw - 10, ph - 10, 'j'); D.frame(px + 4, py + 4, pw - 8, ph - 8, 'd'); D.frame(px + 5, py + 5, pw - 10, 1, 'k'); for (let y = py + 7; y < py + ph - 6; y += 3) D.rect(px + 6, y, pw - 12, 1, 'k');
      for (const [bx, by] of [[px + 9, py + 9], [px + pw - 10, py + 9], [px + 9, py + ph - 10], [px + pw - 10, py + ph - 10]]) { C.disc(bx, by, 2, 'd'); D.px(bx - 1, by - 1, 'l'); D.rect(bx - 1, by, 3, 1, 'e'); }
      const head = 'STAGE ' + C.num(S), sty = { s: 3, sp: head.length > 7 ? -2 : 0, fill: ['l', 'm', 'm', 'n', 'n', 'o', 'd'], hi: 'D', lo: 'e', ol: 'e', ol2: 'k', sh: '0', sd: 1, a: 'c' };
      if (S.round > 1) D.text('ROUND ' + S.round, 160, py + 8, 'm', { a: 'c', sh: 'k' });
      C.big(head, 160, py + (S.round > 1 ? 18 : 13), Object.assign(sty, { fx: i => t < 22 + i * 2 ? { hide: 1 } : t < 24 + i * 2 ? { dy: -3 } : null }));
      if (t > 36) { D.rect(px + 30, py + 42, pw - 60, 13, 'n'); D.rect(px + 30, py + 42, pw - 60, 1, 'l'); D.rect(px + 30, py + 54, pw - 60, 1, 'd'); D.text(def.name, 160, py + 45, 'e', { a: 'c', sh: 'l' }); }
      g.restore();
      // pressure gauges either side, needles swinging up and settling
      for (const [gx, sd] of [[px - 22, 0], [px + pw + 21, 1]]) {
        const gy = py + 33; C.disc(gx, gy, 15, '2'); C.disc(gx, gy, 13, 'D'); C.ring(gx, gy, 13, 'n'); C.ring(gx, gy, 14, 'd');
        for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.75 + i * 0.1875); D.px(gx + Math.cos(a) * 11, gy + Math.sin(a) * 11, i > 6 ? 'q' : '0'); }
        const v = C.k(t, 16 + sd * 6, 40 + sd * 6), a = Math.PI * (0.75 + 1.5 * (v * 0.78 + (v >= 1 ? 0.01 * Math.sin(t / 3 + sd) : C.swing(v * 40, 14, 12) * 0.12 * v)));
        for (let r = 0; r < 10; r++) D.px(gx + Math.cos(a) * r, gy + Math.sin(a) * r, 'q');
        D.rect(gx - 1, gy - 1, 3, 3, '0');
      }
    }
    // the orders on a teleprinter strip
    if (t > 48 && t < 134) {
      const q = 'ORDERS: ' + (['ALL GUNS READY', 'HOLD STEADY IN THE STORM', 'FLAK BELOW - WATCH THE FLOOR', 'STAY OUT OF THE LIGHTS', 'FOR THE SKY ROUTES!'][S.stage] || ''), w = D.tw(q) + 20, y = Y1 + jolt - 27;
      D.rect(160 - (w >> 1), y, w, 15, 'D'); D.rect(160 - (w >> 1), y + 15, w, 1, 'E');
      for (let x = 160 - (w >> 1) + 3; x < 160 + (w >> 1) - 2; x += 6) { D.px(x, y + 1, 'E'); D.px(x, y + 13, 'E'); }   // the sprocket holes
      const n = Math.floor((t - 48) * 0.9), tx = C.type(q, t - 48, 0.9);
      D.text(tx, 160 - (w >> 1) + 10, y + 4, '1', { sh: false }); if (n < q.length || (t >> 3) & 1) D.rect(160 - (w >> 1) + 10 + tx.length * 8, y + 4, 6, 7, 'q');
    }
  },
  // the stage-clear screen (こあ 2026-12-12「STAGE CLEARをグラフィカルな描写にしてほしい」): the corps' winged brass medal opens its
  // wings over a slowly turning sunburst, a crimson ribbon unfurls under it and STAGE CLEAR is stamped onto it letter by letter
  // in brass, sparks twinkle round the medal; then the captain's log card slides up from below and the bonuses count up line by
  // line — the hull gauge, the crew in little figures, and a red PERFECT rubber stamp slammed on a stage with no ship lost
  drawTally() { const g = D.g; g.save(); g.beginPath(); g.rect(0, OY, SW, PH); g.clip(); this.drawClearArt(); g.restore(); },
  drawClearArt() {
    const S = this.S, t = S.t, C = BBCard, g = D.g, cx = 160, my = 58;
    if (t < 24) return;
    const ko = C.out(C.k(t, 24, 44)), kw = C.back(C.k(t, 28, 46));
    // sunburst behind the medal: 14 rays in a 50% dither, turning slowly
    if (!this._dz) { const c = BB.cv(2, 2); const x = c.getContext('2d'); x.fillStyle = BB.PAL.n; x.fillRect(0, 0, 1, 1); x.fillRect(1, 1, 1, 1); this._dz = g.createPattern(c, 'repeat'); }
    const R = 92 * ko, rot = t * 0.006;
    g.save(); g.fillStyle = this._dz; g.beginPath();
    for (let i = 0; i < 14; i++) { const a0 = rot + i * Math.PI / 7, a1 = a0 + 0.11; g.moveTo(cx, my); g.lineTo(cx + Math.cos(a0) * R, my + Math.sin(a0) * R); g.lineTo(cx + Math.cos(a1) * R, my + Math.sin(a1) * R); g.closePath(); }
    g.fill(); g.restore();
    // the wings: five feathers a side, longest on top, sweeping open
    for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) {
      const len = (52 - i * 8) * kw, fy = my - 9 + i * 5, x0 = cx + sd * 15, x1 = x0 + sd * len, lift = (4 - i) * 1.5 * kw;
      if (len < 2) continue;
      g.fillStyle = BB.PAL[['l', 'm', 'm', 'n', 'n'][i]]; g.beginPath(); g.moveTo(x0, fy); g.lineTo(x1, fy - lift - 3); g.lineTo(x1 - sd * 6, fy - lift + 4); g.lineTo(x0, fy + 5); g.closePath(); g.fill();
      g.fillStyle = BB.PAL.d; g.fillRect(Math.round(Math.min(x0, x1 - sd * 6)), Math.round(fy + 4), Math.round(Math.abs(x1 - sd * 6 - x0)), 1);
    }
    // the medal: brass ring, crimson enamel, the ALBATROSS in brass
    const mr = Math.round(18 * C.back(C.k(t, 24, 36)));
    if (mr > 1) {
      C.disc(cx + 1, my + 2, mr, '0'); C.disc(cx, my, mr, 'd'); C.disc(cx, my, mr - 1, 'm'); C.ring(cx, my, mr - 1, 'l');
      if (mr > 6) {
        C.disc(cx, my, mr - 4, 'e'); C.disc(cx, my, mr - 5, 'r'); C.ring(cx, my, mr - 5, 'q');
        if (mr >= 16) {   // the airship: envelope, gondola, fins
          // (centred on the medal with the tail fins: the ship cx − 9 … cx + 9, my − 4 … my + 5; こあ2 2026-12-13「ロゴが円の中心にいない」「後ろの黄色い羽部分も含めて中央に」)
          D.rect(cx - 6, my - 3, 15, 6, 'm'); D.rect(cx - 7, my - 2, 17, 4, 'm'); D.rect(cx - 4, my - 3, 11, 1, 'l');
          D.rect(cx - 5, my + 2, 13, 1, 'd'); D.rect(cx - 2, my + 4, 7, 2, 'n'); D.px(cx - 1, my + 3, 'd'); D.px(cx + 3, my + 3, 'd');
          D.rect(cx - 9, my - 4, 2, 3, 'n'); D.rect(cx - 9, my + 2, 2, 3, 'n');
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; D.px(cx + Math.cos(a) * (mr - 2.5), my + Math.sin(a) * (mr - 2.5), 'd'); }
        }
      }
    }
    // the ribbon: unfurls from the middle, folded tails with notched ends, STAGE CLEAR stamped on in brass
    const rw = Math.round(118 * C.out(C.k(t, 34, 48))), ry = my + 24;
    if (rw > 2) {
      for (const sd of [-1, 1]) {   // tails, behind
        const tx = cx + sd * (rw - 6);
        g.fillStyle = BB.PAL.r; g.beginPath(); g.moveTo(tx, ry + 4); g.lineTo(tx + sd * 22, ry + 4); g.lineTo(tx + sd * 15, ry + 13); g.lineTo(tx + sd * 22, ry + 22); g.lineTo(tx, ry + 22); g.closePath(); g.fill();
        g.fillStyle = BB.PAL.f; g.beginPath(); g.moveTo(tx, ry + 18); g.lineTo(tx - sd * 0, ry + 22); g.lineTo(tx - sd * 7, ry + 18); g.closePath(); g.fill();
      }
      D.rect(cx - rw + 1, ry + 1, rw * 2, 20, '0');
      D.rect(cx - rw, ry, rw * 2, 19, 'q'); D.rect(cx - rw, ry + 1, rw * 2, 1, 'p'); D.rect(cx - rw, ry + 17, rw * 2, 2, 'r');
      D.rect(cx - rw, ry + 3, rw * 2, 1, 'm'); D.rect(cx - rw, ry + 15, rw * 2, 1, 'm');   // brass piping
      for (let x = cx - rw + 3; x < cx + rw - 2; x += 4) D.px(x, ry + 9, (x >> 2) & 1 ? 'r' : 'q');
    }
    if (t >= 46) {
      const sty = { s: 2, fill: ['l', 'm', 'm', 'n', 'n', 'o', 'd'], hi: 'D', lo: 'e', ol: 'e', ol2: 'f', sh: '0', sd: 1, a: 'c' };
      C.big('STAGE CLEAR', cx, ry + 2, Object.assign(sty, { fx: i => t < 46 + i * 2 ? { hide: 1 } : t < 48 + i * 2 ? { dy: -3 } : null }));
    }
    if (t >= 70) D.text('STAGE ' + C.num(S) + '  ' + this.def().name, cx, ry + 27, 'D', { a: 'c' });
    // sparks round the medal
    if (t >= 40) { const r = C.rnd(7); for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = 26 + r() * 46, ph = (t + i * 13) % 40; if (ph < 12) C.spark(cx + Math.cos(a) * d * 1.4, my + Math.sin(a) * d * 0.6, ph < 6 ? 2 : 1, 'l', 'm'); } }
    // the captain's log card
    if (t < 150) return;
    const cy = Math.round(118 + 90 * (1 - C.out(C.k(t, 150, 166)))), cw = 196, chh = 76, x0 = cx - cw / 2;
    D.rect(x0 + 3, cy + 3, cw, chh, '0'); D.rect(x0, cy, cw, chh, 'D'); D.frame(x0, cy, cw, chh, 'F');
    for (let y = cy + 15; y < cy + chh - 4; y += 13) D.rect(x0 + 4, y, cw - 8, 1, 'E');
    D.rect(x0 + 22, cy + 2, 1, chh - 4, 's');   // the margin
    for (const bx of [x0 + 10, x0 + cw - 11]) { D.rect(bx - 4, cy - 3, 9, 6, 'd'); D.rect(bx - 3, cy - 2, 7, 4, 'm'); D.px(bx - 2, cy - 2, 'l'); }   // brass clips
    D.text("CAPTAIN'S LOG", x0 + 28, cy + 5, 'e', { sh: false });
    const cnt = (v, a) => Math.round((v || 0) * C.k(t, a, a + 22));
    const row = (i, a, label, val, icon) => {
      if (t < a) return; const y = cy + 19 + i * 13;
      icon(x0 + 6, y); D.text(label, x0 + 28, y + 1, 'e', { sh: false }); D.text(String(cnt(val, a)), x0 + cw - 8, y + 1, 'f', { a: 'r', sh: false });
    };
    row(0, 160, 'HULL ' + String(S.hull).padStart(3, ' ') + ' x 100', S.hb, (x, y) => { D.rect(x, y + 2, 13, 6, 'f'); D.rect(x + 1, y + 3, Math.ceil(11 * S.hull / HULL_MAX), 4, 'h'); });
    row(1, 188, 'CREW ' + String(S.crew).padStart(3, ' ') + ' x1000', S.cb, (x, y) => { for (let k = 0; k < 2; k++) { D.rect(x + 2 + k * 7, y + 1, 3, 2, 'b'); D.rect(x + 1 + k * 7, y + 3, 5, 3, 'A'); D.rect(x + 2 + k * 7, y + 6, 3, 2, 'F'); } });
    row(2, 216, 'NO MISS', S.nb, (x, y) => { D.rect(x + 1, y + 1, 11, 7, S.nb ? 'm' : 'E'); D.px(x + 6, y + 4, S.nb ? 'l' : 'F'); });
    // PERFECT: a rubber stamp slammed on askew
    if (S.nb && t >= 228) {
      const k = C.k(t, 228, 234), sc = 1 + (1 - k) * 1.2;
      g.save(); g.translate(x0 + cw - 60, cy + 65); g.rotate(-0.12); g.scale(sc, sc); g.globalAlpha = k < 1 ? 0.6 : 0.88;
      D.frame(-34, -9, 68, 18, 'q'); D.frame(-32, -7, 64, 14, 'q'); D.text('PERFECT', 0, -3, 'q', { a: 'c', sh: false });
      g.restore();
    }
    if (t > 200 && (t >> 4) & 1) D.text('A  NEXT', x0 + cw - 4, cy + chh + 4, '8', { a: 'r' });
  },
  drawTutCap() {
    const S = this.S, tu = S.tut, T = this.tutLines(); if (!T) return;
    const big = T.ja || T.u, lines = T.l || T, lh = big ? 18 : 10;
    const h = lines.length * lh + (big ? 6 : 8), w = Math.min(316, Math.max(...lines.map(l => T.u ? BB.TF.w(l) : T.ja ? this.jw(l) : D.tw(l))) + 16), x = Math.round(160 - w / 2), y = 20;
    D.rect(x, y, w, h, '0'); D.frame(x, y, w, h, tu.ok ? 'm' : 'n');
    lines.forEach((l, i) => T.u ? BB.TF.text(l, 160, y + 3 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }) : T.ja ? this.jtext(l, 160, y + 3 + i * lh, tu.ok ? 'm' : '7', { a: 'c' }) : D.text(l, 160, y + 5 + i * 10, tu.ok ? 'm' : '7', { a: 'c' }));
    if (tu.ok) D.text('OK!', 160, y + h + 6, 'm', { a: 'c', s: 2 });
    else if (TUT[tu.i].n > 1) D.text(tu.cnt + ' / ' + TUT[tu.i].n, 160, y + h + 4, '8', { a: 'c' });
  },


  // ---- CONTINUE? / GAME OVER / THE END (こあ 2026-12-12「コンティニューやゲームオーバーやクリアの画面をいい感じにデザインされた画面に」):
  // the corps' brass and steel like the stage card and the stage-clear medal
  // a riveted brass plate (x, y, w, h) with a dark green enamel field
  brassPlate(px, py, pw, ph) {
    const C = BBCard;
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'n'); D.rect(px + 1, py + 1, pw - 2, 1, 'l'); D.rect(px + 1, py + ph - 2, pw - 2, 1, 'd'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'm');
    D.rect(px + 5, py + 5, pw - 10, ph - 10, 'j'); D.frame(px + 4, py + 4, pw - 8, ph - 8, 'd'); for (let y = py + 7; y < py + ph - 6; y += 3) D.rect(px + 6, y, pw - 12, 1, 'k');
    for (const [bx, by] of [[px + 9, py + 9], [px + pw - 10, py + 9], [px + 9, py + ph - 10], [px + pw - 10, py + ph - 10]]) { C.disc(bx, by, 2, 'd'); D.px(bx - 1, by - 1, 'l'); D.rect(bx - 1, by, 3, 1, 'e'); }
  },
  // the teleprinter strip of the stage card, typing q from frame t0
  teletype(q, y, t, t0) {
    const C = BBCard, w = D.tw(q) + 20;
    D.rect(160 - (w >> 1), y, w, 15, 'D'); D.rect(160 - (w >> 1), y + 15, w, 1, 'E');
    for (let x = 160 - (w >> 1) + 3; x < 160 + (w >> 1) - 2; x += 6) { D.px(x, y + 1, 'E'); D.px(x, y + 13, 'E'); }
    const tx = C.type(q, t - t0, 0.9); D.text(tx, 160 - (w >> 1) + 10, y + 4, '1', { sh: false });
    if (tx.length < q.length || (t >> 3) & 1) D.rect(160 - (w >> 1) + 10 + tx.length * 8, y + 4, 6, 7, 'q');
  },
  // CONTINUE?: the engine-room telegraph — a big brass dial whose pointer steps round from 9 to 0, the count on the enamel
  // plate below it; YES / NO are the two handles of the telegraph, the chosen one thrown forward
  drawContinue() {
    const S = this.S, t = S.t, C = BBCard, n = Math.max(0, 9 - Math.floor(t / 60)), f = (t % 60) / 60, cs = S.cs || 0, g = D.g;
    g.save(); g.beginPath(); g.rect(0, OY, SW, PH); g.clip();
    C.dim(SW, SH, '0', Math.min(11, t / 2), OY, OY + PH);
    // the story under the dial (bitbox-spec §2「幕間は物語を演じる」): the ALBATROSS, holed and smoking, sinks toward the cloud
    // sea at the lower left; the Black Squall's biplanes gather round her one a second like gulls, circling tighter, and
    // from 3 a dive bomber noses down at her
    const kk = C.clamp(1 - (n - (1 - f)) / 9, 0, 1), shx = 48, shy = 168 + kk * 26;
    this.zepWreck(shx, shy, t, 0.12 + kk * 0.18);
    for (let i = 0; i < 9; i++) { const at = 20 + i * 60; if (t < at) continue; const a = C.out(C.k(t, at, at + 50)), q = this.gnatRing(i, t, shx, shy, kk); D.spr((t >> 2) + i & 1 ? 'gnat1' : 'gnat0', q[0] + (1 - a) * 300 - 12, q[1] - (1 - a) * 60 - 7, { flip: q[2] }); }
    if (n <= 3) { const k3 = C.k(t, 400, 470), hx = 160 + (1 - k3) * 200 - 120 * k3, hy = 30 + k3 * 60; D.spr('hornet', hx - 11, hy - 6, { rot: 0.5 }); }
    for (let i = 0; i < 6; i++) D.rect(0, 216 + (i & 1) * 2, SW, 1, '3');
    for (let i = 0; i < 6; i++) { const x = ((i * 70 - t * 0.3) % 400 + 400) % 400 - 40; C.disc(x, 216 + (i & 1) * 6, 22, '3'); C.disc(x + 18, 220, 16, '4'); }
    const up = C.out(C.k(t, 0, 16)), dy = Math.round((1 - up) * 160), cx = 172, cy = 82 + dy, R = 54;
    // the dial: a brass rim, a cream face cut into ten sectors, the lit sector for each second left
    C.disc(cx + 3, cy + 3, R + 4, '0'); C.disc(cx, cy, R + 4, 'd'); C.disc(cx, cy, R + 3, 'n'); C.ring(cx, cy, R + 3, 'l'); C.disc(cx, cy, R, 'D'); C.ring(cx, cy, R, 'e');
    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI * 0.75 + i * Math.PI * 1.5 / 10, a1 = a0 + Math.PI * 1.5 / 10, on = 9 - i <= n;
      for (let a = a0 + 0.02; a < a1 - 0.02; a += 0.025) for (let r = R - 12; r < R - 3; r++) D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, on ? (9 - i <= 2 ? 'q' : 'i') : 'E');
      const am = (a0 + a1) / 2; D.text(String(9 - i), cx + Math.cos(am) * (R - 22) - 3, cy + Math.sin(am) * (R - 22) - 3, 9 - i === n ? 'q' : '1', { sh: false });
      D.px(cx + Math.cos(a0) * (R - 1), cy + Math.sin(a0) * (R - 1), '1');
    }
    D.text('ORDER', cx, cy + 20, 'e', { a: 'c', sh: false });
    // the pointer: steps to the next second with a little overshoot
    const v = (9 - n) + C.back(C.k(f, 0, 0.12)) - 1, a = Math.PI * 0.75 + (Math.max(0, v) + 0.5) * Math.PI * 1.5 / 10;
    for (let r = -6; r < R - 6; r++) { D.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'q'); D.px(cx + Math.cos(a) * r + 1, cy + Math.sin(a) * r, 'r'); }
    C.disc(cx, cy, 5, 'n'); C.disc(cx, cy, 3, 'm'); D.px(cx - 1, cy - 1, 'l');
    // the plate with CONTINUE? and the count
    this.brassPlate(cx - 82, cy + R + 8, 164, 40);
    C.big('CONTINUE?', cx, cy + R + 14, { s: 2, fill: ['l', 'm', 'm', 'n', 'n', 'o', 'd'], hi: 'D', ol: 'e', sh: '0', sd: 1, a: 'c' });
    D.text('CREDIT ' + BB.contN(S), cx, cy + R + 32, 'm', { a: 'c', sh: 'k' });
    // the two handles
    [['YES', -1], ['NO', 1]].forEach(([w, sd], i) => {
      const on = cs === i, bx = cx + sd * (sd < 0 ? 86 : 98), by = cy + 6, ang = (on ? -0.5 : 0.25) * sd;
      D.rect(bx - 12, by + 22, 24, 6, 'd'); D.rect(bx - 12, by + 22, 24, 1, 'n');
      g.save(); g.translate(bx, by + 24); g.rotate(ang);
      D.rect(-2, -34, 4, 34, '8'); D.rect(-2, -34, 1, 34, '6'); D.rect(-7, -40, 14, 7, on ? 'q' : '9'); D.rect(-7, -40, 14, 1, on ? 'p' : '8');
      g.restore();
      D.rect(bx - 18, by + 30, 36, 13, on ? 'n' : '2'); D.rect(bx - 18, by + 30, 36, 1, on ? 'l' : '9'); D.text(w, bx, by + 33, on ? 'e' : '8', { a: 'c', sh: false });
      if (on && (t >> 3) & 1) D.text('>', bx - 30, by + 33, 'm');
    });
    g.restore();
  },
  // the stricken ALBATROSS at (x, y): tilted nose down, flashing where she is hit, smoke and sparks pouring from the engine
  zepWreck(x, y, t, tilt) {
    const C = BBCard, g = D.g;
    for (let i = 0; i < 10; i++) { const age = (t + i * 11) % 110, px = x - 30 - age * 0.5, py = y - 10 - age * 0.6; const r = 2 + age / 16; C.disc(px, py, r, age < 30 ? '9' : age < 70 ? '2' : '1'); if (age < 8) D.rect(px - 1, py - 1, 2, 2, (t >> 1) & 1 ? 'n' : 'o'); }
    g.save(); g.translate(x, y); g.rotate(Math.round((tilt + Math.sin(t / 9) * 0.04) / 0.05) * 0.05); TURNED++; this.paintShip(0, 0, { aim: 0, prop: (t >> 3) % 8, f: t, hurt: (t >> 2) % 9 === 0 }); TURNED--; g.restore();
    if ((t >> 2) % 3 === 0) C.spark(x - 34, y - 4, 2, 'n', 'o');
  },
  // biplane i of the ring round the ship: [x, y, flip], the ring tighter as k → 1
  gnatRing(i, t, x, y, k) {
    const a = t / 40 * (i & 1 ? 1 : -1) + i * 0.7, r = (70 - k * 30) * (1 + (i % 3) * 0.15);
    return [x + 30 + Math.cos(a) * r * 1.3, y - 30 + Math.sin(a) * r * 0.5, (i & 1 ? Math.sin(a) > 0 : Math.sin(a) < 0)];
  },
  // GAME OVER: the airship goes down trailing smoke into the cloud sea; a brass plate on two chains swings down with GAME OVER
  // and the teleprinter rattles out the last message
  drawOver() {
    const S = this.S, t = S.t, C = BBCard, g = D.g;
    g.save(); g.beginPath(); g.rect(0, OY, SW, PH); g.clip();
    C.dim(SW, SH, '0', Math.min(10, t / 2), OY, OY + PH);
    // the ship, nose down, sinking and drifting, a trail of smoke puffs behind it
    const k = C.k(t, 0, 240), sx = 60 + k * 150, sy = 120 + k * k * 110;
    for (let i = 0; i < 12; i++) { const age = (t + i * 9) % 108, px = sx - age * 0.55, py = sy - age * 0.75 - 6; if (age < t) { const r = 2 + age / 18; C.disc(px, py, r, age < 30 ? '9' : age < 70 ? '2' : '1'); if (age < 10) D.rect(px - 1, py - 1, 2, 2, (t >> 1) & 1 ? 'n' : 'o'); } }
    g.save(); g.translate(sx, sy); g.rotate(0.35 + Math.sin(t / 9) * 0.05); TURNED++; this.paintShip(0, 0, { aim: 0, prop: (t >> 2) % 8, f: t, hurt: (t >> 2) & 1 && t < 60 }); TURNED--; g.restore();
    for (let i = 0; i < 6; i++) { const x = ((i * 70 - t * 0.3) % 400 + 400) % 400 - 40; C.disc(x, 210 + (i & 1) * 6, 22, '3'); C.disc(x + 18, 214, 16, '4'); }
    D.rect(0, 218, SW, 12, '4');
    // ABANDON SHIP! — the crew bail out one by one, tumble, and float down under their parachutes; the captain goes last,
    // her red pennant on the chute; the biplanes buzz round them and then peel off in a victory roll
    if (t > 16 && t < 70) D.text('ABANDON SHIP!', sx + 10, sy - 40, (t >> 3) & 1 ? 'l' : 'm', { a: 'c', sh: '0' });
    for (let i = 0; i < 5; i++) {
      const ti = 24 + i * 16; if (t < ti) continue;
      const kk = C.k(ti, 0, 240), x0 = 60 + kk * 150, y0 = 120 + kk * kk * 110 - 6, a = t - ti;
      if (a < 14) { D.spr('crew', x0 - 6 - a * 0.8, y0 + a * a * 0.05, { rot: a * 0.5 }); continue; }
      const x = x0 - 18 - (a - 14) * 0.18 + Math.sin(a / 22 + i) * 8, y = Math.min(198, y0 + 6 + (a - 14) * 0.25);
      D.spr('chute', x - 7, y - 12); if (i === 4) { D.rect(x - 1, y - 20, 1, 6, '1'); D.rect(x, y - 20, 5, 3, (t >> 3) & 1 ? 'q' : 'p'); }
    }
    for (let i = 0; i < 5; i++) { const a = t / 30 + i * 1.25, gx = t < 120 ? 170 + Math.cos(a) * 100 : 170 + Math.cos(a) * 100 + (t - 120) * 3, gy = 160 + Math.sin(a) * 30 - Math.max(0, t - 120) * 1.2; D.spr((t >> 2) + i & 1 ? 'gnat1' : 'gnat0', gx - 12, gy - 7, { flip: Math.sin(a) > 0 }); }
    // the plate on its chains
    const drop = C.bounce(C.k(t, 14, 40)), pw = 232, ph = 56, px = 160 - pw / 2, py = Math.round(28 - (1 - drop) * 80), sw = t > 40 ? C.swing(t - 40, 60, 80) * 0.03 : 0;
    for (const cx of [px + 24, px + pw - 25]) for (let y = py - 2; y > OY - 8; y -= 4) { D.rect(cx - 1, y - 3, 3, 3, '9'); D.px(cx, y - 2, '1'); }
    g.save(); g.translate(160, py); g.rotate(sw); g.translate(-160, -py); TURNED++;
    this.brassPlate(px, py, pw, ph);
    C.big('GAME OVER', 160, py + 18, { s: 3, sp: -3, fill: ['s', 'p', 'p', 'q', 'q', 'r', 'r'], hi: 'D', lo: 'f', ol: 'f', ol2: 'k', sh: '0', sd: 1, a: 'c', fx: i => t < 40 + i * 3 ? { hide: 1 } : t < 42 + i * 3 ? { dy: -3 } : null });
    TURNED--; g.restore();
    if (t > 80) this.teletype('MESSAGE: AIRSHIP DOWN - CREW SAFE', 92, t, 80);
    if (t > 150 && S.score > 0) D.text('SCORE ' + D.num(S.score), 160, 112, 'l', { a: 'c', sh: '0' });
    g.restore();
  },
  // THE END: dawn over the cloud sea — the corps' winged medal over a turning sunburst, a crimson ribbon with THE END in brass,
  // the airship sailing past and the last order on the teleprinter
  drawTheEnd() {
    const S = this.S, t = S.t, C = BBCard, g = D.g, cx = 160, my = 64; D.clear('0'); this.skyBg(t, 'dawn');
    const R = 110, rot = t * 0.004; g.fillStyle = BB.PAL.n; g.globalAlpha = 0.35; g.beginPath();
    for (let i = 0; i < 16; i++) { const a0 = rot + i * Math.PI / 8, a1 = a0 + 0.1; g.moveTo(cx, my); g.lineTo(cx + Math.cos(a0) * R, my + Math.sin(a0) * R); g.lineTo(cx + Math.cos(a1) * R, my + Math.sin(a1) * R); g.closePath(); }
    g.fill(); g.globalAlpha = 1;
    // the ship sails across
    const sx = ((t * 0.5) % 420) - 50; this.paintShip(sx, 150 + Math.round(Math.sin(t / 30) * 3), { aim: 0, prop: t % 8, f: t });
    // the medal and its wings
    const kw = C.back(C.k(t, 6, 24));
    for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) {
      const len = (52 - i * 8) * kw, fy = my - 9 + i * 5, x0 = cx + sd * 15, x1 = x0 + sd * len, lift = (4 - i) * 1.5 * kw; if (len < 2) continue;
      g.fillStyle = BB.PAL[['l', 'm', 'm', 'n', 'n'][i]]; g.beginPath(); g.moveTo(x0, fy); g.lineTo(x1, fy - lift - 3); g.lineTo(x1 - sd * 6, fy - lift + 4); g.lineTo(x0, fy + 5); g.closePath(); g.fill();
    }
    const mr = Math.round(18 * C.back(C.k(t, 2, 14)));
    if (mr > 1) { C.disc(cx + 1, my + 2, mr, '0'); C.disc(cx, my, mr, 'd'); C.disc(cx, my, mr - 1, 'm'); C.ring(cx, my, mr - 1, 'l'); if (mr > 6) { C.disc(cx, my, mr - 4, 'e'); C.disc(cx, my, mr - 5, 'r'); C.ring(cx, my, mr - 5, 'q'); C.big('*', cx + 1, my - 6, { s: 2, fill: ['l', 'm', 'n'], ol: 'e', a: 'c' }); } }
    // the ribbon
    const rw = Math.round(104 * C.out(C.k(t, 14, 28))), ry = my + 24;
    if (rw > 2) {
      for (const sd of [-1, 1]) { const tx = cx + sd * (rw - 6); g.fillStyle = BB.PAL.r; g.beginPath(); g.moveTo(tx, ry + 4); g.lineTo(tx + sd * 22, ry + 4); g.lineTo(tx + sd * 15, ry + 13); g.lineTo(tx + sd * 22, ry + 22); g.lineTo(tx, ry + 22); g.closePath(); g.fill(); }
      D.rect(cx - rw + 1, ry + 1, rw * 2, 20, '0'); D.rect(cx - rw, ry, rw * 2, 19, 'q'); D.rect(cx - rw, ry + 1, rw * 2, 1, 'p'); D.rect(cx - rw, ry + 17, rw * 2, 2, 'r'); D.rect(cx - rw, ry + 3, rw * 2, 1, 'm'); D.rect(cx - rw, ry + 15, rw * 2, 1, 'm');
    }
    if (t >= 26) C.big('THE END', cx, ry + 2, { s: 2, fill: ['l', 'm', 'm', 'n', 'n', 'o', 'd'], hi: 'D', lo: 'e', ol: 'e', ol2: 'f', sh: '0', sd: 1, a: 'c', fx: i => t < 26 + i * 3 ? { hide: 1 } : t < 28 + i * 3 ? { dy: -3 } : null });
    if (t >= 30) { const r = C.rnd(9); for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = 26 + r() * 46, ph = (t + i * 13) % 40; if (ph < 12) C.spark(cx + Math.cos(a) * d * 1.4, my + Math.sin(a) * d * 0.6, ph < 6 ? 2 : 1, 'l', 'm'); } }
    if (t > 50) this.teletype('ORDERS: THE SKY IS FREE. THANK YOU!', 186, t, 50);
    if (t > 110) D.text('SCORE ' + D.num(S.score), cx, 210, 'l', { a: 'c', sh: '0' });
  },
  drawSelect() {
    const S = this.S, t = S.t; D.clear('0'); this.skyBg(t);
    D.text('SELECT MODE', 160, 14, 'm', { a: 'c', s: 2 });
    const rows = [['EASY', 'CONTINUE x 2', 'CALM SKIES - 1 ROUND'], ['NORMAL', 'CONTINUE x ' + this.contStock(), 'UP TO 2'], ['ARCADE', 'CONTINUE x ' + this.contStock(), 'FOR EXPERTS'], ['TRAINING', 'LEARN BY PLAYING', TUT.length + ' SHORT LESSONS']];
    rows.forEach((r, i) => {
      const y = 36 + i * 44, on = S.sel === i;
      D.rect(44, y, 232, 40, on ? 'e' : '0'); D.frame(44, y, 232, 40, on ? 'n' : '9');
      D.spr('life', 52 + (on ? Math.round(Math.sin(t / 8) * 2) : 0), y + 15, { tint: on ? null : { E: '9', F: '3', e: '2', '7': '8', m: '3' } });
      D.text(r[0], 84, y + 6, on ? 'm' : '8', { s: 2 }); D.text(r[1], 84, y + 22, on ? 'n' : '9'); D.text(r[2], 84, y + 30, on ? '7' : '9');
    });
    D.text('A / START = GO', 160, 216, '8', { a: 'c' });
    if (S.tutDone > 0) { S.tutDone--; this.banner('TRAINING CLEAR!', 'm', -10); }
  },
  // a quiet sky behind the menus: dusk bands, slow clouds
  skyBg(t, kind) {
    D.g.drawImage(SC.vgrad(SW, SH, kind === 'dawn' ? ['0', 'I', 'H', 'v', 'u', 't', 'n'] : ['0', 'I', 'v', 'u', 'v', 'I'], kind === 'dawn' ? [0, 0.3, 0.5, 0.65, 0.78, 0.88, 1] : [0, 0.35, 0.6, 0.75, 0.88, 1]), 0, 0);
    for (let i = 0; i < 40; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 140; if (((t >> 4) + i) % 9) D.px(x, y, i % 3 ? '3' : '5'); }
    for (let i = 0; i < 5; i++) { const x = ((i * 90 - t * (0.15 + i * 0.03)) % 420 + 420) % 420 - 60, y = 150 + i * 16; SC.ell(x, y, 40 + i * 4, 6, i % 2 ? 'v' : 'u'); }
  },
  drawEntry() {
    const S = this.S, t = S.t; D.clear('0'); this.skyBg(t);
    D.text('NEW RECORD!', 160, 30, 'm', { a: 'c', s: 2 });
    D.text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' });
    D.text('SCORE ' + D.num(S.score), 160, 84, 'n', { a: 'c' });
    for (let i = 0; i < 3; i++) { const x = 136 + i * 20, on = i === S.ni; D.text(S.name[i], x, 116, on && (t >> 3) & 1 ? 'm' : '7', { s: 2 }); D.rect(x, 134, 14, 2, on ? 'm' : '9'); }
    D.text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }); D.text('START = DONE', 160, 176, '8', { a: 'c' });
    D.spr('life', 153, 196);
    BBSel.entryClock(this);   // the 20 s to enter it (js/modesel.js)
  },
  /* ---- story ---- */
  drawStory() {
    const S = this.S, pages = S.mode === 'opening' ? OPENING : ENDING, pg = pages[Math.min(S.sp, pages.length - 1)], t = S.t;
    D.clear('0');
    if (S.mode === 'opening') this.openArt(pg.sc, t); else this.storyPic(pg.sc, t);
    D.rect(0, 160, SW, 80, '0'); D.rect(0, 160, SW, 1, 'n');
    let shown = Math.floor(t * 0.8);
    if (this.ja()) {   // Japanese captions in the 16×16 dot glyphs, typed out a little slower (a glyph is a whole word's worth)
      const jl = (S.mode === 'opening' ? JA.op : JA.ed)[Math.min(S.sp, pages.length - 1)]; shown = Math.floor(t * 0.4);
      jl.forEach((l, i) => { const s = Array.from(l).slice(0, Math.max(0, shown)).join(''); shown -= Array.from(l).length; this.jtext(s, 160 - this.jw(l) / 2, 168 + i * 18, i === 2 && pg.sc === 'launch' ? 'm' : '7'); });
    } else pg.l.forEach((l, i) => { const s = l.slice(0, Math.max(0, shown)); shown -= l.length; D.text(s, 160, 176 + i * 14, i === 2 && pg.sc === 'launch' ? 'm' : '7', { a: 'c' }); });
    if ((t >> 4) & 1) D.text('A NEXT  START SKIP', 312, 228, '9', { a: 'r', sh: false });
  },
  /* ---- the opening, played out (こあ2 2026-12-12「オープニングのアニメーションをもっとリッチに（全ゲーム）」, bitbox-spec §2):
     fleet: a merchant airship plods along the sky route; lightning, and the Black Squall's armada noses out of the storm wall —
       its biplanes swarm the merchant, it burns and sinks (KRAKOOM). dock: the hangar at night, sirens wheeling, the crew runs to
       stations, a crane swings the last crate aboard, the ALBATROSS's lamps come on one by one and her propeller starts.
     launch: the hangar doors roll apart on the sunset, the moorings drop (CAST OFF!), she slides out and climbs; a squadron
       ahead — every turret turns and fires — FIRE AT WILL! — and she sails on. */
  // a row of cumulus baked once (the clouds are shaded pixel by pixel: too slow to draw every frame)
  cloudRow(key, draw) {
    this._cr = this._cr || {}; let c = this._cr[key];
    if (!c) { c = BB.cv(SW, 160); const prev = D.use(c.getContext('2d')); draw(); D.use(prev); this._cr[key] = c; }
    D.g.drawImage(c, 0, 0);
  },
  openArt(sc, t) {
    const g = D.g, C = BBCard;
    g.save(); g.beginPath(); g.rect(0, 0, SW, 160); g.clip();
    if (sc === 'fleet') {
      const flash = (t % 110) < 4 || (t > 150 && t < 156);
      g.drawImage(SC.vgrad(SW, 160, ['0', '1', '2', '3'], [0, 0.4, 0.8, 1]), 0, 0);
      if (flash) { g.save(); g.globalAlpha = 0.5; D.rect(0, 0, SW, 160, '6'); g.restore(); }
      // the storm wall on the right, boiling
      for (let i = 0; i < 9; i++) { const x = 250 + (i % 3) * 24 + Math.sin(t / 30 + i) * 4, y = 10 + i * 17; disc(x, y, 26 + (i % 2) * 6, i & 1 ? '1' : '0'); }
      if (flash) { line(278, 0, 262, 50, '7', 2); line(262, 50, 284, 96, '7', 2); line(284, 96, 270, 140, '7', 1); }
      this.cloudRow('fleet', () => { for (let i = 0; i < 6; i++) SC.cumulus(30 + i * 60, 160, 30 + (i % 3) * 8, ['4', '3', '2', '1'], -1, i + 3); });
      // the merchant: a fat cargo airship going right, until the swarm gets it; then it burns and sinks
      const hit = t > 170, mk = C.k(t, 170, 330), mx = Math.round(-40 + Math.min(t, 170) * 0.9 + (hit ? (t - 170) * 0.3 : 0)), my = Math.round(70 + mk * mk * 110);
      g.save(); g.translate(mx, my); g.rotate(hit ? Math.min(0.4, (t - 170) / 200) : 0); TURNED++;
      ell(0, 0, 30, 10, '1'); ell(0, -1, 28, 8, hit ? '2' : '6'); ell(0, -3, 24, 4, hit ? '9' : '7'); D.rect(-10, 9, 20, 6, '1'); D.rect(-9, 10, 18, 4, '9'); D.rect(-30, -8, 4, 16, '1');
      D.text('CARGO', 0, -4, hit ? '8' : '9', { a: 'c', sh: false });
      TURNED--; g.restore();
      if (hit) for (let i = 0; i < 9; i++) { const age = (t + i * 11) % 80, px = mx - 10 + (i * 7) % 20 - age * 0.3, py = my - 8 - age * 0.7; disc(px, py, 2 + age / 14, age < 18 ? ((t >> 1) + i & 1 ? 'n' : 'o') : age < 50 ? '9' : '2'); }
      if (t > 168 && t < 200) { C.spark(mx, my, 6, 'l', 'n'); C.pop('KRAKOOM!', mx + 10, my - 26, 'n', t - 168, 32, { s: 2, rise: 8, squash: 1 }); }
      // the armada: black silhouettes nosing out of the wall
      for (let k = 0; k < 3; k++) { const ek = C.out(C.k(t, 30 + k * 30, 140 + k * 30)), x = 330 - ek * (70 + k * 30), y = 36 + k * 30, L = 80 - k * 16; if (ek <= 0) continue; ell(x, y, L / 2, L * 0.12, '0'); D.rect(x - L * 0.15, y + L * 0.12 - 1, L * 0.3, 5, '0'); D.rect(x + L / 2 - 3, y - L * 0.16, 4, L * 0.32, '0'); for (let j = 0; j < 5; j++) D.px(x - L * 0.12 + j * 5, y + L * 0.12 + 1, (t >> 3) + j & 1 ? 'p' : 'q'); D.px(x - L / 2 + 6, y - 1, 'p'); D.px(x - L / 2 + 10, y - 1, 'p'); }
      // the biplanes pour out and swarm the merchant
      for (let i = 0; i < 8; i++) {
        const t0 = 90 + i * 8; if (t < t0) continue;
        const q = C.inn(Math.min(1, (t - t0) / 70)), a = t / 18 + i * 0.8, tx = mx + Math.cos(a) * (30 + (i % 3) * 8), ty = my + Math.sin(a) * 18 - 6;
        const x = 290 + (tx - 290) * q, y = 50 + i * 8 + (ty - 50 - i * 8) * q;
        D.spr((t >> 1) + i & 1 ? 'gnat1' : 'gnat0', x - 12, y - 7, { flip: q < 1 ? true : Math.sin(a) > 0 });
        if (q >= 1 && t < 175 && ((t + i * 3) % 12) < 2) line(x, y, mx, my, 'l', 1);
      }
      if (t > 100 && t < 170) C.alpha(C.fa(t, 100, 170, 10) * C.pulse(t, 10, 0.55), () => D.text('RAT-TAT-TAT', mx + Math.sin(t * 1.1), my - 26, 'l', { a: 'c', sh: '0' }));
    } else if (sc === 'dock') {
      g.drawImage(SC.vgrad(SW, 160, ['1', 'I', 'v', 'u'], [0, 0.4, 0.8, 1]), 0, 0);
      for (let x = 10; x < SW; x += 40) { D.rect(x, 10, 4, 150, '1'); for (let y = 20; y < 150; y += 20) line(x, y, x + 40, y + 20, '1'); }
      D.rect(0, 8, SW, 6, '1'); D.rect(0, 140, SW, 20, '1'); D.rect(0, 140, SW, 1, '9');
      // the sirens: two red lamps with sweeping beams
      for (const sx of [24, 296]) { const a = t / 18 + (sx > 100 ? Math.PI : 0);   /* こあ2 2026-12-13「赤いライトの動きをややゆったり」: was t / 10 */ g.save(); g.globalAlpha = 0.22; g.fillStyle = BB.PAL.p; g.beginPath(); g.moveTo(sx, 18); g.lineTo(sx + Math.cos(a) * 160 - 18, 18 + Math.abs(Math.sin(a)) * 120); g.lineTo(sx + Math.cos(a) * 160 + 18, 18 + Math.abs(Math.sin(a)) * 120); g.closePath(); g.fill(); g.restore(); D.rect(sx - 3, 14, 6, 5, 'q'); C.alpha(C.pulse(t, 32, 0), () => D.rect(sx - 3, 14, 6, 5, 'p')); }
      if (t < 124) C.alpha(C.fa(t, 0, 124, 10) * C.pulse(t, 32, 0.3), () => D.text('WEE-OOO', 160, 22 + C.bob(t, 32, 1), 'p', { a: 'c', sh: '0' }));
      // the crane swings the last crate aboard (in at 30, down on the deck at 100, the hook back up)
      const ck = C.k(t, 30, 100), cx = Math.round(300 - ck * 130), cy = Math.round(30 + (t < 100 ? C.inn(C.k(t, 60, 100)) * 70 : 70 - C.k(t, 110, 150) * 70));
      D.rect(0, 26, SW, 3, '1'); D.rect(cx - 6, 24, 12, 6, '9'); line(cx, 30, cx, cy, '8'); D.rect(cx - 2, cy, 4, 3, '8');
      if (t < 104) { D.rect(cx - 7, cy + 3, 14, 10, '1'); D.rect(cx - 6, cy + 4, 12, 8, 'e'); D.rect(cx - 6, cy + 7, 12, 1, 'F'); } else D.rect(163, 100, 14, 6, 'e');
      if (t >= 100 && t < 128) C.pop('CLANG!', 170, 86, '7', t - 100, 28, { rise: 6 });
      // the ship, her lamps coming on one by one, the propeller starting at 170
      const on = Math.max(0, Math.floor((t - 120) / 10));
      this.paintShip(160, 86, { aim: -0.3, prop: t > 170 ? t % 8 : 0, f: t });
      for (let i = 0; i < 6; i++) D.rect(134 + i * 9, 92, 3, 2, i < on ? ((t >> 4) + i) % 5 ? 'l' : 'm' : '2');
      if (on >= 1) { g.save(); g.globalAlpha = 0.18; disc(206, 86, 18, 'l'); g.restore(); D.rect(200, 85, 3, 3, 'l'); }
      if (t > 170 && t < 230) C.alpha(C.fa(t, 170, 230, 10), () => D.text('VRRRMMM', 120 + Math.sin(t * 1.3), 112, 'n', { a: 'c', sh: '0' }));
      // the crew running to their stations along the floor
      for (let i = 0; i < 5; i++) { const t0 = i * 18, x = Math.round(-10 + (t - t0) * 1.2); if (t > t0 && x < 140 + i * 8) D.spr('crew', x, 128 - Math.abs(Math.sin((t + i * 3) / 8 * Math.PI)) * 2); else if (t > t0) D.spr('crew', 140 + i * 8, 128); }
      if (t > 230) { const k = C.out(C.k(t, 230, 250)); D.rect(110, 44 - (1 - k) * 30, 100, 14, '1'); D.frame(110, 44 - (1 - k) * 30, 100, 14, 'n'); D.text('ALBATROSS', 160, 47 - (1 - k) * 30, 'n', { a: 'c', sh: false }); }
    } else {
      // launch: the hangar on the left in cross-section; its door rolls up, the moorings drop, she slides out right and
      // climbs; a squadron ahead — every turret turns and fires — and she sails on
      g.drawImage(SC.vgrad(SW, 160, ['v', 'u', 't', 'o', 'n', 'm'], [0, 0.2, 0.45, 0.65, 0.85, 1]), 0, 0);
      disc(250, 140, 28, 'l');
      this.cloudRow('launch', () => { for (let i = 0; i < 5; i++) SC.cumulus(20 + i * 75, 160, 26, ['s', 't', 'u', 'v'], 1, i + 20); });
      const out = C.inn(C.k(t, 70, 230)), cam = out * 120, x = Math.round(80 + out * 220 - cam + Math.max(0, t - 300) * 1.4), y = Math.round(84 - out * 22 + Math.sin(t / 40) * 2);
      const hx = Math.round(-cam), dk = C.out(C.k(t, 14, 64));
      // the hangar: a dark hall with girders and work lamps
      D.rect(hx, 18, 150, 132, '1'); for (let gx = hx + 8; gx < hx + 146; gx += 24) { D.rect(gx, 24, 2, 124, '2'); line(gx, 30, gx + 24, 50, '2'); }
      for (let i = 0; i < 5; i++) { D.rect(hx + 16 + i * 28, 26, 6, 2, '8'); g.save(); g.globalAlpha = 0.12; D.rect(hx + 12 + i * 28, 28, 14, 120, 'l'); g.restore(); }
      // the squadron ahead (from 150), shot down by the salvo at 206–240
      for (let i = 0; i < 4; i++) {
        const gx = 340 - Math.max(0, t - 150) * 1.1 + i * 14, gy = 34 + i * 10, kill = 206 + i * 6;
        if (t < kill) { if (t > 150) D.spr((t >> 1) + i & 1 ? 'gnat1' : 'gnat0', gx - 12, gy - 7, { flip: true }); }
        else if (t < kill + 60) { const a = t - kill; if (a < 10) disc(gx, gy, 3 + a, a < 5 ? 'l' : 'n'); for (let j = 0; j < 3; j++) disc(gx - a * 0.4 + j * 3, gy + a * 0.6 + a * a * 0.01 - j * 4, 1.5 + j * 0.5, j ? '9' : 'o'); }
      }
      const firing = t > 196 && t < 240;
      this.paintShip(x, y, { aim: t > 150 ? -0.5 : -0.2, prop: t > 30 ? t % 8 : 0, f: t, fire: firing ? t % 10 : undefined });
      if (firing) for (let i = 0; i < 4; i++) { const ph = (t * 7 + i * 13) % 40; D.rect(x + 20 + ph * 3, y - 6 - ph * 1.5 + i * 3, 3, 2, 'l'); }
      // the hall's shell over her: roof, floor, back wall, and the door frame with its shutter rolling up
      D.rect(hx - 10, 8, 172, 12, '2'); D.rect(hx - 10, 8, 172, 2, '9'); for (let k = 0; k < 172; k += 12) D.px(hx - 6 + k, 14, '9');
      D.rect(hx - 10, 148, 172, 12, '2'); D.rect(hx - 10, 18, 12, 132, '2');
      D.rect(hx + 146, 18, 14, 10, '2'); D.rect(hx + 146, 18, 14, 2, '9'); D.rect(hx + 146, 140, 14, 8, '2');
      const sh = Math.round(128 * (1 - dk)); D.rect(hx + 146, 20, 6, 10 + sh, '9'); for (let yy = 22; yy < 28 + sh; yy += 6) D.rect(hx + 146, yy, 6, 1, '2');
      if (t > 14 && t < 64) C.alpha(C.fa(t, 14, 64, 8), () => D.text('RUMBLE RUMBLE', hx + 210 + Math.sin(t * 1.4), 60, '6', { a: 'c', sh: '0' }));
      // the moorings drop at 60
      if (t > 54 && t < 130) { const a = t - 54; for (let i = 0; i < 2; i++) line(x - 14 + i * 26, y + 10, x - 18 + i * 26 - a * 0.3, y + 10 + Math.min(80, a * a * 0.06), '9', 1); if (a < 48) C.pop('CAST OFF!', x, y - 26, 'm', a, 48, { rise: 6 }); }
      if (t > 196 && t < 250) C.big('FIRE AT WILL!', 160, 132, { s: 2, ital: 3, fill: ['7', 'l', 'l', 'm', 'm', 'n', 'n'], ol: '0', sh: '0', sd: 1, a: 'c', fx: i => { const kk = C.k(t, 196 + i * 2, 206 + i * 2); return kk <= 0 ? { hide: 1 } : { dy: Math.round((1 - C.back(kk)) * -10) }; } });
    }
    g.restore();
  },
  storyPic(sc, t) {
    const g = D.g;
    g.save(); g.beginPath(); g.rect(0, 0, SW, 160); g.clip();
    if (sc === 'fleet' || sc === 'storm') {
      g.drawImage(SC.vgrad(SW, 160, ['0', '1', '2', '3'], [0, 0.4, 0.8, 1]), 0, 0);
      for (let i = 0; i < 6; i++) SC.cumulus(30 + i * 60, 150, 30 + (i % 3) * 8, ['4', '3', '2', '1'], -1, i + 3);
      // the armada coming out of the storm
      for (let k = 0; k < 4; k++) { const x = 330 - ((t * (0.25 + k * 0.05) + k * 90) % 420), y = 46 + k * 22, L = 70 - k * 10; ell(x, y, L / 2, L * 0.1, '0'); D.rect(x - L * 0.15, y + L * 0.1 - 1, L * 0.3, 4, '0'); D.rect(x + L / 2 - 2, y - L * 0.14, 4, L * 0.28, '0'); for (let j = 0; j < 5; j++) D.px(x - L * 0.12 + j * 4, y + L * 0.1 + 1, 'p'); }
      if ((t % 140) < 6) { for (let y = 0; y < 160; y += 2) D.rect(0, y, SW, 1, '5'); line(220, 0, 210, 60, '7', 2); line(210, 60, 226, 110, '7', 2); }
    } else if (sc === 'dock') {
      g.drawImage(SC.vgrad(SW, 160, ['1', 'I', 'v', 'u'], [0, 0.4, 0.8, 1]), 0, 0);
      // the hangar: girders, the ALBATROSS in her cradle, workers' lamps
      for (let x = 10; x < SW; x += 40) { D.rect(x, 10, 4, 150, '1'); for (let y = 20; y < 150; y += 20) line(x, y, x + 40, y + 20, '1'); }
      D.rect(0, 8, SW, 6, '1'); D.rect(0, 140, SW, 20, '1'); D.rect(0, 140, SW, 1, '9');
      this.paintShip(160, 86, { aim: -0.3, prop: 0, f: t });
      for (let i = 0; i < 5; i++) { const x = 60 + i * 50; D.px(x, 20 + (i % 2) * 6, (t >> 3) + i & 1 ? 'l' : 'm'); }
    } else if (sc === 'launch' || sc === 'home') {
      g.drawImage(SC.vgrad(SW, 160, sc === 'home' ? ['I', 'v', 'u', 't', 'n', 'm'] : ['v', 'u', 't', 'o', 'n', 'm'], [0, 0.2, 0.45, 0.65, 0.85, 1]), 0, 0);
      disc(250, 140, 28, 'l');
      for (let i = 0; i < 5; i++) SC.cumulus(20 + i * 75, 160, 26, ['s', 't', 'u', 'v'], 1, i + 20);
      const x = sc === 'home' ? 140 + Math.sin(t / 60) * 6 : Math.min(150, -60 + t * 1.1);
      this.paintShip(x, 70 + Math.sin(t / 40) * 2, { aim: sc === 'home' ? 0 : -0.4, prop: t % 8, f: t });
    } else if (sc === 'fall') {
      // the STORMCROWN goes down (こあ2 2026-12-13「燃えて爆発してる感じをリアルに」): her wreck, every part shot away, tilting
      // nose-down as she sinks into the cloud sea; blasts walk along the hull one after another, fire licks along the deck, a
      // column of smoke climbs from her vents and is left behind above her, plates and spars tumble away, and the clouds close
      // over her. All of it worked out from t (no state): the blasts and puffs are the fireball frames stamped by age
      g.drawImage(SC.vgrad(SW, 160, ['0', 'I', 'H', 'v', 'u'], [0, 0.4, 0.6, 0.8, 1]), 0, 0);
      for (let i = 0; i < 4; i++) SC.cumulus(30 + i * 90, 132, 20, ['v', 'H', 'I', '1'], 1, i + 60);   // far clouds, dusk-lit
      const W0 = this.crownWreck(), sink = t => [200 + t * 0.08, 48 + t * 0.15, -0.04 - t * 0.0007];
      const P = (lx, ly, tt) => { const [cx, cy, a] = sink(tt), dx = lx - 121, dy = ly + 16, ca = Math.cos(a), sa = Math.sin(a); return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca]; };
      const hp = i => [-96 + hsh(i, 51) * 420, -22 + hsh(i, 52) * 30];   // a point on the hull, ship coordinates
      // the smoke column: puffs from four vents, born every 5 frames where the vent was, rising and drifting astern
      for (let b = Math.max(0, Math.floor((t - 70) / 5)); b <= Math.floor(t / 5); b++) {
        const a = t - b * 5; if (a < 0 || a >= 70) continue;
        const [vx0, vy0] = [[40, -40], [150, -34], [260, -30], [330, -20]][b % 4], [sx, sy] = P(vx0, vy0, b * 5), e = fireball(9 + (b % 3) * 2, Math.min(FB_N - 1, 11 + Math.floor(a / 70 * 9)), b % FB_SEEDS);
        D.g.drawImage(e.cv, Math.round(sx + a * 0.35) - e.o, Math.round(sy - a * 0.55) - e.o);
      }
      // the hull, tilting
      { const [cx, cy, a] = sink(t); g.save(); g.translate(Math.round(cx), Math.round(cy)); g.rotate(a); g.drawImage(W0, -245, -50); g.restore(); }
      // the breaches: fire roaring out of the holes in her side, flickering (the young fireball frames, cycled)
      for (let i = 0; i < 7; i++) { const [lx, ly] = [[-70, -6], [-10, 2], [60, -10], [118, 4], [190, -4], [250, -14], [310, 0]][i], [bx, by] = P(lx, ly, t), e = fireball(5 + (i % 3), 3 + ((t >> 2) + i * 3) % 5, i % FB_SEEDS); D.g.drawImage(e.cv, Math.round(bx) - e.o, Math.round(by) - e.o); }
      // fire along the deck: flickering tongues
      for (let i = 0; i < 26; i++) { const lx = -90 + i * 16 + hsh(i, 61) * 8, [fx, fy] = P(lx, -24 + Math.abs(lx - 120) * 0.02, t), h = 3 + ((hsh(i, 62) * 7 + t * 0.4 + Math.sin(t / 3 + i) * 2) % 7); for (let k = 0; k < h; k++) D.px(fx + Math.sin(t / 4 + i + k) * 0.8, fy - k, k < 2 ? 'l' : k < h * 0.6 ? 'n' : 'o'); }
      // the blasts: one every 5 frames somewhere along her, now and then a big one that whitens the sky
      for (let b = Math.max(0, Math.floor((t - 44) / 5)); b <= Math.floor(t / 5); b++) {
        const a = t - b * 5; if (a < 0 || a >= 44) continue;
        const big = hsh(b, 53) > 0.8, [lx, ly] = hp(b), [bx, by] = P(lx, ly, b * 5), e = fireball(big ? 15 : 8 + (hsh(b, 54) * 5 | 0), Math.min(FB_N - 1, Math.floor(a / 44 * FB_N)), b % FB_SEEDS);
        D.g.drawImage(e.cv, Math.round(bx + a * 0.25) - e.o, Math.round(by - a * 0.3) - e.o);
        if (big && a < 2) for (let y = 0; y < 160; y += 3) D.rect(0, y, SW, 1, a < 1 ? '6' : '5');
        if (a < 3) { if (big) disc(bx, by, 8 - a * 2, '7'); ring(bx, by, (big ? 14 : 7) + a * 4, a < 2 ? 'l' : 'n', 1); }
      }
      // plates and spars tumbling away, trailing a little smoke
      for (let b = Math.max(0, Math.floor((t - 60) / 6)); b <= Math.floor(t / 6); b++) {
        const a = t - b * 6; if (a < 0 || a >= 60) continue;
        const [lx, ly] = hp(b + 300), [x0, y0] = P(lx, ly, b * 6), vx = (hsh(b, 55) - 0.5) * 1.6, vy = -0.8 - hsh(b, 56) * 1.2, x = x0 + vx * a, y = y0 + vy * a + 0.05 * a * a, sp = (a >> 2) & 1;
        D.px(x - vx * 2, y - (vy + 0.1 * a) * 2, '9'); D.rect(x - 1, y - 1, sp ? 3 : 2, sp ? 2 : 3, '1'); D.px(x, y - 1, '9');
      }
      // embers rising
      for (let i = 0; i < 24; i++) { const a = (t * 0.7 + i * 23) % 90, [ex, ey] = P(-80 + hsh(i, 57) * 400, -20, t - a); D.px(ex + Math.sin(a / 8 + i) * 4, ey - a * 0.8, a < 30 ? 'l' : a < 60 ? 'n' : 'o'); }
      // the cloud sea closing over her
      for (let i = 0; i < 6; i++) SC.cumulus(20 + i * 60, 160, 24, ['s', 't', 'u', 'v'], 1, i + 40);
    }
    g.restore();
  },

  /* ---- attract ---- */
  drawAttract() {
    const S = this.S, t = S.t, f = S.frame;
    D.clear('0');
    if (S.mode === 'title') {
      SC.back(STAGES[0], f * 0.5, f, S, 1);
      // the ALBATROSS rides through, a squadron of GNATs crosses behind
      for (let k = 0; k < 5; k++) { const dx = ((t * 1.1 + k * 30) % 520) - 80; D.spr('gnat' + ((f >> 1) & 1), 330 - dx, 120 + k * 8 + Math.round(Math.sin((t + k * 20) / 14) * 3)); }
      this.paintShip(108, 132 + Math.round(Math.sin(t / 30) * 2), { aim: -0.5 + Math.sin(t / 70) * 0.3, prop: f % 8, f });
      SC.front(STAGES[0], f * 0.5, f, null, 1);
      D.rect(0, 0, SW, 14, '0');
      this.logo(160, 58);
      if ((t >> 5) % 2 === 0) D.text(BB.startTxt(), 160, 104, 'l', { a: 'c' });
      D.rect(0, 196, SW, 44, '0');
      D.text('NORMAL ' + D.num(this.hi('normal')) + '  ARCADE ' + D.num(this.hi('arcade')), 160, 202, 'n', { a: 'c' });
      D.text('© 2026 CALMDUST', 160, 222, '8', { a: 'c' });
      D.text(BB.coinTxt(), 312, 222, '9', { a: 'r', sh: false });
    } else if (S.mode === 'howplay') {
      this.skyBg(f);
      D.text('HOW TO FLY', 160, 10, 'm', { a: 'c', s: 2 });
      // a demonstration: GNATs come from behind, the anchor drops, the guns swing round; then the broadside
      const k = t % 300, sx = 120, sy = 100;
      D.rect(16, 32, 288, 136, '0'); D.frame(16, 32, 288, 136, '2');
      {
        const aim = k < 60 ? 0 : k < 90 ? -(k - 60) / 30 * Math.PI : k < 180 ? Math.PI : k < 210 ? Math.PI - (k - 180) / 30 * Math.PI * 0.85 : Math.PI * 0.15;
        D.g.save(); D.g.beginPath(); D.g.rect(17, 33, 286, 134); D.g.clip();
        this.paintShip(sx, sy, { aim, prop: f % 8, f, fire: (t % 10) });
        for (let i = 0; i < 3; i++) { const ex = k < 60 ? -10 : 20 + (k - 60) * 0.9 - i * 18, ey = 70 + i * 22, dead = k > 120 + i * 14 && k < 300; if (!dead && ex > 18 && k < 170) D.spr('gnat0', ex, ey, { flip: true }); if (k > 120 + i * 14 && k < 140 + i * 14) disc(ex, ey + 4, 5, 'l'); }
        if (k > 60 && k < 170) for (let r = 22; r < 90; r += 6) if (((r / 6) + (f >> 2)) & 1) D.px(sx + Math.cos(aim) * r, sy + Math.sin(aim) * r, 'l');
        if (k >= 220) { const p = (k - 220) / 40; for (let i = 0; i < 9; i++) { const a = aim + (i / 8 - 0.5) * 1.7, r = Math.min(1, p) * 120; if (p < 1) D.rect(sx + Math.cos(a) * r - 1, sy + Math.sin(a) * r - 1, 3, 3, 'l'); else if (p < 1.4) disc(sx + Math.cos(a) * 120, sy + Math.sin(a) * 120, 6, (f >> 1) & 1 ? 'l' : 'n'); } }
        D.g.restore();
      }
      D.text(k < 60 ? 'THE GUNS FIRE ON THEIR OWN' : k < 210 ? 'HOLD B + LEVER: TURN THE GUNS' : 'A: BROADSIDE!', 160, 154, k < 210 ? 'n' : 'l', { a: 'c' });
      D.text('A HIT STOPS A GUN OR THE ENGINE.', 160, 180, '7', { a: 'c' }); D.text('THE CREW RUNS OUT TO FIX IT -', 160, 192, '7', { a: 'c' }); D.text('KEEP THE FIRE OFF THEM!', 160, 204, 'm', { a: 'c' });
    } else if (S.mode === 'cast') {
      this.skyBg(f);
      D.text('- BLACK SQUALL -', 160, 8, 'n', { a: 'c', s: 2 });
      const rows = [['gnat0', 'GNAT', 'BIPLANE SQUADRONS', 100], ['hornet', 'HORNET', 'DIVE BOMBER', 200], ['gyro', 'WHIRLIGIG', 'AUTOGYRO GUNSHIP', 300], ['kite', 'KITE MINE', 'BARRAGE BALLOON', 150], ['rocket', 'ROCKETEER', 'JET TROOPER', 250], ['corv', 'CORVETTE', 'ARMOURED AIRSHIP', 1500], ['chute', 'AIRMAN', 'CATCH HIM: CREW +1', 500]];
      rows.forEach((r, i) => {
        if (t < 16 + i * 24) return; const y = 32 + i * 26;
        if (r[0] === 'corv') { D.g.save(); D.g.translate(52, y + 6); D.g.scale(0.6, 0.6); TURNED++; this.paintCorvette(0, 0, f, null, {}); TURNED--; D.g.restore(); }
        else { const sp = BB.SPR[r[0]]; D.spr(r[0], 52 - (sp.w >> 1), y + 6 - (sp.h >> 1)); }
        D.text(r[1], 84, y, r[0] === 'chute' ? 'x' : 'n'); D.text(r[2], 84, y + 9, '8'); D.text(String(r[3]), 300, y + 4, '7', { a: 'r' });
      });
    } else {
      this.skyBg(f);
      const bd = S.board || 'normal';
      D.text('BEST 10', 160, 8, 'm', { a: 'c', s: 2 }); D.text(bd.toUpperCase(), 160, 28, bd === 'arcade' ? 'p' : bd === 'easy' ? 'C' : 'n', { a: 'c' });
      this.scores(bd).forEach((r, i) => { const y = 44 + i * 17, c = S.hl === r.n + r.s ? ((t >> 3) & 1 ? 'm' : '7') : i < 3 ? ['m', 'E', 'n'][i] : '6'; D.text(String(i + 1).padStart(2, ' ') + '.', 76, y, c); D.text(r.n, 116, y, c); D.text(D.num(r.s, 7), 244, y, c, { a: 'r' }); });
    }
  },
  // the in-game logo: the printed one (cab/cabinet.js ZEP_CAB.logo) snapped to the palette, else the dot letters below
  dotLogo() {
    if (this._dl) return this._dl;
    const CA = window.ZEP_CAB; if (!CA || !CA.logo || !CA.ready) return null;
    const W = 300, H = 96, c = BB.cv(W, H); const g = c.getContext('2d');
    CA.logo(g, W / 2, 50, 268, 50);
    const im = g.getImageData(0, 0, W, H), d = im.data, pal = [...'1279867DEFlmnopqr'].map(k => BB.RGB[k]);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) { d[i + 3] = 0; continue; }
      const a = d[i + 3] / 255, r = d[i] / a, gg = d[i + 1] / a, b = d[i + 2] / a; let best = 0, bd = 1e9;
      pal.forEach((q, j) => { const e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < bd) { bd = e; best = j; } });
      d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return (this._dl = c);
  },
  // IRON ZEPPELIN in riveted steel letters (until the print fonts arrive): a dark outline, steel rows from white to
  // gunmetal, a brass rule with rivets
  logo(cx, y) {
    const dl = this.dotLogo();
    if (dl) { D.g.drawImage(dl, Math.round(cx - dl.width / 2), y - 64); return; }
    const draw = (txt, s, yy, cols, ol) => {
      const w = D.tw(txt, s), x = Math.round(cx - w / 2);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 2], [1, 2], [2, 1], [3, 3], [2, 3], [3, 2]]) D._t(txt, x + dx, yy + dy, ol || '1', s);
      const g = D.g; cols.forEach((c, i) => { g.save(); g.beginPath(); g.rect(x - 2, yy + i * s * 7 / cols.length, w + 4, s * 7 / cols.length + 0.5); g.clip(); D._t(txt, x, yy, c, s); g.restore(); });
      return [x, w];
    };
    const [x1, w1] = draw('IRON', 3, y - 40, ['7', '6', '8', '9'], '0');
    const [x2, w2] = draw('ZEPPELIN', 4, y - 14, ['7', '6', '6', '8', '9', '2'], '0');
    // rivets on the steel and the brass rule under it
    for (let i = 0; i < 8; i++) D.px(x2 + 6 + i * 32, y - 12, 'E');
    D.rect(x2 - 4, y + 18, w2 + 8, 3, '1'); D.rect(x2 - 3, y + 18, w2 + 6, 2, 'n'); D.rect(x2 - 3, y + 18, w2 + 6, 1, 'm');
    for (let i = 0; i < w2 + 4; i += 10) D.px(x2 - 2 + i, y + 19, 'l');
    const t = this.S ? this.S.t : 0, sx = ((t * 2) % 300) - 20; for (let k = 0; k < 4; k++) { const xx = x2 + sx + k; if (xx > x2 && xx < x2 + w2) D.px(xx, y - 13 + k * 2, '7'); }
  },
};
BB.add(G);
window.ZepGame = G;
})();
