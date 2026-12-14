// PETTANTAN! (NEOGEO): the screens between stages — STAGE CLEAR, CONTINUE?, GAME OVER, THE END — as the arcade version
// tells them since PR #6214 (bitbox/games/mochi/screens.js: little scenes of the story). Called by tools/ngart3.js.
// The NEOGEO draws everything with sprites straight from the C ROM, so each screen is the browser's own drawing cut into
// layers that move on their own (src/between.c puts them together, front first):
//   - the dim and what stands still behind everything (the paper, the plaque, the floor...) as one full-screen frame for
//     each moment it changes (20 sprites a line whatever they hold: a separate dim would cost 20 more, and a line has 96);
//   - the pieces that move (Kurobane, the bills, the letters, the seals, the soroban's beads, the souls...) as frames of
//     their own, put where and when the browser draws them (tables of the easings and paths: BT_*);
//   - the avalanche of bills as a list of placements for each frame of it (BT_CR*): the bills that have landed are one
//     frame of the pile as it is then, the ones in the air a frame each;
//   - the numbers and the lines that change with the game as sprite text.
// Coordinates: the browser's screen (240 lines); the NEOGEO shows its lines 16..239 (CY), as for the stage card.
'use strict';
module.exports = function (X) {
  const { N, D, A, K, img, spr, scale, draw, frame, def: def0, game, pics, picOf, C } = X;
  const CY = -16;
  const def = (k, v) => { if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error(k + ' is ' + v); v = Math.round(v); } def0(k, v); };
  const arr = (type, name, a) => { a = a.map(v => { if (!Number.isFinite(v)) throw new Error(name + ' has ' + v); return Math.round(v); });
    const lim = { u8: [0, 255], s8: [-128, 127], u16: [0, 65535], s16: [-32768, 32767] }[type]; if (lim && a.some(v => v < lim[0] || v > lim[1])) throw new Error(name + ' out of ' + type); C.c += `const ${type} ${name}[${a.length}] = {${a.join(',')}};\n`; C.h += `extern const ${type} ${name}[${a.length}];\n`; };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const fromCv = (cv, w, h) => { const im = img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.px[y][x] = cv.get(x, y); return im; };
  const { FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
  // a frame drawn on a small canvas and put by its origin (ox, oy: where the draw position is in the canvas)
  const small = (name, w, h, ox, oy, fn) => { const cv = new FCanvas(w, h), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); } return N.addFrame(name, fromCv(cv, w, h), -ox, -oy); };
  const full = (name, fn) => frame(name, draw(CY, fn));
  const fullIm = fn => draw(CY, fn);
  const glyph = (name, ch, sty) => { const cv = K.glyph(ch, sty), pad = K.pad(sty); return N.addFrame(name, fromCv(cv, cv.width, cv.height), -pad, -pad); };
  const mirror = im => ({ w: im.w, h: im.h, px: im.px.map(r => r.slice().reverse()) });
  // the browser's half see-through (globalAlpha 0.5 .. 0.6): every other pixel
  const halfIm = im => { im.px.forEach((r, y) => r.forEach((l, x) => { if ((x + y) & 1) r[x] = null; })); return im; };
  const gm = (S) => { const g = game('en'); g.S = S || {}; return g; };
  const SC = A.scr, ART = SC.art(), { TX, GY, CX, KX, KY, CR, NA, PRE } = SC;
  // run-time text colours (palette slot 15 the ink, slot 1 the shadow)
  for (const [k, ink, sh] of [['F', 'F', '0'], ['f', 'f', '0'], ['MF', 'm', 'f'], ['71', '7', '1'], ['QE', 'q', 'E'], ['EE', 'E', 'E']]) def('BT_TP_' + k, N.textPal(ink, sh));
  // a sine table for the run-time sways (Q14, 1024 steps a turn)
  arr('s16', 'BT_SIN', range(0, 1023).map(i => Math.round(Math.sin(i * Math.PI * 2 / 1024) * 16384)));
  const round = Math.round;

  /* ================= pieces shared by the scenes ================= */
  // Kurobane at twice his size, facing left (the browser's { s: 2, flip: true })
  for (const n of ['tg_throw', 'tg_fly0', 'tg_fly1', 'tg_angry', 'tg_idle0', 'tg_idle1']) N.addFrame('bt_' + n + '_2f', mirror(scale(spr(n), 2)), 0, 0);
  // Tsukimi at twice her size: fanning (facing left), hurt, blinking
  N.addFrame('bt_py_fan_2f', mirror(scale(spr('py_fan'), 2)), 0, 0);
  N.addFrame('bt_py_ouch_2', scale(spr('py_ouch'), 2), 0, 0);
  N.addFrame('bt_co_pyblink', scale(spr('py_blink'), 2), 0, 0);
  // the speech bubbles (their box's top-left is the draw position; the tail sticks up 4 px)
  const bubbleAt = w => 310 - D.tw(w) - 10;
  for (const [w, c] of [['PAY UP!', 'q'], ['HAW!', 'f'], ['TCH!', 'f']]) small('bt_bub_' + w.replace(/\W/g, ''), D.tw(w) + 12, 18, 0, 4, () => SC.bubble(0, 4, w, c));
  for (const w of ['PAY UP!', 'HAW!', 'TCH!']) def('BT_BUB_X_' + w.replace(/\W/g, ''), bubbleAt(w));
  def('BT_BUB_Y', KY + 54 + CY);
  // the bills: tumbling (5 faces × their squashed heights 1..15) and lying (12 angles a face, the turned canvases)
  for (let v = 0; v < 5; v++) for (let h = 1; h <= 15; h++) small(`bt_fl${v}_${h}`, 12, h, 0, 0, g => g.drawImage(v < 4 ? ART.flat[v] : ART.flatBack, 0, 0, 12, h));
  for (let v = 0; v < 5; v++) for (let a = 0; a < NA; a++) { const c = v < 4 ? ART.lie[v][a] : ART.lieBack[a]; small(`bt_ly${v}_${a}`, c.width, c.height, 0, 0, g => g.drawImage(c, 0, 0)); }
  const LYS = ART.lie[0][0].width;   // (lying(x, y) puts the canvas's top-left at round(x - LYS / 2))
  const fl = (v, h) => N.fid(`bt_fl${v}_${h}`), ly = (v, a) => N.fid(`bt_ly${v}_${a}`);
  // a bill tumbling at (x, y) with its face turned by ph: the frame and its top-left (screens.js flutter)
  const flutterAt = (x, y, ph, v, back) => { const c = Math.cos(ph), h = Math.max(1, round(Math.abs(c) * 15)), b = (c < 0) !== !!back; return [fl(b ? 4 : v, h), round(x - 6), round(y - h / 2)]; };
  const lyingAt = (x, y, v, a, back) => [ly(back ? 4 : v, a), round(x - LYS / 2), round(y - LYS / 2)];
  // the bills Kurobane flicks during the count (screens.js PRE): the angle each lies at, where it lands
  const preA = i => (i * 5 + 3) % 3 === 0 ? 0 : (i * 5 + 3) % 3 === 1 ? NA - 1 : NA >> 1;
  arr('s16', 'BT_PRE_LY', PRE.map((p, i) => lyingAt(TX + p, GY - 3, i & 3, preA(i), false)).flatMap(([f, x, y]) => [f, x, y + CY]));   // (frame, x, y) × 9
  // ...and their flight from his claw (34 frames each: x, y of the bill's middle)
  arr('s16', 'BT_PRE_FLY', PRE.flatMap((p, i) => range(0, 33).flatMap(s => { const kk = s / 34, sx = KX + 6, sy = KY + 30, ex = TX + p, ey = GY - 3; return [round((sx + (ex - sx) * kk) * 4), round((sy + (ey - sy) * kk - Math.sin(kk * Math.PI) * 26 + CY) * 4)]; })));   // (Q2)
  // the squashed height and face of a tumbling bill for 64 steps of its turn (h | back << 4)
  arr('u8', 'BT_FLUT', range(0, 63).map(p => { const c = Math.cos(p / 64 * Math.PI * 2); return Math.max(1, round(Math.abs(c) * 15)) | ((c < 0 ? 1 : 0) << 4); }));
  def('BT_FL0', fl(0, 1)); def('BT_LY0', ly(0, 0));
  // little discs (dust, paws, souls' trails): frames keyed by radius (eighths) and colour, made when first needed
  const discs = new Map();
  const discF = (r, c) => { const k = round(r * 8) + c; if (discs.has(k)) return discs.get(k); const R = Math.ceil(r) + 1; const f = small(`bt_disc${round(r * 8)}_${c}`, 2 * R + 1, 2 * R + 1, R, R, () => K.disc(R, R, round(r * 8) / 8, c)); discs.set(k, f); return f; };
  const discAt = (x, y, r, c) => [discF(r, c), round(x), round(y)];
  // the floor the scene stands on (screens.js floorStrip), a frame of its own (the GAME OVER: in front of the clouds)
  small('bt_floor', 320, 8, 0, 0, () => gm().floorStrip(-GY));
  def('BT_FLOOR_Y', GY + CY);
  // the shadow spreading under her as the bills come (u 25..44, then as at 44): full-screen frames
  range(25, 44).forEach(u => full('bt_shad' + u, () => SC.shadowAt(TX, GY - 1, Math.min(58, (u - 24) * 3), 4, Math.min(10, (u - 24) / 2))));

  /* ================= the avalanche (screens.js crush) ================= */
  // For each frame u of it (0..CRN-1) a list of placements, front first: (frame, x, y). The bills that have landed are a
  // frame of the pile as it is then (one for each new set of landed bills); after CRN the pile, the notice and the
  // bills under the ears and flag stand still (BT_CR_END) and only the ears twitch and the flag waves (C).
  const P = SC.pileOf(7), CRN = 146;
  const pileF = new Map();
  const pileAt = u => {
    const on = P.list.map(b => u >= b.s + b.d), key = on.map(v => v ? 1 : 0).join('');
    if (!on.some(v => v)) return null;
    if (pileF.has(key)) return pileF.get(key);
    const f = full('bt_pile' + pileF.size, () => P.list.forEach((b, i) => { if (on[i]) SC.lying(b.x, b.y, b.v, b.a, b.back); }));
    pileF.set(key, f); return f;
  };
  small('bt_pastdue', 74, 50, 0, 0, g => g.drawImage(ART.big, 0, 0));   // (put at its top-left)
  const BIG = N.fid('bt_pastdue');
  // the ears (each 4 × 5 px of her standing sprite at twice the size) and the flag
  { const s = spr('py_stand'); const ear = x0 => { const o = img(8, 10); for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) o.px[y][x] = s.px[y >> 1][x0 + (x >> 1)]; return o; };
    N.addFrame('bt_ear_l', ear(4), 0, 0); N.addFrame('bt_ear_r', ear(9), 0, 0); }
  range(0, 26).forEach(h => small('bt_pole' + h, 2, Math.max(1, h), 0, 0, () => { if (h) { D.rect(0, 0, 1, h, 'F'); D.rect(1, 0, 1, h, 'e'); } }));
  const CLOTH = 32;
  range(0, CLOTH - 1).forEach(q => small('bt_cloth' + q, 13, 14, 0, 2, () => { const wv = q / CLOTH * Math.PI * 2; for (let x = 0; x < 13; x++) { const dy = round(Math.sin(wv - x * 0.6) * 1.5 * x / 12); D.rect(x, 2 + dy, 1, 8, x === 12 ? '8' : 'D'); D.px(x, 2 + 8 + dy, '8'); } }));
  const ex = TX + 22, ey = P.surf(ex) + 2, fx = TX + 46, fy = P.surf(fx + 4) + 2, bx = TX - 26, bt = P.surf(bx) - 36;
  const ears = (u, list) => {   // (front first)
    const k = K.out(K.k(u, 124, 132)), h = round(10 * k), tw = ((u >> 4) % 4 === 0) ? 2 : 0;
    list.push(lyingAt(ex + 6, ey + 4, 3, NA - 3, false), lyingAt(ex - 4, ey + 3, 1, 2, false), [N.fid('bt_ear_r'), ex + 1, ey - h], [N.fid('bt_ear_l'), ex - 9, ey - h + tw]);
  };
  const flag = (u, list) => {
    const k = K.out(K.k(u, 138, 146)), top = fy - round(26 * k), q = ((round(u * 0.25 / (Math.PI * 2) * CLOTH) % CLOTH) + CLOTH) % CLOTH;
    list.push(lyingAt(fx + 2, fy + 4, 2, NA >> 1, false), [N.fid('bt_pawdot'), fx + 1, fy - 1], [N.fid('bt_cloth' + q), fx + 2, top + 1], [N.fid('bt_pole' + (fy - top)), fx, top]);
  };
  small('bt_pawdot', 7, 6, 3, 3, () => { K.disc(3, 3, 2, '7'); D.px(1, 2, '1'); D.px(5, 2, '1'); });
  const CRL = [], CRX = [];
  for (let u = 0; u < CRN; u++) {
    const list = [];
    if (u >= 138) flag(u, list);
    if (u >= 124) ears(u, list);
    if (u >= 100) {
      const k = Math.min(1, (u - 100) / 10), y = -60 + (bt + 60) * k * k;
      if (u >= 110 && u < 124) { const f = u - 110; for (const sd of [1, -1]) for (let i = 2; i >= 0; i--) list.push(discAt(bx + sd * (38 + f * 1.5 + i * 4), bt + 44 - i * 3 - f * 0.3, 2 + (f >> 2) - i * 0.5, f < 7 ? 'E' : '8')); }
      list.push([BIG, bx - 36, round(y)]);
    }
    if (u > 70 && u < 128) for (let i = 5; i >= 0; i--) { const f = (u - 70 + i * 9) % 28, sd = i & 1 ? 1 : -1, x = TX + sd * (46 + f * 0.9), y = GY - 3 - f * 0.4; if (f < 24) list.push(discAt(x, y, 1 + f / 8, f < 12 ? 'E' : '8')); }
    for (let i = P.list.length - 1; i >= 0; i--) {   // (later bills in front)
      const b = P.list[i], k = (u - b.s) / b.d; if (k < 0 || k >= 1) continue;
      const kk = k * k, x = b.x + Math.sin(u * 0.2 + b.ph) * b.sw * (1 - k), y = -16 + (b.y + 16) * kk;
      list.push(flutterAt(x, y, u * 0.45 + b.ph, b.v, b.back));
    }
    const pf = pileAt(u); if (pf != null) list.push([pf, 0, 16]);   // (a full-screen frame: drawn at the screen's top)
    CRX.push(CRL.length / 3); for (const [f, x, y] of list) CRL.push(f, x, y + CY);
  }
  CRX.push(CRL.length / 3);
  arr('s16', 'BT_CR', CRL); arr('u16', 'BT_CRX', CRX); def('BT_CRN', CRN);
  // after CRN: the pile, the notice, the bills under the ears and the flag, the paw and the pole stand still
  { const l = []; flag(CRN, l); const fl2 = l; const e = []; ears(CRN, e);
    const keep = [fl2[0], fl2[1], fl2[3], e[0], e[1], [BIG, bx - 36, bt], [pileAt(CRN), 0, 16]];
    arr('s16', 'BT_CR_END', keep.flatMap(([f, x, y]) => [f, x, y + CY])); def('BT_CR_ENDN', keep.length);
    def('BT_EAR_LX', ex - 9); def('BT_EAR_RX', ex + 1); def('BT_EAR_Y', Math.round(ey - 10) + CY);
    def('BT_CLOTH_X', fx + 2); def('BT_CLOTH_Y', fy - 26 + 1 + CY); def('BT_CLOTH0', N.fid('bt_cloth0')); def('BT_CLOTHN', CLOTH); }
  console.log('between: avalanche', CRL.length / 3, 'placements,', pileF.size, 'piles');

  /* ================= CONTINUE? (screens.js drawContinue) ================= */
  const coYo = t => round((1 - K.out(K.k(t, 0, 18))) * 30);
  // the dim, the strings, the plaque with CONTINUE?, the floor, the censer and its ash, the rope: t 0..18 (then as at 18;
  // once the bills come the rope goes: bt_co_bgn)
  const coBack = (t, rope) => () => {
    const yo = coYo(t), OY = 16, px = 76, py = 34 - yo, pw = 168, ph = 74, g = gm();
    K.dim(320, 240, '1', Math.min(12, t / 1.5), OY, 240);
    g.floorStrip(yo);
    for (const rx of [px + 30, px + pw - 31]) D.rect(rx, OY, 1, py - OY, 'F');
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
    for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
    D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
    for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
    K.big('CONTINUE?', 160, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
    g.censer(CX, GY - 15 + yo, 0, false, 0, t);
    if (rope) { const ry = 120 - yo; for (let x = 70; x < 212; x += 2) D.px(x, ry + round(Math.sin((x - 70) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n'); }
  };
  // (the drop moves on even frames: the same picture twice, half the C ROM)
  { const bg = range(0, 18).map(t => (t & 1) && t < 18 ? null : full('bt_co_bg' + t, coBack(t, 1))); arr('u16', 'BT_CO_BG', bg.map((f, t) => f == null ? bg[t - 1] : f)); }
  full('bt_co_bgn', coBack(18, 0));
  arr('u8', 'BT_CO_YO', range(0, 18).map(t => coYo(t < 18 ? t & ~1 : t)));
  // Kurobane coming down as the plaque does (t 0..17: how far above his place)
  arr('u8', 'BT_CO_KDROP', range(0, 17).map(t => round((1 - K.out(K.k(t, 0, 18))) * 60)));
  def('BT_KX', KX); def('BT_KY', KY + CY);
  // YES: he flies off (yes 0..50: x, y offsets), the coin she flips (yes 0..17), the sparks (16..29)
  arr('s16', 'BT_CO_KOFF', range(0, 50).flatMap(y => { const kk = K.inn(K.k(y, 8, 50)); return [round(kk * 90), round(kk * 70)]; }));
  arr('u16', 'BT_CO_COIN', range(0, 17).map(y => full('bt_coin' + y, () => { const kk = y / 16, x = TX - 10 + (CX - TX + 10) * kk, yy = GY - 24 - Math.sin(kk * Math.PI) * 30 + kk * 6, w = Math.max(1, round(Math.abs(Math.cos(y * 0.6)) * 3)); D.rect(x - w, yy - 3, w * 2 + 1, 7, 'n'); D.rect(x - w, yy - 3, w * 2 + 1, 1, 'l'); if (w > 1) D.px(x, yy, 'o'); })));
  arr('u16', 'BT_CO_YSP', range(16, 29).map(y => full('bt_ysp' + y, () => { K.spark(CX, GY - 22, 3 - ((y - 16) >> 2), 'D', 'l'); K.spark(CX - 8, GY - 30, 2, 'l', 'm'); })));
  // the bills burning when she pays (each of the nine where it lies, 30 frames)
  // (one bill's burning, every other frame, put at each bill's place by the C code: BT_CO_BURNX)
  { const e = range(0, 14).map(h => full(`bt_burn${h * 2}`, () => gm().burning(TX + PRE[0], GY - 3, h * 2)));
    arr('u16', 'BT_CO_BURN', range(0, 29).map(f => e[f >> 1])); arr('s16', 'BT_CO_BURNX', PRE.map(p => p - PRE[0])); }
  // her sweat when the count is low (24 steps)
  arr('u16', 'BT_CO_SWEAT', range(0, 23).map(s => full('bt_sweat' + s, () => { const d = s / 24; D.rect(TX - 15, GY - 30 + d * 8, 2, 3, 'x'); D.px(TX - 15, GY - 31 + d * 8, '6'); })));
  def('BT_TX', TX); def('BT_GY', GY + CY);
  // the seconds: 0..9 on the plaque (drawn at the plaque's place for yo 0, pop 0; the C code moves it)
  range(0, 9).forEach(n => { const late = n <= 3;
    full('bt_co_d' + n, () => K.big(String(n), 160, 34 + 30, { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' })); });
  arr('u8', 'BT_CO_POP', range(0, 5).map(f => round((1 - f / 6) * 4)));   // (te % 60 < 6: the pop, as f < 0.1)
  // PAID! instead of the number, its letters bouncing on (yes from 4 + 2i over 8 frames)
  const PDS = { s: 4, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: 'D', ol: 'f', ol2: 'e', sh: '0', sd: 2 };
  [...'PAID!'].forEach((ch, i) => glyph('bt_co_pd' + i, ch, PDS));
  def('BT_CO_PDX', round(160 - K.w('PAID!', PDS) / 2)); def('BT_CO_PDY', 34 + 34 + CY);
  arr('s8', 'BT_CO_PDDROP', range(0, 8).map(j => round(-(1 - K.bounce(j / 8)) * 10)));
  // the incense stick (len 1..52, its foot at cy - 3), its glowing tip, the smoke's three puffs
  def('BT_CO_CX', CX); def('BT_CO_CY', GY - 15 + CY);
  range(1, 52).forEach(len => small('bt_co_stk' + len, 2, 52, 0, 52, () => { D.rect(0, 52 - len, 1, len, 'i'); D.rect(1, 52 - len, 1, len, 'j'); }));
  for (const b of [0, 1]) small('bt_co_tip' + b, 2, 3, 0, 1, () => { D.rect(0, 1, 2, 2, b ? 'p' : 'o'); D.px(0, 0, 'l'); });
  small('bt_co_sm0', 2, 1, 0, 0, () => D.rect(0, 0, 2, 1, '6')); small('bt_co_sm1', 1, 1, 0, 0, () => D.px(0, 0, '8')); small('bt_co_sm2', 1, 1, 0, 0, () => D.px(0, 0, '9'));
  // how many wisps of smoke as it dies down once the bills come (u 0..60: ceil(14 × (1 - u / 60)))
  arr('u8', 'BT_CO_SMOKEN', range(0, 60).map(u => { let n = 0; const s = Math.max(0, 1 - u / 60); for (let i = 0; i < 14 * s; i++) n++; return n; }));
  // the votive tablets: off, and on at 33 steps of their sway (sin(t / 7) × 1.5 × 0.05 rad)
  // turned by mapping each dot back into the upright picture (the fake canvas filled the turned rectangles with gaps, and
  // the black shadow under the tablet showed through them as dots, こあ2 2026-12-13)
  const turned = (fn, a, [px, py]) => { const up = draw(CY, fn); if (!a) return up; const o = img(320, 224), c = Math.cos(a), sn = Math.sin(a);
    for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) { const dx = x + 0.5 - px, dy = y + 0.5 - py, sx = Math.floor(c * dx + sn * dy + px), sy = Math.floor(-sn * dx + c * dy + py);
      if (sx >= 0 && sy >= 0 && sx < 320 && sy < 224) o.px[y][x] = up.px[sy][sx]; }
    return o; };
  const tabPic = (i, on, q) => turned(() => {
    const [w, x] = [['YES', 104], ['NO', 166]][i], ry = 120, sw = on ? q / 16 * 1.5 : 0, g = D.g;
    g.save(); g.translate(x, ry + 4);   // (drawn upright: tabPic turns the picture below)
    D.rect(-1, 0, 1, 4, 'F');
    const w2 = 40, h2 = 26, x2 = -w2 / 2, y2 = 4;
    D.rect(x2 + 2, y2 + 2, w2, h2, '0');
    D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
    D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
    D.text(w, 0, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
    if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
    g.restore();
  }, on ? q / 16 * 1.5 * 0.05 : 0, [[104, 166][i], 120 + 4 + CY]);
  const tabF = [];   // (the swing in steps of 2: half the C ROM)
  for (let i = 0; i < 2; i++) {
    const seen = new Map(), key = im => im.px.map(r => r.map(l => l || '.').join('')).join('');
    const off = tabPic(i, 0, 0); tabF.push(frame(`bt_co_tab${i}_off`, off));
    for (let q = -16; q <= 16; q++) { const im = tabPic(i, 1, q & ~1), k = key(im); if (!seen.has(k)) seen.set(k, frame(`bt_co_tab${i}_${q + 16}`, im)); tabF.push(seen.get(k)); }
  }
  arr('u16', 'BT_CO_TAB', tabF);   // [i * 34 + 0 off, 1 + q + 16 on]
  def('BT_CO_ARROWY', 120 + 16 + CY);

  /* ================= GAME OVER (screens.js drawOver) ================= */
  // the dim (12 → 13 after the bills, 0 → 13 without them): one full-screen frame for each step
  const goX = (sd, v) => { const kc = K.out(K.k(v, 0, 70)); return sd < 0 ? -190 + kc * 150 : 330 - kc * 180; };
  arr('u16', 'BT_GO_BGD', range(0, 13).map(lv => lv ? full(`bt_go_bg${lv}`, () => K.dim(320, 240, '1', lv, 16, 240)) : 0xFFFF));   // [lv]
  // the two banks of clouds (screens.js cloudBank → scenery.js nightCloud, こあ2 2026-12-13「ゲームオーバー時の雲もこういう
  //雲に」: heaped moonlit banks like stage 4's sunset, each row wavering a pixel, cloudRows) as one frame for each way
  // the rows stand: the waver's two waves (180 and 100 frames) repeat every 900, looked at every GO_WSTEP frames
  const MS = A.sb.MochiScenery, GO_WSTEP = 6, GO_H = 62;
  const goWv = (y, t, ph) => Math.round(Math.sin(y / 3.1 + t * Math.PI * 2 / 180 + ph) * 0.9 + Math.sin(y / 1.7 - t * Math.PI * 2 / 100 + ph) * 0.45);
  const bankT = {};
  for (const sd of [-1, 1]) {
    const cv = MS.nightCloud(204, GO_H, sd > 0 ? 11 : 23, ['1', '2', '3', '4'], -sd), ph = sd > 0 ? 0 : 2.3, vecs = [], idx = [];
    for (let t = 0; t < 900; t++) { const tq = t - t % GO_WSTEP, k = range(0, GO_H - 1).map(y => goWv(y, tq, ph)).join(','); let j = vecs.indexOf(k); if (j < 0) { j = vecs.length; vecs.push(k); } idx.push(j); }
    vecs.forEach((k, j) => { const o = k.split(',').map(Number);
      // (the frame's origin is the arcade's draw position: the bank's canvas sits at x - 12, y + 14 - its height)
      small(`bt_go_bank${sd < 0 ? 'l' : 'r'}${j}`, 206, GO_H, 13, GO_H - 14, g => { for (let y = 0; y < GO_H; y++) g.drawImage(cv, 0, y, 204, 1, 1 + o[y], y, 204, 1); }); });
    bankT[sd] = idx; console.log(`GAME OVER clouds (${sd < 0 ? 'left' : 'right'}): ${vecs.length} frames`);
  }
  arr('u8', 'BT_GO_BANKT', bankT[1]); arr('u8', 'BT_GO_BANKTL', bankT[-1]); def('BT_GO_BANKL0', N.fid('bt_go_bankl0')); def('BT_GO_BANKR0', N.fid('bt_go_bankr0'));
  arr('s16', 'BT_GO_XL', range(0, 70).map(v => round(goX(-1, v) * 16)));   // (Q4)
  arr('s16', 'BT_GO_XR', range(0, 70).map(v => round(goX(1, v) * 16)));
  def('BT_GO_YL', 140 + CY); def('BT_GO_YR', 144 + CY);   // (the right bank at 144, not 120: the King's eyes and grin above it, こあ2 2026-12-14)
  // the king rising (v 12..44: his y) and laughing
  arr('s16', 'BT_GO_KY', range(0, 44).map(v => round(124 - K.out(K.k(v, 12, 44)) * 108) + CY));
  small('bt_go_ha_m', 18, 9, 0, 0, () => D.text('HA', 0, 0, 'm', { sh: '1' })); small('bt_go_ha_n', 18, 9, 0, 0, () => D.text('HA', 0, 0, 'n', { sh: '1' }));
  // Kurobane landing beside the pile (v 20..50: x, y)
  arr('s16', 'BT_GO_KL', range(20, 50).flatMap(v => { const k = K.out(K.k(v, 20, 50)), px = 268, py = GY - 46; return [round(KX + (px - KX) * k), round(KY + (py - KY) * k - Math.sin(k * Math.PI) * 20) + CY]; }));
  // ...or flying in with the bills when there was no continue (u 0..23: his x)
  arr('s16', 'BT_GO_KIN', range(0, 23).map(u => round(KX + (1 - K.out(K.k(u, 0, 24))) * 90)));
  // the censer, cold, after the continue ran out
  full('bt_go_censer', () => gm().censer(CX, GY - 15, 0, false, 0, 0));
  // the King's square seal: slammed down as a ghost (half see-through) shrinking 1.5× → 1 over v 40..45, then the stone
  const SX = 104, SY = 84;
  for (let v = 40; v <= 45; v++) frame('bt_go_ghost' + (v - 40), halfIm(fullIm(() => {
    const k = K.k(v, 40, 46), sz = round(96 * (1 + (1 - k) * 0.5)), sx = SX - (sz >> 1), sy = SY - (sz >> 1);
    D.rect(sx + 3, sy + 3, sz, sz, '1'); D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); D.frame(sx + 5, sy + 5, sz - 10, sz - 10, 'D'); })));
  full('bt_go_stone', () => {
    const sz = 96, sx = SX - (sz >> 1), sy = SY - (sz >> 1);
    D.rect(sx + 3, sy + 3, sz, sz, '1'); D.rect(sx, sy, sz, sz, 'q'); D.frame(sx + 4, sy + 4, sz - 8, sz - 8, 'D'); D.frame(sx + 5, sy + 5, sz - 10, sz - 10, 'D');
    const r = K.rnd(41); for (let i = 0; i < 26; i++) { const e = r() * 4 | 0, p = r() * sz; D.px(e < 2 ? sx + p : e === 2 ? sx : sx + sz - 1, e === 0 ? sy : e === 1 ? sy + sz - 1 : sy + p, '1'); }
    const sty = { s: 3, fill: ['D'], ol: 'r', a: 'c' };
    K.big('GAME', SX, sy + 16, sty); K.big('OVER', SX, sy + 48, sty);
    D.rect(sx + 10, sy + 42, sz - 20, 1, 's');
  });
  // the ink splashed by the slam (v 46..56)
  arr('u16', 'BT_GO_INK', range(46, 56).map(v => full('bt_go_ink' + (v - 46), () => { const r2 = K.rnd(77), sp = K.out(K.k(v, 46, 56)), sz = 96;
    for (let i = 0; i < 16; i++) { const a = r2() * 6.3, d = sz * 0.56 + r2() * 22 * sp, s = 1 + (r2() * 3 | 0); D.rect(SX + Math.cos(a) * d, SY + Math.sin(a) * d, s, s, 'q'); } })));
  for (const b of [0, 1]) full('bt_go_debt' + b, () => D.text('THE DEBT REMAINS...', 160, 212, b ? 'E' : '8', { a: 'c', sh: '1' }));
  def('BT_GO_SCOREY', 224 + CY);
  // the shakes (the bills' notice landing u 110..121, the seal v 46..55)
  arr('s8', 'BT_SHK1', range(110, 121).map(u => round(((u & 1) ? 2 : -2) * (1 - (u - 110) / 12))));
  arr('s8', 'BT_SHK2', range(46, 55).map(v => round(((v & 1) ? 3 : -3) * (1 - (v - 46) / 10))));
  def('BT_CRT', CR);

  /* ================= STAGE CLEAR (screens.js drawClear) ================= */
  const CL = { y0: 40, y1: 196 };
  const clHw = t => round(140 * K.out(K.k(t, 24, 44))), clDim = t => round(9 * K.k(t, 10, 30));
  // the dim and the paper, t 25..44 (before: the dim alone, the stage card's cd_dim frames; after: as at 44)
  const clPD = [];
  for (let st = 0; st < 5; st++) for (let t = 25; t <= 44; t++) {   // (the washi's fibres alike on every stage: one set of frames)
    const hw = clHw(t);
    if (st > 0) { clPD.push(clPD[t - 25]); continue; }
    if (t & 1) { clPD.push(t === 25 ? 0xFFFF : clPD[t - 26]); continue; }   // (the paper opens on even frames)
    clPD.push(hw < 2 ? 0xFFFF : full(`bt_clpd${st}_${t}`, () => { K.dim(320, 240, '1', clDim(t), 16, 240); const g = gm(); g.scrollPaper(160 - hw, 160 + hw, CL.y0, CL.y1, 3); D.g.restore(); }));
  }
  arr('u16', 'BT_CL_PD', clPD);   // [stage * 20 + t - 25]
  arr('u8', 'BT_CL_HW', range(0, 44).map(clHw)); arr('u8', 'BT_CL_DIM', range(0, 30).map(clDim));
  small('bt_cl_roller', 16, CL.y1 - CL.y0 + 8, 0, 0, () => gm().scrollRollers(5, 5 + 300, 4, 4 + CL.y1 - CL.y0));
  def('BT_CL_ROLLER_Y', CL.y0 - 4 + CY);   // (the frame's top: the cap above the paper)
  // CLEAR!: each letter bouncing in on its own (the stage card's drop table CD_DROP: the same 18 px over 14 frames)
  const CLS = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 2 };
  [...'CLEAR!'].forEach((ch, i) => glyph('bt_cl_g' + i, ch, CLS));
  def('BT_CL_X0', round(160 - K.w('CLEAR!', CLS) / 2)); def('BT_CL_LY', CL.y0 + 29 + CY);
  def('BT_CL_TEXTY', CL.y0 + 19 + CY); def('BT_CL_PYY', CL.y0 + 62 + CY); def('BT_CL_KINGY', CL.y0 + 18 + CY);
  // the skewer of dango, t 56..80 (before: the bare stick), at the opened scroll (x0 20)
  range(0, 24).forEach(j => full('bt_cl_sk' + j, () => gm().skewer(20 + 52, CL.y0 + 80, j / 24, 2)));
  // the hop with the skewer (t >> 4 odd: -|round(sin(t / 5) × 3)|), 32 steps of t
  // the ledger: the stage's name, BONUS, and the red brush stroke through the name (8 frames as it is paid)
  const LX = 142, LY = CL.y0 + 62;
  for (let st = 0; st < 5; st++) {
    full('bt_cl_led' + st, () => { D.text(A.STAGES[st].name, LX, LY, 'F', { sh: false }); D.text('BONUS', LX, LY + 11, 'f', { sh: false }); });
    range(1, 8).forEach(j => full(`bt_cl_stroke${st}_${j}`, () => { const k = K.out(j / 8), w = round((D.tw(A.STAGES[st].name) + 6) * k); D.rect(LX - 3, LY + 3, w, 2, 'q'); D.rect(LX - 2, LY + 5, Math.max(0, w - 4), 1, 'r'); if (k >= 1) D.px(LX + w - 3, LY + 2, 'q'); }));
  }
  def('BT_CL_LEDY', LY + CY); def('BT_CL_SCOREY', CL.y0 + 117 + CY);
  // the soroban: its frame wiping on (t 91..104), and a rod for each digit 0..9 (put at its rod's x)
  const SB = { x: LX + 4, y: CL.y0 + 84, w: 98, h: 30 };
  const sbFrame = k => () => { const { x, y, w, h } = SB, by = y + 10, g = D.g;
    if (k < 1) { g.save(); g.beginPath(); g.rect(x, y, w * K.out(k), h); g.clip(); }
    D.rect(x + 2, y + 2, w, h, 'E'); D.rect(x, y, w, h, 'e'); D.rect(x + 2, y + 2, w - 4, h - 4, 'f'); D.rect(x, y, w, 1, 'c'); D.rect(x, by, w, 2, 'e'); D.rect(x, by, w, 1, 'c');
    if (k < 1) g.restore(); };
  arr('u16', 'BT_CL_SB', range(91, 104).map(t => full('bt_cl_sb' + t, sbFrame(K.k(t, 90, 104)))));   // [t - 91] (104: whole)
  arr('u8', 'BT_CL_SBW', range(91, 104).map(t => round(SB.w * K.out(K.k(t, 90, 104)))));
  range(0, 9).forEach(d => small('bt_cl_rod' + d, 8, SB.h, 3, 0, () => { const rx = 3, y = 0, h = SB.h, by = y + 10, five = d >= 5, a = d % 5;
    D.rect(rx, y + 2, 1, h - 4, 'F');
    const bead = (yy, on) => { D.rect(rx - 2, yy, 5, 1, on ? 'p' : 'c'); D.rect(rx - 3, yy + 1, 7, 1, on ? 'q' : 'd'); D.rect(rx - 2, yy + 2, 5, 1, on ? 'r' : 'e'); };
    bead(five ? by - 3 : y + 2, five);
    for (let j = 0; j < 4; j++) bead(j < a ? by + 2 + j * 3 : y + h - 2 - (4 - j) * 3, j < a);
    D.px(rx, by, 'm'); }));
  def('BT_CL_SBX', SB.x); def('BT_CL_SBY', SB.y + CY); def('BT_CL_ROD0', N.fid('bt_cl_rod0'));
  // the five debts of the round: each box off and paid (at the opened scroll), DEBTS, the seal's red square coming down
  const box = (i, on) => { const bx = 20 + 16 + i * 18, by = CL.y0 + 110;
    D.rect(bx, by, 14, 14, 'E'); D.frame(bx, by, 14, 14, 'F'); D.text(String(i + 1), bx + 7, by + 4, 'F', { a: 'c', sh: false });
    if (on) { D.rect(bx + 1, by + 1, 12, 12, 'q'); D.frame(bx + 2, by + 2, 10, 10, 'D'); D.px(bx + 1, by + 1, 'E'); D.px(bx + 12, by + 12, 'E'); D.text(String(i + 1), bx + 7, by + 4, 'D', { a: 'c', sh: false }); } };
  for (let i = 0; i < 5; i++) for (const on of [0, 1]) full(`bt_cl_box${i}_${on}`, () => box(i, on));
  full('bt_cl_debts', () => D.text('DEBTS', 20 + 16, CL.y0 + 101, 'F', { sh: false }));
  // ...and once all five stand: DEBTS with the boxes, n of them paid, as one frame (one call, not six: the souls want the time)
  range(0, 5).forEach(n => full('bt_cl_dall' + n, () => { D.text('DEBTS', 20 + 16, CL.y0 + 101, 'F', { sh: false }); for (let i = 0; i < 5; i++) box(i, i < n); }));
  range(0, 5).forEach(j => small('bt_cl_sq' + j, 28, 28, 14, 14, () => { const sz = round(14 + (1 - j / 6) * 12); for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) if (!((x + y) & 1)) D.px(14 - (sz >> 1) + x, 14 - (sz >> 1) + y, 'q'); }));
  def('BT_CL_BOXX', 20 + 16); def('BT_CL_BOXY', CL.y0 + 110 + CY);
  // the PAID seal slammed down over 6 frames (at the opened scroll: x1 = 300; half see-through until it lands)
  range(0, 6).forEach(j => { const im = fullIm(() => gm().sealRound(300 - 34, CL.y0 + 92, 16, ['PAID'], j / 6)); frame('bt_cl_seal' + j, j < 6 ? halfIm(im) : im); });
  // the gold flecks flying off it (f = t - clearT 6..29: 10 dots, x, y for each stage)
  arr('s16', 'BT_CL_BURST', range(0, 4).flatMap(st => range(6, 29).flatMap(f => { const k = (f - 6) / 24, r = K.rnd(st + 9), o = []; for (let i = 0; i < 10; i++) { const a = r() * 6.3, d = 18 + k * (16 + r() * 16); o.push(Math.floor(300 - 34 + Math.cos(a) * d), Math.floor(CL.y0 + 92 + Math.sin(a) * d) + CY); } return o; })));
  small('bt_px2m', 2, 2, 0, 0, () => D.rect(0, 0, 2, 2, 'm')); small('bt_px2l', 2, 2, 0, 0, () => D.rect(0, 0, 2, 2, 'l'));
  // the souls flying into the soroban (each over 22 frames: its ease, wobble and arc), and their faces
  { const sx = LX + 4 + 50, sy = CL.y0 + 98, fy = CL.y0 + 24, o = [];   // (x, y) of soul j & 63 at frame s of its flight
    for (let j = 0; j < 64; j++) for (let s = 0; s < 22; s++) { const k = s / 22, fx = 40 + (j * 73) % 240, e = k * k;
      o.push(round(fx + (sx - fx) * e + Math.sin(k * 6 + j) * 10 * (1 - k)), round(fy + (sy - fy) * e - Math.sin(k * Math.PI) * 18) + CY); }
    arr('s16', 'BT_SOUL_XY', o); }
  ['s', 'D', 'g'].forEach((c, i) => small('bt_soul' + i, 9, 9, 4, 4, () => { K.disc(4, 4, 4, 'F'); K.disc(4, 4, 3, c); D.px(3, 2, '7'); D.px(3, 4, '1'); D.px(5, 4, '1'); }));
  def('BT_SOUL_TR1', discF(1, '6')); def('BT_SOUL_TR2', discF(2, '5'));

  /* ================= THE END (screens.js drawTheEnd) ================= */
  // the night: the dim sky and the stars (7 steps of their twinkle) as the backdrop layer; the moon is a frame in front of
  // the fireworks
  const night = range(0, 6).map(ph => { pics.push(picOf(draw(CY, () => {
    D.rect(0, 0, 320, 240, '1'); K.dim(320, 240, '2', 8, 0, 120);
    for (let i = 0; i < 60; i++) { const x = (i * 97 + 13) % 320, y = (i * 61 + 7) % 240; if ((ph + i) % 7) D.px(x, y, i % 3 ? '3' : '5'); }
  }))); return pics.length - 1; });
  def('BT_NIGHT0', night[0]);
  full('bt_en_moon', () => { K.disc(160, 92, 66, '2'); K.disc(160, 92, 60, '3'); K.disc(160, 92, 54, 'E'); K.disc(158, 90, 52, 'D'); K.disc(150, 80, 10, 'E'); K.disc(184, 106, 7, 'E'); K.disc(176, 70, 5, 'E'); });
  // Pyon pounding: the mortar, the mochi (up / flat), the mallet with its handle (up / down), the sparks
  full('bt_en_usu', () => D.spr('usu', 142, 106, { s: 2 }));
  for (const hit of [0, 1]) {
    full('bt_en_mochi' + hit, () => D.spr(hit ? 'usu_mochi_flat' : 'usu_mochi', 148, 96, { s: 2 }));
    full('bt_en_kine' + hit, () => { const hx = 150, hy = hit ? 84 : 52;
      for (let i = 0; i <= 12; i++) { const u = i / 12; D.rect(round(134 + (hx + 6 - 134) * u), round(108 + (hy + 8 - 108) * u), 2, 2, i & 1 ? 'c' : 'd'); }
      D.spr('kine', hx - 8, hy, { s: 2 }); });
  }
  full('bt_en_spark', () => { K.spark(170, 98, 3, 'D', 'l'); K.spark(184, 92, 2, 'D', 'l'); });
  def('BT_EN_PYX', 104); def('BT_EN_PYY', 84 + CY);
  // the King chewing the first of it (his bite: a puff rising, 40 frames of 96)
  def('BT_EN_KINGX', 194); def('BT_EN_KINGY', 80 + CY);
  arr('u16', 'BT_EN_BITE', range(0, 39).map(f => full('bt_en_bite' + f, () => { K.disc(226, 78 - f * 0.4, 2 + (f > 20 ? 1 : 0), 'D'); D.px(225, 77 - f * 0.4, '7'); })));
  // the cast walking by on the clouds: a lantern on a pole for the wisp and the kasa
  small('bt_en_lantern', 9, 16, 4, 13, () => { D.rect(4, 3, 1, 10, 'F'); K.disc(4, 1, 3, 'p'); D.px(3, 0, 'l'); });
  // a golden cloud (put by its x, y) and the two petals
  small('bt_en_cloud', 64, 24, 8, 12, () => { const x = 8, y = 12; for (let k = 0; k < 4; k++) { const d = k === 1 || k === 2 ? 4 : 0; K.disc(x + k * 12, y - d, 7, 'n'); K.disc(x + k * 12 - 1, y - 2 - d, 5, 'm'); } D.rect(x - 6, y + 3, 48, 3, 'n'); });
  for (const v of [0, 1]) small('bt_en_pet' + v, 2, 2, 0, 0, () => { D.rect(0, 0, 2, 1, 's'); D.px(v, 1, 't'); });
  // the fireworks (screens.js firework): the rising spark, and the burst for each frame of it (f 16..79) as raw indices
  // (1..3 its three colours, 4 the flash) shown in one of five palettes; each burst's size comes from its own random
  small('bt_fw_rise', 1, 5, 0, 0, () => { D.rect(0, 0, 1, 3, 'l'); D.px(0, 4, 'n'); });
  const FWC = [['m', 'l', 'n'], ['p', 's', 'q'], ['x', '6', 'y'], ['g', 'B', 'h'], ['w', 's', 'u']];
  const fwPal = FWC.map(c => { const s = new Array(16).fill(null); s[1] = c[0]; s[2] = c[1]; s[3] = c[2]; s[4] = 'D'; for (let i = N.RESERVED; i < 255; i++) if (!N.pals[i]) { N.pals[i] = { slots: s, fixed: true }; return i; } throw new Error('out of palettes'); });
  arr('u8', 'BT_FW_PAL', fwPal);
  const FWR = [30, 36];   // (two sizes: 28 + r() × 10 rounded to the nearer)
  const IDX = { m: 1, l: 2, n: 3, D: 4 };   // (drawn in the first palette's letters, then turned into indices)
  // (C ROM: each burst's left half only, the C code draws it again mirrored for the right half; and every other frame)
  for (const [ri, R0] of FWR.entries()) for (let f = 16; f < 80; f += 2) {
    const k = (f - 16) / 64, W = 100, O = 50, cv = new FCanvas(W, W + 20), prev = D.use(cv.ctx);
    try {
      const cols = FWC[0], x = O, y = O;
      if (k < 0.08) K.disc(x, y, 6 - k * 50, 'D');
      const R = R0 * K.out(Math.min(1, k * 1.8)), droop = k * k * 18, n = 24;
      for (let i = 0; i < n; i++) {
        if (k > 0.62 && ((i + f) & 1)) continue;
        const a = i / n * Math.PI * 2, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R + droop, c = k < 0.35 ? cols[1] : k < 0.65 ? cols[0] : cols[2];
        D.rect(px, py, 2, 2, c);
        if (k < 0.55) { D.px(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78 + droop * 0.8, cols[0]); D.px(x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58 + droop * 0.6, cols[2]); }
        if (i % 3 === 0 && k < 0.8) D.px(x + Math.cos(a + 0.13) * R * 0.5, y + Math.sin(a + 0.13) * R * 0.5 + droop * 0.5, cols[1]);
      }
    } finally { D.use(prev); }
    // the left half and the middle column: 64 wide, the burst's middle at its x 63 (draw at x - 63; mirrored at x + 63... see between.c)
    const im = img(64, W + 20); for (let yy = 0; yy < W + 20; yy++) for (let xx = 0; xx < 64; xx++) { const sx = O - 63 + xx, l = sx >= 0 ? cv.get(sx, yy) : null; im.px[yy][xx] = l == null ? null : IDX[l]; }
    N.addFrame(`bt_fw${ri}_${f}`, im, -63, -O, 'idx');
  }
  def('BT_FW0', N.fid('bt_fw0_16')); def('BT_FW1', N.fid('bt_fw1_16'));
  // each firework's place, size and colours (j 0..63, then they come round): x, y, size, palette
  arr('s16', 'BT_FW', range(0, 63).flatMap(j => { const r = K.rnd(j * 31 + 5), side = j & 1, x = side ? 236 + r() * 70 : 14 + r() * 70, y = 26 + r() * 60, R = 28 + r() * 10;
    return [Math.floor(x), Math.floor(y) + CY, R < 33 ? 0 : 1, (j * 3) % 5]; }));
  // the scroll: the paper unrolling (hw by t 10..34), the rollers, THE END bouncing in, the thanks, the END seal
  const EN = { y0: 148, y1: 230 }, enHw = t => round(112 * K.out(K.k(t, 10, 34)));
  const enP = range(0, 34).map(t => { const hw = enHw(t); if (hw <= 2) return 0xFFFF;
    const nm = 'bt_en_p' + hw; const i = N.frames.findIndex(f => f.name === nm); if (i >= 0) return i;
    return full(nm, () => { gm().scrollPaper(160 - hw, 160 + hw, EN.y0, EN.y1, 7); D.g.restore(); }); });
  arr('u16', 'BT_EN_P', enP); arr('u8', 'BT_EN_HW', range(0, 34).map(enHw));
  small('bt_en_roller', 16, EN.y1 - EN.y0 + 8, 0, 0, () => gm().scrollRollers(5, 5 + 300, 4, 4 + EN.y1 - EN.y0));
  def('BT_EN_ROLLER_Y', EN.y0 - 4 + CY);
  const ENS = { s: 2, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: 'f', ol2: 'D', sh: 'E', sd: 1 };
  [...'THE END'].forEach((ch, i) => { if (ch !== ' ') glyph('bt_en_g' + i, ch, ENS); });
  def('BT_EN_X0', round(160 - K.w('THE END', ENS) / 2)); def('BT_EN_LY', EN.y0 + 20 + CY);
  arr('s8', 'BT_EN_DROP', range(0, 12).map(j => round(-(1 - K.bounce(j / 12)) * 12)));
  full('bt_en_thanks', () => D.text('THANK YOU FOR PLAYING!', 160, EN.y0 + 41, 'f', { a: 'c', sh: 'E' }));
  def('BT_EN_SCOREY', EN.y0 + 53 + CY);
  range(0, 6).forEach(j => { const im = fullIm(() => gm().sealRound(272 - 22, EN.y0 + 23, 12, ['END'], j / 6, -0.2)); frame('bt_en_seal' + j, j < 6 ? halfIm(im) : im); });
};
