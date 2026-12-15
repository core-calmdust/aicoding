// PETTANTAN! (NEOGEO): every picture of the cartridge, converted from the browser version's own drawing code
// (megadrive/mochi/tools/mdart.js runs bitbox/games/mochi against a fake canvas that records palette letters).
//   node neogeo/mochi/tools/ngart.js   -> neogeo/mochi/build/c.bin, s.bin (C ROM, S ROM)
//                                         neogeo/mochi/data/gfx.c, gfx.h (frames, palettes, levels, HUD, texts)
//                                         previews in /tmp/ngt/
// What goes where (claude/neogeo-mochi-spec.md §2):
//   sprites   every actor frame (as the Mega Drive's list: tools/gfx.js), the level backdrops (one layer of 20 sprites,
//             the dango / blinking floors / conveyors baked into it as alternative tiles), banners, boxes, text lines,
//             the stage card, the title, the story scenes
//   fix layer the HUD (two rows, always on top), with its numbers in the 8×8 arcade font
'use strict';
const fs = require('fs'), path = require('path');
const { load, FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
const N = require('./ngimg.js');
const png = require('../../../megadrive/mochi/tools/png.js');
const A = load(), G = A.G, Ph = A.Ph, D = A.BB.D;
N.setPal(A.PAL);
const OUT = path.join(__dirname, '../data'), BUILD = path.join(__dirname, '../build'), PREV = '/tmp/ngt';
for (const d of [OUT, BUILD, PREV]) fs.mkdirSync(d, { recursive: true });
const { img, blit, fromCanvas, scale } = N;
/* the scenery that sways in the wind (bitbox/games/mochi/scenery.js, the browser's drawAmbient): baked here as SW_K
   pictures of the backdrop, one every SW_STEP frames over the 900-frame gust cycle. The wind's slow waves are nudged to
   periods that divide 900 (710 → 900, 270 → 300 frames, …) so the cycle loops without a seam. */
const SW_STEP = 4, SW_K = 225;
// (stage 4's clouds and smoke move less than a dot in 8 frames: they take a new picture every other key, the streamer
//  every key. That halves the tiles of the C ROM's biggest user, 13000 → 9000, こあ2 2026-12-13「あえて圧縮」)
if ((SW_STEP * SW_K) % A.consts.ZZ.loop) throw new Error('the bonus bowls\' loop must divide the sway cycle');
const SC = (() => {
  let code = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/mochi/scenery.js'), 'utf8');
  for (const [a, b] of [['f / 113', 'f * (Math.PI / 450)'], ['f / 43', 'f * (Math.PI / 150)'], ['f / 23', 'f * (Math.PI / 75)'],
    ['f / (88 + i * 9)', 'f * (Math.PI / (i & 1 ? 225 : 450))'], ['f / 37', 'f * (Math.PI / 112.5)'], ['f / 7', 'f * (Math.PI / 22.5)'],
    ['(f >> 3)', 'Math.floor(f / 9)'], ['T.TW * 1.35', 'T.TW * 1']]) {
    if (!code.includes(a)) throw new Error('scenery.js changed: ' + a); code = code.split(a).join(b); }
  require('vm').runInContext(code, A.sb, { filename: 'scenery.js' });
  return A.sb.MochiScenery;
})();
const SWAY = { bamboo: (g, f) => { SC.bamboo(g, f, 0); SC.bamboo(g, f, 1); SC.bamboo(g, f, 2); }, shrine: (g, f) => SC.sakura(g, f),
  workshop: (g, f) => { SC.mill(g, f); SC.lanterns(g, f); }, castle: (g, f) => { SC.castleSky(g, f - f % 8); SC.streamer(g, f); },
  moon: (g, f) => { SC.earth(g, f); SC.hoppers(g, f); }, night: (g, f) => SC.susuki(g, f) };
const spr = name => { const s = A.SPR[name]; const rows = Array.isArray(s) ? s : s.trim().split(/\s+/); return { w: rows[0].length, h: rows.length, px: rows.map(r => [...r].map(c => c === '.' ? null : c)) }; };
const canvasDraw = (w, h, fn) => { const cv = new FCanvas(w, h), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); } return fromCanvas(cv, 0, 0, w, h); };
function rotate(s, ang, size) {
  const o = img(size, size), c = Math.cos(ang), sn = Math.sin(ang), cx = s.w / 2, cy = s.h / 2, oc = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x + 0.5 - oc, dy = y + 0.5 - oc, u = c * dx + sn * dy + cx, v = -sn * dx + c * dy + cy;
    const ux = Math.floor(u), vy = Math.floor(v); if (ux >= 0 && vy >= 0 && ux < s.w && vy < s.h) o.px[y][x] = s.px[vy][ux];
  }
  return o;
}

/* ================= the fix layer's palettes (0..15) ================= */
// HUD art (life, fan, meter, dots, the fixed words): one palette; the numbers: one palette per colour (ink in slot 15,
// the HUD's black in slot 1)
const HUDL = ['0', '1', '7', 'm', 'p', 'x', '2', 's', '6', '4', '3', 'E', '8', '9'];
const FP = {};
FP.HUD = N.fixedPal('hud', 1, [null].concat(HUDL));
const TCOL = ['7', 'm', 'p', 'x', '8'];
TCOL.forEach((c, i) => { FP['T' + c] = N.fixedPal('t' + c, 2 + i, (() => { const s = new Array(16).fill(null); s[1] = '0'; s[15] = c; return s; })()); });

