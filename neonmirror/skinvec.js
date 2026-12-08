/* プリズマティカ — the pictures of its own skins, drawn with shapes (SVG): neon nights in the city.
   (2026-12-09 ユーザー「ビジュアルの方針としては最近ブラックホールでやってるのと同じ問題点がこちらにもあるので同様の方針でビジュアルをリッチに」:
   the same rules as ヴォイドスコープ's skins — crisp shapes at any size, a flat illustration done with care, never a bare stroked line
   used as a picture: layers that sink into the haze, every building with a lit face and a shaded side, rims of light where the neon
   falls, gradients instead of flat fills, windows as many small lit panes in a few warm and cool colours. The neon itself is what
   this game is about: every sign is a glass tube with its white-hot core, its coloured body and a real blurred glow (an SVG blur),
   and it lights the wall behind it and shines again in the wet street or the water.)
   Everything is in the picture's own units (1600×1000 sideways, 900×1600 upright; laid out as cover, from the bottom).
   API: NMArt.svg(spec, o, prefix) → '<svg …>'; spec = { id, p (place), hue, grey, fx }; NMArt.anchors(p, o); NMArt.DIM; NMArt.places */
(function () {
'use strict';
const DIM = { l: [1600, 1000], p: [900, 1600] };
const f1 = n => Math.round(n * 10) / 10;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
// OKLCH → hex (chroma lowered until it fits)
function O(L0, C0, h) {
  h = ((h % 360) + 360) % 360; const hr = h * Math.PI / 180;
  for (let c = C0; c >= 0; c -= .004) {
    const a = c * Math.cos(hr), b = c * Math.sin(hr);
    const l = (L0 + .3963377774 * a + .2158037573 * b) ** 3, m = (L0 - .1055613458 * a - .0638541728 * b) ** 3, s = (L0 - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (lin.every(v => v >= -.0005 && v <= 1.0005) || c <= .004) return '#' + lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
  }
  return '#888888';
}
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hx(a).map((v, i) => Math.round(lerp(v, hx(b)[i], t)).toString(16).padStart(2, '0')).join('');
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function N1(seed) {
  const r = rng(seed), T = Array.from({ length: 256 }, () => r() * 2 - 1);
  const n = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(T[i & 255], T[(i + 1) & 255], u); };
  return (x, oct) => { let s = 0, a = .5, f = 1, t = 0; for (let k = 0; k < (oct || 4); k++) { s += n(x * f + k * 17.3) * a; t += a; a *= .5; f *= 2.1; } return s / t; };
}

// the palette of a skin: the night in the skin's hue, the neon in four colours set round it (far apart, so a street is never one
// colour), the windows warm and cool
function pal(spec) {
  const h = spec.hue, k = spec.grey ? .3 : 1, C = (L, c, dh) => O(L, c * k, h + (dh || 0));
  const N = [O(.78, .2, h), O(.86, .15, h + 150), O(.84, .17, h - 75), O(.9, .14, h + 75)];
  if (spec.grey) N[0] = O(.92, .03, h);
  return { h, k, C, N,
    zen: C(.12, .045), mid: C(.17, .065, 10), low: C(.25, .09, 25), hz: C(.42, .13, 40),
    far: C(.27, .07, 18), mdl: C(.2, .055, 10), near: C(.14, .04), dark: C(.09, .025),
    warm: O(.88, .1, 78), warm2: O(.8, .13, 60), cool: O(.9, .05, 225), red: O(.64, .23, 25) };
}

// ---------------------------------------------------------------- a scene being built: defs and body
function Ctx(spec, o, q) {
  const [W, H] = DIM[o], Z = { spec, o, W, H, L: o === 'l', M: Math.min(W, H), r: rng(spec.id + o), P: pal(spec), q, n: 0, defs: [], b: [], tubes: [], blurs: {} };
  Z.id = () => q + (Z.n++).toString(36);
  Z.add = s => { Z.b.push(s); };
  Z.noise = seed => N1(spec.id + seed);
  Z.rr = seed => rng(spec.id + o + seed);
  return Z;
}
const stopsOf = st => st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null || a === 1 ? '' : ` stop-opacity="${f1(a * 1000) / 1000}"`}/>`).join('');
function lin(Z, st, x1, y1, x2, y2) { const id = Z.id(); Z.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}">${stopsOf(st)}</linearGradient>`); return `url(#${id})`; }
function rad(Z, st, cx, cy, r, sy) { const id = Z.id(); const tr = sy != null && sy !== 1 ? ` gradientTransform="translate(${f1(cx)} ${f1(cy)}) scale(1 ${sy}) translate(${f1(-cx)} ${f1(-cy)})"` : '';
  Z.defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"${tr}>${stopsOf(st)}</radialGradient>`); return `url(#${id})`; }
// a soft round light
function glow(Z, x, y, r, col, a, sy) {
  const f = rad(Z, [[0, col, a], [.2, col, a * .5], [.5, col, a * .15], [1, col, 0]], x, y, r, sy);
  return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(r * (sy || 1))}" fill="${f}"/>`;
}
const clip = (Z, inner) => { const id = Z.id(); Z.defs.push(`<clipPath id="${id}">${inner}</clipPath>`); return `url(#${id})`; };
// a gaussian blur (one per strength; the region is the whole picture and a margin)
function blur(Z, s) { const k = Math.round(s); if (Z.blurs[k]) return Z.blurs[k]; const id = Z.id();
  Z.defs.push(`<filter id="${id}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="${Z.W + 400}" height="${Z.H + 400}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${k}"/></filter>`); return (Z.blurs[k] = `url(#${id})`); }
const poly = pts => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z';
const rect = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const rrect = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}Q${f1(x + w)} ${f1(y)} ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}Q${f1(x + w)} ${f1(y + h)} ${f1(x + w - r)} ${f1(y + h)}H${f1(x + r)}Q${f1(x)} ${f1(y + h)} ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Z`; };
const dots = list => list.map(([x, y]) => `M${f1(x)} ${f1(y)}h0`).join('');
const sparkle = (x, y, s, k) => { k = k || .12; return `M${f1(x - s)} ${f1(y)}Q${f1(x - s * k)} ${f1(y - s * k)} ${f1(x)} ${f1(y - s)}Q${f1(x + s * k)} ${f1(y - s * k)} ${f1(x + s)} ${f1(y)}Q${f1(x + s * k)} ${f1(y + s * k)} ${f1(x)} ${f1(y + s)}Q${f1(x - s * k)} ${f1(y + s * k)} ${f1(x - s)} ${f1(y)}Z`; };
function smooth(pts, closed) {
  const n = pts.length, P = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2);
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; }
  return d + (closed ? 'Z' : '');
}

// ---------------------------------------------------------------- neon
// a neon tube along d (any path): queued, then drawn by lightUp() — its glow blurred twice (a wide soft halo, a tight bright one),
// its coloured glass and its white-hot core
function tube(Z, d, col, w, a) { Z.tubes.push([d, col, w, a == null ? 1 : a]); }
function lightUp(Z, o) {
  o = o || {}; const T = Z.tubes; if (!T.length) return ''; Z.tubes = [];
  const W0 = Math.max(...T.map(t => t[2])), byCol = {};
  T.forEach(([d, c, w, a]) => { const k = c + '|' + w + '|' + a; (byCol[k] = byCol[k] || { c, w, a, d: '' }).d += d; });
  const G = Object.values(byCol), sw = (k, op, extra) => G.map(g => `<path d="${g.d}" fill="none" stroke="${typeof k === 'function' ? k(g.c) : g.c}" stroke-width="${f1(g.w * op)}" stroke-opacity="${f1((extra || 1) * g.a * 100) / 100}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  let s = `<g filter="${blur(Z, W0 * (o.wide || 4.5))}" opacity="${o.halo == null ? .85 : o.halo}">${sw(null, 4)}</g>`;
  s += `<g filter="${blur(Z, W0 * 1.1)}">${sw(null, 2.2)}</g>`;
  s += sw(c => mix(c, '#ffffff', .15), 1) + sw(c => mix(c, '#ffffff', .82), .42);
  return s;
}
// pseudo-letters of a sign (strokes on a 3×4 grid, joined into letter-like shapes) and a few signs of the trade
// the letters of the signs: a small stroke font on a 2×3 grid (tubes are bent glass, so curves are smooth and corners round);
// the signs say real words, as neon does
const FONT = { A: 'M0 3V1Q0 0 1 0Q2 0 2 1V3M0 1.7H2', B: 'M0 1.5H1.2Q1.8 1.5 1.8 .75Q1.8 0 1.2 0H0V3H1.3Q2 3 2 2.25Q2 1.5 1.2 1.5',
  C: 'M2 .3Q1.6 0 1.05 0Q0 0 0 1.5Q0 3 1.05 3Q1.6 3 2 2.7', D: 'M0 0V3H.8Q2 3 2 1.5Q2 0 .8 0Z', E: 'M2 0H0V3H2M0 1.5H1.5', F: 'M2 0H0V3M0 1.5H1.5',
  G: 'M2 .3Q1.6 0 1.05 0Q0 0 0 1.5Q0 3 1.05 3Q2 3 2 2.1V1.6H1.1', H: 'M0 0V3M2 0V3M0 1.5H2', I: 'M1 0V3M.4 0H1.6M.4 3H1.6',
  J: 'M2 0V2.1Q2 3 1 3Q.25 3 0 2.4', K: 'M0 0V3M2 0L.1 1.8M.75 1.25L2 3', L: 'M0 0V3H2', M: 'M0 3V0L1 1.7L2 0V3', N: 'M0 3V0L2 3V0',
  O: 'M1 0Q2 0 2 1.5Q2 3 1 3Q0 3 0 1.5Q0 0 1 0Z', P: 'M0 3V0H1.15Q2 0 2 .8Q2 1.6 1.15 1.6H0', R: 'M0 3V0H1.15Q2 0 2 .8Q2 1.6 1.15 1.6H0M1.1 1.6L2 3',
  S: 'M1.95 .35Q1.6 0 1 0Q.05 0 .05 .75Q.05 1.45 1 1.5Q1.95 1.55 1.95 2.25Q1.95 3 1 3Q.4 3 .05 2.65', T: 'M0 0H2M1 0V3',
  U: 'M0 0V2Q0 3 1 3Q2 3 2 2V0', V: 'M0 0L1 3L2 0', W: 'M0 0L.5 3L1 1.3L1.5 3L2 0', X: 'M0 0L2 3M2 0L0 3', Y: 'M0 0L1 1.5L2 0M1 1.5V3',
  Z: 'M0 0H2L0 3H2', 2: 'M.05 .6Q.35 0 1 0Q2 0 2 .9Q2 1.5 0 3H2', 4: 'M1.5 3V0L0 2H2', 7: 'M0 0H2L.8 3',
  '♥': 'M1 2.9L.15 1.7Q-.3 .9 .25 .35Q.75 -.05 1 .6Q1.25 -.05 1.75 .35Q2.3 .9 1.85 1.7Z',
  '★': 'M1 0L1.3 1H2.2L1.5 1.65L1.75 2.7L1 2.05L.25 2.7L.5 1.65L-.2 1H.7Z', '♪': 'M.9 2.5Q.9 3 .4 3Q0 3 0 2.6Q0 2.2 .5 2.2Q.9 2.2 .9 2.5V0L2 .4V.9L.9 .5' };
const WORDS = ['BAR', 'OPEN', 'HOTEL', 'CAFE', 'NEON', 'CLUB', '24H', 'JAZZ', 'TAXI', 'MOTEL', 'DINER', 'LIVE', 'PIZZA', 'RAMEN', 'SUSHI', 'NIGHT',
  'DANCE', 'LOVE', 'STAR', 'MOON', 'LASER', 'PRISM', 'BEAM', 'MIRROR', 'GLOW', 'DRINKS', 'KARAOKE', 'BOWLING', 'CINEMA', 'RADIO', 'DISCO',
  'OPEN 24H', 'NOODLE', 'COFFEE', 'GAMES', 'LIQUOR', 'BAR♥', '★', '♥', '♪', 'JAZZ♪', '★★★', 'TOKYO', 'SODA', 'VINYL', 'LUCKY 7', 'PARK', 'INN'];
