/* もりのキャンプ場 — the board: a campsite meadow seen from above, painted by hand. Gouache grass with its mowing stripes and brush
   dabs, a pencil grid, a log fence round it, trees with layered canopies (snowy firs in winter), campfires in their ring of stones,
   wooden signposts. Tents are little canvas tents (two-tone panels, a door, guy ropes, a pennant); "no tent" is a pencil ×.
   Two canvases: the meadow itself (painted when the size or the scene changes) and the marks over it (drawn only while something
   moves). Rows and columns carry their tent counts on the top and left, greyed when the line has its tents, red when it has too many.
   Input: tap a cell — blank → × → tent → blank (the setting 'tent first': blank → tent → × → blank); drag from a blank cell — ×
   over the blanks it passes (from a ×: rubs the ×s out); right click / long press — a tent straight away (or takes it away). */
(function () {
'use strict';
const QE = window.CampEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the scenes: the campsite's season and hour, changing every ten stages. g1 / g2: the grass (light / deep); ink: the pencil, × and the
   counts; wood / wood2: the fence; leaf: the canopies (deep, middle, light); trunk; tents: canvas colours (light panel, shaded panel);
   bg: the page round the board; dark: a night meadow; snow: a winter one (firs with snow on them) */
const SCENES = {
  meadow: { bg: '#eef3e2', g1: '#a9cd72', g2: '#86b45a', ink: '#3b4a2a', wood: '#b07f4f', wood2: '#7d5432', leaf: ['#2e6a37', '#418c45', '#79b85c'], trunk: '#6b4a2e',
    tents: [['#f39a48', '#c96a26'], ['#f0c94e', '#c19a22'], ['#4fadb1', '#2d7c80'], ['#e8705f', '#b0473b']], flower: ['#fff6e0', '#ffd55a', '#f7a6b8'], name: 'meadow' },
  summer: { bg: '#e6f2ec', g1: '#8fcf7a', g2: '#5fae5e', ink: '#2c4a36', wood: '#a3784c', wood2: '#6f4b2c', leaf: ['#1f5c3c', '#2f7d4b', '#5fae62'], trunk: '#5f432a',
    tents: [['#ff8f5a', '#d0602e'], ['#6cc3e0', '#3a8fb0'], ['#ffd45e', '#cfa22c'], ['#f27a96', '#be4d6a']], flower: ['#ffffff', '#ffe47a', '#9fd3ff'], name: 'summer' },
  autumn: { bg: '#f6eedf', g1: '#c2bd72', g2: '#9e9a55', ink: '#4a3a22', wood: '#9c6a3c', wood2: '#6a4424', leaf: ['#9c3f1e', '#d56a24', '#f2a83c'], trunk: '#5e3c22',
    tents: [['#5f9e8f', '#3c7366'], ['#f0d38a', '#c4a458'], ['#c7553a', '#963a24'], ['#7c8fc4', '#566a9e']], flower: ['#f7d26a', '#e98a3a', '#c9502e'], name: 'autumn' },
  dusk:   { bg: '#f8e9e1', g1: '#b8b07a', g2: '#8f8d5e', ink: '#4a3230', wood: '#a5704c', wood2: '#6e4530', leaf: ['#3c4a3c', '#5a6a48', '#8f9a62'], trunk: '#4f3428',
    tents: [['#ffb36b', '#d97c3e'], ['#f6dd8e', '#d0b45c'], ['#e98a8a', '#b85a62'], ['#9fb5d8', '#6f86b0']], flower: ['#ffe6c2', '#ffb08a', '#f3c4de'], name: 'dusk' },
  snow:   { bg: '#eaf0f4', g1: '#f4f7f9', g2: '#dce5ec', ink: '#34475a', wood: '#8f6a4a', wood2: '#5c4230', leaf: ['#1f4a3e', '#2f6652', '#5c8f78'], trunk: '#4d3828',
    tents: [['#e85a4a', '#b23c30'], ['#f2b640', '#c38820'], ['#3f8fc4', '#2a6694'], ['#6cb36a', '#468a46']], flower: ['#ffffff', '#cfe2ee', '#ffffff'], snow: 1, name: 'snow' },
  night:  { bg: '#dfe6e4', g1: '#33584a', g2: '#244538', ink: '#eef4e6', wood: '#6e5038', wood2: '#3f2c1e', leaf: ['#10261e', '#1c3a2c', '#335a44'], trunk: '#2e2018',
    tents: [['#f2a65a', '#c4743a'], ['#f3d17a', '#c7a44c'], ['#78b8b8', '#4f8a8c'], ['#e88a78', '#b4604f']], flower: ['#fff4c8', '#d6f0ff', '#ffe08a'], dark: 1, name: 'night' },
};
const SC_ORDER = ['meadow', 'summer', 'autumn', 'dusk', 'snow', 'night'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { const S = SCENES[k], o = colOf[k] = {}; for (const c in S) { const v = S[c]; if (typeof v === 'string' && v[0] === '#') o[c] = hex(v); }
  o.leaf = S.leaf.map(hex); o.tents = S.tents.map(p => p.map(hex)); o.flower = S.flower.map(hex); }

// ------------------------------------------------------------------ paper and paint
// the paper's tooth: one small tile of fibres and specks (made once), laid over the whole painting
const _grain = {};
function grainTile(dark) {
  const k = dark ? 1 : 0; if (_grain[k] !== undefined) return _grain[k];
  let cv = null; try { cv = document.createElement('canvas'); } catch (e) {}
  const S = 128, g = cv && (cv.width = S, cv.height = S, cv.getContext('2d')); if (!g) return (_grain[k] = null);
  const R = prng(777 + k), L = dark ? .05 : .09, D = dark ? .09 : .06;
  for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? `rgba(255,255,250,${L * R()})` : `rgba(40,30,10,${D * R()})`; g.fillRect(R() * S, R() * S, 1 + R() * 1.4, 1); }
  for (let i = 0; i < 60; i++) { const x = R() * S, y = R() * S, a = R() * 3.14, l = 3 + R() * 9; g.strokeStyle = R() < .5 ? `rgba(255,255,245,${L * 1.2})` : `rgba(50,35,15,${D})`; g.lineWidth = .6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return (_grain[k] = cv);
}
function grain(g, T, x, y, w, h) { const t = grainTile(T.dark); if (!t) return; const p = g.createPattern(t, 'repeat'); if (!p) return; g.fillStyle = p; g.fillRect(x, y, w, h); }
// a hand-drawn line: a pencil stroke that wanders a little
function pencil(g, x1, y1, x2, y2, R, wob) {
  const L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(2, Math.round(L / 14)), nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1);
  g.moveTo(x1, y1); for (let t = 1; t <= k; t++) { const f = t / k, j = t < k ? (R() - .5) * wob : 0; g.lineTo(x1 + (x2 - x1) * f + nx * j, y1 + (y2 - y1) * f + ny * j); }
}
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

// ------------------------------------------------------------------ the pieces
// a tree seen from above: its shadow, the trunk peeking out, a canopy of overlapping dabs (deep, then middle, then the light); in
// the snow a fir (layered stars of branches with snow on their tips)
function drawTree(g, T, x, y, c, R, o) {
  o = o || {}; const C = colOf[T.name], r = c * (.4 + R() * .05), dk = T.dark;
  if (!(r > .4)) return;
  g.save();
  g.fillStyle = dk ? 'rgba(0,8,4,.38)' : 'rgba(40,50,20,.24)'; g.beginPath(); g.ellipse(x + r * .22, y + r * .32, r * .95, r * .78, 0, 0, 7); g.fill();
  if (o.mini) {   // (a small board: three blobs of leaves on a shadow, still a little tree rather than a dot)
    if (T.snow) { [[.95, .1, .62], [.7, -.32, .5]].forEach(([w, dy, h], k) => { g.fillStyle = rgb(C.leaf[k]); g.beginPath(); g.moveTo(x, y + r * (dy - h)); g.lineTo(x + r * w * .8, y + r * (dy + .32)); g.lineTo(x - r * w * .8, y + r * (dy + .32)); g.closePath(); g.fill(); });
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - r * .82); g.lineTo(x + r * .2, y - r * .5); g.lineTo(x - r * .2, y - r * .5); g.closePath(); g.fill(); g.restore(); return; }
    g.fillStyle = rgb(C.leaf[0]); [[-.36, .14, .5], [.36, .14, .5]].forEach(([dx, dy, k]) => { g.beginPath(); g.arc(x + r * dx, y + r * dy, r * k, 0, 7); g.fill(); });
    g.fillStyle = rgb(C.leaf[1]); [[-.3, .06, .42], [.3, .06, .42], [0, -.24, .55]].forEach(([dx, dy, k]) => { g.beginPath(); g.arc(x + r * dx, y + r * dy, r * k, 0, 7); g.fill(); });
    g.fillStyle = rgb(C.leaf[2], .85); g.beginPath(); g.arc(x - r * .18, y - r * .4, r * .22, 0, 7); g.fill(); g.restore(); return; }
  g.fillStyle = rgb(C.trunk); rrect(g, x - r * .1, y + r * .25, r * .2, r * .5, r * .06); g.fill();
  if (T.snow) {
    const rot = R() * 6.28, layers = 3;
    for (let L = 0; L < layers; L++) { const rr = r * (1 - L * .27), pts = 7 + L, a0 = rot + L * .4, yy = y - r * .08 - L * r * .08;
      g.fillStyle = rgb(mix(C.leaf[0], C.leaf[2], L / (layers - 1) * .7));
      g.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = a0 + i * Math.PI / pts, q = i % 2 ? rr * .55 : rr * (.92 + R() * .08); const px = x + Math.cos(a) * q, py = yy + Math.sin(a) * q * .92; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.88)'; for (let i = 0; i < pts; i++) { if (R() < .3) continue; const a = a0 + i * 2 * Math.PI / pts, q = rr * .78; g.beginPath(); g.ellipse(x + Math.cos(a) * q, yy + Math.sin(a) * q * .92, rr * .14, rr * .08, a, 0, 7); g.fill(); } }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * .06, y - r * .3, r * .14, 0, 7); g.fill();
    g.restore(); return;
  }
  // the canopy: a ring of dabs and a full middle, deep tone first
  const dab = (col, cx, cy, rr) => { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); };
  const n0 = 7, a0 = R() * 6.28;
  for (let i = 0; i < n0; i++) { const a = a0 + i * 6.283 / n0, q = r * (.5 + R() * .1); dab(rgb(C.leaf[0]), x + Math.cos(a) * q, y - r * .08 + Math.sin(a) * q, r * (.42 + R() * .08)); }
  dab(rgb(C.leaf[0]), x, y - r * .08, r * .62);
  for (let i = 0; i < 6; i++) { const a = a0 + .5 + i * 1.05, q = r * (.3 + R() * .14); dab(rgb(C.leaf[1]), x - r * .08 + Math.cos(a) * q, y - r * .2 + Math.sin(a) * q, r * (.3 + R() * .08)); }
  for (let i = 0; i < 4; i++) { const a = 3.6 + R() * 1.3, q = r * (.25 + R() * .25); dab(rgb(C.leaf[2], .85), x + Math.cos(a) * q, y - r * .22 + Math.sin(a) * q, r * (.14 + R() * .08)); }
  // a few brush flecks of light on the top left, the paint's edge a touch darker
  g.strokeStyle = rgb(mix(C.leaf[2], [255, 255, 230], .4), .55); g.lineWidth = Math.max(.6, r * .05); g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = 3.4 + R() * 1.5, q = r * (.35 + R() * .3), px = x + Math.cos(a) * q, py = y - r * .2 + Math.sin(a) * q; g.beginPath(); g.moveTo(px, py); g.lineTo(px + r * .1, py - r * .05); g.stroke(); }
  if (T.name === 'autumn' && R() < .7) { g.fillStyle = rgb(C.leaf[2]); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + (R() - .2) * r * 1.6, y + r * (.5 + R() * .4), r * .07, r * .04, R() * 3, 0, 7); g.fill(); } }
  g.restore();
}
// a canvas tent, a little from the front: shadow, two panels (light left, shaded right), the door, the stitched edges, guy ropes,
// a pennant on the pole. o: { col: colour index, bad, glow (0–1: a lantern inside), a: alpha, mini }
function drawTent(g, T, x, y, r, o) {
  o = o || {}; const C = colOf[T.name], bad = o.bad, a = o.a == null ? 1 : o.a;
  if (!(r > .3)) return;
  const pr = C.tents[(o.col | 0) % C.tents.length], c1 = bad ? [236, 110, 96] : pr[0], c2 = bad ? [176, 60, 50] : pr[1];
  const top = y - r * .92, base = y + r * .58, w = r * 1.02;
  g.save(); g.globalAlpha = a;
  g.fillStyle = T.dark ? 'rgba(0,6,2,.42)' : 'rgba(40,46,18,.26)'; g.beginPath(); g.ellipse(x + r * .14, base + r * .06, w * 1.08, r * .26, 0, 0, 7); g.fill();
  if (!o.mini) {   // guy ropes and pegs
    g.strokeStyle = T.dark ? 'rgba(230,220,190,.5)' : 'rgba(90,70,40,.55)'; g.lineWidth = Math.max(.5, r * .035);
    g.beginPath(); g.moveTo(x, top + r * .05); g.lineTo(x - w * 1.28, base - r * .02); g.moveTo(x, top + r * .05); g.lineTo(x + w * 1.28, base - r * .02); g.stroke();
    g.fillStyle = T.dark ? 'rgba(230,220,190,.6)' : 'rgba(80,60,35,.7)'; [-1, 1].forEach(sd => { g.beginPath(); g.arc(x + sd * w * 1.28, base - r * .02, Math.max(.6, r * .05), 0, 7); g.fill(); });
  }
  // the panels
  g.fillStyle = rgb(c1); g.beginPath(); g.moveTo(x, top); g.lineTo(x - w, base); g.lineTo(x, base); g.closePath(); g.fill();
  g.fillStyle = rgb(c2); g.beginPath(); g.moveTo(x, top); g.lineTo(x + w, base); g.lineTo(x, base); g.closePath(); g.fill();
  // the light along the left panel, the canvas's weave of brush strokes
  const lg = g.createLinearGradient(x - w, top, x, base); lg.addColorStop(0, 'rgba(255,255,240,.32)'); lg.addColorStop(1, 'rgba(255,255,240,0)');
  g.fillStyle = lg; g.beginPath(); g.moveTo(x, top); g.lineTo(x - w, base); g.lineTo(x - w * .2, base); g.closePath(); g.fill();
  // the door: a dark opening with one flap tied back (a warm light inside at night or when the meadow is done)
  const dt = y - r * .18, dw = w * .46, gl = o.glow || 0;
  g.fillStyle = gl ? rgb(mix([60, 36, 20], [255, 214, 120], gl)) : (T.dark ? 'rgba(20,14,8,.9)' : rgb(mix(c2, [40, 24, 14], .6)));
  g.beginPath(); g.moveTo(x, dt); g.lineTo(x - dw * .55, base); g.lineTo(x + dw * .55, base); g.closePath(); g.fill();
  g.fillStyle = rgb(mix(c1, [255, 255, 240], .18)); g.beginPath(); g.moveTo(x, dt); g.lineTo(x - dw * .55, base); g.quadraticCurveTo(x - dw * .05, base - r * .25, x, dt); g.fill();
  if (!o.mini) {
    // stitched edges
    g.strokeStyle = rgb(mix(c2, [40, 20, 10], .45), .8); g.lineWidth = Math.max(.6, r * .05); g.setLineDash([Math.max(1.2, r * .12), Math.max(.8, r * .08)]);
    g.beginPath(); g.moveTo(x - w * .96, base - r * .04); g.lineTo(x, top + r * .06); g.lineTo(x + w * .96, base - r * .04); g.stroke(); g.setLineDash([]);
    g.strokeStyle = rgb(mix(c2, [30, 15, 5], .5), .9); g.lineWidth = Math.max(.7, r * .06); g.beginPath(); g.moveTo(x - w, base); g.lineTo(x + w, base); g.stroke();
    // the pole and its pennant
    g.strokeStyle = T.dark ? '#d9c9a0' : '#6b4a2e'; g.lineWidth = Math.max(.7, r * .055); g.beginPath(); g.moveTo(x, top + r * .02); g.lineTo(x, top - r * .26); g.stroke();
    g.fillStyle = rgb(C.tents[((o.col | 0) + 1) % C.tents.length][0]); g.beginPath(); g.moveTo(x, top - r * .26); g.lineTo(x + r * .3, top - r * .18); g.lineTo(x, top - r * .1); g.closePath(); g.fill();
  }
  if (gl) { g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x, base - r * .2, 0, x, base - r * .2, r * 1.8); rg.addColorStop(0, `rgba(255,220,140,${.45 * gl})`); rg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = rg; g.fillRect(x - r * 2, base - r * 2.2, r * 4, r * 4); }
  g.restore();
}
// "no tent": a pencil ×, two strokes that don't quite meet straight
function drawCross(g, T, x, y, r, a) {
  if (!(r > .3)) return;
  const C = colOf[T.name]; g.save(); g.globalAlpha = a == null ? 1 : a; g.lineCap = 'round';
  g.strokeStyle = rgb(C.ink, T.dark ? .82 : .62); g.lineWidth = Math.max(1.3, r * .22);
  g.beginPath(); g.moveTo(x - r, y - r * .92); g.quadraticCurveTo(x + r * .05, y - r * .08, x + r * .96, y + r); g.moveTo(x + r * .94, y - r); g.quadraticCurveTo(x - r * .05, y + r * .06, x - r, y + r * .94); g.stroke();
  g.restore();
}
// a campfire: a ring of stones, crossed logs, the flame, and its number in the middle (dark ash, warm figures)
function drawFire(g, T, x, y, c, v, R, mini) {
  const r = c * .38, dk = T.dark;
  g.save();
  g.fillStyle = dk ? 'rgba(0,6,2,.35)' : 'rgba(40,46,18,.2)'; g.beginPath(); g.ellipse(x + r * .12, y + r * .16, r * 1.08, r * .95, 0, 0, 7); g.fill();
  const k = mini ? 6 : 9;
  for (let i = 0; i < k; i++) { const a = i * 6.283 / k + R() * .2, q = r * .82; const sx = x + Math.cos(a) * q, sy = y + Math.sin(a) * q * .92;
    g.fillStyle = rgb(mix([150, 145, 135], [210, 205, 195], R())); g.beginPath(); g.ellipse(sx, sy, r * (.22 + R() * .06), r * (.17 + R() * .05), a, 0, 7); g.fill();
    if (!mini) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(sx - r * .05, sy - r * .05, r * .08, r * .05, a, 0, 7); g.fill(); } }
  g.fillStyle = '#3a2c24'; g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.fill();
  const rg = g.createRadialGradient(x, y + r * .1, 0, x, y, r * .62); rg.addColorStop(0, 'rgba(255,140,40,.55)'); rg.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  if (!mini) {   // logs and little flames round the number
    g.strokeStyle = '#7a4b28'; g.lineWidth = r * .14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - r * .45, y + r * .36); g.lineTo(x + r * .1, y + r * .5); g.moveTo(x + r * .45, y + r * .36); g.lineTo(x - r * .1, y + r * .5); g.stroke();
    [[-.36, -.1, .7], [.36, -.12, .8], [0, -.46, 1]].forEach(([dx, dy, s]) => { const fx = x + dx * r, fy = y + dy * r, h = r * .32 * s;
      g.fillStyle = '#ff9a2e'; g.beginPath(); g.moveTo(fx, fy - h); g.quadraticCurveTo(fx + h * .55, fy, fx, fy + h * .35); g.quadraticCurveTo(fx - h * .55, fy, fx, fy - h); g.fill();
      g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(fx, fy - h * .5); g.quadraticCurveTo(fx + h * .28, fy, fx, fy + h * .25); g.quadraticCurveTo(fx - h * .28, fy, fx, fy - h * .5); g.fill(); });
  }
  g.font = `700 ${Math.max(8, r * (mini ? 1.2 : .95))}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff1c8'; g.fillText(String(v), x, y + r * (mini ? .06 : .1));
  g.restore();
}
// a signpost: a short post and a plank cut to a point, the way it points; nails and the wood's grain
function drawSign(g, T, x, y, c, d, R, mini) {
  const r = c * .4, a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d], C = colOf[T.name];
  g.save();
  g.fillStyle = T.dark ? 'rgba(0,6,2,.35)' : 'rgba(40,46,18,.22)'; g.beginPath(); g.ellipse(x + r * .12, y + r * .2, r * .9, r * .5, 0, 0, 7); g.fill();
  g.fillStyle = rgb(C.wood2); g.beginPath(); g.arc(x, y, r * .16, 0, 7); g.fill();
  g.translate(x, y); g.rotate(a);
  const L = r * .95, H = r * .36;
  g.fillStyle = 'rgba(30,20,10,.25)'; g.beginPath(); g.moveTo(-L + 1, -H + 1.5); g.lineTo(L * .55 + 1, -H + 1.5); g.lineTo(L + 1, 1.5); g.lineTo(L * .55 + 1, H + 1.5); g.lineTo(-L + 1, H + 1.5); g.closePath(); g.fill();
  g.fillStyle = rgb(mix(C.wood, [255, 240, 210], .15)); g.beginPath(); g.moveTo(-L, -H); g.lineTo(L * .55, -H); g.lineTo(L, 0); g.lineTo(L * .55, H); g.lineTo(-L, H); g.closePath(); g.fill();
  if (!mini) {
    g.strokeStyle = rgb(C.wood2, .5); g.lineWidth = Math.max(.5, r * .03);
    g.beginPath(); for (let k = -1; k <= 1; k++) { const yy = k * H * .45 + (R() - .5) * H * .1; g.moveTo(-L * .92, yy); g.bezierCurveTo(-L * .3, yy + H * .12, L * .1, yy - H * .12, L * .6, yy); } g.stroke();
    g.fillStyle = rgb(C.wood2); [[-L * .72, 0], [L * .3, 0]].forEach(([px, py]) => { g.beginPath(); g.arc(px, py, Math.max(.6, r * .05), 0, 7); g.fill(); });
    g.strokeStyle = rgb(C.wood2, .9); g.lineWidth = Math.max(.7, r * .05); g.beginPath(); g.moveTo(-L, -H); g.lineTo(L * .55, -H); g.lineTo(L, 0); g.lineTo(L * .55, H); g.lineTo(-L, H); g.closePath(); g.stroke();
  }
  g.restore();
}
// the meadow: grass painted with a big brush, mowing stripes, flowers and pebbles here and there (never under a mark's middle), a
// pencil grid, the log fence with its posts; then the trees, fires and signs. (x0, y0) the grid's top left, c a cell
function paintMeadow(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, R = prng(seed), dk = T.dark, Wd = n * c, mini = !!o.mini;
  const b = mini ? Math.max(1.5, c * .12) : Math.max(4, c * .2);
  // the fence: two rails of logs round the meadow, posts at the corners and every few cells
  g.save(); g.shadowColor = dk ? 'rgba(0,10,6,.4)' : 'rgba(60,50,20,.28)'; g.shadowBlur = mini ? b * 1.5 : b * 2.4; g.shadowOffsetY = mini ? 1 : b * .4;
  g.fillStyle = rgb(C.wood); g.fillRect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.restore();
  if (!mini) {
    g.save(); g.beginPath(); g.rect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.rect(x0, y0, Wd, Wd); g.clip('evenodd');
    // the grain of the logs, along each side
    const gr = (ax, ay, bx2, by2) => { g.beginPath(); pencil(g, ax, ay, bx2, by2, R, b * .12); g.stroke(); };
    g.strokeStyle = rgb(C.wood2, .38); g.lineWidth = Math.max(.6, b * .09);
    for (let k = 1; k < 4; k++) { const f = k / 4 * b; gr(x0 - b, y0 - b + f, x0 + Wd + b, y0 - b + f); gr(x0 - b, y0 + Wd + f, x0 + Wd + b, y0 + Wd + f); gr(x0 - b + f, y0 - b, x0 - b + f, y0 + Wd + b); gr(x0 + Wd + f, y0 - b, x0 + Wd + f, y0 + Wd + b); }
    g.strokeStyle = 'rgba(255,240,210,.25)'; g.lineWidth = Math.max(.6, b * .12);
    gr(x0 - b * .8, y0 - b * .82, x0 + Wd + b * .8, y0 - b * .82); gr(x0 - b * .82, y0 - b * .8, x0 - b * .82, y0 + Wd + b * .8);
    g.restore();
    const posts = [0, n]; for (let k = 3; k < n - 1; k += 3) posts.push(k);
    const post = (px, py) => { const pr = b * .78; g.fillStyle = rgb(C.wood2); g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); g.fillStyle = rgb(mix(C.wood, [255, 230, 190], .25)); g.beginPath(); g.arc(px - pr * .08, py - pr * .1, pr * .74, 0, 7); g.fill();
      g.strokeStyle = rgb(C.wood2, .55); g.lineWidth = Math.max(.5, pr * .1); g.beginPath(); g.arc(px - pr * .08, py - pr * .1, pr * .42, 0, 7); g.stroke(); };
    posts.forEach(k => { post(x0 + k * c, y0 - b * .5); post(x0 + k * c, y0 + Wd + b * .5); post(x0 - b * .5, y0 + k * c); post(x0 + Wd + b * .5, y0 + k * c); });
  }
  // the grass
  g.save(); g.beginPath(); g.rect(x0, y0, Wd, Wd); g.clip();
  g.fillStyle = rgb(C.g1); g.fillRect(x0, y0, Wd, Wd);
  // mowing stripes: every other row a shade deeper, painted with a soft-edged brush
  for (let y = 0; y < n; y++) if (y % 2) { g.fillStyle = rgb(C.g2, mini ? .35 : .28); g.fillRect(x0, y0 + y * c + (mini ? 0 : (R() - .5) * c * .04), Wd, c); }
  if (!mini) {
    // brush dabs: long soft strokes of a lighter and a deeper green, so no cell is one flat colour
    for (let k = 0, m = Math.min(900, n * n * 7); k < m; k++) { const x = x0 + R() * Wd, y = y0 + R() * Wd, l = c * (.12 + R() * .3), a = -.5 + (R() - .5) * .9, light = R() < .5;
      g.strokeStyle = rgb(light ? mix(C.g1, T.snow ? [255, 255, 255] : [240, 255, 210], .35) : mix(C.g2, [20, 40, 10], T.snow ? .1 : .18), .18 + R() * .16); g.lineWidth = Math.max(.8, c * (.04 + R() * .05)); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 - c * .03, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    // grass blades (tiny ticks) and, here and there, a flower or a pebble near a cell's corner
    for (let k = 0, m = n * n * 4; k < m; k++) { const x = x0 + R() * Wd, y = y0 + R() * Wd; g.strokeStyle = rgb(mix(C.g2, [10, 30, 5], .35), .3); g.lineWidth = Math.max(.5, c * .02);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * .03, y - c * .07); g.moveTo(x + c * .04, y); g.lineTo(x + c * .06, y - c * .055); g.stroke(); }
    for (let i = 0; i < P.N; i++) { if (P.block[i] || R() > .33) continue; const cx = x0 + (i % n) * c, cy = y0 + ((i / n) | 0) * c, corner = R() * 4 | 0, fx = cx + (corner & 1 ? c * .82 : c * .18) + (R() - .5) * c * .08, fy = cy + (corner & 2 ? c * .82 : c * .18) + (R() - .5) * c * .08;
      if (R() < .6) { const col = C.flower[(R() * C.flower.length) | 0], pr = c * .035; g.fillStyle = rgb(col, .95); for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(fx + Math.cos(a) * pr, fy + Math.sin(a) * pr, pr * .8, 0, 7); g.fill(); } g.fillStyle = '#f2b830'; g.beginPath(); g.arc(fx, fy, pr * .55, 0, 7); g.fill(); }
      else { g.fillStyle = dk ? 'rgba(200,210,200,.35)' : 'rgba(150,140,120,.6)'; g.beginPath(); g.ellipse(fx, fy, c * .045, c * .03, R() * 3, 0, 7); g.fill(); } }
    // the light: warm from the top left, a soft vignette to the edges (the sunset's glow, the night's dark)
    const lg = g.createLinearGradient(x0, y0, x0 + Wd, y0 + Wd);
    if (T.name === 'dusk') { lg.addColorStop(0, 'rgba(255,170,110,.22)'); lg.addColorStop(1, 'rgba(120,60,90,.16)'); }
    else if (dk) { lg.addColorStop(0, 'rgba(120,160,200,.12)'); lg.addColorStop(1, 'rgba(0,10,20,.22)'); }
    else { lg.addColorStop(0, 'rgba(255,250,220,.18)'); lg.addColorStop(.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(40,50,10,.1)'); }
    g.fillStyle = lg; g.fillRect(x0, y0, Wd, Wd);
    grain(g, T, x0, y0, Wd, Wd);
  }
  // the pencil grid
  g.strokeStyle = rgb(C.ink, mini ? .16 : (dk ? .22 : .2)); g.lineWidth = mini ? Math.max(.5, c * .03) : Math.max(.8, c * .018); g.lineCap = 'round';
  g.beginPath(); for (let k = 1; k < n; k++) { pencil(g, x0 + k * c, y0, x0 + k * c, y0 + Wd, R, mini ? 0 : c * .025); pencil(g, x0, y0 + k * c, x0 + Wd, y0 + k * c, R, mini ? 0 : c * .025); } g.stroke();
  g.restore();
  if (!mini) { g.strokeStyle = dk ? 'rgba(0,8,4,.5)' : 'rgba(50,40,15,.35)'; g.lineWidth = Math.max(1, c * .03); g.strokeRect(x0, y0, Wd, Wd); grain(g, T, x0 - b, y0 - b, Wd + b * 2, b); }
  // the things on the meadow
  for (let i = 0; i < P.N; i++) { const x = x0 + (i % n + .5) * c, y = y0 + ((i / n | 0) + .5) * c;
    if (P.tree[i]) drawTree(g, T, x, y, c, R, { mini: mini && c < 14 });
    else if (P.fire[i] >= 0) drawFire(g, T, x, y, c, P.fire[i], R, mini && c < 18);
    else if (P.arr[i] >= 0) drawSign(g, T, x, y, c, P.arr[i], R, mini && c < 18); }
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr((P.J && P.J.b) || '') ^ (P.N * 131 + P.T * 7)) >>> 0;
const tentCol = (P, i) => ((i * 7 + (seedOf(P) >> 3)) >>> 0) % 4;

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.meadow, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0, gut = 12;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, chk = null;
  const anim = new Map(), fx = [], flash = new Map(), doneU = new Set(), uGlow = new Map();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const G = .56;   // the gutter for the counts, in cells

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  // room round the meadow: the counts' gutter on the top and left, the fence and its shade on the right and bottom (in cells)
  const BM = .5;
  const fitCell = (p, aw, ah, cap) => Math.min(aw / (p.n + G + BM), ah / (p.n + G + BM), cap || 1e9);
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    let top = 0, bot = 0, pad;
    if (!opts.mini && opts.frame && opts.frame() && fixOn) { top = Math.min(fixTop, H * .3); pad = 2; cell = fitCell(P, W - pad * 2, H - top - pad * 2, fixCap || 1e9); }
    else {
      const top0 = opts.topGap ? (+opts.topGap() || 0) : 0; pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : clamp(Math.min(W, H) * .025, 4, 22);
      bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0); top = Math.max(pad, top0);
      cell = fitCell(P, W - pad * 2, H - top - bot, opts.mini ? (opts.cellMax || 64) : W > 900 ? 76 : 64);
      if (top0 > pad && opts.topGapW && H < 520 && W > H * 1.3) { const c2 = fitCell(P, W - pad * 2, H - pad - bot, W > 900 ? 76 : 64); if (c2 > cell * 1.05) { cell = c2; top = pad; } }
    }
    gut = cell * G;
    // centre the gutter, the meadow and its fence together, so the fence stays inside the frame
    const bnd = opts.mini ? Math.max(1.5, cell * .12) : Math.max(4, cell * .2), full = cell * P.n + gut + bnd;
    ox = Math.round((W - full) / 2 + gut); oy = Math.round(top + (H - top - bot - full) / 2 + gut);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintMeadow(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini });
    chk = QE.check(P, st);
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- drawing (marks, counts, effects)
  function counts() {
    const C = colOf[T.name], n = P.n, fs = Math.max(8, Math.min(gut * .66, cell * .44));
    g.save(); g.font = `600 ${fs}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let line = 0; line < 2 * n; line++) {
      const row = line < n, k = row ? line : line - n, u = P.units[line], f = chk ? chk.full[line] : 0;
      const x = row ? ox - gut * .5 - cell * .04 : ox + (k + .5) * cell, y = row ? oy + (k + .5) * cell : oy - gut * .5 - cell * .04;
      const ink = T.dark ? [40, 52, 44] : C.ink;
      if (u.need < 0) { g.fillStyle = rgb(ink, .32); g.fillText('?', x, y); continue; }
      const bad = f === 2 || f === 3, okL = f === 1;
      if (bad) { g.fillStyle = 'rgba(224,88,76,.16)'; g.beginPath(); g.arc(x, y, fs * .62, 0, 7); g.fill(); }
      g.fillStyle = bad ? '#d9473a' : okL ? rgb(ink, .3) : rgb(ink, .9);
      g.fillText(String(u.need), x, y + fs * .03);
      if (okL) { g.strokeStyle = rgb(ink, .3); g.lineWidth = Math.max(.8, fs * .08); g.beginPath(); g.moveTo(x - fs * .42, y + fs * .42); g.lineTo(x + fs * .42, y - fs * .42); g.stroke(); }
    }
    g.restore();
  }
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    uGlow.forEach((t1, k) => { const f = (t - t1) / 900; if (f >= 1) { uGlow.delete(k); return; } busy = true;
      g.save(); g.globalAlpha = Math.sin(Math.max(0, f) * Math.PI) * .3; g.fillStyle = T.dark ? '#ffe9a6' : '#fff6c8';
      P.units[k].cells.forEach(i => { g.fillRect(ox + (i % n) * cell, oy + (i / n | 0) * cell, cell, cell); }); g.restore(); });
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.fillStyle = `rgba(255,224,120,${(a * .5).toFixed(3)})`;
      (hintFx.cells || []).forEach(i => g.fillRect(ox + (i % n) * cell + 1, oy + (i / n | 0) * cell + 1, cell - 2, cell - 2)); g.restore();
      const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = `rgba(232,150,30,${(.6 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2, cell * .07);
      g.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88); g.restore();
      if (st.m[hintFx.i] !== hintFx.v) { if (hintFx.v === 2) drawTent(g, T, x, y, cell * .36, { a: .45, col: tentCol(P, hintFx.i) }); else drawCross(g, T, x, y, cell * .17, .5); }
    }
    if (hintFx && hintFx.kind === 'wrong') { const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = 'rgba(226,82,70,.9)'; g.lineWidth = Math.max(2, cell * .08); g.beginPath(); g.arc(x, y, cell * .42, 0, 7); g.stroke(); g.restore(); }
    // the clear: a footpath from each tent to its own tree, drawn in dots
    if (clearFx && clearFx.pr) { const f0 = (t - clearFx.t0) / 700; if (f0 < 1) busy = true; const f = clamp(f0, 0, 1);
      g.save(); g.fillStyle = T.dark ? 'rgba(240,226,180,.55)' : 'rgba(150,110,60,.55)';
      for (let i = 0; i < P.N; i++) { const tr = clearFx.pr[i]; if (tr < 0) continue; const [ax, ay] = cxy(i), [bx, by] = cxy(tr);
        for (let k = 1; k <= 3; k++) { const q = k / 4; if (q > f) break; g.beginPath(); g.arc(ax + (bx - ax) * q, ay + (by - ay) * q + cell * .2, Math.max(1, cell * .035), 0, 7); g.fill(); } }
      g.restore(); }
    const ax = opts.autoX && opts.autoX() ? QE.autoX(P, st) : null;
    // tents are drawn top row first, so a tent's pole never pokes over the one in front of it
    for (let i = 0; i < P.N; i++) {
      if (P.block[i]) continue;
      const v = st.m[i], A = anim.get(i), [x, y] = cxy(i);
      let k = 1, v0 = v;
      if (A) { const f = (t - A.t0) / A.dur; if (f >= 1) anim.delete(i); else { busy = true; k = Math.max(0, f); v0 = A.v0; } }
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else { busy = true; g.fillStyle = `rgba(226,82,70,${(.4 * (1 - Math.max(0, f))).toFixed(3)})`; g.fillRect(x - cell / 2, y - cell / 2, cell, cell); } }
      if (A && v0 > 0 && v0 !== v && k < 1) { if (v0 === 2) drawTent(g, T, x, y + cell * .06, cell * .36 * (1 - ease.out3(k)), { col: tentCol(P, i) }); else drawCross(g, T, x, y, cell * .17, 1 - k); }
      if (v === 2) {
        const bad = chk && chk.bad[i], sc = A && A.v1 === 2 ? ease.back(Math.min(1, k)) : 1;
        let glow = T.dark ? .55 : 0;
        if (clearFx) { const d = clearFx.at[i]; if (d != null) { const f = (t - clearFx.t0 - d) / 900; if (f > 0) { glow = Math.max(glow, f < 1 ? Math.sin(Math.min(1, f * 1.6) * Math.PI / 2) : 1); if (f < 1) busy = true; } else busy = true; } }
        drawTent(g, T, x, y + cell * .06, cell * .36 * sc, { bad, glow, col: tentCol(P, i), mini: cell < 20 });
      } else if (v === 1) drawCross(g, T, x, y, cell * .16 * (A && A.v1 === 1 ? ease.out3(Math.min(1, k)) : 1), 1);
      else if (ax && ax[i]) { g.fillStyle = T.dark ? 'rgba(255,255,255,.34)' : rgb(C.ink, .3); g.beginPath(); g.arc(x, y, Math.max(1.4, cell * .05), 0, 7); g.fill(); }
    }
    counts();
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  // fireflies: little warm lights that rise and fade
  function sparkle(x, y, nn, cols, spread, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .55 * (spread || 1), c: cols[i % cols.length], s: 1.2 + R() * 2, up: cell * (.2 + R() * .4) });
    fx.push({ t0: now() + (delay || 0), dur: 900, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = (1 - f) * .95; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d * .6 - f * p.up, p.s * (1 - f * .4), 0, 7); g.fill(); }); } });
  }
  function ring(x, y, col, dur) { fx.push({ t0: now(), dur: dur || 520, draw: f => { g.strokeStyle = col; g.globalAlpha = 1 - f; g.lineWidth = Math.max(1.5, cell * .05); g.beginPath(); g.ellipse(x, y + cell * .22, cell * (.25 + f * .45), cell * (.1 + f * .18), 0, 0, 7); g.stroke(); } }); }

  // ---------------------------------------------------------- moves
  const stars = () => QE.starCount(st);
  function afterChange(changed, how) {
    chk = QE.check(P, st);
    const S = SND();
    let newly = 0;
    P.units.forEach((u, k) => { if (u.kind !== 'row' && u.kind !== 'col') return; const d = chk.full[k] === 1 && u.cells.some(i => st.m[i] === 2); if (d && !doneU.has(k)) { doneU.add(k); uGlow.set(k, now()); newly++; } else if (!d) doneU.delete(k); });
    if (newly && S && S.isle) S.isle(stars());
    if (changed.some(i => st.m[i] === 2 && chk.bad[i])) { if (S && S.blocked) S.blocked(); hap([8, 30, 8]); }
    if (opts.onMove) opts.onMove(st, { type: how, cells: changed });
    if (QE.done(P, st)) win();
    kick();
  }
  function put(i, v, how) {
    if (!P || cleared || P.block[i] || st.m[i] === v) return false;
    const v0 = st.m[i]; QE.set(P, st, i, v); hintFx = null;
    anim.set(i, { t0: now(), dur: v === 2 ? 320 : 180, v0, v1: v });
    const S = SND(), [x, y] = cxy(i);
    if (v === 2) { if (S && S.plank) S.plank(stars(), P.stars); ring(x, y, T.dark ? 'rgba(255,226,150,.8)' : 'rgba(255,240,190,.95)'); hap(10); }
    else if (v === 1) { if (S && S.tap) S.tap(); hap(3); }
    else if (S && S.unplank) S.unplank(stars(), P.stars);
    afterChange([i], how);
    return true;
  }
  function win() {
    cleared = true; pen = null; hintFx = null;
    const at = new Array(P.N).fill(null); let last = 0; const step = clamp(900 / P.n, 50, 130);
    for (let i = 0; i < P.N; i++) if (st.m[i] === 2) { const d = ((i / P.n) | 0) * step + (i % P.n) * step * .25; at[i] = d; last = Math.max(last, d); }
    clearFx = { t0: now() + 120, at, dur: last + 1800, pr: QE.pairs(P, st.m.map(v => v === 2 ? 1 : 0)) };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 320 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.stars); } catch (e) {}
    at.forEach((d, i) => { if (d == null) return; const [x, y] = cxy(i); setTimeout(() => { if (P !== P0 || !cleared) return; sparkle(x, y, 6, ['#fff6c0', '#ffe07a', '#d8ff9a'], 1.2); kick(); }, 160 + d); });
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 160 + last * .6, dur: 1100, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,255,230,0)'); lg.addColorStop(.5, `rgba(255,248,210,${(.28 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,255,230,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  let lpT = 0;
  function down(x, y, id, btn) {
    if (!P || cleared) return;
    if (hintFx && hintFx.kind === 'wrong') hintFx = null;
    const i = cellAt(x, y); if (i < 0) return;
    if (P.block[i]) { flash.set(i, { t0: now() }); kick(); return; }
    if (btn === 2) { put(i, st.m[i] === 2 ? 0 : 2, 'star'); return; }
    pen = { i, x0: x, y0: y, v0: st.m[i], drag: false, done: [], mode: 0, id };
    clearTimeout(lpT); lpT = setTimeout(() => { if (pen && !pen.drag && pen.i === i) { pen = null; put(i, st.m[i] === 2 ? 0 : 2, 'long'); } }, 480);
  }
  // a drag paints: from a blank or a tent, × on the blanks it crosses; from a ×, the ×s rubbed out (one undo step for the whole drag)
  function paintCell(i) {
    if (i < 0 || P.block[i] || pen.done.some(d => d[0] === i)) return;
    const v = st.m[i], to = pen.mode === 1 ? (v === 0 ? 1 : v) : (v === 1 ? 0 : v); if (to === v) return;
    pen.done.push([i, v]); st.m[i] = to; anim.set(i, { t0: now(), dur: 160, v0: v, v1: to });
    const S = SND(); if (S && S.tap) S.tap(); hap(2);
    chk = QE.check(P, st); kick();
  }
  function move(x, y) {
    if (!pen) return;
    const i = cellAt(x, y);
    if (!pen.drag) { if (i === pen.i || Math.hypot(x - pen.x0, y - pen.y0) < Math.max(8, cell * .3)) return; pen.drag = true; clearTimeout(lpT); pen.mode = pen.v0 === 1 ? 2 : 1; hintFx = null; paintCell(pen.i); }
    const [x0, y0] = pen.last || [pen.x0, pen.y0], d = Math.hypot(x - x0, y - y0), steps = Math.max(1, Math.ceil(d / (cell * .3)));
    for (let s = 1; s <= steps; s++) paintCell(cellAt(x0 + (x - x0) * s / steps, y0 + (y - y0) * s / steps));
    pen.last = [x, y];
  }
  function endDrag(p0) { if (p0.done.length) { st.hist.push(p0.done.slice()); afterChange(p0.done.map(d => d[0]), 'drag'); } }
  function up() {
    clearTimeout(lpT);
    if (!pen) return; const p0 = pen; pen = null;
    if (p0.drag) { endDrag(p0); return; }
    put(p0.i, QE.nextMark(P, st, p0.i, opts.starFirst && opts.starFirst()), 'tap');
  }
  const onDown = ev => { if (ev.button > 0 && ev.button !== 2) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId, ev.button); };
  const onMove = ev => { if (!pen) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = () => up();
  const onCancel = () => { clearTimeout(lpT); if (pen && pen.drag) endDrag(pen); pen = null; kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || QE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; anim.clear(); fx.length = 0; flash.clear(); uGlow.clear(); doneU.clear();
      chk = QE.check(P, st); P.units.forEach((u, k) => { if ((u.kind === 'row' || u.kind === 'col') && chk.full[k] === 1) doneU.add(k); }); layout(); },
    reset() { if (!P) return; const had = []; for (let i = 0; i < P.N; i++) if (st.m[i]) had.push(i); had.forEach((i, k) => anim.set(i, { t0: now() + k * 8, dur: 200, v0: st.m[i], v1: 0 }));
      st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; doneU.clear(); uGlow.clear(); chk = QE.check(P, st);
      const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.stars); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = QE.undo(P, st); if (!h) return false; hintFx = null;
      h.forEach(([i, v0]) => anim.set(i, { t0: now(), dur: 180, v0: -1, v1: v0 }));
      const S = SND(); if (S && S.unplank) S.unplank(stars(), P.stars); chk = QE.check(P, st);
      P.units.forEach((u, k) => { if (u.kind !== 'row' && u.kind !== 'col') return; if (chk.full[k] !== 1) doneU.delete(k); else doneU.add(k); });
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') { flash.set(h.i, { t0: now() }); setTimeout(() => { if (P) { flash.set(h.i, { t0: now() }); kick(); } }, 720); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.meadow; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + G + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    set(i, v) { return put(i, v, 'auto'); },
    select() {},
    hintAt(i, v, cells) { hintFx = i < 0 ? null : { kind: 'step', i, v: v || 2, cells: cells || [] }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1, 0); else if (type === 'move') move(x, y); else up(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    edgeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, r: cell * .4, ox, oy, gut, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf, anim: [...anim.entries()] }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the meadow and its tents
// o: { sol (cell → tent), ink: 0..1 (how much of the answer to show), at: { x, y, w, h, d } (a box of a shared canvas), pad }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.meadow;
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
  if (!o.clear) { g.fillStyle = T.bg; g.fillRect(0, 0, w, h); }
  const pad = o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .08);
  let rad = 0; if (!o.at) { try { rad = parseFloat(getComputedStyle(cv).borderTopLeftRadius) || 0; } catch (e) {} }
  const room = rad >= Math.min(w, h) * .45 ? Math.min(w, h) / Math.SQRT2 - pad : Math.min(w, h) - pad * 2 - rad * .3;
  const c = room / (P.n + .4), x0 = (w - c * P.n) / 2, y0 = (h - c * P.n) / 2;
  if (!(c > .8)) { g.restore(); return; }
  paintMeadow(g, P, T, x0, y0, c, seedOf(P), { mini: c < 14 });
  let sol = o.sol || null; if (!sol && o.ink) { if (!P._sol) P._sol = QE.solve(P); sol = P._sol; }
  const ink = o.ink == null ? 1 : o.ink;
  if (sol) { const list = []; for (let i = 0; i < P.N; i++) if (sol[i]) list.push(i); const m = Math.round(list.length * ink);
    list.slice(0, m).forEach(i => { const x = x0 + (i % P.n + .5) * c, y = y0 + ((i / P.n | 0) + .5) * c; drawTent(g, T, x, y + c * .06, c * .36, { col: tentCol(P, i), mini: c < 16, glow: T.dark ? .55 : 0 }); }); }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.g1, C.leaf[1], C.tents[0][0], C.wood]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.CampBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintMeadow, drawTent, drawCross, drawTree, drawFire, drawSign, PALETTES, palOfStage, palOfDaily, stops, journey, tentCol };
})();
