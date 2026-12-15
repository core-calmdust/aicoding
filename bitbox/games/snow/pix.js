/* SNOWBALL FRONT — the sprite painter (BITBOX, YOKO 640×480). claude/bitbox-snow-spec.md §3.
   A 640×480 board scales its sprites (the actors come from far in the snow right up to the wall), so a sprite is not
   one hand-drawn picture: it is a little model — balls of snow, coal, a carrot, twigs, a bucket — painted into dots at
   the size it is seen, the way a pixel artist would paint it at that size: every ball shaded from the light in its own
   ramp of colours, the steps between shades ordered-dithered, a dark line round each part where it sits over another
   and a 1-dot ink outline round the whole. Painted once per (model, frame, size step) and kept (SnowPix.get).
   Sizes go in steps of ~9% (the scaler's steps): a sprite between two steps is the bigger one drawn smaller, nearest.
   Colours: the game's own palette SnowPix.C (a 640×480 board shows more colours than the 320×240 ones; spec §2). */
(function () {
'use strict';

/* ---------------- palette: ramps light → dark ---------------- */
const RAMPS = {
  snow: ['#ffffff', '#eef4ff', '#d6e2f6', '#b2c3e4', '#8798c8', '#5e6aa4', '#3c4378'],
  coal: ['#6a6c86', '#45475e', '#2c2d40', '#1a1b29'],
  carrot: ['#ffd27a', '#ffa83f', '#f07c1c', '#c2540f', '#7e3209'],
  twig: ['#b98457', '#8b5a36', '#623c22', '#3c2414'],
  bucket: ['#c9e98a', '#97c75a', '#6a9c3c', '#456e28', '#284516'],
  tin: ['#f2f6fb', '#c7d1de', '#97a5b8', '#6a778d', '#444e63'],
  red: ['#ffb0a8', '#ff6a5e', '#e2383f', '#a8203a', '#6a1430'],
  scarf: ['#ffe08a', '#ffc23a', '#f09612', '#b8620c', '#6e3608'],
  blue: ['#bfe6ff', '#78c0ff', '#3f88e8', '#2552ad', '#1a2f6e'],
  navy: ['#6f7fc6', '#4a569c', '#323b72', '#1f2550'],
  skin: ['#fff0e4', '#ffd8c0', '#f4b394', '#d68a6c', '#9c5a48'],
  hair: ['#7a4e3a', '#5a3426', '#3e2218', '#24120c'],
  wood: ['#e7b07a', '#c4874f', '#9a6234', '#6c3f1d', '#41230e'],
  ice: ['#f4feff', '#c4f2ff', '#86d8f2', '#48aad6', '#26709e', '#173f66'],
  gold: ['#fff6c2', '#ffe066', '#f5b82a', '#c27c12', '#7a4608'],
  purple: ['#e6c6ff', '#b88aff', '#8a5ae0', '#5e36a8', '#3a1e6e'],
  green: ['#c6ffd8', '#6ee8a0', '#2fbf6e', '#1d8a4c', '#10502c'],
  pine: ['#5fa06a', '#3f7d52', '#2a5c40', '#1a3e2e', '#0e2420'],
  white: ['#ffffff', '#f4f4f4', '#dadde6', '#b4b9c9', '#80879c'],
  black: ['#5a5c70', '#383a4c', '#23243a', '#14152a'],
  pink: ['#ffe0ee', '#ffb0d0', '#ff7aae', '#e04a88', '#9c2a5e'],
  brick: ['#e49a7a', '#c06a50', '#93483a', '#62302a', '#3a1c1a'],
  shadow: ['#9aa9d4', '#7d8ec4', '#6474b0'],
};
const INK = '#151a3a';
const RK = Object.keys(RAMPS), RIDX = {}; RK.forEach((k, i) => { RIDX[k] = i; });
const RGBS = RK.map(k => RAMPS[k].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]));
const INKC = [0x15, 0x1a, 0x3a];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
// the light comes from the upper left, a little in front
const LX = -0.52, LY = -0.62, LZ = 0.58, LN = Math.hypot(LX, LY, LZ);
const L = [LX / LN, LY / LN, LZ / LN];