function word(r, n, want) {
  if (want) return want;
  const lo = n >= 3 ? Math.max(3, Math.ceil(n * .5)) : 1, fit = WORDS.filter(w => w.length <= n && w.length >= lo);
  const pool = fit.length ? fit : WORDS.filter(w => w.length <= n);
  return pool.length ? pool[(r() * pool.length) | 0] : '★';
}
function glyphs(Z, r, x, y, cw, ch, n, vertical, col, w, want) {
  const wd = word(r, n, want), k = wd.length, step = vertical ? ch * 1.3 : cw * 1.45;
  if (vertical) y += (n - k) * step / 2; else x += (n - k) * step / 2;
  let d = '';
  for (let i = 0; i < k; i++) { const g = FONT[wd[i]]; if (!g) continue;
    const gx = vertical ? x : x + i * step, gy = vertical ? y + i * step : y, sx = cw / 2, sy = ch / 3;
    d += g.replace(/([MLHVQAZ])([^MLHVQAZ]*)/g, (m, c, args) => {
      const v = args.trim().split(/[ ,]+/).filter(s => s !== '').map(Number);
      if (c === 'H') return 'H' + f1(gx + v[0] * sx); if (c === 'V') return 'V' + f1(gy + v[0] * sy); if (c === 'Z') return 'Z';
      return c + v.map((u, j) => f1(j % 2 ? gy + u * sy : gx + u * sx)).join(' ');
    }); }
  tube(Z, d, col, w);
}
// a sign: a dark panel (lit from the front by its own tubes), a neon frame, letters; its light falls on the wall round it
function sign(Z, r, x, y, w, h, col, o) {
  o = o || {}; const vert = h > w * 1.4, rr0 = Math.min(w, h) * .12, s = Math.min(w, h);
  let out = glow(Z, x + w / 2, y + h / 2, Math.max(w, h) * 1.15, col, .3 * (o.k || 1), vert ? h / w * .5 > 1.6 ? 1.6 : 1 : .7);
  out += `<path d="${rrect(x, y, w, h, rr0)}" fill="${lin(Z, [[0, mix(Z.P.dark, col, .18)], [1, mix(Z.P.dark, col, .06)]], 0, y, 0, y + h)}"/>`;
  out += `<path d="${rrect(x, y, w, h, rr0)}" fill="${rad(Z, [[0, col, .2], [1, col, 0]], x + w / 2, y + h / 2, Math.max(w, h) * .6, vert ? 1 : h / w * 1.4)}"/>`;
  Z.add(out);
  const tw = Math.max(1.2, s * (o.tw || .045)), inset = s * .1;
  if (o.frame !== false) tube(Z, rrect(x + inset, y + inset, w - inset * 2, h - inset * 2, rr0 * .7), o.frameCol || col, tw * .85);
  const K = o.word ? o.word.length : 0;
  if (vert) { let cw = (w - inset * 4) * .7, ch = cw * 1.1, n = Math.max(1, Math.floor((h - inset * 4) / (ch * 1.3))); if (K > n) { ch = (h - inset * 4) / (K * 1.3 - .3); cw = ch / 1.1; n = K; } glyphs(Z, r, x + (w - cw) / 2, y + inset * 2 + ((h - inset * 4) - n * ch * 1.3 + ch * .3) / 2, cw, ch, n, true, o.textCol || col, tw, o.word); }
  else { let ch = (h - inset * 4) * .62, cw = ch * .8, n = Math.max(1, Math.floor((w - inset * 4) / (cw * 1.45))); if (K > n) { cw = (w - inset * 4) / (K * 1.45 - .45); ch = cw / .8; n = K; } glyphs(Z, r, x + (w - (n * cw * 1.45 - cw * .45)) / 2, y + (h - ch) / 2, cw, ch, n, false, o.textCol || col, tw, o.word); }
}

// ---------------------------------------------------------------- the sky
// a city night: deep at the top, the glow of the city low down in its warm second colour, thin clouds lit from below, a few stars
function sky(Z, hy, o) {
  o = o || {}; const { W, H, P } = Z, r = Z.rr('sky');
  let s = `<rect width="${W}" height="${H}" fill="${lin(Z, [[0, P.zen], [.45, P.mid], [.8, P.low], [1, P.hz]], 0, 0, 0, hy)}"/>`;
  s += `<rect y="${f1(hy - H * .35)}" width="${W}" height="${f1(H * .35 + 2)}" fill="${lin(Z, [[0, P.N[0], 0], [.7, P.N[0], .06], [1, P.N[0], .16]], 0, hy - H * .35, 0, hy)}"/>`;
  // stars, few (the city's light hides most)
  const a = [], b = []; for (let i = 0; i < W * hy / (o.stars ? 2600 : 9000); i++) (r() < .8 ? a : b).push([r() * W, Math.pow(r(), 1.6) * hy * .8]);
  s += `<path d="${dots(a)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/><path d="${dots(b)}" stroke="#fff" stroke-opacity=".85" stroke-width="2.4" stroke-linecap="round"/>`;
  // long thin clouds, their bellies lit by the city
  const n = o.clouds == null ? 5 : o.clouds;
  for (let i = 0; i < n; i++) { const cy = hy * (.15 + r() * .55), cw = W * (.25 + r() * .35), cx = r() * W, ch = H * (.01 + r() * .018), pts = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([cx - cw / 2 + t * cw, cy - Math.sin(t * Math.PI) * ch * (1 + r() * .8)]); }
    for (let k = 10; k >= 0; k--) { const t = k / 10; pts.push([cx - cw / 2 + t * cw, cy + Math.sin(t * Math.PI) * ch * .35]); }
    s += `<path d="${smooth(pts, true)}" fill="${lin(Z, [[0, P.mid, .9], [1, mix(P.low, P.N[0], .25), .95]], 0, cy - ch * 2, 0, cy + ch)}" opacity="${f1(.35 + r() * .35)}"/>`; }
  Z.add(s);
}
// the haze between layers: a band of the city's light, thickest low down
const haze = (Z, y0, y1, col, a) => Z.add(`<rect y="${f1(y0)}" width="${Z.W}" height="${f1(y1 - y0)}" fill="${lin(Z, [[0, col, 0], [1, col, a]], 0, y0, 0, y1)}"/>`);

// ---------------------------------------------------------------- buildings
// a tower seen front-on: a face (a gradient, lighter low down where the street's light reaches), a shaded side, a rim of light on
// the edge towards the neon, rows of windows (lit ones in warm and cool, some floors all lit, some dark), a roof (a step, a water
// tank, a mast with its red light) — o: { face, side, rim, lit (0..1), win (size), side (-1 left / 1 right), roof }
function tower(Z, r, x, base, w, h, o) {
  const { P } = Z, top = base - h, sd = o.sd || 1, sw = w * (o.sideW || .14), face = o.face, side = o.side || mix(face, '#000000', .35);
  let s = '';
  const bx = sd > 0 ? x : x + sw, sx = sd > 0 ? x + w - sw : x;
  // the roof's shape: flat, stepped, or a crown
  const kind = o.roof || (r() < .3 ? 'step' : r() < .5 ? 'crown' : 'flat');
  let outline = rect(x, top, w, h);
  if (kind === 'step') { const sh = h * (.06 + r() * .05), sw2 = w * (.18 + r() * .14); outline = poly([[x, base], [x, top + sh], [x + sw2, top + sh], [x + sw2, top], [x + w - sw2, top], [x + w - sw2, top + sh], [x + w, top + sh], [x + w, base]]); }
  if (kind === 'crown') { const sh = h * .05; outline = poly([[x, base], [x, top + sh], [x + w * .5, top - sh * .8], [x + w, top + sh], [x + w, base]]); }
  const cp = clip(Z, `<path d="${outline}"/>`);
  let g = `<rect x="${f1(x)}" y="${f1(top - h * .1)}" width="${f1(w)}" height="${f1(h * 1.1)}" fill="${lin(Z, [[0, mix(face, '#000000', .25)], [.6, face], [1, mix(face, o.glow || P.N[0], .22)]], 0, top, 0, base)}"/>`;
  g += `<rect x="${f1(sx)}" y="${f1(top - h * .1)}" width="${f1(sw)}" height="${f1(h * 1.1)}" fill="${side}"/>`;
  // windows
  const ww = o.win || Math.max(3, w * .055), wh = ww * 1.35, gx = ww * .75, gy = wh * .7, cols = Math.max(1, Math.floor((w - sw - gx) / (ww + gx))), rows = Math.floor((h - gy * 2) / (wh + gy));
  const x0 = bx + ((w - sw) - (cols * (ww + gx) - gx)) / 2, acc = {}, dark = [], litP = o.lit == null ? .35 : o.lit;
  const pick = () => { const t = r(); return t < .55 ? P.warm : t < .8 ? P.cool : t < .92 ? P.warm2 : mix(P.N[(r() * 4) | 0], '#ffffff', .45); };
  for (let j = 0; j < rows; j++) { const floorLit = r() < .12 ? 1 : r() < .15 ? -1 : 0, fc = floorLit ? pick() : null;
    for (let i = 0; i < cols; i++) { const wx = x0 + i * (ww + gx), wy = base - gy - (j + 1) * (wh + gy) + gy * .5; if (wy < top + gy * 2) continue;
      const on = floorLit === 1 ? r() < .9 : floorLit === -1 ? false : r() < litP;
      if (on) { const c = fc || pick(); (acc[c] = acc[c] || []).push(rect(wx, wy, ww, wh)); } else dark.push(rect(wx, wy, ww, wh)); } }
  g += `<path d="${dark.join('')}" fill="${mix(face, '#000000', .45)}"/>`;
  for (const c in acc) g += `<path d="${acc[c].join('')}" fill="${c}" opacity=".92"/>`;
  // light falling down the face from the windows (a faint glow behind them)
  if (o.rim) g += `<rect x="${f1(sd > 0 ? x : x + w - Math.max(2, w * .03))}" y="${f1(top - h * .1)}" width="${f1(Math.max(2, w * .03))}" height="${f1(h * 1.1)}" fill="${o.rim}" opacity=".7"/>`;
  s += `<g clip-path="${cp}">${g}</g>`;
  // the roof's things
  if (o.mast !== false && r() < (o.mastP || .45)) { const mx = x + w * (.3 + r() * .4), mh = h * (.08 + r() * .12); s += `<path d="${rect(mx - 1.5, top - mh, 3, mh + 2)}" fill="${side}"/>`; Z.add(s); s = ''; Z.add(glow(Z, mx, top - mh, Math.max(10, w * .12), P.red, .7) + `<circle cx="${f1(mx)}" cy="${f1(top - mh)}" r="2.6" fill="${O(.75, .2, 25)}"/>`); }
  if (kind === 'flat' && r() < .45) { const tx = x + w * (.15 + r() * .5), tw = w * .16, th = tw * 1.1; s += `<path d="${rect(tx, top - th, tw, th)}" fill="${lin(Z, [[0, side], [.4, face], [1, side]], tx, 0, tx + tw, 0)}"/><path d="M${f1(tx - tw * .1)} ${f1(top - th)}L${f1(tx + tw / 2)} ${f1(top - th * 1.35)}L${f1(tx + tw * 1.1)} ${f1(top - th)}Z" fill="${side}"/>`; }
  Z.add(s);
  return { x, top, w, h, base };
}
// a row of towers along a base line, from x0 to x1 (the gaps random), each a shade of the layer's colour
function skyline(Z, seed, x0, x1, base, hmin, hmax, o) {
  const r = Z.rr('sk' + seed), out = []; let x = x0;
  while (x < x1) { const w = (o.wmin || 50) + r() * ((o.wmax || 140) - (o.wmin || 50)), h = hmin + Math.pow(r(), o.pow || 1.4) * (hmax - hmin);
    out.push(tower(Z, r, x, base + r() * (o.jit || 0), w, h, Object.assign({}, o, { face: mix(o.face, o.face2 || o.face, r()), sd: o.sd || (x + w / 2 < (o.lightX == null ? Z.W / 2 : o.lightX) ? 1 : -1) })));
    x += w * (o.overlap ? .7 + r() * .4 : 1.02 + r() * .15); }
  return out;
}