/* ================= actor frames (the same list and names as the Mega Drive's tools/gfx.js) ================= */
const STORY_ONLY = new Set(['king0', 'king1', 'contract', 'scroll', 'paw', 'fullmoon', 'py_sad', 'py_pound', 'py_pound1', 'king0_e', 'king1_e']);   // (py_sad: only the opening's stamp, recorded by tools/ngopen.js; py_pound*, king*_e: the arcade's THE END only)
const X2_ONLY = new Set(['py_cheer1']);   // the title's hands-up pose: only at double size (below)
for (const k in A.SPR) if (!STORY_ONLY.has(k) && !X2_ONLY.has(k)) N.addFrame(k, spr(k), 0, 0);
for (const [k, n] of [['py_cheer', 2], ['py_stand', 2], ['tg_idle0', 2], ['tg_idle1', 2], ['moon', 4]]) N.addFrame(k + '_x' + n, scale(spr(k), n), 0, 0);
N.addFrame('py_cheer1_x2', scale(spr('py_cheer1'), 2), 0, 0);   // the title: hands up with Kurobane's blink
for (const k of ['py_banzai0', 'py_banzai1', 'py_banzai2', 'py_banzai3']) N.addFrame(k + '_x2', scale(spr(k), 2), 0, 0);   // the stage clear's banzai on the scroll
const ROT = ['py_ouch', 'tanuki_ball', 'wisp0', 'tanuki_s0', 'crow0', 'kasa0', 'daruma0', 'daruma_side', 'daruma_back'];
for (const k of ROT) for (let r = 1; r < 8; r++) N.addFrame(k + '@' + r, rotate(spr(k), r * Math.PI / 8, 24), -4, -4);
const THEMES = A.consts.THEMES;
for (const th in THEMES) {
  const k = THEMES[th].cloud || ['D', '6', '5'];
  N.addFrame('cloud_' + th, canvasDraw(24, 12, () => { const c = { x: 0, y: 3, w: 24 }; D.rect(c.x + 2, c.y, c.w - 4, 6, k[0]); D.rect(c.x, c.y + 2, c.w, 3, k[0]); D.rect(c.x + 4, c.y - 2, 8, 3, k[0]); D.rect(c.x + 12, c.y - 3, 7, 4, k[0]); D.rect(c.x + 2, c.y + 5, c.w - 4, 2, k[1]); D.rect(c.x + 4, c.y + 7, c.w - 8, 1, k[2]); }), 0, -3);
}
for (const sq of [0, 2]) N.addFrame('spring' + (sq ? 1 : 0), canvasDraw(16, 6, () => { const y = 6; D.rect(1, y - 6 + sq, 14, 6 - sq, 'q'); D.rect(1, y - 6 + sq, 14, 1, 'D'); D.rect(1, y - 1, 14, 1, 'r'); D.rect(0, y - 6 + sq, 1, 6 - sq, '1'); D.rect(15, y - 6 + sq, 1, 6 - sq, '1'); D.rect(4, y - 4 + sq, 8, 2, 'm'); }), 0, -6);
{ const im = img(12, 12); for (let i = 0; i < 12; i++) { im.px[0][i] = im.px[11][i] = im.px[i][0] = im.px[i][11] = 'm'; } N.addFrame('hotbox', im, 2, 2); }
const BTOP = 4;
for (const [x0, x1, cc, kk] of A.BONUS.pads) for (let d = -4; d <= 8; d++) {
  N.addFrame('pad' + x0 + '_' + (d + 4), canvasDraw(100, 32, () => {
    const w = x1 - x0, cx = 50, h = Math.max(8, 14 - d), half = w / 2 + Math.max(0, d) * 0.6, y0 = BTOP + d;
    for (let r = 0; r < h; r++) {
      const yy = y0 + r, f = r / h, ww = Math.round(half * Math.pow(1 - Math.pow(1 - Math.min(1, (r + 0.5) / (h * 0.7)), 3), 1 / 3));
      D.rect(cx - ww, yy, ww * 2, 1, r === 0 ? '1' : f > 0.78 ? kk : cc); D.px(cx - ww - 1, yy, '1'); D.px(cx + ww, yy, '1');
    }
    D.rect(cx - half * 0.6, y0 + 3, half * 0.55, 1, '7'); D.rect(cx - half * 0.5, y0 + 4, half * 0.25, 1, '7');
    D.rect(cx - half, y0 + h, half * 2, 1, '1');
  }), -50, -BTOP);
}
{ const im = img(20, 37), k = spr('kine'); for (let y = 0; y < 27; y++) { im.px[y][7] = '1'; im.px[y][8] = 'G'; im.px[y][9] = 'G'; im.px[y][10] = 'c'; im.px[y][11] = '1'; } blit(im, k, 0, 26); N.addFrame('kinefull', im, 2, -26); }
const WIND = { x0: -20, y0: -34, w: 96, h: 40 };
for (let seed = 0; seed < 5; seed++) for (let t = 0; t < 30; t++) N.addFrame('wind' + seed + '_' + t, canvasDraw(WIND.w, WIND.h, () => G.drawWind({ x: -WIND.x0, y: -WIND.y0, dir: 1, t, seed })), WIND.x0, WIND.y0);
// the fan meter on Pyon's back: 14×4, its fill 0..12 px in three colours (the Mega Drive built it in VRAM each time)
for (const c of ['x', 'm', 'p']) for (let w = 0; w <= 12; w++) N.addFrame('meter_' + c + w, canvasDraw(16, 4, () => { D.rect(0, 0, 14, 4, '1'); D.rect(1, 1, 12, 2, '2'); if (w) D.rect(1, 1, w, 2, c); }), 0, 0);
// particles: the Mega Drive's 1×1, 2×1 and 1×2 dots, in every colour the effects use
const DOTC = ['3', '5', '8', 'E', '7', 'l', 'r', 'q', 'g', 'h', 's', 'D', 'E', 'g', 'D', 'm', 'p', 'x', 'C', 'y', 'c', 'n', 'D'];
const dotSet = [...new Set(DOTC)];
for (const c of dotSet) for (const [si, sh] of [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]]].entries()) { const im = img(2, 2); for (const [x, y] of sh) im.px[y][x] = c; N.addFrame('dot' + si + '_' + (/[a-z]/.test(c) ? c + '_' : c), im, 0, 0); }

