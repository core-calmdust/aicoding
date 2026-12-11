/* プリズマティカ — the pictures of its own skins: neon line drawings of the city at night.
   (2026-12-09 ユーザー「ガチャで手に入るスキン…全部目がチカチカするので作り直して欲しい」「背景の感じはひとふでラインのバリエーション違い、
   くらいの感じが良いです」: the same idiom as ひとふでライン's skins (puzzle/hitofude/skins.js) — a calm dark page in the skin's hue and a scene
   drawn in thin neon lines, each a soft wide glow under a bright core, kept to the bottom and the corners so the middle (the board,
   the cards) stays quiet. No filled buildings, no rows of lit windows, no lettering, no blur, no bright flecks: a few lines and dots.
   On the grid horizon, the game's own touch: a thin laser turned by a small mirror.)
   Everything is in the picture's own units (1600×1000 sideways, 900×1600 upright; laid out as cover, from the bottom).
   API: NMArt.svg(spec, o, prefix) → '<svg …>'; spec = { id, p (place), hue, grey, fx }; NMArt.anchors(p, o); NMArt.DIM; NMArt.places;
     NMArt.O (OKLCH → hex); NMArt.bg(spec) (the page's colour under the picture) */
(function () {
'use strict';
const DIM = { l: [1600, 1000], p: [900, 1600] };
const f1 = n => Math.round(n * 10) / 10;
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

// the colours of a skin (as ひとふでライン's: a main neon, a second one turned a little round the wheel, a faint one for the far lines,
// a near-white for the dots), and the page under them
const yel = h => h >= 45 && h <= 115;
function cols(spec) {
  const h = spec.hue, k = spec.grey ? .25 : 1;
  return { a: O(.8, .15 * k, h), b: O(.75, .14 * k, h + 48), f: O(.6, .075 * k, h), w: O(.94, .035 * k, h), laser: spec.grey ? O(.9, .05, h) : O(.78, .19, h - 30) };
}
function bg(spec) { const k = spec.grey ? .3 : 1, h = yel(spec.hue) ? 40 + (spec.hue - 45) * .3 : spec.hue; return { top: O(.14, .03 * k, h), bot: O(.17, .04 * k, h) }; }

// ---------------------------------------------------------------- the pen
const P = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
const op = v => f1(v * 100) / 100;
// a neon tube: a wide faint glow and a bright core (two strokes, no filter)
// (SW: the lines' weight — thicker in a thumbnail, where the picture is shown a fifth of its size)
let SW = 1;
const tube = (d, col, w, o = 1) => `<path d="${d}" stroke="${col}" stroke-width="${f1(w * 3.4 * SW)}" opacity="${op(.15 * o)}"/><path d="${d}" stroke="${col}" stroke-width="${f1(w * SW)}" opacity="${op(.85 * o)}"/>`;
const thin = (d, col, w, o) => `<path d="${d}" stroke="${col}" stroke-width="${f1(w * SW)}" opacity="${op(o)}"/>`;
const dot = (x, y, r, col, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 3)}" fill="${col}" opacity="${op(.12 * o)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${col}" opacity="${op(.9 * o)}"/>`;
const ring = (x, y, R) => `M${f1(x)} ${f1(y - R)}a${f1(R)} ${f1(R)} 0 1 0 .1 0`;
function stars(Z, n, top) { const { W, H, r, c } = Z; let s = ''; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * (top || 1); if (Math.abs(x - W / 2) < W * .26 && Math.abs(y - H * .45) < H * .26) continue; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(.8 + r() * 1.3)}" fill="${r() < .3 ? c.a : c.w}" opacity="${op(.18 + r() * .4)}"/>`; } return s; }
function moon(Z, x, y, R) { const { c } = Z; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R * 1.9)}" fill="${c.a}" opacity=".05"/>` + tube(ring(x, y, R), c.w, 2.2, .8); }
// a run of towers drawn as outlines: a mast on some, and only a few lit windows (small squares, dim)
function skyline(Z, x0, x1, base, hmin, hmax, o = 1, win = .1) {
  const { r, c } = Z; let s = '', x = x0;
  while (x < x1) {
    const w = 46 + r() * 86, h = hmin + r() * (hmax - hmin), top = base - h, col = r() < .5 ? c.a : c.b;
    const step = r() < .3 ? Math.min(28, h * .2) : 0;   // a stepped top
    s += tube(step ? `M${f1(x)} ${f1(base)}V${f1(top + step)}H${f1(x + w * .2)}V${f1(top)}H${f1(x + w * .8)}V${f1(top + step)}H${f1(x + w)}V${f1(base)}` : `M${f1(x)} ${f1(base)}V${f1(top)}H${f1(x + w)}V${f1(base)}`, col, 2, .75 * o);
    if (r() < .28) { const mx = x + w / 2, mh = 18 + r() * 36; s += thin(`M${f1(mx)} ${f1(top)}v${f1(-mh)}`, c.f, 1.4, .7 * o) + dot(mx, top - mh, 2.2, c.w, .7 * o); }
    for (let yy = top + 18; yy < base - 14; yy += 24) for (let xx = x + 10; xx < x + w - 14; xx += 18) if (r() < win) s += `<rect x="${f1(xx)}" y="${f1(yy)}" width="7" height="9" rx="1.5" fill="${r() < .5 ? c.a : c.w}" opacity="${op((.14 + r() * .22) * o)}"/>`;
    x += w + 8 + r() * 24;
  }
  return s;
}
// gentle lines on water below y (a few, fading down; a moon's or a lamp's path where xs are given)
function waterLines(Z, y, y2, n, o = 1) {
  const { W, r, c } = Z; let s = '';
  for (let k = 0; k < n; k++) { const yy = y + (y2 - y) * (k + 1) / (n + 1), x = r() * W * .9, w = 60 + r() * 160; s += thin(`M${f1(x)} ${f1(yy)}h${f1(w)}`, k % 2 ? c.f : c.a, 1.6, (.5 - k * .03) * o); }
  return s;
}
function pathOn(Z, x, y, y2, w0, n, col) { let s = ''; for (let k = 1; k <= n; k++) { const yy = y + (y2 - y) * k / (n + 1), w = w0 * (1 - k / (n + 3)); s += tube(`M${f1(x - w / 2)} ${f1(yy)}h${f1(w)}`, col, 1.8, 1 - k / (n + 2)); } return s; }
// the game's touch: a laser that comes in, turns at a small mirror (a short bar at 45°) and goes on — faint, in a corner
function laser(Z, pts, mirrors, o = 1) {
  const { c } = Z; let s = tube(P(pts), c.laser, 1.6, .7 * o);
  mirrors.forEach(([x, y, a]) => { const d = 14, dx = d * Math.cos(a), dy = d * Math.sin(a); s += tube(`M${f1(x - dx)} ${f1(y - dy)}L${f1(x + dx)} ${f1(y + dy)}`, c.w, 2.4, .8 * o) + dot(x, y, 2.4, c.laser, .8 * o); });
  return s;
}
// a street lamp: a pole, an arm and its light
function lamp(Z, x, base, h, dir, o = 1) { const { c } = Z; return thin(`M${f1(x)} ${f1(base)}V${f1(base - h)}q0 -16 ${f1(dir * 16)} -16h${f1(dir * 12)}`, c.f, 2, .75 * o) + dot(x + dir * 28, base - h - 12, 3.4, c.w, .85 * o) + `<circle cx="${f1(x + dir * 28)}" cy="${f1(base - h + 10)}" r="${f1(h * .35)}" fill="${c.a}" opacity="${op(.035 * o)}"/>`; }
// a row of bulbs hanging on a wire between two points (a sag)
function bulbs(Z, x1, y1, x2, y2, sag, n, o = 1) {
  const { c } = Z; const pt = u => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag];
  const pts = Array.from({ length: 21 }, (_, k) => pt(k / 20)); let s = thin(P(pts), c.f, 1.2, .55 * o);
  for (let k = 1; k < n; k++) { const [x, y] = pt(k / n); s += dot(x, y + 6, 2.6, [c.a, c.b, c.w][k % 3], .8 * o); }
  return s;
}

