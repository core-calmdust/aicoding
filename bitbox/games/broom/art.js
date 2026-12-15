/* BROOM EXPRESS (ほうき急便) — the pictures, made once at load. claude/bitbox-broom-spec.md §5.
   A 640×480 board (こあ2 2026-12-15「解像度は異例の640x480」): twice the dots of the other cabinets, so the pictures carry
   the detail of a late-80s high-resolution sprite-scaling board — a 64-colour night palette (BP below), flat cel shading
   with a moonlit side and a lamplit side, a dark 1-dot outline round every figure, and nothing anti-aliased.
   Every picture is drawn once with canvas paths, then snapped to its colours (no in-between shades), its edge made hard
   and outlined: so it reads as hand-placed dots however it was drawn.
   - world sprites (houses, lamps, rings, bridges …) are Sprite = { w, h, d: Uint32Array (0 empty), ax, ay, u, m: [mips] }:
     u is dots per world unit, and each mip is the same picture drawn again at half the size (never a blurred shrink);
   - the screen pictures (the witch, faces for the scenes) are plain canvases, made on first use and kept. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette (64 colours of a winter night) ---------------- */
const BP = {
  ink: '#120a1e', ink2: '#21142f', ink3: '#33224a',
  // night sky
  sky0: '#070a24', sky1: '#0d1438', sky2: '#17205a', sky3: '#26307a', sky4: '#3c3c8e', sky5: '#5b4a9e', glow1: '#7a4f9c', glow2: '#b0618f', glow3: '#e08a7a',
  star: '#fff6d6', star2: '#b9c4ff', moon: '#fff4c8', moon2: '#f1d98e', moon3: '#c9ae6a',
  // stone and walls in moonlight
  st0: '#1b1d3a', st1: '#2a2d52', st2: '#3d4170', st3: '#565b8e', st4: '#7a80b0', st5: '#a3a9d2', st6: '#d4d8f0',
  // warm walls
  wm0: '#3a1f2e', wm1: '#5e3040', wm2: '#8a4a50', wm3: '#b56a5c', wm4: '#d99a78', wm5: '#f2c79c',
  // timber, roofs
  wd0: '#2a1612', wd1: '#4a2618', wd2: '#6e3c22', wd3: '#9a5a2e', wd4: '#c8864a',
  rf0: '#1e1838', rf1: '#33244f', rf2: '#4c2f66', rf3: '#6b3f7e', tl1: '#5a2232', tl2: '#86303c', tl3: '#b04a48',
  gr0: '#132a2a', gr1: '#1d4038', gr2: '#2c5e48', gr3: '#4a8a5c',
  // lights
  win0: '#6b3a1a', win1: '#c8761e', win2: '#ffb23a', win3: '#ffe07a', win4: '#fff8d0',
  lamp: '#ffd76b', lamp2: '#ff9d3a',
  // water
  wa0: '#08122e', wa1: '#0f2148', wa2: '#1a3566', wa3: '#2d5590', wa4: '#5a86c0',
  // snow
  sn0: '#4a5a8c', sn1: '#7486b8', sn2: '#a6b6e0', sn3: '#dfe8ff',
  // magic
  mg0: '#1a6a8a', mg1: '#2ec4e6', mg2: '#7ef0ff', mg3: '#d6fdff', pk1: '#ff5d9e', pk2: '#ff9ccb', gd1: '#d8902a', gd2: '#ffcf4a', gd3: '#fff19a',
  // the witch
  hat0: '#2a1446', hat1: '#46226e', hat2: '#6a35a0', hat3: '#9358cc',
  hair0: '#7a2a16', hair1: '#c4481e', hair2: '#f07a2e', hair3: '#ffb070',
  skin0: '#b06a5a', skin1: '#f0b090', skin2: '#ffd8bc',
  scf0: '#0f6a6a', scf1: '#22a8a0', scf2: '#5ee0cc',
  red: '#d22a3a', red2: '#ff5a5a', cream: '#f6e8c8', cream2: '#d8c49a', white: '#ffffff',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const P = {}; for (const k in BP) P[k] = hex(BP[k]);
const INK = pack(P.ink);
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* ---------------- dots from paths ---------------- */
// snap: every pixel to the nearest colour of the list (the shades the picture was drawn with), alpha cut hard, then a dark
// outline round what is there. pal: array of '#hex'; the outline colour; ow: 0 (none) or 1
const snapCache = new Map();
function finish(c, pal, ol, ow) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
  const cols = pal ? pal.map(hex) : null, cache = new Map();
  const out = new Uint32Array(w * h);
  for (let i = 0, n = w * h; i < n; i++) {
    const a = d[i * 4 + 3]; if (a < 128) continue;
    let r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    if (a < 255) { r = r * 255 / a; gg = gg * 255 / a; b = b * 255 / a; }
    if (cols) {
      const key = (r >> 2) << 12 | (gg >> 2) << 6 | (b >> 2);
      let k = cache.get(key);
      if (k == null) { let best = 1e9; k = 0; for (let j = 0; j < cols.length; j++) { const q = cols[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < best) { best = e; k = j; } } cache.set(key, k); }
      out[i] = pack(cols[k]);
    } else out[i] = pack([r, gg, b]);
  }
  if (ow) {
    const o = pack(hex(ol || BP.ink)), src = out.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) out[i] = o;
    }
  }
  return out;
}
function toCanvas(d, w, h) {
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  new Uint32Array(im.data.buffer).set(d); g.putImageData(im, 0, 0); return c;
}
// a world sprite: wU × hU world units, anchored at (axU, ayU) units from its top-left, drawn by fn(g) in units, at u dots
// a unit and again at each half down to a few dots across. o: { pal, ol, ow (default 1), min }
function sprite(wU, hU, axU, ayU, u, fn, o) {
  o = o || {};
  const mk = uu => {
    const pad = 2, w = Math.max(2, Math.ceil(wU * uu) + pad * 2), h = Math.max(2, Math.ceil(hU * uu) + pad * 2);
    const c = cv(w, h), g = c.getContext('2d');
    g.translate(pad, pad); g.scale(uu, uu); fn(g, uu);
    const d = finish(c, o.pal, o.ol, o.ow == null ? 1 : o.ow);
    return { w, h, d, ax: axU * uu + pad, ay: ayU * uu + pad, u: uu };
  };
  const s = mk(u); s.m = [];
  let uu = u / 2;
  while (wU * uu >= (o.min || 3) && hU * uu >= (o.min || 3)) { s.m.push(mk(uu)); uu /= 2; }
  return s;
}

