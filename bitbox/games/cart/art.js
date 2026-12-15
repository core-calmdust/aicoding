/* CART RUSH (トロッコ・ラッシュ) — the palette and the pictures made once at load. claude/bitbox-cart-spec.md §5.
   A 640×480 board: a 96-colour palette of an old mine (rock, timber, iron and rust, lamp fire, copper, crystal, lava,
   ice, gold and the gems), flat cel shading with a lamplit side, a dark 1-dot outline round every figure, nothing
   anti-aliased. Every picture is drawn once with canvas paths, snapped to its colours and outlined, so it reads as
   hand-placed dots however it was drawn.
   - world sprites (timber sets, lanterns, crystals, gems, rocks …) are Sprite = { w, h, d: Uint32Array, ax, ay, u, m }:
     u is dots per world unit, each mip the same picture drawn again at half the size. A dot whose colour glows by itself
     (lamp glass, fire, lava, crystal light, a gem's spark) is stored with alpha 254: the renderer does not darken it.
   - the cart with Nora and Pico, seen from behind, is a screen picture baked per pose (cart()), kept. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette ---------------- */
const BP = {
  ink: '#100c14', ink2: '#1e1620', ink3: '#2e2430',
  // rock
  rk0: '#1a1416', rk1: '#2c2224', rk2: '#43322e', rk3: '#5e463c', rk4: '#7e604c', rk5: '#a3826a', rk6: '#c9a98a',
  // timber
  wd0: '#24140c', wd1: '#3e2414', wd2: '#5e381c', wd3: '#845028', wd4: '#ad7038', wd5: '#d69a58',
  // iron and rust
  fe0: '#16181e', fe1: '#2a2e38', fe2: '#444a58', fe3: '#666e80', fe4: '#9098aa', fe5: '#c4cad6',
  rs1: '#6e2e1a', rs2: '#9a4424', rs3: '#c46a36',
  // lamp fire
  f0: '#5a1a08', f1: '#a8360e', f2: '#e2641c', f3: '#ff9a2e', f4: '#ffcc5a', f5: '#fff0b0',
  // copper ore
  cu1: '#7a3a1e', cu2: '#b8622e', cu3: '#e8964a', vd1: '#1f5a50', vd2: '#3a9a7e',
  // crystal
  cr0: '#141a46', cr1: '#26338a', cr2: '#3f5ccc', cr3: '#6a9cf0', cr4: '#a8d8ff', cr5: '#e6f8ff',
  vi0: '#2a1046', vi1: '#4a1f7a', vi2: '#7a3cc0', vi3: '#b47cf0', vi4: '#e0b8ff',
  // ice and night
  ic0: '#1a2a48', ic1: '#2e4e7a', ic2: '#4f80b0', ic3: '#86b8dc', ic4: '#c4e6f6', ic5: '#f2fcff',
  nt0: '#060818', nt1: '#0e1634', nt2: '#1c2c5a', nt3: '#2e4478', au1: '#1aa880', au2: '#6af0b0', au3: '#c8ffe4',
  // gold
  gd0: '#6a4208', gd1: '#a8700e', gd2: '#e0a81e', gd3: '#ffd84a', gd4: '#fff4a8',
  // gems
  rb0: '#4a0414', rb1: '#8a0e26', rb2: '#e02848', rb3: '#ff7a8e', em0: '#06301e', em1: '#0c5a36', em2: '#20b060', em3: '#7af0a8',
  // sunset sky
  sk0: '#1c1838', sk1: '#3a2a5a', sk2: '#7a3a6a', sk3: '#c85a5a', sk4: '#f29a5a', sk5: '#ffd08a', sk6: '#fff2c8',
  // mesa and sand
  ms0: '#3a1a1e', ms1: '#6a2e26', ms2: '#9a4a32', ms3: '#c87448', ms4: '#e8a46a',
  // moss and pine
  gr0: '#0e2018', gr1: '#1c3a26', gr2: '#2e5e36', gr3: '#4e8a48',
  // people
  skin0: '#9a5a46', skin1: '#e0a07c', skin2: '#ffd0b0',
  rd0: '#5a0a14', rd1: '#a01828', rd2: '#e0303c', rd3: '#ff7060',
  hr0: '#3a1a10', hr1: '#6a3018', hr2: '#9a4e26', hr3: '#c87a40',
  dn0: '#1a2a4a', dn1: '#2c4a7a', dn2: '#4a72aa', dn3: '#7aa0d0',
  ys1: '#b8861a', ys2: '#f0c840', ys3: '#fff07a',
  gy1: '#6a6470', gy2: '#a49ea8', gy3: '#e0dce4',
  cream: '#f4e6c4', cream2: '#d4c094', white: '#ffffff',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (c, a) => ((a == null ? 255 : a) << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const P = {}; for (const k in BP) P[k] = hex(BP[k]);
const ALL = Object.values(BP);
// the colours that give light of their own: lamp glass, flame, lava, crystal light, gold shine, a gem's spark, aurora
const GLOWS = new Set(['f3', 'f4', 'f5', 'cr4', 'cr5', 'vi4', 'gd4', 'au2', 'au3', 'ys3', 'rb3', 'em3', 'ic5'].map(k => BP[k]));
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* ---------------- dots from paths ---------------- */
// every pixel to the nearest colour of the list, alpha cut hard, then a dark outline round what is there. o.glow:
// false keeps every dot lit by the scene (the cart and the people), else the GLOWS colours are marked (alpha 254)
const NEAR = new Map();
function nearest(cols, key, r, gg, b) {
  let k = NEAR.get(key); if (k != null) return k;
  let best = 1e9; k = 0;
  for (let j = 0; j < cols.length; j++) { const q = cols[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < best) { best = e; k = j; } }
  NEAR.set(key, k); return k;
}
const PALS = new Map();
function finish(c, pal, ol, ow, glow) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
  const list = pal || ALL, pk = list.join(''); let pe = PALS.get(pk);
  if (!pe) { pe = { cols: list.map(hex), cache: new Map(), glow: list.map(x => GLOWS.has(x)) }; PALS.set(pk, pe); }
  const out = new Uint32Array(w * h);
  for (let i = 0, n = w * h; i < n; i++) {
    const a = d[i * 4 + 3]; if (a < 128) continue;
    let r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    if (a < 255) { r = r * 255 / a; gg = gg * 255 / a; b = b * 255 / a; }
    const key = (r >> 2) << 12 | (gg >> 2) << 6 | (b >> 2);
    let k = pe.cache.get(key);
    if (k == null) { let best = 1e9; k = 0; for (let j = 0; j < pe.cols.length; j++) { const q = pe.cols[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < best) { best = e; k = j; } } pe.cache.set(key, k); }
    out[i] = pack(pe.cols[k], glow !== false && pe.glow[k] ? 254 : 255);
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
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), u = new Uint32Array(im.data.buffer);
  for (let i = 0; i < d.length; i++) { const v = d[i]; u[i] = v ? (v | 0xff000000) >>> 0 : 0; }
  g.putImageData(im, 0, 0); return c;
}
// a world sprite: wU × hU units, anchored at (axU, ayU) from its top-left, drawn by fn(g, u) in units, at u dots a unit
// and again at each half. o: { pal, ol, ow (default 1), min, glow }
function sprite(wU, hU, axU, ayU, u, fn, o) {
  o = o || {};
  const mk = uu => {
    const pad = 2, w = Math.max(2, Math.ceil(wU * uu) + pad * 2), h = Math.max(2, Math.ceil(hU * uu) + pad * 2);
    const c = cv(w, h), g = c.getContext('2d');
    g.translate(pad, pad); g.scale(uu, uu); fn(g, uu);
    const d = finish(c, o.pal, o.ol, o.ow == null ? 1 : o.ow, o.glow);
    return { w, h, d, ax: axU * uu + pad, ay: ayU * uu + pad, u: uu };
  };
  const s = mk(u); s.m = [];
  let uu = u / 2;
  while (wU * uu >= (o.min || 3) && hU * uu >= (o.min || 3)) { s.m.push(mk(uu)); uu /= 2; }
  return s;
}
// a sprite's biggest picture as a canvas (for the screens between stages)
function spriteCv(sp, minH) { let m = sp; if (minH) for (const q of sp.m) if (q.h >= minH) m = q; if (!m.cv) m.cv = toCanvas(m.d, m.w, m.h); return m.cv; }

/* ---------------- drawing helpers (canvas paths) ---------------- */
const H = {
  fill(g, c) { g.fillStyle = BP[c] || c; g.fill(); },
  rect(g, x, y, w, h, c) { g.fillStyle = BP[c] || c; g.fillRect(x, y, w, h); },
  ell(g, x, y, rx, ry, c, rot) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); H.fill(g, c); },
  poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); H.fill(g, c); },
  line(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  sline(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.stroke(); },
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = BP[c] || c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  star(g, x, y, r, c, n, k) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
  // a rough rock outline: a blob of n points round (x, y) with radii rx, ry and jaggedness j, from the random rnd
  blob(g, x, y, rx, ry, c, rnd, n, j) { n = n || 9; j = j == null ? 0.22 : j; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 - j / 2 + rnd() * j; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } g.closePath(); H.fill(g, c); },
  // rivets along a line
  rivets(g, x0, y0, x1, y1, n, r) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; H.ell(g, x, y, r, r, 'fe1'); H.ell(g, x - r * 0.3, y - r * 0.3, r * 0.55, r * 0.55, 'fe4'); } },
};
// a faceted gem in a box of radius r round (x, y): kind 'rb' ruby, 'em' emerald, 'cr' sapphire, 'dm' diamond, 'gd' gold
const GEMC = { rb: ['rb0', 'rb1', 'rb2', 'rb3'], em: ['em0', 'em1', 'em2', 'em3'], cr: ['cr0', 'cr2', 'cr3', 'cr4'], dm: ['ic2', 'ic4', 'cr5', 'white'], gd: ['gd0', 'gd1', 'gd2', 'gd4'], vi: ['vi0', 'vi1', 'vi2', 'vi4'] };
function gem(g, x, y, r, kind, cut) {
  const c = GEMC[kind] || GEMC.rb;
  if (cut === 'round') {   // brilliant cut, seen from the side: crown and pavilion
    H.poly(g, [x - r, y - r * 0.15, x - r * 0.6, y - r * 0.6, x + r * 0.6, y - r * 0.6, x + r, y - r * 0.15, x, y + r], c[0]);
    H.poly(g, [x - r * 0.92, y - r * 0.15, x - r * 0.55, y - r * 0.55, x + r * 0.55, y - r * 0.55, x + r * 0.92, y - r * 0.15], c[2]);
    H.poly(g, [x - r * 0.55, y - r * 0.55, x - r * 0.2, y - r * 0.15, x + r * 0.2, y - r * 0.15, x + r * 0.55, y - r * 0.55], c[3]);
    H.poly(g, [x - r * 0.92, y - r * 0.1, x, y + r * 0.92, x - r * 0.25, y - r * 0.1], c[2]);
    H.poly(g, [x + r * 0.92, y - r * 0.1, x, y + r * 0.92, x + r * 0.2, y - r * 0.1], c[1]);
    H.poly(g, [x - r * 0.25, y - r * 0.1, x, y + r * 0.9, x + r * 0.2, y - r * 0.1], c[3]);
    H.rect(g, x - r * 0.35, y - r * 0.48, r * 0.22, r * 0.22, 'white');
    return;
  }
  if (cut === 'nugget') {
    const rnd = rndOf(Math.round(x * 31 + y * 17 + r * 7));
    H.blob(g, x, y, r, r * 0.8, c[1], rnd, 10, 0.35); H.blob(g, x - r * 0.15, y - r * 0.15, r * 0.7, r * 0.5, c[2], rnd, 8, 0.4);
    H.ell(g, x - r * 0.35, y - r * 0.3, r * 0.22, r * 0.15, c[3]); H.ell(g, x + r * 0.3, y + r * 0.25, r * 0.15, r * 0.1, c[0]);
    return;
  }
  // an emerald-cut / oval stone with a table
  H.poly(g, [x - r * 0.6, y - r, x + r * 0.6, y - r, x + r, y - r * 0.4, x + r, y + r * 0.4, x + r * 0.6, y + r, x - r * 0.6, y + r, x - r, y + r * 0.4, x - r, y - r * 0.4], c[0]);
  H.poly(g, [x - r * 0.6, y - r, x + r * 0.6, y - r, x + r * 0.42, y - r * 0.55, x - r * 0.42, y - r * 0.55], c[3]);
  H.poly(g, [x - r, y - r * 0.4, x - r * 0.42, y - r * 0.55, x - r * 0.42, y + r * 0.55, x - r, y + r * 0.4], c[2]);
  H.poly(g, [x + r, y - r * 0.4, x + r * 0.42, y - r * 0.55, x + r * 0.42, y + r * 0.55, x + r, y + r * 0.4], c[1]);
  H.poly(g, [x - r * 0.42, y - r * 0.55, x + r * 0.42, y - r * 0.55, x + r * 0.42, y + r * 0.55, x - r * 0.42, y + r * 0.55], c[2]);
  H.poly(g, [x - r * 0.42, y + r * 0.55, x + r * 0.42, y + r * 0.55, x + r * 0.6, y + r, x - r * 0.6, y + r], c[1]);
  H.poly(g, [x - r * 0.3, y - r * 0.4, x + r * 0.05, y - r * 0.4, x - r * 0.3, y + r * 0.1], c[3]);
  H.rect(g, x - r * 0.32, y - r * 0.42, r * 0.18, r * 0.18, 'white');
}

