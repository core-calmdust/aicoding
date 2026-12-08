/* ブラックホールさがし — the pictures of its skins, drawn with shapes (SVG).
   2026-12-09 ユーザー「ベクターっぽさはあって良い（解像度感も出るし）けど手抜きっぽい感じをやめてほしい…写実っぽくはしなくて良い…
   あくまでも図形描写で美しく」. So: crisp shapes at any size, in the manner of a flat illustration done with care — layers that
   fade into the haze, every mountain / dune / rock / tree with a lit side and a shaded side as separate facets, snow caps with
   ragged edges, rims of light along the tops of hills, gradients instead of flat fills, stars as dots and four-pointed sparkles,
   glints as rows of little lozenges, never a bare stroked line used as a picture.
   Everything is in the picture's own units (1600×1000 sideways, 900×1600 upright; laid out as cover, from the bottom).
   API: BHArt.svg(spec, o, prefix) → '<svg …>'; spec = { id, p (place), hue, grey, fx }; BHArt.bhAt(W, H, o) → [x, y, r];
        BHArt.anchors(p, o) → where the moving layer puts things; BHArt.DIM. */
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
function rng(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
// smooth 1D noise (for ridges, shores, crests)
function N1(seed) {
  const r = rng(seed), T = Array.from({ length: 256 }, () => r() * 2 - 1);
  const n = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(T[i & 255], T[(i + 1) & 255], u); };
  return (x, oct) => { let s = 0, a = .5, f = 1, t = 0; for (let k = 0; k < (oct || 4); k++) { s += n(x * f + k * 17.3) * a; t += a; a *= .5; f *= 2.1; } return s / t; };
}
const gauss = r => (r() + r() + r() - 1.5) / 1.5;

// the palette of a skin: hue-relative colours; yellow hues are moved towards amber and dulled so the sky stays deep
function pal(spec) {
  const h0 = spec.hue, yel = h0 >= 50 && h0 <= 115, h = yel ? 42 + (h0 - 50) * .25 : h0, k = (spec.grey ? .35 : 1) * (yel ? .8 : 1);
  const C = (L, c, dh) => O(L, c * k, h + (dh || 0));
  const dh = ((h - 215 + 540) % 360) - 180, iceH = 215 + dh * .35;
  return { h, k, C, I: (L, c) => O(L, c, iceH),
    zen: C(.13, .04), mid: C(.2, .06, 8), low: C(.29, .075, 18), hz: C(.4, .08, 30), air: C(.58, .09, 45),
    haze: C(.36, .065, 25), glow: C(.8, .1, 30), lite: C(.92, .05, 40), dark: C(.1, .025),
    warm: O(.86, .13, 75), warm2: O(.72, .15, 55), red: O(.62, .22, 25), white: '#ffffff', moon: O(.96, .03, 85) };
}

// ---------------------------------------------------------------- a scene being built: defs and body
function Ctx(spec, o, q) {
  const [W, H] = DIM[o], Z = { spec, o, W, H, L: o === 'l', M: Math.min(W, H), r: rng(spec.id + o), P: pal(spec), q, n: 0, defs: [], b: [] };
  Z.id = () => q + (Z.n++).toString(36);
  Z.add = s => { Z.b.push(s); };
  Z.noise = seed => N1(spec.id + seed);
  return Z;
}
// gradients (in the picture's units); stops = [[offset, colour, opacity]]
const stopsOf = st => st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null || a === 1 ? '' : ` stop-opacity="${f1(a * 1000) / 1000}"`}/>`).join('');
function lin(Z, st, x1, y1, x2, y2) { const id = Z.id(); Z.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}">${stopsOf(st)}</linearGradient>`); return `url(#${id})`; }
function rad(Z, st, cx, cy, r, sy, rot) { const id = Z.id(); const tr = sy != null && sy !== 1 || rot ? ` gradientTransform="translate(${f1(cx)} ${f1(cy)})${rot ? ` rotate(${f1(rot)})` : ''} scale(1 ${sy == null ? 1 : sy}) translate(${f1(-cx)} ${f1(-cy)})"` : '';
  Z.defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"${tr}>${stopsOf(st)}</radialGradient>`); return `url(#${id})`; }
// a soft round light
function glow(Z, x, y, r, col, a, sy) {
  const f = rad(Z, [[0, col, a], [.18, col, a * .5], [.45, col, a * .16], [1, col, 0]], x, y, r, sy);
  Z.add(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(r * (sy || 1))}" fill="${f}"/>`);
}
const clip = (Z, inner) => { const id = Z.id(); Z.defs.push(`<clipPath id="${id}">${inner}</clipPath>`); return `url(#${id})`; };
const poly = pts => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z';
const line = pts => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L');
// a closed smooth curve through points (Catmull-Rom as cubic Béziers)
function smooth(pts, closed) {
  const n = pts.length, P = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2);
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; }
  return d + (closed ? 'Z' : '');
}
// a blob: a closed smooth curve round (x, y), radius rx·ry wobbling with noise
function blob(r, x, y, rx, ry, n, wob, rot) {
  const pts = [], ph = r() * 6.28, rr = Array.from({ length: n }, () => 1 + (r() - .5) * wob * 2), c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + ph, k = rr[i], dx = Math.cos(a) * rx * k, dy = Math.sin(a) * ry * k; pts.push([x + dx * c - dy * s, y + dx * s + dy * c]); }
  return smooth(pts, true);
}
// a four-pointed sparkle (concave sides)
const sparkle = (x, y, s, k) => { k = k || .12; return `M${f1(x - s)} ${f1(y)}Q${f1(x - s * k)} ${f1(y - s * k)} ${f1(x)} ${f1(y - s)}Q${f1(x + s * k)} ${f1(y - s * k)} ${f1(x + s)} ${f1(y)}Q${f1(x + s * k)} ${f1(y + s * k)} ${f1(x)} ${f1(y + s)}Q${f1(x - s * k)} ${f1(y + s * k)} ${f1(x - s)} ${f1(y)}Z`; };
// many dots as one path (round caps of zero-length segments)
const dots = list => list.map(([x, y]) => `M${f1(x)} ${f1(y)}h0`).join('');

// ---------------------------------------------------------------- the sky
function sky(Z, hy, warm) {
  const { W, H, P } = Z;
  Z.add(`<rect width="${W}" height="${H}" fill="${lin(Z, [[0, P.zen], [.5, P.mid], [.82, P.low], [1, P.hz]], 0, 0, 0, hy)}"/>`);
  const w = warm == null ? 1 : warm;
  Z.add(`<rect y="${f1(hy - H * .3)}" width="${W}" height="${f1(H * .3 + 2)}" fill="${lin(Z, [[0, P.air, 0], [.7, P.air, .12 * w], [1, P.air, .32 * w]], 0, hy - H * .3, 0, hy)}"/>`);
}
function space(Z) {
  const { W, H, P, r } = Z;
  Z.add(`<rect width="${W}" height="${H}" fill="${lin(Z, [[0, P.zen], [.6, P.C(.16, .05, 10)], [1, P.C(.19, .055, 20)]], 0, 0, 0, H)}"/>`);
  for (let i = 0; i < 4; i++) glow(Z, r() * W, r() * H, Z.M * (.4 + r() * .4), P.C(.4, .1, (r() - .5) * 80), .16, .6 + r() * .5);
}
// the Milky Way: a tilted band of overlapping soft clouds, a dark lane of dust along it, a brighter heart, a dust of tiny stars
function milkyWay(Z, o) {
  const { W, H, P } = Z, r = rng(Z.spec.id + 'mw' + Z.o), len = Math.hypot(W, H) * .75, w = o.w, top = o.top == null ? H : o.top;
  const tint = P.C(.86, .05, 35), deep = P.C(.62, .09, -15), warm = O(.9, .06, 70);
  let g = '';
  const cl = rad(Z, [[0, tint, .55], [.4, deep, .22], [1, deep, 0]], .5, .5, .5); // objectBoundingBox is not used: one gradient per cloud below
  void cl;
  for (let i = 0; i < 26; i++) { const u = (r() - .5) * len * 1.5, v = gauss(r) * w * .35, rx = w * (1.2 + r() * 2.2), ry = w * (.45 + r() * .5), heart = Math.exp(-((u - len * .12) ** 2) / (len * len * .03));
    const f = rad(Z, [[0, heart > .5 ? warm : tint, (.18 + r() * .16) * (o.a || 1) * (.7 + heart * .6)], [.5, deep, .08 * (o.a || 1)], [1, deep, 0]], o.x + u, o.y + v, rx, ry / rx);
    g += `<ellipse cx="${f1(o.x + u)}" cy="${f1(o.y + v)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}"/>`; }
  // the dark lane: soft dark clouds a little off the middle
  for (let i = 0; i < 12; i++) { const u = (r() - .5) * len * 1.2, rx = w * (.8 + r() * 1.4), ry = w * (.08 + r() * .1), y = o.y - w * .06 + gauss(r) * w * .06;
    const f = rad(Z, [[0, P.zen, .5], [1, P.zen, 0]], o.x + u, y, rx, ry / rx); g += `<ellipse cx="${f1(o.x + u)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}"/>`; }
  const d1 = [], d2 = [];
  for (let i = 0; i < (Z.L ? 900 : 700); i++) { const u = (r() - .5) * len * 1.5, v = gauss(r) * w * .55; (r() < .8 ? d1 : d2).push([o.x + u, o.y + v]); }
  g += `<path d="${dots(d1)}" stroke="${tint}" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/><path d="${dots(d2)}" stroke="#fff" stroke-opacity=".8" stroke-width="2.3" stroke-linecap="round"/>`;
  const cp = top < H ? ` clip-path="${clip(Z, `<rect width="${W}" height="${f1(top)}"/>`)}"` : '';
  Z.add(`<g${cp}><g transform="rotate(${o.ang} ${f1(o.x)} ${f1(o.y)})">${g}</g></g>`);
}
// the stars: tiny dots in two colours, middling ones, and a few bright ones with a halo and a sparkle
function stars(Z, o) {
  o = o || {}; const { W, H, P } = Z, r = rng(Z.spec.id + 'st' + Z.o + (o.seed || '')), top = o.top == null ? H : o.top, n = Math.round(W * top / 2300 * (o.dense || 1));
  const a = [], b = [], c = [], big = [];
  for (let i = 0; i < n; i++) { const x = r() * W, y = Math.pow(r(), o.fade ? 1.25 : 1) * top, z = r(); (z < .55 ? a : z < .86 ? b : z < .985 ? c : big).push([x, y]); }
  let s = `<path d="${dots(a)}" stroke="${P.C(.9, .04, 40)}" stroke-opacity=".5" stroke-width="1.3" stroke-linecap="round"/><path d="${dots(b)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.9" stroke-linecap="round"/>`
    + `<path d="${dots(c)}" stroke="#fff" stroke-opacity=".95" stroke-width="2.8" stroke-linecap="round"/>`;
  Z.add(s);
  big.forEach(([x, y]) => { const sz = 7 + r() * 9, col = r() < .3 ? O(.9, .06, 70) : r() < .5 ? O(.9, .05, 240) : '#ffffff'; glow(Z, x, y, sz * 2.4, col, .35);
    Z.add(`<path d="${sparkle(x, y, sz, .1)}" fill="${col}" opacity=".9"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.8" fill="#fff"/>`); });
}
// a moon: a pale disk with grey seas and small craters; `ph` 0 (full) … 1 (thin crescent), the dark side in earthshine
function moon(Z, x, y, R, ph) {
  const { P } = Z, r = rng(Z.spec.id + 'mn'), base = P.moon;
  glow(Z, x, y, R * 9, P.glow, .2); glow(Z, x, y, R * 3, base, .35);
  const mk = Z.id(), off = R * (2.2 - ph * 1.7);
  Z.defs.push(`<mask id="${mk}"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="#fff"/>${ph > 0 ? `<circle cx="${f1(x + off)}" cy="${f1(y - off * .25)}" r="${f1(R * 1.05)}" fill="#000"/>` : ''}</mask>`);
  Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${P.C(.22, .04, 20)}" opacity=".75"/>`);
  let m = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${rad(Z, [[0, '#fffdf4'], [.7, base], [1, O(.8, .03, 80)]], x - R * .3, y - R * .3, R * 1.4)}"/>`;
  for (let i = 0; i < 5; i++) m += `<path d="${blob(r, x + (r() - .55) * R * 1.1, y + (r() - .5) * R * 1.1, R * (.16 + r() * .2), R * (.12 + r() * .14), 7, .25)}" fill="${O(.72, .02, 80)}" opacity=".55"/>`;
  for (let i = 0; i < 6; i++) { const cx = x + (r() - .5) * R * 1.4, cy = y + (r() - .5) * R * 1.4, cr = R * (.05 + r() * .07); if (Math.hypot(cx - x, cy - y) > R * .85) continue;
    m += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(cr)}" fill="${O(.75, .02, 80)}"/><circle cx="${f1(cx + cr * .2)}" cy="${f1(cy + cr * .2)}" r="${f1(cr * .75)}" fill="${O(.84, .02, 80)}"/>`; }
  Z.add(`<g mask="url(#${mk})">${m}</g>`);
}