/* ---------------- drawing helpers (canvas paths) ---------------- */
const H = {
  fill(g, c) { g.fillStyle = BP[c] || c; g.fill(); },
  rect(g, x, y, w, h, c) { g.fillStyle = BP[c] || c; g.fillRect(x, y, w, h); },
  ell(g, x, y, rx, ry, c, rot) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); H.fill(g, c); },
  poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); H.fill(g, c); },
  line(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  // a curve through control points (quadratic chain)
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  star(g, x, y, r, c, n, k) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
};

/* =====================================================================================================
   The witch (ペチカ) and her cat (スス), seen from behind on the broom. Drawn in a 176×168 box, the hips at (88, 96).
   o: { tilt (rad, the bank), pitch (-1 nose down … 1 nose up), ph (0..1, the wind in her scarf, braids and skirt),
        pose: '' | 'throw' | 'look' | 'hurt' | 'cheer', arm (0..1 of a throw) }
   ===================================================================================================== */
const WW = 176, WH = 190, WX = 88, WY = 118;
const WPAL = ['ink', 'ink2', 'ink3', 'hat0', 'hat1', 'hat2', 'hat3', 'hair0', 'hair1', 'hair2', 'hair3', 'skin0', 'skin1', 'skin2', 'scf0', 'scf1', 'scf2',
  'wd0', 'wd1', 'wd2', 'wd3', 'wd4', 'gd1', 'gd2', 'gd3', 'red', 'red2', 'cream', 'cream2', 'white', 'st1', 'st3', 'st5', 'lamp', 'lamp2', 'win3', 'win4', 'pk1', 'pk2', 'mg2', 'mg3'].map(k => BP[k]);
