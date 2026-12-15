/* SKY PINBALL — the picture: the sky, the floating island and the table on it, in perspective. claude/bitbox-sky-spec.md §5.
   Made once for each isle (bake): the sky and cloud sea (bg), the island and the table seen through the camera
   (base: the playfield painted top-down and laid into perspective a screen row at a time, then the walls, posts, rails,
   lane guides, the windmill's tower, trees and houses standing up from it), one small picture for each lamp as it
   looks lit (lamps), the ramp and the wire return as a layer of their own (they pass over the ball), and the moving
   parts as frames (flippers at 16 angles, the bumpers lit and unlit, the drop targets, the windmill's sails turning,
   the airship, the plunger, the ball at every size it can be on the screen).
   A frame is then: bg, base, the lamps that are on, the moving parts and balls far to near, the ramp layer, the balls
   on the ramp, the sails and the airship, effects. All drawImage at whole dots: a frame costs a few milliseconds. */
(function () {
'use strict';
const A = window.SkyArt, T = window.SkyTable, { SP, H, V, proj } = A;
const SW = 640, SH = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TW = T.build();   // the table (geometry only)

/* =====================================================================================================
   the five isles: colours, the playfield's paint, the bumpers' kind, what stands on the island
   ===================================================================================================== */
const THEMES = [
  { key: 'meadow', name: 'BLOOM MEADOW', time: 'morning',
    sky: ['#6fb4ff', '#9fd0ff', '#d8ecff'], sea: ['sea1', 'sea2', 'sea3', 'cl2', 'cl3'],
    gr: ['gr1', 'gr2', 'gr3', 'gr4'], pf: ['gr2', 'gr3', 'gr4', 'cream'], path: 'cream2', acc: 'red2', bump: 'cloud', mill: ['wd2', 'cream', 'red2'],
    deco: 'meadow' },
  { key: 'market', name: 'BALLOON BAZAAR', time: 'noon',
    sky: ['#5aa8ff', '#8cc8ff', '#cfe8ff'], sea: ['sea1', 'sea2', 'sea3', 'cl2', 'cl3'],
    gr: ['gr1', 'gr2', 'gr3', 'gr4'], pf: ['or1', 'or2', 'or3', 'cream'], path: 'cream', acc: 'te2', bump: 'balloon', mill: ['wd3', 'cream', 'te2'],
    deco: 'market' },
  { key: 'storm', name: 'THUNDER PEAKS', time: 'storm',
    sky: ['#2a3466', '#3e4a80', '#6a74a4'], sea: ['ni2', 'st1', 'st2', 'st3', 'cl1'],
    gr: ['gr0', 'gr1', 'te1', 'gr2'], pf: ['st1', 'st2', 'st3', 'cy3'], path: 'st4', acc: 'ye2', bump: 'storm', mill: ['st2', 'st4', 'ye2'],
    deco: 'storm' },
  { key: 'harbor', name: 'SUNSET HARBOR', time: 'sunset',
    sky: ['#5a3a8a', '#e86a6a', '#ffbe7a'], sea: ['pu2', 'pk1', 'ss1', 'ss2', 'ss3'],
    gr: ['gr0', 'gr1', 'gr2', 'gr3'], pf: ['wd2', 'wd3', 'wd4', 'cream'], path: 'wd5', acc: 'pk2', bump: 'lantern', mill: ['wd1', 'cream2', 'red2'],
    deco: 'harbor' },
  { key: 'star', name: 'STARLIGHT LIGHTHOUSE', time: 'night',
    sky: ['#070a24', '#141c48', '#2a3468'], sea: ['ni0', 'ni1', 'ni2', 'bl1', 'bl2'],
    gr: ['ni1', 'gr0', 'gr1', 'te1'], pf: ['ni1', 'ni2', 'bl1', 'cy3'], path: 'bl2', acc: 'ye3', bump: 'star', mill: ['pu2', 'cy4', 'cy2'],
    deco: 'star' },
];

/* =====================================================================================================
   the lamps (the playfield's inserts): where, what shape, what colour. The rules turn them on by id
   ===================================================================================================== */
const LAMPS = [];
const lamp = (id, x, y, o) => LAMPS.push(Object.assign({ id, x, y, sh: 'circ', r: 7, c: 'ye', a: 0 }, o));
{
  const L = TW.lamps;
  L.lanes.forEach((p, i) => lamp('lane' + i, p[0], p[1], { r: 6, c: 'ye' }));
  TW.drops.forEach((t, i) => lamp('drop' + i, t.cx + t.n[0] * 24, t.cy + t.n[1] * 24, { sh: 'tri', r: 9, c: 'red', a: Math.atan2(t.n[1], t.n[0]) + Math.PI, ch: 'SKY'[i] }));
  lamp('ramp0', 223, 334, { sh: 'arrow', r: 12, c: 'cy', a: Math.PI / 2 });
  lamp('ramp1', 223, 306, { sh: 'arrow', r: 10, c: 'cy', a: Math.PI / 2 });
  lamp('lock', 223, 280, { sh: 'rect', r: 9, c: 'or', ch: 'L' });
  lamp('jackpot', 223, 256, { sh: 'star', r: 11, c: 'pk' });
  lamp('orbL0', 50, 330, { sh: 'arrow', r: 10, c: 'mn', a: 1.85 });
  lamp('orbL1', 46, 306, { sh: 'arrow', r: 8, c: 'mn', a: 1.85 });
  lamp('orbR0', 282, 330, { sh: 'arrow', r: 10, c: 'cy', a: 1.29 });
  lamp('orbR1', 286, 306, { sh: 'arrow', r: 8, c: 'cy', a: 1.29 });
  lamp('saucer', 262, 418, { sh: 'circ', r: 7, c: 'pu' });
  lamp('kickL', 19, 96, { sh: 'arrow', r: 8, c: 'red', a: Math.PI / 2 });
  lamp('kickR', 313, 96, { sh: 'arrow', r: 8, c: 'red', a: Math.PI / 2 });
  ['2', '3', '4', '5', '6'].forEach((n, i) => { const a = Math.PI * (0.82 - i * 0.16); lamp('bx' + i, 166 + Math.cos(a) * 44, 128 + Math.sin(a) * 36, { r: 6, c: 'ye', ch: n }); });
  lamp('save', 166, 104, { sh: 'rect', r: 8, c: 'red', w: 26 });
  lamp('goal0', 118, 232, { r: 11, c: 'red', ico: 'sky' });
  lamp('goal1', 166, 250, { r: 11, c: 'mn', ico: 'mill' });
  lamp('goal2', 214, 232, { r: 11, c: 'cy', ico: 'bridge' });
  lamp('sail', 166, 196, { sh: 'arrow', r: 16, c: 'ye', a: Math.PI / 2 + 0.25 });
  lamp('post', 166, 72, { r: 5, c: 'cy' });
}
const LCOL = { ye: ['ye0', 'ye1', 'ye2', 'ye3'], red: ['red0', 'red1', 'red2', 'red3'], cy: ['cy0', 'cy1', 'cy2', 'cy3'], or: ['or0', 'or1', 'or2', 'or3'], pk: ['pk0', 'pk1', 'pk2', 'pk3'], mn: ['te1', 'mn1', 'mn2', 'mn3'], pu: ['pu1', 'pu2', 'pu3', 'pu4'] };

/* =====================================================================================================
   the playfield, painted top-down (k dots a unit, the far end at the top of the canvas)
   ===================================================================================================== */
const K = 2;
const TEX_W = 360 * K, TEX_H = 720 * K;
function tableXf(g) { g.setTransform(K, 0, 0, -K, 0, 720 * K); }   // table units → texture dots (y up)
function shapePath(g, L, grow) {
  const r = L.r + (grow || 0);
  g.beginPath();
  if (L.sh === 'circ') g.arc(L.x, L.y, r, 0, Math.PI * 2);
  else if (L.sh === 'rect') { const w = (L.w || r * 2) / 2 + (grow || 0), h = r * 0.75; g.rect(L.x - w, L.y - h, w * 2, h * 2); }
  else if (L.sh === 'tri' || L.sh === 'arrow') {
    const a = L.a, c = Math.cos(a), s = Math.sin(a), pt = (u, v) => [L.x + c * u - s * v, L.y + s * u + c * v];
    const pts = L.sh === 'tri' ? [pt(r, 0), pt(-r * 0.6, r * 0.85), pt(-r * 0.6, -r * 0.85)]
      : [pt(r, 0), pt(-r * 0.1, r * 0.9), pt(-r * 0.1, r * 0.4), pt(-r, r * 0.4), pt(-r, -r * 0.4), pt(-r * 0.1, -r * 0.4), pt(-r * 0.1, -r * 0.9)];
    g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath();
  } else if (L.sh === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.45 : r; g.lineTo(L.x + Math.cos(a) * rr, L.y + Math.sin(a) * rr); } g.closePath(); }
}
function insertDraw(g, L, lit) {
  const C = LCOL[L.c];
  // the bezel ring and the plastic: dark when off, bright with a hot centre when on
  shapePath(g, L, 2); H.fill(g, 'ink');
  shapePath(g, L, 0); H.fill(g, lit ? C[2] : C[0]);
  g.save(); shapePath(g, L, 0); g.clip();
  if (lit) { H.ell(g, L.x - L.r * 0.2, L.y + L.r * 0.25, L.r * 0.75, L.r * 0.55, C[3]); H.ell(g, L.x - L.r * 0.3, L.y + L.r * 0.35, L.r * 0.32, L.r * 0.22, 'white'); }
  else { H.ell(g, L.x - L.r * 0.25, L.y + L.r * 0.3, L.r * 0.5, L.r * 0.35, C[1]); }
  g.restore();
  // a letter or an icon printed on it (flipped back upright: the texture's y runs up)
  if (L.ch || L.ico) {
    g.save(); g.translate(L.x, L.y); g.scale(1, -1);
    const ink = lit ? 'ink' : C[1];
    if (L.ch) { g.fillStyle = A.col(ink); g.font = 'bold ' + Math.round(L.r * 1.25) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.ch, L.sh === 'tri' ? 0 : 0, 1); }
    if (L.ico === 'sky') { for (let i = 0; i < 3; i++) H.rect(g, -6 + i * 4.5, -4, 3, 8, ink); }
    if (L.ico === 'mill') { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + 0.4); H.poly(g, [0, 0, 2, -8, -2, -8], ink); g.restore(); } H.ell(g, 0, 0, 2, 2, ink); }
    if (L.ico === 'bridge') { H.line(g, [-7, 4, 0, -3, 7, 4], ink, 2); H.line(g, [-7, 4, 7, 4], ink, 1.5); }
    g.restore();
  }
}
// the playfield of isle th, top-down, lamps all off
function paintTable(th, seed) {
  const c = A.bake ? BB.cv(TEX_W, TEX_H) : null, g = c.getContext('2d'); tableXf(g);
  const pf = th.pf, rnd = A.rndOf(seed || 11);
  // the board's base paint and its big shapes
  H.rect(g, 0, -10, 360, 740, pf[0]);
  paintPF(g, th, rnd);
  // the plunger lane and the outlanes: bare wood
  H.rect(g, 326, -10, 28, 560, 'wd2'); for (let y = 0; y < 560; y += 14) H.rect(g, 327, y, 26, 1, 'wd1');
  H.rect(g, 8, -10, 22, 262, A.col(pf[0]));
  // the apron under the flippers
  g.beginPath(); g.moveTo(8, -10); g.lineTo(8, 40); g.lineTo(100, 40); g.lineTo(166, 20); g.lineTo(232, 40); g.lineTo(326, 40); g.lineTo(326, -10); g.closePath(); H.fill(g, 'ink2');
  // the flippers' arcs, painted round each pivot
  for (const F of TW.flip) { g.beginPath(); g.arc(F.px, F.py, 64, F.dir > 0 ? -0.6 : Math.PI - 0.55, F.dir > 0 ? 0.55 : Math.PI + 0.6); g.strokeStyle = A.col(pf[2]); g.lineWidth = 2; g.stroke(); }
  // the outlines round the lamps' areas (white keylines)
  for (const L of LAMPS) { shapePath(g, L, 4.5); g.strokeStyle = A.col(pf[3]); g.lineWidth = 1.2; g.stroke(); }
  for (const L of LAMPS) insertDraw(g, L, false);
  // the saucer's hole and the drop targets' slots
  H.ell(g, TW.saucer.x, TW.saucer.y, 11, 11, 'ink'); H.ell(g, TW.saucer.x, TW.saucer.y, 8, 8, 'ink2');
  for (const t of TW.drops) H.line(g, [t.x1, t.y1, t.x2, t.y2], 'ink', 5);
  // the top lanes' rollover wires
  for (const l of TW.lanes) { H.rect(g, l.x - 1, l.y - 6, 2, 12, 'mt2'); }
  return c;
}
// the art painted under the lamps, by isle
function paintPF(g, th, rnd) {
  const pf = th.pf;
  if (th.key === 'meadow') {
    // rolling hills of grass, a stone path winding up to the airship, flower beds
    for (let i = 0; i < 9; i++) H.ell(g, rnd() * 360, rnd() * 720, 60 + rnd() * 80, 40 + rnd() * 50, pf[1]);
    for (let i = 0; i < 260; i++) { const x = rnd() * 360, y = rnd() * 720; H.rect(g, x, y, 1.4, 3, pf[2]); }
    H.curve(g, [166, 30, 120, 160, 190, 260, 150, 380, 200, 500, 180, 640, 181, 720], th.path, 22);
    H.curve(g, [166, 30, 120, 160, 190, 260, 150, 380, 200, 500, 180, 640, 181, 720], 'cream', 16);
    for (let i = 0; i < 60; i++) { const t = i / 60; H.ell(g, 140 + Math.sin(t * 9) * 30, 40 + t * 660, 3, 2, 'cream2'); }
    for (let i = 0; i < 40; i++) { const x = 20 + rnd() * 300, y = 60 + rnd() * 620; for (let k = 0; k < 5; k++) H.ell(g, x + Math.cos(k * 1.26) * 2.2, y + Math.sin(k * 1.26) * 2.2, 1.6, 1.6, ['red3', 'ye2', 'pk2', 'white'][i & 3]); H.ell(g, x, y, 1, 1, 'ye1'); }
  } else if (th.key === 'market') {
    // terracotta tiles with cream grout, a striped awning at the top, the bazaar's mosaic sun
    for (let y = -10; y < 730; y += 20) for (let x = 0; x < 360; x += 20) H.rect(g, x + 1, y + 1, 18, 18, ((x + y) / 20) & 1 ? pf[0] : pf[1]);
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(166, 330); g.arc(166, 330, 120, i * Math.PI / 6, (i + 0.5) * Math.PI / 6); g.closePath(); H.fill(g, i & 1 ? 'ye1' : 'or3'); }
    H.ell(g, 166, 330, 46, 46, 'cream'); H.ell(g, 166, 330, 38, 38, 'ye2');
  } else if (th.key === 'storm') {
    // slate flagstones, glowing rune circles, lightning cracks
    for (let i = 0; i < 70; i++) { const x = rnd() * 360, y = rnd() * 720, w = 20 + rnd() * 30, h = 14 + rnd() * 20; H.rect(g, x, y, w, h, i & 1 ? pf[1] : pf[0]); g.strokeStyle = SP.st0; g.lineWidth = 1.2; g.strokeRect(x, y, w, h); }
    g.beginPath(); g.arc(166, 330, 92, 0, Math.PI * 2); g.strokeStyle = SP.cy1; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(166, 330, 78, 0, Math.PI * 2); g.lineWidth = 1.5; g.stroke();
    for (let i = 0; i < 6; i++) { let x = 30 + rnd() * 300, y = 60 + rnd() * 600; const pts = [x, y]; for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 30; y += 10 + rnd() * 16; pts.push(x, y); } H.line(g, pts, 'ye1', 2); }
  } else if (th.key === 'harbor') {
    // deck planks, a painted compass rose, ropes
    for (let x = 0; x < 360; x += 18) { H.rect(g, x, -10, 17, 740, (x / 18) & 1 ? pf[0] : pf[1]); for (let y = (x * 7) % 90; y < 730; y += 90) H.rect(g, x, y, 17, 1.5, 'wd1'); }
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i & 1 ? 60 : 110; H.poly(g, [166, 330, 166 + Math.cos(a - 0.12) * 16, 330 + Math.sin(a - 0.12) * 16, 166 + Math.cos(a) * r, 330 + Math.sin(a) * r, 166 + Math.cos(a + 0.12) * 16, 330 + Math.sin(a + 0.12) * 16], i & 1 ? 'cream2' : 'red2'); }
    H.ell(g, 166, 330, 12, 12, 'ye2');
  } else {
    // the night: deep blue, stars and constellations, a crescent
    for (let i = 0; i < 9; i++) H.ell(g, rnd() * 360, rnd() * 720, 50 + rnd() * 70, 40 + rnd() * 60, pf[1]);
    const st = []; for (let i = 0; i < 90; i++) { const x = rnd() * 360, y = rnd() * 720; st.push([x, y]); H.star(g, x, y, 1.2 + rnd() * 2.4, i % 5 ? 'cy4' : 'ye3', 4, 0.4); }
    for (let i = 0; i < 14; i++) { const a = st[i * 3], b = st[i * 3 + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 120) H.line(g, [a[0], a[1], b[0], b[1]], 'bl2', 1); }
    H.ell(g, 166, 330, 60, 60, 'bl1'); H.ell(g, 182, 340, 54, 54, pf[0]);
  }
}
// the lamps lit, each on its own small canvas (table units round the lamp)
function paintLamp(L) {
  const pad = L.r + 14, w = pad * 2, c = BB.cv(Math.ceil(w * K), Math.ceil(w * K)), g = c.getContext('2d');
  g.setTransform(K, 0, 0, -K, -(L.x - pad) * K, (L.y + pad) * K);
  // a soft halo of the lamp's colour round the insert
  const C = LCOL[L.c];
  for (let i = 3; i >= 1; i--) { g.globalAlpha = 0.18; shapePath(g, L, 2 + i * 3); H.fill(g, C[3]); }
  g.globalAlpha = 1; insertDraw(g, L, true);
  return { c, x0: L.x - pad, y0: L.y - pad, x1: L.x + pad, y1: L.y + pad };
}