// ---------------------------------------------------------------- land
// a profile across the width: [x, y] every `step`
function profile(Z, seed, y0, amp, scale, step, oct) {
  const n = Z.noise(seed), pts = [];
  for (let x = -step * 2; x <= Z.W + step * 2; x += step) pts.push([x, y0 - n(x / scale, oct || 4) * amp * 2]);
  return pts;
}
const area = (pts, bot) => line(pts) + `L${f1(pts[pts.length - 1][0])} ${f1(bot)}L${f1(pts[0][0])} ${f1(bot)}Z`;
// a hill layer: a gradient from its crest down, a rim of light along the crest (a thin band, not a line)
function hill(Z, pts, cTop, cBot, o) {
  o = o || {}; const { H } = Z, y0 = Math.min(...pts.map(p => p[1])), bot = o.bot || H + 2;
  Z.add(`<path d="${area(pts, bot)}" fill="${lin(Z, [[0, cTop], [1, cBot]], 0, y0, 0, Math.min(bot, y0 + (o.depth || H * .25)))}"/>`);
  if (o.rim) { const t = o.rimW || 3, band = line(pts) + 'L' + pts.slice().reverse().map(([x, y]) => `${f1(x)} ${f1(y + t)}`).join('L') + 'Z'; Z.add(`<path d="${band}" fill="${o.rim}" opacity="${o.rimA || .55}"/>`); }
}
// a range of mountains, flat-illustration style: peaks and valleys joined by slightly broken slopes; each peak's left face lit,
// split from the shaded right face by a ragged spine; snow caps (lit / shaded) with a jagged lower edge; haze at the foot
function mountains(Z, o) {
  const { W, H } = Z, r = rng(Z.spec.id + 'mt' + o.seed + Z.o), base = o.base || H;
  const nodes = []; let x = -o.w * .8, peak = true;
  // peaks of very different heights (a few that rule the range, lesser ones between), valleys of different depths, uneven spacing
  while (x < W + o.w) { const y = peak ? o.y - o.amp * (.3 + Math.pow(r(), .7) * .7) : o.y - o.amp * (.02 + r() * .32); nodes.push([x, y, peak]); x += o.w * (peak ? .3 + r() * .55 : .25 + r() * .5) * (.75 + r() * .5); peak = !peak; }
  // a slope: broken into short runs, with now and then a shoulder (a step out and up) so no peak is a plain triangle
  const seg = (a, b) => { const pts = [], n = 7, sh = r() < .6 ? .3 + r() * .4 : -1, shA = o.amp * (.05 + r() * .09);
    for (let i = 1; i < n; i++) { const t = i / n, j = (r() - .5) * o.amp * .05, bump = sh > 0 ? Math.max(0, 1 - Math.abs(t - sh) * 5) * shA : 0; pts.push([lerp(a[0], b[0], t) + j * .5, lerp(a[1], b[1], t) + j - bump]); } return pts; };
  const S = []; for (let i = 0; i < nodes.length - 1; i++) S.push(seg(nodes[i], nodes[i + 1]));
  let out = [[nodes[0][0], base]]; nodes.forEach((n, i) => { out.push([n[0], n[1]]); if (S[i]) out = out.concat(S[i]); }); out.push([nodes[nodes.length - 1][0], base]);
  let lit = '', snowL = '', snowS = '';
  nodes.forEach((p, i) => {
    if (!p[2] || i === 0 || i === nodes.length - 1) return;
    const vl = nodes[i - 1], vr = nodes[i + 1], sb = [p[0] + (vr[0] - p[0]) * (.15 + r() * .2), base], spine = [];
    for (let k = 1; k <= 6; k++) { const t = k / 6; spine.push([lerp(p[0], sb[0], t) + (r() - .5) * o.w * .04, lerp(p[1], sb[1], t)]); }
    const left = [vl, ...S[i - 1]].concat([]).reverse();   // from the peak down to the left valley: S[i-1] runs vl → p
    lit += poly([[p[0], p[1]], ...S[i - 1].slice().reverse(), [vl[0], vl[1]], [lerp(vl[0], p[0], .2), lerp(vl[1], base, .45)], [lerp(vl[0], p[0], .45), base], ...spine.slice().reverse()]);
    void left;
    if (o.snow) {
      const ts = clamp(o.snow * (.7 + r() * .6), .15, .8), at = (a, t) => [lerp(p[0], a[0], t), lerp(p[1], a[1], t)];
      // the cap follows the real outline down each side (shoulders included), then a jagged edge across the face
      const sl = [p, ...S[i - 1].slice().reverse(), vl], sr = [p, ...S[i], vr], dropY = (p[1] + (Math.max(vl[1], vr[1]) - p[1]) * ts);
      const takeTo = list => { const out = []; for (const q of list) { if (q[1] > dropY + (r() - .5) * o.amp * .04) break; out.push([q[0], q[1]]); } if (out.length < 2) out.push(list[1]); return out; };
      const lft = takeTo(sl), rgt = takeTo(sr), L0 = lft[lft.length - 1], R0 = rgt[rgt.length - 1], M0 = at(spine[spine.length - 1], Math.min(.95, (dropY - p[1]) / (base - p[1] + 1) * 1.15));
      const jag = (a, b, n) => { const pts = []; for (let k = 1; k < n; k++) { const t = k / n; pts.push([lerp(a[0], b[0], t) + (r() - .5) * o.w * .02, lerp(a[1], b[1], t) + (k % 2 ? 1 : -.5) * o.amp * (.04 + r() * .07)]); } return pts; };
      snowL += poly([...lft, ...jag(L0, M0, 6), M0, ...spine.filter(q => q[1] < M0[1]).reverse()]);
      snowS += poly([[p[0], p[1]], ...spine.filter(q => q[1] < M0[1]), M0, ...jag(M0, R0, 5), ...rgt.slice().reverse()]);
    }
  });
  const top = o.y - o.amp;
  Z.add(`<path d="${poly(out)}" fill="${o.shade}"/><path d="${lit}" fill="${o.lit}"/>`);
  if (o.snow) Z.add(`<path d="${snowS}" fill="${o.snowS}"/><path d="${snowL}" fill="${o.snowL}"/>`);
  if (o.haze) Z.add(`<path d="${poly(out)}" fill="${lin(Z, [[0, o.haze, 0], [.55, o.haze, (o.hazeA || .6) * .45], [1, o.haze, o.hazeA || .6]], 0, top, 0, Math.min(base, o.y + o.amp * .2))}"/>`);
  return out;
}
// a spruce: tiers of drooping, jagged boughs; the left half lit, the right in shade; snow on the tiers
function spruce(r, x, y, h, acc, snow) {
  const n = 5 + Math.floor(r() * 3), w = h * (.2 + r() * .05);
  acc.s += `M${f1(x - h * .02)} ${f1(y)}h${f1(h * .04)}v${f1(-h * .25)}h${f1(-h * .04)}Z`;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1.25) / n, ty = y - h + t0 * h * .82, by = y - h + Math.min(1, t1) * h * .82, ww = w * (.25 + .75 * Math.min(1, t1)) * (.9 + r() * .2);
    const jag = sd => { const pts = []; const k = 4; for (let j = k; j >= 0; j--) { const u = j / k; pts.push([x + sd * ww * u, by - (j % 2 ? h * .035 : 0) - (1 - u) * h * .02]); } return pts; };
    acc.l += poly([[x, ty], [x - ww * .55, lerp(ty, by, .55)], ...jag(-1).reverse().map(p => p).reverse().reverse()]);
    acc.s += poly([[x, ty], [x + ww * .55, lerp(ty, by, .55)], ...jag(1).reverse().reverse()]);
    if (snow) acc.w += poly([[x, ty + h * .01], [x - ww * .5, lerp(ty, by, .5)], [x - ww * .35, lerp(ty, by, .58)], [x - ww * .12, lerp(ty, by, .4)], [x + ww * .05, lerp(ty, by, .5)], [x + ww * .22, lerp(ty, by, .36)]]);
  }
}
function forest(Z, list, cols, snow) {
  const acc = { l: '', s: '', w: '' }, r = rng(Z.spec.id + 'fo' + list.length + Z.o);
  list.sort((a, b) => a[1] - b[1]).forEach(([x, y, h]) => spruce(r, x, y, h, acc, snow));
  Z.add(`<path d="${acc.s}" fill="${cols.s}"/><path d="${acc.l}" fill="${cols.l}"/>${snow ? `<path d="${acc.w}" fill="${cols.w}"/>` : ''}`);
}
// a broad-leaved tree: a trunk with two limbs, a crown of overlapping round clumps (shade), lit clumps on its moon side
function tree(Z, x, y, h, cols) {
  const r = rng(Z.spec.id + 'tr' + Z.o + f1(x)); let tr = `M${f1(x - h * .035)} ${f1(y)}C${f1(x - h * .02)} ${f1(y - h * .3)} ${f1(x - h * .02)} ${f1(y - h * .45)} ${f1(x - h * .12)} ${f1(y - h * .6)}L${f1(x - h * .1)} ${f1(y - h * .62)}C${f1(x)} ${f1(y - h * .52)} ${f1(x + h * .02)} ${f1(y - h * .5)} ${f1(x + h * .1)} ${f1(y - h * .63)}L${f1(x + h * .12)} ${f1(y - h * .61)}C${f1(x + h * .03)} ${f1(y - h * .45)} ${f1(x + h * .03)} ${f1(y - h * .3)} ${f1(x + h * .035)} ${f1(y)}Z`;
  let sh = '', lt = '';
  for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()), cx = x + Math.cos(a) * d * h * .36, cy = y - h * .7 + Math.sin(a) * d * h * .2, cr = h * (.1 + r() * .08); sh += `M${f1(cx - cr)} ${f1(cy)}a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(cr * 2)} 0a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(-cr * 2)} 0Z`;
    if (Math.cos(a) < .2 && Math.sin(a) < .3) { const lr = cr * .72; lt += `M${f1(cx - cr * .25 - lr)} ${f1(cy - cr * .25)}a${f1(lr)} ${f1(lr)} 0 1 0 ${f1(lr * 2)} 0a${f1(lr)} ${f1(lr)} 0 1 0 ${f1(-lr * 2)} 0Z`; } }
  Z.add(`<path d="${tr}" fill="${cols.s}"/><path d="${sh}" fill="${cols.s}"/><path d="${lt}" fill="${cols.l}" opacity=".9"/>`);
}
// water from the line y down: a gradient; the land above mirrored in it (darker), ripples as thin lozenges, a path of glints under
// a light at gx (rows of little lozenges, wider and further apart towards us, over a soft column of light)
function water(Z, y, mirror, o) {
  o = o || {}; const { W, H, P } = Z, r = rng(Z.spec.id + 'wa' + Z.o);
  Z.add(`<rect y="${f1(y)}" width="${W}" height="${f1(H - y + 2)}" fill="${lin(Z, [[0, P.C(.3, .07, 25)], [.35, P.C(.18, .05, 10)], [1, P.C(.1, .035)]], 0, y, 0, H)}"/>`);
  if (mirror) Z.add(`<g clip-path="${clip(Z, `<rect y="${f1(y)}" width="${W}" height="${f1(H - y)}"/>`)}" opacity="${o.mirrorA || .5}"><g transform="matrix(1 0 0 -1 0 ${f1(y * 2)})">${mirror}</g></g>`);
  Z.add(`<rect y="${f1(y)}" width="${W}" height="${f1(H - y + 2)}" fill="${lin(Z, [[0, P.C(.12, .04), .15], [1, P.C(.06, .03), .7]], 0, y, 0, H)}"/>`);
  let rp = '';
  for (let i = 0; i < (o.ripples || 110); i++) { const t = Math.pow(r(), 1.6), yy = y + 3 + t * (H - y), w = 10 + t * 110 * (.5 + r()), hh = .7 + t * 2.4, x = r() * W;
    rp += `M${f1(x - w)} ${f1(yy)}Q${f1(x)} ${f1(yy - hh)} ${f1(x + w)} ${f1(yy)}Q${f1(x)} ${f1(yy + hh * .6)} ${f1(x - w)} ${f1(yy)}Z`; }
  Z.add(`<path d="${rp}" fill="${P.C(.6, .06, 30)}" opacity=".22"/>`);
  if (o.gx != null) {
    const col = o.gcol || O(.95, .05, 80);
    glow(Z, o.gx, lerp(y, H, .35), (H - y) * .7, col, .16, 1.6 / (Z.L ? 1 : 1.4));
    let g = '';
    for (let k = 0; k < 40; k++) { const t = Math.pow(k / 40, 1.5), yy = y + 2 + t * (H - y), spread = (o.gw || 20) + t * (o.gwz || W * .07);
      const m = 1 + Math.floor(r() * 3);
      for (let j = 0; j < m; j++) { const x = o.gx + gauss(r) * spread, w = (3 + t * 34) * (.5 + r() * .8), hh = .8 + t * 3.2;
        g += `M${f1(x - w)} ${f1(yy)}L${f1(x)} ${f1(yy - hh)}L${f1(x + w)} ${f1(yy)}L${f1(x)} ${f1(yy + hh)}Z`; } }
    Z.add(`<path d="${g}" fill="${col}" opacity=".75"/>`);
  }
  Z.add(`<rect y="${f1(y - 1)}" width="${W}" height="2.5" fill="${P.C(.6, .06, 30)}" opacity=".35"/>`);
}
// windows that glow: rectangles over a soft light
function lit(Z, rects, col) {
  rects.forEach(([x, y, w, h]) => glow(Z, x + w / 2, y + h / 2, Math.max(w, h) * 2.6, col, .32));
  Z.add(`<path d="${rects.map(([x, y, w, h]) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`).join('')}" fill="${col}"/>`);
}
// smoke from a chimney: soft round puffs drifting
function smoke(Z, x, y, s) { const r = rng(Z.spec.id + 'sm'); for (let i = 0; i < 6; i++) { const t = i / 6; glow(Z, x + t * s * 1.4 + (r() - .5) * s * .2, y - t * s * 2.4, s * (.18 + t * .4), '#d8dce8', .22 * (1 - t)); } }

// ---------------------------------------------------------------- spheres
// a planet: its disk filled, bands across it (wavy strips) in a tilted frame, a storm, the night side shaded off, an atmosphere rim
function planet(Z, x, y, R, o) {
  const r = rng(Z.spec.id + 'pl' + (o.seed || '') + Z.o), n = Z.noise('pl' + (o.seed || '')), cp = clip(Z, `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}"/>`), lx = o.lx == null ? -.6 : o.lx, ly = o.ly == null ? -.5 : o.ly;
  if (o.atm) glow(Z, x, y, R * 1.25, o.atm, .35);
  let g = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${o.base}"/>`;
  if (o.bands) { let bnd = ''; const nb = o.bands.length;
    for (let i = 0; i < (o.nb || 14); i++) { const t = (i + r() * .6) / (o.nb || 14), yy = y - R + t * R * 2, th = R * (.04 + r() * .1), col = o.bands[i % nb], pts = [], pts2 = [];
      for (let k = 0; k <= 16; k++) { const xx = x - R * 1.2 + k / 16 * R * 2.4; pts.push([xx, yy + n(k * .4 + i * 3.1, 3) * R * .08]); pts2.push([xx, yy + th + n(k * .45 + i * 2.3 + 40, 3) * R * .08]); }
      bnd += `<path d="${smooth(pts)}L${pts2.slice().reverse().map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}Z" fill="${col}" opacity="${f1(.55 + r() * .4)}"/>`; }
    g += `<g transform="rotate(${o.tilt || 0} ${f1(x)} ${f1(y)})">${bnd}</g>`; }
  if (o.extra) g += o.extra(cp);
  // the shading: lit from (lx, ly); a soft terminator, then the night side
  g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${rad(Z, [[0, '#000', 0], [.5, '#000', 0], [.72, o.night || '#05030c', .55], [.9, o.night || '#05030c', .9], [1, o.night || '#05030c', .95]], x + lx * R * .55, y + ly * R * .55, R * 1.75)}"/>`;
  g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${rad(Z, [[0, '#fff', .28], [1, '#fff', 0]], x + lx * R * .5, y + ly * R * .5, R * .7)}"/>`;
  if (o.atm) g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${rad(Z, [[.86, o.atm, 0], [.97, o.atm, .45], [1, o.atm, .8]], x, y, R)}"/>`;
  Z.add(`<g clip-path="${cp}">${g}</g>`);
  // the air: a soft band of light round the limb, brightest at the edge itself, fading outwards
  if (o.atm) { const k = Math.min(.06, 30 / R + .015), Ro = R * (1 + k), e = R / Ro; Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Ro)}" fill="${rad(Z, [[e - k * 1.2, o.atm, 0], [e - .002, o.atm, .5], [e, mix(o.atm, '#ffffff', .4), .8], [e + (1 - e) * .3, o.atm, .3], [1, o.atm, 0]], x, y, Ro)}"/>`); }
}
// a lumpy rock (an asteroid, an iceberg): an outline of n points, facets lit by how much they face the light (lx, ly), craters
function rock(Z, r, x, y, R, cols, o) {
  o = o || {}; const n = 9 + Math.floor(r() * 5), pts = [], lx = o.lx == null ? -.75 : o.lx, ly = o.ly == null ? -.65 : o.ly;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .3, k = .72 + r() * .45; pts.push([x + Math.cos(a) * R * k, y + Math.sin(a) * R * k * (o.sq || 1)]); }
  if (o.flat) pts.forEach(p => { p[1] = Math.min(p[1], y + R * o.flat); });
  let s = `<path d="${poly(pts)}" fill="${cols.s}"/>`;
  const cx = x + lx * R * .15, cy = y + ly * R * .12 * (o.sq || 1);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2 - x, my = (a[1] + b[1]) / 2 - y, d = Math.hypot(mx, my) || 1, l = clamp((mx * lx + my * ly) / d, 0, 1);
    if (l < .1) continue; s += `<path d="${poly([[cx, cy], a, b])}" fill="${l > .6 ? cols.l : cols.m}" opacity="${f1(.5 + l * .5)}"/>`; }
  // craters: a pale rim, a bowl in shadow on the side towards the light (its far wall catches the light)
  if (o.craters) for (let i = 0; i < o.craters; i++) { const ex = x + (r() - .5) * R * .9, ey = y + (r() - .5) * R * (o.sq || 1) * .8, er = R * (.07 + r() * .09);
    s += `<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="${f1(er)}" ry="${f1(er * .75)}" fill="${cols.l}" opacity=".35"/><ellipse cx="${f1(ex + lx * er * .18)}" cy="${f1(ey + ly * er * .14)}" rx="${f1(er * .82)}" ry="${f1(er * .6)}" fill="${cols.s}" opacity=".8"/>`; }
  Z.add(s);
}

// ---------------------------------------------------------------- the black hole (the event-horizon skins)
function bhAt(W, H, o) { const M = Math.min(W, H); return o === 'l' ? [W * .8, H * .3, M * .1] : [W * .6, H * .22, M * .13]; }
function blackHole(Z, cx, cy, R) {
  const { P } = Z, hot = O(.97, .05, P.h + 30), mid = O(.78, .17, P.h), deep = O(.5, .17, P.h - 12);
  const ell = (rx, ry, x0, y0) => `M${f1(x0 - rx)} ${f1(y0)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
  glow(Z, cx, cy, R * 9, mid, .16); glow(Z, cx, cy, R * 4, mid, .22);
  const rings = [[2.9, .56, deep, .5], [2.4, .46, mid, .55], [1.95, .37, hot, .5], [1.55, .29, hot, .8]];
  const disk = (half) => { const cp = clip(Z, half === 'top' ? `<rect x="${f1(cx - R * 4)}" y="${f1(cy - R * 4)}" width="${f1(R * 8)}" height="${f1(R * 4)}"/>` : `<rect x="${f1(cx - R * 4)}" y="${f1(cy)}" width="${f1(R * 8)}" height="${f1(R * 4)}"/>`);
    let s = ''; rings.forEach(([rx, ry, col, a], i) => { const nx = rings[i + 1]; s += `<path d="${ell(R * rx, R * ry, cx, cy)}${nx ? ell(R * nx[0], R * nx[1], cx, cy) : ell(R * 1.15, R * .2, cx, cy)}" fill="${col}" fill-rule="evenodd" opacity="${a}"/>`; });
    s += `<path d="${ell(R * 2.9, R * .56, cx, cy)}${ell(R * 1.15, R * .2, cx, cy)}" fill="${lin(Z, [[0, hot, .45], [.4, hot, 0], [.7, '#000', 0], [1, '#000', .45]], cx - R * 3, cy, cx + R * 3, cy)}" fill-rule="evenodd"/>`;
    Z.add(`<g clip-path="${cp}">${s}</g>`); };
  // the photon ring and the far side of the disk bent up over the shadow (an arch), thinner beneath
  Z.add(`<path d="${ell(R * 1.42, R * 1.36, cx, cy)}${ell(R * 1.12, R * 1.08, cx, cy)}" fill="${rad(Z, [[.75, hot, .0], [.82, hot, .9], [1, mid, .1]], cx, cy, R * 1.42)}" fill-rule="evenodd"/>`);
  disk('top');
  Z.add(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R * 1.04)}" fill="${hot}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="#030207"/>`);
  disk('bot');
  Z.add(`<path d="${sparkle(cx - R * 2.2, cy, R * .9, .06)}" fill="#fff" opacity=".7"/>`);
}

