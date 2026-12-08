/* ブラックホールさがし — the pictures of its skins, painted on a canvas (2026-12-09 ユーザー「ベクター感、線丸出しでレベルが低いスキンが
   あるので、一定以上の品質を担保してください」). No outlines and no flat shapes: skies are smooth gradients with a dithered grain, the
   Milky Way, nebulae, clouds, water and rock are noise fields (fbm, ridged, warped), lights bloom (blurred copies added on top), far
   layers sink into the haze, planets are lit spheres with textures, the black hole's disk is a per-pixel field.
   Everything is drawn in the picture's own units (1600×1000 sideways, 900×1600 upright) on a canvas k times that size.
   API: BHArt.paint(spec, o, k) → canvas; BHArt.paintAsync(spec, o, k, 'blob' | 'bitmap') → Promise (in a worker when it can); spec = { id, p (place), hue, grey, fx }; BHArt.bhAt(W, H, o) → [x, y, r]. */
(function () {
'use strict';
const DIM = { l: [1600, 1000], p: [900, 1600] };
// ---------------------------------------------------------------- colours
function okRgb(L, C, h) {
  h = ((h % 360) + 360) % 360; const hr = h * Math.PI / 180;
  for (let c = C; ; c -= .004) {
    if (c < 0) c = 0;
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (c === 0 || lin.every(v => v >= -.0005 && v <= 1.0005)) return lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255); });
  }
}
const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const rgba = (a, al) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const F = col => Array.isArray(col) ? rgba(col, 1) : col;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- random, noise
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const gauss = r => (r() + r() + r() + r() - 2) * .87;
// 2D gradient noise (−1…1) from a seeded permutation
function Noise(seed) {
  const r = rng('n' + seed), p = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256), q = [];
  for (let i = 0; i < 256; i++) q.push(i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = p[X + p[Y]], b = p[X + 1 + p[Y]], c = p[X + p[Y + 1]], d = p[X + 1 + p[Y + 1]];
    const da = gx[a] * xf + gy[a] * yf, db = gx[b] * (xf - 1) + gy[b] * yf, dc = gx[c] * xf + gy[c] * (yf - 1), dd = gx[d] * (xf - 1) + gy[d] * (yf - 1);
    const x1 = da + (db - da) * u, x2 = dc + (dd - dc) * u; return (x1 + (x2 - x1) * v) * 1.41;
  };
  const fbm = (x, y, o = 5, g = .5) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; a *= g; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; };
  const ridged = (x, y, o = 5) => { let s = 0, a = 1, n = 0, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(n2(x, y)); v *= v * w; w = clamp(v * 1.6, 0, 1); s += a * v; n += a; a *= .5; x = x * 2.05 + 31.3; y = y * 2.05 + 7.9; } return s / n; };
  const warp = (x, y, o = 5, k = 1.2) => fbm(x + k * fbm(x + 3.1, y + 7.4, 3), y + k * fbm(x - 5.2, y + 1.3, 3), o);
  return { n2, fbm, ridged, warp };
}

// ---------------------------------------------------------------- canvas helpers
const DOC = typeof document !== 'undefined';
const mk = (w, h) => { if (!DOC) return new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// a field painted pixel by pixel over the rect (x, y, w, h) of the picture, at `res` of the canvas's pixels; fn(u, v, out) with u, v in
// picture units writes r, g, b (0…255) and a (0…1) into out; drawn with the blend `op`
function field(A, x, y, w, h, res, fn, op, alpha) {
  const pw = Math.max(1, Math.ceil(w * A.k * res)), ph = Math.max(1, Math.ceil(h * A.k * res)), cv = mk(pw, ph), g = cv.getContext('2d'), im = g.createImageData(pw, ph), d = im.data, out = [0, 0, 0, 0];
  for (let j = 0; j < ph; j++) { const v = y + (j + .5) / ph * h; for (let i = 0; i < pw; i++) { const u = x + (i + .5) / pw * w; out[3] = 0; fn(u, v, out); const o = (j * pw + i) * 4; d[o] = out[0]; d[o + 1] = out[1]; d[o + 2] = out[2]; d[o + 3] = out[3] * 255; } }
  g.putImageData(im, 0, 0);
  const c = A.c; c.save(); if (op) c.globalCompositeOperation = op; if (alpha != null) c.globalAlpha = alpha; c.imageSmoothingQuality = 'high'; c.drawImage(cv, x, y, w, h); c.restore();
  return cv;
}
// a soft round light
function glow(c, x, y, r, col, a, op) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(.18, rgba(col, a * .5)); g.addColorStop(.45, rgba(col, a * .16)); g.addColorStop(1, rgba(col, 0));
  c.save(); c.globalCompositeOperation = op || 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
// a blurred copy (scaled down and up in two steps: works where canvas filters do not, e.g. Safari)
function blurred(src, r) {
  if (r < .7) return src;
  const f = Math.sqrt(Math.min(40, r / 1.1)), sm = g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return g; };
  const w1 = Math.max(1, Math.round(src.width / f)), h1 = Math.max(1, Math.round(src.height / f)), w2 = Math.max(1, Math.round(w1 / f)), h2 = Math.max(1, Math.round(h1 / f));
  const a = mk(w1, h1); sm(a.getContext('2d')).drawImage(src, 0, 0, w1, h1);
  const b = mk(w2, h2); sm(b.getContext('2d')).drawImage(a, 0, 0, w2, h2);
  const c2 = mk(w1, h1), g2 = sm(c2.getContext('2d')); g2.drawImage(b, 0, 0, w1, h1);
  const d = mk(src.width, src.height); sm(d.getContext('2d')).drawImage(c2, 0, 0, src.width, src.height); return d;
}
// draw with a function on a separate layer, then add it back blurred (bloom) and sharp
function bloom(A, draw, blur, k2, soft) {
  const L = mk(A.cv.width, A.cv.height), g = L.getContext('2d'); g.setTransform(A.k, 0, 0, A.k, 0, 0); draw(g);
  const c = A.c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter';
  c.globalAlpha = k2 == null ? .9 : k2; c.drawImage(blurred(L, blur * A.k), 0, 0);
  c.globalAlpha = .7; c.drawImage(blurred(L, blur * A.k * .25), 0, 0);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (!soft) c.drawImage(L, 0, 0); c.restore();
}
// a tileable grain to give flat silhouettes a surface (drawn clipped, 'soft-light')
let GRAIN = null;
function grainTile() {
  if (GRAIN) return GRAIN; const n = Noise('grain'), S = 256; GRAIN = mk(S, S); const g = GRAIN.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    // periodic: blend the four wrapped copies
    const u = i / S, v = j / S, f = (x, y) => n.fbm(x * 6, y * 6, 4);
    const a = f(u, v) * (1 - u) * (1 - v) + f(u - 1, v) * u * (1 - v) + f(u, v - 1) * (1 - u) * v + f(u - 1, v - 1) * u * v;
    const o = (j * S + i) * 4, val = 128 + a * 150 + (Math.random() - .5) * 26; d[o] = d[o + 1] = d[o + 2] = clamp(val, 0, 255); d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return GRAIN;
}
function texture(A, path, a, scale) {
  const c = A.c; c.save(); c.clip(path); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = a;
  const p = c.createPattern(grainTile(), 'repeat'); const s = scale || 1.4; p.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
  c.fillStyle = p; c.fillRect(0, 0, A.W, A.H); c.restore();
}
// fine dither over the whole picture: no banding in the dark gradients
function dither(A) {
  const c = A.c, w = A.cv.width, h = A.cv.height, im = c.getImageData(0, 0, w, h), d = im.data, r = rng(A.id + 'dz');
  for (let i = 0; i < d.length; i += 4) { const e = (r() + r() - 1) * 3.2; d[i] += e; d[i + 1] += e; d[i + 2] += e; }
  c.putImageData(im, 0, 0);
}
function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, col, a]) => g.addColorStop(t, rgba(col, a == null ? 1 : a))); return g; }

// ---------------------------------------------------------------- the palette of a skin
function pal(spec) {
  const h0 = spec.hue, yel = h0 >= 50 && h0 <= 115, h = yel ? 42 + (h0 - 50) * .25 : h0, k = (spec.grey ? .35 : 1) * (yel ? .8 : 1);
  const C = (L, c, dh) => okRgb(L, c * k, h + (dh || 0));
  const dh = ((h - 215 + 540) % 360) - 180, iceH = 215 + dh * .35;
  return { h, k, C, I: (L, c) => okRgb(L, c, iceH),
    zen: C(.1, .035), mid: C(.17, .055, 8), low: C(.25, .07, 18), hz: C(.34, .075, 30), air: C(.5, .08, 45),
    land: C(.09, .025, -6), land2: C(.13, .035), land3: C(.19, .045, 10), haze: C(.3, .06, 25),
    glow: C(.75, .1, 30), lite: C(.9, .05, 40), dark: C(.06, .02),
    warm: okRgb(.84, .12, 72), warm2: okRgb(.7, .14, 55), red: okRgb(.6, .2, 25), white: [255, 255, 255] };
}
// star colours: blue-white to orange, mostly white
const STARC = [[170, 191, 255], [202, 216, 255], [248, 247, 255], [255, 244, 234], [255, 229, 196], [255, 210, 161]];
function starCol(r) { const z = r(); return STARC[z < .12 ? 0 : z < .3 ? 1 : z < .7 ? 2 : z < .86 ? 3 : z < .95 ? 4 : 5]; }

