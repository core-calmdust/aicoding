/* ZENITH GP — every picture, made once at load (claude/bitbox-zenith-spec.md §5).
   The look: a sleek, saturated neon dusk over a city, as a high-end arcade board of the late 90s might have drawn it
   (こあ2 2026-12-15「レトロゲームっぽくしないで、洗練されたビジュアルを過去のハードでやってみる」). So: no dark
   outlines and no dithered bands; smooth gradients, glossy surfaces that take the sky's colour, light that glows.
   - the machines are low-poly models, flat-shaded under the dusk (a warm key, the magenta sky above, a cyan bounce
     from below) with emissive stripes and nozzles, baked from 7 angles × 3 leans with halved copies (mips);
   - the sky is a 360° panorama (the gradient, a low sun, lit streaks of cloud, a city skyline all round with its
     spires); far below the road lies the city itself, a textured plane looked up per row (render.js);
   - the road, the rails, the deck and the tube are palette textures looked up through 16 fog steps; the road's fog
     is its sheen (near: dark violet gloss, far: the horizon's pink);
   - the lettering is ZenithType (type.js).
   Sprite = { w, h, d: Uint32Array (0 = empty, else opaque ABGR), ax, ay (anchor px), u (px per world unit), m: [mips] } */
(function () {
'use strict';
const cv = BB.cv, ZT = window.ZenithType;
const hex = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const unpack = p => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const rndOf = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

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
// a canvas with antialiasing turned into hard pixels (alpha cut at the middle; no dark outline is added)
function harden(c) {
  const g = c.getContext('2d'), id = g.getImageData(0, 0, c.width, c.height), a = id.data;
  for (let i = 3; i < a.length; i += 4) {
    a[i] = a[i] >= 110 ? 255 : 0;
  }
  g.putImageData(id, 0, 0);
}

/* =====================================================================================================
   The machines
   ===================================================================================================== */
// colour schemes: body, second body (carbon), trim, canopy, engine light (also the light trail)
const SCHEMES = {
  red: ['#ff2e4c', '#2a1830', '#ffe0ea', '#1a0a2e', '#ff5ab4'],
  blue: ['#2a8cff', '#101c40', '#d8f4ff', '#08163a', '#4af2ff'],
  gold: ['#ffb21e', '#2c1c12', '#fff2c0', '#2a160a', '#ffd25a'],
  green: ['#94ff2a', '#16301c', '#f2ffd8', '#08281a', '#c6ff4a'],
  black: ['#24202e', '#0c0a12', '#ffc83a', '#ff2a3a', '#ff8a2a'],
  volt: ['#ffe62a', '#1c1a22', '#ff4a2a', '#100e18', '#fff07a'],
  // the field (14 more cars in 6 liveries)
  g1: ['#ff4ad8', '#2c1036', '#ffe0fa', '#1a0828', '#ff7ae8'],
  g2: ['#ff7a2a', '#2e1610', '#ffe8d0', '#1a0e10', '#ffae5a'],
  g3: ['#2affd0', '#0e2c30', '#e0fff8', '#061a22', '#5affe0'],
  g4: ['#d4d8ec', '#2a2c40', '#ff3a5a', '#101830', '#8ae8ff'],
  g5: ['#9a5aff', '#1c1040', '#f0e0ff', '#0e0828', '#c09aff'],
  g6: ['#d8ff3a', '#26300e', '#202a10', '#0e1a10', '#eaff7a'],
};
// a hull from cross-sections along the car: each [z, halfWidth, bottom, top, topWidth(0..1 of half)]
function hull(secs, col, colTop, faces, xo, cap) {
  xo = xo || 0;
  const ring = s => {
    const [z, w, b, t, tw] = s, k = tw == null ? 0.55 : tw;
    return [[xo, b, z], [xo + w * 0.7, b, z], [xo + w, b + (t - b) * 0.3, z], [xo + w * 0.88, b + (t - b) * 0.72, z], [xo + w * k, t, z],
      [xo - w * k, t, z], [xo - w * 0.88, b + (t - b) * 0.72, z], [xo - w, b + (t - b) * 0.3, z], [xo - w * 0.7, b, z]];
  };
  const R = secs.map(ring);
  const mid = [xo, secs.reduce((a, q) => a + (q[2] + q[3]) / 2, 0) / secs.length, secs.reduce((a, q) => a + q[0], 0) / secs.length];
  const f0 = faces.length;
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1], n = a.length;
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n, top = j === 4, upper = j === 3 || j === 5;
      faces.push({ v: [a[j], a[j2], b[j2], b[j]], c: top ? colTop : upper ? col : j === 0 || j === 8 || j === 1 || j === 7 ? 'under' : col });
    }
  }
  faces.push({ v: R[0].slice().reverse(), c: 'under' });
  faces.push({ v: R[R.length - 1], c: cap || 'under' });   // the back end: an engine's nozzle glows
  for (let k = f0; k < faces.length; k++) faces[k].mid = mid;
}
const quad = (faces, v, c, two) => faces.push({ v, c, two: !!two });
const tri = (faces, v, c) => faces.push({ v, c, two: true });
// a thin emissive line along the top of a part (the light stripes that make the machines read at speed)
const stripe = (F, x, y0, y1, z0, z1, w) => quad(F, [[x - w, y0, z0], [x + w, y0, z0], [x + w, y1, z1], [x - w, y1, z1]], 'lit', true);
function model(kind) {
  const F = [];
  if (kind === 'vector' || kind === 'black') {
    // a long low arrow with two nacelles on swept wings and canards at the nose (RED VECTOR / the champion's dart)
    const bl = kind === 'black', nx = bl ? 1.18 : 1.05;
    hull([[2.7, 0.05, 0.16, 0.22, 0.4], [1.7, 0.3, 0.1, 0.38], [0.5, 0.5, 0.07, 0.52], [-0.9, 0.54, 0.07, 0.56], [-1.95, 0.44, 0.1, 0.46]], 'body', 'body', F);
    hull([[1.0, 0.1, 0.44, 0.54, 0.5], [0.35, 0.24, 0.48, 0.8, 0.5], [-0.45, 0.24, 0.48, 0.76, 0.45], [-1.0, 0.12, 0.48, 0.56, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.7, 0.06, 0.14, 0.24], [0.1, 0.22, 0.08, 0.42], [-1.3, 0.28, 0.05, 0.48], [-2.25, 0.26, 0.08, 0.44]], 'body2', 'body', F, sx * nx, 'glow');
      quad(F, [[sx * 0.45, 0.3, 0.7], [sx * nx, 0.3, 0.1], [sx * nx, 0.28, -1.5], [sx * 0.45, 0.32, -1.3]], 'body', true);
      quad(F, [[sx * 0.25, 0.18, 2.15], [sx * 0.98, 0.13, 1.45], [sx * 1.02, 0.13, 1.22], [sx * 0.3, 0.18, 1.35]], 'trim', true);
      quad(F, [[sx * nx, 0.46, -1.1], [sx * nx, 0.46, -2.1], [sx * (nx + 0.08), 0.98, -2.3], [sx * (nx + 0.06), 0.9, -1.75]], bl ? 'trim' : 'body', true);
      stripe(F, sx * nx, 0.49, 0.5, 0.0, -2.1, 0.07);
    }
    stripe(F, 0, 0.4, 0.56, 1.7, -0.95, 0.06);
    if (bl) tri(F, [[0, 0.56, -0.7], [0, 0.56, -1.9], [0, 1.3, -2.15]], 'trim');
  } else if (kind === 'lance') {
    // a needle nose, slim nacelles far back on long swept wings (BLUE LANCE)
    hull([[3.0, 0.04, 0.18, 0.24, 0.4], [1.8, 0.24, 0.12, 0.36], [0.5, 0.42, 0.08, 0.5], [-0.9, 0.46, 0.08, 0.52], [-1.9, 0.38, 0.12, 0.46]], 'body', 'body', F);
    hull([[0.8, 0.1, 0.44, 0.52, 0.5], [0.2, 0.22, 0.48, 0.78, 0.5], [-0.6, 0.2, 0.48, 0.72, 0.5], [-1.1, 0.1, 0.48, 0.54, 0.4]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[0.0, 0.05, 0.16, 0.26], [-0.6, 0.2, 0.08, 0.4], [-1.6, 0.25, 0.06, 0.44], [-2.35, 0.22, 0.1, 0.4]], 'body2', 'body', F, sx * 1.2, 'glow');
      quad(F, [[sx * 0.35, 0.32, 0.4], [sx * 1.2, 0.28, -0.6], [sx * 1.2, 0.28, -1.6], [sx * 0.35, 0.34, -1.5]], 'body', true);
      quad(F, [[sx * 1.2, 0.42, -1.3], [sx * 1.2, 0.42, -2.2], [sx * 1.62, 0.58, -2.45], [sx * 1.55, 0.56, -1.85]], 'trim', true);
      stripe(F, sx * 1.2, 0.45, 0.46, -0.5, -2.25, 0.06);
    }
    stripe(F, 0, 0.36, 0.5, 2.2, -0.8, 0.05);
  } else if (kind === 'bison' || kind === 'volt') {
    // wide, flat and heavy: a broad wedge with big nacelles and a nose blade (GOLD BISON) / the angular brawler
    const vo = kind === 'volt';
    hull([[2.25, 0.5, 0.1, 0.3, 0.7], [1.4, 0.8, 0.07, 0.5], [0.2, 0.92, 0.05, 0.64], [-1.0, 0.94, 0.05, 0.66], [-1.85, 0.82, 0.08, 0.58]], 'body', 'body', F);
    hull([[0.6, 0.2, 0.6, 0.72, 0.55], [0.1, 0.32, 0.64, 0.98, 0.6], [-0.7, 0.32, 0.64, 0.94, 0.55], [-1.2, 0.18, 0.64, 0.72, 0.45]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      hull([[1.2, 0.14, 0.08, 0.34], [0.6, 0.36, 0.03, 0.58], [-1.25, 0.4, 0.02, 0.62], [-2.15, 0.36, 0.05, 0.56]], 'body2', 'body', F, sx * 1.26, 'glow');
      if (vo) quad(F, [[sx * 1.26, 0.58, -0.3], [sx * 1.26, 0.58, -1.9], [sx * 1.7, 1.05, -2.25], [sx * 1.6, 0.95, -1.0]], 'trim', true);
      stripe(F, sx * 1.26, 0.6, 0.62, 0.8, -1.9, 0.08);
    }
    quad(F, [[-1.05, 0.08, 2.4], [1.05, 0.08, 2.4], [0.9, 0.3, 2.1], [-0.9, 0.3, 2.1]], 'trim');
    stripe(F, -0.45, 0.42, 0.64, 1.7, -0.6, 0.05); stripe(F, 0.45, 0.42, 0.64, 1.7, -0.6, 0.05);
    if (!vo) tri(F, [[0, 0.66, -0.8], [0, 0.66, -1.8], [0, 1.25, -2.05]], 'trim');
  } else {
    // a compact delta with one big engine and twin fins (GREEN WISP)
    hull([[2.2, 0.12, 0.14, 0.26, 0.5], [1.2, 0.46, 0.09, 0.46], [0.0, 0.64, 0.07, 0.56], [-1.0, 0.62, 0.07, 0.54], [-1.65, 0.48, 0.1, 0.46]], 'body', 'body', F, 0, 'glow');
    hull([[0.75, 0.18, 0.46, 0.58, 0.6], [0.15, 0.3, 0.5, 0.86, 0.6], [-0.55, 0.28, 0.5, 0.8, 0.55], [-0.95, 0.14, 0.5, 0.58, 0.45]], 'glass', 'glassH', F);
    for (const sx of [-1, 1]) {
      quad(F, [[sx * 0.55, 0.22, 0.9], [sx * 1.25, 0.2, -0.9], [sx * 1.25, 0.2, -1.5], [sx * 0.6, 0.24, -1.4]], 'body2', true);
      quad(F, [[sx * 0.62, 0.52, -0.8], [sx * 0.62, 0.52, -1.6], [sx * 0.86, 1.08, -1.85], [sx * 0.8, 1.0, -1.3]], 'trim', true);
      stripe(F, sx * 0.95, 0.24, 0.24, -0.4, -1.4, 0.07);
    }
    stripe(F, 0, 0.3, 0.56, 1.9, -0.7, 0.06);
  }
  return F;
}
// bake one view: yaw (radians, + = we see its right side), lean (roll, radians), into a canvas
const nrm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
const KEY = nrm([-0.5, 0.8, -0.35]), BOUNCE = nrm([0.3, -1, 0.1]), BACKL = nrm([0.2, 0.4, 1]);
const MASTER = 20, MASTER_HI = 38;   // px per world unit in the bakes (the big one only for a car close to the camera)
function bakeCar(kind, scheme, yaw, lean, hi) {
  const MS = hi ? MASTER_HI : MASTER, W = Math.round(110 * MS / MASTER), H = Math.round(70 * MS / MASTER), c = cv(W, H), g = c.getContext('2d');
  const P = SCHEMES[scheme].map(hex);
  const COL = { body: P[0], body2: P[1], trim: P[2], glass: P[3], glassH: mix(P[3], [230, 160, 255], 0.5), under: mix(P[1], [8, 4, 20], 0.55), glow: P[4], lit: P[4] };
  const pitch = 0.34, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(lean), sr = Math.sin(lean), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const tf = p => {
    let [x, y, z] = p;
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
    return { v, n, c: f.c, two: f.two, z: fc[2] - (f.c === 'lit' ? 0.02 : 0) };
  });
  faces.sort((p, q) => q.z - p.z);
  const ox = W / 2, oy = H * 0.64;
  const scr = p => [ox + p[0] * MS, oy - p[1] * MS];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const f of faces) {
    let n = f.n;
    if (n[2] > 0) { if (!f.two) continue; n = n.map(x => -x); }
    let col = COL[f.c];
    if (f.c === 'glow') col = mix(col, [255, 255, 255], 0.55);
    else if (f.c === 'lit') col = mix(col, [255, 255, 255], 0.25);
    else {
      // the dusk: a warm key from above left, the magenta sky on what faces up, a cyan bounce off the city underneath,
      // the horizon's orange on what faces back at us; and a hard highlight where the key glances off
      const key = Math.max(0, dot(n, KEY)), up = Math.max(0, n[1]), bnc = Math.max(0, dot(n, BOUNCE)), back = Math.max(0, -n[2]);
      const k = 0.26 + 0.78 * key + 0.16 * back;
      col = col.map(x => x * k);
      col = mix(col, [255, 80, 200], up * 0.09);
      col = mix(col, [60, 230, 255], bnc * 0.22);
      if (f.c === 'glass' || f.c === 'glassH') col = mix(col, [255, 140, 220], up * 0.35);
      const hl = Math.pow(Math.max(0, key - 0.72) / 0.28, 2);
      if (f.c !== 'under') col = mix(col, [255, 250, 245], hl * (f.c === 'glassH' ? 0.8 : 0.32));
    }
    g.fillStyle = css(col);
    g.beginPath(); f.v.forEach((p, i) => { const [x, y] = scr(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    // panel lines: a thin edge a little brighter on the big lit faces (a crease that catches the light)
    if (f.c === 'body') { g.strokeStyle = css(col.map(x => Math.min(255, x * 1.12 + 8))); g.lineWidth = hi ? 0.9 : 0.5; g.stroke(); }
  }
  harden(c);
  return c;
}
const YAWS = [-0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62], LEANS = [-0.26, 0, 0.26];
const KINDS = { red: 'vector', blue: 'lance', gold: 'bison', green: 'wisp', black: 'black', volt: 'volt', g1: 'vector', g2: 'bison', g3: 'lance', g4: 'wisp', g5: 'vector', g6: 'lance' };
// where each kind's two exhausts are (± x) — the light trails start there
const NOZ = { vector: 1.05, black: 1.18, lance: 1.2, bison: 1.26, volt: 1.26, wisp: 0.35 };
const nozOf = sch => NOZ[KINDS[sch]];
const CARS = {};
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
   The pilots: helmet portraits (40×40), smooth
   ===================================================================================================== */
const PILOTS = {
  kai: { helm: '#ff2e4c', stripe: '#ffe0ea', visor: '#5af2ff', skin: '#e8b48a', hair: '#2a1a14', name: 'KAI', open: 0 },
  sera: { helm: '#2a8cff', stripe: '#d8f4ff', visor: '#ff7ad8', skin: '#f4c8a8', hair: '#f0e0a0', name: 'SERA', open: 0, tail: 1 },
  doc: { helm: '#ffb21e', stripe: '#2c1c12', visor: '#ffd080', skin: '#c88a64', hair: '#e8e8e8', name: 'DOC', open: 1, stache: 1 },
  pico: { helm: '#94ff2a', stripe: '#16301c', visor: '#ff5ab4', skin: '#f8d0b0', hair: '#ff7a3a', name: 'PICO', open: 1, small: 1 },
  apex: { helm: '#24202e', stripe: '#ffc83a', visor: '#ff2a3a', skin: '#d8a888', hair: '#101014', name: 'THE APEX', open: 0, crown: 1 },
  volt: { helm: '#ffe62a', stripe: '#1c1a22', visor: '#3affd0', skin: '#e0a880', hair: '#ff5a2a', name: 'MAX VOLT', open: 0, bolt: 1 },
};
function portrait(id, mood) {
  const p = PILOTS[id], S = 40, c = cv(S, S), g = c.getContext('2d');
  const H = hex(p.helm), sh = mix(H, [10, 0, 30], 0.55), hi = mix(H, [255, 255, 255], 0.5);
  const bg = g.createLinearGradient(0, 0, S, S); bg.addColorStop(0, '#1a0a3a'); bg.addColorStop(1, mood === 'mad' ? '#a0123a' : mood === 'warm' ? '#0a7a7a' : '#5a1a7a');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 2; y < S; y += 4) g.fillRect(0, y, S, 1);
  g.fillStyle = css(sh); g.beginPath(); g.ellipse(20, 45, 19, 12, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = p.stripe; g.fillRect(18, 34, 4, 8);
  if (p.tail) { g.fillStyle = p.hair; g.beginPath(); g.ellipse(32, 30, 4, 9, -0.4, 0, Math.PI * 2); g.fill(); }
  const r = p.small ? 13 : 14.5, cx = 20, cy = p.small ? 19 : 18;
  const hg = g.createRadialGradient(cx - 5, cy - 7, 1, cx, cy, r + 3); hg.addColorStop(0, css(hi)); hg.addColorStop(0.5, p.helm); hg.addColorStop(1, css(sh));
  g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy, r, r + 1, 0, 0, Math.PI * 2); g.fill();
  // the magenta sky caught along the helmet's edge
  g.strokeStyle = 'rgba(255,90,200,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r - 0.5, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
  g.fillStyle = p.stripe; g.fillRect(cx - 1.5, cy - r - 1, 3, r * 0.8);
  if (p.crown) { g.fillStyle = p.stripe; g.beginPath(); g.moveTo(cx - 9, cy - r + 6); g.lineTo(cx - 6, cy - r - 1); g.lineTo(cx - 3, cy - r + 4); g.lineTo(cx, cy - r - 3); g.lineTo(cx + 3, cy - r + 4); g.lineTo(cx + 6, cy - r - 1); g.lineTo(cx + 9, cy - r + 6); g.fill(); }
  if (p.bolt) { g.fillStyle = p.stripe; g.beginPath(); g.moveTo(cx + 9, cy - 10); g.lineTo(cx + 4, cy - 2); g.lineTo(cx + 8, cy - 2); g.lineTo(cx + 3, cy + 6); g.lineTo(cx + 12, cy - 4); g.lineTo(cx + 8, cy - 4); g.fill(); }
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
    g.fillStyle = p.visor; g.globalAlpha = 0.85; g.fillRect(cx - 11, cy - 8, 22, 4); g.globalAlpha = 1;
  } else {
    const vg = g.createLinearGradient(0, cy - 5, 0, cy + 9); vg.addColorStop(0, p.visor); vg.addColorStop(0.55, '#2a0a4a'); vg.addColorStop(1, '#0a0618');
    g.fillStyle = vg; g.beginPath(); g.moveTo(cx - 12, cy - 3); g.quadraticCurveTo(cx, cy - 7, cx + 12, cy - 3); g.lineTo(cx + 10, cy + 7); g.quadraticCurveTo(cx, cy + 10, cx - 10, cy + 7); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(cx - 8, cy - 3, 7, 1);
    g.fillStyle = mood === 'mad' ? '#ff5a5a' : mood === 'warm' ? '#8affd0' : '#ffffff'; g.globalAlpha = 0.9;
    if (mood === 'mad') { g.fillRect(cx - 6, cy + 1, 4, 1); g.fillRect(cx + 2, cy + 1, 4, 1); }
    else if (mood === 'warm') { g.fillRect(cx - 6, cy + 2, 3, 1); g.fillRect(cx + 3, cy + 2, 3, 1); }
    else { g.fillRect(cx - 5, cy + 1, 2, 2); g.fillRect(cx + 3, cy + 1, 2, 2); }
    g.globalAlpha = 1;
  }
  return c;
}
const PORTS = {};
const port = (id, mood) => { const k = id + (mood || ''); return PORTS[k] || (PORTS[k] = portrait(id, mood)); };

