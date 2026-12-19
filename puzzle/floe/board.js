/* ペンギンすべり — the board: a frozen pond seen from above, closed by a bank of snow. Pale ice with scratches and frost, rocks
   capped with snow, round holes of dark water with a broken rim, little wooden crates bound with rope, and a penguin in a scarf.
   Two canvases: the pond itself (painted when the size or the scene changes: the bank, the ice, the rocks, the snow) and everything
   that moves over it (the holes, the crates, the penguin, the effects), drawn only while something moves.
   Input: tap a cell — the penguin walks there (slides there, ペンギンもすべる); tap a crate — arrows show where it would slide, tap
   one to walk round and shove; drag a crate (or the penguin) one way — the same shove / step; arrow keys / WASD — one step (a shove
   when a crate is in front). An action that comes while one is still moving finishes the old one at once. */
(function () {
'use strict';
const FE = window.FloeEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), out2: t => 1 - (1 - t) * (1 - t), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/* the scenes: the pond's mood, changing every ten stages. ice / ice2: the ice (light, shade); bank: the snow round the pond; rock;
   water / water2: the holes; crate / crate2: the wood; scarf: the penguin's scarf; bg: the page round the board; dark: a night pond */
const SCENES = {
  noon:   { bg: '#eaf4f8', ice: '#d9eef6', ice2: '#b9dcea', bank: '#fbfdff', bankS: '#c9dbe6', rock: '#8d97a0', rock2: '#5f6a74', water: '#1f5f86', water2: '#0f3b5a', crate: '#c98a4e', crate2: '#8e5a2b', rope: '#e9d2a0', scarf: '#e0533d', ink: '#30506a', name: 'noon' },
  dawn:   { bg: '#f7eef2', ice: '#e9eef8', ice2: '#cad6ec', bank: '#fffafb', bankS: '#dccbd6', rock: '#9a8f9a', rock2: '#6a5f6c', water: '#3e5a8c', water2: '#23345a', crate: '#d0925a', crate2: '#93603a', rope: '#f1dcb0', scarf: '#d65a86', ink: '#5a4b66', name: 'dawn' },
  mint:   { bg: '#e8f5f1', ice: '#d6f0ea', ice2: '#b0ddd2', bank: '#fbfffd', bankS: '#c3dcd5', rock: '#86968f', rock2: '#56665f', water: '#1d6a72', water2: '#0d4249', crate: '#c48b52', crate2: '#865a2e', rope: '#ecd7a6', scarf: '#f0a030', ink: '#2f5a55', name: 'mint' },
  dusk:   { bg: '#f6edf0', ice: '#eae6f2', ice2: '#cfc6e0', bank: '#fffafb', bankS: '#ddcfdc', rock: '#9a8a7e', rock2: '#6a5a4e', water: '#4a4a7c', water2: '#2a2a52', crate: '#c9844a', crate2: '#8a5226', rope: '#f2d8a4', scarf: '#3f7fd0', ink: '#6a4a3a', name: 'dusk' },
  snowy:  { bg: '#eceff3', ice: '#e6ebf1', ice2: '#c7d0dc', bank: '#ffffff', bankS: '#cfd6df', rock: '#8a8f97', rock2: '#5a6069', water: '#34506e', water2: '#1d3048', crate: '#be8656', crate2: '#7f5532', rope: '#e6d3ad', scarf: '#5aa055', ink: '#3e4a5a', name: 'snowy' },
  aurora: { bg: '#e3e8f1', ice: '#3b4f72', ice2: '#2a3a58', bank: '#dfe8f4', bankS: '#7f90ad', rock: '#5d6880', rock2: '#3a4258', water: '#0f1f3a', water2: '#060f22', crate: '#b97a46', crate2: '#7a4a22', rope: '#e8cf9a', scarf: '#7ee0b0', ink: '#e8eef8', dark: 1, name: 'aurora' },
};
const SC_ORDER = ['noon', 'mint', 'dawn', 'snowy', 'dusk', 'aurora'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } }
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => hashStr((P.J && P.J.b) || '') >>> 0;