/* =====================================================================================================
   The cart, seen from behind and a little above: Nora riding, Pico the canary on the rim. Drawn in a 220×210 box;
   the anchor (CX, CY) is the middle between the rails at the rail top. o: { lean (-1 … 1: her body over that side),
   duck (0 … 1), ph (0 … 1: the braid and the bandana tails swinging), pose: '' | 'brake' | 'air' | 'cheer' | 'hurt' }
   ===================================================================================================== */
const CW = 220, CH = 210, CX = 110, CY = 196;
const CPAL = ['ink', 'ink2', 'ink3', 'fe0', 'fe1', 'fe2', 'fe3', 'fe4', 'fe5', 'rs1', 'rs2', 'rs3', 'wd0', 'wd1', 'wd2', 'wd3', 'wd4', 'wd5',
  'gd1', 'gd2', 'gd3', 'gd4', 'ys1', 'ys2', 'ys3', 'rd0', 'rd1', 'rd2', 'rd3', 'hr0', 'hr1', 'hr2', 'hr3', 'dn0', 'dn1', 'dn2', 'dn3',
  'skin0', 'skin1', 'skin2', 'f2', 'f3', 'f4', 'f5', 'cream', 'cream2', 'white', 'rk2', 'rk3', 'cu2', 'gy1', 'gy2'].map(k => BP[k]);
