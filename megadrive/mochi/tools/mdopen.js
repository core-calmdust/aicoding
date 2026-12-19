// PETTANTAN! (Mega Drive): the opening's four moving scenes (bitbox/games/mochi/game.js openArt and palace, #6232/#6276),
// recorded frame by frame for story.c to play back. NEOGEO's tools/ngopen.js does the same for its chip; openRec below
// is its copy (keep both in step with openArt), with two calls moved into the backdrop for the Mega Drive:
//   node megadrive/mochi/tools/mdopen.js   -> data/opdata.c, opdata.h
// 2 MB (こあ2 2026-12-14「一旦2MBで良い」): every byte counts (about 98 KB in all).
//   - the backdrop (the palace, the swinging lanterns, the flash, the village, the stars, the contract as it unrolls and
//     its rollers): each scene's distinct 8×8 cells, packed (tools/lz.js) and sent up when the scene starts; for every
//     frame the plane B cells that change (the map only)
//   - what moves (Tsukimi, the mochi, the words that pop in, the dust and sparks, the yokai, the dango souls, Kurobane,
//     the paw): drawn alone, cut to its box, alike pictures shared, cut into sprites of up to 4×4 tiles with a palette
//     each; for every frame the list (frame, x, y), front first. story.c keeps the frames' tiles in a VRAM pool and
//     sends a frame up the first time it is wanted (reading the list a few frames ahead, to send them early)
//   - the king's zoom (2× → 3.4×, smooth on the arcade and NEOGEO): the Mega Drive cannot shrink sprites, so a few
//     steps (ZQ), each picture packed a piece of KCH tiles at a time and sent up ahead into the slot not on screen
//   - the tables: two streams a scene (the movers, the map's changes), each frame less the one before, packed with a
//     window of 2048 words that story.c unpacks through a ring as the scene plays
//   OPCACHE=/tmp/x.json keeps the record between runs (it takes a minute); OPPAL=<scene> prints the colours that are
//   not exact, and that scene's sprites that miss them; OPSTAT=1 the sizes
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, FCanvas } = require('./mdart.js');
const PO = require('./palopt.js');
const { lz } = require('./lz.js');
const A = load(), D = A.BB.D, G = A.G;
PO.setPal(A.PAL);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/stagecard.js'), 'utf8'), A.sb, { filename: 'stagecard.js' });
const K = A.sb.BBCard, BB = A.sb.BB;
const OUT = path.join(__dirname, '../data');
const img = (w, h) => ({ w, h, px: Array.from({ length: h }, () => new Array(w).fill(null)) });
const game = (lang, S) => { const g = Object.create(G); g.lang = lang; g.S = S || {}; return g; };
const OPENING = A.consts.OPENING, JA = A.consts.JA;
const ZQ = (process.env.ZQ || '2,2.35,2.7,3.05,3.4').split(',').map(Number);   // the king's zoom steps
const TEXT = ['1', '5', 'q', 'p', '7', 'm', '8', '9'];   // PAL0's text colours, as story.js (the text box: cv_setup(1))

  /* ---- openArt, each call marked ---- */
  // R.bg(fn): backdrop; R.mv(fn): one mover; R.zoom(name, x, y, s): the king at a scale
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
      R.bg(() => C.alpha(1 - C.k(t, 2, 22), () => D.rect(0, 0, 320, 150, 't')));   // (MD: backdrop — a sprite over the hall would be 760 tiles)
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
      R.bg(() => { const g = D.g; g.save(); g.beginPath(); g.rect(124, 70, 96, ch); g.clip(); D.spr('contract', 124, 70, { s: 2 }); g.restore(); });   // (MD: backdrop, cell by cell as it unrolls)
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
const W = 320, H = 240, SDY = -14, CUT = 170, ROWS = 20;   // browser y 14..169 -> MD rows 0..19 (y 0..155)
const cv = new FCanvas(W, H);
const paint = fn => { cv.buf.fill(null); const pv = D.use(cv.ctx); try { fn(cv.ctx); } finally { D.use(pv); } };
const lines = (sc, lang) => lang === 'ja' ? JA[OPENING[sc].sc] : OPENING[sc].l;
// a panel lasts its phrase of the opening's song, 384 frames in every language (game.js OP_T, story.c), and a few to spare
const TMAX = [0, 1, 2, 3].map(() => 384 + 2);
// the deal's night sky and ground are '1' (#1a1028), which the Mega Drive shows as a red purple (1,0,1: こあ2 2026-12-14
// 「可能であれば調整してください」): there the backdrop takes black instead, darker than the houses ('2', navy 0,0,1) as on
// the arcade (the sprites' outlines keep '1')
let blackOne = false;
const cellKey = (r, c) => { let k = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const by = r * 8 + y - SDY, l = by < CUT ? cv.buf[by * W + c * 8 + x] : null; k += l == null || l === '0' || (blackOne && l === '1') ? '.' : l; } return k; };
const crop = dither => {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < CUT; y++) for (let x = 0; x < W; x++) { const c = cv.buf[y * W + x]; if (c == null) continue; if (dither && ((x + y) & 1)) { cv.buf[y * W + x] = null; continue; } if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const im = img(x1 - x0 + 1, y1 - y0 + 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) im.px[y - y0][x - x0] = cv.buf[y * W + x];
  return { im, x: x0, y: y0 + SDY };
};
const imKey = im => im.w + 'x' + im.h + ':' + im.px.map(r => r.map(l => l || '.').join('')).join('/');
const hist = arr => { const h = {}; for (const l of arr) if (l) h[l] = (h[l] || 0) + 1; return h; };

