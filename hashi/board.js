/* 橋をかけろ — the board: a sea seen from above, islands of sand and grass with their numbers, wooden plank bridges laid between them.
   One canvas (plus a still picture of the water made once per size and scene). Drawing happens only while something moves
   (a plank being laid, a ripple, the clear); a still board costs nothing.
   Input: press an island and drag toward a neighbour (or tap an island, then its neighbour), or tap the water between two islands:
   the bridge goes 0 → 1 → 2 → 0. Right click / long press on a bridge takes it away. */
(function () {
'use strict';
const HE = window.HashiEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), out2: t => 1 - (1 - t) * (1 - t), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the scenes: the sea's mood, changing every ten stages (2026-12 「島と橋」: soft, not primary colours).
   deep → mid → shallow: the water from the far corner to the near; reef: the light water round an island; sand / grass: the island;
   wood: the planks; post: the posts and ropes; num: the number's shade; bg: the page round the board; glow: lanterns (night) */
const SCENES = {
  lagoon:  { deep: '#1d6f7e', mid: '#2b97a0', shallow: '#86d5cb', reef: '#bdeee0', sand: '#f4e3b8', sand2: '#d7b983', grass: '#86c77d', grass2: '#4f985f', wood: '#d39a62', wood2: '#a8703f', post: '#6a4428', num: '#24553a', foam: '#ffffff', bg: '#e7f4f1', glow: '#ffd98a', name: 'lagoon' },
  morning: { deep: '#3f88a3', mid: '#69aebf', shallow: '#bfe4e2', reef: '#e2f5ee', sand: '#f7e8c8', sand2: '#dcc196', grass: '#a5d38e', grass2: '#679f5f', wood: '#d8a57a', wood2: '#b07a50', post: '#76503a', num: '#2e5a3f', foam: '#ffffff', bg: '#eef5f3', glow: '#ffe2a8', name: 'morning' },
  coral:   { deep: '#1b6070', mid: '#2a8a8c', shallow: '#7fd3bf', reef: '#f6c3b6', sand: '#f8e2c6', sand2: '#deb78f', grass: '#8ccc8a', grass2: '#4d9566', wood: '#cf9165', wood2: '#a2663f', post: '#6b3f2c', num: '#245a40', foam: '#fff6f2', bg: '#eaf3f0', glow: '#ffd59a', name: 'coral' },
  sunset:  { deep: '#3a4a78', mid: '#7a6a91', shallow: '#e8ab8c', reef: '#f6d3b8', sand: '#f3d3a5', sand2: '#cf9f72', grass: '#98b874', grass2: '#5e7f4f', wood: '#b9805a', wood2: '#8c5b3e', post: '#57382a', num: '#3d4a2c', foam: '#ffe9d8', bg: '#f3ebe6', glow: '#ffcf8a', name: 'sunset' },
  night:   { deep: '#0f2340', mid: '#1c3d5f', shallow: '#356a85', reef: '#4f8aa0', sand: '#d4c6a4', sand2: '#9e8f72', grass: '#5d8f68', grass2: '#365f48', wood: '#a47a58', wood2: '#76553d', post: '#3c2a20', num: '#1d3a2b', foam: '#cfe6f2', bg: '#e3e9f1', glow: '#ffcf78', night: 1, name: 'night' },
  ice:     { deep: '#4f7f9f', mid: '#7fb0c8', shallow: '#cfe9f1', reef: '#eef8fb', sand: '#eef2f5', sand2: '#b8c6d2', grass: '#ffffff', grass2: '#c9d9e6', wood: '#b48d6e', wood2: '#866449', post: '#5a4332', num: '#3f5a74', foam: '#ffffff', bg: '#edf3f7', glow: '#ffe3ad', snow: 1, name: 'ice' },
};
const SC_ORDER = ['lagoon', 'morning', 'coral', 'sunset', 'night', 'ice'];
// a stage's scene: the next one every ten stages (g: the stage's number over all levels)
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) if (typeof SCENES[k][c] === 'string' && SCENES[k][c][0] === '#') colOf[k][c] = hex(SCENES[k][c]); }

