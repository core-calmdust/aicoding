/* GHOST TAXI (ゴーストタクシー) — the palette, the drawing helpers and the little 3D painter. claude/bitbox-taxi-spec.md §5.
   A 640×480 board (こあ 2026-12-15「解像度は異例の640x480」): the pictures carry the detail of a late-80s sprite-scaling
   board. Colours come from the game's own night palette (TP below, ramps light → dark); every picture is drawn once with
   canvas paths or painted from a model, snapped to its colours (no in-between shades), its edge made hard and outlined.
   - TaxiArt.finish / sprite / toCanvas: the snap-and-outline step and world sprites with half-size mips (never a blur);
   - TaxiArt.R3: a tiny software painter for the cars (the player's cab and the night traffic): a model of extruded
     profiles, boxes and wheels lit by the moon from the upper left, flat-shaded into its material's ramp (cel bands),
     with an ink outline — the way a pre-rendered sprite of the era looks. Painted once per angle and kept. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette: ramps light → dark, and the single colours ---------------- */
const RAMP = {
  ink: ['#2b2236', '#1c1626', '#120d1a', '#09060e'],
  sky: ['#3d4f86', '#2c3a6e', '#1f2a57', '#151d42', '#0e1430', '#080b1e'],
  mist: ['#c8e8e4', '#93c4c4', '#679aa2', '#467480', '#2d4d5c'],
  moon: ['#fffbe8', '#fff0bc', '#f2d98a', '#c9ad66'],
  ghost: ['#f2fff8', '#c6ffe6', '#8af5cf', '#4ad6ac', '#24a084', '#13665a'],
  wisp: ['#fffbe0', '#fff0a0', '#ffd25a', '#ff9e2c', '#e0601a', '#8a2e10'],
  lamp: ['#fff6d4', '#ffe28a', '#ffbf4a', '#f28a24', '#b85218', '#6e2a10'],
  red: ['#ffb0a0', '#ff6a5a', '#e03444', '#a81e34', '#6a1228', '#3e0a1c'],
  pink: ['#ffd0ec', '#ff9ccf', '#f064a8', '#b83a80', '#76205a'],
  violet: ['#e2c8ff', '#b48ef2', '#8a62cc', '#62409c', '#40266e', '#26163f'],
  stone: ['#d6d4e4', '#aaa8c2', '#7f7e9e', '#5a5a7c', '#3c3d5a', '#26273e', '#16172a'],
  brick: ['#e8a08a', '#c06a58', '#924840', '#6a302e', '#441e22', '#28111a'],
  plaster: ['#f4e6c8', '#d8c4a0', '#b09c7e', '#87765e', '#5e5244', '#3a3230'],
  wood: ['#e2a868', '#c07e44', '#965a2e', '#6c3c1e', '#462412', '#2a140c'],
  roof: ['#8a8cc4', '#62649e', '#46487a', '#30315a', '#20213e', '#121326'],
  tile: ['#c4685e', '#98443e', '#702c2e', '#4c1c22', '#2e1018'],
  green: ['#b8e88a', '#7cc45a', '#4e9440', '#2e6630', '#1c4026', '#0e2418'],
  water: ['#7ab8d8', '#4a86b4', '#2e5c8e', '#1c3c68', '#112648', '#08142a'],
  asph: ['#6c6a84', '#545268', '#403e54', '#302e42', '#222032', '#161422'],
  cab: ['#fff2b0', '#ffd650', '#f2ac20', '#c47a10', '#86480a', '#4a2608'],
  chrome: ['#ffffff', '#dde6f2', '#a8b6cc', '#6e7c98', '#3e4862', '#1e2436'],
  glass: ['#a8d8f0', '#5a8ab8', '#344e80', '#1e2c52', '#111a34'],
  tyre: ['#5a566a', '#3a3648', '#24212e', '#141219'],
  skin: ['#ffe8d8', '#ffc8a8', '#e89c7c', '#b86c58', '#7c4438'],
  hair: ['#4a3a6a', '#33264c', '#221834', '#140e20'],
  coat: ['#7aa0e0', '#4e72c0', '#344e94', '#22346a', '#141e44'],
  gold: ['#fff6c2', '#ffe066', '#f5b82a', '#c27c12', '#7a4608'],
  bone: ['#fffaf0', '#ece2cc', '#c8baa0', '#968670', '#62564a'],
  pumpkin: ['#ffd27a', '#ff9e2c', '#e8700e', '#b04a0c', '#6e2a08'],
  sakura: ['#fff0f6', '#ffc8de', '#f498bc', '#c86890'],
};
// the flat colours the screens and the HUD use (BB.D / BBCard look them up by key: the hex is its own key)
const TP = {
  ink: '#120d1a', ink2: '#1c1626', ink3: '#2b2236', white: '#ffffff', black: '#05030a',
  sky0: '#080b1e', sky1: '#0e1430', sky2: '#151d42', sky3: '#1f2a57', sky4: '#2c3a6e', sky5: '#3d4f86',
  gh0: '#13665a', gh1: '#24a084', gh2: '#4ad6ac', gh3: '#8af5cf', gh4: '#c6ffe6', gh5: '#f2fff8',
  lp0: '#6e2a10', lp1: '#b85218', lp2: '#f28a24', lp3: '#ffbf4a', lp4: '#ffe28a', lp5: '#fff6d4',
  rd0: '#3e0a1c', rd1: '#6a1228', rd2: '#a81e34', rd3: '#e03444', rd4: '#ff6a5a', rd5: '#ffb0a0',
  pk1: '#b83a80', pk2: '#f064a8', pk3: '#ff9ccf',
  vi0: '#26163f', vi1: '#40266e', vi2: '#62409c', vi3: '#8a62cc', vi4: '#b48ef2', vi5: '#e2c8ff',
  st0: '#16172a', st1: '#26273e', st2: '#3c3d5a', st3: '#5a5a7c', st4: '#7f7e9e', st5: '#aaa8c2', st6: '#d6d4e4',
  cb0: '#4a2608', cb1: '#86480a', cb2: '#c47a10', cb3: '#f2ac20', cb4: '#ffd650', cb5: '#fff2b0',
  wd1: '#6c3c1e', wd2: '#965a2e', wd3: '#c07e44', wd4: '#e2a868',
  pl1: '#87765e', pl2: '#b09c7e', pl3: '#d8c4a0', pl4: '#f4e6c8',
  gr1: '#2e6630', gr2: '#4e9440', gr3: '#7cc45a', gr4: '#b8e88a',
  wa1: '#1c3c68', wa2: '#2e5c8e', wa3: '#4a86b4',
  gd1: '#c27c12', gd2: '#f5b82a', gd3: '#ffe066', gd4: '#fff6c2',
  mo1: '#c9ad66', mo2: '#f2d98a', mo3: '#fff0bc', mo4: '#fffbe8',
  sk1: '#e89c7c', sk2: '#ffc8a8', sk3: '#ffe8d8',
  co1: '#22346a', co2: '#344e94', co3: '#4e72c0', co4: '#7aa0e0',
  bn1: '#968670', bn2: '#c8baa0', bn3: '#ece2cc', bn4: '#fffaf0',
  cream: '#f4e6c8', cream2: '#d8c4a0',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const C = {}; for (const k in RAMP) C[k] = RAMP[k];
const ALL = [...new Set(Object.values(RAMP).flat().concat(Object.values(TP)))];
const INK = pack(hex(TP.ink));
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// a named colour: 'ramp:i' (light 0 …) or a TP key or a '#hex'
const col = c => { if (!c) return '#000'; if (c[0] === '#') return c; const i = c.indexOf(':'); if (i > 0) { const r = RAMP[c.slice(0, i)]; return r[Math.min(r.length - 1, +c.slice(i + 1))]; } return TP[c] || RAMP[c] && RAMP[c][1] || c; };

/* ---------------- dots from paths ---------------- */
// every pixel to the nearest colour of pal (the shades the picture was drawn with; null keeps the colours), alpha cut
// hard, then an outline (ol) round what is there when ow
function finish(c, pal, ol, ow) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data;
  const cols = pal ? pal.map(p => hex(col(p))) : null, cache = new Map();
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
    const o = pack(hex(col(ol || TP.ink))), src = out.slice();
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
// a world sprite: wU × hU world units, anchored at (axU, ayU) units from its top-left, drawn by fn(g, u) in units, at u
// dots a unit and again at each half down to a few dots across (each mip drawn again, never a blurred shrink).
// o: { pal, ol, ow (default 1), min }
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
// a sprite made from a canvas already drawn (its colours kept): the mips are box-shrunk then snapped back to its colours
function spriteOf(c, axF, ayF, u) {
  const w = c.width, h = c.height, d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer.slice(0));
  for (let i = 0; i < d.length; i++) if ((d[i] >>> 24) < 128) d[i] = 0; else d[i] = (d[i] | 0xff000000) >>> 0;
  const s = { w, h, d, ax: w * axF, ay: h * ayF, u, m: [] };
  let src = s;
  while (src.w >= 8 && src.h >= 8) {
    const w2 = src.w >> 1, h2 = src.h >> 1, d2 = new Uint32Array(w2 * h2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      let n = 0, r = 0, g = 0, b = 0, pick = 0;
      for (let k = 0; k < 4; k++) { const v = src.d[(y * 2 + (k >> 1)) * src.w + x * 2 + (k & 1)]; if (v) { n++; r += v & 255; g += (v >>> 8) & 255; b += (v >>> 16) & 255; pick = v; } }
      if (n >= 2) d2[y * w2 + x] = n === 4 ? pack([r / 4, g / 4, b / 4]) : pick;
    }
    const m = { w: w2, h: h2, d: d2, ax: src.ax / 2, ay: src.ay / 2, u: src.u / 2 }; s.m.push(m); src = m;
  }
  return s;
}

