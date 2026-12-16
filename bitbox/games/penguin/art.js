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
  const sw = Math.sin(ph), sw2 = Math.sin(ph * 2 + 1);
  g.save(); g.translate(PX, PY);
  if (pose === 'cheer') { drawPinoStand(g, o); g.restore(); return; }
  g.rotate(lean * 0.26);
  g.scale(1 + sq * 0.16, 1 - sq * 0.2);
  const air = pose === 'air', fall = pose === 'fall', tuck = pose === 'tuck', brake = pose === 'brake';
  // a plump little body, a big round head held up to look down the run (chibi: the head is nearly as wide as the body)
  const bx = 0, by = -20, brx = tuck ? 24 : 27, bry = tuck ? 31 : 29;
  const hx = lean * 5, hy = by - bry - 8 + (tuck ? 6 : 0) - (air ? 3 : 0), hr = 21;
  // ---- flippers: chunky round paddles, white on their trailing edge ----
  const flipper = sd => {
    let a = sd * (1.55 + sw2 * 0.07), len = 27, wd = 9;
    if (tuck) { a = sd * 2.7; len = 25; }
    if (brake) { a = sd * 1.85; len = 28; }
    if (air) a = sd * (1.05 + sw * 0.18);
    if (fall) a = sd * (0.6 + Math.sin(ph * 3 + sd) * 0.5);
    if (lean * sd > 0.3) a += sd * 0.22;
    const ox = sd * (brx - 7), oy = by - 10;
    g.save(); g.translate(ox, oy); g.rotate(a);
    // the paddle points up (−y) at rotation 0: a rounded blade
    g.beginPath(); g.moveTo(-wd * 0.7, 2); g.quadraticCurveTo(-wd - 1, -len * 0.55, -1, -len - 2); g.quadraticCurveTo(wd + 1, -len * 0.5, wd * 0.8, 2); g.closePath(); H.fill(g, 'ink');
    g.beginPath(); g.moveTo(-wd * 0.7 + 1.5, 1); g.quadraticCurveTo(-wd + 0.5, -len * 0.55, -1, -len); g.quadraticCurveTo(wd - 0.5, -len * 0.5, wd * 0.8 - 1.5, 1); g.closePath(); H.fill(g, 'pg1');
    // the trailing edge (toward us) shows the white underside
    g.beginPath(); g.moveTo(sd * (wd * 0.8 - 2), 0); g.quadraticCurveTo(sd * (wd - 1), -len * 0.5, -1, -len + 1); g.quadraticCurveTo(sd * (wd - 3.5), -len * 0.45, sd * (wd * 0.8 - 4.5), 0); g.closePath(); H.fill(g, 'bl1');
    // the light along its leading edge
    H.curve(g, [-sd * (wd * 0.5), -2, -sd * (wd * 0.55), -len * 0.5, -1, -len + 3], 'pg3', 1.6);
    g.restore();
    if (brake) for (let k = 0; k < 5; k++) { const ex = ox + Math.sin(a) * len, ey = oy - Math.cos(a) * len; H.ell(g, ex + (k - 2) * 3.4, ey + 3 + (k & 1) * 2, 2.8, 2, k & 1 ? 'sn4' : 'white'); }
  };
  flipper(-1); flipper(1);
  // ---- the head (farther off than the body: drawn first, the shoulders and the scarf come over its chin) ----
  {
    const turn = Math.max(-1, Math.min(1, lean * 1.25)), td = Math.sign(turn), ta = Math.abs(turn);
    H.ell(g, hx, hy, hr + 1.6, hr - 0.4, 'ink');
    // the face's white showing at the cheeks (more on the side he looks to)
    for (const sd of [-1, 1]) { const k = sd === td ? ta : 0; H.ell(g, hx + sd * (hr - 3 - k * 2), hy + 4, 4.5 + k * 4, 8 + k * 2, 'bl2'); H.ell(g, hx + sd * (hr - 2.5 - k * 2), hy + 6, 2.5 + k * 2, 5, 'bl0'); }
    // the back of his head: black with a blue sheen, a lighter crown, the sky's shine
    g.beginPath(); g.ellipse(hx - turn * 3, hy, hr - 1, hr - 2, 0, 0, Math.PI * 2); H.fill(g, 'pg1');
    H.ell(g, hx - turn * 3, hy + 6, hr - 4, hr - 10, 'pg0');
    H.ell(g, hx - turn * 3, hy - 1, hr - 3, hr - 6, 'pg1');
    H.ell(g, hx - turn * 3 - 4, hy - 6, 11, 8, 'pg2');
    H.ell(g, hx - turn * 3 - 7, hy - 10, 5, 3.4, 'pg3', -0.4); H.ell(g, hx - turn * 3 - 9, hy - 11.5, 2, 1.3, 'pg4', -0.4);
    // feather texture: soft little crescents over the back of the head
    for (const [fx, fy] of [[-8, 4], [0, 6], [8, 4], [-4, 10], [4, 10], [-11, -1], [11, -1]]) H.curve(g, [hx - turn * 3 + fx - 2.2, hy + fy, hx - turn * 3 + fx, hy + fy + 1.4, hx - turn * 3 + fx + 2.2, hy + fy], 'pg2', 1);
    // looking into the turn: one big glossy eye, the blush, the tip of the beak past his cheek
    if (ta > 0.25) {
      const ex = hx + td * (hr - 6), ey = hy + 1, s = Math.min(1, (ta - 0.25) / 0.6);
      H.ell(g, ex, ey, 2.8 * s + 0.8, 3.6 * s + 0.8, 'ink'); H.ell(g, ex - td * 0.6, ey - 1.4, 1.1 * s + 0.3, 1.2 * s + 0.3, 'white');
      H.ell(g, ex + td * 1, ey + 5.5, 3.2 * s, 1.8 * s, 'pk2');
      H.poly(g, [hx + td * (hr - 1), hy + 4, hx + td * (hr + 4 + 5 * s), hy + 6.5, hx + td * (hr - 1), hy + 9], 'ink');
      H.poly(g, [hx + td * (hr - 0.5), hy + 5, hx + td * (hr + 2.5 + 5 * s), hy + 6.6, hx + td * (hr - 0.5), hy + 8], 'or2');
    }
    if (kit.goggles) {
      // the goggles: a stitched leather strap round the back of his head, the brass rims riding at his temples
      g.beginPath(); g.ellipse(hx, hy - 1, hr - 0.5, 7, 0, 0.08, Math.PI - 0.08); g.lineWidth = 5; g.strokeStyle = BP.ink; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = BP.wd2; g.stroke();
      g.beginPath(); g.ellipse(hx, hy - 1.6, hr - 0.5, 6.4, 0, 0.3, Math.PI - 0.3); g.lineWidth = 0.8; g.strokeStyle = BP.wd3; g.setLineDash([1.6, 1.6]); g.stroke(); g.setLineDash([]);
      H.rect(g, hx - 3, hy + 4, 6, 3.4, 'ink'); H.rect(g, hx - 2.2, hy + 4.6, 4.4, 2.2, 'gl2'); H.rect(g, hx - 0.6, hy + 4.6, 1.2, 2.2, 'gl0');   // the buckle
      for (const sd of [-1, 1]) {
        const rx = hx + sd * (hr - 1.5) + turn * 2, ry = hy - 2;
        H.ell(g, rx, ry, 5.4, 6.2, 'ink'); H.ell(g, rx, ry, 4.4, 5.2, 'gl1'); H.ell(g, rx - 0.8, ry - 0.8, 3.2, 4, 'gl2'); H.ell(g, rx + sd * 1.2, ry, 2.2, 3.2, 'ln1'); H.ell(g, rx + sd * 0.8, ry - 1.2, 0.9, 1.3, 'ln2');
        H.ell(g, rx - 1.6, ry - 3.2, 0.9, 0.7, 'gl3');
      }
    }
    if (kit.hat) {
      // a knitted hat pulled down over the crown: ribbed brim, a bobble on top that bounces
      const HC = kit.hat;
      g.beginPath(); g.ellipse(hx, hy - 3, hr + 0.5, hr - 4, 0, Math.PI, 0); g.lineTo(hx + hr + 0.5, hy + 1); g.lineTo(hx - hr - 0.5, hy + 1); g.closePath(); H.fill(g, 'ink');
      g.beginPath(); g.ellipse(hx, hy - 3, hr - 1, hr - 5.5, 0, Math.PI, 0); g.closePath(); H.fill(g, HC[1]);
      H.ell(g, hx - 6, hy - 10, 7, 4.4, HC[2]);
      for (let k = -3; k <= 3; k++) H.curve(g, [hx + k * 5, hy - 3, hx + k * 4.4, hy - 10, hx + k * 3, hy - 16], HC[0], 0.8);
      g.beginPath(); g.rect(hx - hr, hy - 3, hr * 2, 5); H.fill(g, 'ink'); g.beginPath(); g.rect(hx - hr + 1, hy - 2.2, hr * 2 - 2, 3.4); H.fill(g, HC[2]);
      for (let k = -6; k <= 6; k++) H.rect(g, hx + k * 3 - 0.5, hy - 2.2, 1, 3.4, HC[0]);
      const by2 = hy - hr - 1 - Math.abs(sw) * 2;
      H.ell(g, hx + sw * 1.5, by2, 6.4, 6, 'ink'); H.ell(g, hx + sw * 1.5, by2, 5.2, 4.8, 'white'); H.ell(g, hx + sw * 1.5 + 1.2, by2 + 1.4, 3, 2.4, 'sn3'); H.ell(g, hx + sw * 1.5 - 1.6, by2 - 1.6, 1.8, 1.4, 'white');
    } else {
      // the cowlick: three springy feathers on his crown, bobbing as he goes
      for (let k = -1; k <= 1; k++) {
        const pts = [hx + k * 3, hy - hr + 4, hx + k * 5 + sw * 1.6, hy - hr - 4, hx + k * 8 + sw * 2.6, hy - hr - 6 + Math.abs(k) * 2, hx + k * 9 + sw * 2.4, hy - hr - 2 + Math.abs(k) * 2];
        H.curve(g, pts, 'ink', 4.6); H.curve(g, pts, 'pg2', 2.4); H.curve(g, pts.slice(0, 4), 'pg3', 0.9);
      }
    }
  }
  // ---- the body: a plump egg, the back black with a blue sheen, the white belly bulging out at his sides ----
  // the white belly fills his silhouette; the black back lies over it, narrower, so the white shows as crescents at his
  // sides (wider on the side he rolls away from)
  H.ell(g, bx, by + 1, brx + 2, bry + 2, 'ink');
  H.ell(g, bx, by + 1, brx, bry, 'bl2');
  H.ell(g, bx, by + 7, brx - 1, bry - 6, 'bl1'); H.ell(g, bx, by + 13, brx - 3, bry - 12, 'bl0');
  const bk = bx - lean * 3.5, bkw = brx - 4.5 - Math.abs(lean) * 1.5;
  H.ell(g, bk, by - 1, bkw + 1.2, bry + 0.4, 'ink');
  H.ell(g, bk, by - 1, bkw, bry - 0.8, 'pg1');
  H.ell(g, bk, by + 7, bkw - 3, bry - 9, 'pg0');
  H.ell(g, bk, by - 3, bkw - 3, bry - 4, 'pg1');
  H.ell(g, bk - 3, by - 8, bkw - 8, bry - 11, 'pg2');
  // feathers: rows of soft scallops down his back
  for (let r = 0; r < 6; r++) {
    const y = by - 16 + r * 7, ww = (bkw - 5) * Math.sqrt(Math.max(0.1, 1 - ((y - by) / (bry - 2)) ** 2));
    for (let x = -ww; x <= ww + 0.1; x += 6) H.curve(g, [bk + x + (r & 1) * 3 - 2.4, y, bk + x + (r & 1) * 3, y + 1.6, bk + x + (r & 1) * 3 + 2.4, y], r < 2 ? 'pg3' : 'pg0', 1);
  }
  // the sky's shine along his back (shifted with the lean) and a rim of light round the top
  H.ell(g, bk - 8, by - 10, 4.6, 12, 'pg3', -0.25); H.ell(g, bk - 9, by - 15, 2, 5.5, 'pg4', -0.25);
  g.beginPath(); g.ellipse(bk, by - 1, bkw - 1.5, bry - 2, 0, Math.PI * 1.15, Math.PI * 1.85); g.lineWidth = 1.3; g.strokeStyle = BP.pg3; g.stroke();
  // ---- the scarf: chunky wool round his neck, a knot, two long tails streaming back at us ----
  const ny = hy + hr - 5;
  H.ell(g, hx * 0.6, ny, 19, 7.5, 'ink'); H.ell(g, hx * 0.6, ny, 17.5, 6, SC[1]); H.ell(g, hx * 0.6 - 2, ny - 2, 12, 2.6, SC[2]);
  for (let k = -6; k <= 6; k++) { const x = hx * 0.6 + k * 2.6; H.line(g, [x - 0.6, ny - 4.2, x + 0.6, ny + 4.2], k & 1 ? SC[0] : SC[2], 0.9); }
  H.ell(g, hx * 0.6 + 3, ny + 4, 6, 4.6, 'ink'); H.ell(g, hx * 0.6 + 3, ny + 4, 4.8, 3.6, SC[1]); H.ell(g, hx * 0.6 + 2, ny + 3, 2.4, 1.6, SC[2]);   // the knot
  // both tails stream out to one side (away from the turn), the long one outside, the short one tucked in
  const dir = lean > 0.12 ? -1 : 1;
  for (const [sd, ln, off, spread] of [[dir, 0.72, 1.7, 0.4], [dir, 1, 0, 1]]) {
    const x0 = hx * 0.6 + 3 + sd * 2, y0 = ny + 6, pts = [x0, y0];
    for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push(x0 + sd * (4 + t * 30 * spread) + Math.sin(ph * 1.3 + off + t * 4.5) * 6 * t, y0 + t * 34 * ln + Math.cos(ph + off + t * 5) * 4 * t); }
    H.curve(g, pts, 'ink', 11); H.curve(g, pts, SC[1], 8);
    const p2 = pts.slice(); for (let i = 0; i < p2.length; i += 2) p2[i] -= sd * 2; H.curve(g, p2, SC[2], 2.6);
    const p3 = pts.slice(); for (let i = 0; i < p3.length; i += 2) p3[i] += sd * 2.6; H.curve(g, p3, SC[0], 1.6);
    // knit stripes across the tail
    for (let i = 2; i <= 5; i += 1.5) { const j = Math.floor(i) * 2, x = pts[j], y = pts[j + 1]; H.ell(g, x, y, 4.2, 1.5, i % 3 < 1 ? SC[0] : (kit.stripe || 'cream'), 0.25 * sd); }
    // the tassel at its end
    const ex = pts[pts.length - 2], ey = pts[pts.length - 1];
    for (let i = -1.5; i <= 1.5; i++) { H.line(g, [ex, ey - 1, ex + i * 2.4 + sd * 1.2, ey + 6.5], 'ink', 2.6); H.line(g, [ex, ey - 1, ex + i * 2.4 + sd * 1.2, ey + 6], SC[2], 1.3); }
  }
  // ---- the tail: a little fan of stiff feathers ----
  H.poly(g, [-8, by + bry - 2, 0, by + bry + 9, 8, by + bry - 2, 0, by + bry - 6], 'ink'); H.poly(g, [-6, by + bry - 2, 0, by + bry + 6.5, 6, by + bry - 2, 0, by + bry - 4.5], 'pg1');
  H.line(g, [0, by + bry - 3, 0, by + bry + 5], 'pg3', 0.9);
  // ---- feet, nearest to us: plump orange paddles kicking, the soles with their pink pads turned to us ----
  for (const sd of [-1, 1]) {
    const kick = (air || fall) ? -4 : sd * sw * 5, fx = sd * (12 + (air ? 5 : 0) + (fall ? 8 : 0)), fy = by + bry - 4 + kick * 0.5;
    g.save(); g.translate(fx, fy); g.rotate(sd * (0.32 + (air ? 0.45 : 0)) + kick * 0.03 + (fall ? sd * Math.sin(ph * 3) * 0.4 : 0));
    g.beginPath(); g.moveTo(-sd * 4, -3); g.quadraticCurveTo(-sd * 10, 8, -sd * 7, 15); g.quadraticCurveTo(0, 19, sd * 8, 15); g.quadraticCurveTo(sd * 10, 8, sd * 4, -3); g.closePath(); H.fill(g, 'ink');
    g.beginPath(); g.moveTo(-sd * 3, -2); g.quadraticCurveTo(-sd * 8.6, 8, -sd * 6, 13.6); g.quadraticCurveTo(0, 17.4, sd * 7, 13.6); g.quadraticCurveTo(sd * 8.6, 8, sd * 3, -2); g.closePath(); H.fill(g, 'or1');
    H.ell(g, 0, 7, 5.4, 6, 'or2'); H.ell(g, -sd * 1.4, 5, 2.4, 3, 'or3');
    // the pads: one round sole, three toe beans
    H.ell(g, 0, 8.4, 3.4, 2.8, 'pk2'); for (const tx of [-4.4, 0, 4.4]) H.ell(g, tx, 14, 1.7, 1.4, 'pk2');
    H.line(g, [-sd * 2.8, 2, -sd * 4.6, 12], 'or0', 0.7); H.line(g, [sd * 2.8, 2, sd * 4.6, 12], 'or0', 0.7);
    g.restore();
  }
  g.restore();
}
// Pino up on his feet (the finish, the clear, the mode select): from behind, his head turned to us over his shoulder,
// one flipper waving. Chibi like the portraits: a big round head on a plump egg of a body
function drawPinoStand(g, o) {
  const ph = (o.ph || 0) * Math.PI * 2, sw = Math.sin(ph * 2), bob = Math.abs(Math.sin(ph * 2)) * 1.2;
  // feet
  for (const sd of [-1, 1]) { H.ell(g, sd * 9, 3, 9, 4.4, 'ink'); H.ell(g, sd * 9, 2.4, 7.6, 3.2, 'or1'); H.ell(g, sd * 8, 1.6, 3.6, 1.4, 'or2'); }
  g.save(); g.translate(0, -bob);
  // the left flipper down at his side
  H.ell(g, -23, -22, 7, 15, 'ink', 0.35); H.ell(g, -23, -22, 5.6, 13.6, 'pg1', 0.35); H.ell(g, -21, -18, 2, 8, 'bl1', 0.35);
  // body: a plump egg, back to us, the white of his belly showing at the sides
  H.ell(g, 0, -22, 23, 25, 'ink'); H.ell(g, 0, -22, 21.5, 23.5, 'bl2');
  H.ell(g, -1, -23, 18, 22.5, 'pg1'); H.ell(g, -4, -28, 10, 13, 'pg2'); H.ell(g, -7, -32, 3, 7, 'pg3');
  for (let r = 0; r < 3; r++) for (let x = -8; x <= 8; x += 6) H.curve(g, [x + (r & 1) * 3 - 2, -18 + r * 6, x + (r & 1) * 3, -16.6 + r * 6, x + (r & 1) * 3 + 2, -18 + r * 6], 'pg0', 0.9);
  H.poly(g, [-5, -1, 0, 5, 5, -1], 'ink'); H.poly(g, [-3.6, -1, 0, 3, 3.6, -1], 'pg1');   // the tail
  // the right flipper up, waving
  g.save(); g.translate(19, -38); g.rotate(-2.4 + sw * 0.4); H.ell(g, 0, 13, 7, 16, 'ink'); H.ell(g, 0, 13, 5.6, 14.6, 'pg1'); H.ell(g, 2, 13, 2, 10, 'bl1'); H.ell(g, -2, 9, 1.6, 7, 'pg3'); g.restore();
  // the head, turned to us over his right shoulder: the white face with a big eye, a blush, the beak
  const hy = -58;
  H.ell(g, 1, hy, 19.5, 18, 'ink'); H.ell(g, 1, hy, 18, 16.6, 'pg1'); H.ell(g, -5, hy - 6, 9, 6, 'pg2'); H.ell(g, -8, hy - 9, 3.4, 2, 'pg3');
  H.blob(g, [3, hy + 4, 7, hy - 8, 15, hy - 9, 19, hy - 2, 18, hy + 8, 10, hy + 14], 'bl2');
  H.ell(g, 12, hy - 1, 3.6, 4.6, 'ink'); H.ell(g, 12.4, hy, 2.4, 3, 'pg3'); H.ell(g, 12.2, hy - 1.2, 2.2, 2.6, 'ink'); H.ell(g, 11, hy - 2.8, 1.4, 1.6, 'white'); H.ell(g, 13.4, hy + 1.6, 0.7, 0.7, 'white');
  H.ell(g, 11, hy + 7, 3.6, 2.2, 'pk2'); H.ell(g, 12.4, hy + 6.2, 0.8, 0.5, 'white');
  H.blob(g, [17, hy + 2, 25, hy + 4.5, 17, hy + 7], 'or2'); H.ell(g, 19, hy + 3, 2, 0.8, 'or3');
  // the goggles pushed up, their strap round the back of his head
  H.curve(g, [-18, hy - 4, -6, hy - 12, 8, hy - 14, 18, hy - 10], 'ink', 5); H.curve(g, [-18, hy - 4, -6, hy - 12, 8, hy - 14, 18, hy - 10], 'wd2', 3);
  for (const dx of [-2, 10]) { H.ell(g, dx, hy - 14, 6.4, 5.4, 'ink'); H.ell(g, dx, hy - 14, 5.4, 4.4, 'gl2'); H.ell(g, dx, hy - 14, 3.6, 2.8, 'ln1'); H.ell(g, dx - 1.2, hy - 15, 1.2, 1, 'ln2'); }
  // the cowlick
  for (let k = -1; k <= 1; k++) { const pts = [k * 3, hy - 16, k * 4 + 1, hy - 23, k * 6 + 3, hy - 25 + Math.abs(k)]; H.curve(g, pts, 'ink', 3.6); H.curve(g, pts, 'pg2', 1.6); }
  // the scarf, a tail blowing out to the side
  H.ell(g, 1, hy + 16, 16, 5.4, 'ink'); H.ell(g, 1, hy + 16, 14.6, 4.2, 'rd1'); H.ell(g, -2, hy + 14.6, 9, 1.8, 'rd2');
  for (let k = -5; k <= 5; k++) H.rect(g, 1 + k * 2.6 - 0.4, hy + 13, 0.8, 6, 'rd0');
  const tp = [-6, hy + 18, -14, hy + 26 + sw * 2, -20 - sw * 3, hy + 38];
  H.curve(g, tp, 'ink', 9); H.curve(g, tp, 'rd1', 6); H.curve(g, [-7, hy + 18, -15, hy + 26 + sw * 2], 'rd2', 2);
  H.ell(g, -14, hy + 27 + sw * 2, 3.4, 1.4, 'cream'); for (let k = -1; k <= 1; k++) H.line(g, [-20 - sw * 3, hy + 38, -20 - sw * 3 + k * 2.4, hy + 43], 'rd2', 1.4);
  g.restore();
}
const PPAL = ['ink', 'ink2', 'ink3', 'pg0', 'pg1', 'pg2', 'pg3', 'pg4', 'bl0', 'bl1', 'bl2', 'or0', 'or1', 'or2', 'or3', 'rd0', 'rd1', 'rd2', 'rd3', 'gl0', 'gl1', 'gl2', 'gl3',
  'ln0', 'ln1', 'ln2', 'wd1', 'wd2', 'wd3', 'cream', 'cream2', 'white', 'sn3', 'sn4', 'pk1', 'pk2'].map(k => BP[k]);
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