/* ---------------- painting one model at one size ---------------- */
// A model is a function (frame, o) → { w, h, parts } in model units: height h (feet at y = h, head toward 0), width w
// (x from 0 to w). Parts, painted in order (later ones in front):
//   ball  { x, y, rx, ry, r: ramp, lift, tone, edge }   shaded ellipsoid (lift: brighter, tone: shift the whole ramp)
//   poly  { pts: [[x,y]…], r, v: 'flat'|'v'|'h'|'ball', tone, edge }   filled polygon (v: shaded top→bottom, h: left→right)
//   line  { x1, y1, x2, y2, w, r, tone }               a thick stroke (twigs, sticks), rounded ends
//   dot   { x, y, r, c (ramp), tone, min }             a small disc that never vanishes below 1 dot (eyes, buttons)
//   shade { x, y, rx, ry, n }                          darkens what is under it by n steps (contact shadows)
//   shine { x, y, rx, ry }                              a highlight: what is under it goes to the ramp's lightest
// edge: a darker line (2 steps) where the part's own rim lies over another part. The whole gets an ink outline (o.ol).
function paint(model, fr, H, o) {
  o = o || {};
  const M = model(fr, o.v || 0), k = H / M.h, W = Math.max(1, Math.ceil(M.w * k)), Hp = Math.max(1, Math.round(H));
  const pad = 1, CW = W + pad * 2, CH = Hp + pad * 2, n = CW * CH;
  const ramp = new Int16Array(n).fill(-1), tone = new Float32Array(n), own = new Int16Array(n).fill(-1);
  const big = H >= 22, tiny = H < 12;
  const sx = x => x * k + pad, sy = y => y * k + pad;
  M.parts.forEach((p, pi) => {
    if (p.minH && H < p.minH) return;
    if (p.maxH && H >= p.maxH) return;
    const r = p.r != null ? RIDX[p.r] : -1, nr = r >= 0 ? RAMPS[p.r].length : 0, tn = p.tone || 0;
    const set = (i, v) => { ramp[i] = r; tone[i] = Math.max(0, Math.min(nr - 1, v + tn)); own[i] = pi; };
    if (p.k === 'ball' || p.k === 'shade' || p.k === 'shine') {
      const cx = sx(p.x), cy = sy(p.y), rx = Math.max(0.5, p.rx * k), ry = Math.max(0.5, p.ry * k);
      const x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(CW - 1, Math.ceil(cx + rx + 1)), y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(CH - 1, Math.ceil(cy + ry + 1));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d2 = dx * dx + dy * dy; if (d2 > 1) continue;
        const i = y * CW + x;
        if (p.k === 'shade') { if (ramp[i] >= 0) { const m = RGBS[ramp[i]].length - 1; tone[i] = Math.min(m, tone[i] + (p.n || 1) * (1 - d2 * 0.5)); } continue; }
        if (p.k === 'shine') { if (ramp[i] >= 0 && d2 < 0.8) tone[i] = 0; continue; }
        const nz = Math.sqrt(1 - d2), dot = dx * L[0] + dy * L[1] + nz * L[2];
        // lambert + a little wrap, and a cool bounce light from the snow under it
        let lit = 0.5 + 0.55 * dot + (p.lift || 0) + (dy > 0.55 ? (dy - 0.55) * 0.35 : 0);
        lit = Math.max(0, Math.min(1, lit));
        set(i, (1 - lit) * (nr - 0.6));
      }
      return;
    }
    if (p.k === 'poly') {
      const pts = p.pts.map(q => [sx(q[0]), sy(q[1])]);
      let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }
      const Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(CH - 1, Math.ceil(y1));
      for (let y = Y0; y <= Y1; y++) {
        const yc = y + 0.5, xs = [];
        for (let j = 0; j < pts.length; j++) { const a = pts[j], b = pts[(j + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b);
        for (let j = 0; j + 1 < xs.length; j += 2) {
          const xa = Math.max(0, Math.round(xs[j])), xb = Math.min(CW - 1, Math.round(xs[j + 1]) - 1);
          for (let x = xa; x <= xb; x++) {
            let v = 0.35;
            if (p.v === 'v') v = (yc - y0) / Math.max(1, y1 - y0);
            else if (p.v === 'h') v = (x + 0.5 - x0) / Math.max(1, x1 - x0);
            else if (p.v === 'd') v = ((x + 0.5 - x0) / Math.max(1, x1 - x0) + (yc - y0) / Math.max(1, y1 - y0)) / 2;
            else if (p.v === 'flat') v = 0.3;
            set(y * CW + x, v * (nr - 1) * (p.span || 1) + (p.base || 0));
          }
        }
      }
      return;
    }
    if (p.k === 'line') {
      const ax = sx(p.x1), ay = sy(p.y1), bx = sx(p.x2), by = sy(p.y2), w = Math.max(0.55, p.w * k / 2), dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy || 1;
      const X0 = Math.max(0, Math.floor(Math.min(ax, bx) - w - 1)), X1 = Math.min(CW - 1, Math.ceil(Math.max(ax, bx) + w + 1)), Y0 = Math.max(0, Math.floor(Math.min(ay, by) - w - 1)), Y1 = Math.min(CH - 1, Math.ceil(Math.max(ay, by) + w + 1));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay; let t = (px * dx + py * dy) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - t * dx, ey = py - t * dy, d = Math.hypot(ex, ey); if (d > w) continue;
        // a round stick: light on its upper-left side
        const side = (ex * -dy + ey * dx) / Math.sqrt(ll) / w;
        set(y * CW + x, (0.45 + side * 0.45) * (nr - 1));
      }
      return;
    }
    if (p.k === 'dot') {
      const rr = RIDX[p.c || 'coal'], m = RAMPS[p.c || 'coal'].length;
      const cx = sx(p.x), cy = sy(p.y), R = Math.max(p.min == null ? 0.5 : p.min, p.r * k);
      if (R < 0.75) { const x = Math.floor(cx), y = Math.floor(cy); if (x >= 0 && y >= 0 && x < CW && y < CH) { const i = y * CW + x; ramp[i] = rr; tone[i] = m - 1; own[i] = pi; } return; }
      for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
        const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / R, d2 = dx * dx + dy * dy; if (d2 > 1) continue;
        const i = y * CW + x; ramp[i] = rr; own[i] = pi;
        // a glint on coal eyes once they are big enough to hold one
        tone[i] = (R >= 2 && dx < -0.15 && dy < -0.15 && d2 < 0.45) ? 0 : (m - 1) * (0.55 + 0.45 * (dx * -L[0] + dy * -L[1] + 0.5));
      }
    }
  });
  // part edges: where a part's rim lies over another part, darken its rim by two steps (big sprites only)
  if (big) {
    const edge = new Uint8Array(n);
    for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) {
      const i = y * CW + x, me = own[i]; if (me < 0) continue;
      const P = M.parts[me]; if (P.edge === false || P.k === 'dot') continue;
      // the neighbour below / right / left belongs to a part painted before this one (behind it): this is a rim over it
      const nb = [i + CW, i - 1, i + 1, i - CW];
      for (const j of nb) { const oj = own[j]; if (oj >= 0 && oj < me && ramp[j] !== ramp[i] || (oj >= 0 && oj < me && P.edge === true)) { edge[i] = 1; break; } }
    }
    for (let i = 0; i < n; i++) if (edge[i]) { const m = RGBS[ramp[i]].length - 1; tone[i] = Math.min(m, tone[i] + 1.6); }
  }
  // colour: ordered dither between the two nearest steps of each pixel's ramp
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d'), im = g.createImageData(CW, CH), d = im.data;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = y * CW + x; if (ramp[i] < 0) continue;
    const R = RGBS[ramp[i]], t = tone[i], lo = Math.floor(t), f = t - lo;
    const step = tiny ? Math.round(t) : (f > BAYER[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo);
    const c = R[Math.max(0, Math.min(R.length - 1, step))], o4 = i * 4;
    d[o4] = c[0]; d[o4 + 1] = c[1]; d[o4 + 2] = c[2]; d[o4 + 3] = 255;
  }
  // ink outline round the whole (outside, 4-neighbours); small sprites take a softer one so they do not turn to ink
  if (o.ol !== false && H >= 7) {
    const solid = i => d[i * 4 + 3] === 255;
    const add = [];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const i = y * CW + x; if (solid(i)) continue;
      if ((x > 0 && solid(i - 1)) || (x < CW - 1 && solid(i + 1)) || (y > 0 && solid(i - CW)) || (y < CH - 1 && solid(i + CW))) add.push(i);
    }
    const oc = o.olc || INKC;
    for (const i of add) { d[i * 4] = oc[0]; d[i * 4 + 1] = oc[1]; d[i * 4 + 2] = oc[2]; d[i * 4 + 3] = H < 16 ? 200 : 255; }
  }
  g.putImageData(im, 0, 0);
  cv.ax = (M.ax != null ? M.ax : M.w / 2) * k + pad; cv.ay = (M.ay != null ? M.ay : M.h) * k + pad;   // the anchor (feet) in the canvas
  return cv;
}