// ---------------------------------------------------------------- the sky
// gradient from the zenith to the horizon line y (land places) or over the whole picture (space)
function skyGrad(A, hy, warmth) {
  const { c, W, H, P } = A;
  c.fillStyle = vgrad(c, 0, hy, [[0, P.zen], [.45, P.mid], [.8, P.low], [1, P.hz]]); c.fillRect(0, 0, W, hy + 2);
  c.fillStyle = P.hz ? rgba(P.hz, 1) : '#000'; c.fillRect(0, hy, W, H - hy);
  // the airglow and the light of far towns over the horizon
  const g = c.createLinearGradient(0, hy - A.H * .28, 0, hy); g.addColorStop(0, rgba(P.air, 0)); g.addColorStop(.7, rgba(P.air, .1 * (warmth || 1))); g.addColorStop(1, rgba(P.air, .26 * (warmth || 1)));
  c.fillStyle = g; c.fillRect(0, hy - A.H * .28, W, A.H * .28 + 1);
}
function spaceGrad(A) {
  const { c, W, H, P, r } = A;
  c.fillStyle = vgrad(c, 0, H, [[0, P.zen], [.6, P.C(.13, .045, 10)], [1, P.C(.16, .05, 20)]]); c.fillRect(0, 0, W, H);
  // faint large-scale glow so space is not one flat colour
  field(A, 0, 0, W, H, .12, (u, v, o) => { const n = A.N.fbm(u / 700, v / 700, 4); const t = clamp(n * .9 + .2, 0, 1); const col = mix(P.C(.22, .07, 30), P.C(.3, .08, -30), sstep(-.3, .5, A.N.fbm(u / 900 + 9, v / 900, 3)));
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = t * .35; }, 'lighter');
}
// the Milky Way: a band of starlight across the sky; bright clouds (fbm), dark dust lanes down the middle, a brighter heart
function milkyWay(A, o) {
  const { c, W, H, P, N } = A, ang = o.ang * Math.PI / 180, ca = Math.cos(ang), sa = Math.sin(ang), cx = o.x, cy = o.y, w = o.w, top = o.top == null ? H : o.top;
  const core = o.core == null ? .3 : o.core, tint = mix(P.C(.8, .06, 30), [255, 236, 210], .35), deep = P.C(.6, .09, -20), str = o.a || 1;
  field(A, 0, 0, W, top, .3, (u, v, out) => {
    const dx = u - cx, dy = v - cy, al = dx * ca + dy * sa, d = -dx * sa + dy * ca;
    const band = Math.exp(-(d * d) / (w * w) * 1.6); if (band < .01) return;
    const heart = Math.exp(-((al - core * W) ** 2) / (W * W * .09));
    const n = N.fbm(al / 260, d / 110, 6), m = N.fbm(al / 90 + 40, d / 50, 5);
    let b = band * (.45 + .55 * sstep(-.5, .7, n)) * (.55 + .7 * heart) + Math.exp(-(d * d) / (w * w * .12)) * heart * .5;
    const lane = sstep(-.15, .45, N.fbm(al / 150 + 11, d / 36 + 3, 5)) * Math.exp(-((d + w * .06) ** 2) / (w * w * .1));
    b *= 1 - .82 * lane; b *= .78 + .35 * m;
    const col = mix(deep, tint, clamp(.3 + heart * .6 + m * .3, 0, 1));
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp(b * .55 * str, 0, 1);
  }, 'lighter');
  // the dust of faint stars along it
  const r = rng(A.id + 'mw'), n = Math.round(W * H / 260 * (o.dense || 1));
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const al = (r() - .5) * Math.hypot(W, H) * 1.1, d = gauss(r) * w * .55, x = cx + al * ca - d * sa, y = cy + al * sa + d * ca;
    if (x < 0 || x > W || y < 0 || y > top) continue;
    const z = r(), s = (.35 + z * z * .9) / Math.min(1, A.k * 1.4);
    c.fillStyle = rgba(starCol(r), .25 + z * .55); c.fillRect(x, y, s, s);
  }
  c.restore();
}
// the stars: many faint, a few bright with a soft halo; `top` = where the land begins
function stars(A, o) {
  const { c, W, H } = A, r = rng(A.id + 'st' + (o.seed || '')), top = o.top == null ? H : o.top, n = Math.round(W * top / 520 * (o.dense || 1)), px = 1 / A.k;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * top, z = Math.pow(r(), 2.6), col = starCol(r);
    if (o.avoid && o.avoid(x, y)) continue;
    const fade = o.fade ? clamp((top - y) / (H * .12), .25, 1) : 1;
    const s = Math.max(px * .9, .45 + z * 1.7);
    c.fillStyle = rgba(col, (.22 + z * .78) * fade);
    if (s < 1.3) c.fillRect(x - s / 2, y - s / 2, s, s); else { c.beginPath(); c.arc(x, y, s * .55, 0, 6.283); c.fill(); }
    if (z > .78) glow(c, x, y, 3 + z * 10, col, .2 * z * fade);
  }
  c.restore();
}
// a moon: a lit sphere with maria, a soft terminator for a phase, a halo
function moon(A, x, y, R, phase, o) {
  const { c, N, P } = A, base = (o && o.col) || [238, 232, 214], tint = P.C(.9, .03, 40);
  glow(c, x, y, R * 9, mix(P.glow, base, .5), .22); glow(c, x, y, R * 3, base, .3);
  // the disk, pixel by pixel: maria from noise, limb darkening; the dark side faintly lit by earthshine
  const lx = -Math.sin(phase), lz = Math.cos(phase);
  field(A, x - R, y - R, R * 2, R * 2, 1.6, (u, v, out) => {
    const dx = (u - x) / R, dy = (v - y) / R, rr = dx * dx + dy * dy; if (rr > 1) return;
    const nz = Math.sqrt(1 - rr), lit = dx * lx + nz * lz, day = sstep(-.06, .1, lit);
    const mare = sstep(-.05, .35, N.fbm(dx * 1.6 + 7, dy * 1.6 + 2, 5)), crat = N.ridged(dx * 5, dy * 5, 4);
    let b = (.78 - mare * .28 + crat * .1) * (.55 + .45 * Math.pow(nz, .5));
    const col = mix(base, tint, .25);
    const k = day * b, es = P.C(.16, .04, 10), al = clamp((1 - rr) * 40, 0, 1);
    out[0] = col[0] * k + es[0] * (1 - day); out[1] = col[1] * k + es[1] * (1 - day); out[2] = col[2] * k + es[2] * (1 - day); out[3] = al * (day + (1 - day) * .75);
  });
}
// a ridge profile (1D) over the width, step px: y0 + amp * shape
function profile(A, seed, y0, amp, scale, step, kind) {
  const N = Noise(A.id + seed), pts = [];
  for (let x = -step; x <= A.W + step; x += step) {
    const u = x / scale; let v;
    if (kind === 'ridged') v = 1 - N.ridged(u, 3.3, 6) * 1.25;
    else if (kind === 'dune') { const s = N.fbm(u * .6, 1.7, 3); v = -Math.abs(Math.sin(u * 1.4 + s * 2.5)) * .9 + N.fbm(u * 3, 5, 3) * .08; }
    else v = N.fbm(u, 1.3, 5);
    pts.push([x, y0 + v * amp]);
  }
  return pts;
}
function areaPath(pts, H) { const p = new Path2D(); p.moveTo(pts[0][0], H + 5); pts.forEach(([x, y]) => p.lineTo(x, y)); p.lineTo(pts[pts.length - 1][0], H + 5); p.closePath(); return p; }
// a silhouette layer: filled with a gradient that fades up into the haze, with a surface grain
function hill(A, pts, top, colTop, colBot, haze, grain) {
  const { c, H } = A, path = areaPath(pts, H), y0 = Math.min(...pts.map(p => p[1]));
  c.fillStyle = vgrad(c, y0, H, [[0, colTop], [.25, colBot], [1, colBot]]); c.fill(path);
  if (haze) { c.save(); c.clip(path); c.fillStyle = vgrad(c, y0, y0 + (H - y0) * .35, [[0, A.P.haze, haze], [1, A.P.haze, 0]]); c.fillRect(0, y0, A.W, H - y0); c.restore(); }
  if (grain !== 0) texture(A, path, grain || .35);
  return path;
}
// mountains, pixel by pixel: the ridge, rock faces lit from the side (the ridge's slope carried down and spread), fine detail
// from ridged noise, snow above a ragged line; `fog` mixes the layer into the haze
function mountains(A, o) {
  const { W, H, P } = A, N = Noise(A.id + o.seed), step = 2, cols = [];
  const ridgeAt = x => { const u = x / o.scale; return o.y - (Math.pow(N.ridged(u, 2.2, 7), 1.35) * 1.3 + N.fbm(u * .35, 8, 3) * .55 + N.fbm(u * 5, 9, 4) * .09) * o.amp; };
  for (let x = -60; x <= W + 60; x += step) cols.push(ridgeAt(x));
  const R = x => { const i = clamp((x + 60) / step, 0, cols.length - 1), a = Math.floor(i), b = Math.min(cols.length - 1, a + 1), t = i - a; return cols[a] * (1 - t) + cols[b] * t; };
  const top = Math.min(...cols) - 4, bot = o.bot || H;
  const rock = o.rock || P.C(.17, .025, -10), rockLit = o.rockLit || P.C(.38, .035, 15), snowSh = o.snowSh || P.C(.42, .05, -15), snowLit = o.snowLit || mix(P.C(.92, .03, 30), [255, 255, 255], .35), fogc = o.fogc || P.haze;
  const gx = o.scale * .022, gy = o.scale * .1, L = o.light == null ? 1 : o.light, gw = clamp(o.amp / (H * .16), .25, 1);
  // the gullies: streaks that run down the slope, their sides lit or in shade
  const gul = (u, v) => N.ridged(u / gx + N.fbm(u / (gx * 4), v / (gy * 2), 2) * 1.2, v / gy, 4);
  field(A, 0, top, W, bot - top, o.res || .6, (u, v, out) => {
    const ry = R(u); if (v < ry) return;
    const t = (v - ry) / o.amp, sp = 5 + t * o.amp * .7;
    const slope = (R(u + sp) - R(u - sp)) / (2 * sp);
    const g0 = gul(u, v), gd = (gul(u + gx * .15, v) - gul(u - gx * .15, v));
    const fine = N.fbm(u / (o.scale * .012), v / (o.scale * .012), 3);
    let lit = clamp(.42 - slope * 1.6 * L + gd * 1.1 * L * gw + fine * .12, 0, 1);
    lit = sstep(.15, .85, lit);
    const depth = (o.snow || 0) * (.6 + .6 * N.fbm(u / (o.scale * .15), 3.3, 3));
    const sn = o.snow ? sstep(.42, .6, g0 + (depth - t) * 1.6 - Math.abs(slope) * .6) : 0;
    let col = mix(mix(rock, rockLit, lit), mix(snowSh, snowLit, Math.pow(lit, .8)), sn);
    col = mix(col, fogc, clamp((o.fog || 0) * (1 - t * .5), 0, .95));
    const dark = sstep(.1, 1.3, t) * (o.footDark == null ? .5 : o.footDark);
    out[0] = col[0] * (1 - dark); out[1] = col[1] * (1 - dark); out[2] = col[2] * (1 - dark);
    out[3] = clamp((v - ry) * A.k * 1.2 + .15, 0, 1);
  });
  return { R, top };
}
// a height field seen from just above it (column by column, near to far, each column filled upwards: hidden parts never drawn).
// o = { hy: the horizon's y in the picture, eye: the eye's height, f: focal (picture units), z0, z1: near / far, h(x, z) → height,
//       col(x, z, nx, nz, hgt, dist) → [r, g, b] (nx / nz: the slope along x and z), fog: [r, g, b], fogK, top: highest y to draw }
function terrain(A, o) {
  const { W, H } = A, res = o.res || .5, pw = Math.ceil(W * A.k * res), top = o.top == null ? o.hy - H * .25 : o.top, ph = Math.ceil((H - top) * A.k * res);
  const cv = mk(pw, ph), g = cv.getContext('2d'), im = g.createImageData(pw, ph), d = im.data, sy = ph / (H - top);
  for (let i = 0; i < pw; i++) {
    const sx = (i + .5) / pw * W - W / 2; let yb = ph;
    for (let z = o.z0 || 1; z < (o.z1 || 400) && yb > 0; z += Math.max(.04, z * (o.dz || .006))) {
      const x = sx / o.f * z, hgt = o.h(x, z), yScr = o.hy + (o.eye - hgt) / z * o.f, y = Math.floor((yScr - top) * sy);
      if (y >= yb) continue;
      const e = Math.max(o.e || .02, z * (o.ez || .004)), nx = (o.h(x + e, z) - o.h(x - e, z)) / (2 * e), nz = (o.h(x, z + e) - o.h(x, z - e)) / (2 * e);
      let col = o.col(x, z, nx, nz, hgt, z);
      if (o.fog) col = mix(col, o.fog, 1 - Math.exp(-z * o.fogK));
      for (let j = Math.max(0, y); j < yb; j++) { const q = (j * pw + i) * 4; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = 255; }
      yb = Math.max(0, y);
    }
  }
  g.putImageData(im, 0, 0);
  A.c.save(); A.c.imageSmoothingQuality = 'high'; A.c.drawImage(cv, 0, top, W, H - top); A.c.restore();
}
// a pine: a trunk and tiers of ragged branches (filled polygons, never outlines)
function pine(c, r, x, y, h, col, snow) {
  const w = h * (.22 + r() * .08), tiers = 7 + Math.floor(r() * 4), T = [];
  c.fillStyle = F(col); c.fillRect(x - h * .012, y - h * .2, h * .024, h * .22);
  const p = new Path2D(); p.moveTo(x, y - h);
  for (let i = 0; i <= tiers; i++) { const t = i / tiers, yy = y - h + t * h * .86, ww = w * (.08 + t * .92) * (.8 + r() * .35); T.push([yy, ww]); p.lineTo(x + ww, yy + h * .03); p.lineTo(x + ww * .45, yy + h * .02); }
  for (let i = tiers; i >= 0; i--) { const [yy, ww] = T[i]; p.lineTo(x - ww * .45, yy + h * .02); p.lineTo(x - ww, yy + h * .03); }
  p.closePath(); c.fill(p);
  if (snow && h > 20) {
    c.save(); c.clip(p); c.strokeStyle = snow; c.lineCap = 'round'; c.lineWidth = Math.max(1, h * .014);
    let py = y - h; T.forEach(([yy, ww], i) => { if (!i) return; c.globalAlpha = .3 + r() * .35; c.beginPath(); c.moveTo(x, py + h * .015); c.lineTo(x - ww * 1.05, yy + h * .03); c.moveTo(x, py + h * .015); c.lineTo(x + ww * .9, yy + h * .03); c.stroke(); py = yy; });
    c.globalAlpha = 1; c.restore();
  }
}
function pines(A, n, yAt, hMin, hMax, col, xs, snow) {
  const r = rng(A.id + 'pn' + hMin); const L = [];
  for (let i = 0; i < n; i++) { const x = xs ? xs[0] + r() * (xs[1] - xs[0]) : r() * A.W; L.push([x, r()]); }
  L.sort((a, b) => a[1] - b[1]).forEach(([x, z]) => pine(A.c, r, x, yAt(x) + 2 + z * 6, hMin + (hMax - hMin) * z, col, snow));
}
// a broad-leaved tree: a trunk and a crown of many overlapping blobs
function tree(c, r, x, y, h, col) {
  c.fillStyle = F(col); const tw = h * .05;
  c.beginPath(); c.moveTo(x - tw, y); c.quadraticCurveTo(x - tw * .4, y - h * .3, x - tw * .3, y - h * .55); c.lineTo(x + tw * .3, y - h * .55); c.quadraticCurveTo(x + tw * .4, y - h * .3, x + tw, y); c.fill();
  for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()), bx = x + Math.cos(a) * d * h * .34, by = y - h * .66 + Math.sin(a) * d * h * .26, br = h * (.05 + r() * .08); c.beginPath(); c.arc(bx, by, br, 0, 6.283); c.fill(); }
}
// water: the picture above mirrored into it, rippled; darker and less mirror-like towards the viewer; then fine wave texture
function reflect(A, yW, o) {
  o = o || {};
  const { c, cv, k, H, W, P } = A, py = Math.round(yW * k), ph = cv.height - py, src = mk(cv.width, py); src.getContext('2d').drawImage(cv, 0, 0);
  const N = A.N, step = Math.max(1, Math.round(k));
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < ph; j += step) {
    const z = j / ph, sy = py - 1 - j * (o.stretch || 1) - N.fbm(j / 30, 3, 2) * 6 * k * z; if (sy < 0) break;
    const off = (N.fbm(j / (6 + 50 * z), 1.5, 3) * (2 + 26 * z) + Math.sin(j * .9) * z * 2) * k * (o.rip || 1);
    c.globalAlpha = .85 - z * .25;
    c.drawImage(src, 0, sy, cv.width, step, off, py + j, cv.width, step);
  }
  c.restore();
  // the water itself over the reflection: darker towards the viewer (less mirror), a band of light at the far shore
  c.fillStyle = vgrad(c, yW, H, [[0, P.C(.12, .04, 0), .2], [.4, P.C(.08, .035, -5), .55], [1, P.C(.05, .025, -10), .82]]); c.fillRect(0, yW, W, H - yW);
  // small waves: horizontal noise, finer far away
  field(A, 0, yW, W, H - yW, .5, (u, v, out) => {
    const z = (v - yW) / (H - yW), sc = .02 + z * .9;
    const n = N.fbm(u / (30 + 260 * sc), (v - yW) / (2 + 26 * sc) + 50, 4);
    const crest = sstep(.15, .6, n), trough = sstep(.1, .6, -n);
    const col = P.C(.55, .06, 30);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = crest * (.1 + .06 * (1 - z)) * (o.wave == null ? 1 : o.wave);
    if (trough > crest) { out[0] = 0; out[1] = 0; out[2] = 0; out[3] = trough * .18 * (o.wave == null ? 1 : o.wave); }
  });
  c.fillStyle = rgba(P.C(.6, .06, 30), .25); c.fillRect(0, yW, W, 1.2);
}
// a path of glints on the water under a light at x (soft little ellipses, more and wider near the viewer, bloomed)
function glints(A, yW, x, col, o) {
  o = o || {}; const r = rng(A.id + 'gl'), { H } = A, n = o.n || 900;
  bloom(A, g => {
    for (let i = 0; i < n; i++) {
      const z = Math.pow(r(), 1.5), y = yW + 2 + z * (H - yW), spread = (o.w || 50) + z * (o.wz || 260), gx = x + gauss(r) * spread * .55;
      const w = (2 + z * 22) * (.4 + r()), h = (.5 + z * 2) * (.6 + r() * .6), wob = .35 + .65 * sstep(-.2, .5, A.N.n2(gx / (8 + z * 40), y / (1.5 + z * 6)));
      const a = (.2 + r() * .6) * (1 - z * .55) * wob * Math.exp(-((gx - x) ** 2) / (spread * spread * .35));
      g.fillStyle = rgba(col, a); g.beginPath(); g.ellipse(gx, y, w, h, 0, 0, 6.283); g.fill();
    }
  }, 4, .7);
}
// a light cone (a lighthouse's beam): a soft triangle with a gradient, blurred
function beam(A, x, y, ang, len, spread, col, a) {
  bloom(A, g => {
    g.save(); g.translate(x, y); g.rotate(ang);
    [[1, .5], [.6, .6], [.3, .8]].forEach(([k, b]) => {
      const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, rgba(col, a * b)); gr.addColorStop(.25, rgba(col, a * b * .4)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -1); g.lineTo(len, -len * spread * k); g.lineTo(len, len * spread * k); g.lineTo(0, 1); g.fill(); });
    g.restore();
  }, 26, .5, true);
}
// lit windows (bloomed)
function windows(A, rects) { bloom(A, g => rects.forEach(([x, y, w, h, col, a]) => { g.fillStyle = rgba(col, a); g.fillRect(x, y, w, h); }), 5, .8); }

// ---------------------------------------------------------------- spheres (planets, Earth, moons)
// a lit sphere at (x, y) radius R; tex(lat, lon, nx, ny, nz) → [r, g, b] surface colour; light dir L (normalised);
// atmosphere colour `atm` (rim glow) or none; night(lat, lon) → light at night (city lights) or null
function sphere(A, x, y, R, tex, Ld, atm, o) {
  o = o || {}; const { c } = A, [lx, ly, lz] = Ld, rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), tilt = o.tilt || 0, ct = Math.cos(tilt), st = Math.sin(tilt);
  if (atm) { glow(c, x, y, R * 1.6, atm, .35); }
  const pad = atm ? R * .08 : 0, x0 = Math.max(0, x - R - pad), y0 = Math.max(0, y - R - pad), x1 = Math.min(A.W, x + R + pad), y1 = Math.min(A.H, y + R + pad);
  if (x1 <= x0 || y1 <= y0) return;
  field(A, x0, y0, x1 - x0, y1 - y0, o.res || 1, (u, v, out) => {
    const dx = (u - x) / R, dy = (v - y) / R, rr = dx * dx + dy * dy;
    if (rr > 1) { if (atm) { const d = Math.sqrt(rr) - 1, sun = clamp((dx * lx + dy * ly) / Math.sqrt(rr) * .8 + .45, 0, 1), a = Math.exp(-d * 34) * .8 * sun; out[0] = atm[0]; out[1] = atm[1]; out[2] = atm[2]; out[3] = a; } return; }
    const nz = Math.sqrt(1 - rr);
    // the normal turned by the tilt, then the spin: latitude / longitude
    let X = dx * cr - dy * sr, Y = dx * sr + dy * cr, Z = nz;
    const Y2 = Y * ct - Z * st, Z2 = Y * st + Z * ct;
    const lat = Math.asin(clamp(-Y2, -1, 1)), lon = Math.atan2(X, Z2);
    const base = tex(lat, lon, X, -Y2, Z2);
    const d = dx * lx + dy * ly + nz * lz, day = sstep(-.12, .25, d), shade = clamp(d, 0, 1) * .85 + .15 * day;
    let col = [base[0] * shade, base[1] * shade, base[2] * shade];
    if (o.night && day < 1) { const nl = o.night(lat, lon); if (nl) col = mix(col, [col[0] + nl[0], col[1] + nl[1], col[2] + nl[2]], 1 - day); }
    if (atm) { const rim = Math.pow(1 - nz, 3) * clamp(d + .3, 0, 1); col = mix(col, atm, clamp(rim * 1.3, 0, .9)); }
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = atm ? 1 : clamp((1 - Math.sqrt(rr)) * R * A.k * 1.2, 0, 1);
  });
}

