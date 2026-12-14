/* ZENITH GP — every picture, made once at load (claude/bitbox-zenith-spec.md §5).
   This title paints with its own colours, past BB.PAL (the 16-bit look the plan asks for: "beyond the SFC"):
   - the machines are small low-poly models, flat-shaded and baked from 7 angles × 3 leans into sprites with a dark
     outline and halved copies (mips), so a far car is filtered, not shimmering;
   - the sky is a 360° panorama (sun, clouds, the far shore's skyline); the sea and the road are palette textures
     looked up through fog ramps (render.js); scenery sprites are drawn at 8 px a world unit with mips;
   - the pilots are helmet portraits; the HUD letters and the logo are the arcade font sheared into italics.
   Sprite = { w, h, d: Uint32Array (0 = empty, else opaque ABGR), ax, ay (anchor px), u (px per world unit), m: [mips] } */
(function () {
'use strict';
const cv = BB.cv;
const hex = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2])) << 16) | (Math.max(0, Math.min(255, c[1])) << 8) | Math.max(0, Math.min(255, c[0]))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];

/* ---------------- sprites from canvases ---------------- */
function grab(c, ax, ay, u) {
  const w = c.width, h = c.height, id = c.getContext('2d').getImageData(0, 0, w, h).data, d = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = id[i * 4 + 3]; if (a >= 110) d[i] = pack([id[i * 4], id[i * 4 + 1], id[i * 4 + 2]]); }
  const s = { w, h, d, ax, ay, u, m: [] };
  // mips: each a half of the one before, a pixel kept when half or more of its four are there
  let p = s;
  while (p.w > 6 && p.h > 6) {
    const nw = p.w >> 1, nh = p.h >> 1, nd = new Uint32Array(nw * nh);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let k = 0; k < 4; k++) { const v = p.d[(y * 2 + (k >> 1)) * p.w + x * 2 + (k & 1)]; if (v) { r += v & 255; g += (v >>> 8) & 255; b += (v >>> 16) & 255; n++; } }
      if (n >= 2) nd[y * nw + x] = pack([r / n, g / n, b / n]);
    }
    p = { w: nw, h: nh, d: nd, ax: p.ax / 2, ay: p.ay / 2, u: p.u / 2 };
    s.m.push(p);
  }
  return s;
}
// a dark rim around whatever is drawn on the canvas (the outline every sprite here has)
function outline(c, col) {
  const w = c.width, h = c.height, g = c.getContext('2d'), id = g.getImageData(0, 0, w, h), a = id.data, o = new Uint8ClampedArray(a);
  const [r, gg, b] = hex(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (a[i + 3] >= 110) continue;
    const on = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && a[(yy * w + xx) * 4 + 3] >= 110;
    if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255; }
  }
  id.data.set(o); g.putImageData(id, 0, 0);
}
// a canvas with antialiasing turned into hard pixels (alpha cut at the middle)
function harden(c) {
  const g = c.getContext('2d'), id = g.getImageData(0, 0, c.width, c.height), a = id.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] >= 110 ? 255 : 0;
  g.putImageData(id, 0, 0);
}

/* =====================================================================================================
   The machines: low-poly hover racers
   ===================================================================================================== */