// ---------------------------------------------------------------- the ground
// water from y down: deep, the scene above mirrored (blurred, broken by ripples), the neon's light in long vertical streaks
function water(Z, y, mirrorId, o) {
  o = o || {}; const { W, H, P } = Z, r = Z.rr('wa');
  Z.add(`<rect y="${f1(y)}" width="${W}" height="${f1(H - y + 2)}" fill="${lin(Z, [[0, mix(P.low, '#000000', .2)], [.4, P.near], [1, P.dark]], 0, y, 0, H)}"/>`);
  if (mirrorId) { const mk = Z.id(), st = Z.id();
    // ripples: the reflection shows through many thin horizontal slits, closer together far away
    let sl = ''; for (let yy = y; yy < H; ) { const t = (yy - y) / (H - y), hh = 2 + t * 9; sl += rect(-10, yy, W + 20, hh * (.55 + r() * .3)); yy += hh; }
    Z.defs.push(`<linearGradient id="${st}" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(y)}" x2="0" y2="${f1(H)}"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".6" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient><mask id="${mk}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path d="${sl}" fill="url(#${st})"/></mask>`);
    Z.add(`<g mask="url(#${mk})" opacity="${o.mirrorA || .8}"><g filter="${blur(Z, 2.5)}"><use href="#${mirrorId}" transform="matrix(1 0 0 -1 0 ${f1(y * 2)})"/></g></g>`); }
  // streaks of neon on the water under the signs
  (o.streaks || []).forEach(([x, w, col, a]) => { const sh = H - y; Z.add(`<g filter="${blur(Z, w * .5)}"><path d="${rect(x - w / 2, y + 4, w, sh * .8)}" fill="${lin(Z, [[0, col, (a || .5)], [1, col, 0]], 0, y, 0, y + sh * .8)}"/></g>`);
    let gl = ''; for (let k = 0; k < 26; k++) { const t = Math.pow(k / 26, 1.3), yy = y + 6 + t * sh * .8, ww = w * (.4 + r() * .7) * (1 + t), hh = 1 + t * 3; gl += `M${f1(x + (r() - .5) * w * .6 - ww / 2)} ${f1(yy)}h${f1(ww)}v${f1(hh)}h${f1(-ww)}Z`; }
    Z.add(`<path d="${gl}" fill="${mix(col, '#ffffff', .4)}" opacity="${f1((a || .5) * .9)}"/>`); });
  Z.add(`<rect y="${f1(y - 1)}" width="${W}" height="2" fill="${P.hz}" opacity=".5"/>`);
}

// ---------------------------------------------------------------- places
const PL = {};
// 摩天楼: towers across a river, three depths sinking into the haze, signs on the near ones, all of it mirrored in the water
PL.skyline = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .66 : .62), r = Z.rr('sl'), cid = Z.id();
  sky(Z, hy);
  Z.add(`<g id="${cid}">`);
  skyline(Z, 'f', -40, W + 40, hy, H * .1, H * (L ? .38 : .3), { face: P.far, face2: mix(P.far, P.mid, .5), lit: .2, win: 4, wmin: 40, wmax: 110, mast: true, mastP: .3, glow: P.N[0] });
  haze(Z, hy - H * .3, hy, P.hz, .35);
  const mid = skyline(Z, 'm', -60, W + 60, hy, H * .08, H * (L ? .3 : .26), { face: P.mdl, face2: mix(P.mdl, P.far, .4), lit: .32, win: 5, wmin: 60, wmax: 150, rim: mix(P.N[1], '#ffffff', .2), glow: P.N[1] });
  // signs on the tops of some middle towers
  mid.forEach((b, i) => { if (r() < .4 && b.w > 70) { const col = P.N[i % 4], sw = b.w * .7, sh = sw * .32; sign(Z, r, b.x + (b.w - sw) / 2, b.top - sh - 6, sw, sh, col, { tw: .05 }); } });
  Z.add(lightUp(Z));
  haze(Z, hy - H * .12, hy, P.hz, .25);
  Z.add(`</g>`);
  water(Z, hy, cid, { streaks: mid.filter((b, i) => i % 2 === 0).map((b, i) => [b.x + b.w / 2, b.w * .4, P.N[i % 4], .35]) });
  // the near embankment: a rail and lamps along it
  const ey = H - H * (L ? .06 : .05);
  Z.add(`<path d="${rect(0, ey, W, H - ey + 2)}" fill="${lin(Z, [[0, P.near], [1, P.dark]], 0, ey, 0, H)}"/><rect y="${f1(ey)}" width="${W}" height="3" fill="${mix(P.near, P.N[1], .4)}"/>`);
  for (let i = 0; i < (L ? 7 : 4); i++) { const lx = (i + .5) / (L ? 7 : 4) * W, lh = H * (L ? .12 : .08); Z.add(`<path d="${rect(lx - 2.5, ey - lh, 5, lh)}" fill="${P.dark}"/>` + glow(Z, lx, ey - lh, 60, P.warm, .55) + `<circle cx="${f1(lx)}" cy="${f1(ey - lh)}" r="6" fill="${mix(P.warm, '#ffffff', .5)}"/>`); }
};

// a street seen down its length: the two sides converge on a vanishing point; each side is a run of building fronts in
// perspective (their windows and signs foreshortened), signs hang out from them facing us, the street wet with their light.
// o: { floor: 'road' | 'water' | 'stone', narrow, lanterns, wires }
function street(Z, o) {
  const { W, H, L, P } = Z, r = Z.rr('st'), vx = W * (L ? .5 : .5), vy = H * (L ? .5 : .46), fy = H;
  const half = W * (o.narrow ? (L ? .22 : .3) : (L ? .42 : .55));   // the street's half width at the bottom
  sky(Z, vy, { clouds: 3 });
  // far: a block of towers at the end of the street
  skyline(Z, 'end', vx - W * .2, vx + W * .2, vy + 4, H * .05, H * (L ? .22 : .2), { face: P.far, lit: .3, win: 3, wmin: 25, wmax: 60, glow: P.N[2] });
  haze(Z, vy - H * .2, vy + 6, P.hz, .45);
  // the two sides: for each, buildings from near (big) to far (small), x along the street → perspective
  const proj = (u, side, z) => { // u: 0 at us .. 1 at the end; z: height above the street (in near units); returns screen [x, y]
    const k = 1 / (1 + u * 9), ex = side * half * (o.narrow ? 1.25 : 1.05);
    return [vx + ex * k, vy + (fy - vy) * k - z * k]; };
  const sideRun = side => {
    let u = 0; const out = [];
    while (u < .95) { const du = .05 + r() * .12, hz = H * (o.narrow ? .9 : (.6 + r() * .9)); out.push([u, Math.min(.97, u + du), hz]); u += du; }
    return out;
  };
  const layers = [];
  [-1, 1].forEach(side => {
    const run = sideRun(side);
    run.reverse().forEach(([u0, u1, hz], i) => {
      const a = proj(u0, side, 0), b = proj(u1, side, 0), c = proj(u1, side, hz), d = proj(u0, side, hz);
      const faceCol = mix(P.mdl, P.near, clamp(1 - u0 * 2, 0, 1)), lt = mix(faceCol, '#ffffff', .05);
      const quad = poly([a, b, c, d]);
      let s = `<path d="${quad}" fill="${lin(Z, [[0, mix(lt, '#000000', .2)], [1, mix(lt, P.N[(i + (side > 0 ? 2 : 0)) % 4], .12)]], 0, Math.min(c[1], d[1]), 0, a[1])}"/>`;
      // windows: a grid on the face, foreshortened with it
      const cols = Math.max(2, Math.round((u1 - u0) * 40)), rows = Math.max(3, Math.round(hz / (H * .05))), acc = {}, drk = [];
      for (let i2 = 0; i2 < cols; i2++) for (let j = 1; j < rows; j++) {
        const ua = lerp(u0, u1, (i2 + .25) / cols), ub = lerp(u0, u1, (i2 + .75) / cols), za = hz * (j - .35) / rows, zb = hz * (j + .25) / rows;
        const q = poly([proj(ua, side, za), proj(ub, side, za), proj(ub, side, zb), proj(ua, side, zb)]), on = r() < .4;
        if (on) { const c2 = r() < .6 ? P.warm : r() < .7 ? P.cool : P.warm2; (acc[c2] = acc[c2] || []).push(q); } else drk.push(q); }
      s += `<path d="${drk.join('')}" fill="${mix(faceCol, '#000000', .4)}"/>`;
      for (const c2 in acc) s += `<path d="${acc[c2].join('')}" fill="${c2}" opacity=".85"/>`;
      // the near edge of the block: a darker pillar (the corner), lit on the street side
      const e0 = proj(u0, side, 0), e1 = proj(u0, side, hz), ew = Math.max(2, 14 / (1 + u0 * 9));
      s += `<path d="${poly([e0, [e0[0] - side * ew, e0[1]], [e1[0] - side * ew, e1[1]], e1])}" fill="${mix(faceCol, '#000000', .3)}"/>`;
      layers.push([u0, s, side, u0, u1, hz]);
    });
  });
  // the street itself
  const sl = proj(0, -1, 0), sr = proj(0, 1, 0), el = proj(.97, -1, 0), er = proj(.97, 1, 0);
  const floor = poly([[sl[0] - W, fy + 2], [sr[0] + W, fy + 2], er, el]);
  const fcol = o.floor === 'water' ? mix(P.low, '#000000', .45) : o.floor === 'stone' ? mix(P.near, P.low, .3) : mix(P.near, P.low, .2);
  Z.add(`<path d="${floor}" fill="${lin(Z, [[0, mix(fcol, P.hz, .3)], [.25, fcol], [1, P.dark]], 0, vy, 0, fy)}"/>`);
  // the blocks, far ones first
  layers.sort((a, b) => b[0] - a[0]).forEach(l => Z.add(l[1]));
  // the signs: hanging out from the walls, facing us; far ones small; their light on the street below
  const signs = [];
  [-1, 1].forEach(side => { for (let i = 0; i < (o.narrow ? 9 : 7); i++) { const u = .04 + Math.pow(i / (o.narrow ? 9 : 7), 1.1) * .85 + r() * .03, k = 1 / (1 + u * 9), z = H * (.12 + r() * .35), p = proj(u, side, z);
    const sw = (o.narrow ? 70 : 80) * k * (L ? 1.3 : 1.1) * (.8 + r() * .5), sh = sw * (2.2 + r() * 1.8), col = P.N[(i + (side > 0 ? 1 : 0)) % 4];
    signs.push([u, p[0] - side * sw * (.2 + r() * .5) - sw / 2, p[1] - sh, sw, sh, col, k]); } });
  signs.sort((a, b) => b[0] - a[0]);
  // their streaks on the wet street (drawn first: under everything near)
  let stk = ''; signs.forEach(([u, x, y, w, h, col, k]) => { const sy = proj(u, 0, 0)[1], len = (fy - sy) * (.6 + k * .6); stk += `<path d="${rect(x + w * .2, sy, w * .6, len)}" fill="${lin(Z, [[0, col, .55], [1, col, 0]], 0, sy, 0, sy + len)}"/>`; });
  Z.add(`<g filter="${blur(Z, 7)}" opacity="${o.floor === 'water' ? .9 : .75}">${stk}</g>`);
  signs.forEach(([u, x, y, w, h, col]) => sign(Z, r, x, y, w, h, col, { tw: .06 }));
  if (o.lanterns) { // paper lanterns strung across the alley: soft red-orange globes
    for (let j = 0; j < 4; j++) { const u = .1 + j * .2, a = proj(u, -1, H * .5), b = proj(u, 1, H * .5), n = 7;
      Z.add(`<path d="M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1(a[1] + H * .05 / (1 + u * 9))} ${f1(b[0])} ${f1(b[1])}" fill="none" stroke="${P.dark}" stroke-width="${f1(2 / (1 + u * 3))}"/>`);
      for (let i = 1; i < n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * H * .05 / (1 + u * 9), s = 26 / (1 + u * 9) * (L ? 1 : .8), c = i % 2 ? O(.72, .17, 35) : O(.8, .14, 60);
        Z.add(glow(Z, x, y + s, s * 3, c, .45) + `<ellipse cx="${f1(x)}" cy="${f1(y + s)}" rx="${f1(s * .7)}" ry="${f1(s)}" fill="${rad(Z, [[0, mix(c, '#ffffff', .6)], [.7, c], [1, mix(c, '#000000', .35)]], x - s * .2, y + s * .7, s * 1.1)}"/><path d="${rect(x - s * .35, y - s * .05, s * .7, s * .12)}" fill="${P.dark}"/>`); } } }
  Z.add(lightUp(Z, { halo: .9 }));
  // wires overhead
  if (o.wires) { let wd = ''; for (let i = 0; i < 5; i++) { const u = .02 + i * .1, a = proj(u, -1, H * (.6 + r() * .25)), b = proj(u + .05, 1, H * (.6 + r() * .25)); wd += `M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1(Math.max(a[1], b[1]) + H * .04)} ${f1(b[0])} ${f1(b[1])}`; }
    Z.add(`<path d="${wd}" fill="none" stroke="${P.dark}" stroke-width="2.2" opacity=".9"/>`); }
  // on the street: lane marks (a road), the shine of the wet ground near us
  if (o.floor === 'road') { let lm = ''; for (let i = 0; i < 9; i++) { const u0 = i * .1 + .02, u1 = u0 + .045, a = proj(u0, 0, 0), b = proj(u1, 0, 0), w0 = 7 / (1 + u0 * 9), w1 = 7 / (1 + u1 * 9); lm += poly([[a[0] - w0, a[1]], [a[0] + w0, a[1]], [b[0] + w1, b[1]], [b[0] - w1, b[1]]]); }
    Z.add(`<path d="${lm}" fill="${mix(P.cool, P.near, .35)}" opacity=".6"/>`); }
  Z.add(`<path d="${floor}" fill="${rad(Z, [[0, P.N[0], .12], [1, P.N[0], 0]], vx, fy, W * .6, .4)}"/>`);
  return { proj, vx, vy };
}
// 繁華街: a wide avenue of signs, wet after rain
PL.avenue = Z => { street(Z, { floor: 'road', wires: true }); };
// 路地裏: a narrow alley, lanterns strung across, wires, signs close on both sides
PL.alley = Z => { street(Z, { floor: 'stone', narrow: true, lanterns: true, wires: true }); };
// 運河: a canal between houses, the water a mirror of the signs
PL.canal = Z => { street(Z, { floor: 'water', narrow: false }); };