// ---------------------------------------------------------------- the black hole (painted; the moving motes are an HTML layer)
function bhAt(W, H, o) { const M = Math.min(W, H); return o === 'l' ? [W * .8, H * .3, M * .1] : [W * .6, H * .22, M * .13]; }
function blackHole(A, x, y, Rs) {
  const { c, P, N } = A, h = P.h, hot = okRgb(.98, .04, h + 30), mid = okRgb(.8, .15, h), deep = okRgb(.5, .17, h - 12), q = .19;
  glow(c, x, y, Rs * 10, mid, .14); glow(c, x, y, Rs * 4.5, mid, .2);
  const Rin = Rs * 1.45, Rout = Rs * 4.8, S = Rout * 1.06;
  const ramp = t => t > .5 ? mix(mid, hot, (t - .5) * 2) : mix(deep, mid, t * 2);
  // the light of the flat disk at a point, and whether it is its near half (in front of the shadow)
  const disk = (dx, dy) => { const dr = Math.hypot(dx, dy / q); if (dr < Rin || dr > Rout) return 0; const s = (dr - Rin) / (Rout - Rin), ang = Math.atan2(dy / q, dx);
    const streak = .22 + .78 * sstep(-.45, .55, N.fbm(Math.cos(ang) * 2.2 + dr / Rs * 2.4, Math.sin(ang) * 2.2 + dr / Rs * .5, 5));
    return Math.pow(1 - s, 1.5) * sstep(0, .05, s) * streak * (1 + .8 * (-dx / dr)) * 1.25; };
  const emit = front => field(A, x - S, y - S, S * 2, S * 2, 1.3, (u, v, out) => {
    const dx = u - x, dy = v - y, rho = Math.hypot(dx, dy); let I = 0;
    if (front) { if (dy >= 0) I = disk(dx, dy); }
    else {
      if (dy < 0 && rho > Rs) I = disk(dx, dy);
      if (rho > Rs) {   // the far side of the disk bent over the top (thick) and under the bottom (thin); the photon ring
        const th = Math.atan2(dy, dx), st = .5 + .5 * sstep(-.5, .6, N.fbm(Math.cos(th) * 2 + 9, Math.sin(th) * 2 + rho / Rs * 2, 4)), dop = 1 + .5 * (-dx / rho);
        I += Math.exp(-(((rho - Rs * 1.3) / (Rs * (dy < 0 ? .34 : .1))) ** 2)) * (dy < 0 ? 1.1 : .5) * st * dop;
        I += Math.exp(-(((rho - Rs * 1.05) / (Rs * .05)) ** 2)) * .6 * (1 + .5 * (-dx / rho));
      }
    }
    if (I < .003) return;
    const col = ramp(clamp(.12 + I * .55, 0, 1)), a = clamp(I * .9, 0, 1);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = a;
  }, 'lighter');
  emit(false);
  // the shadow: black, with a soft edge
  const g = c.createRadialGradient(x, y, 0, x, y, Rs); g.addColorStop(0, '#020105'); g.addColorStop(.93, '#020105'); g.addColorStop(1, 'rgba(2,1,5,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, Rs, 0, 6.283); c.fill();
  emit(true);
}

// ---------------------------------------------------------------- painted silhouettes
// shapes drawn (white) by draw(g) on a layer, then painted: a vertical gradient or a colour, light along the edges that face the
// light (the shape minus itself moved away from it, blurred), a grain, and edges that are a little soft — never a flat cut-out
function sil(A, draw, o) {
  o = o || {};
  const { c, k, W, H } = A, L = mk(A.cv.width, A.cv.height), g = L.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g); g.setTransform(1, 0, 0, 1, 0, 0);
  const M = mk(L.width, L.height); M.getContext('2d').drawImage(L, 0, 0);
  g.globalCompositeOperation = 'source-in';
  if (o.grad) { g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = vgrad(g, o.grad[0], o.grad[1], o.grad[2]); g.fillRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); }
  else { g.fillStyle = F(o.col || A.P.dark); g.fillRect(0, 0, L.width, L.height); }
  if (o.rim) {
    const R = mk(L.width, L.height), rg = R.getContext('2d'); rg.drawImage(M, 0, 0);
    rg.globalCompositeOperation = 'destination-out'; rg.drawImage(M, o.rim[0] * k, o.rim[1] * k);
    rg.globalCompositeOperation = 'source-in'; rg.fillStyle = rgba(o.rimCol || A.P.glow, 1); rg.fillRect(0, 0, R.width, R.height);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = o.rimA == null ? .55 : o.rimA; g.drawImage(blurred(R, (o.rimBlur || 1.5) * k), 0, 0);
    g.globalAlpha = (o.rimA == null ? .55 : o.rimA) * .6; g.drawImage(R, 0, 0); g.globalAlpha = 1;
  }
  if (o.shade) { g.globalCompositeOperation = 'source-atop'; g.setTransform(k, 0, 0, k, 0, 0); o.shade(g); g.setTransform(1, 0, 0, 1, 0, 0); }
  if (o.grain !== 0) {
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = o.grain || .4; const p = g.createPattern(grainTile(), 'repeat'); p.setTransform(new DOMMatrix([1.2 * k, 0, 0, 1.2 * k, 0, 0]));
    g.fillStyle = p; g.fillRect(0, 0, L.width, L.height); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(M, 0, 0);
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = (o.alpha == null ? 1 : o.alpha) * .45; c.drawImage(blurred(L, (o.soft || 1.4) * k), 0, 0);
  c.globalAlpha = o.alpha == null ? 1 : o.alpha; c.drawImage(L, 0, 0); c.restore();
  return M;
}
// a spruce: a thin trunk, whorls of drooping branches with tufts of needles hanging from them (a ragged, living outline);
// snow: a list that gets the places where snow lies on the branches
function spruce(g, r, x, y, h, snow) {
  const w = h * (.17 + r() * .06), n = Math.min(30, Math.round(9 + h / 9));
  g.beginPath(); g.moveTo(x - h * .014, y + 1); g.lineTo(x - h * .003, y - h); g.lineTo(x + h * .003, y - h); g.lineTo(x + h * .014, y + 1); g.fill();
  for (let i = 0; i < n; i++) {
    const t = (i + .3 + r() * .5) / n, yy = y - h + t * h * .9, ww = w * Math.pow(t, .8) * (.7 + r() * .5) + h * .012;
    for (const sd of [-1, 1]) {
      const ex = x + sd * ww, ey = yy + ww * (.2 + r() * .3), th = Math.max(.35, h * .008 * (1.3 - t * .5));
      g.beginPath(); g.moveTo(x, yy - th); g.quadraticCurveTo(x + sd * ww * .5, yy - th * .3, ex, ey); g.quadraticCurveTo(x + sd * ww * .5, yy + th * 2.2, x, yy + th * 1.6); g.fill();
      const nt = 2 + Math.floor(ww / Math.max(1.5, h * .022));
      for (let j = 0; j < nt; j++) { const s = (j + r()) / nt, bx = x + sd * ww * s, by = yy + (ey - yy) * s * s, l = h * (.022 + .028 * (1 - s * .5)) * (.6 + r() * .7);
        g.beginPath(); g.moveTo(bx - sd * l * .35, by - l * .1); g.lineTo(bx + sd * l * (.15 + r() * .3), by + l * (.45 + r() * .55)); g.lineTo(bx + sd * l * .55, by + l * .05); g.fill(); }
      if (snow && h > 24 && r() < .85) snow.push([x + sd * ww * (.3 + r() * .35), yy + (ey - yy) * .2 - th * .6, ww * (.35 + r() * .25), Math.max(.8, h * .007), sd * Math.atan2(ey - yy, ww) * .7]);
    }
  }
}
// snow lying on branches: soft pale slivers
function snowOn(A, list, col, a) {
  bloom(A, g => { list.forEach(([x, y, w, h, ang]) => { g.fillStyle = rgba(col, a == null ? .85 : a); g.beginPath(); g.ellipse(x, y, w, h, ang, 0, 6.283); g.fill(); }); }, 1.2, .25);
}
// a broad-leaved tree: a trunk dividing into limbs, and clumps of small leaves round the twigs
function tree2(g, r, x, y, h) {
  const tips = [];
  const limb = (x0, y0, ang, len, wid, depth) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len, mx = (x0 + x1) / 2 + (r() - .5) * len * .25, my = (y0 + y1) / 2, nx = -Math.sin(ang), ny = Math.cos(ang), w2 = wid * .66;
    g.beginPath(); g.moveTo(x0 + nx * wid, y0 + ny * wid); g.quadraticCurveTo(mx + nx * (wid + w2) / 2, my + ny * (wid + w2) / 2, x1 + nx * w2, y1 + ny * w2);
    g.lineTo(x1 - nx * w2, y1 - ny * w2); g.quadraticCurveTo(mx - nx * (wid + w2) / 2, my - ny * (wid + w2) / 2, x0 - nx * wid, y0 - ny * wid); g.fill();
    if (depth === 0) { tips.push([x1, y1]); return; }
    const kk = 2 + (r() < .45 ? 1 : 0);
    for (let i = 0; i < kk; i++) limb(x1, y1, ang + (i - (kk - 1) / 2) * .55 + (r() - .5) * .5, len * (.64 + r() * .16), w2, depth - 1);
  };
  limb(x, y, -Math.PI / 2 + (r() - .5) * .12, h * .3, h * .03, 5);
  tips.forEach(([tx, ty]) => { const cr = h * (.05 + r() * .04); for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * cr, s = h * (.006 + r() * .011);
    g.beginPath(); g.ellipse(tx + Math.cos(a) * d, ty + Math.sin(a) * d * .8, s * 1.5, s, r() * 3, 0, 6.283); g.fill(); } });
}
// a radio dish facing direction nrm (x right, y down, z to the viewer), its bowl shaded pixel by pixel (a paraboloid lit by the
// moon and the sky), the rim's lip, the feed held over it on four struts
function dish(A, x, y, s, nrm, Ld, cols, fog) {
  const [nx, ny, nz] = nrm, l1 = Math.hypot(ny, nx), e1 = [-ny / l1, nx / l1, 0], e2 = [ny * e1[2] - nz * e1[1], nz * e1[0] - nx * e1[2], nx * e1[1] - ny * e1[0]];
  const det = e1[0] * e2[1] - e2[0] * e1[1], f = .32, N = A.N, lq = Math.hypot(Ld[0] * e1[0] + Ld[1] * e1[1] + Ld[2] * e1[2], Ld[0] * e2[0] + Ld[1] * e2[1] + Ld[2] * e2[2]) || 1, la = (Ld[0] * e1[0] + Ld[1] * e1[1] + Ld[2] * e1[2]) / lq, lb = (Ld[0] * e2[0] + Ld[1] * e2[1] + Ld[2] * e2[2]) / lq;
  const shadeAt = (a, b) => { let px = -2 * f * a, py = -2 * f * b; const wx = px * e1[0] + py * e2[0] + nx, wy = px * e1[1] + py * e2[1] + ny, wz = px * e1[2] + py * e2[2] + nz, ln = Math.hypot(wx, wy, wz);
    return [wx / ln, wy / ln, wz / ln]; };
  field(A, x - s * 1.05, y - s * 1.05, s * 2.1, s * 2.1, 1.2, (u, v, out) => {
    const dx = (u - x) / s, dy = (v - y) / s, a = (dx * e2[1] - dy * e2[0]) / det, b = (dy * e1[0] - dx * e1[1]) / det, rr = Math.hypot(a, b); if (rr > 1) return;
    const n = shadeAt(a, b), dif = clamp(n[0] * Ld[0] + n[1] * Ld[1] + n[2] * Ld[2], 0, 1), sky = .5 - n[1] * .5, side = sstep(-.7, .9, -(a * la + b * lb));
    let col = mix(cols.dk, cols.md, clamp(sky * .35 + side * .65, 0, 1)); col = mix(col, cols.lt, Math.pow(side, 2.5) * dif * .6);
    col = mix(col, cols.dk, sstep(.55, .95, (a * la + b * lb)) * sstep(.75, 1, rr) * .5);
    col = mix(col, cols.dk, (.5 + .5 * Math.sin(rr * 26)) * .04 + N.fbm(a * 8, b * 8, 2) * .04);
    if (rr > .955) col = mix(col, rr > .985 ? cols.lt : cols.dk, rr > .985 ? .55 * sstep(.2, -.8, dy) : .5);
    col = mix(col, cols.fog, fog);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp((1 - rr) * s * A.k * 1.5, 0, 1);
  });
  // the feed: the focus in front of the bowl, four thin struts from the rim
  const fx = x + nx * s * .62, fy = y + ny * s * .62, c = A.c, sc = rgba(mix(cols.dk, cols.fog, fog), .55);
  c.strokeStyle = sc; c.lineWidth = Math.max(.4, s * .012);
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q]) => { c.beginPath(); c.moveTo(x + (p * e1[0] + q * e2[0]) * s * .97, y + (p * e1[1] + q * e2[1]) * s * .97); c.lineTo(fx, fy); c.stroke(); });
  c.fillStyle = sc; c.beginPath(); c.arc(fx, fy, Math.max(.8, s * .05), 0, 6.283); c.fill();
}

