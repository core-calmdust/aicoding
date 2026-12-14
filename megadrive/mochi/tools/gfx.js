// PETTANTAN! (Mega Drive): convert the browser version's art into Mega Drive tiles, maps, sprite frames and palettes.
//   node megadrive/mochi/tools/gfx.js        -> megadrive/mochi/data/gfx.c, gfx.h (+ previews in /tmp/mdt/)
// Pictures come from the browser game's own drawing code (tools/mdart.js); palettes are fitted by tools/palopt.js.
const fs = require('fs'), path = require('path');
const { load, FCanvas } = require('./mdart.js');
const PO = require('./palopt.js');
const LZ = require('./lz.js');
const png = require('./png.js');
const A = load(), G = A.G, Ph = A.Ph;
// two stand-in colours for the scenery's lights that flicker (lanterns, windows): each has a palette slot of its own
// (P1 14, 15) whose colour the game changes every few frames; nothing else may land in those slots
const FLK = ['{', '|']; A.PAL['{'] = '#ff00ff'; A.PAL['|'] = '#00ffff';
PO.setPal(A.PAL);
{ const near = PO.nearest; PO.nearest = (l, pal) => FLK.includes(l) ? pal.indexOf(l) : near(l, pal.map(q => FLK.includes(q) ? null : q)); }
/* the scenery that sways in the wind (bitbox/games/mochi/scenery.js, the browser's drawAmbient; こあ2 2026-12-13「これらの
   演出も移植3作に可能な限り」): baked as SW_K pictures over the 900-frame gust cycle, one every SW_STEP frames, like the
   NEOGEO's tools/ngart.js (the same nudged periods, so the cycle loops). The cells that change get VRAM tiles of their own
   and draw.c bg_anim rewrites them from a stream of (tile, picture) pairs. */
const SW_CAP = 24;   // the most tiles draw.c's sway_vblank sends in one V-blank (when it is behind)
// a picture every SW_STEP frames (900 / SW_STEP of them): the grove, the sakura and the susuki every 2 (30 a second, as
// smooth as the arcade's to the eye; こあ2 2026-12-14「空いたロムで演出強化、パフォーマンスは下げずに」: +23 KB, about one
// more tile a V-blank); the workshop every 4 (every 2 would send 17 tiles a V-blank on the stage that fans the most); the
// castle's sky, which changes the most cells, and the earth every 6
const SW_STEPS = { workshop: 4, castle: 6, moon: 6 }, SW_STEP0 = 2;
const SC = (() => {
  let code = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/mochi/scenery.js'), 'utf8');
  for (const [a, b] of [['f / 113', 'f * (Math.PI / 450)'], ['f / 43', 'f * (Math.PI / 150)'], ['f / 23', 'f * (Math.PI / 75)'],
    ['f / (88 + i * 9)', 'f * (Math.PI / (i & 1 ? 225 : 450))'], ['f / 37', 'f * (Math.PI / 112.5)'], ['f / 7', 'f * (Math.PI / 22.5)'],
    ['(f >> 3)', 'Math.floor(f / 9)'], ['T.TW * 1.35', 'T.TW * 1']]) {
    if (!code.includes(a)) throw new Error('scenery.js changed: ' + a); code = code.split(a).join(b); }
  require('vm').runInContext(code, A.sb, { filename: 'scenery.js' });
  return A.sb.MochiScenery;
})();
// (the bamboo: the near row sways, the middle row stands at its frame 0 and the far row of silhouettes is left out, as the
// still backdrop had two rows — the Mega Drive has VRAM for about 300 swaying cells, the three rows together change 530,
// and the far row alone took 150 more tiles than the backdrop has)
const SWAY = { bamboo: (g, f) => { SC.bamboo(g, 0, 1); SC.bamboo(g, f, 2); }, shrine: (g, f) => SC.sakura(g, f),
  workshop: (g, f) => { SC.mill(g, f); SC.lanterns(g, f); }, castle: (g, f) => { SC.castleSky(g, f); SC.streamer(g, f); },
  moon: (g, f) => { SC.earth(g, f); SC.hoppers(g, f); }, night: (g, f) => SC.susuki(g, f) };
// which of the swaying things stay put with the tiles (plane A): the grove and the sakura branch whole, the rest by NEAR
const SW_NEAR = { bamboo: () => true, shrine: () => true };
// what keeps its frame 0 for want of VRAM: the castle's two high cloud banks (above y 34, half under the HUD)
const SW_FREEZE = { castle: (x, y) => y < 34 || ((x < 64 || x >= 284) && y >= 88 && y < 122) };   /* (and the low bank on the left, behind the keep) */
// VRAM the play screen leaves free, for the swaying cells' tiles after the backdrop's own (VT_BG .. VT_BGMAX) and the
// moving tiles' (VT_DYN .., up to the conveyors' two at VT_DYN + 38, 39 that draw.c update_dyn rewrites as they run:
// with the glow's tiles 3-1's sway reached them and the belt showed on the press, the press on the belt): plane A's rows 29-31 (never on screen: it scrolls only to shake, ±2 px), the window plane
// past its two HUD rows (0xD100-0xDFFF), after the sprite table (0xF280-0xF3FF) and after the line-scroll table
// (0xF780-0xFFFF; GAME OVER's clouds use 224 lines of it). Keep in step with src/md.h's VRAM map (draw.c play_screen
// writes these tiles after it clears plane A).
const SW_EXTRA = [[0xCE80 >> 5, 0xD000 >> 5], [0xD100 >> 5, 0xE000 >> 5], [0xF280 >> 5, 0xF400 >> 5], [0xF780 >> 5, 0x10000 >> 5]];
/* the lights' glow (こあ2 2026-12-12「グロー実装も」: BITBOX's bitbox/js/glow.js, PR #6210, done the 16-bit way). The
   browser lays a soft additive haze over every lit colour; at the Mega Drive's 3 bits a channel that haze is mostly below
   one step (ordered-dithered as it is, it turns into a grain of boxes), so here each light of the scenery has a round
   halo of its own, baked into the pictures: within R pixels of the light's shape the colours around it go up to I steps
   brighter, falling off as (1 - d/R)², the fraction ordered-dithered (4×4 Bayer, like the browser's sky). A step is the
   next brighter colour of the same ramp of the browser palette (GLOW_UP: the night sky I/2 → 3 → 4, the walls f → e → d),
   so the halos mostly reuse colours the stage's palettes already have; only the few colours that cover most of each halo
   go up (top), never the light's own pixels. far: on the far layer (plane B: it scrolls with the moon); all: on whichever
   layer shows there (the workshop is all near). Each halo costs tiles (the cells it touches stop being repeats):
   gfx.js stops if a stage's backdrop no longer fits VT_BG..VT_BGMAX. */
const GLOW = {
  bamboo: [{ disc: [262, 40, 26], R: 30, I: 2.2, on: 'far' }],
  shrine: [{ disc: [60, 36, 20], R: 26, I: 2.0, on: 'far' }],
  workshop: [[44, 28], [154, 38], [226, 32], [100, 128], [234, 126]].map(([x, y]) => ({ disc: [x, y, 7], R: 22, I: 1.6, top: 2, on: 'all' })),
  // castle: none — its keep's windows are 2×4 dots (a halo there took 12 new tiles: the stage has 2 left) and its sun was
  // toned down on purpose (こあ 2026-12-11「4面がちょっとギラギラしてて見づらい」)
  moon: [{ disc: [58, 44, 24], R: 18, I: 1.4, up: { '0': 'A', I: 'A', '1': 'A', A: 'z' }, on: 'far' }],   // (the Earth's light is blue: black space → A → z)
};
const GLOW_TOP = 3;   // the colours raised in each halo: the most common ones there
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
// a colour raised k steps: up its own ramp of the browser palette (the letters already in the stage's palettes, so the
// halo costs few new colours: the sky I/2 → 3 → 4, the walls f → e → d, the greens k → j → i …)
const GLOW_UP = { '0': '1', '1': '2', I: '2', '2': '3', '3': '4', '4': '5', '5': '6', '6': '7', k: 'j', j: 'i', i: 'h', h: 'g', f: 'e', e: 'd', d: 'c', c: 'b', b: 'a',
  r: 'q', q: 'p', p: 't', t: 's', A: 'z', z: 'y', y: 'x', H: 'v', v: 'u', u: 'w', '9': '8', '8': 'E', E: 'D', D: '7', F: 'E', o: 'n', n: 'm', m: 'l', C: 'B' };
