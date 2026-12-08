/* ブラックホールさがし — the board: a star chart in a brass ring of lamps. Canvas, no library.
   Two canvases: the sky (the chart, its stars, the ring and the unlit lamps: drawn when the size or the scene changes) and, over it,
   what moves (the marks, the lamps' answers, the light, the reveal). Nothing is drawn while nothing moves.
   The player taps a lamp to send light in, taps a cell to mark it (black hole → empty → nothing). The light's way inside is never
   shown until the box is solved (that is the game); only where it comes out.
   API (window.BlackHoleBoard): create(canvas, opts) → board, thumb(canvas, P, scene, opts), SCENES, SC_ORDER, sceneOf, PALETTES,
   palOfStage, palOfDaily, stops, journey, PAIR. */
(function () {
'use strict';
const HE = window.BlackHoleEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), out2: t => 1 - (1 - t) * (1 - t), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const reduced = () => false;   // (規定: the device's "reduce motion" does not cut the game's animations)

/* the skies: a star chart's mood, changing every ten stages (calm inks, never neon).
   sky0 → sky1: the chart from its top to its bottom; line: the chart's fine grid; star: the small stars; ring / ring2: the brass of the
   lamp ring; glass: an unlit lamp; beam: the light; ink: the player's marks; hole: the black hole's ring (the light it bends);
   bg: the page round the board */
const SCENES = {
  dusk:     { sky0: '#2b3160', sky1: '#463a6b', line: '#8e93c8', star: '#fff1d2', ring: '#c9a86a', ring2: '#7d6236', glass: '#262a4c', beam: '#ffdf9a', ink: '#ffe9b8', hole: '#ffcf86', bg: '#17142e', name: 'dusk' },
  midnight: { sky0: '#151c38', sky1: '#232c4f', line: '#7c8bc2', star: '#e9f0ff', ring: '#b9a47a', ring2: '#6c5b3c', glass: '#1a2140', beam: '#d6e8ff', ink: '#e4ecff', hole: '#b8d3ff', bg: '#0d1226', name: 'midnight' },
  aurora:   { sky0: '#112b3b', sky1: '#1d4450', line: '#79b6b0', star: '#e8fff4', ring: '#b7aa7c', ring2: '#675d3c', glass: '#16323e', beam: '#c4f3da', ink: '#e2fff0', hole: '#9fe6c2', bg: '#0b1c24', name: 'aurora' },
  nebula:   { sky0: '#2a1a38', sky1: '#45284b', line: '#b18fbe', star: '#fff0f6', ring: '#c9a473', ring2: '#7a5838', glass: '#2c1d38', beam: '#ffd0dc', ink: '#ffe6ee', hole: '#ffb7c9', bg: '#1a1126', name: 'nebula' },
  dawn:     { sky0: '#2d3c61', sky1: '#6a5672', line: '#a6a8cf', star: '#fff4e2', ring: '#d0ac73', ring2: '#81603a', glass: '#2c3656', beam: '#ffe6b8', ink: '#fff0d6', hole: '#ffd29a', bg: '#1b1a31', name: 'dawn' },
  deep:     { sky0: '#0e1120', sky1: '#1b1d33', line: '#7376a6', star: '#f1ecff', ring: '#aa9c7d', ring2: '#5f553f', glass: '#151729', beam: '#eae2ff', ink: '#efeaff', hole: '#cbbcff', bg: '#0a0b16', name: 'deep' },
};
const SC_ORDER = ['dusk', 'midnight', 'aurora', 'nebula', 'dawn', 'deep'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) if (typeof SCENES[k][c] === 'string' && SCENES[k][c][0] === '#') colOf[k][c] = hex(SCENES[k][c]); }
// the colours of the light's ways (a detour's two lamps share one): soft, far apart in hue, readable with a dark number
const PAIR = ['#f2b36b', '#8fc7f2', '#a8dc8f', '#f2a0b6', '#c6a8f0', '#f0d873', '#7fd6cc', '#f0a787', '#b5c0f2', '#d4e48a', '#e9b2e4', '#9fd0a4', '#f5c7a0', '#a6dcef', '#e6c28f', '#c8b6d8'];

