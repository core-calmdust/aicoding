/* プリズマティカ — the board: a dark glass grid of rounded cells in a ring of laser emitters, neon light. Canvas, no library.
   Two canvases: the still panel (the room's glow, the glass plate, the cells, the unlit emitters: drawn when the size or the scene
   changes) and, over it, what moves (the pieces placed, the emitters' answers, the lasers, the guide light, the reveal). Nothing is
   drawn while nothing moves.
   The player taps an emitter to fire, taps a cell to place the chosen piece (／ → ＼ → × → nothing), long-presses for ×. The laser's
   way inside is never shown until the box is solved (that is the game); only where (and in what colour) it comes out. The guide
   light (opts.guide) draws each fired laser through the player's own pieces: a dashed line that ends where those pieces would send it.
   API (window.NeonMirrorBoard): create(canvas, opts) → board, thumb(canvas, P, scene, opts), drawPiece, SCENES, SC_ORDER, sceneOf,
   PALETTES, palOfStage, palOfDaily, stops, journey, PAIR, COLORS. */
(function () {
'use strict';
const HE = window.NeonMirrorEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), out2: t => 1 - (1 - t) * (1 - t), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE = [255, 255, 255];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

/* the scenes: the room's neon, changing every ten stages. bg: the page round the board · p0/p1: the glass plate · cell/cell2: a
   cell's glass (top/bottom) · edge: a cell's rim · ring: an emitter's ring · glass: an emitter's lens · accent: the scene's own neon
   (the room's glow, the hint, the cursor) */
const SCENES = {
  cyan:    { bg: '#060a17', p0: '#0e1630', p1: '#0a1024', cell: '#18223f', cell2: '#121a33', edge: '#2c3c72', ring: '#33467e', glass: '#0d1430', accent: '#3fe6ff', name: 'cyan' },
  magenta: { bg: '#0d0614', p0: '#1d0f2c', p1: '#130a20', cell: '#261a3d', cell2: '#1c1330', edge: '#4a2d6c', ring: '#57367c', glass: '#150c26', accent: '#ff52d9', name: 'magenta' },
  lime:    { bg: '#050d0c', p0: '#0c1c1d', p1: '#081414', cell: '#15272a', cell2: '#101f21', edge: '#28504c', ring: '#2f5d56', glass: '#0a1718', accent: '#a8ff4d', name: 'lime' },
  amber:   { bg: '#0e0807', p0: '#1f1210', p1: '#160c0a', cell: '#2a1c18', cell2: '#211512', edge: '#5a3a2a', ring: '#6a4430', glass: '#180e0b', accent: '#ffb347', name: 'amber' },
  violet:  { bg: '#08061a', p0: '#141034', p1: '#0e0b26', cell: '#1e1a44', cell2: '#171437', edge: '#3a3378', ring: '#453d8c', glass: '#100d2c', accent: '#a990ff', name: 'violet' },
  ice:     { bg: '#060b12', p0: '#101a26', p1: '#0b131d', cell: '#1a2635', cell2: '#141f2c', edge: '#34506a', ring: '#3d5c78', glass: '#0d1621', accent: '#dff4ff', name: 'ice' },
};
const SC_ORDER = ['cyan', 'magenta', 'lime', 'amber', 'violet', 'ice'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) if (typeof SCENES[k][c] === 'string' && SCENES[k][c][0] === '#') colOf[k][c] = hex(SCENES[k][c]); }
// the lasers' own colours: white and the three dyes (pink, cyan, yellow) — the colour course reads them, so they are fixed
const COLORS = ['#f2f7ff', '#ff4fc8', '#36e3ff', '#ffe23a'];
const COL = COLORS.map(hex);
const OW_COL = '#c79bff';   // the one-way mirror's lavender (no laser is ever this colour)
// the colours of the shots in the courses without dyes (an emitter and its exit share one): neon, far apart in hue
const PAIR = ['#ff5ad6', '#3de9ff', '#b8ff4a', '#ffb13d', '#a98bff', '#ff6b7f', '#4dffb8', '#ffe74a', '#5c9dff', '#ff8a3d', '#e070ff', '#7dffe0', '#ffd27a', '#8fd0ff', '#ff9ec7', '#c4ff8a'];