/* =====================================================================================================
   The sky: a 360° panorama 1280 px round (90° of it fills the 320 px screen). A city all round the horizon.
   ===================================================================================================== */
const PANO_W = 1280, PANO_H = 170, SUN_AZ = 0.55;   // the sun's bearing (radians, world)
const SKY_STOPS = [[0, '#06031a'], [0.28, '#170a40'], [0.5, '#3a1070'], [0.66, '#7a1784'], [0.79, '#c42688'], [0.89, '#ff4a7e'], [0.96, '#ff8a70'], [1, '#ffb688']];
function skyColor(t) {
  for (let i = 1; i < SKY_STOPS.length; i++) if (t <= SKY_STOPS[i][0]) { const a = SKY_STOPS[i - 1], b = SKY_STOPS[i]; return mix(hex(a[1]), hex(b[1]), (t - a[0]) / (b[0] - a[0])); }
  return hex(SKY_STOPS[SKY_STOPS.length - 1][1]);
}
const HAZE = hex('#c8407e'), FLOOR_FOG = hex('#9a2a7e');
let PANO = null;
function buildPano() {
  const c = cv(PANO_W, PANO_H), g = c.getContext('2d');
  const sunX = SUN_AZ / (Math.PI * 2) * PANO_W;
  const id = g.createImageData(PANO_W, PANO_H), a = id.data;
  for (let y = 0; y < PANO_H; y++) for (let x = 0; x < PANO_W; x++) {
    const t = y / (PANO_H - 1);
    let dx = Math.abs(x - sunX); dx = Math.min(dx, PANO_W - dx);
    const glow = Math.max(0, 1 - dx / 420) ** 2 * t ** 1.5;
    let col = skyColor(Math.min(1, t + glow * 0.16));
    col = mix(col, [255, 190, 150], glow * 0.3);
    const i = (y * PANO_W + x) * 4; a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; a[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const rnd = rndOf(11);
  // stars high up
  for (let k = 0; k < 160; k++) { const y = rnd() * 50, x = rnd() * PANO_W; g.fillStyle = `rgba(255,230,255,${0.25 + rnd() * 0.5 * (1 - y / 50)})`; g.fillRect(x | 0, y | 0, 1, 1); }
  const wrap = (fn, x, w) => { fn(x); if (x + w > PANO_W) fn(x - PANO_W); if (x - w < 0) fn(x + PANO_W); };
  // the sun: low and huge, a soft white core in a pink bloom (the skyline will cut across it)
  const sy = PANO_H - 30;
  wrap(xx => {
    const q = g.createRadialGradient(xx, sy, 0, xx, sy, 150); q.addColorStop(0, 'rgba(255,230,200,0.75)'); q.addColorStop(0.15, 'rgba(255,150,160,0.45)'); q.addColorStop(1, 'rgba(255,60,140,0)');
    g.fillStyle = q; g.fillRect(xx - 150, sy - 150, 300, 300);
    const d = g.createRadialGradient(xx, sy, 0, xx, sy, 22); d.addColorStop(0, '#fffdf2'); d.addColorStop(0.75, '#ffe6c8'); d.addColorStop(1, 'rgba(255,200,180,0)');
    g.fillStyle = d; g.beginPath(); g.arc(xx, sy, 22, 0, Math.PI * 2); g.fill();
  }, sunX, 150);
  // clouds: long soft streaks, their undersides lit pink to gold near the sun
  g.save(); g.filter = 'blur(1.6px)';
  for (let k = 0; k < 70; k++) {
    const y = 22 + rnd() * (PANO_H - 76), x = rnd() * PANO_W, w = 60 + rnd() * 220, h = 1.5 + rnd() * 3.5;
    let dx = Math.abs(x - sunX); dx = Math.min(dx, PANO_W - dx); const near = Math.max(0, 1 - dx / 520), t = y / PANO_H;
    const body = mix(hex('#24104a'), hex('#7a2a8a'), t), lit = mix(hex('#ff5aa0'), hex('#ffc898'), near);
    wrap(xx => {
      g.fillStyle = css(body); g.globalAlpha = 0.75; g.beginPath(); g.ellipse(xx, y, w / 2, h, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = css(lit); g.globalAlpha = 0.35 + near * 0.45 + t * 0.2; g.beginPath(); g.ellipse(xx + w * 0.05, y + h * 0.55, w * 0.42, Math.max(0.8, h * 0.45), 0, 0, Math.PI * 2); g.fill();
    }, x, w);
  }
  g.restore();
  // the city round the horizon: three layers (far and hazy, middle with lit windows, near and dark) and the spires
  const base = PANO_H;
  const layer = (n, hMin, hMax, wMin, wMax, colA, haze, lights, seed) => {
    const r2 = rndOf(seed);
    for (let k = 0; k < n; k++) {
      const x = r2() * PANO_W, w = wMin + r2() * (wMax - wMin), h = hMin + (r2() * r2()) * (hMax - hMin);
      const col = mix(hex(colA), HAZE, haze + r2() * 0.08);
      wrap(xx => {
        const q = g.createLinearGradient(0, base - h, 0, base); q.addColorStop(0, css(mix(col, [255, 120, 200], 0.08))); q.addColorStop(1, css(mix(col, HAZE, 0.35)));
        g.fillStyle = q; g.fillRect(xx, base - h, w, h);
        // the sunset's edge on one side of a tower
        g.fillStyle = `rgba(255,120,170,${0.25 * (1 - haze)})`; g.fillRect(xx, base - h, 1, h);
        if (lights) {
          for (let wy = base - h + 3; wy < base - 2; wy += 2) for (let wx = xx + 1; wx < xx + w - 1; wx += 2) {
            const v = r2(); if (v < lights) { g.fillStyle = v < lights * 0.12 ? 'rgba(90,240,255,0.9)' : v < lights * 0.3 ? 'rgba(255,110,210,0.85)' : 'rgba(255,214,170,0.75)'; g.fillRect(Math.floor(wx), wy, 1, 1); }
          }
          if (r2() < 0.35) { g.fillStyle = r2() < 0.5 ? 'rgba(90,240,255,0.85)' : 'rgba(255,80,190,0.85)'; g.fillRect(xx + w / 2 - 0.5, base - h, 1, h * (0.3 + r2() * 0.5)); }
        }
        if (h > hMax * 0.7) { g.fillStyle = '#ff3a5a'; g.fillRect(xx + w / 2, base - h - 2, 1, 2); }
      }, x, w);
    }
  };
  layer(140, 8, 34, 6, 22, '#6a2a8a', 0.5, 0, 3);
  layer(120, 10, 56, 5, 16, '#3a1660', 0.25, 0.16, 5);
  // the spires: needles with rings of light, one of them in front of the sun
  for (const [ox, h, w] of [[sunX - 26, 122, 9], [sunX + 210, 96, 7], [sunX + 560, 110, 8], [sunX - 380, 88, 7]]) {
    wrap(xx => {
      const q = g.createLinearGradient(xx - w, 0, xx + w, 0); q.addColorStop(0, '#2a0f4a'); q.addColorStop(0.45, '#4a1a6a'); q.addColorStop(1, '#14062a');
      g.fillStyle = q;
      g.beginPath(); g.moveTo(xx, base - h - 22); g.lineTo(xx + 1.2, base - h); g.lineTo(xx + w * 0.55, base - h * 0.62); g.lineTo(xx + w, base); g.lineTo(xx - w, base); g.lineTo(xx - w * 0.55, base - h * 0.62); g.lineTo(xx - 1.2, base - h); g.closePath(); g.fill();
      for (const f of [0.42, 0.62, 0.86]) { const yy = base - h * f, ww = w * (1.15 - f * 0.6); g.fillStyle = '#5a1f7a'; g.fillRect(xx - ww - 3, yy - 2, ww * 2 + 6, 3); g.fillStyle = 'rgba(90,240,255,0.95)'; g.fillRect(xx - ww - 3, yy + 1, ww * 2 + 6, 1); }
      g.fillStyle = 'rgba(255,90,200,0.9)'; g.fillRect(xx - 0.5, base - h * 0.95, 1, h * 0.55);
      g.fillStyle = '#ff2a4a'; g.fillRect(xx - 0.5, base - h - 24, 1, 2);
    }, ox, w + 4);
  }
  layer(90, 6, 30, 10, 26, '#1c0a36', 0.12, 0.1, 9);
  // the haze where the city meets the sky
  const hz = g.createLinearGradient(0, PANO_H - 26, 0, PANO_H); hz.addColorStop(0, 'rgba(200,64,126,0)'); hz.addColorStop(1, `rgba(${FLOOR_FOG[0]},${FLOOR_FOG[1]},${FLOOR_FOG[2]},0.92)`);
  g.fillStyle = hz; g.fillRect(0, PANO_H - 26, PANO_W, 26);
  const d = g.getImageData(0, 0, PANO_W, PANO_H).data, P = new Uint32Array(PANO_W * PANO_H);
  for (let i = 0; i < P.length; i++) P[i] = pack([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  PANO = { w: PANO_W, h: PANO_H, d: P, top: pack(hex('#06031a')), sunAz: SUN_AZ };
}

/* =====================================================================================================
   Palette textures for the renderer: the city below, the road, the tube; each index looked up through 16 fog steps
   ===================================================================================================== */
const FOGN = 16;
function ramps(cols, fogCol, far, glowN) {   // → Uint32Array(FOGN * n): [fog step][index]; the first glowN keep their light longer
  const n = cols.length, out = new Uint32Array(FOGN * n);
  for (let f = 0; f < FOGN; f++) for (let i = 0; i < n; i++) {
    const e = glowN && glowN[i] ? 0.55 : 1;
    out[f * n + i] = pack(mix(cols[i], fogCol, ((f / (FOGN - 1)) ** 1.25) * far * e));
  }
  return out;
}
let CITY = null, ROAD = null, TUBE = null, WALL = null;
function buildCity() {
  // the city seen from high above: roofs in blocks, streets that glow (sodium, pink and cyan), lit windows, the white
  // and red streams of a highway every few blocks
  const cols = ['#120a24', '#1a1030', '#22163c', '#2e1e4c', '#0a0616', '#ff9a3a', '#ff4ab4', '#3ae8ff', '#ffd6a0', '#6af2ff', '#ff7ad8', '#2a1a40', '#0e1420', '#fff4e8', '#ff3a4a', '#3a2a5a'].map(hex);
  const W = 256, T = new Uint8Array(W * W), rnd = rndOf(21);
  T.fill(0);
  // blocks of 32 with streets of 4; every fourth street a highway of 6
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const bx = x & 31, by = y & 31, hx = (x >> 5) & 3, hy = (y >> 5) & 3;
    let v = 0;
    const sx = bx < 4, syy = by < 4;
    if (sx || syy) {
      const street = sx ? (x >> 5) : (y >> 5), alongCol = sx ? y : x;
      const kind = street % 3;
      v = 4;
      if ((sx ? bx : by) === 1 || (sx ? bx : by) === 2) v = kind === 0 ? 5 : kind === 1 ? 6 : 7;
      if ((hx === 0 && sx) || (hy === 0 && syy)) { v = (sx ? bx : by) < 2 ? ((alongCol & 7) < 3 ? 13 : 4) : ((alongCol & 7) < 3 ? 14 : 4); }
    }
    T[y * W + x] = v;
  }
  // buildings inside each block: a few roofs of different heights (shades), lit edges and windows
  for (let by = 0; by < W; by += 32) for (let bx = 0; bx < W; bx += 32) {
    const n = 2 + (rnd() * 4 | 0);
    for (let k = 0; k < n; k++) {
      const w = 8 + (rnd() * 18 | 0), h = 8 + (rnd() * 18 | 0), x0 = bx + 5 + (rnd() * (26 - w) | 0), y0 = by + 5 + (rnd() * (26 - h) | 0);
      const shade = 1 + (rnd() * 3 | 0), park = rnd() < 0.08;
      for (let y = y0; y < y0 + h && y < by + 31; y++) for (let x = x0; x < x0 + w && x < bx + 31; x++) {
        let v = park ? 12 : shade;
        if (!park && (y === y0 || x === x0)) v = 15;
        if (!park && ((x * 7 + y * 13) % 17 === 0)) v = rnd() < 0.5 ? 8 : rnd() < 0.5 ? 9 : 10;
        T[y * W + x] = v;
      }
    }
  }
  const glowN = {}; for (const i of [5, 6, 7, 8, 9, 10, 13, 14]) glowN[i] = 1;
  CITY = { W, T, lut: ramps(cols, FLOOR_FOG, 1, glowN), n: cols.length };
}
function buildRoad() {
  // 0-2 the deck (dark gloss), 3 panel seam, 4 lane light, 5 left edge (magenta), 6 left edge hot, 7 right edge (cyan),
  // 8 right edge hot, 9 pit A, 10 pit B, 11 dash chevron, 12 dash dark, 13 jump chevron, 14 jump dark, 15 start white,
  // 16 start black, 17 outer rim, 18 sheen
  const cols = ['#150f2a', '#1a1331', '#1f1738', '#0c0818', '#46c8ff', '#ff2a9e', '#ffc8ec', '#2ae6ff', '#e0ffff',
    '#ff3ac8', '#4a1260', '#ffe03a', '#4a2a10', '#5aff8a', '#0e3a24', '#f4f0ff', '#0a0814', '#07050e', '#2c2050'].map(hex);
  const W = 64, H = 32, T = new Uint8Array(W * H);   // 32 rows = 8 segments
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = ((x >> 4) + (y >> 4)) & 1 ? 1 : 2;
    if (((x * 7 + y * 5) % 29) === 0) v = 18;
    if (y === 0 || x === 16 || x === 47) v = 3;        // long panels
    if ((x === 31 || x === 32) && (y & 15) < 6) v = 4;  // the middle line
    if (x <= 1 || x >= 62) v = 17;
    else if (x <= 4) v = (y & 31) < 3 ? 6 : 5;
    else if (x >= 59) v = (y & 31) < 3 ? 8 : 7;
    T[y * W + x] = v;
  }
  const pit = new Uint8Array(W * H), dash = new Uint8Array(W * H), jump = new Uint8Array(W * H), start = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    pit[y * W + x] = ((y >> 1) & 3) === 0 ? 9 : (x & 15) === 0 ? 9 : 10;
    const cx = Math.abs(x - 32), cy = (y + cx * 0.5) % 8;
    dash[y * W + x] = cy < 3 ? 11 : 12;
    jump[y * W + x] = ((y + cx * 0.7) % 8) < 3 ? 13 : 14;
    start[y * W + x] = ((x >> 2) + (y >> 2)) & 1 ? 15 : 16;
  }
  // the fog of the road is its gloss: near, a dark violet sheen; far, the horizon's pink taken up in the polish
  const n = cols.length, lut = new Uint32Array(FOGN * n), lutD = new Uint32Array(FOGN * n);
  const emit = { 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 11: 1, 13: 1, 15: 1 };
  for (let f = 0; f < FOGN; f++) {
    const q = f / (FOGN - 1), ref = mix(hex('#3a1660'), hex('#ff6a8e'), q ** 1.1), amt = 0.1 + 0.78 * q ** 1.45;
    for (let i = 0; i < n; i++) {
      const c = mix(cols[i], ref, amt * (emit[i] ? 0.45 : 1));
      lut[f * n + i] = pack(c); lutD[f * n + i] = pack(mix(c.map(v => v * 0.4), [4, 0, 12], 0.2));
    }
  }
  ROAD = { W, H, T, pit, dash, jump, start, lut, lutD, n };
  // the rails: a slim barrier with a neon tube along the top and dark glass below (left magenta, right cyan)
  // 0 core, 1 neon, 2 neon dim, 3 glass top, 4 glass, 5 glass low, 6 runner light, 7 base, 8 rib
  const rail = (neon, hot) => ['#ffffff', hot, neon, '#3a1c5a', '#24123e', '#180c2c', '#fff0ff', '#0a0614', '#4a2a6a'].map((h, i) => i === 1 ? hex(hot) : i === 2 ? hex(neon) : hex(h));
  const WT = new Uint8Array(16 * 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
    WT[y * 16 + x] = y === 0 ? 1 : y === 1 ? 0 : y === 2 ? 2 : y === 7 ? 7 : (x === 0 ? 8 : (y === 4 && (x & 7) < 3) ? 6 : y === 3 ? 3 : y < 6 ? 4 : 5);
  }
  // the deck's side under the road: dark, with an underglow line and a row of small lights
  const KT = new Uint8Array(16 * 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) KT[y * 16 + x] = y === 0 ? 2 : y === 1 ? 7 : (y === 3 && (x & 7) < 2) ? 6 : y < 5 ? 5 : 7;
  const gl = { 0: 1, 1: 1, 2: 1, 6: 1 };
  WALL = { WT, KT, lutL: ramps(rail('#ff2a9e', '#ffa0dc'), HAZE, 0.92, gl), lutR: ramps(rail('#2ae6ff', '#b8faff'), HAZE, 0.92, gl), n: 9 };
}
function buildTube() {
  // round the tube: 128 columns (0 = the floor, world down), 64 rows along (16 segments)
  // 0 deep frame, 1 frame, 2 glass dark, 3 glass mid, 4 glass warm, 5 glass hot, 6 lane light, 7 ring core,
  // 8 floor, 9 floor 2, 10 seam, 11 dash chevron, 12 white, 13 ring neon, 14 ring glow
  const cols = ['#06041a', '#241c44', '#160c36', '#261456', '#5a1a78', '#b02a86', '#4af0ff', '#fff0ff', '#150f2a', '#1b1432', '#0a0818', '#ffe03a', '#ffffff', '#ff3ab4', '#8a2a9a'].map(hex);
  const W = 128, H = 64, T = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x / W) * Math.PI * 2, up = (1 - Math.cos(a)) / 2, fl = Math.min(x, W - x);
    let v;
    if (fl < 18) { v = ((x >> 4) + (y >> 4)) & 1 ? 8 : 9; if (fl === 16 || fl === 17) v = 6; else if (fl === 0 && (y & 15) < 6) v = 6; }
    else v = up > 0.82 ? 5 : up > 0.6 ? 4 : up > 0.32 ? 3 : 2;
    if ((x & 15) === 0 && fl >= 18) v = 1;
    if (fl === 18 || fl === 19) v = 1;
    if ((y & 15) === 0) v = fl < 18 ? 10 : 1;
    if (y >= 60) v = y === 61 || y === 62 ? (fl < 18 ? 6 : 7) : (fl < 18 ? 10 : 13);   // a ring of light every 16 segments
    if (y === 58 || y === 59) v = fl < 18 ? v : 14;
    T[y * W + x] = v;
  }
  TUBE = { W, H, T, lut: ramps(cols, hex('#3a1260'), 0.85, { 6: 1, 7: 1, 13: 1, 14: 1, 5: 1 }), n: cols.length };
}