/* ================= fonts: glyph tiles for text drawn at run time ================= */
const FONT = A.BB.FONT, FONT_CHARS = [' '].concat(Object.keys(FONT)).slice(0, 64);
const SYM = { '♥': 1, '★': 2, '©': 3, '↑': 4, '↓': 5, '→': 6, '←': 7 };
const fontIdx = new Array(128).fill(0);
FONT_CHARS.forEach((ch, i) => { const code = SYM[ch] || ch.charCodeAt(0); if (code < 128) fontIdx[code] = i; });
const glyphPx = (ch, sc, sh, ink, shc, w, h) => {   // an image of one glyph at scale sc with its shadow (+sc, +sc)
  const g = FONT[ch], im = img(w, h);
  if (!g) return im;
  const put = (ox, oy, c) => { for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) { const x = ox + q * sc + b, y = oy + r * sc + a; if (x < w && y < h) im.px[y][x] = c; } };
  if (sh) put(sc, sc, shc); put(0, 0, ink); return im;
};
// text frames hold raw indices: 15 the ink, 1 the shadow (palette chosen when drawn)
const idxIm = im => ({ w: im.w, h: im.h, px: im.px.map(r => r.map(v => v == null ? null : v)) });
const GLYPHS = { g1s: [], g1: [], g2s: [], g3s: [] };
for (const ch of FONT_CHARS) {
  GLYPHS.g1s.push(N.ctileIdx(tile16(glyphPx(ch, 1, 1, 15, 1, 16, 16))).t);
  GLYPHS.g1.push(N.ctileIdx(tile16(glyphPx(ch, 1, 0, 15, 1, 16, 16))).t);
  GLYPHS.g2s.push(N.ctileIdx(tile16(glyphPx(ch, 2, 1, 15, 1, 16, 16))).t);
}
for (let d = 0; d < 10; d++) { const im = glyphPx(String(d), 3, 1, 15, 1, 32, 32); for (const [x, y] of [[0, 0], [0, 16], [16, 0], [16, 16]]) GLYPHS.g3s.push(N.ctileIdx(tile16(sub(im, x, y))).t); }
function tile16(im) { const o = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) o.push(y < im.h && x < im.w && im.px[y][x] != null ? im.px[y][x] : 0); return o; }
function sub(im, x0, y0) { const o = img(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) o.px[y][x] = y0 + y < im.h && x0 + x < im.w ? im.px[y0 + y][x0 + x] : null; return o; }
// sprite text colours (the palettes the run-time text uses): ink letters
const STEXT = ['7', 'm', 'p', 'x', '8', '9', 'q', '4', '5', '2', 'C', 'E', 'n', '6', 'y', 'c', '3', '1', 'e', 'D'];
const STP = {}; for (const c of STEXT) STP[c] = N.textPal(c, '0');   // the browser's text shadow is '0'

/* ================= the lights' glow (こあ2 2026-12-12「グロー実装も」) =================
   BITBOX lays a soft additive halo over every lit colour (bitbox/js/glow.js, PR #6210); the NEOGEO has no blending, so
   each light of the scenery gets its halo baked into the backdrop's pictures, as the Mega Drive's (tools/gfx.js GLOW),
   but in the NEOGEO's colours: within R pixels of the light's shape every colour has the light's colour added, up to
   I × col, falling off as (1 - d/R)², in GLOW_Q steps ordered-dithered into one another (4×4 Bayer) so the gradient is
   smooth. The light's own pixels stay as drawn, and only the few colours that cover most of the halo take it. The halo's tiles stop being repeats (a few dozen a light in the C ROM)
   and its colours fill the tiles' palettes (at most 15 a 16×16 tile: ngimg reduce). */