/* =====================================================================================================
   laying a top-down picture into perspective, a screen row at a time (smoothed, then snapped to the palette)
   ===================================================================================================== */
// tex covers table x0..x1, y0..y1 at k dots a unit (row 0 = y1). Returns { c, x, y } at screen x, y
function projectTex(tex, x0, y0, x1, y1, k, o) {
  o = o || {};
  const top = proj(0, y1, 0)[1], bot = proj(0, y0, 0)[1];
  const pa = proj(x0, y0, 0), pb = proj(x1, y0, 0), pc = proj(x0, y1, 0), pd = proj(x1, y1, 0);
  const sx0 = Math.floor(Math.min(pa[0], pc[0])), sx1 = Math.ceil(Math.max(pb[0], pd[0]));
  const sy0 = Math.floor(top), sy1 = Math.ceil(bot);
  const w = Math.max(1, sx1 - sx0), h = Math.max(1, sy1 - sy0);
  const c = BB.cv(w, h), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const yAt = sy => V.F * V.CH / (sy - V.HOR) - V.D0;
  for (let sy = sy0; sy < sy1; sy++) {
    const ya = clamp(yAt(sy), y0, y1), yb = clamp(yAt(sy + 1), y0, y1);
    if (ya - yb <= 0) continue;
    const ym = (ya + yb) / 2, s = V.F / (ym + V.D0);
    const xa = 320 + (x0 - V.XC) * s, xb = 320 + (x1 - V.XC) * s;
    const va = (y1 - ya) * k, vb = (y1 - yb) * k;
    g.drawImage(tex, 0, va, tex.width, Math.max(0.6, vb - va), xa - sx0, sy - sy0, xb - xa, 1);
  }
  return { c, x: sx0, y: sy0 };
}

/* =====================================================================================================
   things standing up: drawn straight onto the screen with projected paths
   ===================================================================================================== */