// ---------------------------------------------------------------- places
const PL = {};
const isL = A => A.o === 'l';
// 天文台: rolling hills, the dome with its slit open and a red working light, the telescope, a cottage with lit windows, pines
PL.obs = A => {
  const { c, W, H, P, N } = A, hy = H * .74;
  skyGrad(A, hy + 20); milkyWay(A, { ang: isL(A) ? -24 : -62, x: W * .5, y: H * .34, w: H * (isL(A) ? .1 : .07), top: hy + 20 }); stars(A, { top: hy + 20, fade: 1 });
  mountains(A, { seed: 'of', y: hy + H * .01, amp: H * .06, scale: W * .35, fog: .55, snow: 0, bot: hy + H * .14, res: .5, footDark: .1, rock: P.land2, rockLit: P.land3 });
  // the hilltop: grass lit by the moon from the left, a path; the hill's crest line gives where things stand
  const g0 = P.C(.3, .05, -10), g1 = P.C(.08, .03), L = [-.75, .5, .3], crest = x => hy + H * .045 + N.fbm(x / (W * .6), 1.3, 3) * H * .02 + Math.pow((x - W * .62) / W, 2) * H * .12;
  terrain(A, { hy: hy + H * .02, eye: 2.2, f: W * .5, z0: 1, z1: 120, h: (x, z) => -Math.pow(x / 40, 2) * 3 - z * .02 + N.fbm(x * .05, z * .05, 4) * .5 + N.fbm(x * .4, z * .4, 2) * .05, fog: P.haze, fogK: .01, res: .5, top: hy - H * .02,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1); return mix(g1, g0, Math.pow(l, 1.5) * (.8 + .35 * N.fbm(x * .5, z * .5, 3))); } });
  void crest;
  const ox = W * (isL(A) ? .7 : .62), R = Math.min(W, H) * (isL(A) ? .075 : .1), oy = hy + H * .07, dTop = oy - R * .7;
  const Ld = [-.55, -.45, .7].map(v => v / Math.hypot(.55, .45, .7)), metal = P.C(.62, .02, 20), metalSh = P.C(.12, .025, 5), skyc = P.low;
  field(A, ox - R * 1.02, dTop, R * 2.04, oy - dTop + R * .05, 1, (u, v, out) => { const dx = (u - ox) / (R * 1.02); if (Math.abs(dx) > 1) return; const nzz = Math.sqrt(1 - dx * dx), l = clamp(dx * Ld[0] + nzz * Ld[2], 0, 1);
    let col = mix(metalSh, mix(metal, P.C(.4, .02, 10), .5), Math.pow(l, 1.4) * .8); col = mix(col, metalSh, sstep(dTop + R * .55, oy, v) * .5 + (Math.abs(((v - dTop) / R * 5) % 1 - .5) < .04 ? .15 : 0));
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp((1 - Math.abs(dx)) * R * A.k * 1.5, 0, 1); });
  field(A, ox - R, dTop - R, R * 2, R + 1, 1.2, (u, v, out) => {
    const dx = (u - ox) / R, dy = (v - dTop) / R, rr = dx * dx + dy * dy; if (rr > 1 || dy > 0) return;
    const nzz = Math.sqrt(1 - rr), lon = Math.atan2(dx, nzz);
    if (Math.abs(dx) < .13 * (1 - dy * .1) && dy > -.98) { const t = (dy + 1); const col = mix(P.C(.05, .02), okRgb(.34, .06, 50), sstep(.2, 1, t) * .7); out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = 1; return; }
    const dif = clamp(dx * Ld[0] + dy * Ld[1] + nzz * Ld[2], 0, 1), rfl = clamp(-dy * .9 + .1, 0, 1), sp = Math.pow(clamp(2 * dif * nzz - Ld[2], 0, 1), 18);
    let col = mix(metalSh, mix(metalSh, skyc, .8), rfl * .8); col = mix(col, metal, Math.pow(dif, 1.3) * .75); col = mix(col, [255, 252, 240], sp * .5);
    const seam = Math.abs(((lon / Math.PI * 9) % 1 + 1) % 1 - .5); col = mix(col, metalSh, sstep(.47, .5, seam) * .3);
    col = mix(col, metalSh, sstep(-.06, 0, dy) * .5);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp((1 - Math.sqrt(rr)) * R * A.k * 1.5, 0, 1);
  });
  sil(A, g => { g.save(); g.translate(ox, dTop - R * .35); g.rotate(-.55); g.fillRect(-R * .07, -R * .55, R * .14, R * .8); g.restore(); }, { col: P.C(.04, .015), grain: 0, soft: .6 });
  windows(A, [[ox + R * .34, oy - R * .42, R * .2, R * .34, okRgb(.8, .1, 70), .8]]);
  glow(c, ox, dTop - R * .5, R * .7, okRgb(.6, .1, 50), .15);
  // the cottage, a little down the slope, and spruces round the hilltop
  const hx = ox - R * 2.7, hw = R * .95, hh = R * .55, hb = oy + R * .1;
  sil(A, g => { g.beginPath(); g.moveTo(hx - hw / 2, hb); g.lineTo(hx - hw / 2, hb - hh); g.lineTo(hx - hw * .58, hb - hh); g.lineTo(hx, hb - hh - R * .42); g.lineTo(hx + hw * .58, hb - hh); g.lineTo(hx + hw / 2, hb - hh); g.lineTo(hx + hw / 2, hb); g.fill(); g.fillRect(hx + hw * .2, hb - hh - R * .32, R * .1, R * .26); },
    { grad: [hb - hh - R * .4, hb, [[0, P.C(.18, .025, 10)], [1, P.C(.07, .02)]]], rim: [3, 2], rimCol: P.C(.6, .05, 30), rimA: .5 });
  windows(A, [[hx - hw * .3, hb - hh * .68, R * .17, R * .15, P.warm, .95], [hx + hw * .1, hb - hh * .68, R * .17, R * .15, P.warm, .8]]);
  glow(c, hx, hb - hh * .5, R * 1.6, P.warm, .14);
  field(A, hx + hw * .05, hb - hh - R * 2, R * 1, R * 1.65, .5, (u, v, out) => { const t = 1 - (v - (hb - hh - R * 2)) / (R * 1.65), cx = hx + hw * .25 + t * R * .45 + N.fbm(t * 3, 4, 2) * R * .15, d = Math.abs(u - cx) / (R * (.05 + t * .2)); out[0] = out[1] = out[2] = 190; out[3] = Math.exp(-d * d) * (1 - t) * .2 * (.6 + .4 * N.fbm(u / 20, v / 20, 3)); });
  const r = rng(A.id + 'op');
  sil(A, g => { for (let i = 0; i < (isL(A) ? 22 : 13); i++) { const x = r() < .7 ? r() * W * .4 : W * (.88 + r() * .14), z = r(); spruce(g, r, x, hy + H * (.04 + z * .1), H * (.03 + z * .07)); } },
    { grad: [hy - H * .05, H, [[0, P.C(.12, .03, -10)], [1, P.C(.05, .02)]]], rim: [2, 1], rimCol: P.C(.55, .05, 20), rimA: .45, grain: .35 });
  c.fillStyle = vgrad(c, H * .9, H, [[0, P.dark, 0], [1, P.dark, .6]]); c.fillRect(0, H * .9, W, H * .1);
};
// 海辺: the sea under the moon, a path of glints, a rocky headland with a lighthouse and its beam
// a cliff's rock inside path: layered strata and cracks from noise, its face (from x = fx) catching the moonlight, darker downwards
function rockFill(A, path, x, y, w, h, fx, top) {
  const { c, P, N, W, H } = A, dk = P.C(.06, .02), mid = P.C(.15, .025, 15), lit = P.C(.36, .035, 30);
  c.save(); c.clip(path); c.fillStyle = F(dk); c.fill(path);
  field(A, x, y, w, h, .8, (u, v, out) => {
    const wv = N.fbm(u / 220, v / 220, 3) * 1.4, st = N.ridged(u / 90 + wv, v / 22 + wv * .5, 5), cr = N.ridged(u / 30 + 4, v / 55, 4), fine = N.fbm(u / 9, v / 6, 3);
    const face = Math.exp(-Math.max(0, u - fx) / (W * .035)), down = sstep(top, H, v);
    let col = mix(dk, mid, clamp(sstep(.25, .85, st) * .75 + fine * .2, 0, 1));
    col = mix(col, lit, clamp(face * sstep(.35, .9, st + fine * .25) * (1 - down * .65), 0, 1) * .8);
    col = mix(col, dk, sstep(.72, .92, cr) * .7);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = 1;
  });
  c.fillStyle = vgrad(c, top, H, [[0, dk, 0], [1, dk, .55]]); c.fillRect(x, top, w, H - top);
  c.restore(); texture(A, path, .45, 1.1);
}
PL.sea = A => {
  const { c, W, H, P } = A, hy = H * .64;
  skyGrad(A, hy, 1.2); milkyWay(A, { ang: isL(A) ? -20 : -64, x: W * .55, y: H * .3, w: H * (isL(A) ? .09 : .065), top: hy, a: .8 }); stars(A, { top: hy, fade: 1 });
  const mx = W * (isL(A) ? .34 : .4), my = H * (isL(A) ? .32 : .27), mR = Math.min(W, H) * .045;
  moon(A, mx, my, mR, 1.1);
  // low clouds lit by the moon along the horizon
  field(A, 0, hy - H * .16, W, H * .16, .3, (u, v, out) => { const t = (v - (hy - H * .16)) / (H * .16), n = A.N.fbm(u / 260, v / 40, 5), a = sstep(.05, .5, n) * sstep(0, .5, t) * .55; const near = Math.exp(-((u - mx) ** 2) / (W * W * .05)); const col = mix(P.C(.25, .05, 20), P.C(.7, .05, 40), near * .7 * sstep(.2, .7, n)); out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = a; });
  reflect(A, hy, { stretch: 1.4, rip: 1.2 });
  glints(A, hy, mx, [255, 246, 222], { w: mR * 1.4, wz: W * .1, n: isL(A) ? 1200 : 800 });
  // the headland: a ragged cliff, rock texture, lit faintly on its sea side
  const cx0 = W * (isL(A) ? .74 : .56), top = H * (isL(A) ? .585 : .6), N = A.N;
  // its outline: a steep, broken face from the water up to a rounded top that runs off the right edge
  const pts = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, x = cx0 - W * .05 + t * W * .09 + N.fbm(t * 5, 2, 4) * W * .012, y = H + 4 - (H + 4 - top) * Math.pow(t, .8) + N.fbm(t * 11, 4, 3) * H * .012; pts.push([x, y]); }
  for (let i = 1; i <= 50; i++) { const t = i / 50, x = cx0 + W * .04 + t * (W - cx0), y = top + H * .03 * sstep(0, 1, t) * 0 - H * .012 * Math.sin(t * 2.6) + N.fbm(t * 9, 7, 4) * H * .01; pts.push([x, y]); }
  const cliff = new Path2D(); cliff.moveTo(pts[0][0], H + 5); pts.forEach(([x, y]) => cliff.lineTo(x, y)); cliff.lineTo(W + 5, H + 5); cliff.closePath();
  rockFill(A, cliff, cx0 - W * .07, top - H * .03, W - cx0 + W * .08, H - top + H * .04, cx0, top);
  // grass on its top
  { const r = rng(A.id + 'gr'); c.fillStyle = F(P.dark); for (let i = 0; i < 160; i++) { const t = r(), j = Math.min(pts.length - 1, 61 + Math.floor(t * 49)), [x, y] = pts[j], h = H * (.006 + r() * .012); c.beginPath(); c.moveTo(x - 1.5, y + 2); c.quadraticCurveTo(x, y - h * .6, x + (r() - .5) * h * .6, y - h); c.lineTo(x + 1.5, y + 2); c.fill(); } }
  // the lighthouse
  const lx = cx0 + (W - cx0) * .5, lb = top - H * .004, lh = H * (isL(A) ? .17 : .12), lw = lh * .16;
  const tw = new Path2D(); tw.moveTo(lx - lw / 2, lb); tw.lineTo(lx - lw * .34, lb - lh); tw.lineTo(lx + lw * .34, lb - lh); tw.lineTo(lx + lw / 2, lb); tw.closePath();
  c.fillStyle = (() => { const g = c.createLinearGradient(lx - lw / 2, 0, lx + lw / 2, 0); g.addColorStop(0, rgba(P.C(.55, .02, 20), 1)); g.addColorStop(.5, rgba(P.C(.32, .02), 1)); g.addColorStop(1, rgba(P.C(.14, .02), 1)); return g; })(); c.fill(tw);
  c.save(); c.clip(tw); c.fillStyle = rgba(okRgb(.4, .12, 25), .85); for (let i = 0; i < 2; i++) c.fillRect(lx - lw, lb - lh * (.3 + i * .32), lw * 2, lh * .12); c.restore();
  c.fillStyle = F(P.dark); c.fillRect(lx - lw * .5, lb - lh - lw * .12, lw, lw * .12); c.fillRect(lx - lw * .3, lb - lh - lw * .7, lw * .6, lw * .6);
  c.beginPath(); c.moveTo(lx - lw * .38, lb - lh - lw * .7); c.lineTo(lx, lb - lh - lw * 1.05); c.lineTo(lx + lw * .38, lb - lh - lw * .7); c.fill();
  const ly = lb - lh - lw * .4;
  windows(A, [[lx - lw * .22, ly - lw * .22, lw * .44, lw * .36, [255, 240, 200], 1]]);
  glow(A.c, lx, ly, lw * 4, P.warm, .55); glow(A.c, lx, ly, lw * 14, P.warm, .12);
  beam(A, lx, ly, Math.PI + .08, W * .5, .07, [255, 238, 200], .3);
  // foam where the sea meets the rock
  field(A, cx0 - W * .02, top, W - cx0 + W * .02, H - top, .5, (u, v, out) => { const e = Math.abs(u - (cx0 + (W - cx0) * Math.pow(sstep(top, H, v) > 0 ? 0 : 0, 1))); void e; }, null, 0);
};
// 湖: mountains and a pine shore mirrored in still water, a cabin with a lit window, reeds
PL.lake = A => {
  const { c, W, H, P } = A, hy = H * .6;
  skyGrad(A, hy, .9); milkyWay(A, { ang: isL(A) ? -16 : -60, x: W * .5, y: H * .28, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  mountains(A, { seed: 'm1', y: hy - H * .02, amp: H * .2, scale: W * .45, fog: .45, snow: .35, bot: hy + 2, res: .5, footDark: .2 });
  mountains(A, { seed: 'm2', y: hy, amp: H * .1, scale: W * .3, fog: .15, snow: 0, bot: hy + 2, res: .5, rock: P.C(.16, .03), rockLit: P.C(.24, .04, 10), footDark: .3 });
  pines(A, isL(A) ? 120 : 70, () => hy + 1, H * .015, H * .05, P.land);
  const cx = W * (isL(A) ? .3 : .25), cw = W * (isL(A) ? .03 : .06);
  c.fillStyle = F(P.land); c.beginPath(); c.moveTo(cx - cw, hy + 1); c.lineTo(cx - cw, hy - cw * .55); c.lineTo(cx, hy - cw * 1.05); c.lineTo(cx + cw, hy - cw * .55); c.lineTo(cx + cw, hy + 1); c.fill();
  windows(A, [[cx - cw * .45, hy - cw * .45, cw * .35, cw * .3, P.warm, .95]]);
  reflect(A, hy, { stretch: 1, rip: .45, wave: .6 });
  // reeds at the near edge: thin tapered blades, filled
  const r = rng(A.id + 'rd');
  c.fillStyle = F(P.dark);
  for (let i = 0; i < (isL(A) ? 220 : 140); i++) { const x = r() < .6 ? r() * W * .3 : W * (.75 + r() * .25), h = H * (.04 + r() * .1), lean = (r() - .5) * h * .3, b = H + 2, w = 1.2 + r() * 1.6;
    c.beginPath(); c.moveTo(x - w, b); c.quadraticCurveTo(x + lean * .3, b - h * .6, x + lean, b - h); c.quadraticCurveTo(x + lean * .3 + w * .4, b - h * .6, x + w, b); c.fill(); }
};
// 街: a skyline in layers, far towers in the city's haze, thousands of windows, red warning lights, a rooftop near
PL.city = A => {
  const { c, W, H, P, N } = A, hy = H * .66, r = rng(A.id + 'ct');
  skyGrad(A, hy, 1.8); stars(A, { top: hy, fade: 1, dense: .45 }); milkyWay(A, { ang: isL(A) ? -14 : -60, x: W * .45, y: H * .25, w: H * .08, top: hy, a: .3 });
  c.fillStyle = vgrad(c, hy - H * .45, H, [[0, P.warm2, 0], [.45, P.warm2, .14], [1, P.warm2, .3]]); c.fillRect(0, hy - H * .45, W, H);
  const glowc = mix(P.warm2, P.C(.6, .08, 40), .5), wl = [], reds = [];
  // a row of buildings (all its shapes painted together): front faces in tones that vary, a darker side face, set-back tops,
  // rooftop tanks and masts; lit from below by the street; windows per floor, lit in clusters; haze from the street over it
  const row = (baseY, hMin, hMax, fog, scale, wa) => {
    let x = -W * .03; const B = [];
    while (x < W * 1.03) { const w = W * (.03 + r() * .05) * scale * (isL(A) ? 1 : 1.5), h = hMin + Math.pow(r(), 1.6) * (hMax - hMin); B.push({ x, w, h, y: baseY - h, side: w * (.1 + r() * .14), tone: .75 + r() * .5, set: r() < .45 ? [w * (.15 + r() * .2), h * (.05 + r() * .09)] : null, mast: r() < .35, tank: r() < .3 }); x += w * (.8 + r() * .3); }
    B.sort(() => r() - .5);
    const face = mix(P.C(.13, .03, 10), P.haze, fog), sideC = mix(P.C(.06, .025), P.haze, fog * .9);
    sil(A, g => B.forEach(b => { const { x, w, y, set } = b; g.fillRect(x, y, w, H - y + 4); if (set) g.fillRect(x + set[0], y - set[1], w - set[0] * 2, set[1] + 1);
        if (b.mast) { const ax = x + w * (.3 + (b.tone % .4)), top = y - (set ? set[1] : 0); g.fillRect(ax - .7, top - b.h * .14, 1.4, b.h * .14); reds.push([ax, top - b.h * .14]); }
        if (b.tank) { const tx = x + w * .2, tw = w * .18; g.fillRect(tx, y - tw * 1.1, tw, tw * .9); g.fillRect(tx + tw * .1, y - tw * .25, tw * .08, tw * .3); g.fillRect(tx + tw * .82, y - tw * .25, tw * .08, tw * .3); } }),
      { col: face, rim: [-1.5, 1.5], rimCol: mix(glowc, P.haze, fog), rimA: .35, grain: .35, soft: .8,
        shade: g => B.forEach(b => { const { x, w, y, side, tone } = b;
          g.fillStyle = rgba(tone > 1 ? [255, 255, 255] : [0, 0, 0], Math.abs(tone - 1) * .25 * (1 - fog)); g.fillRect(x, y - 60, w, H);
          g.fillStyle = rgba(sideC, .8); g.fillRect(x + w - side, y - 60, side, H);
          const lg = g.createLinearGradient(0, y, 0, baseY); lg.addColorStop(0, rgba(glowc, 0)); lg.addColorStop(1, rgba(glowc, .22 * (1 - fog * .5))); g.fillStyle = lg; g.fillRect(x, y, w, baseY - y);
          for (let fy = y + b.h * .07; fy < baseY; fy += b.h * .07 + 6) { g.fillStyle = rgba([0, 0, 0], .06); g.fillRect(x, fy, w, 1); } }) });
    B.forEach(({ x, w, y, h, side }) => {
      const cw = Math.max(1.2, w * (.045 + r() * .03)), ch = cw * (1.2 + r() * .4), gx = cw * (1.6 + r() * .6), gy = ch * (1.55 + r() * .4), lit = .12 + r() * .45, warmth = r();
      for (let yy = y + gy * .7, fl = 0; yy < baseY - gy * .4; yy += gy, fl++) {
        const floorLit = N.n2(x / 40, fl * .7) > .25 ? 1.8 : 1;
        for (let xx = x + gx * .45; xx < x + w - side - cw; xx += gx) {
          if (r() < lit * floorLit * (.6 + .8 * sstep(-.4, .4, N.n2(xx / 25, yy / 25)))) {
            const z = r(), col = z < .55 + warmth * .3 ? mix(P.warm, [255, 236, 200], r() * .6) : z < .93 ? [235, 240, 250] : [160, 200, 255], half = r() < .2;
            wl.push([xx, yy + (half ? ch * .5 : 0), cw, half ? ch * .5 : ch, col, (.3 + r() * .55) * wa * (1 - fog * .6)]);
          } else if (r() < .5) { c.fillStyle = rgba(mix(P.low, P.haze, fog), .22); c.fillRect(xx, yy, cw, ch); }
        }
      }
    });
    windows(A, wl.splice(0)); reds.splice(0).forEach(([x, y]) => { glow(c, x, y, 10 + scale * 8, [255, 60, 50], .8 - fog * .4); glow(c, x, y, 2, [255, 200, 190], 1); });
    c.fillStyle = vgrad(c, baseY - hMax * .6, baseY + H * .05, [[0, glowc, 0], [.8, glowc, .16 + fog * .2], [1, glowc, .16 + fog * .2]]); c.fillRect(0, baseY - hMax * .6, W, hMax * .6 + H * .05);
  };
  row(hy + H * .03, H * .06, H * .22, .6, .6, .6);
  row(hy + H * .15, H * .1, H * .34, .35, .85, .8);
  row(H * 1.02, H * .12, H * .4, .08, 1.15, 1);
};
// 砂丘: dunes with sharp crests, moonlit on one side, ripples; a low crescent moon
PL.dune = A => {
  const { W, H, P } = A, hy = H * .66, N = A.N;
  skyGrad(A, hy, 1); milkyWay(A, { ang: isL(A) ? -30 : -66, x: W * .5, y: H * .3, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  moon(A, W * (isL(A) ? .2 : .24), H * (isL(A) ? .2 : .18), Math.min(W, H) * .035, 1.9);
  const sand = P.C(.3, .05, 30), sandLit = P.C(.56, .065, 45), sandSh = P.C(.13, .04, -10);
  // dunes: long gentle windward slopes up to sharp crests, steep slip faces behind; the crests wander
  const dh = (x, z) => { const s = x * .09 + z * .035 + N.fbm(x * .015, z * .02, 3) * 2.6, ph = s - Math.floor(s), p0 = ph < .78 ? ph / .78 : (1 - ph) / .22, p = p0 - .06 * Math.exp(-(((ph - .78) / .025) ** 2));
    return 3.2 * Math.pow(p, 1.4) * (.6 + .4 * N.fbm(x * .01 + 4, z * .01, 2)) + N.fbm(x * .03, z * .03, 3) * 1.2; };
  const L = [-.75, .55, .35];
  terrain(A, { hy, eye: 5.5, f: W * .5, z0: 2, z1: 600, h: dh, fog: P.haze, fogK: .009, res: .6, e: .12, ez: .012,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = (-nx * L[0] + L[1] - nz * L[2]) / n; const rip = Math.sin(x * 2.2 + z * 1.1 + N.n2(x * .2, z * .2) * 3) * .5 + .5;
      let col = l > .38 ? mix(sand, sandLit, sstep(.38, .95, l)) : mix(sandSh, sand, sstep(.1, .38, l)); return mix(col, [col[0] * .82, col[1] * .82, col[2] * .85], rip * .35 * sstep(.4, .7, l) * Math.exp(-z * .02)); } });
};
// 雪山: two ranges of peaks with snow, moonlit faces, pines below
PL.peak = A => {
  const { c, W, H, P } = A, hy = H * .62;
  skyGrad(A, hy, .8); milkyWay(A, { ang: isL(A) ? -22 : -64, x: W * .45, y: H * .26, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  mountains(A, { seed: 'p1', y: hy - H * .04, amp: H * .28, scale: W * .5, fog: .35, snow: .55, res: .5 });
  const m2 = mountains(A, { seed: 'p2', y: hy + H * .1, amp: H * .2, scale: W * .38, fog: .08, snow: .35, res: .5, rock: P.C(.16, .03), rockLit: P.C(.3, .04, 15), footDark: .7 });
  const fr = profile(A, 'fr', H * .9, H * .035, W * .4, 6), fy = x => fr[clamp(Math.round((x + 6) / 6), 0, fr.length - 1)][1];
  c.fillStyle = vgrad(c, H * .7, H, [[0, P.dark, 0], [.6, P.dark, .6], [1, P.dark, 1]]); c.fillRect(0, H * .7, W, H * .3);
  pines(A, isL(A) ? 90 : 50, fy, H * .06, H * .16, P.dark);
  hill(A, fr, 0, P.dark, P.dark, 0, .2);
};
// 月面: grey ground with craters (a height field: bowls with raised rims, lit low from the left), the Earth in a black sky
PL.moon = A => {
  const { c, W, H, P } = A, hy = H * .62;
  c.fillStyle = vgrad(c, 0, hy, [[0, [3, 3, 6]], [1, P.C(.07, .015)]]); c.fillRect(0, 0, W, H);
  stars(A, { top: hy, dense: 1.3 });
  milkyWay(A, { ang: isL(A) ? -35 : -70, x: W * .4, y: H * .3, w: H * .09, top: hy, a: .6 });
  const ex = W * (isL(A) ? .7 : .62), ey = H * (isL(A) ? .27 : .24), eR = Math.min(W, H) * (isL(A) ? .11 : .15), EN = Noise(A.id + 'earth');
  sphere(A, ex, ey, eR, (lat, lon, X, Y, Z) => {
    const land = EN.fbm(X * 2.2 + 3, Y * 2.2 + Z * 1.4, 6), ice = sstep(.72, .85, Math.abs(Y) + EN.fbm(X * 4, Z * 4, 3) * .08);
    const cloud = sstep(.0, .5, EN.warp(X * 2.6 + 11, Y * 4 + Z * 2, 5, 1.4));
    let col = land > .05 ? mix([70, 95, 55], [150, 130, 95], sstep(.05, .45, land)) : mix([14, 42, 100], [30, 80, 150], sstep(-.6, .05, land));
    col = mix(col, [245, 248, 255], Math.max(ice, cloud * .85)); return col;
  }, [-.75, -.2, .63].map(v => v / Math.hypot(.75, .2, .63)), [120, 170, 255], { res: 1.4 });
  const N = A.N, r0 = rng(A.id + 'cr'), cell = 9, cr = new Map();
  const crat = (gx, gz) => { const k = gx * 100003 + gz; let v = cr.get(k); if (v !== undefined) return v; const r = rng(A.id + k); v = r() < .55 ? [(gx + r()) * cell, (gz + r()) * cell, cell * (.12 + Math.pow(r(), 2) * .5)] : null; cr.set(k, v); return v; };
  const hf = (x, z) => {
    let h = N.fbm(x * .02, z * .02, 4) * 2.2 + N.fbm(x * .3, z * .3, 3) * .12;
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const C = crat(gx + i, gz + j); if (!C) continue; const d = Math.hypot(x - C[0], z - C[1]) / C[2]; if (d > 1.7) continue;
      h += d < 1 ? -(1 - d * d) * C[2] * .32 : 0; h += Math.exp(-(((d - 1) / .22) ** 2)) * C[2] * .12; }
    return h;
  }; void r0;
  const L = [-.85, .35, .2], grey = P.C(.7, .012, 40), dk = P.C(.1, .01, 40);
  terrain(A, { hy, eye: 2.4, f: W * .55, z0: 1.2, z1: 700, h: hf, fog: P.C(.2, .01, 40), fogK: .0025, res: .65, e: .05, ez: .008,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1), t = N.fbm(x * .5, z * .5, 3) * .08;
      return mix(dk, grey, clamp(Math.pow(l, 1.3) + t, 0, 1)); } });
};
// 軌道: the night side of a planet below, its city lights under thin bright air, the sun about to come over the limb
PL.orbit = A => {
  const { W, H, P } = A;
  spaceGrad(A); stars(A, { dense: 1.2 }); milkyWay(A, { ang: isL(A) ? -12 : -50, x: W * .4, y: H * .25, w: H * .09, a: .7 });
  const R = W * (isL(A) ? 1.25 : 1.6), cx = W * (isL(A) ? .45 : .45), cy = H * (isL(A) ? .7 : .76) + R, PN = Noise(A.id + 'pl');
  const land = [62, 74, 52], sea = [16, 40, 86], atm = okRgb(.72, .13, 235);
  const Ld = [.93, -.12, -.35], ln = Math.hypot(...Ld);
  sphere(A, cx, cy, R, (lat, lon) => {
    const l = PN.fbm(lon * 4, lat * 8, 6), cl = sstep(.05, .55, PN.warp(lon * 6 + 4, lat * 16, 5, 1.6));
    return mix(l > .08 ? land : sea, [235, 240, 250], cl * .85);
  }, Ld.map(v => v / ln), atm, { res: .8, night: (lat, lon) => { const m = PN.fbm(lon * 4, lat * 8, 6); if (m < .1) return null; const n = PN.fbm(lon * 10 + 2, lat * 20, 4), sp = PN.n2(lon * 160, lat * 320) + PN.n2(lon * 420, lat * 840) * .6; const v = sstep(-.1, .5, n) * sstep(.25, .75, sp) * 2.2 + sstep(.1, .6, n) * .12; return v > .01 ? [255 * v, 175 * v, 90 * v] : null; } });
  // the sun just behind the limb: a glare, a flat streak of light along the air
  const sx = W * (isL(A) ? .93 : .9), sy = cy - Math.sqrt(R * R - (sx - cx) ** 2) - 2, c = A.c;
  glow(c, sx, sy, W * .45, P.C(.75, .1, 60), .1); glow(c, sx, sy, W * .1, [255, 236, 210], .6); glow(c, sx, sy, 26, [255, 255, 255], 1);
  bloom(A, g => { g.save(); g.translate(sx, sy); g.rotate(-Math.atan2(sx - cx, cy - sy) * .0); g.scale(1, .05); const gr = g.createRadialGradient(0, 0, 0, 0, 0, W * .45); gr.addColorStop(0, 'rgba(255,240,220,.8)'); gr.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, W * .45, 0, 6.283); g.fill(); g.restore(); }, 6, .5, true);
};
// 環の惑星: a banded gas giant with its rings (their shadow on the planet, the planet's on them)
PL.rings = A => {
  const { c, W, H, P } = A;
  spaceGrad(A); stars(A, { dense: 1.1 }); milkyWay(A, { ang: isL(A) ? 25 : 60, x: W * .4, y: H * .5, w: H * .08, a: .5 });
  const x = W * (isL(A) ? .5 : .5), y = H * (isL(A) ? .52 : .5), R = Math.min(W, H) * (isL(A) ? .22 : .25), PN = Noise(A.id + 'gg'), tilt = -.38;
  const b1 = P.C(.75, .08, 60), b2 = P.C(.55, .1, 40), b3 = P.C(.85, .05, 80);
  const tex = lat => { const s = Math.sin(lat); return t => t; };  void tex;
  const ringR = [R * 1.3, R * 2.25], ry = .26;
  const ringA = rr => { const t = (rr - ringR[0]) / (ringR[1] - ringR[0]); if (t < 0 || t > 1) return 0; const gap = 1 - .9 * Math.exp(-((t - .62) ** 2) / .0008); return (.35 + .55 * (.5 + .5 * PN.fbm(t * 40, 1, 3))) * gap * sstep(0, .05, t) * sstep(1, .9, t); };
  const ringDraw = (front) => field(A, x - ringR[1] * 1.02, y - ringR[1] * 1.02, ringR[1] * 2.04, ringR[1] * 2.04, .9, (u, v, out) => {
    let dx = u - x, dy = v - y; const cr = Math.cos(tilt * .3), sr = Math.sin(tilt * .3); const X = dx * cr + dy * sr, Y = -dx * sr + dy * cr;
    if (front ? Y < 0 : Y > 0) return;
    const rr = Math.hypot(X, Y / ry), a = ringA(rr); if (a <= 0) return;
    if (!front && Math.hypot(dx, dy) < R) return;
    // the planet's shadow on the far ring, to the lower right
    const sh = (X > 0 && Math.abs(Y / ry) < R * .95 && !front) ? .25 : 1;
    const col = mix(b2, b3, .5 + .5 * PN.fbm(rr / R * 8, 3, 3));
    out[0] = col[0] * sh; out[1] = col[1] * sh; out[2] = col[2] * sh; out[3] = a;
  });
  ringDraw(false);
  sphere(A, x, y, R, (lat, lon, X, Y) => {
    const v = Y * 9 + PN.warp(lon * 1.5, Y * 6, 4, .5) * .9;
    let col = mix(b1, b2, .5 + .5 * Math.sin(v * 2.2)); col = mix(col, b3, sstep(.3, .9, Math.sin(v * 1.3 + 1)) * .5);
    return col;
  }, [-.55, -.35, .76].map(v => v / Math.hypot(.55, .35, .76)), null, { res: 1, rot: tilt * .3 });
  // the rings' shadow across the planet: a dark band
  c.save(); c.beginPath(); c.arc(x, y, R, 0, 6.283); c.clip(); c.translate(x, y); c.rotate(tilt * .3);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(-R * .1, R * .12, R * 1.8, R * .06, 0, 0, 6.283); c.fill(); c.restore();
  ringDraw(true);
};
// 星雲: clouds of glowing gas (warped noise in two or three colours), dark dust, young stars
PL.nebula = A => {
  const { W, H, P } = A, N = A.N, h = P.h;
  spaceGrad(A);
  const c1 = okRgb(.62, .2, h), c2 = okRgb(.7, .16, h + 70), c3 = okRgb(.55, .18, h - 60);
  field(A, 0, 0, W, H, .45, (u, v, out) => {
    const x = u / W * 2.2, y = v / W * 2.2;
    const a = N.warp(x, y, 6, 1.6), b = N.warp(x + 5.2, y + 1.3, 6, 2), fil = N.ridged(x * 2.5 + a, y * 2.5 + b, 5);
    const dens = sstep(-.15, .6, a) * .9 + sstep(.55, .95, fil) * .6;
    let col = mix(c1, c2, sstep(-.4, .6, b)); col = mix(col, c3, sstep(.2, .8, -a) * .6);
    col = mix(col, [255, 245, 240], sstep(.75, 1, fil) * .4);
    const dust = sstep(.1, .55, N.fbm(x * 3 + 9, y * 3, 6));
    const heart = Math.exp(-(((u - W * .55) / (W * .38)) ** 2) - (((v - H * .5) / (H * .45)) ** 2));
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp(Math.pow(dens, 1.3) * (1 - dust * .9) * (.35 + .75 * heart), 0, 1);
  }, 'lighter');
  { const cc = A.c; cc.save(); cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = .35; cc.drawImage(blurred(A.cv, 14 * A.k), 0, 0); cc.restore(); }
  field(A, 0, 0, W, H, .4, (u, v, out) => { const x = u / W * 2.2, y = v / W * 2.2, d = sstep(.2, .6, N.fbm(x * 3 + 9, y * 3, 6)); out[0] = 2; out[1] = 2; out[2] = 6; out[3] = d * .55; });
  stars(A, { dense: 1.4 });
  const r = rng(A.id + 'ns'); for (let i = 0; i < 7; i++) { const x = W * (.1 + r() * .8), y = H * (.1 + r() * .8), col = starCol(r); glow(A.c, x, y, 40 + r() * 50, col, .5); glow(A.c, x, y, 6, [255, 255, 255], 1);
    bloom(A, g => { [[1, 0], [0, 1]].forEach(([a, b]) => { g.save(); g.translate(x, y); g.scale(a ? 1 : .03, a ? .03 : 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 34); gr.addColorStop(0, rgba(col, .7)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 34, 0, 6.283); g.fill(); g.restore(); }); }, 2, .6, true); }
};
// 銀河: a spiral galaxy seen at a slant, built from tens of thousands of points (arms, dust, a bright heart)
PL.galaxy = A => {
  const { c, W, H, P } = A, h = P.h, r = rng(A.id + 'gx');
  spaceGrad(A); stars(A, { dense: .9 });
  const x0 = W * .5, y0 = H * (isL(A) ? .45 : .42), R = Math.min(W, H) * (isL(A) ? .46 : .46), tilt = .42, rot = -.35;
  const gw = Math.round(R * 2.4 * A.k * .6), gh = gw, acc = new Float32Array(gw * gh * 3), arm = okRgb(.75, .13, h), core = [255, 232, 200], young = okRgb(.8, .12, h - 40);
  const put = (X, Y, col, I) => { const cx = Math.cos(rot) * X - Math.sin(rot) * Y * tilt, cy = Math.sin(rot) * X + Math.cos(rot) * Y * tilt; const i = Math.round((cx / (R * 1.2) * .5 + .5) * gw), j = Math.round((cy / (R * 1.2) * .5 + .5) * gh); if (i < 0 || j < 0 || i >= gw || j >= gh) return; const o = (j * gw + i) * 3; acc[o] += col[0] * I; acc[o + 1] += col[1] * I; acc[o + 2] += col[2] * I; };
  const n = Math.round(gw * gh * 2.2), dust = new Float32Array(gw * gh);
  const pix = (X, Y) => { const cx = Math.cos(rot) * X - Math.sin(rot) * Y * tilt, cy = Math.sin(rot) * X + Math.cos(rot) * Y * tilt; const i = Math.round((cx / (R * 1.2) * .5 + .5) * gw), j = Math.round((cy / (R * 1.2) * .5 + .5) * gh); return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i; };
  for (let i = 0; i < n; i++) {
    const kind = r();
    if (kind < .1) { const rr = Math.abs(gauss(r)) * R * .12, a = r() * 6.283; put(Math.cos(a) * rr, Math.sin(a) * rr * .9, core, .6); continue; }
    if (kind < .45) { const rr = -Math.log(1 - r() * .98) * R * .22, a = r() * 6.283; put(Math.cos(a) * rr, Math.sin(a) * rr, mix(arm, core, .5), .35); continue; }
    const t = Math.pow(r(), .75), rr = R * (.1 + t * .9), k = r() < .5 ? 0 : 1, th = Math.log(rr / (R * .1)) / .3 + k * Math.PI + gauss(r) * (.5 - t * .2);
    const X = Math.cos(th) * rr + gauss(r) * R * .025, Y = Math.sin(th) * rr + gauss(r) * R * .025;
    const col = r() < .22 ? young : mix(arm, core, Math.exp(-t * 3.5)); put(X, Y, col, (.5 + r() * .5) * (1 - t * .5));
    if (r() < .35) { const td = th - .22, q = pix(Math.cos(td) * rr, Math.sin(td) * rr); if (q >= 0) dust[q] += 1; }
  }
  // the dust: a blurred map that dims the light just inside each arm
  { let dm = 0; for (let i = 0; i < dust.length; i++) if (dust[i] > dm) dm = dust[i];
    const b = new Float32Array(dust.length), rad = 2; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let s = 0, m = 0; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const ii = i + x, jj = j + y; if (ii >= 0 && jj >= 0 && ii < gw && jj < gh) { s += dust[jj * gw + ii]; m++; } } b[j * gw + i] = s / m; }
    for (let i = 0; i < gw * gh; i++) { const f = 1 - .75 * clamp(b[i] / (dm * .12), 0, 1); acc[i * 3] *= f; acc[i * 3 + 1] *= f; acc[i * 3 + 2] *= f; } }
  // dust lanes: subtract along the inner edge of the arms
  const cv = mk(gw, gh), g = cv.getContext('2d'), im = g.createImageData(gw, gh), d = im.data;
  const srt = Float32Array.from(acc.filter(v => v > 0)).sort(); const mx = srt[Math.floor(srt.length * .985)] || 1;
  const ex = 1.4 / mx;
  for (let i = 0, o = 0; i < gw * gh; i++, o += 4) { const R2 = 1 - Math.exp(-acc[i * 3] * ex), G = 1 - Math.exp(-acc[i * 3 + 1] * ex), B = 1 - Math.exp(-acc[i * 3 + 2] * ex); d[o] = R2 * 255; d[o + 1] = G * 255; d[o + 2] = B * 255; d[o + 3] = 255; }
  g.putImageData(im, 0, 0);
  c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(blurred(cv, 2), x0 - R * 1.2, y0 - R * 1.2, R * 2.4, R * 2.4); c.globalAlpha = .7; c.drawImage(cv, x0 - R * 1.2, y0 - R * 1.2, R * 2.4, R * 2.4); c.restore();
  glow(c, x0, y0, R * .55, core, .35); glow(c, x0, y0, R * .1, [255, 250, 240], .6);
};
// 事象の地平線: deep space, faint gas, and the black hole itself
PL.horizon = A => {
  const { W, H, P } = A, N = A.N, h = P.h;
  spaceGrad(A);
  const c1 = okRgb(.5, .12, h + 20);
  field(A, 0, 0, W, H, .3, (u, v, out) => { const x = u / W * 1.8, y = v / W * 1.8, a = N.warp(x, y, 5, 1.8); out[0] = c1[0]; out[1] = c1[1]; out[2] = c1[2]; out[3] = sstep(.1, .8, a) * .25; }, 'lighter');
  stars(A, { dense: 1.3 }); milkyWay(A, { ang: isL(A) ? -20 : -60, x: W * .35, y: H * .5, w: H * .08, a: .6 });
  const [bx, by, bR] = bhAt(W, H, A.o); blackHole(A, bx, by, bR * .55);
};