/* ---------------- drawing helpers (canvas paths) ---------------- */
const H = {
  fill(g, c) { g.fillStyle = col(c); g.fill(); },
  rect(g, x, y, w, h, c) { g.fillStyle = col(c); g.fillRect(x, y, w, h); },
  ell(g, x, y, rx, ry, c, rot) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); H.fill(g, c); },
  poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); H.fill(g, c); },
  line(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  // a closed smooth blob through points (quadratic chain through the midpoints)
  blob(g, pts, c) {
    const n = pts.length / 2; g.beginPath();
    const mx = i => (pts[(i % n) * 2] + pts[((i + 1) % n) * 2]) / 2, my = i => (pts[(i % n) * 2 + 1] + pts[((i + 1) % n) * 2 + 1]) / 2;
    g.moveTo(mx(0), my(0));
    for (let i = 1; i <= n; i++) g.quadraticCurveTo(pts[(i % n) * 2], pts[(i % n) * 2 + 1], mx(i), my(i));
    g.closePath(); H.fill(g, c);
  },
  star(g, x, y, r, c, n, k) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
  // a ball shaded light from the upper left in its ramp's bands (a painter's sphere)
  ball(g, x, y, r, ramp, o) {
    o = o || {}; const R = RAMP[ramp], n = R.length, from = o.from || 0, to = Math.min(n - 1, o.to == null ? n - 1 : o.to);
    H.ell(g, x, y, r, r * (o.sq || 1), R[to]);
    for (let k = to - 1; k >= from; k--) { const f = (k - from + 1) / (to - from + 1); H.ell(g, x - r * (1 - f) * 0.32, y - r * (o.sq || 1) * (1 - f) * 0.34, r * f, r * (o.sq || 1) * f, R[k]); }
  },
};

