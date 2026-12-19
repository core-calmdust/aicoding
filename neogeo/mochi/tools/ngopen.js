// PETTANTAN! (NEOGEO): the opening's four moving scenes (bitbox/games/mochi/game.js openArt and palace, 60 fps since
// #6232/#6276), recorded frame by frame for the 68000 to play back. Called by tools/ngart3.js.
//   - the still parts (the palace, the moon, the village, the stars that twinkle, the contract's lower roller) are the
//     backdrop layer: a picture for t = 0, then for every frame the tiles that changed (OP_DT)
//   - everything that moves (Tsukimi, the king, the mochi, the lanterns, the words that pop in, the dango souls, the
//     sparks and dust) is drawn alone, cut to its box and kept as a frame (alike pictures share one frame); for every
//     frame the list of (frame, x, y) to put up (OP_ST). The king's zoom (2× → 3.4×) is one frame at 3.43× that the
//     chip shrinks (spr_frame_zoom): 46 pictures of him would have cost some 2,800 tiles
// openRec below is openArt with each drawing call marked as backdrop (R.bg) or mover (R.mv); the bake checks that the
// two put together give the arcade's own picture at every frame (a warning names the frames that do not). The Mega
// Drive's megadrive/mochi/tools/mdopen.js has a copy of it too: when openArt changes, change both.
// Translucent things: the chip has no blending, so a fade shows while it is over half (the fake canvas's rule); the
// dango souls' glow (40 %) is a checker dither.
'use strict';
const { FCanvas } = require('../../../megadrive/mochi/tools/mdart.js');
module.exports = function (X) {
  const { N, D, A, G, K, img, game, pics, picOf } = X;
  const SDY = -14, CUT = 170, ZMAX = 3.43;
  const OPENING = A.consts.OPENING, JA = A.consts.JA;
  const BB = A.sb.BB;

  /* ---- openArt, each call marked ---- */
  // R.bg(fn): backdrop; R.mv(fn): one mover; R.zoom(name, x, y, s): the king at a scale (shrunk by the chip)
  const lan = {};
  function lantern(red) {
    const key = red ? 'r' : 'n';
    if (!lan[key]) { const c = A.sb.document.createElement('canvas'); c.width = 20; c.height = 32; const pv = D.use(c.getContext('2d')); D.rect(9, 0, 1, 14, '9'); K.disc(9, 20, 8, red ? 'p' : 'q'); K.disc(7, 18, 3, red ? 't' : 'p'); D.rect(5, 12, 9, 2, '1'); D.rect(5, 27, 9, 2, '1'); D.use(pv); lan[key] = c; }
    return lan[key];
  }
  function palace(R, t, red) {
    R.bg(() => {
      D.rect(0, 0, 320, 150, red ? 'r' : '1'); K.dith(0, 0, 320, 150, red ? 'q' : '2', 4, 0);
      for (let i = 0; i < 5; i++) { const x = 8 + i * 72; D.rect(x, 10, 14, 140, red ? 'q' : '3'); D.rect(x + 2, 10, 3, 140, red ? 'p' : '4'); D.rect(x - 3, 10, 20, 6, 'e'); D.rect(x - 3, 140, 20, 10, 'e'); }
      D.rect(0, 0, 320, 10, 'f'); D.rect(0, 8, 320, 2, 'e');
    });
    // the lanterns swing in the backdrop (changed tiles every few frames: as sprites their 8 columns cost the V-blank more)
    const lc = lantern(red);
    R.bg(() => { for (let i = 0; i < 4; i++) { const x = 44 + i * 72, a = Math.sin(t / 30 + i) * 0.09; const g = D.g; g.save(); g.translate(x + 0.5, 10); g.rotate(a); g.drawImage(lc, -9.5, 0); g.restore(); } });
    R.bg(() => { D.rect(0, 150, 320, 18, 'f'); for (let x = 0; x < 320; x += 24) D.rect(x, 150, 1, 18, 'e'); });
  }
  function openRec(sc, t, R) {
    const C = K, kf = (t >> 4) & 1;
    if (sc === 0) {   // bite
      palace(R, t, false);
      R.bg(() => { C.disc(160, -10, 60, '4'); C.dith(0, 0, 320, 150, '0', 3, 0);
        D.rect(190, 136, 60, 14, 'e'); D.rect(186, 132, 68, 5, 'd'); D.rect(196, 140, 6, 10, 'f'); D.rect(238, 140, 6, 10, 'f'); });
      const wob = t >= 90 ? C.swing(t - 90, 14, 24) : 0;
      const fm = BB.sprCanvas('fullmoon'), fs = 3 * (1 + wob * 0.06);
      R.mv(() => C.zspr('fullmoon', 196 + fm.width * 1.5 - fm.width * fs / 2, 84 + fm.height * 3 - fm.height * fs, fs));
      const sneak = C.k(t, 0, 72), e = sneak * sneak * (3 - 2 * sneak), x = 20 + e * 140, step = Math.abs(Math.sin(t / 12 * Math.PI)) * 3 * (1 - C.k(t, 60, 72));
      if (t < 72) R.mv(() => D.spr('py_run' + (Math.floor(t / 6) & 3), x, 104 - step, { s: 3 }));
      else if (t < 90) { const look = t < 80 ? 0 : 1; R.mv(() => D.spr(t >= 84 && t < 88 ? 'py_blink' : 'py_stand', 160, 104 + C.bob(t, 18, 1), { s: 3, flip: look })); }
      else { const h = t < 106 ? Math.sin(C.k(t, 90, 106) * Math.PI) * 14 : Math.abs(Math.sin((t - 106) / 10 * Math.PI)) * 2; R.mv(() => D.spr(t < 106 ? 'py_jump' : 'py_cheer', 160, 104 - h, { s: 3 })); }
      R.mv(() => C.ftext('TIPTOE...', x + 24, 92 + C.bob(t, 24, 2), '6', t, 6, 70, { a: 'c', sh: '1' }));
      if (t >= 74 && t < 92) R.mv(() => C.pop('?', 184, 94, '7', t - 74, 18, { s: 2, sh: '1' }));
      if (t >= 90) R.mv(() => { const g = D.g; g.fillStyle = BB.PAL['0']; for (const [bx, by, r] of [[200, 100, 7], [205, 92, 5], [200, 110, 5]]) { g.beginPath(); g.arc(bx, by, r * C.out(C.k(t, 90, 96)), 0, 7); g.fill(); } });
      if (t >= 90 && t < 140) {
        R.mv(() => C.pop('CHOMP!', 200, 66, 'm', t - 90, 50, { s: 2, sh: '1', rise: 10 }));
        for (let i = 0; i < 6; i++) { const q = t - 90, a = 1 - C.k(q, 20, 40); R.mv(() => C.alpha(a, () => D.rect(196 + Math.cos(i) * q * 1.2, 100 + Math.sin(i * 2) * q * 0.7 + q * q * 0.02, 2, 2, '7'))); }
      }
      if (t > 136) R.mv(() => C.pop('NOM NOM', 176, 84 + C.bob(t, 30, 2), '7', t - 136, 0, { sh: '1', squash: 1 }));
      return;
    }
    if (sc === 1) {   // king
      const red = t > 6; palace(R, t, red);
      R.mv(() => C.alpha(1 - C.k(t, 2, 22), () => D.rect(0, 0, 320, 150, 't')));
      const drop = C.bounce(C.k(t, 6, 30)), zoom = 2 + C.out(C.k(t, 60, 130)) * 1.4 + Math.sin(t / 40) * 0.03 * C.k(t, 130, 160);
      const ky = -100 + drop * 120 + (zoom - 2) * 6 + (t > 30 ? Math.sin(t / 22) * 1.5 : 0);
      R.zoom('king' + kf, 160 - 16 * zoom, ky, zoom);
      if (t >= 28 && t < 60) { R.mv(() => C.pop('THOOM!', 160, 134, 'D', t - 28, 32, { s: 2, sh: '1' })); for (let i = 0; i < 10; i++) { const q = t - 28; R.mv(() => C.alpha(1 - C.k(q, 12, 26), () => D.rect(100 + i * 12 + (i - 4.5) * q * 0.6, 146 - q * (1.4 + (i & 1) * 0.8) + q * q * 0.04, 4, 3, 'e'))); } }
      const tr = Math.sin(t * 1.3) * (t < 40 ? 1.5 : 0.8);
      R.mv(() => D.spr('py_ouch', 30 + tr, 112, { s: 2 }));
      if (t > 30) { const d = ((t - 30) % 40) / 40; R.mv(() => C.alpha(1 - d, () => D.rect(62, 116 + d * 10, 3, 3, 'D'))); R.mv(() => C.alpha(1 - d, () => D.rect(67, 120 + d * 12, 2, 2, 'D'))); }
      if (t > 50) R.mv(() => C.pop('GULP', 46, 102 + C.bob(t, 36, 2), '7', t - 50, 0, { sh: '1' }));
      return;
    }
    if (sc === 2) {   // deal
      R.bg(() => { D.rect(0, 0, 320, 150, '1');
        for (let i = 0; i < 40; i++) C.alpha(C.pulse(t + i * 23, 90 + (i % 5) * 17, 0.2), () => D.px((i * 97 + 13) % 320, (i * 61 + 7) % 90, i % 6 ? '2' : '3'));
        C.disc(250, 40, 30, 'r'); C.disc(250, 40, 26, 'q'); });
      R.mv(() => C.zspr('king' + kf, 186, 2 + Math.sin(t / 28) * 2, 2));
      R.bg(() => { for (let i = 0; i < 6; i++) { const x = i * 56 - 4, h = 16 + (i * 7) % 8; D.rect(x, 150 - h, 44, h, '2'); for (let k = 0; k < 54; k++) D.rect(x - 5 + k, 150 - h - Math.round(Math.min(k, 54 - k) * 0.3), 1, Math.round(Math.min(k, 54 - k) * 0.3) + 1, '2'); D.rect(x + 16, 150 - h + 5, 5, 5, 'm'); } });
      const yk = ['tanuki0', 'wisp0', 'kasa0', 'oni0', 'daruma0'];
      const ground = () => D.rect(0, 150, 320, 18, '1');   // (drawn last: the yokai's feet go under it as they bob)
      yk.forEach((n, i) => { const x = 20 + i * 52, bob = C.bob(t, 40, 2, i * 0.23); R.mv(() => D.spr(n, x, (n === 'oni0' ? 118 : 134) - bob), ground); });
      for (let i = 0; i < 5; i++) {
        const q = ((t + i * 30) % 150) / 150, sx = 28 + i * 52, ex = 214, ey = 52, x = sx + (ex - sx) * q, y = 128 - q * 76 - Math.sin(q * Math.PI) * 30 + Math.sin(q * 12 + i) * 2;
        // (the arcade draws both in one C.alpha(a): the glow's own alpha 0.4 is set absolutely and D.spr then puts the alpha
        //  back to 1, so the dango never fades and the glow is at 0.4 while a > 0 — here a checker dither)
        if (t > i * 20) { const a = Math.min(1, q * 8, (1 - q) * 6); if (a > 0) { R.mv(() => D.spr('glow', x - 6, y - 6), 'glow'); R.mv(() => C.zspr('dango_p', x - 4, y - 8, 1)); } }
      }
      if (t > 60) R.mv(() => C.pop('HEH HEH HEH', 218, 76 + C.bob(t, 32, 2), 'p', t - 60, 0, { sh: '1', squash: 1 }));
      R.bg(() => D.rect(0, 150, 320, 18, '1'));
      return;
    }
    if (sc === 3) {   // sign
      palace(R, t, true); R.bg(() => C.dith(0, 0, 320, 150, '0', 6, 0));
      const un = C.out(C.k(t, 0, 30)), ch = Math.round(36 * 2 * un);
      // the rollers and the ink pad are backdrop (the rollers lie over the contract's edges: the contract takes their dots)
      const rollers = () => { D.rect(120, 64, 104, 8, 'c'); D.rect(120, 64, 104, 2, 'G'); D.rect(120, 70 + ch - 2, 104, 6, 'c'); };
      R.mv(() => { const g = D.g; g.save(); g.beginPath(); g.rect(124, 70, 96, ch); g.clip(); D.spr('contract', 124, 70, { s: 2 }); g.restore(); }, rollers);
      R.bg(rollers);
      R.mv(() => D.spr('tg_idle' + kf, 250, 96 + C.bob(t, 34, 2), { s: 2, flip: true }));
      R.bg(() => { D.rect(236, 128, 14, 6, '1'); D.rect(237, 129, 12, 4, 'q'); });
      if (t > 40 && t < 112) R.mv(() => C.alpha(C.fa(t, 40, 112, 10) * C.pulse(t, 40, 0.55), () => D.text('PRESS HERE!', 274, 84 + C.bob(t, 40, 2), '7', { a: 'c', sh: '1' })));
      const r = C.k(t, 60, 116), reach = r * r * (3 - 2 * r), px = 60 + reach * 40, hes = t > 60 && t < 116 ? Math.abs(Math.sin((t - 60) / 14 * Math.PI)) * 2 : 0;
      R.mv(() => D.spr(t < 116 ? 'py_stand' : 'py_sad', px, 112 - hes + (t >= 116 && (t - 116) % 28 < 6 ? 1 : 0), { s: 2 }));
      if (t > 70 && t < 112) R.mv(() => C.ftext('GULP...', px + 16, 98, '7', t, 70, 112, { a: 'c', sh: '1' }));
      if (t >= 108 && t < 120) { const k = C.k(t, 108, 120); R.mv(() => D.spr('paw', 186 + k * 2, 118 - (1 - k * k) * 44, { s: 2 })); }
      if (t >= 120) { const sq = C.swing(t - 120, 10, 12); R.mv(() => D.spr('paw', 188, 118 + sq * 2, { s: 2 })); if (t < 152) { R.mv(() => C.pop('STAMP!', 196, 100, 'p', t - 120, 32, { s: 2, sh: '1', rise: 8 })); R.mv(() => C.alpha(1 - C.k(t, 136, 152), () => C.ring(198, 128, 6 + (t - 120) * 1.2, 'p'))); } }
      if (t > 150) { for (let i = 0; i < 6; i++) { const a = t / 10 + i; R.mv(() => D.px(172 + Math.cos(a) * 54, 106 + Math.sin(a) * 40, 'p')); } R.mv(() => C.pop('KA-KAAA!', 274, 86 + C.bob(t, 30, 2), 'p', t - 150, 0, { sh: '1', squash: 1 })); }
    }
  }

  /* ---- the record ---- */
  const W = 320, H = 240;
  const cv = new FCanvas(W, H);
  const paint = fn => { cv.buf.fill(null); const pv = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(pv); } };
  const fkeys = new Map();   // crop picture -> frame
  function crop(dither) {   // the canvas's drawn box (above the text box), as a picture; null if empty
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < CUT; y++) for (let x = 0; x < W; x++) { let c = cv.buf[y * W + x]; if (c == null) continue; if (dither && ((x + y) & 1)) { cv.buf[y * W + x] = null; continue; } if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const im = img(x1 - x0 + 1, y1 - y0 + 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) im.px[y - y0][x - x0] = cv.buf[y * W + x];
    return { im, x: x0, y: y0 + SDY };
  }
  const frameOf = (im, opt) => { const key = im.w + 'x' + im.h + ':' + im.px.map(r => r.map(l => l || '.').join('')).join('/');
    let f = fkeys.get(key); if (f == null) { f = N.addFrame('op_' + fkeys.size, im, 0, 0, null, opt); fkeys.set(key, f); } return f; };
  // the king at ZMAX, for the chip to shrink: whole columns (none of their tiles left out, so every column shrinks alike)
  const zf = {};
  const zoomFrame = name => { if (zf[name] == null) { const s = A.sb.BB.sprCanvas(name), w = Math.ceil(s.width * ZMAX), h = Math.ceil(s.height * ZMAX), c = new FCanvas(w, h), pv = D.use(c.ctx); try { K.zspr(name, 0, 0, ZMAX); } finally { D.use(pv); }
    const im = img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) im.px[y][x] = c.get(x, y); zf[name] = { f: N.addFrame('op_z_' + name, im, 0, 0, null, { whole: true }), w, h }; } return zf[name]; };

  const lines = (sc, lang) => lang === 'ja' ? JA[OPENING[sc].sc] : OPENING[sc].l;
  // a panel lasts its phrase of the opening's song (src/story.c OP_NG_T: 379 frames in every language), and a few to spare
  const TMAX = [0, 1, 2, 3].map(() => 379 + 2);
  const out = { pic: [], dc: [], dt: [], st: [], T: TMAX };
  const ret = { pic: out.pic };
  let bad = [], mism = [];
  const MAXD = 72;   // tiles a frame changes at most (the rest wait a frame: only the king's hall turning red, under the flash)
  for (let sc = 0; sc < 4; sc++) {
    const g = game('en', { mode: 'opening', sp: sc, t: 0, shake: 0, ec: 0, frame: 0 });
    let shown = null; const dcSet = new Map(), dts = [], sts = [];
    for (let t = 0; t <= TMAX[sc]; t++) {
      const bgFns = [], mvs = [];
      // each mover's track: where in openRec it is drawn (and which time round a loop), the same object from frame to frame
      const seen = new Map(), track = () => { const site = new Error().stack.split('\n')[3].trim(), n = seen.get(site) || 0; seen.set(site, n + 1); return site + '#' + n; };
      openRec.call(g, sc, t, { bg: fn => bgFns.push(fn), mv: (fn, k) => mvs.push({ fn, dither: k === 'glow', over: typeof k === 'function' ? k : null, key: track() }), zoom: (name, x, y, s) => mvs.push({ zoom: [name, x, y, s], key: track() }) });
      // the backdrop, as tiles
      paint(() => { D.clear('0'); for (const fn of bgFns) fn(); });
      const bim = img(320, 224); for (let y = 0; y < 224; y++) for (let x = 0; x < 320; x++) { const yy = y - SDY; bim.px[y][x] = yy >= CUT ? null : cv.get(x, yy); if (bim.px[y][x] === '0') bim.px[y][x] = null; }
      const tb0 = N.ctiles.length; const ents = picOf(bim); (out.tb = out.tb || [0,0,0,0])[sc] += N.ctiles.length - tb0;
      if (!shown) { pics.push(ents); out.pic.push(pics.length - 1); shown = ents.slice(); dts.push([]); }
      else { const d = []; for (let i = 0; i < 280 && d.length < MAXD * 3; i++) { const e = ents[i], s = shown[i]; if (e.t !== s.t || e.pal !== s.pal || (e.fl || 0) !== (s.fl || 0)) { if (!dcSet.has(i)) dcSet.set(i, dcSet.size); d.push(i, ...X.ent(e)); shown[i] = e; } }
        for (let i = 0; i < 280; i++) { const e = ents[i], s = shown[i]; if (e.t !== s.t || e.pal !== s.pal || (e.fl || 0) !== (s.fl || 0)) { bad.push(`sc${sc} t${t}: backdrop late`); break; } }
        dts.push(d); }
      // the movers: back to front here, front first for the chip
      const st = [], comp = [];
      for (const m of mvs) {
        if (m.zoom) { const [name, x, y, s] = m.zoom, z = zoomFrame(name), v = Math.max(0, Math.min(255, Math.round(256 * s / ZMAX) - 1));
          if (y + z.h * s / ZMAX + SDY > 0) st.push(Object.assign([z.f | 0x8000, Math.round(x), Math.round(y) + SDY, v], { key: m.key }));
          paint(() => K.zspr(...m.zoom)); let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let yy = 0; yy < CUT; yy++) for (let xx = 0; xx < W; xx++) if (cv.buf[yy * W + xx] != null) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
          if (x1 >= 0) { const im = img(x1 - x0 + 1, y1 - y0 + 1); for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) im.px[yy - y0][xx - x0] = cv.buf[yy * W + xx]; comp.push({ im, x: x0, y: y0 + SDY }); }
          continue; }
        paint(m.fn);
        if (m.over) { const keep = cv.buf.slice(); paint(m.over); for (let i = 0; i < keep.length; i++) if (keep[i] != null && cv.buf[i] != null) keep[i] = cv.buf[i]; cv.buf = keep; }
        const c = crop(m.dither); if (!c) continue;
        st.push(Object.assign([frameOf(c.im), c.x, c.y], { key: m.key })); if (!m.dither) comp.push(c);
      }
      sts.push(st.reverse());
      // the check: backdrop + movers against the arcade's own picture
      paint(() => { D.clear('0'); G.openArt.call(g, OPENING[sc].sc, t); }); const ref = cv.buf.slice();
      paint(() => { D.clear('0'); for (const fn of bgFns) fn(); });
      for (const c of comp) for (let y = 0; y < c.im.h; y++) for (let x = 0; x < c.im.w; x++) { const l = c.im.px[y][x]; if (l != null) cv.buf[(y + c.y - SDY) * W + x + c.x] = l; }
      let nd = 0; for (let i = 0; i < CUT * W; i++) if ((ref[i] || '0') !== (cv.buf[i] || '0')) nd++;
      if (nd) mism.push(`sc${sc} t${t}: ${nd}`);
      if (nd && process.env.OPDBG && (t % 20 === 0)) { const png = require('../../../megadrive/mochi/tools/png.js'), fs = require('fs'); fs.mkdirSync('/tmp/opdbg', { recursive: true });
        const rgb = b => { const o = Buffer.alloc(W * CUT * 3); for (let i = 0; i < W * CUT; i++) { const hx = A.PAL[b[i] || '0'] || '#ff00ff'; o[i * 3] = parseInt(hx.slice(1, 3), 16); o[i * 3 + 1] = parseInt(hx.slice(3, 5), 16); o[i * 3 + 2] = parseInt(hx.slice(5, 7), 16); } return o; };
        png.write(`/tmp/opdbg/${sc}_${t}_ref.png`, W, CUT, rgb(ref)); png.write(`/tmp/opdbg/${sc}_${t}_cmp.png`, W, CUT, rgb(cv.buf)); }
    }
    out.dc.push([...dcSet.keys()].map(i => ((i % 20) << 8) | Math.floor(i / 20)));   // (column << 8 | row)
    // the per-frame changes with the dynamic cells' numbers in place of the tile's
    out.dt.push(dts.map(d => { const o = []; for (let i = 0; i < d.length; i += 3) o.push(dcSet.get(d[i]), d[i + 1], d[i + 2]); return o; }));
    out.st.push(sts);
  }
  if (process.env.OPSTAT) console.log('opening: backdrop tiles by scene', out.tb.join('/'));
  if (mism.length) console.log('opening: ' + mism.length + ' frames differ from the arcade, e.g. ' + mism.slice(0, 8).join('; '));
  if (bad.length) console.log('opening: ' + bad.length + ' late backdrop frames, e.g. ' + bad.slice(0, 4).join('; '));

  /* ---- out ---- */
  const flat = (arr, w) => { const o = [], off = [0]; for (const a of arr) { for (const e of a) o.push(...e); off.push(o.length); } return { o, off }; };
  let pre = '', cc = '';
  for (let sc = 0; sc < 4; sc++) {
    const dt = flat(out.dt[sc].map(d => { const r = []; for (let i = 0; i < d.length; i += 3) r.push([d[i], d[i + 1], d[i + 2]]); return r; }));
    // a mover in two words: w0 = local frame (9 bits) | (y + 14) low 7 bits << 9, w1 = x (9 bits) | (y + 14) bit 7 << 9;
    // the zoomed king: w0 = local frame, w1 = 0x8000, then x, y, shrink
    const loc = [], li = new Map(), lid = f => { if (!li.has(f)) { li.set(f, loc.length); loc.push(f); } return li.get(f); };
    const st = flat(out.st[sc].map(es => es.map(e => {
      if (e[0] & 0x8000) return [lid(e[0] & 0x7FFF), 0x8000, e[1], e[2], e[3]];
      const yy = e[2] + 14; if (yy < 0 || yy > 255 || e[1] < 0 || e[1] > 511) throw new Error('opening: mover out of range ' + e);
      return [lid(e[0]) | ((yy & 127) << 9), e[1] | ((yy >> 7) << 9)]; })));
    if (loc.length > 512) throw new Error('opening: more than 512 frames in a scene');
    pre += `static const u16 op_loc${sc}[${loc.length}] = {${loc.join(',')}};\n`;
    pre += `static const u16 op_dc${sc}[${Math.max(1, out.dc[sc].length)}] = {${out.dc[sc].join(',') || 0}};\n`;
    pre += `static const u16 op_dt${sc}[${Math.max(1, dt.o.length)}] = {${dt.o.join(',') || 0}};\nstatic const u16 op_dto${sc}[${dt.off.length}] = {${dt.off.join(',')}};\n`;
    pre += `static const s16 op_st${sc}[${Math.max(1, st.o.length)}] = {${st.o.map(v => v > 32767 ? v - 65536 : v).join(',') || 0}};\nstatic const u16 op_sto${sc}[${st.off.length}] = {${st.off.join(',')}};\n`;
  }
  // the most columns the movers take in a frame: the text behind them starts after that many (story.c), so that it keeps
  // its sprites from frame to frame while the movers come and go
  const cols = out.st.map(sts => Math.max(...sts.map(st => st.reduce((a, e) => a + N.frames[e[0] & 0x7FFF].cols.length, 0))));
  cc += `const NgOpen NG_OPEN[4] = {${[0, 1, 2, 3].map(sc => `{${out.pic[sc]},${cols[sc]},${TMAX[sc]},op_dc${sc},op_dt${sc},op_dto${sc},op_st${sc},op_sto${sc},op_loc${sc}}`).join(',')}};\n`;
  const h = 'typedef struct { u8 pic, cols; u16 tmax; const u16 *dc, *dt, *dto; const s16 *st; const u16 *sto, *loc; } NgOpen;   /* dc: the cells that change (column << 8 | row); dt: (cell, tile, attr) per frame from dto[t]; st: the movers from sto[t], front first (two words each, ngopen.js), loc: their frames */\nextern const NgOpen NG_OPEN[4];\n';
  const nst = out.st.reduce((a, s) => a + s.reduce((b, e) => b + e.length, 0), 0);
  console.log('opening: columns at most', cols.join('/'), 'frames', fkeys.size + Object.keys(zf).length, 'entries', nst, 'cells changing', out.dc.map(d => d.length).join('/'), 'tmax', TMAX.join('/'));
  return Object.assign(ret, { pre, c: cc, h });
};