// ------------------------------------------------------------------ the water (one still picture per size / scene)
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), img = g.createImageData(96, 96), d = img.data, R = prng(11);
  for (let i = 0; i < d.length; i += 4) { const v = R() < .5 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 6 + R() * 10; }
  g.putImageData(img, 0, 0); return (GRAIN = c);
}
function paintWater(g, w, h, T, seed, opt) {
  const C = colOf[T.name], R = prng(seed || 7);
  const lg = g.createLinearGradient(0, 0, w * .35, h);
  lg.addColorStop(0, rgb(C.deep)); lg.addColorStop(.55, rgb(C.mid)); lg.addColorStop(1, rgb(mix(C.mid, C.shallow, .45)));
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  // soft pools of light and depth (painted, not drawn: big, faint, overlapping)
  const n = opt && opt.mini ? 8 : 26;
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = (opt && opt.mini ? .3 : .12 + R() * .22) * Math.max(w, h), light = R() < .6;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const c = light ? mix(C.shallow, C.foam, .25) : C.deep;
    rg.addColorStop(0, rgb(c, light ? .13 : .16)); rg.addColorStop(1, rgb(c, 0));
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (opt && opt.mini) return;
  // ripples: thin bright crescents, scattered (the caustics of a shallow sea)
  g.lineCap = 'round';
  const m = Math.round(w * h / 5200);
  for (let i = 0; i < m; i++) {
    const x = R() * w, y = R() * h, L = 6 + R() * 16, a = (R() - .5) * .5;
    g.strokeStyle = rgb(C.foam, .05 + R() * .07); g.lineWidth = .8 + R() * 1.1;
    g.beginPath(); g.moveTo(x - L, y + Math.sin(a) * 3); g.quadraticCurveTo(x, y - 3 - R() * 3, x + L, y - Math.sin(a) * 3); g.stroke();
  }
  // fine grain (the picture is a picture, not flat colour): a small noise tile, laid as a pattern
  g.save(); g.globalAlpha = .5; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  if (T.night) {   // moonlight on the water and a few stars' reflections
    const mx = w * .78, my = h * .12, rg = g.createRadialGradient(mx, my, 0, mx, my, Math.max(w, h) * .55);
    rg.addColorStop(0, 'rgba(220,235,255,.22)'); rg.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,250,230,${.15 + R() * .35})`; g.fillRect(R() * w, R() * h, 1.2, 1.2); }
  }
  if (T.name === 'sunset') { const rg = g.createLinearGradient(0, 0, 0, h); rg.addColorStop(0, 'rgba(255,190,140,.18)'); rg.addColorStop(.5, 'rgba(255,190,140,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
}

// ------------------------------------------------------------------ an island (drawn at its centre, radius r)
// the outline is a little uneven (a few bumps, seeded by the island), so no two islands are the same circle
function blob(g, x, y, r, seed, k) {
  const R = prng(seed * 7919 + 13), n = 9, amp = .045 * (k == null ? 1 : k), ph = [];
  for (let i = 0; i < n; i++) ph.push(1 + (R() - .5) * 2 * amp);
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + .5) / n) * Math.PI * 2, r0 = r * ph[i % n], r1 = r * (ph[i % n] + ph[(i + 1) % n]) / 2;
    if (i === 0) g.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
    else g.quadraticCurveTo(x + Math.cos(a0 - Math.PI / n) * r1 * 1.02, y + Math.sin(a0 - Math.PI / n) * r1 * 1.02, x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
    void a1;
  }
  g.closePath();
}
// state: '' | 'ok' | 'over'; sel: selected; lit: 0..1 (the clear's glow)
function drawIsland(g, T, x, y, r, n, seed, state, o) {
  o = o || {}; const C = colOf[T.name];
  // the light water round it (reef) and its shadow on the water
  if (!o.noReef) {
    const rg = g.createRadialGradient(x, y + r * .1, r * .7, x, y + r * .1, r * 1.75);
    rg.addColorStop(0, rgb(C.reef, .55)); rg.addColorStop(1, rgb(C.reef, 0)); g.fillStyle = rg;
    g.beginPath(); g.arc(x, y + r * .1, r * 1.75, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(10,40,50,.22)'; blob(g, x + r * .1, y + r * .2, r * 1.02, seed); g.fill();
  // wet sand (the rim, darker), dry sand, the grass top
  g.fillStyle = rgb(C.sand2); blob(g, x, y + r * .05, r * 1.04, seed); g.fill();
  const sg = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.05);
  sg.addColorStop(0, rgb(mix(C.sand, [255, 255, 255], .35))); sg.addColorStop(1, rgb(C.sand));
  g.fillStyle = sg; blob(g, x, y, r * .97, seed); g.fill();
  // foam line where the sand meets the water
  g.strokeStyle = rgb(C.foam, .55); g.lineWidth = Math.max(1, r * .06); blob(g, x, y + r * .03, r * 1.06, seed); g.stroke();
  let gr = C.grass, gr2 = C.grass2;
  if (state === 'ok') { gr = mix(C.grass, [255, 236, 150], T.snow ? 0 : .28); gr2 = mix(C.grass2, [180, 200, 90], T.snow ? 0 : .25); }
  if (state === 'over') { gr = mix(C.grass, [214, 120, 110], .55); gr2 = mix(C.grass2, [150, 70, 70], .55); }
  const gg = g.createRadialGradient(x - r * .3, y - r * .38, r * .05, x, y - r * .06, r * .85);
  gg.addColorStop(0, rgb(mix(gr, [255, 255, 255], .22))); gg.addColorStop(1, rgb(gr2));
  g.fillStyle = gg; blob(g, x, y - r * .07, r * .78, seed + 3, 1.6); g.fill();
  // a few tufts at the grass's edge (or snow drifts)
  const R = prng(seed * 31 + 5);
  g.fillStyle = rgb(mix(gr2, [0, 0, 0], .12), .55);
  for (let i = 0; i < 6; i++) { const a = R() * 7, d = r * (.6 + R() * .12); g.beginPath(); g.ellipse(x + Math.cos(a) * d, y - r * .07 + Math.sin(a) * d, r * .09, r * .05, a, 0, 7); g.fill(); }
  // finished: a little flower on the grass (a petal ring and a heart)
  if (state === 'ok' && r >= 9) {
    const a = -.9 + (R() - .5) * .6, fx = x + Math.cos(a) * r * .62, fy = y - r * .07 + Math.sin(a) * r * .62, fr = r * .13;
    g.fillStyle = T.snow ? '#9fd3ef' : '#fff6e6'; for (let i = 0; i < 5; i++) { const b = i / 5 * 6.283; g.beginPath(); g.arc(fx + Math.cos(b) * fr, fy + Math.sin(b) * fr, fr * .78, 0, 7); g.fill(); }
    g.fillStyle = T.snow ? '#ffffff' : '#f3b44f'; g.beginPath(); g.arc(fx, fy, fr * .62, 0, 7); g.fill();
  }
  if (o.noNum) return;
  // the number
  const big = Math.max(12.5, r * 1.06);
  g.font = `700 ${big}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = n > 0 ? String(n) : '?', ty = y - r * .02 + big * .04;
  g.lineJoin = 'round'; g.lineWidth = Math.max(2.4, big * .2);
  // open: a white number with a dark edge; finished: turned round — a dark number with a pale edge (and its flower);
  // over: a pale number on red
  if (T.snow) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(label, x, ty); g.fillStyle = state === 'over' ? '#c2453c' : state === 'ok' ? '#86b9d6' : rgb(C.num); g.fillText(label, x, ty); }
  else if (state === 'ok') { g.strokeStyle = 'rgba(255,250,228,.95)'; g.strokeText(label, x, ty); g.fillStyle = rgb(mix(C.num, [0, 0, 0], .1)); g.fillText(label, x, ty); }
  else { g.strokeStyle = state === 'over' ? 'rgba(150,40,36,.9)' : rgb(C.num, T.snow ? .95 : .8); g.strokeText(label, x, ty); g.fillStyle = state === 'over' ? '#fff1ee' : '#ffffff'; g.fillText(label, x, ty); }
}