function drawCart(g, o) {
  const lean = o.lean || 0, duck = o.duck || 0, ph = (o.ph || 0) * Math.PI * 2, pose = o.pose || '';
  const sw = Math.sin(ph), sw2 = Math.sin(ph * 2 + 1);
  g.save(); g.translate(CX, CY);
  const air = pose === 'air', wheelY = -14;
  // ---- the wheels (behind the body, only their lower halves show under it) and the axle ----
  for (const sd of [-1, 1]) {
    const wx = sd * 44;
    H.ell(g, wx, wheelY, 15, 15, 'fe0'); H.ell(g, wx, wheelY, 12, 12, 'fe2'); H.ell(g, wx, wheelY, 8, 8, 'fe1');
    H.ell(g, wx - sd * 1, wheelY - 1, 4, 4, 'fe3'); H.rect(g, wx - 2, wheelY - 13, 4, 3, 'fe4');
    // the flange on the rail side
    H.rect(g, wx - (sd < 0 ? -9 : 12), wheelY - 4, 3, 16, 'fe1');
  }
  H.rect(g, -44, wheelY - 3, 88, 6, 'fe1'); H.rect(g, -44, wheelY - 3, 88, 2, 'fe3');
  // ---- the body: a tub wider at the top, riveted iron with rust ----
  const bT = -104, bB = -22, wT = 70, wB = 56;
  H.poly(g, [-wB, bB, -wT, bT, wT, bT, wB, bB], 'fe2');
  // shading: lamplit left side, shade on the right
  H.poly(g, [-wB, bB, -wT, bT, -wT + 12, bT, -wB + 10, bB], 'fe3');
  H.poly(g, [wB - 14, bB, wT - 16, bT, wT, bT, wB, bB], 'fe1');
  // rust streaks and dents
  const rnd = rndOf(77);
  for (let i = 0; i < 9; i++) { const x = -48 + rnd() * 96, y = bT + 14 + rnd() * 60; H.ell(g, x, y, 3 + rnd() * 6, 2 + rnd() * 4, rnd() < 0.5 ? 'rs1' : 'rs2'); H.rect(g, x - 1, y, 2, 6 + rnd() * 8, 'rs1'); }
  for (let i = 0; i < 5; i++) { const x = -40 + rnd() * 80, y = bT + 20 + rnd() * 50; H.line(g, [x, y, x + 6 + rnd() * 8, y + rnd() * 3], 'fe4', 1); }
  // the iron bands round it, with rivets
  for (const y of [bT + 8, bT + 44, bB - 10]) {
    const k = (y - bT) / (bB - bT), w = wT + (wB - wT) * k;
    H.rect(g, -w, y - 4, w * 2, 8, 'fe1'); H.rect(g, -w, y - 4, w * 2, 2, 'fe4'); H.rect(g, -w, y + 3, w * 2, 1, 'ink');
    H.rivets(g, -w + 5, y, w - 5, y, 9, 1.8);
  }
  // the corner posts
  for (const sd of [-1, 1]) { H.poly(g, [sd * wB, bB, sd * wT, bT, sd * (wT - 7), bT, sd * (wB - 6), bB], sd < 0 ? 'fe4' : 'fe0'); }
  // the number plate and the coupling hook
  H.rect(g, -15, bB - 30, 30, 16, 'ink'); H.rect(g, -14, bB - 29, 28, 14, 'cream2'); H.rect(g, -14, bB - 29, 28, 3, 'cream');
  g.fillStyle = BP.rd1; g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.fillText('07', 0, bB - 18);
  H.rect(g, -6, bB - 4, 12, 9, 'fe1'); H.ell(g, 0, bB + 7, 6, 4, 'fe0'); H.ell(g, 0, bB + 6, 3, 2, 'fe3');
  // the top rim: a thick rolled edge; inside, the dark of the tub
  H.poly(g, [-wT, bT, -wT + 6, bT - 9, wT - 6, bT - 9, wT, bT], 'ink2');
  H.rect(g, -wT - 2, bT - 3, wT * 2 + 4, 6, 'fe3'); H.rect(g, -wT - 2, bT - 3, wT * 2 + 4, 2, 'fe5'); H.rect(g, -wT - 2, bT + 2, wT * 2 + 4, 1, 'fe1');
  // ---- Nora ----
  const dy = duck * 46 + (pose === 'hurt' ? 14 : 0), bx = lean * 20, tilt = lean * 0.26 + (pose === 'hurt' ? Math.sin(ph * 3) * 0.1 : 0);
  const hy = bT - 70 + dy - (air ? 6 : 0);   // the top of the helmet
  g.save();
  g.beginPath(); g.rect(-CX, -CY, CW, CY + bT + 1); g.clip();   // nothing of her below the rim
  g.translate(bx, 0);
  g.save(); g.translate(0, bT + 6); g.rotate(tilt); g.translate(0, -(bT + 6));
  // the braid hangs down her back and swings (flies up in the air)
  const brY0 = hy + 34, brLen = 40;
  {
    const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; const swing = (air ? -t * 18 : 0) + sw * 9 * t * t + lean * -12 * t; pts.push(6 + swing * 0.6 + t * 4, brY0 + t * brLen * (air ? 0.6 : 1) + (air ? -t * 10 : 0)); }
    H.curve(g, pts, 'hr0', 13); H.curve(g, pts, 'hr1', 10);
    for (let i = 1; i < 6; i++) { const x = pts[i * 2], y = pts[i * 2 + 1]; H.ell(g, x - 2, y, 4, 3.4, 'hr2', 0.5); H.ell(g, x + 2, y + 2.5, 4, 3.2, 'hr1', -0.5); H.ell(g, x - 3, y - 1, 1.6, 1.2, 'hr3'); }
    const ex = pts[12], ey = pts[13]; H.ell(g, ex, ey + 2, 5, 3, 'rd2'); H.ell(g, ex, ey + 8, 4, 6, 'hr1'); H.ell(g, ex - 1, ey + 7, 2, 3, 'hr2');
  }
  // the body: a mustard shirt, the denim overall back with its crossed straps
  const sh = hy + 38;
  if (duck < 0.95) {
    H.poly(g, [-29, sh + 6, -24, sh - 2, 24, sh - 2, 29, sh + 6, 30, bT + 10, -30, bT + 10], 'ys1');
    H.poly(g, [-29, sh + 6, -24, sh - 2, -10, sh - 2, -12, bT + 10, -30, bT + 10], 'ys2');
    H.poly(g, [-22, sh + 26, 22, sh + 26, 26, bT + 10, -26, bT + 10], 'dn1');
    H.poly(g, [-22, sh + 26, -6, sh + 26, -8, bT + 10, -26, bT + 10], 'dn2');
    H.rect(g, -22, sh + 26, 44, 3, 'dn3'); H.rect(g, -5, sh + 30, 10, 7, 'dn0'); H.rect(g, -4, sh + 31, 8, 5, 'dn2');
    // the straps in an X
    H.line(g, [-18, sh, 12, sh + 27], 'dn0', 7); H.line(g, [18, sh, -12, sh + 27], 'dn0', 7);
    H.line(g, [-18, sh, 12, sh + 27], 'dn2', 4); H.line(g, [18, sh, -12, sh + 27], 'dn2', 4);
    for (const sd of [-1, 1]) { H.rect(g, sd * 12 - 3, sh + 24, 6, 5, 'gd2'); H.rect(g, sd * 12 - 1, sh + 25, 2, 2, 'gd4'); }
    // the lamp's battery on her belt and the cable up to the helmet
    H.rect(g, 8, sh + 33, 16, 12, 'ink'); H.rect(g, 9, sh + 34, 14, 10, 'fe2'); H.rect(g, 9, sh + 34, 14, 3, 'fe4');
    H.curve(g, [16, sh + 34, 22, sh + 12, 14, hy + 30, 10, hy + 22], 'ink', 2.4);
  }
  // the arms: down to the rim (gripping it), or one back on the brake lever, or both up
  const grip = air || pose === 'hurt' ? 1 : 0;
  let arms = [[-24, sh + 4, -40, sh + 26, -46 - grip * 4, bT - 2], [24, sh + 4, 40, sh + 26, 46 + grip * 4, bT - 2]];
  if (pose === 'brake') arms[1] = [24, sh + 4, 44, sh + 14, 62, bT - 14];
  if (pose === 'cheer') arms = [[-24, sh + 2, -40, sh - 22, -34, sh - 52], [24, sh + 2, 40, sh - 22, 34, sh - 52]];
  if (pose === 'hurt') arms = [[-22, sh + 4, -30, hy + 24, -16, hy + 10], [22, sh + 4, 30, hy + 24, 16, hy + 10]];
  if (duck < 0.95 || pose === 'cheer') for (const A of arms) {
    H.line(g, A, 'ink', 13); H.line(g, A, 'ys1', 10); H.line(g, [A[0], A[1], A[2], A[3]], 'ys2', 4);
    // the leather work glove
    H.ell(g, A[4], A[5], 6.4, 5.4, 'ink'); H.ell(g, A[4], A[5], 5.2, 4.4, 'wd3'); H.ell(g, A[4] - 1.5, A[5] - 1.5, 2.2, 1.6, 'wd4');
  }
  // the neck and the red bandana, its knot and two tails fluttering
  H.rect(g, -8, hy + 26, 16, 12, 'skin0'); H.rect(g, -8, hy + 26, 6, 12, 'skin1');
  H.ell(g, 0, hy + 37, 17, 6, 'rd1'); H.ell(g, -3, hy + 36, 12, 4, 'rd2');
  H.ell(g, 4, hy + 37, 5, 4, 'rd1'); H.ell(g, 3, hy + 36, 2.4, 2, 'rd3');
  for (const k of [0, 1]) { const tx = 6 + k * 5, ty = hy + 38, fl = (air ? -1 : 1) * (8 + sw2 * 4); H.poly(g, [tx, ty, tx + 14 - k * 3, ty + fl - 3 + k * 4, tx + 12 - k * 2, ty + fl + 4 + k * 3, tx + 3, ty + 4], k ? 'rd2' : 'rd1'); }
  // the hair under the helmet, round the ears
  H.ell(g, 0, hy + 22, 20, 14, 'hr1'); H.ell(g, -6, hy + 20, 10, 9, 'hr2');
  for (const sd of [-1, 1]) { H.ell(g, sd * 18, hy + 24, 5, 7, 'skin0'); H.ell(g, sd * 18 - sd, hy + 23, 2.6, 4, 'skin1'); }
  // the helmet: a yellow miner's hat with a brim and a crown ridge, scuffed; the strap of the lamp round the back
  H.ell(g, 0, hy + 20, 28, 7, 'ink'); H.ell(g, 0, hy + 19, 27, 6, 'ys1'); H.ell(g, -4, hy + 18, 20, 3.4, 'ys2');
  g.beginPath(); g.moveTo(-21, hy + 19); g.bezierCurveTo(-22, hy - 4, 22, hy - 4, 21, hy + 19); g.closePath(); H.fill(g, 'ys1');
  g.beginPath(); g.moveTo(-19, hy + 18); g.bezierCurveTo(-20, hy + 0, 4, hy - 4, 6, hy + 18); g.closePath(); H.fill(g, 'ys2');
  H.ell(g, -8, hy + 4, 6, 3, 'ys3', -0.4);
  H.line(g, [0, hy + 1, 0, hy + 18], 'ys1', 4); H.line(g, [-1, hy + 2, -1, hy + 16], 'ys3', 1.2);
  H.rect(g, -21, hy + 14, 42, 3, 'wd1'); H.rect(g, -21, hy + 14, 42, 1, 'wd3');
  H.line(g, [-12, hy + 6, -6, hy + 9], 'ys1', 1); H.line(g, [10, hy + 8, 13, hy + 5], 'wd2', 1);
  g.restore();
  g.restore();
  // ---- in front of her: the brake lever on the right side, the lantern hung on the left front corner ----
  {
    const pull = pose === 'brake' ? 1 : 0, lx = wT - 6, ly = bT + 18;
    const tx = lx + 8 + pull * 12, ty = ly - 52 + pull * 6;
    H.line(g, [lx, ly, tx, ty], 'ink', 7); H.line(g, [lx, ly, tx, ty], 'fe3', 4); H.line(g, [lx - 1, ly, tx - 1, ty], 'fe5', 1);
    H.ell(g, tx, ty, 6, 5, 'ink'); H.ell(g, tx, ty, 5, 4, 'rd1'); H.ell(g, tx - 1.5, ty - 1.5, 2, 1.5, 'rd3');
    H.ell(g, lx, ly, 6, 6, 'fe1'); H.ell(g, lx, ly, 3, 3, 'fe4');
    if (pose === 'brake') { const A = [44 + bx * 0.6, bT - 30, tx - 2, ty + 2]; H.ell(g, tx - 3, ty + 4, 6, 5, 'ink'); H.ell(g, tx - 3, ty + 4, 5, 4, 'wd3'); void A; }
  }
  {
    const lx = -wT + 4, ly = bT - 4, swing = sw * 0.18 + lean * -0.3 + (air ? 0.4 : 0);
    H.line(g, [lx, ly, lx - 2, ly - 16], 'fe1', 3);
    g.save(); g.translate(lx - 2, ly - 16); g.rotate(swing);
    H.line(g, [0, 0, 0, 7], 'fe2', 1.6); H.rect(g, -7, 7, 14, 4, 'fe1'); H.rect(g, -6, 10, 12, 15, 'fe0');
    H.rect(g, -5, 11, 10, 13, 'f3'); H.rect(g, -3, 13, 5, 9, 'f4'); H.rect(g, -1, 15, 2, 5, 'f5');
    H.rect(g, -6, 10, 2, 15, 'fe2'); H.rect(g, 4, 10, 2, 15, 'fe2'); H.rect(g, -7, 24, 14, 4, 'fe1');
    g.restore();
  }
  g.restore();
}
// Pico the canary, perched; 40×36, feet at (20, 34). pose: '' | 'flap' | 'look' | 'sing' ; f: frame 0/1
function drawBird(g, pose, f) {
  g.save(); g.translate(20, 34);
  const flap = pose === 'flap', up = flap ? (f ? -10 : 2) : 0;
  // tail
  H.poly(g, [-4, -10, -14, -2, -12, 2, -2, -6], 'ys1');
  // body
  H.ell(g, 0, -13, 10, 9, 'ys2'); H.ell(g, -2, -15, 7, 5, 'ys3'); H.ell(g, 3, -10, 6, 4, 'ys1');
  // wings
  for (const sd of [-1, 1]) {
    if (flap) H.poly(g, [sd * 4, -16, sd * 16, -16 + up, sd * 18, -10 + up, sd * 6, -10], sd < 0 ? 'ys2' : 'ys1');
    else H.ell(g, sd * 6, -12, 5, 6, sd < 0 ? 'ys1' : 'ys1', sd * 0.3);
  }
  // head
  const hx = pose === 'look' ? 4 : 1;
  H.ell(g, hx, -25, 7.5, 7, 'ys2'); H.ell(g, hx - 2, -27, 4, 3, 'ys3');
  H.ell(g, hx + 3, -26, 1.8, 2, 'ink'); H.rect(g, hx + 3, -27, 1, 1, 'white');
  H.poly(g, [hx + 6, -24, hx + 11, -22.5, hx + 6, -21], pose === 'sing' && f ? 'f2' : 'f3');
  H.ell(g, hx + 1, -21.5, 2.2, 1.4, 'rd3');
  // feet
  H.line(g, [-3, -5, -3, 0], 'f2', 1.6); H.line(g, [3, -5, 3, 0], 'f2', 1.6);
  g.restore();
}

