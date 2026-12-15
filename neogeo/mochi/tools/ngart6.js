// PETTANTAN! (NEOGEO): the mode select as the arcade version draws it since 12-13 (bitbox/games/mochi/select.js:
// a moon-viewing night on the veranda, the modes as lacquer plaques that turn to washi with the King's seal, Tsukimi
// hopping from plaque to plaque as the cursor, a round moon window showing what each mode is like behind shoji that
// close and open, Kurobane perched on top, the GO seal, the fade into the stage card). Called by tools/ngart3.js.
// The browser's picture is cut into layers that src/select.c puts together, front first:
//   the backdrop layer: the night sky, the stars at each of their 23 twinkles, the veranda and its swaying grass
//     (one picture every 8 frames: NG_PIC MS_BG0..);
//   sprites: the title, the plaques (lacquer; washi + its words + the sheen's band), the moon window (its inside, the
//     hill, the grass, the ring split in two so that the selected plaque's edge goes under it, a mask of night sky
//     around it that hides the little scenes where the browser clips them to the circle), the shoji, the ribbon, the
//     seal, the hint, the clouds, the dim.
// Coordinates here are the browser's (240 lines); the NEOGEO shows its lines 8..231 (select.c AY).
'use strict';
module.exports = function (X) {
  const { N, D, A, K, img, spr, draw, frame, def: def0, game, pics, picOf, C } = X;
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const { FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
  if (!A.sb.BBSel) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/modesel.js'), 'utf8'), A.sb, { filename: 'modesel.js' });
  const FDY = -8;
  const def = (k, v) => { if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error(k + ' is ' + v); v = Math.round(v); } def0(k, v); };
  const arr = (type, name, a) => { a = a.map(v => { if (!Number.isFinite(v)) throw new Error(name + ' has ' + v); return Math.round(v); });
    const lim = { u8: [0, 255], s8: [-128, 127], u16: [0, 65535], s16: [-32768, 32767] }[type]; if (lim && a.some(v => v < lim[0] || v > lim[1])) throw new Error(name + ' out of ' + type);
    C.c += `const ${type} ${name}[${a.length}] = {${a.join(',')}};\n`; C.h += `extern const ${type} ${name}[${a.length}];\n`; };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // select.js's geometry
  const W = 320, CX = 263, CY = 100, R = 48, CW = 184, CH0 = 40, GAP = 4, X0 = 22, Y0 = 38, GY = CY + 28;
  const HINT_Y = 222;   // (the browser's 228: the NEOGEO's screen ends 8 lines higher)
  const MASK = { x0: CX - R - 16, y0: GY - 40, x1: 320, y1: GY + 4 };   // where the little scenes move outside the circle
  def('MS_CX', CX); def('MS_CY', CY); def('MS_R', R); def('MS_CW', CW); def('MS_CH', CH0); def('MS_GAP', GAP); def('MS_X0', X0); def('MS_Y0', Y0); def('MS_GY', GY);
  def('MS_XMIN', MASK.x0);
  const Kk = K.k, out = K.out, inn = K.inn, back = K.back;

  // draw fn (browser coordinates) on a big canvas and cut the box x0,y0,w,h out of it; keep(x, y) filters the pixels
  const cut = (fn, x0, y0, w, h, keep) => {
    const cv = new FCanvas(400, 280), prev = D.use(cv.ctx); cv.ctx.translate(20, 20);
    try { fn(cv.ctx); } finally { D.use(prev); }
    const im = img(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X1 = x0 + x, Y1 = y0 + y; if (keep && !keep(X1, Y1)) continue; im.px[y][x] = cv.get(X1 + 20, Y1 + 20); }
    return im;
  };
  // a frame of the box, placed by its reference point (rx, ry) (the C code draws it at rx, ry)
  const piece = (name, fn, x0, y0, w, h, rx, ry, keep) => N.addFrame(name, cut(fn, x0, y0, w, h, keep), x0 - rx, y0 - ry);
  const inCircle = (r) => (x, y) => { const dx = x + 0.5 - CX, dy = y + 0.5 - CY; return dx * dx + dy * dy <= r * r; };

  /* ---- select.js art(): the window's wooden ring, the moon, a shoji panel ---- */
  const mk = (w, h) => new FCanvas(w, h);
  const pp = c => (px, py, k, w, h) => { for (let y = 0; y < (h || 1); y++) for (let x = 0; x < (w || 1); x++) c.set(px + x, py + y, k); };
  const ring = mk(R * 2 + 17, R * 2 + 17), rc = R + 8; { const pr = pp(ring);
    for (let y = 0; y < ring.height; y++) for (let x = 0; x < ring.width; x++) {
      const dx = x - rc + 0.5, dy = y - rc + 0.5, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R + 8 || d < R) continue;
      const a = Math.atan2(dy, dx);
      let k = d > R + 7 ? 'f' : d < R + 1 ? 'm' : d < R + 2 ? 'n' : 'e';
      if (k === 'e') { if (dy < -d * 0.55 && d > R + 4) k = 'd'; else if (dy > d * 0.6 && d > R + 3) k = 'f'; if (((a * 18 + d * 0.7) | 0) % 9 === 0) k = 'd'; }
      pr(x, y, k);
    } }
  const moon = mk(R * 2, R * 2); { const pm = pp(moon);
    for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) { const dx = x - R + 0.5, dy = y - R + 0.5; if (dx * dx + dy * dy > R * R) continue; pm(x, y, 'D'); }
    const crater = (x, y, r) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) pm(x + xx, y + yy, (xx + yy < -r * 0.6) ? 'D' : 'E'); };
    crater(30, 34, 9); crater(62, 26, 5); crater(70, 54, 7); crater(40, 62, 4); crater(22, 52, 3); crater(54, 44, 3); }
  const sho = mk(R + 2, R * 2); { const ps = pp(sho);
    ps(0, 0, 'E', R + 2, R * 2); ps(1, 0, 'D', R, R * 2);
    for (let x = 0; x < R + 2; x += 12) ps(x, 0, 'F', 1, R * 2);
    for (let y = 0; y < R * 2; y += 14) ps(0, y, 'F', R + 2, 1);
    ps(0, 0, 'e', 2, R * 2); ps(R, 0, 'e', 2, R * 2); }
  // grass: select.js susuki() with its sway given (sw: -2..2)
  const susuki = (x, y, h, sw, c, c2) => { for (let k = 0; k < h; k++) D.px(x + Math.round(sw * k / h), y - k, c); D.rect(x + sw - 1, y - h - 3, 2, 4, c2); D.px(x + sw + 1, y - h - 2, c2); };

  /* ---- the backdrop: the night (sky bands, stars at twinkle key, the veranda, its grass at sway key) ---- */
  const NK = 23;   // stars: ((t >> 3) + i * 5) % 23 as the browser; the grass sways once round the 23 keys (184 frames; the browser 251)
  const night = (key, stars) => {
    D.clear('1'); K.dith(0, 0, W, 70, '2', 8); K.dith(0, 0, W, 34, '2', 16); K.dith(0, 150, W, 90, 'I', 8);
    if (stars) for (let i = 0; i < 46; i++) { const x = (i * 97 + 13) % 320, y = (i * 53 + 7) % 170;
      if (x >= MASK.x0 && y >= MASK.y0 && y < MASK.y1) continue;   // (none under the mask: it holds the sky without them)
      const tw = (key + i * 5) % 23; if (tw) D.px(x, y, i % 5 ? '3' : (tw < 3 ? '7' : '5')); }
  };
  const veranda = key => {
    D.rect(0, 218, W, 22, 'f'); D.rect(0, 218, W, 1, 'd'); D.rect(0, 219, W, 1, 'e'); for (let x = 0; x < W; x += 40) D.rect(x, 220, 1, 20, '1');
    for (let k = 0; k < 22; k++) susuki(4 + k * 15 + (k * 7) % 5, 218, 10 + (k * 7) % 8, Math.round(Math.sin(key / NK * Math.PI * 2 + k * 1.7) * 2), 'I', 'F');
  };
  const T0 = N.ctiles.length;
  const bg0 = pics.length;
  for (let key = 0; key < NK; key++) pics.push(picOf(draw(FDY, () => { night(key, true); veranda(key); })));
  def('MS_BG0', bg0); def('MS_NK', NK);

  /* ---- clouds (the browser's two; the lower one runs under the window's scenes here: y 150, not 128) ---- */
  piece('ms_cloud', () => { const x = 0, y = 0; for (let j = 0; j < 4; j++) K.disc(x + j * 11, y - (j === 1 || j === 2 ? 3 : 0), 6, '3'); D.rect(x - 5, y + 2, 44, 4, '3'); K.dith(x - 5, y + 6, 44, 2, '3', 8); }, -8, -12, 56, 22, 0, 0);
  def('MS_CLOUD_Y1', 150);

  /* ---- the title, dropping in ---- */
  piece('ms_title', () => K.big('SELECT MODE', X0 + CW / 2, 13, { s: 2, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: '7', ol: 'f', ol2: '1', sh: '0', sd: 1, a: 'c' }), 0, 0, 230, 34, 0, 0);
  arr('s8', 'MS_TTY', range(0, 16).map(t => -Math.round((1 - out(Kk(t, 0, 16))) * 30)));

  /* ---- the plaques: placed by their top left (x, y) ---- */
  const G = A.G, gm = game('en'), strip = gm.cardStrip(), SL = A.sb.BBSel;
  const TUTN = A.TUT.length;
  const ROW = (i, n, done) => [
    // (the continues are under the window now, not on the plaques: こあ2 2026-12-15, ARCADE has NORMAL's)
    { name: 'EASY', ic: 'heart', l1: 'GENTLE YOKAI', l2: 'ONE ROUND ONLY', lv: 1 },
    { name: 'NORMAL', ic: 'heart', l1: 'THE FULL GAME', l2: 'ROUNDS GET FASTER', lv: 2 },
    { name: 'ARCADE', ic: 'skull', l1: '+ KASA-OBAKE', l2: 'FOR EXPERTS', lv: 3 },
    { name: 'TUTORIAL', ic: 'book', l1: 'LEARN BY PLAYING', l2: TUTN + ' SHORT LESSONS', lv: 0 }][i];
  const corners = (x, y, c) => { D.px(x + 2, y + 2, c); D.px(x + CW - 3, y + 2, c); D.px(x + 2, y + CH0 - 3, c); D.px(x + CW - 3, y + CH0 - 3, c); };
  const PB = [X0 - 2, Y0 - 2, CW + 4, CH0 + 4];   // a plaque's box with its outline
  const plq = (name, fn) => piece(name, fn, PB[0], PB[1], PB[2], PB[3], X0, Y0);
  // lacquer: each row
  for (let i = 0; i < 4; i++) for (const n of [0]) plq(`ms_off${i}`, () => {
    const r = ROW(i, n), x = X0, y = Y0;
    SL.box(x, y, CW, CH0, 'I', 'H', '1', '0'); D.rect(x + 2, y + 2, CW - 4, 1, 'v');
    D.text(r.name, x + 8, y + 8, '8', { s: 2, sh: '1' });
    SL.icon(r.ic, x + 8, y + 26, '9'); D.text(r.l1, x + 18, y + 26, '9', { sh: false });
    if (r.lv) SL.stars(x + CW - 6 - r.lv * 8, y + 4, r.lv, r.lv, '9', '9');
    corners(x, y, 'F'); });
  // washi: the paper (one for all), the words and the seal of each row (TUTORIAL: done or not)
  plq('ms_on', () => { const x = X0, y = Y0; SL.box(x, y, CW, CH0, 'D', '7', 'E', 'f'); D.g.drawImage(strip, 0, 0, CW - 2, 4, x + 1, y + 1, CW - 2, 4); D.rect(x + 1, y + 5, CW - 2, 1, 'q'); corners(x, y, 'm'); });
  for (let i = 0; i < 4; i++) for (const v of i === 3 ? [0, 1] : [0]) plq(`ms_on${i}_${v}`, () => {
    const r = ROW(i, v), x = X0, y = Y0, done = i === 3 && v;
    D.text(r.name, x + 8, y + 7, 'q', { s: 2, sh: 'E' });
    SL.icon(r.ic, x + 8, y + 23, r.ic === 'skull' ? 'f' : 'q', r.ic === 'heart' ? 's' : 'D');
    D.text(r.l1, x + 18, y + 23, 'f', { sh: false }); D.text(r.l2, x + 8, y + 31, 'F', { sh: false });
    if (r.lv) { D.rect(x + CW - 27, y + 3, 22, 22, 'q'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); for (let s = 0; s < r.lv; s++) SL.icon('star', x + CW - 23 + (r.lv === 1 ? 5 : r.lv === 2 ? s * 7 + 1 : (s === 2 ? 4 : s * 7)), y + (r.lv === 3 ? (s === 2 ? 14 : 7) : 10), 'D'); }
    else { D.rect(x + CW - 27, y + 3, 22, 22, done ? 'q' : 'F'); D.frame(x + CW - 25, y + 5, 18, 18, 'D'); SL.icon(done ? 'check' : 'book', x + CW - 19, y + 10, 'D', 'E'); } });
  // the sheen (SL.shine(x + 1, y + 6, CW - 2, CH0 - 7, t, '7', 100, 4)): where its band is whole one frame moved by its
  // phase, at the box's ends the band cut by the box (a frame each)
  { const bw = CW - 2, bh = CH0 - 7, wd = 4, per = 100, bx = X0 + 1, by = Y0 + 6;
    const band = (ph, clip) => { for (let yy = 0; yy < bh; yy++) { const sx = Math.round(bx + ph + (bh - yy));
      for (let q = 0; q < wd; q++) if (!clip || (sx + q >= bx && sx + q < bx + bw)) D.px(sx + q, by + yy, '7');
      if (!clip || (sx + wd + 2 >= bx && sx + wd + 2 < bx + bw)) D.px(sx + wd + 2, by + yy, '7'); } };
    piece('ms_band', () => band(0, false), bx, by, bh + wd + 4, bh, X0, Y0);
    const BF = [], BX = [];
    for (let P = 0; P < per; P++) {
      const ph = P / per * (bw + bh + wd * 2) - bh - wd, rp = Math.round(ph);
      if (ph > bw + wd) { BF.push(0xFFFF); BX.push(0); continue; }
      // whole when the band's every dot lies inside: as ms_band moved by round(ph) (round(x + ph + k) = x + k + round(ph))
      const whole = (Math.round(bx + ph + 1) >= bx) && (Math.round(bx + ph + bh) + wd + 2 < bx + bw);
      if (whole) { BF.push(N.fid('ms_band')); BX.push(rp); continue; }
      BF.push(piece('ms_band' + P, () => band(ph, true), bx, by, bw, bh, X0, Y0)); BX.push(0);
    }
    arr('u16', 'MS_BANDF', BF); arr('s16', 'MS_BANDX', BX); }
  // the GO seal slamming down (k: frames 0..6 of 7), then whole with GO; placed by the plaque's top left
  const sealAt = (k) => { const x = X0, y = Y0, sz = Math.round(22 + (1 - k) * 16), sx = x + CW - 16 - (sz >> 1), sy = y + 14 - (sz >> 1);
    if (k < 1) D.rect(sx + 3, sy + 3, sz, sz, 'E');
    D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 2, sy + 2, sz - 4, sz - 4, 'D');
    if (k >= 1) D.text('GO', sx + sz / 2 - 7, sy + sz / 2 - 3, 'D', { sh: false }); };
  for (let g = 0; g <= 7; g++) piece('ms_seal' + g, () => sealAt(Kk(g, 0, 7)), X0 + CW - 60, Y0 - 30, 70, 80, X0, Y0);
  // its six sparks while gf < 16 (from gf 7, when it is whole): (dx, dy) from the plaque's top left
  { const sz = 22, sx = X0 + CW - 16 - (sz >> 1), sy = Y0 + 14 - (sz >> 1), o = [];
    for (let gf = 7; gf < 16; gf++) for (let s = 0; s < 6; s++) { const a = s / 6 * Math.PI * 2, d = 14 + gf; o.push(Math.round(sx + sz / 2 + Math.cos(a) * d) - X0, Math.round(sy + sz / 2 + Math.sin(a) * d) - Y0); }
    arr('s16', 'MS_RAY', o); }
  // the rows coming in (x = MS_X0 - MS_ENTX[t - 5i]), the chosen one's pop, the others leaving on GO
  arr('u8', 'MS_ENTX', range(0, 20).map(s => Math.round((1 - out(Kk(s, 4, 20))) * 220)));
  arr('s8', 'MS_POP', range(0, 14).map(s => Math.round(back(Kk(s, 0, 14)) * 6)));
  arr('u8', 'MS_GOX', range(0, 24).map(g => Math.round(inn(Kk(g, 4, 24)) * 230)));

  /* ---- Tsukimi, the cursor ---- */
  arr('u16', 'MS_OUT8', range(0, 8).map(s => Math.round(out(Kk(s, 0, 8)) * 256)));
  arr('u8', 'MS_HOP', range(0, 7).map(s => Math.round(Math.sin(s / 8 * Math.PI) * 8)));
  const GOLEN = 50; def('MS_GOLEN', GOLEN);
  arr('u8', 'MS_GJ', range(0, GOLEN).map(g => Math.round(Math.abs(Math.sin(g / 8 * Math.PI)) * 6)));

  /* ---- the moon window ---- */
  arr('u8', 'MS_WY', range(0, 26).map(t => Math.round((1 - out(Kk(t, 6, 26))) * 180)));
  const WB = [CX - R - 8, CY - R - 8, R * 2 + 17, R * 2 + 17];
  const inside = (hill) => () => { D.rect(CX - R, CY - R, R * 2, R * 2, '2'); K.dith(CX - R, CY - R, R * 2, R, '3', 6);
    D.g.drawImage(moon, CX - R + 16, CY - R - 4, R * 2 - 18, R * 2 - 18);
    if (hill) { D.rect(CX - R, GY, R * 2, R, 'k'); D.rect(CX - R, GY, R * 2, 1, 'j'); } };
  piece('ms_win', inside(false), WB[0], WB[1], WB[2], WB[3], CX, CY, inCircle(R));
  piece('ms_winh', inside(true), WB[0], WB[1], WB[2], WB[3], CX, CY, inCircle(R));
  // the ring: its left part goes over the chosen plaque's edge; the rest goes behind the plaques, with the mask (the
  // night outside the circle where the scenes run, no stars) when the window has come up
  const ringDraw = () => D.g.drawImage(ring, CX - R - 8, CY - R - 8);
  const SPLIT = 224;
  piece('ms_ringl', ringDraw, WB[0], WB[1], SPLIT - WB[0], WB[3], CX, CY);
  piece('ms_ringr', ringDraw, SPLIT, WB[1], 340 - SPLIT, WB[3], CX, CY);
  { const out8 = (x, y) => !inCircle(R + 8)(x, y);
    const im = cut(() => { night(0, false); ringDraw(); }, MASK.x0, WB[1], 340 - MASK.x0, WB[3], (x, y) => (x >= SPLIT && !inCircle(R)(x, y) && !out8(x, y)) || (out8(x, y) && x >= MASK.x0 && x < MASK.x1 && y >= MASK.y0 && y < MASK.y1));
    N.addFrame('ms_ringm', im, MASK.x0 - CX, WB[1] - CY); }
  // the window's grass: each clump at its height and sway (placed by its root)
  const GH = new Set(); for (let k = 0; k < 9; k++) GH.add(8 + (k * 5) % 6);
  for (const h of GH) for (let sw = -2; sw <= 2; sw++) piece(`ms_gw${h}_${sw + 2}`, () => susuki(0, 0, h, sw, 'j', 'F'), -4, -h - 4, 9, h + 6, 0, 0);
  arr('u16', 'MS_GWF', range(0, 8).map(k => N.fid(`ms_gw${8 + (k * 5) % 6}_0`)));
  // the shoji, frames since the choice changed 1..17 (shut = sin(k(since, 0, 18) π))
  { const o = [];
    for (let s = 1; s < 18; s++) { const sw = Math.round((R + 2) * Math.sin(Kk(s, 0, 18) * Math.PI)); if (sw <= 0) { o.push(0xFFFF); continue; }
      o.push(piece('ms_sho' + s, () => { D.g.drawImage(sho, CX - R - (R + 2) + sw, CY - R); D.g.drawImage(sho, CX + R - sw, CY - R); }, WB[0], WB[1], WB[2], WB[3], CX, CY, inCircle(R))); }
    arr('u16', 'MS_SHO', o); }
  // the ribbon under the window with the mode's name; BEST / CLEARED! / NEW!
  for (let i = 0; i < 4; i++) piece('ms_rib' + i, () => { const name = ['EASY', 'NORMAL', 'ARCADE', 'TUTORIAL'][i], ry = CY + R + 14, w = D.tw(name) + 20, rx = CX - (w >> 1);
    D.rect(rx, ry, w, 12, 'q'); D.rect(rx, ry, w, 1, 'p'); D.rect(rx, ry + 11, w, 1, 'r');
    for (let k = 0; k < 5; k++) { D.rect(rx - 6 + k, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx - 6 + k, ry + 10 - k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 1 + k, 6 - k, 1, 'r'); D.rect(rx + w, ry + 10 - k, 6 - k, 1, 'r'); }
    D.text(name, CX, ry + 3, 'D', { a: 'c', sh: 'r' }); }, CX - 60, CY + R + 10, 120, 18, CX, CY);
  const ry2 = CY + R + 14 + 18;
  piece('ms_best', () => { SL.icon('crown', CX - 44, ry2, 'm', 'n'); D.text('BEST', CX - 34, ry2, 'm', { sh: '1' }); }, CX - 48, ry2 - 2, 60, 12, CX, CY);
  def('MS_BEST_DX', -34 + D.tw('BEST ') + 1); def('MS_BEST_DY', ry2 - CY);
  piece('ms_clr', () => D.text('CLEARED!', CX, ry2, 'B', { a: 'c', sh: '1' }), CX - 40, ry2 - 2, 80, 12, CX, CY);
  for (const c of ['l', 'm']) piece('ms_new_' + c, () => D.text('NEW!', CX, ry2, c, { a: 'c', sh: '1' }), CX - 40, ry2 - 2, 80, 12, CX, CY);
  def('MS_TP_BEST', N.textPal('m', '1'));
  // the continues of the mode chosen, under BEST: the heart and the words (the number is spr_text, as BEST's)
  { const ct = 'CONTINUE X 0', cx = CX - ((D.tw(ct) + 10) >> 1);
    piece('ms_cont', () => { SL.icon('heart', cx, ry2 + 11, 'q', 's'); D.text('CONTINUE X', cx + 10, ry2 + 11, 'm', { sh: '1' }); }, cx - 2, ry2 + 9, 92, 12, CX, CY);
    def('MS_CONT_DX', cx + 10 + D.tw('CONTINUE X ') - CX + 1); def('MS_CONT_DY', ry2 + 11 - CY); }
  // Kurobane flying off on GO: (x, y) from the window's (CX, cy)
  arr('s16', 'MS_KB', range(0, GOLEN).flatMap(g => { const k = inn(Kk(g, 2, 30)); return [Math.round(-8 - k * 120), Math.round(-R - 26 - k * 60)]; }));

  /* ---- the little scenes (select.js scene()): their extras ---- */
  piece('ms_z', () => D.text('z', 0, 0, '8', { sh: false }), 0, 0, 8, 8, 0, 0);
  piece('ms_ex', () => D.text('!', 0, 0, 'p', { sh: '1' }), 0, 0, 9, 9, 0, 0);
  piece('ms_spark', () => K.spark(0, 0, 3, 'l', 'm'), -4, -4, 9, 9, 0, 0);
  for (const on of [0, 1]) piece('ms_abtn' + on, () => { K.disc(CX - 30, GY - 40, 6, on ? 'p' : 'q'); K.disc(CX - 30, GY - 41, 5, on ? 't' : 'p'); D.text('A', CX - 33, GY - 44, '7', { sh: false }); }, CX - 38, GY - 48, 17, 16, CX, CY);
  piece('ms_stick', () => { for (let k = 0; k < 10; k++) D.px(CX + 12 - k, GY - 16 - (k >> 1), 'F'); }, CX + 2, GY - 22, 12, 8, CX, CY);
  // where the runners are (t % period), the browser's x = CX - R - 16 + u × span rounded as D.spr does
  arr('u16', 'MS_RUN0', range(0, 419).map(t => Math.round(CX - R - 16 + t / 420 * (R * 2 + 32))));
  arr('u16', 'MS_RUN1', range(0, 199).map(t => Math.round(CX - R - 16 + t / 200 * (R * 2 + 56))));
  arr('u16', 'MS_RUN2', range(0, 239).map(t => Math.round(CX - R - 16 + t / 240 * (R * 2 + 56))));
  arr('u8', 'MS_JUMP1', range(0, 17).map(p => Math.round(Math.sin(p / 18 * Math.PI) * 12)));
  arr('u8', 'MS_JUMP3', range(0, 23).map(p => Math.round(Math.sin(p / 24 * Math.PI) * 16)));
  arr('u8', 'MS_TUTX', range(0, 59).map(p => Math.round(CX - 30 + (p < 24 ? p : 24) * 0.9) - CX + 64));

  /* ---- the hint, the dim ---- */
  for (const nud of [0, 1]) piece('ms_hint' + nud, () => SL.hint(W / 2, HINT_Y, 'E', nud << 4, 'A / START = GO', 'f'), 40, HINT_Y - 2, 240, 12, 0, 0);
  /* ---- the clock (bitbox/js/modesel.js SEL.clock; the test mode's SELECT TIME, こあ2 2026-12-15「難易度選択に時限を設けて」):
     the box with TIME (red over the last 5 s), the two digits and the bar that runs down, each a frame ---- */
  const CKW = 37, CKH = 30, CKX = W - CKW - 4, CKY = 8, CKC = CKX + Math.floor(CKW / 2) + 1;
  def('MS_CKX', CKX); def('MS_CKY', CKY); def('MS_CKBW', CKW - 6); def('MS_CKD', CKC - D.tw('00', 2) / 2);
  for (const [k, c] of [['', '6'], ['_r', 'p']]) piece('ms_clk' + k, () => { SL.box(CKX, CKY, CKW, CKH, '0', '3', '1', '1'); D.text('TIME', CKC, CKY + 3, c, { a: 'c', sh: false }); }, CKX - 2, CKY - 2, CKW + 4, CKH + 4, 0, 0);
  for (const c of ['m', 'p']) for (let d = 0; d < 10; d++) piece(`ms_clkd_${c}${d}`, () => D.text(String(d), 100, 100, c, { s: 2, sh: '1' }), 98, 98, 20, 20, 100, 100);
  for (const c of ['n', 'q']) for (let w = 1; w <= CKW - 6; w++) piece(`ms_clkb_${c}${w}`, () => D.rect(CKX + 3, CKY + CKH - 3, w, 1, c), CKX + 3, CKY + CKH - 3, CKW - 6, 1, 0, 0);
  for (let lv = 1; lv <= 16; lv++) N.addFrame('ms_dim' + lv, draw(0, () => K.dim(16, 240, '0', lv), 16, 240), 0, 0);
  arr('u8', 'MS_DIM', range(0, GOLEN).map(g => Math.round(16 * Kk(g, 26, 48))));
  console.log('mode select: backdrop', NK, 'pictures, tiles', N.ctiles.length - T0);
};