// 港: a harbour at night — a long bridge of lights across the water, cranes on the far quay, a ship, the city behind
PL.harbor = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .64 : .6), r = Z.rr('hb'), cid = Z.id();
  sky(Z, hy, { stars: 1 });
  Z.add(`<g id="${cid}">`);
  skyline(Z, 'hf', -40, W + 40, hy - H * .01, H * .05, H * (L ? .25 : .2), { face: P.far, lit: .25, win: 3.5, wmin: 40, wmax: 100, glow: P.N[0] });
  haze(Z, hy - H * .2, hy, P.hz, .4);
  // cranes on the quay: legs, a boom, a counterweight; lit by red lights
  for (let i = 0; i < (L ? 4 : 2); i++) { const cx = W * (.1 + i * (L ? .12 : .2) + r() * .03), ch = H * (L ? .2 : .14), cw = ch * .5, col = mix(P.near, P.N[3], .18);
    let d = rect(cx - cw * .3, hy - ch, cw * .06, ch) + rect(cx + cw * .24, hy - ch, cw * .06, ch) + rect(cx - cw * .4, hy - ch * 1.05, cw * .8, ch * .08) + poly([[cx - cw * .9, hy - ch * 1.02], [cx + cw * 1.4, hy - ch * 1.08], [cx + cw * 1.4, hy - ch * 1.03], [cx - cw * .9, hy - ch * .98]]) + rect(cx - cw * .75, hy - ch * 1.12, cw * .25, ch * .12);
    Z.add(`<path d="${d}" fill="${col}"/>` + glow(Z, cx + cw * 1.4, hy - ch * 1.06, 18, P.red, .8) + `<circle cx="${f1(cx + cw * 1.4)}" cy="${f1(hy - ch * 1.06)}" r="2.6" fill="#ffb0a0"/>`); }
  // the bridge: two towers, the deck, the cables as strings of lights (bulbs, not lines)
  const bx0 = W * (L ? .38 : .12), bx1 = W * (L ? 1.05 : 1.2), deck = hy - H * .06, tw = [lerp(bx0, bx1, .2), lerp(bx0, bx1, .8)], th = H * (L ? .2 : .16);
  Z.add(`<path d="${rect(bx0 - 20, deck, bx1 - bx0 + 40, H * .012)}" fill="${P.dark}"/>`);
  tw.forEach(x => Z.add(`<path d="${rect(x - 9, deck - th, 18, th + H * .06)}" fill="${lin(Z, [[0, mix(P.mdl, P.N[1], .3)], [1, P.dark]], x - 9, 0, x + 9, 0)}"/>`));
  const bulbs = [];
  const cable = (xa, ya, xb, yb, sag) => { for (let i = 0; i <= 26; i++) { const t = i / 26; bulbs.push([lerp(xa, xb, t), lerp(ya, yb, t) + Math.sin(t * Math.PI) * sag]); } };
  cable(bx0, deck - 4, tw[0], deck - th, -th * .05); cable(tw[0], deck - th, tw[1], deck - th, th * .75); cable(tw[1], deck - th, bx1, deck - 4, -th * .05);
  Z.add(`<g filter="${blur(Z, 5)}"><path d="${dots(bulbs)}" stroke="${P.N[1]}" stroke-width="12" stroke-linecap="round" opacity=".8"/></g><path d="${dots(bulbs)}" stroke="${mix(P.N[1], '#ffffff', .6)}" stroke-width="4" stroke-linecap="round"/>`);
  const deckL = []; for (let x = bx0; x < bx1; x += 22) deckL.push([x, deck + 2]);
  Z.add(`<path d="${dots(deckL)}" stroke="${P.warm}" stroke-width="3.4" stroke-linecap="round"/>`);
  Z.add(`</g>`);
  water(Z, hy, cid, { streaks: [[tw[0], 30, P.N[1], .4], [tw[1], 30, P.N[1], .4], [W * .2, 40, P.N[0], .25]] });
  // a ship near us: a dark hull, a lit cabin, a string of lights from bow to mast
  const sx = W * (L ? .22 : .3), sy = H * (L ? .82 : .8), sw = W * (L ? .26 : .5), sh = sw * .14;
  Z.add(`<path d="M${f1(sx - sw / 2)} ${f1(sy - sh)}H${f1(sx + sw / 2)}L${f1(sx + sw * .44)} ${f1(sy)}H${f1(sx - sw * .4)}Z" fill="${lin(Z, [[0, mix(P.near, P.N[0], .15)], [1, P.dark]], 0, sy - sh, 0, sy)}"/>`);
  Z.add(`<path d="${rect(sx - sw * .1, sy - sh * 2.1, sw * .28, sh * 1.1)}" fill="${mix(P.near, P.mid, .4)}"/>`);
  const cw2 = []; for (let i = 0; i < 6; i++) cw2.push(rect(sx - sw * .08 + i * sw * .043, sy - sh * 1.9, sw * .03, sh * .35));
  Z.add(`<path d="${cw2.join('')}" fill="${P.warm}"/>`);
  const sl = []; for (let i = 0; i <= 18; i++) { const t = i / 18; sl.push([lerp(sx - sw / 2, sx + sw * .05, t), lerp(sy - sh, sy - sh * 4.2, t) + Math.sin(t * Math.PI) * sh * .4]); }
  Z.add(`<path d="${dots(sl)}" stroke="${P.warm}" stroke-width="5" stroke-linecap="round"/>` + glow(Z, sx, sy - sh * 1.5, sw * .5, P.warm, .18));
};

// 屋上: on a roof above the city — the parapet, an air conditioner, a water tank on legs, a huge sign on its frame, the city below
PL.rooftop = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .7 : .66), r = Z.rr('rt');
  sky(Z, hy, { stars: 1 });
  skyline(Z, 'rf', -40, W + 40, hy, H * .08, H * (L ? .36 : .3), { face: P.far, face2: P.mdl, lit: .3, win: 4, wmin: 40, wmax: 120, glow: P.N[0], mastP: .35 });
  haze(Z, hy - H * .25, hy, P.hz, .4);
  skyline(Z, 'rm', -40, W + 40, hy + H * .06, H * .05, H * .14, { face: P.mdl, lit: .4, win: 5, wmin: 70, wmax: 160 });
  // the big sign on its steel frame, standing on the roof
  const sw = W * (L ? .42 : .7), sh = sw * .3, sx = W * (L ? .5 : .15), roof = H * (L ? .8 : .78), sy = roof - H * (L ? .08 : .06) - sh;
  let fr = ''; for (let i = 0; i < 5; i++) { const x = sx + sw * (.05 + i * .225); fr += rect(x, sy + sh, 6, roof - sy - sh); }
  fr += poly([[sx + sw * .05, roof], [sx + sw * .28, sy + sh], [sx + sw * .28 + 5, sy + sh], [sx + sw * .05 + 5, roof]]) + poly([[sx + sw * .5, roof], [sx + sw * .73, sy + sh], [sx + sw * .73 + 5, sy + sh], [sx + sw * .5 + 5, roof]]);
  Z.add(`<path d="${fr}" fill="${P.dark}"/>`);
  sign(Z, r, sx, sy, sw, sh, P.N[0], { tw: .03, frameCol: P.N[3], k: 1.4 });
  Z.add(lightUp(Z, { halo: 1, wide: 5 }));
  // the roof: its floor, the parapet in front, a water tank, the air conditioner
  Z.add(`<path d="${rect(0, roof, W, H - roof + 2)}" fill="${lin(Z, [[0, mix(P.near, P.N[0], .2)], [.3, P.near], [1, P.dark]], 0, roof, 0, H)}"/>`);
  const tx = W * (L ? .14 : .7), tw = W * (L ? .08 : .16), th = tw * 1.1, ty = roof - th - H * .05;
  Z.add(`<path d="${rect(tx + tw * .1, ty + th, 5, roof - ty - th) + rect(tx + tw * .85, ty + th, 5, roof - ty - th)}" fill="${P.dark}"/><path d="${rect(tx, ty, tw, th)}" fill="${lin(Z, [[0, mix(P.near, P.N[0], .35)], [.35, P.near], [1, P.dark]], tx, 0, tx + tw, 0)}"/><path d="M${f1(tx - tw * .05)} ${f1(ty)}L${f1(tx + tw / 2)} ${f1(ty - th * .3)}L${f1(tx + tw * 1.05)} ${f1(ty)}Z" fill="${mix(P.dark, P.N[0], .12)}"/>`);
  const ax = W * (L ? .3 : .08), aw = W * (L ? .07 : .14), ah = aw * .7;
  Z.add(`<path d="${rect(ax, roof - ah, aw, ah)}" fill="${lin(Z, [[0, mix(P.mdl, P.N[0], .25)], [1, P.near]], 0, roof - ah, 0, roof)}"/><circle cx="${f1(ax + aw * .5)}" cy="${f1(roof - ah * .5)}" r="${f1(ah * .34)}" fill="${P.dark}"/>`);
  const py = H * (L ? .93 : .92);
  Z.add(`<path d="${rect(0, py, W, H - py + 2)}" fill="${lin(Z, [[0, mix(P.mdl, P.N[0], .3)], [.12, P.near], [1, P.dark]], 0, py, 0, H)}"/>`);
};