const GLOW = {
  bamboo: [{ disc: [262, 40, 26], R: 34, I: 0.36, col: [235, 235, 205] }],
  shrine: [{ disc: [60, 36, 20], R: 30, I: 0.34, col: [235, 235, 205] }, ...[30, 286].map(x => ({ rect: [x + 3, 180, 6, 4], R: 14, I: 0.4, col: [255, 200, 90] }))],
  workshop: [[44, 28], [154, 38], [226, 32], [100, 128], [234, 126]].map(([x, y]) => ({ disc: [x, y, 7], R: 24, I: 0.42, col: [255, 165, 60] })),
  castle: [[44, 68], [56, 68], [68, 68], [38, 102], [50, 102], [62, 102], [74, 102], [54, 44]].map(([x, y]) => ({ rect: [x, y, 4, 6], R: 9, I: 0.4, col: [255, 120, 40] })),
  moon: [{ disc: [58, 44, 24], R: 22, I: 0.34, col: [80, 160, 255] }, { rect: [228, 60, 8, 10], R: 12, I: 0.4, col: [255, 190, 80] }, ...[194, 270].map(x => ({ disc: [x, 140, 4], R: 11, I: 0.36, col: [255, 80, 80] }))],
};
const GLOW_Q = 3, GLOW_BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const glowLetter = (() => {   // the letter of colour l with q / GLOW_Q of the light's added: one letter a colour (on a
  // grid of 16 levels a channel, so neighbouring halos share their colours and the tiles' palettes stay few)
  const cache = new Map(), byRGB = new Map(); let next = 0x100;
  return (l, q, G) => {
    const key = l + '|' + q + '|' + G.col.join() + '|' + G.I; if (cache.has(key)) return cache.get(key);
    const h = A.PAL[l], c = [1, 3, 5].map((i, j) => Math.min(255, Math.round((parseInt(h.slice(i, i + 2), 16) + G.col[j] * G.I * q / GLOW_Q) / 17) * 17));
    const hex = '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
    let n = byRGB.get(hex) || Object.keys(A.PAL).find(k => A.PAL[k] === hex);
    if (!n) { n = String.fromCharCode(next++); A.PAL[n] = hex; N.setPal(A.PAL); }
    byRGB.set(hex, n); cache.set(key, n); return n;
  };
})();
function bakeGlow(theme, ims) {
  for (const G of GLOW[theme] || []) {
    const inside = G.disc ? (x, y) => (x - G.disc[0]) ** 2 + (y - G.disc[1]) ** 2 <= G.disc[2] ** 2 + G.disc[2] : (x, y) => x >= G.rect[0] && y >= G.rect[1] && x < G.rect[0] + G.rect[2] && y < G.rect[1] + G.rect[3];
    const dist = G.disc ? (x, y) => Math.max(0, Math.hypot(x - G.disc[0], y - G.disc[1]) - G.disc[2]) : (x, y) => Math.hypot(Math.max(G.rect[0] - x, 0, x - (G.rect[0] + G.rect[2] - 1)), Math.max(G.rect[1] - y, 0, y - (G.rect[1] + G.rect[3] - 1)));
    const pts = [];
    for (let y = 16; y < 224; y++) for (let x = 0; x < 320; x++) {
      if (inside(x, y)) continue; const d = dist(x, y); if (d <= 0 || d >= G.R) continue;
      const q = Math.min(GLOW_Q, Math.floor(GLOW_Q * (1 - d / G.R) ** 2 + (GLOW_BAYER[y & 3][x & 3] + 0.5) / 16)); if (q > 0) pts.push([x, y, q]);
    }
    // only the colours that cover most of the halo (the sky behind the moon, the workshop's wall): the bamboo and the
    // platforms in front of a light stay as they are, and the halo adds few colours (the tiles' palettes are few: 239)
    const cnt = {}; for (const [x, y] of pts) { const l = ims[0].px[y][x]; if (l != null && l.charCodeAt(0) < 0x100) cnt[l] = (cnt[l] || 0) + 1; }
    const lift = new Set(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, G.top || 3));
    // colours close to each other (the night sky's two-colour dither) take one series: the halo washes the dither out,
    // and its colours are Q, not 2Q
    const rgb = N.RGB(), base = {};
    for (const l of lift) { const near = [...lift].filter(k => N.dist(k, l) < 6000); base[l] = near.sort().join(''); }
    const avg = key => { const ks = [...key], w = ks.map(k => cnt[k]), W = w.reduce((a, b) => a + b, 0); return '#' + [0, 1, 2].map(j => Math.round(ks.reduce((a, k, i) => a + rgb[k][j] * w[i], 0) / W).toString(16).padStart(2, '0')).join(''); };
    const from = {}; for (const l of lift) { const key = base[l]; if (key.length === 1) from[l] = l; else { const hx = avg(key); let n = Object.keys(A.PAL).find(k => A.PAL[k] === hx); if (!n) { n = 'avg' + key; A.PAL[n] = hx; N.setPal(A.PAL); } from[l] = n; } }
    for (const im of ims) for (const [x, y, q] of pts) { const l = im.px[y][x]; if (lift.has(l)) im.px[y][x] = glowLetter(from[l], q, G); }
  }
}
/* ================= levels: the backdrop as one sprite layer (20 columns × 14 tiles) ================= */
const LV = A.STAGES.map((d, i) => ({ def: d, n: i + 1, id: 'S' + (i + 1) }))
  .concat([{ def: A.BONUS, n: 6, id: 'B' }])
  .concat(A.TUT.map((d, i) => ({ def: d, n: 20 + i, id: 'T' + (i + 1) })));