/* ---------------- the cache: size steps ---------------- */
const STEP = 1.09, SIZES = []; for (let s = 6; s < 420; s *= STEP) SIZES.push(Math.round(s));
const MODELS = {}, CACHE = new Map();
function def(name, fn) { MODELS[name] = fn; }
function bucket(h) { let i = 0; while (i < SIZES.length - 1 && SIZES[i] < h) i++; return i; }
// the painted sprite of `name`, frame fr, for a height of h dots (the step at or just above h; draw it scaled to h)
function get(name, fr, h, v, fog) {
  const b = bucket(h), key = name + '|' + fr + '|' + b + '|' + (v || 0) + (fog ? '|' + fog.k : '');
  let c = CACHE.get(key); if (c) return c;
  if (fog) { c = fogged(get(name, fr, h, v), fog); CACHE.set(key, c); return c; }
  c = paint(MODELS[name], fr, SIZES[b], { v }); CACHE.set(key, c);
  return c;
}
// a sprite washed toward the haze (far away): fog = { k: key, c: [r,g,b], f: 0..1 }
function fogged(src, fog) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.ax = src.ax; c.ay = src.ay;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, f = fog.f, [r, gg, b] = fog.c;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] += (r - d[i]) * f; d[i + 1] += (gg - d[i + 1]) * f; d[i + 2] += (b - d[i + 2]) * f; }
  g.putImageData(im, 0, 0); return c;
}
// draw `name` with its anchor (feet, centre) at x, y and h dots tall (alpha a, flip)
function draw(g, name, fr, x, y, h, o) {
  if (h < 2) return;
  const c = get(name, fr, h, o && o.v, o && o.fog), s = h / (c.height - 2);
  const w = c.width * s, hh = c.height * s;
  const ax = c.ax * s, ay = c.ay * s;
  if (o && o.a != null && o.a < 1) g.globalAlpha = o.a;
  if (o && o.flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(c, Math.round(-ax), Math.round(y - ay), Math.round(w), Math.round(hh)); g.restore(); }
  else g.drawImage(c, Math.round(x - ax), Math.round(y - ay), Math.round(w), Math.round(hh));
  if (o && o.a != null && o.a < 1) g.globalAlpha = 1;
}
// warm the cache for a model's frames over a range of heights (at a stage's start, so nothing is painted mid-fight)
function warm(name, frames, h0, h1, v) { for (let b = bucket(h0); b <= bucket(h1); b++) for (const f of frames) get(name, f, SIZES[b], v); }

window.SnowPix = { RAMPS, INK, def, get, draw, warm, paint, SIZES, MODELS, C: (r, i) => RAMPS[r][i] };
})();