// colour schemes: body, second body, trim (stripes / fins), canopy, engine glow
const SCHEMES = {
  red: ['#e8303a', '#9a1626', '#f4f0e8', '#2a3a6a', '#7ee8ff'],
  blue: ['#3a7cf0', '#1a3a9a', '#e8f4ff', '#1a2440', '#a8f0ff'],
  gold: ['#f0b030', '#a86a14', '#3a2a1a', '#2a2040', '#ffe08a'],
  green: ['#44d46a', '#1a8a46', '#f0ffe8', '#1a3040', '#c8ff9a'],
  black: ['#2a2a36', '#121218', '#f0c040', '#a01830', '#ff7a4a'],
  volt: ['#ffe040', '#2a2a30', '#ff5a2a', '#1a1a2a', '#fff0a0'],
  // the field (14 more cars in 6 liveries)
  g1: ['#e86ac8', '#8a2a8a', '#f8e8ff', '#2a1a40', '#ffb0f0'],
  g2: ['#f08a3a', '#8a3a14', '#2a1a14', '#1a2030', '#ffd0a0'],
  g3: ['#3ad8d0', '#127a8a', '#14202a', '#1a1a2a', '#b0fff8'],
  g4: ['#c8ccd8', '#6a7088', '#e8303a', '#1a2440', '#a8f0ff'],
  g5: ['#8a5af0', '#3a1a8a', '#f0e040', '#1a1430', '#d0b0ff'],
  g6: ['#7ac83a', '#3a6a14', '#202a14', '#1a2030', '#e0ff9a'],
};
// a hull from cross-sections along the car: each [z, halfWidth, bottom, top, topWidth(0..1 of half), shape]
function hull(secs, col, colTop, faces, xo, cap) {
  xo = xo || 0;
  const ring = s => {
    const [z, w, b, t, tw] = s, k = tw == null ? 0.6 : tw;
    // eight points round the section: bottom middle, bottom corner, side low, side high, top corner, top middle (mirrored)
    return [[xo, b, z], [xo + w * 0.7, b, z], [xo + w, b + (t - b) * 0.35, z], [xo + w * 0.9, b + (t - b) * 0.75, z], [xo + w * k, t, z],
      [xo - w * k, t, z], [xo - w * 0.9, b + (t - b) * 0.75, z], [xo - w, b + (t - b) * 0.35, z], [xo - w * 0.7, b, z]];
  };
  const R = secs.map(ring);
  const mid = [xo, secs.reduce((a, q) => a + (q[2] + q[3]) / 2, 0) / secs.length, secs.reduce((a, q) => a + q[0], 0) / secs.length];
  const f0 = faces.length;
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1], n = a.length;
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n, top = j === 4 || j === 3 || j === 5;
      faces.push({ v: [a[j], a[j2], b[j2], b[j]], c: j === 4 ? colTop : top ? col : j === 0 || j === 8 || j === 1 ? 'under' : col });
    }
  }
  faces.push({ v: R[0].slice().reverse(), c: 'under' });
  faces.push({ v: R[R.length - 1], c: cap || 'under' });   // the back end: an engine's nozzle glows
  for (let k = f0; k < faces.length; k++) faces[k].mid = mid;
}
const quad = (faces, v, c, two) => faces.push({ v, c, two: !!two });
function model(kind) {
  const F = [];
  if (kind === 'vector' || kind === 'black') {   // the balanced wedge with twin pods (RED VECTOR) / the champion's dart
    const bl = kind === 'black';
    hull([[2.3, 0.12, 0.15, 0.32, 0.5], [1.4, 0.42, 0.1, 0.48], [0.4, 0.62, 0.08, 0.62], [-0.8, 0.7, 0.08, 0.66], [-1.7, 0.62, 0.12, 0.6]], 'body', 'trim', F);
    hull([[0.85, 0.2, 0.55, 0.7, 0.5], [0.3, 0.3, 0.6, 0.98, 0.55], [-0.5, 0.3, 0.6, 0.92, 0.5], [-1.0, 0.18, 0.6, 0.7, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.9, 0.12, 0.12, 0.34], [0.3, 0.3, 0.06, 0.5], [-1.2, 0.36, 0.04, 0.56], [-2.0, 0.32, 0.08, 0.5]], 'body2', 'body', F, sx * (bl ? 1.15 : 1.0), 'glow');
      quad(F, [[sx * 1.0, 0.5, -0.9], [sx * 1.0, 0.5, -1.9], [sx * 1.05, 1.05, -2.05], [sx * 1.05, 1.05, -1.5]], 'trim', true);
      quad(F, [[sx * 0.62, 0.3, 0.2], [sx * (bl ? 1.0 : 0.85), 0.3, 0.2], [sx * (bl ? 1.0 : 0.85), 0.25, -0.9], [sx * 0.62, 0.3, -0.9]], 'body', true);
    }
    if (bl) quad(F, [[0, 0.62, -0.6], [0, 0.62, -1.7], [0, 1.25, -1.9], [0, 1.0, -0.9]], 'trim', true);
  } else if (kind === 'lance') {                  // a long needle nose, slim pods far back (BLUE LANCE)
    hull([[2.6, 0.08, 0.2, 0.3, 0.5], [1.6, 0.3, 0.14, 0.42], [0.4, 0.5, 0.1, 0.56], [-0.9, 0.56, 0.1, 0.6], [-1.8, 0.48, 0.14, 0.54]], 'body', 'trim', F);
    hull([[0.7, 0.16, 0.5, 0.62, 0.5], [0.1, 0.26, 0.54, 0.9, 0.5], [-0.7, 0.24, 0.54, 0.82, 0.5], [-1.1, 0.14, 0.54, 0.62, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.2, 0.1, 0.16, 0.3], [-0.5, 0.26, 0.08, 0.44], [-1.5, 0.3, 0.06, 0.48], [-2.1, 0.26, 0.1, 0.42]], 'body2', 'body', F, sx * 1.12, 'glow');
      quad(F, [[sx * 0.5, 0.35, -0.4], [sx * 1.0, 0.3, -0.6], [sx * 1.0, 0.3, -1.5], [sx * 0.5, 0.35, -1.6]], 'body', true);
      quad(F, [[sx * 1.12, 0.46, -1.2], [sx * 1.12, 0.46, -2.0], [sx * 1.45, 0.62, -2.2], [sx * 1.4, 0.6, -1.6]], 'trim', true);
    }
  } else if (kind === 'bison' || kind === 'volt') {   // wide and heavy, big pods and a bumper (GOLD BISON) / the angular brawler
    const vo = kind === 'volt';
    hull([[2.0, 0.5, 0.12, 0.42, 0.6], [1.3, 0.78, 0.08, 0.6], [0.2, 0.9, 0.06, 0.72], [-1.0, 0.92, 0.06, 0.74], [-1.8, 0.8, 0.1, 0.66]], 'body', 'trim', F);
    hull([[0.6, 0.26, 0.68, 0.82, 0.55], [0.1, 0.36, 0.72, 1.08, 0.6], [-0.7, 0.36, 0.72, 1.04, 0.55], [-1.2, 0.22, 0.72, 0.8, 0.45]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[1.1, 0.18, 0.1, 0.4], [0.5, 0.4, 0.04, 0.62], [-1.2, 0.44, 0.02, 0.66], [-2.05, 0.4, 0.06, 0.6]], 'body2', 'body', F, sx * 1.22, 'glow');
      if (vo) quad(F, [[sx * 1.2, 0.62, -0.4], [sx * 1.2, 0.62, -1.8], [sx * 1.6, 1.0, -2.1], [sx * 1.5, 0.9, -1.0]], 'trim', true);
    }
    quad(F, [[-1.0, 0.1, 2.15], [1.0, 0.1, 2.15], [1.0, 0.36, 2.0], [-1.0, 0.36, 2.0]], 'trim');
    if (!vo) quad(F, [[0, 0.72, -0.9], [0, 0.72, -1.8], [0, 1.2, -2.0], [0, 1.1, -1.3]], 'trim', true);
  } else {                                          // small and round with three fins (GREEN WISP)
    hull([[1.9, 0.2, 0.16, 0.34, 0.6], [1.1, 0.5, 0.1, 0.52], [0.0, 0.66, 0.08, 0.62], [-1.0, 0.64, 0.08, 0.6], [-1.6, 0.5, 0.12, 0.5]], 'body', 'trim', F);
    hull([[0.7, 0.22, 0.52, 0.66, 0.6], [0.1, 0.34, 0.54, 0.98, 0.65], [-0.6, 0.32, 0.54, 0.9, 0.6], [-1.0, 0.18, 0.54, 0.64, 0.5]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.5, 0.14, 0.14, 0.32], [0.0, 0.3, 0.08, 0.48], [-1.2, 0.32, 0.06, 0.5], [-1.75, 0.28, 0.1, 0.44]], 'body2', 'body', F, sx * 0.9, 'glow');
      quad(F, [[sx * 0.9, 0.46, -0.9], [sx * 0.9, 0.46, -1.7], [sx * 1.25, 0.95, -1.85], [sx * 1.2, 0.9, -1.4]], 'trim', true);
    }
    quad(F, [[0, 0.6, -0.8], [0, 0.6, -1.6], [0, 1.15, -1.75], [0, 1.05, -1.2]], 'trim', true);
  }
  return F;
}
// bake one view: yaw (radians, + = we see its right side), lean (roll, radians), into a canvas
const KEY = (() => { const v = [-0.45, 0.85, -0.3]; const n = Math.hypot(...v); return v.map(x => x / n); })();
const MASTER = 18, MASTER_HI = 34;   // px per world unit in the bakes (the big one only for a car close to the camera)
function bakeCar(kind, scheme, yaw, lean, hi) {
  const MS = hi ? MASTER_HI : MASTER, W = Math.round(104 * MS / MASTER), H = Math.round(70 * MS / MASTER), c = cv(W, H), g = c.getContext('2d');
  const P = SCHEMES[scheme].map(hex);
  const COL = { body: P[0], body2: P[1], trim: P[2], glass: P[3], glassH: mix(P[3], [190, 220, 255], 0.55), under: mix(P[1], [10, 10, 20], 0.6), glow: P[4] };
  const pitch = 0.36, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(lean), sr = Math.sin(lean), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const tf = p => {
    let [x, y, z] = p;
    // lean (roll about the length), then yaw, then the camera's pitch (looking down from behind)
    let x1 = x * cr - y * sr, y1 = x * sr + y * cr; x = x1; y = y1;
    x1 = x * cy + z * sy; let z1 = -x * sy + z * cy; x = x1; z = z1;
    y1 = y * cp + z * sp; z1 = -y * sp + z * cp; y = y1; z = z1;
    return [x, y, z];   // z: + = away from the camera (the camera is behind, looking along +z)
  };
  const faces = model(kind).map(f => {
    const v = f.v.map(tf);
    const a = v[0], b = v[1], d = v[2];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
    const fc = [0, 1, 2].map(k => v.reduce((s, p) => s + p[k], 0) / v.length);
    if (f.mid) { const m = tf(f.mid); if ((fc[0] - m[0]) * n[0] + (fc[1] - m[1]) * n[1] + (fc[2] - m[2]) * n[2] < 0) n = n.map(x => -x); }
    return { v, n, c: f.c, two: f.two, z: fc[2] };
  });
  faces.sort((p, q) => q.z - p.z);
  const ox = W / 2, oy = H * 0.64;
  const scr = p => [ox + p[0] * MS, oy - p[1] * MS];
  for (const f of faces) {
    let n = f.n;
    // seen from the camera (looking +z): a face whose normal points at the camera has n.z < 0
    if (n[2] > 0) { if (!f.two) continue; n = n.map(x => -x); }
    let col = COL[f.c];
    if (f.c === 'glow') col = mix(col, [255, 255, 255], 0.35);
    else {
      // a key light from above and to the left, a fill from the camera, and the sunset's warm rim on what faces up
      const key = Math.max(0, n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2]), fill = Math.max(0, -n[2]);
      const lit = 0.38 + 0.72 * key + 0.28 * fill;
      col = col.map(x => Math.min(255, x * lit + (f.c === 'glassH' ? 30 : 0)));
      col = mix(col, [255, 190, 130], Math.max(0, n[1]) * 0.14);
      if (key > 0.85 && f.c !== 'under') col = mix(col, [255, 255, 255], (key - 0.85) * 1.6);   // the shine on the top
    }
    g.fillStyle = css(col);
    g.beginPath(); f.v.forEach((p, i) => { const [x, y] = scr(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    // panel lines: a thin darker edge on the big faces
    if (f.c === 'body' || f.c === 'body2') { g.strokeStyle = css(col.map(x => x * 0.78)); g.lineWidth = hi ? 1 : 0.6; g.stroke(); }
  }
  harden(c); outline(c, '#0a0814');
  return c;
}
const YAWS = [-0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62], LEANS = [-0.26, 0, 0.26];
const KINDS = { red: 'vector', blue: 'lance', gold: 'bison', green: 'wisp', black: 'black', volt: 'volt', g1: 'vector', g2: 'bison', g3: 'lance', g4: 'wisp', g5: 'vector', g6: 'lance' };
const CARS = {};
// the sprite of a car seen from a yaw frame 0..6 and a lean 0..2 (baked when first wanted)
function car(scheme, yi, li, hi) {
  const k = scheme + yi + '' + li + (hi ? 'h' : ''); let s = CARS[k];
  if (!s) { const M = hi ? MASTER_HI : MASTER, c = bakeCar(KINDS[scheme], scheme, YAWS[yi], LEANS[li], hi); s = CARS[k] = grab(c, c.width / 2, Math.round(c.height * 0.64 + 0.3 * M), M); s.cv = c; }
  return s;
}

// baking the views a race will need a few at a time (a few ms a frame while the grid forms), so no car is baked mid-race
const WARM = [];
function warm(schemes) { for (const h of [false, true]) for (const sc of schemes) for (let y = 0; y < 7; y++) for (let l = 0; l < 3; l++) if (!CARS[sc + y + '' + l + (h ? 'h' : '')]) WARM.push([sc, y, l, h]); }
function warmStep(ms) { if (!WARM.length) return; const t0 = performance.now(); while (WARM.length && performance.now() - t0 < ms) { const [sc, y, l, h] = WARM.shift(); car(sc, y, l, h); } }

/* =====================================================================================================
   The pilots: helmet portraits (40×40)
   ===================================================================================================== */
const PILOTS = {
  kai: { helm: '#e8303a', stripe: '#f4f0e8', visor: '#7ee8ff', skin: '#e8b48a', hair: '#2a1a14', name: 'KAI', open: 0 },
  sera: { helm: '#3a7cf0', stripe: '#e8f4ff', visor: '#ff9ad0', skin: '#f4c8a8', hair: '#f0e0a0', name: 'SERA', open: 0, tail: 1 },
  doc: { helm: '#f0b030', stripe: '#3a2a1a', visor: '#ffd080', skin: '#c88a64', hair: '#e8e8e8', name: 'DOC', open: 1, stache: 1 },
  pico: { helm: '#44d46a', stripe: '#f0ffe8', visor: '#ffe060', skin: '#f8d0b0', hair: '#ff7a3a', name: 'PICO', open: 1, small: 1 },
  apex: { helm: '#2a2a36', stripe: '#f0c040', visor: '#ff4a3a', skin: '#d8a888', hair: '#101014', name: 'THE APEX', open: 0, crown: 1 },
  volt: { helm: '#ffe040', stripe: '#2a2a30', visor: '#3affd0', skin: '#e0a880', hair: '#ff5a2a', name: 'MAX VOLT', open: 0, bolt: 1 },
};
function portrait(id, mood) {
  const p = PILOTS[id], S = 40, c = cv(S, S), g = c.getContext('2d');
  const H = hex(p.helm), sh = mix(H, [0, 0, 20], 0.45), hi = mix(H, [255, 255, 255], 0.45);
  const bg = g.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, '#2a1a4a'); bg.addColorStop(1, mood === 'mad' ? '#8a1a2a' : mood === 'warm' ? '#1a6a5a' : '#4a2a6a');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  // shoulders (the race suit)
  g.fillStyle = css(sh); g.beginPath(); g.ellipse(20, 44, 19, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.stripe; g.fillRect(17, 33, 6, 8);
  if (p.tail) { g.fillStyle = p.hair; g.beginPath(); g.ellipse(32, 30, 4, 9, -0.4, 0, Math.PI * 2); g.fill(); }
  // the helmet
  const r = p.small ? 13 : 14.5, cx = 20, cy = p.small ? 19 : 18;
  const hg = g.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, r + 2); hg.addColorStop(0, css(hi)); hg.addColorStop(0.55, p.helm); hg.addColorStop(1, css(sh));
  g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy, r, r + 1, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.stripe; g.fillRect(cx - 2, cy - r - 1, 4, r * 0.8);
  if (p.crown) { g.fillStyle = p.stripe; g.beginPath(); g.moveTo(cx - 9, cy - r + 6); g.lineTo(cx - 6, cy - r - 1); g.lineTo(cx - 3, cy - r + 4); g.lineTo(cx, cy - r - 3); g.lineTo(cx + 3, cy - r + 4); g.lineTo(cx + 6, cy - r - 1); g.lineTo(cx + 9, cy - r + 6); g.fill(); }
  if (p.bolt) { g.fillStyle = p.stripe; g.beginPath(); g.moveTo(cx + 9, cy - 10); g.lineTo(cx + 4, cy - 2); g.lineTo(cx + 8, cy - 2); g.lineTo(cx + 3, cy + 6); g.lineTo(cx + 12, cy - 4); g.lineTo(cx + 8, cy - 4); g.fill(); }
  // the face opening: the visor (closed) or the face behind an open visor
  if (p.open) {
    g.fillStyle = p.skin; g.beginPath(); g.ellipse(cx, cy + 4, 9, 8, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.hair; g.fillRect(cx - 9, cy - 4, 18, 3);
    g.fillStyle = '#1a1020';
    const ey = cy + 2;
    if (mood === 'mad') { g.fillRect(cx - 6, ey - 1, 4, 1); g.fillRect(cx + 2, ey - 1, 4, 1); g.fillRect(cx - 5, ey, 2, 2); g.fillRect(cx + 3, ey, 2, 2); }
    else if (mood === 'warm') { g.fillRect(cx - 6, ey + 1, 3, 1); g.fillRect(cx + 3, ey + 1, 3, 1); }
    else { g.fillRect(cx - 5, ey, 2, 2); g.fillRect(cx + 3, ey, 2, 2); }
    if (p.stache) { g.fillStyle = p.hair; g.fillRect(cx - 5, cy + 7, 10, 2); }
    g.fillStyle = mood === 'mad' ? '#6a1020' : '#8a3a3a'; g.fillRect(cx - 2, cy + (p.stache ? 10 : 8), 4, mood === 'warm' ? 2 : 1);
    // the visor flipped up
    g.fillStyle = p.visor; g.globalAlpha = 0.8; g.fillRect(cx - 11, cy - 8, 22, 4); g.globalAlpha = 1;
  } else {
    const vg = g.createLinearGradient(0, cy - 4, 0, cy + 8); vg.addColorStop(0, p.visor); vg.addColorStop(1, '#101828');
    g.fillStyle = vg; g.beginPath(); g.moveTo(cx - 12, cy - 3); g.quadraticCurveTo(cx, cy - 7, cx + 12, cy - 3); g.lineTo(cx + 10, cy + 7); g.quadraticCurveTo(cx, cy + 10, cx - 10, cy + 7); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(cx - 8, cy - 3, 6, 1); g.fillRect(cx - 9, cy - 2, 3, 1);
    // the eyes glimpsed through it
    g.fillStyle = mood === 'mad' ? '#ff6a5a' : mood === 'warm' ? '#a0ffd0' : '#ffffff'; g.globalAlpha = 0.85;
    if (mood === 'mad') { g.fillRect(cx - 6, cy + 1, 4, 1); g.fillRect(cx + 2, cy + 1, 4, 1); }
    else if (mood === 'warm') { g.fillRect(cx - 6, cy + 2, 3, 1); g.fillRect(cx + 3, cy + 2, 3, 1); }
    else { g.fillRect(cx - 5, cy + 1, 2, 2); g.fillRect(cx + 3, cy + 1, 2, 2); }
    g.globalAlpha = 1;
  }
  harden(c);
  g.strokeStyle = '#0a0814'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, S - 1, S - 1);
  return c;
}
const PORTS = {};
const port = (id, mood) => { const k = id + (mood || ''); return PORTS[k] || (PORTS[k] = portrait(id, mood)); };

/* =====================================================================================================
   The sky: a 360° panorama 1280 px round (90° of it fills the 320 px screen)
   ===================================================================================================== */
const PANO_W = 1280, PANO_H = 160, SUN_AZ = 0.55;   // the sun's bearing (radians, world)
const SKY_STOPS = [[0, '#160e3a'], [0.35, '#3a1e64'], [0.6, '#8a3a7a'], [0.78, '#e2586a'], [0.9, '#ff9a52'], [1, '#ffd890']];
function skyColor(t) {   // t 0 top … 1 the horizon
  for (let i = 1; i < SKY_STOPS.length; i++) if (t <= SKY_STOPS[i][0]) { const a = SKY_STOPS[i - 1], b = SKY_STOPS[i]; return mix(hex(a[1]), hex(b[1]), (t - a[0]) / (b[0] - a[0])); }
  return hex(SKY_STOPS[SKY_STOPS.length - 1][1]);
}
const HAZE = hex('#ffb478'), SEA_FOG = hex('#e88a6a');
let PANO = null;
function buildPano() {
  const c = cv(PANO_W, PANO_H), g = c.getContext('2d');
  // the gradient, dithered between bands (4×4 ordered)
  const id = g.createImageData(PANO_W, PANO_H), a = id.data;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const sunX = SUN_AZ / (Math.PI * 2) * PANO_W;
  for (let y = 0; y < PANO_H; y++) for (let x = 0; x < PANO_W; x++) {
    const t = y / (PANO_H - 1);
    // the glow round the sun's bearing warms the sky low down
    let dx = Math.abs(x - sunX); dx = Math.min(dx, PANO_W - dx);
    const glow = Math.max(0, 1 - dx / 380) ** 2 * t * t;
    let col = skyColor(Math.min(1, t + glow * 0.18));
    col = mix(col, [255, 200, 140], glow * 0.35);
    const q = 12, d = (BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * q;
    const i = (y * PANO_W + x) * 4; a[i] = Math.round((col[0] + d) / q) * q; a[i + 1] = Math.round((col[1] + d) / q) * q; a[i + 2] = Math.round((col[2] + d) / q) * q; a[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  // the sun: a big low disc, cut by thin bands of haze, with a soft halo
  const sy = PANO_H - 26;
  for (const [r, al] of [[70, 0.08], [48, 0.14], [34, 0.22]]) { g.fillStyle = `rgba(255,220,150,${al})`; g.beginPath(); g.arc(sunX, sy, r, 0, Math.PI * 2); g.fill(); }
  const sg = g.createLinearGradient(0, sy - 24, 0, sy + 24); sg.addColorStop(0, '#fff6c8'); sg.addColorStop(0.6, '#ffc060'); sg.addColorStop(1, '#ff7a3a');
  g.fillStyle = sg; g.beginPath(); g.arc(sunX, sy, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(226,88,106,0.85)'; for (let k = 0; k < 5; k++) g.fillRect(sunX - 26, sy + 4 + k * 4.2, 52, 1 + k * 0.4);
  // clouds: long streaks lit from below (pink to gold near the sun), a darker layer high up
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let k = 0; k < 60; k++) {
    const y = 18 + rnd() * (PANO_H - 70), x = rnd() * PANO_W, w = 40 + rnd() * 160, h = 2 + rnd() * 4;
    let dx = Math.abs(x - sunX); dx = Math.min(dx, PANO_W - dx); const near = Math.max(0, 1 - dx / 500);
    const t = y / PANO_H;
    const top = mix(hex('#3a2060'), hex('#8a4a8a'), t), lit = mix(hex('#ff7a8a'), hex('#ffd080'), near);
    for (const xx of [x, x - PANO_W]) {
      g.fillStyle = css(top); g.beginPath(); g.ellipse(xx, y, w / 2, h, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = css(mix(lit, top, 0.25 + (1 - near) * 0.35)); g.fillRect(xx - w * 0.4, y + h * 0.4, w * 0.8, Math.max(1, h * 0.45));
    }
  }
  // the far shore: hazy mountains round most of the circle, a city skyline across from the sun
  for (let x = 0; x < PANO_W; x++) {
    const m = 14 + 10 * Math.sin(x * 0.011) + 6 * Math.sin(x * 0.037 + 1) + 3 * Math.sin(x * 0.09);
    g.fillStyle = css(mix(hex('#6a3a7a'), HAZE, 0.42)); g.fillRect(x, PANO_H - m, 1, m);
  }
  const city0 = (sunX + PANO_W / 2) % PANO_W;
  for (let k = 0; k < 90; k++) {
    const x = city0 - 260 + rnd() * 520, w = 5 + rnd() * 12, h = 10 + rnd() * rnd() * 52;
    for (const xx of [x, x - PANO_W, x + PANO_W]) {
      g.fillStyle = css(mix(hex('#2a1a4a'), HAZE, 0.25 + rnd() * 0.12)); g.fillRect(xx, PANO_H - h, w, h);
      g.fillStyle = 'rgba(255,220,140,0.9)';
      for (let wy = PANO_H - h + 3; wy < PANO_H - 3; wy += 3) for (let wx = xx + 1; wx < xx + w - 1; wx += 2) if (rnd() < 0.3) g.fillRect(Math.floor(wx), wy, 1, 1);
      if (h > 40) { g.fillStyle = '#ff4a5a'; g.fillRect(xx + w / 2, PANO_H - h - 2, 1, 2); }
    }
  }
  // a band of haze where the sky meets the sea
  const hz = g.createLinearGradient(0, PANO_H - 14, 0, PANO_H); hz.addColorStop(0, 'rgba(255,180,120,0)'); hz.addColorStop(1, 'rgba(255,190,130,0.85)');
  g.fillStyle = hz; g.fillRect(0, PANO_H - 14, PANO_W, 14);
  const d = g.getImageData(0, 0, PANO_W, PANO_H).data, P = new Uint32Array(PANO_W * PANO_H);
  for (let i = 0; i < P.length; i++) P[i] = pack([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  PANO = { w: PANO_W, h: PANO_H, d: P, top: pack(hex('#160e3a')), sunAz: SUN_AZ };
}

/* =====================================================================================================
   Palette textures for the renderer: the sea, the road, the tube; each index looked up through 16 fog steps
   ===================================================================================================== */
const FOGN = 16;
function ramps(cols, fogCol, far) {   // → Uint32Array(FOGN * n): [fog step][index]
  const n = cols.length, out = new Uint32Array(FOGN * n);
  for (let f = 0; f < FOGN; f++) for (let i = 0; i < n; i++) out[f * n + i] = pack(mix(cols[i], fogCol, (f / (FOGN - 1)) ** 1.2 * far));
  return out;
}
let SEA = null, ROAD = null, TUBE = null, WALL = null;
function buildSea() {
  // 8 levels of water (dark trough … bright crest), then 8 of the sun's path on the water
  const base = ['#1a1238', '#22184a', '#2c1e58', '#3a2668', '#4a2e74', '#5e3a80', '#7a4a8a', '#a06aa0'].map(hex);
  const gl = ['#5a2a5a', '#8a3a5a', '#b84a5a', '#e2645a', '#ff8a5a', '#ffb06a', '#ffd890', '#fff4d0'].map(hex);
  const W = 128, T = new Uint8Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const v = Math.sin((x * 2 + Math.sin(y * 0.19) * 9) * Math.PI / 32) * 0.5 + Math.sin((y * 3 + x * 0.6) * Math.PI / 64) * 0.35 + Math.sin((x - y * 2) * Math.PI / 21) * 0.25;
    T[y * W + x] = Math.max(0, Math.min(7, Math.round((v + 1.1) / 2.2 * 7)));
  }
  SEA = { W, T, lut: ramps(base.concat(gl), SEA_FOG, 1), n: 16 };
}
function buildRoad() {
  // indices: 0-3 plates (dark→light), 4 seam, 5 lane dash, 6/7 edge energy (two phases), 8 edge rim, 9 pit A, 10 pit B,
  // 11 dash chevron, 12 dash dark, 13 jump chevron, 14 jump dark, 15 start white, 16 start black, 17 boost glow
  const cols = ['#2a2c44', '#30334e', '#363a58', '#3e4262', '#1c1c30', '#c8d0f0', '#ff4ad0', '#40e8ff', '#e8e8ff',
    '#b04ab8', '#7a2a8a', '#ffd040', '#c85a14', '#6aff8a', '#1a8a46', '#f4f4ff', '#14141e', '#fff8d0'].map(hex);
  const W = 64, H = 32, T = new Uint8Array(W * H);   // 32 rows = 8 segments
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = ((x >> 3) + (y >> 3)) & 1 ? 1 : 2;
    if (((x * 7 + y * 13) & 15) === 0) v = 3;
    if (((x * 5 + y * 11) % 23) === 0) v = 0;
    if ((x & 15) === 0 || (y & 15) === 0) v = 4;       // plate seams
    if ((x === 21 || x === 42) && (y & 15) < 7) v = 5;  // lane dashes
    if (x <= 1 || x >= 62) v = 8;
    else if (x <= 3 || x >= 60) v = ((y >> 2) & 1) ? 6 : 7;
    T[y * W + x] = v;
  }
  // overlays for the special plates (same size): pit, dash, jump, start
  const pit = new Uint8Array(W * H), dash = new Uint8Array(W * H), jump = new Uint8Array(W * H), start = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    pit[y * W + x] = ((x + y) >> 2) & 1 ? 9 : 10;
    const cx = Math.abs(x - 32), cy = (y + cx * 0.5) % 8;
    dash[y * W + x] = cy < 3 ? 11 : 12;
    jump[y * W + x] = ((y + cx * 0.7) % 8) < 3 ? 13 : 14;
    start[y * W + x] = ((x >> 2) + (y >> 2)) & 1 ? 15 : 16;
  }
  ROAD = { W, H, T, pit, dash, jump, start, lut: ramps(cols, HAZE, 0.92), lutD: ramps(cols.map(c => c.map(v => v * 0.45)), HAZE, 0.92), n: cols.length };
  // the rails: a dark panel with a strip of light along the top (index by height 0..7 and along 0..15)
  const wc = ['#ffffff', '#40e8ff', '#1a5a8a', '#2a2e48', '#22253c', '#1a1c2e', '#ff4ad0', '#141424', '#5a4a7a', '#ffb05a'].map(hex);
  const WT = new Uint8Array(16 * 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
    WT[y * 16 + x] = y === 0 ? 0 : y === 1 ? 1 : y === 2 ? 2 : y === 7 ? 7 : (x === 0 ? 7 : (y === 4 && (x & 3) === 2) ? 6 : y < 5 ? 3 : 4);
  }
  // the deck's side under the road: dark, with a row of amber lights
  const KT = new Uint8Array(16 * 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) KT[y * 16 + x] = y === 0 ? 8 : (y === 3 && (x & 7) < 2) ? 9 : y < 5 ? 5 : 7;
  WALL = { WT, KT, lut: ramps(wc, HAZE, 0.92), n: wc.length };
}
function buildTube() {
  // round the tube: 128 columns (0 = the floor, world down), 32 rows along (8 segments)
  // 0 deep frame, 1 frame, 2 glass dark, 3 glass mid, 4 glass warm (the sunset seen through it), 5 glass hot,
  // 6 lane light, 7 ring light, 8 floor plate, 9 floor plate light, 10 seam, 11 dash chevron, 12 white
  const cols = ['#0c0c1c', '#3a3e5a', '#1a2a5a', '#2a3e7a', '#7a4a8a', '#e2786a', '#7ef0ff', '#fff0c0', '#2e3150', '#3a3e60', '#14142a', '#ffd040', '#ffffff'].map(hex);
  const W = 128, H = 32, T = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x / W) * Math.PI * 2;                 // 0 = floor
    const up = (1 - Math.cos(a)) / 2;                // 0 floor … 1 roof
    let v;
    const fl = Math.min(x, W - x);                   // columns from the floor's middle
    if (fl < 18) { v = ((x >> 3) + (y >> 3)) & 1 ? 8 : 9; if (fl === 16 || fl === 17) v = 6; else if (fl === 0 && (y & 15) < 7) v = 12; }
    else v = up > 0.82 ? 5 : up > 0.62 ? 4 : up > 0.35 ? 3 : 2;
    if ((x & 15) === 0) v = 1;                       // the frame between glass panes
    if (fl === 18 || fl === 19) v = 1;
    if ((x & 15) === 8 && fl >= 18 && (y & 7) < 2) v = 6;   // lights along the walls
    if ((y & 15) === 0) v = 10;
    if (y >= 30) v = 1;
    if (y === 31 && (x & 7) === 4 && fl >= 18) v = 7;   // a ring of lights every 8 segments (on the glass, not the floor)
    T[y * W + x] = v;
  }
  TUBE = { W, H, T, lut: ramps(cols, hex('#2a1a4a'), 0.9), n: cols.length };
}

/* =====================================================================================================
   Scenery sprites (8 px a world unit)
   ===================================================================================================== */
const U = 8, SPR = {};
function mk(w, h, fn, ax, ay, line) { const c = cv(w, h), g = c.getContext('2d'); fn(g, w, h); harden(c); if (line !== false) outline(c, line || '#0a0814'); return grab(c, ax == null ? w / 2 : ax, ay == null ? h : ay, U); }
const grd = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
function buildScenery() {
  // a street lamp: a slim pole on the deck's edge with its arm over the road (drawn for the right side; flipped for the left)
  for (const side of [1, -1]) SPR['lamp' + side] = mk(40, 96, (g, w, h) => {
    const px = side > 0 ? 30 : 10;
    g.fillStyle = grd(g, px - 2, 0, px + 2, 0, [[0, '#2a2a40'], [0.5, '#8a8ab0'], [1, '#2a2a40']]); g.fillRect(px - 2, 14, 4, h - 14);
    g.fillStyle = '#3a3a58'; g.fillRect(px - 4, h - 6, 8, 6);
    g.strokeStyle = '#6a6a90'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, 16); g.quadraticCurveTo(px, 4, px - side * 14, 5); g.lineTo(px - side * 22, 6); g.stroke();
    g.fillStyle = '#fff4c0'; g.fillRect(Math.min(px - side * 26, px - side * 16), 6, 10, 4);
    g.fillStyle = '#ff4ad0'; g.fillRect(px - 2, 40, 4, 3); g.fillRect(px - 2, 60, 4, 3);
  }, side > 0 ? 30 : 10, 96);
  SPR.post = mk(10, 22, (g) => { g.fillStyle = '#4a4a6a'; g.fillRect(3, 4, 4, 18); g.fillStyle = '#ff4ad0'; g.fillRect(2, 0, 6, 5); g.fillStyle = '#ffd0f4'; g.fillRect(3, 1, 2, 2); });
  // the chevron board on the outside of a corner (pointing the way round)
  for (const f of [0, 1]) SPR['chev' + f] = mk(30, 34, (g) => {
    g.fillStyle = '#1a1a2a'; g.fillRect(3, 0, 24, 22); g.fillStyle = '#3a3a58'; g.fillRect(13, 22, 4, 12);
    g.fillStyle = '#ffd040';
    for (const ox of [5, 13]) { g.beginPath(); if (f) { g.moveTo(ox + 2, 3); g.lineTo(ox + 9, 11); g.lineTo(ox + 2, 19); g.lineTo(ox + 6, 19); g.lineTo(ox + 13, 11); g.lineTo(ox + 6, 3); } else { g.moveTo(ox + 11, 3); g.lineTo(ox + 4, 11); g.lineTo(ox + 11, 19); g.lineTo(ox + 7, 19); g.lineTo(ox, 11); g.lineTo(ox + 7, 3); } g.fill(); }
  });
  // the start gate: two towers and a beam with the lights and the banner, the road's full width (+ margins)
  const GW = (8 * 2 + 6) * U;
  SPR.gate = mk(GW, 120, (g, w, h) => {
    const tw = 18;
    for (const x of [0, w - tw]) {
      g.fillStyle = grd(g, x, 0, x + tw, 0, [[0, '#1a1a30'], [0.4, '#5a5a88'], [1, '#22223a']]); g.fillRect(x, 10, tw, h - 10);
      g.fillStyle = '#ff4ad0'; for (let y = 24; y < h - 8; y += 12) g.fillRect(x + 4, y, tw - 8, 3);
    }
    g.fillStyle = grd(g, 0, 8, 0, 46, [[0, '#4a4a78'], [0.5, '#22223a'], [1, '#14142a']]); g.fillRect(0, 8, w, 38);
    g.fillStyle = '#ffd040'; g.fillRect(0, 8, w, 2); g.fillRect(0, 44, w, 2);
    // ZENITH GP on the banner, in the arcade font at ×3
    const t = 'ZENITH GP', s = 3, tw2 = t.length * 8 * s; let x0 = (w - tw2) / 2;
    for (const ch of t) { const f = BB.FONT[ch]; if (f) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') { g.fillStyle = r < 3 ? '#fff4c0' : r < 5 ? '#ffd040' : '#ff8a3a'; g.fillRect(x0 + q * s, 17 + r * s, s, s); } x0 += 8 * s; }
    // the five start lights
    for (let k = 0; k < 5; k++) { g.fillStyle = '#1a0a10'; g.fillRect(w / 2 - 50 + k * 22, 48, 14, 10); }
  }, GW / 2, 120);
  SPR.lights = [0, 1, 2, 3, 4, 5].map(n => { const c = cv(110, 10), g = c.getContext('2d'); for (let k = 0; k < 5; k++) { g.fillStyle = n === 5 ? '#40ff8a' : k < n ? '#ff3a3a' : '#2a0a10'; g.fillRect(k * 22 + 1, 1, 12, 8); } return c; });
  // the dash zone's small arch (straddles one lane)
  SPR.dasharch = mk(60, 52, (g, w, h) => {
    g.fillStyle = '#2a2a44'; g.fillRect(0, 8, 6, h - 8); g.fillRect(w - 6, 8, 6, h - 8);
    g.fillStyle = grd(g, 0, 0, 0, 12, [[0, '#ffe080'], [1, '#c85a14']]); g.fillRect(0, 0, w, 12);
    g.fillStyle = '#1a1020'; for (let k = 0; k < 4; k++) { const x = 10 + k * 11; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 6, 6); g.lineTo(x, 10); g.lineTo(x + 3, 6); g.fill(); }
  }, 30, 52);
  // signs that warn of what comes (big holo boards on a mast)
  const SIGNS = { crest: 'CREST', dive: 'DIVE!', tube: 'TUBE', wave: 'WAVES' };
  for (const k in SIGNS) SPR['sign_' + k] = mk(80, 70, (g, w, h) => {
    g.fillStyle = '#2a2a44'; g.fillRect(w / 2 - 3, 30, 6, h - 30);
    g.fillStyle = grd(g, 0, 0, 0, 30, [[0, '#2a1a5a'], [1, '#14102a']]); g.fillRect(2, 2, w - 4, 28);
    g.strokeStyle = '#40e8ff'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, 26);
    const t = SIGNS[k], s = 2; let x0 = (w - (t.length * 8 * s - s)) / 2;
    for (const ch of t) { const f = BB.FONT[ch]; if (f) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') { g.fillStyle = r < 4 ? '#ffffff' : '#7ef0ff'; g.fillRect(x0 + q * s, 9 + r * s, s, s); } x0 += 8 * s; }
  }, 40, 70);
  // the stand's big screens beside the main straight (a pilot on screen)
  for (const f of [0, 1]) SPR['screen' + f] = mk(72, 64, (g, w, h) => {
    g.fillStyle = '#22223a'; g.fillRect(8, 40, 6, 24); g.fillRect(w - 14, 40, 6, 24);
    g.fillStyle = '#14142a'; g.fillRect(0, 0, w, 44);
    g.drawImage(port(f ? 'apex' : 'volt'), 4, 2); g.drawImage(port(f ? 'kai' : 'sera'), 28, 2);
    g.fillStyle = '#ffd040'; g.fillRect(52, 4, 16, 36); g.fillStyle = '#1a1020'; g.fillRect(56, 8, 8, 28);
  }, 36, 64);
  // towers out in the bay (three kinds) — drawn tall, scaled to their height by the renderer
  SPR.tower = [0, 1, 2].map(v => mk(48, 200, (g, w, h) => {
    const body = ['#2a1e4a', '#1e2244', '#30204a'][v];
    g.fillStyle = grd(g, 0, 0, w, 0, [[0, '#ff9a6a'], [0.15, body], [0.8, body], [1, '#120c24']]);
    if (v === 0) g.fillRect(6, 10, w - 12, h - 10);
    else if (v === 1) { g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w - 6, 30); g.lineTo(w - 6, h); g.lineTo(6, h); g.lineTo(6, 30); g.fill(); }
    else { g.fillRect(10, 30, w - 20, h - 30); g.fillRect(4, 80, w - 8, h - 80); }
    for (let y = 36; y < h - 6; y += 6) for (let x = 10; x < w - 10; x += 5) if (((x * 7 + y * 3 + v) % 5) < 3) { g.fillStyle = ((x + y) % 7) ? '#ffd890' : '#7ef0ff'; g.fillRect(x, y, 2, 2); }
    g.fillStyle = '#ff3a4a'; g.fillRect(w / 2 - 1, v === 1 ? 0 : 6, 3, 3);
  }, 24, 200));
  SPR.buoy = mk(14, 22, (g) => { g.fillStyle = '#d8d8e8'; g.beginPath(); g.moveTo(7, 2); g.lineTo(12, 18); g.lineTo(2, 18); g.fill(); g.fillStyle = '#e8303a'; g.fillRect(4, 10, 6, 4); g.fillStyle = '#ff6a5a'; g.fillRect(5, 0, 4, 3); g.fillStyle = '#3a2a5a'; g.fillRect(0, 18, 14, 4); });
}