/* =====================================================================================================
   R3 — the little 3D painter for the cars.
   A model is a list of parts; each part is triangles in model units (x forward, y left, z up) with a material:
   { ramp, lit: 0..1 (how much the light changes it), emis (a colour drawn unlit), spec (a bright band on top faces) }.
   paint(model, yaw, pitch, scale, w, h, ox, oy) → a canvas: orthographic with a slight perspective (eye at dist),
   z-buffered, each face flat-lit from the moon (upper left, a little behind the viewer) and the street's warm light
   from below-front, the light mapped to the ramp's bands, then an ink outline round the whole (finish).
   ===================================================================================================== */
const R3 = (function () {
  const tri = (a, b, c, m) => ({ a, b, c, m });
  function box(out, x0, x1, y0, y1, z0, z1, m) {
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const Q = [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
    for (const q of Q) { out.push(tri(P[q[0]], P[q[1]], P[q[2]], m)); out.push(tri(P[q[0]], P[q[2]], P[q[3]], m)); }
  }
  // a side profile [[x, z], …] (a convex-ish outline, counter-clockwise seen from +y) extruded from y0 to y1; inset
  // narrows the top (each point's z above zi moves in by (z − zi)·inset on both sides) for a tumblehome
  function extrude(out, prof, y0, y1, m, inset, zi) {
    inset = inset || 0; zi = zi || 0;
    const w = (z, s) => s * Math.max(0, z - zi) * inset;
    const L = prof.map(([x, z]) => [x, y0 + w(z, 1), z]), R = prof.map(([x, z]) => [x, y1 - w(z, 1), z]), n = prof.length;
    // caps (fan; the profile is convex enough)
    for (let i = 1; i < n - 1; i++) { out.push(tri(L[0], L[i + 1], L[i], m)); out.push(tri(R[0], R[i], R[i + 1], m)); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push(tri(L[i], L[j], R[j], m)); out.push(tri(L[i], R[j], R[i], m)); }
  }
  function wheel(out, x, y, z, r, wd, m, hub) {
    const N = 12, cs = [];
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; cs.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    const y0 = y - wd / 2, y1 = y + wd / 2;
    for (let i = 0; i < N; i++) {
      const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % N];
      out.push(tri([ax, y0, az], [bx, y0, bz], [bx, y1, bz], m)); out.push(tri([ax, y0, az], [bx, y1, bz], [ax, y1, az], m));
      out.push(tri([x, y0, z], [bx, y0, bz], [ax, y0, az], m)); out.push(tri([x, y1, z], [ax, y1, az], [bx, y1, bz], m));
    }
    if (hub) { const yo = y < 0 ? y0 - 0.001 : y1 + 0.001; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, rr = r * 0.55; out.push(tri([x, yo, z], [x + Math.cos(a) * rr, yo, z + Math.sin(a) * rr], [x + Math.cos(b) * rr, yo, z + Math.sin(b) * rr], hub)); } }
  }
  // paint: yaw (rad, 0 = seen from behind: the car's nose points into the picture), pitch (rad, looking down)
  function paint(model, yaw, pitch, sc, W, Hh, ox, oy, o) {
    o = o || {};
    const c = cv(W, Hh), g = c.getContext('2d'), im = g.createImageData(W, Hh), px = new Uint32Array(im.data.buffer), zb = new Float32Array(W * Hh).fill(-1e9);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dist = o.dist || 9;
    // view: rotate the model about z by yaw (the car's forward +x turns to point away, +y into the screen), then tilt
    const view = p => {
      // camera frame: screen-right = model -y, depth (away) = model +x at yaw 0
      const x1 = p[0] * cy - p[1] * sy, y1 = p[0] * sy + p[1] * cy;   // rotated model
      const rx = -y1, dep = x1, up = p[2];
      const d2 = dep * cp - up * sp, u2 = up * cp + dep * sp;   // look down by pitch: what is higher comes nearer, what is farther shows higher
      const k = dist / (dist + d2);
      return [ox + rx * sc * k, oy - u2 * sc * k, -d2];
    };
    // the lights in model-rotated space (fixed to the viewer): the moon from the upper left behind the viewer, and a warm bounce
    const Lx = -0.45, Ly = 0.75, Lz = -0.5;   // in (screen-right, up, toward-viewer) → used on the view-space normal
    const nrm = Math.hypot(Lx, Ly, Lz);
    for (const t of model) {
      const A = view(t.a), B = view(t.b), Cc = view(t.c);
      // back-face cull (screen-space winding)
      const cr = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]);
      if (cr >= 0 && !t.m.two) continue;
      // the face's normal in view space
      const ux = t.b[0] - t.a[0], uy = t.b[1] - t.a[1], uz = t.b[2] - t.a[2], vx = t.c[0] - t.a[0], vy = t.c[1] - t.a[1], vz = t.c[2] - t.a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const n1 = view([t.a[0] + nx, t.a[1] + ny, t.a[2] + nz]), n0 = view(t.a);
      const sx = n1[0] - n0[0], syy = -(n1[1] - n0[1]), sz = n1[2] - n0[2]; const sl = Math.hypot(sx, syy, sz) || 1;
      let lam = (sx * Lx + syy * Ly + (-sz) * Lz) / sl / nrm;   // toward-viewer is −depth
      const m = t.m; let colr;
      if (m.emis) colr = hex(col(m.emis));
      else {
        const R = RAMP[m.ramp]; const L = 0.4 + 0.42 * lam * (m.lit == null ? 1 : m.lit) + (m.spec && syy > 0.86 ? 0.2 : 0);
        const idx = Math.max(0, Math.min(R.length - 1, Math.round((1 - Math.max(0, Math.min(1, L))) * (R.length - 1) + (m.dark || 0))));
        colr = hex(R[idx]);
      }
      const pc = pack(colr);
      // fill the triangle (bounding box, edge functions), z interpolated
      const minx = Math.max(0, Math.floor(Math.min(A[0], B[0], Cc[0]))), maxx = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], Cc[0])));
      const miny = Math.max(0, Math.floor(Math.min(A[1], B[1], Cc[1]))), maxy = Math.min(Hh - 1, Math.ceil(Math.max(A[1], B[1], Cc[1])));
      const area = (B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]); if (Math.abs(area) < 1e-6) continue;
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
        const qx = x + 0.5, qy = y + 0.5;
        let w0 = (B[0] - qx) * (Cc[1] - qy) - (B[1] - qy) * (Cc[0] - qx), w1 = (Cc[0] - qx) * (A[1] - qy) - (Cc[1] - qy) * (A[0] - qx), w2 = (A[0] - qx) * (B[1] - qy) - (A[1] - qy) * (B[0] - qx);
        if (area < 0) { w0 = -w0; w1 = -w1; w2 = -w2; }
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const a2 = Math.abs(area), z = (w0 * A[2] + w1 * B[2] + w2 * Cc[2]) / a2 + (m.bias || 0);
        const i = y * W + x; if (z <= zb[i]) continue; zb[i] = z; px[i] = pc;
      }
    }
    g.putImageData(im, 0, 0);
    if (o.raw) return c;
    const d = finish(c, null, TP.ink, 1);
    return toCanvas(d, W, Hh);
  }
  return { box, extrude, wheel, paint, tri };
})();