// ------------------------------------------------------------------ a plank strip (made once per scene / width): a bridge is a piece of it
function makeStrip(T, bw, dpr) {
  const C = colOf[T.name], L = 1400, H = Math.ceil(bw * 1.9);
  const c = document.createElement('canvas'); c.width = Math.ceil(L * dpr); c.height = Math.ceil(H * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const mid = H / 2, R = prng(97 + Math.round(bw * 10));
  // planks: wide, with a gap of water between them, each a little different (tone, length, a slight turn)
  const pitch = Math.max(3.6, bw * .62), pw = pitch * .78;
  // two ropes under the planks (seen in the gaps)
  g.strokeStyle = rgb(C.post, .7); g.lineWidth = Math.max(.9, bw * .08); g.lineCap = 'round';
  [mid - bw * .3, mid + bw * .3].forEach(y => { g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); });
  for (let x = 0; x < L; x += pitch) {
    const tone = R(), c0 = mix(mix(C.wood, C.wood2, tone * .5), [255, 240, 215], .12), hh = bw * (1.02 + (R() - .5) * .04), y0 = mid - hh / 2 + (R() - .5) * bw * .02, rot = (R() - .5) * .008;
    g.save(); g.translate(x + pw / 2, mid); g.rotate(rot); g.translate(-(x + pw / 2), -mid);
    g.fillStyle = 'rgba(40,20,10,.28)'; g.fillRect(x + .5, y0 + .9, pw, hh);
    g.fillStyle = rgb(c0); g.fillRect(x, y0, pw, hh);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y0, Math.max(.6, pw * .18), hh);   // the lit edge
    if (R() < .3) { g.fillStyle = rgb(mix(c0, [0, 0, 0], .32), .45); g.beginPath(); g.ellipse(x + pw * (.3 + R() * .4), y0 + hh * (.25 + R() * .5), Math.max(.5, pw * .12), Math.max(.6, hh * .07), 0, 0, 7); g.fill(); }
    // nail heads near the ends
    g.fillStyle = 'rgba(60,40,30,.45)'; [y0 + hh * .16, y0 + hh * .84].forEach(yy => { g.beginPath(); g.arc(x + pw / 2, yy, Math.max(.45, bw * .035), 0, 7); g.fill(); });
    g.restore();
  }
  // the light across the planks (top lit, bottom in shade): one gradient over the whole strip
  const sh = g.createLinearGradient(0, mid - bw / 2, 0, mid + bw / 2);
  sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.16)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, L, H); g.globalCompositeOperation = 'source-over';
  return { c, L, H };
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  // the water lies on its own canvas under the board's (drawn when the size or the scene changes); a frame then only clears and
  // draws the bridges and islands — no full-screen copy of the sea 60 times a second
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.lagoon, P = null, st = null, sol = null;
  let W = 0, H = 0, dpr = 1, cell = 40, r = 16, bw = 10, ox = 0, oy = 0, tr = false;
  let water = null, strip = null, stripKey = '';
  let raf = 0, sel = -1, pen = null, cleared = false, hintFx = null, clearFx = null;
  const anim = new Map();   // edge → { from (island it grows from), t0, dur, v0, v1 }
  const pops = new Map();   // island → { t0, kind: 'ok'|'over'|'tap' }
  const fx = [];            // ripples and sparkles: { t0, dur, draw(f) }
  const flash = new Map();  // edge → t0 (blocked / wrong)
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;

  // ---------------------------------------------------------- layout
  const gw = () => tr ? P.H : P.W, gh = () => tr ? P.W : P.H;
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1; layout.gen = layout.gen || 0;
    // turn the board a quarter when that fits the screen better (a tall board on a wide screen, a wide one on a phone)
    // a wide PC window (app.js fitFrame, 2026-12-05 ユーザー「PCだとゲーム画面がスカスカ」): the frame is cut to the islands' box,
    // with FM cells of sea from each outer island's centre to the edge (about one island of sea round the figure)
    if (!opts.mini && opts.frame && opts.frame()) {
      // (a band of fixTop px on top stays free for the theme chip — the tablet held upright keeps it over the board)
      const T = Math.min(fixTop, H * .3), bb = box(); tr = fixTr == null ? fitBox(W, H - T, 1e9).tr : fixTr;
      const ew = (tr ? bb.h : bb.w) + FM * 2, eh = (tr ? bb.w : bb.h) + FM * 2;
      cell = Math.min(W / ew, (H - T) / eh, fixCap || 1e9);
      const cx = tr ? (bb.y0 + bb.y1) / 2 : (bb.x0 + bb.x1) / 2, cy = tr ? (bb.x0 + bb.x1) / 2 : (bb.y0 + bb.y1) / 2;
      ox = Math.round(W / 2 - (cx + .5) * cell); oy = Math.round(T + (H - T) / 2 - (cy + .5) * cell);
      r = cell * .4; bw = cell * .25;
      return paint();
    }
    const top0 = opts.topGap ? (+opts.topGap() || 0) : 0, pad = opts.mini ? Math.max(10, Math.min(W, H) * .05) : clamp(Math.min(W, H) * .03, 6, 26);
    const bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0);
    const fit = t => Math.min((W - pad * 2) / (t ? P.H : P.W), (H - Math.max(pad, top0) - bot) / (t ? P.W : P.H));
    tr = opts.noTurn ? false : fit(true) > fit(false) * 1.04;
    cell = Math.min(fit(tr), opts.mini ? (opts.passive ? 999 : opts.cellMax || 96) : W > 900 ? 92 : 80);
    let top = Math.max(pad, top0);
    // a wide, low screen (a phone on its side): the label over the board's corner needs no band of its own when the islands
    // start right of it — the board then takes the full height
    if (top0 > pad && opts.topGapW) { const t2 = H => Math.min((W - pad * 2) / (tr ? P.H : P.W), (H - pad * 2) / (tr ? P.W : P.H)), c2 = Math.min(t2(H), opts.mini ? (opts.passive ? 999 : 96) : W > 900 ? 92 : 80);
      if (c2 > cell * 1.06 && (W - c2 * gw()) / 2 + c2 * .1 > (+opts.topGapW() || 0) + 6) { cell = c2; top = pad; } }
    ox = Math.round((W - cell * gw()) / 2); oy = Math.round(top + (H - top - bot - cell * gh()) / 2);
    // a phone on its side (2026-12-04 re-review: the board took half the width, islands r≈11.6px): the islands themselves fill the
    // height — the empty half cell round the grid and the band for the label go; the label keeps its corner by sliding the board
    // sideways (or a few % smaller) until no island is under it
    const low = !opts.mini && H < 520 && W > H * 1.4;
    if (low) {
      const lp = 5, capC = W > 900 ? 92 : 80, chW = opts.topGapW ? (+opts.topGapW() || 0) : 0, chH = top0;
      const fitL = t => Math.min((W - lp * 2) / ((t ? P.H : P.W) - .1), (H - lp - Math.max(lp, bot)) / ((t ? P.W : P.H) - .1));
      const tl = opts.noTurn ? false : fitL(true) > fitL(false) * 1.04, gW = tl ? P.H : P.W, gH = tl ? P.W : P.H;
      const isl = k => { const p = P.I[k]; return tl ? [p.y, p.x] : [p.x, p.y]; };
      const hits = (c, x0, y0) => { if (!(chW > 0 && chH > 0)) return false; const rr = c * .55; for (let k = 0; k < P.N; k++) { const [a, b] = isl(k), x = x0 + (a + .5) * c, y = y0 + (b + .5) * c; if (x - rr < chW + 4 && y - rr < chH) return true; } return false; };
      let best = null;
      for (let c = Math.min(fitL(tl), capC); c > cell * 1.02 && !best; c *= .97) {
        const y0 = Math.round(lp + (H - lp - Math.max(lp, bot) - c * (gH - .1)) / 2 - c * .05), xc = (W - c * gW) / 2, xMax = W - lp - c * (gW - .05);
        for (let x0 = xc; x0 <= Math.max(xc, xMax) + .5; x0 += Math.max(2, c * .25)) if (!hits(c, x0, y0)) { best = { c, x0: Math.round(x0), y0 }; break; }
      }
      if (best) { tr = tl; cell = best.c; ox = best.x0; oy = best.y0; }
    }
    r = cell * (W < 500 || low ? .42 : .4); bw = cell * .25;
    paint();
  }
  function paint() {
    // the water: the whole canvas
    water = wcv;
    const wg = water.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.scale(dpr, dpr); paintWater(wg, W, H, T, (P.N * 131 + P.W * 7 + P.H) | 0, { mini: opts.mini });
    // islands' reef glow goes into the water picture (it never changes)
    for (let k = 0; k < P.N; k++) { const [x, y] = xy(k); const C = colOf[T.name]; const rg = wg.createRadialGradient(x, y + r * .1, r * .7, x, y + r * .1, r * 1.9); rg.addColorStop(0, rgb(C.reef, .6)); rg.addColorStop(1, rgb(C.reef, 0)); wg.fillStyle = rg; wg.beginPath(); wg.arc(x, y + r * .1, r * 1.9, 0, 7); wg.fill(); }
    sprites = new Map();
    const sk = T.name + ':' + Math.round(bw * 4) + ':' + dpr; if (sk !== stripKey) { strip = { 1: makeStrip(T, bw, dpr), 2: makeStrip(T, bw * .7, dpr), 3: makeStrip(T, bw * .56, dpr) }; stripKey = sk; }
    draw();
    // the finished look of every island, made while the page is idle (so an island reaching its number never waits for its picture)
    const gen0 = ++layout.gen, warm = (k) => { if (layout.gen !== gen0 || !P || k >= P.N) return; sprite(k, 'ok'); (window.requestIdleCallback || setTimeout)(() => warm(k + 1)); };
    (window.requestIdleCallback || setTimeout)(() => warm(0));
  }
  // the islands' box (grid cells, untransformed) and the frame that fits it in an area (PC: the frame is sized from this)
  // (a big figure — 10 cells or more across — keeps three quarters of a cell, so the islands stay as large as before)
  let FM = 1;
  let fixTr = null, fixCap = 0, fixTop = 0;
  function box() { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const p of P.I) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } FM = Math.max(x1 - x0, y1 - y0) >= 9 ? .75 : 1; return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
  function fitBox(aw, ah, cap) {
    const bb = box(), f = t => Math.min(aw / ((t ? bb.h : bb.w) + FM * 2), ah / ((t ? bb.w : bb.h) + FM * 2), cap);
    const t = opts.noTurn ? false : f(true) > f(false) * 1.04, c = f(t);
    return { tr: t, cell: c, w: Math.floor(c * ((t ? bb.h : bb.w) + FM * 2)), h: Math.floor(c * ((t ? bb.w : bb.h) + FM * 2)) };
  }
  function xy(k) { const p = P.I[k], x = tr ? p.y : p.x, y = tr ? p.x : p.y; return [ox + (x + .5) * cell, oy + (y + .5) * cell]; }

  // ---------------------------------------------------------- drawing
  function bridgeEnds(e) { const E = P.edges[e], a = xy(E.a), b = xy(E.b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, k = r * .78;
    return { ax: a[0] + ux * k, ay: a[1] + uy * k, bx: b[0] - ux * k, by: b[1] - uy * k, ux, uy, L: L - 2 * k }; }
  // a bridge of v planks rows, grown to fraction p from the end 'from' (an island), alpha a
  function drawBridge(e, v, p, from, a, tint, sp) {
    if (v <= 0 || p <= 0) return;
    const B = bridgeEnds(e), E = P.edges[e], fromA = from == null || from === E.a;
    const k0 = sp == null ? 1 : sp, off = (v === 1 ? [0] : v === 2 ? [-bw * .56, bw * .56] : [-bw * .7, 0, bw * .7]).map(o => o * k0), S = strip[Math.min(3, v)];
    const len = B.L * clamp(p, 0, 1), sx = fromA ? B.ax : B.bx, sy = fromA ? B.ay : B.by, dir = fromA ? 1 : -1;
    const ang = Math.atan2(B.uy * dir, B.ux * dir);
    g.save(); g.globalAlpha = a == null ? 1 : a;
    // its shadow on the water
    g.save(); g.translate(sx + r * .06, sy + bw * .32); g.rotate(ang); g.fillStyle = 'rgba(8,36,48,.2)';
    off.forEach(o => { const hh = S.H * .46; g.fillRect(0, o - hh / 2, len, hh); }); g.restore();
    g.translate(sx, sy); g.rotate(ang);
    const so = ((e * 97) % 600) | 0;
    off.forEach((o, i) => { g.drawImage(S.c, so * dpr, 0, Math.max(1, len * dpr), S.H * dpr, 0, o - S.H / 2, len, S.H); });
    if (tint) { g.fillStyle = tint; off.forEach(o => { const hh = S.H * .62; g.fillRect(0, o - hh / 2, len, hh); }); }
    // posts at the two ends
    const C = colOf[T.name];
    off.forEach(o => { [0, len].forEach((x, j) => { if (j === 1 && p < 1) return; [-1, 1].forEach(s => { const px = x + (j ? -1 : 1) * bw * .12, py = o + s * S.H * .23;
      g.fillStyle = rgb(C.post); g.beginPath(); g.arc(px, py, Math.max(1.3, bw * .13), 0, 7); g.fill();
      if (T.night) { const lg = g.createRadialGradient(px, py, 0, px, py, bw * 1.1); lg.addColorStop(0, rgb(C.glow, .55)); lg.addColorStop(1, rgb(C.glow, 0)); g.fillStyle = lg; g.beginPath(); g.arc(px, py, bw * 1.1, 0, 7); g.fill(); g.fillStyle = rgb(C.glow); g.beginPath(); g.arc(px, py, Math.max(1, bw * .08), 0, 7); g.fill(); } }); }); });
    g.restore();
  }
  function ghost(e, v, col, t) {
    const B = bridgeEnds(e); g.save(); g.lineCap = 'round';
    const off = v <= 1 ? [0] : v === 2 ? [-bw * .5, bw * .5] : [-bw * .66, 0, bw * .66];
    g.setLineDash([bw * .55, bw * .5]); g.lineDashOffset = -(t || 0) * .03;
    off.forEach(o => { const nx = -B.uy * o, ny = B.ux * o; g.strokeStyle = 'rgba(20,50,60,.28)'; g.lineWidth = bw * .55; g.beginPath(); g.moveTo(B.ax + nx, B.ay + ny + 1.5); g.lineTo(B.bx + nx, B.by + ny + 1.5); g.stroke();
      g.strokeStyle = col; g.lineWidth = bw * .38; g.beginPath(); g.moveTo(B.ax + nx, B.ay + ny); g.lineTo(B.bx + nx, B.by + ny); g.stroke(); });
    g.restore();
  }
  // an island's picture, made once per island and state (open / finished / over) and size: a frame only copies it
  let sprites = new Map();
  function sprite(k, s0) {
    const key = k + ':' + s0; let S = sprites.get(key); if (S) return S;
    const w = Math.ceil(r * 2.7), c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = c.width;
    const cg = c.getContext('2d'); cg.scale(dpr, dpr); drawIsland(cg, T, w / 2, w / 2, r, P.I[k].n, k * 17 + 3, s0, { noReef: true });
    S = { c, w }; sprites.set(key, S); return S;
  }
  function ring(x, y, rad, col, w, a) { g.save(); g.globalAlpha = a == null ? 1 : a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke(); g.restore(); }
  function draw() {
    const t = now(); draw.n = (draw.n || 0) + 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!P) return;
    let busy = false;
    // bridges: the settled ones, then the ones being laid / taken away
    for (let e = 0; e < P.E; e++) {
      const A = anim.get(e), fl = flash.get(e);
      let tint = null; if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(e); else { busy = true; tint = `rgba(${fl.col || '230,90,80'},${(.55 * (1 - f) * (.6 + .4 * Math.sin(f * 18))).toFixed(3)})`; } }
      if (clearFx) { const f = clearFx.lit[e]; if (f != null) { const k = clamp((t - clearFx.t0 - f) / 380, 0, 1); if (k > 0 && k < 1) tint = `rgba(255,244,200,${(.5 * Math.sin(k * Math.PI)).toFixed(3)})`; } }
      if (A) {
        const f = clamp((t - A.t0) / A.dur, 0, 1); busy = busy || f < 1;
        // one more row (1→2, 2→3): the old row fades while the new rows slide apart from it — never two layers of planks on top of each other
        // (2026-12-04 re-review: the single row showed under the two new ones, overlapping, on the rules course's large board)
        if (A.v1 > A.v0) { if (A.v0 > 0) { const k = ease.out3(f); drawBridge(e, A.v0, 1, null, 1 - clamp(f * 2.2, 0, 1), tint); drawBridge(e, A.v1, 1, null, clamp(f * 2.2, 0, 1), tint, .35 + .65 * k); } else drawBridge(e, A.v1, ease.out3(f), A.from, 1, tint); }
        else { if (A.v1 > 0) drawBridge(e, A.v1, 1, null, 1, tint); drawBridge(e, A.v0, 1, null, 1 - ease.out2(f), tint); }
        if (f >= 1) anim.delete(e);
      } else if (st.br[e]) drawBridge(e, st.br[e], 1, null, 1, tint);
    }
    draw.tb = now() - t;
    // the preview of a drag, the hint's ghost bridge
    // a drag's preview: the bridge it will make, see-through (the next count), from the pressed island; red when it would cross a
    // bridge; when the next count is none, the bridge there turns pale red (it will go)
    if (pen && pen.e >= 0) { const v = HE.nextCount(P, st, pen.e), blk = v > 0 && HE.blocker(P, st, pen.e) >= 0, pulse = .5 + .12 * Math.sin(t / 140);
      if (v === 0) drawBridge(pen.e, st.br[pen.e], 1, null, .9, `rgba(240,120,105,${(pulse * .8).toFixed(3)})`);
      else drawBridge(pen.e, v, 1, pen.k, blk ? .55 : pulse, blk ? 'rgba(235,90,80,.75)' : 'rgba(255,255,245,.18)');
      busy = true; }
    if (hintFx && hintFx.e >= 0 && hintFx.kind === 'step') { ghost(hintFx.e, hintFx.v, 'rgba(255,214,110,.95)', t); busy = true; }
    // islands
    for (let k = 0; k < P.N; k++) {
      const [x, y] = xy(k), s0 = HE.islandState(P, st, k);
      let sc = 1; const pp = pops.get(k);
      if (pp) { const f = (t - pp.t0) / (pp.kind === 'over' ? 520 : 460); if (f >= 1) pops.delete(k); else { busy = true; sc = pp.kind === 'over' ? 1 + Math.sin(f * Math.PI * 4) * .05 * (1 - f) : 1 + Math.sin(f * Math.PI) * (pp.kind === 'ok' ? .16 : .08) * (1 - f * .4); } }
      if (clearFx) { const d = clearFx.at[k]; if (d != null) { const f = clamp((t - clearFx.t0 - d) / 420, 0, 1); if (f > 0 && f < 1) sc *= 1 + Math.sin(f * Math.PI) * .14; } }
      const S = sprite(k, s0), hw = S.w / 2 * sc;
      g.drawImage(S.c, x - hw, y - hw, S.w * sc, S.w * sc);
      if (k === sel || (pen && pen.k === k)) { const f = (t % 1400) / 1400; ring(x, y, r * (1.16 + .06 * Math.sin(f * 6.283)), 'rgba(255,255,255,.95)', Math.max(2, r * .13)); ring(x, y, r * 1.42, 'rgba(255,255,255,.35)', Math.max(1.5, r * .08)); busy = true; }
      if (pen && pen.e >= 0 && HE.other(P, pen.e, pen.k) === k) ring(x, y, r * 1.18, 'rgba(255,250,235,.85)', Math.max(2, r * .1));
      if (hintFx && hintFx.k === k) { const f = (t % 1200) / 1200; ring(x, y, r * (1.2 + .25 * f), 'rgba(255,214,110,' + (.9 * (1 - f)).toFixed(3) + ')', Math.max(2, r * .14)); ring(x, y, r * 1.16, 'rgba(255,214,110,.95)', Math.max(2, r * .1)); busy = true; }
      if (s0 === 'over') { const f = (t % 1000) / 1000; ring(x, y, r * 1.2, 'rgba(232,96,84,' + (.55 + .35 * Math.sin(f * 6.283)).toFixed(3) + ')', Math.max(2, r * .12)); busy = true; }
    }
    draw.ti = now() - t;
    // ripples, sparkles, the clear's light
    for (let i = fx.length - 1; i >= 0; i--) { const F = fx[i], f = (t - F.t0) / F.dur; if (f >= 1) { fx.splice(i, 1); continue; } if (f >= 0) F.draw(f); busy = true; }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    if (busy) loop();
    draw.ms = now() - t;
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();

  // ---------------------------------------------------------- effects
  function ripple(x, y, col, size, dur, delay) {
    fx.push({ t0: now() + (delay || 0), dur: dur || 700, draw: f => { const e = ease.out2(f); g.save(); g.strokeStyle = col || 'rgba(255,255,255,.8)'; g.globalAlpha = (1 - f) * .9; g.lineWidth = Math.max(1.2, r * .1) * (1 - f * .5);
      g.beginPath(); g.ellipse(x, y + r * .15, r * (1 + e * (size || 1.3)), r * (.8 + e * (size || 1.3) * .8), 0, 0, 7); g.stroke(); g.restore(); } });
  }
  function sparkle(x, y, n, cols, spread, delay) {
    const R = prng((x * 13 + y * 7) | 0 + 1), parts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, sp = r * (1.1 + R() * (spread || 1.2)); parts.push({ a, sp, s: r * (.12 + R() * .1), c: cols[i % cols.length], rot: R() * 3 }); }
    fx.push({ t0: now() + (delay || 0), dur: 700, draw: f => { const e = ease.out3(f); g.save(); g.globalAlpha = 1 - f * f;
      parts.forEach(p => { const px = x + Math.cos(p.a) * p.sp * e, py = y + Math.sin(p.a) * p.sp * e - r * .4 * f, s = p.s * (1 - f * .6);
        g.fillStyle = p.c; g.save(); g.translate(px, py); g.rotate(p.rot + f * 2); g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? s * .38 : s; const b = j / 8 * 6.283; g.lineTo(Math.cos(b) * rr, Math.sin(b) * rr); } g.closePath(); g.fill(); g.restore(); });
      g.restore(); } });
  }
  function splash(e, at) {   // where the last plank lands: a ring on the water and a few drops
    const B = bridgeEnds(e), x = at === P.edges[e].a ? B.ax : B.bx, y = at === P.edges[e].a ? B.ay : B.by;
    ripple(x, y, 'rgba(255,255,255,.75)', .5, 520);
  }

  // ---------------------------------------------------------- changing a bridge
  const progress = () => { let s = 0; for (let e = 0; e < P.E; e++) s += st.br[e]; return s; };
  function apply(e, v, from, how) {
    if (!P || cleared) return false;
    const v0 = st.br[e];
    if (v > 0 && HE.blocker(P, st, e) >= 0) { const f = HE.blocker(P, st, e); flash.set(f, { t0: now() }); hap([6, 30, 6]); const S = SND(); if (S && S.blocked) S.blocked(); if (opts.onMove) opts.onMove(st, { type: 'blocked', e, f }); kick(); return false; }
    if (!HE.set(P, st, e, v)) return false;
    hintFx = null;
    const E = P.edges[e], A = from == null ? E.a : from;
    anim.set(e, { from: A, t0: now(), dur: v > v0 ? 170 + bridgeEnds(e).L * .9 : 200, v0, v1: v });
    afterChange(e, v0, v, A, how);
    return true;
  }
  function afterChange(e, v0, v, A, how) {
    // the finished check runs whatever the effects do (a sound throwing on a phone left the puzzle solved without its clear)
    try { afterFx(e, v0, v, A, how); } catch (er) {}
    if (HE.done(P, st) && !cleared) win();
    kick();
  }
  function afterFx(e, v0, v, A, how) {
    const E = P.edges[e], S = SND();
    if (v > v0) { const B = bridgeEnds(e); setTimeout(() => { if (P && P.edges[e] === E) splash(e, HE.other(P, e, A)); }, 170 + B.L * .9 - 40); if (S && S.plank) S.plank(progress(), P.total * 1); hap(8); }
    else { if (S && S.unplank) S.unplank(progress(), P.total); hap(5); }
    // islands that reached their number (or went over)
    [E.a, E.b].forEach((k, i) => { const s = HE.islandState(P, st, k);
      if (s === 'ok') { const [x, y] = xy(k); pops.set(k, { t0: now() + 120 + i * 60, kind: 'ok' }); setTimeout(() => { if (!P) return; sparkle(x, y, 7, ['#fff6d8', '#ffe08a', '#ffffff'], 1); ripple(x, y, 'rgba(255,244,210,.9)', 1.1, 650); if (S && S.isle) S.isle(doneCount()); }, 160 + i * 60); }
      else if (s === 'over') pops.set(k, { t0: now(), kind: 'over' }); });
    if (opts.onMove) opts.onMove(st, { type: v > v0 ? 'add' : 'remove', e, v, how });
  }
  const doneCount = () => { let n = 0; for (let k = 0; k < P.N; k++) if (HE.islandState(P, st, k) === 'ok') n++; return n; };
  // the clear: from the first island, the light runs over the bridges island by island (a breadth-first walk), each island blooms with
  // a note of the chord, then a sweep of sunlight crosses the sea
  function win() {
    cleared = true; sel = -1; pen = null; hintFx = null;
    const at = new Array(P.N).fill(null), lit = new Array(P.E).fill(null), STEP = clamp(1400 / Math.max(6, P.N), 45, 110);
    const q = [0]; at[0] = 0;
    while (q.length) { const k = q.shift(); for (const e of P.inc[k]) if (st.br[e] > 0) { const j = HE.other(P, e, k); if (lit[e] == null) lit[e] = at[k] + STEP * .4; if (at[j] == null) { at[j] = at[k] + STEP; q.push(j); } } }
    const last = Math.max(...at.map(v => v || 0));
    clearFx = { t0: now() + 120, at, lit, dur: last + 1800 };
    // (2026-12-05 ユーザー「クリア後のポップアップが出なくなっている」) the clear card is promised first: nothing below (a sound that
    // fails on a phone whose audio was cut off, an effect) may stand between the last bridge and the card
    // (a board loaded or reset again meanwhile — the rules course's example taken over by a tap — reports nothing: before, the example's
    // own finish was taken as the player's and the course jumped a page ahead while they were still solving)
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 300 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.N); } catch (e) {}
    at.forEach((d, k) => { const [x, y] = xy(k); setTimeout(() => { if (!P || !cleared) return; ripple(x, y, 'rgba(255,250,225,.9)', 1.4, 760); if (k % 2 === 0 || P.N < 14) sparkle(x, y, 6, ['#ffffff', '#ffe6a0', '#bff0e6'], 1.3); }, 120 + d); });
    // the sweep of light across the board
    const x0 = ox, y0 = oy, x1 = ox + cell * gw(), y1 = oy + cell * gh();
    fx.push({ t0: now() + 120 + last * .55, dur: 1100, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,255,240,0)'); lg.addColorStop(.5, `rgba(255,252,235,${(.28 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,255,240,0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(0, 0, W, H); g.restore(); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  // (2026-12-05) an island answers a finger's reach (48 px across) even on a small board; the nearest island wins
  function islandAt(x, y) { let best = -1, bd = Math.max(r * 1.35, 24); for (let k = 0; k < P.N; k++) { const [a, b] = xy(k), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = k; } } return best; }
  function edgeAt(x, y) { let best = -1, bd = Math.max(cell * .36, 15);
    for (let e = 0; e < P.E; e++) { const B = bridgeEnds(e), px = x - B.ax, py = y - B.ay, u = px * B.ux + py * B.uy; if (u < 0 || u > B.L) continue; const d = Math.abs(px * -B.uy + py * B.ux); if (d < bd) { bd = d; best = e; } }
    return best; }
  let press = null, lpT = 0;
  function down(x, y, id, btn) {
    if (!P || cleared) return;
    hintFx && (hintFx.seen = 1);
    const k = islandAt(x, y);
    if (btn === 2) { const e = k < 0 ? edgeAt(x, y) : -1; if (e >= 0 && st.br[e]) apply(e, 0, null, 'clear'); return; }
    if (k >= 0) { pen = { k, x0: x, y0: y, e: -1, moved: false, id }; pops.set(k, { t0: now(), kind: 'tap' }); const S = SND(); if (S && S.touch) S.touch(); hap(4); kick(); return; }
    const e = edgeAt(x, y);
    press = { e, x0: x, y0: y, id };
    clearTimeout(lpT); if (e >= 0 && st.br[e]) lpT = setTimeout(() => { if (press && press.e === e) { apply(e, 0, null, 'long'); press = null; } }, 520);
  }
  function move(x, y) {
    if (pen) { const dx = x - pen.x0, dy = y - pen.y0, d = Math.hypot(dx, dy);
      if (d > Math.max(r * .75, 14)) { pen.moved = true; const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); const gdir = tr ? [1, 0, 3, 2][dir] : dir; const e = P.adj[pen.k][gdir]; if (e !== pen.e) { pen.e = e; if (e >= 0) hap(3); } } else if (pen.moved && d < r * .5) pen.e = -1;
      kick(); }
    else if (press && Math.hypot(x - press.x0, y - press.y0) > 14) { clearTimeout(lpT); press = null; }
  }
  function up(x, y) {
    clearTimeout(lpT);
    if (pen) { const p0 = pen; pen = null;
      if (p0.moved) { if (p0.e >= 0) { apply(p0.e, HE.nextCount(P, st, p0.e), p0.k, 'drag'); sel = -1; } }
      else {   // a tap on an island: choose it, or join it to the chosen one
        if (sel < 0 || sel === p0.k) sel = sel === p0.k ? -1 : p0.k;
        else { const e = P.inc[sel].find(f => HE.other(P, f, sel) === p0.k); if (e != null) { apply(e, HE.nextCount(P, st, e), sel, 'tap'); sel = -1; } else sel = p0.k; } }
      kick(); return; }
    if (press) { const e = press.e; press = null; if (e >= 0) { apply(e, HE.nextCount(P, st, e), null, 'water'); sel = -1; } else { sel = -1; kick(); } }
  }
  const onDown = ev => { if (ev.button > 0 && ev.button !== 2) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId, ev.button); };
  const onMove = ev => { if (!pen && !press) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = ev => { const [x, y] = loc(ev); up(x, y); };
  const onCancel = () => { pen = null; press = null; clearTimeout(lpT); kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || HE.newState(P); sol = P.sol || null; cleared = false; sel = -1; pen = null; hintFx = null; clearFx = null; anim.clear(); pops.clear(); fx.length = 0; flash.clear(); layout(); },
    reset() { if (!P) return; const had = []; for (let e = 0; e < P.E; e++) if (st.br[e]) had.push(e); st.br.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; sel = -1;
      had.forEach((e, i) => anim.set(e, { from: P.edges[e].a, t0: now() + i * 18, dur: 220, v0: 1, v1: 0 })); const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.total); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = HE.undo(P, st); if (!h) return false; const [e, v0] = h, v1 = st.br[e]; hintFx = null;
      anim.set(e, { from: P.edges[e].a, t0: now(), dur: 200, v0: v1 > v0 ? 0 : v0, v1 }); const S = SND(); if (S && S.unplank) S.unplank(progress(), P.total);
      if (opts.onMove) opts.onMove(st, { type: 'back', e }); kick(); return true; },
    // the hint: a wrong bridge flashes; a step shows the island it is read from and the bridge (golden) until the next move
    showHint(h) { if (!h || !P) return; if (h.kind === 'wrong') { flash.set(h.e, { t0: now(), col: '235,96,84' }); setTimeout(() => { if (P) flash.set(h.e, { t0: now(), col: '235,96,84' }); kick(); }, 720); hintFx = { kind: 'wrong', e: h.e, k: -1 }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', e: h.e, v: h.v, k: h.k >= 0 ? h.k : P.edges[h.e].a };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.lagoon; stripKey = ''; layout(); },
    setPalette() {}, resize: layout,
    // PC: the frame size for an area (aw × ah, cells at most cap px); the turn chosen here is kept by the layout (null: free again)
    frameFor(p, aw, ah, cap, top) { top = top || 0; const P0 = P; P = p; const f = fitBox(aw, ah - top, cap); P = P0; fixTr = f.tr; fixCap = cap; fixTop = top; f.h += top; return f; },
    unframe() { fixTr = null; fixCap = 0; fixTop = 0; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    // a programmatic move (the demo, the rules tour): lay or lift a bridge with the same animation and sound
    set(e, v, from) { return apply(e, v, from, 'auto'); },
    select(k) { sel = k; kick(); },
    hintAt(k, e, v) { hintFx = k < 0 && e < 0 ? null : { kind: 'step', k, e, v: v || 1 }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1, 0); else if (type === 'move') move(x, y); else up(x, y); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return tr; },
    localXY: k => xy(k), nodeXY: k => { const R0 = cv.getBoundingClientRect(), [x, y] = xy(k); return [R0.left + x, R0.top + y]; },
    edgeXY: e => { const B = bridgeEnds(e), R0 = cv.getBoundingClientRect(); return [R0.left + (B.ax + B.bx) / 2, R0.top + (B.ay + B.by) / 2]; },
    get metrics() { return { cell, r, bw, ox, oy, tr, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, tb: draw.tb, ti: draw.ti, raf, anim: [...anim.entries()] }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): water, islands, bridges
// opts: { sol: Int8Array (bridges to draw) | null, ink: 0..1 (how much of the solution to show), at: { x, y, w, h, d } (a box of a shared canvas), num }
const THUMB_STRIPS = new Map(), THUMB_ISLES = new Map();
// a small island's picture, shared by every thumbnail of the same scene and size (five outlines)
function thumbIsle(T, r, d, st, v) {
  const key = T.name + ':' + Math.round(r * 4) + ':' + d + ':' + st + ':' + v; let S = THUMB_ISLES.get(key); if (S) return S;
  const w = Math.ceil(r * 4), c = document.createElement('canvas'); c.width = c.height = Math.ceil(w * d); const g = c.getContext('2d'); g.scale(d, d);
  drawIsland(g, T, w / 2, w / 2, r, 0, v * 17 + 3, st, { noNum: true }); S = { c, w }; THUMB_ISLES.set(key, S);
  if (THUMB_ISLES.size > 400) THUMB_ISLES.delete(THUMB_ISLES.keys().next().value); return S;
}
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.lagoon;
  let g, w, h, d;
  if (o.at) { d = o.at.d; g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, o.at.x * d, o.at.y * d); w = o.at.w; h = o.at.h; }
  else { const R0 = cv.getBoundingClientRect();
    // not laid out yet (a hidden tab, a card still animating in): try again on the next frames instead of drawing a stretched 300×150
    if (!(R0.width > 2 && R0.height > 2)) {
      // a hidden tab can stay hidden for minutes: wait for the canvas to get a size (ResizeObserver) instead of giving up after 40 frames
      // (2026-12-04 re-review: the stage tab's LEVEL cards stayed blank). The latest request wins (cv._thumbReq).
      cv._thumbReq = [P, scene, o];
      if (typeof ResizeObserver === 'function') {
        if (!cv._thumbRO) { cv._thumbRO = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && cv._thumbReq) { const q = cv._thumbReq; cv._thumbReq = null; cv._thumbRO.disconnect(); cv._thumbRO = null; thumb(cv, q[0], q[1], q[2]); } }); cv._thumbRO.observe(cv); }
      } else { const n2 = (o._tries | 0) + 1; if (n2 < 40) requestAnimationFrame(() => thumb(cv, P, scene, Object.assign({}, o, { _tries: n2 }))); }
      return; }
    if (cv._thumbRO) { cv._thumbRO.disconnect(); cv._thumbRO = null; } cv._thumbReq = null;
    w = R0.width; h = R0.height; d = Math.min(window.devicePixelRatio || 1, 3); cv.width = Math.round(w * d); cv.height = Math.round(h * d); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); }
  if (!(w > 2 && h > 2)) return;
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  paintWater(g, w, h, T, P.N * 31 + 7, { mini: true });
  const pad = o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .07);
  const turn = (P.W > P.H) !== (w > h) && P.W !== P.H && !o.noTurn;
  // contain (2026-12-04 re-review: the edge islands were cut in half by the card's frame): the islands' own bounding box is centred and
  // the whole of it — island pictures included — fits inside the frame; a round frame (the level cards) fits it inside the circle, a
  // rounded square keeps the corners' islands clear of the curve. The sea fills what is left.
  const gx = k => turn ? P.I[k].y : P.I[k].x, gy = k => turn ? P.I[k].x : P.I[k].y;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < P.N; k++) { x0 = Math.min(x0, gx(k)); x1 = Math.max(x1, gx(k)); y0 = Math.min(y0, gy(k)); y1 = Math.max(y1, gy(k)); }
  const cx0 = (x0 + x1) / 2, cy0 = (y0 + y1) / 2, ext = .5;   // an island picture reaches about half a cell from its centre (the halo)
  let rad = 0; if (!o.at) { try { rad = parseFloat(getComputedStyle(cv).borderTopLeftRadius) || 0; } catch (e) {} }
  let cell;
  if (rad >= Math.min(w, h) * .45) { let m = 0; for (let k = 0; k < P.N; k++) m = Math.max(m, Math.hypot(gx(k) - cx0, gy(k) - cy0)); cell = (Math.min(w, h) / 2 - pad) / (m + ext); }
  else { const pc = pad + rad * .3; cell = Math.min((w - pc * 2) / (x1 - x0 + 2 * ext), (h - pc * 2) / (y1 - y0 + 2 * ext)); }
  cell = Math.min(cell, Math.min(w, h) / 3);
  const xy = k => [w / 2 + (gx(k) - cx0) * cell, h / 2 + (gy(k) - cy0) * cell];
  const C = colOf[T.name], r = cell * .38;
  if (!(cell > 1.5)) { g.restore(); return; }
  const sol = o.sol || (o.ink ? (P.sol || (P.sol = HE.solve(P))) : null), n = o.ink == null ? 1 : o.ink;
  // bridges: the same wooden planks as the board (a strip made once per scene and size), islands: the same island pictures
  if (sol) {
    const order = P.edges.map((_, e) => e).filter(e => sol[e] > 0), m = Math.round(order.length * n), bw = cell * .25;
    const sk = T.name + ':' + Math.round(bw * 4) + ':' + d; let ST = THUMB_STRIPS.get(sk);
    if (!ST) { ST = { 1: makeStrip(T, bw, d), 2: makeStrip(T, bw * .7, d) }; THUMB_STRIPS.set(sk, ST); if (THUMB_STRIPS.size > 40) THUMB_STRIPS.delete(THUMB_STRIPS.keys().next().value); }
    order.slice(0, m).forEach(e => { const E = P.edges[e], a = xy(E.a), b = xy(E.b), v = Math.min(2, sol[e]), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), k = r * .78, len = L - 2 * k, S = ST[v];
      g.save(); g.translate(a[0] + dx / L * k, a[1] + dy / L * k); g.rotate(Math.atan2(dy, dx));
      g.fillStyle = 'rgba(8,36,48,.2)'; (v === 1 ? [0] : [-bw * .56, bw * .56]).forEach(o2 => g.fillRect(0, o2 - S.H * .23 + bw * .3, len, S.H * .46));
      (v === 1 ? [0] : [-bw * .56, bw * .56]).forEach((o2, i) => g.drawImage(S.c, ((e * 97) % 600) * d, 0, Math.max(1, len * d), S.H * d, 0, o2 - S.H / 2, len, S.H));
      g.restore(); });
  }
  for (let k = 0; k < P.N; k++) { const [x, y] = xy(k), showNum = r >= 7 && o.num !== false, stt = sol && n >= 1 ? 'ok' : '';
    if (showNum) drawIsland(g, T, x, y, r, P.I[k].n, k * 17 + 3, stt, {});
    else if (r >= 2.2) { const S = thumbIsle(T, r, d, stt, k % 5); g.drawImage(S.c, x - S.w / 2, y - S.w / 2, S.w, S.w); }
    else { g.fillStyle = rgb(C.sand); g.beginPath(); g.arc(x, y, Math.max(1.2, r), 0, 7); g.fill(); } }
  g.restore();
}

// the scene as a "theme" for the page's chips and ribbons (the level intro, the clear of a level): four colours of its sea and wood
const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.shallow, C.mid, C.wood, C.grass]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.HashiBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintWater, drawIsland, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