const glowLetter = (l, k, up) => { for (; k > 0 && up[l]; k--) l = up[l]; return l; };
function bakeGlow(theme, pics) {
  for (const G of GLOW[theme] || []) {
    const inside = G.disc ? (x, y) => (x - G.disc[0]) ** 2 + (y - G.disc[1]) ** 2 <= G.disc[2] ** 2 + G.disc[2] : (x, y) => x >= G.rect[0] && y >= G.rect[1] && x < G.rect[0] + G.rect[2] && y < G.rect[1] + G.rect[3];
    const dist = G.disc ? (x, y) => Math.max(0, Math.hypot(x - G.disc[0], y - G.disc[1]) - G.disc[2]) : (x, y) => Math.hypot(Math.max(G.rect[0] - x, 0, x - (G.rect[0] + G.rect[2] - 1)), Math.max(G.rect[1] - y, 0, y - (G.rect[1] + G.rect[3] - 1)));
    const pts = [];   // [x, y, steps] of the halo
    for (let y = 16; y < 224; y++) for (let x = 0; x < 320; x++) {
      if (inside(x, y)) continue; const d = dist(x, y); if (d <= 0 || d >= G.R) continue;
      const k = Math.floor(G.I * (1 - d / G.R) ** 2 + (BAYER[y & 3][x & 3] + 0.5) / 16); if (k > 0) pts.push([x, y, k]);
    }
    const UP = Object.assign({}, GLOW_UP, G.up || {});
    const pick = (pc, x, y) => G.on === 'far' || pc.tei.px[y][x] == null ? pc.sci : pc.tei;
    const cnt = {}; for (const [x, y] of pts) { const l = pick(pics[0], x, y).px[y][x]; if (l != null && !FLK.includes(l)) cnt[l] = (cnt[l] || 0) + 1; }
    const lift = new Set(Object.keys(cnt).filter(l => UP[l]).sort((a, b) => cnt[b] - cnt[a]).slice(0, G.top || GLOW_TOP));
    for (const pc of pics) for (const [x, y, k] of pts) { const im = pick(pc, x, y), l = im.px[y][x]; if (lift.has(l)) im.px[y][x] = glowLetter(l, k, UP); }
  }
}
const OUT = path.join(__dirname, '../data');
const PREV = '/tmp/mdt'; fs.mkdirSync(PREV, { recursive: true });

/* ---------------- VRAM layout (gameplay) — keep in step with src/game.h ---------------- */
const VT = { BG: 1, BGMAX: 399, DYN: 400, CONV: 438, DANGO: 440, METER: 446, MISC: 448, FONT: 496, HUD: 624, TEXT: 704, TEXTN: 496, SPR: 1200, SPRN: 336 };

/* ---------------- helpers ---------------- */
const spr = name => { const s = A.SPR[name]; const rows = Array.isArray(s) ? s : s.trim().split(/\s+/); return { w: rows[0].length, h: rows.length, px: rows.map(r => [...r].map(c => c === '.' ? null : c)) }; };
const img = (w, h) => ({ w, h, px: Array.from({ length: h }, () => new Array(w).fill(null)) });
const blit = (dst, src, x0, y0) => { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.px[y][x]; if (c != null && y + y0 >= 0 && y + y0 < dst.h && x + x0 >= 0 && x + x0 < dst.w) dst.px[y + y0][x + x0] = c; } };
const fromCanvas = (cv, x0, y0, w, h) => { const o = img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.px[y][x] = cv.get(x0 + x, y0 + y); return o; };
function rotate(s, ang, size) {   // nearest-neighbour rotation about the centre, like the canvas with smoothing off
  const o = img(size, size), c = Math.cos(ang), sn = Math.sin(ang), cx = s.w / 2, cy = s.h / 2, oc = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x + 0.5 - oc, dy = y + 0.5 - oc, u = c * dx + sn * dy + cx, v = -sn * dx + c * dy + cy;
    const ux = Math.floor(u), vy = Math.floor(v); if (ux >= 0 && vy >= 0 && ux < s.w && vy < s.h) o.px[y][x] = s.px[vy][ux];
  }
  return o;
}
const hist = (im, x0, y0, w, h) => { const H = {}; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const c = y < im.h && x < im.w ? im.px[y][x] : null; if (c != null) H[c] = (H[c] || 0) + 1; } return H; };
// 8×8 tile -> 8 u32 words of 4bpp, using palette pal (letters by index)
function tileWords(im, x0, y0, pal) {
  const w = [];
  for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const c = (y0 + y < im.h && x0 + x < im.w) ? im.px[y0 + y][x0 + x] : null; const i = c == null ? 0 : PO.nearest(c, pal); v = (v << 4) | i; } w.push(v >>> 0); }
  return w;
}
const hexw = a => a.map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',');
const fl = w => { const h = w.map(v => { let r = 0; for (let k = 0; k < 8; k++) r = (r << 4) | ((v >>> (k * 4)) & 15); return r >>> 0; }); return h; };
const fv = w => w.slice().reverse();
const keyW = w => w.join(',');