// 高架道路: a raised road sweeping round between towers, the cars' lights drawn out into long red and white trails
PL.highway = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .62 : .58);
  sky(Z, hy);
  skyline(Z, 'hf', -40, W + 40, hy, H * .1, H * (L ? .36 : .3), { face: P.far, face2: P.mdl, lit: .3, win: 4, glow: P.N[2] });
  haze(Z, hy - H * .25, hy, P.hz, .45);
  skyline(Z, 'hm', -60, W + 60, H * (L ? .9 : .88), H * .2, H * (L ? .45 : .4), { face: P.mdl, face2: P.near, lit: .35, win: 6, wmin: 80, wmax: 190, rim: P.N[1] });
  // the road: a broad curve from the lower left out to the right, its edge with lamps; the trails on it
  const A = anchors('highway', Z.o), y0 = A.y0, y1 = A.y1;
  const top = `M${-50} ${f1(y0)}C${f1(W * .35)} ${f1(y0 - H * .02)} ${f1(W * .65)} ${f1(y1 + H * .02)} ${W + 50} ${f1(y1)}`;
  const bot = `L${W + 50} ${f1(y1 + H * .04)}C${f1(W * .65)} ${f1(y1 + H * .06)} ${f1(W * .35)} ${f1(y0 + H * .03)} ${-50} ${f1(y0 + H * .06)}Z`;
  Z.add(`<path d="${top}${bot}" fill="${lin(Z, [[0, mix(P.mdl, P.N[1], .2)], [.3, P.near], [1, P.dark]], 0, y1, 0, y0 + H * .06)}"/>`);
  // the pillars under it
  for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, x = t * W, y = lerp(y0, y1, t * t * (3 - 2 * t)) + H * .045; Z.add(`<path d="${rect(x - 14, y, 28, H - y)}" fill="${lin(Z, [[0, P.near], [1, P.dark]], 0, y, 0, H)}"/>`); }
  const trail = (dy, col, wd) => tube(Z, `M${-50} ${f1(y0 + dy)}C${f1(W * .35)} ${f1(y0 - H * .02 + dy)} ${f1(W * .65)} ${f1(y1 + H * .02 + dy * .7)} ${W + 50} ${f1(y1 + dy * .7)}`, col, wd, .9);
  trail(H * .012, O(.66, .22, 25), 3.2); trail(H * .02, O(.7, .2, 30), 2.4); trail(H * .032, O(.95, .04, 230), 3); trail(H * .042, O(.92, .06, 80), 2.4);
  Z.add(lightUp(Z, { halo: .9 }));
  // lamps along the edge
  const lp = []; for (let i = 0; i < 14; i++) { const t = i / 13, x = t * W, y = lerp(y0, y1, t * t * (3 - 2 * t)) - H * .045; lp.push([x, y]); Z.add(`<path d="${rect(x - 1.5, y, 3, H * .045)}" fill="${P.dark}"/>`); }
  Z.add(`<g filter="${blur(Z, 6)}"><path d="${dots(lp)}" stroke="${P.warm}" stroke-width="16" stroke-linecap="round" opacity=".7"/></g><path d="${dots(lp)}" stroke="${mix(P.warm, '#ffffff', .5)}" stroke-width="5" stroke-linecap="round"/>`);
};

// 観覧車: a big wheel of lights over a fair, a coaster's track, booths with striped roofs; the city behind
PL.wheel = Z => {
  const { W, H, L, M, P } = Z, hy = H * (L ? .74 : .72), r = Z.rr('wh');
  sky(Z, hy, { stars: 1 });
  skyline(Z, 'wf', -40, W + 40, hy, H * .06, H * (L ? .22 : .18), { face: P.far, lit: .25, win: 3.5, wmin: 40, wmax: 100 });
  haze(Z, hy - H * .2, hy, P.hz, .4);
  const A = anchors('wheel', Z.o), [cx, cy, R] = A.wheel;
  // the legs and the hub (steel, dark), the rim and spokes in light: bulbs along the rim, softer ones along the spokes
  Z.add(`<path d="${poly([[cx - R * .55, hy + H * .02], [cx - 6, cy], [cx + 6, cy], [cx + R * .55, hy + H * .02], [cx + R * .45, hy + H * .02], [cx, cy + 12], [cx - R * .45, hy + H * .02]])}" fill="${P.dark}"/>`);
  const rim = [], spk = [], gon = [];
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; rim.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; for (let k = 1; k < 9; k++) spk.push([cx + Math.cos(a) * R * k / 9, cy + Math.sin(a) * R * k / 9]); gon.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  Z.add(`<g filter="${blur(Z, 9)}" opacity=".9"><path d="${dots(rim)}" stroke="${P.N[0]}" stroke-width="14" stroke-linecap="round"/><path d="${dots(spk)}" stroke="${P.N[1]}" stroke-width="9" stroke-linecap="round"/></g>`);
  Z.add(`<path d="${dots(rim)}" stroke="${mix(P.N[0], '#ffffff', .55)}" stroke-width="5" stroke-linecap="round"/><path d="${dots(spk)}" stroke="${mix(P.N[1], '#ffffff', .5)}" stroke-width="3.4" stroke-linecap="round"/>`);
  gon.forEach(([x, y], i) => { const gw = R * .09; Z.add(`<path d="${rrect(x - gw / 2, y + 4, gw, gw * 1.1, gw * .3)}" fill="${mix(P.N[i % 4], '#000000', .45)}"/><path d="${rect(x - gw * .32, y + 4 + gw * .2, gw * .64, gw * .4)}" fill="${P.warm}"/>`); });
  Z.add(glow(Z, cx, cy, 30, '#ffffff', .8) + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * .05)}" fill="${mix(P.N[3], '#ffffff', .4)}"/>`);
  // the coaster's track across the other side: a wave of light on dark trestles
  const tx0 = L ? W * .02 : -W * .1, tx1 = L ? W * .42 : W * .4, pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, x = lerp(tx0, tx1, t), y = hy - H * (.06 + .1 * Math.abs(Math.sin(t * 7 + 1)) * (1 - t * .4)); pts.push([x, y]); }
  let tr = ''; pts.forEach(([x, y], i) => { if (i % 3 === 0) tr += rect(x - 2, y, 4, hy + H * .02 - y); });
  Z.add(`<path d="${tr}" fill="${P.dark}" opacity=".9"/>`);
  tube(Z, smooth(pts), P.N[2], 3.4);
  Z.add(lightUp(Z));
  // the fair: booths with striped roofs and lit fronts, strings of lights between them
  const fy = H * (L ? .9 : .9);
  Z.add(`<path d="${rect(0, hy + H * .02, W, H)}" fill="${lin(Z, [[0, mix(P.near, P.N[0], .18)], [1, P.dark]], 0, hy, 0, H)}"/>`);
  for (let i = 0; i < (L ? 6 : 3); i++) { const bw = W * (L ? .12 : .26), bx = i * W / (L ? 6 : 3) + (W / (L ? 6 : 3) - bw) / 2, bh = bw * .5, by = fy - bh, col = P.N[i % 4];
    let st = ''; for (let k = 0; k < 6; k++) if (k % 2 === 0) st += poly([[bx + k * bw / 6, by], [bx + (k + 1) * bw / 6, by], [bx + (k + 1) * bw / 6 - bw * .02, by - bh * .35], [bx + k * bw / 6 + bw * .02, by - bh * .35]]);
    Z.add(glow(Z, bx + bw / 2, by + bh * .4, bw * .8, col, .3) + `<path d="${poly([[bx - bw * .05, by], [bx + bw * 1.05, by], [bx + bw * .95, by - bh * .35], [bx + bw * .05, by - bh * .35]])}" fill="${mix(col, '#ffffff', .1)}"/><path d="${st}" fill="#f4efe8"/><path d="${rect(bx, by, bw, bh)}" fill="${lin(Z, [[0, mix(P.warm, col, .3)], [1, mix(P.warm2, '#000000', .3)]], 0, by, 0, by + bh)}"/><path d="${rect(bx + bw * .08, by + bh * .55, bw * .84, bh * .45)}" fill="${mix(P.dark, col, .2)}"/>`); }
  const lz = []; for (let i = 0; i <= 60; i++) { const t = i / 60; lz.push([t * W, fy - H * .16 + Math.abs(Math.sin(t * Math.PI * (L ? 6 : 3))) * H * .03]); }
  Z.add(`<g filter="${blur(Z, 4)}"><path d="${dots(lz)}" stroke="${P.warm}" stroke-width="10" stroke-linecap="round" opacity=".7"/></g><path d="${dots(lz)}" stroke="${mix(P.warm, '#ffffff', .5)}" stroke-width="3.6" stroke-linecap="round"/>`);
  void M; void r;
};

// 電脳グリッド: a sun of stripes sinking behind faceted mountains, a floor of glowing lines running away to the horizon
PL.grid = Z => {
  const { W, H, L, M, P } = Z, hy = H * (L ? .6 : .56), r = Z.rr('gr');
  Z.add(`<rect width="${W}" height="${f1(hy)}" fill="${lin(Z, [[0, P.zen], [.55, mix(P.mid, P.N[0], .2)], [1, mix(P.low, P.N[0], .5)]], 0, 0, 0, hy)}"/>`);
  const st = []; for (let i = 0; i < W * hy / 3000; i++) st.push([r() * W, Math.pow(r(), 1.4) * hy * .7]);
  Z.add(`<path d="${dots(st)}" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`);
  // the sun: a disk from warm to the scene's colour, cut by bands that thicken downwards
  const sx = W * .5, sR = M * (L ? .26 : .3), sy = hy - sR * .35;
  Z.add(glow(Z, sx, sy, sR * 2.4, P.N[0], .35));
  let cut = ''; for (let i = 0; i < 9; i++) { const t = i / 9, y = sy - sR * .05 + t * sR * 1.1, hh = 2 + t * sR * .07; cut += rect(sx - sR * 1.1, y, sR * 2.2, hh); }
  const mk = Z.id(); Z.defs.push(`<mask id="${mk}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><path d="${cut}" fill="#000"/></mask>`);
  Z.add(`<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sR)}" fill="${lin(Z, [[0, O(.94, .12, 85)], [.5, O(.8, .18, 40)], [1, P.N[0]]], 0, sy - sR, 0, sy + sR)}" mask="url(#${mk})"/>`);
  // mountains: faceted, the faces towards the sun lit in its colour, with a neon ridge line
  const mtn = (seed, base, amp, col, lite, ridge) => { const rr0 = Z.rr('m' + seed), pts = [[-20, base]]; let x = -20; while (x < W + 40) { x += W * (.04 + rr0() * .06); pts.push([x, base - amp * (.2 + rr0() * .8)]); } pts.push([W + 40, base]);
    let lit = ''; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], fx = lerp(p[0], q[0], .35); if (p[1] < q[1]) lit += poly([p, [fx, base], q]); else lit += poly([p, [lerp(pts[i - 1][0], p[0], .6), base], [fx, base]]); }
    Z.add(`<path d="${poly(pts)}" fill="${col}"/><path d="${lit}" fill="${lite}" opacity=".55"/>`); if (ridge) tube(Z, 'M' + pts.slice(1, -1).map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L'), ridge, 2.2, .8); };
  mtn('a', hy, H * .14, mix(P.mid, P.N[2], .15), mix(P.N[0], P.mid, .55), P.N[2]);
  mtn('b', hy, H * .07, mix(P.near, P.N[2], .1), mix(P.N[0], P.near, .6), P.N[1]);
  Z.add(lightUp(Z, { halo: .7 }));
  // the floor: dark, lines across (closer together far away) and lines running to the vanishing point
  Z.add(`<rect y="${f1(hy)}" width="${W}" height="${f1(H - hy + 2)}" fill="${lin(Z, [[0, mix(P.low, P.N[0], .25)], [.25, P.near], [1, P.dark]], 0, hy, 0, H)}"/>`);
  const A = anchors('grid', Z.o); let gl = '';
  for (let i = 1; i < 24; i++) { const t = Math.pow(i / 24, 2.2), y = hy + t * (H - hy); gl += `M-10 ${f1(y)}H${W + 10}`; }
  for (let i = -24; i <= 24; i++) gl += `M${f1(sx + i * W * .012)} ${f1(hy)}L${f1(sx + i * W * (L ? .12 : .2))} ${H + 10}`;
  tube(Z, gl, P.N[1], 2, .9);
  Z.add(lightUp(Z, { halo: .8, wide: 3 }));
  Z.add(`<rect y="${f1(hy)}" width="${W}" height="${f1(H * .08)}" fill="${lin(Z, [[0, P.N[0], .35], [1, P.N[0], 0]], 0, hy, 0, hy + H * .08)}"/>`);
  void A;
};

