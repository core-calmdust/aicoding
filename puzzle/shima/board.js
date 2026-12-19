/* なみまのしまじま — the board: a hand-painted sea chart seen from above. The paper is the land (warm, a little stained, pencil
   squares); the numbers sit on small sand islands drawn in ink; the player paints the sea in watercolour — the wash pools a little
   darker at its edges, a line of foam runs where it meets the land, white curls of waves ride on it. A finished island turns green
   and grows a palm; the cleared chart shimmers and the waves start to move.
   Two canvases: the paper itself (painted when the size or the scene changes) and the sea, the marks and the effects over it.
   Input: tap a square — blank → sea → ・ → blank (the setting 'dot first': blank → ・ → sea → blank); drag from a blank square —
   the first mark of a tap over the blanks it passes (from the sea: rubs the sea out; from a ・: rubs the ・ out); right click / long
   press — a ・ straight away (or takes it away). */
(function () {
'use strict';
const QE = window.ShimaEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const cellHash = (i, k) => { let h = (i * 374761393 + k * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };

/* the scenes: the chart's mood, changing every ten stages. paper / paper2: the land's paper; ink: the pencil and the numbers;
   sea / sea2: the wash (light, deep); foam: the shore line; grass / grass2: a finished island; sand: the islands under the numbers;
   bg: the page round the board; dark: a night chart */
const SCENES = {
  lagoon: { bg: '#f3ecdc', paper: '#f4e6c6', paper2: '#e9d6ae', ink: '#4c3a28', sea: '#7cc6c9', sea2: '#2f8c9c', foam: '#fbf6e8', grass: '#9cc77a', grass2: '#5f9a4e', sand: '#efd6a0', name: 'lagoon' },
  coral:  { bg: '#f8ece2', paper: '#f7e4cf', paper2: '#ecd0b2', ink: '#5a3626', sea: '#86c3d6', sea2: '#3c86a8', foam: '#fff6ec', grass: '#a8c97c', grass2: '#6a9a4a', sand: '#f3cfa6', name: 'coral' },
  sunset: { bg: '#f8e9df', paper: '#f6dfc8', paper2: '#eac6a6', ink: '#5b3324', sea: '#e39a86', sea2: '#9a4f62', foam: '#fff1e0', grass: '#b4c27a', grass2: '#7d8f44', sand: '#f2c99a', name: 'sunset' },
  deep:   { bg: '#e8eef2', paper: '#efe8d6', paper2: '#ddd2b6', ink: '#33384a', sea: '#5f8fc4', sea2: '#24477e', foam: '#f2f5f8', grass: '#8cbf86', grass2: '#4e8a5a', sand: '#e6d3a8', name: 'deep' },
  mist:   { bg: '#eef0ea', paper: '#f2eee0', paper2: '#e1dac4', ink: '#454a42', sea: '#a3c8c0', sea2: '#5d8f8c', foam: '#fbfcf6', grass: '#b2cf98', grass2: '#73a065', sand: '#ebdcb6', name: 'mist' },
  night:  { bg: '#dfe2ec', paper: '#2c3250', paper2: '#232843', ink: '#eef0f8', sea: '#3a5d94', sea2: '#16264f', foam: '#c6d4ee', grass: '#5c8f70', grass2: '#3a6a52', sand: '#6b6a7a', dark: 1, name: 'night' },
};
const SC_ORDER = ['lagoon', 'mist', 'coral', 'deep', 'sunset', 'night'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } }

// ------------------------------------------------------------------ textures (made once a scene)
const _tex = {};
function makeCanvas(w, h) { let cv = null; try { cv = document.createElement('canvas'); cv.width = w; cv.height = h; } catch (e) {} return cv; }
// the paper: fibres, soft stains, a little grain
function paperTile(T) {
  const k = 'p' + T.name; if (_tex[k] !== undefined) return _tex[k];
  const S = 160, cv = makeCanvas(S, S), g = cv && cv.getContext('2d'); if (!g) return (_tex[k] = null);
  const C = colOf[T.name], R = prng(777 + T.name.length * 13);
  g.fillStyle = rgb(C.paper); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 14 + R() * 40, c = R() < .5 ? C.paper2 : mix(C.paper, [255, 255, 250], .5);
    for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { const rg = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, rgb(c, T.dark ? .22 : .32)); rg.addColorStop(1, rgb(c, 0)); g.fillStyle = rg; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  g.lineCap = 'round';
  for (let i = 0; i < 120; i++) { const x = R() * S, y = R() * S, a = R() * 6.28, l = 3 + R() * 9; g.strokeStyle = R() < .5 ? `rgba(255,255,255,${T.dark ? .05 : .22})` : rgb(mix(C.paper2, C.ink, .2), T.dark ? .12 : .1); g.lineWidth = .6 + R() * .5;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = rgb(C.ink, (T.dark ? .05 : .035) * (1 + R())); g.fillRect(R() * S | 0, R() * S | 0, 1, 1); }
  return (_tex[k] = cv);
}
// the sea: a watercolour wash — blotches of the light and deep tone, a fine granulation
function seaTile(T) {
  const k = 's' + T.name; if (_tex[k] !== undefined) return _tex[k];
  const S = 192, cv = makeCanvas(S, S), g = cv && cv.getContext('2d'); if (!g) return (_tex[k] = null);
  const C = colOf[T.name], R = prng(4242 + T.name.length * 7);
  g.fillStyle = rgb(mix(C.sea, C.sea2, .28)); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { const x = R() * S, y = R() * S, r = 18 + R() * 46, c = R() < .55 ? mix(C.sea, [255, 255, 255], R() * .25) : mix(C.sea2, C.sea, R() * .4);
    for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S], [S, S], [-S, -S], [S, -S], [-S, S]]) { const rg = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, rgb(c, .42)); rg.addColorStop(.7, rgb(c, .12)); rg.addColorStop(1, rgb(c, 0)); g.fillStyle = rg; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  // pigment settling in the paper's tooth
  for (let i = 0; i < 900; i++) { const v = R(); g.fillStyle = v < .6 ? rgb(C.sea2, .1 + R() * .12) : `rgba(255,255,255,${.06 + R() * .08})`; const s = R() < .85 ? 1 : 2; g.fillRect(R() * S | 0, R() * S | 0, s, s); }
  // faint brush streaks, all one way (a wash laid in strokes)
  g.lineCap = 'round';
  for (let i = 0; i < 18; i++) { const y = R() * S, x = R() * S, l = 30 + R() * 70; g.strokeStyle = rgb(R() < .5 ? C.sea2 : mix(C.sea, [255, 255, 255], .3), .07); g.lineWidth = 6 + R() * 10;
    for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.bezierCurveTo(x + dx + l * .3, y + dy - 4, x + dx + l * .7, y + dy + 4, x + dx + l, y + dy); g.stroke(); } }
  return (_tex[k] = cv);
}
function fillTex(g, tile, x, y, w, h, ox, oy) { if (!tile) return false; const p = g.createPattern(tile, 'repeat'); if (!p) return false; if (p.setTransform && (ox || oy)) try { p.setTransform(new DOMMatrix([1, 0, 0, 1, ox || 0, oy || 0])); } catch (e) {} g.fillStyle = p; g.fillRect(x, y, w, h); return true; }