// ------------------------------------------------------------------ the pond (still layer): bank, ice, rocks, snow
// a soft blob around a cell (rocks, snow): a closed wobbly curve
function blob(g, cx, cy, r, R, k, wob) {
  const pts = []; k = k || 9; wob = wob == null ? .16 : wob;
  for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + R() * .3, rr = r * (1 - wob / 2 + R() * wob); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  g.beginPath();
  for (let i = 0; i < k; i++) { const p = pts[i], q = pts[(i + 1) % k], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); }
  const p = pts[0], q = pts[1]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); g.closePath();
}
function paintPond(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const n = P.n, C = colOf[T.name], R = prng(seed + 3), mini = !!o.mini || c < 16;
  const W = c * n, bank = c * (mini ? .16 : .3);
  // the bank of snow round the pond, with its shade
  g.save();
  g.fillStyle = rgb(C.bankS, .55); rrect(g, x0 - bank + c * .04, y0 - bank + c * .09, W + bank * 2, W + bank * 2, bank * 1.4 + c * .2); g.fill();
  g.fillStyle = rgb(C.bank); rrect(g, x0 - bank, y0 - bank, W + bank * 2, W + bank * 2, bank * 1.4 + c * .2); g.fill();
  if (!mini) { g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < n * 6; i++) { const t = R(), side = R.call ? (R() * 4) | 0 : 0, d = bank * (.2 + R() * .6); let x, y;
    if (side === 0) { x = x0 - bank + t * (W + 2 * bank); y = y0 - d; } else if (side === 1) { x = x0 - bank + t * (W + 2 * bank); y = y0 + W + d; } else if (side === 2) { x = x0 - d; y = y0 - bank + t * (W + 2 * bank); } else { x = x0 + W + d; y = y0 - bank + t * (W + 2 * bank); }
    g.beginPath(); g.arc(x, y, c * (.03 + R() * .05), 0, 7); g.fill(); } }
  // the ice: a sheet with a soft light from the top left, then cell by cell a faint tile and some scratches
  const lg = g.createLinearGradient(x0, y0, x0 + W, y0 + W); lg.addColorStop(0, rgb(mix(C.ice, [255, 255, 255], T.dark ? .08 : .35))); lg.addColorStop(.6, rgb(C.ice)); lg.addColorStop(1, rgb(C.ice2));
  g.fillStyle = lg; rrect(g, x0, y0, W, W, c * .22); g.fill();
  g.save(); rrect(g, x0, y0, W, W, c * .22); g.clip();
  // the inner shade along the bank
  g.strokeStyle = rgb(C.ice2, .9); g.lineWidth = c * .16; rrect(g, x0 - c * .02, y0 - c * .02, W + c * .04, W + c * .04, c * .26); g.stroke();
  // the cells: very faint seams so the cells can be counted
  g.strokeStyle = T.dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, c * .025);
  for (let k = 1; k < n; k++) { g.beginPath(); g.moveTo(x0 + k * c, y0); g.lineTo(x0 + k * c, y0 + W); g.moveTo(x0, y0 + k * c); g.lineTo(x0 + W, y0 + k * c); g.stroke(); }
  g.strokeStyle = T.dark ? 'rgba(0,0,0,.12)' : rgb(C.ice2, .35); g.lineWidth = Math.max(.8, c * .012);
  for (let k = 1; k < n; k++) { g.beginPath(); g.moveTo(x0 + k * c + c * .02, y0); g.lineTo(x0 + k * c + c * .02, y0 + W); g.moveTo(x0, y0 + k * c + c * .02); g.lineTo(x0 + W, y0 + k * c + c * .02); g.stroke(); }
  if (!mini) {
    // scratches of skates and frost: thin white strokes
    g.strokeStyle = T.dark ? 'rgba(220,235,255,.16)' : 'rgba(255,255,255,.75)'; g.lineCap = 'round';
    for (let i = 0; i < n * n * .7; i++) { const x = x0 + R() * W, y = y0 + R() * W, a = R() * Math.PI, l = c * (.2 + R() * .55); g.lineWidth = Math.max(.6, c * (.01 + R() * .02));
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + R() * c * .1, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    // a few cracks: darker, branching
    g.strokeStyle = T.dark ? 'rgba(0,0,0,.25)' : rgb(C.ice2, .8);
    for (let i = 0; i < Math.max(1, n / 3); i++) { let x = x0 + R() * W, y = y0 + R() * W, a = R() * 6.28; g.lineWidth = Math.max(.7, c * .018); g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 4; s++) { a += (R() - .5) * 1.2; x += Math.cos(a) * c * .22; y += Math.sin(a) * c * .22; g.lineTo(x, y); } g.stroke(); }
    // glints
    g.fillStyle = T.dark ? 'rgba(200,230,255,.22)' : 'rgba(255,255,255,.9)';
    for (let i = 0; i < n * 2; i++) { const x = x0 + R() * W, y = y0 + R() * W, s = c * (.03 + R() * .04); g.beginPath(); g.moveTo(x - s * 2, y); g.lineTo(x, y - s * .5); g.lineTo(x + s * 2, y); g.lineTo(x, y + s * .5); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * .4, y); g.lineTo(x, y + s * 1.6); g.lineTo(x - s * .4, y); g.closePath(); g.fill(); }
  }
  g.restore();
  // snow patches (ゆき): a soft cushion with a glitter
  for (let i = 0; i < P.N; i++) if (P.c[i] === FE.SNOW) {
    const x = x0 + (i % n + .5) * c, y = y0 + ((i / n | 0) + .5) * c, R2 = prng(seed + i * 7);
    g.fillStyle = rgb(C.bankS, .5); blob(g, x + c * .02, y + c * .05, c * .46, R2, 10, .18); g.fill();
    g.fillStyle = rgb(C.bank); blob(g, x, y, c * .44, R2, 10, .18); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; blob(g, x - c * .1, y - c * .1, c * .2, R2, 7, .3); g.fill();
    if (!mini) { g.fillStyle = rgb(C.ice2, .9); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (R2() - .5) * c * .55, y + (R2() - .5) * c * .55, c * .022, 0, 7); g.fill(); } }
  }
  // the rocks: a stone with a cap of snow, its shade on the ice
  for (let i = 0; i < P.N; i++) if (P.c[i] === FE.ROCK) {
    const x = x0 + (i % n + .5) * c, y = y0 + ((i / n | 0) + .5) * c, R2 = prng(seed + i * 13 + 1);
    g.fillStyle = T.dark ? 'rgba(0,0,0,.35)' : rgb(C.ice2, .9); blob(g, x + c * .06, y + c * .1, c * .45, R2, 9, .14); g.fill();
    const rg = g.createLinearGradient(x - c * .4, y - c * .4, x + c * .4, y + c * .4); rg.addColorStop(0, rgb(mix(C.rock, [255, 255, 255], .15))); rg.addColorStop(1, rgb(C.rock2));
    g.fillStyle = rg; blob(g, x, y, c * .44, R2, 9, .14); g.fill();
    g.strokeStyle = rgb(C.rock2, .6); g.lineWidth = Math.max(1, c * .025); g.stroke();
    // snow on top
    g.fillStyle = rgb(C.bank); blob(g, x - c * .05, y - c * .1, c * .3, R2, 8, .3); g.fill();
    if (!mini) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x - c * .14, y - c * .18, c * .07, 0, 7); g.fill();
      g.strokeStyle = rgb(C.rock2, .45); g.lineWidth = Math.max(.8, c * .02); g.beginPath(); g.moveTo(x + c * .12, y + c * .05); g.lineTo(x + c * .22, y + c * .2); g.stroke(); }
  }
  g.restore();
}

