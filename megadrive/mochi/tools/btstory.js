// PETTANTAN! (Mega Drive): CONTINUE? and GAME OVER as the arcade tells them since PR #6214 (bitbox/games/mochi/screens.js:
// Kurobane flicks a bill a second, the avalanche of bills, PAID!, the Mochi King rising behind the clouds). Called by
// tools/between.js, which gives it its tile store and planner (X).
//
// The Mega Drive's limits shape it:
//   - The play stays behind, dimmed by the VDP's shadow (draw.c bg_dim), so everything of the scene is high priority:
//     plane A cells and sprites. A low-priority sprite would be shadowed with the play.
//   - Plane A cannot put one picture behind another, so the lower half of the scene (the floor, the censer and its stick,
//     the rope and tablets, the bills lying about, the shadow, Tsukimi buried, the pile, her ears and the flag) is a
//     LAYERED canvas (draw.c lc_*): each layer is a set of pictures cut into cells, and a cell is put together at run time
//     from the layers' tiles that cover it, bottom up (a tile's colour 0 is clear). Every cell has one palette (P2 or P3)
//     for all that can ever cover it, so the layers' tiles of a cell are cut in it.
//   - What flies (Kurobane, the bills in the air, the notice, the dust, the letters) are sprites from banks of frames
//     loaded for each part of the scene (the count, YES, the crush, GAME OVER), each frame at a VRAM place fixed here.
'use strict';
module.exports = function (X) {
  const { A, D, K, FCanvas, pic, cutCell, tileRefP, near, SL, range, save, PREV, plan, pics, setYoff } = X;
  const SC = A.scr, ART = SC.art(), { TX, GY, CX, KX, KY, CR, NA, PRE } = SC;
  const P = SC.pileOf(7);
  const out = { c: '', h: '' };
  const round = Math.round;
  const def = (k, v) => { if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error(k + ' is ' + v); v = round(v); } out.h += `#define ${k} ${v}\n`; };
  const arr = (type, name, a) => { a = a.map(v => { if (!Number.isFinite(v)) throw new Error(name + ' has ' + v); return round(v); });
    const lim = { u8: [0, 255], s8: [-128, 127], u16: [0, 65535], s16: [-32768, 32767] }[type]; if (lim && a.some(v => v < lim[0] || v > lim[1])) throw new Error(name + ' out of ' + type);
    out.c += `const ${type} ${name}[${a.length}] = {${a.join(',')}};\n`; out.h += `extern const ${type} ${name}[${a.length}];\n`; };
  const YO = 16;   // the arcade's screen y of the Mega Drive's top line
  const YOS = range(0, 18).map(t => round((1 - K.out(K.k(t, 0, 18))) * 30 / 8) * 8);   // (BT_CO_YO: the drop-in in whole cells)
  const gm = S => { const g = Object.create(A.G); g.S = S || {}; return g; };

  /* ================= the layered canvas ================= */
  const LC = { cx: 0, cy: 12, cw: 40, ch: 13 };   // (the floor runs the screen's width)
  const NC = LC.cw * LC.ch;
  const layers = [];   // { name, pics: [FCanvas | null], seq: bool }
  const layer = (name, pics) => { const L = { name, pics }; layers.push(L); return L; };
  // the pieces, each drawn alone (in the arcade's coordinates) as the arcade draws them
  const preA = i => (i * 5 + 3) % 3 === 0 ? 0 : (i * 5 + 3) % 3 === 1 ? NA - 1 : NA >> 1;
  const L_BASE = layer('base', [pic(g => { gm().floorStrip(0); gm().censer(CX, GY - 15, 0, false, 0, 0); })]);
  // the stick: len 1..52, its tip glowing ('p' / 'o') or not
  const stickPic = (len, em) => pic(() => { const cx = CX, cy = GY - 15; if (!len) return; D.rect(cx, cy - 3 - len, 1, len, 'i'); D.rect(cx + 1, cy - 3 - len, 1, len, 'j'); const tip = cy - 4 - len; if (em) { D.rect(cx, tip, 2, 2, em === 1 ? 'p' : 'o'); D.px(cx, tip - 1, 'l'); } });
  const L_STICK = layer('stick', [null].concat(...range(1, 52).map(len => [0, 1, 2].map(em => stickPic(len, em)))));   // pic 1 + (len - 1) * 3 + em
  const ry = 120;
  const rope = () => { for (let x = 70; x < 212; x += 2) D.px(x, ry + round(Math.sin((x - 70) / 142 * Math.PI) * 4), (x >> 1) & 1 ? 'm' : 'n'); };
  const tab = (i, on, ph) => {
    const [w, x] = [['YES', 104], ['NO', 166]][i], sw = on ? Math.sin(ph / 7) * 1.5 : 0, G2 = D.g;
    G2.save(); G2.translate(x, ry + 4); G2.rotate(sw * 0.05);
    D.rect(-1, 0, 1, 4, 'F');
    const w2 = 40, h2 = 26, x2 = -w2 / 2, y2 = 4;
    D.rect(x2 + 2, y2 + 2, w2, h2, '0');
    D.rect(x2 + 4, y2, w2 - 8, 1, on ? 'b' : 'd'); D.rect(x2 + 2, y2 + 1, w2 - 4, 1, on ? 'b' : 'd'); D.rect(x2, y2 + 2, w2, h2 - 2, on ? 'b' : 'd');
    D.rect(x2 + 2, y2 + 4, w2 - 4, h2 - 6, on ? 'a' : 'c'); D.rect(x2, y2 + h2 - 1, w2, 1, 'f');
    D.text(w, 0, y2 + 11, on ? 'q' : 'e', { a: 'c', sh: false });
    if (on) D.rect(x2 + 4, y2 + 6, 3, 3, 'q');
    G2.restore();
  };
  // the rope and both tablets in one layer (the chosen one swings every frame: one layer, so its cells need no merging):
  // pic 0: none, 1: both off (YES), 2 + ph: YES chosen, 46 + ph: NO chosen (ph = t mod 44)
  const L_TABS = layer('tabs', [null, pic(() => { rope(); tab(0, false, 0); tab(1, false, 0); })].concat(...[0, 1].map(c => range(0, 43).map(ph => pic(() => { rope(); tab(0, c === 0, ph); tab(1, c === 1, ph); })))));
  // the bills flicked during the count lying on the floor: those of [a, b) (pic a * 10 + b); burning ones are drawn as
  // the arcade's burning() draws them (face 0, the middle angle): a layer under the others (lower i burn first)
  const preIx = (a, b) => a * 10 + b;
  const prePic = (a, b, burn) => a >= b ? null : pic(() => { for (let i = a; i < b; i++) SC.lying(TX + PRE[i], GY - 3, burn ? 0 : i & 3, burn ? NA >> 1 : preA(i), false); });
  const L_BURN = layer('burn', range(0, 99).map(k => { const a = (k / 10) | 0, b = k % 10; return a <= b ? prePic(a, b, true) : null; }));
  const L_PRE = layer('pre', range(0, 99).map(k => { const a = (k / 10) | 0, b = k % 10; return a <= b ? prePic(a, b, false) : null; }));
  // the shadow spreading under her as the bills come: pic u - 24 for u 25..44 (then 20)
  const L_SHAD = layer('shad', [null].concat(range(25, 44).map(u => pic(() => SC.shadowAt(TX, GY - 1, Math.min(58, (u - 24) * 3), 4, Math.min(10, (u - 24) / 2))))));
  const L_PY = layer('py', [null, pic(() => D.spr('py_ouch', TX - 16, GY - 32, { s: 2 }))]);
  // the pile: one picture for each set of landed bills (the frames u they change at: BT_LC_PILEU)
  const pileKeys = [], pileU = [];
  { let last = '';
    for (let u = 0; u <= CR; u++) { const key = P.list.map(b => u >= b.s + b.d ? 1 : 0).join(''); if (key !== last) { pileKeys.push(key); pileU.push(u); last = key; } } }
  const L_PILE = layer('pile', pileKeys.map(key => key.indexOf('1') < 0 ? null : pic(() => P.list.forEach((b, i) => { if (key[i] === '1') SC.lying(b.x, b.y, b.v, b.a, b.back); }))));
  // her ears (rising u 124..132, then twitching) with the two bills over them; the flag (rising 138..146, waving)
  const ex = TX + 22, ey = P.surf(ex) + 2, fx = TX + 46, fy = P.surf(fx + 4) + 2;
  const earsPic = (h, tw) => pic(() => {
    const s = A.SPR.py_stand, rows = Array.isArray(s) ? s : s.trim().split(/\s+/);
    const ear = (x0, dx, dy) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) { const l = rows[y >> 1][x0 + (x >> 1)]; if (l !== '.') D.px(dx + x, dy + y, l); } };
    ear(4, ex - 9, ey - h + tw); ear(9, ex + 1, ey - h);
    SC.lying(ex - 4, ey + 3, 1, 2, false); SC.lying(ex + 6, ey + 4, 3, NA - 3, false);
  });
  const L_EARS = layer('ears', [null].concat(range(0, 10).map(h => earsPic(h, 0)), [earsPic(10, 2)]));   // pic 1 + h; 12: twitched
  const CLOTH = 25;   // (the arcade's wave: u * 0.25 rad, a turn in 25.1 frames)
  const flagPic = (h, q) => pic(() => {
    const top = fy - h; if (h > 0) { D.rect(fx, top, 1, fy - top, 'F'); D.rect(fx + 1, top, 1, fy - top, 'e'); }
    const wv = q / CLOTH * Math.PI * 2; for (let x = 0; x < 13; x++) { const dy = round(Math.sin(wv - x * 0.6) * 1.5 * x / 12); D.rect(fx + 2 + x, top + 1 + dy, 1, 8, x === 12 ? '8' : 'D'); D.px(fx + 2 + x, top + 9 + dy, '8'); }
    K.disc(fx + 1, fy - 1, 2, '7'); D.px(fx - 1, fy - 2, '1'); D.px(fx + 3, fy - 2, '1');
    SC.lying(fx + 2, fy + 4, 2, NA >> 1, false);
  });
  const flagH = u => round(26 * K.out(K.k(u, 138, 146)));
  const flagQ = u => ((round(u * 0.25 / (Math.PI * 2) * CLOTH) % CLOTH) + CLOTH) % CLOTH;
  const FLAGS = [], flagIx = new Map();
  const flagAdd = (h, q) => { const k = h + ',' + q; if (!flagIx.has(k)) { flagIx.set(k, FLAGS.length + 1); FLAGS.push(flagPic(h, q)); } };
  for (let u = 138; u < 138 + 8 + CLOTH; u++) flagAdd(flagH(u), flagQ(u));
  for (let q = 0; q < CLOTH; q++) flagAdd(26, q);
  const L_FLAG = layer('flag', [null].concat(FLAGS));
  // (the pictures of a layer that is not drawn in the Mega Drive's view of the scene are left out by cutting)

  // every cell's palette: the one of P2 / P3 that suits best all that can ever be in it
  const cellPal = new Array(NC).fill(0);
  { const err = new Array(NC).fill(null).map(() => [0, 0]);
    for (const L of layers) for (const cv of L.pics) if (cv) for (let c = 0; c < NC; c++) {
      const x0 = (LC.cx + c % LC.cw) * 8, y0 = (LC.cy + ((c / LC.cw) | 0)) * 8 + YO;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = cv.get(x0 + x, y0 + y); if (l == null) continue; for (let p = 0; p < 2; p++) err[c][p] += near(l, SL[p])[1]; }
    }
    err.forEach((e, c) => { cellPal[c] = e[1] < e[0] ? 1 : 0; }); }
  // the layers' pictures as cells: for each picture the cells it covers (cell, tile ref)
  const used = new Array(NC).fill(false);
  const cutPic = cv => { const o = []; if (!cv) return o; for (let c = 0; c < NC; c++) { const x0 = (LC.cx + c % LC.cw) * 8, y0 = (LC.cy + ((c / LC.cw) | 0)) * 8 + YO; const w = cutCell(cv, x0, y0, cellPal[c]); if (w) { o.push(c, tileRefP(w, cellPal[c])); o.raw = o.raw || {}; o.raw[c] = w; used[c] = true; } } return o; };
  for (const L of layers) L.cells = L.pics.map(cutPic);
  // the VRAM slots: only the cells that ever hold something
  const slot = new Array(NC).fill(0xFFFF); let nslot = 0; used.forEach((u, c) => { if (u) slot[c] = nslot++; });
  console.log('layered canvas: cells used', nslot, 'of', NC, layers.map(L => L.name + ' ' + L.pics.length).join(', '));


  /* ================= the sprites ================= */
  // a frame: the picture cut into hardware sprites of up to 4 × 4 cells (each in the palette that suits it), put by its
  // origin (the arcade's draw position at ox, oy in the picture)
  const SS = { tiles: [], frames: [], parts: [], fid: new Map() };
  const sframe = (name, w, h, ox, oy, fn, blk) => {
    const B = blk || 4;
    const cv = new FCanvas(w, h), prev = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(prev); }
    let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cv.get(x, y) != null) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const f = { name, parts: [], tiles: 0 };
    if (x1 >= 0) {
      const tw = Math.ceil((x1 - x0 + 1) / 8), th = Math.ceil((y1 - y0 + 1) / 8);
      for (let c = 0; c < tw; c += B) for (let r = 0; r < th; r += B) {
        const pw = Math.min(B, tw - c), ph = Math.min(B, th - r); let any = false;
        for (let y = 0; y < ph * 8 && !any; y++) for (let x = 0; x < pw * 8; x++) if (cv.get(x0 + c * 8 + x, y0 + r * 8 + y) != null) { any = true; break; }
        if (!any) continue;
        let best = 0, be = 1e18; for (let p = 0; p < 2; p++) { let e = 0; for (let y = 0; y < ph * 8; y++) for (let x = 0; x < pw * 8; x++) { const l = cv.get(x0 + c * 8 + x, y0 + r * 8 + y); if (l != null) e += near(l, SL[p])[1]; } if (e < be) { be = e; best = p; } }
        const t = []; for (let cx = 0; cx < pw; cx++) for (let cy = 0; cy < ph; cy++) t.push(cutCell(cv, x0 + (c + cx) * 8, y0 + (r + cy) * 8, best) || [0, 0, 0, 0, 0, 0, 0, 0]);
        f.parts.push({ dx: x0 - ox + c * 8, dy: y0 - oy + r * 8, w: pw, h: ph, pal: best, t });
        f.tiles += pw * ph;
      }
    }
    SS.fid.set(name, SS.frames.length); SS.frames.push(f); return f;
  };
  const sprAt = (name, s, flip) => g => D.spr(name, 0, 0, { s, flip });
  const K2 = (n, flip) => sframe('kt_' + n, 48, 48, 0, 0, sprAt('tg_' + n, 2, true), 2), P2f = (id, n, flip) => sframe(id, 32, 32, 0, 0, sprAt(n, 2, flip), 2);
  const banks = {};
  const bank = (b, f) => { (banks[b] = banks[b] || []).push(f); return f; };
  // Kurobane at twice his size facing left; Tsukimi at twice hers
  for (const n of ['fly0', 'fly1']) bank('count', K2(n));
  for (const n of ['stand', 'blink']) bank('count', P2f('py_' + n, 'py_' + n));
  bank('count', K2('throw'));
  // the seconds on the plaque: a sprite over the bare plaque (its pop and shake are only moves), the current one's tiles
  // at VT_DIG (draw.c dg_put)
  const DIGS = [];
  for (let n = 0; n <= 9; n++) { const late = n <= 3, sty = { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' };
    const cv = K.glyph(String(n), sty), f = sframe('dig' + n, cv.width, cv.height, 0, 0, g => g.drawImage(cv, 0, 0)); f.need = 0; let rel = 0; f.t0 = SS.tiles.length / 8;
    for (const p of f.parts) { p.v = rel; rel += p.w * p.h; p.t.forEach(t => SS.tiles.push(...t)); } f.nt = rel; if (rel > 60) throw new Error('digit ' + n + ': ' + rel + ' tiles');
    DIGS.push(f); f.x = round(160 - K.w(String(n), sty) / 2) - K.pad(sty); f.y = 34 + 30 - K.pad(sty) - YO; }
  // the bills tumbling: 5 faces (4 fronts, the back) at heights HS (the arcade's 1..15, squashed by the turn)
  const HS = [1, 3, 5, 7, 9, 11, 13, 15];
  for (let v = 0; v < 5; v++) for (const h of HS) (v < 4 ? f => bank('count', f) : f => f)(sframe(`fl${v}_${h}`, 12, 16, 0, 0, g => g.drawImage(v < 4 ? ART.flat[v] : ART.flatBack, 0, 0, 12, h)));
  bank('count', sframe('sweat', 2, 4, 0, 1, () => { D.rect(0, 1, 2, 3, 'x'); D.px(0, 0, '6'); }));
  // YES and the crush share VRAM (one or the other comes after the count), loaded in the order they are needed (draw.c
  // shows a frame once its tiles are up: BT_SS_NEED); Kurobane angry is first in both, so it gets the same place in both
  const KA = K2('angry');
  const bubF = (w, c) => sframe('bub_' + w.replace(/\W/g, ''), D.tw(w) + 12, 18, 0, 4, () => SC.bubble(0, 4, w, c));
  const PAID_STY = { s: 4, fill: ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: 'D', ol: 'f', ol2: 'e', sh: '0', sd: 2, a: 'c' };
  const PAID_PAD = K.pad(PAID_STY), PAID_X0 = round(160 - K.w('PAID!', PAID_STY) / 2), PAID_XS = [];
  bank('yes', KA); bank('yes', P2f('py_fan', 'py_fan', true));
  for (let w = 1; w <= 3; w++) bank('yes', sframe('coin' + w, 8, 8, 4, 3, () => { const x = 4, y = 3; D.rect(x - w, y - 3, w * 2 + 1, 7, 'n'); D.rect(x - w, y - 3, w * 2 + 1, 1, 'l'); if (w > 1) D.px(x, y, 'o'); }));
  bank('yes', bubF('TCH!', 'f'));
  // PAID! in big letters bouncing in (the arcade's K.big, s 4), each letter a frame
  { let x = PAID_X0; 'PAID!'.split('').forEach((ch, i) => { const cv = K.glyph(ch, PAID_STY); PAID_XS.push(x - PAID_PAD); x += 8 * PAID_STY.s; bank('yes', sframe('paid' + i, cv.width, cv.height, 0, 0, g => g.drawImage(cv, 0, 0))); }); }
  for (let r = 0; r <= 3; r++) bank('yes', sframe('spark' + r, 16, 16, 8, 8, () => K.spark(8, 8, r, 'D', 'l')));
  bank('yes', sframe('spark2b', 16, 16, 8, 8, () => K.spark(8, 8, 2, 'l', 'm')));
  for (let f = 0; f < 14; f += 2) bank('yes', sframe('flame' + f, 16, 16, 8, 14, () => { const x = 8, y = 14, r = K.rnd(x * 13 + (f >> 1)); for (let i = 0; i < 6; i++) D.rect(x - 6 + r() * 12, y - 2 - r() * (4 + f * 0.6), 1, 2, r() < 0.5 ? 'n' : r() < 0.5 ? 'm' : 'p'); }));
  for (let f = 14; f < 30; f += 2) bank('yes', sframe('ash' + f, 16, 24, 8, 21, () => { const x = 8, y = 21, k = (f - 14) / 16; for (let i = 0; i < 5; i++) D.px(x - 5 + i * 2.5 + Math.sin(f / 3 + i) * 2, y - k * (8 + i * 3), k < 0.5 ? '8' : '9'); D.rect(x - 4, y + 1, 9, 1, '9'); }));
  bank('yes', P2f('py_cheer', 'py_cheer'));
  // the crush
  bank('crush', KA); bank('crush', bubF('PAY UP!', 'q')); bank('crush', P2f('py_ouch', 'py_ouch'));
  for (const h of HS) bank('crush', SS.frames[SS.fid.get(`fl4_${h}`)]);
  bank('crush', K2('idle0'));
  for (const r8 of [8, 12, 16, 20, 24, 28, 32, 36, 40]) for (const c of ['E', '8']) bank('crush', sframe(`dust${r8}${c}`, 13, 13, 6, 6, () => K.disc(6, 6, r8 / 8, c)));
  bank('crush', sframe('pastdue', 74, 50, 0, 0, g => g.drawImage(ART.big, 0, 0)));
  bank('crush', bubF('HAW!', 'f'));

  // a bill tumbling at (x, y), its face turned by ph: [frame, x, y] (the arcade's flutter, to the nearest height made)
  const flutterAt = (x, y, ph, v, back) => {
    const c = Math.cos(ph), h = Math.max(1, round(Math.abs(c) * 15)), f = (c < 0) !== !!back ? 4 : v;
    let hq = HS[0]; for (const q of HS) if (Math.abs(q - h) < Math.abs(hq - h)) hq = q;
    return [SS.fid.get(`fl${f}_${hq}`), round(x - 6), round(y - hq / 2) - YO];
  };
  const discAt = (x, y, r, c) => { const r8 = Math.min(40, Math.max(8, round(r * 2) * 4)); return [SS.fid.get(`dust${r8}${c}`), round(x) - 6, round(y) - 6 - YO]; };
  // the avalanche, for each frame u of it: the sprites (front first: dust, the notice and its dust, the bills in the air)
  const CRL = [], CRX = [];
  const bx = TX - 26, bt = P.surf(bx) - 36;
  for (let u = 0; u < CR + 30; u++) {
    const list = [];
    if (u >= 100) {
      if (u >= 110 && u < 124) { const f = u - 110; for (const sd of [1, -1]) for (let i = 2; i >= 0; i--) list.push(discAt(bx + sd * (38 + f * 1.5 + i * 4), bt + 44 - i * 3 - f * 0.3, 2 + (f >> 2) - i * 0.5, f < 7 ? 'E' : '8')); }
      const k = Math.min(1, (u - 100) / 10); list.push([SS.fid.get('pastdue'), bx - 36, round(-60 + (bt + 60) * k * k) - YO]);
    }
    if (u > 70 && u < 128) for (let i = 5; i >= 0; i--) { const f = (u - 70 + i * 9) % 28, sd = i & 1 ? 1 : -1; if (f < 24) list.push(discAt(TX + sd * (46 + f * 0.9), GY - 3 - f * 0.4, 1 + f / 8, f < 12 ? 'E' : '8')); }
    for (let i = P.list.length - 1; i >= 0; i--) { const b = P.list[i], k = (u - b.s) / b.d; if (k < 0 || k >= 1) continue;
      list.push(flutterAt(b.x + Math.sin(u * 0.2 + b.ph) * b.sw * (1 - k), -16 + (b.y + 16) * k * k, u * 0.45 + b.ph, b.v, b.back)); }
    CRX.push(CRL.length / 3); for (const e of list) CRL.push(...e);
  }
  CRX.push(CRL.length / 3);
  const PL_MAX = 66;   // the plaque's plan (BT_CO_POOL: what it has on screen at once)
  /* ================= the plaque (a plan: it drops in whole cells, then stands) and its digit ================= */
  const plaquePic = (t, o) => pic(() => {
    const OY = 16, yo = o.yo != null ? o.yo : round((1 - K.out(K.k(t, 0, 18))) * 30 / 8) * 8;
    const px = 76, py = 34 - yo, pw = 168, ph = 74;
    for (const rx of [px + 30, px + pw - 31]) D.rect(rx, OY, 1, py - OY, 'F');
    D.rect(px + 3, py + 3, pw, ph, '0'); D.rect(px, py, pw, ph, 'e'); D.rect(px + 2, py + 2, pw - 4, ph - 4, 'd'); D.rect(px + 4, py + 4, pw - 8, ph - 8, 'c');
    for (let i = 0; i < 7; i++) D.rect(px + 8 + ((i * 41) % (pw - 40)), py + 10 + i * 8, 14 + (i * 5) % 12, 1, 'd');
    D.rect(px, py, pw, 1, 'b'); D.rect(px, py + ph - 1, pw, 1, 'f');
    for (const [nx, ny] of [[px + 6, py + 6], [px + pw - 7, py + 6], [px + 6, py + ph - 7], [px + pw - 7, py + ph - 7]]) { D.rect(nx - 1, ny - 1, 3, 3, 'n'); D.px(nx - 1, ny - 1, 'l'); }
    K.big('CONTINUE?', 160, py + 9, { s: 2, fill: ['D', 'D', 'a', 'a', 'G', 'b', 'b'], ol: 'f', sh: 'e', sd: 1, a: 'c' });
    if (o.n != null) { const pop = o.pop || 0, late = o.n <= 3;
      K.big(String(o.n), 160 + (o.shake || 0), py + 30 - pop, { s: 5, fill: late ? ['p', 'p', 'q', 'q', 'q', 'r', 'r'] : ['l', 'l', 'm', 'm', 'n', 'n', 'o'], hi: late ? 't' : 'D', ol: 'f', ol2: late ? 'D' : 'e', sh: '0', sd: 2, a: 'c' }); }
  });
  setYoff(YO);
  const DG = { x: 15, y: 5, w: 10, h: 6 };
  const PL_PLAQUE = plan('plaque', { cx: 9, cy: 2, cw: 23, ch: 14, times: range(0, 18), draw: t => plaquePic(t, {}), pool: [0, PL_MAX], B: 24, tUp: -11 });
  setYoff(0);
  def('BT_DG_X', DG.x); def('BT_DG_Y', DG.y); def('BT_DG_W', DG.w); def('BT_DG_H', DG.h);
  const PLANS = [PL_PLAQUE], STREAMS = PL_PLAQUE.rs;

  /* ================= VRAM: where every sprite part lives ================= */
  // Chunks of VRAM the scene's sprites may use while the play is kept under the shadow (draw.c): what the plan and the
  // layered canvas leave of the overlay's pool, the end of the sprites' cache (the HUD's frames keep its first 36 cells),
  // the window plane's unused rows, and the gaps after the sprite table and the line scroll table.
  const VT_TEXT = 704, VT_LC = VT_TEXT + PL_MAX, DIGN = Math.max(...DIGS.map(f => f.nt)); let VT_DIG = 0;
  if (VT_LC + nslot > 1200) throw new Error('the layered canvas runs past the overlay pool');
  const CHUNKS = [[VT_LC + nslot, 1200], [1236, 1536]];   // (the window's spare rows and the gaps by the sprite table are the play's swaying tiles')
  const pkey = p => p.pal + '/' + p.w + 'x' + p.h + '/' + p.t.map(t => t.join(',')).join('|');
    const upl = {};            // bank -> runs [first tile in BT_SS_TILES, VRAM, count]
  const alloc = (free, n) => { for (const c of free) if (c[1] - c[0] >= n) { const v = c[0]; c[0] += n; return v; } throw new Error('scene sprites: no room for ' + n + ' tiles'); };
  const placeBanks = (names, free, known) => {
    const m = new Map(known);
    for (const b of names) { upl[b] = []; for (const f of banks[b]) { let need = 0; for (const p of f.parts) { const k = pkey(p); if (m.has(k)) { const e = m.get(k); if (p.v != null && p.v !== e.v) throw new Error(f.name + ': two places'); p.v = e.v; if (e.b === b) need = Math.max(need, e.ri + 1); continue; }
      const v = alloc(free, p.w * p.h), t0 = SS.tiles.length / 8; p.t.forEach(t => SS.tiles.push(...t)); m.set(k, { v, b, ri: upl[b].length }); if (p.v != null && p.v !== v) throw new Error(f.name + ': not at the same place in both banks'); p.v = v; upl[b].push([t0, v, p.w * p.h]); need = upl[b].length; }
      if (f.need == null || b !== 'count') f.need = (b === 'count' ? 0 : 0x8000) | need;
      if (b === 'crush' && f === KA) VT_DIG = alloc(free, DIGN); } }   // (the seconds: after Kurobane angry, in the crush's VRAM; YES's covers it, PAID! replaces them)
    return m;
  };
  const free0 = CHUNKS.map(c => c.slice());
  const mCount = placeBanks(['count'], free0, []);
  const freeY = free0.map(c => c.slice()), freeC = free0.map(c => c.slice());
  placeBanks(['yes'], freeY, mCount); placeBanks(['crush'], freeC, mCount);
  for (const b in upl) console.log('bank', b, 'tiles', upl[b].reduce((a, r) => a + r[2], 0), 'free after:', (b === 'count' ? free0 : b === 'yes' ? freeY : freeC).map(c => c[1] - c[0]).join(' '));

  /* ================= output ================= */
  // the sprite tiles, the frames (first part, parts) and the parts (dx, dy, size, attribute with VRAM and palette)
  out.c += `const u32 BT_SS_TILES[${SS.tiles.length}] = {${SS.tiles.map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',')}};\n`; out.h += `extern const u32 BT_SS_TILES[];\n`;
  { const fr = [], pt = []; for (const f of SS.frames) { fr.push(pt.length / 4, f.parts.length); for (const p of f.parts) pt.push(p.dx, p.dy, ((p.w - 1) << 2 | (p.h - 1)) << 8, 0x8000 | ((2 + p.pal) << 13) | (p.v || 0)); }
    arr('u16', 'BT_SS_FR', fr); arr('s16', 'BT_SS_PT', pt.map(v => v > 32767 ? v - 65536 : v)); }
  SS.frames.forEach((f, i) => def('SS_' + f.name.toUpperCase(), i));
  arr('u16', 'BT_SS_NEED', SS.frames.map(f => f.need == null ? 0 : f.need));   // runs of its bank (0x8000: YES's or the crush's) that must be up
  for (const b of ['count', 'yes', 'crush']) arr('u16', 'BT_SSU_' + b.toUpperCase(), upl[b].flat().concat([0xFFFF]));
  arr('s16', 'BT_SS_PAID_X', PAID_XS); arr('u16', 'BT_DIG', [].concat(...DIGS.map(f => [SS.fid.get(f.name), f.t0, f.nt, f.x, f.y]))); def('SS_DIG0', SS.fid.get('dig0')); def('BT_SS_PAID_Y', 34 + 34 - PAID_PAD - YO);
  // the scene's motions, as the arcade computes them
  for (const w of ['TCH!', 'PAY UP!', 'HAW!']) def('BT_BUBX_' + w.replace(/\W/g, ''), 310 - D.tw(w) - 10);
  def('BT_BUBY', KY + 54 - YO);
  def('KT_X', KX); def('KT_Y', KY - YO); def('CO_CX', CX); def('CO_TX', TX); def('CO_GY', GY - YO); arr('s8', 'BT_PRE_DX', PRE);
  arr('s8', 'BT_K_DROP', range(0, 18).map(t => round((1 - K.out(K.k(t, 0, 18))) * 60)));           // Kurobane swooping in
  arr('s16', 'BT_K_OFF', [].concat(...range(0, 50).map(y => { const kk = K.inn(K.k(y, 8, 50)); return [round(KX + kk * 90), round(KY - kk * 70) - YO]; })));   // YES: off in a huff
  arr('s16', 'BT_COIN', [].concat(...range(0, 17).map(y => { const kk = y / 16, x = TX - 10 + (CX - TX + 10) * kk, yy = GY - 24 - Math.sin(kk * Math.PI) * 30 + kk * 6, w = Math.max(1, round(Math.abs(Math.cos(y * 0.6)) * 3));
    return [SS.fid.get('coin' + w), round(x), round(yy) - YO]; })));
  arr('s8', 'BT_PD_DROP', range(0, 8).map(j => round(-(1 - K.bounce(j / 8)) * 10)));             // PAID!'s letters bouncing in
  arr('s8', 'BT_SHK', range(110, 121).map(u => round(((u & 1) ? 2 : -2) * (1 - (u - 110) / 12))));   // the thud of PAST DUE
  arr('u8', 'BT_LC_EARS', range(124, 132).map(u => round(10 * K.out(K.k(u, 124, 132)))));

  // the layered canvas: each cell's slot (0xFFFF: never used) and palette; the layers' pictures (cell, tile ref pairs)
  { const nl = new Array(NC).fill(0); for (const L of layers) { const any = new Set(); for (const cs2 of L.cells) for (let j = 0; j < cs2.length; j += 2) any.add(cs2[j]); for (const c of any) nl[c]++; }
    arr('u8', 'BT_LC_ONE', nl.map(n => n === 1 ? 1 : 0)); console.log('layered canvas: cells of one layer', nl.filter(n => n === 1).length, 'of', nl.filter(n => n).length);   // (a cell only one layer ever covers: its tile straight from the layer)
    // the cells several layers cover: their own index (each layer's tile of it kept in RAM, draw.c), and their layers'
    // tiles in a store of their own with each tile's mask (the pixels it covers, inverted: no mask work at run time)
    const MI = new Array(NC).fill(0xFF); let nmi = 0; nl.forEach((n, c) => { if (n > 1) MI[c] = nmi++; });
    if (nmi > 255) throw new Error('too many shared cells');
    arr('u8', 'BT_LC_MI', MI); def('BT_LC_NMI', nmi);
    const MT = [], mtIx = new Map();
    for (const L of layers) for (const cs2 of L.cells) for (let j = 0; j < cs2.length; j += 2) { const c = cs2[j]; if (MI[c] === 0xFF) continue;
      const w = cs2.raw[c], k = w.join(','); if (!mtIx.has(k)) { mtIx.set(k, MT.length / 16); const m = w.map(v => { let r = 0; for (let x = 0; x < 8; x++) if ((v >>> (x * 4)) & 15) r |= 15 << (x * 4); return (~r) >>> 0; }); MT.push(...w, ...m); }
      cs2[j + 1] = mtIx.get(k); }
    out.c += `const u32 BT_LC_MT[${MT.length}] = {${MT.map(v => '0x' + (v >>> 0).toString(16).padStart(8, '0')).join(',')}};\n`; out.h += `extern const u32 BT_LC_MT[];\n`;
    { const O = []; for (let i = 0; i < MT.length; i += 16) { let z = 1; for (let k = 8; k < 16; k++) if (MT[i + k]) z = 0; O.push(z); } arr('u8', 'BT_LC_OPQ', O); console.log('shared tiles opaque', O.filter(x => x).length, 'of', O.length); }   // (an opaque tile hides the layers under it)
    console.log('layered canvas: shared cells', nmi, 'their tiles', MT.length / 16); }
  arr('u16', 'BT_LC_SLOT', slot); arr('u16', 'BT_LC_VA', range(0, NC - 1).map(c => 0xC000 + ((LC.cy + ((c / LC.cw) | 0)) * 64 + LC.cx + c % LC.cw) * 2));   // (a cell's plane A address)
  arr('u16', 'BT_LC_W', slot.map((v, c) => v === 0xFFFF ? 0 : 0x8000 | ((2 + cellPal[c]) << 13) | (VT_LC + v)));   // (a cell's map word)
  arr('u8', 'BT_LC_PAL', cellPal.map(p => 2 + p));
  { const D2 = [], IX = [], LB = []; for (const L of layers) { LB.push(IX.length); for (const cells of L.cells) { IX.push(D2.length); D2.push(cells.length / 2, ...cells.map((v, j) => j & 1 ? v & 0x1FFF : v)); } }
    IX.push(D2.length);
    arr('u16', 'BT_LC_D', D2); arr('u16', 'BT_LC_IX', IX); arr('u16', 'BT_LC_LB', LB); }
  layers.forEach((L, i) => def('LC_' + L.name.toUpperCase(), i)); def('LC_N', layers.length);
  def('BT_LC_CX', LC.cx); def('BT_LC_CY', LC.cy); def('BT_LC_CW', LC.cw); def('BT_LC_CH', LC.ch); def('BT_LC_NC', NC); def('BT_LC_NSLOT', nslot);
  def('VT_LC', VT_LC); def('VT_DIG', VT_DIG); def('VT_DIGN', DIGN); def('BT_CO_POOL', PL_MAX);
  // the drop-in (t 11..20: deterministic, the count's first seconds: cs is 0, nothing pressed yet): the cells' map words
  // as a plan of map runs (draw.c pl_run; 0 = the play's own cell), the floor's part rising d cells, the rope and the
  // tablets (lc rows 0..6, x < 28) coming down d cells
  { const T0 = 11, ev = [], W = c => 0x8000 | ((2 + cellPal[c]) << 13) | (VT_LC + slot[c]);
    const cov = t => { const on = new Set(), add = (L, k) => { const cs2 = L.cells[k]; for (let j = 0; j < cs2.length; j += 2) on.add(cs2[j]); };
      const len = round(52 * Math.max(0, 1 - t / 600)); add(L_BASE, 0); if (len) add(L_STICK, 1 + (len - 1) * 3 + ((t >> 2) & 1 ? 1 : 2)); add(L_TABS, 2 + (t < T0 + 18 ? 0 : (t - T0 - 18) % 44)); return on; };   // (the tablet swings once it has landed)
    let prev = new Map();
    for (let tt = 0; tt <= 10; tt++) {   // (the floor's part a frame behind the tablets: the plaque's frames have their own map words)
      const dd = YOS[tt] >> 3, du = YOS[Math.max(0, tt - 1)] >> 3, on = cov(T0 + tt), cur = new Map();
      for (let r = 8; r < 28; r++) for (let x = 0; x < 40; x++) {
        const dl = r - LC.cy + dd, ul = r - LC.cy - du; let w = 0;
        if (x < 28 && dl >= 0 && dl <= 6 && on.has(dl * 40 + x)) w = W(dl * 40 + x);
        else if (ul >= (x < 28 ? 7 : 0) && ul < LC.ch && on.has(ul * 40 + x)) w = W(ul * 40 + x);
        if (w) cur.set(r * 40 + x, w);
      }
      const runs = [];
      for (let r = 8; r < 28; r++) { let run = null;
        for (let x = 0; x < 40; x++) { const k = r * 40 + x, a2 = prev.get(k) || 0, b2 = cur.get(k) || 0;
          if (a2 !== b2) { if (run && x - run.x - run.w.length <= 2) { while (run.x + run.w.length < x) run.w.push(cur.get(r * 40 + run.x + run.w.length) || 0); run.w.push(b2); } else { run = { r, x, w: [b2] }; runs.push(run); } } } }
      if (runs.length) { ev.push(tt, 0, runs.length); for (const q of runs) ev.push((q.r << 8) | q.x, q.w.length, ...q.w.map(v => v ? (v - 704) & 0xFFFF : 0)); }
      prev = cur;
    }
    ev.push(0x7FFF); arr('u16', 'BT_LCDROP_PL', ev);
    // the tablet swinging on a step (ph to ph + 1): the cells that change
    const TD = [], TDX = [];
    for (let c = 0; c < 2; c++) for (let ph = 0; ph < 44; ph++) { const A2 = L_TABS.cells[2 + c * 44 + ph], B2 = L_TABS.cells[2 + c * 44 + (ph + 1) % 44], m = new Map(), o = [];
      for (let j = 0; j < A2.length; j += 2) m.set(A2[j], A2[j + 1]);
      const seen = new Set(), nb = new Map(); for (let j = 0; j < B2.length; j += 2) { seen.add(B2[j]); nb.set(B2[j], B2[j + 1] & 0x1FFF); if (m.get(B2[j]) !== B2[j + 1]) o.push(B2[j]); }
      for (const k of m.keys()) if (!seen.has(k)) o.push(k);
      TDX.push(TD.length); TD.push(o.length); for (const k of o.sort((x, y) => x - y)) TD.push(k, nb.has(k) ? nb.get(k) : 0xFFFF); }
    arr('u16', 'BT_LC_TD', TD); arr('u16', 'BT_LC_TDX', TDX);
    // every layer's step from picture k to k + 1: (cell, tile in k, tile in k + 1), so a layer moving on by one (the
    // pile taking its next bill, the shadow spreading, the incense's tip blinking) touches only what changes
    const ST = [], STX = [];
    for (const L of layers) for (let k = 0; k < L.cells.length; k++) { STX.push(ST.length); if (k + 1 >= L.cells.length) { ST.push(0); continue; }
      const A2 = L.cells[k], B2 = L.cells[k + 1], ma = new Map(), mb = new Map(); for (let j = 0; j < A2.length; j += 2) ma.set(A2[j], A2[j + 1] & 0x1FFF); for (let j = 0; j < B2.length; j += 2) mb.set(B2[j], B2[j + 1] & 0x1FFF);
      const cs3 = [...new Set([...ma.keys(), ...mb.keys()])].sort((x, y) => x - y).filter(c => ma.get(c) !== mb.get(c));
      ST.push(cs3.length); for (const c of cs3) ST.push(c, ma.has(c) ? ma.get(c) : 0xFFFF, mb.has(c) ? mb.get(c) : 0xFFFF); }
    arr('u16', 'BT_LC_ST', ST); arr('u16', 'BT_LC_STX', STX); console.log('layer steps', ST.length * 2, 'bytes');
    console.log('drop plan', ev.length * 2, 'bytes; tablet steps change at most', Math.max(...TDX.map(i => TD[i])), 'cells'); }
  arr('u8', 'BT_LC_PILEU', pileU); def('BT_LC_PILEN', pileU.length);
  arr('u8', 'BT_LC_FLAG', range(138, 145).map(u => flagIx.get(flagH(u) + ',' + flagQ(u)))); arr('u8', 'BT_LC_FLAGQ', range(0, CLOTH - 1).map(q => flagIx.get('26,' + q))); def('BT_LC_CLOTH', CLOTH);

  // the bills Kurobane flicks during the count: each one's flight (34 frames: frame, x, y) — then it lies (layer pre)
  { const o = []; PRE.forEach((p, i) => range(0, 33).forEach(st => { const kk = st / 34, sx = KX + 6, sy = KY + 30, ex2 = TX + p, ey2 = GY - 3;
      const x = sx + (ex2 - sx) * kk, y = sy + (ey2 - sy) * kk - Math.sin(kk * Math.PI) * 26; o.push(...flutterAt(x, y, ((i + 1) * 60 + st) * 0.35 + i, i & 3, false)); }));
    arr('s16', 'BT_PRE_FLY', o); }

  arr('s16', 'BT_CR', CRL); arr('u16', 'BT_CRX', CRX);
  // the avalanche's hardware sprites ready made (y, size, attribute, x; +128, off-screen ones left out): copied as they are
  { const H = [], HX = [], N0 = [], N1 = [];
    for (let u = 0; u < CRX.length - 1; u++) { HX.push(H.length / 4); let n0 = 0, n1 = 0;
      for (let j = CRX[u]; j < CRX[u + 1]; j++) { const f = SS.frames[CRL[j * 3]], nd = f.need == null ? 0 : f.need;
        if (nd & 0x8000) n1 = Math.max(n1, nd & 0x7FFF); else n0 = Math.max(n0, nd);
        for (const p of f.parts) { const hx = CRL[j * 3 + 1] + p.dx + 128, hy = CRL[j * 3 + 2] + p.dy + 128;
          if (hx <= 96 + 3 || hx >= 448 - 3 || hy <= 96 + 3 || hy >= 352 - 3) continue;
          H.push(hy, ((p.w - 1) << 2 | (p.h - 1)) << 8, 0x8000 | ((2 + p.pal) << 13) | (p.v || 0), hx); } }
      N0.push(n0); N1.push(n1); }
    HX.push(H.length / 4);
    arr('u16', 'BT_CRH', H); arr('u16', 'BT_CRHX', HX); arr('u8', 'BT_CRN0', N0); arr('u8', 'BT_CRN1', N1); } def('BT_CRN', CRX.length - 1); def('BT_PASTDUE_X', bx - 36); def('BT_PASTDUE_Y', bt - YO);
  { let mx = 0, mu = 0, ml = 0, mlu = 0; for (let u = 0; u < CRX.length - 1; u++) { let n = 0; const line = new Array(240).fill(0);
      for (let j = CRX[u]; j < CRX[u + 1]; j++) { const f = SS.frames[CRL[j * 3]]; for (const p of f.parts) { n++; const y0 = CRL[j * 3 + 2] + p.dy; for (let y = Math.max(0, y0); y < Math.min(224, y0 + p.h * 8); y++) line[y]++; } }
      if (n > mx) { mx = n; mu = u; } const l = Math.max(...line); if (l > ml) { ml = l; mlu = u; } }
    console.log('avalanche: hardware sprites at most', mx, 'at u', mu, '; on a line', ml, 'at u', mlu); }
  console.log('btstory: sprite tiles', SS.tiles.length / 8, 'frames', SS.frames.length);
  return { out, LC, layers, nslot, slot, cellPal, PLANS, STREAMS };
};