const T = Ph.T, dangoIm = spr('dango_p');
const levelOut = [];
for (const lv of LV) {
  const def = lv.def, L = Ph.makeLevel(def); G.L = L;
  // the tutorial's rooms keep the still backdrop (the C ROM's room); the stages and the bonus sway
  const swayFn = lv.n < 20 ? SWAY[def.theme] : null;
  const bg0 = new FCanvas(320, 224), fg = new FCanvas(320, 224);
  A.consts.drawBackdrop(bg0.ctx, L, def.theme, lv.n, fg.ctx, !!swayFn);
  const extras = (bg, f) => {
  { const prev = D.use(bg.ctx); for (let r = 0; r < Ph.H; r++) for (let c = 0; c < Ph.W; c++) if (L.g[r * Ph.W + c] === T.STICKY) A.consts.drawSticky(bg.ctx, c * 8, r * 8, c, r, 60, L.g); D.use(prev); }
  if (lv.id === 'B') {
    const prev = D.use(bg.ctx), pads = A.BONUS.pads.map(([x0, x1]) => ({ x0, x1 }));
    for (let i = 0; i + 1 < pads.length; i++) {
      // the browser's bowl of zenzai, moving with the sway's keys (its 180-frame loop divides the 900-frame cycle)
      A.consts.drawZenzai(pads[i].x1 - 2, pads[i + 1].x0 + 2, i, f);
    }
    for (const p of pads) {
      const w = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2;
      D.rect(p.x0 + 6, 214, w - 12, 10, '1'); D.rect(p.x0 + 7, 214, w - 14, 10, 'F'); D.rect(p.x0 + 7, 214, w - 14, 1, 'e');
      for (let k = -1; k <= 1; k += 2) { D.rect(cx + k * 16 - 5, 216, 10, 8, '1'); D.rect(cx + k * 16 - 4, 217, 8, 7, 'f'); D.rect(cx + k * 16 - 3, 216, 6, 1, '1'); }
      D.rect(p.x0 - 1, 209, w + 2, 6, '1'); D.rect(p.x0, 210, w, 4, 'E'); D.rect(p.x0, 210, w, 1, 'D');
      for (let x = p.x0 + 1; x < p.x1 - 1; x += 4) D.rect(x, 212, 2, 1, (x >> 2) & 1 ? 'q' : '7');
    }
    D.use(prev);
  }
  };
  const compose = f => {   // the sky, the scenery at frame f, the tiles over it
    const bg = bg0.clone();
    if (swayFn) { const prev = D.use(bg.ctx); swayFn(bg.ctx, f); D.use(prev); for (let i = 0; i < bg.buf.length; i++) if (fg.buf[i] != null) bg.buf[i] = fg.buf[i]; }
    extras(bg, f);
    const b = fromCanvas(bg, 0, 0, 320, 224);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 320; x++) b.px[y][x] = '0';   // under the HUD
    return b;
  };
  const bases = swayFn ? Array.from({ length: SW_K }, (_, k) => compose(k * SW_STEP)) : [compose(0)];
  if (!process.env.NOGLOW) bakeGlow(def.theme, bases);
  if (process.env.GLOWPREV) { const rgb = Buffer.alloc(320 * 224 * 3), R = N.RGB(); for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) { const c = R[bases[0].px[y][x]] || [0, 0, 0]; rgb.set(c, (y * 320 + x) * 3); } png.write(`${PREV}/lv_${lv.id}.png`, 320, 224, rgb); }
  // the moving cells (the Mega Drive's plane A): tile pictures, 8×8
  const th = THEMES[def.theme];
  const draw8 = fn => canvasDraw(8, 12, g => fn(g)).px.slice(0, 8);
  const DYN = {};
  DYN.blink = [0, 1].map(par => draw8(g => A.consts.drawTile(g, 0, 0, th.plat, th, par, -1)));
  DYN.blinks = [0, 1].map(par => draw8(g => { A.consts.drawTile(g, 0, 0, th.plat, th, par, -1); D.px(3, 2, '7'); }));
  DYN.blinkoff = draw8(() => D.frame(0, 0, 8, 3, '3'));
  const conv = (v, f) => draw8(() => {
    const x = 0, y = 0; D.rect(x, y, 8, 8, '9'); D.rect(x, y, 8, 1, '8'); D.rect(x, y + 7, 8, 1, '1');
    const ph = (f * (v === T.CONVR ? 1 : -1)) & 7;
    for (let i = 0; i < 8; i += 4) { const xx = x + ((i + ph) & 7); D.rect(xx, y + 2, 2, 1, 'm'); D.rect(xx + (v === T.CONVR ? 1 : -1), y + 3, 2, 1, 'm'); D.rect(xx, y + 4, 2, 1, 'm'); }
    D.rect(x + 3, y + 6, 2, 1, '8'); });
  DYN.convL = [0, 1, 2, 3, 4, 5, 6, 7].map(f => conv(T.CONVL, f)); DYN.convR = [0, 1, 2, 3, 4, 5, 6, 7].map(f => conv(T.CONVR, f));
  DYN.spike = draw8(() => { for (let i = 0; i < 8; i += 4) { D.rect(i + 1, 4, 2, 4, '8'); D.rect(i + 1, 2, 2, 2, '6'); D.px(i + 1, 1, '7'); } });
  const cellPut = (im, cx, cy, t8) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = t8[y][x]; if (l != null) im.px[cy * 8 + y][cx * 8 + x] = l; } };
  const g = (c, r) => c < 0 || r < 0 || c >= 40 || r >= 28 ? -1 : L.g[r * 40 + c];
  // spikes never change: into the base
  for (const base of bases) for (let r = 0; r < 28; r++) for (let c = 0; c < 40; c++) if (g(c, r) === T.SPIKE) cellPut(base, c, r, DYN.spike);
  // each tile's own pictures of the swaying scenery: swRep[t] the first key of each different picture (key 0's first),
  // swIdx[t][k] which of them key k shows
  const swRep = [], swIdx = [];
  for (let t = 0; t < 280; t++) {
    const tx = t % 20, ty = (t / 20) | 0, seen = new Map(), rep = [], idx = [];
    bases.forEach((b, k) => { let sig = ''; for (let y = 0; y < 16; y++) sig += b.px[ty * 16 + y].slice(tx * 16, tx * 16 + 16).map(v => v == null ? '.' : v).join('');
      if (!seen.has(sig)) { seen.set(sig, rep.length); rep.push(k); } idx.push(seen.get(sig)); });
    swRep.push(rep); swIdx.push(idx);
  }
  // the variables: 0 blink (7 states: off, hidden, on with the sparkle at phase 0..4), 1 conveyors (8 phases), 2.. dango (shown, bobbed, gone)
  const isDyn = (c, r) => { const v = g(c, r); return v === T.BLINK || v === T.CONVL || v === T.CONVR || v === T.SPIKE; };
  const vars = [{ n: 7, cells: [] }, { n: 8, cells: [] }];
  for (let r = 0; r < 28; r++) for (let c = 0; c < 40; c++) { const v = g(c, r); if (v === T.BLINK) vars[0].cells.push([c, r]); if (v === T.CONVL || v === T.CONVR) vars[1].cells.push([c, r]); }
  const isBonus = lv.id === 'B';
  const dvars = [];
  if (!isBonus) L.dango.forEach((d, i) => { const c = (d.x - 4) >> 3, r = (d.y - 16) >> 3; const v = { n: 3, cells: [[c, r], [c, r + 1]], dango: { c, r, bel: !isDyn(c, r + 2) } }; if (v.dango.bel) v.cells.push([c, r + 2]); vars.push(v); dvars.push(i); });
  // which variables each 16×16 tile depends on
  const tv = Array.from({ length: 280 }, () => []);
  vars.forEach((v, vi) => { for (const [c, r] of v.cells) { if (c < 0 || r < 0 || c >= 40 || r >= 28) continue; const t = (r >> 1) * 20 + (c >> 1); if (!tv[t].includes(vi)) tv[t].push(vi); } });
  // a tile's picture for a set of states
  const render = (t, st) => {
    const tx = t % 20, ty = (t / 20) | 0, im = img(16, 16), base = bases[swRep[t][st.sw]];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) im.px[y][x] = base.px[ty * 16 + y][tx * 16 + x];
    const put = (c, r, t8, ox, oy) => { if ((c >> 1) !== tx || (r >> 1) !== ty) return; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = t8[y][x]; if (l != null) im.px[(r & 1) * 8 + y][(c & 1) * 8 + x] = l; } };
    tv[t].forEach(vi => {
      const s = st[vi], v = vars[vi];
      if (vi === 0) for (const [c, r] of v.cells) { if (s === 1) continue; put(c, r, s === 0 ? DYN.blinkoff : (((c + s - 2) % 5) === 0 ? DYN.blinks : DYN.blink)[c & 1]); }
      else if (vi === 1) for (const [c, r] of v.cells) put(c, r, g(c, r) === T.CONVL ? DYN.convL[(8 - s) & 7] : DYN.convR[s]);
    });
    tv[t].forEach(vi => {   // the dango over the moving tiles
      const v = vars[vi]; if (!v.dango || st[vi] === 2) return;
      const { c, r, bel } = v.dango, b = st[vi];
      for (let y = 0; y < 16 + b; y++) { if (y >= 16 && !bel) continue; const yy = y - b; if (yy < 0 || yy >= 16) continue;
        for (let x = 0; x < 8; x++) { const l = dangoIm.px[yy][x]; if (l == null) continue; const py = r * 8 + y, px = c * 8 + x; if ((px >> 4) !== tx || (py >> 4) !== ty) continue; im.px[py - ty * 16][px - tx * 16] = l; } }
    });
    return im;
  };
  const ents = [], tb = new Array(280);
  for (let t = 0; t < 280; t++) {
    const vl = tv[t]; tb[t] = ents.length;
    const counts = vl.map(vi => vars[vi].n), total = counts.reduce((a, b) => a * b, 1), nsw = swRep[t].length;
    for (let k = 0; k < total * nsw; k++) {
      const st = {}; let q = k; vl.forEach((vi, j) => { st[vi] = q % counts[j]; q = Math.floor(q / counts[j]); }); st.sw = q;   // the sway slowest
      const im = render(t, st), px = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px.push(im.px[y][x]);
      ents.push(N.ctile(px));
    }
  }
  // strides: in a tile's own variable order, the first changes fastest
  const tvars = [], toff = [];
  for (let t = 0; t < 280; t++) { toff.push(tvars.length / 2); let s = 1; for (const vi of tv[t]) { tvars.push(vi, s); s *= vars[vi].n; } }
  const vtiles = vars.map((v, vi) => { const o = []; for (let t = 0; t < 280; t++) if (tv[t].includes(vi)) o.push(t); return o; });
  // the sway: each tile's stride for its picture index, and for each key the tiles that change from the key before
  //   a tile with no other variables: its new (tile, attr) straight, with its VRAM address (the V-blank copies them: swd);
  //   a tile with dango / blinking floors / conveyors: (tile, picture) for the run time to combine (swc)
  const sws = [], swc = [], swo = [], swd = [], swdo = [];
  for (let t = 0; t < 280; t++) sws.push(swRep[t].length > 1 ? tv[t].reduce((a, vi) => a * vars[vi].n, 1) : 0);
  if (swayFn) for (let k = 0; k < SW_K; k++) {
    swo.push(swc.length / 2); swdo.push(swd.length); const k0 = (k + SW_K - 1) % SW_K;
    for (let t = 0; t < 280; t++) if (swIdx[t][k] !== swIdx[t][k0]) {
      if (tv[t].length) swc.push(t, swIdx[t][k]);
      else swd.push([((1 + t % 20) << 6) + ((t / 20) | 0) * 2, tb[t] + swIdx[t][k]]);   // (SPR_BG0 1: SCB1 of its column, its row)
    }
  }
  if (swayFn) { swo.push(swc.length / 2); swdo.push(swd.length); }
  levelOut.push({ lv, ents, tb, tvars, toff, tv, vtiles, nvar: vars.length, dvars, sws, swc, swo, swd, swdo, swk: swayFn ? SW_K : 0 });
  console.log(`${lv.id.padEnd(3)} ${def.name.padEnd(15)} tiles ${ents.length} pals ${N.pals.filter(Boolean).length} vars ${vars.length}` + (swayFn ? ` sway: changes ${swc.length / 2} + ${swd.length} direct (max ${Math.max(...swdo.slice(1).map((v, k) => v - swdo[k]))} + ${Math.max(...swo.slice(1).map((v, k) => v - swo[k]))}/key)` : ''));
}