// ------------------------------------------------------------------ neon strokes
// (2026-12-09 ユーザー「ネオンはもっとブラー感のあるライトに」) a path stroked as a neon tube: a soft halo that is really blurred
// (the canvas's own gaussian shadow), the coloured tube, a white-hot core. On the board the whole moving layer also gets a bloom
// pass (bloom() below: the light spills into the glass round it), so there the halo is lighter. path(g) builds the path.
function neon(g, path, col, w, a, hq, cap) {
  a = a == null ? 1 : a;
  const bl = !!g.__bloom;
  // a near-white light would wash the board out: its halo is fainter and a touch cooler (as a white neon tube's is)
  const lum = (col[0] * .3 + col[1] * .55 + col[2] * .15) / 255, wk = sstep(.55, .95, lum), hk = 1 - .5 * wk, hc = lum > .8 ? mix(col, [120, 170, 255], .3) : col;
  g.save(); g.lineCap = cap || 'round'; g.lineJoin = 'round';
  // the halo: a wide faint stroke whose shadow (offset far away, so only the blur is seen) is a real blur of the light
  g.globalCompositeOperation = 'lighter';
  // (the shadow's blur and offset are in the canvas's pixels, not the drawing's units)
  let m = 1; try { const M = g.getTransform(); m = Math.hypot(M.a, M.b) || 1; } catch (e) {}
  const sb = w * (bl ? (hq ? 7.5 : 5.5) : (hq ? 6.5 : 4.5)), off = 1e4;
  // a stroke seen only through its blur (the shadow of a copy far off): every layer of the light has soft edges, none a hard band
  const soft = (c, al, lw, blur) => { g.shadowColor = rgb(c, al); g.shadowBlur = blur * m; g.shadowOffsetX = off * m; g.shadowOffsetY = 0;
    g.translate(-off, 0); g.strokeStyle = rgb(c, 1); g.lineWidth = lw; path(g); g.stroke(); g.translate(off, 0); };
  // (2026-12-09 ユーザー「レーザーのラインの境界が見えるのでもっとボヤ〜っとしたリッチなエフェクトに」) three glows, wide to narrow, then
  // the tube and its core, each blurred a little, so the light falls off smoothly from the white core into the dark
  // (a near-white light: its wide glows smaller and fainter, or many white lasers side by side become a white fog)
  soft(hc, (bl ? .36 : .48) * a * hk * (1 - .6 * wk), w * 2.2, sb * 1.15 * (1 - .45 * wk));
  soft(hc, (bl ? .42 : .52) * a * hk * (1 - .35 * wk), w * 1.6, sb * .45 * (1 - .3 * wk));
  soft(mix(hc, WHITE, .1), .55 * a * hk, w * 1.3, w * 1.6);
  if (hq) soft(mix(col, WHITE, .2), .95 * a, w * 1.05, w * .55);
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0;
  g.globalCompositeOperation = 'source-over';
  if (!hq) { g.strokeStyle = rgb(mix(col, WHITE, .18), .7 * a); g.lineWidth = w * 1.05; path(g); g.stroke(); }
  g.strokeStyle = rgb(mix(col, WHITE, .5), .55 * a); g.lineWidth = w * .75; path(g); g.stroke();
  g.strokeStyle = rgb(mix(col, WHITE, .9), .95 * a); g.lineWidth = Math.max(.8, w * .36); path(g); g.stroke();
  g.restore();
}
function glowDot(g, x, y, r, col, a) {
  const rg = g.createRadialGradient(x, y, 0, x, y, r);
  rg.addColorStop(0, rgb(mix(col, WHITE, .5), .9 * a)); rg.addColorStop(.25, rgb(col, .55 * a)); rg.addColorStop(1, rgb(col, 0));
  g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

// ------------------------------------------------------------------ the pieces (also the palette's icons and the thumbnails)
// code: a piece code (engine), or HE.XMARK. x, y: the cell's centre; s: the cell's size. o: { a alpha, hq, mark (the player's: a
// lighter glass), t (0..1 appearing) }
function drawPiece(g, code, x, y, s, o) {
  o = o || {}; const a = (o.a == null ? 1 : o.a) * (o.t == null ? 1 : clamp(o.t * 1.5, 0, 1)), k = o.t == null ? 1 : ease.back(clamp(o.t, 0, 1));
  if (!code) return;
  g.save(); g.translate(x, y); g.scale(k, k);
  if (code === HE.XMARK) {
    g.strokeStyle = `rgba(190,205,255,${.5 * a})`; g.lineWidth = Math.max(1.4, s * .05); g.lineCap = 'round'; const q = s * .12;
    g.beginPath(); g.moveTo(-q, -q); g.lineTo(q, q); g.moveTo(q, -q); g.lineTo(-q, q); g.stroke(); g.restore(); return;
  }
  const ty = code & 7, c = code >> 3;
  if (ty === HE.T_BLOCK) {
    // a dark cube with a neon rim and a small sign of the light it swallows (a dark core)
    const h = s * .32, col = hex('#ff6a5c');
    const gr = g.createLinearGradient(-h, -h, h, h); gr.addColorStop(0, `rgba(44,40,62,${a})`); gr.addColorStop(1, `rgba(16,14,26,${a})`);
    rr(g, -h, -h, h * 2, h * 2, s * .09); g.fillStyle = gr; g.fill();
    neon(g, gg => rr(gg, -h, -h, h * 2, h * 2, s * .09), col, Math.max(1, s * .022), a * (o.mark ? .8 : 1), o.hq);
    g.fillStyle = `rgba(0,0,0,${.85 * a})`; g.beginPath(); g.arc(0, 0, s * .1, 0, 7); g.fill();
    g.strokeStyle = rgb(col, .7 * a); g.lineWidth = Math.max(1, s * .02); g.beginPath(); g.arc(0, 0, s * .14, 0, 7); g.stroke();
    g.restore(); return;
  }
  if (ty === HE.T_OSL || ty === HE.T_OBS) {
    // a one-way mirror (2026-12-09): a pane of clear glass silvered on one face. The silvered face is a bright lavender neon edge with a
    // sheen spilling to its side (where the light turns); behind it the glass is only faintly lit, its far edge dotted (light passes)
    const sl = ty === HE.T_OSL, fs = (code >> 3) & 1 ? 1 : -1, col = hex(OW_COL), L2 = s * .36 * 1.414, bw = s * .15, w = Math.max(1.6, s * .05);
    g.save(); g.rotate(sl ? -Math.PI / 4 : Math.PI / 4);
    // the glass behind the face
    g.globalCompositeOperation = 'lighter';
    const pg = g.createLinearGradient(0, 0, 0, -fs * bw); pg.addColorStop(0, rgb(mix(col, WHITE, .35), .3 * a)); pg.addColorStop(.55, rgb(col, .12 * a)); pg.addColorStop(1, rgb(col, .05 * a));
    g.fillStyle = pg; rr(g, -L2, fs > 0 ? -bw : 0, L2 * 2, bw, bw * .3); g.fill();
    // the sheen on the silvered side: light pooled against the face
    const sg = g.createLinearGradient(0, 0, 0, fs * s * .2); sg.addColorStop(0, rgb(col, .34 * a)); sg.addColorStop(1, rgb(col, 0));
    g.fillStyle = sg; g.fillRect(-L2 * .9, fs > 0 ? 0 : -s * .2, L2 * 1.8, s * .2);
    g.globalCompositeOperation = 'source-over';
    // the clear far edge: a dotted line
    g.save(); g.setLineDash([Math.max(1, s * .025), s * .05]); g.lineCap = 'round'; g.strokeStyle = rgb(mix(col, WHITE, .4), .55 * a); g.lineWidth = Math.max(1, s * .018);
    g.beginPath(); g.moveTo(-L2 * .92, -fs * bw); g.lineTo(L2 * .92, -fs * bw); g.stroke(); g.restore();
    // three small chevrons on the silvered side, pointing at the face: "light turns here"
    if (s > 16) { g.strokeStyle = rgb(mix(col, WHITE, .7), .7 * a); g.lineWidth = Math.max(1, s * .02); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const k of [-.45, 0, .45]) { const cx = k * L2, h = s * .04, y0 = fs * s * .085; g.beginPath(); g.moveTo(cx - h, y0); g.lineTo(cx, y0 - fs * h * .9); g.lineTo(cx + h, y0); g.stroke(); } }
    g.restore();
    // the silvered face (drawn unrotated: the glow's shadow offset is in screen space)
    const L = s * .36;
    neon(g, gg => { gg.beginPath(); gg.moveTo(-L, sl ? L : -L); gg.lineTo(L, sl ? -L : L); }, col, w, a * (o.mark ? .85 : 1), o.hq);
    g.restore(); return;
  }
  const slash = ty === HE.T_SL || ty === HE.T_HSL, half = ty === HE.T_HSL || ty === HE.T_HBS;
  const col = half ? hex('#9ff4ff') : COL[c] || COL[0], L = s * .36, w = Math.max(1.6, s * .05);
  const x0 = slash ? -L : -L, y0 = slash ? L : -L, x1 = slash ? L : L, y1 = slash ? -L : L;
  const bar = gg => { gg.beginPath(); gg.moveTo(x0, y0); gg.lineTo(x1, y1); };
  if (half) {
    // a half mirror: a dashed glass bar with a diamond at its heart (the light both passes and turns)
    g.save(); g.setLineDash([s * .09, s * .06]); neon(g, bar, col, w * .8, a * .9, o.hq); g.restore();
    const d = s * .085; g.fillStyle = rgb(mix(col, WHITE, .6), a); g.beginPath(); g.moveTo(0, -d); g.lineTo(d, 0); g.lineTo(0, d); g.lineTo(-d, 0); g.closePath(); g.fill();
    glowDot(g, 0, 0, s * .22, col, .5 * a);
  } else {
    // a mirror: a glass capsule along the diagonal, lit from inside in its colour
    const bw = s * .13;
    // (lit glass, never dark: a dark body over the bloom read as an outline round the light)
    g.save(); g.rotate(slash ? -Math.PI / 4 : Math.PI / 4); rr(g, -L * 1.414 / 1.06, -bw / 2, L * 2.828 / 1.06, bw, bw / 2);
    const cg = g.createLinearGradient(0, -bw / 2, 0, bw / 2); cg.addColorStop(0, rgb(col, 0)); cg.addColorStop(.3, rgb(mix(col, WHITE, .3), .16 * a)); cg.addColorStop(.5, rgb(col, .24 * a)); cg.addColorStop(.7, rgb(col, .12 * a)); cg.addColorStop(1, rgb(col, 0));
    g.globalCompositeOperation = 'lighter'; g.fillStyle = cg; g.fill(); g.restore();
    neon(g, bar, col, w, a * (o.mark ? .85 : 1), o.hq);
    if (c && s > 14) { g.fillStyle = rgb(col, a); g.beginPath(); g.arc(slash ? -L * .62 : L * .62, slash ? L * .62 : L * .62, s * .045, 0, 7); g.fill(); }
  }
  g.restore();
}

// ------------------------------------------------------------------ materials (2026-12-09 ユーザー「ブラックホールと同じ問題点がこちらにも
// あるので同様の方針でビジュアルをリッチに」): the still layer is painted once per size, so it can afford real surfaces, as ブラックホールさがし
// does — a night room of drifting haze and out-of-focus neon (noise fields, blurred lights), a fine grain over everything; the plate
// as dark anodised metal with a bevel catching the light and a neon trim; the cells as smoked glass tiles sunk in a tray (an inner
// shadow, a sheen across the top, the light pooled at the bottom); the emitters as turned steel bezels round domed glass. No outlines
// for their own sake and no flat fills: only the surface changes, the board reads exactly as before.
const NOISE = new Map();
function lattice(seed, L) { const R = prng(seed), a = new Float32Array(L * L); for (let i = 0; i < a.length; i++) a[i] = R(); return a; }
function vnoise(a, L, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % L) + L) % L, y0 = ((yi % L) + L) % L, x1 = (x0 + 1) % L, y1 = (y0 + 1) % L;
  const p = a[y0 * L + x0], q = a[y0 * L + x1], r = a[y1 * L + x0], s = a[y1 * L + x1];
  return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
}
function fbm(a, L, x, y, oct) { let s = 0, w = .5, f = 1, n = 0; for (let k = 0; k < oct; k++) { s += w * vnoise(a, L, x * f + k * 17.3, y * f + k * 9.1); n += w; w *= .5; f *= 2.03; } return s / n; }
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mkCanvas = (w, h) => { if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// the room's haze: smoke lit by the neon, in the scene's two colours (a small picture scaled up soft)
function haze(T, seed, mini) {
  const key = T.name + ':' + seed + (mini ? ':m' : ''); if (NOISE.has(key)) return NOISE.get(key);
  const C = colOf[T.name], S = mini ? 64 : 160, L = 24, A = lattice(seed * 7919 + 13, L), B = lattice(seed * 104729 + 7, L);
  const c = mkCanvas(S, S), cg = c.getContext('2d'), id = cg.createImageData(S, S), sc = 2.6 / S;
  const cA = mix(C.accent, C.edge, .35), cB = mix(C.edge, C.ring, .5);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i * sc, y = j * sc, wx = fbm(B, L, x + 3.1, y + 1.7, 3), wy = fbm(B, L, x + 8.3, y + 2.9, 3);
    const n = fbm(A, L, x + wx * 2, y + wy * 2, 5), cl = sstep(.4, .8, n), k = (j * S + i) * 4, col = mix(cB, cA, sstep(.45, .7, wx));
    id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = Math.round(255 * cl * .5);
  }
  cg.putImageData(id, 0, 0);
  if (NOISE.size > 24) NOISE.clear(); NOISE.set(key, c); return c;
}
// a fine grain (film): a small tile of noise used as a pattern at the screen's own pixels
let GRAIN = null;
function grain(g, x, y, w, h, a) {
  if (!GRAIN) { const N = 128, c = mkCanvas(N, N), cg = c.getContext('2d'), id = cg.createImageData(N, N), R = prng(99);
    for (let i = 0; i < N * N; i++) { const v = R() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } cg.putImageData(id, 0, 0); GRAIN = c; }
  const pat = g.createPattern(GRAIN, 'repeat'); if (!pat) return;
  try { const m = g.getTransform(); if (pat.setTransform && m.a > 0) pat.setTransform(new DOMMatrix().scale(1 / m.a)); } catch (e) {}
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.fillStyle = pat; g.fillRect(x, y, w, h); g.restore();
}
// brushed steel tinted by the scene, round a centre (an emitter's bezel): a conic sheen, as a lathe leaves it
function steelCone(g, C, x, y, r) {
  const base = mix(C.ring, [150, 160, 190], .35), hi = mix(base, WHITE, .62), lo = mix(base, [4, 4, 12], .62), md = mix(base, [4, 4, 12], .25);
  if (!g.createConicGradient) { const l = g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, rgb(hi)); l.addColorStop(.5, rgb(md)); l.addColorStop(1, rgb(lo)); return l; }
  const b = g.createConicGradient(-Math.PI * .8, x, y);
  [[0, hi], [.1, base], [.22, md], [.33, lo], [.44, md], [.52, mix(base, WHITE, .35)], [.6, base], [.72, lo], [.84, md], [.93, base], [1, hi]].forEach(([s, c]) => b.addColorStop(s, rgb(c)));
  return b;
}
// a domed glass face: an inner shadow under the rim, light pooled at its bottom, a highlight on top, the rim catching light
function glassShine(g, x, y, r, lit, tint) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  const sh = g.createLinearGradient(x, y - r, x, y + r * .2); sh.addColorStop(0, `rgba(0,0,0,${lit ? .16 : .5})`); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(x - r, y - r, r * 2, r * 2);
  const pool = g.createRadialGradient(x, y + r * .95, 0, x, y + r * .95, r * 1.05); pool.addColorStop(0, rgb(tint, lit ? .45 : .38)); pool.addColorStop(1, rgb(tint, 0));
  g.globalCompositeOperation = 'screen'; g.fillStyle = pool; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
  g.translate(x - r * .26, y - r * .42); g.rotate(-.42); g.scale(1, .5);
  const sp = g.createRadialGradient(0, 0, 0, 0, 0, r * .5); sp.addColorStop(0, `rgba(255,255,255,${lit ? .62 : .4})`); sp.addColorStop(.55, `rgba(255,255,255,${lit ? .18 : .1})`); sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp; g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.fill();
  g.restore();
  g.save(); const rim = g.createLinearGradient(x - r, y - r, x + r, y + r); rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(.6, 'rgba(255,255,255,0)'); rim.addColorStop(1, `rgba(255,255,255,${lit ? .5 : .28})`);
  g.strokeStyle = rim; g.lineWidth = Math.max(.8, r * .06); g.beginPath(); g.arc(x, y, r - g.lineWidth / 2, 0, 7); g.stroke(); g.restore();
}

