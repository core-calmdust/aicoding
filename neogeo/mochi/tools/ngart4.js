// PETTANTAN! (NEOGEO): the screens between stages — STAGE CLEAR, CONTINUE?, GAME OVER, THE END — after the arcade
// version's design (bitbox/games/mochi/game.js drawClear / drawContinue / drawOver / drawTheEnd, PR #6152; the Mega
// Drive version has them as cell animations, #6188). Called by tools/ngart3.js.
// The NEOGEO draws everything with sprites straight from the C ROM, so each screen is the browser's own drawing cut into
// layers that move on their own (src/between.c puts them together):
//   - the dim and the paper (or the plaque) as one full-screen frame for each moment they change (20 sprites a line
//     whatever they hold: a separate dim would cost 20 more, and a line has 96);
//   - the letters, the seals, the skewer, the incense, the tablets, the clouds... as frames of their own, at the places
//     and times the browser draws them (tables of the easings: BT_*);
//   - the numbers and the lines that change with the game as sprite text.
// Coordinates: the browser's screen (240 lines); the NEOGEO shows its lines 16..239 (CY), as for the stage card.
'use strict';
module.exports = function (X) {
  const { N, D, A, K, img, spr, scale, draw, frame, def, game, pics, picOf, C } = X;
  const CY = -16;
  const arr = (type, name, a) => { C.c += `const ${type} ${name}[${a.length}] = {${a.join(',')}};\n`; C.h += `extern const ${type} ${name}[${a.length}];\n`; };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const fromCv = (cv, w, h) => { const im = img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.px[y][x] = cv.get(x, y); return im; };
  // a frame drawn on a small canvas and put by its origin (ox, oy: where the draw position is in the canvas)
  const { FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
  const small = (name, w, h, ox, oy, fn) => { const cv = new FCanvas(w, h), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); } return N.addFrame(name, fromCv(cv, w, h), -ox, -oy); };
  const full = (name, fn) => frame(name, draw(CY, fn));
  const glyph = (name, ch, sty) => { const cv = K.glyph(ch, sty), pad = K.pad(sty); return N.addFrame(name, fromCv(cv, cv.width, cv.height), -pad, -pad); };
  const gm = () => game('en');
  // run-time text colours (palette slot 15 the ink, slot 1 the shadow)
  for (const [k, ink, sh] of [['F', 'F', '0'], ['f', 'f', '0'], ['MF', 'm', 'f'], ['71', '7', '1']]) def('BT_TP_' + k, N.textPal(ink, sh));
  // a sine table for the run-time sways (Q14, 1024 steps a turn)
  arr('s16', 'BT_SIN', range(0, 1023).map(i => Math.round(Math.sin(i * Math.PI * 2 / 1024) * 16384)));

  /* ---------------- STAGE CLEAR (drawClear) ---------------- */
  const CL = { y0: 50, y1: 178 };
  const clHw = t => Math.round(140 * K.out(K.k(t, 24, 44))), clDim = t => Math.round(9 * K.k(t, 10, 30));
  // the dim and the paper, t 25..44 (before: the dim alone, the stage card's cd_dim frames; after: as at 44)
  const clPD = [];
  for (let st = 0; st < 5; st++) for (let t = 25; t <= 44; t++) {
    const hw = clHw(t);
    clPD.push(full(`bt_clpd${st}_${t}`, () => { K.dim(320, 240, '1', clDim(t), 16, 240); const g = gm(); g.scrollPaper(160 - hw, 160 + hw, CL.y0, CL.y1, st + 3); D.g.restore(); }));
  }
  arr('u16', 'BT_CL_PD', clPD);   // [stage * 20 + t - 25]
  arr('u8', 'BT_CL_HW', range(0, 44).map(clHw)); arr('u8', 'BT_CL_DIM', range(0, 30).map(clDim));
  small('bt_cl_roller', 16, 140, 1, 4, () => { const rx = 1, y0 = 4, y1 = 4 + CL.y1 - CL.y0;
    D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
    D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
    D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n'); });
  def('BT_CL_ROLLER_Y', CL.y0 - 4 + CY);   // (the frame's top: the cap above the paper)
  // CLEAR!: each letter bouncing in on its own (the stage card's drop table CD_DROP: the same 18 px over 14 frames)
  const CLS = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2 };
  [...'CLEAR!'].forEach((ch, i) => glyph('bt_cl_g' + i, ch, CLS));
  def('BT_CL_X0', Math.round(160 - K.w('CLEAR!', CLS) / 2)); def('BT_CL_LY', CL.y0 + 30 + CY);
  // the skewer of dango, t 56..80 (before: the bare stick)
  range(0, 24).forEach(j => full('bt_cl_sk' + j, () => gm().skewer(20 + 48, CL.y0 + 78, j / 24, 2)));
  // the ledger's fixed words (its numbers: run time)
  for (let st = 0; st < 5; st++) full('bt_cl_led' + st, () => { const ly = CL.y0 + 70, lx = 138;
    D.text(A.STAGES[st].name, lx, ly, 'F', { sh: false }); for (let x = lx; x < 246; x += 3) D.px(x, ly + 19, 'E'); D.text('BONUS', lx, ly + 11, 'f', { sh: false }); });
  def('BT_CL_LEDY', CL.y0 + 70 + CY);
  // the PAID seal slammed down over 6 frames (at the fully opened scroll: x1 = 300)
  range(0, 6).forEach(j => full('bt_cl_seal' + j, () => gm().sealRound(300 - 30, CL.y0 + 92, 16, ['PAID'], j / 6)));
  def('BT_CL_TEXTY', CL.y0 + 19 + CY); def('BT_CL_PYY', CL.y0 + 58 + CY); def('BT_CL_KINGY', CL.y0 + 20 + CY);
  def('BT_CL_CULL_Y0', CL.y0 + 4 + CY); def('BT_CL_CULL_Y1', CL.y1 - 4 + CY);

  /* ---------------- CONTINUE? (drawContinue) ---------------- */
  const coYo = t => Math.round((1 - K.out(K.k(t, 0, 18))) * 30);
  // the dim, the strings, the plaque with CONTINUE?, the censer and its ash, the rope: t 0..18 (then as at 18)
  const coBg = range(0, 18).map(t => full('bt_co_bg' + t, () => {
    const yo = coYo(t), OY = 16, px = 76, py = 34 - yo, pw = 168, ph = 74;
    K.dim(320, 240, '1', Math.min(12, t / 1.5), OY, 240);
    for (const rx of [px + 30, px + pw - 31]) D.rect(rx, OY, 1, py - OY, 'F');
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
    for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
    D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
    for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
    K.big('CONTINUE?', 160, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
    const cx = 252, cy = 178 - yo;
    D.rect(cx - 13, cy - 2, 27, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 8, 'm'); D.rect(cx - 10, cy + 9, 21, 3, 'n'); D.rect(cx - 12, cy + 1, 25, 1, 'l'); D.rect(cx - 9, cy + 12, 3, 3, 'o'); D.rect(cx + 7, cy + 12, 3, 3, 'o');
    for (let x = cx - 8; x < cx + 9; x += 4) D.px(x, cy + 5, 'o');
    D.rect(cx - 9, cy - 3, 19, 1, 'E');
    for (let i = 0; i < 4; i++) D.px(cx - 6 + i * 4, cy - 4, 'E');
    const ry = 126 - yo; for (let x = 70; x < 212; x += 2) D.px(x, ry + Math.round(Math.sin((x - 70) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n');
  }));
  arr('u16', 'BT_CO_BG', coBg); arr('u8', 'BT_CO_YO', range(0, 18).map(coYo));
  // the seconds: 0..9 on the plaque (drawn at the plaque's place for yo 0, pop 0; the C code moves it)
  range(0, 9).forEach(n => { const late = n <= 3;
    full('bt_co_d' + n, () => K.big(String(n), 160, 34 + 30, { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' })); });
  arr('u8', 'BT_CO_POP', range(0, 5).map(f => Math.round((1 - f / 6) * 4)));   // (t % 60 < 6: the pop, as f < 0.1)
  // the incense stick (len 1..52, its foot at cy - 3), its glowing tip, the smoke's three puffs
  def('BT_CO_CX', 252); def('BT_CO_CY', 178 + CY);
  range(1, 52).forEach(len => small('bt_co_stk' + len, 2, 52, 0, 52, () => { D.rect(0, 52 - len, 1, len, 'i'); D.rect(1, 52 - len, 1, len, 'j'); }));
  for (const b of [0, 1]) small('bt_co_tip' + b, 2, 3, 0, 1, () => { D.rect(0, 1, 2, 2, b ? 'p' : 'o'); D.px(0, 0, 'l'); });
  small('bt_co_sm0', 2, 1, 0, 0, () => D.rect(0, 0, 2, 1, '6')); small('bt_co_sm1', 1, 1, 0, 0, () => D.px(0, 0, '8')); small('bt_co_sm2', 1, 1, 0, 0, () => D.px(0, 0, '9'));
  N.addFrame('bt_co_pyblink', scale(spr('py_blink'), 2), 0, 0);
  def('BT_CO_PYX', 206); def('BT_CO_PYY', 150 + CY);
  // the votive tablets: off, and on at 33 steps of their sway (sin(t / 7) × 1.5 × 0.05 rad)
  const tabPic = (i, on, q) => draw(CY, () => {
    const [w, x] = [['YES', 108], ['NO', 172]][i], ry = 126, sw = on ? q / 16 * 1.5 : 0, g = D.g;
    g.save(); g.translate(x, ry + 4); g.rotate(sw * 0.05);
    D.rect(-1, 0, 1, 4, 'F');
    const w2 = 40, h2 = 26, x2 = -w2 / 2, y2 = 4;
    D.rect(x2 + 2, y2 + 2, w2, h2, '0');
    D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
    D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
    D.text(w, 0, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
    if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
    g.restore();
  });
  const tabF = [];
  for (let i = 0; i < 2; i++) {
    const seen = new Map(), key = im => im.px.map(r => r.map(l => l || '.').join('')).join('');
    const off = tabPic(i, 0, 0); tabF.push(frame(`bt_co_tab${i}_off`, off));
    for (let q = -16; q <= 16; q++) { const im = tabPic(i, 1, q), k = key(im); if (!seen.has(k)) seen.set(k, frame(`bt_co_tab${i}_${q + 16}`, im)); tabF.push(seen.get(k)); }
  }
  arr('u16', 'BT_CO_TAB', tabF);   // [i * 34 + 0 off, 1 + q + 16 on]
  def('BT_CO_ARROWY', 126 + 8 + 10 + CY);

  /* ---------------- GAME OVER (drawOver) ---------------- */
  // The clouds: the three banks' bands go into one full-screen frame with the dim for each t (0..90: the banks roll in
  // from both sides; then as at 90), and the puffs (a disc in c with a smaller one in c2 up-left) are frames of their
  // own, swaying on their own. A band is in front of its own puffs: puffs 1..5 always lie within their band's width, so
  // their frames leave out the band's lines; puff 0 sticks out at the band's left end, so it has a frame for each place
  // it can sway to (w: its centre's x less the band's).
  // The middle bank sits 18 px lower than the arcade's (84 → 102, as on the Mega Drive): at 84 its puffs share lines with
  // the top bank's band and the seal, and those lines would need more sprites than a line can show.
  const GOB = [[-1, 58, '3', '4'], [1, 84 + 18, '2', '3'], [-1, 186, '2', '3']];
  const goX = (sd, t) => { const k = K.out(K.k(t, 0, 90)); return sd < 0 ? -200 + k * 200 : 320 - k * 210; };
  arr('u16', 'BT_GO_BG', range(0, 90).map(t => full('bt_go_bg' + t, () => {
    K.dim(320, 240, '1', Math.min(13, t / 3), 16, 240);
    for (const [sd, y, c] of GOB) D.rect(goX(sd, t), y, 210, 14, c);
  })));
  const puffR = range(0, 5).map(i => 14 + (i * 7) % 9), W0 = 3;
  for (const c of [['3', '4'], ['2', '3']]) {
    const puff = (r, keep) => (name) => small(name, 2 * r + 2, 2 * r + 2, r + 1, r + 1, g => { K.disc(r + 1, r + 1, r, c[0]); K.disc(r - 2, r - 2, r - 4, c[1]);
      for (let y = r + 1; y < r + 15 && y < 2 * r + 2; y++) for (let x = 0; x < 2 * r + 2; x++) if (!keep(x)) g.canvas.set(x, y, null); });
    puffR.forEach((r, i) => { if (i) puff(r, () => false)(`bt_go_puff${c[0]}_${i}`); });
    for (let w = -W0; w <= W0; w++) { const r = puffR[0]; puff(r, x => x - (r + 1) + w < 0)(`bt_go_puff${c[0]}_0w${w + W0}`); }
  }
  def('BT_GO_W0', W0);
  def('BT_GO_Y0', GOB[0][1] + CY); def('BT_GO_Y1', GOB[1][1] + CY); def('BT_GO_Y2', GOB[2][1] + CY);
  // the banks' left ends over 0..90 (Q8): from the left (-200 → 0) and from the right (320 → 110)
  arr('s32', 'BT_GO_XL', range(0, 90).map(t => Math.round(goX(-1, t) * 256)));
  arr('s32', 'BT_GO_XR', range(0, 90).map(t => Math.round(goX(1, t) * 256)));
  // the king's square seal: as a ghost (half see-through: a dither) shrinking 1.5× → 1 over t 20..26, then the stone
  for (let t = 20; t <= 26; t++) full('bt_go_ghost' + (t - 20), () => {
    const k = K.k(t, 20, 27), sz = Math.round(108 * (1 + (1 - k) * 0.5)), sx = 160 - (sz >> 1), sy = 112 - (sz >> 1);
    const R = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if ((xx + yy) & 1) D.px(xx, yy, c); };
    R(sx + 3, sy + 3, sz, sz, '1'); R(sx, sy, sz, sz, 'q');
    const F = (x, y, w, h, c) => { R(x, y, w, 1, c); R(x, y + h - 1, w, 1, c); R(x, y, 1, h, c); R(x + w - 1, y, 1, h, c); };
    F(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); F(sx + 5, sy + 5, sz - 10, sz - 10, 'D');
  });
  const chipXY = [], r41 = K.rnd(41), sz = 108, sx = 160 - (sz >> 1), sy0 = 112 - (sz >> 1);
  const edges = range(0, 25).map(() => { const e = r41() * 4 | 0, p = r41() * sz; return [e, p]; });
  const chips = range(0, 8).map(() => { const a = r41() * 6.3, d = sz * 0.6 + r41() * 14; return [160 + Math.cos(a) * d, 112 + Math.sin(a) * d, 1 + (r41() * 2 | 0), 1 + (r41() * 2 | 0)]; });
  full('bt_go_stone', () => { const sy = sy0;
    D.rect(sx + 3, sy + 3, sz, sz, '1'); D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); D.frame(sx + 5, sy + 5, sz - 10, sz - 10, 'D');
    for (const [e, p] of edges) D.px(e === 0 ? sx + p : e === 1 ? sx + p : e === 2 ? sx : sx + sz - 1, e === 0 ? sy : e === 1 ? sy + sz - 1 : sy + p, '1');
    const sty = { s: 3, fill: ['D'], ol: 'r', a: 'c' }; K.big('GAME', 160, sy + 22, sty); K.big('OVER', 160, sy + 54, sty);
    D.rect(sx + 14, sy + 48, sz - 28, 1, 's'); });
  // the chips flying off it, each a sprite of its own (a frame holding all of them would be columns as tall as the stone:
  // the lines here are full); they do not shake
  chips.forEach(([x, y, w, h], i) => { const X = Math.round(x), Y = Math.round(y); small('bt_go_chip' + i, 2, 2, 0, 0, () => D.rect(0, 0, Math.round(w), Math.round(h), 'q')); chipXY.push(X, Y + CY); });
  arr('s16', 'BT_GO_CHIP', chipXY); def('BT_GO_NCHIP', chips.length);
  for (const b of [0, 1]) full('bt_go_debt' + b, () => D.text('THE DEBT REMAINS...', 160, 178, b ? 'E' : '8', { a: 'c', sh: '1' }));
  def('BT_GO_SCOREY', 196 + CY);

  /* ---------------- THE END (drawTheEnd) ---------------- */
  // the night: the dim sky, the stars (7 steps of their twinkle) and the moon, as the backdrop layer
  const night = range(0, 6).map(ph => { pics.push(picOf(draw(CY, () => {
    D.rect(0, 0, 320, 240, '1'); K.dim(320, 240, '2', 8, 0, 120);
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if ((ph + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
    K.disc(160, 92, 66, '2'); K.disc(160, 92, 60, '3'); K.disc(160, 92, 54, 'E'); K.disc(158, 90, 52, 'D'); K.disc(150, 80, 10, 'E'); K.disc(184, 106, 7, 'E'); K.disc(176, 70, 5, 'E');
  }))); return pics.length - 1; });
  def('BT_NIGHT0', night[0]);
  // Pyon pounding: the mortar, the mochi (up / flat), the mallet with its handle (up / down), the sparks
  full('bt_en_usu', () => D.spr('usu', 142, 106, { s: 2 }));
  for (const hit of [0, 1]) {
    full('bt_en_mochi' + hit, () => D.spr(hit ? 'usu_mochi_flat' : 'usu_mochi', 148, 96, { s: 2 }));
    full('bt_en_kine' + hit, () => { const hx = 150, hy = hit ? 84 : 52;
      for (let i = 0; i <= 12; i++) { const u = i / 12; D.rect(Math.round(134 + (hx + 6 - 134) * u), Math.round(108 + (hy + 8 - 108) * u), 2, 2, i & 1 ? 'c' : 'd'); }
      D.spr('kine', hx - 8, hy, { s: 2 }); });
  }
  full('bt_en_spark', () => { K.spark(170, 98, 3, 'D', 'l'); K.spark(184, 92, 2, 'D', 'l'); });
  def('BT_EN_PYX', 104); def('BT_EN_PYY', 84 + CY);
  // a golden cloud (put by its x, y) and the two petals
  small('bt_en_cloud', 64, 24, 8, 12, () => { const x = 8, y = 12; for (let k = 0; k < 4; k++) { const d = k === 1 || k === 2 ? 4 : 0; K.disc(x + k * 12, y - d, 7, 'n'); K.disc(x + k * 12 - 1, y - 2 - d, 5, 'm'); } D.rect(x - 6, y + 3, 48, 3, 'n'); });
  for (const v of [0, 1]) small('bt_en_pet' + v, 2, 2, 0, 0, () => { D.rect(0, 0, 2, 1, 's'); D.px(v, 1, 't'); });
  // the scroll: the paper unrolling (hw by t 10..34), the rollers, THE END bouncing in, the thanks, the END seal
  const EN = { y0: 148, y1: 230 }, enHw = t => Math.round(112 * K.out(K.k(t, 10, 34)));
  const enP = range(0, 34).map(t => { const hw = enHw(t); if (hw <= 2) return 0xFFFF;
    const nm = 'bt_en_p' + hw; const i = N.frames.findIndex(f => f.name === nm); if (i >= 0) return i;
    return full(nm, () => { gm().scrollPaper(160 - hw, 160 + hw, EN.y0, EN.y1, 7); D.g.restore(); }); });
  arr('u16', 'BT_EN_P', enP); arr('u8', 'BT_EN_HW', range(0, 34).map(enHw));
  small('bt_en_roller', 16, 100, 1, 4, () => { const rx = 1, y0 = 4, y1 = 4 + EN.y1 - EN.y0;
    D.rect(rx, y0, 8, y1 - y0, 'e'); D.rect(rx + 1, y0, 2, y1 - y0, 'd'); D.rect(rx + 6, y0, 1, y1 - y0, 'f');
    D.rect(rx - 1, y0 - 4, 10, 5, 'm'); D.rect(rx - 1, y0 - 4, 10, 1, 'l'); D.rect(rx - 1, y0, 10, 1, 'n');
    D.rect(rx - 1, y1 - 1, 10, 5, 'm'); D.rect(rx - 1, y1 - 1, 10, 1, 'l'); D.rect(rx - 1, y1 + 3, 10, 1, 'n'); });
  def('BT_EN_ROLLER_Y', EN.y0 - 4 + CY);
  const ENS = { s: 2, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 1 };
  [...'THE END'].forEach((ch, i) => { if (ch !== ' ') glyph('bt_en_g' + i, ch, ENS); });
  def('BT_EN_X0', Math.round(160 - K.w('THE END', ENS) / 2)); def('BT_EN_LY', EN.y0 + 20 + CY);
  arr('s8', 'BT_EN_DROP', range(0, 12).map(j => Math.round(-(1 - K.bounce(j / 12)) * 12)));
  full('bt_en_thanks', () => D.text('THANK YOU FOR PLAYING!', 160, EN.y0 + 41, 'f', { a: 'c', sh: 'E' }));
  def('BT_EN_SCOREY', EN.y0 + 53 + CY);
  range(0, 6).forEach(j => full('bt_en_seal' + j, () => gm().sealRound(272 - 22, EN.y0 + 23, 12, ['END'], j / 6, -0.2)));
};