const scenes = [];
let mism = [];
const CACHE = process.env.OPCACHE;   // (a development aid: OPCACHE=/tmp/x.json keeps the record between runs)
if (CACHE && fs.existsSync(CACHE)) { const j = JSON.parse(fs.readFileSync(CACHE, 'utf8')); scenes.push(...j.scenes); mism = j.mism; }
else for (let sc = 0; sc < 4; sc++) {
  blackOne = sc === 2;
  const g = game('en', { mode: 'opening', sp: sc, t: 0, shake: 0, ec: 0, frame: 0 });
  const cells = new Map(), maps = [], frames = new Map(), frList = [], st = [], kz = [], kings = new Map(), kingList = [];
  for (let t = 0; t <= TMAX[sc]; t++) {
    const bgFns = [], mvs = [];
    openRec.call(g, sc, t, {
      bg: fn => bgFns.push(fn),
      mv: (fn, k) => mvs.push({ fn, dither: k === 'glow', over: typeof k === 'function' ? k : null }),
      zoom: (name, x, y, s) => { let zq = ZQ[0]; for (const z of ZQ) if (Math.abs(z - s) < Math.abs(zq - s)) zq = z; mvs.push({ king: [name, Math.round(160 - 16 * zq), Math.round(y + (zq - s) * 6), zq] }); },
    });
    paint(() => { D.clear('0'); for (const fn of bgFns) fn(); });
    const bgBuf = cv.buf.slice();
    const map = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < 40; c++) { const k = cellKey(r, c); if (k === '.'.repeat(64)) { map.push(-1); continue; } if (!cells.has(k)) cells.set(k, cells.size); map.push(cells.get(k)); }
    maps.push(map);
    const es = [], comp = [];
    let kingE = null;
    for (const m of mvs) {
      if (m.king) {
        const [name, x, y, zq] = m.king, key = name + '@' + zq;
        if (!kings.has(key)) { paint(() => K.zspr(name, 0, 0, zq)); const c = crop(false); kings.set(key, kingList.length); kingList.push({ key, im: c.im, ox: c.x, oy: c.y - SDY }); }
        const k = kingList[kings.get(key)]; kingE = [kings.get(key), x + k.ox, y + k.oy + SDY];
        comp.push({ im: k.im, x: x + k.ox, y: y + k.oy + SDY }); continue;
      }
      paint(m.fn);
      if (m.over) { const keep = cv.buf.slice(); paint(m.over); for (let i = 0; i < keep.length; i++) if (keep[i] != null && cv.buf[i] != null) keep[i] = cv.buf[i]; cv.buf = keep; }
      const c = crop(m.dither); if (!c) continue;
      const key = imKey(c.im); if (!frames.has(key)) { frames.set(key, frList.length); frList.push(c.im); }
      es.push([frames.get(key), c.x, c.y]); if (!m.dither) comp.push(c);
    }
    st.push(es.reverse()); kz.push(kingE);
    // the check: backdrop + movers against the arcade's own picture
    paint(() => { D.clear('0'); G.openArt.call(g, OPENING[sc].sc, t); }); const ref = cv.buf.slice();
    cv.buf = bgBuf.slice();
    for (const c of comp) for (let y = 0; y < c.im.h; y++) for (let x = 0; x < c.im.w; x++) { const l = c.im.px[y][x], yy = y + c.y - SDY, xx = x + c.x; if (l != null && yy >= 0 && yy < H && xx >= 0 && xx < W) cv.buf[yy * W + xx] = l; }
    let nd = 0; for (let i = 0; i < CUT * W; i++) if ((ref[i] || '0') !== (cv.buf[i] || '0')) nd++;
    if (nd) mism.push(`sc${sc} t${t}: ${nd}`);
  }
  scenes.push({ cells: [...cells.keys()].map(k => [...k].map(c => c === '.' ? null : c)), maps, frList, st, kz, kingList });
  console.log('scene', sc, 'cells', cells.size, 'frames', frList.length, 'tiles', frList.reduce((a, im) => a + Math.ceil(im.w / 8) * Math.ceil(im.h / 8), 0), 'kings', kingList.length);
}
if (CACHE && !fs.existsSync(CACHE)) fs.writeFileSync(CACHE, JSON.stringify({ scenes, mism }));
if (mism.length) console.log('opening: ' + mism.length + ' frames differ from the arcade (the king\'s zoom steps), e.g. ' + mism.slice(0, 6).join('; '));
if (process.env.OPSTAT) {
  const tw = im => { const w = []; const L = {}; let n = 1; const tx = Math.ceil(im.w / 8), ty = Math.ceil(im.h / 8);
    for (let c = 0; c < tx; c++) for (let r = 0; r < ty; r++) for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = (r * 8 + y < im.h && c * 8 + x < im.w) ? im.px[r * 8 + y][c * 8 + x] : null; let i = 0; if (l) { if (!L[l]) L[l] = n++ & 15; i = L[l]; } v = (v << 4) | i; } w.push(v >>> 16, v & 0xFFFF); } return w; };
  let raw = 0, z = 0, zk = 0, rk = 0, zb = 0, rb = 0;
  for (const s of scenes) { for (const im of s.frList) { const w = tw(im); raw += w.length * 2; z += lz(w).length * 2; }
    for (const k of s.kingList) { const w = tw(k.im); rk += w.length * 2; zk += lz(w).length * 2; }
    const bw = []; for (const c of s.cells) { const im = img(8, 8); for (let i = 0; i < 64; i++) im.px[i >> 3][i & 7] = c[i]; bw.push(...tw(im)); } rb += bw.length * 2; zb += lz(bw).length * 2; }
  console.log('movers raw', raw, 'lz', z, '| kings raw', rk, 'lz', zk, '| backdrop raw', rb, 'lz', zb);
  const per = {}; for (const m of mism) { const k = m.split(' ')[0]; per[k] = (per[k] || 0) + 1; } console.log('mismatch by scene', JSON.stringify(per));
}
/* ---- palettes, tiles, out ---- */
const hf = w => w.map(v => { let r = 0; for (let k = 0; k < 8; k++) r = (r << 4) | ((v >>> (k * 4)) & 15); return r >>> 0; });
const toWords = ws => { const o = []; for (const v of ws) o.push((v >>> 16) & 0xFFFF, v & 0xFFFF); return o; };
const Z = [];   // everything packed, one after another (u16)
const packW = w => { const at = Z.length; Z.push(...lz(w)); return at; };
const pack = tiles => packW(toWords(tiles.flat()));
// a frame cut into sprites of up to 4×4 tiles (the empty ones dropped), each with its own palette
function parts(im) {
  const tw = Math.ceil(im.w / 8), th = Math.ceil(im.h / 8), at = (x, y) => (y < im.h && x < im.w ? im.px[y][x] : null), out = [];
  for (let c0 = 0; c0 < tw; c0 += 4) for (let r0 = 0; r0 < th; r0 += 4) {
    const w = Math.min(4, tw - c0), h = Math.min(4, th - r0), px = [];
    for (let y = r0 * 8; y < (r0 + h) * 8; y++) for (let x = c0 * 8; x < (c0 + w) * 8; x++) px.push(at(x, y));
    if (!px.some(l => l)) continue;
    const hs = hist(px);
    if (Object.keys(hs).length <= 11 || h === 1) { out.push({ c0, r0, w, h, at, hist: hs }); continue; }
    // many colours (the oni): a sprite a row of tiles, each can take another palette
    for (let r = r0; r < r0 + h; r++) { const q = []; for (let y = r * 8; y < r * 8 + 8; y++) for (let x = c0 * 8; x < (c0 + w) * 8; x++) q.push(at(x, y)); if (q.some(l => l)) out.push({ c0, r0: r, w, h: 1, at, hist: hist(q) }); }
  }
  return out;
}
const FR = [], PARTS = [];
const KCH = 24, KC = [];   // the king's pictures: packed KCH tiles at a time (story.c unpacks a piece or two a frame), KC the pieces
function addFrame(ps, pals, king) {
  const tiles = [], p0 = PARTS.length;
  for (const p of ps) {
    const t = tiles.length, sl = pals[p.pal].slots;
    for (let cx = 0; cx < p.w; cx++) for (let ry = 0; ry < p.h; ry++) { const ww = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = p.at((p.c0 + cx) * 8 + x, (p.r0 + ry) * 8 + y); v = (v << 4) | (l ? PO.nearest(l, sl) : 0); } ww.push(v >>> 0); } tiles.push(ww); }
    PARTS.push([p.c0, p.r0, (p.h - 1) | ((p.w - 1) << 2) | (p.pal << 4), 0, t]);
  }
  let z;
  if (king) { z = KC.length; for (let k = 0; k < tiles.length; k += KCH) KC.push(pack(tiles.slice(k, k + KCH))); }
  else z = pack(tiles);
  FR.push({ z, n: tiles.length, p0, np: PARTS.length - p0 });
  return FR.length - 1;
}
let zCh = 0, maxE = 0, maxM = 0; const WIN = 2048;
let c = '/* generated by megadrive/mochi/tools/mdopen.js — do not edit */\n#include "md.h"\n#include "opdata.h"\n';
const SC = []; let maxKing = 0, maxBg = 0, maxFr = 0, maxSpr = 0, maxLine = 0, maxCells = 0, pixAll = 0, pixBad = 0;
scenes.forEach((s, sc) => {
  const p0 = { slots: [null].concat(TEXT, new Array(7).fill(null)), free: [9, 10, 11, 12, 13, 14, 15], i: 0 };
  // (index 1 is '1', the outline, in every palette: the text box's black-only tiles take palette 2 — canvas.c put)
  const pals = [p0].concat([1, 2, 3].map(i => ({ slots: [null, '1'].concat(new Array(14).fill(null)), free: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], i })));
  const items = [];
  // the backdrop's cells weigh by how often they are on screen, the movers' sprites likewise
  const use = new Array(s.cells.length).fill(0); for (const m of s.maps) for (const ci of m) if (ci >= 0) use[ci]++;
  const cellIt = s.cells.map((px, i) => ({ hist: hist(px), w: Math.max(1, use[i] / 20), allow: [0, 1, 2, 3] })); items.push(...cellIt);
  const fuse = new Array(s.frList.length).fill(0); for (const es of s.st) for (const e of es) fuse[e[0]]++;
  const frP = s.frList.map((im, i) => { const ps = parts(im); for (const p of ps) { p.allow = [0, 1, 2, 3]; p.w0 = p.w; } return ps; });
  const kP = s.kingList.map(k => parts(k.im));
  frP.forEach((ps, i) => ps.forEach(p => items.push(Object.assign(p, { it: { hist: p.hist, w: Math.max(1, fuse[i] / 4), allow: [0, 1, 2, 3] } }).it)));
  kP.forEach(ps => ps.forEach(p => items.push((p.it = { hist: p.hist, w: 20, allow: [0, 1, 2, 3] }))));
  PO.optimise(pals, items);
  for (const ps of frP.concat(kP)) for (const p of ps) p.pal = p.it.pal;
  { let px = 0, bad = 0; const miss = {}; for (const it of items) for (const l in it.hist) { px += it.hist[l] * it.w; const sl = pals[it.pal].slots; if (!sl.includes(l)) { bad += it.hist[l] * it.w; const k = l + '>' + sl[PO.nearest(l, sl)]; miss[k] = (miss[k] || 0) + Math.round(it.hist[l] * it.w); } }
    if (process.env.OPPAL && sc === +process.env.OPPAL) { const lab = new Map(); cellIt.forEach((it, i) => lab.set(it, 'cell' + i)); frP.forEach((ps, f) => ps.forEach(p => lab.set(p.it, 'fr' + f + ' ' + s.frList[f].w + 'x' + s.frList[f].h + ' use' + fuse[f]))); kP.forEach((ps, f) => ps.forEach(p => lab.set(p.it, 'king' + f)));
      items.filter(it => it.err > 0).sort((a, b) => b.err * b.w - a.err * a.w).slice(0, 12).forEach(it => console.log('  ', lab.get(it), 'pal', it.pal, 'cols', Object.keys(it.hist).join(''), 'miss', Object.keys(it.hist).filter(l => !pals[it.pal].slots.includes(l)).join(''), Math.round(it.err * it.w))); }
    pixAll += px; pixBad += bad; if (process.env.OPPAL) console.log('scene', sc, 'colours not exact', (100 * bad / px).toFixed(2) + '%', JSON.stringify(Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 10))); }
  // the backdrop: distinct tiles (with flips), each cell's map word
  const bgT = [], tmap = new Map();
  const words = (px, pal) => { const w = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const l = px[y * 8 + x]; v = (v << 4) | (l ? PO.nearest(l, pal.slots) : 0); } w.push(v >>> 0); } return w; };
  const cellW = s.cells.map((px, i) => {
    const pi = cellIt[i].pal, w = words(px, pals[pi]);
    for (const [f, ww] of [[0, w], [1, hf(w)], [2, w.slice().reverse()], [3, hf(w).reverse()]]) { const k = pi + ':' + ww.join(','); if (tmap.has(k)) return (pi << 13) | (f << 11) | tmap.get(k); }
    bgT.push(w); tmap.set(pi + ':' + w.join(','), bgT.length); return (pi << 13) | bgT.length;   // (scene tile numbers from 1)
  });
  maxBg = Math.max(maxBg, bgT.length);
  const mw = ci => ci < 0 ? 0 : cellW[ci];
  // the movers and the king
  const f0 = FR.length; frP.forEach(ps => addFrame(ps, pals));
  const k0 = FR.length; kP.forEach(ps => { const f = addFrame(ps, pals, true); maxKing = Math.max(maxKing, FR[f].n); });
  for (let f = f0; f < k0; f++) maxFr = Math.max(maxFr, FR[f].n);
  // the sprite limits (80 a frame, 20 and 40 cells a line in H40)
  s.st.forEach((es, t) => {
    const sp = []; for (const e of es) for (const p of frP[e[0]]) sp.push([e[2] + p.r0 * 8, p.h * 8, p.w]);
    const k = s.kz[t]; if (k) for (const p of kP[k[0]]) sp.push([k[2] + p.r0 * 8, p.h * 8, p.w]);
    maxSpr = Math.max(maxSpr, sp.length);
    for (let y = 0; y < 224; y++) { let n = 0, cl = 0; for (const [y0, h, w] of sp) if (y >= y0 && y < y0 + h) { n++; cl += w; } if (n > maxLine) maxLine = n; if (cl > maxCells) maxCells = cl; }
  });
  // the tables, two streams a scene that story.c unpacks as it plays (tools/lz.js with a window of OP_WIN words, a ring
  // each): the movers, a frame [n][(frame, x, y) n times, each against the same entry in the frame before] (most move a
  // little or not at all; story.c reads them a few frames ahead, to send the pictures up early); the map, a frame
  // [m][(cell, word) m times, each cell from the one before]
  const W0 = [], W1 = []; let maxN = 0;
  s.st.forEach((es, t) => {
    const pv = t > 0 ? s.st[t - 1] : [];
    W0.push(es.length); maxN = Math.max(maxN, es.length);
    es.forEach((e, i) => { const q = pv[i] || [0, 0, 0]; W0.push((e[0] - q[0]) & 0xFFFF, (e[1] - q[1]) & 0xFFFF, (e[2] - q[2]) & 0xFFFF); });
    const ch = []; let lc = 0; if (t > 0) for (let i = 0; i < 800; i++) { const a = mw(s.maps[t][i]), b = mw(s.maps[t - 1][i]); if (a !== b) { ch.push(i - lc, a); lc = i; } }
    W1.push(ch.length / 2, ...ch); maxM = Math.max(maxM, ch.length / 2);
  });
  maxE = Math.max(maxE, maxN);
  const z0 = Z.length; Z.push(...lz(W0, WIN)); const z1 = Z.length; Z.push(...lz(W1, WIN)); zCh += Z.length - z0; const sz = z0;
  const kz = []; for (const k of s.kz) kz.push(k ? k0 - f0 + k[0] : -1, k ? k[1] : 0, k ? k[2] : 0);
  c += `static const u16 op_pal${sc}[64] = {${pals.map(p => p.slots.map(l => l ? PO.mdWord(l) : 0).join(',')).join(',')}};\n`;
    if (sc === 1) c += `static const s16 op_kz${sc}[${kz.length}] = {${kz.join(',')}};\n`;
  SC.push(`{op_pal${sc},${bgT.length},${f0},${FR.length - f0},${pack(bgT)},${packW(s.maps[0].map(mw))},${sz},${z1},${sc === 1 ? `op_kz${sc}` : 0},${s.st.length}}`);
  console.log('scene', sc, 'P0', p0.slots.map(l => l || '.').join(''), 'P1', pals[1].slots.map(l => l || '.').join(''), 'P2', pals[2].slots.map(l => l || '.').join(''), 'P3', pals[3].slots.map(l => l || '.').join(''), 'bg tiles', bgT.length);
});
c += `const u16 OP_Z[${Z.length}] = {${Z.join(',')}};\n`;
c += `const u32 OP_KC[${Math.max(1, KC.length)}] = {${KC.join(',') || 0}};\n`;
c += `const OpFrame OP_FR[${FR.length}] = {${FR.map(f => `{${f.z},${f.n},${f.p0},${f.np},0}`).join(',')}};\n`;
c += `const OpPart OP_PART[${PARTS.length}] = {${PARTS.map(p => `{${p.join(',')}}`).join(',')}};\n`;
c += `const OpScene OP_SCENE[4] = {${SC.join(',\n')}};\n`;
let h = '/* generated by megadrive/mochi/tools/mdopen.js */\n#ifndef OPDATA_H\n#define OPDATA_H\n#include "md.h"\n';
h += 'typedef struct { u32 z; u16 n, p0; u8 np, pad; } OpFrame;   /* z: the tiles packed in OP_Z (tools/lz.js), n tiles, column by column in each part; parts p0..; for the king: OP_KC[z..], OP_KCH tiles a piece */\n';
h += 'typedef struct { u8 cx, cy, whp, pad; u16 t; } OpPart;      /* at (cx, cy) tiles in the frame; whp: h-1 | (w-1) << 2 (the VDP size byte) | pal << 4; first tile t */\n';
h += 'typedef struct { const u16 *pal; u16 nbg, f0, nfr; u32 bgz, mapz, sz, mz; const s16 *kz; u16 nt; } OpScene;\n';
h += `/* bgz: nbg tiles; mapz: plane B rows 0..19 at frame 0, 40 a row (tile from 1 | flips << 11 | pal << 13, 0 = none); frames f0.. (nfr);
   sz: the movers' stream, nt frames of [n][(frame - f0, x, y) n times, each less the same entry in the frame before]; mz: the map's,
   nt frames of [m][(cell, word) m times, each cell less the one before]; both packed with a window of OP_WIN words; kz[t * 3]: the king (frame - f0 or -1, x, y), behind the movers */\n`;