// ------------------------------------------------------------------ the still panel
// the room: deep night, a haze of smoke lit by the neon, out-of-focus neon lights far behind (soft discs, a few rings), a floor glow
// under the plate, the corners darker, the grain of film
function paintRoom(g, w, h, T, seed, opt) {
  const C = colOf[T.name], R = prng(seed || 7), mini = !!(opt && opt.mini);
  const lg = g.createLinearGradient(0, 0, w * .35, h);
  lg.addColorStop(0, rgb(mix(C.bg, C.p0, .55))); lg.addColorStop(.55, rgb(C.bg)); lg.addColorStop(1, rgb(mix(C.bg, [0, 0, 0], .35)));
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  // the haze
  const hz = haze(T, (seed | 0) % 997, mini);
  g.save(); g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
  g.globalCompositeOperation = 'screen'; g.globalAlpha = mini ? .5 : .62; g.drawImage(hz, 0, 0, w, h); g.restore();
  // the far lights: soft discs of neon (a lens's bokeh), the larger the dimmer
  const n = mini ? 5 : 16, D = Math.max(w, h), pal = [C.accent, mix(C.accent, C.edge, .5), hex(PAIR[(seed | 0) % PAIR.length]), C.ring];
  g.save(); g.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = D * (.018 + R() * R() * .07), c = pal[i % pal.length], a = .05 + R() * .1 * (1 - r / (D * .09));
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgb(c, a * .7)); rg.addColorStop(.72, rgb(c, a)); rg.addColorStop(.86, rgb(mix(c, WHITE, .2), a * 1.15)); rg.addColorStop(1, rgb(c, 0));
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // two broad washes of the scene's light from the upper left and the lower right
  [[.15, .05, C.accent, .1], [.9, .95, C.edge, .22]].forEach(([fx, fy, c, a]) => { const x = fx * w, y = fy * h, r = D * .75, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgb(c, a)); rg.addColorStop(1, rgb(c, 0)); g.fillStyle = rg; g.fillRect(0, 0, w, h); });
  g.restore();
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .32, w / 2, h / 2, Math.hypot(w, h) * .62);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,6,.45)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  if (!mini) grain(g, 0, 0, w, h, .06);
}
// the plate (dark anodised metal holding the emitters), the tray sunk into it and the glass cells in the tray
function paintPlate(g, T, x0, y0, cw, W, H, opt) {
  // (a small board on a card is as finely made as the real one; only a thumbnail is simpler)
  const C = colOf[T.name], mini = !!(opt && opt.mini) && cw < 22, bx = x0 - cw, by = y0 - cw, bw = cw * (W + 2), bh = cw * (H + 2);
  const px = bx + cw * .08, py = by + cw * .08, pw = bw - cw * .16, ph = bh - cw * .16, pr = cw * .42;
  g.save();
  // the glow of the room's light under the plate, then its shadow
  if (!mini) {
    const fg = g.createRadialGradient(px + pw / 2, py + ph * .55, Math.min(pw, ph) * .3, px + pw / 2, py + ph * .55, Math.max(pw, ph) * .78);
    fg.addColorStop(0, rgb(C.accent, .14)); fg.addColorStop(1, rgb(C.accent, 0)); g.fillStyle = fg; g.fillRect(px - pw * .3, py - ph * .3, pw * 1.6, ph * 1.6);
    g.save(); g.shadowColor = 'rgba(0,0,6,.75)'; g.shadowBlur = cw * .9; g.shadowOffsetY = cw * .22; rr(g, px, py, pw, ph, pr); g.fillStyle = rgb(C.p1); g.fill(); g.restore();
  }
  // the metal: deep, a soft sheen from the upper left, brushed (grain)
  rr(g, px, py, pw, ph, pr);
  const pg = g.createLinearGradient(px, py, px + pw * .35, py + ph); pg.addColorStop(0, rgb(mix(C.p0, C.edge, .18))); pg.addColorStop(.5, rgb(C.p0)); pg.addColorStop(1, rgb(mix(C.p1, [0, 0, 0], .25)));
  g.fillStyle = pg; g.fill();
  if (!mini) {
    g.save(); rr(g, px, py, pw, ph, pr); g.clip();
    const gl = g.createRadialGradient(px + pw * .22, py + ph * .08, 0, px + pw * .22, py + ph * .08, Math.max(pw, ph) * .85);
    gl.addColorStop(0, rgb(mix(C.edge, WHITE, .25), .16)); gl.addColorStop(1, rgb(C.edge, 0)); g.fillStyle = gl; g.fillRect(px, py, pw, ph);
    grain(g, px, py, pw, ph, .07);
    g.restore();
  }
  // the bevel: the outer edge lit at the upper left, dark at the lower right; a thin neon trim just inside, softly glowing
  const lit = (a, b) => { const q = g.createLinearGradient(px, py, px + pw, py + ph); q.addColorStop(0, a); q.addColorStop(.5, 'rgba(0,0,0,0)'); q.addColorStop(1, b); return q; };
  const bv = Math.max(1, cw * (mini ? .03 : .035));
  g.lineWidth = bv; g.strokeStyle = lit(`rgba(255,255,255,${mini ? .22 : .3})`, 'rgba(0,0,0,.55)'); rr(g, px + bv / 2, py + bv / 2, pw - bv, ph - bv, pr); g.stroke();
  if (!mini) {
    const t = cw * .13, tw = Math.max(1, cw * .02);
    g.save(); g.shadowColor = rgb(C.accent, .8); g.shadowBlur = cw * .22 * (g.getTransform ? g.getTransform().a : 1);
    g.strokeStyle = rgb(mix(C.accent, WHITE, .15), .42); g.lineWidth = tw; rr(g, px + t, py + t, pw - t * 2, ph - t * 2, pr - t); g.stroke(); g.restore();
  } else { g.strokeStyle = rgb(C.edge, .8); g.lineWidth = Math.max(.6, cw * .025); rr(g, px + cw * .1, py + cw * .1, pw - cw * .2, ph - cw * .2, pr * .8); g.stroke(); }
  // the tray sunk into the plate: darker, its upper edge in shadow and its lower lip lit
  const pad = cw * .1, tx = x0 - pad, ty = y0 - pad, tw2 = cw * W + pad * 2, th = cw * H + pad * 2, trr = cw * .22;
  rr(g, tx, ty, tw2, th, trr); g.fillStyle = rgb(mix(C.p1, [0, 0, 0], .45)); g.fill();
  if (!mini) {
    g.save(); rr(g, tx, ty, tw2, th, trr); g.clip();
    g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = cw * .3 * (g.getTransform ? g.getTransform().a : 1); g.shadowOffsetY = cw * .06 * (g.getTransform ? g.getTransform().a : 1);
    g.strokeStyle = '#000'; g.lineWidth = cw; rr(g, tx - cw / 2, ty - cw / 2, tw2 + cw, th + cw, trr + cw / 2); g.stroke(); g.restore();
    g.lineWidth = Math.max(1, cw * .02); g.strokeStyle = lit('rgba(0,0,0,.6)', rgb(mix(C.edge, WHITE, .3), .45)); rr(g, tx, ty, tw2, th, trr); g.stroke();
  }
  // the cells: smoked glass tiles
  const gap = Math.max(1, cw * (mini ? .07 : .075)), r = cw * .16;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * cw + gap, y = y0 + j * cw + gap, s = cw - gap * 2;
    rr(g, x, y, s, s, r); const cg = g.createLinearGradient(x, y, x + s * .3, y + s); cg.addColorStop(0, rgb(mix(C.cell, C.edge, .12))); cg.addColorStop(1, rgb(C.cell2));
    g.fillStyle = cg; g.fill();
    if (mini) continue;
    g.save(); rr(g, x, y, s, s, r); g.clip();
    // a sheen across the top, the scene's light pooled at the bottom, a diagonal reflection
    const sh = g.createLinearGradient(x, y, x, y + s * .5); sh.addColorStop(0, 'rgba(255,255,255,.075)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x, y, s, s);
    const pool = g.createRadialGradient(x + s / 2, y + s * 1.05, 0, x + s / 2, y + s * 1.05, s * .75); pool.addColorStop(0, rgb(C.accent, .07)); pool.addColorStop(1, rgb(C.accent, 0)); g.fillStyle = pool; g.fillRect(x, y, s, s);
    const rf = g.createLinearGradient(x, y, x + s, y + s); rf.addColorStop(0, 'rgba(255,255,255,0)'); rf.addColorStop(.3, 'rgba(255,255,255,0)'); rf.addColorStop(.34, 'rgba(255,255,255,.035)'); rf.addColorStop(.5, 'rgba(255,255,255,.012)'); rf.addColorStop(.52, 'rgba(255,255,255,0)');
    g.fillStyle = rf; g.fillRect(x, y, s, s);
    g.restore();
    // its rim: lit at the top, a dark edge at the bottom (the tile stands in the tray)
    g.lineWidth = Math.max(1, cw * .016);
    const rim = g.createLinearGradient(x, y, x, y + s); rim.addColorStop(0, rgb(mix(C.edge, WHITE, .35), .5)); rim.addColorStop(.5, rgb(C.edge, .22)); rim.addColorStop(1, 'rgba(0,0,0,.4)');
    g.strokeStyle = rim; rr(g, x + .5, y + .5, s - 1, s - 1, r); g.stroke();
  }
  if (!mini) grain(g, tx, ty, tw2, th, .05);
  g.restore();
}
// an unlit emitter: a turned steel bezel in a socket, a dark domed lens, a chevron etched in the glass pointing into the grid
function paintEmitter(g, T, x, y, r, side, opt) {
  const C = colOf[T.name], mini = !!(opt && opt.mini) && r < 8;
  if (mini) {
    const rg = g.createLinearGradient(x - r, y - r, x + r, y + r); rg.addColorStop(0, rgb(mix(C.ring, WHITE, .35))); rg.addColorStop(1, rgb(mix(C.ring, [0, 0, 0], .35)));
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    const gg = g.createRadialGradient(x, y + r * .3, 0, x, y, r * .76); gg.addColorStop(0, rgb(mix(C.glass, C.accent, .2))); gg.addColorStop(1, rgb(mix(C.glass, [0, 0, 0], .4)));
    g.fillStyle = gg; g.beginPath(); g.arc(x, y, r * .76, 0, 7); g.fill(); return;
  }
  const m = g.getTransform ? g.getTransform().a : 1;
  g.save(); g.shadowColor = 'rgba(0,0,6,.6)'; g.shadowBlur = r * .5 * m; g.shadowOffsetY = r * .16 * m; g.fillStyle = rgb(mix(C.ring, [0, 0, 0], .5)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
  g.fillStyle = steelCone(g, C, x, y, r); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (r > 7) {
    const bv = g.createLinearGradient(x - r, y - r, x + r, y + r); bv.addColorStop(0, 'rgba(255,255,255,.6)'); bv.addColorStop(.45, 'rgba(255,255,255,0)'); bv.addColorStop(.55, 'rgba(0,0,0,0)'); bv.addColorStop(1, 'rgba(0,0,0,.5)');
    g.strokeStyle = bv; g.lineWidth = Math.max(1, r * .07); g.beginPath(); g.arc(x, y, r - g.lineWidth / 2, 0, 7); g.stroke();
    const gv = g.createLinearGradient(x - r, y - r, x + r, y + r); gv.addColorStop(0, 'rgba(0,0,0,.75)'); gv.addColorStop(1, 'rgba(255,255,255,.45)');
    g.strokeStyle = gv; g.lineWidth = Math.max(1, r * .06); g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.stroke();
  }
  const gr = r * .74, gl = g.createRadialGradient(x, y + gr * .35, gr * .05, x, y, gr);
  gl.addColorStop(0, rgb(mix(C.glass, C.accent, .16))); gl.addColorStop(.7, rgb(C.glass)); gl.addColorStop(1, rgb(mix(C.glass, [0, 0, 0], .5)));
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, gr, 0, 7); g.fill();
  if (r > 7) {
    glassShine(g, x, y, gr, false, C.accent);
    const a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side];
    g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = Math.max(1, r * .12); g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = rgb(C.accent, .7); g.shadowBlur = r * .35 * m; g.strokeStyle = rgb(mix(C.ring, C.accent, .45), .78);
    g.beginPath(); g.moveTo(-r * .12, -r * .26); g.lineTo(r * .16, 0); g.lineTo(-r * .12, r * .26); g.stroke(); g.restore();
  }
}

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const scv = document.createElement('canvas'); scv.className = 'nm-panel'; scv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(scv, cv); }
  scv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  // the bloom (2026-12-09 ユーザー「ネオンはもっとブラー感のあるライトに」): under the moving layer, a small canvas holding that layer's
  // light blurred (halved again and again, the halves added back up), stretched to the board's size and laid on with 'screen' —
  // light only spills, dark never stains. Every browser (no canvas filters needed).
  const bcv = document.createElement('canvas'); bcv.className = 'nm-bloom'; bcv.setAttribute('aria-hidden', 'true');
  bcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit;mix-blend-mode:screen';
  if (par) par.insertBefore(bcv, cv);
  g.__bloom = true;
  const placeS = () => { for (const c of [scv, bcv]) { c.style.left = cv.offsetLeft + 'px'; c.style.top = cv.offsetTop + 'px'; c.style.width = cv.offsetWidth + 'px'; c.style.height = cv.offsetHeight + 'px'; } };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.cyan, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0, lr = 12;
  let raf = 0, cleared = false, reveal = null, hintFx = null, press = null, lockIn = false, guideC = null;
  const fx = [], flights = [], pops = new Map();
  const hq = () => opts.hq ? !!opts.hq() : !opts.mini;
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const emit = ev => { if (opts.onMove) opts.onMove(st, ev); };
  const guideOn = () => !opts.mini || opts.guideMini ? (opts.guide ? !!opts.guide() : true) : false;

  // ---------------------------------------------------------- layout: the grid W×H inside a band one cell wide (the emitters)
  let fixCap = 0, framedOn = false;
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeS(); scv.width = cv.width; scv.height = cv.height; BL = null;
    if (!P || W < 24 || H < 24) return;
    layout.n = (layout.n || 0) + 1;
    const gw = P.W + 2 + (P.split ? .5 : 0), gh = P.H + 2 + (P.split ? .5 : 0);
    const top0 = opts.topGap ? (+opts.topGap() || 0) : 0;
    const pad = opts.mini ? Math.max(6, Math.min(W, H) * .03) : clamp(Math.min(W, H) * .02, 4, 18);
    const bot = Math.max(pad, opts.botGap ? (+opts.botGap() || 0) : 0);
    let top = Math.max(pad, top0);
    const capC = framedOn && fixCap ? fixCap : opts.mini ? (opts.cellMax || 96) : W > 900 ? 96 : 84;
    cell = Math.min((W - pad * 2) / gw, (H - top - bot) / gh, capC);
    if (top0 > pad && opts.topGapW) { const c2 = Math.min((W - pad * 2) / gw, (H - pad - bot) / gh, capC), chW = +opts.topGapW() || 0;
      if (c2 > cell * 1.04 && (W - c2 * gw) / 2 + c2 * .95 > chW + 4) { cell = c2; top = pad; } }
    cell = Math.floor(cell * 4) / 4;
    ox = Math.round((W - cell * P.W) / 2); oy = Math.round(top + (H - top - bot - cell * gh) / 2 + cell * (gh - P.H) / 2);
    lr = cell * .34;
    paint();
    if (opts.onLayout) opts.onLayout();
  }
  function paint() {
    const sg = scv.getContext('2d'); sg.setTransform(dpr, 0, 0, dpr, 0, 0);
    sg.clearRect(0, 0, W, H);
    paintRoom(sg, W, H, T, (P.W * 31 + P.H * 7 + P.n) | 0, { mini: opts.mini });
    paintPlate(sg, T, ox, oy, cell, P.W, P.H, { mini: opts.mini });
    for (let p = 0; p < P.NP; p++) { const [x, y] = portXY(p); paintEmitter(sg, T, x, y, lr, P.g.side(p), { mini: opts.mini }); }
    guideC = null; draw();
  }
  const cellXY = c => [ox + (c % P.W + .5) * cell, oy + (Math.floor(c / P.W) + .5) * cell];
  function portXY(p) { const q = P.g.port[p]; return [ox + (q.x + .5) * cell, oy + (q.y + .5) * cell]; }
  const gridXY = (x, y) => [ox + (x + .5) * cell, oy + (y + .5) * cell];

  // ---------------------------------------------------------- state
  // st: { shots: [{ p, outs: [[port, colour] …], lost, k (its number, -1 none) }], marks: Int16Array (0 · a piece code · XMARK),
  //       hist: [[cell, before]], pen }
  const newState = () => ({ shots: [], marks: new Int16Array(P.W * P.H), hist: [], pen: 0 });
  const nextNo = () => st.shots.filter(s => s.outs.length).length;
  // what an emitter shows: { inn: the shot fired here, outs: [the shots that came out here] } or null
  function lampOf(p) { let inn = null; const outs = []; for (const s of st.shots) { if (s.p === p) inn = s; if (s.outs.some(o => o[0] === p) && s.p !== p) outs.push(s); } return inn || outs.length ? { inn, outs } : null; }
  // the shot's colour on the board: its number's neon (no dyes), or — the colour course — the colour it left in
  const shotCol = (s, col) => P.colour ? COL[col | 0] : hex(PAIR[(s.k >= 0 ? s.k : 0) % PAIR.length]);
  const placed = () => { let n = 0; for (let i = 0; i < st.marks.length; i++) if (st.marks[i] && st.marks[i] !== HE.XMARK) n++; return n; };
  const placedOf = k => { let n = 0; for (let i = 0; i < st.marks.length; i++) { const m = st.marks[i]; if (m && m !== HE.XMARK && HE.kindOf(m) === k) n++; } return n; };

  // ---------------------------------------------------------- the guide light: every fired laser through the player's pieces
  function guide() {
    if (guideC) return guideC;
    const out = []; if (!P || !st) return (guideC = out);
    const at = new Uint8Array(P.W * P.H); for (let i = 0; i < at.length; i++) { const m = st.marks[i]; at[i] = m && m !== HE.XMARK ? m : 0; }
    for (const s of st.shots) { const r = HE.fire(P, s.p, at, true); const same = HE.code(r) === HE.code({ outs: s.outs }); out.push({ s, r, same }); }
    return (guideC = out);
  }

  // ---------------------------------------------------------- drawing
  function edgePath(e, f) {   // an edge [x0, y0, x1, y1, colour, t] of the cell units, its first fraction f
    const [ax, ay] = gridXY(e[0], e[1]), [bx, by] = gridXY(e[2], e[3]);
    return gg => { gg.beginPath(); gg.moveTo(ax, ay); gg.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); };
  }
  function draw() {
    draw.n = (draw.n || 0) + 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!P) return;
    const tn = now(); let busy = false; const HQ = hq();
    const C = colOf[T.name];
    // the reveal: the true pieces glow in, then every fired laser along its true way
    if (reveal) { const f = (tn - reveal.t0) / reveal.dur; if (f < 1) busy = true; drawReveal(clamp(f, 0, 1), tn); }
    // the hint: a cell or an emitter in a breathing ring of the scene's neon
    if (hintFx) { busy = true; const a = .55 + .45 * Math.sin(tn / 260), col = C.accent;
      if (hintFx.kind === 'cell') { const [x, y] = cellXY(hintFx.c); g.save(); g.strokeStyle = rgb(col, a); g.lineWidth = Math.max(2, cell * .06); g.setLineDash([cell * .12, cell * .08]); rr(g, x - cell * .44, y - cell * .44, cell * .88, cell * .88, cell * .16); g.stroke(); g.restore();
        if (hintFx.v > 0 && st.marks[hintFx.c] !== hintFx.v) drawPiece(g, hintFx.v, x, y, cell, { hq: HQ, a: .3 + .25 * a }); }
      else if (hintFx.kind === 'port') { const [x, y] = portXY(hintFx.p); g.strokeStyle = rgb(col, a); g.lineWidth = Math.max(2, cell * .06); g.beginPath(); g.arc(x, y, lr * 1.35, 0, 7); g.stroke(); } }
    // the player's pieces
    for (let c = 0; c < st.marks.length; c++) {
      const m = st.marks[c]; if (!m) continue;
      if (reveal && m !== HE.XMARK) continue;   // the true ones are drawn by the reveal
      const [x, y] = cellXY(c), t0 = pops.get('c' + c), f = t0 ? clamp((tn - t0) / 280, 0, 1) : 1; if (f < 1) busy = true;
      drawPiece(g, m, x, y, cell, { mark: true, t: f, hq: HQ, a: reveal ? .4 : 1 });
    }
    // the lasers in flight
    for (let i = flights.length - 1; i >= 0; i--) { const F = flights[i], el = tn - F.t0; busy = true; if (!drawFlight(F, el)) flights.splice(i, 1); }
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i], f = (tn - e.t0) / e.dur; if (f < 0) { busy = true; continue; } if (f >= 1) { fx.splice(i, 1); continue; } busy = true; e.draw(f); }
    // the lit emitters' halo (it blooms with the light; the lens itself is drawn sharp after)
    for (let p = 0; p < P.NP; p++) { const L = lampOf(p); if (!L) continue; const m = L.inn || L.outs[0], [x, y] = portXY(p);
      const col = L.inn ? (!m.outs.length ? (P.colour ? COL[0] : hex('#ff6a5c')) : P.colour ? COL[0] : shotCol(m)) : (P.colour ? COL[m.outs.find(o => o[0] === p)[1]] : shotCol(m));
      glowDot(g, x, y, lr * 1.25, col, .55); }
    // the light so far blooms (under this layer: the lines stay sharp, their glow spreads into the glass); the emitters' answers
    // and the press feedback are drawn after it, so their numbers stay crisp
    // (only when the light changed: the guide's marching dashes alone, drawn after it, do not redo it)
    let mh = 0; for (let i = 0; i < st.marks.length; i++) mh = (mh * 31 + st.marks[i]) | 0;
    const bk = (layout.n | 0) + ':' + mh + ':' + st.shots.length + ':' + (reveal ? 1 : 0) + ':' + T.name;
    if (busy || bk !== bloom.k) { bloom.k = bk; bloom(); }
    // the guide light: drawn after the bloom (a helper, not a light: it does not glow) and under everything already drawn
    if (guideOn() && !reveal && st.shots.length) {
      g.save(); g.globalCompositeOperation = 'destination-over'; g.setLineDash([cell * .1, cell * .09]); g.lineDashOffset = -(tn / 60) % (cell * .19);
      for (const G of guide()) { const col = shotCol(G.s, 0);
        for (const e of G.r.edges) { const cc = P.colour ? COL[e[4]] : col; g.strokeStyle = rgb(cc, G.same ? .55 : .38); g.lineWidth = Math.max(1.2, cell * .035); edgePath(e, 1)(g); g.stroke(); }
      }
      g.restore();
      if (!opts.mini && st.shots.length) busy = busy || opts.guideAnim !== false;
    }
    // the press feedback on a cell
    if (press && press.c >= 0 && !press.moved) { const [x, y] = cellXY(press.c); g.fillStyle = rgb(C.accent, .08); rr(g, x - cell * .42, y - cell * .42, cell * .84, cell * .84, cell * .15); g.fill(); }
    // the emitters' answers
    for (let p = 0; p < P.NP; p++) {
      const L = lampOf(p), [x, y] = portXY(p);
      if (press && press.p === p) { g.fillStyle = rgb(C.accent, .2); g.beginPath(); g.arc(x, y, lr * 1.3, 0, 7); g.fill(); }
      if (!L) continue;
      const t0 = pops.get(p), f = t0 ? clamp((tn - t0) / 360, 0, 1) : 1; if (f < 1 || (t0 && tn - t0 < 900)) busy = true;
      drawAnswer(p, x, y, L, f, t0 ? tn - t0 : 1e9);
    }
    if (busy) loop();
  }
  // the bloom pass: cv → ½ → ¼ (the bloom canvas's own size) → ⅛ → 1/16 → 1/32, then each level added into the one above it, so the
  // widest glow is the softest
  let BL = null;
  function bloom() {
    const w0 = cv.width, h0 = cv.height; if (w0 < 16 || h0 < 16) return;
    if (!BL) { BL = []; let w = w0, h = h0; for (let i = 0; i < 5; i++) { w = Math.max(1, Math.ceil(w / 2)); h = Math.max(1, Math.ceil(h / 2)); BL.push(i === 1 ? null : mkCanvas(w, h)); if (i === 1) { bcv.width = w; bcv.height = h; } } BL[1] = mkCanvas(bcv.width, bcv.height); }
    let src = cv;
    for (const c of BL) { const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.globalAlpha = 1; x.imageSmoothingEnabled = true; x.drawImage(src, 0, 0, c.width, c.height); src = c; }
    for (let i = BL.length - 1; i >= 3; i--) { const x = BL[i - 1].getContext('2d'); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .9; x.drawImage(BL[i], 0, 0, BL[i - 1].width, BL[i - 1].height); }
    const b = bcv.getContext('2d'), k = opts.mini ? .8 : 1;
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.fillStyle = '#000'; b.fillRect(0, 0, bcv.width, bcv.height);
    b.globalCompositeOperation = 'lighter'; b.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in b) b.imageSmoothingQuality = 'high';
    b.globalAlpha = .6 * k; b.drawImage(BL[1], 0, 0);
    b.globalAlpha = .85 * k; b.drawImage(BL[2], 0, 0, bcv.width, bcv.height);
    b.globalAlpha = .4 * k; b.drawImage(BL[3], 0, 0, bcv.width, bcv.height);
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  // the outward unit vector of an emitter (away from the grid)
  const outV = p => { const s = P.g.side(p); return [[0, -1], [1, 0], [0, 1], [-1, 0]][s]; };
  // a badge on an emitter: a neon ring in col, filled dark or (fill) in its colour, a number or a sign
  function badge(x, y, r, col, label, o) {
    o = o || {};
    if (o.glow) glowDot(g, x, y, r * 2.2, col, o.glow);
    // a lit lens: lit from inside in its colour (a hot middle), or dark glass in a ring of its neon; domed glass over it
    if (o.fill) { const fg = g.createRadialGradient(x, y + r * .15, 0, x, y, r); fg.addColorStop(0, rgb(mix(col, WHITE, .55))); fg.addColorStop(.6, rgb(col)); fg.addColorStop(1, rgb(mix(col, [0, 0, 0], .25))); g.fillStyle = fg; }
    else { const fg = g.createRadialGradient(x, y + r * .4, 0, x, y, r); fg.addColorStop(0, rgb(mix([10, 12, 26], col, .28), .95)); fg.addColorStop(1, rgb([8, 9, 20], .94)); g.fillStyle = fg; }
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = rgb(mix(col, WHITE, .3)); g.lineWidth = Math.max(1.2, r * .16); g.beginPath(); g.arc(x, y, r * .9, 0, 7); g.stroke();
    if (r > 9) glassShine(g, x, y, r * .82, true, o.fill ? WHITE : col);
    if (label === 'H') {   // swallowed: a small dark cube
      const h = r * .42; g.fillStyle = '#05060c'; rr(g, x - h, y - h, h * 2, h * 2, h * .3); g.fill(); g.strokeStyle = rgb(col, .9); g.lineWidth = Math.max(1, r * .1); g.stroke();
    } else if (label != null && r > 5) {
      g.fillStyle = o.fill ? '#0b0d1c' : rgb(mix(col, WHITE, .55)); g.font = `700 ${Math.round(r * (String(label).length > 1 ? .95 : 1.1))}px Jost, "Zen Maru Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(label), x, y + r * .05);
    }
    if (o.back) {   // the laser came back out where it went in: a small U arrow outside the badge
      const [vx, vy] = o.back; g.save(); g.translate(x + vx * r * 1.45, y + vy * r * 1.45); g.rotate(Math.atan2(vy, vx)); g.strokeStyle = rgb(mix(col, WHITE, .4)); g.lineWidth = Math.max(1.2, r * .16); g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, r * .32, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.moveTo(-r * .15, r * .1); g.lineTo(0, r * .32); g.lineTo(-r * .2, r * .48); g.stroke(); g.restore();
    }
  }
  function drawAnswer(p, x, y, L, f, age) {
    const r = lr * .82 * ease.back(f);
    g.save();
    const main = L.inn || L.outs[0], isIn = !!L.inn;
    let col, fill = false, label;
    if (isIn) {
      if (!main.outs.length) { col = P.colour ? COL[0] : hex('#ff6a5c'); label = 'H'; }
      else { col = P.colour ? COL[0] : shotCol(main); label = main.k + 1; }
    } else { const o = main.outs.find(o2 => o2[0] === p); col = P.colour ? COL[o[1]] : shotCol(main); fill = P.colour; label = main.k + 1; }
    if (age < 900) glowDot(g, x, y, lr * (1.6 + .8 * age / 900), col, .5 * (1 - age / 900));
    const back = isIn && main.outs.some(o => o[0] === p) ? outV(p) : null;
    badge(x, y, r, col, label, { fill, glow: .18, back });
    // more shots out here (half mirrors): small badges stacked outside the emitter
    const extra = isIn ? L.outs : L.outs.slice(1);
    if (extra.length) { const [vx, vy] = outV(p), tx = -vy, ty = vx;
      extra.forEach((s, i) => { const o = s.outs.find(o2 => o2[0] === p), c2 = P.colour ? COL[o[1]] : shotCol(s), k = i - (extra.length - 1) / 2;
        badge(x + vx * lr * 1.5 + tx * k * lr * 1.15, y + vy * lr * 1.5 + ty * k * lr * 1.15, r * .58, c2, s.k + 1, { fill: P.colour }); }); }
    g.restore();
  }
  // a laser on its way: from the emitter to the grid's edge, a ripple of light through the glass (the same whatever the way: no
  // clue in it), then out at every exit together — or, swallowed, a fizzle at the edge
  // a shot (2026-12-09 ユーザー「ルールコース、線が中途半端にしか表示されません」): the beam runs from the emitter right to the glass's
  // edge and flares there as it goes in; it stays lit while the light crosses the box (hidden: that is the puzzle) and comes out at
  // the far emitters; then both ends stay lit together for a moment, so a shot reads as one line in and out, and fade together
  const FL_IN = 300, FL_GAP = 300, FL_OUT = 320, FL_HOLD = 650, FL_FADE = 380;
  function drawFlight(F, el) {
    const HQ = hq();
    // f: how far the beam has run (0 → 1); a: its strength (fading at the end). L reaches the glass's edge (the emitter is a cell out)
    const beam = (p, f, outward, col, a) => {
      a = a == null ? 1 : a;
      const [x, y] = portXY(p), [vx, vy] = outV(p), dx = -vx, dy = -vy, L = cell * .56;
      const head = outward ? 1 - f : f, tail = outward ? 1 : 0;
      const ax = x + dx * L * Math.min(head, tail), ay = y + dy * L * Math.min(head, tail), bx = x + dx * L * Math.max(head, tail), by = y + dy * L * Math.max(head, tail);
      g.save(); g.globalAlpha = a;
      // (2026-12-09 ユーザー「レーザーが入り口出口にしか出なくて、す〜っと通る感じになってない」) once at the glass, the beam goes on under
      // it and fades away by the first cell's centre (every laser runs straight that far: nothing told)
      if (f >= 1) { const ex = x + dx * L, ey = y + dy * L, tx = x + dx * cell, ty = y + dy * cell, lg = g.createLinearGradient(ex, ey, tx, ty);
        lg.addColorStop(0, rgb(mix(col, WHITE, .35), .75)); lg.addColorStop(.5, rgb(col, .3)); lg.addColorStop(1, rgb(col, 0));
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.strokeStyle = lg;
        g.lineWidth = Math.max(4, cell * .2); g.globalAlpha = a * .35; g.beginPath(); g.moveTo(ex, ey); g.lineTo(tx, ty); g.stroke();
        g.lineWidth = Math.max(1.4, cell * .045); g.globalAlpha = a; g.beginPath(); g.moveTo(ex, ey); g.lineTo(tx, ty); g.stroke(); g.restore(); }
      neon(g, gg => { gg.beginPath(); gg.moveTo(ax, ay); gg.lineTo(bx, by); }, col, Math.max(1.6, cell * .05), 1, HQ);
      // the head while it runs; once it reaches the glass, a flare where the light goes in (or comes out)
      if (f < 1) glowDot(g, x + dx * L * head, y + dy * L * head, cell * .28, col, .7);
      else { glowDot(g, x + dx * L, y + dy * L, cell * .34, col, .55); glowDot(g, x + dx * L, y + dy * L, cell * .12, WHITE, .5); }
      glowDot(g, x, y, cell * .3, col, .35);
      g.restore();
    };
    const inCol = P.colour ? COL[0] : F.col;
    // the light crossing the box: a soft glow under the smoked glass running from where the laser went in to each emitter it comes out
    // of (swallowed: it sinks in and dies away part way). Only the two ends are known to the player, so it is drawn as diffuse light —
    // a wide blurred comet with a long tail, never a line — and runs straight between them, which no laser's way does (lasers turn at
    // right angles): it says "the light went through", not where.
    const t0 = FL_IN * .55, t1 = FL_IN + FL_GAP + FL_OUT * .45;
    if (el > t0 && el < t1 + 260) {
      const k = clamp((el - t0) / (t1 - t0), 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, fade = el > t1 ? 1 - (el - t1) / 260 : 1;
      const [ix, iy] = portXY(F.p), [ivx, ivy] = outV(F.p), sx = ix - ivx * cell * .56, sy = iy - ivy * cell * .56;
      const ends = F.outs.length ? F.outs.map(o => { const [x, y] = portXY(o[0]), [vx, vy] = outV(o[0]); return [x - vx * cell * .56, y - vy * cell * .56, P.colour ? COL[o[1]] : F.col, 1]; })
        : [[sx - ivx * cell * Math.min(P.W, P.H) * .55, sy - ivy * cell * Math.min(P.W, P.H) * .55, inCol, 0]];
      g.save(); rr(g, ox, oy, P.W * cell, P.H * cell, cell * .2); g.clip(); g.globalCompositeOperation = 'lighter';
      for (const [ex, ey, oc2, keep] of ends) {
        const life = keep ? fade : fade * (1 - e) * (1 - e) * 1.4;
        // (out where it went in: it runs in a way and comes back)
        const back = Math.hypot(ex - sx, ey - sy) < cell * .1, dep = cell * Math.min(P.W, P.H) * .42;
        const at = q => back ? [sx - ivx * dep * (1 - Math.abs(2 * q - 1)), sy - ivy * dep * (1 - Math.abs(2 * q - 1))] : [sx + (ex - sx) * q, sy + (ey - sy) * q];
        for (let i = 13; i >= 0; i--) {   // the tail first, the head last
          const q = e - i * .035; if (q < 0) continue;
          const [hx, hy] = at(q), w = 1 - i / 14;
          glowDot(g, hx, hy, cell * (.5 + .25 * w), mix(inCol, oc2, q), .16 * w * life);
        }
        const [hx, hy] = at(e);
        glowDot(g, hx, hy, cell * .42, mix(inCol, oc2, e), .5 * life); glowDot(g, hx, hy, cell * .13, WHITE, .45 * life);
      }
      g.restore();
    }
    if (el < FL_IN) { beam(F.p, el / FL_IN, false, inCol); return true; }
    if (el < FL_IN + FL_GAP) {
      beam(F.p, 1, false, inCol);
      return true;
    }
    if (!F.outs.length) {
      if (el < FL_IN + FL_GAP + 420) { const f = (el - FL_IN - FL_GAP) / 420, [x, y] = portXY(F.p), [vx, vy] = outV(F.p), ex = x - vx * cell * .62, ey = y - vy * cell * .62;
        beam(F.p, 1, false, inCol, 1 - f * f);
        g.save(); g.globalAlpha = 1 - f; const Rr = prng(F.p * 13 + 5); g.strokeStyle = rgb(inCol, .9); g.lineWidth = Math.max(1, cell * .025); g.lineCap = 'round';
        for (let i = 0; i < 7; i++) { const a = Rr() * 6.28, d0 = cell * .08 * f, d1 = d0 + cell * (.1 + Rr() * .22) * (1 - f * .4); g.beginPath(); g.moveTo(ex + Math.cos(a) * d0, ey + Math.sin(a) * d0); g.lineTo(ex + Math.cos(a) * d1, ey + Math.sin(a) * d1); g.stroke(); }
        g.restore(); return true; }
      return false;
    }
    const oc = o => P.colour ? COL[o[1]] : F.col, T1 = FL_IN + FL_GAP + FL_OUT, T2 = T1 + FL_HOLD;
    if (el < T1) { const f = (el - FL_IN - FL_GAP) / FL_OUT; beam(F.p, 1, false, inCol); F.outs.forEach(o => beam(o[0], f, true, oc(o))); return true; }
    if (el < T2) { const f = (el - T1) / FL_HOLD; beam(F.p, 1, false, inCol); F.outs.forEach(o => { beam(o[0], 1, true, oc(o)); if (f < .45) { const [x, y] = portXY(o[0]); glowDot(g, x, y, lr * (1.2 + f * 2), oc(o), .6 * (1 - f / .45)); } }); return true; }
    if (el < T2 + FL_FADE) { const a = 1 - (el - T2) / FL_FADE; beam(F.p, 1, false, inCol, a * a); F.outs.forEach(o => beam(o[0], 1, true, oc(o), a * a)); return true; }
    return false;
  }
  // the reveal: the pieces light up one by one, then every fired laser runs its true way (all of them together, step by step)
  function drawReveal(f, tn) {
    const R = reveal, HQ = hq(), pf = clamp(f / .3, 0, 1);
    P.A.forEach(([c, v], i) => { const [x, y] = cellXY(c), t = clamp(pf * 1.6 - i * .12, 0, 1); if (t > 0) drawPiece(g, v, x, y, cell, { t, hq: HQ }); });
    const lf = clamp((f - .22) / .7, 0, 1); if (lf <= 0) { if (f >= 1 && !R.done) { R.done = true; if (R.cb) setTimeout(R.cb, 0); } return; }
    const T0 = lf * (R.maxT + 1);
    // the glass the light runs through warms up (a faint tint of the cells crossed)
    // (once per cell, however many lasers cross it)
    const warm = new Map();
    R.paths.forEach(pt => { for (const e of pt.edges) { const u = clamp(T0 - e[5] - .5, 0, 1); if (u <= 0 || e[2] < 0 || e[3] < 0 || e[2] >= P.W || e[3] >= P.H) continue;
      const k = e[3] * P.W + e[2], o = warm.get(k); if (!o || o[1] < u) warm.set(k, [P.colour ? COL[e[4]] : pt.col, u]); } });
    warm.forEach(([cc, u], k) => { const [x, y] = gridXY(k % P.W, Math.floor(k / P.W)); g.fillStyle = rgb(cc, .05 * u); rr(g, x - cell * .43, y - cell * .43, cell * .86, cell * .86, cell * .16); g.fill(); });
    // every lit stretch of one colour as one path (one stroke: where the lasers cross or turn, the light does not pile up)
    const grp = new Map(), heads = [];
    R.paths.forEach(pt => {
      for (const e of pt.edges) { const u = clamp(T0 - e[5], 0, 1); if (u <= 0) continue; const cc = P.colour ? COL[e[4]] : pt.col, key = cc.join();
        if (!grp.has(key)) grp.set(key, { cc, s: [] }); grp.get(key).s.push([e, ease.out2(u)]);
        if (u < 1) { const [ax, ay] = gridXY(e[0], e[1]), [bx, by] = gridXY(e[2], e[3]), k = ease.out2(u); heads.push([ax + (bx - ax) * k, ay + (by - ay) * k, cc]); } }
    });
    grp.forEach(({ cc, s }) => neon(g, gg => { gg.beginPath(); for (const [e, k] of s) { const [ax, ay] = gridXY(e[0], e[1]), [bx, by] = gridXY(e[2], e[3]); gg.moveTo(ax, ay); gg.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k); } }, cc, Math.max(1.4, cell * .045), .95, HQ));
    heads.forEach(([x, y, cc]) => glowDot(g, x, y, cell * .26, cc, .55));
    // the pieces again, over the light (the light seems to strike them)
    P.A.forEach(([c, v]) => { const [x, y] = cellXY(c); if (pf >= 1) drawPiece(g, v, x, y, cell, { hq: HQ }); });
    if (f >= 1 && !R.done) { R.done = true; if (R.cb) setTimeout(R.cb, 0); }
  }

  // ---------------------------------------------------------- actions
  function fire(p, how) {
    if (!P || cleared || lockIn) return null;
    const L = lampOf(p);
    if (L && (L.inn || P.rev)) {   // fired already (or, when the way back is the same laser, already seen from the other end): show it
      const s = L.inn || L.outs[0]; pops.set(s.p, now()); s.outs.forEach(o => pops.set(o[0], now()));
      emit({ type: 'used', p }); kick(); return null; }
    const r = HE.fire(P, p), shot = { p, outs: r.outs.map(o => o.slice()), lost: r.lost, k: r.outs.length ? nextNo() : -1 };
    st.shots.push(shot); hintFx = null; guideC = null;
    const t0 = now(); flights.push({ p, t0, outs: shot.outs, col: shotCol(shot, 0) });
    const S = SND(); if (S && S.fire) S.fire();
    const land = shot.outs.length ? FL_IN + FL_GAP + FL_OUT * .9 : FL_IN + FL_GAP + 120;
    lockIn = !how;
    setTimeout(() => { lockIn = false; if (!P || st.shots.indexOf(shot) < 0) return; pops.set(p, now()); shot.outs.forEach(o => pops.set(o[0], now()));
      if (S) { if (!shot.outs.length && S.hit) S.hit(); else if (shot.outs.length > 1 && S.split) S.split(shot.outs.length); else if (shot.outs[0] && shot.outs[0][0] === p && S.reflect) S.reflect(); else if (S.exit) S.exit(shot.k, shot.outs[0] ? shot.outs[0][1] : 0); }
      hap(!shot.outs.length ? [14] : shot.outs.length > 1 ? [6, 30, 6] : [6]);
      emit({ type: 'shot', shot }); kick(); }, how === 'instant' ? 0 : land);
    kick(); return shot;
  }
  function setMark(c, v, how) {
    if (!P || cleared) return false;
    const v0 = st.marks[c]; if (v0 === v) return false;
    if (v && v !== HE.XMARK && how !== 'force') { const k = HE.kindOf(v), cap = P.inv[k] || 0, have = placedOf(k) - (v0 && v0 !== HE.XMARK && HE.kindOf(v0) === k ? 1 : 0);
      if (have >= cap) { emit({ type: 'full', c, k }); return false; } }
    st.hist.push([c, v0]); st.marks[c] = v; markT[c] = ++tick; pops.set('c' + c, now()); guideC = null;
    hintFx = hintFx && hintFx.kind === 'cell' && hintFx.c === c ? null : hintFx;
    const S = SND(); if (S) { if (v && v !== HE.XMARK && S.mark) S.mark(v0 && v0 !== HE.XMARK && HE.kindOf(v0) === HE.kindOf(v)); else if (v === HE.XMARK && S.dot) S.dot(); else if (S.unmark) S.unmark(); }
    emit({ type: 'mark', c, v }); kick(); return true;
  }
  // a tap: the chosen kind ／ → ＼ → × → nothing (a kind with one direction: piece → × → nothing). A piece of another kind keeps
  // turning as its own kind (the tool may have moved on by itself once that kind was all placed), unless the player picked the
  // tool after the piece went down: then it is replaced.
  let tick = 0, pickT = 0; const markT = {};
  function cycle(v, c) {
    let k = opts.tool ? opts.tool() : (P.kit[0] || 'm');
    if (v && v !== HE.XMARK && HE.kindOf(v) !== k && !(pickT > (markT[c] || 0))) k = HE.kindOf(v);
    const codes = HE.KIND_CODES[k] || HE.KIND_CODES.m;
    if (!v) return codes[0];
    if (v === HE.XMARK) return 0;
    if (HE.kindOf(v) !== k) return codes[0];
    const i = codes.indexOf(v); return i >= 0 && i + 1 < codes.length ? codes[i + 1] : HE.XMARK;
  }

  // ---------------------------------------------------------- input
  function hitTest(x, y) {
    if (!P) return null;
    const gx = (x - ox) / cell, gy = (y - oy) / cell;
    if (gx >= 0 && gy >= 0 && gx < P.W && gy < P.H) return { c: Math.floor(gy) * P.W + Math.floor(gx), p: -1 };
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
    if (h.c >= 0 && ev.pointerType !== 'mouse') lpT = setTimeout(() => { if (press && !press.moved && press.c >= 0) { press.long = true; setMark(press.c, st.marks[press.c] === HE.XMARK ? 0 : HE.XMARK); hap([8]); } }, 430);
    kick();
  }
  function onMove(ev) { if (!press) return; const [x, y] = local(ev); if (Math.hypot(x - press.x, y - press.y) > Math.max(10, cell * .35)) { press.moved = true; clearTimeout(lpT); kick(); } }
  function onUp() {
    clearTimeout(lpT); if (!press) return; const pr = press; press = null; kick();
    if (pr.moved || pr.long) return;
    if (pr.p >= 0) { fire(pr.p); return; }
    if (pr.c >= 0) { const v = st.marks[pr.c]; setMark(pr.c, pr.right ? (v === HE.XMARK ? 0 : HE.XMARK) : cycle(v, pr.c)); }
  }
  const onCancel = () => { press = null; clearTimeout(lpT); kick(); };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || newState(); cleared = false; reveal = null; hintFx = null; press = null; lockIn = false; fx.length = 0; flights.length = 0; pops.clear(); guideC = null; pickT = 0; for (const c in markT) delete markT[c]; layout(); },
    newState: () => newState(),
    // clear the pieces (the lasers stay: what was seen cannot be unseen)
    reset() { if (!P || cleared) return; let any = false; for (let c = 0; c < st.marks.length; c++) if (st.marks[c]) { st.hist.push([c, st.marks[c]]); st.marks[c] = 0; any = true; }
      if (any) { guideC = null; const S = SND(); if (S && S.unmark) S.unmark(); emit({ type: 'reset' }); } kick(); },
    undo() { if (!P || cleared) return false; const h = st.hist.pop(); if (!h) return false; st.marks[h[0]] = h[1]; pops.set('c' + h[0], now()); guideC = null; const S = SND(); if (S && S.unmark) S.unmark(); emit({ type: 'back', c: h[0] }); kick(); return true; },
    fire: (p, how) => fire(p, how || 'auto'), mark: (c, v, how) => setMark(c, v, how),
    showHint(h) { if (!h || !P) return; hintFx = h; const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    // the end: the pieces and the true ways of every fired laser (cb when done). how: 'win' | 'show'
    reveal(how, cb) { if (!P) return; cleared = true; hintFx = null;
      const ps = st.shots.map(s => { const r = HE.fire(P, s.p, null, true); return { edges: r.edges, col: shotCol(s, 0) }; });
      const maxT = ps.reduce((a, x) => Math.max(a, ...x.edges.map(e => e[5] + 1)), 1);
      reveal = { t0: now() + 80, dur: Math.min(4200, 1500 + maxT * 110 + ps.length * 40), paths: ps, maxT, cb, how };
      const S = SND(); if (S && how === 'win' && S.win) S.win(); kick(); },
    // a wrong answer: the plate shakes (which pieces are wrong is not told)
    shake() { const t0 = now(); fx.push({ t0, dur: 520, draw: f => { const a = (1 - f) * .6; g.strokeStyle = `rgba(255,96,120,${a})`; g.lineWidth = Math.max(2, cell * .07);
      rr(g, ox - 3, oy - 3, P.W * cell + 6, P.H * cell + 6, cell * .22); g.stroke(); } });
      const k = [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }];
      if (cv.animate) cv.animate(k, { duration: 360 }); if (scv.animate) scv.animate(k, { duration: 360 });
      hap([20, 60, 20]); kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.cyan; if (P) layout(); },
    setPalette() {}, resize: () => layout(), redraw: () => { guideC = null; kick(); },
    frameFor(p, aw, ah, cap) { fixCap = cap; framedOn = true; const ex = p.split ? .5 : 0, c = Math.min(aw / (p.W + 2 + ex), ah / (p.H + 2 + ex), cap); return { cell: c, w: Math.floor(c * (p.W + 2 + ex)), h: Math.floor(c * (p.H + 2 + ex)) }; },
    unframe() { fixCap = 0; framedOn = false; },
    destroy() { if (ro) ro.disconnect(); scv.remove(); bcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!press; }, get cleared() { return cleared; }, get busy() { const tn = now(); return lockIn || flights.some(F => tn - F.t0 < FL_IN + FL_GAP + FL_OUT); },
    picked: () => { pickT = ++tick; }, marked: placed, placedOf, lampOf: p => lampOf(p), guide: () => guide(),
    cellXY: c => { const R0 = cv.getBoundingClientRect(), [x, y] = cellXY(c); return [R0.left + x, R0.top + y]; },
    portXY: p => { const R0 = cv.getBoundingClientRect(), [x, y] = portXY(p); return [R0.left + x, R0.top + y]; },
    localCell: c => cellXY(c), localPort: p => portXY(p),
    get metrics() { return { cell, lr, ox, oy, W, H, layouts: layout.n | 0, draws: draw.n | 0, raf }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the plate and the emitters,
// the pieces and their lasers when ink ≥ 1 (a cleared box), else only a soft glow. opts: { ink, pad, at: { x, y, w, h, d } }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.cyan;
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
  paintRoom(g, w, h, T, P.W * 31 + P.n * 7, { mini: true });
  let rad = 0; if (!o.at) { try { rad = parseFloat(getComputedStyle(cv).borderTopLeftRadius) || 0; } catch (e) {} }
  const pad = (o.pad != null ? o.pad : Math.max(4, Math.min(w, h) * .07)) + (rad >= Math.min(w, h) * .45 ? Math.min(w, h) * .14 : rad * .3);
  const ring = o.ring !== false, gw = P.W + (ring ? 2 : 0), gh = P.H + (ring ? 2 : 0);
  const cell = Math.min((w - pad * 2) / gw, (h - pad * 2) / gh);
  if (!(cell > 1)) { g.restore(); return; }
  const ox = (w - cell * gw) / 2 + (ring ? cell : 0), oy = (h - cell * gh) / 2 + (ring ? cell : 0);
  paintPlate(g, T, ox, oy, cell, P.W, P.H, { mini: true });
  if (ring && cell > 5) for (let p = 0; p < P.NP; p++) { const q = P.g.port[p]; paintEmitter(g, T, ox + (q.x + .5) * cell, oy + (q.y + .5) * cell, cell * .3, P.g.side(p), { mini: true }); }
  const ink = o.ink == null ? 0 : o.ink, C = colOf[T.name];
  if (ink >= 1) {
    // the lasers of the CPU's probe (or a few), then the pieces
    const ports = (P.J && P.J.o && P.J.o.length ? P.J.o : [0, P.W, P.W + P.H]).slice(0, 4);
    const grp = new Map();
    ports.forEach((p, i) => { const r = HE.fire(P, p, null, true), col = hex(PAIR[i % PAIR.length]);
      r.edges.forEach(e => { const cc = P.colour ? COL[e[4]] : col, key = cc.join(); if (!grp.has(key)) grp.set(key, { cc, s: [] }); grp.get(key).s.push(e); }); });
    grp.forEach(({ cc, s }) => neon(g, gg => { gg.beginPath(); for (const e of s) { gg.moveTo(ox + (e[0] + .5) * cell, oy + (e[1] + .5) * cell); gg.lineTo(ox + (e[2] + .5) * cell, oy + (e[3] + .5) * cell); } }, cc, Math.max(.8, cell * .05), .85, false));
    P.A.forEach(([c, v]) => drawPiece(g, v, ox + (c % P.W + .5) * cell, oy + (Math.floor(c / P.W) + .5) * cell, cell, {}));
  } else if (o.q !== false && cell > 6) {
    const cx = ox + P.W * cell / 2, cy = oy + P.H * cell / 2, rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.min(P.W, P.H) * cell * .5);
    rg.addColorStop(0, rgb(C.accent, .16)); rg.addColorStop(1, rgb(C.accent, 0)); g.fillStyle = rg; g.fillRect(ox, oy, P.W * cell, P.H * cell);
  }
  g.restore();
}

// the scene as a "theme" for the page's chips and ribbons: four of its colours
const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
// k: a palette's number, or the key of a scene (a skin's room, added with addScene)
function stops(_, k) { const C = colOf[typeof k === 'string' && colOf[k] ? k : SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.p0, C.edge, mix(C.accent, C.edge, .35), C.accent]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
// a skin's room (skins.js NMSkins.scene): kept with the six rooms under its own key, so the boards, thumbnails and chips can use it
function addScene(S) { if (!S || !S.name) return null; if (!SCENES[S.name]) { SCENES[S.name] = S; colOf[S.name] = {}; for (const c in S) if (typeof S[c] === 'string' && S[c][0] === '#') colOf[S.name][c] = hex(S[c]); } return S.name; }
window.NeonMirrorBoard = { create, thumb, drawPiece, neon, SCENES, SC_ORDER, sceneOf, addScene, PALETTES, palOfStage, palOfDaily, stops, journey, PAIR, COLORS, paintRoom, paintPlate, paintEmitter, colOf };
})();