/* =====================================================================================================
   Letters: the arcade font sheared into italics, filled with a top-to-bottom ramp and outlined (HUD and logo)
   ===================================================================================================== */
const LETTERS = {};
function letters(text, s, ramp, line) {
  const k = text + '|' + s + '|' + ramp.join(',') + line; let c = LETTERS[k]; if (c) return c;
  const n = text.length, w = n * 8 * s + 7 * s * 0.4 + 4, h = 7 * s + 4;
  c = cv(Math.ceil(w), h); const g = c.getContext('2d');
  let x0 = 2;
  for (const ch of text) {
    const f = BB.FONT[ch];
    if (f) for (let r = 0; r < 7; r++) { const sk = (6 - r) * s * 0.28; for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') { g.fillStyle = ramp[Math.min(ramp.length - 1, Math.floor(r / 7 * ramp.length))]; g.fillRect(Math.round(x0 + q * s + sk), 2 + r * s, s, s); } }
    x0 += 8 * s;
  }
  if (line) { outline(c, line); }
  return LETTERS[k] = c;
}
// the title logo: ZENITH in chrome, GP in hot gold, with a horizon line through the letters
let LOGO = null;
function buildLogo() {
  const z = letters('ZENITH', 4, ['#ffffff', '#c8e8ff', '#7ab0ff', '#3a4a9a', '#ffb07a', '#ff7a4a', '#ffd890'], '#0a0814');
  const gp = letters('GP', 4, ['#fff6c0', '#ffd040', '#ff9a3a', '#e2586a', '#ff4ad0', '#a03a9a', '#ffd040'], '#0a0814');
  const c = cv(z.width + gp.width + 6, z.height + 4), g = c.getContext('2d');
  g.drawImage(z, 0, 2); g.drawImage(gp, z.width + 2, 2);
  outline(c, '#fff0f8');
  LOGO = c;
}

/* ---------------- all of it, once ---------------- */
let built = false;
function build() {
  if (built) return; built = true;
  buildPano(); buildSea(); buildRoad(); buildTube(); buildScenery(); buildLogo();
}
window.ZenithArt = { build, car, warm, warmStep, port, PILOTS, SCHEMES, YAWS, LEANS, MASTER, letters, pack, unpack, hex, mix, css,
  get PANO() { return PANO; }, get SEA() { return SEA; }, get ROAD() { return ROAD; }, get TUBE() { return TUBE; }, get WALL() { return WALL; },
  get LOGO() { return LOGO; }, SPR, U, FOGN, HAZE, SUN_AZ };
})();