// ------------------------------------------------------------------ the things on the pond (moving layer)
// a hole: dark water in a broken rim of ice; plugged: the top of a crate flush with the ice, frosted
function drawHole(g, T, x, y, c, cap, cap0, seed, o) {
  o = o || {}; const C = colOf[T.name], R = prng(seed);
  if (cap <= 0) { // plugged: planks set in the ice
    g.save(); const s = c * .4;
    g.fillStyle = rgb(mix(C.crate2, C.ice2, .25)); rrect(g, x - s, y - s, s * 2, s * 2, c * .08); g.fill();
    g.fillStyle = rgb(mix(C.crate, C.ice, .3)); for (let k = 0; k < 3; k++) { rrect(g, x - s + c * .05, y - s + c * .05 + k * s * .66, s * 2 - c * .1, s * .56, c * .04); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, c * .03); rrect(g, x - s, y - s, s * 2, s * 2, c * .08); g.stroke();
    if (o.glow) { g.globalAlpha = o.glow; g.fillStyle = '#fff6d8'; rrect(g, x - s, y - s, s * 2, s * 2, c * .08); g.fill(); }
    g.restore(); return;
  }
  g.save();
  // the rim of broken ice, a little lighter than the ice
  g.fillStyle = T.dark ? 'rgba(180,210,255,.18)' : 'rgba(255,255,255,.85)'; blob(g, x, y, c * .47, R, 11, .12); g.fill();
  const r = c * (cap0 === 2 ? .42 : .39);
  const wg = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
  const deep = cap0 === 2 && cap === 2;
  wg.addColorStop(0, rgb(mix(C.water, [255, 255, 255], deep ? .05 : .18))); wg.addColorStop(1, rgb(deep ? mix(C.water2, [0, 0, 0], .35) : C.water2));
  g.fillStyle = wg; blob(g, x, y, r, R, 11, .14); g.fill();
  // ripples and a glint
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, c * .022);
  g.beginPath(); g.arc(x + r * .1, y + r * .15, r * .5, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
  g.beginPath(); g.arc(x - r * .05, y + r * .05, r * .28, Math.PI * 1.15, Math.PI * 1.55); g.stroke();
  // a deep hole: a second ring and two dots; a deep hole with one crate in: the crate under the water
  if (cap0 === 2) {
    if (cap === 1) { g.globalAlpha = .55; g.fillStyle = rgb(C.crate2); rrect(g, x - r * .55, y - r * .5, r * 1.1, r * 1.05, c * .05); g.fill(); g.globalAlpha = 1;
      g.fillStyle = rgb(C.water, .55); blob(g, x, y, r, R, 11, .14); g.fill(); }
    g.strokeStyle = T.dark ? 'rgba(160,190,240,.5)' : 'rgba(255,255,255,.6)'; g.setLineDash([c * .05, c * .05]); g.lineWidth = Math.max(1, c * .025); g.beginPath(); g.arc(x, y, r * .78, 0, 7); g.stroke(); g.setLineDash([]);
    if (!o.mini) { g.fillStyle = '#fff'; for (let k = 0; k < cap; k++) { g.beginPath(); g.arc(x + (k - (cap - 1) / 2) * c * .16, y + r * .55, c * .045, 0, 7); g.fill(); } }
  }
  g.restore();
}
// a crate: four planks, a rope across, a shadow on the ice. a: alpha. stone: a heavy stone block instead
function drawCrate(g, T, x, y, c, o) {
  o = o || {}; const C = colOf[T.name], s = c * .4 * (o.sc || 1);
  g.save(); if (o.a != null) g.globalAlpha = o.a;
  if (o.tilt) { g.translate(x, y); g.rotate(o.tilt); g.translate(-x, -y); }
  g.fillStyle = T.dark ? 'rgba(0,0,0,.35)' : 'rgba(40,70,100,.22)'; rrect(g, x - s + c * .05, y - s + c * .09, s * 2, s * 2, c * .1); g.fill();
  if (o.stone) {
    const sg = g.createLinearGradient(x - s, y - s, x + s, y + s); sg.addColorStop(0, rgb(mix(C.rock, [255, 255, 255], .3))); sg.addColorStop(1, rgb(C.rock2));
    g.fillStyle = sg; rrect(g, x - s, y - s, s * 2, s * 2, c * .16); g.fill();
    g.strokeStyle = rgb(mix(C.rock2, [0, 0, 0], .2)); g.lineWidth = Math.max(1, c * .035); g.stroke();
    // a carved spiral: the heavy one
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, c * .04); g.lineCap = 'round'; g.beginPath();
    for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 3.2, r = s * .1 + k / 30 * s * .55; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke();
    g.restore(); return;
  }
  const wg = g.createLinearGradient(x - s, y - s, x + s, y + s); wg.addColorStop(0, rgb(mix(C.crate, [255, 240, 210], .25))); wg.addColorStop(1, rgb(C.crate));
  g.fillStyle = wg; rrect(g, x - s, y - s, s * 2, s * 2, c * .08); g.fill();
  // planks
  g.strokeStyle = rgb(C.crate2, .75); g.lineWidth = Math.max(1, c * .025);
  for (let k = 1; k < 4; k++) { const yy = y - s + k * s * .5; g.beginPath(); g.moveTo(x - s + c * .04, yy); g.lineTo(x + s - c * .04, yy); g.stroke(); }
  // the frame and nails
  g.strokeStyle = rgb(C.crate2); g.lineWidth = Math.max(1.2, c * .05); rrect(g, x - s, y - s, s * 2, s * 2, c * .08); g.stroke();
  g.fillStyle = rgb(C.crate2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => { g.beginPath(); g.arc(x + u * s * .74, y + v * s * .74, Math.max(.8, c * .025), 0, 7); g.fill(); });
  // the rope across, with a knot
  g.strokeStyle = rgb(C.rope); g.lineWidth = Math.max(1.4, c * .065); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - s * .2, y - s); g.lineTo(x + s * .2, y + s); g.stroke();
  g.fillStyle = rgb(C.rope); g.beginPath(); g.arc(x, y, Math.max(1.5, c * .07), 0, 7); g.fill();
  // a fish painted on the side (the crate holds fish)
  if (c > 22) { g.fillStyle = rgb(C.crate2, .5); g.beginPath(); g.ellipse(x - s * .48, y + s * .38, s * .22, s * .11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - s * .26, y + s * .38); g.lineTo(x - s * .12, y + s * .26); g.lineTo(x - s * .12, y + s * .5); g.closePath(); g.fill(); }
  g.restore();
}
// the penguin: a round body, white belly, orange feet and beak, a scarf in the scene's colour. d: the way it faces; o: { bob, lean, sc, happy }
function drawPenguin(g, T, x, y, c, d, o) {
  o = o || {}; const C = colOf[T.name], s = c * .4 * (o.sc || 1);
  g.save(); g.translate(x, y + (o.bob || 0) * c);
  const fx = d === 0 ? 1 : d === 2 ? -1 : 0, fy = d === 1 ? 1 : d === 3 ? -1 : 0;
  g.translate(fx * (o.lean || 0) * c, fy * (o.lean || 0) * c);
  // shadow
  g.fillStyle = T.dark ? 'rgba(0,0,0,.35)' : 'rgba(40,70,100,.2)'; g.beginPath(); g.ellipse(c * .03, s * .95, s * .78, s * .28, 0, 0, 7); g.fill();
  // feet
  g.fillStyle = '#f0a43a'; [-1, 1].forEach(u => { g.beginPath(); g.ellipse(u * s * .34 + fx * s * .1, s * .86, s * .22, s * .12, 0, 0, 7); g.fill(); });
  // body
  const bg2 = g.createLinearGradient(-s, -s, s, s); bg2.addColorStop(0, '#3c4a5e'); bg2.addColorStop(1, '#1d2533');
  g.fillStyle = bg2; g.beginPath(); g.ellipse(0, 0, s * .82, s * .98, 0, 0, 7); g.fill();
  // flippers
  g.fillStyle = '#243042'; [-1, 1].forEach(u => { g.save(); g.translate(u * s * .78, s * .1); g.rotate(u * (.35 + (o.flap || 0))); g.beginPath(); g.ellipse(0, 0, s * .16, s * .42, 0, 0, 7); g.fill(); g.restore(); });
  // the belly (shows when it faces down / sideways; a sliver when it faces up)
  g.fillStyle = '#fbfaf5';
  if (fy < 0) { g.globalAlpha = .0; }
  g.beginPath(); g.ellipse(fx * s * .12, s * .15, s * .56, s * .72, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  // the face
  if (fy >= 0) {
    const ex = fx * s * .18, ey = -s * .38;
    g.fillStyle = '#fbfaf5'; g.beginPath(); g.ellipse(ex, ey + s * .06, s * .5, s * .36, 0, 0, 7); g.fill();
    g.fillStyle = '#1d2533';
    if (o.happy) { g.lineWidth = Math.max(1, c * .03); g.strokeStyle = '#1d2533'; g.lineCap = 'round'; [-1, 1].forEach(u => { g.beginPath(); g.arc(ex + u * s * .2, ey + s * .02, s * .08, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); }
    else [-1, 1].forEach(u => { if (fx && u === -fx) return; g.beginPath(); g.arc(ex + u * s * .2, ey, s * .075, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + u * s * .2 + s * .025, ey - s * .025, s * .025, 0, 7); g.fill(); g.fillStyle = '#1d2533'; });
    // cheeks
    g.fillStyle = 'rgba(240,130,130,.45)'; [-1, 1].forEach(u => { if (fx && u === -fx) return; g.beginPath(); g.ellipse(ex + u * s * .33, ey + s * .16, s * .09, s * .05, 0, 0, 7); g.fill(); });
    // beak
    g.fillStyle = '#f0a43a'; g.beginPath(); g.moveTo(ex + fx * s * .22 - s * .09, ey + s * .1); g.lineTo(ex + fx * s * .22 + s * .09, ey + s * .1); g.lineTo(ex + fx * s * .42, ey + s * .2); g.closePath(); g.fill();
  } else {
    // from behind: the back of the head
    g.fillStyle = '#2c384a'; g.beginPath(); g.ellipse(0, -s * .38, s * .52, s * .4, 0, 0, 7); g.fill();
  }
  // the scarf, its ends flying back
  g.fillStyle = rgb(C.scarf); g.beginPath(); g.ellipse(0, -s * .08, s * .62, s * .14, 0, 0, 7); g.fill();
  g.strokeStyle = rgb(mix(C.scarf, [0, 0, 0], .2)); g.lineWidth = Math.max(.8, c * .02); g.beginPath(); g.moveTo(-s * .3, -s * .1); g.lineTo(-s * .3, 0); g.moveTo(s * .3, -s * .1); g.lineTo(s * .3, 0); g.stroke();
  g.fillStyle = rgb(C.scarf); g.save(); g.translate(-fx * s * .4 + (fx ? 0 : s * .35), -s * .02); g.rotate(-fx * .5 + (o.wind || 0)); rrect(g, -s * .1, 0, s * .2, s * .5, s * .06); g.fill(); g.restore();
  g.restore();
}
// an arrow on the ice: where a shove would send a crate
function arrowPath(g, x1, y1, x2, y2, w) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(w * 2.4, L * .45);
  g.save(); g.translate(x1, y1); g.rotate(a);
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L - h, -w / 2); g.lineTo(L - h, -w * 1.25); g.lineTo(L, 0); g.lineTo(L - h, w * 1.25); g.lineTo(L - h, w / 2); g.lineTo(0, w / 2); g.closePath();
  g.restore();
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.noon, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, sel = -1, face = 1;
  const fx = [], flash = new Map(), plugAt = new Map();
  let anim = null;   // the running action: { t0, steps: [{ kind, … , t0, dur }], dur, end: state snapshot to draw after }
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const BM = .62;   // the bank round the pond (both sides together, in cells)
  const spd = () => opts.fast && opts.fast() ? .55 : 1;   // 設定「動きを速く」
  const shoveMs = r => 150 + (r.path.length - 1) * 62;
  let walkMs = 0;   // how long the walk before the shove being shown takes (the splash and the clear wait for it)

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  const fitCell = (p, aw, ah, cap) => Math.min(aw / (p.n + BM), ah / (p.n + BM), cap || 1e9);
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height;
    if (!P || W < 24 || H < 24) { if (window.__dbg) window.__dbg('layout skip ' + W + 'x' + H + ' ' + !!P); if (P && !opts.mini && (layout.tries = (layout.tries || 0) + 1) < 60) requestAnimationFrame(() => layout()); return; }
    layout.tries = 0;
    layout.n = (layout.n || 0) + 1;
    let top = 0, bot = 0, pad;
    if (!opts.mini && opts.frame && opts.frame() && fixOn) { top = Math.min(fixTop, H * .3); pad = 2; cell = fitCell(P, W - pad * 2, H - top - pad * 2, fixCap || 1e9); }
    else {
      const top0 = opts.topGap ? (+opts.topGap() || 0) : 0; pad = opts.mini ? Math.max(6, Math.min(W, H) * .04) : clamp(Math.min(W, H) * .025, 4, 22);
      bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0); top = Math.max(pad, top0);
      cell = fitCell(P, W - pad * 2, H - top - bot, opts.mini ? (opts.cellMax || 64) : W > 900 ? 84 : 70);
      if (top0 > pad && opts.topGapW && H < 520 && W > H * 1.3) { const c2 = fitCell(P, W - pad * 2, H - pad - bot, W > 900 ? 84 : 70); if (c2 > cell * 1.05) { cell = c2; top = pad; } }
    }
    const full = cell * P.n;
    ox = Math.round((W - full) / 2); oy = Math.round(top + (H - top - bot - full) / 2);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintPond(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini });
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- the action being shown
  // An action (a walk, a slide, a shove, an undo) is applied to the state at once; what is drawn while it moves comes from its steps:
  //   { k: 'walk', path: [cells], from }            the penguin walks (each cell ~95 ms; a slide of the penguin is one smooth glide)
  //   { k: 'shove', p, d, r, from }                  the penguin leans, the crate slides along r.path (and falls in r.fell)
  // While it runs the drawing uses `view` (where things are on screen) instead of the state.
  let view = null;
  function snap() { return { pen: st.pen, blk: Int8Array.from(st.blk), cap: Int8Array.from(st.cap) }; }
  function finishAnim() { if (!anim) return; const a = anim; anim = null; view = null; if (a.done) a.done(); }
  function play(steps, before, done) {
    finishAnim();
    let t = now() + 10; const S = [], k = spd();
    for (const s of steps) {
      if (s.k === 'walk') { const dur = (P.ps ? Math.min(520, 120 + s.cells * 40) : Math.max(1, s.path.length) * 95) * k; S.push(Object.assign({ t0: t, dur }, s)); t += dur; }
      else if (s.k === 'shove') { const dur = shoveMs(s.r) * k; S.push(Object.assign({ t0: t, dur }, s)); t += dur + (s.r.fell >= 0 ? 180 : 30) * k; }
    }
    anim = { steps: S, t1: t, done, before };
    view = before;
    loop();
  }
  // where the penguin and the crates are at time t (and the effects that start)
  function frameView(t) {
    const a = anim; if (!a) return null;
    if (t >= a.t1) { finishAnim(); return null; }
    const V = { pen: a.before.pen, penXY: null, face, blk: Int8Array.from(a.before.blk), cap: Int8Array.from(a.before.cap), moving: null, lean: 0, bob: 0 };
    for (const s of a.steps) {
      if (t < s.t0) break;
      const f = Math.min(1, (t - s.t0) / s.dur);
      if (s.k === 'walk') {
        const path = [V.pen].concat(s.path);
        if (f >= 1) { V.pen = s.path[s.path.length - 1]; V.penXY = null; const lp = path.length > 1 ? dirOf(path[path.length - 2], path[path.length - 1]) : -1; if (lp >= 0) V.face = lp; continue; }
        if (P.ps) { // one glide per slide end (the path is the slide ends)
          const segs = path.length - 1, u = ease.inout(f) * segs, k = Math.min(segs - 1, Math.floor(u)), e = u - k;
          const [x1, y1] = cxy(path[k]), [x2, y2] = cxy(path[k + 1]); V.penXY = [x1 + (x2 - x1) * e, y1 + (y2 - y1) * e]; V.face = dirOf(path[k], path[k + 1]); V.bob = 0;
        } else {
          const segs = path.length - 1, u = f * segs, k = Math.min(segs - 1, Math.floor(u)), e = u - k;
          const [x1, y1] = cxy(path[k]), [x2, y2] = cxy(path[k + 1]); V.penXY = [x1 + (x2 - x1) * e, y1 + (y2 - y1) * e]; V.face = dirOf(path[k], path[k + 1]); V.bob = -Math.abs(Math.sin(e * Math.PI)) * .06;
        }
        return V;
      }
      if (s.k === 'shove') {
        V.pen = s.from; V.face = s.d; V.penXY = null;
        const lean0 = Math.min(1, (t - s.t0) / 130), push = clamp((t - s.t0 - 110) / (s.dur - 110), 0, 1);
        V.lean = Math.sin(lean0 * Math.PI) * .12;
        const p = s.p, path = s.r.path, kind = s.r.kind;
        if (f >= 1 && t >= s.t0 + s.dur) { V.blk[p] = 0; if (s.r.fell >= 0) V.cap[s.r.fell]--; else V.blk[s.r.to] = kind; continue; }
        V.blk[p] = 0;
        const segs = path.length - 1, e = (kind === FE.STONE ? ease.out2(push) : ease.out3(push)) * segs, k = Math.min(segs - 1, Math.floor(e)), u = e - k;
        const [x1, y1] = cxy(path[k]), [x2, y2] = cxy(path[k + 1]);
        V.moving = { x: x1 + (x2 - x1) * u, y: y1 + (y2 - y1) * u, kind, d: s.d, speed: push < 1 ? (1 - push) : 0, fall: s.r.fell >= 0 && k === segs - 1 ? u : 0, sink: s.r.fell >= 0 };
        return V;
      }
    }
    return V;
  }
  const dirOf = (a, b) => { const d = b - a; if (d === 1) return 0; if (d === -1) return 2; if (d > 0) return 1; return 3; };

  // ---------------------------------------------------------- drawing
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    const V = anim ? frameView(t) : null; if (anim) busy = true;
    const blk = V ? V.blk : st.blk, cap = V ? V.cap : st.cap;
    // the holes
    for (const h of P.holes) { const [x, y] = cxy(h); let glow = 0; const pa = plugAt.get(h); if (pa) { const f = (t - pa) / 700; if (f >= 1) plugAt.delete(h); else { glow = (1 - f) * .6; busy = true; } }
      drawHole(g, T, x, y, cell, cap[h], P.cap0[h], seedOf(P) + h * 31, { glow, mini: cell < 18 }); }
    // the hint: the crate and the arrow of the next shove, and the spot to stand on
    if (hintFx && hintFx.kind === 'step' && !V) {
      const ph = (t % 1400) / 1400, a = .55 + .35 * Math.sin(ph * Math.PI * 2); busy = true;
      const r = FE.shoveResult(P, st, hintFx.p, hintFx.d);
      const [fx0, fy0] = cxy(hintFx.from); g.save(); g.strokeStyle = `rgba(255,190,60,${a.toFixed(3)})`; g.lineWidth = Math.max(2, cell * .07); g.setLineDash([cell * .12, cell * .08]);
      g.beginPath(); g.arc(fx0, fy0, cell * .36, 0, 7); g.stroke(); g.setLineDash([]); g.restore();
      if (r) { const [x1, y1] = cxy(hintFx.p), [x2, y2] = cxy(r.to); g.save(); g.fillStyle = `rgba(255,190,60,${(a * .55).toFixed(3)})`; arrowPath(g, x1, y1, x2, y2, cell * .18); g.fill(); g.restore(); }
    }
    if (hintFx && hintFx.kind === 'wrong') { busy = true; }
    // the crates
    for (let i = 0; i < P.N; i++) {
      if (!blk[i]) continue; const [x, y] = cxy(i);
      const fl = flash.get(i); let tilt = 0; if (fl) { const f = (t - fl.t0) / 500; if (f >= 1) flash.delete(i); else { busy = true; tilt = Math.sin(f * Math.PI * 6) * .08 * (1 - f); } }
      drawCrate(g, T, x, y, cell, { stone: blk[i] === FE.STONE, tilt, a: sel >= 0 && sel !== i && !V ? .92 : 1 });
      if (sel === i && !V) { g.save(); g.strokeStyle = 'rgba(255,210,90,.95)'; g.lineWidth = Math.max(2, cell * .06); rrect(g, x - cell * .46, y - cell * .46, cell * .92, cell * .92, cell * .14); g.stroke(); g.restore(); }
    }
    if (V && V.moving) { const m = V.moving;
      // the trail on the ice behind a sliding crate
      if (m.speed > 0 && m.kind !== FE.STONE) { g.save(); g.strokeStyle = T.dark ? 'rgba(200,230,255,.25)' : 'rgba(255,255,255,.8)'; g.lineWidth = cell * .06; g.lineCap = 'round'; const bx = -DX[m.d] * cell * .5 * (.4 + m.speed), by = -DY[m.d] * cell * .5 * (.4 + m.speed);
        [-.22, .22].forEach(o => { const ox2 = DY[m.d] * o * cell, oy2 = DX[m.d] * o * cell; g.globalAlpha = .6 * m.speed + .2; g.beginPath(); g.moveTo(m.x + ox2 - DX[m.d] * cell * .35, m.y + oy2 - DY[m.d] * cell * .35); g.lineTo(m.x + ox2 + bx - DX[m.d] * cell * .35, m.y + oy2 + by - DY[m.d] * cell * .35); g.stroke(); }); g.restore(); }
      const sc = m.fall ? 1 - m.fall * .3 : 1, a = m.fall ? 1 - m.fall * .6 : 1;
      drawCrate(g, T, m.x, m.y, cell, { stone: m.kind === FE.STONE, sc, a });
    }
    // the shove arrows of a selected crate
    if (sel >= 0 && !V && st.blk[sel]) {
      const R = FE.reachOf(P, st); busy = true; const ph = (t % 1600) / 1600;
      for (let d = 0; d < 4; d++) { const r = FE.shoveResult(P, st, sel, d); if (!r) continue; const ok = !!R[r.from];
        const [x1, y1] = cxy(sel), [x2, y2] = cxy(r.to);
        g.save(); g.globalAlpha = ok ? .75 + .2 * Math.sin(ph * Math.PI * 2) : .3;
        g.fillStyle = ok ? (r.fell >= 0 ? '#ffcf5a' : '#ffffff') : '#b9c6d2'; g.strokeStyle = ok ? 'rgba(160,110,20,.8)' : 'rgba(80,100,120,.4)'; g.lineWidth = Math.max(1, cell * .025);
        const sx = x1 + DX[d] * cell * .42, sy = y1 + DY[d] * cell * .42; arrowPath(g, sx, sy, x2 + DX[d] * (r.fell >= 0 ? 0 : cell * .1), y2 + DY[d] * (r.fell >= 0 ? 0 : cell * .1), cell * .14); g.fill(); g.stroke();
        // the ghost of the crate where it would stop
        if (ok && r.fell < 0) drawCrate(g, T, x2, y2, cell, { a: .32, stone: r.kind === FE.STONE });
        g.restore(); }
    }
    // the penguin
    { const pc = V ? V.pen : st.pen; let [x, y] = V && V.penXY ? V.penXY : cxy(pc); const d = V ? V.face : face;
      let happy = false, bob = V ? V.bob : 0, flap = 0;
      if (clearFx) { const f = (t - clearFx.t0) / clearFx.dur; if (f < 1) { busy = true; happy = true; bob = -Math.abs(Math.sin(f * Math.PI * 5)) * .14; flap = Math.sin(f * Math.PI * 10) * .4; } else happy = true; }
      drawPenguin(g, T, x, y, cell, d, { lean: V ? V.lean : 0, bob, happy, flap }); }
    // the wrong hint: a soft red ring round the whole pond
    if (hintFx && hintFx.kind === 'wrong') { const f = ((t - hintFx.t0) % 900) / 900; g.save(); g.strokeStyle = `rgba(226,82,70,${(.5 * (1 - f)).toFixed(3)})`; g.lineWidth = cell * .1; rrect(g, ox - cell * .1, oy - cell * .1, cell * (n + .2), cell * (n + .2), cell * .3); g.stroke(); g.restore(); if (t - hintFx.t0 > 2600) hintFx = null; }
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function splash(i, delay) {
    const [x, y] = cxy(i), R = Math.random, parts = []; for (let k = 0; k < 12; k++) parts.push({ a: R() * 6.28, v: (.4 + R()) * cell * .5, s: cell * (.03 + R() * .04) });
    fx.push({ t0: now() + (delay || 0), dur: 650, draw: f => { g.fillStyle = T.dark ? 'rgba(190,220,255,.9)' : 'rgba(255,255,255,.95)'; parts.forEach(p => { const d = ease.out3(f) * p.v; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d - Math.sin(f * Math.PI) * cell * .25, p.s * (1 - f * .4), 0, 7); g.fill(); });
      g.globalAlpha = (1 - f) * .7; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, cell * .05); g.beginPath(); g.arc(x, y, cell * (.2 + f * .4), 0, 7); g.stroke(); } });
  }
  function bump(i, d) {   // a crate or the edge that does not move: a little shake and a puff
    const [x, y] = cxy(i); fx.push({ t0: now(), dur: 380, draw: f => { g.globalAlpha = (1 - f) * .6; g.fillStyle = T.dark ? '#cfe0ff' : '#ffffff'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(x + DX[d] * cell * .5 + DY[d] * k * cell * .2, y + DY[d] * cell * .5 + DX[d] * k * cell * .2, cell * .05 * (1 + f), 0, 7); g.fill(); } } });
  }

  // ---------------------------------------------------------- actions
  function emit(type, extra) { if (opts.onMove) opts.onMove(st, Object.assign({ type }, extra || {})); }
  function afterShove(r) {
    const S = SND(), k = spd(), w0 = walkMs;
    if (r.fell >= 0) { const delay = w0 + shoveMs(r) * k; setTimeout(() => { if (!P) return; plugAt.set(r.fell, now()); splash(r.fell); if (S && S.splash) S.splash(P.K - FE.holesLeft(P, st), P.K); hap(12); kick(); }, delay); }
    else setTimeout(() => { if (!P) return; if (S && S.thud) S.thud(r.kind === FE.STONE); }, w0 + shoveMs(r) * k);
    setTimeout(() => { if (P && S && S.slide) S.slide(r.path.length - 1, r.kind === FE.STONE); }, w0 + 110 * k);
    hap(6);
    emit('shove', { r });
    if (FE.done(P, st)) { const delay = w0 + shoveMs(r) * k + 260; setTimeout(win, delay); }
  }
  // walk to t (the path the engine finds), then maybe shove the crate p in d
  function act(t, p, d) {
    if (!P || cleared) return false;
    finishAnim(); hintFx = hintFx && hintFx.kind === 'step' ? hintFx : null;
    const before = snap(), steps = [];
    if (t != null && t !== st.pen) { const path = FE.walkPath(P, st, t); if (!path) return false; steps.push({ k: 'walk', path, cells: path.length }); }
    if (p != null) {
      const from = P.nx[p * 4 + ((d + 2) & 3)];
      if (t == null && from !== st.pen) { const path = FE.walkPath(P, st, from); if (!path) return false; steps.push({ k: 'walk', path, cells: path.length }); }
      // apply: walk then shove
      const last = steps.length ? steps[steps.length - 1].path : null; if (last) st.pen = last[last.length - 1];
      const r = FE.shove(P, st, p, d, false); if (!r) { st.pen = before.pen; return false; }
      steps.push({ k: 'shove', p, d, r, from });
      hintFx = null; sel = -1; face = d;
      walkMs = steps.length > 1 ? (P.ps ? Math.min(520, 120 + steps[0].cells * 40) : steps[0].path.length * 95) * spd() + 10 : 10;
      play(steps, before, null);
      afterShove(r);
      return true;
    }
    if (!steps.length) return false;
    const path = steps[0].path; st.pen = path[path.length - 1];
    face = path.length > 1 ? dirOf(path[path.length - 2], path[path.length - 1]) : dirOf(before.pen, path[0]);
    play(steps, before, null);
    const S = SND(); if (S && S.step) S.step(path.length);
    emit('walk');
    return true;
  }
  // one step one way (keys, a swipe on the ice): a walk, a slide, or a shove of the crate in front
  function stepDir(d) {
    if (!P || cleared) return false;
    finishAnim();
    const j = P.nx[st.pen * 4 + d];
    if (j >= 0 && st.blk[j]) {
      const r = FE.shoveResult(P, st, j, d);
      if (!r) { face = d; flash.set(j, { t0: now() }); bump(j, d); const S = SND(); if (S && S.blocked) S.blocked(); hap([6, 30, 6]); kick(); return false; }
      return act(null, j, d);
    }
    if (j < 0 || !FE.free(P, st, j)) { face = d; kick(); return false; }
    const e = P.ps ? FE.slideEnd(P, st, st.pen, d) : j;
    return act(e, null, null);
  }
  function win() {
    if (cleared || !P) return;
    cleared = true; pen = null; hintFx = null; sel = -1;
    clearFx = { t0: now() + 60, dur: 1600 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, 700);
    try { const S = SND(); if (S && S.clear) S.clear(P.K); } catch (e) {}
    P.holes.forEach((h, k) => setTimeout(() => { if (P !== P0 || !cleared) return; plugAt.set(h, now()); const [x, y] = cxy(h); sparkle(x, y); kick(); }, 120 + k * 120));
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 200, dur: 1100, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, `rgba(255,255,255,${(.35 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }
  function sparkle(x, y) {
    const R = Math.random, parts = []; for (let i = 0; i < 8; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .55, s: 1.4 + R() * 2.2, c: ['#fff6d0', '#ffd75a', '#ffffff', '#bfe8ff'][i % 4] });
    fx.push({ t0: now(), dur: 700, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, p.s * (1 - f * .5), 0, 7); g.fill(); }); } });
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  // an arrow of the selected crate under a point: the direction, or -1
  function arrowAt(x, y) {
    if (sel < 0 || !st.blk[sel]) return -1;
    const [cx, cy] = cxy(sel); let best = -1, bd = 1e9;
    for (let d = 0; d < 4; d++) { const r = FE.shoveResult(P, st, sel, d); if (!r) continue; const [x2, y2] = cxy(r.to);
      // the segment from the crate's side to where it stops, widened
      const sx = cx + DX[d] * cell * .4, sy = cy + DY[d] * cell * .4, ex = x2, ey = y2, L2 = (ex - sx) ** 2 + (ey - sy) ** 2;
      let u = L2 ? ((x - sx) * (ex - sx) + (y - sy) * (ey - sy)) / L2 : 0; u = clamp(u, 0, 1);
      const dd = Math.hypot(x - (sx + (ex - sx) * u), y - (sy + (ey - sy) * u)); if (dd < cell * .42 && dd < bd) { bd = dd; best = d; } }
    return best;
  }
  function down(x, y, id, btn) {
    if (!P || cleared || opts.passive) return;
    if (hintFx && hintFx.kind === 'wrong') hintFx = null;
    pen = { x0: x, y0: y, i: cellAt(x, y), id, drag: false, t0: now() };
  }
  function move(x, y) {
    if (!pen || pen.drag) return;
    const dx = x - pen.x0, dy = y - pen.y0;
    if (Math.hypot(dx, dy) < Math.max(14, cell * .35)) return;
    pen.drag = true;
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    const i = pen.i;
    // a drag on a crate: shove it that way (the penguin walks round to it); on the penguin or the ice: a step that way
    if (i >= 0 && st.blk[i]) {
      const r = FE.shoveResult(P, st, i, d); const R = FE.reachOf(P, st);
      if (r && R[r.from]) { act(null, i, d); }
      else { flash.set(i, { t0: now() }); const S = SND(); if (S && S.blocked) S.blocked(); hap([6, 30, 6]); if (opts.onMove) opts.onMove(st, { type: 'cant', i, d, why: r ? 'reach' : 'stuck' }); kick(); }
    } else stepDir(d);
    sel = -1;
  }
  function tap(i, x, y) {
    if (i < 0) { sel = -1; kick(); return; }
    const ad = arrowAt(x, y);
    if (ad >= 0) { const r = FE.shoveResult(P, st, sel, ad), R = FE.reachOf(P, st);
      if (r && R[r.from]) { act(null, sel, ad); return; }
      flash.set(sel, { t0: now() }); if (opts.onMove) opts.onMove(st, { type: 'cant', i: sel, d: ad, why: 'reach' }); kick(); return; }
    if (st.blk[i]) {
      if (sel === i) { sel = -1; kick(); return; }
      // 設定「1方向なら1タップで押す」: a crate with only one shove open goes at once
      if (opts.oneTap && opts.oneTap()) { const R = FE.reachOf(P, st), ways = []; for (let d = 0; d < 4; d++) { const r = FE.shoveResult(P, st, i, d); if (r && R[r.from]) ways.push(d); } if (ways.length === 1) { act(null, i, ways[0]); return; } }
      sel = i; const S = SND(); if (S && S.tap) S.tap(); hap(3);
      if (opts.onMove) opts.onMove(st, { type: 'select', i }); kick(); return;
    }
    sel = -1;
    if (i === st.pen) { kick(); return; }
    if (FE.free(P, st, i)) { if (!act(i, null, null)) { flash.set(-1, { t0: now() }); if (opts.onMove) opts.onMove(st, { type: 'cant', i, why: 'walk' }); } kick(); return; }
    kick();
  }
  function up(x, y) {
    if (!pen) return; const p0 = pen; pen = null;
    if (p0.drag) return;
    tap(p0.i, x == null ? p0.x0 : x, y == null ? p0.y0 : y);
  }
  const onDown = ev => { if (ev.button > 0) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId, ev.button); };
  const onMoveP = ev => { if (!pen) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = ev => { const [x, y] = loc(ev); up(x, y); };
  const onCancel = () => { pen = null; kick(); };
  const KEYS = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3, d: 0, s: 1, a: 2, w: 3, D: 0, S: 1, A: 2, W: 3 };
  const onKey = ev => {
    if (!opts.keys || !opts.keys() || !P || cleared || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const tg = ev.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    const d = KEYS[ev.key]; if (d == null) return;
    ev.preventDefault(); sel = -1; stepDir(document.documentElement.dir === 'rtl' ? d : d);
  };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMoveP); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  if (opts.keys) addEventListener('keydown', onKey);
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { finishAnim(); P = p; st = s || FE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; sel = -1; fx.length = 0; flash.clear(); plugAt.clear(); face = 1; layout(); },
    reset() { if (!P) return; finishAnim(); const had = st.hist.length || st.pen !== P.pen0; st = FE.newState(P); cleared = false; clearFx = null; hintFx = null; sel = -1; face = 1;
      const S = SND(); if (S && S.back && had) S.back(0, 1); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; finishAnim(); const h = FE.undo(P, st); if (!h) return false; hintFx = null; sel = -1;
      const S = SND(); if (S && S.back) S.back(st.hist.length, Math.max(1, P.o || 1)); fx.push({ t0: now(), dur: 260, draw: f => { g.globalAlpha = (1 - f) * .35; g.fillStyle = '#ffffff'; g.fillRect(ox, oy, cell * P.n, cell * P.n); } });
      if (opts.onMove) opts.onMove(st, { type: 'back' }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') hintFx = { kind: 'wrong', t0: now() };
      else if (h.kind === 'step') { hintFx = { kind: 'step', p: h.p, d: h.d, from: h.from }; sel = -1; }
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.noon; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMoveP); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); removeEventListener('keydown', onKey); P = null; anim = null; },
    // the rules course / the hero demo: a shove with the walk before it (the penguin goes round on its own)
    demoShove(p, d) { return act(null, p, d); },
    demoWalk(t) { return act(t, null, null); },
    stepDir, select(i) { sel = i; kick(); },
    hintAt(p, d) { if (p < 0) { hintFx = null; kick(); return; } hintFx = { kind: 'step', p, d, from: P.nx[p * 4 + ((d + 2) & 3)] }; kick(); },
    get busy() { return !!anim; },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, ox, oy, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the pond as it starts
// o: { ink: 0..1 (1: the holes plugged — a solved pond), at: { x, y, w, h, d } (a box of a shared canvas), pad, clear }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.noon;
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
  paintPond(g, P, T, x0, y0, c, seedOf(P), { mini: c < 16 });
  const solved = (o.ink || 0) >= 1, xy = i => [x0 + (i % P.n + .5) * c, y0 + ((i / P.n | 0) + .5) * c];
  P.holes.forEach(hh => { const [x, y] = xy(hh); drawHole(g, T, x, y, c, solved ? 0 : P.cap0[hh], P.cap0[hh], seedOf(P) + hh * 31, { mini: c < 18 }); });
  for (let i = 0; i < P.N; i++) if (P.blk0[i]) { const [x, y] = xy(i); drawCrate(g, T, x, y, c, { stone: P.blk0[i] === FE.STONE, a: solved ? .35 : 1 }); }
  if (P.pen0 >= 0 && c >= 7) { const [x, y] = xy(P.pen0); drawPenguin(g, T, x, y, c, 1, { happy: solved }); }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.ice2, C.water, C.crate, C.scarf]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.FloeBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintPond, drawCrate, drawPenguin, drawHole, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