// ------------------------------------------------------------------ small pictures
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// a wobbly ink line (drawn by hand)
function inkLine(g, x1, y1, x2, y2, R, wob) { const L = Math.hypot(x2 - x1, y2 - y1), k = Math.max(2, Math.round(L / 14)), nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1);
  g.moveTo(x1, y1); for (let t = 1; t <= k; t++) { const f = t / k, j = t < k ? (R() - .5) * wob : 0; g.lineTo(x1 + (x2 - x1) * f + nx * j, y1 + (y2 - y1) * f + ny * j); } }
// the island a number sits on: a sand mound with an inked shore and a ring of shallow water in pencil
function drawIsle(g, T, x, y, r, R, done) {
  const C = colOf[T.name];
  g.save();
  // the shallows: two pencil rings round it
  g.strokeStyle = rgb(C.ink, T.dark ? .18 : .14); g.lineWidth = Math.max(.6, r * .05);
  for (const k of [1.18, 1.36]) { g.beginPath(); for (let a = 0; a <= 6.3; a += .35) { const rr = r * k * (1 + (R() - .5) * .07); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .92; if (a) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.stroke(); }
  // the mound
  const pts = []; for (let a = 0; a < 6.28; a += .5) { const rr = r * (1 + (R() - .5) * .16); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * .9]); }
  const path = () => { g.beginPath(); pts.forEach(([px, py], i) => { const [qx, qy] = pts[(i + 1) % pts.length], mx = (px + qx) / 2, my = (py + qy) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(px, py, mx, my); }); const [px, py] = pts[0], [qx, qy] = pts[1]; g.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2); g.closePath(); };
  g.fillStyle = 'rgba(40,24,10,.14)'; g.save(); g.translate(r * .05, r * .1); path(); g.fill(); g.restore();
  const base = done ? C.grass : C.sand, deep = done ? C.grass2 : mix(C.sand, C.ink, .22);
  const rg = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r * 1.05); rg.addColorStop(0, rgb(mix(base, [255, 255, 245], .35))); rg.addColorStop(.7, rgb(base)); rg.addColorStop(1, rgb(deep));
  g.fillStyle = rg; path(); g.fill();
  g.strokeStyle = rgb(C.ink, T.dark ? .75 : .62); g.lineWidth = Math.max(.8, r * .07); path(); g.stroke();
  // stipple
  g.fillStyle = rgb(deep, .45); for (let k = 0; k < 9; k++) { const a = R() * 6.28, d = r * (.35 + R() * .5); g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * .9, Math.max(.8, r * .05), Math.max(.8, r * .05)); }
  g.restore();
}
function drawNum(g, T, x, y, r, v, bad) {
  const C = colOf[T.name], s = v < 0 ? '?' : String(v);
  g.save(); g.font = `600 ${Math.max(8, r * (s.length > 1 ? 1.08 : 1.28))}px 'Zen Maru Gothic', 'Kosugi Maru', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = bad ? '#c9453a' : (T.dark ? '#f4efe0' : rgb(mix(C.ink, [20, 10, 5], .3))); g.fillText(s, x, y + r * .06);
  g.restore();
}
// a palm on a finished island (two leaning strokes and fronds)
function drawPalm(g, T, x, y, s, a) {
  const C = colOf[T.name]; g.save(); g.globalAlpha = a == null ? 1 : a; g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = rgb(mix(C.ink, [120, 80, 40], .4), .9); g.lineWidth = Math.max(1, s * .12);
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .25, y - s * .5, x + s * .1, y - s); g.stroke();
  const tx = x + s * .1, ty = y - s;
  g.strokeStyle = rgb(C.grass2); g.lineWidth = Math.max(1, s * .14);
  for (const [dx, dy] of [[-.55, .1], [-.4, -.25], [0, -.35], [.42, -.22], [.58, .14]]) { g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dx * s * .5, ty + dy * s * .5 - s * .12, tx + dx * s, ty + dy * s); g.stroke(); }
  g.fillStyle = rgb(mix(C.ink, [140, 90, 40], .5)); g.beginPath(); g.arc(tx + s * .05, ty + s * .08, Math.max(.8, s * .08), 0, 7); g.fill();
  g.restore();
}
// the ・ for land: a small inked pebble
function drawDot(g, T, x, y, r, a) {
  const C = colOf[T.name]; g.save(); g.globalAlpha = a == null ? 1 : a;
  g.fillStyle = rgb(C.ink, T.dark ? .25 : .16); g.beginPath(); g.ellipse(x + r * .15, y + r * .25, r * 1.05, r * .8, 0, 0, 7); g.fill();
  g.fillStyle = rgb(mix(C.ink, C.paper2, T.dark ? .1 : .25)); g.beginPath(); g.ellipse(x, y, r, r * .82, -.3, 0, 7); g.fill();
  g.fillStyle = `rgba(255,255,255,${T.dark ? .25 : .35})`; g.beginPath(); g.ellipse(x - r * .3, y - r * .28, r * .32, r * .2, -.4, 0, 7); g.fill();
  g.restore();
}
// waves: a white curl (a hand-drawn arc and its little hook)
function drawCurl(g, T, x, y, s, a) {
  const C = colOf[T.name]; g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.strokeStyle = rgb(C.foam, .85); g.lineWidth = Math.max(.8, s * .12);
  g.beginPath(); g.moveTo(x - s, y + s * .15); g.quadraticCurveTo(x - s * .35, y - s * .5, x + s * .2, y - s * .05); g.quadraticCurveTo(x + s * .45, y + s * .2, x + s * .15, y + s * .28); g.stroke();
  g.beginPath(); g.moveTo(x + s * .45, y + s * .05); g.quadraticCurveTo(x + s * .8, y - s * .15, x + s, y + s * .1); g.stroke();
  g.restore();
}

/* the paper: one sheet with its stains and grain, the pencil squares, an inked double frame with a rope of dashes, the islands of the
   numbers (their sand and ink). (x0, y0) the grid's top left, c a square */
function paintChart(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, W = n * c, R = prng(seed), dk = T.dark;
  const b = o.mini ? Math.max(1.5, c * .12) : Math.max(4, c * .2);
  g.save(); g.shadowColor = dk ? 'rgba(5,8,20,.4)' : 'rgba(70,48,26,.24)'; g.shadowBlur = o.mini ? b * 1.6 : b * 2.6; g.shadowOffsetY = o.mini ? 1 : b * .5;
  g.fillStyle = rgb(C.paper2); g.fillRect(x0 - b, y0 - b, W + b * 2, W + b * 2); g.restore();
  g.save(); g.beginPath(); g.rect(x0 - b, y0 - b, W + b * 2, W + b * 2); g.clip();
  if (!fillTex(g, paperTile(T), x0 - b, y0 - b, W + b * 2, W + b * 2, (seed % 97), (seed % 61))) { g.fillStyle = rgb(C.paper); g.fillRect(x0 - b, y0 - b, W + b * 2, W + b * 2); }
  // the margin a little darker (the sheet's edge, handled)
  const eg = g.createLinearGradient(x0 - b, 0, x0, 0); eg.addColorStop(0, rgb(C.paper2, .65)); eg.addColorStop(1, rgb(C.paper2, 0));
  if (!o.mini) { g.fillStyle = rgb(C.paper2, .4); g.fillRect(x0 - b, y0 - b, W + b * 2, b); g.fillRect(x0 - b, y0 + W, W + b * 2, b); g.fillRect(x0 - b, y0, b, W); g.fillRect(x0 + W, y0, b, W); }
  void eg;
  g.restore();
  // the pencil squares
  g.save(); g.strokeStyle = rgb(C.ink, dk ? .22 : o.mini ? .16 : .2); g.lineWidth = o.mini ? Math.max(.5, c * .04) : Math.max(.7, c * .018); g.beginPath();
  for (let k = 1; k < n; k++) { inkLine(g, x0 + k * c, y0, x0 + k * c, y0 + W, R, o.mini ? 0 : c * .025); inkLine(g, x0, y0 + k * c, x0 + W, y0 + k * c, R, o.mini ? 0 : c * .025); }
  g.stroke(); g.restore();
  // the frame: a firm ink line, a thin one inside, and the rope of dashes between (an old chart's border)
  g.save(); g.strokeStyle = rgb(C.ink, dk ? .8 : .72); g.lineWidth = o.mini ? Math.max(.8, c * .07) : Math.max(1.4, c * .045); g.strokeRect(x0, y0, W, W);
  if (!o.mini) { const m = b * .55; g.lineWidth = Math.max(.8, c * .02); g.strokeRect(x0 - m, y0 - m, W + m * 2, W + m * 2);
    g.setLineDash([Math.max(2, c * .1), Math.max(2, c * .08)]); g.lineWidth = Math.max(.8, c * .03); g.strokeStyle = rgb(C.ink, dk ? .45 : .32); g.strokeRect(x0 - m * .5, y0 - m * .5, W + m, W + m); g.setLineDash([]); }
  g.restore();
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr(JSON.stringify((P.J && P.J.c) || [])) ^ (P.N * 131)) >>> 0;

/* the sea of a state (m[i] === 2 sea; or a solution array), painted into g over the chart: the wash clipped to the sea squares (their
   corners rounded where land meets them on two sides), the wash a little deeper along the shore, a line of foam on it, and white curls */
function paintSea(g, P, T, x0, y0, c, isSea, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, N = P.N;
  const sea = i => i >= 0 && i < N && isSea(i);
  let any = false; for (let i = 0; i < N; i++) if (sea(i)) { any = true; break; } if (!any) return;
  const rr = c * .28, pathSea = () => {
    g.beginPath();
    for (let i = 0; i < N; i++) { if (!sea(i)) continue; const x = i % n, y = (i / n) | 0, X = x0 + x * c, Y = y0 + y * c;
      const L = x > 0 && sea(i - 1), Rt = x < n - 1 && sea(i + 1), U = y > 0 && sea(i - n), D = y < n - 1 && sea(i + n);
      const r1 = !L && !U ? rr : 0, r2 = !Rt && !U ? rr : 0, r3 = !Rt && !D ? rr : 0, r4 = !L && !D ? rr : 0, e = .6;
      const X0 = X - (L ? e : 0), Y0 = Y - (U ? e : 0), X1 = X + c + (Rt ? e : 0), Y1 = Y + c + (D ? e : 0);
      g.moveTo(X0 + r1, Y0); g.lineTo(X1 - r2, Y0); if (r2) g.quadraticCurveTo(X1, Y0, X1, Y0 + r2); g.lineTo(X1, Y1 - r3); if (r3) g.quadraticCurveTo(X1, Y1, X1 - r3, Y1);
      g.lineTo(X0 + r4, Y1); if (r4) g.quadraticCurveTo(X0, Y1, X0, Y1 - r4); g.lineTo(X0, Y0 + r1); if (r1) g.quadraticCurveTo(X0, Y0, X0 + r1, Y0); g.closePath(); }
  };
  g.save(); pathSea(); g.clip();
  if (o.mini) { g.fillStyle = rgb(mix(C.sea, C.sea2, .35)); g.fillRect(x0, y0, n * c, n * c); }
  else {
    if (!fillTex(g, seaTile(T), x0, y0, n * c, n * c, o.ox || 0, 0)) { g.fillStyle = rgb(C.sea); g.fillRect(x0, y0, n * c, n * c); }
    // the edge of a wash dries darker: a deeper band along every shore
    const bw = c * .2;
    for (let i = 0; i < N; i++) { if (!sea(i)) continue; const x = i % n, y = (i / n) | 0, X = x0 + x * c, Y = y0 + y * c;
      const edges = [[x > 0 && !sea(i - 1), 0], [x < n - 1 && !sea(i + 1), 1], [y > 0 && !sea(i - n), 2], [y < n - 1 && !sea(i + n), 3], [x === 0, 0], [x === n - 1, 1], [y === 0, 2], [y === n - 1, 3]];
      for (const [on, d] of edges) { if (!on) continue; let gr;
        if (d === 0) gr = g.createLinearGradient(X, 0, X + bw, 0); else if (d === 1) gr = g.createLinearGradient(X + c, 0, X + c - bw, 0); else if (d === 2) gr = g.createLinearGradient(0, Y, 0, Y + bw); else gr = g.createLinearGradient(0, Y + c, 0, Y + c - bw);
        gr.addColorStop(0, rgb(C.sea2, .34)); gr.addColorStop(1, rgb(C.sea2, 0)); g.fillStyle = gr;
        if (d === 0) g.fillRect(X, Y, bw, c); else if (d === 1) g.fillRect(X + c - bw, Y, bw, c); else if (d === 2) g.fillRect(X, Y, c, bw); else g.fillRect(X, Y + c - bw, c, bw); } }
    // curls, here and there (the same squares every time)
    const t = o.t || 0;
    for (let i = 0; i < N; i++) { if (!sea(i)) continue; const h = cellHash(i, 3); if (h > .42) continue; const x = i % n, y = (i / n) | 0;
      const px = x0 + (x + .3 + cellHash(i, 5) * .4) * c + (t ? Math.sin(t / 1300 + i) * c * .06 : 0), py = y0 + (y + .3 + cellHash(i, 7) * .4) * c;
      drawCurl(g, T, px, py, c * (.16 + h * .2), (o.ca == null ? .65 : o.ca) * (t ? .7 + .3 * Math.sin(t / 900 + i * 1.7) : 1)); }
  }
  g.restore();
  // the foam: a soft light line just inside the shore
  if (!o.mini) { g.save(); pathSea(); g.strokeStyle = rgb(C.foam, T.dark ? .5 : .75); g.lineWidth = Math.max(1, c * .05); g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = rgb(C.sea2, T.dark ? .45 : .32); g.lineWidth = Math.max(.6, c * .02); g.stroke(); g.restore(); }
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
  let T = SCENES[opts.theme] || SCENES.lagoon, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, chk = null;
  const anim = new Map(), fx = [], flash = new Map(), doneI = new Set(), iGlow = new Map();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  // a sea layer (the wash of the current sea), made again only when the sea changes
  const scv = document.createElement('canvas'); let seaKey = '';

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  const BM = .5;   // room round the chart for its frame and shade (in squares)
  const fitCell = (p, aw, ah, cap) => Math.min(aw / (p.n + BM), ah / (p.n + BM), cap || 1e9);
  function layout() {
    const R0 = cv.getBoundingClientRect(); W = R0.width; H = R0.height;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    placeW(); wcv.width = cv.width; wcv.height = cv.height; scv.width = cv.width; scv.height = cv.height; seaKey = '';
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
    const full = cell * P.n;
    ox = Math.round((W - full) / 2); oy = Math.round(top + (H - top - bot - full) / 2);
    paint();
  }
  // the islands of the numbers: their sand, number and (when finished) green, drawn into the paper layer
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintChart(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini && cell < 20 });
    chk = QE.check(P, st);
    seaKey = ''; draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- drawing (sea, marks, effects)
  function seaLayer(t) {
    const key = st.m.join('') + '|' + (t ? Math.floor(t / 80) : 0);
    if (key === seaKey) return; seaKey = key;
    const sg = scv.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scv.width, scv.height); sg.scale(dpr, dpr);
    paintSea(sg, P, T, ox, oy, cell, i => st.m[i] === 2, { t, mini: opts.mini && cell < 20 });
  }
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    // the sea (cached), with a gentle swell once cleared
    const swell = cleared && clearFx && t - clearFx.t0 < clearFx.dur + 3000 ? t : 0; if (swell) busy = true;
    seaLayer(swell);
    g.drawImage(scv, 0, 0);
    g.scale(dpr, dpr);
    // squares appearing / going: a ripple of the wash
    anim.forEach((A, i) => { const f = (t - A.t0) / A.dur; if (f >= 1) { anim.delete(i); return; } busy = true; if (f < 0) return; const [x, y] = cxy(i);
      if (A.v1 === 2) { g.save(); g.globalAlpha = (1 - f) * .55; g.strokeStyle = rgb(C.foam); g.lineWidth = Math.max(1, cell * .05); g.beginPath(); g.arc(x, y, cell * (.15 + ease.out3(f) * .5), 0, 7); g.stroke(); g.restore(); }
      else if (A.v0 === 2) { g.save(); g.globalAlpha = (1 - f) * .5; g.fillStyle = rgb(mix(C.sea, C.sea2, .3)); const r = cell * .5 * (1 - ease.out3(f)); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } });
    // the finished islands light up a moment
    iGlow.forEach((t1, k) => { const f = (t - t1) / 900; if (f >= 1) { iGlow.delete(k); return; } busy = true;
      g.save(); g.globalAlpha = Math.sin(Math.max(0, f) * Math.PI) * .35; g.fillStyle = T.dark ? '#d8f0b8' : '#fff6c8'; (islandCells(P.clues[k]) || []).forEach(i => { g.fillRect(ox + (i % n) * cell, oy + (i / n | 0) * cell, cell, cell); }); g.restore(); });
    // finished islands: a green tint over their squares
    if (chk) P.clues.forEach((c0, k) => { if (chk.isle[k] !== 1) return; const cells = islandCells(c0); g.save(); g.fillStyle = rgb(C.grass, T.dark ? .3 : .26);
      cells.forEach(i => { g.fillRect(ox + (i % n) * cell + .5, oy + (i / n | 0) * cell + .5, cell - 1, cell - 1); }); g.restore();
      // a few tufts
      cells.forEach(i => { if (P.block[i] || cellHash(i, 11) > .55) return; const [x, y] = cxy(i); tuft(x + (cellHash(i, 13) - .5) * cell * .4, y + (cellHash(i, 17) - .5) * cell * .3, cell * .16); }); });
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.fillStyle = `rgba(255,214,102,${(a * .5).toFixed(3)})`;
      (hintFx.cells || []).forEach(i => g.fillRect(ox + (i % n) * cell + 1, oy + (i / n | 0) * cell + 1, cell - 2, cell - 2)); g.restore();
      const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = `rgba(232,160,30,${(.6 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2, cell * .07);
      g.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88); g.restore();
      if (st.m[hintFx.i] !== hintFx.v) { if (hintFx.v === 2) { g.save(); g.globalAlpha = .45; g.fillStyle = rgb(C.sea); g.fillRect(x - cell * .42, y - cell * .42, cell * .84, cell * .84); g.restore(); } else drawDot(g, T, x, y, cell * .1, .55); }
    }
    if (hintFx && hintFx.kind === 'wrong') { const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = 'rgba(226,82,70,.9)'; g.lineWidth = Math.max(2, cell * .08); g.beginPath(); g.arc(x, y, cell * .42, 0, 7); g.stroke(); g.restore(); }
    // pools: a red ring round the 2 × 2
    if (chk && chk.pools.length) { g.save(); g.strokeStyle = 'rgba(214,72,60,.85)'; g.lineWidth = Math.max(1.6, cell * .06); g.setLineDash([cell * .14, cell * .1]);
      chk.pools.forEach(i => { const x = ox + (i % n) * cell, y = oy + (i / n | 0) * cell; rrect(g, x + cell * .12, y + cell * .12, cell * 1.76, cell * 1.76, cell * .3); g.stroke(); }); g.setLineDash([]); g.restore(); }
    const ax = opts.autoX && opts.autoX() ? QE.autoX(P, st) : null;
    const RR = prng(seedOf(P));
    for (let i = 0; i < P.N; i++) {
      const [x, y] = cxy(i);
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else { busy = true; g.fillStyle = `rgba(226,82,70,${(.4 * (1 - Math.max(0, f))).toFixed(3)})`; g.fillRect(x - cell / 2, y - cell / 2, cell, cell); } }
      if (P.block[i]) {
        const k = P.clues.indexOf(i), st1 = chk ? chk.isle[k] : 0;
        drawIsle(g, T, x, y, cell * .34, prng(i * 7919 + 13), st1 === 1);
        drawNum(g, T, x, y, cell * .34, P.clue[i], st1 === 2 || (chk && chk.bad[i]));
        if (st1 === 1 && P.clue[i] !== 1 && !opts.mini) drawPalm(g, T, x + cell * .3, y - cell * .08, cell * .26, .9);
        continue;
      }
      const v = st.m[i];
      if (chk && chk.bad[i] && v !== 2) { g.fillStyle = 'rgba(226,82,70,.16)'; g.fillRect(x - cell / 2 + 1, y - cell / 2 + 1, cell - 2, cell - 2); }
      if (chk && chk.bad[i] && v === 2) { g.fillStyle = 'rgba(214,72,60,.22)'; g.fillRect(x - cell / 2, y - cell / 2, cell, cell); }
      const A = anim.get(i);
      if (v === 1) drawDot(g, T, x, y, cell * .1 * (A && A.v1 === 1 ? ease.back(Math.min(1, Math.max(0, (t - A.t0) / A.dur))) : 1), 1);
      else if (v === 0 && ax && ax[i]) { g.fillStyle = T.dark ? 'rgba(180,200,240,.35)' : rgb(C.sea2, .28); g.beginPath(); g.arc(x, y, Math.max(1.4, cell * .05), 0, 7); g.fill(); }
    }
    void RR;
    if (clearFx) { const f = (t - clearFx.t0) / clearFx.dur; if (f < 1) busy = true; }
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    draw.ms = now() - t0;
    if (busy) loop();
  }
  function tuft(x, y, s) { const C = colOf[T.name]; g.save(); g.strokeStyle = rgb(C.grass2, .85); g.lineWidth = Math.max(.8, s * .16); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - s * .5, y); g.quadraticCurveTo(x - s * .45, y - s * .6, x - s * .7, y - s * .9); g.moveTo(x, y); g.lineTo(x + s * .05, y - s); g.moveTo(x + s * .5, y); g.quadraticCurveTo(x + s * .45, y - s * .6, x + s * .75, y - s * .85); g.stroke(); g.restore(); }
  // the island (numbers and land joined, not sea) a number is part of, as the player has it now
  function islandCells(c0) { const seen = new Set([c0]), q = [c0]; while (q.length) { const c = q.pop(); for (const j of P.nb[c]) if (!seen.has(j) && st.m[j] !== 2) { seen.add(j); q.push(j); } } return [...seen]; }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function sparkle(x, y, nn, cols, spread, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .55 * (spread || 1), c: cols[i % cols.length], s: 1.2 + R() * 2 });
    fx.push({ t0: now() + (delay || 0), dur: 700, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, p.s * (1 - f * .5), 0, 7); g.fill(); }); } });
  }

  // ---------------------------------------------------------- moves
  const seaN = () => QE.starCount(st);
  function afterChange(changed, how) {
    chk = QE.check(P, st);
    const S = SND();
    let newly = 0;
    P.clues.forEach((c, k) => { const d = chk.isle[k] === 1; if (d && !doneI.has(k)) { doneI.add(k); iGlow.set(k, now()); newly++; } else if (!d) doneI.delete(k); });
    if (newly && S && S.isle) S.isle(seaN());
    if (changed.some(i => chk.bad[i])) { if (S && S.blocked) S.blocked(); hap([8, 30, 8]); }
    if (opts.onMove) opts.onMove(st, { type: how, cells: changed });
    if (QE.done(P, st)) win();
    kick();
  }
  function put(i, v, how) {
    if (!P || cleared || P.block[i] || st.m[i] === v) return false;
    const v0 = st.m[i]; QE.set(P, st, i, v); hintFx = null;
    anim.set(i, { t0: now(), dur: v === 2 ? 420 : 220, v0, v1: v });
    const S = SND();
    if (v === 2) { if (S && S.plank) S.plank(seaN(), P.stars); hap(8); }
    else if (v === 1) { if (S && S.tap) S.tap(); hap(3); }
    else if (S && S.unplank) S.unplank(seaN(), P.stars);
    afterChange([i], how);
    return true;
  }
  function win() {
    cleared = true; pen = null; hintFx = null;
    const at = new Array(P.N).fill(null); let last = 0; const step = clamp(900 / P.n, 50, 130);
    for (let i = 0; i < P.N; i++) if (st.m[i] !== 2) { const d = ((i / P.n) | 0) * step + (i % P.n) * step * .25; at[i] = d; last = Math.max(last, d); }
    clearFx = { t0: now() + 120, at, dur: last + 1800 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 320 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.stars); } catch (e) {}
    P.clues.forEach(c => { const [x, y] = cxy(c), d = at[c] || 0; setTimeout(() => { if (P !== P0 || !cleared) return; sparkle(x, y, 8, ['#fff6d0', '#bff0e6', '#ffffff'], 1.3); kick(); }, 160 + d); });
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 160 + last * .6, dur: 1300, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,255,240,0)'); lg.addColorStop(.5, `rgba(255,250,230,${(.32 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,255,240,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = lg; g.fillRect(x0, y0, x1 - x0, y1 - y0); } });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  let lpT = 0;
  const first = () => QE.nextMark(P, { m: [0] }, 0, opts.starFirst && opts.starFirst());   // the first mark of a tap (sea, or ・)
  function down(x, y, id, btn) {
    if (!P || cleared) return;
    if (hintFx && hintFx.kind === 'wrong') hintFx = null;
    const i = cellAt(x, y); if (i < 0) return;
    if (P.block[i]) { flash.set(i, { t0: now() }); kick(); return; }
    if (btn === 2) { put(i, st.m[i] === 1 ? 0 : 1, 'dot'); return; }
    pen = { i, x0: x, y0: y, v0: st.m[i], drag: false, done: [], mode: 0, id };
    clearTimeout(lpT); lpT = setTimeout(() => { if (pen && !pen.drag && pen.i === i) { pen = null; put(i, st.m[i] === 1 ? 0 : 1, 'long'); } }, 480);
  }
  // a drag paints: from a blank, the first mark of a tap on the blanks it crosses; from a mark, that mark rubbed out (one undo step)
  function paintCell(i) {
    if (i < 0 || P.block[i] || pen.done.some(d => d[0] === i)) return;
    const v = st.m[i], to = pen.mode > 0 ? (v === 0 ? pen.mode : v) : (v === -pen.mode ? 0 : v); if (to === v) return;
    pen.done.push([i, v]); st.m[i] = to; anim.set(i, { t0: now(), dur: to === 2 ? 380 : 200, v0: v, v1: to });
    const S = SND(); if (to === 2) { if (S && S.plank) S.plank(seaN(), P.stars); } else if (S && S.tap) S.tap(); hap(2);
    chk = QE.check(P, st); kick();
  }
  function move(x, y) {
    if (!pen) return;
    const i = cellAt(x, y);
    if (!pen.drag) { if (i === pen.i || Math.hypot(x - pen.x0, y - pen.y0) < Math.max(8, cell * .3)) return; pen.drag = true; clearTimeout(lpT); pen.mode = pen.v0 === 0 ? first() : -pen.v0; hintFx = null; paintCell(pen.i); }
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
    load(p, s) { P = p; st = s || QE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; anim.clear(); fx.length = 0; flash.clear(); iGlow.clear(); doneI.clear(); seaKey = '';
      chk = QE.check(P, st); P.clues.forEach((c, k) => { if (chk.isle[k] === 1) doneI.add(k); }); layout(); },
    reset() { if (!P) return; const had = []; for (let i = 0; i < P.N; i++) if (st.m[i]) had.push(i); had.forEach((i, k) => anim.set(i, { t0: now() + k * 6, dur: 240, v0: st.m[i], v1: 0 }));
      st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; doneI.clear(); iGlow.clear(); chk = QE.check(P, st); seaKey = '';
      const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.stars); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = QE.undo(P, st); if (!h) return false; hintFx = null;
      h.forEach(([i, v0]) => anim.set(i, { t0: now(), dur: 200, v0: -1, v1: v0 }));
      const S = SND(); if (S && S.unplank) S.unplank(seaN(), P.stars); chk = QE.check(P, st);
      P.clues.forEach((c, k) => { if (chk.isle[k] !== 1) doneI.delete(k); else doneI.add(k); });
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') { flash.set(h.i, { t0: now() }); setTimeout(() => { if (P) { flash.set(h.i, { t0: now() }); kick(); } }, 720); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.lagoon; seaKey = ''; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    set(i, v) { return put(i, v, 'auto'); },
    select() {},
    hintAt(i, v, cells) { hintFx = i < 0 ? null : { kind: 'step', i, v: v || 2, cells: cells || [] }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1, 0); else if (type === 'move') move(x, y); else up(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    edgeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, r: cell * .4, ox, oy, gut: 0, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf, anim: [...anim.entries()] }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the chart and its sea
// o: { sol (cell → sea), ink: 0..1 (how much of the answer to show), at: { x, y, w, h, d } (a box of a shared canvas), pad }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.lagoon;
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
  const mini = c < 14;
  paintChart(g, P, T, x0, y0, c, seedOf(P), { mini });
  let sol = o.sol || null; if (!sol && o.ink) { if (!P._sol) P._sol = QE.solve(P); sol = P._sol; }
  const ink = o.ink == null ? 1 : o.ink;
  if (sol) { const list = []; for (let i = 0; i < P.N; i++) if (sol[i]) list.push(i); const m = Math.round(list.length * ink), on = new Uint8Array(P.N); list.slice(0, m).forEach(i => { on[i] = 1; });
    paintSea(g, P, T, x0, y0, c, i => !!on[i], { mini, ca: .5 }); }
  const C = colOf[T.name];
  for (const i of P.clues) { const x = x0 + (i % P.n + .5) * c, y = y0 + ((i / P.n | 0) + .5) * c;
    if (c >= 11) { drawIsle(g, T, x, y, c * .34, prng(i * 7919 + 13), sol && ink >= 1); if (o.num !== false || c >= 16) drawNum(g, T, x, y, c * .34, P.clue[i], false); }
    else { g.fillStyle = rgb(sol && ink >= 1 ? C.grass2 : mix(C.sand, C.ink, .35)); g.beginPath(); g.arc(x, y, Math.max(1, c * .3), 0, 7); g.fill(); } }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.sea, C.sea2, C.sand, C.grass2]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.ShimaBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintChart, paintSea, drawIsle, drawDot, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