// 電波塔: a lattice tower lit from below, its top in light, among the towers of the city
PL.tower = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .76 : .74);
  sky(Z, hy, { stars: 1 });
  skyline(Z, 'tf', -40, W + 40, hy, H * .08, H * (L ? .3 : .26), { face: P.far, face2: P.mdl, lit: .28, win: 4, glow: P.N[0], mastP: .25 });
  haze(Z, hy - H * .3, hy, P.hz, .45);
  const tx = W * (L ? .62 : .58), th = H * (L ? .72 : .68), tb = hy + H * .02, tt = tb - th, bw = th * .26;
  // the legs and its lattice: bands of light (the tower's own illumination), darker between
  const body = poly([[tx - bw / 2, tb], [tx - bw * .08, tt + th * .35], [tx - 4, tt], [tx + 4, tt], [tx + bw * .08, tt + th * .35], [tx + bw / 2, tb], [tx + bw * .32, tb], [tx, tb - th * .3], [tx - bw * .32, tb]]);
  const cp = clip(Z, `<path d="${body}"/>`);
  let lat = ''; for (let i = 0; i < 24; i++) { const y0 = tb - i * th / 24, y1 = y0 - th / 24; lat += poly([[tx - bw, y0], [tx + bw, y1], [tx + bw, y1 + 3], [tx - bw, y0 + 3]]) + poly([[tx + bw, y0], [tx - bw, y1], [tx - bw, y1 + 3], [tx + bw, y0 + 3]]); }
  Z.add(glow(Z, tx, tt + th * .5, th * .45, P.N[3], .25, 1.6));
  Z.add(`<g clip-path="${cp}"><rect x="${f1(tx - bw)}" y="${f1(tt)}" width="${f1(bw * 2)}" height="${f1(th)}" fill="${lin(Z, [[0, mix(P.N[3], '#ffffff', .5)], [.4, P.N[3]], [1, mix(P.N[3], P.dark, .6)]], 0, tt, 0, tb)}"/><path d="${lat}" fill="${P.dark}" opacity=".55"/><rect x="${f1(tx - bw)}" y="${f1(tt)}" width="${f1(bw * 2)}" height="${f1(th)}" fill="${lin(Z, [[0, '#000', .45], [.45, '#000', 0], [1, '#000', .5]], tx - bw * .5, 0, tx + bw * .5, 0)}"/></g>`);
  // the decks: two rings of light
  [[.38, .2], [.62, .12]].forEach(([f, w]) => { const y = tb - th * f, ww = th * w; Z.add(glow(Z, tx, y, ww * 1.4, P.N[0], .5, .35) + `<path d="${rrect(tx - ww / 2, y - ww * .1, ww, ww * .2, ww * .08)}" fill="${lin(Z, [[0, mix(P.N[0], '#ffffff', .4)], [1, P.N[0]]], 0, y - ww * .1, 0, y + ww * .1)}"/><path d="${rect(tx - ww * .45, y - ww * .03, ww * .9, ww * .04)}" fill="${mix(P.N[0], '#ffffff', .75)}"/>`); });
  Z.add(glow(Z, tx, tt, 40, P.red, .9) + `<circle cx="${f1(tx)}" cy="${f1(tt)}" r="4" fill="#ffd0c0"/>`);
  skyline(Z, 'tn', -60, W + 60, H + 2, H * .1, H * (L ? .3 : .26), { face: P.near, face2: P.mdl, lit: .35, win: 6, wmin: 90, wmax: 200, rim: P.N[3], glow: P.N[3] });
};

// 駅: a raised railway across the picture, a train of lit windows on it, the station's sign; the street below
PL.station = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .58 : .55), r = Z.rr('sn');
  sky(Z, hy);
  skyline(Z, 'sf', -40, W + 40, hy, H * .1, H * (L ? .34 : .3), { face: P.far, face2: P.mdl, lit: .3, win: 4, glow: P.N[1] });
  haze(Z, hy - H * .25, hy, P.hz, .45);
  const A = anchors('station', Z.o), ty = A.y, tH = H * (L ? .06 : .045);
  // the viaduct: a deck, arches below
  Z.add(`<path d="${rect(-10, ty, W + 20, H * .03)}" fill="${lin(Z, [[0, mix(P.mdl, P.N[1], .3)], [1, P.near]], 0, ty, 0, ty + H * .03)}"/>`);
  let ar = ''; const aw = W / (L ? 7 : 4); for (let i = 0; i < (L ? 8 : 5); i++) { const x = i * aw; ar += `M${f1(x)} ${f1(ty + H * .03)}H${f1(x + aw * .12)}V${H + 2}H${f1(x)}Z`; }
  Z.add(`<path d="${ar}" fill="${P.near}"/>`);
  // the street under it: lit shop fronts in the arches
  for (let i = 0; i < (L ? 7 : 4); i++) { const x = i * aw + aw * .12, w = aw * .88, y = ty + H * .03, col = P.N[(i + 1) % 4];
    Z.add(`<path d="M${f1(x)} ${H + 2}V${f1(y + aw * .3)}Q${f1(x)} ${f1(y)} ${f1(x + w / 2)} ${f1(y)}Q${f1(x + w)} ${f1(y)} ${f1(x + w)} ${f1(y + aw * .3)}V${H + 2}Z" fill="${lin(Z, [[0, mix(P.near, col, .3)], [.5, mix(P.warm2, col, .25)], [1, mix(P.warm, '#000000', .5)]], 0, y, 0, H)}"/>`);
    sign(Z, r, x + w * .18, y + aw * .1, w * .64, aw * .18, col, { tw: .07 }); }
  // the train: cars with a lit band of windows, a dark roof, the light falling on the viaduct
  const cars = L ? 5 : 3, cw = W / cars * .98;
  for (let i = 0; i < cars; i++) { const x = W * .01 + i * W / cars, y = ty - tH;
    Z.add(`<path d="${rrect(x, y, cw, tH, tH * .25)}" fill="${lin(Z, [[0, mix(P.mdl, '#ffffff', .15)], [.5, P.mdl], [1, P.near]], 0, y, 0, ty)}"/>`);
    let wn = ''; for (let k = 0; k < 9; k++) wn += rect(x + cw * .04 + k * cw * .107, y + tH * .25, cw * .085, tH * .38);
    Z.add(`<path d="${wn}" fill="${P.warm}"/><path d="${rect(x, y + tH * .72, cw, tH * .07)}" fill="${P.N[0]}"/>`);
    Z.add(glow(Z, x + cw / 2, y + tH * .45, cw * .6, P.warm, .22, .35)); }
  Z.add(lightUp(Z));
  const big = W * (L ? .3 : .55); sign(Z, r, W * (L ? .62 : .4), ty - tH - H * (L ? .14 : .1), big, big * .22, P.N[2], { tw: .025, frameCol: P.N[0] });
  Z.add(lightUp(Z));
};

// 夜のダイナー: a road through the desert, a roadside diner under its tall sign, cacti, a sky full of stars
PL.diner = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .7 : .68), r = Z.rr('dn');
  sky(Z, hy, { stars: 1, clouds: 2 });
  const mts = [[-20, hy]]; let x = -20; while (x < W + 40) { x += W * (.08 + r() * .1); mts.push([x, hy - H * (.02 + r() * .06)]); } mts.push([W + 40, hy]);
  Z.add(`<path d="${poly(mts)}" fill="${mix(P.mid, P.low, .5)}"/>`);
  Z.add(`<path d="${rect(0, hy, W, H - hy + 2)}" fill="${lin(Z, [[0, mix(P.low, P.warm2, .2)], [.3, mix(P.near, P.warm2, .08)], [1, P.dark]], 0, hy, 0, H)}"/>`);
  // the road to the horizon
  const vx = W * (L ? .3 : .25); Z.add(`<path d="${poly([[vx - 4, hy], [vx + 4, hy], [vx + W * .45, H + 2], [vx - W * .35, H + 2]])}" fill="${lin(Z, [[0, P.mdl], [1, P.near]], 0, hy, 0, H)}"/>`);
  let lm = ''; for (let i = 0; i < 9; i++) { const t0 = Math.pow(i / 9, 1.7), t1 = Math.pow((i + .45) / 9, 1.7), y0 = lerp(hy, H, t0), y1 = lerp(hy, H, t1), x0 = lerp(vx, vx + W * .05, t0), x1 = lerp(vx, vx + W * .05, t1), w0 = 1 + t0 * 9, w1 = 1 + t1 * 9; lm += poly([[x0 - w0, y0], [x0 + w0, y0], [x1 + w1, y1], [x1 - w1, y1]]); }
  Z.add(`<path d="${lm}" fill="${P.warm}" opacity=".7"/>`);
  // the diner: a long low building with a round end, a band of windows, the chrome trim; the tall sign on its pole
  const dx = W * (L ? .58 : .45), dw = W * (L ? .32 : .5), dh = dw * .22, db = H * (L ? .84 : .83);
  Z.add(glow(Z, dx + dw / 2, db - dh * .4, dw * .9, P.N[0], .25, .45));
  Z.add(`<path d="M${f1(dx)} ${f1(db)}V${f1(db - dh)}H${f1(dx + dw - dh * .5)}Q${f1(dx + dw)} ${f1(db - dh)} ${f1(dx + dw)} ${f1(db - dh * .5)}Q${f1(dx + dw)} ${f1(db)} ${f1(dx + dw - dh * .5)} ${f1(db)}Z" fill="${lin(Z, [[0, mix('#c8ccd8', P.N[0], .25)], [.45, mix('#8a90a0', P.mid, .4)], [1, P.near]], 0, db - dh, 0, db)}"/>`);
  let wn = ''; for (let i = 0; i < 8; i++) wn += rect(dx + dw * .05 + i * dw * .105, db - dh * .7, dw * .085, dh * .38);
  Z.add(`<path d="${wn}" fill="${lin(Z, [[0, mix(P.warm, '#ffffff', .4)], [1, P.warm2]], 0, db - dh * .7, 0, db - dh * .32)}"/>`);
  tube(Z, `M${f1(dx)} ${f1(db - dh * .2)}H${f1(dx + dw - dh * .4)}`, P.N[1], 3);
  tube(Z, `M${f1(dx)} ${f1(db - dh - 3)}H${f1(dx + dw - dh * .5)}`, P.N[0], 3.4);
  const px = dx - dw * .12, ph = H * (L ? .42 : .34), sw = dw * .36, sh = sw * .55;
  Z.add(`<path d="${rect(px - 5, db - ph, 10, ph)}" fill="${lin(Z, [[0, '#9aa0b0'], [1, P.dark]], px - 5, 0, px + 5, 0)}"/>`);
  sign(Z, r, px - sw / 2, db - ph - sh * .5, sw, sh, P.N[0], { tw: .04, frameCol: P.N[3], k: 1.3, word: r() < .5 ? 'DINER' : 'MOTEL' });
  // an arrow of bulbs pointing down at the door
  const ar = []; for (let i = 0; i < 12; i++) ar.push([px + sw * .55 + i * dw * .025, db - ph + sh * .7 + i * (ph - sh) * .05]);
  Z.add(`<g filter="${blur(Z, 4)}"><path d="${dots(ar)}" stroke="${P.warm}" stroke-width="12" stroke-linecap="round" opacity=".8"/></g><path d="${dots(ar)}" stroke="${mix(P.warm, '#ffffff', .6)}" stroke-width="5" stroke-linecap="round"/>`);
  Z.add(lightUp(Z, { halo: 1 }));
  // telegraph poles along the far side of the road, smaller toward the horizon, their wires sagging between them
  { let poles = '', wires = ''; const pp = [];
    for (let i = 0; i < 7; i++) { const t = Math.pow(i / 7, 1.8), y = lerp(H * 1.02, hy, 1 - t) , x = lerp(vx - W * (L ? .26 : .3), vx - 6, 1 - t), h = lerp(H * .36, H * .015, 1 - t), w = Math.max(1.5, h * .035);
      pp.push([x, y - h, h]); poles += rect(x - w / 2, y - h, w, h) + rect(x - h * .12, y - h * .94, h * .24, w * .9); }
    for (let i = 0; i < pp.length - 1; i++) { const [x0, y0, h0] = pp[i], [x1, y1] = pp[i + 1]; for (const s0 of [-.1, .1]) wires += `M${f1(x0 + s0 * h0)} ${f1(y0 + h0 * .06)}Q${f1((x0 + x1) / 2)} ${f1((y0 + y1) / 2 + h0 * .08)} ${f1(x1 + s0 * pp[i + 1][2])} ${f1(y1 + pp[i + 1][2] * .06)}`; }
    Z.add(`<path d="${wires}" fill="none" stroke="${mix(P.dark, P.low, .5)}" stroke-width="1.4"/><path d="${poles}" fill="${mix(P.dark, P.low, .35)}"/>`); }
  // a gas station far off at the horizon: a flat canopy lit from below, its pool of light on the sand
  { const gx = W * (L ? .06 : .02), gw = W * (L ? .14 : .22), gy = hy + H * .015, gh = gw * .1;
    Z.add(glow(Z, gx + gw / 2, gy + gh, gw * .9, P.N[1], .35, .35));
    Z.add(`<path d="${rect(gx + gw * .1, gy - gh * .2, gw * .04, gh * 1.6)}${rect(gx + gw * .86, gy - gh * .2, gw * .04, gh * 1.6)}" fill="${mix(P.near, P.N[1], .2)}"/>`
      + `<path d="${rect(gx, gy - gh * .9, gw, gh * .7)}" fill="${lin(Z, [[0, '#e8ecf4'], [1, mix('#9aa4b8', P.N[1], .3)]], 0, gy - gh * .9, 0, gy - gh * .2)}"/>`
      + `<path d="${rect(gx + gw * .05, gy - gh * .2, gw * .9, gh * 1.4)}" fill="${lin(Z, [[0, P.N[1], .35], [1, P.N[1], 0]], 0, gy - gh * .2, 0, gy + gh * 1.2)}"/>`);
    tube(Z, `M${f1(gx)} ${f1(gy - gh * .2)}H${f1(gx + gw)}`, P.N[1], 1.6);
    sign(Z, r, gx + gw * .95, gy - gh * 4.2, gw * .14, gh * 2.6, P.N[3], { tw: .06, word: '★', frame: false }); }
  // a long old car parked by the door, its chrome and glass catching the sign
  { const cw = dw * (L ? .5 : .56), ch = cw * .22, cx = dx - dw * (L ? .06 : .02), cb = H * (L ? .95 : .92);
    Z.add(`<ellipse cx="${f1(cx + cw / 2)}" cy="${f1(cb)}" rx="${f1(cw * .55)}" ry="${f1(ch * .14)}" fill="#000" opacity=".5"/>`);
    const body = `M${f1(cx)} ${f1(cb - ch * .25)}Q${f1(cx)} ${f1(cb - ch * .62)} ${f1(cx + cw * .1)} ${f1(cb - ch * .62)}L${f1(cx + cw * .28)} ${f1(cb - ch * .66)}Q${f1(cx + cw * .36)} ${f1(cb - ch * 1.05)} ${f1(cx + cw * .5)} ${f1(cb - ch * 1.05)}H${f1(cx + cw * .64)}Q${f1(cx + cw * .74)} ${f1(cb - ch * 1.05)} ${f1(cx + cw * .8)} ${f1(cb - ch * .64)}L${f1(cx + cw * .97)} ${f1(cb - ch * .58)}Q${f1(cx + cw * 1.04)} ${f1(cb - ch * .5)} ${f1(cx + cw)} ${f1(cb - ch * .2)}L${f1(cx + cw * .98)} ${f1(cb - ch * .12)}H${f1(cx + cw * .02)}Z`;
    Z.add(`<path d="${body}" fill="${lin(Z, [[0, mix(P.N[0], '#ffffff', .3)], [.25, mix(P.red, P.mid, .35)], [.6, mix(P.red, P.dark, .55)], [1, P.dark]], 0, cb - ch * 1.05, 0, cb)}"/>`);
    Z.add(`<path d="M${f1(cx + cw * .36)} ${f1(cb - ch * .68)}Q${f1(cx + cw * .42)} ${f1(cb - ch * .97)} ${f1(cx + cw * .52)} ${f1(cb - ch * .97)}H${f1(cx + cw * .63)}Q${f1(cx + cw * .7)} ${f1(cb - ch * .97)} ${f1(cx + cw * .74)} ${f1(cb - ch * .68)}Z" fill="${lin(Z, [[0, mix(P.N[3], '#ffffff', .4)], [1, mix(P.N[0], P.dark, .5)]], cx + cw * .36, 0, cx + cw * .74, 0)}" opacity=".8"/>`);
    Z.add(`<path d="${rect(cx + cw * .02, cb - ch * .36, cw * .96, ch * .05)}" fill="${mix('#ffffff', P.N[1], .3)}" opacity=".8"/>`);
    for (const wx of [.2, .8]) Z.add(`<circle cx="${f1(cx + cw * wx)}" cy="${f1(cb - ch * .14)}" r="${f1(ch * .2)}" fill="${P.dark}"/><circle cx="${f1(cx + cw * wx)}" cy="${f1(cb - ch * .14)}" r="${f1(ch * .1)}" fill="${lin(Z, [[0, '#ffffff'], [1, mix('#8890a0', P.N[0], .3)]], 0, cb - ch * .24, 0, cb - ch * .04)}"/>`);
    Z.add(glow(Z, cx + cw * .02, cb - ch * .4, ch * .5, P.red, .7)); }
  // cacti: lit on the diner's side
  const cac = (x, b, h) => { const w = h * .12, arm = (sx2, y, l) => `M${f1(x + sx2 * w * .5)} ${f1(y)}H${f1(x + sx2 * (w * .5 + l))}V${f1(y - l * 1.1)}`;
    const d = `M${f1(x - w / 2)} ${f1(b)}V${f1(b - h + w / 2)}Q${f1(x)} ${f1(b - h - w * .2)} ${f1(x + w / 2)} ${f1(b - h + w / 2)}V${f1(b)}Z`;
    Z.add(`<path d="${d}" fill="${mix(P.dark, P.N[2], .12)}"/><path d="${arm(-1, b - h * .45, h * .2)}${arm(1, b - h * .6, h * .16)}" fill="none" stroke="${mix(P.dark, P.N[2], .12)}" stroke-width="${f1(w * .8)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${rect(x + w * .15, b - h + w * .3, w * .25, h - w * .4)}" fill="${mix(P.N[0], P.dark, .6)}" opacity=".6"/>`); };
  cac(W * (L ? .1 : .08), H * .95, H * (L ? .22 : .16)); cac(W * (L ? .93 : .9), H * .97, H * (L ? .18 : .12)); cac(W * (L ? .4 : .7), hy + H * .05, H * .06);
};

