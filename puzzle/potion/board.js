/* まぜまぜポーション — the board: an alchemist's shelf. Glass bottles stand on wooden planks against a plastered wall; inside, layers of
   coloured potion. Tap a bottle (it lifts), tap another: the bottle tips over it and the top layer pours across. Dragging a bottle onto
   another does the same. A bottle that holds every layer of one colour gets its cork and a paper label.
   Two canvases: the wall and the planks (painted when the size or the scene changes) and the bottles over them (drawn only while
   something moves).
   window.PotionBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, PALETTES, palOfStage, palOfDaily, stops, journey, COLORS } */
(function () {
'use strict';
const PE = window.PotionEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

/* the potions: fourteen colours far apart */
const COLORS = ['#e0483e', '#f08c27', '#f3cb37', '#8cc63f', '#2f9e5c', '#22b3ab', '#4aa6ea', '#3b5bd3', '#8b4fd2', '#ec6bb4', '#9a6236', '#ece6d8', '#6f7787', '#c21f6a'].map(hex);
/* the scenes: the shelf's mood, changing every ten stages. wall / wall2: the plaster; wood / wood2: the planks; glass: the bottles'
   highlight; bg: the page round the board; dark: a dark wall */
const SCENES = {
  oak:    { bg: '#f2e8d8', wall: '#dccbaa', wall2: '#bba486', wood: '#8f5d36', wood2: '#57351b', glass: '#f6fbff', ink: '#8a6a3c', deco: 'candle', name: 'oak' },
  moss:   { bg: '#e8efdd', wall: '#cdd8ba', wall2: '#a7b98f', wood: '#86643c', wood2: '#553f22', glass: '#f4fff6', ink: '#6c7f4a', deco: 'herb', name: 'moss' },
  dusk:   { bg: '#ebe4f3', wall: '#d2c5e4', wall2: '#ad9acb', wood: '#7c5a48', wood2: '#4f3426', glass: '#fbf8ff', ink: '#7d63a8', deco: 'star', name: 'dusk' },
  night:  { bg: '#e2e6f0', wall: '#2e3756', wall2: '#1d2339', wood: '#7a5638', wood2: '#46301c', glass: '#e8f0ff', ink: '#a9c2ff', deco: 'moon', dark: 1, name: 'night' },
  copper: { bg: '#f5e5d8', wall: '#e1b898', wall2: '#bf8761', wood: '#8a4d2b', wood2: '#58301a', glass: '#fff9f4', ink: '#a65a2a', deco: 'flame', brick: 1, name: 'copper' },
  sea:    { bg: '#e1efed', wall: '#c2ddd9', wall2: '#90bdb6', wood: '#7b6347', wood2: '#4e3c29', glass: '#f2fffd', ink: '#3f8f88', deco: 'crystal', name: 'sea' },
};
const SC_ORDER = ['oak', 'moss', 'dusk', 'night', 'copper', 'sea'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } }

// ------------------------------------------------------------------ the wall: hand-laid stone blocks (bricks at the furnace), one tile per scene
// (2026-12-20 user: a more magical theme — a wizard's potion study: stone walls, candles, a faint magic circle, sparkling potions)
const _tile = {};
function plasterTile(T) {
  if (_tile[T.name]) return _tile[T.name];
  if (typeof document === 'undefined') return null;
  const TW = 320, TH = 240, c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d'), R = prng(91 + T.name.length * 7);
  const a = hex(T.wall), b = hex(T.wall2), mort = T.dark ? [20, 25, 42] : mix(b, [80, 58, 36], .22);
  g.fillStyle = rgb(mort, 1); g.fillRect(0, 0, TW, TH);
  const RH = T.brick ? [24, 24, 24, 24, 24, 24, 24, 24, 24, 24] : [52, 44, 58, 40, 46];   // (rows add up to TH: the tile repeats down too)
  let y = 0;
  RH.forEach((rowH, r) => {
    let x = -(T.brick ? (r % 2) * 26 : R() * 50);
    while (x < TW) { const w = T.brick ? 52 : 46 + R() * 64, col = mix(a, b, .1 + R() * .45), gap = T.brick ? 2 : 2.6, jy = T.brick ? 0 : (R() - .5) * 3;
      for (const dx of [0, -TW, TW]) { const gr = g.createLinearGradient(0, y, 0, y + rowH); gr.addColorStop(0, rgb(mix(col, [255, 255, 255], T.dark ? .04 : .1))); gr.addColorStop(1, rgb(mix(col, [0, 0, 0], .06)));
        g.fillStyle = gr; rr(g, x + dx + gap, y + gap + jy, w - gap * 2, rowH - gap * 2, T.brick ? 3 : 7 + R() * 6); g.fill(); }
      x += w; }
    y += rowH;
  });
  for (let i = 0; i < 1400; i++) { const v = R(); g.fillStyle = v < .5 ? `rgba(255,255,255,${.04 + R() * .07})` : `rgba(60,40,20,${.03 + R() * .06})`; g.fillRect(R() * TW, R() * TH, 1 + (R() < .1), 1); }
  if (T.deco === 'herb') for (let i = 0; i < 26; i++) { const x = R() * TW, y = R() * TH, r = 3 + R() * 7; g.fillStyle = `rgba(92,130,60,${.14 + R() * .16})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  return (_tile[T.name] = c);
}
// the faint magic circle drawn on the wall behind the bottles: two rings, an eight-pointed star, ticks and little made-up sigils
function magicCircle(g, T, cx, cy, R0, seed) {
  const R = prng(seed), ink = hex(T.ink);
  g.save(); g.translate(cx, cy); g.lineCap = 'round';
  if (T.dark) { const gl = g.createRadialGradient(0, 0, 0, 0, 0, R0 * 1.1); gl.addColorStop(0, 'rgba(150,180,255,.10)'); gl.addColorStop(1, 'rgba(150,180,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R0 * 1.1, 0, 7); g.fill(); }
  g.strokeStyle = rgb(ink, T.dark ? .34 : .2); g.lineWidth = Math.max(1, R0 * .012);
  g.beginPath(); g.arc(0, 0, R0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, R0 * .86, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, R0 * .5, 0, 7); g.stroke();
  for (let i = 0; i < 72; i++) { const t = i / 72 * Math.PI * 2, l = i % 6 ? .9 : .87; g.beginPath(); g.moveTo(Math.cos(t) * R0 * .86, Math.sin(t) * R0 * .86); g.lineTo(Math.cos(t) * R0 * l * 1.05, Math.sin(t) * R0 * l * 1.05); g.stroke(); }
  for (const off of [0, Math.PI / 4]) { g.beginPath(); for (let k = 0; k < 4; k++) { const t = off + k * Math.PI / 2; const x = Math.cos(t) * R0 * .84, y = Math.sin(t) * R0 * .84; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); }
  // sigils between the rings: tiny strokes of circles, crosses and arcs (no real alphabet)
  for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * Math.PI * 2, x = Math.cos(t) * R0 * .93, y = Math.sin(t) * R0 * .93, s = R0 * .035;
    g.save(); g.translate(x, y); g.rotate(t + Math.PI / 2); g.beginPath(); const k = R() * 4 | 0;
    if (k === 0) { g.arc(0, 0, s * .6, 0, 7); g.moveTo(0, -s); g.lineTo(0, s); }
    else if (k === 1) { g.moveTo(-s, s * .6); g.lineTo(0, -s); g.lineTo(s, s * .6); g.moveTo(-s * .5, 0); g.lineTo(s * .5, 0); }
    else if (k === 2) { g.arc(0, s * .3, s * .7, Math.PI, 0); g.moveTo(0, s * .3); g.lineTo(0, s); }
    else { g.moveTo(-s, -s * .5); g.lineTo(s, s * .5); g.moveTo(-s, s * .5); g.lineTo(s, -s * .5); }
    g.stroke(); g.restore(); }
  g.fillStyle = rgb(ink, T.dark ? .45 : .3); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + Math.PI / 8; g.beginPath(); g.arc(Math.cos(t) * R0 * .5, Math.sin(t) * R0 * .5, R0 * .018, 0, 7); g.fill(); }
  g.restore();
}
// a beeswax candle in an iron sconce on the wall: wax with drips, the wick, a flame and its warm light
function candle(g, T, x, y, u) {
  const w = u * .34, h = u * 1.05, glow = g.createRadialGradient(x, y - h - u * .2, 0, x, y - h - u * .2, u * 2.4);
  glow.addColorStop(0, T.dark ? 'rgba(255,200,110,.42)' : 'rgba(255,214,140,.38)'); glow.addColorStop(1, 'rgba(255,200,110,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = glow; g.fillRect(x - u * 2.5, y - h - u * 2.6, u * 5, u * 5); g.restore();
  g.strokeStyle = T.dark ? '#141a28' : '#3d2c1e'; g.lineWidth = Math.max(1.4, u * .07); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - w * .9, y); g.lineTo(x + w * .9, y); g.moveTo(x, y); g.quadraticCurveTo(x, y + u * .5, x - u * .35, y + u * .55); g.stroke();
  const wg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); wg.addColorStop(0, '#fff3d2'); wg.addColorStop(.6, '#f3dfae'); wg.addColorStop(1, '#cfb07a');
  g.fillStyle = wg; rr(g, x - w / 2, y - h, w, h, w * .18); g.fill();
  g.fillStyle = '#fff7e0'; g.beginPath(); g.ellipse(x - w * .2, y - h + u * .12, w * .12, u * .14, 0, 0, 7); g.fill();
  g.strokeStyle = '#3a2a1a'; g.lineWidth = Math.max(1, u * .03); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y - h - u * .1); g.stroke();
  const fy = y - h - u * .1, fl = g.createRadialGradient(x, fy - u * .12, 0, x, fy - u * .12, u * .26); fl.addColorStop(0, '#fffbe8'); fl.addColorStop(.45, '#ffd36a'); fl.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = fl; g.beginPath(); g.moveTo(x, fy - u * .42); g.quadraticCurveTo(x + u * .14, fy - u * .1, x, fy + u * .02); g.quadraticCurveTo(x - u * .14, fy - u * .1, x, fy - u * .42); g.fill();
}
function twinkle(g, x, y, s, a) { g.save(); g.globalAlpha = a; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); g.restore(); }
// the scene's own props, round the edges of the wall (where no bottle stands)
function decorate(g, T, W, H, L, seed) {
  const R = prng(seed), u = L.u, top = L.planks.length ? L.planks[0].y - L.G.H - u * .4 : H * .2;
  if (T.deco === 'herb') {   // bundles of dried herbs hanging from the top edge
    for (const fx of [.24, .41, .59, .76]) { const x = W * fx, l = u * (.5 + R() * .5); g.strokeStyle = 'rgba(90,70,40,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, l); g.stroke();
      for (let k = 0; k < 7; k++) { const t = -1.1 + k * .37; g.fillStyle = `rgba(${90 + R() * 40 | 0},${125 + R() * 30 | 0},${60 + R() * 20 | 0},.75)`; g.save(); g.translate(x, l); g.rotate(t * .5); g.beginPath(); g.ellipse(0, u * .32, u * .07, u * .26, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = '#b48a4a'; g.fillRect(x - u * .08, l - u * .04, u * .16, u * .08); }
  }
  if (T.deco === 'star' || T.deco === 'moon') { g.fillStyle = T.dark ? 'rgba(230,236,255,.9)' : 'rgba(255,255,255,.85)';
    for (let i = 0; i < 18; i++) { const x = R() * W, y = R() * Math.max(u, top * .9); twinkle(g, x, y, u * (.05 + R() * .08), .4 + R() * .5); } }
  if (T.deco === 'moon' && top > u * 1.1) {   // an arched window with a crescent moon, and an owl on the sill
    const ww = u * 1.3, wh = Math.min(top - u * .2, u * 1.7), wx = W - ww - u * .5, wy = u * .25;
    g.fillStyle = '#121833'; rr(g, wx, wy + ww / 2, ww, wh - ww / 2, 2); g.fill(); g.beginPath(); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.fill();
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(wx + ww * .62, wy + ww * .55, ww * .22, 0, 7); g.fill(); g.fillStyle = '#121833'; g.beginPath(); g.arc(wx + ww * .72, wy + ww * .48, ww * .2, 0, 7); g.fill();
    g.strokeStyle = '#5a4430'; g.lineWidth = Math.max(2, u * .08); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * .55); g.lineTo(wx + ww, wy + wh * .55); g.stroke();
    g.beginPath(); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.closePath(); g.stroke();
    g.fillStyle = '#6b4a2c'; g.fillRect(wx - u * .12, wy + wh, ww + u * .24, u * .1);
    const ox = wx + ww * .25, oy = wy + wh, os = u * .3; g.fillStyle = '#8a6a48'; g.beginPath(); g.ellipse(ox, oy - os, os * .7, os, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(ox - os * .6, oy - os * 1.6); g.lineTo(ox - os * .35, oy - os * 2.05); g.lineTo(ox - os * .1, oy - os * 1.7); g.moveTo(ox + os * .6, oy - os * 1.6); g.lineTo(ox + os * .35, oy - os * 2.05); g.lineTo(ox + os * .1, oy - os * 1.7); g.fill();
    g.fillStyle = '#d9c7a5'; g.beginPath(); g.ellipse(ox, oy - os * .7, os * .42, os * .6, 0, 0, 7); g.fill();
    for (const ex of [-.27, .27]) { g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(ox + ex * os, oy - os * 1.45, os * .22, 0, 7); g.fill(); g.fillStyle = '#2a1d10'; g.beginPath(); g.arc(ox + ex * os, oy - os * 1.45, os * .1, 0, 7); g.fill(); }
    g.fillStyle = '#e0a43a'; g.beginPath(); g.moveTo(ox - os * .08, oy - os * 1.25); g.lineTo(ox + os * .08, oy - os * 1.25); g.lineTo(ox, oy - os * 1.08); g.fill();
  }
  if (T.deco === 'flame') {   // the furnace's warm glow rising from the bottom
    const fg = g.createLinearGradient(0, H, 0, H * .55); fg.addColorStop(0, 'rgba(255,140,50,.28)'); fg.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = fg; g.fillRect(0, H * .55, W, H * .45);
    g.fillStyle = 'rgba(255,190,90,.8)'; for (let i = 0; i < 14; i++) twinkle(g, R() * W, H * (.6 + R() * .38), u * (.03 + R() * .04), .3 + R() * .5);
  }
  if (T.deco === 'crystal') for (const side of [0, 1]) {   // crystal clusters in the bottom corners
    const bx = side ? W - u * .6 : u * .6, by = H - u * .1;
    for (let k = 0; k < 4; k++) { const h = u * (.5 + R() * .7), w = u * (.16 + R() * .1), t = (k - 1.5) * .28 + (side ? -.1 : .1);
      g.save(); g.translate(bx + (k - 1.5) * u * .22, by); g.rotate(t); const cg = g.createLinearGradient(-w, 0, w, 0); cg.addColorStop(0, 'rgba(210,250,245,.9)'); cg.addColorStop(1, 'rgba(90,170,165,.85)');
      g.fillStyle = cg; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h * .75); g.lineTo(0, -h); g.lineTo(w, -h * .75); g.lineTo(w, 0); g.closePath(); g.fill(); g.restore(); } }
  if (T.deco === 'candle' && top > u * 1.2) {   // a parchment note pinned at the top right (the scene's chip sits at the left), with a star sigil
    const pw = u * 1.25, ph = u * .9, px = W - pw - u * .5, py = u * .3; g.save(); g.translate(px + pw / 2, py + ph / 2); g.rotate(-.06);
    const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2); pg.addColorStop(0, '#f6e7c4'); pg.addColorStop(1, '#e2cb98'); g.fillStyle = pg; rr(g, -pw / 2, -ph / 2, pw, ph, u * .06); g.fill();
    g.strokeStyle = 'rgba(110,80,40,.55)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-pw * .38, -ph * .2 + k * ph * .18); g.lineTo(pw * (.1 + R() * .25), -ph * .2 + k * ph * .18); g.stroke(); }
    g.fillStyle = '#a0452f'; g.beginPath(); g.arc(0, -ph * .42, u * .06, 0, 7); g.fill(); g.fillStyle = 'rgba(120,70,140,.7)'; twinkle(g, pw * .3, ph * .18, u * .14, 1); g.restore();
  }
}
// a plank: grain lines, a lighter top edge, a shadow under it on the wall
function plank(g, T, x, y, w, h, seed) {
  const R = prng(seed), w1 = hex(T.wood), w2 = hex(T.wood2);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, rgb(mix(w1, [255, 240, 210], .25))); gr.addColorStop(.18, rgb(w1)); gr.addColorStop(1, rgb(mix(w1, w2, .55)));
  g.fillStyle = T.dark ? 'rgba(0,0,0,.3)' : 'rgba(40,25,10,.16)'; rr(g, x + 3, y + h * .6, w - 6, h * .9, h * .3); g.fill();
  g.fillStyle = gr; rr(g, x, y, w, h, Math.min(6, h * .25)); g.fill();
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 9; i++) { const yy = y + h * (.2 + R() * .75), a = .08 + R() * .12; g.strokeStyle = rgb(w2, a); g.lineWidth = .6 + R() * 1.1; g.beginPath(); g.moveTo(x, yy);
    for (let xx = 0; xx <= w; xx += 18) g.lineTo(x + xx, yy + Math.sin(xx * .021 + i * 2.1) * h * .05 + (R() - .5) * .8); g.stroke(); }
  for (let i = 0; i < Math.max(1, w / 260 | 0); i++) { const kx = x + w * (.15 + R() * .7), ky = y + h * (.45 + R() * .3); g.fillStyle = rgb(w2, .35); g.beginPath(); g.ellipse(kx, ky, h * .16, h * .08, 0, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = 'rgba(255,240,215,.35)'; g.fillRect(x + 4, y + 1, w - 8, 1.2);
  // two hand-forged iron brackets under the plank
  const bk = h * 1.25; g.strokeStyle = T.dark ? '#141a28' : '#3d2c1e'; g.lineWidth = Math.max(1.5, h * .16); g.lineCap = 'round';
  for (const bx of [x + w * .12, x + w * .88]) { g.beginPath(); g.moveTo(bx, y + h); g.lineTo(bx, y + h + bk); g.moveTo(bx, y + h + bk * .15); g.quadraticCurveTo(bx + (bx < x + w / 2 ? -1 : 1) * bk * .05, y + h + bk * .75, bx + (bx < x + w / 2 ? -1 : 1) * bk * .7, y + h + bk * .1); g.stroke();
    g.fillStyle = T.dark ? '#2a3142' : '#5b4430'; g.beginPath(); g.arc(bx, y + h + bk * .35, g.lineWidth * .35, 0, 7); g.fill(); }
}

// ------------------------------------------------------------------ a bottle
/* geometry of a bottle of `cap` layers at width u: a layer lh = .62u, the body's bottom rounded, a short neck and a lip.
   The bottle's own frame: the origin at the bottom centre, up is negative y. */
function geo(u, cap) {
  const lh = u * .62, bw = u, body = lh * cap + u * .3, nw = u * .5, nh = u * .3, lip = u * .1;
  return { u, lh, bw, body, nw, nh, lip, H: body + nh + lip, r: u * .3 };
}
function bodyPath(g, G) {
  const { bw, body, nw, nh, lip, r } = G, x0 = -bw / 2, x1 = bw / 2, yt = -body;
  g.beginPath();
  g.moveTo(-nw / 2 - lip * .35, yt - nh - lip); g.lineTo(nw / 2 + lip * .35, yt - nh - lip);
  g.lineTo(nw / 2 + lip * .35, yt - nh); g.lineTo(nw / 2, yt - nh);
  g.lineTo(nw / 2, yt - nh * .35); g.quadraticCurveTo(nw / 2, yt, x1, yt + bw * .14);
  g.lineTo(x1, -r); g.quadraticCurveTo(x1, 0, x1 - r, 0); g.lineTo(x0 + r, 0); g.quadraticCurveTo(x0, 0, x0, -r);
  g.lineTo(x0, yt + bw * .14); g.quadraticCurveTo(-nw / 2, yt, -nw / 2, yt - nh * .35); g.lineTo(-nw / 2, yt - nh);
  g.lineTo(-nw / 2 - lip * .35, yt - nh); g.closePath();
}
function innerClip(g, G) { const p = G.u * .07, { bw, body, r } = G, x0 = -bw / 2 + p, x1 = bw / 2 - p; g.beginPath(); g.moveTo(x0, -body + bw * .2); g.lineTo(x1, -body + bw * .2); g.lineTo(x1, -r); g.quadraticCurveTo(x1, -p, x1 - r + p, -p); g.lineTo(x0 + r - p, -p); g.quadraticCurveTo(x0, -p, x0, -r); g.closePath(); }
/* draw a bottle at (x, y = the plank's top) holding `a` (colour numbers, bottom first); o.extra: { v, f } a layer coming in (f layers);
   o.take: f layers going out from the top. o: { lift, tilt, full (0..1: the cork going on), glow, sel, shake, hint, mini, seed } */
function drawBottle(g, T, x, y, G, a, o) {
  o = o || {};
  g.save(); g.translate(x + (o.shake || 0), y - (o.lift || 0));
  if (o.tilt) g.rotate(o.tilt);
  if (!o.tilt) { const k = clamp(1 - (o.lift || 0) / (G.u * 1.5), .3, 1); g.save(); g.translate(0, o.lift || 0); g.fillStyle = `rgba(30,18,8,${(T.dark ? .35 : .22) * k})`; g.beginPath(); g.ellipse(0, 0, G.bw * .56 * k, G.u * .09, 0, 0, 7); g.fill(); g.restore(); }
  const glass = hex(T.glass);
  if (o.sel || o.hint) { g.save(); g.shadowColor = o.hint ? 'rgba(255,200,70,.95)' : (T.dark ? 'rgba(255,240,200,.9)' : 'rgba(255,255,255,.95)'); g.shadowBlur = G.u * .5; bodyPath(g, G); g.fillStyle = 'rgba(255,255,255,.02)'; g.fill(); g.restore(); }
  bodyPath(g, G); g.fillStyle = T.dark ? 'rgba(220,235,255,.10)' : 'rgba(255,255,255,.34)'; g.fill();
  // the potion
  g.save(); innerClip(g, G); g.clip();
  const lh = G.lh, take = o.take || 0, levels = Math.max(0, a.length - take);
  const layer = (v, y0, h, topOne) => {
    const c = COLORS[(v - 1) % COLORS.length], gr = g.createLinearGradient(-G.bw / 2, 0, G.bw / 2, 0);
    gr.addColorStop(0, rgb(mix(c, [255, 255, 255], .2))); gr.addColorStop(.45, rgb(c)); gr.addColorStop(1, rgb(mix(c, [0, 0, 0], .3)));
    g.fillStyle = gr; g.fillRect(-G.bw / 2, y0 - h - .6, G.bw, h + 1.2);
    if (topOne) { g.fillStyle = rgb(mix(c, [255, 255, 255], .42), .9); g.beginPath(); g.ellipse(0, y0 - h, G.bw * .42, Math.max(1, G.u * .07), 0, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-G.bw / 2, y0 - h - .4, G.bw, Math.max(1, G.u * .025)); }
  };
  const base = -G.u * .07, nFull = Math.floor(levels + 1e-6), frac = levels - nFull, ext = o.extra ? o.extra.f : 0;
  for (let i = 0; i < nFull; i++) layer(a[i], base - i * lh, lh, i === nFull - 1 && frac < .01 && !ext);
  if (frac > .01) layer(a[nFull], base - nFull * lh, lh * frac, !ext);
  if (ext > .01) layer(o.extra.v, base - levels * lh, lh * ext, true);
  // a soft band of light down the liquid and a shade at its right edge (the glass is round)
  if (levels + ext > .01) { const top0 = base - (levels + ext) * lh, sh = g.createLinearGradient(-G.bw / 2, 0, G.bw / 2, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.22, 'rgba(255,255,255,.16)'); sh.addColorStop(.36, 'rgba(255,255,255,0)'); sh.addColorStop(.8, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(40,10,0,.22)');
    g.fillStyle = sh; g.fillRect(-G.bw / 2, top0, G.bw, base - top0 + 2); }
  if (levels > .01) { const R = prng(((o.seed || 0) * 977 + 13) | 0); g.fillStyle = 'rgba(255,255,255,.75)';   // the potion's sparkle
    for (let i = 0; i < Math.min(4, Math.ceil(levels)); i++) { const by = base - (.25 + R() * .6) * levels * lh, bx = (R() - .5) * G.bw * .55; twinkle(g, bx, by, G.u * (.05 + R() * .05), .45 + R() * .4); } }
  if (a.length && !o.mini) { const R = prng((a.length * 31 + a[0] * 7 + (o.seed || 0) * 131) | 0); g.fillStyle = 'rgba(255,255,255,.32)';
    for (let i = 0; i < Math.min(6, a.length * 1.5); i++) { const by = base - R() * levels * lh, bx = (R() - .5) * G.bw * .6; g.beginPath(); g.arc(bx, by, G.u * (.025 + R() * .03), 0, 7); g.fill(); } }
  g.restore();
  // the glass: a white rim and a darker line, a long highlight on the left, a small one on the right
  bodyPath(g, G); g.lineWidth = Math.max(1.2, G.u * .05); g.strokeStyle = T.dark ? 'rgba(225,238,255,.75)' : 'rgba(255,255,255,.95)'; g.stroke();
  g.lineWidth = Math.max(.9, G.u * .03); g.strokeStyle = T.dark ? 'rgba(10,16,30,.6)' : 'rgba(96,62,32,.55)'; g.stroke();
  g.save(); g.globalAlpha = .55; g.fillStyle = rgb(glass);
  rr(g, -G.bw * .36, -G.body + G.bw * .32, G.bw * .1, G.body - G.bw * .6, G.bw * .05); g.fill();
  g.globalAlpha = .35; g.beginPath(); g.ellipse(G.bw * .3, -G.body * .78, G.bw * .04, G.bw * .14, 0, 0, 7); g.fill(); g.restore();
  // a finished bottle: a cork pressed in, a paper label with a drop of its colour
  if (o.full) {
    const yt = -G.body - G.nh - G.lip, cw = G.nw * .92, ch = G.u * .34, drop = (1 - Math.min(1, o.full)) * G.u * .6;
    const cg = g.createLinearGradient(-cw / 2, 0, cw / 2, 0); cg.addColorStop(0, '#dcaa6e'); cg.addColorStop(.5, '#c68b4c'); cg.addColorStop(1, '#93602f');
    g.save(); g.globalAlpha = Math.min(1, o.full * 1.5); g.fillStyle = cg; rr(g, -cw / 2, yt - ch + G.lip * .7 - drop, cw, ch, G.u * .06); g.fill();
    g.fillStyle = 'rgba(80,45,15,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-cw * .3 + i * cw * .15, yt - ch * .5 + G.lip * .7 - drop + (i % 2) * ch * .2, G.u * .018, 0, 7); g.fill(); }
    { const sy = yt - ch + G.lip * .7 - drop; g.fillStyle = '#9c2b35'; g.beginPath(); g.ellipse(0, sy + ch * .12, cw * .58, ch * .26, 0, 0, 7); g.fill();   // the wax seal over the cork, a drip down the neck
      g.beginPath(); g.ellipse(cw * .32, sy + ch * .5, cw * .1, ch * .34, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,190,190,.4)'; g.beginPath(); g.ellipse(-cw * .18, sy + ch * .04, cw * .16, ch * .08, 0, 0, 7); g.fill(); }
    if (a.length) { const c = COLORS[(a[0] - 1) % COLORS.length], ly = -G.body * .42, lw = G.bw * .62, lhh = G.u * .34;
      g.rotate(-.04); g.fillStyle = '#f7efdc'; g.strokeStyle = 'rgba(120,90,50,.55)'; g.lineWidth = 1;
      rr(g, -lw / 2, ly - lhh / 2, lw, lhh, G.u * .05); g.fill(); g.stroke();
      g.fillStyle = rgb(c); twinkle(g, 0, ly, lhh * .36, 1); g.fillStyle = 'rgba(110,80,40,.5)'; g.fillRect(-lw * .38, ly + lhh * .26, lw * .76, 1); }
    g.restore();
  }
  if (o.glow) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(0, -G.body * .5, 0, 0, -G.body * .5, G.body * .8); gr.addColorStop(0, `rgba(255,236,180,${.4 * o.glow})`); gr.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = gr; g.fillRect(-G.body, -G.body * 1.4, G.body * 2, G.body * 1.6); g.restore(); }
  g.restore();
}
function stream(g, x0, y0, x1, y1, v, w, a) {
  const c = COLORS[(v - 1) % COLORS.length];
  g.save(); g.globalAlpha = a == null ? 1 : clamp(a, 0, 1); g.strokeStyle = rgb(c); g.lineCap = 'round'; g.lineWidth = w;
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (x1 - x0) * .15, y0 + (y1 - y0) * .05, x1, y1); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = w * .3; g.stroke(); g.restore();
}

// ------------------------------------------------------------------ the layout: bottles in rows on planks
function layoutOf(P, W, H, top, pad, cap, hd) {
  // hd: the room over each row for a lifted / pouring bottle, in cells (1.05; the rules course's small boards .62, their first row's room
  // reaching up into the top gap — the label there sits at the left, over no bottle's neck — 2026-12-20 user: the course board stays large on a phone)
  hd = hd || 1.05; const top0 = top; if (hd < 1) top = top * .4;
  const n = P.n, mc = Math.max(...P.cap);
  let best = null;
  for (let rows = 1; rows <= 3; rows++) {
    const per = Math.ceil(n / rows); if (rows > 1 && per < 3) break;
    const G1 = geo(1, mc), rowH = G1.H + hd + .32;
    const ft = hd < 1 ? .45 : 0;   /* (the small boards: room under the last plank for its brackets) */
    const u = Math.min((W - pad * 2) / (per * 1.6), (H - top - pad * 2) / (rows * rowH + ft), hd < 1 ? (H - top0 - pad * 1.5) / (rows * rowH - hd + ft) : 1e9, cap || 1e9);
    if (!best || u > best.u * 1.04) best = { rows, per, u };
  }
  const { rows, per, u } = best;
  const G = geo(u, mc), rowH = G.H + u * hd + u * .32, totH = rows * rowH + (hd < 1 ? u * .45 : 0), y0 = Math.max(top0 - u * hd + pad * .5, top + Math.max(pad, (H - top - totH) / 2));
  const pos = [], planks = [];
  for (let r = 0; r < rows; r++) {
    const a = r * per, b = Math.min(n, a + per), m = b - a, slot = Math.min(u * 1.9, (W - pad * 2) / Math.max(1, m)), rowW = m * slot, x0 = (W - rowW) / 2;
    const py = y0 + (r + 1) * rowH - u * .32;
    planks.push({ x: Math.max(pad * .5, x0 - u * .2), y: py, w: Math.min(W - pad, rowW + u * .4), h: u * .3 });
    for (let i = a; i < b; i++) pos.push({ x: x0 + (i - a + .5) * slot, y: py, G: geo(u, P.cap[i]) });
  }
  return { u, rows, per, pos, planks, G };
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const wg = wcv.getContext('2d');
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.oak, P = null, st = null, L = null;
  let W = 0, H = 0, dpr = 1, raf = 0, sel = -1, pen = null, cleared = false, hintFx = null, anim = null, queue = [], fullAt = {}, shakeAt = {}, clearT = 0, liftA = {};
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  let fixCap = 0;
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    const top = opts.topGap ? Math.max(0, +opts.topGap() || 0) : 0, pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : clamp(Math.min(W, H) * .03, 6, 26);
    L = layoutOf(P, W, H, top, pad, opts.cellMax || fixCap || 1e9, opts.mini && opts.head); L.tg = top;
    paintWall(); draw();
  }
  function paintWall() {
    wg.setTransform(dpr, 0, 0, dpr, 0, 0); wg.clearRect(0, 0, W, H);
    const tl = plasterTile(T); wg.fillStyle = tl ? wg.createPattern(tl, 'repeat') : T.wall;
    rr(wg, 0, 0, W, H, opts.mini ? 10 : 16); wg.fill();
    const lg = wg.createRadialGradient(W / 2, -H * .2, 0, W / 2, -H * .2, Math.max(W, H) * 1.1); lg.addColorStop(0, T.dark ? 'rgba(255,220,150,.16)' : 'rgba(255,250,235,.45)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    wg.fillStyle = lg; wg.fillRect(0, 0, W, H);
    const vg = wg.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .35, W / 2, H * .45, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.dark ? 'rgba(0,0,0,.35)' : 'rgba(90,60,30,.16)');
    wg.fillStyle = vg; wg.fillRect(0, 0, W, H);
    if (L && !opts.plain) { const top = L.planks[0].y - L.G.H, bot = L.planks[L.planks.length - 1].y; magicCircle(wg, T, W / 2, (top + bot) / 2, Math.min(W * .48, (bot - top) * .62 + L.u), 7); decorate(wg, T, W, H, L, 31); }
    if (L) L.planks.forEach((k, i) => plank(wg, T, k.x, k.y, k.w, k.h, 77 + i * 13));
    if (L && !opts.plain) L.planks.forEach((k, i) => { const u = L.u;   // candles in iron sconces beside the planks, where there is room
      if (k.x > u * .9) candle(wg, T, k.x - u * .5, k.y - L.G.H * .35, u * .9);
      if (W - (k.x + k.w) > u * .9 && (i === L.planks.length - 1 || T.deco === 'candle')) candle(wg, T, k.x + k.w + u * .5, k.y - L.G.H * .35, u * .9); });
    if (L && !opts.plain && L.planks[0].x <= L.u * .9) { const u = L.u, room = L.planks[0].y - L.G.H - u * .3;   // no room beside the planks: two sconces high in the corners
      if (room > u * 2.25) { const cy = Math.min(room - u * .75, u * 1.6), cl = L.tg ? Math.max(cy, L.tg + u * 1.4) : cy;   // the left one stays below a tag over the board (the home's 「この先のステージ」)
        if (cl <= room - u * .35) candle(wg, T, u * .8, cl, u * .8); if (T.deco !== 'moon' && T.deco !== 'candle') candle(wg, T, W - u * .8, cy, u * .8); } }
  }
  const isFull = i => st && PE.fullOf(P, st.b[i]);
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!P || !L) { raf = 0; return; }
    const t = now(); let busy = false;
    const A = anim, ap = A ? clamp((t - A.t0) / A.dur, 0, 1) : 0, f = A ? clamp((ap - .32) / .44, 0, 1) : 0;
    for (let i = 0; i < P.n; i++) {
      const lt = liftA[i] || 0; if (i === sel && !A) liftA[i] = Math.min(1, lt + .2); else liftA[i] = Math.max(0, lt - .2); if (liftA[i] > 0 && liftA[i] < 1) busy = true;
      if (A && i === A.i) continue;
      if (pen && pen.drag && pen.i === i) continue;
      const p = L.pos[i]; let a = st.b[i], extra = null;
      if (A && i === A.j) { a = A.bj; if (f > 0) extra = { v: A.v, f: A.k * f }; }
      const lift = ease.out3(liftA[i]) * L.u * .55;
      const fa = fullAt[i] != null ? clamp((t - fullAt[i]) / 380, 0, 1) : (isFull(i) && !(A && i === A.j) ? 1 : 0); if (fullAt[i] != null && fa < 1) busy = true;
      const sh = shakeAt[i] != null ? (t - shakeAt[i]) / 360 : 1; let shake = 0; if (sh < 1) { shake = Math.sin(sh * Math.PI * 6) * (1 - sh) * L.u * .09; busy = true; }
      const hint = hintFx && hintFx.kind === 'pour' && (hintFx.i === i || hintFx.j === i);
      const cg = clearT ? clamp((t - clearT - i * 60) / 520, 0, 1) : 0; if (clearT && cg < 1) busy = true;
      drawBottle(g, T, p.x, p.y, p.G, a, { lift, extra, full: fa ? ease.back(fa) : 0, sel: i === sel, shake, hint, glow: clearT ? Math.sin(cg * Math.PI) : 0, mini: opts.mini, seed: i });
    }
    if (hintFx && hintFx.kind === 'pour' && !A) { busy = true; hintArrow(t); }
    if (A) {
      busy = true; const pi = L.pos[A.i], pj = L.pos[A.j], G = pi.G;
      const side = pj.x >= pi.x ? -1 : 1;
      const go = ease.inout(clamp(ap / .3, 0, 1)), back = ease.inout(clamp((ap - .78) / .22, 0, 1)), m = go * (1 - back);
      const tilt = -side * 1.2 * m;
      // the mouth of the tipped bottle sits just over the target's mouth
      const mx0 = pj.x + side * G.u * .1, my0 = pj.y - pj.G.H - G.u * .35;
      const hx = Math.sin(-tilt) * -G.H, hy = -Math.cos(tilt) * G.H;   // the mouth relative to the bottom, once tipped
      const bx = mx0 - hx, by = my0 - hy;
      const x = pi.x + (bx - pi.x) * m, y = pi.y - (pi.y - by) * m;
      if (f > 0 && f < 1) { const sx = x + Math.sin(-tilt) * -G.H, sy = y - Math.cos(tilt) * G.H, lvl = pj.y - pj.G.u * .07 - (A.bj.length + A.k * f) * pj.G.lh;
        stream(g, sx, sy, pj.x, Math.min(lvl, pj.y - G.u * .2), A.v, Math.max(2, G.u * .14), (1 - f) * 8); }
      drawBottle(g, T, x, y, G, A.bi, { tilt, take: A.k * f, mini: opts.mini, seed: A.i });
      if (ap >= 1) { anim = null; finishPour(A); if (queue.length) { const q = queue.shift(); if (PE.amount(P, st, q[0], q[1])) startPour(q); } }
    }
    if (pen && pen.drag) { const p = L.pos[pen.i]; drawBottle(g, T, pen.x, pen.y + p.G.body * .5, p.G, st.b[pen.i], { sel: true, mini: opts.mini, seed: pen.i }); }
    draw.ms = now() - t0;
    if (busy || anim) { raf = 0; kick(); } else raf = 0;
  }
  function hintArrow(t) {
    const pi = L.pos[hintFx.i], pj = L.pos[hintFx.j]; if (!pi || !pj) return;
    const x0 = pi.x, y0 = pi.y - pi.G.H - L.u * .25, x1 = pj.x, y1 = pj.y - pj.G.H - L.u * .25, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - L.u * (.7 + Math.min(1.2, Math.abs(x1 - x0) / L.u * .12));
    g.save(); g.lineWidth = Math.max(2.5, L.u * .1); g.strokeStyle = 'rgba(244,170,40,.95)'; g.setLineDash([L.u * .18, L.u * .14]); g.lineDashOffset = -(t / 40) % 100; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); g.setLineDash([]);
    const ang = Math.atan2(y1 - my, x1 - mx), s = L.u * .3; g.fillStyle = 'rgba(244,170,40,.95)'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(ang - .45) * s, y1 - Math.sin(ang - .45) * s); g.lineTo(x1 - Math.cos(ang + .45) * s, y1 - Math.sin(ang + .45) * s); g.closePath(); g.fill(); g.restore();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  // ---------------------------------------------------------- pouring
  function startPour(m) {
    const [i, j] = m, bi = st.b[i].slice(), bj = st.b[j].slice(), v = PE.top(bi);
    const k = PE.pour(P, st, i, j); if (!k) return false;
    anim = { i, j, k, v, bi, bj, t0: now(), dur: (typeof opts.fast === 'function' ? opts.fast() : opts.fast) ? 380 : 620 + k * 70 };
    const S = SND(); if (S && S.pour) S.pour(k, st.hist.length);
    hap(12); kick(); return true;
  }
  function finishPour(A) {
    if (isFull(A.j)) { fullAt[A.j] = now(); const S = SND(); if (S && S.cork) setTimeout(() => S.cork(PE.check(P, st).nFull), 40); hap([10, 30, 14]); }
    if (opts.onMove) opts.onMove(st, { type: 'pour', i: A.i, j: A.j, k: A.k });
    if (!cleared && PE.done(P, st)) { cleared = true; clearT = now() + 200; kick(); const S = SND(); if (S && S.clear) setTimeout(() => S.clear(P.n), 260); setTimeout(() => { if (opts.onDone) opts.onDone(); }, 760); }
  }
  // the state as it will be once the queued pours are done (to judge a pour asked for while one is still running)
  function ahead() { if (!queue.length) return st; const c = PE.clone(st); queue.forEach(q => PE.pour(P, c, q[0], q[1])); return c; }
  function tryPour(i, j) {
    if (cleared || !P) return false;
    const s = ahead();
    if (!PE.amount(P, s, i, j)) { shakeAt[j] = now(); const S = SND(); if (S && S.blocked) S.blocked(); hap(30); if (opts.onMove) opts.onMove(st, { type: 'blocked', i, j }); kick(); return false; }
    hintFx = null;
    if (anim) { if (queue.length < 3) queue.push([i, j]); } else startPour([i, j]);
    return true;
  }
  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function hit(x, y) {
    if (!L) return -1; let best = -1, bd = 1e9;
    for (let i = 0; i < P.n; i++) { const p = L.pos[i], G = p.G, slot = L.pos.length > 1 ? Math.abs((L.pos[1].x - L.pos[0].x)) || G.bw * 1.6 : G.bw * 1.6, lift = (liftA[i] || 0) * L.u * .55;
      if (Math.abs(x - p.x) > Math.max(G.bw * .7, slot * .5) || y < p.y - G.H - L.u * .8 - lift || y > p.y + L.u * .4) continue;
      const d = Math.abs(x - p.x); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function down(x, y, id) {
    if (!P || cleared || opts.passive) return;
    const i = hit(x, y);
    if (i < 0) { if (sel >= 0) { sel = -1; kick(); } return; }
    pen = { id, x0: x, y0: y, x, y, i, drag: false };
  }
  function move(x, y) { if (!pen) return; pen.x = x; pen.y = y;
    if (!pen.drag && !anim && st.b[pen.i].length && Math.hypot(x - pen.x0, y - pen.y0) > Math.max(12, L.u * .4)) { pen.drag = true; sel = -1; const S = SND(); if (S && S.pick) S.pick(); }
    if (pen.drag) kick(); }
  function up() {
    const p = pen; pen = null; if (!p) return;
    if (p.drag) { const j = hit(p.x, p.y + L.u * .3); if (j >= 0 && j !== p.i) tryPour(p.i, j); kick(); return; }
    const i = p.i;
    if (sel < 0) { if (!ahead().b[i].length) { shakeAt[i] = now(); kick(); return; } sel = i; const S = SND(); if (S && S.pick) S.pick(); hap(8); if (opts.onMove) opts.onMove(st, { type: 'pick', i }); kick(); return; }
    if (sel === i) { sel = -1; kick(); return; }
    const from = sel; sel = -1;
    tryPour(from, i);
    kick();
  }
  const onDown = ev => { if (ev.button > 0) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId); };
  const onMove = ev => { if (!pen) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = () => up();
  const onCancel = () => { pen = null; kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }
  // finish a running pour (and the queued ones) at once: before an undo, a reset, a hint
  const settle = () => { if (anim) { const A = anim; anim = null; finishPour(A); } while (queue.length) { const m = queue.shift(); if (PE.amount(P, st, m[0], m[1])) { const bi = st.b[m[0]]; const v = PE.top(bi); const k = PE.pour(P, st, m[0], m[1]); finishPour({ i: m[0], j: m[1], k, v }); } } };

  return {
    load(p, s) { P = p; st = s || PE.newState(P); cleared = false; pen = null; sel = -1; hintFx = null; anim = null; queue = []; fullAt = {}; shakeAt = {}; clearT = 0; liftA = {}; layout(); },
    reset() { if (!P) return; settle(); if (!st.hist.length) return; st.b = P.init.map(a => a.slice()); st.hist.length = 0; cleared = false; clearT = 0; sel = -1; hintFx = null; fullAt = {};
      const S = SND(); if (S && S.unplank) S.unplank(0, 1); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; settle(); const h = PE.undo(P, st); if (!h) return false; hintFx = null; sel = -1; delete fullAt[h[1]];
      const S = SND(); if (S && S.unplank) S.unplank(st.hist.length, Math.max(1, P.o || 10));
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: [h[0], h[1]] }); kick(); return true; },
    showHint(h) { if (!h || !P) return; settle();
      if (h.kind === 'pour') { hintFx = { kind: 'pour', i: h.i, j: h.j }; sel = -1; } else hintFx = null;
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    settle,
    setTheme(k) { T = SCENES[k] || SCENES.oak; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap) { fixCap = cap ? cap * .75 : 0; return { cell: 0, w: aw, h: ah }; },
    unframe() { fixCap = 0; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    pour(i, j) { return tryPour(i, j); },
    select(i) { sel = i == null ? -1 : i; kick(); },
    get selected() { return sel; },
    hintAt(i, j) { hintFx = i < 0 ? null : { kind: 'pour', i, j }; kick(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get busy() { return !!anim; }, get turned() { return false; },
    localXY: i => L ? [L.pos[i].x, L.pos[i].y - L.pos[i].G.H / 2] : [0, 0],
    nodeXY: i => { const R0 = cv.getBoundingClientRect(); if (!L || !L.pos[i]) return [0, 0]; const p = L.pos[i]; return [R0.left + p.x, R0.top + p.y - p.G.H / 2]; },
    edgeXY(i) { return this.nodeXY(i); },
    get metrics() { return { cell: L ? L.u : 0, r: L ? L.u * .8 : 0, ox: 0, oy: 0, gut: 0, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf, rows: L ? L.rows : 0 }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the shelf and its bottles
// o: { ink: 0..1 (1: shown finished, every bottle corked), at: { x, y, w, h, d } (a box of a shared canvas), pad, clear }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.oak;
  let g, w, h, d;
  if (o.at) { d = o.at.d; g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); w = o.at.w; h = o.at.h; }
  else { const R0 = cv.getBoundingClientRect();
    if (!(R0.width > 2 && R0.height > 2)) {
      cv._thumbReq = [P, scene, o];
      if (typeof ResizeObserver === 'function') {
        if (!cv._thumbRO) { cv._thumbRO = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && cv._thumbReq) { const q = cv._thumbReq; cv._thumbReq = null; cv._thumbRO.disconnect(); cv._thumbRO = null; thumb(cv, q[0], q[1], q[2]); } }); cv._thumbRO.observe(cv); }
      } else { const n2 = (o._tries | 0) + 1; if (n2 < 40) requestAnimationFrame(() => thumb(cv, P, scene, Object.assign({}, o, { _tries: n2 }))); }
      return; }
    if (cv._thumbRO) { cv._thumbRO.disconnect(); cv._thumbRO = null; } cv._thumbReq = null;
    w = R0.width; h = R0.height; d = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(w * d); cv.height = Math.round(h * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); }
  if (!(w > 2 && h > 2)) return;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  if (!o.clear) { const tl = plasterTile(T); g.fillStyle = tl ? g.createPattern(tl, 'repeat') : T.wall; g.fillRect(0, 0, w, h); }
  const pad = o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .06);
  const L = layoutOf(P, w, h, 0, pad);
  L.planks.forEach((k, i) => plank(g, T, k.x, k.y, k.w, k.h, 77 + i * 13));
  let b = P.init;
  if (o.ink >= 1) { if (!P._fin) { const path = PE.solve(P), st = PE.newState(P); if (path) path.forEach(m => PE.pour(P, st, m[0], m[1])); P._fin = st.b; } b = P._fin; }
  for (let i = 0; i < P.n; i++) { const p = L.pos[i]; drawBottle(g, T, p.x, p.y, p.G, b[i], { mini: true, full: PE.fullOf(P, b[i]) ? 1 : 0, seed: i }); }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.wall, C.wood, COLORS[(k * 3) % 12], COLORS[(k * 3 + 7) % 12]]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.PotionBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, PALETTES, palOfStage, palOfDaily, stops, journey, COLORS, drawBottle, geo, plank, layoutOf };
})();