const pr = (x, y, z) => proj(x, y, z);
// a prism over a footprint polygon (table points [[x, y]...], counter-clockwise or not), from z0 to z1:
// the faces turned to the camera (sides shaded by their facing), then the top
function prism(g, foot, z0, z1, cTop, cSide, cDark, cLite) {
  const cam = A.camAt(), n = foot.length;
  let area = 0; for (let i = 0; i < n; i++) { const a = foot[i], b = foot[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const ccw = area > 0, faces = [];
  for (let i = 0; i < n; i++) {
    const a = foot[i], b = foot[(i + 1) % n];
    let nx = b[1] - a[1], ny = -(b[0] - a[0]); if (!ccw) { nx = -nx; ny = -ny; }
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if ((cam[0] - mx) * nx + (cam[1] - my) * ny <= 0) continue;
    const L = Math.hypot(nx, ny) || 1, f = (-nx / L) * 0.7 + (ny / L) * -0.3;   // lit from the left, the near faces darker
    faces.push({ a, b, d: my, f });
  }
  faces.sort((p, q) => q.d - p.d);
  for (const F of faces) {
    const p1 = pr(F.a[0], F.a[1], z0), p2 = pr(F.b[0], F.b[1], z0), p3 = pr(F.b[0], F.b[1], z1), p4 = pr(F.a[0], F.a[1], z1);
    H.polyP(g, [p1, p2, p3, p4], F.f > 0.35 ? (cLite || cSide) : F.f < -0.35 ? (cDark || cSide) : cSide);
  }
  H.polyP(g, foot.map(p => pr(p[0], p[1], z1)), cTop);
}
// a thick segment (a rail) as a prism: from a to b, w wide
function railFoot(a, b, w) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
  return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
}
const circFoot = (x, y, r, n) => Array.from({ length: n || 18 }, (_, i) => { const a = i / (n || 18) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
// a post: a rubber ring round a short metal stem with a bright cap
function drawPost(g, p, th) {
  prism(g, circFoot(p.x, p.y, p.r + 0.5, 14), 0, 7, 'ink2', 'ink3', 'ink', 'st1');
  prism(g, circFoot(p.x, p.y, Math.max(1.6, p.r * 0.55), 10), 7, 14, 'mt3', 'mt2', 'mt1', 'mt3');
  const t = pr(p.x, p.y, 14); H.ell(g, t[0] - 0.5, t[1] - 0.5, 1.2 * t[2], 0.8 * t[2], 'white');
}

/* ---------------- the island: its outline, its cliffs, what grows and stands on it ---------------- */
function islandOutline(th) {
  // table points round the island, clockwise from the near left
  const r = A.rndOf(th.key.length * 31 + 5), pts = [];
  const ctl = [[-150, -40], [-170, 160], [-150, 380], [-120, 560], [-90, 720], [-20, 800], [120, 836], [250, 830], [380, 800], [460, 700], [500, 540], [520, 360], [530, 160], [520, -40]];
  for (let i = 0; i < ctl.length - 1; i++) {
    const a = ctl[i], b = ctl[i + 1];
    for (let k = 0; k < 4; k++) { const f = k / 4; pts.push([a[0] + (b[0] - a[0]) * f + (r() - 0.5) * 18, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * 18]); }
  }
  pts.push(ctl[ctl.length - 1]);
  return pts;
}
function paintGround(th) {
  // the island's grass round the table, top-down (x −230..590, y −80..960 at 1.4 dots a unit)
  const k = 1.4, X0 = -230, Y0 = -80, X1 = 590, Y1 = 960, c = BB.cv(Math.ceil((X1 - X0) * k), Math.ceil((Y1 - Y0) * k)), g = c.getContext('2d');
  g.setTransform(k, 0, 0, -k, -X0 * k, Y1 * k);
  const out = islandOutline(th), rnd = A.rndOf(77 + th.key.length);
  g.beginPath(); out.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineTo(520, -100); g.lineTo(-150, -100); g.closePath();
  H.fill(g, th.gr[2]);
  g.save(); g.clip();
  for (let i = 0; i < 40; i++) H.ell(g, X0 + rnd() * (X1 - X0), Y0 + rnd() * (Y1 - Y0), 40 + rnd() * 70, 26 + rnd() * 50, th.gr[1]);
  for (let i = 0; i < 30; i++) H.ell(g, X0 + rnd() * (X1 - X0), Y0 + rnd() * (Y1 - Y0), 30 + rnd() * 50, 20 + rnd() * 30, th.gr[3]);
  for (let i = 0; i < 900; i++) H.rect(g, X0 + rnd() * (X1 - X0), Y0 + rnd() * (Y1 - Y0), 1.2, 2.6, i & 1 ? th.gr[3] : th.gr[0]);
  // a darker rim of grass round the edge, and the table's shadow
  g.restore();
  g.beginPath(); out.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = A.col(th.gr[0]); g.lineWidth = 7; g.stroke();
  H.rect(g, -6, -40, 372, 778, 'ink'); H.rect(g, -2, -40, 364, 768, th.gr[0]);
  return { c, X0, Y0, X1, Y1, k, out };
}
// the rocks under the island: the outline pushed down the screen by its thickness, in layers of earth and stone
function drawCliffs(g, th, out, t) {
  const sp = out.map(p => pr(p[0], p[1], 0));
  const thick = p => 70 * p[2];
  const lower = sp.map(p => [p[0], p[1] + thick(p)]);
  // a hanging mass of rock: three bands
  const band = (f, c) => { g.beginPath(); sp.forEach((p, i) => { const q = [p[0], p[1] + thick(p) * f]; i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); for (let i = sp.length - 1; i >= 0; i--) g.lineTo(sp[i][0], sp[i][1]); g.closePath(); H.fill(g, c); };
  band(1.0, 'rk1'); band(0.72, 'rk2'); band(0.42, 'rk3'); band(0.18, 'rk4');
  // the rock's jagged underside: hanging spurs
  const rnd = A.rndOf(9);
  for (let i = 0; i < lower.length - 1; i += 2) {
    const a = lower[i], b = lower[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = (14 + rnd() * 26) * sp[i][2];
    H.poly(g, [a[0], a[1] - 2, b[0], b[1] - 2, mx + (rnd() - 0.5) * 6, my + len], 'rk1');
    H.poly(g, [a[0] + (mx - a[0]) * 0.3, a[1], mx, my, mx + (rnd() - 0.5) * 4, my + len * 0.6], 'rk2');
  }
  // roots and vines over the edge
  for (let i = 0; i < sp.length; i += 3) { const p = sp[i]; H.curve(g, [p[0], p[1], p[0] + 2, p[1] + 10 * p[2], p[0] - 2, p[1] + 22 * p[2]], th.gr[0], 1.5); }
}

/* ---------------- standing things on the island (decor), drawn at the camera's scale ---------------- */
function tree(g, x, y, sz, c1, c2, c3) {
  const b = pr(x, y, 0), t = pr(x, y, 26 * sz), s = b[2] * sz;
  H.ell(g, b[0] + 3 * s, b[1], 10 * s, 3.5 * s, 'ink');
  H.rect(g, b[0] - 2 * s, t[1] + 8 * s, 4 * s, b[1] - t[1] - 8 * s, 'wd1');
  H.ell(g, b[0], t[1] + 4 * s, 13 * s, 12 * s, c1); H.ell(g, b[0] - 3 * s, t[1], 10 * s, 9 * s, c2); H.ell(g, b[0] - 5 * s, t[1] - 3 * s, 5 * s, 4 * s, c3);
}
function pine(g, x, y, sz, c1, c2) {
  const b = pr(x, y, 0), s = b[2] * sz;
  H.rect(g, b[0] - 1.5 * s, b[1] - 8 * s, 3 * s, 8 * s, 'wd1');
  for (let i = 0; i < 3; i++) { const yy = b[1] - 8 * s - i * 9 * s, w = (12 - i * 3) * s; H.poly(g, [b[0] - w, yy, b[0] + w, yy, b[0], yy - 14 * s], i & 1 ? c2 : c1); H.poly(g, [b[0] - w, yy, b[0] - w * 0.2, yy, b[0], yy - 14 * s], c2); }
}
function house(g, x, y, sz, wall, roof, o) {
  const b = pr(x, y, 0), s = b[2] * sz, w = 22 * s, h = 16 * s;
  H.ell(g, b[0] + 4 * s, b[1], w * 0.8, 4 * s, 'ink');
  H.rect(g, b[0] - w / 2, b[1] - h, w, h, wall); H.rect(g, b[0] + w * 0.15, b[1] - h, w * 0.35, h, 'cream2');
  H.poly(g, [b[0] - w / 2 - 3 * s, b[1] - h, b[0] + w / 2 + 3 * s, b[1] - h, b[0], b[1] - h - 14 * s], roof);
  H.poly(g, [b[0], b[1] - h - 14 * s, b[0] + w / 2 + 3 * s, b[1] - h, b[0] + w * 0.1, b[1] - h], 'ink3');
  H.rect(g, b[0] - w * 0.3, b[1] - h * 0.65, 5 * s, 5 * s, o && o.lit ? 'ye3' : 'bl1'); H.rect(g, b[0] + w * 0.05, b[1] - h * 0.55, 4 * s, 9 * s, 'wd1');
  if (o && o.chimney) { H.rect(g, b[0] + w * 0.25, b[1] - h - 12 * s, 4 * s, 7 * s, 'st2'); }
}
function sheep(g, x, y) { const b = pr(x, y, 0), s = b[2]; H.ell(g, b[0], b[1] - 4 * s, 6 * s, 4.5 * s, 'cl3'); H.ell(g, b[0] + 5 * s, b[1] - 5 * s, 2.5 * s, 2.5 * s, 'ink2'); H.rect(g, b[0] - 3 * s, b[1] - 1 * s, 1.5 * s, 2.5 * s, 'ink2'); H.rect(g, b[0] + 2 * s, b[1] - 1 * s, 1.5 * s, 2.5 * s, 'ink2'); }
function rock(g, x, y, sz) { const b = pr(x, y, 0), s = b[2] * sz; H.ell(g, b[0], b[1] - 4 * s, 10 * s, 7 * s, 'st2'); H.ell(g, b[0] - 3 * s, b[1] - 6 * s, 6 * s, 4 * s, 'st3'); }
function balloonTethered(g, x, y, z, c1, c2) {
  const b = pr(x, y, 0), p = pr(x, y, z), s = p[2];
  H.lineP(g, [[b[0], b[1]], [p[0], p[1] + 12 * s]], 'st3', 1);
  H.rect(g, p[0] - 3 * s, p[1] + 10 * s, 6 * s, 4 * s, 'wd2');
  H.ell(g, p[0], p[1], 10 * s, 11 * s, c1);
  for (let i = -1; i <= 1; i += 2) H.ell(g, p[0] + i * 4 * s, p[1], 2.5 * s, 10.5 * s, c2);
  H.ell(g, p[0] - 4 * s, p[1] - 4 * s, 2.5 * s, 3 * s, 'white');
}
function lighthouse(g, x, y, th) {
  const b = pr(x, y, 0), s = b[2], h = 120 * s, w0 = 16 * s, w1 = 10 * s;
  H.poly(g, [b[0] - w0, b[1], b[0] + w0, b[1], b[0] + w1, b[1] - h, b[0] - w1, b[1] - h], 'cream');
  for (let i = 0; i < 4; i++) { const y0 = b[1] - h * (0.1 + i * 0.22), w = w0 - (w0 - w1) * (0.1 + i * 0.22); H.poly(g, [b[0] - w, y0, b[0] + w, y0, b[0] + w * 0.97, y0 - 10 * s, b[0] - w * 0.97, y0 - 10 * s], 'red2'); }
  H.poly(g, [b[0] + 2 * s, b[1], b[0] + w0, b[1], b[0] + w1, b[1] - h, b[0] + 2 * s, b[1] - h], 'cream3');
  H.rect(g, b[0] - 12 * s, b[1] - h - 4 * s, 24 * s, 4 * s, 'ink2');
  H.rect(g, b[0] - 8 * s, b[1] - h - 18 * s, 16 * s, 14 * s, 'ye3'); H.rect(g, b[0] - 8 * s, b[1] - h - 18 * s, 16 * s, 2 * s, 'ink2');
  H.poly(g, [b[0] - 10 * s, b[1] - h - 18 * s, b[0] + 10 * s, b[1] - h - 18 * s, b[0], b[1] - h - 30 * s], 'red1');
  return [b[0], b[1] - h - 11 * s];
}
function crystal(g, x, y, sz, c1, c2) { const b = pr(x, y, 0), s = b[2] * sz; H.poly(g, [b[0] - 5 * s, b[1], b[0] + 5 * s, b[1], b[0] + 3 * s, b[1] - 20 * s, b[0], b[1] - 26 * s, b[0] - 3 * s, b[1] - 20 * s], c1); H.poly(g, [b[0], b[1], b[0] + 5 * s, b[1], b[0] + 3 * s, b[1] - 20 * s, b[0], b[1] - 26 * s], c2); }
function stall(g, x, y, c1) {
  const b = pr(x, y, 0), s = b[2], w = 26 * s, h = 14 * s;
  H.rect(g, b[0] - w / 2, b[1] - h, w, h, 'wd2'); H.rect(g, b[0] - w / 2, b[1] - h, w, 3 * s, 'wd4');
  for (let i = 0; i < 5; i++) H.poly(g, [b[0] - w / 2 + i * w / 5, b[1] - h - 2 * s, b[0] - w / 2 + (i + 1) * w / 5, b[1] - h - 2 * s, b[0] - w / 2 + (i + 0.5) * w / 5, b[1] - h - 12 * s + 0], i & 1 ? 'cream' : c1);
  H.rect(g, b[0] - w / 2 - 2 * s, b[1] - h - 12 * s, w + 4 * s, 3 * s, c1);
}
function crate(g, x, y) { const b = pr(x, y, 0), s = b[2]; H.rect(g, b[0] - 6 * s, b[1] - 10 * s, 12 * s, 10 * s, 'wd3'); H.rect(g, b[0] - 6 * s, b[1] - 10 * s, 12 * s, 2 * s, 'wd4'); H.lineP(g, [[b[0] - 6 * s, b[1]], [b[0] + 6 * s, b[1] - 10 * s]], 'wd1', 1); }
function flagPole(g, x, y, c1) { const b = pr(x, y, 0), s = b[2]; H.rect(g, b[0] - 1, b[1] - 40 * s, 2, 40 * s, 'st3'); H.poly(g, [b[0] + 1, b[1] - 40 * s, b[0] + 18 * s, b[1] - 35 * s, b[0] + 1, b[1] - 30 * s], c1); }

// the windmill's tower (on the island, just past the left orbit); the sails are frames (sailFrames)
const MILL = { x: -44, y: 600, hub: 84 };
function millTower(g, th) {
  const m = th.mill, b = pr(MILL.x, MILL.y, 0), s = b[2], top = pr(MILL.x, MILL.y, MILL.hub - 8)[1];
  const w0 = 26 * s, w1 = 16 * s;
  H.ell(g, b[0] + 8 * s, b[1], 34 * s, 8 * s, 'ink');
  H.poly(g, [b[0] - w0, b[1], b[0] + w0, b[1], b[0] + w1, top, b[0] - w1, top], m[1]);
  H.poly(g, [b[0] + 4 * s, b[1], b[0] + w0, b[1], b[0] + w1, top, b[0] + 2 * s, top], 'cream3');
  for (let i = 1; i < 6; i++) { const yy = b[1] + (top - b[1]) * i / 6, w = w0 + (w1 - w0) * i / 6; H.rect(g, b[0] - w, yy, w * 2, 1.2, 'cream3'); }
  H.rect(g, b[0] - 6 * s, b[1] - 16 * s, 12 * s, 16 * s, 'wd1'); H.ell(g, b[0], b[1] - 16 * s, 6 * s, 4 * s, 'wd1');
  H.rect(g, b[0] - 5 * s, (b[1] + top) / 2 - 8 * s, 8 * s, 9 * s, 'bl1'); H.rect(g, b[0] - 5 * s, (b[1] + top) / 2 - 8 * s, 8 * s, 2 * s, m[0]);
  // the cap
  H.poly(g, [b[0] - w1 - 6 * s, top + 2 * s, b[0] + w1 + 6 * s, top + 2 * s, b[0] + w1 * 0.4, top - 26 * s, b[0] - w1 * 0.4, top - 26 * s], m[0]);
  H.poly(g, [b[0] + 2 * s, top + 2 * s, b[0] + w1 + 6 * s, top + 2 * s, b[0] + w1 * 0.4, top - 26 * s, b[0] + 2 * s, top - 26 * s], 'wd1');
  H.rect(g, b[0] - w1 - 7 * s, top, (w1 + 7 * s) * 2, 3 * s, m[2]);
}

/* =====================================================================================================
   bake: everything for isle i (kept; a few hundred ms the first time)
   ===================================================================================================== */
const CACHE = new Map();
function bake(i) {
  if (CACHE.has(i)) return CACHE.get(i);
  const th = THEMES[i], out = { th, i };
  out.bg = bakeBg(th);
  // the island and the table
  const base = BB.cv(SW, SH), g = base.getContext('2d');
  const gr = paintGround(th);
  drawCliffs(g, th, gr.out);
  const pg = projectTex(gr.c, gr.X0, gr.Y0, gr.X1, gr.Y1, gr.k);
  g.drawImage(pg.c, pg.x, pg.y);
  const tex = paintTable(th, 11 + i);
  const pt = projectTex(tex, 0, 0, 360, 720, K);
  g.drawImage(pt.c, pt.x, pt.y);
  // the table's rim: a wooden frame round the playfield, standing up
  standUps(g, th);
  // all of it snapped to the palette
  const d = A.finish(base, null, null, 0, 100);
  out.base = A.toCanvas(d, SW, SH);
  // the lamps lit: each projected on its own and snapped
  out.lamps = {};
  for (const L of LAMPS) {
    const p = paintLamp(L), q = projectTex(p.c, p.x0, p.y0, p.x1, p.y1, K);
    out.lamps[L.id] = { c: A.toCanvas(A.finish(q.c, null, null, 0, 40), q.c.width, q.c.height), x: q.x, y: q.y };
  }
  out.ramp = bakeRamp(th);
  out.sails = sailFrames(th);
  out.bump = bumperFrames(th);
  CACHE.set(i, out);
  return out;
}
// what stands on the table and round it, far to near: the decor behind, the frame, walls, guides, posts, slings, the bank
function standUps(g, th) {
  const items = [];
  const add = (d, fn) => items.push({ d, fn });
  // decor on the island, by isle
  const dec = th.deco, rnd = A.rndOf(5 + th.key.length);
  add(MILL.y, () => millTower(g, th));
  const trees = [[-110, 120], [-130, 330], [-100, 470], [-60, 760], [40, 800], [430, 760], [470, 520], [480, 300], [470, 90], [-120, -20], [500, -10]];
  for (const [x, y] of trees) {
    if (dec === 'meadow') add(y, () => tree(g, x, y, 1.1 + rnd() * 0.3, 'gr1', 'gr2', 'gr4'));
    else if (dec === 'market') add(y, () => (y > 400 ? stall(g, x, y, ['red2', 'te2', 'ye1', 'pk1'][Math.floor(rnd() * 4)]) : tree(g, x, y, 1, 'gr1', 'gr2', 'gr4')));
    else if (dec === 'storm') add(y, () => (rnd() < 0.6 ? pine(g, x, y, 1.2, 'gr0', 'te1') : rock(g, x, y, 1.4)));
    else if (dec === 'harbor') add(y, () => (rnd() < 0.5 ? crate(g, x, y) : tree(g, x, y, 1, 'gr0', 'gr1', 'gr3')));
    else add(y, () => crystal(g, x, y, 1.2, 'pu3', 'cy3'));
  }
  if (dec === 'meadow') { add(700, () => house(g, 420, 700, 1.3, 'cream', 'red2', { chimney: 1 })); add(260, () => house(g, 450, 260, 1.2, 'cream', 'or1')); for (const [x, y] of [[-80, 250], [-60, 230], [440, 420], [-90, 60]]) add(y, () => sheep(g, x, y)); }
  if (dec === 'market') { add(700, () => balloonTethered(g, 440, 700, 60, 'red2', 'ye2')); add(380, () => balloonTethered(g, -100, 380, 50, 'te2', 'cream')); add(160, () => balloonTethered(g, 470, 160, 40, 'pk1', 'cream')); }
  if (dec === 'storm') { add(720, () => rock(g, 430, 720, 3)); add(300, () => rock(g, -110, 300, 2.4)); }
  if (dec === 'harbor') { add(720, () => flagPole(g, 430, 720, 'ink2')); add(500, () => house(g, 460, 500, 1.2, 'wd3', 'pu2')); }
  if (dec === 'star') { add(740, () => { const p = lighthouse(g, 440, 740, th); out_light = p; }); }
  // the table's rim (a box frame round the playfield): side walls, the far wall behind the arch
  const rim = (foot, d) => add(d, () => prism(g, foot, 0, 14, 'wd3', 'wd2', 'wd1', 'wd4'));
  rim([[-6, -40], [0, -40], [0, 724], [-6, 724]], 340);
  rim([[360, -40], [366, -40], [366, 724], [360, 724]], 340);
  rim([[-6, 724], [366, 724], [366, 730], [-6, 730]], 727);
  // walls and guides from the table
  for (const s of TW.segs) {
    const a = [s.x1, s.y1], b = [s.x2, s.y2], d = Math.max(s.y1, s.y2) - 2;
    if (s.tag === 'gate') { add(d, () => prism(g, railFoot(a, b, 2), 6, 12, 'mt3', 'mt2', 'mt1')); continue; }
    if (s.tag === 'sling') continue;
    const wdt = s.tag === 'guide' || s.tag === 'rail' ? 3 : s.tag === 'arch' || s.tag === 'wall' ? 5 : 4;
    const h = s.tag === 'guide' ? 10 : s.tag === 'rail' ? 12 : s.tag === 'orbit' ? 12 : s.tag === 'bank' || s.tag === 'roof' ? 12 : 13;
    const top = s.tag === 'guide' || s.tag === 'rail' ? 'mt3' : s.tag === 'orbit' ? 'wd4' : 'wd3';
    const side = s.tag === 'guide' || s.tag === 'rail' ? 'mt2' : s.tag === 'orbit' ? 'wd3' : 'wd2';
    add(d, () => prism(g, railFoot(a, b, wdt), 0, h, top, side, s.tag === 'guide' ? 'mt1' : 'wd1', s.tag === 'guide' ? 'mt4' : 'wd4'));
  }
  // the slingshots: a plastic top over the rubber band
  for (const side of ['L', 'R']) {
    const S = TW['sling' + side], foot = [S.a, S.b, S.c];
    add(Math.max(S.a[1], S.b[1]) - 4, () => {
      prism(g, foot, 0, 12, th.acc, 'ink3', 'ink2', 'st1');
      const ins = foot.map(p => [p[0] + (((S.a[0] + S.b[0] + S.c[0]) / 3) - p[0]) * 0.35, p[1] + (((S.a[1] + S.b[1] + S.c[1]) / 3) - p[1]) * 0.35]);
      H.polyP(g, ins.map(p => pr(p[0], p[1], 12.2)), 'white');
      // the rubber along the kicking face
      H.lineP(g, [pr(S.a[0], S.a[1], 5), pr(S.c[0], S.c[1], 5)], 'ink', 5);
      H.lineP(g, [pr(S.a[0], S.a[1], 6), pr(S.c[0], S.c[1], 6)], 'red1', 2.5);
    });
  }
  for (const p of TW.posts) add(p.y, () => drawPost(g, p, th));
  // the saucer's rim, the plunger lane's end plate
  add(TW.saucer.y + 6, () => { const p = pr(TW.saucer.x, TW.saucer.y, 0); g.strokeStyle = SP.mt2; g.lineWidth = 2; g.beginPath(); g.ellipse(p[0], p[1], 12 * p[2], 9 * p[2], 0, 0, Math.PI * 2); g.stroke(); });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.fn();
}
let out_light = null;

/* ---------------- the sky and the cloud sea ---------------- */
const HZ = 74;   // the horizon (the backdrop's own: the table's camera looks down more steeply than this picture)
function bakeBg(th) {
  const c = BB.cv(SW, SH), g = c.getContext('2d'), rnd = A.rndOf(31 + th.key.length);
  // the sky above the horizon
  const sk = g.createLinearGradient(0, 0, 0, HZ); sk.addColorStop(0, th.sky[0]); sk.addColorStop(0.6, th.sky[1]); sk.addColorStop(1, th.sky[2]);
  g.fillStyle = sk; g.fillRect(0, 0, SW, HZ);
  if (th.time === 'night') for (let i = 0; i < 120; i++) H.rect(g, rnd() * SW, rnd() * HZ, 1, 1, rnd() < 0.2 ? 'ye3' : 'white');
  if (th.time === 'sunset') H.ell(g, 520, HZ - 4, 30, 30, 'ss3');
  // the far islands on the horizon
  for (let i = 0; i < 6; i++) {
    const x = rnd() * SW, w = 30 + rnd() * 50, y = HZ - 6 - rnd() * 10;
    H.ell(g, x, y, w, 6, th.time === 'night' ? 'ni2' : 'cl0'); H.poly(g, [x - w * 0.8, y, x + w * 0.8, y, x, y + 14], th.time === 'night' ? 'ni1' : 'st3');
    if (rnd() < 0.5) H.ell(g, x - w * 0.2, y - 5, 8, 7, th.time === 'night' ? 'ni2' : 'gr2');
  }
  // below: the sea of clouds, rows of puffs growing toward us
  const sea = th.sea, grd = g.createLinearGradient(0, HZ, 0, SH);
  grd.addColorStop(0, A.col(sea[3])); grd.addColorStop(0.25, A.col(sea[2])); grd.addColorStop(1, A.col(sea[0]));
  g.fillStyle = grd; g.fillRect(0, HZ, SW, SH - HZ);
  for (let row = 0; row < 14; row++) {
    const f = row / 13, y = HZ + 6 + f * f * (SH - HZ + 40), sz = 6 + f * 50;
    for (let k = 0; k < 12; k++) {
      const x = ((k + rnd() * 0.8) / 11) * (SW + 120) - 60;
      H.cloud(g, x, y, sz * (2 + rnd() * 1.5), sz, sea[3 + (f > 0.5 ? 1 : 0)] || sea[3], sea[4] || 'white', sea[1], row * 13 + k);
    }
  }
  return A.toCanvas(A.finish(c, null, null, 0), SW, SH);
}

/* ---------------- the SKY BRIDGE (a rope bridge held up by balloons) and the wire return ---------------- */
function bakeRamp(th) {
  const c = BB.cv(SW, SH), g = c.getContext('2d');
  const B = TW.ramps[0], Wr = TW.ramps[1];
  const sample = (P, n) => Array.from({ length: n + 1 }, (_, i) => T.onPath(P, P.len * i / n));
  // the wire return first (it is lower over the left): two chrome wires on little posts
  const wq = sample(Wr, 40);
  for (let i = 4; i < wq.length - 2; i += 6) { const q = wq[i]; H.lineP(g, [pr(q.x, q.y, 0), pr(q.x, q.y, q.z - 4)], 'mt1', 1.5); }
  for (const off of [-7, 7]) {
    const pts = wq.map(q => { const nx = -q.dy, ny = q.dx, L = Math.hypot(nx, ny) || 1; return pr(q.x + nx / L * off, q.y + ny / L * off, q.z - 3); });
    H.lineP(g, pts, 'mt1', 3); H.lineP(g, pts, 'mt3', 1.4);
  }
  // the bridge: planks across, two rope rails, the balloons that hold it
  const bq = sample(B, 60), half = 15;
  const edge = (q, sd, z) => { const nx = -q.dy, ny = q.dx, L = Math.hypot(nx, ny) || 1; return pr(q.x + nx / L * half * sd, q.y + ny / L * half * sd, q.z + (z || 0)); };
  // the deck's underside (darker), then the planks
  for (let i = bq.length - 2; i >= 0; i--) {
    const a = bq[i], b = bq[i + 1];
    H.polyP(g, [edge(a, -1, -3), edge(b, -1, -3), edge(b, 1, -3), edge(a, 1, -3)], 'wd1');
    H.polyP(g, [edge(a, -1), edge(b, -1), edge(b, 1), edge(a, 1)], i & 1 ? 'wd3' : 'wd4');
    H.lineP(g, [edge(a, -1), edge(a, 1)], 'wd1', 1);
  }
  // rope rails and their posts
  for (const sd of [-1, 1]) {
    const top = bq.map(q => edge(q, sd, 10));
    for (let i = 0; i < bq.length; i += 6) H.lineP(g, [edge(bq[i], sd, 0), edge(bq[i], sd, 11)], 'wd1', 2);
    H.lineP(g, top, 'wd1', 2.6); H.lineP(g, top, 'cream2', 1.2);
  }
  // the balloons holding the bridge up
  for (const f of [0.35, 0.62, 0.86]) {
    const q = T.onPath(B, B.len * f), p0 = edge(q, f > 0.6 ? -1 : 1, 10), p = pr(q.x + (f > 0.6 ? -20 : 22), q.y + 6, q.z + 44), s = p[2];
    H.lineP(g, [p0, [p[0], p[1] + 10 * s]], 'cream2', 1);
    H.ell(g, p[0], p[1], 9 * s, 10 * s, ['red2', 'ye2', 'cy2'][Math.round(f * 3) % 3]);
    H.ell(g, p[0] - 3 * s, p[1] - 3 * s, 2.5 * s, 3 * s, 'white');
    H.poly(g, [p[0] - 2 * s, p[1] + 9 * s, p[0] + 2 * s, p[1] + 9 * s, p[0], p[1] + 12 * s], 'ink3');
  }
  return A.toCanvas(A.finish(c, null, null, 1), SW, SH);
}

/* ---------------- moving parts as frames ---------------- */
// a frame drawn on its own canvas and placed: { c, x, y }
function frameOf(fn, pad) {
  // draw once on a full-screen canvas to find where it lands, then cut it out
  const c = BB.cv(SW, SH), g = c.getContext('2d'); fn(g);
  const d = A.finish(c, null, null, 1), w = SW;
  let x0 = SW, y0 = SH, x1 = -1, y1 = -1;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (d[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { c: BB.cv(1, 1), x: 0, y: 0 };
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = new Uint32Array(cw * ch);
  for (let y = 0; y < ch; y++) out.set(d.subarray((y + y0) * w + x0, (y + y0) * w + x0 + cw), y * cw);
  return { c: A.toCanvas(out, cw, ch), x: x0, y: y0 };
}
// the flippers: NF frames between rest and up, each side
const NF = 16;
let FLIPS = null;
function flipFrames() {
  if (FLIPS) return FLIPS;
  FLIPS = [[], []];
  const F = T.FLIP;
  for (let k = 0; k < 2; k++) {
    const P = TW.flip[k];
    for (let i = 0; i < NF; i++) {
      const a = F.REST + (F.UP - F.REST) * i / (NF - 1);
      FLIPS[k].push(frameOf(g => {
        const tip = T.flipTip(P, a), dx = tip[0] - P.px, dy = tip[1] - P.py, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
        const foot = r0 => { const pts = []; for (let j = 0; j <= 10; j++) { const t = Math.PI / 2 + j / 10 * Math.PI; pts.push([P.px + (Math.cos(t) * ux - Math.sin(t) * nx) * -(F.R0 + r0) * -1 * 1, 0]); } return pts; };
        // capsule outline as a polygon: round the pivot end, along one side, round the tip, back
        const cap = (r0, r1) => {
          const pts = [], base = Math.atan2(uy, ux);
          for (let j = 0; j <= 8; j++) { const t = base + Math.PI / 2 + j / 8 * Math.PI; pts.push([P.px + Math.cos(t) * r0, P.py + Math.sin(t) * r0]); }
          for (let j = 0; j <= 8; j++) { const t = base - Math.PI / 2 + j / 8 * Math.PI; pts.push([tip[0] + Math.cos(t) * r1, tip[1] + Math.sin(t) * r1]); }
          return pts;
        };
        prism(g, cap(F.R0, F.R1), 0, 6, 'red1', 'red1', 'red0', 'red2');       // the rubber ring
        prism(g, cap(F.R0 - 1.6, F.R1 - 1.3), 6, 10, 'cream', 'cream2', 'cream3', 'white');   // the plastic body
        const strip = cap(F.R0 - 4.2, F.R1 - 2.8); H.polyP(g, strip.map(p => pr(p[0], p[1], 10.1)), 'white');
        const pv = pr(P.px, P.py, 10.4); H.ell(g, pv[0], pv[1], 2.6 * pv[2], 1.9 * pv[2], 'mt2'); H.ell(g, pv[0] - 0.5, pv[1] - 0.5, 1.2 * pv[2], 0.8 * pv[2], 'mt4');
      }));
    }
  }
  return FLIPS;
}
// the pop bumpers: each kind (by isle), at each of the three places: off, lit, struck (squashed and flashing)
function bumperFrames(th) {
  const out = [];
  TW.bumpers.forEach(bp => {
    const fr = {};
    for (const st of ['off', 'on', 'hit']) fr[st] = frameOf(g => drawBumper(g, th, bp, st));
    out.push(fr);
  });
  return out;
}
function drawBumper(g, th, bp, st) {
  const hit = st === 'hit', on = st !== 'off';
  // the skirt and the body
  prism(g, circFoot(bp.x, bp.y, bp.r + 3, 20), 0, 4, 'mt2', 'mt1', 'mt0', 'mt3');
  prism(g, circFoot(bp.x, bp.y, bp.r - 1, 20), 4, hit ? 12 : 16, on ? 'ye3' : 'ye1', on ? 'ye2' : 'ye0', on ? 'ye1' : 'ink3', on ? 'ye4' : 'ye1');
  const top = pr(bp.x, bp.y, hit ? 14 : 18), s = top[2];
  const k = th.bump;
  if (k === 'cloud' || k === 'storm') {
    const c1 = k === 'storm' ? (on ? 'st3' : 'st1') : (on ? 'white' : 'cl2'), c2 = k === 'storm' ? 'st4' : 'cl3', c3 = k === 'storm' ? 'ink3' : 'cl1';
    H.cloud(g, top[0], top[1] - 4 * s, 30 * s, 13 * s, c1, on ? c2 : null, c3, 3);
    if (k === 'storm') H.poly(g, [top[0] - 1 * s, top[1] - 6 * s, top[0] + 4 * s, top[1] - 6 * s, top[0] + 1 * s, top[1] - 1 * s, top[0] + 5 * s, top[1] - 1 * s, top[0] - 3 * s, top[1] + 8 * s, top[0] - 1 * s, top[1] + 1 * s, top[0] - 4 * s, top[1] + 1 * s], on ? 'ye3' : 'ye1');
    // the face (a sleepy cloud; awake when lit)
    if (k === 'cloud') { H.ell(g, top[0] - 4 * s, top[1] - 3 * s, 1.2 * s, (on ? 1.6 : 0.5) * s, 'ink'); H.ell(g, top[0] + 4 * s, top[1] - 3 * s, 1.2 * s, (on ? 1.6 : 0.5) * s, 'ink'); H.ell(g, top[0] - 7 * s, top[1] - 0.5 * s, 2 * s, 1.2 * s, 'pk2'); H.ell(g, top[0] + 7 * s, top[1] - 0.5 * s, 2 * s, 1.2 * s, 'pk2'); }
  } else if (k === 'balloon') {
    H.ell(g, top[0], top[1] - 10 * s, 14 * s, 15 * s, on ? 'red2' : 'red1');
    for (let i = -1; i <= 1; i += 2) H.ell(g, top[0] + i * 6 * s, top[1] - 10 * s, 3.4 * s, 14.4 * s, on ? 'ye2' : 'ye1');
    H.ell(g, top[0] - 5 * s, top[1] - 15 * s, 3 * s, 4 * s, 'white');
    H.rect(g, top[0] - 4 * s, top[1] + 3 * s, 8 * s, 5 * s, 'wd2');
  } else if (k === 'lantern') {
    H.ell(g, top[0], top[1] - 8 * s, 12 * s, 13 * s, on ? 'or3' : 'or1');
    for (let i = -2; i <= 2; i++) H.rect(g, top[0] - 12 * s, top[1] - 8 * s + i * 4.5 * s, 24 * s, 1, on ? 'or2' : 'or0');
    H.rect(g, top[0] - 6 * s, top[1] - 22 * s, 12 * s, 3 * s, 'ink2'); H.rect(g, top[0] - 6 * s, top[1] + 4 * s, 12 * s, 3 * s, 'ink2');
    if (on) H.ell(g, top[0] - 3 * s, top[1] - 11 * s, 4 * s, 5 * s, 'ye4');
  } else {
    H.star(g, top[0], top[1] - 8 * s, 15 * s, on ? 'ye3' : 'ye1', 5, 0.48);
    H.star(g, top[0] - 2 * s, top[1] - 10 * s, 8 * s, on ? 'ye4' : 'ye2', 5, 0.48);
    H.ell(g, top[0] - 3 * s, top[1] - 9 * s, 1.1 * s, 1.6 * s, 'ink'); H.ell(g, top[0] + 3 * s, top[1] - 9 * s, 1.1 * s, 1.6 * s, 'ink');
  }
}
// the windmill's sails: 4 sails, NS frames over a quarter turn
const NS = 12;
function sailFrames(th) {
  const out = [], m = th.mill, hub = pr(MILL.x, MILL.y - 18, MILL.hub), s = hub[2];
  for (let i = 0; i < NS; i++) {
    const a0 = i / NS * Math.PI / 2;
    out.push(frameOf(g => {
      for (let k = 0; k < 4; k++) {
        const a = a0 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), L = 66 * s, W = 13 * s;
        const pt = (u, v) => [hub[0] + ca * u - sa * v, hub[1] - (sa * u + ca * v) * 0.96];
        // the spar and the lattice frame with its cloth
        H.polyP(g, [pt(10 * s, 0), pt(L, 0), pt(L, W), pt(14 * s, W)], m[1]);
        H.polyP(g, [pt(10 * s, W * 0.5), pt(L, W * 0.5), pt(L, W), pt(14 * s, W)], 'cream2');
        for (let j = 1; j < 5; j++) H.lineP(g, [pt(10 * s + (L - 10 * s) * j / 5, 0), pt(10 * s + (L - 10 * s) * j / 5, W)], m[0], 1);
        H.lineP(g, [pt(0, 0), pt(L + 2 * s, 0)], m[0], 2.4 * s);
      }
      H.ell(g, hub[0], hub[1], 5 * s, 5 * s, m[0]); H.ell(g, hub[0] - 1, hub[1] - 1, 2.4 * s, 2.4 * s, m[2]);
    }));
  }
  return out;
}
// the drop targets standing: a plate with its letter
let DROPF = null;
function dropFrames() {
  if (DROPF) return DROPF;
  DROPF = TW.drops.map((t, i) => frameOf(g => {
    const foot = railFoot([t.x1, t.y1], [t.x2, t.y2], 3.5);
    prism(g, foot, 0, 17, 'red3', 'red2', 'red1', 'red3');
    const m = pr(t.cx + t.n[0] * 1.8, t.cy + t.n[1] * 1.8, 9);
    g.fillStyle = SP.white; g.font = 'bold ' + Math.round(10 * m[2]) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SKY'[i], m[0], m[1]);
  }));
  return DROPF;
}
// the ball at each size it can be on the screen (a chrome ball: the sky above in it, the table below, a hot glint)
let BALLS = null;
function ballFrames() {
  if (BALLS) return BALLS;
  BALLS = [];
  for (let d = 8; d <= 30; d++) {
    const c = BB.cv(d + 4, d + 4), g = c.getContext('2d'), r = d / 2, cx = r + 2, cy = r + 2;
    H.ell(g, cx, cy, r, r, 'mt1');
    H.ell(g, cx - r * 0.1, cy - r * 0.18, r * 0.86, r * 0.74, 'mt2');
    H.ell(g, cx - r * 0.12, cy - r * 0.35, r * 0.7, r * 0.4, 'mt3');
    H.ell(g, cx - r * 0.05, cy + r * 0.45, r * 0.62, r * 0.26, 'mt0');
    H.ell(g, cx - r * 0.35, cy - r * 0.42, Math.max(1, r * 0.22), Math.max(1, r * 0.16), 'white');
    if (d > 14) H.ell(g, cx + r * 0.4, cy + r * 0.2, r * 0.12, r * 0.18, 'mt4');
    BALLS[d] = A.toCanvas(A.finish(c, null, null, 1), d + 4, d + 4);
  }
  return BALLS;
}
// a dithered shadow, at each size
let SHAD = null;
function shadowOf(w) {
  if (!SHAD) SHAD = [];
  w = clamp(Math.round(w), 6, 40); if (SHAD[w]) return SHAD[w];
  const h = Math.max(3, Math.round(w * 0.5)), c = BB.cv(w, h), g = c.getContext('2d');
  g.fillStyle = SP.ink;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2); if (dx * dx + dy * dy <= 1 && ((x + y) & 1) === 0) g.fillRect(x, y, 1, 1); }
  return (SHAD[w] = c);
}

/* ---------------- the airship POMPOM, moored over the top of the table ---------------- */
const SHIP = { x: 181, y: 740, z: 76, sc: 0.8 };
let SHIPF = null;
function shipFrames() {
  if (SHIPF) return SHIPF;
  SHIPF = {};
  const p = pr(SHIP.x, SHIP.y, SHIP.z), s = p[2];
  const draw = (g, prop, hatch, cx, cy, sc) => {
    const S = s * (sc || SHIP.sc), X = cx, Y = cy;
    // the envelope: a fat cream-and-red striped blimp, seen from behind and above
    H.ell(g, X + 6 * S, Y + 44 * S, 50 * S, 7 * S, 'ink');
    H.ell(g, X, Y, 62 * S, 26 * S, 'cream');
    for (let i = -3; i <= 3; i++) H.ell(g, X + i * 17 * S, Y, 6 * S, 25.6 * S, 'red2');
    g.save(); g.beginPath(); g.ellipse(X, Y, 62 * S, 26 * S, 0, 0, Math.PI * 2); g.clip();
    H.ell(g, X + 8 * S, Y + 12 * S, 64 * S, 18 * S, 'cream3'); for (let i = -3; i <= 3; i++) H.ell(g, X + i * 17 * S, Y + 10 * S, 6 * S, 16 * S, 'red1');
    H.ell(g, X - 18 * S, Y - 12 * S, 30 * S, 8 * S, 'white');
    g.restore();
    // the tail fins
    H.poly(g, [X - 58 * S, Y - 4 * S, X - 80 * S, Y - 22 * S, X - 74 * S, Y + 2 * S], 'red1'); H.poly(g, [X + 58 * S, Y - 4 * S, X + 80 * S, Y - 22 * S, X + 74 * S, Y + 2 * S], 'red1');
    H.poly(g, [X - 4 * S, Y - 22 * S, X, Y - 40 * S, X + 6 * S, Y - 22 * S], 'red2');
    // ropes down to the gondola
    for (const dx of [-26, -10, 10, 26]) H.lineP(g, [[X + dx * S, Y + 20 * S], [X + dx * 0.5 * S, Y + 34 * S]], 'wd1', 1);
    // the gondola: a little wooden boat with portholes, its hatch at the back (toward us)
    H.poly(g, [X - 26 * S, Y + 32 * S, X + 26 * S, Y + 32 * S, X + 20 * S, Y + 46 * S, X - 20 * S, Y + 46 * S], 'wd2');
    H.rect(g, X - 26 * S, Y + 32 * S, 52 * S, 3 * S, 'wd4');
    for (const dx of [-16, 16]) { H.ell(g, X + dx * S, Y + 38 * S, 3 * S, 3 * S, 'mt2'); H.ell(g, X + dx * S, Y + 38 * S, 2 * S, 2 * S, hatch === 2 ? 'ye3' : 'bl2'); }
    // the hatch: shut (wood), open (a glowing doorway: LOCK lit)
    H.rect(g, X - 8 * S, Y + 34 * S, 16 * S, 11 * S, 'ink2');
    if (hatch) { H.rect(g, X - 7 * S, Y + 35 * S, 14 * S, 10 * S, 'ye2'); H.rect(g, X - 5 * S, Y + 37 * S, 10 * S, 8 * S, 'ye4'); }
    else { H.rect(g, X - 7 * S, Y + 35 * S, 14 * S, 10 * S, 'wd3'); H.rect(g, X - 1 * S, Y + 35 * S, 2 * S, 10 * S, 'wd1'); }
    // the propeller behind the gondola, turning
    const px = X, py = Y + 40 * S;
    H.rect(g, px - 2 * S, py + 4 * S, 4 * S, 6 * S, 'mt1');
    const blade = [0.2, 0.55, 0.9, 0.55][prop];
    H.ell(g, px, py + 12 * S, 15 * S * blade, 3 * S, 'mt2'); H.ell(g, px, py + 12 * S, 3 * S, 3 * S, 'mt3');
    // a flag on the tail
    H.lineP(g, [[X + 64 * S, Y - 10 * S], [X + 64 * S, Y - 30 * S]], 'wd1', 1.5);
    H.poly(g, [X + 64 * S, Y - 30 * S, X + 80 * S, Y - 26 * S, X + 64 * S, Y - 21 * S], 'ye2');
  };
  SHIPF.draw = draw; SHIPF.at = p;
  SHIPF.f = [];
  for (let prop = 0; prop < 4; prop++) for (let hatch = 0; hatch < 3; hatch++) SHIPF.f[prop * 3 + hatch] = frameOf(g => draw(g, prop, hatch, p[0], p[1]));
  return SHIPF;
}
// the plunger: its knob and spring drawn back by pull (8 steps)
let PLUNG = null;
function plungerFrames() {
  if (PLUNG) return PLUNG;
  PLUNG = [];
  for (let i = 0; i < 8; i++) {
    const back = i / 7 * 22;
    PLUNG.push(frameOf(g => {
      const x = 340, y0 = 14 - back, top = pr(x, y0, 5), bot = pr(x, -40, 5);
      H.lineP(g, [bot, top], 'mt1', 4 * top[2]); H.lineP(g, [bot, top], 'mt3', 1.5 * top[2]);
      for (let k = 0; k < 6; k++) { const yy = y0 - 4 - k * (24 - back) / 7, q = pr(x, yy, 5); H.ell(g, q[0], q[1], 5 * q[2], 1.5 * q[2], 'mt2'); }
      prism(g, circFoot(x, y0, 6, 12), 0, 9, 'red2', 'red1', 'red0', 'red3');
    }));
  }
  return PLUNG;
}
// Puff, the cloud spirit who is the magic post between the flippers (up: rising out of the floor)
let PUFF = null;
function puffFrames() {
  if (PUFF) return PUFF;
  PUFF = [];
  for (let i = 0; i < 6; i++) {
    const up = i / 5;
    PUFF.push(frameOf(g => {
      const p = pr(TW.cpost.x, TW.cpost.y, 4 + up * 10), s = p[2];
      H.cloud(g, p[0], p[1], 22 * s * (0.4 + up * 0.6), 11 * s * (0.4 + up * 0.6), 'white', 'cl3', 'cl1', 5);
      if (up > 0.6) { H.ell(g, p[0] - 3 * s, p[1] - 3 * s, 1 * s, 1.4 * s, 'ink'); H.ell(g, p[0] + 3 * s, p[1] - 3 * s, 1 * s, 1.4 * s, 'ink'); H.ell(g, p[0], p[1] - 0.5 * s, 1.4 * s, 0.8 * s, 'pk1'); }
    }));
  }
  return PUFF;
}

/* ---------------- the sky pirate: Captain Gusto's blimp and its bomb balloons ---------------- */
const BOSS = { y: 790, z: 62 };
let BOSSF = null;
function bossFrames() {
  if (BOSSF) return BOSSF;
  BOSSF = { f: [] };
  const p = pr(181, BOSS.y, BOSS.z), s = p[2] * 0.95;
  const draw = (g, prop, hit, X, Y) => {
    const env = hit ? 'white' : 'pu2', env2 = hit ? 'cl3' : 'pu1', env3 = hit ? 'cl2' : 'pu0';
    H.ell(g, X, Y, 70 * s, 26 * s, env);
    g.save(); g.beginPath(); g.ellipse(X, Y, 70 * s, 26 * s, 0, 0, Math.PI * 2); g.clip();
    H.ell(g, X + 6 * s, Y + 14 * s, 74 * s, 16 * s, env2);
    for (let i = -3; i <= 3; i++) H.rect(g, X + i * 19 * s - 1.5 * s, Y - 30 * s, 3 * s, 60 * s, hit ? 'cl1' : 'ink3');
    H.ell(g, X - 24 * s, Y - 12 * s, 30 * s, 7 * s, hit ? 'white' : 'pu3');
    g.restore();
    // the patch on its side: a black storm cloud with a lightning bolt (Gusto's mark)
    H.cloud(g, X + 22 * s, Y - 2 * s, 30 * s, 12 * s, 'ink', 'ink3', null, 3);
    H.poly(g, [X + 22 * s, Y - 12 * s, X + 16 * s, Y + 1 * s, X + 22 * s, Y + 1 * s, X + 18 * s, Y + 12 * s, X + 30 * s, Y - 4 * s, X + 24 * s, Y - 4 * s, X + 28 * s, Y - 12 * s], 'ye2');
    // ragged fins
    H.poly(g, [X - 64 * s, Y - 6 * s, X - 92 * s, Y - 30 * s, X - 84 * s, Y - 10 * s, X - 94 * s, Y + 6 * s, X - 74 * s, Y + 4 * s], env3);
    H.poly(g, [X + 64 * s, Y - 6 * s, X + 92 * s, Y - 30 * s, X + 84 * s, Y - 10 * s, X + 94 * s, Y + 6 * s, X + 74 * s, Y + 4 * s], env3);
    // the gondola: a black longboat with a red sail, the captain leaning out (a red coat, a tricorne, a big moustache)
    for (const dx of [-28, 28]) H.lineP(g, [[X + dx * s, Y + 20 * s], [X + dx * 0.6 * s, Y + 36 * s]], 'wd1', 1);
    H.poly(g, [X - 34 * s, Y + 34 * s, X + 34 * s, Y + 34 * s, X + 26 * s, Y + 50 * s, X - 26 * s, Y + 50 * s], 'wd0');
    H.rect(g, X - 34 * s, Y + 34 * s, 68 * s, 3 * s, 'wd2');
    for (const dx of [-20, -6, 8, 22]) H.ell(g, X + dx * s, Y + 42 * s, 2.5 * s, 2.5 * s, 'ye1');
    const cx = X - 4 * s, cy = Y + 30 * s;
    H.rect(g, cx - 6 * s, cy - 2 * s, 12 * s, 8 * s, 'red1');
    H.ell(g, cx, cy - 7 * s, 6 * s, 6 * s, 'sk1');
    H.ell(g, cx - 5 * s, cy - 4 * s, 5 * s, 2 * s, 'hr0'); H.ell(g, cx + 5 * s, cy - 4 * s, 5 * s, 2 * s, 'hr0');
    H.poly(g, [cx - 11 * s, cy - 11 * s, cx + 11 * s, cy - 11 * s, cx + 6 * s, cy - 17 * s, cx, cy - 14 * s, cx - 6 * s, cy - 17 * s], 'ink2');
    H.rect(g, cx - 10 * s, cy - 12 * s, 20 * s, 1.5 * s, 'ye1');
    H.ell(g, cx - 2 * s, cy - 8 * s, 1 * s, 1.2 * s, 'ink'); H.ell(g, cx + 2.5 * s, cy - 8 * s, 1 * s, 1.2 * s, 'ink');
    // the propeller
    const blade = [0.2, 0.6, 1, 0.6][prop];
    H.rect(g, X + 30 * s, Y + 40 * s, 6 * s, 3 * s, 'mt1'); H.ell(g, X + 40 * s, Y + 41 * s, 3 * s, 14 * s * blade, 'mt2');
  };
  BOSSF.at = p;
  for (let hit = 0; hit < 2; hit++) for (let prop = 0; prop < 4; prop++) BOSSF.f[hit * 4 + prop] = frameOf(g => draw(g, prop, hit, p[0], p[1]));
  return BOSSF;
}
let BOMBF = null;
function bombFrames() {
  if (BOMBF) return BOMBF;
  BOMBF = [];
  for (let k = 0; k < 2; k++) {
    const r = 12, c = BB.cv(40, 56), g = c.getContext('2d'), X = 20, Y = 20;
    H.lineP(g, [[X, Y + r], [X + 2, Y + r + 8], [X - 1, Y + r + 14], [X, Y + r + 22]], 'st3', 1);
    H.ell(g, X, Y, r, r * 1.1, 'ink2'); H.ell(g, X - 2, Y - 2, r * 0.8, r * 0.85, 'ink3'); H.ell(g, X - 5, Y - 6, 3, 2.5, 'st3');
    H.rect(g, X - r, Y - 1, r * 2, 3, 'red2');
    H.rect(g, X - 3, Y - r * 1.1 - 3, 6, 4, 'mt2');
    H.lineP(g, [[X, Y - r * 1.1 - 3], [X + 3, Y - r * 1.1 - 8]], 'wd3', 1.5);
    H.star(g, X + 4, Y - r * 1.1 - 10, k ? 4 : 3, k ? 'ye3' : 'or2', 4, 0.4, k * 0.4);
    BOMBF.push(A.toCanvas(A.finish(c, null, null, 1), 40, 56));
  }
  return BOMBF;
}
function drawBoss(g, B, t) {
  const F = bossFrames(), at = F.at;
  const p = pr(B.x, BOSS.y, BOSS.z), dx = p[0] - at[0];
  let dy = Math.round(Math.sin(t / 26) * 3) - Math.round((1 - (B.in || 0)) * 160);
  const bdt = B.dt || 0; if (B.down) dy += Math.round(bdt * bdt * 0.02);
  const fr = F.f[(B.hitT > 0 && (B.hitT >> 1) & 1 ? 4 : 0) + ((t >> 2) & 3)];
  if (B.down && bdt > 200) return;
  g.save(); if (B.down) { g.translate(fr.x + fr.c.width / 2 + dx, fr.y + fr.c.height / 2 + dy); g.rotate(Math.min(0.5, bdt * 0.004)); g.drawImage(fr.c, -fr.c.width / 2, -fr.c.height / 2); }
  else g.drawImage(fr.c, Math.round(fr.x + dx), Math.round(fr.y + dy));
  g.restore();
  if (B.down) for (let k = 0; k < 4; k++) { const a = (t * 0.3 + k * 1.7), r = 6 + ((t + k * 9) % 30); g.globalAlpha = 0.6 * (1 - ((t + k * 9) % 30) / 30); H.ell(g, p[0] + Math.cos(a) * 30, p[1] + dy - r, r * 0.6, r * 0.5, 'st2'); g.globalAlpha = 1; }
}
function drawBomb(g, b, t) {
  const fall = b.fall || 0, p = pr(b.x, b.y, 14 + fall * 4), BF = bombFrames(), im = BF[(t >> 3) & 1], s = clamp(p[2] * 1.4, 0.8, 1.6);
  const q = pr(b.x, b.y, 0), sh = shadowOf(22 * q[2]); g.globalAlpha = 0.45; g.drawImage(sh, Math.round(q[0] - sh.width / 2), Math.round(q[1] - sh.height / 2)); g.globalAlpha = 1;
  const late = b.t > 700 && (t >> 2) & 1;
  if (late) { g.globalAlpha = 0.6; H.ell(g, p[0], p[1], 18 * s, 18 * s, 'red3'); g.globalAlpha = 1; }
  g.drawImage(im, Math.round(p[0] - 20 * s), Math.round(p[1] - 20 * s + Math.sin(t / 10 + b.x) * 2), Math.round(40 * s), Math.round(56 * s));
}

/* =====================================================================================================
   a frame
   ===================================================================================================== */
// st: the game's state for the picture: { balls, fl (angles), drop, lamps: {id: 0 off | 1 on | 2 blink}, bump: [flash], sling: [t, t],
// mill (sail angle), ship: { hatch, prop, bob, dx, dy }, post (0..1), pull (0..1), t }
function draw(g, i, st) {
  const B = bake(i), t = st.t || 0;
  g.drawImage(B.bg, 0, 0);
  drawSkyLife(g, B, t, st);
  g.drawImage(B.base, 0, 0);
  // the lamps that are on (blinking ones pulse smoothly)
  const lm = st.lamps || {};
  for (const id in lm) {
    const v = lm[id]; if (!v) continue; const L = B.lamps[id]; if (!L) continue;
    if (v === 1) g.drawImage(L.c, L.x, L.y);
    else { const a = v === 2 ? 0.5 + 0.5 * Math.cos(t / 9 * Math.PI) : v === 3 ? 0.5 + 0.5 * Math.cos(t / 4 * Math.PI) : 0.5 + 0.5 * Math.cos(t / 18 * Math.PI); if (a > 0.04) { g.globalAlpha = a; g.drawImage(L.c, L.x, L.y); g.globalAlpha = 1; } }
  }
  // the moving parts on the table and the balls on it, far to near
  const items = [];
  TW.bumpers.forEach((bp, k) => items.push({ d: bp.y, f: () => { const fr = B.bump[k][(st.bump && st.bump[k] > 0) ? (st.bump[k] > 5 ? 'hit' : 'on') : (st.bumpLit && st.bumpLit[k] ? 'on' : 'off')]; g.drawImage(fr.c, fr.x, fr.y); } }));
  const DF = dropFrames();
  TW.drops.forEach((tg, k) => { if (!(st.drop && st.drop[k])) items.push({ d: tg.cy, f: () => g.drawImage(DF[k].c, DF[k].x, DF[k].y) }); });
  const FF = flipFrames();
  for (let k = 0; k < 2; k++) { const f = st.fl ? st.fl[k] : null, a = f ? f.a : T.FLIP.REST, n = clamp(Math.round((a - T.FLIP.REST) / (T.FLIP.UP - T.FLIP.REST) * (NF - 1)), 0, NF - 1); items.push({ d: TW.flip[k].py - 4, f: () => { const fr = FF[k][n]; g.drawImage(fr.c, fr.x, fr.y); } }); }
  if (st.post > 0) { const PF = puffFrames(), fr = PF[clamp(Math.round(st.post * 5), 0, 5)]; items.push({ d: TW.cpost.y, f: () => g.drawImage(fr.c, fr.x, fr.y + Math.round(Math.sin(t / 12) * 1.5)) }); }
  { const PL = plungerFrames(), fr = PL[clamp(Math.round((st.pull || 0) * 7), 0, 7)]; items.push({ d: 10, f: () => g.drawImage(fr.c, fr.x, fr.y) }); }
  // sling flashes
  for (const k of [0, 1]) if (st.sling && st.sling[k] > 0) { const S = TW['sling' + (k ? 'R' : 'L')]; items.push({ d: S.c[1], f: () => { g.globalAlpha = Math.min(1, st.sling[k] / 6); H.lineP(g, [pr(S.a[0], S.a[1], 6), pr(S.c[0], S.c[1], 6)], 'ye3', 3.5); g.globalAlpha = 1; } }); }
  for (const bm of st.xb || []) if (!bm.gone) items.push({ d: bm.y, f: () => drawBomb(g, bm, t) });
  const BF = ballFrames(), onTable = [], onRamp = [];
  for (const b of st.balls || []) { if (b.m === 'x' || (b.m === 'h' && b.hold === 'lock')) continue; (b.m === 'r' ? onRamp : onTable).push(b); }
  for (const b of onTable) items.push({ d: b.y, f: () => ball(g, BF, b, 0) });
  items.sort((p, q) => q.d - p.d);
  for (const it of items) it.f();
  // the ramp layer, then the balls on it (with their shadows on the table below)
  for (const b of onRamp) { const p = pr(b.x, b.y, 0), sh = shadowOf(16 * p[2]); g.globalAlpha = 0.5; g.drawImage(sh, Math.round(p[0] - sh.width / 2), Math.round(p[1] - sh.height / 2)); g.globalAlpha = 1; }
  g.drawImage(B.ramp, 0, 0);
  for (const b of onRamp) ball(g, BF, b, 1);
  // the windmill's sails and the airship over everything
  const sf = B.sails[((Math.floor((st.mill || 0) / (Math.PI / 2) * NS) % NS) + NS) % NS];
  g.drawImage(sf.c, sf.x, sf.y);
  const SF = shipFrames(), sh = st.ship || {}, fr = SF.f[((sh.prop || 0) & 3) * 3 + (sh.hatch || 0)];
  g.drawImage(fr.c, Math.round(fr.x + (sh.dx || 0)), Math.round(fr.y + (sh.dy || 0) + Math.sin(t / 40) * 2.2));
  if (out_light && i === 4) drawBeam(g, out_light, t);
  if (st.boss && (st.boss.in > 0 || st.boss.down)) drawBoss(g, st.boss, t);
}
function ball(g, BF, b, onRamp) {
  const p = pr(b.x, b.y, (b.z || 0) + 8), d = clamp(Math.round(16 * p[2]), 8, 30), img = BF[d];
  if (!onRamp) { const q = pr(b.x + 2, b.y - 1, 0), sh = shadowOf(d * 1.1); g.drawImage(sh, Math.round(q[0] - sh.width / 2 + 2), Math.round(q[1] - sh.height / 2 + 1)); }
  // a short trail when it is fast
  const sp = Math.hypot(b.vx || 0, b.vy || 0);
  if (sp > 9 && !BB.ahead) {
    g.globalAlpha = 0.25; const q = pr(b.x - b.vx * 0.9, b.y - b.vy * 0.9, (b.z || 0) + 8); g.drawImage(img, Math.round(q[0] - img.width / 2), Math.round(q[1] - img.height / 2));
    g.globalAlpha = 0.45; const q2 = pr(b.x - b.vx * 0.45, b.y - b.vy * 0.45, (b.z || 0) + 8); g.drawImage(img, Math.round(q2[0] - img.width / 2), Math.round(q2[1] - img.height / 2)); g.globalAlpha = 1;
  }
  g.drawImage(img, Math.round(p[0] - img.width / 2), Math.round(p[1] - img.height / 2));
}
// the life in the sky behind: drifting clouds below the island, birds, rain and lightning in the storm
const DRIFT = [];
function drawSkyLife(g, B, t, st) {
  if (!DRIFT.length) for (let k = 0; k < 7; k++) DRIFT.push({ x: k * 120, y: 120 + (k * 53) % 300, w: 60 + (k * 37) % 70, sp: 0.12 + (k % 3) * 0.06 });
  const th = B.th, c1 = th.sea[3], c2 = th.sea[4];
  for (const d of DRIFT) {
    const x = ((d.x + t * d.sp) % (SW + 200)) - 100, key = th.key + d.w;
    let cv = CLOUDC.get(key);
    if (!cv) { cv = A.bake(d.w + 10, Math.round(d.w * 0.45) + 6, gg => H.cloud(gg, (d.w + 10) / 2, d.w * 0.32, d.w, d.w * 0.3, c1, c2, th.sea[1], d.w), { ow: 0 }); CLOUDC.set(key, cv); }
    g.drawImage(cv, Math.round(x), d.y);
  }
}
const CLOUDC = new Map();
function drawBeam(g, at, t) {
  const a = Math.sin(t / 90) * 1.2;
  g.globalAlpha = 0.18; g.fillStyle = SP.ye4;
  g.beginPath(); g.moveTo(at[0], at[1]); g.lineTo(at[0] + Math.cos(a + Math.PI) * 260, at[1] - 40 + Math.sin(a) * 40); g.lineTo(at[0] + Math.cos(a + Math.PI) * 260, at[1] + 10 + Math.sin(a) * 40); g.closePath(); g.fill();
  g.globalAlpha = 1;
}

window.SkyRender = { THEMES, LAMPS, bake, draw, proj, NF, MILL, SHIP, shipFrames, ballFrames, shadowOf, flipFrames, HZ, bossFrames, bombFrames, frameOf, puffFrames, sailFrames };
})();