// 雪の森: snowy hills under the stars, far white peaks, pines laden with snow, a cabin with lit windows and its smoke
PL.forest = A => {
  const { c, W, H, P, N } = A, hy = H * .6;
  skyGrad(A, hy, .9); milkyWay(A, { ang: isL(A) ? -26 : -64, x: W * .45, y: H * .27, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  mountains(A, { seed: 'f1', y: hy, amp: H * .16, scale: W * .45, fog: .4, snow: 1.2, bot: hy + H * .05, res: .5, footDark: .15 });
  const snow = P.C(.8, .03, 30), snowSh = P.C(.3, .06, -10), L = [-.7, .55, .3], snowSoft = mix(P.C(.86, .025, 30), [255, 255, 255], .2);
  terrain(A, { hy: hy + H * .03, eye: 3, f: W * .55, z0: 1.5, z1: 260, h: (x, z) => N.fbm(x * .03, z * .03, 4) * 5 + N.fbm(x * .2, z * .2, 3) * .25, fog: P.haze, fogK: .008, res: .5, top: hy - H * .05,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1); return mix(snowSh, snow, Math.pow(l, 1.4)); } });
  const r = rng(A.id + 'fp'), far = [], tree = P.C(.2, .04, -10);
  sil(A, g => { for (let i = 0; i < (isL(A) ? 70 : 42); i++) { const x = r() * W, z = r(); spruce(g, r, x, hy + H * .075 + N.fbm(x / 300, 2, 2) * H * .02 + z * H * .03, H * (.03 + z * .05), far); } },
    { col: mix(tree, P.haze, .35), rim: [2, 1], rimCol: P.C(.6, .05, 20), rimA: .35, grain: .3 });
  snowOn(A, far, mix(snowSoft, P.haze, .3), .55);
  // the cabin, seen from a corner: a gable end towards us, the long wall going back, the roof deep in snow (its near slope in the
  // moonlight, the far one in shade), two lit windows, smoke
  const cx = W * (isL(A) ? .62 : .56), cb = H * .8, cw = W * (isL(A) ? .05 : .09), d = cw * .9, rise = cw * .2;
  const wallF = P.C(.15, .03, 30), wallS = P.C(.08, .025, 15);
  sil(A, g => { g.beginPath(); g.moveTo(cx - cw / 2, cb); g.lineTo(cx - cw / 2, cb - cw * .5); g.lineTo(cx, cb - cw * .85); g.lineTo(cx + cw / 2, cb - cw * .5); g.lineTo(cx + cw / 2, cb); g.fill(); },
    { col: wallF, grain: .5, shade: g => { for (let i = 0; i < 12; i++) { g.fillStyle = rgba(P.C(.04, .02), .4); g.fillRect(cx - cw / 2, cb - i * cw * .07, cw, cw * .014); } } });
  sil(A, g => { g.beginPath(); g.moveTo(cx + cw / 2, cb); g.lineTo(cx + cw / 2 + d, cb - rise); g.lineTo(cx + cw / 2 + d, cb - rise - cw * .5); g.lineTo(cx + cw / 2, cb - cw * .5); g.fill(); g.fillRect(cx + cw / 2 + d * .55, cb - rise * .55 - cw * 1.1, cw * .1, cw * .4); },
    { col: wallS, grain: .5, shade: g => { for (let i = 0; i < 12; i++) { g.fillStyle = rgba(P.C(.03, .02), .45); g.beginPath(); g.moveTo(cx + cw / 2, cb - i * cw * .045); g.lineTo(cx + cw / 2 + d, cb - rise - i * cw * .045); g.lineTo(cx + cw / 2 + d, cb - rise - i * cw * .045 - cw * .01); g.lineTo(cx + cw / 2, cb - i * cw * .045 - cw * .01); g.fill(); } } });
  windows(A, [[cx - cw * .2, cb - cw * .38, cw * .16, cw * .15, P.warm, .95], [cx + cw / 2 + d * .3, cb - rise * .3 - cw * .36, cw * .13, cw * .14, P.warm, .85], [cx + cw / 2 + d * .65, cb - rise * .65 - cw * .36, cw * .13, cw * .14, P.warm, .7]]);
  // the roof: the near slope over the long wall (lit), its snow overhanging the gable
  const ov = cw * .1, sx0 = cx - ov, sy0 = cb - cw * .88;
  sil(A, g => { g.beginPath(); g.moveTo(sx0 - cw * .02, sy0); g.lineTo(sx0 + d + ov, sy0 - rise); g.lineTo(cx + cw / 2 + d + ov * 1.4, cb - rise - cw * .46); g.quadraticCurveTo(cx + cw / 2 + d * .5, cb - rise * .5 - cw * .4, cx + cw / 2 + ov, cb - cw * .44); g.lineTo(cx - ov * .2, sy0 + cw * .06); g.closePath(); g.fill(); },
    { grad: [sy0 - rise, cb - cw * .4, [[0, snow], [1, mix(snow, snowSh, .35)]]], rim: [2, 3], rimCol: [255, 255, 255], rimA: .45, grain: .25, soft: 1.1 });
  sil(A, g => { g.beginPath(); g.moveTo(cx - cw * .62, cb - cw * .44); g.lineTo(cx, cb - cw * .9); g.lineTo(cx + cw * .1, cb - cw * .84); g.lineTo(cx - cw * .5, cb - cw * .42); g.closePath(); g.fill(); },
    { col: mix(snowSh, snow, .45), grain: .25, soft: 1 });
  glow(c, cx, cb - cw * .3, cw * 2.2, P.warm, .14);
  const chx = cx + cw / 2 + d * .6, chy = cb - rise * .55 - cw * 1.1;
  field(A, chx - cw * .3, chy - cw * 1.9, cw * 1.4, cw * 1.9, .5, (u, v, out) => { const t = 1 - (v - (chy - cw * 1.9)) / (cw * 1.9), x0 = chx + t * cw * .6 + N.fbm(t * 3, 4, 2) * cw * .15, dd = Math.abs(u - x0) / (cw * (.05 + t * .25)); out[0] = out[1] = out[2] = 200; out[3] = Math.exp(-dd * dd) * (1 - t) * .22 * (.6 + .4 * N.fbm(u / 20, v / 20, 3)); });
  const near = [];
  sil(A, g => { for (let i = 0; i < (isL(A) ? 9 : 6); i++) { const left = i % 2 === 0, x = left ? -W * .04 + r() * W * .24 : W * (.84 + r() * .2); spruce(g, r, x, H + 4, H * (.24 + r() * .16), near); } },
    { grad: [H * .5, H, [[0, P.C(.15, .04, -10)], [1, P.C(.06, .02)]]], rim: [3, 1], rimCol: P.C(.6, .05, 20), rimA: .4, grain: .35 });
  snowOn(A, near, snowSoft, .85);
};
// 峡谷: mesas and buttes cut in layers of rock, seen from a rim under the moon
PL.canyon = A => {
  const { W, H, P, N } = A, hy = H * .5;
  skyGrad(A, hy, 1.1); milkyWay(A, { ang: isL(A) ? -24 : -62, x: W * .5, y: H * .25, w: H * .09, top: hy }); stars(A, { top: hy, fade: 1 });
  moon(A, W * (isL(A) ? .78 : .72), H * .17, Math.min(W, H) * .032, .9);
  const rockA = P.C(.32, .07, 35), rockB = P.C(.48, .08, 50), rockSh = P.C(.1, .04, 0), L = [-.6, .45, .5];
  // flat tops at a few levels (terraces), steep walls between: a stepped height field
  const hf = (x, z) => { const n = N.fbm(x * .006, z * .006, 5), s = n * 3.2 + 1.6, st = Math.floor(s), f = s - st, river = Math.exp(-((N.fbm(x * .004 + 7, z * .004, 3) / .07) ** 2));
    return (st + sstep(.8, .97, f)) * 12 - river * 20 + N.fbm(x * .06, z * .06, 3) * 1.2; };
  terrain(A, { hy, eye: 60, f: W * .5, z0: 8, z1: 1400, h: hf, fog: P.haze, fogK: .0018, res: .55, e: .3, ez: .004, dz: .004,
    col: (x, z, nx, nz, h) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1), flat = 1 / n, wall = sstep(.92, .6, flat);
      const band = .5 + .5 * Math.sin(h * 1.3 + N.fbm(x * .03, z * .03, 2) * 1.2);
      let col = mix(rockA, rockB, wall * band * .8 + (1 - wall) * .45); col = mix(rockSh, col, sstep(.02, .75, l)); return col; } });
};
// 氷河の海: icebergs on still dark water, a glacier wall and peaks behind
PL.glacier = A => {
  const { c, W, H, P, N } = A, hy = H * .6;
  skyGrad(A, hy, .9); milkyWay(A, { ang: isL(A) ? -20 : -62, x: W * .5, y: H * .27, w: H * .1, top: hy }); stars(A, { top: hy, fade: 1 });
  mountains(A, { seed: 'g1', y: hy - H * .02, amp: H * .17, scale: W * .5, fog: .35, snow: 2, bot: hy + 2, res: .5, footDark: .05 });
  // the glacier's face along the shore: a pale cliff with blue cracks
  field(A, 0, hy - H * .035, W, H * .036, .6, (u, v, out) => { const t = (v - (hy - H * .035)) / (H * .035), top = .15 + .35 * N.fbm(u / 60, 3, 3); if (t < top) return; const cr = N.fbm(u / 30, v / 30, 3); const col = mix(P.I(.8, .04), P.I(.5, .07), sstep(-.2, .6, cr)); out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = 1; });
  reflect(A, hy, { rip: .35, wave: .5 });
  // icebergs: lumpy ice cut at the waterline, lit from the left, each mirrored (blurred) in the water
  const r = rng(A.id + 'ib'), bergs = [], Ld = [-.7, -.5, .5].map(v => v / Math.hypot(.7, .5, .5));
  const iceRamp = l => mix(P.I(.3, .08), mix(P.I(.75, .06), P.I(.97, .02), sstep(.6, .95, l)), sstep(.08, .6, l));
  for (let i = 0; i < (isL(A) ? 6 : 4); i++) { const z = Math.pow(r(), .8), y = hy + 6 + z * (H - hy) * .6, w = W * (.03 + z * .11) * (.6 + r() * .8); bergs.push([W * (r() * 1.1 - .05), y, w, i]); }
  bergs.sort((a, b) => a[1] - b[1]).forEach(([x, y, w, i]) => {
    rock(A, x, y + w * .05, w, Ld.map((v, j) => j === 1 ? -v : v), 'ib' + i, null, { sq: .5, top: .1, bump: .3, ramp: l => iceRamp(l), alpha: .3 });
    rock(A, x, y + w * .05, w, Ld, 'ib' + i, null, { sq: .5, top: .1, bump: .3, ramp: l => iceRamp(l) });
  });
};
// 電波望遠鏡: a field of radio dishes all looking the same way, hills behind, red warning lights
PL.array = A => {
  const { c, W, H, P, N } = A, hy = H * .66;
  skyGrad(A, hy, 1); milkyWay(A, { ang: isL(A) ? -32 : -66, x: W * .5, y: H * .3, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  mountains(A, { seed: 'a1', y: hy, amp: H * .1, scale: W * .4, fog: .45, snow: .25, bot: hy + 3, res: .5 });
  const g0 = P.C(.26, .035, 30), g1 = P.C(.1, .025), Lt = [-.6, .5, .4];
  terrain(A, { hy: hy + 2, eye: 4, f: W * .5, z0: 2, z1: 500, h: (x, z) => N.fbm(x * .01, z * .01, 3) * 1.4 + N.fbm(x * .08, z * .08, 3) * .12, fog: P.haze, fogK: .005, res: .5, top: hy - 4,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * Lt[0] + Lt[1] - nz * Lt[2]) / n, 0, 1); return mix(g1, g0, clamp(Math.pow(l, 1.2) * .9 + N.fbm(x * .3, z * .3, 3) * .2, 0, 1)); } });
  // the dishes on a curving line across the plain, all turned to the same point of the sky (moonlit from the left)
  const nrm = [-.5, -.6, .62].map(v => v / Math.hypot(.5, .6, .62)), Ld = [-.75, -.35, .56].map(v => v / Math.hypot(.75, .35, .56));
  const cols = { dk: P.C(.07, .02), md: P.C(.3, .025, 20), lt: P.C(.78, .02, 40), fog: P.haze }, f = isL(A) ? W * .5 : H * .42, eye = 4, list = [], n = isL(A) ? 11 : 8;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), Z = 13 + t * t * 240, X = ((t - .5) * 90 + Math.sin(t * 3) * 12) * (isL(A) ? 1 : .5); void X; list.push([W * (isL(A) ? .14 + .74 * Math.pow(t, .75) : .22 + .62 * Math.pow(t, .75)), hy + 2 + eye / Z * f, 2.1 / Z * f, Z]); }
  list.sort((a, b) => b[3] - a[3]).forEach(([x, y, s, Z]) => {
    const fog = clamp(1 - Math.exp(-Z * .005), 0, .85), cy = y - s * 1.3;
    sil(A, g => { g.beginPath(); g.moveTo(x - s * .22, y); g.lineTo(x - s * .09, y - s * .95); g.lineTo(x + s * .09, y - s * .95); g.lineTo(x + s * .22, y); g.fill(); g.fillRect(x - s * .3, y - s * 1.1, s * .6, s * .17);
      g.beginPath(); g.moveTo(x - s * .28, y - s * 1.0); g.lineTo(x - s * .12, cy + s * .12); g.lineTo(x - s * .02, y - s * 1.0); g.fill(); },
      { grad: [y - s * 1.2, y, [[0, mix(P.C(.28, .02, 20), P.haze, fog)], [1, mix(P.C(.07, .02), P.haze, fog)]]], rim: [1.2, .4], rimCol: P.C(.6, .03, 30), rimA: .4, grain: .2, soft: .6 });
    dish(A, x, cy, s, nrm, Ld, cols, fog);
    glow(c, x + nrm[0] * s * .62, cy + nrm[1] * s * .62, s * .1, [255, 60, 50], .45 * (1 - fog));
  });
  [[.05, .9], [.96, .8]].forEach(([fx, k]) => { const mx = W * fx, my = hy + H * .02; sil(A, g => g.fillRect(mx - 1, my - H * .1 * k, 2, H * .1 * k), { col: P.C(.12, .02), grain: 0, soft: .5 }); glow(c, mx, my - H * .1 * k, 14, [255, 60, 50], .9); });
};
// 南の島: palms on a beach, the sea under the moon, glowing waves at the shore
PL.island = A => {
  const { c, W, H, P, N } = A, hy = H * .6;
  skyGrad(A, hy, 1.1); milkyWay(A, { ang: isL(A) ? -18 : -60, x: W * .55, y: H * .28, w: H * .09, top: hy }); stars(A, { top: hy, fade: 1 });
  const mx = W * (isL(A) ? .62 : .6), my = H * (isL(A) ? .24 : .2);
  moon(A, mx, my, Math.min(W, H) * .04, .2);
  reflect(A, hy, { stretch: 1.3, rip: 1 });
  glints(A, hy, mx, [255, 246, 222], { w: 24, wz: W * .08, n: 700 });
  const by = x => H * .84 - Math.sin(x / W * Math.PI * .9) * H * .08 + N.fbm(x / 200, 3, 3) * H * .01;
  // the sea's edge: shallow water over sand (lighter, glowing faintly), then the wet sand that mirrors the moon, then dry sand
  const sea = okRgb(.55, .1, P.h), foam = okRgb(.88, .15, P.h);
  field(A, 0, H * .66, W, H * .34, .6, (u, v, out) => {
    const e = by(u), d = (v - e) / (H * .02);
    if (d < -3) { const sh = sstep(-3, -.2, d); out[0] = sea[0]; out[1] = sea[1]; out[2] = sea[2]; out[3] = sh * .25 * (.6 + .4 * N.fbm(u / 40, v / 8, 3)); return; }
    const rip = N.fbm(u / 160 + N.fbm(u / 400, v / 60, 2), (v - e) / 6, 4), dry = sstep(.5, 3.2, d + rip * .8), z = (v - H * .66) / (H * .34);
    let col = mix(P.C(.32, .035, 40), mix(P.C(.5, .03, 50), [196, 186, 165], .25), .4 + .3 * sstep(-.3, .5, rip));
    col = mix(col, P.C(.12, .04, -5), (1 - dry) * .7);
    const glint = (1 - dry) * Math.exp(-((u - mx) ** 2) / (W * W * .004)) * .6; col = mix(col, [255, 246, 222], glint * (.5 + .5 * N.fbm(u / 6, v / 3, 2)));
    col = mix(col, P.dark, z * .45);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = clamp((d + 3) * 2, 0, 1);
  });
  // the glowing surf: blue light where the waves break, in broken streaks, softly bloomed
  const S = mk(A.cv.width, A.cv.height), sg = S.getContext('2d'); { const im = sg.createImageData(S.width, S.height), dd = im.data, k = A.k, y0 = Math.floor(H * .7 * k);
    for (let j = y0; j < S.height; j++) for (let i = 0; i < S.width; i++) { const u = i / k, v = j / k, e = by(u), dv = v - e; if (dv < -H * .05 || dv > H * .01) continue;
      const w1 = Math.exp(-(((dv + H * .006) / (H * .005)) ** 2)), w2 = Math.exp(-(((dv + H * .03 + N.fbm(u / 80, 5, 2) * H * .006) / (H * .003)) ** 2)) * .55, br = sstep(-.6, .45, N.fbm(u / 90, dv / 10 + 3, 4)) * (.55 + .45 * N.n2(u / 7, dv / 2));
      const a = clamp((w1 + w2) * br, 0, 1); if (a < .01) continue; const q = (j * S.width + i) * 4; dd[q] = foam[0]; dd[q + 1] = foam[1]; dd[q + 2] = foam[2]; dd[q + 3] = a * 255; }
    sg.putImageData(im, 0, 0); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .9; c.drawImage(blurred(S, 14 * A.k), 0, 0); c.globalAlpha = .7; c.drawImage(blurred(S, 3 * A.k), 0, 0); c.globalAlpha = .5; c.drawImage(S, 0, 0); c.restore();
  // palms: curved trunks with rings, drooping fronds of leaflets; edges lit by the moon
  const r = rng(A.id + 'pm');
  const palm = (g, x, y, h, lean) => {
    const tx = x + lean * h, ty = y - h;
    g.beginPath(); g.moveTo(x - h * .03, y); g.quadraticCurveTo(x + lean * h * .2, y - h * .6, tx - h * .012, ty); g.lineTo(tx + h * .012, ty); g.quadraticCurveTo(x + lean * h * .2 + h * .03, y - h * .6, x + h * .03, y); g.fill();
    for (let k = 0; k < 12; k++) {
      const a = -Math.PI / 2 + (k - 5.5) * .34 + (r() - .5) * .15, len = h * (.34 + r() * .18), droop = len * (.35 + r() * .3);
      const pt = t => [tx + Math.cos(a) * len * t, ty + Math.sin(a) * len * t * .55 + droop * t * t];
      g.lineWidth = Math.max(1, h * .006); g.beginPath(); g.moveTo(tx, ty); for (let i = 1; i <= 16; i++) { const [px, py] = pt(i / 16); g.lineTo(px, py); } g.stroke();
      for (let i = 1; i <= 18; i++) { const t = i / 18, [px, py] = pt(t), [qx, qy] = pt(t - 1 / 18), ang = Math.atan2(py - qy, px - qx), ll = len * .17 * Math.sin(Math.PI * Math.min(1, t * 1.12)) + 1;
        [1, -1].forEach(sd => { const la = ang + sd * (1.05 + r() * .2) + .35; g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.lineTo(px + Math.cos(la) * ll, py + Math.sin(la) * ll + ll * .45); g.fill(); }); }
    }
    g.beginPath(); g.arc(tx, ty + h * .01, h * .025, 0, 6.283); g.fill();
  };
  sil(A, g => { const ph = isL(A) ? H : H * .62; palm(g, W * (isL(A) ? .1 : .08), by(W * .1) + H * .03, ph * .48, .16); palm(g, W * (isL(A) ? .2 : .24), by(W * .2) + H * .04, ph * .36, .22); palm(g, W * (isL(A) ? .92 : .9), by(W * .92) + H * .04, ph * .42, -.2); },
    { grad: [H * .2, H, [[0, P.C(.09, .025)], [1, P.C(.05, .02)]]], rim: [-2.5, 2], rimCol: P.C(.7, .06, 40), rimA: .55, grain: .3, soft: .9 });
};
// 草原: rolling grass hills, a lone tree, tall grass close by (fireflies are the moving layer)
PL.meadow = A => {
  const { c, W, H, P, N } = A, hy = H * .62;
  skyGrad(A, hy, 1); milkyWay(A, { ang: isL(A) ? -22 : -62, x: W * .5, y: H * .28, w: H * (isL(A) ? .1 : .07), top: hy }); stars(A, { top: hy, fade: 1 });
  moon(A, W * (isL(A) ? .2 : .25), H * .16, Math.min(W, H) * .028, .7);
  // far wooded hills, mist lying in the hollows, near hills of grass lit by the moon from the left
  mountains(A, { seed: 'mh', y: hy, amp: H * .05, scale: W * .35, fog: .6, snow: 0, bot: hy + H * .04, res: .5, footDark: .1, rock: P.land2, rockLit: P.C(.24, .05, -20) });
  const g0 = P.C(.42, .075, -25), g1 = P.C(.12, .045, -20), L = [-.7, .55, .35];
  terrain(A, { hy: hy + H * .01, eye: 4, f: W * .5, z0: 2, z1: 600, h: (x, z) => N.fbm(x * .009, z * .009, 4) * 14 - 2 + N.fbm(x * .05, z * .05, 3) * .6, fog: mix(P.haze, P.C(.5, .05, 20), .3), fogK: .004, res: .5, top: hy - H * .06,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1); return mix(g1, g0, Math.pow(l, 1.6) * (.8 + .35 * N.fbm(x * .2, z * .2, 3))); } });
  field(A, 0, hy - H * .02, W, H * .2, .35, (u, v, out) => { const t = (v - (hy - H * .02)) / (H * .2), m = sstep(-.1, .6, N.fbm(u / 300, v / 40, 4)) * Math.sin(Math.PI * t), col = P.C(.62, .05, 30); out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = m * .3; });
  // a farmhouse far off with one lit window, the lone tree on the rise
  const fx = W * (isL(A) ? .32 : .2), fy = hy + H * .04;
  sil(A, g => { g.fillRect(fx, fy - H * .012, W * .018, H * .013); g.beginPath(); g.moveTo(fx - W * .002, fy - H * .012); g.lineTo(fx + W * .009, fy - H * .022); g.lineTo(fx + W * .02, fy - H * .012); g.fill(); }, { col: P.C(.1, .03, -10), grain: 0, soft: .5 });
  windows(A, [[fx + W * .004, fy - H * .008, W * .003, H * .004, P.warm, .9]]);
  const tx = W * (isL(A) ? .7 : .66), ty = hy + H * .07;
  sil(A, g => tree2(g, rng(A.id + 'tr'), tx, ty, H * .24), { col: P.C(.06, .025, -20), rim: [3, 2], rimCol: P.C(.55, .06, 10), rimA: .45, grain: .3, soft: .9 });
  // tall grass in front
  const r = rng(A.id + 'gs');
  sil(A, g => { for (let i = 0; i < (isL(A) ? 1800 : 1100); i++) { const x = r() * W, h = H * (.02 + r() * r() * .12), b = H + 3 - r() * H * .03, lean = (r() - .5) * h * .5, w = .8 + r() * 2;
    g.beginPath(); g.moveTo(x - w, b); g.quadraticCurveTo(x + lean * .3, b - h * .6, x + lean, b - h); g.quadraticCurveTo(x + lean * .3 + w * .3, b - h * .6, x + w, b); g.fill(); } },
    { grad: [H * .85, H, [[0, P.C(.12, .04, -25)], [1, P.C(.04, .02)]]], rim: [3, 2], rimCol: P.C(.5, .06, -10), rimA: .4, grain: .2, soft: .7 });
};
// a lumpy rock in space: a bumpy outline, lit from one side with craters from noise
function rock(A, x, y, R, Ld, seed, col, o) {
  o = o || {}; const N = Noise(A.id + seed), [lx, ly, lz] = Ld, sq = o.sq || 1, top = o.top == null ? 9 : o.top;
  field(A, x - R * 1.4, y - R * 1.4 * sq, R * 2.8, R * 2.8 * sq, 1, (u, v, out) => {
    const dx = (u - x) / R, dy = (v - y) / R / sq; if (dy > top) return; const a = Math.atan2(dy, dx), rad = 1 + .22 * N.fbm(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 4), d = Math.hypot(dx, dy) / rad; if (d > 1) return;
    const nz = Math.sqrt(1 - d * d), e = .02, bump = (p, q) => N.ridged(p * 3, q * 3, 4) * .25 + N.fbm(p * 8, q * 8, 3) * .1;
    const bx = (bump(dx + e, dy) - bump(dx - e, dy)) / (2 * e), by = (bump(dx, dy + e) - bump(dx, dy - e)) / (2 * e);
    let nx = dx / rad - bx * (o.bump == null ? .4 : o.bump), ny = dy / rad - by * (o.bump == null ? .4 : o.bump), nn = Math.hypot(nx, ny, nz); nx /= nn; ny /= nn;
    const l = clamp(nx * lx + ny * ly + nz / nn * lz, 0, 1), k = .05 + Math.pow(l, 1.2) * .95;
    if (o.ramp) { const cc = o.ramp(l, dx, dy); out[0] = cc[0]; out[1] = cc[1]; out[2] = cc[2]; }
    else { out[0] = col[0] * k; out[1] = col[1] * k; out[2] = col[2] * k; }
    out[3] = clamp((1 - d) * R * A.k * 2, 0, 1) * (o.alpha == null ? 1 : o.alpha);
  });
}
// 小惑星帯: tumbling rocks of many sizes, a haze of dust lit by a far sun
PL.asteroid = A => {
  const { c, W, H, P, N } = A;
  spaceGrad(A); stars(A, { dense: 1.1 }); milkyWay(A, { ang: isL(A) ? -30 : -60, x: W * .5, y: H * .5, w: H * .08, a: .5 });
  const sx = W * (isL(A) ? .9 : .85), sy = H * .14;
  glow(c, sx, sy, W * .6, P.C(.7, .1, 50), .14); glow(c, sx, sy, W * .08, [255, 240, 220], .7); glow(c, sx, sy, 14, [255, 255, 255], 1);
  field(A, 0, 0, W, H, .25, (u, v, out) => { const d = N.warp(u / 500, v / 300, 4, 1.4), b = Math.exp(-(((v - H * .55 + (u - W / 2) * .25) / (H * .3)) ** 2)); const col = P.C(.6, .06, 40); out[0] = col[0]; out[1] = col[1]; out[2] = col[2]; out[3] = sstep(-.2, .7, d) * b * .22; }, 'lighter');
  const Ld = [.82, -.42, .3].map(v => v / Math.hypot(.82, .42, .3)), r = rng(A.id + 'as'), rk = P.C(.55, .03, 40), list = [];
  for (let i = 0; i < 30; i++) { const z = Math.pow(r(), 2.5); list.push([W * r(), H * (.3 + r() * .55) - (r() * W - W / 2) * .2, 4 + z * Math.min(W, H) * .16, i]); }
  list.sort((a, b) => a[2] - b[2]).forEach(([x, y, R, i]) => rock(A, x, y, R, Ld, 'a' + i, rk, { sq: .58 + (i * 37 % 10) / 28, bump: .3 }));
};
// 氷の衛星: a cracked plain of ice in front, a banded giant planet hanging in the sky
PL.icemoon = A => {
  const { c, W, H, P, N } = A, hy = H * .64;
  spaceGrad(A); stars(A, { top: hy, dense: 1.1 });
  const gx = W * (isL(A) ? .32 : .5), gy = H * (isL(A) ? .32 : .3), gR = Math.min(W, H) * (isL(A) ? .26 : .3), PN = Noise(A.id + 'gp');
  const b1 = P.C(.7, .1, 30), b2 = P.C(.45, .12, 10), b3 = P.C(.85, .05, 60);
  sphere(A, gx, gy, gR, (lat, lon, X, Y) => { const v = Y * 11 + PN.warp(lon * 2, Y * 8, 4, .6) * .8; let col = mix(b1, b2, .5 + .5 * Math.sin(v * 2)); return mix(col, b3, sstep(.4, .95, Math.sin(v * 1.2 + 2)) * .5); },
    [.6, -.3, .74].map(v => v / Math.hypot(.6, .3, .74)), P.C(.7, .08, 40), { res: .9, tilt: .2, rot: -.25 });
  const ice = P.I(.72, .04), iceSh = P.I(.18, .06), vein = okRgb(.36, .07, 40), L = [.75, .4, .3];
  terrain(A, { hy, eye: 1.6, f: W * .55, z0: .8, z1: 600, h: (x, z) => N.fbm(x * .03, z * .03, 4) * 1.6 + N.ridged(x * .1, z * .1, 4) * .7, fog: P.I(.34, .05), fogK: .005, res: .6, e: .04, ez: .006,
    col: (x, z, nx, nz) => { const n = Math.hypot(nx, 1, nz), l = clamp((-nx * L[0] + L[1] - nz * L[2]) / n, 0, 1), cr = N.ridged(x * .15 + N.fbm(x * .02, z * .02, 2) * 2, z * .15, 4);
      const ln = Math.abs(N.fbm(x * .04 + 3, z * .04, 4)), ln2 = Math.abs(N.fbm(x * .09, z * .09 + 7, 3)); return mix(mix(mix(iceSh, ice, Math.pow(l, 1.8)), vein, (sstep(.035, .006, ln) * .75 + sstep(.025, .004, ln2) * .45) * (1 - clamp(z / 300, 0, .8)) * sstep(3, 30, z)), P.I(.9, .03), sstep(.8, .95, cr) * .25); } });
};
// 皆既日食: the black Moon over the Sun, its corona in streamers, red flames at the edge; the whole horizon in a twilight glow
PL.eclipse = A => {
  const { c, W, H, P, N } = A, hy = H * .72;
  skyGrad(A, hy, .6); stars(A, { top: hy, fade: 1, dense: .5 });
  c.fillStyle = vgrad(c, hy - H * .25, hy, [[0, P.C(.6, .12, 50), 0], [.7, P.C(.55, .12, 45), .18], [1, P.C(.7, .13, 60), .45]]); c.fillRect(0, hy - H * .25, W, H * .25);
  const x = W * (isL(A) ? .5 : .5), y = H * (isL(A) ? .32 : .3), R = Math.min(W, H) * (isL(A) ? .07 : .09);
  const cor = mix(okRgb(.92, .04, P.h + 30), [255, 255, 255], .4);
  field(A, x - R * 7, y - R * 7, R * 14, R * 14, .7, (u, v, out) => {
    const dx = u - x, dy = v - y, d = Math.hypot(dx, dy) / R; if (d < .98) return; const a = Math.atan2(dy, dx);
    const str = .5 + .5 * sstep(-.3, .6, N.fbm(Math.cos(a) * 3, Math.sin(a) * 3 + d * .15, 5)), fall = Math.pow(1 / d, 3.2) * (.6 + 1.2 * str * Math.pow(Math.abs(Math.cos(a)), .6));
    out[0] = cor[0]; out[1] = cor[1]; out[2] = cor[2]; out[3] = clamp(fall * 1.3, 0, 1);
  }, 'lighter');
  glow(c, x, y, R * 3, cor, .5);
  // flames at the limb
  field(A, x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6, 1.5, (u, v, out) => { const d = Math.hypot(u - x, v - y) / R; if (d < 1 || d > 1.12) return; const a = Math.atan2(v - y, u - x), f = sstep(.45, .8, N.fbm(Math.cos(a) * 6, Math.sin(a) * 6 + d * 4, 4)); out[0] = 255; out[1] = 80; out[2] = 110; out[3] = f * (1 - (d - 1) / .12); }, 'lighter');
  c.fillStyle = '#030206'; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill();
  glow(c, x - R * .72, y - R * .7, R * .9, [255, 255, 255], .9);
  // the land: far hills against the glow all round the horizon, a wide plain lit only by that glow (from far off: its slopes that
  // face away from us catch it)
  const tw = P.C(.55, .12, 45);
  mountains(A, { seed: 'eh', y: hy + H * .005, amp: H * .045, scale: W * .3, fog: .45, snow: 0, bot: hy + H * .12, res: .5, footDark: .2, rock: P.C(.08, .03), rockLit: mix(P.C(.2, .05, 30), tw, .3), fogc: mix(P.haze, tw, .4) });
  terrain(A, { hy: hy + H * .02, eye: 2.5, f: W * .5, z0: 1.5, z1: 900, h: (x, z) => N.fbm(x * .01, z * .01, 4) * 3 + N.fbm(x * .08, z * .08, 3) * .3, fog: mix(P.haze, tw, .35), fogK: .004, res: .5, top: hy,
    col: (x, z, nx, nz) => mix(P.C(.05, .02), mix(P.C(.22, .05, 30), tw, .25), clamp(.25 + nz * 2.2 + N.fbm(x * .2, z * .2, 3) * .25, 0, 1)) });
};
// 二つの太陽: a strange land at dusk, two suns low over the rim, stone spires catching their light
PL.twin = A => {
  const { c, W, H, P, N } = A, hy = H * .64;
  skyGrad(A, hy, 2); stars(A, { top: hy * .8, fade: 1, dense: .6 });
  const s1 = [W * (isL(A) ? .6 : .55), hy - H * .03], s2 = [W * (isL(A) ? .7 : .72), hy - H * .1], c1 = okRgb(.88, .12, P.h + 40), c2 = okRgb(.8, .14, P.h - 40);
  c.fillStyle = vgrad(c, hy - H * .4, hy, [[0, c1, 0], [1, c1, .28]]); c.fillRect(0, hy - H * .4, W, H * .4);
  glow(c, s1[0], s1[1], W * .5, c1, .3); glow(c, s1[0], s1[1], H * .03, [255, 250, 235], 1);
  glow(c, s2[0], s2[1], W * .35, c2, .28); glow(c, s2[0], s2[1], H * .02, [255, 245, 240], 1);
  // a far range of pinnacles, their right faces catching the suns; the plain in front
  mountains(A, { seed: 'tw', y: hy + H * .01, amp: H * .13, scale: W * .22, fog: .35, snow: 0, bot: hy + 6, res: .5, light: -1.2, rock: P.C(.12, .04), rockLit: mix(c1, P.C(.4, .07, 40), .45), fogc: mix(P.haze, c1, .35), footDark: .2 });
  const g0 = mix(P.C(.34, .06, 40), c1, .15), g1 = P.C(.1, .04);
  terrain(A, { hy: hy + 4, eye: 3, f: W * .5, z0: 2, z1: 500, h: (x, z) => N.fbm(x * .015, z * .015, 4) * 3 + N.ridged(x * .06, z * .06, 3) * .5, fog: mix(P.haze, c1, .3), fogK: .007, res: .45, top: hy,
    col: (x, z, nx) => mix(g1, g0, clamp(.35 - nx * 2.5 + N.fbm(x * .2, z * .2, 3) * .3, 0, 1)) });
};
// 星団: a young cluster of blue-white stars in wisps of reflected light
PL.cluster = A => {
  const { c, W, H, P, N } = A;
  spaceGrad(A); stars(A, { dense: 1.6 }); milkyWay(A, { ang: isL(A) ? -20 : -60, x: W * .5, y: H * .5, w: H * .12, a: .7, dense: 1.5 });
  const cx = W * .52, cy = H * .45, blue = okRgb(.72, .12, P.h), r = rng(A.id + 'cl');
  field(A, 0, 0, W, H, .4, (u, v, out) => { const x = u / W * 2, y = v / W * 2, s = N.warp(x + y * .6, y * .7, 4, 1.2), d = Math.exp(-(((u - cx) / (W * .3)) ** 2) - (((v - cy) / (H * .35)) ** 2)), st = N.fbm(x * 2 + s, y * 7, 3);
    out[0] = blue[0]; out[1] = blue[1]; out[2] = blue[2]; out[3] = clamp((sstep(-.2, .6, s) * .55 + sstep(.1, .6, st) * .2) * d * .9, 0, 1); }, 'lighter');
  { const cc = A.c; cc.save(); cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = .3; cc.drawImage(blurred(A.cv, 10 * A.k), 0, 0); cc.restore(); }
  for (let i = 0; i < 26; i++) { const x = cx + gauss(r) * W * .14, y = cy + gauss(r) * H * .16, z = Math.pow(r(), 1.5), col = mix([200, 220, 255], [255, 255, 255], r() * .5);
    glow(c, x, y, 20 + z * 90, blue, .35 * (.4 + z)); glow(c, x, y, 3 + z * 7, col, 1);
    if (z > .5) bloom(A, g => { [[1, 0], [0, 1]].forEach(([a]) => { g.save(); g.translate(x, y); g.scale(a ? 1 : .025, a ? .025 : 1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30 + z * 50); gr.addColorStop(0, rgba(col, .7)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30 + z * 50, 0, 6.283); g.fill(); g.restore(); }); }, 2, .5, true); }
};
// 嵐の惑星: a giant planet close by, its bands torn into a huge spinning storm; two small moons
PL.storm = A => {
  const { W, H, P } = A;
  spaceGrad(A); stars(A, { dense: 1.1 });
  const x = W * (isL(A) ? .32 : .4), y = H * (isL(A) ? .82 : .78), R = Math.min(W, H) * (isL(A) ? .75 : .7), PN = Noise(A.id + 'st');
  const b1 = P.C(.72, .1, 40), b2 = P.C(.45, .13, 15), b3 = P.C(.88, .05, 70), eye = P.C(.5, .16, -20);
  const sLon = .35, sLat = .32;
  sphere(A, x, y, R, (lat, lon, X, Y) => {
    // the storm: the bands are wound round its eye
    let dl = lon - sLon, dt = lat - sLat; const d = Math.hypot(dl * 1.6, dt * 2.6), sw = Math.exp(-d * 6) * 5.5, ca = Math.cos(sw), sa = Math.sin(sw);
    const ul = dl * ca - dt * sa, ut = dl * sa + dt * ca; lon = sLon + ul; lat = sLat + ut;
    const v = Math.sin(lat) * 14 + PN.warp(lon * 2.2, lat * 9, 5, .8) * 1.1; let col = mix(b1, b2, .5 + .5 * Math.sin(v * 1.8)); col = mix(col, b3, sstep(.4, .95, Math.sin(v * 1.1 + 1)) * .5);
    return mix(col, eye, Math.exp(-d * 9) * .8);
  }, [.55, -.55, .63].map(v => v / Math.hypot(.55, .55, .63)), P.C(.75, .08, 40), { res: .55, tilt: .1, rot: .3 });
  sphere(A, W * (isL(A) ? .82 : .78), H * .18, Math.min(W, H) * .035, () => [200, 196, 190], [.55, -.55, .63].map(v => v / Math.hypot(.55, .55, .63)), null, { res: 1.5 });
  sphere(A, W * (isL(A) ? .68 : .62), H * .3, Math.min(W, H) * .015, () => [210, 190, 160], [.55, -.55, .63].map(v => v / Math.hypot(.55, .55, .63)), null, { res: 2 });
};

