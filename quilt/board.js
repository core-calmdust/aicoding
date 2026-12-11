/* ほしぞらパッチワーク — the board: a patchwork quilt seen from above. Every patch its own fabric (plain, dots, stripes, gingham,
   sprigs), stitched seams between the patches, gold stars embroidered into the cells, little cross-stitches for "no star".
   Two canvases: the quilt itself (painted when the size or the scene changes) and the marks over it (drawn only while something
   moves). Rows and columns carry small pips on the left and top: one per star the line takes, lit as the stars go in.
   Input: tap a cell — blank → × → ★ → blank (the setting 'star first': blank → ★ → × → blank); drag from a blank cell — ×
   over the blanks it passes (from a ×: rubs the ×s out); right click / long press — a star straight away (or takes it away). */
(function () {
'use strict';
const QE = window.QuiltEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  back: t => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the scenes: the quilt's mood, changing every ten stages. fab: the patches' fabrics; ink: the cross-stitch and the numbers;
   seam: the stitches between patches; star / star2: the embroidered star's gold; bg: the page round the board; dark: a dark quilt */
const SCENES = {
  cream:  { bg: '#f6efe3', ink: '#5b4535', seam: '#7c5a40', edge: '#b48a63', star: '#f5c23a', star2: '#c98712', fab: ['#f4d6c2', '#cfe1c8', '#d5e2f0', '#f2e3a9', '#ead0e2', '#dad3ee', '#f7c9b6', '#c8e3dd', '#efdfcd', '#e0e9b8'], name: 'cream' },
  indigo: { bg: '#e6ebf3', ink: '#f4f1ea', seam: '#f1e6cf', edge: '#1d2c4c', star: '#ffd257', star2: '#d79a1c', fab: ['#2f4a7d', '#3c5f94', '#4b6e8f', '#2c5d73', '#5b5a8c', '#35507a', '#46668a', '#2f6a83', '#525f86', '#3d4f78'], dark: 1, name: 'indigo' },
  sakura: { bg: '#fbeff0', ink: '#6a3f4a', seam: '#a2566a', edge: '#d99aa8', star: '#f8c845', star2: '#d48d1b', fab: ['#f9d4dc', '#fbe6e9', '#f3c6cf', '#fde9d4', '#f6dcea', '#e8d6ee', '#fbd9c9', '#f1e4e7', '#fcd0d7', '#f6e2da'], name: 'sakura' },
  sage:   { bg: '#eef3ea', ink: '#3f5640', seam: '#5f7b57', edge: '#9db592', star: '#f4c33f', star2: '#c98a1a', fab: ['#d7e6cc', '#c3dbc0', '#e6eed2', '#cfe3d8', '#e3e5c5', '#bfd6c6', '#dbe8c0', '#d2e0e6', '#e7e9d6', '#c9dcb4'], name: 'sage' },
  akane:  { bg: '#f8ece3', ink: '#5d3524', seam: '#8f4a2e', edge: '#c9805e', star: '#ffd65c', star2: '#d4901a', fab: ['#f1b79c', '#e8c3a2', '#f4d1a8', '#e7a98f', '#f2c7b5', '#ddb08f', '#f5dcbf', '#e9b2a0', '#efc49d', '#e3bda6'], name: 'akane' },
  night:  { bg: '#e2e5ef', ink: '#eef0f8', seam: '#c9cde6', edge: '#151a33', star: '#ffe07a', star2: '#e0a42c', fab: ['#262c4d', '#30365c', '#2b3553', '#3a3560', '#24324a', '#33405f', '#2e2a50', '#384463', '#29304f', '#3a3a5e'], dark: 1, name: 'night' },
};
const SC_ORDER = ['cream', 'sage', 'sakura', 'indigo', 'akane', 'night'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } colOf[k].fab = SCENES[k].fab.map(h => { const c = hex(h); if (SCENES[k].dark) return c; const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, m + (v - m) * 1.45 - 10))); }); }