/* =====================================================================================================
   The cars. Model units: 1 = a street tile (about 4 m); the cab is 1.05 long, 0.5 wide.
   cabModel(): OLD MOTH, Tomori's grandfather's rounded cab — cab yellow, a checker band, chrome bumpers and a wide grille,
   whitewall tyres, round headlamps, the ghost-green roof lamp; carModel(kind, ramp): the night traffic.
   ===================================================================================================== */
function cabModel(o) {
  o = o || {};
  const M = [], body = { ramp: o.ramp || 'cab', spec: 1 }, dark = { ramp: o.ramp || 'cab', dark: 1.2 }, glass = { ramp: 'glass', lit: 0.5, dark: 1 }, chr = { ramp: 'chrome', spec: 1 }, ty = { ramp: 'tyre', lit: 0.5 }, hub = { ramp: 'chrome' };
  const L = 0.53, W = 0.25;
  // the body: a rounded side profile (rear at −L, nose at +L)
  R3.extrude(M, [[-L, 0.07], [L, 0.07], [L + 0.02, 0.12], [L - 0.01, 0.2], [0.3, 0.235], [0.2, 0.24], [-0.38, 0.235], [-L + 0.01, 0.2], [-L - 0.02, 0.12]], -W, W, body, 0.18, 0.15);
  // the cabin: a domed glasshouse
  R3.extrude(M, [[-0.33, 0.23], [0.2, 0.23], [0.12, 0.345], [0.04, 0.37], [-0.18, 0.37], [-0.27, 0.34]], -W + 0.02, W - 0.02, glass, 0.45, 0.23);
  R3.extrude(M, [[-0.2, 0.365], [0.06, 0.365], [0.04, 0.382], [-0.18, 0.382]], -W + 0.06, W - 0.06, body, 0, 0);
  // pillars (the roof's colour over the glass at the corners)
  for (const y of [-1, 1]) {
    R3.box(M, 0.1, 0.16, y * (W - 0.035) - 0.012, y * (W - 0.035) + 0.012, 0.23, 0.355, body);
    R3.box(M, -0.3, -0.24, y * (W - 0.035) - 0.012, y * (W - 0.035) + 0.012, 0.23, 0.35, body);
  }
  // the checker band along both sides and across the boot
  for (let i = 0; i < 12; i++) {
    const x0 = -L + 0.04 + i * 0.085, x1 = x0 + 0.085; if (x1 > L - 0.05) break;
    for (const y of [-1, 1]) R3.box(M, x0, x1, y * W - (y > 0 ? 0 : 0.004), y * W + (y > 0 ? 0.004 : 0), 0.175 + ((i & 1) ? 0.022 : 0), 0.197 + ((i & 1) ? 0.022 : 0), { ramp: 'ink', lit: 0.3 });
  }
  // a chrome strip under the windows
  for (const y of [-1, 1]) R3.box(M, -0.42, 0.42, y * (W - 0.012) - 0.006, y * (W - 0.012) + 0.006, 0.215, 0.225, chr);
  // bumpers
  R3.box(M, L - 0.01, L + 0.06, -W - 0.01, W + 0.01, 0.06, 0.1, chr);
  R3.box(M, -L - 0.06, -L + 0.01, -W - 0.01, W + 0.01, 0.06, 0.1, chr);
  // grille and headlamps (front), tail lamps (back)
  R3.box(M, L + 0.015, L + 0.03, -0.12, 0.12, 0.1, 0.17, { ramp: 'chrome', dark: 1 });
  for (const y of [-0.17, 0.17]) { R3.box(M, L - 0.02, L + 0.035, y - 0.045, y + 0.045, 0.14, 0.2, { emis: '#fff6d4' }); }
  for (const y of [-0.19, 0.19]) R3.box(M, -L - 0.035, -L + 0.0, y - 0.04, y + 0.04, 0.12, 0.19, { emis: o.brake ? '#ff6a5a' : '#a81e34' });
  // licence plate
  R3.box(M, -L - 0.05, -L - 0.03, -0.07, 0.07, 0.11, 0.155, { emis: '#f4e6c8' });
  // the roof lamp: a little ghost-green sign
  R3.box(M, -0.12, 0.0, -0.09, 0.09, 0.382, 0.44, { emis: o.lamp === false ? '#3c3d5a' : '#8af5cf' });
  R3.box(M, -0.12, 0.0, -0.095, 0.095, 0.436, 0.446, { ramp: 'chrome' });
  // wheels: whitewalls
  for (const x of [-0.33, 0.33]) for (const y of [-1, 1]) { R3.wheel(M, x, y * (W - 0.02), 0.085, 0.085, 0.09, ty, { emis: '#ece2cc' }); }
  return M;
}
function carModel(kind) {
  const M = [];
  if (kind === 'hearse') {
    const b = { ramp: 'ink', lit: 1.4, spec: 1 }, gl = { ramp: 'violet', lit: 0.5, dark: 1 };
    R3.extrude(M, [[-0.68, 0.07], [0.62, 0.07], [0.64, 0.14], [0.55, 0.22], [0.25, 0.24], [-0.68, 0.24]], -0.26, 0.26, b, 0.1, 0.15);
    R3.extrude(M, [[-0.66, 0.23], [0.22, 0.23], [0.12, 0.42], [-0.66, 0.42]], -0.24, 0.24, b, 0.05, 0.23);
    for (const y of [-1, 1]) for (const [x0, x1] of [[-0.55, -0.22], [-0.16, 0.08]]) R3.box(M, x0, x1, y * 0.24 - 0.006, y * 0.24 + 0.006, 0.26, 0.39, gl);
    for (let i = 0; i < 3; i++) R3.box(M, -0.5 + i * 0.22, -0.42 + i * 0.22, -0.245, 0.245, 0.41, 0.45, { ramp: 'gold' });
    R3.box(M, 0.6, 0.66, -0.25, 0.25, 0.06, 0.1, { ramp: 'chrome' }); R3.box(M, -0.72, -0.66, -0.25, 0.25, 0.06, 0.1, { ramp: 'chrome' });
    for (const y of [-0.18, 0.18]) R3.box(M, 0.6, 0.66, y - 0.04, y + 0.04, 0.13, 0.19, { emis: '#c6ffe6' });
    for (const y of [-0.2, 0.2]) R3.box(M, -0.71, -0.67, y - 0.04, y + 0.04, 0.12, 0.18, { emis: '#a81e34' });
    for (const x of [-0.45, 0.4]) for (const y of [-1, 1]) R3.wheel(M, x, y * 0.24, 0.085, 0.085, 0.09, { ramp: 'tyre' }, { ramp: 'gold' });
    return M;
  }
  if (kind === 'truck') {
    const b = { ramp: 'red', spec: 1 }, box2 = { ramp: 'plaster' };
    R3.extrude(M, [[0.2, 0.08], [0.66, 0.08], [0.68, 0.24], [0.5, 0.28], [0.42, 0.44], [0.2, 0.44]], -0.27, 0.27, b, 0.05, 0.2);
    R3.box(M, 0.44, 0.5, -0.25, 0.25, 0.3, 0.42, { ramp: 'glass' });
    R3.box(M, -0.72, 0.18, -0.29, 0.29, 0.09, 0.56, box2);
    for (const y of [-1, 1]) R3.box(M, -0.6, 0.06, y * 0.29 - 0.006, y * 0.29 + 0.006, 0.3, 0.42, { ramp: 'red', dark: 0.5 });
    for (const y of [-0.2, 0.2]) R3.box(M, 0.66, 0.7, y - 0.04, y + 0.04, 0.14, 0.2, { emis: '#fff6d4' });
    for (const y of [-0.22, 0.22]) R3.box(M, -0.75, -0.71, y - 0.04, y + 0.04, 0.12, 0.2, { emis: '#a81e34' });
    for (const x of [-0.5, 0.42]) for (const y of [-1, 1]) R3.wheel(M, x, y * 0.26, 0.09, 0.09, 0.1, { ramp: 'tyre' }, { ramp: 'stone' });
    return M;
  }
  // a rounded sedan in a ramp of its own
  const ramp = kind || 'coat', b = { ramp, spec: 1 };
  R3.extrude(M, [[-0.52, 0.07], [0.52, 0.07], [0.54, 0.13], [0.48, 0.2], [0.24, 0.22], [-0.36, 0.22], [-0.5, 0.2], [-0.54, 0.12]], -0.24, 0.24, b, 0.15, 0.15);
  R3.extrude(M, [[-0.32, 0.21], [0.16, 0.21], [0.08, 0.33], [-0.2, 0.34], [-0.28, 0.31]], -0.22, 0.22, { ramp: 'glass', lit: 0.6 }, 0.4, 0.21);
  R3.box(M, 0.5, 0.56, -0.24, 0.24, 0.06, 0.1, { ramp: 'chrome' }); R3.box(M, -0.56, -0.5, -0.24, 0.24, 0.06, 0.1, { ramp: 'chrome' });
  for (const y of [-0.16, 0.16]) R3.box(M, 0.5, 0.55, y - 0.04, y + 0.04, 0.12, 0.18, { emis: '#fff6d4' });
  for (const y of [-0.18, 0.18]) R3.box(M, -0.55, -0.51, y - 0.035, y + 0.035, 0.11, 0.17, { emis: '#a81e34' });
  for (const x of [-0.32, 0.32]) for (const y of [-1, 1]) R3.wheel(M, x, y * 0.23, 0.08, 0.08, 0.08, { ramp: 'tyre' }, { ramp: 'chrome' });
  return M;
}