// ---------------------------------------------------------------- the places
const PL = {};
// 摩天楼: towers on the far bank of a river, their few lights on the water, a moon
PL.skyline = Z => {
  const { W, H, L, c } = Z, M = Math.min(W, H), hy = H * (L ? .8 : .82);
  let s = stars(Z, 40, .6) + moon(Z, W * (L ? .82 : .78), H * (L ? .17 : .12), L ? 42 : 36);
  s += skyline(Z, -10, W + 10, hy, M * .08, M * (L ? .32 : .4), .55, .05);
  s += tube(`M0 ${f1(hy)}H${W}`, c.a, 2, .7) + waterLines(Z, hy, H, L ? 6 : 8, .8);
  return s;
};
// 大通り: the avenue runs to a point; lamps along both kerbs, low blocks on either side
PL.avenue = Z => {
  const { W, H, L, c, r } = Z, vx = W / 2, vy = H * (L ? .62 : .66), half = W * (L ? .5 : .7);
  let s = stars(Z, 30, .5);
  s += tube(`M${f1(vx - half)} ${H}L${f1(vx - 14)} ${f1(vy)}M${f1(vx + half)} ${H}L${f1(vx + 14)} ${f1(vy)}`, c.a, 2.2, .75);
  for (let k = 0; k < 6; k++) { const u0 = Math.pow(k / 6, 1.8), u1 = Math.pow((k + .45) / 6, 1.8), y0 = H - (H - vy) * u0, y1 = H - (H - vy) * u1; s += thin(`M${f1(vx)} ${f1(y0)}L${f1(vx)} ${f1(y1)}`, c.w, 3 * (1 - u0) + .8, .5 * (1 - u0 * .6)); }
  // lamps along the kerbs, smaller as they go back
  [-1, 1].forEach(side => { for (let k = 0; k < 4; k++) { const u = .1 + k * .2, x = vx + side * (half + 60) * (1 - u) , y = H - (H - vy) * u, h = M3(Z) * (1 - u) * .32; s += lamp(Z, x, y, h, -side, 1 - u * .6); } });
  // low blocks beside the road (outlines only)
  [-1, 1].forEach(side => { let x = side < 0 ? -10 : vx + W * .2; const end = side < 0 ? vx - W * .2 : W + 10;
    while (x < end) { const w = 60 + r() * 90, h = H * (L ? .12 : .08) + r() * H * (L ? .14 : .1); s += tube(`M${f1(x)} ${f1(vy + 6)}V${f1(vy + 6 - h)}H${f1(x + w)}V${f1(vy + 6)}`, side < 0 ? c.b : c.a, 1.8, .45); x += w + 10 + r() * 20; } });
  return s;
};
const M3 = Z => Math.min(Z.W, Z.H);
// 路地裏: two walls close in, a wire of lanterns across, small signs hung out (shapes, no words)
PL.alley = Z => {
  const { W, H, L, c, r } = Z, vx = W / 2, vy = H * (L ? .55 : .6), xl = W * (L ? .2 : .14), xr = W - xl;
  let s = stars(Z, 18, .35);
  s += tube(`M${f1(xl)} ${H}V0M${f1(xr)} ${H}V0`, c.f, 2, .6);
  s += tube(`M${f1(xl)} ${H}L${f1(vx - W * .05)} ${f1(vy)}M${f1(xr)} ${H}L${f1(vx + W * .05)} ${f1(vy)}`, c.a, 2, .6);
  // hanging signs: frames on short arms out of the walls
  [[xl, H * .2, 1, c.a], [xl, H * (L ? .5 : .46), 1, c.b], [xr, H * (L ? .3 : .26), -1, c.b], [xr, H * (L ? .62 : .58), -1, c.a]].forEach(([x, y, d, col]) => {
    const sw = L ? 52 : 44, sh = L ? 110 : 96; s += thin(`M${f1(x)} ${f1(y)}h${f1(d * 30)}`, c.f, 2, .7);
    s += tube(`M${f1(x + d * 30)} ${f1(y + 8)}h${f1(d * sw)}v${f1(sh)}h${f1(-d * sw)}Z`, col, 2, .8);
    for (let k = 0; k < 3; k++) s += thin(`M${f1(x + d * (30 + sw * .3))} ${f1(y + 30 + k * 26)}h${f1(d * sw * .4)}`, c.w, 2.4, .35);
  });
  s += bulbs(Z, xl, H * (L ? .08 : .1), xr, H * (L ? .08 : .1), H * .06, 12, .85);
  s += thin(`M${f1(xl)} ${f1(H * .38)}Q${f1(W / 2)} ${f1(H * .46)} ${f1(xr)} ${f1(H * .34)}`, c.f, 1.2, .5);
  s += skyline(Z, vx - W * .05, vx + W * .05, vy, H * .03, H * .1, .4, 0);
  return s;
};
// 運河: a stone bridge's arch and its mirror in the still water, houses along both banks
PL.canal = Z => {
  const { W, H, L, c, r } = Z, wy = H * (L ? .74 : .76), aw = W * (L ? .36 : .7), ah = H * (L ? .14 : .08), ax = W / 2;
  let s = stars(Z, 34, .55) + moon(Z, W * (L ? .18 : .2), H * (L ? .16 : .12), L ? 34 : 30);
  // houses on the banks: pitched roofs
  [[-10, ax - aw / 2], [ax + aw / 2, W + 10]].forEach(([x0, x1]) => { let x = x0; while (x < x1) { const w = 60 + r() * 50, wall = H * (L ? .07 : .05) + r() * H * .05, rf = 24 + r() * 22; s += tube(`M${f1(x)} ${f1(wy)}V${f1(wy - wall)}L${f1(x + w / 2)} ${f1(wy - wall - rf)}L${f1(x + w)} ${f1(wy - wall)}V${f1(wy)}`, r() < .5 ? c.a : c.b, 1.8, .6); if (r() < .5) s += `<rect x="${f1(x + w * .35)}" y="${f1(wy - wall * .7)}" width="${f1(w * .22)}" height="${f1(w * .22)}" rx="2" fill="${c.w}" opacity=".2"/>`; x += w + 4; } });
  const arch = (y, k) => `M${f1(ax - aw / 2)} ${f1(y)}Q${f1(ax)} ${f1(y - k * ah * 2)} ${f1(ax + aw / 2)} ${f1(y)}`;
  s += tube(arch(wy, 1), c.a, 2.4, .9) + tube(`M${f1(ax - aw / 2 - 30)} ${f1(wy - ah * .95)}Q${f1(ax)} ${f1(wy - ah * 1.95)} ${f1(ax + aw / 2 + 30)} ${f1(wy - ah * .95)}`, c.b, 1.8, .6);
  s += tube(arch(wy, -1), c.a, 1.6, .3);
  s += tube(`M0 ${f1(wy)}H${W}`, c.f, 1.6, .7) + waterLines(Z, wy, H, L ? 5 : 7, .7);
  return s;
};
// 港: gantry cranes over the quay, a ship's outline, lights on the water
PL.harbor = Z => {
  const { W, H, L, c, r } = Z, wy = H * (L ? .8 : .82), M = M3(Z);
  let s = stars(Z, 40, .55);
  // cranes
  [[W * (L ? .12 : .18), 1], [W * (L ? .86 : .82), -1]].forEach(([x, d]) => {
    const h = M * (L ? .5 : .55), lw = M * .07, top = wy - h, arm = M * (L ? .38 : .24);
    s += tube(`M${f1(x - lw)} ${f1(wy)}L${f1(x - lw * .5)} ${f1(top)}M${f1(x + lw)} ${f1(wy)}L${f1(x + lw * .5)} ${f1(top)}`, c.a, 2, .75);
    for (let k = 1; k < 5; k++) { const y = wy - h * k / 5, w = lw * (1 - k / 10); s += thin(`M${f1(x - w)} ${f1(y)}L${f1(x + w)} ${f1(y - h / 5)}`, c.f, 1.2, .5); }
    s += tube(`M${f1(x - d * lw * 1.4)} ${f1(top)}H${f1(x + d * arm)}`, c.b, 2.2, .8) + thin(`M${f1(x)} ${f1(top - 40)}L${f1(x + d * arm)} ${f1(top)}M${f1(x)} ${f1(top - 40)}L${f1(x - d * lw * 1.4)} ${f1(top)}M${f1(x)} ${f1(top)}v-40`, c.f, 1.2, .6);
    s += dot(x, top - 40, 3, c.w) + dot(x + d * arm, top, 2.6, c.a, .8);
    s += thin(`M${f1(x + d * arm * .7)} ${f1(top)}V${f1(top + h * .35)}`, c.f, 1, .5);
  });
  // a ship at the quay
  const sx = W * (L ? .58 : .5), sl = W * (L ? .3 : .5), sy = wy - 6;
  s += tube(`M${f1(sx - sl / 2)} ${f1(sy - 36)}L${f1(sx - sl / 2 + 30)} ${f1(sy)}H${f1(sx + sl / 2 - 20)}L${f1(sx + sl / 2)} ${f1(sy - 40)}Z`, c.a, 2, .75);
  s += tube(`M${f1(sx + sl * .15)} ${f1(sy - 38)}v-50h${f1(sl * .2)}v50`, c.b, 1.8, .6);
  for (let k = 0; k < 5; k++) s += `<rect x="${f1(sx - sl * .35 + k * sl * .1)}" y="${f1(sy - 62)}" width="${f1(sl * .08)}" height="22" rx="2" fill="none" stroke="${c.f}" stroke-width="1.4" opacity=".55"/>`;
  s += tube(`M0 ${f1(wy)}H${W}`, c.a, 2, .65) + waterLines(Z, wy, H, L ? 5 : 7, .8);
  return s;
};
// 屋上: a rail along the near edge, a water tank, the city below, a string of bulbs
PL.rooftop = Z => {
  const { W, H, L, c } = Z, ry = H * (L ? .86 : .88), M = M3(Z);
  let s = stars(Z, 44, .6) + moon(Z, W * (L ? .24 : .22), H * (L ? .16 : .12), L ? 36 : 30);
  s += skyline(Z, -10, W + 10, ry - H * .04, M * .05, M * (L ? .2 : .26), .35, .04);
  s += tube(`M0 ${f1(ry)}H${W}M0 ${f1(ry + 40)}H${W}`, c.a, 2, .8);
  for (let x = 20; x < W; x += L ? 90 : 75) s += thin(`M${f1(x)} ${f1(ry)}V${f1(H)}`, c.f, 2, .6);
  // the water tank on its legs
  const tx = W * (L ? .84 : .8), tw = M * .12, th = M * .13, ty = ry - M * .1;
  s += tube(`M${f1(tx - tw / 2)} ${f1(ty)}V${f1(ty - th)}Q${f1(tx)} ${f1(ty - th - 24)} ${f1(tx + tw / 2)} ${f1(ty - th)}V${f1(ty)}Z`, c.b, 2, .8);
  s += thin(`M${f1(tx - tw * .4)} ${f1(ty)}L${f1(tx - tw * .5)} ${f1(ry)}M${f1(tx + tw * .4)} ${f1(ty)}L${f1(tx + tw * .5)} ${f1(ry)}M${f1(tx - tw * .45)} ${f1((ty + ry) / 2)}H${f1(tx + tw * .45)}`, c.f, 1.6, .7);
  s += bulbs(Z, -10, H * (L ? .62 : .7), W * (L ? .62 : .7), ry - 6, H * .03, 11, .85);
  return s;
};
// 高速道路: an elevated road sweeps across on its piers (the curve the light trails follow), the towers behind
PL.highway = Z => {
  const { W, H, L, c } = Z, A = anchors('highway', Z.o), M = M3(Z);
  let s = stars(Z, 36, .5);
  s += skyline(Z, -10, W + 10, A.y1 - H * .02, M * .06, M * (L ? .28 : .34), .4, .04);
  const curve = dy => { const q = A.road(dy); return `M${f1(q[0][0])} ${f1(q[0][1])}C${f1(q[1][0])} ${f1(q[1][1])} ${f1(q[2][0])} ${f1(q[2][1])} ${f1(q[3][0])} ${f1(q[3][1])}`; };
  s += tube(curve(-H * .004), c.a, 2.2, .85) + tube(curve(H * .05), c.b, 2, .7) + thin(curve(H * .025), c.w, 1.2, .3);
  // the piers under the deck
  const bez = (t, dy) => { const q = A.road(dy), u = 1 - t; return [0, 1].map(i => u * u * u * q[0][i] + 3 * u * u * t * q[1][i] + 3 * u * t * t * q[2][i] + t * t * t * q[3][i]); };
  for (let k = 1; k < 8; k++) { const [x, y] = bez(k / 8, H * .05); s += thin(`M${f1(x - 10)} ${f1(y)}V${H}M${f1(x + 10)} ${f1(y)}V${H}`, c.f, 1.6, .55); }
  for (let k = 0; k < 9; k++) { const [x, y] = bez(k / 8.5 + .02, -H * .004); s += dot(x, y - 22, 2.4, c.w, .6) + thin(`M${f1(x)} ${f1(y)}v-20`, c.f, 1.2, .5); }
  return s;
};
// 観覧車: the wheel with its spokes and cabins, its A-frame, a low skyline beside it
PL.wheel = Z => {
  const { W, H, L, c } = Z, [cx, cy, R] = anchors('wheel', Z.o).wheel, M = M3(Z), gy = H * (L ? .94 : .9);
  let s = stars(Z, 34, .5);
  s += tube(ring(cx, cy, R), c.a, 2.4, .85) + tube(ring(cx, cy, R * .82), c.b, 1.4, .5);
  for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); s += thin(`M${f1(cx)} ${f1(cy)}L${f1(x)} ${f1(y)}`, c.f, 1.1, .45);
    s += `<rect x="${f1(x - 9)}" y="${f1(y + 4)}" width="18" height="15" rx="5" fill="none" stroke="${k % 2 ? c.b : c.w}" stroke-width="1.6" opacity=".7"/>`; }
  s += tube(`M${f1(cx - R * .5)} ${f1(gy)}L${f1(cx)} ${f1(cy)}L${f1(cx + R * .5)} ${f1(gy)}`, c.a, 2, .75) + dot(cx, cy, 5, c.w);
  s += skyline(Z, -10, cx - R * 1.05, gy, M * .05, M * (L ? .24 : .2), .5, .05) + tube(`M0 ${f1(gy)}H${W}`, c.a, 1.8, .5);
  return s;
};
// グリッドの地平: a striped sun half down behind the line, the floor's grid running to it, hills
PL.grid = Z => {
  const { W, H, L, c } = Z, hy = anchors('grid', Z.o).hy, vx = W / 2, R = M3(Z) * (L ? .24 : .3), sy = hy - R * .15;
  let s = stars(Z, 40, .45);
  // the sun: rings cut by gaps that widen toward the line (drawn as short arcs)
  for (let k = 0; k < 9; k++) { const y = sy - R + k * R * .21, dy = y - sy; if (y > hy) break; const hw = Math.sqrt(Math.max(0, R * R - dy * dy)); s += tube(`M${f1(vx - hw)} ${f1(y)}H${f1(vx + hw)}`, k < 3 ? c.b : c.a, 2.2 - k * .12, .8); }
  s += `<circle cx="${f1(vx)}" cy="${f1(sy)}" r="${f1(R * 1.3)}" fill="${c.a}" opacity=".03"/>`;
  // hills on both sides of the sun
  s += tube(P([[-20, hy], [W * .1, hy - R * .5], [W * .2, hy - R * .2], [W * .3, hy - R * .7], [vx - R * 1.2, hy]]), c.f, 1.8, .7) + tube(P([[W + 20, hy], [W * .88, hy - R * .55], [W * .8, hy - R * .25], [W * .7, hy - R * .6], [vx + R * 1.2, hy]]), c.f, 1.8, .7);
  s += tube(`M0 ${f1(hy)}H${W}`, c.a, 2.2, .85);
  for (let k = -9; k <= 9; k++) s += thin(`M${f1(vx + k * 40)} ${f1(hy)}L${f1(vx + k * W * .2)} ${H}`, c.f, 1.3, .55);
  for (let k = 1; k < 9; k++) { const y = hy + (H - hy) * Math.pow(k / 9, 1.9); s += thin(`M0 ${f1(y)}H${W}`, c.f, 1.3, .3 + k * .03); }
  // a laser along a line of the floor, turned toward the horizon by a mirror
  const ly = hy + (H - hy) * Math.pow(6 / 9, 1.9), lx = vx + (L ? -6 : -3) * 40 + (L ? -6 : -3) * (W * .2 - 40) * (ly - hy) / (H - hy);
  const tx = vx + (L ? -6 : -3) * 40, d = Math.hypot(tx - lx, hy - ly), nx = (tx - lx) / d - 1, ny = (hy - ly) / d;   // the mirror lies across out − in
  s += laser(Z, [[-10, ly], [lx, ly], [tx, hy]], [[lx, ly, Math.atan2(ny, nx) + Math.PI / 2]], .9);
  return s;
};
// 電波塔: a lattice tower with its lamps, the town low around it
PL.tower = Z => {
  const { W, H, L, c } = Z, M = M3(Z), x = W * (L ? .8 : .74), gy = H * (L ? .94 : .9), h = H * (L ? .78 : .62), top = gy - h, w0 = M * .14;
  let s = stars(Z, 40, .5) + moon(Z, W * (L ? .14 : .2), H * (L ? .16 : .1), L ? 34 : 30);
  const wid = y => w0 * Math.pow((gy - y) / h, 1.6) * .9 + 4;
  const left = [], right = []; for (let k = 0; k <= 12; k++) { const y = gy - h * (k / 12) * .86; left.push([x - wid(y), y]); right.push([x + wid(y), y]); }
  s += tube(P(left), c.a, 2, .8) + tube(P(right), c.a, 2, .8);
  for (let k = 0; k < 12; k++) s += thin(`M${f1(left[k][0])} ${f1(left[k][1])}L${f1(right[k + 1][0])} ${f1(right[k + 1][1])}M${f1(right[k][0])} ${f1(right[k][1])}L${f1(left[k + 1][0])} ${f1(left[k + 1][1])}`, c.f, 1, .45);
  [.3, .55].forEach(u => { const y = gy - h * u, ww = wid(y) + 18; s += tube(`M${f1(x - ww)} ${f1(y)}h${f1(ww * 2)}v-14h${f1(-ww * 2)}Z`, c.b, 1.8, .75); });
  const ty = gy - h * .86; s += tube(`M${f1(x)} ${f1(ty)}V${f1(top)}`, c.w, 1.8, .8) + dot(x, top, 3.4, c.laser) + dot(x, gy - h * .55 - 7, 2.4, c.w, .7);
  s += skyline(Z, -10, x - M * .16, gy, M * .04, M * .14, .45, .05) + skyline(Z, x + M * .16, W + 10, gy, M * .04, M * .12, .45, .05) + tube(`M0 ${f1(gy)}H${W}`, c.a, 1.8, .5);
  return s;
};
// 駅前: the station's front with its round clock, the canopy, the rails running off
PL.station = Z => {
  const { W, H, L, c } = Z, y = anchors('station', Z.o).y, M = M3(Z), bx = W * (L ? .76 : .7), bw = M * (L ? .5 : .5), bh = M * (L ? .3 : .3);
  let s = stars(Z, 36, .5);
  s += tube(`M${f1(bx - bw / 2)} ${f1(y)}V${f1(y - bh)}H${f1(bx - bw * .12)}L${f1(bx)} ${f1(y - bh - 40)}L${f1(bx + bw * .12)} ${f1(y - bh)}H${f1(bx + bw / 2)}V${f1(y)}`, c.a, 2.2, .85);
  s += tube(ring(bx, y - bh + 4, 22), c.w, 1.8, .85) + thin(`M${f1(bx)} ${f1(y - bh + 4)}v-14M${f1(bx)} ${f1(y - bh + 4)}h10`, c.w, 1.6, .8);
  for (let k = 0; k < 4; k++) s += `<path d="M${f1(bx - bw * .38 + k * bw * .21)} ${f1(y)}v-50a${f1(bw * .07)} ${f1(bw * .07)} 0 0 1 ${f1(bw * .14)} 0v50" fill="none" stroke="${c.b}" stroke-width="1.6" opacity=".6"/>`;
  s += tube(`M${f1(bx - bw / 2 - 40)} ${f1(y - bh * .5)}h${f1(bw + 80)}`, c.b, 1.6, .5);
  // the rails from the left, catenary poles
  for (let k = 0; k < 2; k++) s += tube(`M-20 ${f1(y + 20 + k * 30)}L${f1(bx - bw / 2 - 60)} ${f1(y + 4 + k * 8)}`, c.f, 1.6, .7);
  for (let k = 0; k < 4; k++) { const x = W * (L ? .08 : .06) + k * (bx - bw / 2) * .24; s += thin(`M${f1(x)} ${f1(y + 30)}V${f1(y - M * .22 * (1 - k * .12))}h24`, c.f, 1.6, .6); }
  s += thin(`M0 ${f1(y - M * .2)}L${f1(bx - bw / 2 - 40)} ${f1(y - M * .14)}`, c.f, 1, .45);
  s += tube(`M0 ${f1(y + 70)}H${W}`, c.a, 1.6, .4);
  for (let k = 0; k < 4; k++) s += lamp(Z, bx - bw / 2 + k * bw / 3, H - H * .02, M * .18, k % 2 ? 1 : -1, .7);
  return s;
};
// ダイナー: a low diner with its long window band, the tall sign on a pole (a star and an arrow, no words), the road
PL.diner = Z => {
  const { W, H, L, c } = Z, M = M3(Z), gy = H * (L ? .84 : .86), dx = W * (L ? .62 : .6), dw = M * (L ? .62 : .62), dh = M * .16;
  let s = stars(Z, 40, .5) + moon(Z, W * (L ? .14 : .2), H * (L ? .16 : .1), L ? 32 : 28);
  s += tube(`M${f1(dx - dw / 2)} ${f1(gy)}V${f1(gy - dh + 20)}Q${f1(dx - dw / 2)} ${f1(gy - dh)} ${f1(dx - dw / 2 + 20)} ${f1(gy - dh)}H${f1(dx + dw / 2 - 20)}Q${f1(dx + dw / 2)} ${f1(gy - dh)} ${f1(dx + dw / 2)} ${f1(gy - dh + 20)}V${f1(gy)}`, c.a, 2.2, .85);
  s += tube(`M${f1(dx - dw * .44)} ${f1(gy - dh * .7)}H${f1(dx + dw * .3)}V${f1(gy - dh * .3)}H${f1(dx - dw * .44)}Z`, c.w, 1.4, .5);
  for (let k = 1; k < 6; k++) s += thin(`M${f1(dx - dw * .44 + k * dw * .74 / 6)} ${f1(gy - dh * .7)}v${f1(dh * .4)}`, c.f, 1, .5);
  s += tube(`M${f1(dx + dw * .36)} ${f1(gy)}v${f1(-dh * .62)}h${f1(dw * .1)}v${f1(dh * .62)}`, c.b, 1.8, .7);
  // the sign: a pole with a star on top and an arrow that points to the door
  const px = dx - dw / 2 - M * .12, ph = M * .5, py = gy - ph;
  s += thin(`M${f1(px)} ${f1(gy)}V${f1(py)}`, c.f, 2.4, .7);
  const star = Array.from({ length: 11 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 12 : 28; return [px + Math.cos(a) * rr, py - 30 + Math.sin(a) * rr]; });
  s += tube(P(star), c.b, 2, .85) + tube(`M${f1(px - 50)} ${f1(py + 30)}h${f1(100)}l26 22l-26 22h-100Z`, c.a, 2, .8);
  s += tube(`M0 ${f1(gy)}H${W}`, c.a, 1.8, .55);
  for (let k = 0; k < 8; k++) s += thin(`M${f1(k * W / 8 + 20)} ${f1(gy + (H - gy) * .5)}h${f1(W / 16)}`, c.w, 2, .3);
  return s;
};
// 桟橋: a pier on its posts running out into the sea, lamps along it, the moon's path on the water
PL.pier = Z => {
  const { W, H, L, c } = Z, M = M3(Z), hy = H * (L ? .7 : .74), mx = W * (L ? .7 : .62);
  let s = stars(Z, 50, .6) + moon(Z, mx, H * (L ? .22 : .16), L ? 44 : 38);
  s += tube(`M0 ${f1(hy)}H${W}`, c.a, 2, .7) + pathOn(Z, mx, hy, H * .98, L ? 240 : 200, 8, c.w);
  const x0 = -10, y0 = H * (L ? .86 : .88), x1 = W * (L ? .5 : .5), y1 = hy + 14;
  s += tube(`M${x0} ${f1(y0)}L${f1(x1)} ${f1(y1)}`, c.b, 2.2, .85) + thin(`M${x0} ${f1(y0 + 14)}L${f1(x1)} ${f1(y1 + 5)}`, c.f, 1.4, .6);
  for (let k = 0; k <= 10; k++) { const u = k / 10, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; s += thin(`M${f1(x)} ${f1(y)}v${f1(40 * (1 - u * .7))}`, c.f, 1.6, .6); if (k % 3 === 1) s += lamp(Z, x, y, M * .14 * (1 - u * .6), 1, 1 - u * .5); }
  return s;
};
// ゲームセンター: an arcade's front with its arched sign of bulbs, a cabinet's outline in the door, blocks beside it
PL.arcade = Z => {
  const { W, H, L, c } = Z, M = M3(Z), gy = H * (L ? .92 : .9), ax = W * (L ? .76 : .62), aw = M * (L ? .52 : .6), ah = M * .5;
  let s = stars(Z, 30, .45);
  s += tube(`M${f1(ax - aw / 2)} ${f1(gy)}V${f1(gy - ah)}H${f1(ax + aw / 2)}V${f1(gy)}`, c.a, 2.2, .8);
  const r0 = aw * .36, cy = gy - ah * .5; s += tube(`M${f1(ax - r0)} ${f1(gy)}V${f1(cy)}A${f1(r0)} ${f1(r0)} 0 0 1 ${f1(ax + r0)} ${f1(cy)}V${f1(gy)}`, c.b, 2, .8);
  for (let k = 0; k <= 12; k++) { const a = Math.PI + k * Math.PI / 12; s += dot(ax + Math.cos(a) * (r0 + 16), cy + Math.sin(a) * (r0 + 16), 2.4, k % 2 ? c.w : c.a, .8); }
  // a cabinet in the doorway: its screen and its joystick
  const cw = aw * .2, ch = ah * .5; s += tube(`M${f1(ax - cw / 2)} ${f1(gy)}V${f1(gy - ch)}L${f1(ax - cw / 2 + 10)} ${f1(gy - ch - 20)}H${f1(ax + cw / 2 - 10)}L${f1(ax + cw / 2)} ${f1(gy - ch)}V${f1(gy)}`, c.w, 1.6, .55);
  s += `<rect x="${f1(ax - cw * .32)}" y="${f1(gy - ch + 6)}" width="${f1(cw * .64)}" height="${f1(ch * .36)}" rx="4" fill="${c.a}" opacity=".12" stroke="${c.a}" stroke-width="1.4" stroke-opacity=".6"/>`;
  s += thin(`M${f1(ax - cw * .2)} ${f1(gy - ch * .4)}v-10`, c.w, 1.6, .6) + dot(ax - cw * .2, gy - ch * .4 - 12, 2.6, c.laser, .8) + dot(ax + cw * .1, gy - ch * .4 - 4, 2, c.b, .7) + dot(ax + cw * .22, gy - ch * .4 - 4, 2, c.a, .7);
  s += skyline(Z, -10, ax - aw / 2 - 20, gy, M * .06, M * .3, .45, .05) + skyline(Z, ax + aw / 2 + 20, W + 10, gy, M * .06, M * .24, .45, .05) + tube(`M0 ${f1(gy)}H${W}`, c.a, 1.8, .5);
  return s;
};
// 光のトンネル: frames of light sinking to a far point, the strips along the walls; a laser runs in along the floor and turns up
PL.tunnel = Z => {
  const { W, H, c } = Z, A = anchors('tunnel', Z.o), [cx, cy] = A.c;
  let s = '';
  for (let k = 0; k < 7; k++) { const u = Math.pow(.7, k), w = A.w * u * .5, h = A.h * u * .5, rr = Math.min(w, h) * .25; s += tube(`M${f1(cx - w + rr)} ${f1(cy - h)}H${f1(cx + w - rr)}Q${f1(cx + w)} ${f1(cy - h)} ${f1(cx + w)} ${f1(cy - h + rr)}V${f1(cy + h - rr)}Q${f1(cx + w)} ${f1(cy + h)} ${f1(cx + w - rr)} ${f1(cy + h)}H${f1(cx - w + rr)}Q${f1(cx - w)} ${f1(cy + h)} ${f1(cx - w)} ${f1(cy + h - rr)}V${f1(cy - h + rr)}Q${f1(cx - w)} ${f1(cy - h)} ${f1(cx - w + rr)} ${f1(cy - h)}Z`, k % 2 ? c.b : c.a, 2.2 - k * .15, .8 - k * .09); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { s += thin(`M${f1(cx + dx * A.w * .5)} ${f1(cy + dy * A.h * .5)}L${f1(cx + dx * A.w * .5 * Math.pow(.7, 6))} ${f1(cy + dy * A.h * .5 * Math.pow(.7, 6))}`, c.f, 1.2, .5); });
  return s;
};