// ------------------------------------------------------------------ fabric (one patch: its colour and pattern, clipped to its cells)
const PATTERNS = ['flower', 'dots', 'stripe', 'gingham', 'sprig', 'check', 'plain'];
// neighbouring patches never share a colour: a greedy colouring of the patch graph, offset by the seed
function patchColours(P, seed) {
  const n = P.n, adj = Array.from({ length: P.R }, () => new Set());
  for (let i = 0; i < P.N; i++) { const x = i % n, a = P.reg[i];
    if (x + 1 < n && P.reg[i + 1] !== a) { adj[a].add(P.reg[i + 1]); adj[P.reg[i + 1]].add(a); }
    if (i + n < P.N && P.reg[i + n] !== a) { adj[a].add(P.reg[i + n]); adj[P.reg[i + n]].add(a); } }
  const col = new Array(P.R).fill(-1), R = prng(seed + 17);
  for (let r = 0; r < P.R; r++) { const used = new Set([...adj[r]].map(q => col[q])); const start = (R() * 10) | 0;
    for (let k = 0; k < 10; k++) { const c = (start + k) % 10; if (!used.has(c)) { col[r] = c; break; } } if (col[r] < 0) col[r] = r % 10; }
  return col.map((c, r) => ({ col: c, pat: PATTERNS[(r * 5 + (seed >> 2)) % PATTERNS.length], tone: [0, -.13, .1, -.06][(r * 3 + seed) % 4] }));
}
// the cloth's weave: one small tile of warp and weft threads, slubs and specks, laid over every patch and the binding (made once)
const _weave = {};
function weaveTile(dark) {
  const k = dark ? 1 : 0; if (_weave[k] !== undefined) return _weave[k];
  let cv = null; try { cv = document.createElement('canvas'); } catch (e) {}
  const S = 128, g = cv && (cv.width = S, cv.height = S, cv.getContext('2d')); if (!g) return (_weave[k] = null);
  const R = prng(4242 + k), L = dark ? .05 : .07, D = dark ? .08 : .045;
  for (let y = 0; y < S; y++) { const v = R(); if (v < .3) continue; g.fillStyle = v < .65 ? `rgba(255,255,255,${L * R()})` : `rgba(50,32,20,${D * R()})`; g.fillRect(0, y, S, 1); }
  for (let x = 0; x < S; x++) { const v = R(); if (v < .35) continue; g.fillStyle = v < .67 ? `rgba(255,255,255,${L * .8 * R()})` : `rgba(50,32,20,${D * .8 * R()})`; g.fillRect(x, 0, 1, S); }
  for (let i = 0; i < 46; i++) { const x = R() * S, y = (R() * S / 2 | 0) * 2 + (R() < .5 ? 0 : 1), w = 3 + R() * 10, hz = R() < .6;
    g.fillStyle = R() < .55 ? `rgba(255,255,255,${L * 1.6})` : `rgba(50,32,20,${D * 1.5})`;
    if (hz) { g.fillRect(x, y, w, 1); g.fillRect(x - S, y, w, 1); } else { g.fillRect(y, x, 1, w); g.fillRect(y, x - S, 1, w); } }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(60,40,25,${D * (1 + R() * 1.5)})`; g.fillRect(R() * S | 0, R() * S | 0, 1, 1); }
  return (_weave[k] = cv);
}
function weave(g, T, x, y, w, h) { const t = weaveTile(T.dark); if (!t) return; const p = g.createPattern(t, 'repeat'); if (!p) return; g.fillStyle = p; g.fillRect(x, y, w, h); }
// a running stitch along a line, sewn by hand: each stitch a little different in length, thickness and gap, the twist of the
// cotton showing across it, a sheen along its top, and the needle holes at its ends with the cloth dimpled round them
function stitches(g, x1, y1, x2, y2, step, len, col, lw, R, dark) {
  const L = Math.hypot(x2 - x1, y2 - y1); if (!(L > 1)) return; const ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux, segs = [];
  for (let d = step * .3 + R() * step * .25; d < L - len * .4;) { const l = len * (.78 + R() * .38), j = (R() - .5) * lw * .55, w = lw * (.86 + R() * .3);
    const a = (R() - .5) * .12, cx = Math.cos(a), sx = Math.sin(a), vx = ux * cx - uy * sx, vy = uy * cx + ux * sx;   // a stitch is never quite straight on
    const px = x1 + ux * d + nx * j, py = y1 + uy * d + ny * j, e = Math.min(l, L - d);
    segs.push([px, py, px + vx * e, py + vy * e, w, vx, vy]); d += e + step - len + (R() - .5) * step * .22; }
  g.lineCap = 'round';
  // the cloth dimpled where the needle went in and came out
  g.fillStyle = dark ? 'rgba(0,0,10,.18)' : 'rgba(80,48,26,.09)';
  g.beginPath(); segs.forEach(s => [[s[0], s[1]], [s[2], s[3]]].forEach(([x, y]) => { g.moveTo(x + s[4] * .95, y); g.arc(x, y, s[4] * .95, 0, 6.3); })); g.fill();
  // the shadow the thread throws on the cloth
  g.strokeStyle = dark ? 'rgba(0,0,0,.42)' : 'rgba(60,36,20,.26)';
  segs.forEach(s => { g.lineWidth = s[4] * 1.1; g.beginPath(); g.moveTo(s[0] + s[4] * .3, s[1] + s[4] * .55); g.lineTo(s[2] + s[4] * .3, s[3] + s[4] * .55); g.stroke(); });
  // the needle holes: a dark speck just past each end
  g.fillStyle = dark ? 'rgba(0,0,6,.6)' : 'rgba(52,30,16,.38)';
  g.beginPath(); segs.forEach(s => { const r = s[4] * .24;
    g.moveTo(s[0] - s[5] * s[4] * .55 + r, s[1] - s[6] * s[4] * .55); g.arc(s[0] - s[5] * s[4] * .55, s[1] - s[6] * s[4] * .55, r, 0, 6.3);
    g.moveTo(s[2] + s[5] * s[4] * .55 + r, s[3] + s[6] * s[4] * .55); g.arc(s[2] + s[5] * s[4] * .55, s[3] + s[6] * s[4] * .55, r, 0, 6.3); }); g.fill();
  // the thread
  g.strokeStyle = col;
  segs.forEach(s => { g.lineWidth = s[4]; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); });
  if (lw < 1.6) return;   // small boards: the plain thread is all that reads
  // the twist of the strands: short slanted grooves across the thread
  g.strokeStyle = dark ? 'rgba(0,0,12,.22)' : 'rgba(70,40,20,.17)'; g.lineCap = 'butt';
  g.beginPath(); segs.forEach(s => { const w = s[4], l = Math.hypot(s[2] - s[0], s[3] - s[1]), k = Math.max(1, Math.round(l / (w * 1.2)));
    for (let t = 1; t < k; t++) { const f = t / k, cx = s[0] + (s[2] - s[0]) * f, cy = s[1] + (s[3] - s[1]) * f, qx = -s[6], qy = s[5];
      g.moveTo(cx - s[5] * w * .32 + qx * w * .42, cy - s[6] * w * .32 + qy * w * .42); g.lineTo(cx + s[5] * w * .32 - qx * w * .42, cy + s[6] * w * .32 - qy * w * .42); } });
  g.lineWidth = Math.max(.6, lw * .2); g.stroke();
  // the sheen along the top of the cotton
  g.lineCap = 'round'; g.strokeStyle = dark ? 'rgba(255,255,255,.3)' : 'rgba(255,253,246,.6)'; g.lineWidth = Math.max(.6, lw * .26);
  g.beginPath(); segs.forEach(s => { const w = s[4], ox = s[6] * w * .2, oy = -s[5] * w * .2;
    g.moveTo(s[0] + (s[2] - s[0]) * .2 + ox, s[1] + (s[3] - s[1]) * .2 + oy); g.lineTo(s[0] + (s[2] - s[0]) * .62 + ox, s[1] + (s[3] - s[1]) * .62 + oy); }); g.stroke();
}
// one patch's fabric (its colour and print), painted over its box; the caller clips it to its cells
function paintFabric(g, C, T, f, x0, y0, w, h, cell, R) {
  const dk = T.dark, base = f.tone ? mix(C.fab[f.col], f.tone > 0 ? [255, 250, 240] : (dk ? [0, 0, 10] : [120, 70, 45]), Math.abs(f.tone)) : C.fab[f.col];
  g.fillStyle = rgb(base); g.fillRect(x0, y0, w, h);
  const lt = mix(base, [255, 252, 244], dk ? .26 : .62), sh = mix(base, dk ? [8, 8, 20] : [110, 66, 44], dk ? .34 : .3), ac = mix(C.star2, base, dk ? .3 : .38);
  const s = Math.max(3.5, cell * .28);
  // hand-dyed: soft blotches of a lighter and a deeper tone, so no patch is one flat colour
  for (let k = 0, m = Math.min(90, w * h / (cell * cell) * 2.2); k < m; k++) { const x = x0 + R() * w, y = y0 + R() * h, r = cell * (.25 + R() * .45);
    const rg = g.createRadialGradient(x, y, 0, x, y, r), c2 = R() < .5 ? lt : sh; rg.addColorStop(0, rgb(c2, dk ? .1 : .12)); rg.addColorStop(1, rgb(c2, 0)); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  if (f.pat === 'dots') { for (let y = y0 + s * .5, j = 0; y < y0 + h + s; y += s * 1.15, j++) for (let x = x0 + (j % 2 ? s * .9 : 0); x < x0 + w + s; x += s * 1.8) {
      const r = Math.max(.8, s * (.17 + R() * .05)), px = x + (R() - .5) * s * .12, py = y + (R() - .5) * s * .12;
      g.fillStyle = rgb(sh, .25); g.beginPath(); g.arc(px + r * .25, py + r * .3, r, 0, 7); g.fill(); g.fillStyle = rgb(lt, .92); g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); } }
  else if (f.pat === 'stripe') { g.save(); for (let x = x0 - s; x < x0 + w + s; x += s * 2.2) { g.fillStyle = rgb(lt, .55); g.fillRect(x + (R() - .5) * .6, y0, s * .7, h); g.fillStyle = rgb(sh, .28); g.fillRect(x + s * 1.25, y0, Math.max(.8, s * .14), h); } g.restore(); }
  else if (f.pat === 'gingham') { const q = s * 1.7; g.fillStyle = rgb(sh, .2); for (let x = x0; x < x0 + w; x += q) g.fillRect(x, y0, q * .5, h); for (let y = y0; y < y0 + h; y += q) g.fillRect(x0, y, w, q * .5);
    g.fillStyle = rgb(lt, .18); for (let x = x0 + q * .5; x < x0 + w; x += q) g.fillRect(x, y0, q * .5, h); }
  else if (f.pat === 'check') { const q = s * 3.4; g.fillStyle = rgb(sh, .16); for (let x = x0; x < x0 + w; x += q) { g.fillRect(x, y0, q * .34, h); } for (let y = y0; y < y0 + h; y += q) g.fillRect(x0, y, w, q * .34);
    g.fillStyle = rgb(lt, .5); for (let x = x0 + q * .62; x < x0 + w; x += q) g.fillRect(x, y0, Math.max(.7, s * .1), h); for (let y = y0 + q * .62; y < y0 + h; y += q) g.fillRect(x0, y, w, Math.max(.7, s * .1));
    g.fillStyle = rgb(ac, .28); for (let x = x0 + q * .8; x < x0 + w; x += q) g.fillRect(x, y0, Math.max(.6, s * .07), h); }
  else if (f.pat === 'flower') { const q = s * 2.1; for (let y = y0 + q * .4, j = 0; y < y0 + h + q; y += q * .9, j++) for (let x = x0 + (j % 2 ? q * .5 : 0); x < x0 + w + q; x += q) {
      const px = x + (R() - .5) * q * .35, py = y + (R() - .5) * q * .35, r = s * (.38 + R() * .1), a0 = R() * 6.28;
      g.fillStyle = rgb(lt, .85); for (let p = 0; p < 5; p++) { const a = a0 + p * 1.2566; g.beginPath(); g.arc(px + Math.cos(a) * r * .62, py + Math.sin(a) * r * .62, r * .42, 0, 7); g.fill(); }
      g.fillStyle = rgb(ac, .9); g.beginPath(); g.arc(px, py, r * .26, 0, 7); g.fill();
      g.strokeStyle = rgb(sh, .45); g.lineWidth = Math.max(.6, s * .07); g.beginPath(); const la = a0 + 2.9; g.moveTo(px + Math.cos(la) * r * .9, py + Math.sin(la) * r * .9); g.quadraticCurveTo(px + Math.cos(la + .5) * r * 1.6, py + Math.sin(la + .5) * r * 1.6, px + Math.cos(la + .2) * r * 2, py + Math.sin(la + .2) * r * 2); g.stroke(); } }
  else if (f.pat === 'sprig') { for (let k = 0, m = w * h / (s * s * 3.4); k < m; k++) { const x = x0 + R() * w, y = y0 + R() * h, a = R() * 6.28, L = s * .42;
      g.strokeStyle = rgb(sh, .5); g.lineWidth = Math.max(.6, s * .08); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
      g.fillStyle = rgb(sh, .4); g.beginPath(); g.ellipse(x + Math.cos(a) * L * .55, y + Math.sin(a) * L * .55, L * .3, L * .14, a + .7, 0, 7); g.fill();
      g.fillStyle = rgb(R() < .5 ? ac : lt, .8); g.beginPath(); g.arc(x + Math.cos(a) * L, y + Math.sin(a) * L, Math.max(.7, s * .1), 0, 7); g.fill(); } }
  weave(g, T, x0, y0, w, h);
}
// a star (5 points, the inner radius a little fat — an embroidered star, not a sharp one)
function starPath(g, x, y, r, rot) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / 5, rr = i % 2 ? r * .47 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath();
}
function drawStar(g, T, x, y, r, o) {
  o = o || {}; const C = colOf[T.name], bad = o.bad, a = o.a == null ? 1 : o.a;
  if (!(r > .3)) return;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(40,24,10,.28)'; starPath(g, x + r * .06, y + r * .1, r, o.rot); g.fill();
  const c1 = bad ? [236, 104, 92] : C.star, c2 = bad ? [168, 50, 44] : C.star2;
  const lg = g.createLinearGradient(x - r, y - r, x + r * .6, y + r);
  lg.addColorStop(0, rgb(mix(c1, [255, 255, 255], .45))); lg.addColorStop(.45, rgb(c1)); lg.addColorStop(1, rgb(c2));
  g.fillStyle = lg; starPath(g, x, y, r, o.rot); g.fill();
  g.strokeStyle = rgb(mix(c2, [255, 255, 255], .2), .35); g.lineWidth = Math.max(.5, r * .05);
  g.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (o.rot || 0) + i * Math.PI * 2 / 5; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * r * .86, y + Math.sin(an) * r * .86); } g.stroke();
  g.strokeStyle = rgb(mix(c2, [60, 30, 0], .35), .85); g.lineWidth = Math.max(.7, r * .07); g.setLineDash([Math.max(1.2, r * .16), Math.max(.8, r * .09)]);
  starPath(g, x, y, r * .98, o.rot); g.stroke(); g.setLineDash([]);
  if (o.glow) { g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x, y, 0, x, y, r * 2.2); rg.addColorStop(0, `rgba(255,240,190,${.5 * o.glow})`); rg.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = rg; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); }
  g.restore();
}
// a cross-stitch (two stitches, each a short thick thread with a soft shadow)
function drawCross(g, T, x, y, r, a) {
  if (!(r > .3)) return;
  const C = colOf[T.name]; g.save(); g.globalAlpha = a == null ? 1 : a; g.lineCap = 'round';
  g.strokeStyle = T.dark ? 'rgba(0,0,0,.3)' : 'rgba(60,40,20,.18)'; g.lineWidth = Math.max(1.6, r * .26);
  g.beginPath(); g.moveTo(x - r + .8, y - r + 1.2); g.lineTo(x + r + .8, y + r + 1.2); g.moveTo(x + r + .8, y - r + 1.2); g.lineTo(x - r + .8, y + r + 1.2); g.stroke();
  g.strokeStyle = rgb(C.ink, T.dark ? .9 : .78); g.lineWidth = Math.max(1.3, r * .2);
  g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
  g.restore();
}
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// a blocked cell: 当て布 (a small patch sewn on), a number button, an arrow plate
function drawBlock(g, T, P, i, x, y, cell) {
  const C = colOf[T.name], s = cell * .5;
  if (P.hole[i]) {
    const pc = mix(C.fab[(i * 3) % 10], T.dark ? [255, 255, 255] : [90, 60, 40], T.dark ? .22 : .2), e = s * .82;
    g.fillStyle = 'rgba(30,20,10,.2)'; g.fillRect(x - e + 1, y - e + 1.5, e * 2, e * 2);
    g.fillStyle = rgb(pc); g.fillRect(x - e, y - e, e * 2, e * 2);
    g.save(); g.beginPath(); g.rect(x - e, y - e, e * 2, e * 2); g.clip();
    g.strokeStyle = rgb(mix(pc, [255, 255, 255], .35), .6); g.lineWidth = Math.max(.6, cell * .03);
    g.beginPath(); for (let k = -e * 2; k < e * 2; k += e * .4) { g.moveTo(x - e + k, y - e); g.lineTo(x - e + k + e * 2, y + e); } g.stroke(); g.restore();
    g.strokeStyle = rgb(C.seam, .9); g.lineWidth = Math.max(.8, cell * .035); g.setLineDash([Math.max(2, cell * .07), Math.max(1.4, cell * .05)]);
    g.strokeRect(x - s * .68, y - s * .68, s * 1.36, s * 1.36); g.setLineDash([]);
    return;
  }
  if (P.clue[i] >= 0) {
    const r = cell * .36;
    g.fillStyle = 'rgba(30,20,10,.25)'; g.beginPath(); g.arc(x + r * .08, y + r * .14, r, 0, 7); g.fill();
    const rg = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); rg.addColorStop(0, '#fbf4e6'); rg.addColorStop(1, '#e2cfae');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,90,60,.55)'; g.lineWidth = Math.max(.8, r * .08); g.beginPath(); g.arc(x, y, r * .84, 0, 7); g.stroke();
    g.font = `700 ${Math.max(9, r * 1.2)}px Jost, 'Zen Maru Gothic', system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#5a3f2a'; g.fillText(String(P.clue[i]), x, y + r * .06);
    return;
  }
  if (P.arr[i] >= 0) {
    const d = P.arr[i], a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d], r = cell * .34;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(30,20,10,.22)'; rrect(g, -r + 1, -r + 1.5, r * 2, r * 2, r * .35); g.fill();
    g.fillStyle = '#f7efe0'; rrect(g, -r, -r, r * 2, r * 2, r * .35); g.fill();
    g.rotate(a); g.strokeStyle = rgb(C.star2); g.fillStyle = rgb(C.star2); g.lineWidth = Math.max(1.4, r * .2); g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r * .58, 0); g.lineTo(r * .3, 0); g.stroke();
    g.beginPath(); g.moveTo(r * .66, 0); g.lineTo(r * .1, -r * .42); g.lineTo(r * .1, r * .42); g.closePath(); g.fill();
    g.restore();
  }
}
// the quilt: fabrics with their weave, each patch a little puffed (shade at its seams, light at its top), pressed creases for the
// cells, hand-stitched seams sunk into the cloth, a bound edge; (x0, y0) the grid's top left, c a cell
function paintQuilt(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, R = prng(seed), dk = T.dark, Wd = n * c;
  const b = o.mini ? Math.max(1.5, c * .12) : Math.max(3.5, c * .17);
  // the binding: a strip of its own cloth round the quilt, a soft shadow under it
  g.save(); g.shadowColor = dk ? 'rgba(10,10,30,.35)' : 'rgba(70,45,25,.26)'; g.shadowBlur = o.mini ? b * 1.5 : b * 2.6; g.shadowOffsetY = o.mini ? 1 : b * .45;
  g.fillStyle = rgb(C.edge); g.fillRect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.restore();
  if (!o.mini) { g.save(); g.beginPath(); g.rect(x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.clip();
    g.strokeStyle = rgb(mix(C.edge, [255, 250, 240], .3), .35); g.lineWidth = Math.max(1, b * .22); g.beginPath();
    for (let k = -Wd; k < Wd * 2 + b * 4; k += b * .8) { g.moveTo(x0 - b + k, y0 - b); g.lineTo(x0 - b + k - Wd - b * 2, y0 + Wd + b); } g.stroke();
    weave(g, T, x0 - b, y0 - b, Wd + b * 2, Wd + b * 2); g.restore(); }
  const fab = patchColours(P, seed & 1023), box = [];
  for (let i = 0; i < P.N; i++) { const r = P.reg[i], x = i % n, y = (i / n) | 0, q = box[r] || (box[r] = [n, n, -1, -1]); q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x); q[3] = Math.max(q[3], y); }
  const edgeOf = (i, d) => { const x = i % n, y = (i / n) | 0, j = d === 0 ? (x + 1 < n ? i + 1 : -1) : d === 1 ? (y + 1 < n ? i + n : -1) : d === 2 ? (x > 0 ? i - 1 : -1) : (y > 0 ? i - n : -1); return j < 0 || P.reg[j] !== P.reg[i]; };
  for (let r = 0; r < P.R; r++) { const q = box[r]; if (!q) continue;
    const bx = x0 + q[0] * c, by = y0 + q[1] * c, bw = (q[2] - q[0] + 1) * c, bh = (q[3] - q[1] + 1) * c;
    g.save(); g.beginPath(); for (let i = 0; i < P.N; i++) if (P.reg[i] === r) g.rect(x0 + (i % n) * c, y0 + ((i / n) | 0) * c, c + .5, c + .5); g.clip();
    if (o.mini) { g.fillStyle = rgb(C.fab[fab[r].col]); g.fillRect(bx, by, bw, bh); }
    else {
      paintFabric(g, C, T, fab[r], bx, by, bw, bh, c, R);
      // the puff: light on the patch's upper left, deeper toward its lower right, and a shade sinking into every seam
      const lg = g.createLinearGradient(bx, by, bx + bw, by + bh); lg.addColorStop(0, `rgba(255,250,240,${dk ? .07 : .16})`); lg.addColorStop(.55, 'rgba(255,250,240,0)'); lg.addColorStop(1, dk ? 'rgba(0,0,10,.16)' : 'rgba(90,55,30,.1)');
      g.fillStyle = lg; g.fillRect(bx, by, bw, bh);
      const sw = c * .2, sa = dk ? .34 : .17, sc = dk ? '0,0,12' : '80,48,26';
      for (let i = 0; i < P.N; i++) if (P.reg[i] === r) { const x = x0 + (i % n) * c, y = y0 + ((i / n) | 0) * c;
        for (let d = 0; d < 4; d++) if (edgeOf(i, d)) { let gr;
          if (d === 0) gr = g.createLinearGradient(x + c, 0, x + c - sw, 0); else if (d === 1) gr = g.createLinearGradient(0, y + c, 0, y + c - sw);
          else if (d === 2) gr = g.createLinearGradient(x, 0, x + sw, 0); else gr = g.createLinearGradient(0, y, 0, y + sw);
          gr.addColorStop(0, `rgba(${sc},${sa})`); gr.addColorStop(1, `rgba(${sc},0)`); g.fillStyle = gr;
          if (d === 0) g.fillRect(x + c - sw, y, sw, c); else if (d === 1) g.fillRect(x, y + c - sw, c, sw); else if (d === 2) g.fillRect(x, y, sw, c); else g.fillRect(x, y, c, sw); } }
    }
    g.restore();
  }
  if (o.mini) { g.save(); g.beginPath(); g.rect(x0, y0, Wd, Wd); g.clip(); weave(g, T, x0, y0, Wd, Wd); g.restore(); }
  else {
    // the cells: creases pressed into the cloth (a fine shade with a lit edge beside it)
    const crease = (ax, ay, bx2, by2, hz) => { g.moveTo(ax, ay); g.lineTo(bx2, by2); };
    g.lineWidth = 1; g.strokeStyle = dk ? 'rgba(0,0,10,.32)' : 'rgba(80,52,30,.15)'; g.beginPath();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x;
      if (x + 1 < n && P.reg[i] === P.reg[i + 1]) crease(x0 + (x + 1) * c, y0 + y * c + 2, x0 + (x + 1) * c, y0 + (y + 1) * c - 2);
      if (y + 1 < n && P.reg[i] === P.reg[i + n]) crease(x0 + x * c + 2, y0 + (y + 1) * c, x0 + (x + 1) * c - 2, y0 + (y + 1) * c); }
    g.stroke(); g.strokeStyle = dk ? 'rgba(255,255,255,.07)' : 'rgba(255,252,244,.32)'; g.beginPath();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x;
      if (x + 1 < n && P.reg[i] === P.reg[i + 1]) crease(x0 + (x + 1) * c + 1, y0 + y * c + 2, x0 + (x + 1) * c + 1, y0 + (y + 1) * c - 2);
      if (y + 1 < n && P.reg[i] === P.reg[i + n]) crease(x0 + x * c + 2, y0 + (y + 1) * c + 1, x0 + (x + 1) * c - 2, y0 + (y + 1) * c + 1); }
    g.stroke();
  }
  const seams = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x;
    if (x + 1 < n && P.reg[i] !== P.reg[i + 1]) seams.push([x0 + (x + 1) * c, y0 + y * c, x0 + (x + 1) * c, y0 + (y + 1) * c]);
    if (y + 1 < n && P.reg[i] !== P.reg[i + n]) seams.push([x0 + x * c, y0 + (y + 1) * c, x0 + (x + 1) * c, y0 + (y + 1) * c]); }
  g.lineCap = 'round';
  if (!o.mini) { g.strokeStyle = dk ? 'rgba(0,0,8,.3)' : 'rgba(70,42,22,.14)'; g.lineWidth = c * .13; g.beginPath(); seams.forEach(s => { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); }); g.stroke(); }
  // the seam itself: the two cloths pressed together, a crease that wanders a little, and a light lip where each cloth rolls into it
  const Rs = prng(seed + 9), wob = s => { const v = s[0] === s[2], k = 5, pts = [];
    for (let t = 0; t <= k; t++) { const f = t / k, j = t && t < k ? (Rs() - .5) * c * .018 : 0; pts.push([s[0] + (s[2] - s[0]) * f + (v ? j : 0), s[1] + (s[3] - s[1]) * f + (v ? 0 : j)]); } return pts; };
  const lines = seams.map(wob), path = (dx, dy) => { g.beginPath(); lines.forEach(p => p.forEach(([x, y], t) => t ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); };
  g.lineJoin = 'round';
  if (!o.mini) { g.strokeStyle = dk ? 'rgba(255,255,255,.08)' : 'rgba(255,250,238,.42)'; g.lineWidth = Math.max(1, c * .022);
    [-1, 1].forEach(sd => { g.beginPath(); seams.forEach((s, n) => { const v = s[0] === s[2], o2 = sd * c * .042; lines[n].forEach(([x, y], t) => t ? g.lineTo(x + (v ? o2 : 0), y + (v ? 0 : o2)) : g.moveTo(x + (v ? o2 : 0), y + (v ? 0 : o2))); }); g.stroke(); }); }
  g.strokeStyle = dk ? 'rgba(0,0,8,.55)' : rgb(mix(C.seam, [40, 25, 15], .35), .74); g.lineWidth = o.mini ? Math.max(1, c * .1) : Math.max(1.6, c * .046);
  path(0, 0); g.stroke();
  if (!o.mini) { g.strokeStyle = dk ? 'rgba(0,0,6,.45)' : 'rgba(50,28,14,.3)'; g.lineWidth = Math.max(.8, c * .014); path(0, 0); g.stroke(); }
  if (!o.mini) {
    const th = rgb(dk ? C.seam : mix(C.seam, [255, 246, 228], .12), .97), lw = Math.max(1.1, c * .048), st = Math.max(4.5, c * .2), sl = Math.max(2.6, c * .115), off = c * .1, R2 = prng(seed + 5);
    seams.forEach(s => { const v = s[0] === s[2], dx = v ? off : 0, dy = v ? 0 : off;
      stitches(g, s[0] - dx, s[1] - dy, s[2] - dx, s[3] - dy, st, sl, th, lw, R2, dk); stitches(g, s[0] + dx, s[1] + dy, s[2] + dx, s[3] + dy, st, sl, th, lw, R2, dk); });
    // the binding's own line of stitches, and the shade where the quilt meets it
    const bt = rgb(mix(C.edge, [255, 250, 240], .55), .9), m = b * .5;
    [[x0 - m, y0 - m, x0 + Wd + m, y0 - m], [x0 + Wd + m, y0 - m, x0 + Wd + m, y0 + Wd + m], [x0 + Wd + m, y0 + Wd + m, x0 - m, y0 + Wd + m], [x0 - m, y0 + Wd + m, x0 - m, y0 - m]]
      .forEach(s => stitches(g, s[0], s[1], s[2], s[3], st, sl, bt, lw * .9, R2, dk));
    g.strokeStyle = dk ? 'rgba(0,0,8,.5)' : 'rgba(70,42,22,.32)'; g.lineWidth = Math.max(1.2, c * .035); g.strokeRect(x0, y0, Wd, Wd);
    const lg = g.createLinearGradient(x0, y0, x0 + Wd, y0 + Wd); lg.addColorStop(0, 'rgba(255,248,230,.1)'); lg.addColorStop(.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(40,20,0,.07)');
    g.fillStyle = lg; g.fillRect(x0, y0, Wd, Wd);
  }
  for (let i = 0; i < P.N; i++) if (P.block[i]) drawBlock(g, T, P, i, x0 + (i % n + .5) * c, y0 + ((i / n | 0) + .5) * c, c);
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr((P.J && P.J.r) || '') ^ (P.N * 131 + P.R * 7)) >>> 0;

// ------------------------------------------------------------------ the board
function create(cv, opts) {
  opts = opts || {};
  const g = cv.getContext('2d');
  const wcv = document.createElement('canvas'); wcv.className = 'hb-water'; wcv.setAttribute('aria-hidden', 'true');
  const par = cv.parentNode; if (par) { if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; par.insertBefore(wcv, cv); }
  wcv.style.cssText = 'position:absolute;pointer-events:none;border-radius:inherit';
  const placeW = () => { wcv.style.left = cv.offsetLeft + 'px'; wcv.style.top = cv.offsetTop + 'px'; wcv.style.width = cv.offsetWidth + 'px'; wcv.style.height = cv.offsetHeight + 'px'; };
  if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
  let T = SCENES[opts.theme] || SCENES.cream, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0, gut = 12;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, chk = null;
  const anim = new Map(), fx = [], flash = new Map(), doneU = new Set(), uGlow = new Map();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;
  const G = .42;   // the gutter for the pips, in cells

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  // room round the quilt: the pips' gutter on the top and left, the binding and its shade on the right and bottom (in cells)
  const BM = .45;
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
    // (2026-12-11 ユーザーのPCのスクショ: the binding ran past the frame's right and bottom edges) centre the gutter, the quilt
    // and its binding together, so the bound edge stays inside the frame
    const bnd = opts.mini ? Math.max(1.5, cell * .12) : Math.max(3.5, cell * .17), full = cell * P.n + gut + bnd;
    ox = Math.round((W - full) / 2 + gut); oy = Math.round(top + (H - top - bot - full) / 2 + gut);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintQuilt(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini });
    chk = QE.check(P, st);
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];

  // ---------------------------------------------------------- drawing (marks, pips, effects)
  function pips() {
    const C = colOf[T.name], n = P.n, K = P.K, r = Math.max(2, Math.min(gut * .2, cell * .085));
    for (let line = 0; line < 2 * n; line++) {
      const row = line < n, k = row ? line : line - n, u = P.units[line];
      const need = u.need, s = u.cells.reduce((a, i) => a + (st.m[i] === 2 ? 1 : 0), 0), f = chk ? chk.full[line] : 0;
      for (let j = 0; j < Math.max(need, K); j++) {
        if (j >= need) break;
        const off = (j - (need - 1) / 2) * r * 2.8;
        const x = row ? ox - gut * .52 + off * 0 : ox + (k + .5) * cell + off, y = row ? oy + (k + .5) * cell + off : oy - gut * .52;
        const lit = j < s, over = f === 2;
        starPath(g, x, y, r * 1.35, 0);
        if (over) { g.fillStyle = '#e0584c'; g.fill(); }
        else if (lit) { g.fillStyle = rgb(C.star2); g.fill(); }
        else { g.strokeStyle = rgb(C.ink, T.dark ? .55 : .38); if (T.dark) g.strokeStyle = 'rgba(40,50,90,.55)'; g.lineWidth = Math.max(.8, r * .3); g.stroke(); }
      }
    }
  }
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name];
    let busy = false;
    uGlow.forEach((t1, k) => { const f = (t - t1) / 900; if (f >= 1) { uGlow.delete(k); return; } busy = true;
      g.save(); g.globalAlpha = Math.sin(Math.max(0, f) * Math.PI) * .32; g.fillStyle = T.dark ? '#ffe9a6' : '#fff3c4';
      P.units[k].cells.forEach(i => { g.fillRect(ox + (i % n) * cell, oy + (i / n | 0) * cell, cell, cell); }); g.restore(); });
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.fillStyle = `rgba(255,214,102,${(a * .45).toFixed(3)})`;
      (hintFx.cells || []).forEach(i => g.fillRect(ox + (i % n) * cell + 1, oy + (i / n | 0) * cell + 1, cell - 2, cell - 2)); g.restore();
      const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = `rgba(232,160,30,${(.6 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2, cell * .07);
      g.strokeRect(x - cell * .44, y - cell * .44, cell * .88, cell * .88); g.restore();
      if (st.m[hintFx.i] !== hintFx.v) { if (hintFx.v === 2) drawStar(g, T, x, y, cell * .3, { a: .45 }); else drawCross(g, T, x, y, cell * .17, .5); }
    }
    if (hintFx && hintFx.kind === 'wrong') { const [x, y] = cxy(hintFx.i); g.save(); g.strokeStyle = 'rgba(226,82,70,.9)'; g.lineWidth = Math.max(2, cell * .08); g.beginPath(); g.arc(x, y, cell * .42, 0, 7); g.stroke(); g.restore(); }
    const ax = opts.autoX && opts.autoX() ? QE.autoX(P, st) : null;
    for (let i = 0; i < P.N; i++) {
      if (P.block[i]) continue;
      const v = st.m[i], A = anim.get(i), [x, y] = cxy(i);
      let k = 1, v0 = v;
      if (A) { const f = (t - A.t0) / A.dur; if (f >= 1) anim.delete(i); else { busy = true; k = Math.max(0, f); v0 = A.v0; } }
      const fl = flash.get(i); if (fl) { const f = (t - fl.t0) / 700; if (f >= 1) flash.delete(i); else { busy = true; g.fillStyle = `rgba(226,82,70,${(.4 * (1 - Math.max(0, f))).toFixed(3)})`; g.fillRect(x - cell / 2, y - cell / 2, cell, cell); } }
      if (A && v0 > 0 && v0 !== v && k < 1) { if (v0 === 2) drawStar(g, T, x, y, cell * .34 * (1 - ease.out3(k)), {}); else drawCross(g, T, x, y, cell * .17, 1 - k); }
      if (v === 2) {
        const bad = chk && chk.bad[i], sc = A && A.v1 === 2 ? ease.back(Math.min(1, k)) : 1;
        let glow = 0;
        if (clearFx) { const d = clearFx.at[i]; if (d != null) { const f = (t - clearFx.t0 - d) / 900; if (f > 0 && f < 1) { glow = Math.sin(f * Math.PI); busy = true; } else if (f <= 0) busy = true; } }
        drawStar(g, T, x, y, cell * .34 * sc * (1 + glow * .12), { bad, glow, rot: glow * .25 });
      } else if (v === 1) drawCross(g, T, x, y, cell * .17 * (A && A.v1 === 1 ? ease.out3(Math.min(1, k)) : 1), 1);
      else if (ax && ax[i]) { g.fillStyle = T.dark ? 'rgba(255,255,255,.4)' : rgb(C.ink, .32); g.beginPath(); g.arc(x, y, Math.max(1.4, cell * .05), 0, 7); g.fill(); }
    }
    pips();
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function sparkle(x, y, nn, cols, spread, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .55 * (spread || 1), c: cols[i % cols.length], s: 1.4 + R() * 2.2 });
    fx.push({ t0: now() + (delay || 0), dur: 700, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = 1 - f; starPath(g, x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, p.s * (1 - f * .5), p.a); g.fill(); }); } });
  }
  function ring(x, y, col, dur) { fx.push({ t0: now(), dur: dur || 520, draw: f => { g.strokeStyle = col; g.globalAlpha = 1 - f; g.lineWidth = Math.max(1.5, cell * .05); g.beginPath(); g.arc(x, y, cell * (.25 + f * .45), 0, 7); g.stroke(); } }); }

  // ---------------------------------------------------------- moves
  const stars = () => QE.starCount(st);
  function afterChange(changed, how) {
    chk = QE.check(P, st);
    const S = SND();
    let newly = 0;
    P.units.forEach((u, k) => { const d = chk.full[k] === 1; if (d && !doneU.has(k)) { doneU.add(k); if (u.kind === 'reg') { uGlow.set(k, now()); newly++; } } else if (!d) doneU.delete(k); });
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
    if (v === 2) { if (S && S.plank) S.plank(stars(), P.stars); ring(x, y, 'rgba(255,214,110,.9)'); hap(10); }
    else if (v === 1) { if (S && S.tap) S.tap(); hap(3); }
    else if (S && S.unplank) S.unplank(stars(), P.stars);
    afterChange([i], how);
    return true;
  }
  function win() {
    cleared = true; pen = null; hintFx = null;
    const at = new Array(P.N).fill(null); let last = 0; const step = clamp(900 / P.n, 50, 130);
    for (let i = 0; i < P.N; i++) if (st.m[i] === 2) { const d = ((i / P.n) | 0) * step + (i % P.n) * step * .25; at[i] = d; last = Math.max(last, d); }
    clearFx = { t0: now() + 120, at, dur: last + 1800 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(900, 320 + last * .5));
    try { const S = SND(); if (S && S.clear) S.clear(P.stars); } catch (e) {}
    at.forEach((d, i) => { if (d == null) return; const [x, y] = cxy(i); setTimeout(() => { if (P !== P0 || !cleared) return; sparkle(x, y, 6, ['#fff6d0', '#ffd75a', '#ffffff'], 1.2); kick(); }, 160 + d); });
    const x0 = ox, y0 = oy, x1 = ox + cell * P.n, y1 = oy + cell * P.n;
    fx.push({ t0: now() + 160 + last * .6, dur: 1100, draw: f => { const e = ease.inout(f), w = (x1 - x0) + (y1 - y0), cx = x0 - w * .3 + e * w * 1.6;
      const lg = g.createLinearGradient(cx - w * .25, y0, cx + w * .25, y1); lg.addColorStop(0, 'rgba(255,255,240,0)'); lg.addColorStop(.5, `rgba(255,250,225,${(.3 * Math.sin(f * Math.PI)).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,255,240,0)');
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
  // a drag paints: from a blank or a star, × on the blanks it crosses; from a ×, the ×s rubbed out (one undo step for the whole drag)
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
      chk = QE.check(P, st); P.units.forEach((u, k) => { if (chk.full[k] === 1) doneU.add(k); }); layout(); },
    reset() { if (!P) return; const had = []; for (let i = 0; i < P.N; i++) if (st.m[i]) had.push(i); had.forEach((i, k) => anim.set(i, { t0: now() + k * 8, dur: 200, v0: st.m[i], v1: 0 }));
      st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; doneU.clear(); uGlow.clear(); chk = QE.check(P, st);
      const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.stars); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = QE.undo(P, st); if (!h) return false; hintFx = null;
      h.forEach(([i, v0]) => anim.set(i, { t0: now(), dur: 180, v0: -1, v1: v0 }));
      const S = SND(); if (S && S.unplank) S.unplank(stars(), P.stars); chk = QE.check(P, st);
      P.units.forEach((u, k) => { if (chk.full[k] !== 1) doneU.delete(k); else doneU.add(k); });
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') { flash.set(h.i, { t0: now() }); setTimeout(() => { if (P) { flash.set(h.i, { t0: now() }); kick(); } }, 720); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.cream; layout(); },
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

// ------------------------------------------------------------------ a small still picture (lists, cards): the quilt and its stars
// o: { sol (cell → star), ink: 0..1 (how much of the answer to show), at: { x, y, w, h, d } (a box of a shared canvas), pad }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.cream;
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
  paintQuilt(g, P, T, x0, y0, c, seedOf(P), { mini: c < 14 });
  let sol = o.sol || null; if (!sol && o.ink) { if (!P._sol) P._sol = QE.solve(P); sol = P._sol; }
  const ink = o.ink == null ? 1 : o.ink;
  if (sol) { const list = []; for (let i = 0; i < P.N; i++) if (sol[i]) list.push(i); const m = Math.round(list.length * ink);
    list.slice(0, m).forEach(i => { const x = x0 + (i % P.n + .5) * c, y = y0 + ((i / P.n | 0) + .5) * c; if (c >= 9) drawStar(g, T, x, y, c * .34, {}); else { g.fillStyle = rgb(colOf[T.name].star2); starPath(g, x, y, Math.max(1.2, c * .38), 0); g.fill(); } }); }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.fab[0], C.fab[3], C.star, C.seam]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.QuiltBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintQuilt, drawStar, drawCross, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