// a shape lit along one edge: the shape in the light colour, then the same shape in its body colour moved away from the light by
// (dx, dy) and clipped to the first, so a crisp band of light is left on the side towards the light
function rimmed(Z, d, body, light, dx, dy, extra) {
  const cp = clip(Z, `<path d="${d}"/>`);
  // two steps: half the shift at half strength, then the whole shift — a rim that falls off in a band, as flat art does it
  return `<path d="${d}" fill="${light}"${extra || ''}/><g clip-path="${cp}"><path d="${d}" fill="${body}" opacity=".55" transform="translate(${f1(dx * .45)} ${f1(dy * .45)})"/><path d="${d}" fill="${body}" transform="translate(${f1(dx)} ${f1(dy)})"${extra || ''}/></g>`;
}

// a bank of cloud: round billows along a flat foot, lit along the top, a darker foot
function cloud(Z, r, x, y, w, h, cols) {
  let d = ''; const n = 5 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, cx = x - w / 2 + t * w + (r() - .5) * w / n * .5, cr = h * (.35 + Math.sin(t * Math.PI) * .65) * (.75 + r() * .4), cy = y - cr * .35;
    d += `M${f1(cx - cr)} ${f1(cy)}a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(cr * 2)} 0a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(-cr * 2)} 0Z`; }
  d += `M${f1(x - w / 2 - h * .2)} ${f1(y)}Q${f1(x - w / 2)} ${f1(y - h * .3)} ${f1(x - w * .3)} ${f1(y - h * .32)}H${f1(x + w * .3)}Q${f1(x + w / 2)} ${f1(y - h * .3)} ${f1(x + w / 2 + h * .2)} ${f1(y)}Z`;
  const cut = clip(Z, `<rect x="${f1(x - w)}" y="${f1(y - h * 3)}" width="${f1(w * 2)}" height="${f1(h * 3)}"/>`);
  Z.add(`<g clip-path="${cut}" opacity="${cols.a || 1}">${rimmed(Z, d, lin(Z, [[0, cols.d], [1, cols.f || cols.d]], 0, y - h, 0, y), cols.l, cols.dx || 0, h * .12)}</g>`);
}