/* ---------------- sprite palettes (PAL2, PAL3: fixed for all play screens) ---------------- */
// fixed slots: 1 = outline/shadow '1'; text colours at 13..15 (P2: grey, yellow, white — P3: green, cyan, pink)
const P2 = { slots: new Array(16).fill(null), free: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
const P3 = { slots: new Array(16).fill(null), free: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
P2.slots[1] = '1'; P2.slots[13] = '8'; P2.slots[14] = 'm'; P2.slots[15] = '7';
P3.slots[1] = '1'; P3.slots[13] = 'C'; P3.slots[14] = 'x'; P3.slots[15] = 'p';

// every sprite frame the play screens use
const FR = [];   // { name, im, ox, oy } (ox/oy: where the frame's top-left sits relative to the browser's draw position)
const addF = (name, im, ox, oy, w) => FR.push({ name, im, ox: ox || 0, oy: oy || 0, w: w || 1 });
const STORY_ONLY = new Set(['king0', 'king1', 'contract', 'scroll', 'paw', 'fullmoon', 'py_sad']);   // (py_sad: only the opening's stamp, recorded by tools/mdopen.js)
const X2_ONLY = new Set(['py_cheer1']);   // the title's hands-up pose: only at double size (below)
for (const k in A.SPR) if (!STORY_ONLY.has(k) && !X2_ONLY.has(k)) addF(k, spr(k), 0, 0, /^py_/.test(k) ? 6 : /^(tg_|oni|wisp|tanuki|daruma|dango)/.test(k) ? 3 : 1);
const scale = (s, k) => { const o = img(s.w * k, s.h * k); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.px[y][x] = s.px[(y / k) | 0][(x / k) | 0]; return o; };
for (const [k, n] of [['py_cheer', 2], ['py_stand', 2], ['py_blink', 2], ['tg_idle0', 2], ['tg_idle1', 2], ['moon', 4]]) addF(k + '_x' + n, scale(spr(k), n), 0, 0, 0.5);
addF('py_cheer1_x2', scale(spr('py_cheer1'), 2), 0, 0, 0.5);   // the title: hands up with Kurobane's blink
const ROT = ['py_ouch', 'tanuki_ball', 'wisp0', 'tanuki_s0', 'crow0', 'kasa0', 'daruma0', 'daruma_side', 'daruma_back'];
for (const k of ROT) for (let r = 1; r < 8; r++) addF(k + '@' + r, rotate(spr(k), r * Math.PI / 8, 24), -4, -4, 1);
// clouds (each theme's colours), springs, the mallet's kine on its handle
const THEMES = A.consts.THEMES;
for (const th in THEMES) {
  const k = THEMES[th].cloud || ['D', '6', '5'], cv = new FCanvas(24, 12), D = A.BB.D, prev = D.use(cv.ctx);
  const c = { x: 0, y: 3, w: 24 }; D.rect(c.x + 2, c.y, c.w - 4, 6, k[0]); D.rect(c.x, c.y + 2, c.w, 3, k[0]); D.rect(c.x + 4, c.y - 2, 8, 3, k[0]); D.rect(c.x + 12, c.y - 3, 7, 4, k[0]); D.rect(c.x + 2, c.y + 5, c.w - 4, 2, k[1]); D.rect(c.x + 4, c.y + 7, c.w - 8, 1, k[2]);
  D.use(prev); addF('cloud_' + th, fromCanvas(cv, 0, 0, 24, 12), 0, -3, 2);
}
for (const sq of [0, 2]) {
  const cv = new FCanvas(16, 6), D = A.BB.D, prev = D.use(cv.ctx), y = 6;
  D.rect(1, y - 6 + sq, 14, 6 - sq, 'q'); D.rect(1, y - 6 + sq, 14, 1, 'D'); D.rect(1, y - 1, 14, 1, 'r'); D.rect(0, y - 6 + sq, 1, 6 - sq, '1'); D.rect(15, y - 6 + sq, 1, 6 - sq, '1'); D.rect(4, y - 4 + sq, 8, 2, 'm');
  D.use(prev); addF('spring' + (sq ? 1 : 0), fromCanvas(cv, 0, 0, 16, 6), 0, -6, 2);
}
{ const im = img(12, 12); for (let i = 0; i < 12; i++) { im.px[0][i] = im.px[11][i] = im.px[i][0] = im.px[i][11] = 'm'; } addF('hotbox', im, 2, 2, 1); }
// the background's life (drawAmbient): a star brightening into a cross, a crow's two wing beats, a shooting star's trail
{ const im = img(3, 3); im.px[1][1] = '7'; im.px[0][1] = im.px[2][1] = im.px[1][0] = im.px[1][2] = '6'; addF('amb_star', im, 0, 0, 1); }
for (const up of [0, 1]) { const im = img(6, 3), P = (x, y) => { im.px[y][x] = '1'; }; P(2, 1); P(3, 1); P(1, up ? 0 : 1); P(4, up ? 0 : 1); P(0, up ? 0 : 2); P(5, up ? 0 : 2); addF('amb_crow' + up, im, 0, 0, 1); }
{ const im = img(16, 8); for (let j = 0; j < 8; j++) im.px[Math.min(7, j)][15 - j * 2] = j ? (j < 4 ? '6' : '4') : '7'; addF('amb_sstar', im, 0, 0, 1); }
// the light's glow round what shines in the dark (the arcade's bloom, bitbox/js/glow.js; こあ2 2026-12-14「演出強化、パフォーマンスは
// 下げずに」): the wisp, the HURRY onibi and the moon again with a halo of their own light round their outline — rings by
// the distance to the nearest lit dot, ordered-dithered (4×4 Bayer, as the backdrop's glow): half of the first ring in
// the glow's light colour, then half and a fifth in its deep one. Baked into the frame, not a sprite of its own: the
// play screen draws the _g frame in place of the plain one, the same one call (a halo sprite for each of stage 3's ~3
// wisps cost ~3 lines a frame, 46 more dropped frames in 2400). The wisp's is 24×16 at -4,0 (6 cells, not 9: three
// wisps and their steps in a 24×24 had the fanning on stage 5 evict and load more): its sides and top lit, the tail's tip
// the frame's bottom row. The plain frames stay for the other screens (the title, the mode select, the between scenes).
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
for (const [ks, lit, deep, w, H] of [[['wisp0', 'wisp1', 'wisp_s0', 'wisp_s1', 'wisp_b0', 'wisp_b1'], 'y', 'z', 3, 16], [['onibi0', 'onibi1'], 'n', 'r', 1, 24], [['moon'], 'm', 'n', 1, 24]]) {
  const RINGS = [[1.0, lit, 0.5], [2.3, deep, 0.5], [3.7, deep, 0.19]], oy = H === 24 ? 4 : 0;
  for (const k of ks) {
    const s = spr(k), im = img(24, H), on = [];
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.px[y][x] != null) on.push([x + 4, y + oy]);
    for (let y = 0; y < H; y++) for (let x = 0; x < 24; x++) {
      let d = 1e9; for (const [a, b] of on) d = Math.min(d, Math.hypot(x - a, y - b));
      const ex = (x + 0.5 - 12) / 12, ey = (y + 0.5 - H / 2) / (H / 2), r = ex * ex + ey * ey <= 1 && RINGS.find(q => d <= q[0]);   /* (round, not the frame's box) */
      if (r && r[2] * 16 > BAYER4[(y & 3) * 4 + (x & 3)]) im.px[y][x] = r[1];
    }
    blit(im, s, 4, oy); addF(k + '_g', im, -4, -oy, w);
  }
}
// the bonus stage's three mochi cushions, squashed by d = -4..8 px (drawBonus): drawn around their centre, top at BONUS.top
const BTOP = 4;
for (const [x0, x1, cc, kk] of A.BONUS.pads) for (let d = -4; d <= 8; d++) {
  const cv = new FCanvas(100, 32), D = A.BB.D, prev = D.use(cv.ctx);
  const w = x1 - x0, cx = 50, h = Math.max(8, 14 - d), half = w / 2 + Math.max(0, d) * 0.6, y0 = BTOP + d;
  for (let r = 0; r < h; r++) {
    const yy = y0 + r, f = r / h, ww = Math.round(half * Math.pow(1 - Math.pow(1 - Math.min(1, (r + 0.5) / (h * 0.7)), 3), 1 / 3));
    D.rect(cx - ww, yy, ww * 2, 1, r === 0 ? '1' : f > 0.78 ? kk : cc); D.px(cx - ww - 1, yy, '1'); D.px(cx + ww, yy, '1');
  }
  D.rect(cx - half * 0.6, y0 + 3, half * 0.55, 1, '7'); D.rect(cx - half * 0.5, y0 + 4, half * 0.25, 1, '7');
  D.rect(cx - half, y0 + h, half * 2, 1, '1');
  D.use(prev); addF('pad' + x0 + '_' + (d + 4), fromCanvas(cv, 0, 0, 100, 32), -50, -BTOP, 2);
}
{ const im = img(20, 37), k = spr('kine'); for (let y = 0; y < 27; y++) { im.px[y][7] = '1'; im.px[y][8] = 'G'; im.px[y][9] = 'G'; im.px[y][10] = 'c'; im.px[y][11] = '1'; } blit(im, k, 0, 26); addF('kinefull', im, 2, -26, 2); }
// the gust: 30 frames of the swoosh and wind lines for each of the five line orders (drawn facing right; flipped for left)
const WIND = { x0: -20, y0: -34, w: 96, h: 40 };
for (let seed = 0; seed < 5; seed++) for (let t = 0; t < 30; t++) {
  const cv = new FCanvas(WIND.w, WIND.h), prev = A.BB.D.use(cv.ctx);
  G.drawWind({ x: -WIND.x0, y: -WIND.y0, dir: 1, t, seed });
  A.BB.D.use(prev);
  addF('wind' + seed + '_' + t, fromCanvas(cv, 0, 0, WIND.w, WIND.h), WIND.x0, WIND.y0, 1);
}

// split every frame into 8px-wide column strips, each with its own palette (P2 or P3); merge neighbours with the same palette
const strips = [];
for (const f of FR) { f.tw = Math.ceil(f.im.w / 8); f.th = Math.ceil(f.im.h / 8); f.cols = []; for (let c = 0; c < f.tw; c++) { const it = { hist: hist(f.im, c * 8, 0, 8, f.th * 8), w: f.w * (/^wind/.test(f.name) ? 0.02 : 1), allow: [0, 1] }; f.cols.push(it); strips.push(it); } }
const sprErr = PO.optimise([P2, P3], strips);
// the gust's lines are faint and fast (their colours count 1/50 above): one palette for the whole frame, the one that
// fits it best, so that a frame is as few hardware sprites as its shape allows (fanning is the heaviest scene)
const WINDF = f => /^wind/.test(f.name);
for (const f of FR) if (WINDF(f)) { const e = [0, 1].map(p => f.cols.reduce((s, it) => s + PO.itemErr(it.hist, [P2, P3][p].slots), 0)), p = e[0] <= e[1] ? 0 : 1; for (const it of f.cols) it.pal = p; }
console.log('sprite palettes: error', Math.round(sprErr), 'P2', P2.slots.map(l => l || '.').join(''), 'P3', P3.slots.map(l => l || '.').join(''));
const SPAL = [P2.slots, P3.slots];

/* ---------------- sprite frame data ---------------- */
// a frame = parts (hardware sprites up to 4×4 tiles), each part a run of columns with one palette
const sprTiles = [];   // u32 words
const parts = [], frames = [];
for (const f of FR) {
  const first = parts.length;
  // runs of columns sharing a palette, at most 4 wide; tall frames split into 4-tile-high bands
  const cellEmpty = (cx, ry) => { for (let y = ry * 8; y < ry * 8 + 8; y++) for (let x = cx * 8; x < cx * 8 + 8; x++) if (y < f.im.h && x < f.im.w && f.im.px[y][x] != null) return false; return true; };
  const put = (c, w, r, h, p) => {
    const t0 = sprTiles.length / 8;
    for (let cx = 0; cx < w; cx++) for (let ry = 0; ry < h; ry++) sprTiles.push(...tileWords(f.im, (c + cx) * 8, (r + ry) * 8, SPAL[p]));   // column-major, as the VDP wants
    parts.push({ t: t0, w, h, pal: 2 + p, dx: c * 8, dy: r * 8 });
  };
  if (WINDF(f)) {
    // the gust (one palette, thin lines with gaps): in each 4-tile band, runs of non-empty columns, empty rows trimmed
    const p = f.cols[0].pal;
    for (let r = 0; r < f.th; r += 4) {
      const h = Math.min(4, f.th - r); let c = 0;
      while (c < f.tw) {
        const colEmpty = cx => { for (let ry = r; ry < r + h; ry++) if (!cellEmpty(cx, ry)) return false; return true; };
        if (colEmpty(c)) { c++; continue; }
        let w = 1; while (c + w < f.tw && w < 4 && !colEmpty(c + w)) w++;
        let r0 = r, r1 = r + h; const rowEmpty = ry => { for (let cx = c; cx < c + w; cx++) if (!cellEmpty(cx, ry)) return false; return true; };
        while (rowEmpty(r0)) r0++; while (rowEmpty(r1 - 1)) r1--;
        put(c, w, r0, r1 - r0, p); c += w;
      }
    }
  } else {
    let c = 0;
    while (c < f.tw) {
      const p = f.cols[c].pal; let w = 1; while (c + w < f.tw && w < 4 && f.cols[c + w].pal === p) w++;
      for (let r = 0; r < f.th; r += 4) {
        const h = Math.min(4, f.th - r);
        // skip an all-empty block
        let empty = true; for (let ry = r; ry < r + h && empty; ry++) for (let cx = c; cx < c + w; cx++) if (!cellEmpty(cx, ry)) { empty = false; break; }
        if (empty) continue;
        put(c, w, r, h, p);
      }
      c += w;
    }
  }
  frames.push({ name: f.name, p0: first, n: parts.length - first, ox: f.ox, oy: f.oy, w: f.tw * 8, h: f.th * 8, tiles: parts.slice(first).reduce((s, q) => s + q.w * q.h, 0) });
}
console.log('sprite frames', frames.length, 'parts', parts.length, 'tiles', sprTiles.length / 8);

/* ---------------- font (G7 7×7 in 8×8) — three sets by colour index (15, 14, 13), shadow in index 1 ---------------- */
const FONT = A.BB.FONT, FCH = Object.keys(FONT);
const FONT_CHARS = [' '].concat(FCH).slice(0, 64);
const fontTiles = [];
for (const ci of [15, 14]) for (const ch of FONT_CHARS) {
  const g = FONT[ch], w = [];
  for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { let i = 0; if (g && y < 7 && x < 7 && g[y * 7 + x] === '#') i = ci; else if (g && y > 0 && x > 0 && y - 1 < 7 && x - 1 < 7 && g[(y - 1) * 7 + x - 1] === '#') i = 1; v = (v << 4) | i; } w.push(v >>> 0); }
  fontTiles.push(...w);
}
/* each colour set takes 64 tiles (VT_FONT + col * 64 in spr.c): pad the set out, or the second set starts early and the
   yellow text shows the glyphs two places on (こあ「餅を連続で取ってる時にZAみたいな変な表示」: X10 drawn as Z32) */