function drawWitch(g, o) {
  const ph = (o.ph || 0) * Math.PI * 2, pitch = o.pitch || 0, pose = o.pose || '';
  const sw = Math.sin(ph), sw2 = Math.sin(ph * 2 + 1), cw = Math.cos(ph);
  g.save(); g.translate(WX, WY); g.rotate(o.tilt || 0);
  const lean = pitch * 6;            // the body leans with the nose
  // ---- the broom handle, going away from us (up the picture), and the lantern at its tip ----
  const tipY = -64 - pitch * 22, tipX = (o.tilt || 0) * 10;
  H.line(g, [0, 34, tipX * 0.5, -10, tipX, tipY], 'wd1', 7);
  H.line(g, [0, 34, tipX * 0.5, -10, tipX, tipY], 'wd3', 4);
  H.line(g, [-1, 30, tipX * 0.5 - 1, -10], 'wd4', 1.4);
  // ---- legs astride: striped stockings, boots out to the sides ----
  for (const sd of [-1, 1]) {
    const kx = sd * 30, ky = 18 + (sd * (o.tilt || 0)) * 4, fx = sd * 34, fy = 36;
    H.line(g, [sd * 12, 6, kx, ky, fx, fy], 'ink', 13);
    H.line(g, [sd * 12, 6, kx, ky, fx, fy], 'white', 9);
    // stripes
    for (let i = 0; i < 4; i++) { const t = 0.25 + i * 0.2, x = sd * 12 + (kx - sd * 12) * t * 1.4, y = 6 + (ky - 6) * t * 1.4; if (t * 1.4 < 1) H.ell(g, x, y, 4.2, 2, 'hat2', sd * 0.6); }
    for (let i = 0; i < 2; i++) { const t = 0.35 + i * 0.35; H.ell(g, kx + (fx - kx) * t, ky + (fy - ky) * t, 4.2, 2, 'hat2', 0.2); }
    // boot
    H.ell(g, fx + sd * 2, fy + 3, 8, 6, 'ink'); H.ell(g, fx + sd * 2, fy + 2, 7, 5, 'wd1'); H.ell(g, fx + sd * 1, fy, 4, 2.4, 'wd2');
    H.rect(g, fx - 6, fy - 5, 12, 3, 'gd1');
  }
  // ---- the skirt, a bell blown back ----
  const sk = 4 + sw * 2;
  g.beginPath(); g.moveTo(-15, -4); g.quadraticCurveTo(-34 - sk, 6, -38 - sk, 22 + cw * 2); g.quadraticCurveTo(-20, 18 + sw2 * 2, -8, 24); g.quadraticCurveTo(0, 20, 8, 24);
  g.quadraticCurveTo(20, 18 - sw2 * 2, 38 + sk, 22 - cw * 2); g.quadraticCurveTo(34 + sk, 6, 15, -4); g.closePath(); H.fill(g, 'hat1');
  g.beginPath(); g.moveTo(4, -4); g.quadraticCurveTo(28 + sk, 6, 38 + sk, 22 - cw * 2); g.quadraticCurveTo(22, 16, 10, 21); g.closePath(); H.fill(g, 'hat0');
  g.beginPath(); g.moveTo(-15, -4); g.quadraticCurveTo(-30, 2, -34 - sk, 14); g.lineTo(-30 - sk, 15); g.quadraticCurveTo(-24, 6, -12, 0); g.closePath(); H.fill(g, 'hat2');
  // petticoat lace at the hem
  for (let i = -5; i <= 5; i++) { const x = i * 6.4, y = 22 + Math.abs(i) * 0.4 + (i & 1) * 1.5; H.ell(g, x, y, 3.6, 2.4, i < 0 ? 'cream' : 'cream2'); }
  // ---- the body: a short coat, belt and the satchel ----
  g.save(); g.translate(0, lean * 0.3);
  H.poly(g, [-15, -2, -19, -30, 19, -30, 15, -2], 'hat1');
  H.poly(g, [3, -2, 6, -30, 19, -30, 15, -2], 'hat0');
  H.poly(g, [-15, -2, -19, -30, -13, -30, -10, -2], 'hat2');
  H.rect(g, -16, -8, 32, 5, 'wd1'); H.rect(g, -16, -8, 32, 1.5, 'wd3'); H.rect(g, -3, -9, 6, 7, 'gd2'); H.rect(g, -1.5, -7.5, 3, 4, 'wd1');
  // satchel on the left hip, its strap across the back
  H.line(g, [16, -29, -18, -6], 'wd1', 4); H.line(g, [16, -29, -18, -6], 'wd3', 1.6);
  const bx = -27, by = -8 + sw * 1;
  H.poly(g, [bx - 9, by - 7, bx + 9, by - 9, bx + 11, by + 10, bx - 9, by + 11], 'wd2');
  H.poly(g, [bx - 9, by - 7, bx + 9, by - 9, bx + 10, by + 1, bx - 9, by + 3], 'wd3');
  H.poly(g, [bx - 6, by - 12, bx + 6, by - 14, bx + 7, by - 6, bx - 6, by - 5], 'cream');   // a letter sticking out
  H.poly(g, [bx - 6, by - 12, bx + 0, by - 8, bx + 6, by - 14], 'cream2');
  H.ell(g, bx + 1, by - 9, 1.8, 1.8, 'red');
  H.rect(g, bx - 1, by - 1, 3, 4, 'gd2');
  // ---- arms forward to the handle (or one out to throw / up to cheer) ----
  const armL = pose === 'cheer' ? [-18, -28, -30, -48, -26, -62] : [-18, -27, -27, -16, -12, -20];
  let armR = [18, -27, 27, -16, 12, -20];
  if (pose === 'throw') { const a = o.arm || 0; const ang = -0.4 + a * 2.6; armR = [18, -27, 18 + Math.cos(ang) * 16, -27 - Math.sin(ang) * 14, 18 + Math.cos(ang) * 30, -27 - Math.sin(ang) * 26]; }
  if (pose === 'cheer') armR = [18, -28, 30, -48, 26, -62];
  for (const A of [armL, armR]) {
    H.line(g, A, 'ink', 11); H.line(g, A, 'hat1', 8);
    H.line(g, [A[0], A[1], A[2], A[3]], A === armL ? 'hat2' : 'hat0', 3);
    H.ell(g, A[4], A[5], 4.4, 4, 'ink'); H.ell(g, A[4], A[5], 3.2, 3, 'skin1');
  }
  if (pose === 'throw' && (o.arm || 0) < 0.9) {   // the parcel in her hand
    const x = armR[4], y = armR[5] - 4;
    H.rect(g, x - 7, y - 6, 14, 11, 'ink'); H.rect(g, x - 6, y - 5, 12, 9, 'cream'); H.rect(g, x - 6, y - 5, 12, 3, 'white'); H.rect(g, x - 1, y - 5, 2, 9, 'red'); H.rect(g, x - 6, y - 1, 12, 2, 'red');
  }
  // ---- the capelet over the shoulders, gold-trimmed ----
  const cf = sw * 2;
  g.beginPath(); g.moveTo(-21, -31); g.quadraticCurveTo(-26 - cf, -18, -22 - cf, -14); g.quadraticCurveTo(0, -10 + cf, 22 + cf, -14); g.quadraticCurveTo(26 + cf, -18, 21, -31); g.closePath(); H.fill(g, 'hat2');
  g.beginPath(); g.moveTo(2, -31); g.quadraticCurveTo(18, -24, 22 + cf, -14); g.quadraticCurveTo(10, -12, 2, -12); g.closePath(); H.fill(g, 'hat1');
  H.curve(g, [-22 - cf, -14, 0, -10 + cf, 22 + cf, -14], 'gd2', 1.6);
  g.restore();
  // ---- head: the back of her head, two braids swinging ----
  const hy = -42 + lean * 0.6, look = pose === 'look' ? 1 : 0;
  for (const sd of [-1, 1]) {
    const ox = sd * 9, s1 = sd * (6 + sw * 3), s2 = sd * (4 + sw2 * 3);
    H.curve(g, [ox, hy + 4, ox + s1, hy + 16, ox + s1 + s2, hy + 28, ox + s1 + s2 + sd * 2, hy + 34], 'ink', 9);
    H.curve(g, [ox, hy + 4, ox + s1, hy + 16, ox + s1 + s2, hy + 28, ox + s1 + s2 + sd * 2, hy + 34], 'hair1', 6);
    for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.25; H.ell(g, ox + s1 * t * 1.6, hy + 6 + t * 26, 2.6, 1.6, 'hair2', sd * 0.5); }
    H.ell(g, ox + s1 + s2 + sd * 2, hy + 34, 3, 3, 'scf1');   // the ribbon at the end
  }
  if (look) {   // she turns her head: an ear, a cheek, an eye and a grin over her right shoulder
    H.ell(g, 0, hy, 14, 13, 'ink'); H.ell(g, 0, hy, 12.5, 11.5, 'hair1');
    H.ell(g, 8, hy + 3, 7.5, 7, 'ink'); H.ell(g, 8, hy + 3, 6.5, 6, 'skin1'); H.ell(g, 10, hy + 6, 2.4, 1.4, 'pk2');
    H.ell(g, 10, hy + 1, 1.8, 2.4, 'ink'); H.ell(g, 10.4, hy + 0.2, 0.7, 0.9, 'white');
    H.ell(g, -4, hy - 3, 8, 6, 'hair2');
  } else {
    H.ell(g, 0, hy, 14, 13, 'ink'); H.ell(g, 0, hy, 12.5, 11.5, 'hair1'); H.ell(g, -4, hy - 3, 8, 6, 'hair2'); H.ell(g, 5, hy + 4, 6, 5, 'hair0');
    H.ell(g, -12, hy + 3, 3, 4, 'skin1');   // an ear
    H.ell(g, 12, hy + 3, 3, 4, 'skin0');
  }
  // ---- the scarf, wound round the neck, its long tail flying back to us ----
  H.ell(g, 0, hy + 13, 13, 5, 'ink'); H.ell(g, 0, hy + 13, 11.5, 4, 'scf1'); H.ell(g, -3, hy + 12, 6, 2, 'scf2');
  {
    const pts = [6, hy + 14];
    for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push(6 + t * 30 + Math.sin(ph + t * 4) * 6 * t, hy + 14 + t * 16 + Math.cos(ph * 1.3 + t * 5) * 5 * t); }
    H.curve(g, pts, 'ink', 9); H.curve(g, pts, 'scf1', 6);
    const p2 = pts.slice(); for (let i = 1; i < p2.length; i += 2) p2[i] -= 1.5; H.curve(g, p2, 'scf2', 1.6);
    const ex = pts[pts.length - 2], ey = pts[pts.length - 1];
    for (let i = -1; i <= 1; i++) H.line(g, [ex, ey, ex + 5 + i, ey + 4 + i * 3], 'scf0', 1.6);
  }
  // ---- the hat: a wide brim and a tall crooked crown, the tip flapping ----
  const by2 = hy - 8, tip = sw * 7;
  H.ell(g, 0, by2, 31, 9, 'ink'); H.ell(g, 0, by2, 29.5, 7.8, 'hat1'); H.ell(g, -4, by2 - 1.4, 22, 4.6, 'hat2'); H.ell(g, 8, by2 + 2, 16, 3.6, 'hat0');
  g.beginPath(); g.moveTo(-16, by2 - 1);
  g.quadraticCurveTo(-14, by2 - 30, -6 + tip * 0.4, by2 - 40); g.quadraticCurveTo(4 + tip, by2 - 52, 18 + tip * 1.6, by2 - 50 + tip * 0.6);
  g.quadraticCurveTo(10 + tip, by2 - 40, 10, by2 - 28); g.quadraticCurveTo(14, by2 - 12, 16, by2 - 1); g.closePath();
  g.lineWidth = 3; g.strokeStyle = BP.ink; g.stroke(); H.fill(g, 'hat1');
  g.beginPath(); g.moveTo(2, by2 - 1); g.quadraticCurveTo(8, by2 - 24, 10, by2 - 28); g.quadraticCurveTo(10 + tip, by2 - 40, 18 + tip * 1.6, by2 - 50 + tip * 0.6); g.quadraticCurveTo(8 + tip, by2 - 36, 16, by2 - 1); g.closePath(); H.fill(g, 'hat0');
  g.beginPath(); g.moveTo(-16, by2 - 1); g.quadraticCurveTo(-14, by2 - 30, -6 + tip * 0.4, by2 - 40); g.lineTo(-4 + tip * 0.4, by2 - 38); g.quadraticCurveTo(-10, by2 - 24, -11, by2 - 1); g.closePath(); H.fill(g, 'hat2');
  // band and the star buckle
  g.beginPath(); g.moveTo(-16, by2 - 2); g.quadraticCurveTo(0, by2 + 1, 16, by2 - 2); g.lineTo(15, by2 - 8); g.quadraticCurveTo(0, by2 - 5, -15, by2 - 8); g.closePath(); H.fill(g, 'red');
  g.beginPath(); g.moveTo(-15, by2 - 7); g.quadraticCurveTo(0, by2 - 4, 15, by2 - 7); g.lineTo(15, by2 - 8); g.quadraticCurveTo(0, by2 - 5, -15, by2 - 8); g.closePath(); H.fill(g, 'red2');
  H.star(g, -5, by2 - 4.5, 4.6, 'ink'); H.star(g, -5, by2 - 4.5, 3.6, 'gd2'); H.ell(g, -6, by2 - 5.5, 0.9, 0.9, 'gd3');
  // a little star charm swinging from the tip
  const sx = 18 + tip * 1.6, sy = by2 - 50 + tip * 0.6;
  H.line(g, [sx, sy, sx + 2 + sw * 2, sy + 7], 'gd1', 1);
  H.star(g, sx + 2 + sw * 2, sy + 10, 4, 'ink'); H.star(g, sx + 2 + sw * 2, sy + 10, 3, 'gd3');
  // ---- the bristles of the broom, close to us ----
  g.save(); g.translate(0, 30);
  const fan = 1 + Math.abs(pitch) * 0.1;
  g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-24 * fan, 14, -22 * fan, 34); g.quadraticCurveTo(0, 42, 22 * fan, 34); g.quadraticCurveTo(24 * fan, 14, 8, 0); g.closePath();
  g.lineWidth = 3; g.strokeStyle = BP.ink; g.stroke(); H.fill(g, 'wd3');
  for (let i = -6; i <= 6; i++) { const x = i * 3.1; H.line(g, [x * 0.35, 3, x * 1.05, 34 - Math.abs(i) * 0.6], i % 3 === 0 ? 'wd4' : i % 3 === 1 ? 'wd2' : 'gd1', 1.2); }
  for (let i = -5; i <= 5; i++) { const x = i * 3.9; H.ell(g, x, 34 - Math.abs(i) * 0.6 + (i & 1), 2.2, 3, i & 1 ? 'wd4' : 'gd2'); }
  H.ell(g, 0, 4, 10, 4.5, 'ink'); H.ell(g, 0, 4, 9, 3.6, 'red'); H.ell(g, -2, 3, 5, 1.4, 'red2');
  // the lantern, hung from the binding on a short crook
  { const lx = -19 + sw * 1.5, ly = 18;
    H.line(g, [-8, 4, -18, 2, lx, ly - 8], 'wd1', 2.2);
    H.ell(g, lx, ly, 6.5, 7.5, 'lamp2'); H.ell(g, lx, ly, 4.6, 5.6, 'lamp'); H.ell(g, lx - 1, ly - 2, 2.2, 2.8, 'win4');
    H.rect(g, lx - 5, ly - 9, 10, 3, 'wd1'); H.rect(g, lx - 4, ly + 6, 8, 2, 'wd1'); }
  g.restore();
  // ---- the cat on the bristles, looking at us ----
  if (o.cat !== false) drawCat(g, 15, 30, o);
  g.restore();
  // a sparkle trail glow at the bristles is drawn live (game.js)
}
// スス, a little black cat facing the camera: sits at (x, y) (its seat); o.ph for the tail and ears, o.pose 'cheer' raises a paw
function drawCat(g, x, y, o) {
  const ph = (o.ph || 0) * Math.PI * 2, sw = Math.sin(ph * 2), blink = o.blink;
  g.save(); g.translate(x, y);
  // tail curling up behind
  const tl = [6, 4, 16, 0 + sw * 2, 18, -12 + sw * 3, 12, -18];
  H.curve(g, tl, 'ink', 7); H.curve(g, tl, 'ink3', 3.5);
  // body
  H.ell(g, 0, 4, 11, 10, 'ink'); H.ell(g, 0, 4, 9.6, 8.8, 'ink2'); H.ell(g, -3, 2, 4.5, 5, 'ink3');
  // paws
  H.ell(g, -5, 12, 4, 2.6, 'ink'); H.ell(g, 5, 12, 4, 2.6, 'ink'); H.ell(g, -5, 11.6, 2.8, 1.6, 'ink3'); H.ell(g, 5, 11.6, 2.8, 1.6, 'ink3');
  // head
  const hy = -10;
  const ea = sw * 0.08;
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 7, hy - 6); g.rotate(sd * (0.18 + (sd > 0 ? ea : 0)));
    H.poly(g, [-5, 3, 0, -9, 5, 3], 'ink'); H.poly(g, [-3.4, 2, 0, -6, 3.4, 2], 'ink3'); H.poly(g, [-1.8, 1.6, 0, -3.4, 1.8, 1.6], 'pk1');
    g.restore();
  }
  H.ell(g, 0, hy, 12, 10, 'ink'); H.ell(g, 0, hy, 10.6, 8.8, 'ink2'); H.ell(g, -4, hy - 3, 5, 3, 'ink3');
  // eyes: big, yellow, catching the lantern light
  for (const sd of [-1, 1]) {
    if (blink) { H.line(g, [sd * 4.6 - 2.6, hy, sd * 4.6 + 2.6, hy], 'gd2', 1.4); continue; }
    H.ell(g, sd * 4.6, hy - 0.5, 3.6, 4, 'ink'); H.ell(g, sd * 4.6, hy - 0.5, 3, 3.4, 'gd2'); H.ell(g, sd * 4.6, hy + 0.6, 2.4, 2, 'gd1');
    H.ell(g, sd * 4.6, hy - 0.2, 1, 2.6, 'ink'); H.ell(g, sd * 4.6 - 1, hy - 1.8, 0.9, 0.9, 'white');
  }
  H.poly(g, [-1.2, hy + 3.2, 1.2, hy + 3.2, 0, hy + 4.6], 'pk1');
  for (const sd of [-1, 1]) { H.line(g, [sd * 3, hy + 4, sd * 12, hy + 2.6], 'st5', 0.6); H.line(g, [sd * 3, hy + 4.8, sd * 12, hy + 5.4], 'st5', 0.6); }
  // collar and bell
  H.ell(g, 0, hy + 8.6, 8, 2.2, 'red'); H.ell(g, 0, hy + 11, 2.4, 2.4, 'ink'); H.ell(g, 0, hy + 11, 1.8, 1.8, 'gd2'); H.ell(g, -0.6, hy + 10.4, 0.6, 0.6, 'gd3');
  if (o.pose === 'cheer') { H.line(g, [8, 2, 14, -6], 'ink', 6); H.ell(g, 14, -7, 3, 3, 'ink3'); }
  g.restore();
}
// the witch as a screen picture: baked per (tilt step, pitch step, phase step, pose), kept
const WCACHE = new Map();
const TILTS = 11, TILT_MAX = 0.42, PITCHES = 5, PHASES = 6;
function witch(tilt, pitch, ph, pose, arm) {
  const ti = Math.max(0, Math.min(TILTS - 1, Math.round((tilt / TILT_MAX + 1) * (TILTS - 1) / 2)));
  const pi = Math.max(0, Math.min(PITCHES - 1, Math.round((pitch + 1) * (PITCHES - 1) / 2)));
  const hi = ((Math.floor(ph * PHASES) % PHASES) + PHASES) % PHASES;
  const ai = pose === 'throw' ? Math.max(0, Math.min(4, Math.round((arm || 0) * 4))) : 0;
  const key = ti + '|' + pi + '|' + hi + '|' + (pose || '') + '|' + ai;
  let c = WCACHE.get(key); if (c) return c;
  const can = cv(WW, WH), g = can.getContext('2d');
  drawWitch(g, { tilt: (ti / (TILTS - 1) * 2 - 1) * TILT_MAX, pitch: pi / (PITCHES - 1) * 2 - 1, ph: hi / PHASES, pose, arm: ai / 4 });
  c = toCanvas(finish(can, WPAL, BP.ink, 1), WW, WH); WCACHE.set(key, c);
  return c;
}

window.BroomArt = { BP, P, hex, pack, unpack, mix, css, INK, rndOf, finish, toCanvas, sprite, H, witch, drawWitch, drawCat, WW, WH, WX, WY, cv };
})();