// ---------------------------------------------------------------- places
const PL = {};
// 天文台: rolling hills under the Milky Way, the observatory's dome with its slit open, a cottage with lit windows, spruces
PL.obs = Z => {
  const { W, H, L, M, P } = Z, hy = H * .74;
  sky(Z, hy); milkyWay(Z, { ang: L ? -24 : -62, x: W * .5, y: H * .34, w: H * (L ? .1 : .07), top: hy + 20 }); stars(Z, { top: hy, fade: 1 });
  mountains(Z, { seed: 'o1', y: hy + H * .01, amp: H * .07, w: W * .12, base: hy + H * .1, shade: P.C(.2, .05, 8), lit: P.C(.27, .06, 20), haze: P.haze, hazeA: .55 });
  hill(Z, profile(Z, 'h1', hy + H * .04, H * .02, W * .5, 8), P.C(.2, .05, 5), P.C(.12, .035), { rim: P.C(.45, .06, 30), rimA: .35 });
  const ox = W * (L ? .7 : .62), R = M * (L ? .085 : .11), oy = hy + H * .07, dT = oy - R * .7;
  const hp = profile(Z, 'h2', oy + R * .05, H * .015, W * .6, 8); hp.forEach(p => { p[1] -= Math.exp(-((p[0] - ox) ** 2) / (W * W * .02)) * H * .02; });
  // the drum: a band of light on its moon side
  Z.add(`<rect x="${f1(ox - R)}" y="${f1(dT)}" width="${f1(R * 2)}" height="${f1(oy - dT + 4)}" fill="${lin(Z, [[0, P.C(.62, .025, 20)], [.35, P.C(.42, .03, 15)], [1, P.C(.14, .03)]], ox - R, 0, ox + R, 0)}"/>`);
  Z.add(`<path d="M${f1(ox - R)} ${f1(dT + R * .2)}h${f1(R * 2)}v${f1(R * .03)}h${f1(-R * 2)}Z" fill="${P.C(.12, .03)}" opacity=".6"/>`);
  // the dome: metal panels in a gradient, a highlight, the slit (dim warm light inside) with the telescope in it
  const dome = `M${f1(ox - R * 1.04)} ${f1(dT)}A${f1(R * 1.04)} ${f1(R * 1.04)} 0 0 1 ${f1(ox + R * 1.04)} ${f1(dT)}Z`;
  Z.add(`<path d="${dome}" fill="${rad(Z, [[0, P.C(.85, .02, 30)], [.35, P.C(.6, .025, 20)], [1, P.C(.2, .035, 10)]], ox - R * .45, dT - R * .7, R * 1.6)}"/>`);
  let gores = ''; for (let i = -3; i <= 3; i++) { const a = i / 4 * Math.PI / 2; gores += `M${f1(ox + Math.sin(a) * R * 1.04)} ${f1(dT)}Q${f1(ox + Math.sin(a) * R * .9)} ${f1(dT - R * .8)} ${f1(ox)} ${f1(dT - R * 1.04)}`; }
  Z.add(`<path d="${gores}" fill="none" stroke="${P.C(.25, .03)}" stroke-opacity=".35" stroke-width="${f1(R * .015)}"/>`);
  Z.add(`<path d="M${f1(ox - R * .13)} ${f1(dT - R * 1.02)}L${f1(ox + R * .13)} ${f1(dT - R * 1.02)}L${f1(ox + R * .16)} ${f1(dT)}L${f1(ox - R * .16)} ${f1(dT)}Z" fill="${lin(Z, [[0, P.C(.12, .03)], [1, O(.45, .08, 55)]], 0, dT - R, 0, dT)}"/>`);
  Z.add(`<path d="M${f1(ox - R * .05)} ${f1(dT - R * .25)}l${f1(R * .34)} ${f1(-R * .55)}l${f1(R * .1)} ${f1(R * .06)}l${f1(-R * .3)} ${f1(R * .58)}Z" fill="${P.C(.08, .02)}"/>`);
  Z.add(`<path d="${dome}" fill="${lin(Z, [[0, '#fff', .0], [.25, '#fff', .18], [.32, '#fff', 0]], ox - R, 0, ox + R, 0)}"/>`);
  lit(Z, [[ox + R * .32, oy - R * .5, R * .22, R * .36]], O(.84, .1, 70));
  // the cottage: a wall, a gable roof with its lit edge, a chimney, two windows; smoke
  const hx = ox - R * 2.7, hw = R * .95, hh = R * .55, hb = oy + R * .1;
  Z.add(`<path d="M${f1(hx - hw / 2)} ${f1(hb)}V${f1(hb - hh)}H${f1(hx + hw / 2)}V${f1(hb)}Z" fill="${lin(Z, [[0, P.C(.26, .04, 20)], [1, P.C(.14, .03)]], 0, hb - hh, 0, hb)}"/>`);
  Z.add(`<path d="M${f1(hx + hw * .18)} ${f1(hb - hh - R * .1)}h${f1(R * .1)}v${f1(-R * .3)}h${f1(-R * .1)}Z" fill="${P.C(.12, .03)}"/>`);
  Z.add(`<path d="M${f1(hx - hw * .62)} ${f1(hb - hh + 2)}L${f1(hx)} ${f1(hb - hh - R * .45)}L${f1(hx + hw * .62)} ${f1(hb - hh + 2)}Z" fill="${P.C(.12, .03)}"/><path d="M${f1(hx - hw * .62)} ${f1(hb - hh + 2)}L${f1(hx)} ${f1(hb - hh - R * .45)}L${f1(hx)} ${f1(hb - hh - R * .38)}L${f1(hx - hw * .5)} ${f1(hb - hh + 2)}Z" fill="${P.C(.45, .05, 30)}" opacity=".7"/>`);
  lit(Z, [[hx - hw * .32, hb - hh * .7, R * .17, R * .15], [hx + hw * .1, hb - hh * .7, R * .17, R * .15]], P.warm);
  smoke(Z, hx + hw * .23, hb - hh - R * .55, R * .5);
  hill(Z, hp, P.C(.17, .045), P.C(.08, .025), { rim: P.C(.5, .06, 30), rimA: .4 });
  const r = rng(Z.spec.id + 'otr'), T = [];
  for (let i = 0; i < (L ? 26 : 16); i++) { const x = r() < .7 ? r() * W * .42 : W * (.86 + r() * .16), z = r(); T.push([x, hy + H * (.06 + z * .2), H * (.05 + z * .12)]); }
  forest(Z, T, { l: P.C(.2, .05, -15), s: P.C(.1, .035, -10) });
};
// 海辺: the sea under the moon, a path of glints, a headland of faceted rock with a lighthouse and its beam
PL.sea = Z => {
  const { W, H, L, M, P } = Z, hy = H * .64, r = rng(Z.spec.id + 'sea');
  sky(Z, hy, 1.2); milkyWay(Z, { ang: L ? -20 : -64, x: W * .55, y: H * .3, w: H * (L ? .09 : .065), top: hy, a: .8 }); stars(Z, { top: hy, fade: 1 });
  const mx = W * (L ? .34 : .4), my = H * (L ? .32 : .27), mR = M * .045;
  moon(Z, mx, my, mR, .55);
  // low clouds along the horizon, lit on their moon side
  for (let i = 0; i < (L ? 4 : 3); i++) { const cx = W * (i + .2 + r() * .6) / (L ? 4 : 3), cw = W * (.14 + r() * .1) * (L ? 1 : 1.5), cy = hy - H * (.004 + r() * .06); if (Math.abs(cx - mx) < cw * .4 && cy < my + mR * 3) continue; cloud(Z, r, cx, cy, cw, H * (.035 + r() * .03), { d: P.C(.27, .06, 18), f: P.C(.24, .06, 16), l: mix(P.C(.5, .06, 40), P.moon, .25), dx: (mx - cx) / W * -14, a: .9 }); }
  water(Z, hy, null, { gx: mx, gw: mR * 1.2, gwz: W * .08 });
  // the headland: faceted rock running off the right edge
  const cx0 = W * (L ? .72 : .55), top = H * (L ? .58 : .6);
  const out = [[cx0 - W * .06, H + 2], [cx0 - W * .035, H * .8], [cx0 - W * .04, H * .72], [cx0 - W * .01, H * .66], [cx0 - W * .015, top + H * .03], [cx0 + W * .02, top], [cx0 + W * .1, top - H * .01], [W * .9, top + H * .005], [W + 4, top - H * .005], [W + 4, H + 2]];
  Z.add(`<path d="${poly(out)}" fill="${P.C(.12, .03, 10)}"/>`);
  const fac = [[[cx0 - W * .035, H * .8], [cx0 - W * .04, H * .72], [cx0 - W * .01, H * .66], [cx0 + W * .01, H * .74], [cx0, H * .86]], [[cx0 - W * .01, H * .66], [cx0 - W * .015, top + H * .03], [cx0 + W * .02, top], [cx0 + W * .035, top + H * .06], [cx0 + W * .01, H * .74]], [[cx0 - W * .06, H + 2], [cx0 - W * .035, H * .8], [cx0, H * .86], [cx0 + W * .015, H + 2]]];
  Z.add(fac.map((f, i) => `<path d="${poly(f)}" fill="${[P.C(.36, .04, 25), P.C(.3, .04, 25), P.C(.24, .035, 20)][i]}"/>`).join(''));
  Z.add(`<path d="${poly([[cx0 + W * .02, top], [W + 4, top - H * .005], [W + 4, top + H * .02], [cx0 + W * .04, top + H * .015]])}" fill="${P.C(.22, .05, -20)}"/>`);
  // foam where the sea meets the rock
  let fm = ''; for (let i = 0; i < 9; i++) { const y = H * (.7 + i * .035), x = cx0 - W * (.045 + r() * .02) + (y - H * .7) * -.1; fm += `M${f1(x - 26)} ${f1(y)}Q${f1(x)} ${f1(y - 3)} ${f1(x + 22)} ${f1(y)}Q${f1(x)} ${f1(y + 2)} ${f1(x - 26)} ${f1(y)}Z`; }
  Z.add(`<path d="${fm}" fill="#ffffff" opacity=".35"/>`);
  // the lighthouse: a tapering tower in red and white bands, lit on its moon side, the lantern and its beam
  const lx = cx0 + W * (L ? .1 : .16), lb = top - H * .004, lh = H * (L ? .17 : .12), lw = lh * .16;
  const tw = poly([[lx - lw / 2, lb], [lx - lw * .34, lb - lh], [lx + lw * .34, lb - lh], [lx + lw / 2, lb]]), cpT = clip(Z, `<path d="${tw}"/>`);
  let bands = ''; for (let i = 0; i < 3; i++) bands += `<rect x="${f1(lx - lw)}" y="${f1(lb - lh * (.18 + i * .3))}" width="${f1(lw * 2)}" height="${f1(lh * .14)}" fill="${O(.5, .16, 25)}"/>`;
  Z.add(`<g clip-path="${cpT}"><rect x="${f1(lx - lw)}" y="${f1(lb - lh)}" width="${f1(lw * 2)}" height="${f1(lh)}" fill="${P.C(.85, .02, 40)}"/>${bands}<rect x="${f1(lx - lw)}" y="${f1(lb - lh)}" width="${f1(lw * 2)}" height="${f1(lh)}" fill="${lin(Z, [[0, '#000', 0], [.45, '#000', .1], [1, '#000', .65]], lx - lw / 2, 0, lx + lw / 2, 0)}"/></g>`);
  const ly = lb - lh - lw * .4;
  Z.add(`<path d="M${f1(lx - lw * .5)} ${f1(lb - lh)}h${f1(lw)}v${f1(-lw * .12)}h${f1(-lw)}Z" fill="${P.C(.12, .02)}"/><rect x="${f1(lx - lw * .28)}" y="${f1(ly - lw * .25)}" width="${f1(lw * .56)}" height="${f1(lw * .42)}" fill="${O(.97, .08, 85)}"/><path d="M${f1(lx - lw * .38)} ${f1(ly - lw * .25)}L${f1(lx)} ${f1(ly - lw * .62)}L${f1(lx + lw * .38)} ${f1(ly - lw * .25)}Z" fill="${P.C(.12, .02)}"/>`);
  glow(Z, lx, ly, lw * 5, P.warm, .6); glow(Z, lx, ly, lw * 16, P.warm, .14);
  Z.add(`<path d="M${f1(lx)} ${f1(ly - 2)}L${f1(lx - W * .5)} ${f1(ly - H * .07)}L${f1(lx - W * .5)} ${f1(ly + H * .035)}L${f1(lx)} ${f1(ly + 2)}Z" fill="${lin(Z, [[0, P.warm, .4], [.5, P.warm, .1], [1, P.warm, 0]], lx, 0, lx - W * .5, 0)}"/>`);
};
// 砂丘: rows of dunes, each with a long gentle slope towards the moon and a steep slip face in shade; the crest line runs down
// towards us between the two; ripples on the lit slopes; the far rows fade into the haze
PL.dune = Z => {
  const { W, H, L, M, P } = Z, hy = H * .68, r = rng(Z.spec.id + 'du');
  sky(Z, hy, 1.2); milkyWay(Z, { ang: L ? -30 : -66, x: W * .5, y: H * .3, w: H * .09, top: hy }); stars(Z, { top: hy, fade: 1 });
  moon(Z, W * (L ? .2 : .26), H * .15, M * .032, .75);
  const rows = 5;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1), y0 = lerp(hy + H * .02, H * .98, Math.pow(t, 1.25)), amp = lerp(H * .03, H * .14, t), sp = lerp(W * .16, W * .55, t) * (L ? 1 : 1.3), fog = Math.pow(1 - t, 1.5) * .7;
    const lt = mix(P.C(lerp(.38, .62, t), .08, 45), P.haze, fog), dk = mix(P.C(lerp(.2, .22, t), .06, 20), P.haze, fog * .9), body2 = mix(P.C(.14, .04, 15), P.haze, fog);
    const bot = y0 + amp * 2.5 + H * .1;
    // the dunes: valley → (long windward slope) → crest → (short slip face) → next valley
    const V = []; let x = -sp * (.3 + r() * .5); while (x < W + sp) { V.push([x, y0 + amp * (r() - .3) * .35]); x += sp * (.55 + r() * .8); }
    const sil = [], shade = [], ripples = [];
    for (let i = 0; i < V.length - 1; i++) {
      const [ax, ay] = V[i], [bx, by] = V[i + 1], cxp = ax + (bx - ax) * (.66 + r() * .14), cyp = y0 - amp * (.35 + Math.pow(r(), .6) * .75);
      for (let j = 0; j <= 12; j++) { const u = j / 12, e = 1 - Math.pow(1 - Math.pow(u, 1.6), 1.25); sil.push([lerp(ax, cxp, u), lerp(ay, cyp, e)]); }
      const slip = []; for (let j = 1; j <= 6; j++) { const u = j / 6; slip.push([lerp(cxp, bx, u), lerp(cyp, by, Math.pow(u, .8))]); }
      sil.push(...slip);
      // the crest line turning down towards us, and the slip face to its right in shade
      const ex = cxp - (bx - ax) * (.05 + r() * .08), ey = by + amp * (1.1 + r() * .5), qx = cxp + (bx - cxp) * .15, qy = lerp(cyp, ey, .5);
      shade.push(`M${f1(cxp)} ${f1(cyp)}` + slip.map(([a, b]) => `L${f1(a)} ${f1(b)}`).join('') + `Q${f1(bx - (bx - cxp) * .1)} ${f1(lerp(by, ey, .8))} ${f1(ex)} ${f1(ey)}Q${f1(qx)} ${f1(qy)} ${f1(cxp)} ${f1(cyp)}Z`);
      if (t > .3) for (let j = 0; j < 6 + t * 10; j++) { const u = .15 + r() * .75, px = lerp(ax, cxp, u) - (r()) * (bx - ax) * .15, py = lerp(ay, cyp, u) + amp * (.15 + r() * (.4 + t)); ripples.push([px, py, (8 + t * 30) * (.6 + r() * .6)]); }
    }
    const d = line(sil) + `L${f1(W + sp)} ${f1(bot)}L${f1(-sp)} ${f1(bot)}Z`, cp = clip(Z, `<path d="${d}"/>`);
    Z.add(`<path d="${d}" fill="${lin(Z, [[0, lt], [.5, mix(lt, body2, .45)], [1, body2]], 0, y0 - amp, 0, bot)}"/>`);
    let rp = ''; ripples.forEach(([px, py, w]) => { rp += `M${f1(px - w)} ${f1(py)}Q${f1(px)} ${f1(py - 1.5 - t * 2)} ${f1(px + w)} ${f1(py + w * .12)}Q${f1(px)} ${f1(py + 1.2)} ${f1(px - w)} ${f1(py)}Z`; });
    Z.add(`<g clip-path="${cp}"><path d="${shade.join('')}" fill="${lin(Z, [[0, dk], [1, mix(dk, body2, .6)]], 0, y0 - amp, 0, bot)}"/><path d="${rp}" fill="${mix(lt, '#ffffff', .25)}" opacity="${f1(.18 + t * .14)}"/>`
      + `<path d="${line(sil)}${sil.slice().reverse().map(([a, b], i) => `${i ? 'L' : 'L'}${f1(a)} ${f1(b + 1.5 + t * 2)}`).join('')}Z" fill="${mix(lt, '#ffffff', .4)}" opacity="${f1(.35 + t * .2)}"/></g>`);
  }
};
// 雪山: three ranges with snow, the nearest in front; a dark spruce forest at the foot
PL.peak = Z => {
  const { W, H, L, P } = Z, hy = H * .6;
  sky(Z, hy, .9); milkyWay(Z, { ang: L ? -18 : -60, x: W * .5, y: H * .24, w: H * .09, top: hy }); stars(Z, { top: hy * .95, fade: 1 });
  mountains(Z, { seed: 'p1', y: hy - H * .02, amp: H * .22, w: W * .18, base: hy + H * .12, shade: P.C(.3, .05, 10), lit: P.C(.42, .05, 25), snow: .45, snowL: P.C(.9, .03, 40), snowS: P.C(.62, .05, -15), haze: P.haze, hazeA: .55 });
  Z.add(`<rect y="${f1(hy - H * .06)}" width="${W}" height="${f1(H * .14)}" fill="${lin(Z, [[0, P.air, 0], [.6, P.air, .16], [1, P.air, 0]], 0, hy - H * .06, 0, hy + H * .08)}"/>`);
  mountains(Z, { seed: 'p2', y: hy + H * .12, amp: H * .2, w: W * (L ? .22 : .3), base: H * .95, shade: P.C(.17, .045), lit: P.C(.3, .05, 20), snow: .42, snowL: P.C(.86, .035, 40), snowS: P.C(.5, .06, -15), haze: P.C(.2, .05), hazeA: .75 });
  Z.add(`<rect y="${f1(H * .74)}" width="${W}" height="${f1(H * .12)}" fill="${lin(Z, [[0, P.air, 0], [.7, P.air, .14], [1, P.air, 0]], 0, H * .74, 0, H * .86)}"/>`);
  const fh = profile(Z, 'pf', H * .87, H * .025, W * .35, 10); hill(Z, fh, P.C(.13, .04, 10), P.C(.05, .02), { rim: P.C(.4, .06, 30), rimA: .35 });
  const r = rng(Z.spec.id + 'pf'), T = []; for (let i = 0; i < (L ? 55 : 36); i++) { const z = r(), x = r() * W, gy = fh[clamp(Math.round((x + 20) / 10), 0, fh.length - 1)][1]; T.push([x, gy + H * (.01 + z * .12), H * (.05 + z * .09)]); }
  forest(Z, T, { l: P.C(.16, .045, -15), s: P.C(.08, .03, -10) });
};
// 湖: still water mirrors the peaks, the shore of spruces and a cabin with a lit window
PL.lake = Z => {
  const { W, H, L, M, P } = Z, hy = H * .58, n0 = Z.n;
  sky(Z, hy, 1); milkyWay(Z, { ang: L ? -22 : -60, x: W * .45, y: H * .26, w: H * .09, top: hy }); stars(Z, { top: hy, fade: 1 });
  const start = Z.b.length;
  mountains(Z, { seed: 'l1', y: hy - H * .01, amp: H * .17, w: W * .2, base: hy + 1, shade: P.C(.26, .05, 10), lit: P.C(.38, .05, 25), snow: .4, snowL: P.C(.88, .03, 40), snowS: P.C(.58, .05, -15), haze: P.haze, hazeA: .5 });
  const r = rng(Z.spec.id + 'lk'), T = []; for (let i = 0; i < (L ? 90 : 55); i++) T.push([r() * W, hy + 1, H * (.02 + r() * .035)]);
  forest(Z, T, { l: P.C(.18, .045, -15), s: P.C(.1, .03, -10) });
  const cx = W * (L ? .3 : .35), cw = M * .05;
  Z.add(`<path d="M${f1(cx - cw / 2)} ${f1(hy)}V${f1(hy - cw * .5)}L${f1(cx)} ${f1(hy - cw * .85)}L${f1(cx + cw / 2)} ${f1(hy - cw * .5)}V${f1(hy)}Z" fill="${P.C(.12, .03)}"/>`);
  const land = Z.b.slice(start).join('');
  lit(Z, [[cx - cw * .2, hy - cw * .4, cw * .22, cw * .2]], P.warm);
  void n0;
  water(Z, hy, land, { mirrorA: .55, ripples: 70 });
  glow(Z, cx, hy + cw * .5, cw * 1.2, P.warm, .25, 2.5);
  // reeds at the near shore
  const rr = rng(Z.spec.id + 'rd'); let rd = ''; for (let i = 0; i < 60; i++) { const x = (rr() < .5 ? rr() * .25 : .78 + rr() * .22) * W, h = H * (.04 + rr() * .08), b = H + 2; rd += `M${f1(x - 2)} ${f1(b)}Q${f1(x + (rr() - .5) * 10)} ${f1(b - h * .6)} ${f1(x + (rr() - .5) * 14)} ${f1(b - h)}Q${f1(x + 1)} ${f1(b - h * .5)} ${f1(x + 2)} ${f1(b)}Z`; }
  Z.add(`<path d="${rd}" fill="${P.C(.08, .03)}"/>`);
};
// 街: three rows of towers in the city's haze, set-back tops, masts with red lights, windows lit in clusters
PL.city = Z => {
  const { W, H, L, P } = Z, hy = H * .64, r = rng(Z.spec.id + 'ct'), n = Z.noise('win');
  sky(Z, hy, 1.8); stars(Z, { top: hy, fade: 1, dense: .45 }); milkyWay(Z, { ang: L ? -14 : -60, x: W * .45, y: H * .25, w: H * .08, top: hy, a: .3 });
  Z.add(`<rect y="${f1(hy - H * .45)}" width="${W}" height="${f1(H * .45 + H)}" fill="${lin(Z, [[0, P.warm2, 0], [.45, P.warm2, .14], [1, P.warm2, .3]], 0, hy - H * .45, 0, H)}"/>`);
  const reds = [];
  const row = (baseY, hMin, hMax, fog, scale, wa) => {
    let x = -W * .03; const B = [];
    while (x < W * 1.03) { const w = W * (.03 + r() * .05) * scale * (L ? 1 : 1.5), h = hMin + Math.pow(r(), 1.6) * (hMax - hMin); B.push({ x, w, h, y: baseY - h }); x += w * (.8 + r() * .3); }
    B.sort(() => r() - .5);
    const face = mix(P.C(.17, .035, 10), P.haze, fog), side = mix(P.C(.09, .03), P.haze, fog), topc = mix(P.C(.45, .07, 50), P.haze, fog);
    let F = '', S = '', T = '', Wn = [], Wd = '';
    B.forEach(b => {
      const sw = b.w * (.12 + r() * .12), set = r() < .45 ? [b.w * (.15 + r() * .2), b.h * (.05 + r() * .08)] : null;
      F += `M${f1(b.x)} ${f1(b.y)}h${f1(b.w - sw)}V${f1(H + 2)}H${f1(b.x)}Z`; S += `M${f1(b.x + b.w - sw)} ${f1(b.y)}h${f1(sw)}V${f1(H + 2)}h${f1(-sw)}Z`;
      T += `M${f1(b.x)} ${f1(b.y)}h${f1(b.w - sw)}v${f1(2.5)}h${f1(-(b.w - sw))}Z`;
      if (set) { F += `M${f1(b.x + set[0])} ${f1(b.y - set[1])}h${f1(b.w - sw - set[0] * 1.6)}v${f1(set[1] + 1)}h${f1(-(b.w - sw - set[0] * 1.6))}Z`; T += `M${f1(b.x + set[0])} ${f1(b.y - set[1])}h${f1(b.w - sw - set[0] * 1.6)}v2.5h${f1(-(b.w - sw - set[0] * 1.6))}Z`; }
      if (r() < .35) { const ax = b.x + b.w * (.3 + r() * .3), top = b.y - (set ? set[1] : 0); F += `M${f1(ax - .9)} ${f1(top)}h1.8v${f1(-b.h * .13)}h-1.8Z`; reds.push([ax, top - b.h * .13, fog]); }
      const cw = Math.max(1.4, b.w * (.05 + r() * .03)), ch = cw * (1.25 + r() * .4), gx = cw * (1.65 + r() * .5), gy = ch * (1.6 + r() * .4), litP = .15 + r() * .4, warmth = r();
      for (let yy = b.y + gy * .7, fl = 0; yy < baseY - gy * .3; yy += gy, fl++) {
        const fb = n(b.x / 60 + fl * .4, 2) > .15 ? 1.8 : 1;
        for (let xx = b.x + gx * .45; xx < b.x + b.w - sw - cw; xx += gx) {
          if (r() < litP * fb) { const z = r(); Wn.push([xx, yy, cw, ch, z < .55 + warmth * .3 ? 0 : z < .93 ? 1 : 2, .45 + r() * .55]); }
          else if (r() < .6) Wd += `M${f1(xx)} ${f1(yy)}h${f1(cw)}v${f1(ch)}h${f1(-cw)}Z`;
        }
      }
    });
    Z.add(`<path d="${F}" fill="${face}"/><path d="${S}" fill="${side}"/><path d="${T}" fill="${topc}" opacity=".7"/><path d="${Wd}" fill="${mix(P.low, P.haze, fog)}" opacity=".35"/>`);
    const wc = [mix(P.warm, '#fff4dc', .3), '#eef3fb', '#a8ccff'];
    [0, 1, 2].forEach(k => { const L2 = Wn.filter(w => w[4] === k); if (!L2.length) return;
      Z.add(`<path d="${L2.map(([x, y, w, h]) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`).join('')}" fill="${wc[k]}" opacity="${f1((.75 - fog * .4) * wa)}"/>`); });
    Z.add(`<rect y="${f1(baseY - hMax * .5)}" width="${W}" height="${f1(hMax * .5 + H)}" fill="${lin(Z, [[0, P.warm2, 0], [.8, P.warm2, .14 + fog * .15]], 0, baseY - hMax * .5, 0, baseY)}"/>`);
  };
  row(hy + H * .03, H * .06, H * .22, .55, .6, .7);
  row(hy + H * .15, H * .1, H * .34, .3, .85, .85);
  row(H * 1.02, H * .12, H * .4, .05, 1.15, 1);
  reds.forEach(([x, y, fog]) => { glow(Z, x, y, 16, '#ff4a3a', .7 - fog * .4); Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="2" fill="#ffd6cf"/>`); });
};
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// 月面: grey hills with craters (a shadowed bowl and a lit far rim), the Earth in a black sky
PL.moon = Z => {
  const { W, H, L, M, P } = Z, hy = H * .62, r = rng(Z.spec.id + 'mo');
  Z.add(`<rect width="${W}" height="${H}" fill="${lin(Z, [[0, '#020206'], [1, P.C(.1, .02)]], 0, 0, 0, hy)}"/>`);
  stars(Z, { top: hy, dense: 1.2 }); milkyWay(Z, { ang: L ? -35 : -65, x: W * .4, y: H * .3, w: H * .08, top: hy, a: .6 });
  const ex = W * (L ? .72 : .62), ey = H * (L ? .22 : .2), eR = M * (L ? .07 : .1), n = Z.noise('ea');
  planet(Z, ex, ey, eR, { base: O(.45, .12, 245), lx: -.75, ly: -.2, atm: O(.8, .1, 230), extra: () => { let s = ''; for (let i = 0; i < 6; i++) s += `<path d="${blob(r, ex + (r() - .5) * eR * 1.4, ey + (r() - .5) * eR * 1.4, eR * (.2 + r() * .25), eR * (.12 + r() * .2), 9, .4, r() * 3)}" fill="${O(.58, .1, 135)}" opacity=".9"/>`;
    for (let i = 0; i < 7; i++) s += `<path d="${blob(r, ex + (r() - .5) * eR * 1.6, ey + (r() - .5) * eR * 1.6, eR * (.25 + r() * .3), eR * .05, 7, .3, (r() - .5) * .6)}" fill="#ffffff" opacity=".75"/>`; void n; return s; } });
  const lay = [[hy, H * .02, .3], [hy + H * .05, H * .03, .4], [hy + H * .14, H * .04, .5], [hy + H * .27, H * .05, .62]];
  lay.forEach(([y, a, Lt], i) => {
    const pts = profile(Z, 'm' + i, y, a, W * .3, 8, 3); hill(Z, pts, O(Lt, .01, 80), O(Lt * .55, .01, 80), { rim: O(Lt + .2, .01, 80), rimA: .5, depth: H * .2 });
    let c = ''; const cn = 3 + i * 3;
    for (let k = 0; k < cn; k++) { const cx = r() * W, cy = y + H * (.03 + r() * .06) * (1 + i * .5), cr = M * (.012 + r() * .03) * (1 + i * .6), ry = cr * (.28 + i * .05);
      c += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(cr * 1.08)}" ry="${f1(ry * 1.15)}" fill="${O(Lt + .12, .01, 80)}"/><ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(cr)}" ry="${f1(ry)}" fill="${O(Lt * .45, .01, 80)}"/><path d="M${f1(cx - cr)} ${f1(cy)}A${f1(cr)} ${f1(ry)} 0 0 0 ${f1(cx + cr)} ${f1(cy)}A${f1(cr)} ${f1(ry * .55)} 0 0 1 ${f1(cx - cr)} ${f1(cy)}Z" fill="${O(Lt + .08, .01, 80)}"/>`; }
    Z.add(c);
  });
};
// 軌道: the Earth's limb below, oceans and clouds, city lights on the night side, the Sun rising at its edge
PL.orbit = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'or');
  space(Z); stars(Z, { dense: 1.1 }); milkyWay(Z, { ang: L ? -30 : -64, x: W * .5, y: H * .3, w: H * .09, a: .6 });
  const R = L ? W * 1.1 : H * .9, x = W * (L ? .45 : .5), y = H * (L ? .72 : .78) + R;
  planet(Z, x, y, R, { base: P.C(.3, .1, -10), lx: .7, ly: -.6, night: '#03040a', atm: O(.75, .13, 230), extra: () => { let s = '';
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (r() - .5) * (L ? 1 : 1.2), d = R * (.82 + r() * .17), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d; s += `<path d="${blob(r, cx, cy, R * (.05 + r() * .07), R * (.012 + r() * .018), 10, .5, (r() - .5) * .3)}" fill="${lin(Z, [[0, O(.48, .07, 125)], [1, O(.4, .06, 85)]], 0, cy - R * .03, 0, cy + R * .03)}"/>`; }
    // clouds: streaks curving with the limb, in rows, some wound into a spiral
    let cs = ''; for (let i = 0; i < 46; i++) { const a0 = -Math.PI / 2 + (r() - .5) * (L ? 1.05 : 1.25), da = (.03 + r() * .09) * (L ? 1 : 1.3), d0 = R * (.86 + Math.pow(r(), .6) * .135), th = R * (.003 + r() * .007) * (d0 / R - .84) * 7, top = [], bot = [];
      for (let j = 0; j <= 10; j++) { const u = j / 10, a = a0 + da * u, d = d0 + Math.sin(u * 3 + i) * R * .002, t = th * Math.sin(u * Math.PI); top.push([x + Math.cos(a) * (d + t), y + Math.sin(a) * (d + t)]); bot.push([x + Math.cos(a) * (d - t * .6), y + Math.sin(a) * (d - t * .6)]); }
      cs += smooth(top) + 'L' + bot.reverse().map(([p, q]) => `${f1(p)} ${f1(q)}`).join('L') + 'Z'; }
    s += `<path d="${cs}" fill="#ffffff" opacity=".85"/>`;
    const cl = []; for (let i = 0; i < 260; i++) { const a = -Math.PI / 2 - (.08 + r() * .45) * (L ? 1 : 1.2), d = R * (.86 + r() * .14); cl.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
    return s + `<path d="${dots(cl)}" stroke="${O(.88, .12, 75)}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`; } });
  // the sunrise at the limb: a flare along the edge and a star
  const sa = -Math.PI / 2 + (L ? .2 : .25), sx = x + Math.cos(sa) * R, sy = y + Math.sin(sa) * R;
  glow(Z, sx, sy, W * .3, O(.8, .1, 220), .35, .2); glow(Z, sx, sy, W * .08, '#ffffff', .9, .35);
  Z.add(`<path d="${sparkle(sx, sy, M * .05, .05)}" fill="#ffffff" opacity=".9"/>`);
};
// 環の惑星: a banded planet, its rings (several bands of different brightness) passing behind and in front
PL.rings = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'rg');
  space(Z); stars(Z, { dense: 1.1 }); milkyWay(Z, { ang: L ? 22 : 60, x: W * .5, y: H * .5, w: H * .09, a: .7 });
  const x = W * (L ? .42 : .5), y = H * (L ? .5 : .45), R = M * (L ? .2 : .26), tilt = -14;
  const ring = (front) => { let s = ''; [[2.3, 1.95, .5], [1.92, 1.62, .8], [1.58, 1.4, .35], [1.37, 1.22, .65]].forEach(([a, b, op], i) => {
    const e = (k) => `M${f1(x - R * k)} ${f1(y)}a${f1(R * k)} ${f1(R * k * .26)} 0 1 0 ${f1(R * k * 2)} 0a${f1(R * k)} ${f1(R * k * .26)} 0 1 0 ${f1(-R * k * 2)} 0Z`;
    s += `<path d="${e(a)}${e(b)}" fill-rule="evenodd" fill="${[P.C(.7, .05, 30), P.C(.85, .05, 40), P.C(.6, .05, 20), P.C(.78, .06, 35)][i]}" opacity="${op}"/>`; });
    const cp = clip(Z, front ? `<rect x="${f1(x - R * 3)}" y="${f1(y)}" width="${f1(R * 6)}" height="${f1(R * 2)}"/>` : `<rect x="${f1(x - R * 3)}" y="${f1(y - R * 2)}" width="${f1(R * 6)}" height="${f1(R * 2)}"/>`);
    Z.add(`<g transform="rotate(${tilt} ${f1(x)} ${f1(y)})"><g clip-path="${cp}">${s}<path d="M${f1(x - R * 2.3)} ${f1(y)}h${f1(R * 4.6)}" stroke="#000" stroke-width="0"/></g></g>`); };
  ring(false);
  planet(Z, x, y, R, { base: P.C(.62, .08, 30), bands: [P.C(.75, .07, 40), P.C(.5, .09, 15), P.C(.85, .04, 50), P.C(.42, .08, 5)], nb: 16, tilt, lx: -.65, ly: -.4 });
  ring(true);
  // the planet's shadow on the rings behind (right side)
  void r;
};
// 星雲: a long cloud of glowing gas in three hues, soft at heart and crisp at its edges, rimmed with light on the side of the young
// stars that light it; dark pillars of dust rising into it from below, their heads lit; a few bright young stars
PL.nebula = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'nb');
  space(Z); stars(Z, { dense: 1.3 });
  const hues = [P.C(.62, .16, 0), P.C(.5, .17, -50), P.C(.74, .12, 45)], sx = W * (L ? .6 : .55), sy = H * (L ? .3 : .3);
  // the path of the cloud: a long S across the frame
  const at = t => [W * lerp(L ? -.05 : -.1, L ? 1.05 : 1.1, t) + Math.sin(t * 5.2) * W * .06, H * lerp(L ? .78 : .7, L ? .22 : .3, t) + Math.sin(t * 3.1 + 1) * H * .12];
  for (let i = 0; i < 34; i++) { const t = i / 33, [x, y] = at(t), s = M * (.18 + r() * .22); glow(Z, x + (r() - .5) * s, y + (r() - .5) * s, s, hues[i % 3], .2 + r() * .14, .55 + r() * .5); }
  // crisp layers: wisps along the path, each lit on its edge towards the stars
  for (let k = 0; k < 3; k++) for (let i = 0; i < (L ? 7 : 6); i++) {
    const t = (i + r() * .8) / (L ? 7 : 6), [x, y] = at(t), s = M * (.1 + r() * .14) * (1.3 - k * .25), col = hues[(i + k) % 3], ang = Math.atan2(sy - y, sx - x), off = s * .14;
    const d = blob(r, x + (r() - .5) * s * .8, y + (r() - .5) * s * .8, s * (1.4 + r() * .9), s * (.3 + r() * .3), 8, .2, Math.atan2(at(Math.min(1, t + .05))[1] - y, at(Math.min(1, t + .05))[0] - x) + (r() - .5) * .3);
    Z.add(`<g opacity="${f1(.18 + k * .08)}">${rimmed(Z, d, rad(Z, [[0, col, .85], [1, mix(col, P.zen, .5), .35]], x, y, s * 1.6), mix(col, '#ffffff', .45), -Math.cos(ang) * off, -Math.sin(ang) * off)}</g>`);
  }
  // dark clouds of dust along the foot, heaped into two or three pillars that rise into the light; lit along every top edge
  const n = Z.noise('dust'), PK = []; for (let i = 0; i < (L ? 3 : 2); i++) PK.push([W * (L ? .14 + i * .3 + r() * .08 : .2 + i * .5 + r() * .1), H * (L ? .28 + r() * .14 : .2 + r() * .1), W * (L ? .05 + r() * .03 : .09 + r() * .04)]);
  const ridge = (y0, a0, k, lift) => { const pts = []; for (let x = -20; x <= W + 20; x += 8) { let y = y0 - n(x / (W * .12) + k * 13, 4) * a0 * 2; PK.forEach(([px, ph, pw]) => { const u = (x - px) / pw; y -= ph * lift * Math.exp(-u * u * (1 + n(px + u, 2) * .3)) * (1 + n(x / 40 + k, 2) * .15); }); pts.push([x, y]); } return pts; };
  [[H * .86, H * .04, 0, .55, .35], [H * .93, H * .035, 1, 1, 0]].forEach(([y0, a0, k, lift, fog]) => {
    const pts = ridge(y0, a0, k, lift), d = smooth(pts) + `L${W + 20} ${H + 4}L-20 ${H + 4}Z`;
    const body = lin(Z, [[0, mix(mix(hues[k], P.zen, .55), P.haze, fog)], [.35, mix(mix(hues[k], P.zen, .8), P.haze, fog)], [.7, P.C(.08, .04, 10)], [1, P.C(.05, .03)]], 0, H * .55, 0, H);
    Z.add(rimmed(Z, d, body, mix(hues[(k + 2) % 3], '#ffffff', .3), 0, 9 + k * 4));
  });
  PK.forEach(([px, ph]) => { glow(Z, px, H * .93 - ph, M * .08, mix(hues[1], '#ffffff', .5), .3); const kn = []; for (let j = 0; j < 7; j++) kn.push([px + gauss(r) * M * .02, H * .93 - ph + r() * M * .04]); Z.add(`<path d="${dots(kn)}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`); });
  // the young stars that light it
  for (let i = 0; i < 7; i++) { const x = sx + gauss(r) * W * .1, y = sy + gauss(r) * H * .08, z = r(), s = 5 + z * 11; glow(Z, x, y, s * 5, '#ffffff', .25 + z * .2); Z.add(`<path d="${sparkle(x, y, s, .08)}" fill="#fff"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.4 + z * 1.6)}" fill="#fff"/>`); }
};
// 銀河: a spiral galaxy seen at a slant: two arms winding out from a golden core, each a tapering band of light with a lane of dust
// along its inner edge, knots of pink and blue star-forming light, a haze of stars
PL.galaxy = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'gx');
  space(Z); stars(Z, { dense: 1.2 });
  const x0 = W * (L ? .55 : .5), y0 = H * (L ? .46 : .42), R = M * (L ? .56 : .5), tilt = (L ? -20 : -32) * Math.PI / 180, sy = L ? .42 : .5;
  const T = (px, py) => { const qy = py * sy; return [x0 + px * Math.cos(tilt) - qy * Math.sin(tilt), y0 + px * Math.sin(tilt) + qy * Math.cos(tilt)]; };
  const arm = P.C(.78, .09, -10), arm2 = P.C(.66, .12, 25), dust = P.C(.1, .04), pink = O(.7, .15, 0), blue = O(.8, .08, 240);
  glow(Z, x0, y0, R * 1.3, P.C(.45, .1, 10), .3, sy); glow(Z, x0, y0, R * .8, arm, .3, sy);
  const centre = (a, t) => { const th = a * Math.PI + t * 3.3 + .4, rr = R * .13 * Math.exp(t * Math.log(1 / .13)); return [Math.cos(th) * rr, Math.sin(th) * rr, th]; };
  const band = (a, wk, off, t0, t1) => { const Lp = [], Rp = []; for (let i = 0; i <= 50; i++) { const t = lerp(t0, t1, i / 50), [px, py, th] = centre(a, t), w = R * (.11 * (1 - t) + .025) * wk * Math.sin(Math.min(1, (t - t0) / (t1 - t0) * 3) * Math.PI / 2) * (1 - Math.pow((t - t0) / (t1 - t0), 6)) + .5, nx = Math.cos(th), ny = Math.sin(th), o2 = off * R * .08 * (1 - t * .5);
      Lp.push(T(px + nx * (w + o2), py + ny * (w + o2))); Rp.push(T(px - nx * (w - o2), py - ny * (w - o2))); } return smooth(Lp) + 'L' + Rp.reverse().map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L') + 'Z'; };
  let s = '';
  for (let a = 0; a < 2; a++) {
    s += `<path d="${band(a, 3.2, 0, 0, 1)}" fill="${arm2}" opacity=".14"/><path d="${band(a, 2, 0, 0, .98)}" fill="${arm}" opacity=".24"/><path d="${band(a, 1.1, .15, .01, .95)}" fill="${arm}" opacity=".35"/><path d="${band(a, .45, .3, .02, .88)}" fill="${mix(arm, '#ffffff', .6)}" opacity=".45"/>`;
    s += `<path d="${band(a, .35, -1.6, .04, .86)}" fill="${dust}" opacity=".6"/>`;
    // a spur off each arm
    s += `<path d="${band(a + .3, 1.1, 0, .4, .82)}" fill="${arm}" opacity=".16"/><path d="${band(a + .62, .8, 0, .55, .9)}" fill="${arm2}" opacity=".12"/>`;
  }
  Z.add(s);
  const d1 = [], d2 = [], kp = [], kb = [];
  for (let a = 0; a < 2; a++) for (let i = 0; i < 160; i++) { const t = r(), [px, py, th] = centre(a, t), sp = R * (.05 + (1 - t) * .05), q = T(px + gauss(r) * sp * 1.6, py + gauss(r) * sp * 1.6); (r() < .75 ? d1 : d2).push(q);
    if (i % 9 === 0) { const nx = Math.cos(th), ny = Math.sin(th), k = T(px + nx * sp * .6, py + ny * sp * .6); (r() < .6 ? kp : kb).push(k); } }
  for (let i = 0; i < 260; i++) { const rr = R * Math.pow(r(), .7) * 1.05, th = r() * 6.283; d1.push(T(Math.cos(th) * rr, Math.sin(th) * rr)); }
  Z.add(`<path d="${dots(d1)}" stroke="#e8eeff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/><path d="${dots(d2)}" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" opacity=".9"/>`
    + `<path d="${dots(kp)}" stroke="${pink}" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="${dots(kb)}" stroke="${blue}" stroke-width="4.4" stroke-linecap="round" opacity=".8"/>`);
  // the core: a golden bulge
  glow(Z, x0, y0, R * .42, O(.9, .08, 70), .8, sy * 1.25); glow(Z, x0, y0, R * .16, '#fffaf0', 1, .8);
  Z.add(`<ellipse cx="${f1(x0)}" cy="${f1(y0)}" rx="${f1(R * .045)}" ry="${f1(R * .035)}" fill="#ffffff"/>`);
};
// 事象の地平線: the black hole hanging in a band of stars and dust
PL.horizon = Z => {
  const { W, H, L, P } = Z;
  space(Z); milkyWay(Z, { ang: L ? -20 : -60, x: W * .5, y: H * .45, w: H * .12, a: .8 }); stars(Z, { dense: 1.2 });
  const [bx, by, bR] = bhAt(W, H, Z.o); blackHole(Z, bx, by, bR * .55);
  void P;
};
// 雪の森: snowy hills under the stars, far white peaks, spruces laden with snow, a cabin with lit windows
PL.forest = Z => {
  const { W, H, L, M, P } = Z, hy = H * .6;
  sky(Z, hy, .9); milkyWay(Z, { ang: L ? -26 : -64, x: W * .45, y: H * .27, w: H * (L ? .1 : .07), top: hy }); stars(Z, { top: hy, fade: 1 });
  mountains(Z, { seed: 'f1', y: hy, amp: H * .16, w: W * .16, base: hy + H * .06, shade: P.C(.5, .05, -10), lit: P.C(.72, .04, 20), snow: .7, snowL: P.C(.93, .025, 40), snowS: P.C(.7, .05, -15), haze: P.haze, hazeA: .55 });
  hill(Z, profile(Z, 's1', hy + H * .07, H * .02, W * .4, 8), P.C(.8, .035, 30), P.C(.55, .05, -10), { rim: '#ffffff', rimA: .5 });
  const r = rng(Z.spec.id + 'fs'), T = []; for (let i = 0; i < (L ? 60 : 36); i++) { const z = r(); T.push([r() * W, hy + H * (.08 + z * .05), H * (.03 + z * .05)]); }
  forest(Z, T, { l: P.C(.3, .05, -15), s: P.C(.18, .045, -10), w: P.C(.92, .025, 40) }, true);
  hill(Z, profile(Z, 's2', H * .82, H * .03, W * .5, 8), P.C(.86, .03, 30), P.C(.6, .05, -10), { rim: '#ffffff', rimA: .6 });
  // the cabin: log wall (a gradient, a few log joints as bands), a roof deep in snow, windows, smoke
  const cx = W * (L ? .62 : .56), cb = H * .82, cw = M * (L ? .09 : .14);
  Z.add(`<path d="M${f1(cx - cw / 2)} ${f1(cb)}V${f1(cb - cw * .45)}H${f1(cx + cw / 2)}V${f1(cb)}Z" fill="${lin(Z, [[0, O(.32, .05, 45)], [1, O(.2, .04, 40)]], 0, cb - cw * .45, 0, cb)}"/>`);
  let lg = ''; for (let i = 1; i < 6; i++) lg += `M${f1(cx - cw / 2)} ${f1(cb - cw * .08 * i)}h${f1(cw)}v${f1(cw * .012)}h${f1(-cw)}Z`; Z.add(`<path d="${lg}" fill="${O(.14, .03, 40)}" opacity=".7"/>`);
  lit(Z, [[cx - cw * .34, cb - cw * .32, cw * .16, cw * .15], [cx + cw * .14, cb - cw * .32, cw * .16, cw * .15]], P.warm);
  Z.add(`<path d="M${f1(cx + cw * .2)} ${f1(cb - cw * .7)}h${f1(cw * .09)}v${f1(-cw * .28)}h${f1(-cw * .09)}Z" fill="${O(.2, .03, 30)}"/>`);
  Z.add(`<path d="M${f1(cx - cw * .68)} ${f1(cb - cw * .4)}Q${f1(cx - cw * .3)} ${f1(cb - cw * .78)} ${f1(cx)} ${f1(cb - cw * .92)}Q${f1(cx + cw * .3)} ${f1(cb - cw * .78)} ${f1(cx + cw * .68)} ${f1(cb - cw * .4)}Q${f1(cx + cw * .62)} ${f1(cb - cw * .32)} ${f1(cx + cw * .5)} ${f1(cb - cw * .36)}Q${f1(cx)} ${f1(cb - cw * .33)} ${f1(cx - cw * .5)} ${f1(cb - cw * .36)}Q${f1(cx - cw * .62)} ${f1(cb - cw * .32)} ${f1(cx - cw * .68)} ${f1(cb - cw * .4)}Z" fill="${lin(Z, [[0, '#ffffff'], [1, P.C(.72, .05, -10)]], cx - cw * .5, 0, cx + cw * .6, 0)}"/>`);
  glow(Z, cx, cb - cw * .2, cw * 1.6, P.warm, .18);
  smoke(Z, cx + cw * .245, cb - cw * 1.05, cw * .45);
  const N2 = []; for (let i = 0; i < (L ? 9 : 6); i++) { const left = i % 2 === 0; N2.push([left ? -W * .04 + r() * W * .24 : W * (.84 + r() * .2), H + 4, H * (.24 + r() * .16)]); }
  forest(Z, N2, { l: P.C(.22, .05, -15), s: P.C(.12, .04, -10), w: P.C(.95, .02, 40) }, true);
};
// 峡谷: mesas and buttes in rows going back into the haze, cliffs banded in layers of rock above slopes of scree, the faces
// towards the moon lit; a river winding along the floor with the moon in it; the rim we stand on in front
PL.canyon = Z => {
  const { W, H, L, M, P } = Z, hy = H * .5, r = rng(Z.spec.id + 'cn');
  sky(Z, hy, 1.2); milkyWay(Z, { ang: L ? -24 : -62, x: W * .45, y: H * .24, w: H * .09, top: hy }); stars(Z, { top: hy, fade: 1 });
  const mx = W * (L ? .8 : .74), my = H * .15; moon(Z, mx, my, M * .032, .3);
  const mesa = (x, w, base, h, fog, k) => {
    const top = base - h, cl = h * .58, c = w * .05, ts = w * (.12 + r() * .1);
    const wall = mix(P.C(.4, .1, 40), P.haze, fog), wall2 = mix(P.C(.3, .09, 30), P.haze, fog), litc = mix(P.C(.62, .1, 55), P.haze, fog * .8), dk = mix(P.C(.17, .06, 20), P.haze, fog * .85), scree = mix(P.C(.25, .07, 30), P.haze, fog);
    // the outline: a rough flat top, cliffs (a little outward), then the scree spreading
    const tp = []; for (let i = 0; i <= 6; i++) tp.push([x + w * i / 6, top - (i && i < 6 ? (r() - .3) * h * .04 : 0)]);
    const out = [[x - c - ts, base], [x - c * .5 - ts * .35, top + cl + (base - top - cl) * .35], [x - c, top + cl], [x - c * .3, top + cl * .4], ...tp, [x + w + c * .3, top + cl * .4], [x + w + c, top + cl], [x + w + c * .5 + ts * .35, top + cl + (base - top - cl) * .35], [x + w + c + ts, base]];
    const d = poly(out), cp = clip(Z, `<path d="${d}"/>`);
    let s = `<path d="${d}" fill="${lin(Z, [[0, wall], [.58, wall2], [1, dk]], 0, top, 0, base)}"/>`;
    // the bands of rock across the cliff, slightly wavy, alternately lighter and darker
    let b1 = '', b2 = ''; for (let i = 0; i < 6; i++) { const y = top + cl * (.06 + i * .16) + (r() - .5) * cl * .03, th = cl * (.03 + r() * .05), wv = (r() - .5) * cl * .04; const pth = `M${f1(x - c * 2)} ${f1(y)}Q${f1(x + w / 2)} ${f1(y + wv)} ${f1(x + w + c * 2)} ${f1(y)}V${f1(y + th)}Q${f1(x + w / 2)} ${f1(y + th + wv)} ${f1(x - c * 2)} ${f1(y + th)}Z`; if (i % 2) b2 += pth; else b1 += pth; }
    s += `<g clip-path="${cp}"><path d="${b1}" fill="${litc}" opacity=".28"/><path d="${b2}" fill="${dk}" opacity=".35"/>`;
    // the scree below the cliff, its own slope of colour, streaks running down it
    s += `<path d="${poly([[x - c - ts - 2, base + 2], [x - c * .5 - ts * .35, top + cl + (base - top - cl) * .35], [x - c, top + cl], [x + w + c, top + cl], [x + w + c * .5 + ts * .35, top + cl + (base - top - cl) * .35], [x + w + c + ts + 2, base + 2]])}" fill="${lin(Z, [[0, scree], [1, dk]], 0, top + cl, 0, base)}"/>`;
    let st = ''; for (let i = 0; i < w / 14; i++) { const sx = x + r() * w, sw = 2 + r() * 4; st += `M${f1(sx)} ${f1(top + cl)}l${f1(sw)} 0l${f1((sx - x - w / 2) * .08 + sw * .3)} ${f1((base - top - cl) * (.4 + r() * .6))}Z`; }
    s += `<path d="${st}" fill="${dk}" opacity=".35"/>`;
    // the lit face on the moon's side (a facet running down the cliff and the scree), the shaded edge on the other
    const lr = x + w / 2 < mx ? 1 : -1, ex = lr > 0 ? x + w : x, fw = w * (.1 + r() * .06);
    s += `<path d="${poly([[ex - lr * fw, top], [ex, top], [ex + lr * c, top + cl], [ex + lr * (c * .5 + ts * .35), top + cl + (base - top - cl) * .35], [ex + lr * (c + ts), base], [ex - lr * fw * .6, base], [ex - lr * fw * .8, top + cl]])}" fill="${litc}" opacity=".75"/>`;
    s += `<path d="${poly([[ex - lr * w, top], [ex - lr * (w - fw * .5), top], [ex - lr * (w - fw * .3), base], [ex - lr * (w + c + ts), base], [ex - lr * (w + c), top + cl]])}" fill="${dk}" opacity=".55"/></g>`;
    // the top: a lit lip
    s += `<path d="${line(tp)}${tp.slice().reverse().map(([a, b]) => `L${f1(a)} ${f1(b + Math.max(2, h * .025))}`).join('')}Z" fill="${litc}"/>`;
    Z.add(s);
    // now and then a narrower tier standing on top
    if (k >= 0 && w > W * .05 && r() < .45) { const w2 = w * (.3 + r() * .3); mesa(x + (w - w2) * (.2 + r() * .6), w2, top + h * .02, h * (.25 + r() * .3), fog, -1); }
  };
  const floor = (y, col, col2) => Z.add(`<rect y="${f1(y)}" width="${W}" height="${f1(H - y + 2)}" fill="${lin(Z, [[0, col], [1, col2]], 0, y, 0, H)}"/>`);
  // far: a long low line of mesas in the haze
  const fy = hy + H * .04; floor(fy - 2, mix(P.C(.3, .07, 30), P.haze, .6), mix(P.C(.18, .05, 20), P.haze, .3));
  for (let x = -W * .05; x < W * 1.05;) { const w = W * (.05 + r() * .12) * (L ? 1 : 1.4); if (r() < .8) mesa(x, w, fy, H * (.025 + r() * .04), .62, 0); x += w + W * (.01 + r() * .06); }
  // the river: a ribbon from the far middle, wider towards us, the moon's glints on it
  const rv = Z.noise('rv'), rpts = []; for (let i = 0; i <= 30; i++) { const t = i / 30, y = lerp(fy + H * .01, H * 1.02, Math.pow(t, 1.6)), cx = W * .5 + rv(t * 3, 3) * W * .6 * t + (L ? W * .05 : 0), w = lerp(W * .004, W * (L ? .12 : .2), Math.pow(t, 1.7)); rpts.push([cx, y, w]); }
  const rd = smooth(rpts.map(([x, y, w]) => [x - w, y])) + 'L' + rpts.slice().reverse().map(([x, y, w]) => `${f1(x + w)} ${f1(y)}`).join('L') + 'Z';
  Z.add(`<path d="${rd}" fill="${lin(Z, [[0, P.C(.6, .07, 40)], [.4, P.C(.4, .07, 30)], [1, P.C(.25, .06, 20)]], 0, fy, 0, H)}"/>`);
  let gl = ''; rpts.forEach(([x, y, w], i) => { if (i < 4) return; for (let j = 0; j < 2; j++) { const gx = x + (r() - .5) * w * 1.2, gw = w * (.15 + r() * .25); gl += `M${f1(gx - gw)} ${f1(y)}L${f1(gx)} ${f1(y - 1 - i * .08)}L${f1(gx + gw)} ${f1(y)}L${f1(gx)} ${f1(y + 1 + i * .08)}Z`; } });
  Z.add(`<path d="${gl}" fill="${P.moon}" opacity=".6"/>`);
  // middle and near rows: bigger buttes, set to the sides so the river stays in view
  const rowsN = [[hy + H * .14, H * .1, .35, .5], [hy + H * .27, H * .17, .15, .62], [hy + H * .44, H * .26, 0, .75]];
  rowsN.forEach(([base, hh, fog, gap], k) => {
    const rx = (() => { const yy = base, t = Math.pow(clamp((yy - fy) / (H * 1.02 - fy), 0, 1), 1 / 1.6); return W * .5 + rv(t * 3, 3) * W * .6 * t + (L ? W * .05 : 0); })();
    for (let side = 0; side < 2; side++) { let x = side ? rx + W * .06 * (1 + k) : -W * .1 - r() * W * .05; const end = side ? W * 1.1 : rx - W * .06 * (1 + k);
      while (x < end - W * .04) { const w = Math.min(end - x, W * (.05 + r() * .13) * (L ? 1 : 1.5)); if (w > W * .03) mesa(x, w, base, hh * (.55 + r() * .6), fog, k); x += w + W * (.03 + r() * .08) * (1 + k * .5); } }
  });
  // the rim we stand on
  const rp = profile(Z, 'rim', H * (L ? .93 : .94), H * .02, W * .3, 12); hill(Z, rp, P.C(.2, .06, 30), P.C(.06, .02), { rim: P.C(.55, .09, 50), rimA: .5, rimW: 4, depth: H * .1 });
};
// 氷河の海: a glacier's wall at the shore, peaks behind, icebergs with lit facets on dark still water
PL.glacier = Z => {
  const { W, H, L, P } = Z, hy = H * .6, r = rng(Z.spec.id + 'gl');
  sky(Z, hy, .9); milkyWay(Z, { ang: L ? -20 : -62, x: W * .5, y: H * .27, w: H * .1, top: hy }); stars(Z, { top: hy, fade: 1 });
  const s0 = Z.b.length;
  mountains(Z, { seed: 'g1', y: hy - H * .02, amp: H * .17, w: W * .17, base: hy, shade: P.I(.55, .05), lit: P.I(.78, .04), snow: .6, snowL: P.I(.96, .02), snowS: P.I(.7, .05), haze: P.haze, hazeA: .45 });
  // the glacier's face: one wall of ice along the shore, its top a gentle line; seracs as facets — lit, mid and shaded — down its face
  const gtop = profile(Z, 'gt', hy - H * .03, H * .008, W * .15, 12), gd = area(gtop, hy + 1), gcp = clip(Z, `<path d="${gd}"/>`);
  let f1s = '', f2s = '', f3s = ''; for (let x = -10; x < W + 10;) { const w = 10 + r() * 34, k = r(), tl = x + (r() - .5) * 8; const pp = poly([[tl, hy - H * .06], [tl + w, hy - H * .06], [x + w + (r() - .5) * 10, hy + 2], [x, hy + 2]]); if (k < .35) f1s += pp; else if (k < .75) f2s += pp; else f3s += pp; x += w; }
  Z.add(`<path d="${gd}" fill="${P.I(.7, .06)}"/><g clip-path="${gcp}"><path d="${f1s}" fill="${P.I(.88, .04)}"/><path d="${f2s}" fill="${P.I(.72, .07)}"/><path d="${f3s}" fill="${P.I(.56, .08)}"/><rect y="${f1(hy - H * .03)}" width="${W}" height="${f1(H * .035)}" fill="${lin(Z, [[0, '#000', 0], [1, P.I(.3, .08), .45]], 0, hy - H * .03, 0, hy)}"/></g>`);
  Z.add(`<path d="${line(gtop)}${gtop.slice().reverse().map(([a, b]) => `L${f1(a)} ${f1(b + 2.5)}`).join('')}Z" fill="#ffffff" opacity=".8"/>`);
  const land = Z.b.slice(s0).join('');
  water(Z, hy, land, { mirrorA: .45, ripples: 60 });
  const B = []; for (let i = 0; i < (L ? 6 : 4); i++) { const z = Math.pow(r(), .8); B.push([W * (r() * 1.1 - .05), hy + 6 + z * (H - hy) * .6, W * (.03 + z * .09) * (.6 + r() * .8) * (L ? 1 : 1.5)]); }
  B.sort((a, b) => a[1] - b[1]).forEach(([bx, by, bw]) => {
    Z.add(`<path d="${blob(r, bx, by + bw * .25, bw * 1.15, bw * .35, 9, .25)}" fill="${P.I(.55, .09)}" opacity=".35"/>`);
    rock(Z, r, bx, by, bw, { s: P.I(.6, .07), m: P.I(.8, .05), l: P.I(.97, .02) }, { sq: .55, flat: .05 });
    Z.add(`<path d="M${f1(bx - bw * 1.05)} ${f1(by + bw * .05)}h${f1(bw * 2.1)}v2h${f1(-bw * 2.1)}Z" fill="#ffffff" opacity=".5"/>`);
  });
};
// 電波望遠鏡: radio dishes on a line across the plain, all turned to the same point of the sky; masts with red lights
PL.array = Z => {
  const { W, H, L, P } = Z, hy = H * .66;
  sky(Z, hy, 1); milkyWay(Z, { ang: L ? -32 : -66, x: W * .5, y: H * .3, w: H * (L ? .1 : .07), top: hy }); stars(Z, { top: hy, fade: 1 });
  mountains(Z, { seed: 'a1', y: hy, amp: H * .1, w: W * .14, base: hy + 4, shade: P.C(.24, .05, 10), lit: P.C(.36, .05, 25), snow: .3, snowL: P.C(.85, .03, 40), snowS: P.C(.55, .05, -15), haze: P.haze, hazeA: .55 });
  Z.add(`<rect y="${f1(hy)}" width="${W}" height="${f1(H - hy + 2)}" fill="${lin(Z, [[0, P.C(.25, .045, 20)], [1, P.C(.08, .025)]], 0, hy, 0, H)}"/>`);
  hill(Z, profile(Z, 'ap', hy + H * .2, H * .015, W * .5, 10), P.C(.16, .04, 10), P.C(.07, .025), { rim: P.C(.4, .05, 30), rimA: .3 });
  const n = L ? 11 : 8, f = L ? W * .5 : H * .42, list = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), Z0 = 13 + t * t * 240; list.push([W * (L ? .14 + .74 * Math.pow(t, .75) : .22 + .62 * Math.pow(t, .75)), hy + 2 + 4 / Z0 * f, 2.1 / Z0 * f, Z0]); }
  list.sort((a, b) => b[3] - a[3]).forEach(([x, y, s, z]) => {
    const fog = clamp(1 - Math.exp(-z * .005), 0, .85), m = c => mix(c, P.haze, fog), cy = y - s * 1.3;
    // the pedestal and yoke
    Z.add(`<path d="${poly([[x - s * .2, y], [x - s * .08, y - s * .95], [x + s * .08, y - s * .95], [x + s * .2, y]])}" fill="${lin(Z, [[0, m(P.C(.6, .02, 20))], [1, m(P.C(.2, .02))]], x - s * .2, 0, x + s * .2, 0)}"/><path d="${poly([[x - s * .3, y - s * .95], [x + s * .3, y - s * .95], [x + s * .22, y - s * 1.1], [x - s * .22, y - s * 1.1]])}" fill="${m(P.C(.3, .02))}"/>`);
    // the dish turned up and left: the back rim, the bowl (dark at the bottom, bright on its far lip), the near lip as a crescent
    Z.add(`<g transform="rotate(-38 ${f1(x)} ${f1(cy)})"><ellipse cx="${f1(x)}" cy="${f1(cy)}" rx="${f1(s)}" ry="${f1(s * .42)}" fill="${m(P.C(.35, .02, 20))}"/>`
      + `<ellipse cx="${f1(x)}" cy="${f1(cy + s * .02)}" rx="${f1(s * .93)}" ry="${f1(s * .36)}" fill="${lin(Z, [[0, m(P.C(.88, .015, 40))], [.55, m(P.C(.55, .02, 25))], [1, m(P.C(.22, .025))]], 0, cy - s * .36, 0, cy + s * .36)}"/>`
      + `<path d="M${f1(x - s)} ${f1(cy)}A${f1(s)} ${f1(s * .42)} 0 0 0 ${f1(x + s)} ${f1(cy)}A${f1(s * .95)} ${f1(s * .3)} 0 0 1 ${f1(x - s)} ${f1(cy)}Z" fill="${m(P.C(.18, .02))}"/>`
      + `<path d="M${f1(x - s * .9)} ${f1(cy - s * .1)}L${f1(x)} ${f1(cy - s * .62)}L${f1(x + s * .9)} ${f1(cy - s * .1)}L${f1(x + s * .86)} ${f1(cy - s * .08)}L${f1(x)} ${f1(cy - s * .56)}L${f1(x - s * .86)} ${f1(cy - s * .08)}Z" fill="${m(P.C(.2, .02))}" opacity=".8"/>`
      + `<circle cx="${f1(x)}" cy="${f1(cy - s * .62)}" r="${f1(s * .055)}" fill="${m(P.C(.25, .02))}"/></g>`);
  });
  [[.05, .9], [.96, .8]].forEach(([fx, k]) => { const mx = W * fx, my = hy + H * .02, mh = H * .1 * k; Z.add(`<path d="${poly([[mx - 3, my], [mx - .8, my - mh], [mx + .8, my - mh], [mx + 3, my]])}" fill="${P.C(.14, .02)}"/>`); glow(Z, mx, my - mh, 16, '#ff4a3a', .8); Z.add(`<circle cx="${f1(mx)}" cy="${f1(my - mh)}" r="2" fill="#ffd6cf"/>`); });
};
// 南の島: palms on a curved beach, the sea under the moon, glowing surf
PL.island = Z => {
  const { W, H, L, M, P } = Z, hy = H * .6, r = rng(Z.spec.id + 'is');
  sky(Z, hy, 1.1); milkyWay(Z, { ang: L ? -18 : -60, x: W * .55, y: H * .28, w: H * .09, top: hy }); stars(Z, { top: hy, fade: 1 });
  const mx = W * (L ? .62 : .6), my = H * (L ? .24 : .2);
  moon(Z, mx, my, M * .04, 0);
  water(Z, hy, null, { gx: mx, gw: 18, gwz: W * .07 });
  const A = anchors('island', Z.o), by = A.shore, foam = O(.88, .15, P.h);
  const shore = []; for (let x = -10; x <= W + 10; x += 12) shore.push([x, by(x)]);
  // the shallow water over the sand (a band lighter than the sea), the wet sand, the dry sand with ripples
  const sh2 = shore.map(([x, y]) => [x, y - H * .035]);
  Z.add(`<path d="${line(sh2)}L${f1(W + 10)} ${f1(H)}L-10 ${f1(H)}Z" fill="${O(.45, .1, P.h)}" opacity=".35"/>`);
  Z.add(`<path d="${area(shore, H + 2)}" fill="${lin(Z, [[0, O(.42, .035, 70)], [.2, O(.6, .04, 78)], [1, O(.3, .03, 60)]], 0, H * .72, 0, H)}"/>`);
  Z.add(`<path d="${line(shore)}L${f1(W + 10)} ${f1(H * .92)}L-10 ${f1(H * .92)}Z" fill="${P.C(.28, .04, 20)}" opacity=".0"/>`);
  let rp = ''; for (let i = 0; i < 70; i++) { const x = r() * W, y = by(x) + H * (.03 + r() * .13), w = 16 + r() * 40; rp += `M${f1(x - w)} ${f1(y)}Q${f1(x)} ${f1(y - 3)} ${f1(x + w)} ${f1(y)}Q${f1(x)} ${f1(y + 1.5)} ${f1(x - w)} ${f1(y)}Z`; }
  Z.add(`<path d="${rp}" fill="${P.C(.75, .04, 60)}" opacity=".25"/>`);
  // the surf: a band of glowing foam on the wet sand, lace of foam on the sea side, a second wave further out
  const band = (off, th) => line(shore.map(([x, y]) => [x, y - off + Math.sin(x / 70) * 2])) + 'L' + shore.slice().reverse().map(([x, y]) => `${f1(x)} ${f1(y - off + th + Math.sin(x / 70) * 2)}`).join('L') + 'Z';
  Z.add(`<path d="${band(H * .012, H * .03)}" fill="${lin(Z, [[0, foam, .55], [1, foam, 0]], 0, H * .7, 0, H * .8)}"/>`);
  for (let w = 0; w < 2; w++) { const off = [H * .006, H * .035][w], pts = shore.map(([x, y]) => [x, y - off + Math.sin(x / 70 + w * 2) * 2]);
    let seg = ''; for (let i = 0; i < pts.length - 3; i += 2 + Math.floor(r() * 3)) { if (r() < .2) continue; const a = pts[i], b = pts[Math.min(pts.length - 1, i + 2 + Math.floor(r() * 4))], th = w ? 1.4 : 2.4;
      seg += `M${f1(a[0])} ${f1(a[1])}Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 - th * 2)} ${f1(b[0])} ${f1(b[1])}Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + th)} ${f1(a[0])} ${f1(a[1])}Z`; }
    Z.add(`<path d="${seg}" fill="${mix(foam, '#ffffff', .4)}" opacity="${w ? .45 : .8}"/>`); }
  // a far island on the horizon
  { const ix = W * (L ? .38 : .3), iw = W * (L ? .12 : .2); Z.add(`<path d="M${f1(ix - iw)} ${f1(hy + 1)}Q${f1(ix - iw * .4)} ${f1(hy - H * .012)} ${f1(ix)} ${f1(hy - H * .016)}Q${f1(ix + iw * .5)} ${f1(hy - H * .01)} ${f1(ix + iw)} ${f1(hy + 1)}Z" fill="${P.C(.12, .03)}"/>`); }
  // palms: tapering trunks with ring marks, fronds of leaflets (lit on the moon side)
  const ph = L ? H : H * .62, sil = P.C(.08, .025), lt = P.C(.24, .05, 20);
  const palm = (x, y, h, lean) => {
    const tx = x + lean * h, ty = y - h; let s = `M${f1(x - h * .03)} ${f1(y)}Q${f1(x + lean * h * .2)} ${f1(y - h * .6)} ${f1(tx - h * .012)} ${f1(ty)}L${f1(tx + h * .012)} ${f1(ty)}Q${f1(x + lean * h * .2 + h * .03)} ${f1(y - h * .6)} ${f1(x + h * .03)} ${f1(y)}Z`;
    let rings = ''; for (let i = 1; i < 14; i++) { const t = i / 14, px = lerp(x, tx, t) + Math.sin(t * Math.PI) * lean * h * .12, py = lerp(y, ty, t), w = lerp(h * .03, h * .012, t); rings += `M${f1(px - w)} ${f1(py)}L${f1(px + w)} ${f1(py - h * .006)}L${f1(px + w)} ${f1(py - h * .012)}L${f1(px - w)} ${f1(py - h * .006)}Z`; }
    let fr = '', fl = '';
    for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * .36 + (r() - .5) * .12, len = h * (.36 + r() * .14), droop = len * (.35 + r() * .25), pt = t => [tx + Math.cos(a) * len * t, ty + Math.sin(a) * len * t * .55 + droop * t * t];
      for (let i = 1; i <= 14; i++) { const t = i / 14, [px, py] = pt(t), [qx, qy] = pt(t - 1 / 14), ang = Math.atan2(py - qy, px - qx), ll = len * .17 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 1;
        [1, -1].forEach(sd => { const la = ang + sd * 1.1 + .35, tip = [px + Math.cos(la) * ll, py + Math.sin(la) * ll + ll * .4]; const seg = poly([[qx, qy], [px, py], tip]); if (sd < 0 && Math.cos(a) < .3) fl += seg; else fr += seg; }); }
      const p0 = pt(0), p1 = pt(.5), p2 = pt(1); fr += `M${f1(p0[0])} ${f1(p0[1] - 1)}Q${f1(p1[0])} ${f1(p1[1] - 1.5)} ${f1(p2[0])} ${f1(p2[1])}Q${f1(p1[0])} ${f1(p1[1] + 1.5)} ${f1(p0[0])} ${f1(p0[1] + 1)}Z`; }
    Z.add(`<path d="${s}" fill="${sil}"/><path d="${rings}" fill="${lt}" opacity=".7"/><path d="${fr}" fill="${sil}"/><path d="${fl}" fill="${lt}"/><circle cx="${f1(tx)}" cy="${f1(ty + h * .01)}" r="${f1(h * .025)}" fill="${sil}"/>`);
  };
  palm(W * (L ? .1 : .08), by(W * .1) + H * .03, ph * .48, .16); palm(W * (L ? .2 : .24), by(W * .2) + H * .04, ph * .36, .22); palm(W * (L ? .92 : .9), by(W * .92) + H * .04, ph * .42, -.2);
};
// 草原: rolling hills one behind the other with mist in the hollows, hedgerows of round bushes along them, a farmhouse with lit
// windows, a stand of broad trees on a rise, flowers and tall grass in front
PL.meadow = Z => {
  const { W, H, L, M, P } = Z, hy = H * .62, r = rng(Z.spec.id + 'md');
  sky(Z, hy, 1); milkyWay(Z, { ang: L ? -22 : -62, x: W * .5, y: H * .28, w: H * (L ? .1 : .07), top: hy }); stars(Z, { top: hy, fade: 1 });
  moon(Z, W * (L ? .2 : .25), H * .16, M * .03, .4);
  const g = (Lt, c, dh) => P.C(Lt, c * 1.1, -8 + (dh || 0));
  const layers = [[hy, H * .018, .36, .55], [hy + H * .05, H * .03, .31, .38], [hy + H * .13, H * .045, .26, .2], [hy + H * .25, H * .06, .2, .05]];
  const bush = (x, y, s, cols) => { let d = '', l = ''; for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * s * .55 + (r() - .5) * s * .2, cr = s * (.32 + r() * .2), cy = y - cr * .7; d += `M${f1(cx - cr)} ${f1(cy)}a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(cr * 2)} 0a${f1(cr)} ${f1(cr)} 0 1 0 ${f1(-cr * 2)} 0Z`; l += `M${f1(cx - cr * .9)} ${f1(cy - cr * .2)}a${f1(cr * .7)} ${f1(cr * .7)} 0 0 1 ${f1(cr * 1.2)} ${f1(-cr * .5)}a${f1(cr)} ${f1(cr)} 0 0 0 ${f1(-cr * 1.2)} ${f1(cr * .5)}Z`; } return [d, l]; };
  layers.forEach(([y, a, Lt, fog], i) => {
    const pts = profile(Z, 'mh' + i, y, a, W * (.22 + i * .08), 8, 3), at = x => pts[clamp(Math.round((x + 16) / 8), 0, pts.length - 1)][1];
    hill(Z, pts, mix(g(Lt + .08, .08), P.haze, fog), mix(g(Lt * .55, .06), P.haze, fog * .6), { rim: mix(g(.62, .07), P.moon, .3), rimA: .45 - i * .06, rimW: 2 + i, depth: H * .16 });
    // mist in the hollow in front of this hill
    if (i < 3) glow(Z, W * (.3 + r() * .4), layers[i + 1][0] - H * .005, W * .5, P.C(.8, .03, 30), .16, .06);
    // a hedgerow along the hill
    if (i === 1 || i === 2) { let d = '', l = ''; const s = H * (i === 1 ? .018 : .032); for (let x = W * r() * .2; x < W; x += s * (1.2 + r() * .8)) { if (r() < .25) { x += s * 4; continue; } const [a1, b1] = bush(x, at(x) + s * .6, s, 0); d += a1; l += b1; }
      Z.add(`<path d="${d}" fill="${mix(g(.14, .05), P.haze, fog * .8)}"/><path d="${l}" fill="${mix(g(.32, .07), P.haze, fog * .7)}" opacity=".8"/>`); }
    if (i === 1) { // the farmhouse
      const fx = W * (L ? .3 : .2), fy = at(fx) + H * .006, fw = M * (L ? .04 : .06), fh = fw * .55;
      Z.add(`<path d="M${f1(fx - fw / 2)} ${f1(fy)}V${f1(fy - fh)}H${f1(fx + fw / 2)}V${f1(fy)}Z" fill="${mix(P.C(.2, .03, 20), P.haze, .25)}"/><path d="M${f1(fx - fw * .6)} ${f1(fy - fh + 1)}L${f1(fx - fw * .3)} ${f1(fy - fh - fw * .35)}H${f1(fx + fw * .35)}L${f1(fx + fw * .62)} ${f1(fy - fh + 1)}Z" fill="${mix(P.C(.12, .03), P.haze, .2)}"/><path d="M${f1(fx - fw * .6)} ${f1(fy - fh + 1)}L${f1(fx - fw * .3)} ${f1(fy - fh - fw * .35)}H${f1(fx - fw * .2)}L${f1(fx - fw * .48)} ${f1(fy - fh + 1)}Z" fill="${mix(P.C(.5, .05, 30), P.haze, .2)}"/>`);
      lit(Z, [[fx - fw * .35, fy - fh * .65, fw * .12, fw * .14], [fx - fw * .08, fy - fh * .65, fw * .12, fw * .14], [fx + fw * .22, fy - fh * .65, fw * .12, fw * .14]], P.warm);
      // a barn beside it
      const bx = fx + fw * 1.1, bw = fw * .8; Z.add(`<path d="M${f1(bx - bw / 2)} ${f1(fy)}V${f1(fy - bw * .5)}L${f1(bx)} ${f1(fy - bw * .9)}L${f1(bx + bw / 2)} ${f1(fy - bw * .5)}V${f1(fy)}Z" fill="${mix(P.C(.16, .04, 20), P.haze, .25)}"/>`);
    }
    if (i === 2) { // a stand of broad trees on the rise
      const tx = W * (L ? .7 : .66); [[0, 1], [-.07, .72], [.06, .62]].forEach(([dx, k]) => { const x = tx + dx * W * (L ? 1 : 1.4); tree(Z, x, at(x) + H * .01, H * (L ? .22 : .15) * k, { s: g(.11, .045), l: g(.3, .08, -10) }); });
    }
  });
  // in front: flowers among tall grass
  let gs = '', gl = '', fl = [], fl2 = []; for (let i = 0; i < (L ? 300 : 200); i++) { const x = r() * W, h = H * (.025 + r() * r() * .1), b = H + 3, lean = (r() - .5) * h * .5, w = 2 + r() * 3; const d = `M${f1(x - w)} ${f1(b)}Q${f1(x + lean * .3)} ${f1(b - h * .6)} ${f1(x + lean)} ${f1(b - h)}Q${f1(x + lean * .3 + w * .4)} ${f1(b - h * .6)} ${f1(x + w)} ${f1(b)}Z`; if (r() < .7) gs += d; else gl += d; if (r() < .18) (r() < .6 ? fl : fl2).push([x + lean, b - h]); }
  Z.add(`<path d="${gs}" fill="${g(.09, .03)}"/><path d="${gl}" fill="${g(.24, .06)}"/><path d="${dots(fl)}" stroke="${P.C(.92, .04, 60)}" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="${dots(fl2)}" stroke="${P.C(.78, .1, 0)}" stroke-width="4.5" stroke-linecap="round" opacity=".8"/>`);
};
// 小惑星帯: faceted rocks of many sizes, a far sun, a haze of dust
PL.asteroid = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'as');
  space(Z); stars(Z, { dense: 1.1 }); milkyWay(Z, { ang: L ? -30 : -60, x: W * .5, y: H * .5, w: H * .08, a: .5 });
  const sx = W * (L ? .9 : .85), sy = H * .14;
  glow(Z, sx, sy, W * .6, P.C(.7, .1, 50), .14); glow(Z, sx, sy, W * .06, '#fff6ea', .8); Z.add(`<path d="${sparkle(sx, sy, M * .06, .05)}" fill="#ffffff"/>`);
  const du = []; for (let i = 0; i < 900; i++) { const u = r(), v = gauss(r); du.push([u * W * 1.2 - W * .1, H * .62 - (u - .5) * W * .2 + v * H * .12]); } Z.add(`<path d="${dots(du)}" stroke="${P.C(.7, .05, 40)}" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`);
  const list = []; for (let i = 0; i < 26; i++) { const z = Math.pow(r(), 2.5); list.push([W * r(), H * (.3 + r() * .55) - (r() * W - W / 2) * .2, 5 + z * M * .15]); }
  list.sort((a, b) => a[2] - b[2]).forEach(([x, y, R]) => rock(Z, r, x, y, R, { s: P.C(.2, .02, 30), m: P.C(.36, .025, 35), l: P.C(.58, .03, 45) }, { sq: .6 + r() * .35, craters: R > 30 ? 2 + Math.floor(r() * 3) : 0, lx: .72, ly: -.6 }));
};
// 氷の衛星: a plain of ice plates with dark cracks, a banded giant hanging in the sky
PL.icemoon = Z => {
  const { W, H, L, M, P } = Z, hy = H * .64, r = rng(Z.spec.id + 'im');
  space(Z); stars(Z, { top: hy, dense: 1.1 });
  const gx = W * (L ? .32 : .5), gy = H * (L ? .32 : .3), gR = M * (L ? .26 : .3);
  planet(Z, gx, gy, gR, { base: P.C(.6, .1, 30), bands: [P.C(.72, .1, 30), P.C(.45, .12, 10), P.C(.85, .05, 60)], nb: 15, tilt: -12, lx: -.55, ly: -.3 });
  // plains of ice going back in steps, each lit along its edge; fields of penitentes (blades of ice) standing on them, lit on the
  // giant's side; dark cracks across the plains
  const lay = [[hy, H * .008, .7, .5], [hy + H * .07, H * .012, .76, .3], [hy + H * .17, H * .016, .82, .12], [hy + H * .3, H * .02, .88, 0]];
  lay.forEach(([y, a, Lt, fog], i) => {
    const pts = profile(Z, 'ip' + i, y, a, W * .3, 10, 3);
    hill(Z, pts, P.I(Lt * .92, .04), P.I(Lt * .5, .07), { rim: '#ffffff', rimA: .55, depth: H * .14 });
    let cr = ''; for (let k = 0; k < 5 + i * 3; k++) { const x0 = r() * W, y0 = y + H * (.02 + r() * .08) * (1 + i * .5), len = W * (.04 + r() * .1) * (1 + i * .3), w = 1 + i * 1.3;
      cr += `M${f1(x0)} ${f1(y0)}L${f1(x0 + len * .5)} ${f1(y0 - w)}L${f1(x0 + len)} ${f1(y0 + len * .02)}L${f1(x0 + len * .5)} ${f1(y0 + w)}Z`; }
    Z.add(`<path d="${cr}" fill="${P.I(.35, .07)}" opacity="${f1(.4 + i * .1)}"/>`);
    if (i === 0) return;
    // a field of blades standing along the top of this step
    const sc = [0, .55, .9, 1.5][i] * (L ? 1 : 1.2); let lt = '', sh = '';
    for (let k = 0; k < (L ? 110 : 70) / i; k++) { const cx = r() * W, fy = pts[clamp(Math.round((cx + 20) / 10), 0, pts.length - 1)][1] + H * (.004 + r() * .025) * sc, cl = H * (.02 + Math.pow(r(), 2) * .05) * sc, cw = cl * (.2 + r() * .12), bx = cx + (r() - .5) * cw, cy = fy;
      if (Math.abs(cx - gx) < gR * .15 && r() < .7) continue;
      lt += poly([[cx - cw / 2, cy], [bx, cy - cl], [cx + cw * .05, cy]]); sh += poly([[cx + cw * .05, cy], [bx, cy - cl], [cx + cw / 2, cy]]); }
    Z.add(`<path d="${sh}" fill="${mix(P.I(.55, .07), P.haze, fog)}"/><path d="${lt}" fill="${mix(P.I(.92, .03), P.haze, fog)}"/>`);
  });
};
// 皆既日食: the black Moon over the Sun; the corona as layered rays; red flames at the edge; the horizon glowing all round
PL.eclipse = Z => {
  const { W, H, L, M, P } = Z, hy = H * .72, r = rng(Z.spec.id + 'ec');
  sky(Z, hy, .6); stars(Z, { top: hy, fade: 1, dense: .5 });
  const tw = P.C(.6, .12, 45);
  Z.add(`<rect y="${f1(hy - H * .25)}" width="${W}" height="${f1(H * .25)}" fill="${lin(Z, [[0, tw, 0], [.7, tw, .18], [1, P.C(.72, .13, 60), .5]], 0, hy - H * .25, 0, hy)}"/>`);
  const A = anchors('eclipse', Z.o), [x, y, R] = A.sun, cor = mix(O(.93, .04, P.h + 30), '#ffffff', .4);
  glow(Z, x, y, R * 6, cor, .25);
  for (let k = 0; k < 3; k++) { let d = ''; const n = 40 + k * 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .1, len = R * (1.3 + Math.pow(r(), 2) * (3.5 - k) * (.6 + .5 * Math.abs(Math.cos(a)))), w = R * (.06 + r() * .08);
      d += poly([[x + Math.cos(a - w / R) * R * .98, y + Math.sin(a - w / R) * R * .98], [x + Math.cos(a) * len, y + Math.sin(a) * len], [x + Math.cos(a + w / R) * R * .98, y + Math.sin(a + w / R) * R * .98]]); }
    Z.add(`<path d="${d}" fill="${rad(Z, [[0, cor, .7], [.35, cor, .3], [1, cor, 0]], x, y, R * (4.5 - k))}" opacity="${f1(.6 - k * .12)}"/>`); }
  Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 1.06)}" fill="${cor}"/>`);
  let fl = ''; for (let i = 0; i < 4; i++) { const a = r() * 6.283, s = R * (.035 + r() * .03), c = Math.cos(a), sn = Math.sin(a), bx = x + c * R, by = y + sn * R; fl += `M${f1(bx - sn * s)} ${f1(by + c * s)}Q${f1(bx + c * s * 2.6)} ${f1(by + sn * s * 2.6)} ${f1(bx + sn * s)} ${f1(by - c * s)}Z`; }
  Z.add(`<path d="${fl}" fill="${O(.7, .17, 10)}" opacity=".9"/>`);
  Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="#04030a"/>`);
  glow(Z, x - R * .7, y - R * .7, R * .6, '#ffffff', .85); Z.add(`<path d="${sparkle(x - R * .7, y - R * .7, R * .5, .05)}" fill="#ffffff"/>`);
  const e0 = Z.b.length;
  mountains(Z, { seed: 'eh', y: hy + H * .005, amp: H * .06, w: W * .14, base: hy + H * .045, shade: P.C(.1, .03), lit: mix(P.C(.22, .05, 30), tw, .3), haze: mix(P.haze, tw, .4), hazeA: .45 });
  water(Z, hy + H * .045, Z.b.slice(e0).join(''), { mirrorA: .5, ripples: 40, gx: x, gw: 6, gwz: W * .03, gcol: mix(tw, '#ffffff', .4) });
  hill(Z, profile(Z, 'e1', hy + H * .1, H * .015, W * .5, 10), P.C(.14, .04, 20), P.C(.05, .02), { rim: tw, rimA: .4 });
  hill(Z, profile(Z, 'e2', hy + H * .16, H * .03, W * .5, 10), P.C(.09, .03, 10), P.C(.03, .015), { rim: tw, rimA: .3 });
  void L;
};
// 二つの太陽: two suns going down over a salt flat that mirrors them; hoodoos (columns of stone with caps) lit on their sun side,
// flat-topped hills far off in the glow
PL.twin = Z => {
  const { W, H, L, M, P } = Z, hy = H * .64, r = rng(Z.spec.id + 'tw');
  sky(Z, hy, 2.2); stars(Z, { top: hy * .75, fade: 1, dense: .6 });
  const s1 = [W * (L ? .58 : .5), hy - H * .045], s2 = [W * (L ? .7 : .72), hy - H * .13], c1 = O(.88, .12, P.h + 40), c2 = O(.8, .14, P.h - 40);
  Z.add(`<rect y="${f1(hy - H * .45)}" width="${W}" height="${f1(H * .45)}" fill="${lin(Z, [[0, c1, 0], [.6, c1, .18], [1, c1, .55]], 0, hy - H * .45, 0, hy)}"/>`);
  glow(Z, s1[0], s1[1], W * .55, c1, .4, .6); glow(Z, s2[0], s2[1], W * .35, c2, .26, .7);
  const sun = (x, y, R0, c) => { glow(Z, x, y, R0 * 3.2, '#ffffff', .55); Z.add(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R0 * 1.25)}" fill="${c}" opacity=".5"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R0)}" fill="${rad(Z, [[0, '#ffffff'], [.7, '#fffaf0'], [1, mix(c, '#ffffff', .5)]], x, y, R0)}"/>`); };
  sun(s1[0], s1[1], M * .045, c1); sun(s2[0], s2[1], M * .028, c2);
  const s0 = Z.b.length;
  // far: flat-topped hills in the glow
  let fx = -W * .05; let far = ''; while (fx < W * 1.05) { const w = W * (.06 + r() * .14), h = H * (.012 + r() * .03); far += poly([[fx - w * .15, hy + 1], [fx + w * .05, hy - h], [fx + w * .9, hy - h * (.9 + r() * .2)], [fx + w * 1.1, hy + 1]]); fx += w * (.9 + r() * .8); }
  Z.add(`<path d="${far}" fill="${mix(P.C(.32, .07, 30), c1, .35)}"/>`);
  // hoodoos
  const hood = (x, y, h, w, fog) => {
    const lp = [], rp = [], n = Z.noise('hd' + f1(x)), sk = n(3.3, 2) * w * .8; for (let j = 0; j <= 12; j++) { const u = j / 12, k = (u < .8 ? lerp(1.7, .55, Math.pow(u / .8, .6)) + n(u * 6, 2) * .3 + Math.sin(u * 14 + x) * .06 : lerp(.55, 1.1, Math.min(1, (u - .8) / .2 * 1.5))), cx = x + sk * u * u; lp.push([cx - w * k / 2, y - h * u]); rp.push([cx + w * k / 2, y - h * u]); }
    const cap = w * .6, tx = (lp[12][0] + rp[12][0]) / 2, d = smooth(lp) + `Q${f1(tx - cap * .95)} ${f1(y - h - cap * .5)} ${f1(tx)} ${f1(y - h - cap * .5)}Q${f1(tx + cap * .95)} ${f1(y - h - cap * .5)} ${f1(rp[12][0])} ${f1(rp[12][1])}` + 'L' + rp.slice().reverse().map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L') + 'Z';
    const toS = s1[0] > x ? 1 : -1, body = lin(Z, [[0, mix(P.C(.2, .06, 25), P.haze, fog)], [1, mix(P.C(.1, .04, 10), P.haze, fog * .6)]], 0, y - h, 0, y), lit = mix(mix(c1, P.C(.6, .1, 40), .4), P.haze, fog * .7);
    let s = rimmed(Z, d, body, lit, -toS * w * .22, w * .06);
    // bands of stone across it
    const cp = clip(Z, `<path d="${d}"/>`); let b = ''; for (let i = 1; i < 6; i++) { const yy = y - h * i / 6.5; b += `M${f1(x - w)} ${f1(yy)}h${f1(w * 2)}v${f1(h * .012 + 1)}h${f1(-w * 2)}Z`; }
    Z.add(s + `<g clip-path="${cp}"><path d="${b}" fill="#000" opacity=".22"/></g>`);
  };
  const HD = []; for (let i = 0; i < (L ? 8 : 5); i++) { const z = Math.pow(r(), 1.2); let x = r() * W; if (Math.abs(x - s1[0]) < W * .1) x += W * .2; HD.push([x, hy + H * (.01 + z * .04), H * (.06 + z * .12) * (L ? 1 : .8), W * (.014 + z * .02) * (L ? 1 : 1.6), (1 - z) * .5]); }
  HD.sort((a, b) => a[1] - b[1]).forEach(a => hood(...a));
  const land = Z.b.slice(s0).join('');
  water(Z, hy + H * .055, null, { gx: s1[0], gw: M * .03, gwz: W * .05, gcol: mix(c1, '#ffffff', .5), ripples: 40 });
  Z.add(`<g clip-path="${clip(Z, `<rect y="${f1(hy + H * .055)}" width="${W}" height="${H}"/>`)}" opacity=".45"><g transform="matrix(1 0 0 -1 0 ${f1((hy + H * .03) * 2)})">${land}</g></g>`);
  // the near shore of salt, cracked into plates; tall hoodoos on it at the sides
  const sp = profile(Z, 'sh', H * .86, H * .015, W * .4, 10); hill(Z, sp, mix(P.C(.42, .05, 40), c1, .25), P.C(.16, .04, 20), { rim: c1, rimA: .55, depth: H * .14 });
  [[L ? .08 : .1, .36, .05], [L ? .16 : .3, .22, .035], [L ? .9 : .86, .3, .045]].forEach(([fx, fh, fw]) => hood(W * fx, H * .9, H * fh * (L ? 1 : .75), W * fw * (L ? 1 : 1.7), 0));
  let ck = ''; for (let i = 0; i < 40; i++) { const x = r() * W, y = H * (.9 + r() * .1), w = 20 + r() * 50; ck += `M${f1(x - w)} ${f1(y)}L${f1(x)} ${f1(y - 1.2)}L${f1(x + w)} ${f1(y)}L${f1(x)} ${f1(y + 1.2)}Z`; }
  Z.add(`<path d="${ck}" fill="${P.C(.12, .03)}" opacity=".5"/>`);
};
// 星団: a young cluster of blue-white stars in wisps of reflected light
PL.cluster = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'cl');
  space(Z); stars(Z, { dense: 1.6 }); milkyWay(Z, { ang: L ? -20 : -60, x: W * .5, y: H * .5, w: H * .12, a: .7 });
  const cx = W * .52, cy = H * .45, blue = O(.72, .12, P.h);
  glow(Z, cx, cy, M * .5, blue, .22, .7);
  for (let i = 0; i < 22; i++) { const x = cx + gauss(r) * W * .18, y = cy + gauss(r) * H * .16, rx = M * (.1 + r() * .22), ry = rx * (.1 + r() * .12), rot = (L ? -18 : -55) + (r() - .5) * 30;
    Z.add(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})" fill="${rad(Z, [[0, mix(blue, '#ffffff', .2), .32], [.5, blue, .12], [1, blue, 0]], x, y, rx, ry / rx, rot)}"/>`); }
  for (let i = 0; i < 24; i++) { const x = cx + gauss(r) * W * .14, y = cy + gauss(r) * H * .16, z = Math.pow(r(), 1.5), s = 6 + z * 26;
    glow(Z, x, y, s * 3.5, blue, .35 * (.4 + z)); Z.add(`<path d="${sparkle(x, y, s, .07)}" fill="${mix('#cfe0ff', '#ffffff', r() * .6)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.5 + z * 2.5)}" fill="#fff"/>`); }
};
// 嵐の惑星: a giant planet close by, its bands wound into a huge storm; two small moons
PL.storm = Z => {
  const { W, H, L, M, P } = Z, r = rng(Z.spec.id + 'sm');
  space(Z); stars(Z, { dense: 1.1 });
  const x = W * (L ? .32 : .4), y = H * (L ? .82 : .78), R = M * (L ? .75 : .7);
  const b1 = P.C(.72, .1, 40), b2 = P.C(.45, .13, 15), b3 = P.C(.88, .05, 70), eye = P.C(.5, .16, -20);
  const ex = x + R * .32, ey = y - R * .5;
  planet(Z, x, y, R, { base: P.C(.6, .1, 30), bands: [b1, b2, b3, P.C(.55, .12, 25)], nb: 22, tilt: -8, lx: .55, ly: -.6, extra: () => {
    // the storm: an oval of cloud with arms wound round its eye, in the colours of the bands
    let s = `<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="${f1(R * .3)}" ry="${f1(R * .13)}" transform="rotate(-8 ${f1(ex)} ${f1(ey)})" fill="${b2}" opacity=".55"/>`;
    const T = (px, py) => { const a = -8 * Math.PI / 180, qy = py * .45; return [ex + px * Math.cos(a) - qy * Math.sin(a), ey + px * Math.sin(a) + qy * Math.cos(a)]; };
    [[b3, 0, .9], [b1, 2.1, .75], [eye, 4.2, .7], [b3, 1.05, .5], [b1, 3.15, .45]].forEach(([col, ph, op], k) => { const Lp = [], Rp = []; for (let i = 0; i <= 40; i++) { const t = i / 40, th = ph + t * 4.4, rr = R * .3 * Math.exp(-t * 2.2), w = R * .028 * Math.sin(Math.PI * Math.min(1, t * 1.2 + .05)) * (k > 2 ? .6 : 1) + .5;
      Lp.push(T(Math.cos(th) * (rr + w), Math.sin(th) * (rr + w))); Rp.push(T(Math.cos(th) * (rr - w), Math.sin(th) * (rr - w))); }
      s += `<path d="${smooth(Lp)}L${Rp.reverse().map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}Z" fill="${col}" opacity="${op}"/>`; });
    return s + `<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="${f1(R * .03)}" ry="${f1(R * .015)}" fill="${mix(eye, '#ffffff', .3)}"/>`; } });
  planet(Z, W * (L ? .82 : .78), H * .18, M * .035, { base: '#c8c4be', lx: .55, ly: -.55 });
  planet(Z, W * (L ? .68 : .62), H * .3, M * .015, { base: '#d2bea0', lx: .55, ly: -.55 });
  void r;
};

// where the moving layer (skins.js) puts things, in the picture's units
function anchors(p, o) {
  const [W, H] = DIM[o], l = o === 'l', M = Math.min(W, H);
  if (p === 'eclipse') return { sun: [W * .5, H * (l ? .32 : .3), M * (l ? .07 : .09)] };
  if (p === 'island') return { shore: x => H * .84 - Math.sin(x / W * Math.PI * .9) * H * .08 };
  if (p === 'storm') return { flash: l ? [[W * .1, H * .5], [W * .24, H * .74], [W * .4, H * .6], [W * .07, H * .86]] : [[W * .12, H * .56], [W * .3, H * .72], [W * .5, H * .62], [W * .2, H * .86]] };
  return {};
}
function svg(spec, o, q) {
  const Z = Ctx(spec, o, q || 'v');
  (PL[spec.p] || PL.obs)(Z);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Z.W} ${Z.H}" width="${Z.W}" height="${Z.H}" preserveAspectRatio="xMidYMax slice"><defs>${Z.defs.join('')}</defs>${Z.b.join('')}</svg>`;
}
window.BHArt = { svg, bhAt, anchors, DIM, places: Object.keys(PL) };
})();