for (const set of [1, 0]) fontTiles.splice((set + 1) * FONT_CHARS.length * 8, 0, ...new Array((64 - FONT_CHARS.length) * 8).fill(0));

/* ---------------- levels: the baked backdrop on plane B, the moving tiles on plane A ---------------- */
const LV = A.STAGES.map((d, i) => ({ def: d, n: i + 1, id: 'S' + (i + 1) }))
  .concat([{ def: A.BONUS, n: 6, id: 'B' }])
  .concat(A.TUT.map((d, i) => ({ def: d, n: 20 + i, id: 'T' + (i + 1) })));
const T = Ph.T;
const dango = spr('dango_p');
const inBox = (x, y, b) => b.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
const NEAR = {   // which scenery pixels stay put (by colour and place; the browser's drawBackdrop for the shapes)
  bamboo: (x, y, l) => 'kji'.includes(l),   // the stalks, their nodes and leaves; the moon and stars behind them move
  shrine: (x, y, l) => (inBox(x, y, [[80, 0, 240, 26], [89, 24, 231, 33], [99, 51, 221, 61], [151, 32, 169, 52], [108, 30, 126, 224], [195, 30, 213, 224], [28, 174, 44, 216], [284, 174, 300, 216]]) && !'I2753'.includes(l)) || (l === '2' && y === 20 && x >= 104 && x <= 216 && !(x & 7)),
  workshop: () => true,   // indoors: the walls are all near
  castle: (x, y, l) => (x >= 16 && x <= 100 && y >= 26 && !'IHvr'.includes(l)) || (y >= 168 && '1n'.includes(l)),
  moon: (x, y, l) => (inBox(x, y, [[166, 30, 300, 200]]) && !'0I764'.includes(l)) || (y >= 186 && '982'.includes(l)),
};
const levelOut = [];
for (const lv of LV) {
  const def = lv.def, L = Ph.makeLevel(def); G.L = L;
  // two layers (こあ 2026-12-12「左右移動で微妙に奥の方を多重スクロール」): drawBackdrop paints the scenery, then clears the
  // tile canvas and paints the tiles (floors, ladders, poles) over it. At that clear the scenery is taken away whole for
  // plane B (it scrolls behind), and the same canvas, emptied, collects the tiles for plane A (fixed, with the dango).
  // Only the far things move (こあ「建物まで動くのは違和感あるかも」): while the scenery is drawn, each pixel goes either to
  // the far layer (sky, stars, moon and sun, clouds, far hills, the sea) or, when NEAR says so, to the near layer
  // (bamboo, the torii and lanterns, the keep and the town's roofs, the palace and the lunar ground, the workshop's
  // walls), which joins the tiles on plane A and stays put. The far layer is drawn whole (also behind the near things).
  const bg = new FCanvas(320, 224), fg = new FCanvas(320, 224), nearC = new FCanvas(320, 224); let scen = null, routing = true;
  const near = NEAR[def.theme] || (() => false);
  // the stages and the bonus sway (the tutorial's rooms keep the still backdrop): the browser's live drawBackdrop leaves the
  // swaying things out and puts the tiles on their own canvas (fg); each picture draws them at its frame
  const swayFn = lv.n < 20 ? SWAY[def.theme] : null;
  const route = (cx, farC, nearCv, always, nearFn) => { const nf = nearFn || near; cx.plot = function (x, y, l) { if (this.st.a < 0.5 || l == null || !this.inClip(x, y)) return; const yy = y - this.originY;
      if ((always || routing) && nf(x, yy, l)) nearCv.set(x, yy, l); else { farC.set(x, yy, l); if (always || routing) nearCv.set(x, yy, null); } }; };
  route(bg.ctx, bg, nearC, !!swayFn);
  if (!swayFn) { const clr = fg.ctx.clearRect.bind(fg.ctx); fg.ctx.clearRect = (...a) => { if (!scen) { scen = bg.clone(); bg.buf.fill(null); routing = false; } clr(...a); }; }
  A.consts.drawBackdrop(bg.ctx, L, def.theme, lv.n, fg.ctx, !!swayFn);
  if (swayFn) scen = bg;
  if (!scen) throw new Error(lv.id + ': drawBackdrop did not clear its tile canvas');
  const tl0 = swayFn ? fg.clone() : bg;   // the tile layer (plane A, over the near things)
  // sticky mochi: the browser draws it every frame (drawDynTiles: bubbles, drips); here one still frame goes into the backdrop
  { const D = A.BB.D, prev = D.use(tl0.ctx); for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) if (L.g[r * Ph.W + c] === T.STICKY) A.consts.drawSticky(tl0.ctx, c * 8, r * 8, c, r, 60, L.g); D.use(prev); }
  // MOCHI BOUNCE: the lacquer bowls of zenzai (the browser's drawZenzai, the same picture) and the sanbo stands are part of
  // the tile layer; the soup's shiratama, beans' sheen and bubbles move with the pictures (its 180-frame loop divides 900)
  const bowls = (cv, f) => {
    const pads = A.BONUS.pads.map(([x0, x1]) => ({ x0, x1 })), D = A.BB.D, prev = D.use(cv.ctx);
    for (let i = 0; i + 1 < pads.length; i++) A.consts.drawZenzai(pads[i].x1 - 2, pads[i + 1].x0 + 2, i, f);
    for (const p of pads) {
      const w = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2;
      D.rect(p.x0 + 6, 214, w - 12, 10, '1'); D.rect(p.x0 + 7, 214, w - 14, 10, 'F'); D.rect(p.x0 + 7, 214, w - 14, 1, 'e');
      for (let k = -1; k <= 1; k += 2) { D.rect(cx + k * 16 - 5, 216, 10, 8, '1'); D.rect(cx + k * 16 - 4, 217, 8, 7, 'f'); D.rect(cx + k * 16 - 3, 216, 6, 1, '1'); }
      D.rect(p.x0 - 1, 209, w + 2, 6, '1'); D.rect(p.x0, 210, w, 4, 'E'); D.rect(p.x0, 210, w, 1, 'D');
      for (let x = p.x0 + 1; x < p.x1 - 1; x += 4) D.rect(x, 212, 2, 1, (x >> 2) & 1 ? 'q' : '7');
    }
    D.use(prev);
  };
  const SW_STEP = SW_STEPS[def.theme] || SW_STEP0, SW_K = 900 / SW_STEP;
  if (lv.id === 'B' && SW_K * SW_STEP % A.consts.ZZ.loop) throw new Error('the bonus bowls\' loop must divide the sway cycle');
  // one picture: [far layer (plane B), the tile layer over the near layer (plane A)] at frame f
  const frz = SW_FREEZE[def.theme]; let still = null;
  const picture = f => {
    let far = scen, nr = nearC, tl = tl0;
    if (swayFn) {
      far = scen.clone(); nr = nearC.clone(); tl = tl0.clone();
      const S = new FCanvas(320, 224), D = A.BB.D; route(S.ctx, far, nr, true, SW_NEAR[def.theme]); const prev = D.use(S.ctx); swayFn(S.ctx, f); D.use(prev);
      if (frz) { if (!still) still = { far: far.clone(), nr: nr.clone() }; else for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) if (frz(x, y)) { far.set(x, y, still.far.get(x, y)); nr.set(x, y, still.nr.get(x, y)); } }
    }
    if (lv.id === 'B') { if (tl === tl0) tl = tl0.clone(); bowls(tl, f); }
    const sci = fromCanvas(far, 0, 0, 320, 224), tei = fromCanvas(tl, 0, 0, 320, 224);
    for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) if (tei.px[y][x] == null) tei.px[y][x] = nr.get(x, y);   /* the tiles over the near things */
    return { sci, tei };
  };
  const pics = Array.from({ length: swayFn ? SW_K : 1 }, (_, k) => picture(k * SW_STEP));
  const { sci, tei } = pics[0];
  // lights that flicker (drawAmbient's flick): their pixels take the stand-in colours; flk lists [stand-in, real colour]
  const flk = [];
  { const th = def.theme, rec = (inside, from, to) => { let n = 0; for (const pc of pics) for (const im of [pc.sci, pc.tei]) for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) if (im.px[y][x] === from && inside(x, y)) { im.px[y][x] = to; n++; } if (n && !flk.some(f => f[0] === to)) flk.push([to, from]); };
    const disc = (cx, cy, r) => (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r + r;
    const rect = (x0, y0, w, h) => (x, y) => x >= x0 && y >= y0 && x < x0 + w && y < y0 + h;
    const any = fs => (x, y) => fs.some(f => f(x, y));
    // (the swinging lanterns move a pixel or so about scenery.js LANTERNS: a pixel more of room)
    if (th === 'workshop') { const L = swayFn ? [[40, 20], [150, 30], [222, 24], [96, 120], [230, 118]].map(([x, y]) => [x + 4, y + 8]) : [[44, 28], [154, 38], [274, 30], [100, 128], [234, 126]], e = swayFn ? 2 : 0; rec(any(L.map(([x, y]) => disc(x, y, 5 + e))), 'm', '{'); rec(any(L.map(([x, y]) => disc(x, y, 7 + e))), 'n', '|'); }
    if (th === 'shrine') rec(any([30, 286].map(x => rect(x + 3, 180, 6, 4))), 'm', '{');
    if (th === 'castle') { const W = [[44, 68], [56, 68], [68, 68], [38, 102], [50, 102], [62, 102], [74, 102], [54, 44]]; rec(any(W.filter((_, i) => !(i & 1)).map(([x, y]) => rect(x + 1, y + 1, 2, 4))), 'o', '{'); rec(any(W.filter((_, i) => i & 1).map(([x, y]) => rect(x + 1, y + 1, 2, 4))), 'o', '|'); }
    if (th === 'moon') rec(any([[194, 140], [270, 140]].map(([x, y]) => disc(x, y, 4))), 'q', '{');
  }
  if (!process.env.NOGLOW) bakeGlow(def.theme, pics);
  const cellDiff = (key, tx, ty) => { const a = pics[0][key]; for (let k = 1; k < pics.length; k++) { const b = pics[k][key]; for (let y = ty * 8; y < ty * 8 + 8; y++) for (let x = tx * 8; x < tx * 8 + 8; x++) if (a.px[y][x] !== b.px[y][x]) return true; } return false; };
  // the cells the dango and the moving tiles (blink floors, conveyors, spikes) own on plane A keep the first picture
  const owned = new Set();
  for (let i = 0; i < 1120; i++) if ([T.BLINK, T.CONVL, T.CONVR, T.SPIKE].includes(L.g[i])) owned.add(i);
  if (lv.id !== 'B') for (const d of L.dango) { const c = (d.x - 4) >> 3, r = (d.y - 16) >> 3; for (let j = 0; j < 3; j++) if (r + j < 28 && c < 40) owned.add((r + j) * 40 + c); }
  const animB = new Set(), animA = new Set();
  if (pics.length > 1) for (let ty = 2; ty < 28; ty++) for (let tx = 0; tx < 40; tx++) {   /* (rows 0-1: under the HUD) */
    if (cellDiff('sci', tx, ty)) animB.add(ty * 40 + tx);
    if (!owned.has(ty * 40 + tx) && cellDiff('tei', tx, ty)) animA.add(ty * 40 + tx);
  }
  const unionHist = (key, tx, ty) => pics.reduce((H, pc) => { const q = hist(pc[key], tx * 8, ty * 8, 8, 8); for (const k in q) H[k] = Math.max(H[k] || 0, q[k]); return H; }, {});   /* (each colour at its most: weighed like one picture) */
  const tcell = (cx, cy) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (tei.px[cy * 8 + y][cx * 8 + x] != null) return true; return false; };
  // a dango's cells (top, bottom; bobbed a pixel lower: top, middle, bottom) over the tiles there: a cell that has tile
  // art too gets a tile of both (plane A holds one tile per cell)
  const dimg = [0, 1].map(dy => { const a = img(8, 24); blit(a, dango, 0, dy); return a; });
  const DV = [[0, 0, 0], [0, 1, 8], [1, 0, 0], [1, 1, 8], [1, 2, 16]];   // [bobbed, cell row, image row] for DANGO_TILES 0..4
  const comps = [];   // { d, j (state*3+cell), im }
  if (lv.id !== 'B') L.dango.forEach((d, di) => {
    const c = (d.x - 4) >> 3, r = (d.y - 16) >> 3;
    DV.forEach(([bob, cr, iy], k) => {
      if (r + cr >= 28 || c >= 40 || !tcell(c, r + cr)) return;
      const im = img(8, 8);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const t = dimg[bob].px[iy + y][x]; im.px[y][x] = t != null ? t : tei.px[(r + cr) * 8 + y][c * 8 + x]; }
      comps.push({ di, k, im });
    });
  });
  // dynamic tiles: blink floors (on: even/odd column art, the sparkle; off: the outline), conveyors (8 phases × 2), spikes
  const th = THEMES[def.theme];
  const dyn = [];   // { key, im(8x8) }
  const draw8 = fn => { const cv = new FCanvas(8, 12), prev = A.BB.D.use(cv.ctx); fn(cv.ctx); A.BB.D.use(prev); return fromCanvas(cv, 0, 0, 8, 8); };
  const has = v => L.g.some(x => x === v);
  if (has(T.BLINK)) {
    for (const par of [0, 1]) { dyn.push({ key: 'blink' + par, im: draw8(g => A.consts.drawTile(g, 0, 0, th.plat, th, par, -1)) }); dyn.push({ key: 'blinks' + par, im: draw8(g => { A.consts.drawTile(g, 0, 0, th.plat, th, par, -1); A.BB.D.px(3, 2, '7'); }) }); }
    dyn.push({ key: 'blinkoff', im: draw8(() => A.BB.D.frame(0, 0, 8, 3, '3')) });
  }
  for (const [v, nm] of [[T.CONVL, 'convL'], [T.CONVR, 'convR']]) if (has(v)) for (let f = 0; f < 8; f++) dyn.push({ key: nm + f, im: draw8(() => {
    const D = A.BB.D, x = 0, y = 0; D.rect(x, y, 8, 8, '9'); D.rect(x, y, 8, 1, '8'); D.rect(x, y + 7, 8, 1, '1');
    const ph = (f * (v === T.CONVR ? 1 : -1)) & 7;
    for (let i = 0; i < 8; i += 4) { const xx = x + ((i + ph) & 7); D.rect(xx, y + 2, 2, 1, 'm'); D.rect(xx + (v === T.CONVR ? 1 : -1), y + 3, 2, 1, 'm'); D.rect(xx, y + 4, 2, 1, 'm'); }
    D.rect(x + 3, y + 6, 2, 1, '8'); }) });
  if (has(T.SPIKE)) dyn.push({ key: 'spike', im: draw8(() => { const D = A.BB.D; for (let i = 0; i < 8; i += 4) { D.rect(i + 1, 4, 2, 4, '8'); D.rect(i + 1, 2, 2, 2, '6'); D.px(i + 1, 1, '7'); } }) });
  // conveyors and spikes cover the backdrop cell; draw them over it so plane A can stand alone there (the cell is opaque)
  // palette fit: backdrop tiles + dynamic tiles, choosing among P0, P1 (free) and the two sprite palettes
  const P0 = { slots: new Array(16).fill(null), free: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
  const P1 = { slots: new Array(16).fill(null), free: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
  for (const [f] of flk) { const k = 14 + FLK.indexOf(f); P1.slots[k] = f; P1.free = P1.free.filter(i => i !== k); }
  const pals = [P0, P1, { slots: SPAL[0].slice(), free: [] }, { slots: SPAL[1].slice(), free: [] }];
  const cells = [];
  // (a swaying cell: one palette for all its pictures)
  for (let ty = 0; ty < 28; ty++) for (let tx = 0; tx < 40; tx++) { const h = animB.has(ty * 40 + tx) ? unionHist('sci', tx, ty) : hist(sci, tx * 8, ty * 8, 8, 8); cells.push({ hist: h, w: 1, allow: FLK.some(f => h[f]) ? [1] : [0, 1, 2, 3], x: tx, y: ty }); }
  const tcells = [];
  for (let ty = 0; ty < 28; ty++) for (let tx = 0; tx < 40; tx++) if (tcell(tx, ty) || animA.has(ty * 40 + tx)) {
    const h = animA.has(ty * 40 + tx) ? unionHist('tei', tx, ty) : hist(tei, tx * 8, ty * 8, 8, 8);
    const t = { hist: h, w: 2, allow: FLK.some(f => h[f]) ? [1] : [0, 1, 2, 3], x: tx, y: ty }; cells.push(t); tcells.push(t);
  }
  for (const q of comps) { const h = hist(q.im, 0, 0, 8, 8); cells.push(q.it = { hist: h, w: 2, allow: FLK.some(f => h[f]) ? [1] : [0, 1, 2, 3] }); }
  for (const d of dyn) cells.push(d.it = { hist: hist(d.im, 0, 0, 8, 8), w: 4, allow: [0, 1, 2, 3] });
  const err = PO.optimise(pals, cells);
  // tiles with flip dedupe
  const tiles = [], tmap = new Map(), map = [];
  const addTile = (w) => {
    for (const [k, f] of [[keyW(w), 0], [keyW(fl(w)), 1], [keyW(fv(w)), 2], [keyW(fv(fl(w))), 3]]) { const i = tmap.get(k); if (i != null) return { i, f }; }
    const i = tiles.length / 8; tiles.push(...w); tmap.set(keyW(w), i); return { i, f: 0 };
  };
  const attr = (w, pal) => { if (w.every(v => v === 0)) return 0; const { i, f } = addTile(w); return (pal << 13) | ((f & 2) << 11) | ((f & 1) << 11) | (VT.BG + i); };
  for (const c of cells.slice(0, 1120)) map.push(animB.has(c.y * 40 + c.x) ? 0 : attr(tileWords(sci, c.x * 8, c.y * 8, pals[c.pal].slots), c.pal));
  const tmapA = new Array(1120).fill(0);
  for (const t of tcells) if (!animA.has(t.y * 40 + t.x)) tmapA[t.y * 40 + t.x] = attr(tileWords(tei, t.x * 8, t.y * 8, pals[t.pal].slots), t.pal);
  // per dango, 9 cell values: [hidden, standing, bobbed] × [top, bottom, the cell under it]
  const dcell = [];
  if (lv.id !== 'B') L.dango.forEach((d, di) => {
    const c = (d.x - 4) >> 3, r = (d.y - 16) >> 3, base = j => (r + j < 28 && c < 40 ? tmapA[(r + j) * 40 + c] : 0);
    const plain = k => -1 - k;   // DANGO_TILES k, resolved below (the dango's palette is known after the loop)
    const st = [[base(0), base(1), base(2)], [plain(0), plain(1), base(2)], [plain(2), plain(3), plain(4)]];
    for (const q of comps) if (q.di === di) { const [bob, cr] = DV[q.k]; st[bob ? 2 : 1][cr] = attr(tileWords(q.im, 0, 0, pals[q.it.pal].slots), q.it.pal); }
    // a moving tile (blink floor, conveyor, spike) in a cell is update_dyn's: the dango leaves it alone (0xFFFF)
    for (let j = 0; j < 3; j++) if (r + j < 28 && [T.BLINK, T.CONVL, T.CONVR, T.SPIKE].includes(L.g[(r + j) * 40 + c])) for (const row of st) row[j] = 0xFFFF;
    dcell.push(...st.flat());
  });
  const nbg = tiles.length / 8;
  if (nbg > VT.BGMAX) throw new Error(lv.id + ": too many backdrop tiles " + nbg + " (sway cells " + animB.size + " + " + animA.size + ")");
  // the swaying cells: a VRAM tile each (after the backdrop's, then SW_EXTRA), their pictures' tiles (each different tile
  // once) and the stream: for each step k → k+1 the cells whose tile changes, as (VRAM tile, picture tile) pairs
  let sw = null; const slotWords = new Map();
  if (animA.size + animB.size) {
    const slots = []; for (let t = VT.BG + nbg; t <= VT.BGMAX; t++) slots.push(t); for (let t = VT.DYN + dyn.length; t < VT.CONV; t++) slots.push(t); for (const [a, b] of SW_EXTRA) for (let t = a; t < b; t++) slots.push(t);
    const list = [...[...animB].map(i => ({ i, key: 'sci', m: map })), ...[...animA].map(i => ({ i, key: 'tei', m: tmapA }))];
    if (list.length > slots.length) throw new Error(`${lv.id}: ${list.length} swaying cells, VRAM for ${slots.length}`);
    const uw = [], uk = new Map(), uid = w => { const k = keyW(w); let i = uk.get(k); if (i == null) { i = uw.length / 8; uw.push(...w); uk.set(k, i); } return i; };
    const palOf = q => q.key === 'sci' ? cells[q.i].pal : tcells.find(t => t.y * 40 + t.x === q.i).pal;
    list.forEach((q, j) => { q.slot = slots[j]; q.pal = palOf(q); q.m[q.i] = (q.pal << 13) | q.slot;
      q.idx = pics.map(pc => uid(tileWords(pc[q.key], (q.i % 40) * 8, ((q.i / 40) | 0) * 8, pals[q.pal].slots))); slotWords.set(q.slot, uw.slice(q.idx[0] * 8, q.idx[0] * 8 + 8)); });
    const K = pics.length, ops = [], start = [];
    for (let k = 0; k < K; k++) { start.push(ops.length / 2); const n = (k + 1) % K; for (const q of list) if (q.idx[n] !== q.idx[k]) ops.push(q.slot, q.idx[n]); }
    start.push(ops.length / 2);
    // how far behind the stream falls at SW_CAP tiles a V-blank (two cycles, from the start)
    const stepsN = start.slice(1).map((v, k) => v - start[k]), pace = Math.min(SW_CAP, Math.ceil(stepsN.reduce((a, b) => a + b, 0) / K / SW_STEP) + 2);
    let due = 0, p = 0, behind = 0, maxBehind = 0, sent = 0;
    for (let fr = 0; fr < K * SW_STEP * 2; fr++) {
      if ((fr + 1) % SW_STEP === 0) due++;
      let cap = due > 1 ? SW_CAP : pace; while (cap && due) { const kk = (p) % K, n = start[kk + 1] - start[kk]; const left = n - sent; const take = Math.min(cap, left); cap -= take; sent += take; if (sent >= n) { sent = 0; p++; due--; } }
      behind = due; if (behind > maxBehind) maxBehind = behind;
    }
    if (uw.length / 8 > 32767) throw new Error(lv.id + ': too many sway tiles');
    sw = { tiles: uw, ops, start, init: list.flatMap(q => [q.slot, q.idx[0]]), k: K, step: SW_STEP, pace };
    const steps = start.slice(1).map((v, k) => v - start[k]);
    console.log(`${lv.id}: sway ${list.length} cells (plane B ${animB.size}, A ${animA.size}; VRAM for ${slots.length}), ${uw.length / 8} tiles ${(uw.length * 4 / 1024).toFixed(0)} KB, stream ${ops.length / 2} (${(ops.length * 2 / 1024).toFixed(0)} KB), a step (${SW_STEP} frames) ${Math.round(steps.reduce((a, b) => a + b, 0) / K)} avg ${Math.max(...steps)} max, ${pace} a frame, behind at most ${maxBehind} steps`);
  }
  const dynOut = dyn.map(d => ({ key: d.key, pal: d.it.pal, w: tileWords(d.im, 0, 0, pals[d.it.pal].slots) }));
  const realOf = l => { const f = flk.find(q => q[0] === l); return f ? f[1] : l; };
  const palWords = [0, 1].map(p => pals[p].slots.map((l, i) => i === 0 || l == null ? 0 : PO.mdWord(realOf(l))));
  console.log(`${lv.id.padEnd(3)} ${def.name.padEnd(15)} bg tiles ${String(nbg).padStart(3)} (tiles ${tcells.length} cells, dango over tiles ${comps.length})  dyn ${dyn.length}  error ${Math.round(err)}  P0 ${pals[0].slots.map(l => l || '.').join('')} P1 ${pals[1].slots.map(l => l || '.').join('')}`);
  // flicker: for each stand-in, its slot and four levels of the real colour (dim .. full)
  const flkOut = flk.map(([f, real]) => { const [r, g, b] = PO.md[real]; return { slot: 16 + 14 + FLK.indexOf(f), lv: [0.55, 0.72, 0.87, 1].map(k => (Math.round(b * k) << 9) | (Math.round(g * k) << 5) | (Math.round(r * k) << 1)), real }; });
  levelOut.push({ lv, flk: flkOut, realOf, tiles, map, tmap: tmapA, dcell, nbg, dynOut, palWords, pals: pals.map(p => p.slots), sw, slotWords });
}
// dango on plane A: top / bottom, and the bobbed copy (one pixel lower: top / middle / bottom)
const dpal = (() => { const h = hist(dango, 0, 0, 8, 16); return PO.itemErr(h, SPAL[0]) <= PO.itemErr(h, SPAL[1]) ? 0 : 1; })();
const dangoTiles = [];
{ const a = img(8, 24); blit(a, dango, 0, 0); const b = img(8, 24); blit(b, dango, 0, 1); for (const [im, y] of [[a, 0], [a, 8], [b, 0], [b, 8], [b, 16]]) dangoTiles.push(...tileWords(im, 0, y, SPAL[dpal])); }

const miscTiles = [];
for (const shape of [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]]]) for (let i = 1; i <= 15; i++) for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) v = (v << 4) | (shape.some(([a, b]) => a === x && b === y) ? i : 0); miscTiles.push(v >>> 0); }