/* ================= the HUD on the fix layer ================= */
// fixed words and pictures, composited: an element has states (each a picture of the 320×16 HUD); each cell the
// elements touch gets a map word for every combination of their states. Numbers go straight in from the font.
const HUD_FONT = [0, 1].map(o => FONT_CHARS.map(ch => { const im = img(8, 8); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) im.px[y][x] = 1; const g = FONT[ch]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#' && q + o < 8) im.px[r][q + o] = 15; return N.stile(im.px.flat()); }));
// the test mode's fix tiles (src/svc.c, こあ2 2026-12-15): solid in each of the colours 1..15 (the colour test's bars,
// the monitor test's fields, the DIP lamps), the cross hatch's lines (each set of edges: bit 1 top, 2 left, 4 right,
// 8 bottom), the hatch's dot, an empty lamp (a box)
const TEST_FIX = [];
for (let k = 1; k < 16; k++) TEST_FIX.push(N.stile(new Array(64).fill(k)));
for (let e = 0; e < 16; e++) { const px = new Array(64).fill(0); for (let i = 0; i < 8; i++) { if (e & 1) px[i] = 15; if (e & 2) px[i * 8] = 15; if (e & 4) px[i * 8 + 7] = 15; if (e & 8) px[56 + i] = 15; } TEST_FIX.push(N.stile(px)); }
{ const px = new Array(64).fill(0); px[0] = px[1] = px[8] = px[9] = 15; TEST_FIX.push(N.stile(px)); }
{ const px = new Array(64).fill(0); for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) if (y === 1 || y === 6 || x === 1 || x === 6) px[y * 8 + x] = 15; TEST_FIX.push(N.stile(px)); }
{ const px = new Array(64).fill(0); for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) px[y * 8 + x] = 15; TEST_FIX.push(N.stile(px)); }
const hudText = (s, x, y, c, a) => { s = String(s).toUpperCase(); const w = s.length * 8 - 1, x0 = Math.round(a === 'c' ? x - w / 2 : a === 'r' ? x - w : x); D._t(s, x0, y, c, 1); };
const LAYOUTS = {};
function layout(name, elems) { LAYOUTS[name] = elems; }
const stageLabels = []; for (let r = 1; r <= 20; r++) for (let s = 1; s <= 5; s++) stageLabels.push('STAGE ' + (r > 1 ? r + '-' : '') + s);
const NDEF = A.STAGES.length + 1 + A.TUT.length;
const defName = i => (i < 5 ? A.STAGES[i] : i === 5 ? A.BONUS : A.TUT[i - 6]).name;
const lifeIm = spr('life');
layout('play', [
  { name: 'oneup', n: 1, draw: () => hudText('1UP', 8, 0, 'p') },
  { name: 'lives', n: 7, draw: k => { for (let i = 0; i < k; i++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = lifeIm.px[y][x]; if (l) D.px(36 + i * 9 + x, y, l); } } },
  { name: 'bonusw', n: 2, draw: k => hudText(k ? 'TIME' : 'BONUS', 312, 0, 'p', 'r') },   // TIME after a TIME OVER
  { name: 'mid0', n: 1 + stageLabels.length, draw: k => k === 0 ? hudText('HI-SCORE', 160, 0, 'x', 'c') : hudText(stageLabels[k - 1], 160, 0, 'm', 'c') },
  { name: 'mid1', n: 1 + NDEF, draw: k => { if (k) hudText(defName(k - 1), 160, 8, '7', 'c'); } },
  { name: 'fanico', n: 2, draw: k => { if (k) { const s = spr('fan_ico'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (s.px[y][x]) D.px(64 + x, 8 + y, s.px[y][x]); } } },
  { name: 'meter', n: 1 + 29 * 3, draw: k => { if (!k) return; k--; const w = k % 29, c = ['p', 'm', 'x'][(k / 29) | 0]; D.rect(74, 10, 28, 4, '1'); if (w) D.rect(74, 10, w, 4, c); } },
]);
layout('bonus', [
  { name: 'oneup', n: 1, draw: () => hudText('1UP', 8, 0, 'p') },
  { name: 'title', n: 1, draw: () => hudText('BONUS STAGE', 160, 0, 'm', 'c') },
  { name: 'time', n: 1, draw: () => hudText('TIME', 312, 0, 'p', 'r') },
  { name: 'lives', n: 7, draw: k => { for (let i = 0; i < k; i++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = lifeIm.px[y][x]; if (l) D.px(36 + i * 9 + x, y, l); } } },
  { name: 'blv', n: 4, draw: k => { for (let i = 0; i < 4; i++) { D.rect(64 + i * 7, 12 - i * 2, 5, 3 + i * 2, '1'); if (i <= k) D.rect(65 + i * 7, 13 - i * 2, 3, 1 + i * 2, i === 3 ? 'm' : 'x'); } } },
  { name: 'count', n: 39, draw: k => hudText(k + '/' + 38, 160, 8, '7', 'c') },
]);
layout('tut', [
  { name: 'tutw', n: 4, draw: k => hudText(['TUTORIAL', 'HOW TO PLAY', 'PUSH START', 'INSERT COIN'][k], 8, 4, k > 1 ? 'x' : 'm') },   // the attract's demonstration (src/howto.c ht_word)
  { name: 'lesson', n: 10, draw: k => hudText((k + 1) + ' / ' + 10, 312, 4, '7', 'r') },
  ...Array.from({ length: 10 }, (_, i) => ({ name: 'dot' + i, n: 3, draw: k => D.rect(112 + i * 10, 6, 7, 4, ['2', '7', 'm'][k]) })),
  { name: 'fanico', n: 2, draw: k => { if (k) { const s = spr('fan_ico'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (s.px[y][x]) D.px(228 + x, 4 + y, s.px[y][x]); } } },
  { name: 'meter', n: 1 + 25 * 3, draw: k => { if (!k) return; k--; const w = k % 25, c = ['p', 'm', 'x'][(k / 25) | 0]; D.rect(238, 6, 24, 4, '1'); if (w) D.rect(238, 6, w, 4, c); } },
]);
const hudData = {};
for (const ln in LAYOUTS) {
  const els = LAYOUTS[ln];
  const pic = (e, k) => canvasDraw(320, 16, () => e.draw(k));
  const pics = els.map(e => Array.from({ length: e.n }, (_, k) => pic(e, k)));
  const cellEls = new Map();   // cell (r*40+c) -> [elements]
  els.forEach((e, ei) => { for (let k = 0; k < e.n; k++) { const im = pics[ei][k]; for (let y = 0; y < 16; y++) for (let x = 0; x < 320; x++) if (im.px[y][x] != null) { const ci = (y >> 3) * 40 + (x >> 3); if (!cellEls.has(ci)) cellEls.set(ci, []); const l = cellEls.get(ci); if (!l.includes(ei)) l.push(ei); } } });
  const cells = [...cellEls.keys()].sort((a, b) => a - b), words = [], cinfo = [];
  for (const ci of cells) {
    const el = cellEls.get(ci).sort((a, b) => a - b), cnt = el.map(ei => els[ei].n), tot = cnt.reduce((a, b) => a * b, 1), cx = ci % 40, cy = (ci / 40) | 0;
    const w0 = words.length;
    for (let k = 0; k < tot; k++) {
      let q = k; const st = el.map((ei, j) => { const s = q % cnt[j]; q = Math.floor(q / cnt[j]); return s; });
      const px = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let l = '0'; el.forEach((ei, j) => { const v = pics[ei][st[j]].px[cy * 8 + y][cx * 8 + x]; if (v != null) l = v; }); px.push(l); }
      words.push(N.scell(px, FP.HUD));
    }
    let s = 1; const strides = el.map((ei, j) => { const r = [ei, s]; s *= cnt[j]; return r; });
    cinfo.push({ ci, w0, strides });
  }
  hudData[ln] = { els, cells: cinfo, words };
  console.log('HUD', ln, 'cells', cells.length, 'map words', words.length);
}

module.exports = { A, N, G, D, spr, canvasDraw, img, blit, fromCanvas, scale, FONT, FONT_CHARS, fontIdx, GLYPHS, STP, levelOut, hudData, HUD_FONT, TEST_FIX, FP, TCOL, WIND, glyphPx, tile16, sub, idxIm, LV, THEMES };
if (require.main === module) require('./ngart2.js');