/* ---------------- baked screen pictures ---------------- */
const CCACHE = new Map();
const LEANS = 9, PHS = 6;
function cart(lean, duck, ph, pose) {
  const li = Math.max(0, Math.min(LEANS - 1, Math.round((lean + 1) * (LEANS - 1) / 2)));
  const di = duck > 0.7 ? 2 : duck > 0.25 ? 1 : 0;
  const hi = ((Math.floor(ph * PHS) % PHS) + PHS) % PHS;
  const key = li + '|' + di + '|' + hi + '|' + (pose || '');
  let c = CCACHE.get(key); if (c) return c;
  const can = cv(CW, CH), g = can.getContext('2d');
  drawCart(g, { lean: li / (LEANS - 1) * 2 - 1, duck: [0, 0.5, 1][di], ph: hi / PHS, pose });
  c = toCanvas(finish(can, CPAL, BP.ink, 1, false), CW, CH); CCACHE.set(key, c);
  return c;
}
const BCACHE = new Map();
function bird(pose, f) {
  const key = (pose || '') + (f ? 1 : 0); let c = BCACHE.get(key); if (c) return c;
  const can = cv(40, 36); drawBird(can.getContext('2d'), pose, f);
  c = toCanvas(finish(can, ALL, BP.ink, 1, false), 40, 36); BCACHE.set(key, c); return c;
}
// make the usual poses ahead (a few a frame, from the game loop), so the first lean does not stutter
const WARM = []; for (const p of ['', 'air', 'brake']) for (let l = 0; l < LEANS; l++) for (let h = 0; h < PHS; h++) WARM.push([l / (LEANS - 1) * 2 - 1, 0, h / PHS, p]);
for (let h = 0; h < PHS; h++) WARM.push([0, 1, h / PHS, ''], [0, 0.5, h / PHS, '']);
function warm(n) { while (n-- > 0 && WARM.length) cart(...WARM.shift()); }

window.CartArt = { BP, P, hex, pack, unpack, mix, css, rndOf, finish, toCanvas, sprite, spriteCv, H, gem, GEMC, ALL, GLOWS, cart, bird, warm, drawCart, drawBird, CW, CH, CX, CY, cv };
})();