/* ---------------- write C ---------------- */
let c = '/* generated by megadrive/mochi/tools/gfx.js from the browser version\'s art — do not edit */\n#include "md.h"\n#include "gfx.h"\n';
let h = '/* generated by megadrive/mochi/tools/gfx.js — do not edit */\n#ifndef GFX_H\n#define GFX_H\n';
h += Object.entries(VT).map(([k, v]) => `#define VT_${k} ${v}`).join('\n') + '\n';
h += 'typedef struct { u16 t; u8 w, h, pal; s8 dx, dy; u8 sz; } SprPart;\ntypedef struct { u16 p0; u8 n; s8 ox, oy; u8 w, h; u8 tiles; } SprFrame;\n';
h += 'typedef struct { const u16 *tiles; u16 ntiles; const u16 *map; const u16 *pal; const u32 *dyn; u8 ndyn; const u8 *dynkey; const u8 *dynpal; const u16 *tmap; const u16 *dcell; const u16 *flk; u8 nflk; } LevelGfx;\n';
const LET = Object.keys(A.PAL);
c += `const u16 LETTER_MD[${LET.length}] = {${LET.map(l => PO.mdWord(l)).join(',')}};\n`;
c += `const u8 LIDX[128] = {${Array.from({ length: 128 }, (_, i) => { const k = LET.indexOf(String.fromCharCode(i)); return k < 0 ? 255 : k; }).join(',')}};\n`;
h += `#define N_LETTERS ${LET.length}\n#define LC(ch) (LIDX[(u8)(ch)])\n`;
c += `const u16 PAL_SPR[32] = {${SPAL.flatMap(p => p.map((l, i) => i === 0 || l == null ? 0 : PO.mdWord(l))).join(',')}};\n`;
c += `const u32 SPR_TILES[${sprTiles.length}] = {${hexw(sprTiles)}};\n`;
c += `const SprPart SPR_PARTS[${parts.length}] = {${parts.map(p => `{${p.t},${p.w},${p.h},${p.pal},${p.dx},${p.dy},${((p.w - 1) << 2) | (p.h - 1)}}`).join(',')}};\n`;
/* spr_frame_r's fast loop (spr68k.s): a part as the table entry's words, y, size << 8 (the link goes in the low byte),
   palette << 13 + tile, x; SPR_PFM is x mirrored (-(dx + w * 8)) */
