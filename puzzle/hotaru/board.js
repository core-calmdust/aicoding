/* ほたるのよる — the board: a meadow at night seen from above, set in a hand-made wooden box. Leaves cut like paper on a bed of moss,
   one firefly on each leaf; a glowing firefly lights its leaf and the moss round it, a resting one is a small dark shape with a dim tail.
   Ponds (変わり種) are little pools with the moon in them.
   Two canvases: the meadow (painted when the size or the scene changes) and the fireflies and effects over it (drawn while something moves).
   Input: tap a leaf — its firefly and the ones its tap reaches change (a ripple runs out to them). On a mouse, the leaves a tap would
   change are ringed while the pointer rests on a leaf. */
(function () {
'use strict';
const QE = window.HotaruEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the meadows (scenes), changing every ten stages. moss / moss2: the ground; leaf / leaf2: the leaves (lit side, shade); rim / rim2:
   the wooden box; water: a pond; glow: a firefly's green light; gold: the second step (ふたいろ); sky: the night over all; bg: the page */
const SCENES = {
  brook:  { bg: '#eef2e6', moss: '#1f3a2c', moss2: '#132419', leaf: '#6f9e52', leaf2: '#3f6b3a', rim: '#a77a4c', rim2: '#6e4a2a', water: '#1c3550', glow: '#d8ff73', gold: '#ffc94d', sky: '#0b1a22', name: 'brook' },
  paddy:  { bg: '#f2f0e1', moss: '#26361f', moss2: '#172213', leaf: '#8aa957', leaf2: '#55753a', rim: '#b98d55', rim2: '#7a5530', water: '#203a52', glow: '#e2ff7a', gold: '#ffcf5a', sky: '#10191a', name: 'paddy' },
  bamboo: { bg: '#e8f0ea', moss: '#16322a', moss2: '#0d211b', leaf: '#5d9a68', leaf2: '#346a46', rim: '#9a7a46', rim2: '#5e4524', water: '#173248', glow: '#c9ff80', gold: '#ffd36a', sky: '#08171a', name: 'bamboo' },
  moon:   { bg: '#e9edf4', moss: '#1d2d3b', moss2: '#121c28', leaf: '#6a9a7c', leaf2: '#3d6655', rim: '#8f7a62', rim2: '#5a4836', water: '#22406a', glow: '#dcff8a', gold: '#ffd86e', sky: '#0b1424', name: 'moon' },
  hydra:  { bg: '#efeaf3', moss: '#262640', moss2: '#17172b', leaf: '#5f8f6a', leaf2: '#3a5e4c', rim: '#9a7488', rim2: '#5f4255', water: '#2b3466', glow: '#d4ff86', gold: '#ffcc66', sky: '#100f22', name: 'hydra' },
  dawn:   { bg: '#f4ece8', moss: '#2f2834', moss2: '#1c1820', leaf: '#7c9a5c', leaf2: '#4e6a3e', rim: '#b0805a', rim2: '#704b30', water: '#34365a', glow: '#e6ff86', gold: '#ffc25a', sky: '#1a1420', name: 'dawn' },
};
const SC_ORDER = ['brook', 'paddy', 'bamboo', 'moon', 'hydra', 'dawn'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } }

// ------------------------------------------------------------------ the meadow
// a leaf cut from paper: a pointed oval along a slanted axis, its midrib and veins, a lighter edge where the cut catches the light
function leafShape(g, cx, cy, L, W, a) {
  g.beginPath();
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  const [x0, y0] = P(-L, 0), [x1, y1] = P(L, 0);
  const [c1x, c1y] = P(-L * .35, -W * 1.25), [c2x, c2y] = P(L * .55, -W * 1.05), [c3x, c3y] = P(L * .55, W * 1.05), [c4x, c4y] = P(-L * .35, W * 1.25);
  g.moveTo(x0, y0); g.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1); g.bezierCurveTo(c3x, c3y, c4x, c4y, x0, y0); g.closePath();
}
function drawLeaf(g, C, cx, cy, c, R, mini) {
  const a = -Math.PI / 4 + (R() - .5) * .9, L = c * (.43 + R() * .04), W = c * (.27 + R() * .04);
  // the shade it throws on the moss
  g.fillStyle = 'rgba(0,0,0,.35)'; leafShape(g, cx + c * .03, cy + c * .05, L, W, a); g.fill();
  const tone = R(), base = mix(mix(C.leaf, C.leaf2, tone * .55), C.moss2, .58);   // (at night: the leaves are dim until a firefly lights them)
  const lg = g.createLinearGradient(cx - L, cy - L, cx + L, cy + L); lg.addColorStop(0, rgb(mix(base, [235, 245, 200], .16))); lg.addColorStop(1, rgb(mix(base, C.leaf2, .55)));
  g.fillStyle = lg; leafShape(g, cx, cy, L, W, a); g.fill();
  if (mini) return;
  // the paper: a soft grain of dots
  g.save(); leafShape(g, cx, cy, L, W, a); g.clip();
  for (let k = 0; k < 14; k++) { const px = cx + (R() - .5) * L * 2, py = cy + (R() - .5) * L * 2; g.fillStyle = R() < .5 ? 'rgba(255,255,230,.07)' : 'rgba(10,30,10,.08)'; g.beginPath(); g.arc(px, py, c * (.02 + R() * .03), 0, 7); g.fill(); }
  g.restore();
  // midrib and veins
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
  g.strokeStyle = rgb(mix(base, [230, 240, 190], .35), .55); g.lineWidth = Math.max(.7, c * .022); g.lineCap = 'round';
  g.beginPath(); { const [x, y] = P(-L * .92, 0), [x2, y2] = P(L * .85, 0); g.moveTo(x, y); g.quadraticCurveTo(...P(0, W * .08), x2, y2); } g.stroke();
  g.lineWidth = Math.max(.5, c * .013);
  for (let k = -2; k <= 2; k++) { if (!k) continue; const u = k * L * .28; for (const s of [-1, 1]) { const [x, y] = P(u, 0), [x2, y2] = P(u + L * .22, s * W * .78); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...P(u + L * .06, s * W * .5), x2, y2); g.stroke(); } }
  // the cut edge
  g.strokeStyle = 'rgba(240,255,210,.22)'; g.lineWidth = Math.max(.6, c * .016); leafShape(g, cx, cy, L, W, a); g.stroke();
}
// a pond: a pool cut into the moss, dark water, a sliver of moon and two rings
function drawPond(g, C, x, y, c, R, mini) {
  const cx = x + c / 2, cy = y + c / 2, r = c * .44;
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(cx, cy + c * .02, r * 1.04, r * .96, 0, 0, 7); g.fill();
  const wg = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); wg.addColorStop(0, rgb(mix(C.water, [120, 160, 200], .25))); wg.addColorStop(1, rgb(mix(C.water, [0, 0, 10], .4)));
  g.fillStyle = wg; g.beginPath(); g.ellipse(cx, cy, r, r * .92, 0, 0, 7); g.fill();
  if (mini) return;
  g.fillStyle = 'rgba(255,248,215,.75)'; g.beginPath(); g.arc(cx + r * .28, cy - r * .24, r * .16, 0, 7); g.fill();
  g.fillStyle = rgb(mix(C.water, [0, 0, 10], .2)); g.beginPath(); g.arc(cx + r * .34, cy - r * .3, r * .14, 0, 7); g.fill();
  g.strokeStyle = 'rgba(200,225,255,.22)'; g.lineWidth = Math.max(.6, c * .012);
  for (const k of [.5, .78]) { g.beginPath(); g.ellipse(cx - r * .15, cy + r * .15, r * k * .7, r * k * .42, 0, 0, 7); g.stroke(); }
  // a reed at the edge
  g.strokeStyle = rgb(C.leaf2, .9); g.lineWidth = Math.max(.8, c * .03); g.beginPath(); g.moveTo(cx - r * .8, cy + r * .5); g.quadraticCurveTo(cx - r * .95, cy - r * .1, cx - r * .6, cy - r * .7); g.stroke();
}
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// the whole meadow: the box round it, the moss, the leaves and ponds; (x0, y0) the grid's top left, c a cell
function paintMeadow(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, R = prng(seed), Wd = n * c, mini = !!o.mini;
  const b = mini ? Math.max(2, c * .16) : Math.max(5, c * .24);
  // the wooden box: a frame with a lit top edge and a shade under it, the grain in long strokes
  g.save(); g.shadowColor = 'rgba(40,30,20,.35)'; g.shadowBlur = mini ? b * 1.4 : b * 2.2; g.shadowOffsetY = mini ? 1 : b * .45;
  g.fillStyle = rgb(C.rim); rrect(g, x0 - b, y0 - b, Wd + b * 2, Wd + b * 2, b * .9); g.fill(); g.restore();
  const fg = g.createLinearGradient(x0 - b, y0 - b, x0 + Wd + b, y0 + Wd + b); fg.addColorStop(0, rgb(mix(C.rim, [255, 236, 200], .25))); fg.addColorStop(1, rgb(C.rim2));
  g.fillStyle = fg; rrect(g, x0 - b, y0 - b, Wd + b * 2, Wd + b * 2, b * .9); g.fill();
  if (!mini) { g.save(); rrect(g, x0 - b, y0 - b, Wd + b * 2, Wd + b * 2, b * .9); g.clip(); g.strokeStyle = 'rgba(60,35,15,.18)'; g.lineWidth = Math.max(.6, b * .07);
    for (let k = 0; k < 22; k++) { const yy = y0 - b + R() * (Wd + b * 2); g.beginPath(); g.moveTo(x0 - b, yy); g.bezierCurveTo(x0 + Wd * .3, yy + (R() - .5) * b, x0 + Wd * .7, yy + (R() - .5) * b, x0 + Wd + b, yy + (R() - .5) * b * .5); g.stroke(); }
    g.restore(); }
  // the moss inside: dark, soft blotches of two greens, a fine stipple, a deeper shade along the box's inner edge
  g.fillStyle = rgb(C.moss2); g.fillRect(x0, y0, Wd, Wd);
  if (!mini) {
    g.save(); g.beginPath(); g.rect(x0, y0, Wd, Wd); g.clip();
    for (let k = 0; k < n * n * 2.2; k++) { const px = x0 + R() * Wd, py = y0 + R() * Wd, r = c * (.25 + R() * .45), rg = g.createRadialGradient(px, py, 0, px, py, r);
      rg.addColorStop(0, rgb(mix(C.moss, C.leaf2, R() * .25), .7)); rg.addColorStop(1, rgb(C.moss, 0)); g.fillStyle = rg; g.fillRect(px - r, py - r, r * 2, r * 2); }
    for (let k = 0; k < n * n * 10; k++) { g.fillStyle = R() < .5 ? 'rgba(150,200,120,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(x0 + R() * Wd, y0 + R() * Wd, Math.max(.8, c * .025), Math.max(.8, c * .025)); }
    // little blades of grass between the leaves
    g.strokeStyle = rgb(mix(C.moss, C.leaf2, .5), .5); g.lineWidth = Math.max(.5, c * .014); g.lineCap = 'round';
    for (let k = 0; k < n * n * 1.6; k++) { const px = x0 + R() * Wd, py = y0 + R() * Wd, h = c * (.08 + R() * .1); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (R() - .5) * h, py - h * .5, px + (R() - .5) * h * .8, py - h); g.stroke(); }
    const sw = c * .35; [[0, 1], [1, 0]].forEach(([u, v]) => { const gr = g.createLinearGradient(x0, y0, x0 + u * sw, y0 + v * sw); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x0, y0, u ? sw : Wd, v ? sw : Wd); });
    g.restore();
  } else { g.fillStyle = rgb(C.moss); g.fillRect(x0, y0, Wd, Wd); }
  for (let i = 0; i < P.N; i++) { const x = x0 + (i % n) * c, y = y0 + ((i / n) | 0) * c;
    if (P.hole[i]) drawPond(g, C, x, y, c, R, mini); else drawLeaf(g, C, x + c / 2, y + c / 2, c, R, mini); }
}
// a firefly from above: wings, the head with its red shield, the tail that glows. v: its light 0 (asleep) … 1 (green) … 2 (gold)
function drawFly(g, C, x, y, r, v, o) {
  o = o || {}; if (!(r > .3)) return;
  const a = o.a == null ? -Math.PI / 2 + (o.tilt || 0) : o.a, ca = Math.cos(a), sa = Math.sin(a);
  const P = (u, w) => [x + u * ca - w * sa, y + u * sa + w * ca];
  const on = Math.min(1, v), gold = Math.max(0, Math.min(1, v - 1)), col = mix(C.glow, C.gold, gold), pulse = o.pulse == null ? 1 : o.pulse;
  // the light on the leaf under it
  if (on > .01 && !o.noHalo) { g.save(); g.globalCompositeOperation = 'lighter'; const R2 = r * (3.4 + gold * .8) * (.92 + .08 * pulse), [tx, ty] = P(-r * .4, 0), rg = g.createRadialGradient(tx, ty, 0, tx, ty, R2);
    rg.addColorStop(0, rgb(col, .8 * on)); rg.addColorStop(.3, rgb(col, .42 * on)); rg.addColorStop(.65, rgb(col, .12 * on)); rg.addColorStop(1, rgb(col, 0)); g.fillStyle = rg; g.fillRect(tx - R2, ty - R2, R2 * 2, R2 * 2); g.restore(); }
  // gold (ふたいろ): a second firefly has come to the leaf
  if (gold > .01 && !o.second) { g.save(); g.globalAlpha = Math.min(1, gold * 1.4); drawFly(g, C, x + r * .95, y + r * .55, r * .82, 2, { tilt: (o.tilt || 0) + 2.1, second: 1, noHalo: 1 }); g.restore(); }
  // the shade
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + r * .1, y + r * .14, r * .62, r * .42, a, 0, 7); g.fill();
  // the wings (closed, a little open when it glows)
  const op = on * .25;
  for (const s of [-1, 1]) { const [wx, wy] = P(-r * .05, s * r * (.16 + op * .3)); g.fillStyle = 'rgba(70,55,40,.95)'; g.beginPath(); g.ellipse(wx, wy, r * .62, r * .2, a + s * (.12 + op), 0, 7); g.fill();
    g.strokeStyle = 'rgba(200,180,140,.35)'; g.lineWidth = Math.max(.4, r * .05); g.stroke(); }
  // the tail
  const [tx, ty] = P(-r * .58, 0), tc = on > .01 ? mix([80, 85, 60], mix(col, [255, 255, 240], .35), on) : [72, 78, 58];
  g.fillStyle = rgb(tc); g.beginPath(); g.ellipse(tx, ty, r * .3, r * .24, a, 0, 7); g.fill();
  if (on > .01) { g.save(); g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(tx, ty, 0, tx, ty, r * .7); rg.addColorStop(0, rgb([255, 255, 235], .8 * on)); rg.addColorStop(1, rgb(col, 0)); g.fillStyle = rg; g.beginPath(); g.arc(tx, ty, r * .7, 0, 7); g.fill(); g.restore(); }
  // the head: a red shield with a black spot
  const [hx, hy] = P(r * .45, 0); g.fillStyle = '#c9503a'; g.beginPath(); g.ellipse(hx, hy, r * .22, r * .2, a, 0, 7); g.fill();
  g.fillStyle = '#2a1a16'; g.beginPath(); g.ellipse(hx + ca * r * .02, hy + sa * r * .02, r * .1, r * .08, a, 0, 7); g.fill();
  const [ex, ey] = P(r * .66, 0); g.fillStyle = '#1c1410'; g.beginPath(); g.arc(ex, ey, r * .11, 0, 7); g.fill();
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr((P.J && P.J.b) || '') ^ (P.N * 131)) >>> 0;
// each leaf's firefly sits a little differently (its turn and its place on the leaf)
const flyPose = (P, i) => { const h = hashStr('f' + i + ':' + P.n); return { tilt: ((h % 1000) / 1000 - .5) * 1.4, dx: (((h >> 10) % 100) / 100 - .5) * .12, dy: (((h >> 17) % 100) / 100 - .5) * .12 }; };

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.brook, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, hov = -1, L = null;
  let lv = null, lt = null, lt0 = null;   // each firefly's light: shown, target, when it starts to move
  const fx = [], flash = new Map();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const BM = .6;   // room round the meadow for its box and shade (cells)

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  const fitCell = (p, aw, ah, cap) => Math.min(aw / (p.n + BM), ah / (p.n + BM), cap || 1e9);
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
      cell = fitCell(P, W - pad * 2, H - top - bot, opts.mini ? (opts.cellMax || 64) : W > 900 ? 96 : 84);
      if (top0 > pad && opts.topGapW && H < 520 && W > H * 1.3) { const c2 = fitCell(P, W - pad * 2, H - pad - bot, W > 900 ? 96 : 84); if (c2 > cell * 1.05) { cell = c2; top = pad; } }
    }
    const full = cell * P.n;
    ox = Math.round((W - full) / 2); oy = Math.round(top + (H - top - bot - full) / 2);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintMeadow(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini && cell < 16 });
    L = QE.lights(P, st.m);
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- the light
  // the target light of each firefly; after a tap the ones it reaches change in a ripple from the tapped leaf
  function relight(from) {
    L = QE.lights(P, st.m); const t = now();
    for (const i of P.cells) { const v = L[i]; if (lt[i] !== v) { lt[i] = v; lt0[i] = t; } }
    if (from != null) for (const j of P.nb[from]) if (j !== from) lt0[j] = Math.max(lt0[j], t + 70);
  }
  // ---------------------------------------------------------- drawing
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    // the leaves the pointer would change
    if (hov >= 0 && !cleared && !opts.passive && !(hintFx) && (!opts.preview || opts.preview())) { g.save(); g.strokeStyle = 'rgba(235,255,200,.55)'; g.lineWidth = Math.max(1.2, cell * .035); g.setLineDash([cell * .09, cell * .07]);
      for (const j of P.nb[hov]) { const [x, y] = cxy(j); g.beginPath(); g.arc(x, y, cell * .42, 0, 7); g.stroke(); } g.restore(); }
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.strokeStyle = `rgba(255,230,140,${(.35 + .3 * a).toFixed(3)})`; g.lineWidth = Math.max(1.4, cell * .035); g.setLineDash([cell * .08, cell * .06]);
      (hintFx.cells || []).forEach(i => { if (i === hintFx.i) return; const [x, y] = cxy(i); g.beginPath(); g.arc(x, y, cell * .4, 0, 7); g.stroke(); }); g.restore();
      const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = `rgba(255,214,102,${(.6 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2.2, cell * .07);
      g.beginPath(); g.arc(x, y, cell * (.4 + .04 * a), 0, 7); g.stroke();
      if (hintFx.v === 2) { g.fillStyle = 'rgba(255,224,120,.95)'; g.font = `700 ${Math.max(9, cell * .2)}px Jost, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', x + cell * .3, y - cell * .32); }
      g.restore();
    }
    for (const i of P.cells) {
      const tg = lt[i]; if (t >= lt0[i] && lv[i] !== tg) { const d = .14; lv[i] = tg > lv[i] ? Math.min(tg, lv[i] + d) : Math.max(tg, lv[i] - d); }
      if (lv[i] !== tg) busy = true;
      const [x0, y0] = cxy(i), po = flyPose(P, i), x = x0 + po.dx * cell, y = y0 + po.dy * cell;
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else { busy = true; g.fillStyle = `rgba(255,120,90,${(.35 * (1 - Math.max(0, f))).toFixed(3)})`; g.beginPath(); g.arc(x0, y0, cell * .42, 0, 7); g.fill(); } }
      let lift = 0;
      if (clearFx) { const d = clearFx.at[i]; if (d != null) { const f = (t - clearFx.t0 - d) / 1400; if (f > 0 && f < 1) { lift = Math.sin(f * Math.PI); busy = true; } else if (f <= 0) busy = true; } }
      const pulse = .85 + .15 * Math.sin(t / 420 + i * 1.7);
      drawFly(g, C, x, y - lift * cell * .08, cell * .17 * (1 + lift * .15), lv[i] + lift * .6, { tilt: po.tilt, pulse });
    }
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop(); else if (!opts.mini && !opts.passive && L && P.cells.some(i => L[i])) breathe();
  }
  // the lit fireflies breathe slowly when nothing else moves (a redraw every 120 ms at most)
  let brT = 0; function breathe() { if (brT) return; brT = setTimeout(() => { brT = 0; if (P && !document.hidden) loop(); }, 120); }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function ripple(x, y, col, dur) { fx.push({ t0: now(), dur: dur || 560, draw: f => { g.strokeStyle = col; g.globalAlpha = 1 - f; g.lineWidth = Math.max(1.5, cell * .05); g.beginPath(); g.arc(x, y, cell * (.2 + f * 1.05), 0, 7); g.stroke(); } }); }
  function sparks(x, y, nn, cols, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.4 + R()) * cell * .5, c: cols[i % cols.length], s: 1 + R() * 1.8, up: cell * (.4 + R() * .9) });
    fx.push({ t0: now() + (delay || 0), dur: 1400, draw: f => { g.globalCompositeOperation = 'lighter'; parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = (1 - f) * (.6 + .4 * Math.sin(f * 20 + p.a)); g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d * .5 - f * p.up, p.s * (1 - f * .4), 0, 7); g.fill(); }); } });
  }

  // ---------------------------------------------------------- moves
  const onCount = () => { let c = 0; for (const i of P.cells) if (L[i]) c++; return c; };
  function afterChange(changed, how, from) {
    relight(from);
    if (opts.onMove) opts.onMove(st, { type: how, cells: changed });
    if (QE.done(P, st)) win();
    kick();
  }
  function tapAt(i, how) {
    if (!P || cleared || i < 0 || P.hole[i]) return false;
    QE.press(P, st, i); hintFx = null;
    const S = SND(), [x, y] = cxy(i);
    ripple(x, y, 'rgba(225,255,170,.75)');
    const left = QE.lights(P, st.m); let on = 0; for (const j of P.cells) if (left[j]) on++;
    if (S && S.plank) S.plank(P.K - on, P.K); hap(8);
    afterChange([i], how || 'tap', i);
    return true;
  }
  function win() {
    cleared = true; pen = null; hintFx = null; hov = -1;
    const at = new Array(P.N).fill(null); let last = 0; const step = clamp(900 / P.n, 50, 130);
    for (const i of P.cells) { const d = ((i / P.n) | 0) * step + (i % P.n) * step * .3; at[i] = d; last = Math.max(last, d); }
    clearFx = { t0: now() + 160, at, dur: last + 2200 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(1100, 420 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.K); } catch (e) {}
    P.cells.forEach(i => { const [x, y] = cxy(i); setTimeout(() => { if (P !== P0 || !cleared) return; sparks(x, y, 4, ['#f4ffb0', '#d8ff73', '#fff6d0']); kick(); }, 200 + at[i]); });
    // the moon's light runs over the meadow
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 160 + last * .5, dur: 1300, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(200,220,255,0)'); lg.addColorStop(.5, `rgba(215,230,255,${(.26 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(200,220,255,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { if (!P) return -1; const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  function down(x, y, id) {
    if (!P || cleared) return;
    const i = cellAt(x, y); if (i < 0) return;
    if (P.hole[i]) { flash.set(i, { t0: now() }); kick(); return; }
    pen = { i, x0: x, y0: y, id };
  }
  function up(x, y) {
    if (!pen) return; const p0 = pen; pen = null;
    const i = x == null ? p0.i : cellAt(x, y);
    if (i === p0.i) tapAt(i, 'tap');
  }
  const onDown = ev => { if (ev.button > 0) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId); };
  const onMove = ev => { if (opts.passive || ev.pointerType === 'touch') return; const [x, y] = loc(ev), i = cellAt(x, y), h = i >= 0 && P && !P.hole[i] ? i : -1; if (h !== hov) { hov = h; kick(); } };
  const onLeave = () => { if (hov >= 0) { hov = -1; kick(); } };
  const onUp = ev => { const [x, y] = loc(ev); up(x, y); };
  const onCancel = () => { pen = null; kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel); cv.addEventListener('pointerleave', onLeave);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }
  const lightNow = () => { lv = new Float32Array(P.N); lt = new Float32Array(P.N); lt0 = new Float64Array(P.N); L = QE.lights(P, st.m); for (const i of P.cells) lv[i] = lt[i] = L[i]; };

  return {
    load(p, s) { P = p; st = s || QE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; hov = -1; fx.length = 0; flash.clear();
      if (!P.sol && !opts.mini) { try { P.sol = QE.solve(P); } catch (e) {} }
      lightNow(); layout(); },
    reset() { if (!P) return; const had = st.m.some(v => v);
      st.m.fill(0); st.hist.length = 0; st.base = 0; cleared = false; clearFx = null; hintFx = null; relight(null);
      const S = SND(); if (S && S.unplank && had) S.unplank(0, P.K); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = QE.undo(P, st); if (!h) return false; hintFx = null;
      const S = SND(); if (S && S.unplank) S.unplank(onCount(), P.K); relight(h.length === 1 ? h[0][0] : null);
      const [x, y] = cxy(h[0][0]); ripple(x, y, 'rgba(200,215,255,.5)', 420);
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.brook; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); clearTimeout(brT); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); cv.removeEventListener('pointerleave', onLeave); P = null; },
    press(i) { return tapAt(i, 'auto'); },
    set(i) { return tapAt(i, 'auto'); },
    select() {},
    hintAt(i, v, cells) { hintFx = i < 0 ? null : { kind: 'step', i, v: v || 1, cells: cells || (P ? P.nb[i] : []) }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1); else if (type === 'up') up(x, y); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    edgeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, r: cell * .4, ox, oy, gut: 0, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the meadow and its fireflies