// where the moving layer (skins.js) puts things, in the picture's units
function anchors(p, o) {
  const [W, H] = DIM[o], l = o === 'l', M = Math.min(W, H);
  if (p === 'highway') { const y0 = H * (l ? .9 : .86), y1 = H * (l ? .7 : .7);
    // the road's curve (the same Bézier as the picture), with dy the distance below its top edge
    return { y0, y1, road: dy => [[-50, y0 + dy], [W * .35, y0 - H * .02 + dy], [W * .65, y1 + H * .02 + dy * .7], [W + 50, y1 + dy * .7]] }; }
  if (p === 'wheel') return { wheel: [W * (l ? .8 : .7), H * (l ? .56 : .66), M * (l ? .3 : .3)] };
  if (p === 'station') return { y: H * (l ? .8 : .8) };
  if (p === 'grid') return { hy: H * (l ? .66 : .64) };
  if (p === 'tunnel') return { c: [W / 2, H * (l ? .47 : .44)], w: W * (l ? 1.25 : 1.6), h: H * (l ? 1.2 : .95) };
  return {};
}
function svg(spec, o, q) {
  const [W, H] = DIM[o], Z = { W, H, o, L: o === 'l', r: rng(spec.id + o), c: cols(spec) }, B = bg(spec), g = (q || 'v') + 'bg';
  SW = q === 't' ? 2.4 : 1;
  const body = (PL[spec.p] || PL.skyline)(Z);
  SW = 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.top}"/><stop offset="1" stop-color="${B.bot}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${g})"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
}
window.NMArt = { svg, anchors, DIM, places: Object.keys(PL), O, bg };
})();