h += `#define OP_KCH ${KCH}\n#define OP_WIN ${WIN}\n#define OP_MAXBG ${maxBg}\n#define OP_MAXKING ${maxKing}\n#define OP_MAXFR ${maxFr}\n#define OP_MAXE ${maxE}\n#define OP_MAXM ${maxM}\n#define OP_NFR ${Math.max(...scenes.map(s => s.frList.length + s.kingList.length))}\n`;
h += 'extern const u32 OP_KC[]; extern const u16 OP_Z[]; extern const OpFrame OP_FR[]; extern const OpPart OP_PART[]; extern const OpScene OP_SCENE[];\n#endif\n';
fs.writeFileSync(path.join(OUT, 'opdata.c'), c); fs.writeFileSync(path.join(OUT, 'opdata.h'), h);
const rom = Z.length * 2 + FR.length * 12 + PARTS.length * 6 + scenes.length * 160 + scenes[1].kz.length * 6;
console.log('tables packed', zCh * 2);
console.log('opening data', rom, 'bytes (packed', Z.length * 2 + '), frames', FR.length, 'sprites', PARTS.length, '| colours not exact', (100 * pixBad / pixAll).toFixed(2) + '% | most sprites', maxSpr, 'a line', maxLine, 'cells a line', maxCells, '| mover', maxFr, 'tiles, king', maxKing, '| entries', maxE, 'changes', maxM);