// o: { ink: 1 — cleared (the fireflies asleep under a moonlit wash), at: { x, y, w, h, d } (a box of a shared canvas), pad, clear }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.brook;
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
  const c = room / (P.n + .5), x0 = (w - c * P.n) / 2, y0 = (h - c * P.n) / 2;
  if (!(c > .8)) { g.restore(); return; }
  paintMeadow(g, P, T, x0, y0, c, seedOf(P), { mini: c < 16 });
  const C = colOf[T.name], done = (o.ink || 0) >= 1;
  for (const i of P.cells) { const v = done ? 0 : P.init[i], x = x0 + (i % P.n + .5) * c, y = y0 + ((i / P.n | 0) + .5) * c;
    if (c >= 14) { const po = flyPose(P, i); drawFly(g, C, x + po.dx * c, y + po.dy * c, c * .17, v, { tilt: po.tilt }); }
    else if (v) { g.save(); g.globalCompositeOperation = 'lighter'; const col = v > 1 ? C.gold : C.glow, rg = g.createRadialGradient(x, y, 0, x, y, c * .55); rg.addColorStop(0, rgb(col, .95)); rg.addColorStop(.4, rgb(col, .45)); rg.addColorStop(1, rgb(col, 0)); g.fillStyle = rg; g.fillRect(x - c * .55, y - c * .55, c * 1.1, c * 1.1); g.restore(); } }
  if (done) { g.fillStyle = 'rgba(200,215,255,.10)'; g.fillRect(x0, y0, c * P.n, c * P.n); }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.leaf, C.moss, C.glow, C.rim]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.HotaruBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintMeadow, drawFly, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