/* =====================================================================================================
   Scenery sprites (8 px a world unit), clean: no outlines, light where light would be
   ===================================================================================================== */
const U = 8, SPR = {};
function mk(w, h, fn, ax, ay) { const c = cv(w, h), g = c.getContext('2d'); fn(g, w, h); harden(c); return grab(c, ax == null ? w / 2 : ax, ay == null ? h : ay, U); }
const grd = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
function buildScenery() {
  // a light pylon: a slim blade on the deck's edge with a bar of light leaning over the road
  for (const side of [1, -1]) SPR['lamp' + side] = mk(40, 104, (g, w, h) => {
    const px = side > 0 ? 30 : 10;
    g.fillStyle = grd(g, px - 3, 0, px + 3, 0, [[0, '#120a26'], [0.5, '#3a2a5a'], [1, '#120a26']]);
    g.beginPath(); g.moveTo(px - 3, h); g.lineTo(px + 3, h); g.lineTo(px + 1.5, 14); g.lineTo(px - 1.5, 14); g.fill();
    g.fillStyle = side > 0 ? '#2ae6ff' : '#ff2a9e'; g.fillRect(px - 0.5, 24, 1, h - 30);
    g.strokeStyle = '#2a1c48'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, 16); g.lineTo(px - side * 22, 6); g.stroke();
    g.strokeStyle = '#fff4ff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px - side * 6, 12.5); g.lineTo(px - side * 24, 5.5); g.stroke();
  }, side > 0 ? 30 : 10, 104);
  SPR.post = mk(8, 26, (g) => { g.fillStyle = '#1a1030'; g.fillRect(2, 4, 4, 22); g.fillStyle = '#ff6ac8'; g.fillRect(3, 0, 2, 16); g.fillStyle = '#fff0fa'; g.fillRect(3, 1, 2, 3); });
  // holo chevrons over the outside of a corner (no board: lit arrows on a slim stand)
  for (const f of [0, 1]) SPR['chev' + f] = mk(32, 36, (g) => {
    g.fillStyle = '#1a1030'; g.fillRect(15, 20, 2, 16);
    g.fillStyle = 'rgba(20,6,40,0.9)'; g.fillRect(2, 2, 28, 18);
    for (const [ox, col] of [[4, '#ffe03a'], [14, '#ffb03a']]) {
      g.fillStyle = col; g.beginPath();
      if (f) { g.moveTo(ox + 1, 3); g.lineTo(ox + 9, 11); g.lineTo(ox + 1, 19); g.lineTo(ox + 5, 19); g.lineTo(ox + 13, 11); g.lineTo(ox + 5, 3); }
      else { g.moveTo(ox + 12, 3); g.lineTo(ox + 4, 11); g.lineTo(ox + 12, 19); g.lineTo(ox + 8, 19); g.lineTo(ox, 11); g.lineTo(ox + 8, 3); }
      g.fill();
    }
    g.fillStyle = '#ff2a9e'; g.fillRect(2, 20, 28, 1);
  });
  // the start gate: two leaning blades and a thin beam with the name, the lights under it
  const GW = (8 * 2 + 6) * U;
  SPR.gate = mk(GW, 124, (g, w, h) => {
    for (const s of [0, 1]) {
      const x = s ? w - 12 : 12, lean = s ? 6 : -6;
      g.fillStyle = grd(g, x - 8, 0, x + 8, 0, [[0, '#10082a'], [0.5, '#3a2468'], [1, '#10082a']]);
      g.beginPath(); g.moveTo(x - 7, h); g.lineTo(x + 7, h); g.lineTo(x + 4 + lean, 8); g.lineTo(x - 4 + lean, 8); g.fill();
      g.fillStyle = s ? '#2ae6ff' : '#ff2a9e'; g.fillRect(x - 1 + lean * 0.5, 30, 2, h - 40);
    }
    g.fillStyle = grd(g, 0, 6, 0, 44, [[0, '#2a1450'], [1, '#0a0618']]); g.fillRect(4, 8, w - 8, 34);
    g.fillStyle = '#ff2a9e'; g.fillRect(4, 8, w - 8, 1.5); g.fillStyle = '#2ae6ff'; g.fillRect(4, 41, w - 8, 1.5);
    ZT.text(g, 'ZENITH GP', w / 2, 15, 16, ['#ffffff', '#ffd0f0', '#ff6ac8'], { a: 'c', wt: 1.3, sh: false });
    for (let k = 0; k < 5; k++) { g.fillStyle = '#12061a'; g.fillRect(w / 2 - 50 + k * 22, 48, 14, 8); }
  }, GW / 2, 124);
  SPR.lights = [0, 1, 2, 3, 4, 5].map(n => { const c = cv(110, 10), g = c.getContext('2d'); for (let k = 0; k < 5; k++) { g.fillStyle = n === 5 ? '#5affa0' : k < n ? '#ff2a4a' : '#2a0a1a'; g.fillRect(k * 22 + 1, 2, 12, 6); g.fillStyle = n === 5 || k < n ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0)'; g.fillRect(k * 22 + 2, 3, 10, 1); } return c; });
  // the dash zone's small arch (straddles one lane)
  SPR.dasharch = mk(60, 54, (g, w, h) => {
    g.fillStyle = '#1a1030'; g.fillRect(0, 10, 4, h - 10); g.fillRect(w - 4, 10, 4, h - 10);
    g.fillStyle = grd(g, 0, 0, 0, 12, [[0, '#fff2a0'], [1, '#ff9a1a']]); g.fillRect(0, 2, w, 9);
    g.fillStyle = '#2a1408'; for (let k = 0; k < 4; k++) { const x = 10 + k * 11; g.beginPath(); g.moveTo(x, 3); g.lineTo(x + 6, 6.5); g.lineTo(x, 10); g.lineTo(x + 3, 6.5); g.fill(); }
  }, 30, 54);
  // a gate of light over the whole road (the long straights pass under a run of them)
  SPR.arch = mk(GW, 96, (g, w, h) => {
    const leg = (x, s) => { g.fillStyle = '#14082a'; g.beginPath(); g.moveTo(x - 3, h); g.lineTo(x + 3, h); g.lineTo(x + 2 + s * 10, 12); g.lineTo(x - 2 + s * 10, 12); g.fill(); g.fillStyle = s < 0 ? '#ff2a9e' : '#2ae6ff'; g.fillRect(x - 0.5 + s * 5, 20, 1, h - 28); };
    leg(10, 1); leg(w - 10, -1);
    g.fillStyle = '#14082a'; g.fillRect(18, 9, w - 36, 6);
    const q = grd(g, 18, 0, w - 18, 0, [[0, '#ff2a9e'], [0.5, '#ffe8ff'], [1, '#2ae6ff']]);
    g.fillStyle = q; g.fillRect(18, 13, w - 36, 2);
    g.fillStyle = '#ffffff'; for (let x = 26; x < w - 26; x += 12) g.fillRect(x, 10, 4, 2);
  }, GW / 2, 96);
  // warning boards: a dark panel on a mast, the word in light
  const SIGNS = { crest: 'CREST', dive: 'DIVE!', tube: 'TUBE', wave: 'WAVES' };
  for (const k in SIGNS) SPR['sign_' + k] = mk(84, 72, (g, w, h) => {
    g.fillStyle = '#14082a'; g.fillRect(w / 2 - 2, 30, 4, h - 30);
    g.fillStyle = grd(g, 0, 0, 0, 30, [[0, '#2a0f50'], [1, '#0e0620']]); g.fillRect(2, 2, w - 4, 28);
    g.fillStyle = '#2ae6ff'; g.fillRect(2, 2, w - 4, 1); g.fillStyle = '#ff2a9e'; g.fillRect(2, 29, w - 4, 1);
    ZT.text(g, SIGNS[k], w / 2, 9, 14, ['#ffffff', '#b8faff', '#2ae6ff'], { a: 'c', wt: 1.2, sh: false });
  }, 42, 72);
  // the big screens by the main straight (a pilot on screen)
  for (const f of [0, 1]) SPR['screen' + f] = mk(76, 66, (g, w, h) => {
    g.fillStyle = '#14082a'; g.fillRect(10, 40, 4, 26); g.fillRect(w - 14, 40, 4, 26);
    g.fillStyle = '#0a0618'; g.fillRect(0, 0, w, 44);
    g.drawImage(port(f ? 'apex' : 'volt'), 3, 2); g.drawImage(port(f ? 'kai' : 'sera'), 34, 2);
    g.fillStyle = f ? '#2ae6ff' : '#ff2a9e'; g.fillRect(0, 42, w, 2); g.fillRect(0, 0, w, 1);
  }, 38, 66);
  // towers rising out of the city past the road: glass, a neon line up each edge, a crown of light
  SPR.tower = [0, 1, 2].map(v => mk(52, 220, (g, w, h) => {
    const body = ['#1c0c3a', '#140c34', '#22103e'][v];
    g.fillStyle = grd(g, 0, 0, w, 0, [[0, '#ff6aa8'], [0.08, '#6a2a7a'], [0.3, body], [0.85, body], [1, '#0a0418']]);
    if (v === 0) g.fillRect(8, 12, w - 16, h - 12);
    else if (v === 1) { g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w - 8, 34); g.lineTo(w - 8, h); g.lineTo(8, h); g.lineTo(8, 34); g.fill(); }
    else { g.fillRect(12, 34, w - 24, h - 34); g.fillRect(6, 90, w - 12, h - 90); }
    const r2 = rndOf(31 + v);
    for (let y = 40; y < h - 6; y += 4) for (let x = 12; x < w - 12; x += 4) if (r2() < 0.28) { g.fillStyle = r2() < 0.2 ? '#5af2ff' : r2() < 0.3 ? '#ff6ad8' : '#ffd6b0'; g.fillRect(x, y, 2, 1); }
    g.fillStyle = v === 1 ? '#2ae6ff' : '#ff2a9e'; g.fillRect(v === 2 ? 6 : 8, v === 1 ? 34 : 12, 1, h); g.fillRect(w - (v === 2 ? 7 : 9), v === 1 ? 34 : 12, 1, h);
    g.fillStyle = '#ffe8ff'; g.fillRect(v === 1 ? w / 2 - 4 : 10, v === 1 ? 30 : v === 2 ? 34 : 12, v === 1 ? 8 : w - 20, 2);
    g.fillStyle = '#ff2a4a'; g.fillRect(w / 2 - 1, v === 1 ? 0 : 6, 2, 2);
  }, 26, 220));
  // a mast on a roof below with a red light
  SPR.buoy = mk(10, 30, (g) => { g.fillStyle = '#1a0c30'; g.fillRect(4, 4, 2, 26); g.fillRect(1, 26, 8, 4); g.fillStyle = '#ff2a4a'; g.fillRect(3, 0, 4, 4); });
}

