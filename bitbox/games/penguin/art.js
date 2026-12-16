/* PENGUIN SLIDER (ペンギン・スライダー) — the pictures, made once at load. claude/bitbox-penguin-spec.md §5.
   The 640×480 board: the pictures carry the detail of a late-80s high-resolution sprite-scaling board. A material
   palette (BP: snow, ice, rock, pine, the penguins, fish …) is what everything is drawn in: each picture is drawn with
   canvas paths, snapped to those colours (no in-between shades), made hard-edged and outlined with a dark 1-dot line.
   Then each course grades its pictures by its light (GRADE: the morning sun, the blue of the cavern, the aurora night,
   the grey of the blizzard, the sunset): a per-course colour grade over the snapped colours, as an arcade board's
   palette bank would — so the same seal is sunlit on the summit and blue in the cave.
   - world sprites (rocks, pines, seals, fish, flags, gates …) are Sprite = { w, h, d: Uint32Array (0 empty), ax, ay, u,
     m: [mips] }: u is dots per world unit, each mip the same picture drawn again at half the size (never a blurred shrink);
   - the screen pictures (the penguin sliding, the faces of the story) are plain canvases, made on first use and kept. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette (materials of an ice canyon) ---------------- */
const BP = {
  ink: '#0c0f1e', ink2: '#191e36', ink3: '#2a3152',
  // snow, from its blue shadow to the sunlit crust
  sn0: '#4d628f', sn1: '#7088ba', sn2: '#9cb3e0', sn3: '#c6d9f6', sn4: '#e6f1ff', sn5: '#ffffff',
  // ice, from the deep blue of a crevasse to the white of a frosted edge
  ic0: '#08203f', ic1: '#0f3868', ic2: '#1a5b98', ic3: '#3486c6', ic4: '#62b4e6', ic5: '#a2dff8', ic6: '#d8f5ff',
  // rock
  rk0: '#18161f', rk1: '#2a2633', rk2: '#403949', rk3: '#5b5164', rk4: '#7d7184', rk5: '#a497a6',
  // pines
  pn0: '#0a2522', pn1: '#123b33', pn2: '#1d5646', pn3: '#2f735c', pn4: '#4b9274',
  // wood
  wd0: '#2c1810', wd1: '#4b2a19', wd2: '#784325', wd3: '#a66338', wd4: '#d1935a',
  // the penguins: black backs with a blue sheen, white bellies, orange beaks and feet
  pg0: '#0e1120', pg1: '#1d2339', pg2: '#2f3858', pg3: '#475381', pg4: '#6a7ab0',
  bl0: '#b9c3de', bl1: '#dfe5f5', bl2: '#f7f9ff',
  or0: '#7c2c0e', or1: '#c4561a', or2: '#f08f2e', or3: '#ffc262',
  // Pino's scarf (red wool), his goggles (brass and a teal lens)
  rd0: '#560d1a', rd1: '#981a2b', rd2: '#d4313c', rd3: '#ff675a', rd4: '#ffb0a0',
  gl0: '#3c2a0e', gl1: '#a77a1e', gl2: '#e8b83a', gl3: '#fff08a',
  ln0: '#0c4a5c', ln1: '#2299b2', ln2: '#7ee6f6',
  // fish (silver-blue) and the golden fish
  fs0: '#123a5a', fs1: '#2970a2', fs2: '#5cb0d8', fs3: '#b4eaff',
  gd0: '#6e4206', gd1: '#c0800e', gd2: '#f2bd28', gd3: '#fff08a',
  // seals (grey), walruses (brown) and their tusks
  sl0: '#272b3a', sl1: '#454c63', sl2: '#6b7490', sl3: '#959fba', sl4: '#c4cbe0',
  wl0: '#3a2216', wl1: '#673c26', wl2: '#95603e', wl3: '#c48a60', wl4: '#eab88e', tk: '#f2ead0',
  // flags, signs, banners
  bu0: '#13246a', bu1: '#2449c4', bu2: '#5a86ff', ye1: '#d69a12', ye2: '#ffd02e', ye3: '#fff09a',
  gn1: '#1f8a3e', gn2: '#4cc46a', pk1: '#e04c8e', pk2: '#ff9ac6',
  // skies
  sk0: '#174592', sk1: '#2f6dc8', sk2: '#5c9ae6', sk3: '#99c6f6', sk4: '#d4ebff',
  nt0: '#040716', nt1: '#0a1232', nt2: '#132055', nt3: '#21367c',
  au0: '#0a382c', au1: '#169c6c', au2: '#52eeaa', au3: '#c0ffe4', ap1: '#7c3cc0', ap2: '#c070f0',
  ss0: '#32205c', ss1: '#7c3874', ss2: '#d85c66', ss3: '#ff9656', ss4: '#ffd27a', ss5: '#fff2c0',
  sea0: '#06213e', sea1: '#0c3c66', sea2: '#1a6496', sea3: '#3c94c4',
  white: '#ffffff', cream: '#fff4dc', cream2: '#e8d6ae', red: '#d4313c',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const P = {}; for (const k in BP) P[k] = hex(BP[k]);
const INK = pack(P.ink);
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const ALL = Object.values(BP);

/* ---------------- the courses' light (a colour grade over the snapped colours) ----------------
   mul: per channel; add: lifted shadows; hi: how much of the white stays white (snow glare survives a dark grade) */
const GRADE = [
  { mul: [1.0, 1.0, 1.0], add: [0, 0, 0], hi: 0 },                // 0 SNOWCAP SUMMIT — morning
  { mul: [0.50, 0.70, 0.98], add: [0, 8, 26], hi: 0.15 },         // 1 CRYSTAL CAVERN — blue ice light
  { mul: [0.42, 0.58, 0.84], add: [2, 14, 22], hi: 0.1 },         // 2 AURORA GORGE — night under the aurora
  { mul: [0.80, 0.84, 0.92], add: [22, 24, 32], hi: 0.3 },        // 3 BLIZZARD PASS — grey storm light
  { mul: [1.04, 0.80, 0.72], add: [22, 4, 14], hi: 0.2 },         // 4 GLACIER FALLS — the sunset
  { mul: [1.0, 1.0, 1.0], add: [0, 0, 0], hi: 0 },                // 5 the practice slope (as the morning)
];
function gradeOf(si) { return GRADE[si] || GRADE[0]; }
function gradeWord(v, G) {
  if (!v || G === GRADE[0]) return v;
  const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, l = (r + g + b) / 765, h = l > 0.85 ? G.hi * (l - 0.85) / 0.15 : 0;
  const R = r * G.mul[0] + G.add[0], Gg = g * G.mul[1] + G.add[1], B = b * G.mul[2] + G.add[2];
  return pack([R + (r - R) * h, Gg + (g - Gg) * h, B + (b - B) * h]);
}
function gradeData(d, G) { if (!G || G === GRADE[0]) return d; const o = new Uint32Array(d.length); for (let i = 0; i < d.length; i++) o[i] = d[i] ? gradeWord(d[i], G) : 0; return o; }
function gradeCss(h, si) { const v = gradeWord(pack(hex(h)), gradeOf(si)); return css(unpack(v)); }

/* ---------------- dots from paths ---------------- */
// snap every pixel to the nearest colour of the list (the shades the picture was drawn with), alpha cut hard, then a dark
// outline round what is there. pal: array of '#hex' (or null: keep the colours); ol: the outline colour; ow: 0 or 1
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
// a world sprite: wU × hU world units, anchored at (axU, ayU) units from its top-left, drawn by fn(g, u) in units, at u dots
// a unit and again at each half down to a few dots across. o: { pal, ol, ow (default 1), min, G (the course's grade) }
function sprite(wU, hU, axU, ayU, u, fn, o) {
  o = o || {};
  const mk = uu => {
    const pad = 2, w = Math.max(2, Math.ceil(wU * uu) + pad * 2), h = Math.max(2, Math.ceil(hU * uu) + pad * 2);
    const c = cv(w, h), g = c.getContext('2d');
    g.translate(pad, pad); g.scale(uu, uu); fn(g, uu);
    const d = gradeData(finish(c, o.pal === undefined ? ALL : o.pal, o.ol, o.ow == null ? 1 : o.ow), o.G);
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
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  // a closed smooth blob through points
  blob(g, pts, c) {
    const n = pts.length / 2; g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i % n, b = (i + 1) % n, mx = (pts[a * 2] + pts[b * 2]) / 2, my = (pts[a * 2 + 1] + pts[b * 2 + 1]) / 2;
      if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(pts[a * 2], pts[a * 2 + 1], mx, my);
    }
    g.closePath(); H.fill(g, c);
  },
  star(g, x, y, r, c, n, k) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
  // a sparkle (4-point)
  glint(g, x, y, r, c) { H.poly(g, [x, y - r, x + r * 0.22, y - r * 0.22, x + r, y, x + r * 0.22, y + r * 0.22, x, y + r, x - r * 0.22, y + r * 0.22, x - r, y, x - r * 0.22, y - r * 0.22], c); },
};

/* =====================================================================================================
   PINO (ピーノ), the player, seen from behind as he slides down on his belly, head first, flippers out, feet kicking.
   Drawn in a 160×150 box, his belly's touch on the snow at (80, 112).
   o: { lean (-1 … 1, his roll as he steers), ph (0..1, the scarf, the feet, the flippers), pose:
        'slide' | 'tuck' (flippers back: the dash) | 'brake' (flippers dug in) | 'air' (flippers out wide, feet up) |
        'land' (squashed) | 'hurt' (dazed, tumbling: drawn rotated by the game) | 'cheer' (up on his feet, waving) |
        'fall' (flailing, seen from above as he drops), squash (0..1) }
   ===================================================================================================== */
const PW = 160, PH = 150, PX = 80, PY = 112;
// the kits: 0 is Pino's; the rest dress the penguins racing him down (game.js rivals)
const KITS = [
  { scarf: ['rd0', 'rd1', 'rd2'], goggles: 1 },
  { scarf: ['bu0', 'bu1', 'bu2'], hat: ['bu0', 'bu1', 'bu2'], stripe: 'white' },
  { scarf: ['gn1', 'gn1', 'gn2'], stripe: 'ye2' },
  { scarf: ['ye1', 'ye2', 'ye3'], hat: ['rd1', 'rd2', 'rd3'] },
  { scarf: ['pk1', 'pk1', 'pk2'], hat: ['pk1', 'pk1', 'pk2'], stripe: 'white' },
  { scarf: ['ss0', 'ap1', 'ap2'], stripe: 'ye3' },
  { scarf: ['ln0', 'ln1', 'ln2'], hat: ['ye1', 'ye2', 'ye3'] },
  { scarf: ['or0', 'or1', 'or2'], hat: ['gn1', 'gn1', 'gn2'], stripe: 'white' },
];
function drawPino(g, o) {
  const ph = (o.ph || 0) * Math.PI * 2, lean = o.lean || 0, pose = o.pose || 'slide', sq = o.squash || 0;
  // the kit: Pino's red scarf and brass goggles; a rival wears its own scarf colours and maybe a knitted hat (KITS)
  const kit = o.kit || KITS[0], SC = kit.scarf;
  const sw = Math.sin(ph), sw2 = Math.sin(ph * 2 + 1), cw = Math.cos(ph);
  g.save(); g.translate(PX, PY);
  if (pose === 'cheer') { drawPinoStand(g, o); g.restore(); return; }
  g.rotate(lean * 0.32);
  g.scale(1 + sq * 0.18, 1 - sq * 0.22);
  const air = pose === 'air' || pose === 'fall', tuck = pose === 'tuck', brake = pose === 'brake';
  // ---- the snow spray from his belly (only on the snow) ----
  // (drawn by the game as particles)
  // ---- feet, kicking behind (nearest to us) ----
  for (const sd of [-1, 1]) {
    const kick = air ? -6 : sd * sw * 5, fx = sd * (11 + (air ? 6 : 0)), fy = 30 + kick * 0.6;
    g.save(); g.translate(fx, fy); g.rotate(sd * (0.35 + (air ? 0.4 : 0)) + kick * 0.03);
    H.poly(g, [-1, -6, 9 * sd, 10, 3 * sd, 14, -4 * sd, 14, -9 * sd, 9], 'ink');
    H.poly(g, [0, -4, 7.5 * sd, 9.5, 2.5 * sd, 12.5, -3.5 * sd, 12.5, -7.5 * sd, 8.5], 'or1');
    H.poly(g, [0, -3, 4 * sd, 9, 0, 11.5, -4 * sd, 8.5], 'or2');
    // webs and toes
    H.line(g, [0, -2, 6 * sd, 10.5], 'or0', 0.8); H.line(g, [0, -2, -6 * sd, 9.5], 'or0', 0.8); H.line(g, [0, -2, 0, 12], 'or3', 0.6);
    g.restore();
  }
  // ---- the tail: a little fan of stiff feathers ----
  H.poly(g, [-7, 22, 0, 33, 7, 22, 0, 18], 'ink'); H.poly(g, [-5, 22, 0, 30, 5, 22, 0, 19], 'pg1');
  // ---- the body: a long teardrop pointing away, the back black with a blue sheen ----
  const bodyLen = tuck ? 48 : 44, bw = tuck ? 20 : 22;
  g.beginPath(); g.ellipse(0, -4, bw + 2, bodyLen / 2 + 8, 0, 0, Math.PI * 2); H.fill(g, 'ink');
  // the white belly showing at his sides (more on the side he leans away from)
  const showR = Math.max(0, lean) * 5 + 2, showL = Math.max(0, -lean) * 5 + 2;
  H.ell(g, -bw + 2 - showL * 0.2, 0, 4 + showL, 20, 'bl1'); H.ell(g, bw - 2 + showR * 0.2, 0, 4 + showR, 20, 'bl1');
  H.ell(g, -bw + 3, 4, 2 + showL * 0.5, 14, 'bl0'); H.ell(g, bw - 3, 4, 2 + showR * 0.5, 14, 'bl0');
  H.ell(g, 0, -4, bw, bodyLen / 2 + 6, 'pg1');
  H.ell(g, 0, -6, bw - 4, bodyLen / 2 + 2, 'pg2');
  // feathers: rows of soft scallops down the back
  for (let r = 0; r < 6; r++) { const y = -22 + r * 7, w2 = (bw - 6) * Math.sqrt(Math.max(0.15, 1 - ((y + 4) / (bodyLen / 2 + 4)) ** 2)); for (let x = -w2; x <= w2; x += 6) H.ell(g, x + (r & 1) * 3, y, 2.6, 1.6, r < 2 ? 'pg3' : 'pg1'); }
  // the sheen of the sky on his back (a long highlight, shifted by the lean)
  H.ell(g, -6 - lean * 4, -12, 5, 14, 'pg3', -0.15); H.ell(g, -7 - lean * 4, -16, 2, 7, 'pg4', -0.15);
  // ---- flippers, out like little wings (back for the dash, down into the snow for the brake, up in the air) ----
  for (const sd of [-1, 1]) {
    let a0 = sd * (1.25 + sw2 * 0.08), len = 22;
    if (tuck) { a0 = sd * 2.55; len = 20; }
    if (brake) { a0 = sd * 1.45; len = 23; }
    if (air) a0 = sd * (0.95 + sw * 0.25);
    if (lean * sd > 0.3) a0 += sd * 0.2;   // the outer flipper lifts in a turn
    const ox = sd * (bw - 6), oy = -12, ex = ox + Math.sin(a0) * len, ey = oy - Math.cos(a0) * len;
    g.beginPath(); g.moveTo(ox - 4, oy - 4); g.quadraticCurveTo(ox + (ex - ox) * 0.6 - 4, oy + (ey - oy) * 0.6 - 3, ex, ey); g.quadraticCurveTo(ox + (ex - ox) * 0.6 + 4, oy + (ey - oy) * 0.6 + 4, ox + 3, oy + 6); g.closePath();
    g.lineWidth = 3; g.strokeStyle = BP.ink; g.stroke(); H.fill(g, 'pg1');
    g.beginPath(); g.moveTo(ox - 2, oy - 2); g.quadraticCurveTo(ox + (ex - ox) * 0.55 - 2, oy + (ey - oy) * 0.55 - 2, ex, ey); g.lineTo(ox + (ex - ox) * 0.6, oy + (ey - oy) * 0.6 + 1); g.closePath(); H.fill(g, 'pg3');
    if (brake) for (let k = 0; k < 4; k++) H.ell(g, ex + (k - 1.5) * 3, ey + 2 + (k & 1), 2.4, 1.6, 'sn4');   // snow kicked up
  }
  // ---- the head, far end, seen from behind and above: a round black crown, goggles' strap, a tuft ----
  const hy = -bodyLen / 2 - 14 - (air ? 2 : 0), hx = lean * 2;
  H.ell(g, hx, hy, 15, 14, 'ink'); H.ell(g, hx, hy, 13.5, 12.5, 'pg1'); H.ell(g, hx - 4, hy - 4, 7, 5, 'pg2'); H.ell(g, hx - 5, hy - 6, 3, 2, 'pg4');
  // cheeks: the white of his face peeking at the sides
  H.ell(g, hx - 12, hy + 3, 3, 5, 'bl1'); H.ell(g, hx + 12, hy + 3, 3, 5, 'bl1');
  // the goggles' strap round the back of his head, the brass rims peeking out at the sides
  if (kit.goggles) {
    g.beginPath(); g.ellipse(hx, hy + 1, 14.2, 5.5, 0, 0.05, Math.PI - 0.05); g.lineWidth = 3.6; g.strokeStyle = BP.ink; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = BP.wd2; g.stroke();
    H.ell(g, hx - 13.5, hy + 1, 3.6, 4.2, 'ink'); H.ell(g, hx - 13.5, hy + 1, 2.6, 3.2, 'gl2'); H.ell(g, hx + 13.5, hy + 1, 3.6, 4.2, 'ink'); H.ell(g, hx + 13.5, hy + 1, 2.6, 3.2, 'gl2');
    H.rect(g, hx - 2, hy + 3.5, 4, 2, 'gl1');   // the buckle
  }
  if (kit.hat) {
    // a knitted hat pulled down over the crown: ribbed brim, a bobble on top that bounces
    const HC = kit.hat;
    g.beginPath(); g.ellipse(hx, hy - 2, 14.5, 12, 0, Math.PI, 0); g.lineTo(hx + 14.5, hy + 1); g.lineTo(hx - 14.5, hy + 1); g.closePath(); H.fill(g, 'ink');
    g.beginPath(); g.ellipse(hx, hy - 2, 13, 10.6, 0, Math.PI, 0); g.closePath(); H.fill(g, HC[1]);
    H.ell(g, hx - 4, hy - 7, 5, 3, HC[2]);
    for (let k = -4; k <= 4; k++) H.rect(g, hx + k * 3 - 0.5, hy - 1.5, 1, 3.5, k & 1 ? HC[0] : HC[2]);
    H.rect(g, hx - 14, hy - 2, 28, 1, 'ink');
    const by = hy - 14 - Math.abs(sw) * 1.5;
    H.ell(g, hx + sw, by, 5.2, 4.8, 'ink'); H.ell(g, hx + sw, by, 4.2, 3.8, 'white'); H.ell(g, hx + sw - 1.2, by - 1.2, 1.8, 1.4, 'sn3');
  } else {
    // the tuft: three curly feathers on top, bobbing
    for (let k = -1; k <= 1; k++) H.curve(g, [hx + k * 3, hy - 11, hx + k * 5 + sw * 1.5, hy - 17, hx + k * 7 + sw * 2.5, hy - 19 + Math.abs(k)], 'ink', 3.4);
    for (let k = -1; k <= 1; k++) H.curve(g, [hx + k * 3, hy - 11, hx + k * 5 + sw * 1.5, hy - 17, hx + k * 7 + sw * 2.5, hy - 19 + Math.abs(k)], 'pg2', 1.6);
  }
  // ---- the scarf: red wool round his neck, two long tails flying back at us ----
  const ny = hy + 12;
  H.ell(g, hx, ny, 15, 5.5, 'ink'); H.ell(g, hx, ny, 13.5, 4.4, SC[1]); H.ell(g, hx - 2, ny - 1, 9, 2.2, SC[2]);
  for (let k = -5; k <= 5; k++) H.rect(g, hx + k * 2.4 - 0.4, ny - 3, 0.9, 6, k & 1 ? SC[0] : SC[1]);   // the knit ribs
  for (const [sd, ln, off] of [[1, 1, 0], [-1, 0.78, 1.7]]) {
    const pts = [hx + sd * 5, ny + 2];
    for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push(hx + sd * (5 + t * 12) + Math.sin(ph * 1.2 + off + t * 4) * 7 * t, ny + 2 + t * 40 * ln + Math.cos(ph + off + t * 5) * 3 * t); }
    H.curve(g, pts, 'ink', 9.5); H.curve(g, pts, SC[1], 6.6);
    const p2 = pts.slice(); for (let i = 0; i < p2.length; i += 2) p2[i] -= sd * 1.6; H.curve(g, p2, SC[2], 2.4);
    // the stripes across the tail and the fringe at its end
    for (let i = 1; i < 5; i += 2) { const x = pts[i * 2], y = pts[i * 2 + 1]; H.ell(g, x, y, 3.6, 1.4, kit.stripe || 'cream', 0.2 * sd); }
    const ex = pts[pts.length - 2], ey = pts[pts.length - 1];
    for (let i = -1; i <= 1; i++) H.line(g, [ex, ey, ex + i * 2.5 + sd * 1.5, ey + 5], SC[2], 1.6);
  }
  g.restore();
}
// Pino up on his feet (the finish, the clear): from behind, turning to wave
function drawPinoStand(g, o) {
  const ph = (o.ph || 0) * Math.PI * 2, sw = Math.sin(ph * 2);
  // feet
  for (const sd of [-1, 1]) { H.ell(g, sd * 8, 4, 8, 4, 'ink'); H.ell(g, sd * 8, 3.4, 6.6, 3, 'or1'); H.ell(g, sd * 7, 2.6, 3, 1.4, 'or2'); }
  // body: a standing egg, back to us
  H.ell(g, 0, -26, 22, 30, 'ink'); H.ell(g, 0, -26, 20.5, 28.5, 'pg1'); H.ell(g, -6, -34, 9, 16, 'pg2'); H.ell(g, -8, -38, 3, 8, 'pg3');
  H.ell(g, -19, -20, 3, 14, 'bl1'); H.ell(g, 19, -20, 3, 14, 'bl1');
  // flippers: the left down, the right up and waving
  H.ell(g, -21, -24, 6, 16, 'ink', 0.3); H.ell(g, -21, -24, 4.6, 14.6, 'pg1', 0.3);
  g.save(); g.translate(18, -40); g.rotate(-2.3 + sw * 0.35); H.ell(g, 0, 12, 6, 16, 'ink'); H.ell(g, 0, 12, 4.6, 14.6, 'pg1'); H.ell(g, -1, 8, 2, 8, 'pg3'); g.restore();
  // head turned a little to us: the white cheek, an eye, the beak
  const hy = -62;
  H.ell(g, 0, hy, 16, 15, 'ink'); H.ell(g, 0, hy, 14.5, 13.5, 'pg1'); H.ell(g, -4, hy - 5, 7, 5, 'pg2');
  H.ell(g, 9, hy + 2, 7, 8, 'bl2'); H.ell(g, 11, hy, 2.2, 2.8, 'ink'); H.ell(g, 11.6, hy - 1, 0.9, 1, 'white');
  H.poly(g, [14, hy + 3, 24, hy + 5, 14, hy + 8], 'ink'); H.poly(g, [14.5, hy + 4, 22, hy + 5.2, 14.5, hy + 7], 'or2');
  H.ell(g, 8, hy + 7, 2.6, 1.6, 'pk2');
  // goggles pushed up on his head
  H.ell(g, -3, hy - 11, 14, 4, 'ink'); H.ell(g, -3, hy - 11, 12.6, 3, 'wd2');
  for (const dx of [-8, 4]) { H.ell(g, dx, hy - 12, 6, 5, 'ink'); H.ell(g, dx, hy - 12, 4.8, 3.8, 'gl2'); H.ell(g, dx, hy - 12, 3.4, 2.6, 'ln1'); H.ell(g, dx - 1, hy - 13, 1.2, 1, 'ln2'); }
  for (let k = -1; k <= 1; k++) H.curve(g, [k * 3, hy - 13, k * 5, hy - 20, k * 7 + 1, hy - 22], 'ink', 3.2);
  // scarf
  H.ell(g, 0, hy + 13, 15, 5, 'ink'); H.ell(g, 0, hy + 13, 13.5, 4, 'rd1');
  H.curve(g, [-6, hy + 15, -10, hy + 28 + sw * 2, -12 - sw * 3, hy + 40], 'ink', 9); H.curve(g, [-6, hy + 15, -10, hy + 28 + sw * 2, -12 - sw * 3, hy + 40], 'rd1', 6);
  H.ell(g, -10, hy + 28, 3.4, 1.4, 'cream');
}
const PPAL = ['ink', 'ink2', 'ink3', 'pg0', 'pg1', 'pg2', 'pg3', 'pg4', 'bl0', 'bl1', 'bl2', 'or0', 'or1', 'or2', 'or3', 'rd0', 'rd1', 'rd2', 'rd3', 'gl0', 'gl1', 'gl2', 'gl3',
  'ln0', 'ln1', 'ln2', 'wd1', 'wd2', 'cream', 'cream2', 'white', 'sn3', 'sn4', 'pk2'].map(k => BP[k]);