/* ---------------- the player's cab on the screen: painted per angle and kept ---------------- */
// angles: −CAB_MAX … CAB_MAX in CAB_N steps (how far the cab is turned from the camera's line: steering and sliding),
// plus the brake-light version. The canvas is 260×170, the cab's ground contact at (130, 150).
const CAB_N = 17, CAB_MAX = 0.62, CW = 260, CH = 170, CX = 130, CY = 148;
const CABS = new Map();
function cabPic(yaw, brake, pitch) {
  const i = Math.max(0, Math.min(CAB_N - 1, Math.round((yaw / CAB_MAX + 1) / 2 * (CAB_N - 1)))), p = pitch == null ? 0.28 : pitch;
  const key = i + (brake ? 'b' : '') + '|' + p.toFixed(2);
  let c = CABS.get(key); if (c) return c;
  const a = ((i / (CAB_N - 1)) * 2 - 1) * CAB_MAX;
  c = R3.paint(cabModel({ brake }), a, p, 210, CW, CH, CX, CY, { dist: 6 });
  CABS.set(key, c); return c;
}
// the traffic as world sprites: 16 headings each, three sizes
const CARS = new Map();
function carSprite(kind, k16) {
  const key = kind + k16; let s = CARS.get(key); if (s) return s;
  const model = kind === 'cab' ? cabModel({ lamp: false, ramp: 'cab' }) : carModel(kind);
  const a = k16 / 16 * Math.PI * 2;
  const c = R3.paint(model, a, 0.2, 120, 180, 110, 90, 92, { dist: 8 });
  s = spriteOf(c, 0.5, 92 / 110, 120); CARS.set(key, s); return s;
}

window.TaxiArt = { RAMP, C, TP, ALL, hex, pack, unpack, mix, css, col, INK, rndOf, finish, toCanvas, sprite, spriteOf, H, R3, cabModel, carModel, cabPic, carSprite, CAB_N, CAB_MAX, CW, CH, CX, CY, cv };
})();