// 桟橋: a pier running out to sea, its lamps and an arcade at its end, a small wheel; the beach and the surf in its light
PL.pier = Z => {
  const { W, H, L, P } = Z, hy = H * (L ? .58 : .55), r = Z.rr('pr'), cid = Z.id();
  sky(Z, hy, { stars: 1 });
  Z.add(`<g id="${cid}">`);
  const px0 = W * (L ? .05 : -.1), px1 = W * (L ? .78 : .9), py = hy - H * .035;
  // the deck on its legs
  let lg = ''; for (let i = 0; i < 22; i++) { const x = lerp(px0, px1, i / 21); lg += rect(x - 2, py, 4, hy - py + 2); }
  Z.add(`<path d="${lg}" fill="${P.near}"/><path d="${rect(px0, py - 5, px1 - px0, 7)}" fill="${P.mdl}"/>`);
  // the pavilion at the end: a dome, lit arches; a small wheel beside it
  const ax = px1 - W * .14, aw = W * (L ? .16 : .28), ah = aw * .4;
  Z.add(`<path d="${rect(ax, py - ah, aw, ah)}" fill="${lin(Z, [[0, mix(P.mdl, P.N[0], .2)], [1, P.near]], 0, py - ah, 0, py)}"/><path d="M${f1(ax + aw * .2)} ${f1(py - ah)}Q${f1(ax + aw / 2)} ${f1(py - ah * 1.9)} ${f1(ax + aw * .8)} ${f1(py - ah)}Z" fill="${lin(Z, [[0, mix(P.N[1], '#ffffff', .3)], [1, mix(P.mdl, P.N[1], .4)]], 0, py - ah * 1.9, 0, py - ah)}"/>`);
  let arc = ''; for (let i = 0; i < 6; i++) { const x = ax + aw * (.06 + i * .155), w = aw * .11; arc += `M${f1(x)} ${f1(py - 4)}V${f1(py - ah * .5)}Q${f1(x + w / 2)} ${f1(py - ah * .85)} ${f1(x + w)} ${f1(py - ah * .5)}V${f1(py - 4)}Z`; }
  Z.add(`<path d="${arc}" fill="${P.warm}"/>`);
  tube(Z, `M${f1(ax)} ${f1(py - ah)}H${f1(ax + aw)}`, P.N[0], 3); tube(Z, `M${f1(ax + aw * .2)} ${f1(py - ah)}Q${f1(ax + aw / 2)} ${f1(py - ah * 1.9)} ${f1(ax + aw * .8)} ${f1(py - ah)}`, P.N[1], 2.6);
  const wx = ax - aw * .25, wR = aw * .38, wy = py - wR - 8, wl = [], sp = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; wl.push([wx + Math.cos(a) * wR, wy + Math.sin(a) * wR]); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; for (let k = 1; k < 6; k++) sp.push([wx + Math.cos(a) * wR * k / 6, wy + Math.sin(a) * wR * k / 6]); }
  Z.add(`<g filter="${blur(Z, 5)}"><path d="${dots(wl)}" stroke="${P.N[2]}" stroke-width="10" stroke-linecap="round"/><path d="${dots(sp)}" stroke="${P.N[3]}" stroke-width="7" stroke-linecap="round"/></g><path d="${dots(wl)}" stroke="${mix(P.N[2], '#ffffff', .55)}" stroke-width="3.6" stroke-linecap="round"/><path d="${dots(sp)}" stroke="${mix(P.N[3], '#ffffff', .5)}" stroke-width="2.6" stroke-linecap="round"/>`);
  // the lamps along the pier
  const lp = []; for (let i = 0; i < 16; i++) { const x = lerp(px0, ax, i / 15); lp.push([x, py - H * .04]); Z.add(`<path d="${rect(x - 1.4, py - H * .04, 2.8, H * .04)}" fill="${P.dark}"/>`); }
  Z.add(`<g filter="${blur(Z, 5)}"><path d="${dots(lp)}" stroke="${P.warm}" stroke-width="14" stroke-linecap="round" opacity=".75"/></g><path d="${dots(lp)}" stroke="${mix(P.warm, '#ffffff', .55)}" stroke-width="4.6" stroke-linecap="round"/>`);
  Z.add(lightUp(Z));
  Z.add(`</g>`);
  water(Z, hy, cid, { streaks: [[ax + aw / 2, aw * .5, P.N[0], .35], [wx, wR, P.N[2], .3], [lerp(px0, ax, .5), W * .2, P.warm, .2]] });
  // the beach near us, the surf a line of light
  const by = H * (L ? .86 : .86), sh = [];
  for (let i = 0; i <= 12; i++) sh.push([i / 12 * W, by + Math.sin(i * 1.3) * H * .008]);
  Z.add(`<path d="${smooth(sh)}L${W} ${H + 2}L0 ${H + 2}Z" fill="${lin(Z, [[0, mix(P.low, P.warm2, .25)], [1, P.dark]], 0, by, 0, H)}"/>`);
  Z.add(`<g filter="${blur(Z, 3)}"><path d="${smooth(sh)}" fill="none" stroke="${mix(P.N[1], '#ffffff', .4)}" stroke-width="5" opacity=".7"/></g>`);
  void r;
};