// ---------------------------------------------------------------- paint
function paint(spec, o, k) {
  const [W, H] = DIM[o], cv = mk(W * k, H * k), c = cv.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const A = { cv, c, W, H, k, o, id: spec.id + o, P: pal(spec), N: Noise(spec.id), r: rng(spec.id + o), spec };
  (PL[spec.p] || PL.obs)(A);
  dither(A);
  return cv;
}
// where the moving layer (skins.js) puts things, in the painting's units: the eclipse's Sun, the island's surf line, the storm's night side
function anchors(p, o) {
  const [W, H] = DIM[o], l = o === 'l', M = Math.min(W, H);
  if (p === 'eclipse') return { sun: [W * .5, H * (l ? .32 : .3), M * (l ? .07 : .09)] };
  if (p === 'island') return { shore: x => H * .84 - Math.sin(x / W * Math.PI * .9) * H * .08 };
  if (p === 'storm') return { flash: l ? [[W * .1, H * .5], [W * .24, H * .74], [W * .4, H * .6], [W * .07, H * .86]] : [[W * .12, H * .56], [W * .3, H * .72], [W * .5, H * .62], [W * .2, H * .86]] };
  if (p === 'meadow') return { hy: H * .64 };
  return {};
}
// painting off the page's thread: the same file runs as a worker (OffscreenCanvas) when the browser has one, so painting a picture
// never makes the page stutter. BHArt.paintAsync(spec, o, k, kind) → Promise of a Blob (kind 'blob', webp) or an ImageBitmap;
// without workers (or if one fails) it paints on the page's thread when it is idle.
if (!DOC) {
  self.onmessage = e => { const { n, spec, o, k, kind } = e.data;
    try { const cv = paint(spec, o, k); if (kind === 'blob') cv.convertToBlob({ type: 'image/webp', quality: .92 }).then(b => self.postMessage({ n, blob: b }), err => self.postMessage({ n, err: String(err) }));
      else { const bm = cv.transferToImageBitmap(); self.postMessage({ n, bm }, [bm]); } }
    catch (err) { self.postMessage({ n, err: String(err) }); } };
  return;
}
const SRC = document.currentScript && document.currentScript.src;
let wk = null, wkBad = !SRC || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.convertToBlob, seq = 0;
const waits = {};
function onThread(spec, o, k, kind) {
  return new Promise(res => (window.requestIdleCallback || (f => setTimeout(f, 30)))(() => { const cv = paint(spec, o, k);
    if (kind === 'blob') cv.toBlob(b => res(b || null), 'image/webp', .92); else res(cv); }, { timeout: 500 }));
}
function paintAsync(spec, o, k, kind) {
  if (!wkBad && !wk) { try { wk = new Worker(SRC); wk.onmessage = e => { const w = waits[e.data.n]; if (!w) return; delete waits[e.data.n]; if (e.data.err) w.fail(); else w.res(e.data.blob || e.data.bm); };
    wk.onerror = () => { wkBad = true; wk = null; for (const n in waits) { const w = waits[n]; delete waits[n]; w.fail(); } }; } catch (e) { wkBad = true; } }
  if (wkBad || !wk) return onThread(spec, o, k, kind);
  return new Promise(res => { const n = ++seq; waits[n] = { res, fail: () => onThread(spec, o, k, kind).then(res) }; wk.postMessage({ n, spec, o, k, kind }); });
}
window.BHArt = { paint, paintAsync, bhAt, anchors, DIM, okRgb, hex, places: Object.keys(PL) };
})();