const PCACHE = new Map();
const LEANS = 9, PHASES = 8;
// the slider as a screen picture, baked per (lean step, phase, pose, squash step, course light) and kept
function pino(lean, ph, pose, squash, si) {
  const li = Math.max(0, Math.min(LEANS - 1, Math.round((lean + 1) * (LEANS - 1) / 2)));
  const hi = ((Math.floor((ph || 0) * PHASES) % PHASES) + PHASES) % PHASES, qi = Math.round(Math.max(0, Math.min(1, squash || 0)) * 3);
  const key = li + '|' + hi + '|' + (pose || '') + '|' + qi + '|' + (si || 0);
  let c = PCACHE.get(key); if (c) return c;
  if (PCACHE.size > 600) PCACHE.clear();
  const can = cv(PW, PH), g = can.getContext('2d');
  drawPino(g, { lean: li / (LEANS - 1) * 2 - 1, ph: hi / PHASES, pose, squash: qi / 3 });
  c = toCanvas(gradeData(finish(can, PPAL, BP.ink, 1), gradeOf(si || 0)), PW, PH); PCACHE.set(key, c);
  return c;
}

// a rival as a world sprite (it stands in the run, behind rocks and in front of them): Pino's picture in another kit, at
// Pino's own size (86 dots a unit is the slider's scale at the camera's distance), baked per (kit, lean, phase, pose, light)
const RCACHE = new Map();
function rival(kit, lean, ph, pose, si) {
  const key = kit + '|' + lean + '|' + ph + '|' + pose + '|' + (si || 0);
  let s = RCACHE.get(key); if (s) return s;
  if (RCACHE.size > 400) RCACHE.clear();
  const U = 86, pal = PPAL.concat(KITS[kit].scarf.concat(KITS[kit].hat || [], [KITS[kit].stripe || 'cream']).map(k => BP[k]));
  s = sprite(PW / U, PH / U, PX / U, PY / U, U, (g, uu) => { g.scale(1 / U, 1 / U); drawPino(g, { lean: lean / 2, ph: ph / 4, pose, kit: KITS[kit] }); }, { pal, G: gradeOf(si || 0), min: 6 });
  RCACHE.set(key, s); return s;
}

// Pino on his feet, waving (the mode select, the screens): baked per phase step (8), anchor at his feet (60, 116)
const SCACHE = [];
function pinoStand(ph) {
  const i = ((Math.floor((ph || 0) * 8) % 8) + 8) % 8; if (SCACHE[i]) return SCACHE[i];
  const can = cv(120, 124), g = can.getContext('2d'); g.translate(60, 116); drawPinoStand(g, { ph: i / 8 });
  return SCACHE[i] = toCanvas(finish(can, PPAL, BP.ink, 1), 120, 124);
}
window.PenguinArt = { BP, P, ALL, hex, pack, unpack, mix, css, INK, rndOf, finish, toCanvas, sprite, H, GRADE, gradeOf, gradeWord, gradeData, gradeCss, pino, pinoStand, drawPino, rival, KITS, PW, PH, PX, PY, cv };
})();