// ゲームセンター: a shop front close by — an awning of bulbs, a huge sign, glowing glass doors with machines inside, posters
PL.arcade = Z => {
  const { W, H, L, P } = Z, r = Z.rr('ac');
  // the wall: tiles in the scene's colour, darker up high
  Z.add(`<rect width="${W}" height="${H}" fill="${lin(Z, [[0, P.dark], [.5, mix(P.near, P.mdl, .4)], [1, P.near]], 0, 0, 0, H)}"/>`);
  let tl = ''; const ts = L ? 46 : 40; for (let y = 0; y < H; y += ts) for (let x = (y / ts) % 2 ? -ts / 2 : 0; x < W; x += ts) tl += rect(x + 1.5, y + 1.5, ts - 3, ts - 3);
  Z.add(`<path d="${tl}" fill="${mix(P.mdl, P.N[2], .08)}" opacity=".5"/>`);
  // the big sign high up
  const sw = W * (L ? .7 : .9), sh = sw * (L ? .2 : .26), sx = (W - sw) / 2, sy = H * (L ? .06 : .08);
  sign(Z, r, sx, sy, sw, sh, P.N[0], { tw: .03, frameCol: P.N[1], k: 1.6, word: 'ARCADE' });
  // side signs (vertical)
  sign(Z, r, W * .02, H * (L ? .12 : .3), W * (L ? .06 : .1), H * (L ? .5 : .32), P.N[2], { tw: .06 });
  sign(Z, r, W * (L ? .92 : .88), H * (L ? .12 : .3), W * (L ? .06 : .1), H * (L ? .5 : .32), P.N[3], { tw: .06 });
  Z.add(lightUp(Z, { halo: 1, wide: 5 }));
  // the awning: a band with bulbs chasing along its edge
  const ay = sy + sh + H * .05, aw = W * (L ? .76 : .94), ax = (W - aw) / 2, ah = H * .05;
  Z.add(`<path d="${poly([[ax, ay], [ax + aw, ay], [ax + aw + W * .02, ay + ah], [ax - W * .02, ay + ah]])}" fill="${lin(Z, [[0, mix(P.N[0], P.dark, .5)], [1, mix(P.N[0], P.dark, .25)]], 0, ay, 0, ay + ah)}"/>`);
  const bl = []; for (let i = 0; i <= 40; i++) bl.push([lerp(ax - W * .02, ax + aw + W * .02, i / 40), ay + ah]);
  Z.add(`<g filter="${blur(Z, 5)}"><path d="${dots(bl)}" stroke="${P.warm}" stroke-width="14" stroke-linecap="round"/></g><path d="${dots(bl)}" stroke="${mix(P.warm, '#ffffff', .6)}" stroke-width="5" stroke-linecap="round"/>`);
  // the glass front: lit from inside, machines' screens glowing, the doors' frames
  const gy = ay + ah + H * .02, gh = H - gy - H * .08, gx = ax, gw = aw;
  Z.add(`<path d="${rect(gx, gy, gw, gh)}" fill="${lin(Z, [[0, mix(P.N[1], '#ffffff', .3)], [.5, mix(P.N[0], P.mid, .3)], [1, mix(P.N[2], P.near, .5)]], 0, gy, 0, gy + gh)}"/>`);
  const n = L ? 7 : 4;
  // the machines behind the glass: a lit marquee, the screen with a little sprite on it, the control deck, the shaded side
  const SPR = ['0110111111111111101101101', '1000101010011100111001010', '0010001110111110111000100', '0111011111101011111110101', '1010101110111110111010001'];
  for (let i = 0; i < n; i++) { const mx = gx + gw * (i + .5) / n, mw = gw / n * .56, mh = gh * .76, my = gy + gh - mh, c1 = P.N[i % 4], c2 = P.N[(i + 1) % 4], sd = mw * .14;
    let m = glow(Z, mx, my + mh * .3, mw * 1.1, c2, .4);
    m += `<path d="${poly([[mx + mw / 2, my + mh * .04], [mx + mw / 2 + sd, my + mh * .1], [mx + mw / 2 + sd, my + mh], [mx + mw / 2, my + mh]])}" fill="${mix(P.dark, c1, .1)}"/>`;
    m += `<path d="${poly([[mx - mw / 2, my], [mx + mw / 2, my], [mx + mw / 2, my + mh * .42], [mx + mw * .56, my + mh * .56], [mx + mw / 2, my + mh * .6], [mx + mw / 2, my + mh], [mx - mw / 2, my + mh], [mx - mw / 2, my + mh * .6], [mx - mw * .56, my + mh * .56], [mx - mw / 2, my + mh * .42]])}" fill="${lin(Z, [[0, mix(P.dark, c1, .25)], [1, mix(P.dark, c1, .08)]], mx - mw / 2, 0, mx + mw / 2, 0)}"/>`;
    m += `<path d="${rect(mx - mw * .44, my + mh * .025, mw * .88, mh * .08)}" fill="${lin(Z, [[0, mix(c1, '#ffffff', .55)], [1, c1]], 0, my, 0, my + mh * .1)}"/>`;
    const sx0 = mx - mw * .38, sy0 = my + mh * .14, sW = mw * .76, sH = mh * .26;
    m += `<path d="${rrect(sx0, sy0, sW, sH, sW * .06)}" fill="${rad(Z, [[0, mix(c2, P.dark, .55)], [1, mix(P.dark, c2, .1)]], mx, sy0 + sH / 2, sW * .7, .7)}"/>`;
    const sp = SPR[i % SPR.length], ps = Math.min(sW, sH) * .1; let pd = '';
    for (let k = 0; k < 25; k++) if (sp[k] === '1') pd += rect(mx - ps * 2.5 + (k % 5) * ps, sy0 + sH / 2 - ps * 2.5 + ((k / 5) | 0) * ps, ps * .92, ps * .92);
    m += `<path d="${pd}" fill="${mix(c2, '#ffffff', .45)}"/>`;
    let st = ''; for (let k = 0; k < 9; k++) st += rect(sx0 + sW * (.08 + ((k * 37) % 84) / 100), sy0 + sH * (.12 + ((k * 53) % 70) / 100), ps * .35, ps * .35); m += `<path d="${st}" fill="#fff" opacity=".5"/>`;
    m += `<path d="${rrect(sx0, sy0, sW, sH * .45, sW * .06)}" fill="#fff" opacity=".07"/>`;
    m += `<path d="${poly([[mx - mw * .56, my + mh * .56], [mx + mw * .56, my + mh * .56], [mx + mw / 2, my + mh * .6], [mx - mw / 2, my + mh * .6]])}" fill="${mix(c1, P.mid, .5)}"/>`;
    m += `<path d="${rect(mx - mw * .25 - 1.5, my + mh * .49, 3, mh * .06)}" fill="${mix('#c8ccd8', P.dark, .3)}"/><circle cx="${f1(mx - mw * .25)}" cy="${f1(my + mh * .49)}" r="${f1(mw * .045)}" fill="${P.red}"/>`;
    for (let k = 0; k < 3; k++) m += `<ellipse cx="${f1(mx + mw * (.02 + k * .13))}" cy="${f1(my + mh * .55)}" rx="${f1(mw * .04)}" ry="${f1(mw * .022)}" fill="${P.N[(i + k + 2) % 4]}"/>`;
    m += `<path d="${rect(mx - mw * .14, my + mh * .74, mw * .28, mh * .06)}" fill="${mix(P.dark, P.warm2, .5)}"/>`;
    Z.add(m); }
  let fr = ''; for (let i = 0; i <= n; i++) fr += rect(gx + gw * i / n - 4, gy, 8, gh); fr += rect(gx, gy - 4, gw, 8);
  Z.add(`<path d="${fr}" fill="${mix(P.dark, '#9aa0b0', .3)}"/>`);
  Z.add(`<path d="${rect(gx, gy, gw, gh)}" fill="${lin(Z, [[0, '#fff', .16], [.35, '#fff', 0], [.6, '#fff', 0], [.62, '#fff', .07], [.75, '#fff', 0]], gx, gy, gx + gw * .6, gy + gh)}"/>`);
  // the pavement, wet, the front reflected
  const fy = H - H * .08; Z.add(`<path d="${rect(0, fy, W, H - fy + 2)}" fill="${lin(Z, [[0, mix(P.near, P.N[0], .35)], [1, P.dark]], 0, fy, 0, H)}"/>`);
};

// トンネル: a long tunnel of light rings running into the distance
PL.tunnel = Z => {
  const { W, H, L, P } = Z, vx = W / 2, vy = H * (L ? .47 : .44);
  Z.add(`<rect width="${W}" height="${H}" fill="${P.dark}"/>`);
  Z.add(glow(Z, vx, vy, Math.max(W, H) * .22, P.N[1], .7));
  // depth z: the first ring is past the frame, the rest close in toward the far end
  const ring = z => { const k = 1 / z, w = W * (L ? 1.25 : 1.6) * k, h = H * (L ? 1.2 : .95) * k; return [vx - w / 2, vy - h / 2 + H * .06 * k, w, h, k]; };
  const N = 34, zs = Array.from({ length: N + 1 }, (_, i) => 1 + i * .5);
  for (let i = N - 1; i >= 0; i--) { const [x, y, w, h, k] = ring(zs[i]), [x2, y2, w2, h2] = ring(zs[i + 1]), col = P.N[[0, 2, 1][i % 3]], lit = .3 - Math.min(.22, i * .008);
    const R = Math.min(w, h) * .2, R2 = Math.min(w2, h2) * .2;
    // the four walls of this length of tunnel, each lit by the ring at its near end (floor brightest, ceiling darkest)
    Z.add(`<path d="${poly([[x + R, y], [x + w - R, y], [x2 + w2 - R2, y2], [x2 + R2, y2]])}" fill="${mix(P.dark, col, lit * .5)}"/>`
      + `<path d="${poly([[x + R, y + h], [x + w - R, y + h], [x2 + w2 - R2, y2 + h2], [x2 + R2, y2 + h2]])}" fill="${mix(P.mdl, col, lit * 1.1)}"/>`
      + `<path d="${poly([[x, y + R], [x2, y2 + R2], [x2, y2 + h2 - R2], [x, y + h - R]])}" fill="${mix(P.near, col, lit * .8)}"/>`
      + `<path d="${poly([[x + w, y + R], [x2 + w2, y2 + R2], [x2 + w2, y2 + h2 - R2], [x + w, y + h - R]])}" fill="${mix(P.near, col, lit * .8)}"/>`
      + `<path d="${poly([[x, y + R], [x + R, y], [x2 + R2, y2], [x2, y2 + R2]])}${poly([[x + w - R, y], [x + w, y + R], [x2 + w2, y2 + R2], [x2 + w2 - R2, y2]])}" fill="${mix(P.dark, col, lit * .65)}"/>`
      + `<path d="${poly([[x, y + h - R], [x + R, y + h], [x2 + R2, y2 + h2], [x2, y2 + h2 - R2]])}${poly([[x + w - R, y + h], [x + w, y + h - R], [x2 + w2, y2 + h2 - R2], [x2 + w2 - R2, y2 + h2]])}" fill="${mix(P.mdl, col, lit * .9)}"/>`);
    if (i % 3 !== 2) { const oc = poly([[x, y + R], [x + R, y], [x + w - R, y], [x + w, y + R], [x + w, y + h - R], [x + w - R, y + h], [x + R, y + h], [x, y + h - R]]);
      tube(Z, oc, col, Math.max(.8, 14 * k * (L ? 1 : .7))); } }
  Z.add(lightUp(Z, { halo: 1, wide: 3 }));
  // the lane lines down the middle of the floor, and the shine of the rings on it
  let lm = ''; for (let i = 0; i < N; i += 2) { const [, y, , h, k] = ring(zs[i]), [, y2, , h2, k2] = ring(zs[i] + .3); const a = y + h, b = y2 + h2, wa = 10 * k, wb = 10 * k2; lm += poly([[vx - wa, a], [vx + wa, a], [vx + wb, b], [vx - wb, b]]); }
  Z.add(`<path d="${lm}" fill="${P.warm}" opacity=".75"/>`);
  Z.add(`<path d="${poly([[W * -.2, H], [W * 1.2, H], [vx + 10, vy + 10], [vx - 10, vy + 10]])}" fill="${lin(Z, [[0, P.N[1], .03], [1, P.N[0], .16]], 0, vy, 0, H)}"/>`);
  Z.add(`<rect width="${W}" height="${H}" fill="${rad(Z, [[0, '#000', 0], [.6, '#000', 0], [1, '#000', .5]], vx, vy, Math.max(W, H) * .75)}"/>`);
};

// where the moving layer (skins.js) puts things, in the picture's units
function anchors(p, o) {
  const [W, H] = DIM[o], l = o === 'l', M = Math.min(W, H);
  if (p === 'highway') { const y0 = H * (l ? .86 : .82), y1 = H * (l ? .66 : .64);
    // the road's curve (the same Bézier as the painting), with dy the distance below its top edge
    return { y0, y1, road: dy => [[-50, y0 + dy], [W * .35, y0 - H * .02 + dy], [W * .65, y1 + H * .02 + dy * .7], [W + 50, y1 + dy * .7]] }; }
  if (p === 'wheel') return { wheel: [W * (l ? .68 : .6), H * (l ? .42 : .45), M * (l ? .3 : .34)] };
  if (p === 'station') return { y: H * (l ? .7 : .68) };
  if (p === 'grid') return { hy: H * (l ? .6 : .56) };
  if (p === 'tunnel') return { c: [W / 2, H * (l ? .47 : .44)], w: W * (l ? 1.25 : 1.6), h: H * (l ? 1.2 : .95) };
  return {};
}
function svg(spec, o, q) {
  const Z = Ctx(spec, o, q || 'v');
  (PL[spec.p] || PL.skyline)(Z);
  if (Z.tubes.length) Z.add(lightUp(Z));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${Z.W} ${Z.H}" width="${Z.W}" height="${Z.H}" preserveAspectRatio="xMidYMax slice"><defs>${Z.defs.join('')}</defs>${Z.b.join('')}</svg>`;
}
window.NMArt = { svg, anchors, DIM, places: Object.keys(PL), O };
})();