/* =====================================================================================================
   The title logo: ZENITH in polished chrome over a slash of light, GP in a magenta tab
   ===================================================================================================== */
let LOGO = null;
function buildLogo() {
  const W = 236, H = 58, c = cv(W, H), g = c.getContext('2d');
  // the slash of light behind
  const sl = g.createLinearGradient(0, 0, W, 0); sl.addColorStop(0, 'rgba(255,42,158,0)'); sl.addColorStop(0.35, 'rgba(255,42,158,0.9)'); sl.addColorStop(0.7, 'rgba(42,230,255,0.9)'); sl.addColorStop(1, 'rgba(42,230,255,0)');
  g.fillStyle = sl; g.beginPath(); g.moveTo(8, 40); g.lineTo(W - 4, 33); g.lineTo(W - 10, 37); g.lineTo(2, 44); g.fill();
  const chrome = ['#ffffff', '#ffe8fa', '#ffb8e8', '#7a2aa0', '#ff8ad8', '#ffffff'];
  ZT.text(g, 'ZENITH', 6, 6, 32, chrome, { wt: 1.55, it: 0.24, sp: 1.5, sh: 'rgba(10,2,30,0.95)', out: 2.4 });
  const zw = ZT.width('ZENITH', 32, { sp: 1.5 });
  const gx = 6 + zw + 14;
  g.fillStyle = '#ff2a9e'; g.beginPath(); g.moveTo(gx + 6, 10); g.lineTo(gx + 44, 10); g.lineTo(gx + 38, 32); g.lineTo(gx, 32); g.fill();
  g.fillStyle = '#ffd0f0'; g.fillRect(gx + 5, 10, 39, 1);
  ZT.text(g, 'GP', gx + 21, 14, 14, ['#ffffff', '#fff0fa'], { a: 'c', wt: 1.5, sh: false });
  LOGO = c;
}

/* ---------------- all of it, once ---------------- */
let built = false;
function build() {
  if (built) return; built = true;
  buildPano(); buildCity(); buildRoad(); buildTube(); buildScenery(); buildLogo();
}
window.ZenithArt = { build, car, warm, warmStep, port, PILOTS, SCHEMES, YAWS, LEANS, MASTER, nozOf, pack, unpack, hex, mix, css,
  get PANO() { return PANO; }, get CITY() { return CITY; }, get ROAD() { return ROAD; }, get TUBE() { return TUBE; }, get WALL() { return WALL; },
  get LOGO() { return LOGO; }, SPR, U, FOGN, HAZE, SUN_AZ };
})();