c += `const u16 SPR_PF[${parts.length * 4}] = {${parts.map(p => `${p.dy & 0xFFFF},${(((p.w - 1) << 2) | (p.h - 1)) << 8},${(p.pal << 13) + p.t},${p.dx & 0xFFFF}`).join(',')}};\n`;
c += `const s16 SPR_PFM[${parts.length}] = {${parts.map(p => -(p.dx + p.w * 8)).join(',')}};\n`;
c += `const SprFrame SPR_FRAMES[${frames.length}] = {${frames.map(f => `{${f.p0},${f.n},${f.ox},${f.oy},${f.w},${f.h},${f.tiles}}`).join(',')}};\n`;
const fid = n => frames.findIndex(f => f.name === n);
c += `const u16 ROT_BASE[${frames.length}] = {${frames.map(f => { const i = fid(f.name + '@1'); return i < 0 ? 0 : i; }).join(',')}};\n`;
h += frames.map((f, i) => `#define F_${f.name.replace(/@/g, '_R').replace(/[^A-Za-z0-9_]/g, '_').toUpperCase()} ${i}`).join('\n') + '\n';
h += `#define N_FRAMES ${frames.length}\n#define WIND_X0 ${WIND.x0}\n#define WIND_Y0 ${WIND.y0}\n#define WIND_W ${WIND.w}\n`;
c += `const u32 FONT_TILES[${fontTiles.length}] = {${hexw(fontTiles)}};\n`;
c += `const char FONT_CHARS[] = ${JSON.stringify(FONT_CHARS.join('')).replace(/[^\x20-\x7e]/g, ch => '\\x' + ({ '♥': '01', '★': '02', '©': '03', '↑': '04', '↓': '05', '→': '06', '←': '07' }[ch] || '3f') + '""')};\n`;
h += `#define N_FONT ${FONT_CHARS.length}\n#define DANGO_PAL ${2 + dpal}\n`;
c += `const u32 MISC_TILES[${miscTiles.length}] = {${hexw(miscTiles)}};\n`;
c += `const u32 DANGO_TILES[${dangoTiles.length}] = {${hexw(dangoTiles)}};\n`;
const DYNKEYS = ['blink0', 'blink1', 'blinks0', 'blinks1', 'blinkoff', 'spike'].concat([0, 1, 2, 3, 4, 5, 6, 7].map(f => 'convL' + f)).concat([0, 1, 2, 3, 4, 5, 6, 7].map(f => 'convR' + f));
h += DYNKEYS.map((k, i) => `#define DK_${k.toUpperCase()} ${i}`).join('\n') + `\n#define N_DK ${DYNKEYS.length}\n`;
let lzBytes = 0, rawBytes = 0;
levelOut.forEach((o, i) => {
  // packed (tools/lz.js) in chunks of 256 tiles: [chunks, word offset of each from the start, ...] then the chunks;
  // play_screen unpacks each into RAM and sends it up (148 KB of backdrop tiles → 44 KB, 2026-12-14)
  { const w = []; for (const v of o.tiles) w.push((v >>> 16) & 0xFFFF, v & 0xFFFF);
    const ch = []; for (let k = 0; k < w.length; k += 4096) ch.push(LZ.lz(w.slice(k, k + 4096)));
    const head = [ch.length]; let off = 1 + ch.length; for (const z of ch) { head.push(off); off += z.length; }
    const all = head.concat(...ch); lzBytes += all.length * 2; rawBytes += w.length * 2;
    c += `static const u16 lv${i}_tiles[${all.length}] = {${all.join(',')}};\n`; }
  c += `static const u16 lv${i}_map[1120] = {${o.map.join(',')}};\n`;
  c += `static const u16 lv${i}_tmap[1120] = {${o.tmap.join(',')}};\n`;
  c += `static const u16 lv${i}_flk[${Math.max(1, o.flk.length * 5)}] = {${o.flk.length ? o.flk.map(f => [f.slot, ...f.lv].join(',')).join(',') : '0'}};\n`;
  c += `static const u16 lv${i}_dcell[${Math.max(1, o.dcell.length)}] = {${o.dcell.length ? o.dcell.map(v => v < 0 && v > -6 ? ((2 + dpal) << 13) | (VT.DANGO + (-1 - v)) : v).join(',') : '0'}};\n`;
  c += `static const u16 lv${i}_pal[32] = {${o.palWords.flat().join(',')}};\n`;
  c += `static const u32 lv${i}_dyn[${Math.max(1, o.dynOut.length * 8)}] = {${o.dynOut.length ? hexw(o.dynOut.flatMap(d => d.w)) : '0'}};\n`;
  c += `static const u8 lv${i}_dynkey[${Math.max(1, o.dynOut.length)}] = {${o.dynOut.length ? o.dynOut.map(d => DYNKEYS.indexOf(d.key)).join(',') : '0'}};\n`;
  c += `static const u8 lv${i}_dynpal[${Math.max(1, o.dynOut.length)}] = {${o.dynOut.length ? o.dynOut.map(d => d.pal).join(',') : '0'}};\n`;
});
c += `const LevelGfx LEVEL_GFX[${levelOut.length}] = {${levelOut.map((o, i) => `{lv${i}_tiles,${o.nbg},lv${i}_map,lv${i}_pal,lv${i}_dyn,${o.dynOut.length},lv${i}_dynkey,lv${i}_dynpal,lv${i}_tmap,lv${i}_dcell,lv${i}_flk,${o.flk.length}}`).join(',')}};\n`;
console.log(`backdrop tiles packed ${(rawBytes / 1024).toFixed(1)} KB -> ${(lzBytes / 1024).toFixed(1)} KB`);
h += `#define N_LEVELGFX ${levelOut.length}\n`;
// the swaying scenery (draw.c bg_anim): the stages and the bonus (LEVEL_GFX 0..5)
{
  const N = 6; let rom = 0;
  levelOut.slice(0, N).forEach((o, i) => { const w = o.sw; if (!w) return;
    c += `static const u32 sw${i}_tiles[${w.tiles.length}] __attribute__((aligned(32))) = {${hexw(w.tiles)}};\n`;
    c += `static const u16 sw${i}_ops[${w.ops.length}] = {${w.ops.join(',')}};\nstatic const u16 sw${i}_start[${w.start.length}] = {${w.start.join(',')}};\nstatic const u16 sw${i}_init[${w.init.length}] = {${w.init.join(',')}};\n`;
    rom += w.tiles.length * 4 + (w.ops.length + w.start.length + w.init.length) * 2; });
  c += `const SwayGfx SWAY_GFX[${N}] = {${levelOut.slice(0, N).map((o, i) => o.sw ? `{sw${i}_tiles,sw${i}_ops,sw${i}_start,sw${i}_init,${o.sw.init.length / 2},${o.sw.k},${o.sw.step},${o.sw.pace}}` : '{0,0,0,0,0,0,0,0}').join(',')}};\n`;
  h += `typedef struct { const u32 *tiles; const u16 *ops; const u16 *start; const u16 *init; u16 ninit, k; u8 step, pace; } SwayGfx;\nextern const SwayGfx SWAY_GFX[];\n#define N_SWAY ${N}\n#define SW_CAP ${SW_CAP}\n`;
  console.log('sway data', (rom / 1024).toFixed(0), 'KB');
}
h += 'extern const u16 LETTER_MD[];\nextern const u8 LIDX[128];\nextern const u16 PAL_SPR[32];\nextern const u32 SPR_TILES[];\nextern const SprPart SPR_PARTS[];\nextern const u16 SPR_PF[];\nextern const s16 SPR_PFM[];\nextern const SprFrame SPR_FRAMES[];\nextern const u32 FONT_TILES[];\nextern const char FONT_CHARS[];\nextern const u32 DANGO_TILES[];\nextern const u32 MISC_TILES[];\nextern const u16 ROT_BASE[];\nextern const LevelGfx LEVEL_GFX[];\n#endif\n';
/* ---------------- the background's life: per-theme tables for draw.c draw_ambient (the browser's drawAmbient) ---------------- */
{
  const hsh = (i, k) => { let x = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  // stars: [count, max y, seed] (twinkle), as the browser; the period is 256 or 512 frames here (a mask, not a divide)
  const STARS = { bamboo: [8, 130, 1], shrine: [8, 120, 7], workshop: [0], castle: [0], moon: [12, 180, 17], night: [10, 200, 21] };
  // motes: [count, seed, vy px/frame (+ falls, - rises), sway px, y0, y1, sway cycles over the span (about one every 250 frames)]
  // Each theme's path is in ROM (AMB_MY: y at t8 = 0..255, AMB_MSW: the sway): draw.c only looks them up (the sine and products a mote cost the 68000 about 1000 cycles)
  const MOTES = { bamboo: [6, 6, 0.22, 10, 0, 224, 4], shrine: [7, 11, 0.25, 12, 0, 224, 4], workshop: [8, 12, -0.08, 18, 10, 220, 10], castle: [10, 15, -0.3, 8, 30, 214, 3], moon: [0], night: [0] };
  const order = ['bamboo', 'shrine', 'workshop', 'castle', 'moon', 'night'];
  const st = [], mo = [], sidx = [], midx = [], my = [], msw = [];
  for (const th of order) {
    const [n, ymax, sd] = STARS[th]; sidx.push(st.length);
    for (let i = 0; i < n; i++) st.push([hsh(i, sd + 2) * 320 | 0, hsh(i, sd + 3) * ymax | 0, hsh(i, sd + 1) * 255 | 0, hsh(i, sd) < 0.5 ? 1 : 0]);
    const [m, md, vy, sway, y0, y1, cyc] = MOTES[th]; midx.push(mo.length);
    if (order.indexOf(th) < 4) for (let t = 0; t < 256; t++) {
      const d = Math.floor(t * (y1 - y0) / 256);
      my.push(vy > 0 ? y0 + d : y1 - d); msw.push(Math.round(sway * Math.sin(2 * Math.PI * t * cyc / 256)));
    }
    for (let i = 0; i < m; i++) {
      const sp = Math.abs(vy) * (0.7 + hsh(i, md) * 0.6), span = y1 - y0;
      // t8 (0..255 over the span) advances sp * 256 / span a frame: kept in 1/64 of a t8 step
      mo.push([hsh(i, md + 2) * 320 | 0, Math.max(1, Math.min(255, Math.round(sp * 256 / span * 64))), hsh(i, md + 1) * 255 | 0, hsh(i, md + 3) * 255 | 0]);
    }
  }
  sidx.push(st.length); midx.push(mo.length);
  c += `const AmbStar AMB_STAR[${Math.max(1, st.length)}] = {${st.map(a => `{${a.join(',')}}`).join(',')}};\nconst u8 AMB_STAR_I[${sidx.length}] = {${sidx.join(',')}};\n`;
  c += `const AmbMote AMB_MOTE[${Math.max(1, mo.length)}] = {${mo.map(a => `{${a.join(',')}}`).join(',')}};\nconst u8 AMB_MOTE_I[${midx.length}] = {${midx.join(',')}};\nconst u8 AMB_MY[${my.length}] = {${my.join(',')}};\nconst s8 AMB_MSW[${msw.length}] = {${msw.join(',')}};\n`;
  h = h.replace(/#endif\n$/, '');
  h += 'typedef struct { u16 x; u8 y, off, lng; } AmbStar;\ntypedef struct { u16 x0; u8 sp, ph, sph; } AmbMote;\nextern const AmbStar AMB_STAR[];\nextern const u8 AMB_STAR_I[];\nextern const AmbMote AMB_MOTE[];\nextern const u8 AMB_MOTE_I[];\nextern const u8 AMB_MY[];\nextern const s8 AMB_MSW[];\n#define VT_AMB_CROW (VT_MISC + 45)\n#define VT_AMB_STAR (VT_MISC + 47)\n';
}
fs.writeFileSync(path.join(OUT, 'gfx.c'), c); fs.writeFileSync(path.join(OUT, 'gfx.h'), h.replace(/#endif\n$/, '') + '#endif\n');
console.log('wrote data/gfx.c', (c.length / 1024).toFixed(0), 'KB source');

/* ---------------- previews: each level as the Mega Drive will show it, and the sprite sheet ---------------- */
const mdRGB = l => PO.rgb8(l);
function previewLevel(o, file) {
  const W = 320, H = 224, rgb = new Uint8Array(W * H * 3);
  for (let ty = 0; ty < 28; ty++) for (let tx = 0; tx < 40; tx++) {
    const a = o.tmap[ty * 40 + tx] || o.map[ty * 40 + tx], a0 = o.map[ty * 40 + tx], ti = (a & 0x7FF) - VT.BG, pal = (a >> 13) & 3, hf = (a >> 11) & 1, vf = (a >> 12) & 1;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = at => { if (!at) return null; const t = (at & 0x7FF) - VT.BG, pl = (at >> 13) & 3, sy = (at >> 12) & 1 ? 7 - y : y, sx = (at >> 11) & 1 ? 7 - x : x, sw = o.slotWords.get(at & 0x7FF), i = ((sw ? sw[sy] : o.tiles[t * 8 + sy]) >>> ((7 - sx) * 4)) & 15; return i ? o.realOf(o.pals[pl][i]) : null; };
      void ti; void pal; void hf; void vf; let idx = 0;
      const l = px(o.tmap[ty * 40 + tx]) || px(a0) || '0', c3 = mdRGB(l), p = ((ty * 8 + y) * W + tx * 8 + x) * 3; rgb[p] = c3[0]; rgb[p + 1] = c3[1]; rgb[p + 2] = c3[2];
    }
  }
  png.write(file, W, H, rgb);
}
levelOut.forEach(o => previewLevel(o, `${PREV}/lv_${o.lv.id}.png`));
{
  // sprite sheet (first 120 non-wind frames), 2x
  const list = frames.filter(f => !/^wind/.test(f.name)).slice(0, 140), cols = 14, cw = 40, chh = 44, W = cols * cw, H = Math.ceil(list.length / cols) * chh, rgb = new Uint8Array(W * H * 3).fill(60);
  list.forEach((f, k) => {
    const bx = (k % cols) * cw, by = Math.floor(k / cols) * chh;
    for (let pi = f.p0; pi < f.p0 + f.n; pi++) { const p = parts[pi]; for (let cx = 0; cx < p.w; cx++) for (let ry = 0; ry < p.h; ry++) { const t = p.t + cx * p.h + ry; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const idx = (sprTiles[t * 8 + y] >>> ((7 - x) * 4)) & 15; if (!idx) continue; const c3 = mdRGB(SPAL[p.pal - 2][idx]), X = bx + p.dx + cx * 8 + x, Y = by + p.dy + ry * 8 + y; if (X < W && Y < H) { const o = (Y * W + X) * 3; rgb[o] = c3[0]; rgb[o + 1] = c3[1]; rgb[o + 2] = c3[2]; } } } }
  });
  png.write(`${PREV}/sprites.png`, W, H, rgb);
}