// ------------------------------------------------------------------ the sky (a still picture per size and scene)
function paintSky(g, w, h, T, seed, box, opt) {
  const C = colOf[T.name], R = prng(seed || 7);
  const lg = g.createLinearGradient(0, 0, w * .3, h);
  lg.addColorStop(0, rgb(C.sky0)); lg.addColorStop(1, rgb(C.sky1));
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  // clouds of faint light (painted, big and soft)
  const n = opt && opt.mini ? 5 : 14;
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = (.18 + R() * .3) * Math.max(w, h), light = R() < .55;
    const rg = g.createRadialGradient(x, y, 0, x, y, r), c = light ? mix(C.sky1, C.line, .5) : mix(C.sky0, [0, 0, 0], .35);
    rg.addColorStop(0, rgb(c, light ? .16 : .22)); rg.addColorStop(1, rgb(c, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // stars: many tiny, a few brighter with a soft cross
  const m = Math.round(w * h / (opt && opt.mini ? 900 : 520));
  for (let i = 0; i < m; i++) {
    const x = R() * w, y = R() * h, big = R() < .06, a = .25 + R() * .55, s = big ? .9 + R() * .9 : .35 + R() * .5;
    g.fillStyle = rgb(C.star, a); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    if (big && !(opt && opt.mini)) { g.strokeStyle = rgb(C.star, a * .35); g.lineWidth = .6; g.beginPath(); g.moveTo(x - s * 4, y); g.lineTo(x + s * 4, y); g.moveTo(x, y - s * 4); g.lineTo(x, y + s * 4); g.stroke(); }
  }
}
// the chart inside the ring: a darker plate with a fine grid and the cells' corner crosses (the coordinates of a star atlas)
function paintField(g, T, x0, y0, cw, W, H, opt) {
  const C = colOf[T.name], fw = cw * W, fh = cw * H;
  g.save();
  const rr = Math.min(cw * .22, 10);
  g.beginPath(); g.roundRect ? g.roundRect(x0, y0, fw, fh, rr) : g.rect(x0, y0, fw, fh); g.clip();
  g.fillStyle = rgb(mix(C.sky0, [0, 0, 0], .28), .55); g.fillRect(x0, y0, fw, fh);
  // a gentle vignette towards the plate's middle (the eye rests there)
  const vg = g.createRadialGradient(x0 + fw / 2, y0 + fh / 2, Math.min(fw, fh) * .1, x0 + fw / 2, y0 + fh / 2, Math.max(fw, fh) * .75);
  vg.addColorStop(0, rgb(mix(C.sky1, C.line, .18), .22)); vg.addColorStop(1, rgb(C.sky0, 0)); g.fillStyle = vg; g.fillRect(x0, y0, fw, fh);
  // the grid
  g.strokeStyle = rgb(C.line, opt && opt.mini ? .2 : .18); g.lineWidth = opt && opt.mini ? .6 : 1;
  g.beginPath();
  for (let i = 1; i < W; i++) { const x = Math.round(x0 + i * cw) + .5; g.moveTo(x, y0); g.lineTo(x, y0 + fh); }
  for (let j = 1; j < H; j++) { const y = Math.round(y0 + j * cw) + .5; g.moveTo(x0, y); g.lineTo(x0 + fw, y); }
  g.stroke();
  if (!(opt && opt.mini)) {
    // small crosses at the corners (brighter than the grid), the chart's marks
    g.strokeStyle = rgb(C.line, .42); g.lineWidth = 1; const k = Math.max(2, cw * .07);
    g.beginPath();
    for (let i = 1; i < W; i++) for (let j = 1; j < H; j++) { const x = Math.round(x0 + i * cw) + .5, y = Math.round(y0 + j * cw) + .5; g.moveTo(x - k, y); g.lineTo(x + k, y); g.moveTo(x, y - k); g.lineTo(x, y + k); }
    g.stroke();
  }
  g.restore();
  // the plate's edge: a thin bright line
  g.strokeStyle = rgb(C.line, .5); g.lineWidth = opt && opt.mini ? .8 : 1.2;
  g.beginPath(); g.roundRect ? g.roundRect(x0 + .5, y0 + .5, fw - 1, fh - 1, rr) : g.rect(x0 + .5, y0 + .5, fw - 1, fh - 1); g.stroke();
}
// the brass ring round the chart (a band one cell wide holding the lamps)
function paintRing(g, T, x0, y0, cw, W, H, opt) {
  const C = colOf[T.name], ow = cw * (W + 2), oh = cw * (H + 2), bx = x0 - cw, by = y0 - cw, rad = cw * .5;
  g.save();
  // the band: dark with a brass rim on both sides
  g.beginPath(); g.roundRect ? g.roundRect(bx + cw * .06, by + cw * .06, ow - cw * .12, oh - cw * .12, rad) : g.rect(bx, by, ow, oh);
  const bg = g.createLinearGradient(bx, by, bx + ow * .4, by + oh);
  bg.addColorStop(0, rgb(mix(C.sky0, [0, 0, 0], .45), .72)); bg.addColorStop(1, rgb(mix(C.sky1, [0, 0, 0], .5), .72));
  g.fillStyle = bg; g.fill();
  const lw = Math.max(1.2, cw * .05);
  const brass = g.createLinearGradient(bx, by, bx + ow, by + oh); brass.addColorStop(0, rgb(mix(C.ring, [255, 255, 255], .25))); brass.addColorStop(.5, rgb(C.ring)); brass.addColorStop(1, rgb(C.ring2));
  g.strokeStyle = brass; g.lineWidth = lw; g.stroke();
  // ticks between the lamps (the dial's divisions)
  if (!(opt && opt.mini)) {
    g.strokeStyle = rgb(C.ring, .5); g.lineWidth = Math.max(1, cw * .025);
    g.beginPath();
    for (let i = 0; i <= W; i++) { const x = x0 + i * cw; g.moveTo(x, by + cw * .16); g.lineTo(x, by + cw * .3); g.moveTo(x, y0 + H * cw + cw * .7); g.lineTo(x, y0 + H * cw + cw * .84); }
    for (let j = 0; j <= H; j++) { const y = y0 + j * cw; g.moveTo(bx + cw * .16, y); g.lineTo(bx + cw * .3, y); g.moveTo(x0 + W * cw + cw * .7, y); g.lineTo(x0 + W * cw + cw * .84, y); }
    g.stroke();
  }
  g.restore();
}
// an unlit lamp: a brass bezel round a dark glass, its little window facing the chart
function paintLamp(g, T, x, y, r, side, opt) {
  const C = colOf[T.name];
  const br = g.createLinearGradient(x - r, y - r, x + r, y + r); br.addColorStop(0, rgb(mix(C.ring, [255, 255, 255], .35))); br.addColorStop(.55, rgb(C.ring)); br.addColorStop(1, rgb(C.ring2));
  g.fillStyle = br; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  const gl = g.createRadialGradient(x - r * .25, y - r * .3, r * .1, x, y, r * .78); gl.addColorStop(0, rgb(mix(C.glass, C.line, .35))); gl.addColorStop(1, rgb(C.glass));
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * .74, 0, 7); g.fill();
  // the window's little arrow (which way the light goes in): a soft chevron
  if (!(opt && opt.mini) && r > 7) {
    const a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side];   // top lamps shine down, right ones left, bottom ones up, left ones right
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = rgb(C.ring, .55); g.lineWidth = Math.max(1, r * .12); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-r * .12, -r * .26); g.lineTo(r * .16, 0); g.lineTo(-r * .12, r * .26); g.stroke(); g.restore();
  }
}
// a black hole (revealed): the dark core, a thin bright ring of bent light, a faint swirl of the light it pulls (seeded, still)
function drawHole(g, T, x, y, r, seed, t, opt) {
  const C = colOf[T.name], R = prng(seed || 3);
  t = t == null ? 1 : t;
  g.save(); g.globalAlpha *= clamp(t * 1.4, 0, 1);
  // the glow of the disc of light round it
  const halo = g.createRadialGradient(x, y, r * .5, x, y, r * 1.6); halo.addColorStop(0, rgb(C.hole, .32)); halo.addColorStop(1, rgb(C.hole, 0));
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 1.6, 0, 7); g.fill();
  // the swirl: a few arcs leaning in
  g.lineCap = 'round';
  const spin = (opt && opt.spin) || 0;
  for (let i = 0; i < 5; i++) {
    const a0 = R() * 6.28 + spin, len = 1.6 + R() * 1.4, rr = r * (.78 + R() * .5);
    g.strokeStyle = rgb(mix(C.hole, [255, 255, 255], .25), .22 + R() * .25); g.lineWidth = Math.max(.8, r * (.05 + R() * .05));
    g.beginPath(); g.arc(x, y, rr, a0, a0 + len); g.stroke();
  }
  // the core
  const core = g.createRadialGradient(x, y, 0, x, y, r * .72); core.addColorStop(0, '#000'); core.addColorStop(.75, '#05040a'); core.addColorStop(1, rgb(mix(C.sky0, [0, 0, 0], .6)));
  g.fillStyle = core; g.beginPath(); g.arc(x, y, r * .7 * (.6 + .4 * ease.back(clamp(t, 0, 1))), 0, 7); g.fill();
  // the photon ring
  g.strokeStyle = rgb(mix(C.hole, [255, 255, 255], .45), .9); g.lineWidth = Math.max(1, r * .07);
  g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.stroke();
  g.restore();
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const scv = document.createElement('canvas'); scv.className = 'bh-sky'; scv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(scv, cv); }
  scv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeS = () => { scv.style.left = cv.offsetLeft + 'px'; scv.style.top = cv.offsetTop + 'px'; scv.style.width = cv.offsetWidth + 'px'; scv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.dusk, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0, lr = 12;
  let raf = 0, cleared = false, reveal = null, hintFx = null, press = null, lockIn = false;
  const fx = [];            // short effects: { t0, dur, draw(f) }
  const flights = [];       // light on its way: { p, t0, res, out, k }
  const pops = new Map();   // port → t0 (its answer appearing) · 'c'+cell → t0 (a mark set)
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const emit = (ev) => { if (opts.onMove) opts.onMove(st, ev); };

  // ---------------------------------------------------------- layout: the field W×H inside a ring one cell wide
  let fixCap = 0, framedOn = false;
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeS(); scv.width = cv.width; scv.height = cv.height;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    const gw = P.W + 2, gh = P.H + 2;
    const top0 = opts.topGap ? (+opts.topGap() || 0) : 0;
    const pad = opts.mini ? Math.max(6, Math.min(W, H) * .03) : clamp(Math.min(W, H) * .02, 4, 18);
    const bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0);
    let top = Math.max(pad, top0);
    const capC = framedOn && fixCap ? fixCap : opts.mini ? (opts.cellMax || 96) : W > 900 ? 96 : 84;
    cell = Math.min((W - pad * 2) / gw, (H - top - bot) / gh, capC);
    // a label in the top-left corner (the scene chip): if the ring's corner is free under it, the board may rise into its band
    if (top0 > pad && opts.topGapW) { const c2 = Math.min((W - pad * 2) / gw, (H - pad - bot) / gh, capC), chW = +opts.topGapW() || 0;
      if (c2 > cell * 1.04 && (W - c2 * gw) / 2 + c2 * .95 > chW + 4) { cell = c2; top = pad; } }
    cell = Math.floor(cell * 4) / 4;
    ox = Math.round((W - cell * gw) / 2 + cell); oy = Math.round(top + (H - top - bot - cell * gh) / 2 + cell);
    lr = cell * .36;
    paint();
  }
  function paint() {
    const sg = scv.getContext('2d'); sg.setTransform(dpr, 0, 0, dpr, 0, 0);
    sg.clearRect(0, 0, W, H);
    paintSky(sg, W, H, T, (P.W * 31 + P.H * 7 + P.n) | 0, null, { mini: opts.mini });
    paintRing(sg, T, ox, oy, cell, P.W, P.H, { mini: opts.mini });
    paintField(sg, T, ox, oy, cell, P.W, P.H, { mini: opts.mini });
    for (let p = 0; p < P.NP; p++) { const [x, y] = portXY(p); paintLamp(sg, T, x, y, lr, P.g.side(p), { mini: opts.mini }); }
    draw();
  }
  const cellXY = c => [ox + (c % P.W + .5) * cell, oy + (Math.floor(c / P.W) + .5) * cell];
  function portXY(p) { const q = P.g.port[p]; return [ox + (q.x + .5) * cell, oy + (q.y + .5) * cell]; }

  // ---------------------------------------------------------- state
  // st: { shots: [{ p, r, out, k }], marks: Int8Array (0 · 1 black hole · 2 empty), hist: [[cell, before]], pen }
  const newState = () => ({ shots: [], marks: new Int8Array(P.W * P.H), hist: [], pen: 0 });
  // what a lamp shows: null (not used), or { s: the shot, end: 'in' | 'out' }
  function lampOf(p) { for (const s of st.shots) { if (s.p === p) return { s, end: 'in' }; if (s.r === 'X' && s.out === p) return { s, end: 'out' }; } return null; }
  const nextPair = () => st.shots.filter(s => s.r === 'X').length;
  const marked = () => { let n = 0; for (let i = 0; i < st.marks.length; i++) if (st.marks[i] === 1) n++; return n; };

  // ---------------------------------------------------------- drawing
  function draw() {
    draw.n = (draw.n || 0) + 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!P) return;
    const tn = now(); let busy = false;
    const C = colOf[T.name];
    // the reveal: every ray's true way (light lines), then the black holes
    if (reveal) {
      const f = (tn - reveal.t0) / reveal.dur; if (f < 1) busy = true;
      drawReveal(clamp(f, 0, 1), tn);
    }
    // the hint: a cell ring or a lamp ring (golden, breathing)
    if (hintFx) { busy = true; const a = .55 + .45 * Math.sin(tn / 260);
      if (hintFx.kind === 'cell') { const [x, y] = cellXY(hintFx.c); g.strokeStyle = `rgba(255,214,120,${a})`; g.lineWidth = Math.max(2, cell * .07); g.setLineDash([cell * .12, cell * .08]); g.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88); g.setLineDash([]); }
      else if (hintFx.kind === 'port') { const [x, y] = portXY(hintFx.p); g.strokeStyle = `rgba(255,214,120,${a})`; g.lineWidth = Math.max(2, cell * .07); g.beginPath(); g.arc(x, y, lr * 1.35, 0, 7); g.stroke(); } }
    // the player's marks
    for (let c = 0; c < st.marks.length; c++) {
      const m = st.marks[c]; if (!m) continue;
      const [x, y] = cellXY(c), t0 = pops.get('c' + c), f = t0 ? clamp((tn - t0) / 260, 0, 1) : 1; if (f < 1) busy = true;
      const s = ease.back(f);
      if (reveal && reveal.done && m === 1 && P.at[c]) continue;   // the true one is drawn by the reveal
      if (m === 1) drawGuess(x, y, cell * .36 * s, reveal && reveal.done ? (P.at[c] ? 'ok' : 'bad') : '');
      else { g.strokeStyle = rgb(C.ink, .5 * f); g.lineWidth = Math.max(1.2, cell * .045); g.lineCap = 'round'; const k = cell * .12 * s;
        g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke(); }
    }
    // the press feedback on a cell
    if (press && press.c >= 0 && !press.moved) { const [x, y] = cellXY(press.c); g.fillStyle = rgb(C.ink, .08); g.fillRect(x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2); }
    // the lamps' answers
    for (let p = 0; p < P.NP; p++) {
      const L = lampOf(p); const [x, y] = portXY(p);
      if (press && press.p === p) { g.fillStyle = rgb(C.beam, .18); g.beginPath(); g.arc(x, y, lr * 1.3, 0, 7); g.fill(); }
      if (!L) continue;
      const t0 = pops.get(p), f = t0 ? clamp((tn - t0) / 360, 0, 1) : 1; if (f < 1 || (t0 && tn - t0 < 900)) busy = true;
      drawAnswer(x, y, L, f, t0 ? tn - t0 : 1e9);
    }
    // the light in flight (from the lamp into the dark, and out again elsewhere)
    for (let i = flights.length - 1; i >= 0; i--) { const F = flights[i], el = tn - F.t0; busy = true; if (!drawFlight(F, el)) flights.splice(i, 1); }
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i], f = (tn - e.t0) / e.dur; if (f < 0) { busy = true; continue; } if (f >= 1) { fx.splice(i, 1); continue; } busy = true; e.draw(f); }
    if (busy) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  // a guess: a dark disc with a dashed ring in the player's ink (not the real thing: that is revealed only at the end)
  function drawGuess(x, y, r, how) {
    const C = colOf[T.name];
    g.fillStyle = 'rgba(4,4,12,.78)'; g.beginPath(); g.arc(x, y, r * .78, 0, 7); g.fill();
    g.strokeStyle = how === 'bad' ? 'rgba(240,120,110,.95)' : rgb(C.ink, .92); g.lineWidth = Math.max(1.4, r * .13);
    g.setLineDash([r * .32, r * .2]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]);
    if (how === 'bad') { g.strokeStyle = 'rgba(240,120,110,.95)'; g.lineWidth = Math.max(1.6, r * .14); const k = r * .4; g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke(); }
  }
  // a lamp's answer: H a swallowed light (a black dot in a pale glass), R a light come straight back (a U), a detour: its colour and number
  function drawAnswer(x, y, L, f, age) {
    const C = colOf[T.name], s = L.s, r = lr * .74 * ease.back(f);
    g.save();
    if (age < 900) { const a = 1 - age / 900; g.fillStyle = rgb(s.r === 'X' ? hex(PAIR[s.k % PAIR.length]) : C.beam, .35 * a); g.beginPath(); g.arc(x, y, lr * (1.2 + .6 * (age / 900)), 0, 7); g.fill(); }
    if (s.r === 'H') {
      g.fillStyle = rgb(mix(C.beam, [255, 255, 255], .4)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = '#0b0a14'; g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.fill();
      g.strokeStyle = rgb(C.hole, .9); g.lineWidth = Math.max(1, r * .1); g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.stroke();
    } else if (s.r === 'R') {
      g.fillStyle = rgb(mix(C.beam, [255, 255, 255], .25)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      // a U-turn arrow pointing back out of the chart
      const side = P.g.side(s.p), a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side];
      g.translate(x, y); g.rotate(a); g.strokeStyle = '#3b2f1d'; g.lineWidth = Math.max(1.4, r * .17); g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-r * .45, -r * .3); g.lineTo(r * .1, -r * .3); g.arc(r * .1, 0, r * .3, -Math.PI / 2, Math.PI / 2); g.lineTo(-r * .45, r * .3); g.stroke();
      g.beginPath(); g.moveTo(-r * .2, r * .08); g.lineTo(-r * .48, r * .3); g.lineTo(-r * .2, r * .52); g.stroke();
    } else {
      const col = hex(PAIR[s.k % PAIR.length]);
      g.fillStyle = rgb(col); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = rgb(mix(col, [255, 255, 255], .55)); g.lineWidth = Math.max(1, r * .08); g.beginPath(); g.arc(x, y, r * .92, 0, 7); g.stroke();
      if (r > 5) { g.fillStyle = '#231b2e'; g.font = `700 ${Math.round(r * 1.05)}px Jost, "Zen Maru Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s.k + 1), x, y + r * .05); }
    }
    g.restore();
  }
  // the light: a short bright stroke from the lamp into the chart that fades into the dark (its way is secret), then — for a detour
  // or a reflection — a stroke coming out at the lamp where it leaves. The time is the same whatever the way (no clue in it).
  const FL_IN = 380, FL_GAP = 260, FL_OUT = 380;
  function drawFlight(F, el) {
    const C = colOf[T.name];
    const beam = (p, f, outward) => {   // f 0..1 along a stroke 1.6 cells long from the lamp inwards (or outwards)
      const q = P.g.port[p], [x, y] = portXY(p), dx = HE.DX[q.d], dy = HE.DY[q.d], L = cell * 1.6;
      const head = outward ? 1 - f : f, tail = Math.max(0, head - .55);
      const ax = x + dx * L * tail, ay = y + dy * L * tail, bx = x + dx * L * head, by = y + dy * L * head;
      const fade = outward ? 1 - Math.max(0, f - .7) / .3 : 1 - Math.max(0, f - .55) / .45;
      const gr = g.createLinearGradient(ax, ay, bx, by); gr.addColorStop(0, rgb(C.beam, 0)); gr.addColorStop(1, rgb(C.beam, .95 * fade));
      g.save(); g.lineCap = 'round';
      g.strokeStyle = gr; g.lineWidth = Math.max(2, cell * .1); g.shadowColor = rgb(C.beam, .6 * fade); g.shadowBlur = cell * .25;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.restore();
    };
    if (el < FL_IN) { beam(F.p, el / FL_IN, false); return true; }
    if (F.res === 'H') {
      if (el < FL_IN + 420) { const f = (el - FL_IN) / 420, [x, y] = portXY(F.p), q = P.g.port[F.p], cx = x + HE.DX[q.d] * cell * 1.2, cy = y + HE.DY[q.d] * cell * 1.2;
        // the light is pulled in: a small dark swirl where it vanished
        g.save(); g.globalAlpha = (1 - f) * .8; g.strokeStyle = rgb(C.beam); g.lineWidth = Math.max(1, cell * .04);
        for (let i = 0; i < 3; i++) { const a = f * 6 + i * 2.1, rr = cell * .3 * (1 - f); g.beginPath(); g.arc(cx, cy, rr, a, a + 1.4); g.stroke(); }
        g.restore(); return true; }
      return false;
    }
    if (el < FL_IN + FL_GAP) return true;
    if (el < FL_IN + FL_GAP + FL_OUT) { beam(F.out, (el - FL_IN - FL_GAP) / FL_OUT, true); return true; }
    return false;
  }
  // the reveal (the box solved, or the answer shown): each fired ray drawn along its true way, one after another, then the holes
  function drawReveal(f, tn) {
    const C = colOf[T.name], R = reveal, nS = R.paths.length, per = nS ? .62 / nS : 0;
    // the holes come in during the first third
    const hf = clamp(f / .32, 0, 1);
    P.A.forEach((c, i) => { const [x, y] = cellXY(c), t = clamp(hf * 1.6 - i * .12, 0, 1); if (t > 0) drawHole(g, T, x, y, cell * .4, c * 7 + 1, t, { spin: (tn / 2400) % 6.28 }); });
    R.paths.forEach((pt, i) => {
      const t = clamp((f - .25 - i * per * .7) / Math.max(.12, per * 2), 0, 1); if (t <= 0) return;
      const col = pt.k >= 0 ? hex(PAIR[pt.k % PAIR.length]) : C.beam, pts = pt.pts;
      // length-proportional drawing
      let L = 0; const seg = []; for (let j = 1; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(d); L += d; }
      let left = L * ease.inout(t);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = rgb(col, .9); g.lineWidth = Math.max(1.6, cell * .07); g.shadowColor = rgb(col, .55); g.shadowBlur = cell * .18;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let j = 1; j < pts.length && left > 0; j++) { const d = seg[j - 1], u = Math.min(1, left / (d || 1)); g.lineTo(pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u); left -= d; }
      g.stroke(); g.restore();
    });
    if (f >= 1 && !R.done) { R.done = true; if (R.cb) setTimeout(R.cb, 0); }
  }
  // a ray's way as points on the canvas: from the lamp's centre, through the cells' centres, to the exit lamp (or into the hole)
  function pathPts(p) {
    const r = HE.fire(P, p, null, true), pts = [];
    r.path.forEach(([x, y]) => { const X = ox + (x + .5) * cell, Y = oy + (y + .5) * cell; const L = pts[pts.length - 1]; if (!L || L[0] !== X || L[1] !== Y) pts.push([X, Y]); });
    if (r.r === 'H') { const l = pts[pts.length - 1], b = pts[pts.length - 2]; if (l && b) pts[pts.length - 1] = [b[0] + (l[0] - b[0]) * .62, b[1] + (l[1] - b[1]) * .62]; }
    if (r.r === 'R' && pts.length === 1) { const q = P.g.port[p]; pts.push([pts[0][0] + HE.DX[q.d] * cell * .5, pts[0][1] + HE.DY[q.d] * cell * .5], pts[0].slice()); }
    return pts;
  }

  // ---------------------------------------------------------- actions
  function fire(p, how) {
    if (!P || cleared || lockIn) return null;
    if (lampOf(p)) {   // a lamp already used: show its partner
      const L = lampOf(p); const other = L.s.r === 'X' ? (L.end === 'in' ? L.s.out : L.s.p) : p; pops.set(p, now()); if (other !== p) pops.set(other, now());
      emit({ type: 'used', p }); kick(); return null; }
    const r = HE.fire(P, p), shot = { p, r: r.r, out: r.out, k: r.r === 'X' ? nextPair() : -1 };
    st.shots.push(shot); hintFx = null;
    const t0 = now(); flights.push({ p, t0, res: r.r, out: r.r === 'X' ? r.out : r.r === 'R' ? p : -1 });
    const S = SND(); if (S && S.fire) S.fire();
    const land = r.r === 'H' ? FL_IN + 120 : FL_IN + FL_GAP + (r.r === 'R' ? FL_OUT * .9 : FL_OUT * .9);
    lockIn = !how;
    setTimeout(() => { lockIn = false; if (!P || st.shots.indexOf(shot) < 0) return; pops.set(p, now()); if (r.r === 'X') pops.set(r.out, now());
      if (S) { if (r.r === 'H' && S.hit) S.hit(); else if (r.r === 'R' && S.reflect) S.reflect(); else if (S.exit) S.exit(shot.k); }
      hap(r.r === 'H' ? [14] : r.r === 'R' ? [6, 40, 6] : [6]);
      emit({ type: 'shot', shot }); kick(); }, how === 'instant' ? 0 : land);
    kick(); return shot;
  }
  function setMark(c, v, how) {
    if (!P || cleared) return false;
    const v0 = st.marks[c]; if (v0 === v) return false;
    if (v === 1 && marked() >= P.n && how !== 'force') { emit({ type: 'full', c }); return false; }
    st.hist.push([c, v0]); st.marks[c] = v; pops.set('c' + c, now()); hintFx = hintFx && hintFx.kind === 'cell' && hintFx.c === c ? null : hintFx;
    const S = SND(); if (S) { if (v === 1 && S.mark) S.mark(); else if (v === 2 && S.dot) S.dot(); else if (S.unmark) S.unmark(); }
    emit({ type: 'mark', c, v }); kick(); return true;
  }
  const cycle = v => v === 0 ? 1 : v === 1 ? 2 : 0;

  // ---------------------------------------------------------- input
  function hitTest(x, y) {
    if (!P) return null;
    const gx = (x - ox) / cell, gy = (y - oy) / cell;
    // cells
    if (gx >= 0 && gy >= 0 && gx < P.W && gy < P.H) return { c: Math.floor(gy) * P.W + Math.floor(gx), p: -1 };
    // lamps: the nearest within the ring band (and a little beyond, for thumbs)
    let best = -1, bd = Math.max(lr * 1.6, 22);
    for (let p = 0; p < P.NP; p++) { const [a, b] = portXY(p), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = p; } }
    if (best >= 0) return { c: -1, p: best };
    return null;
  }
  const local = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  let lpT = 0;
  function onDown(ev) {
    if (!P || cleared || opts.passive) return;
    if (ev.button > 0 && ev.button !== 2) return;
    const [x, y] = local(ev), h = hitTest(x, y); if (!h) return;
    ev.preventDefault();
    press = { c: h.c, p: h.p, x, y, moved: false, right: ev.button === 2, t0: now(), long: false };
    clearTimeout(lpT);
    if (h.c >= 0 && ev.pointerType !== 'mouse') lpT = setTimeout(() => { if (press && !press.moved && press.c >= 0) { press.long = true; setMark(press.c, st.marks[press.c] === 2 ? 0 : 2); hap([8]); } }, 430);
    kick();
  }
  function onMove(ev) { if (!press) return; const [x, y] = local(ev); if (Math.hypot(x - press.x, y - press.y) > Math.max(10, cell * .35)) { press.moved = true; clearTimeout(lpT); kick(); } }
  function onUp(ev) {
    clearTimeout(lpT); if (!press) return; const pr = press; press = null; kick();
    if (pr.moved || pr.long) return;
    if (pr.p >= 0) { fire(pr.p); return; }
    if (pr.c >= 0) { const v = st.marks[pr.c]; setMark(pr.c, pr.right ? (v === 2 ? 0 : 2) : cycle(v)); }
  }
  const onCancel = () => { press = null; clearTimeout(lpT); kick(); };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || newState(); cleared = false; reveal = null; hintFx = null; press = null; lockIn = false; fx.length = 0; flights.length = 0; pops.clear(); layout(); },
    newState: () => newState(),
    // clear the marks (the rays stay: what was seen cannot be unseen)
    reset() { if (!P || cleared) return; let any = false; for (let c = 0; c < st.marks.length; c++) if (st.marks[c]) { st.hist.push([c, st.marks[c]]); st.marks[c] = 0; any = true; }
      if (any) { const S = SND(); if (S && S.unmark) S.unmark(); emit({ type: 'reset' }); } kick(); },
    undo() { if (!P || cleared) return false; const h = st.hist.pop(); if (!h) return false; st.marks[h[0]] = h[1]; pops.set('c' + h[0], now()); const S = SND(); if (S && S.unmark) S.unmark(); emit({ type: 'back', c: h[0] }); kick(); return true; },
    fire: (p, how) => fire(p, how || 'auto'), mark: (c, v, how) => setMark(c, v, how),
    showHint(h) { if (!h || !P) return; hintFx = h; const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    // the end: draw the true ways of every fired ray and the black holes (cb when done). how: 'win' | 'show'
    reveal(how, cb) { if (!P) return; cleared = true; hintFx = null; const ps = st.shots.map(s => ({ pts: pathPts(s.p), k: s.k }));
      reveal = { t0: now() + 80, dur: Math.min(3200, 1300 + ps.length * 120), paths: ps, cb, how };
      const S = SND(); if (S && how === 'win' && S.win) S.win(); kick(); },
    // a wrong answer: the marks shake (which ones are wrong is not told)
    shake() { const t0 = now(), C = colOf[T.name]; fx.push({ t0, dur: 520, draw: f => { const a = (1 - f) * .5; g.strokeStyle = `rgba(240,120,110,${a})`; g.lineWidth = Math.max(2, cell * .08);
      g.beginPath(); g.roundRect ? g.roundRect(ox + 2, oy + 2, P.W * cell - 4, P.H * cell - 4, 8) : g.rect(ox, oy, P.W * cell, P.H * cell); g.stroke(); } });
      cv.animate && cv.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 360 });
      scv.animate && scv.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 360 });
      hap([20, 60, 20]); kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.dusk; if (P) layout(); },
    setPalette() {}, resize: () => layout(),
    // PC: the board takes the whole area given (cells at most cap px)
    frameFor(p, aw, ah, cap) { fixCap = cap; framedOn = true; const c = Math.min(aw / (p.W + 2), ah / (p.H + 2), cap); return { cell: c, w: Math.floor(c * (p.W + 2)), h: Math.floor(c * (p.H + 2)) }; },
    unframe() { fixCap = 0; framedOn = false; },
    destroy() { if (ro) ro.disconnect(); scv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!press; }, get cleared() { return cleared; }, get busy() { return lockIn || flights.length > 0; },
    marked, lampOf: p => lampOf(p),
    cellXY: c => { const R0 = cv.getBoundingClientRect(), [x, y] = cellXY(c); return [R0.left + x, R0.top + y]; },
    portXY: p => { const R0 = cv.getBoundingClientRect(), [x, y] = portXY(p); return [R0.left + x, R0.top + y]; },
    localCell: c => cellXY(c), localPort: p => portXY(p),
    get metrics() { return { cell, lr, ox, oy, W, H, layouts: layout.n | 0, draws: draw.n | 0, raf }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the chart, the ring, the
// black holes when ink ≥ 1 (a cleared box), else only the chart. opts: { ink, pad, at: { x, y, w, h, d } }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.dusk;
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
  paintSky(g, w, h, T, P.W * 31 + P.n * 7, null, { mini: true });
  let rad = 0; if (!o.at) { try { rad = parseFloat(getComputedStyle(cv).borderTopLeftRadius) || 0; } catch (e) {} }
  const pad = (o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .07)) + (rad >= Math.min(w, h) * .45 ? Math.min(w, h) * .14 : rad * .3);
  const ring = o.ring !== false, gw = P.W + (ring ? 2 : 0), gh = P.H + (ring ? 2 : 0);
  const cell = Math.min((w - pad * 2) / gw, (h - pad * 2) / gh);
  if (!(cell > 1)) { g.restore(); return; }
  const ox = (w - cell * gw) / 2 + (ring ? cell : 0), oy = (h - cell * gh) / 2 + (ring ? cell : 0);
  if (ring) paintRing(g, T, ox, oy, cell, P.W, P.H, { mini: true });
  paintField(g, T, ox, oy, cell, P.W, P.H, { mini: true });
  if (ring && cell > 5) for (let p = 0; p < P.NP; p++) { const q = P.g.port[p]; paintLamp(g, T, ox + (q.x + .5) * cell, oy + (q.y + .5) * cell, cell * .3, P.g.side(p), { mini: true }); }
  const ink = o.ink == null ? 0 : o.ink;
  if (ink >= 1) P.A.forEach(c => drawHole(g, T, ox + (c % P.W + .5) * cell, oy + (Math.floor(c / P.W) + .5) * cell, cell * .42, c * 7 + 1, 1));
  else if (o.q !== false && cell > 6) {
    // a soft question of light in the middle: something is hidden here
    const C = colOf[T.name], cx = ox + P.W * cell / 2, cy = oy + P.H * cell / 2, rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.min(P.W, P.H) * cell * .42);
    rg.addColorStop(0, rgb(C.hole, .14)); rg.addColorStop(1, rgb(C.hole, 0)); g.fillStyle = rg; g.fillRect(ox, oy, P.W * cell, P.H * cell);
  }
  g.restore();
}

// the sky as a "theme" for the page's chips and ribbons (the level intro, a level's clear): four of its colours
const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
// k: a palette's number, or the key of a scene (a skin's sky, added with addScene)
function stops(_, k) { const C = typeof k === 'string' && colOf[k] ? colOf[k] : colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.sky0, C.sky1, C.ring, C.beam]; }
// a skin's sky (skins.js BHSkins.scene): kept with the six skies under its own key, so the boards, thumbnails and chips can use it
function addScene(S) { if (!S || !S.name) return null; if (!SCENES[S.name]) { SCENES[S.name] = S; colOf[S.name] = {}; for (const c in S) if (typeof S[c] === 'string' && S[c][0] === '#') colOf[S.name][c] = hex(S[c]); } return S.name; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.BlackHoleBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, addScene, PALETTES, palOfStage, palOfDaily, stops, journey, PAIR, paintSky, drawHole, paintLamp, colOf };
})();
