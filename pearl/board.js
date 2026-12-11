/* パールめぐり — the board: a jewellery tray seen from above. A wooden frame round a velvet bed, a little seat pressed into the
   velvet at every cell, akoya (white) and tahitian (black) pearls set in their seats, and a silk cord drawn through the cells.
   Two canvases: the tray itself (painted when the size or the scene changes) and the cord, the marks and the pearls over it (drawn
   only while something moves; pearls come from small cached pictures).
   Input: drag from cell to cell — the cord is drawn along the way (starting on a drawn piece: it is taken up instead); tap the
   gap between two cells — × (no cord there), tap again to clear it (with the setting 'tap draws': blank → cord → × → blank);
   right click on a gap — × straight away. */
(function () {
'use strict';
const PE = window.PearlEngine;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = { out3: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 };
const now = () => performance.now();
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb = (c, a) => a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* the scenes: the tray's mood, changing every ten stages. vel: the velvet; wood / wood2: the frame; cord / cord2: the silk cord;
   ink: the × and the small marks; bg: the page round the board */
const SCENES = {
  rose:  { bg: '#f7ece6', vel: '#a8545f', wood: '#b9875a', wood2: '#7a5232', cord: '#f2cf7a', cord2: '#b8862c', ink: '#fbe9e2', name: 'rose' },
  sage:  { bg: '#eef2ea', vel: '#5f7d63', wood: '#c39a68', wood2: '#80603d', cord: '#f6d98b', cord2: '#b98c35', ink: '#eef6e6', name: 'sage' },
  linen: { bg: '#f6f0e4', vel: '#cdb894', wood: '#9c6b43', wood2: '#5f3e24', cord: '#a8323e', cord2: '#6d1823', ink: '#5a3e2b', light: 1, name: 'linen' },
  navy:  { bg: '#e7ebf3', vel: '#2f4170', wood: '#a77a52', wood2: '#674528', cord: '#f3d27c', cord2: '#c0912e', ink: '#e6ecfb', name: 'navy' },
  wine:  { bg: '#f5e9ea', vel: '#6e2638', wood: '#c59460', wood2: '#7c5530', cord: '#f5d690', cord2: '#bd8f38', ink: '#fbe5ea', name: 'wine' },
  teal:  { bg: '#e6f1f0', vel: '#2c6767', wood: '#b0855a', wood2: '#6f4c2c', cord: '#f6d483', cord2: '#bb8d33', ink: '#e3f4f2', name: 'teal' },
};
const SC_ORDER = ['rose', 'sage', 'linen', 'navy', 'wine', 'teal'];
const sceneOf = g => SC_ORDER[Math.floor((g | 0) / 10) % SC_ORDER.length];
const colOf = {}; for (const k in SCENES) { colOf[k] = {}; for (const c in SCENES[k]) { const v = SCENES[k][c]; if (typeof v === 'string' && v[0] === '#') colOf[k][c] = hex(v); } }

// ------------------------------------------------------------------ the velvet: a soft nap (one tile of fine specks and streaks, made once per scene)
const _nap = {};
function napTile(T) {
  if (_nap[T.name] !== undefined) return _nap[T.name];
  let cv = null; try { cv = document.createElement('canvas'); } catch (e) {}
  const S = 160, g = cv && (cv.width = S, cv.height = S, cv.getContext('2d')); if (!g) return (_nap[T.name] = null);
  const R = prng(777 + T.name.length * 31), L = T.light ? .06 : .05, D = T.light ? .06 : .1;
  for (let i = 0; i < 2400; i++) { const x = R() * S, y = R() * S, a = R(); g.fillStyle = a < .5 ? `rgba(255,255,255,${L * R()})` : `rgba(0,0,0,${D * R()})`; g.fillRect(x, y, 1, 1 + R() * 2); }
  for (let i = 0; i < 90; i++) { const x = R() * S, y = R() * S, l = 6 + R() * 16, an = 1.2 + (R() - .5) * .5; g.strokeStyle = R() < .5 ? `rgba(255,255,255,${L * .8})` : `rgba(0,0,0,${D * .6})`; g.lineWidth = .8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); g.beginPath(); g.moveTo(x - S, y); g.lineTo(x - S + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
  return (_nap[T.name] = cv);
}
function nap(g, T, x, y, w, h) { const t = napTile(T); if (!t) return; const p = g.createPattern(t, 'repeat'); if (!p) return; g.fillStyle = p; g.fillRect(x, y, w, h); }
const rrect = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// the wooden frame: a mitred moulding with grain, a lit top edge and a shade where it meets the velvet
function paintFrame(g, T, x0, y0, W, b, R, mini) {
  const C = colOf[T.name];
  g.save(); g.shadowColor = 'rgba(50,30,15,.35)'; g.shadowBlur = mini ? b : b * 1.6; g.shadowOffsetY = mini ? 1 : b * .35;
  g.fillStyle = rgb(C.wood); rrect(g, x0 - b, y0 - b, W + b * 2, W + b * 2, b * .55); g.fill(); g.restore();
  const lg = g.createLinearGradient(x0 - b, y0 - b, x0 + W + b, y0 + W + b); lg.addColorStop(0, rgb(mix(C.wood, [255, 240, 215], .3))); lg.addColorStop(.5, rgb(C.wood)); lg.addColorStop(1, rgb(mix(C.wood, C.wood2, .55)));
  g.fillStyle = lg; rrect(g, x0 - b, y0 - b, W + b * 2, W + b * 2, b * .55); g.fill();
  if (!mini) {
    g.save(); rrect(g, x0 - b, y0 - b, W + b * 2, W + b * 2, b * .55); g.clip();
    const sides = [[x0 - b, y0 - b, W + b * 2, b, 0], [x0 - b, y0 + W, W + b * 2, b, 0], [x0 - b, y0 - b, b, W + b * 2, 1], [x0 + W, y0 - b, b, W + b * 2, 1]];
    sides.forEach(([x, y, w, h, v], k) => { g.save(); g.beginPath();
      if (k === 0) { g.moveTo(x0 - b, y0 - b); g.lineTo(x0 + W + b, y0 - b); g.lineTo(x0 + W, y0); g.lineTo(x0, y0); }
      else if (k === 1) { g.moveTo(x0 - b, y0 + W + b); g.lineTo(x0 + W + b, y0 + W + b); g.lineTo(x0 + W, y0 + W); g.lineTo(x0, y0 + W); }
      else if (k === 2) { g.moveTo(x0 - b, y0 - b); g.lineTo(x0, y0); g.lineTo(x0, y0 + W); g.lineTo(x0 - b, y0 + W + b); }
      else { g.moveTo(x0 + W + b, y0 - b); g.lineTo(x0 + W, y0); g.lineTo(x0 + W, y0 + W); g.lineTo(x0 + W + b, y0 + W + b); }
      g.closePath(); g.clip();
      for (let i = 0; i < 26; i++) { const o = R() * (v ? w : h), a = .05 + R() * .12; g.strokeStyle = R() < .6 ? rgb(C.wood2, a) : `rgba(255,236,205,${a * .8})`; g.lineWidth = .5 + R() * 1.3;
        g.beginPath(); if (v) { g.moveTo(x + o, y); for (let t = 0; t <= 8; t++) g.lineTo(x + o + Math.sin(t * .9 + i) * b * .06, y + h * t / 8); } else { g.moveTo(x, y + o); for (let t = 0; t <= 8; t++) g.lineTo(x + w * t / 8, y + o + Math.sin(t * .9 + i) * b * .06); } g.stroke(); }
      g.restore(); });
    g.strokeStyle = rgb(C.wood2, .35); g.lineWidth = 1; g.beginPath();
    [[x0 - b, y0 - b, x0, y0], [x0 + W + b, y0 - b, x0 + W, y0], [x0 - b, y0 + W + b, x0, y0 + W], [x0 + W + b, y0 + W + b, x0 + W, y0 + W]].forEach(s => { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); }); g.stroke();
    g.strokeStyle = 'rgba(255,244,226,.45)'; g.lineWidth = Math.max(1, b * .1); rrect(g, x0 - b + b * .12, y0 - b + b * .12, W + b * 1.76, W + b * 1.76, b * .45); g.stroke();
    g.restore();
  }
  g.fillStyle = rgb(mix(C.wood2, [20, 10, 5], .4)); g.fillRect(x0 - Math.max(1, b * .12), y0 - Math.max(1, b * .12), W + Math.max(2, b * .24), W + Math.max(2, b * .24));
}
// the tray: frame, velvet with its nap and a soft light, a seat at every cell, a faint running stitch between the cells,
// wooden blocks on the holes. (x0, y0) the grid's top left, c a cell
function paintTray(g, P, T, x0, y0, c, seed, o) {
  o = o || {}; const C = colOf[T.name], n = P.n, R = prng(seed), W = n * c, mini = !!o.mini;
  const b = mini ? Math.max(2, c * .16) : Math.max(5, c * .3);
  paintFrame(g, T, x0, y0, W, b, R, mini);
  g.fillStyle = rgb(C.vel); g.fillRect(x0, y0, W, W);
  if (!mini) nap(g, T, x0, y0, W, W);
  const rg = g.createRadialGradient(x0 + W * .3, y0 + W * .25, W * .05, x0 + W * .5, y0 + W * .5, W * .85);
  rg.addColorStop(0, `rgba(255,248,240,${T.light ? .2 : .14})`); rg.addColorStop(.6, 'rgba(255,255,255,0)'); rg.addColorStop(1, T.light ? 'rgba(70,45,25,.16)' : 'rgba(0,0,10,.3)');
  g.fillStyle = rg; g.fillRect(x0, y0, W, W);
  const sh = Math.max(2, c * .14), ig = g.createLinearGradient(x0, y0, x0, y0 + sh); ig.addColorStop(0, 'rgba(0,0,0,.3)'); ig.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ig; g.fillRect(x0, y0, W, sh);
  const il = g.createLinearGradient(x0, y0, x0 + sh, y0); il.addColorStop(0, 'rgba(0,0,0,.22)'); il.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = il; g.fillRect(x0, y0, sh, W);
  if (!mini || c >= 7) {
    g.save(); g.strokeStyle = T.light ? 'rgba(90,60,35,.2)' : 'rgba(255,255,255,.13)'; g.lineWidth = Math.max(.7, c * .028); g.setLineDash([Math.max(2, c * .09), Math.max(2, c * .07)]); g.beginPath();
    for (let k = 1; k < n; k++) { g.moveTo(x0 + k * c, y0 + c * .08); g.lineTo(x0 + k * c, y0 + W - c * .08); g.moveTo(x0 + c * .08, y0 + k * c); g.lineTo(x0 + W - c * .08, y0 + k * c); }
    g.stroke(); g.setLineDash([]);
    if (!mini) { g.strokeStyle = T.light ? 'rgba(255,250,240,.28)' : 'rgba(0,0,0,.14)'; g.lineWidth = Math.max(.6, c * .02); g.beginPath();
      for (let k = 1; k < n; k++) { g.moveTo(x0 + k * c + 1, y0 + c * .08); g.lineTo(x0 + k * c + 1, y0 + W - c * .08); g.moveTo(x0 + c * .08, y0 + k * c + 1); g.lineTo(x0 + W - c * .08, y0 + k * c + 1); } g.stroke(); }
    g.restore();
  }
  if (!mini || c >= 9) for (let i = 0; i < P.N; i++) { if (P.hole[i]) continue; const x = x0 + (i % n + .5) * c, y = y0 + ((i / n | 0) + .5) * c, r = c * .07;
    g.fillStyle = T.light ? 'rgba(80,50,30,.22)' : 'rgba(0,0,0,.26)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = T.light ? 'rgba(255,252,244,.5)' : 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(x + r * .3, y + r * .35, r * .55, 0, 7); g.fill(); }
  for (let i = 0; i < P.N; i++) if (P.hole[i]) { const x = x0 + (i % n) * c, y = y0 + ((i / n) | 0) * c, m = mini ? 0 : c * .04;
    g.fillStyle = 'rgba(30,15,5,.35)'; g.fillRect(x + m, y + m + c * .04, c - m * 2, c - m * 2);
    const wg = g.createLinearGradient(x, y, x + c, y + c); wg.addColorStop(0, rgb(mix(C.wood, [255, 240, 215], .25))); wg.addColorStop(1, rgb(mix(C.wood, C.wood2, .5)));
    g.fillStyle = wg; g.fillRect(x + m, y + m, c - m * 2, c - m * 2);
    if (!mini) { g.strokeStyle = rgb(C.wood2, .25); g.lineWidth = .8; g.beginPath(); for (let k = 0; k < 5; k++) { const yy = y + m + (c - m * 2) * (k + .5 + (R() - .5) * .4) / 5; g.moveTo(x + m, yy); g.bezierCurveTo(x + c * .35, yy + c * .03, x + c * .65, yy - c * .03, x + c - m, yy); } g.stroke();
      g.strokeStyle = 'rgba(255,240,220,.4)'; g.lineWidth = 1; g.strokeRect(x + m + .5, y + m + .5, c - m * 2 - 1, c - m * 2 - 1); } }
}
const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const seedOf = P => (hashStr((P.J && P.J.p) || '') ^ (P.N * 131)) >>> 0;

// ------------------------------------------------------------------ pearls (a picture per kind and size, cached)
const _pearl = new Map();
function pearlPic(kind, r, dpr, bad) {
  const px = Math.max(4, Math.round(r * dpr)), key = kind + ':' + px + ':' + (bad ? 1 : 0);
  if (_pearl.has(key)) return _pearl.get(key);
  let cv = null; try { cv = document.createElement('canvas'); } catch (e) {} if (!cv) return null;
  const S = px * 2 + Math.ceil(px * .9); cv.width = S; cv.height = S; const g = cv.getContext('2d'), x = S / 2 - px * .06, y = S / 2 - px * .1, R = px;
  const sg = g.createRadialGradient(x + R * .18, y + R * .34, R * .2, x + R * .18, y + R * .34, R * 1.28); sg.addColorStop(0, 'rgba(10,5,0,.5)'); sg.addColorStop(1, 'rgba(10,5,0,0)');
  g.fillStyle = sg; g.beginPath(); g.arc(x + R * .18, y + R * .34, R * 1.28, 0, 7); g.fill();
  let c0, c1, c2, sheen;
  if (kind === 1) { c0 = [255, 253, 247]; c1 = [236, 226, 214]; c2 = [168, 152, 140]; sheen = [[255, 214, 226], [206, 228, 255]]; }
  else if (kind === 2) { c0 = [118, 128, 132]; c1 = [42, 46, 54]; c2 = [10, 12, 16]; sheen = [[90, 170, 150], [150, 110, 180]]; }
  else { c0 = [232, 232, 236]; c1 = [150, 152, 160]; c2 = [70, 72, 82]; sheen = [[200, 220, 255], [255, 220, 236]]; }
  if (bad) { c0 = mix(c0, [255, 120, 110], .45); c1 = mix(c1, [220, 70, 60], .5); c2 = mix(c2, [140, 30, 30], .5); }
  const bg = g.createRadialGradient(x - R * .38, y - R * .42, R * .05, x, y, R);
  bg.addColorStop(0, rgb(c0)); bg.addColorStop(.55, rgb(c1)); bg.addColorStop(1, rgb(c2));
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
  const o1 = g.createRadialGradient(x + R * .45, y + R * .5, 0, x + R * .45, y + R * .5, R * .8); o1.addColorStop(0, rgb(sheen[0], kind === 2 ? .45 : .35)); o1.addColorStop(1, rgb(sheen[0], 0)); g.fillStyle = o1; g.fillRect(x - R, y - R, R * 2, R * 2);
  const o2 = g.createRadialGradient(x - R * .55, y + R * .35, 0, x - R * .55, y + R * .35, R * .7); o2.addColorStop(0, rgb(sheen[1], kind === 2 ? .4 : .3)); o2.addColorStop(1, rgb(sheen[1], 0)); g.fillStyle = o2; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.strokeStyle = kind === 2 ? 'rgba(200,230,230,.38)' : 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(.8, R * .08); g.beginPath(); g.arc(x, y, R * .95, .3, 2.2); g.stroke();
  g.restore();
  if (kind === 3) { g.strokeStyle = 'rgba(40,40,50,.35)'; g.lineWidth = Math.max(.8, R * .09); g.beginPath(); g.arc(x, y, R * .55, 0, 7); g.stroke(); }
  const hl = g.createRadialGradient(x - R * .36, y - R * .4, 0, x - R * .36, y - R * .4, R * .42); hl.addColorStop(0, 'rgba(255,255,255,.95)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.beginPath(); g.arc(x - R * .36, y - R * .4, R * .42, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x - R * .38, y - R * .44, R * .15, R * .1, -.6, 0, 7); g.fill();
  g.fillStyle = kind === 2 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(x + R * .32, y + R * .42, R * .2, R * .1, -.6, 0, 7); g.fill();
  const out = { cv, ox: x, oy: y, px }; _pearl.set(key, out); return out;
}
function drawPearl(g, kind, x, y, r, dpr, o) {
  o = o || {}; const p = pearlPic(kind, r, dpr, o.bad); if (!p) return;
  const k = r / p.px; g.save(); if (o.a != null) g.globalAlpha = o.a;
  g.drawImage(p.cv, x - p.ox * k, y - p.oy * k, p.cv.width * k, p.cv.height * k);
  if (o.glow) { g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x - r * .3, y - r * .35, 0, x, y, r * 1.8); rg.addColorStop(0, `rgba(255,250,235,${.55 * o.glow})`); rg.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = rg; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
  g.restore();
}
// a small ×: two short stitches of thread
function drawCross(g, T, x, y, r, a) {
  if (!(r > .3)) return; const C = colOf[T.name];
  g.save(); g.globalAlpha = a == null ? 1 : a; g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = Math.max(1.4, r * .34);
  g.beginPath(); g.moveTo(x - r + .6, y - r + 1); g.lineTo(x + r + .6, y + r + 1); g.moveTo(x + r + .6, y - r + 1); g.lineTo(x - r + .6, y + r + 1); g.stroke();
  g.strokeStyle = rgb(C.ink, .92); g.lineWidth = Math.max(1.2, r * .28);
  g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
  g.restore();
}
// the silk cord over a list of segments [[x1, y1, x2, y2] …]: its shadow, the cord, a twist of light along its top
function drawCord(g, T, segs, w, o) {
  if (!segs.length) return; o = o || {}; const C = colOf[T.name], c1 = o.bad ? [222, 84, 72] : C.cord, c2 = o.bad ? [150, 36, 32] : C.cord2;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; if (o.a != null) g.globalAlpha = o.a;
  const path = (dx, dy) => { g.beginPath(); segs.forEach(s => { g.moveTo(s[0] + dx, s[1] + dy); g.lineTo(s[2] + dx, s[3] + dy); }); };
  g.strokeStyle = 'rgba(15,5,0,.32)'; g.lineWidth = w * 1.05; path(w * .2, w * .38); g.stroke();
  g.strokeStyle = rgb(c2); g.lineWidth = w; path(0, 0); g.stroke();
  g.strokeStyle = rgb(c1); g.lineWidth = w * .68; path(-w * .06, -w * .08); g.stroke();
  if (w > 3.2) { g.strokeStyle = rgb(mix(c1, [255, 255, 255], .55), .8); g.lineWidth = w * .2; path(-w * .14, -w * .18); g.stroke();
    g.strokeStyle = rgb(c2, .45); g.lineWidth = Math.max(.6, w * .1); g.lineCap = 'butt'; g.beginPath();
    segs.forEach(s => { const L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (!L) return; const ux = (s[2] - s[0]) / L, uy = (s[3] - s[1]) / L, k = Math.floor(L / (w * .9));
      for (let t = 1; t < k; t++) { const cx = s[0] + ux * t * w * .9, cy = s[1] + uy * t * w * .9; g.moveTo(cx - ux * w * .2 - uy * w * .3, cy - uy * w * .2 + ux * w * .3); g.lineTo(cx + ux * w * .2 + uy * w * .3, cy + uy * w * .2 - ux * w * .3); } });
    g.stroke(); }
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
  let T = SCENES[opts.theme] || SCENES.rose, P = null, st = null;
  let W = 0, H = 0, dpr = 1, cell = 40, ox = 0, oy = 0;
  let raf = 0, pen = null, cleared = false, hintFx = null, clearFx = null, chk = null;
  const anim = new Map(), fx = [], flash = new Map();
  const hap = p => { if (opts.haptics && opts.haptics() && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
  const SND = () => opts.sound || null;

  // ---------------------------------------------------------- layout
  let fixCap = 0, fixTop = 0, fixOn = false;
  const BM = .75;   // room round the tray for the frame and its shade (in cells)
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
      const cap = opts.cellMax ? (typeof opts.cellMax === 'function' ? opts.cellMax() : opts.cellMax) : 0;
      cell = fitCell(P, W - pad * 2, H - top - bot, cap || (opts.mini ? 64 : W > 900 ? 76 : 64));
      if (top0 > pad && opts.topGapW && H < 520 && W > H * 1.3) { const c2 = fitCell(P, W - pad * 2, H - pad - bot, W > 900 ? 76 : 64); if (c2 > cell * 1.05) { cell = c2; top = pad; } }
    }
    const full = cell * P.n;
    ox = Math.round((W - full) / 2); oy = Math.round(top + (H - top - bot - full) / 2);
    paint();
  }
  function paint() {
    const wg = wcv.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.clearRect(0, 0, wcv.width, wcv.height); wg.scale(dpr, dpr);
    paintTray(wg, P, T, ox, oy, cell, seedOf(P), { mini: opts.mini && cell < 14 });
    chk = PE.check(P, st);
    draw();
  }
  const cxy = i => [ox + (i % P.n + .5) * cell, oy + ((i / P.n | 0) + .5) * cell];
  const exy = e => { const a = cxy(P.ends[e * 2]), b = cxy(P.ends[e * 2 + 1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a, b]; };

  // ---------------------------------------------------------- drawing (cord, marks, pearls, effects)
  function draw() {
    draw.n = (draw.n || 0) + 1; const t0 = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(dpr, dpr);
    if (!P) return;
    const t = now(), n = P.n, C = colOf[T.name], w = Math.max(2.4, cell * .17);
    let busy = false;
    if (hintFx && hintFx.kind === 'step') {
      const ph = (t % 1600) / 1600, a = .35 + .25 * Math.sin(ph * Math.PI * 2); busy = true;
      g.save(); g.fillStyle = `rgba(255,226,140,${(a * .38).toFixed(3)})`;
      (hintFx.cells || []).forEach(i => { rrect(g, ox + (i % n) * cell + 2, oy + (i / n | 0) * cell + 2, cell - 4, cell - 4, cell * .18); g.fill(); }); g.restore();
    }
    const segs = [], bad = [], grow = [];
    const badC = chk ? chk.bad : null, loopSet = chk && chk.loop.length ? new Set(chk.loop) : null;
    for (let e = 0; e < P.E; e++) {
      const v = st.m[e], A = anim.get(e);
      if (A) { const f = (t - A.t0) / A.dur; if (f >= 1) anim.delete(e); else { busy = true; grow.push([e, Math.max(0, f), A]); continue; } }
      if (v !== 1) continue;
      const [, , a, b] = exy(e); const s = [a[0], a[1], b[0], b[1]];
      if (loopSet && loopSet.has(P.ends[e * 2]) && loopSet.has(P.ends[e * 2 + 1])) bad.push(s); else segs.push(s);
    }
    drawCord(g, T, segs, w); if (bad.length) drawCord(g, T, bad, w, { bad: 1 });
    grow.forEach(([e, f, A]) => { const [mx, my, a, b] = exy(e), v1 = A.v1 === -1 ? st.m[e] : A.v1;
      if (v1 === 1) { const from = A.from === P.ends[e * 2 + 1] ? b : a, to = from === a ? b : a, k = ease.out3(f); drawCord(g, T, [[from[0], from[1], from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]], w); }
      else if (A.v0 === 1) drawCord(g, T, [[a[0], a[1], b[0], b[1]]], w, { a: 1 - f });
      if (v1 === 2) drawCross(g, T, mx, my, cell * .1 * ease.out3(f), 1); else if (A.v0 === 2) drawCross(g, T, mx, my, cell * .1, 1 - f); });
    for (let e = 0; e < P.E; e++) if (st.m[e] === 2 && !anim.has(e)) { const [x, y] = exy(e); drawCross(g, T, x, y, cell * .1, 1); }
    if (opts.autoX && opts.autoX()) { g.fillStyle = rgb(C.ink, .38);
      for (let e = 0; e < P.E; e++) { if (st.m[e] || P.block[e]) continue; const a = P.ends[e * 2], b = P.ends[e * 2 + 1]; if (PE.degOf(P, st.m, a)[0] >= 2 || PE.degOf(P, st.m, b)[0] >= 2) { const [x, y] = exy(e); g.beginPath(); g.arc(x, y, Math.max(1.2, cell * .035), 0, 7); g.fill(); } } }
    flash.forEach((fl, k) => { const f = (t - fl.t0) / 700; if (f >= 1) { flash.delete(k); return; } busy = true; g.save(); g.fillStyle = `rgba(226,82,70,${(.45 * (1 - Math.max(0, f))).toFixed(3)})`;
      if (fl.e != null) { const [x, y] = exy(fl.e); g.beginPath(); g.arc(x, y, cell * .3, 0, 7); g.fill(); } else { const i = fl.i; g.fillRect(ox + (i % n) * cell, oy + (i / n | 0) * cell, cell, cell); } g.restore(); });
    for (const i of P.pearls) { const [x, y] = cxy(i);
      let glow = 0; if (clearFx) { const d = clearFx.at[i]; if (d != null) { const f = (t - clearFx.t0 - d) / 900; if (f > 0 && f < 1) { glow = Math.sin(f * Math.PI); busy = true; } else if (f <= 0) busy = true; } }
      drawPearl(g, P.pearl[i], x, y, cell * .33 * (1 + glow * .06), dpr, { bad: badC && badC[i], glow }); }
    if (badC) for (let i = 0; i < P.N; i++) if (badC[i] && !P.pearl[i] && !(loopSet && loopSet.has(i))) { const [x, y] = cxy(i); g.save(); g.strokeStyle = 'rgba(232,86,72,.9)'; g.lineWidth = Math.max(1.6, cell * .06); g.beginPath(); g.arc(x, y, cell * .28, 0, 7); g.stroke(); g.restore(); }
    if (hintFx && hintFx.kind === 'step' && hintFx.i >= 0) { const ph = (t % 1600) / 1600, a = .5 + .5 * Math.sin(ph * Math.PI * 2), [mx, my, A, B] = exy(hintFx.i);
      g.save(); g.strokeStyle = `rgba(255,200,70,${(.55 + .4 * a).toFixed(3)})`; g.lineWidth = Math.max(2, cell * .06); g.setLineDash([cell * .08, cell * .06]);
      const hz = Math.abs(A[1] - B[1]) < 1; rrect(g, hz ? A[0] : mx - cell * .26, hz ? my - cell * .26 : A[1], hz ? cell : cell * .52, hz ? cell * .52 : cell, cell * .2); g.stroke(); g.restore();
      if (st.m[hintFx.i] !== hintFx.v) { if (hintFx.v === 1) drawCord(g, T, [[A[0], A[1], B[0], B[1]]], w, { a: .5 }); else drawCross(g, T, mx, my, cell * .11, .6); } }
    if (hintFx && hintFx.kind === 'wrong') { const [x, y] = exy(hintFx.i); g.save(); g.strokeStyle = 'rgba(226,82,70,.9)'; g.lineWidth = Math.max(2, cell * .07); g.beginPath(); g.arc(x, y, cell * .34, 0, 7); g.stroke(); g.restore(); }
    for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k], f = (t - e.t0) / e.dur; if (f >= 1) { fx.splice(k, 1); continue; } busy = true; if (f >= 0) { g.save(); e.draw(f); g.restore(); } }
    if (clearFx && t - clearFx.t0 < clearFx.dur) busy = true;
    draw.ms = now() - t0;
    if (busy) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
  const kick = () => loop();
  function sparkle(x, y, nn, cols, spread, delay) {
    const R = Math.random, parts = []; for (let i = 0; i < nn; i++) parts.push({ a: R() * 6.28, v: (.5 + R()) * cell * .5 * (spread || 1), c: cols[i % cols.length], s: 1 + R() * 1.8 });
    fx.push({ t0: now() + (delay || 0), dur: 720, draw: f => { parts.forEach(p => { const d = ease.out3(f) * p.v; g.fillStyle = p.c; g.globalAlpha = 1 - f; g.beginPath(); g.arc(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d, p.s * (1 - f * .5), 0, 7); g.fill(); }); } });
  }

  // ---------------------------------------------------------- moves
  const lines = () => PE.lineCount(st);
  function afterChange(changed, how) {
    const was = chk; chk = PE.check(P, st);
    const S = SND();
    const nowBad = chk.bad.some(Boolean) || chk.loop.length, wasBad = was && (was.bad.some(Boolean) || was.loop.length);
    if (nowBad && !wasBad) { if (S && S.blocked) S.blocked(); hap([8, 30, 8]); }
    if (opts.onMove) opts.onMove(st, { type: how, cells: changed });
    if (PE.done(P, st)) win();
    kick();
  }
  function put(e, v, how, from) {
    if (!P || cleared || e < 0 || P.block[e] || st.m[e] === v) return false;
    const v0 = st.m[e]; PE.set(P, st, e, v); hintFx = null;
    anim.set(e, { t0: now(), dur: v === 1 ? 200 : 160, v0, v1: v, from: from == null ? P.ends[e * 2] : from });
    const S = SND();
    if (v === 1) { if (S && S.plank) S.plank(lines(), P.cells); hap(6); }
    else if (v === 2) { if (S && S.tap) S.tap(); hap(3); }
    else if (S && S.unplank) S.unplank(lines(), P.cells);
    afterChange([e], how);
    return true;
  }
  function loopOrder() {
    const out = []; let c = -1; for (let i = 0; i < P.N; i++) if (PE.degOf(P, st.m, i)[0] === 2) { c = i; break; } if (c < 0) return out;
    let prev = -1; const start = c;
    do { out.push(c); let nx = -1; for (let d = 0; d < 4; d++) { const e = P.ce[c * 4 + d]; if (e < 0 || st.m[e] !== 1) continue; const o = P.ends[e * 2] === c ? P.ends[e * 2 + 1] : P.ends[e * 2]; if (o !== prev) { nx = o; break; } } prev = c; c = nx; } while (c >= 0 && c !== start && out.length <= P.N);
    return out;
  }
  function win() {
    cleared = true; pen = null; hintFx = null;
    const ord = loopOrder(), at = new Array(P.N).fill(null), step = clamp(1400 / Math.max(1, ord.length), 18, 70); let last = 0;
    ord.forEach((c, k) => { at[c] = k * step; last = k * step; });
    clearFx = { t0: now() + 120, at, dur: last + 1800 };
    const P0 = P, st0 = st; setTimeout(() => { if (P === P0 && st === st0 && cleared && opts.onDone) opts.onDone(); }, Math.min(1000, 360 + last * .45));
    try { const S = SND(); if (S && S.clear) S.clear(P.pearls.length); } catch (e) {}
    fx.push({ t0: now() + 120, dur: last + 700, draw: f => { const k = f * (ord.length + 6) - 3; for (let j = -3; j <= 0; j++) { const idx = Math.floor(k) + j; if (idx < 0 || idx >= ord.length) continue; const [x, y] = cxy(ord[idx]), a = (1 + j / 4) * .55;
      g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(x, y, 0, x, y, cell * .55); rg.addColorStop(0, `rgba(255,246,210,${a})`); rg.addColorStop(1, 'rgba(255,246,210,0)'); g.fillStyle = rg; g.fillRect(x - cell, y - cell, cell * 2, cell * 2); } } });
    P.pearls.forEach(i => { const d = at[i]; if (d == null) return; const [x, y] = cxy(i); setTimeout(() => { if (P !== P0 || !cleared) return; sparkle(x, y, 7, ['#fffaf0', '#ffe9b0', '#ffffff', '#d9f0ff'], 1.1); kick(); }, 160 + d); });
    hap([14, 50, 22, 50, 40]);
    kick();
  }

  // ---------------------------------------------------------- input
  const loc = ev => { const R0 = cv.getBoundingClientRect(); return [ev.clientX - R0.left, ev.clientY - R0.top]; };
  function cellAt(x, y) { const u = Math.floor((x - ox) / cell), v = Math.floor((y - oy) / cell); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1; return v * P.n + u; }
  // the gap nearest a point (the edge between two cells), or -1 when the point sits on a cell's centre
  function edgeAt(x, y) {
    const fx0 = (x - ox) / cell, fy0 = (y - oy) / cell, u = Math.floor(fx0), v = Math.floor(fy0); if (u < 0 || v < 0 || u >= P.n || v >= P.n) return -1;
    const dx = fx0 - u - .5, dy = fy0 - v - .5; if (Math.max(Math.abs(dx), Math.abs(dy)) < .2) return -1;
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    return P.ce[(v * P.n + u) * 4 + d];
  }
  const edgeBetween = (a, b) => { for (let d = 0; d < 4; d++) { const e = P.ce[a * 4 + d]; if (e >= 0 && (P.ends[e * 2] === b || P.ends[e * 2 + 1] === b)) return e; } return -1; };
  function down(x, y, id, btn) {
    if (!P || cleared) return;
    if (hintFx && hintFx.kind === 'wrong') hintFx = null;
    const i = cellAt(x, y); if (i < 0) return;
    if (btn === 2) { const e = edgeAt(x, y); if (e >= 0 && !P.block[e]) put(e, st.m[e] === 2 ? 0 : 2, 'cross'); return; }
    pen = { i, x0: x, y0: y, drag: false, done: [], mode: 0, id };
  }
  // one step of a drag from cell a to its neighbour b: the cord drawn (or, when the drag began on a cord, taken up)
  function stepTo(a, b) {
    const e = edgeBetween(a, b); if (e < 0 || P.block[e]) { if (b >= 0 && P.hole[b]) { flash.set('c' + b, { t0: now(), i: b }); kick(); } return false; }
    if (!pen.mode) pen.mode = st.m[e] === 1 ? 2 : 1;
    const v = st.m[e], to = pen.mode === 1 ? 1 : (v === 1 ? 0 : v); if (to === v) return true;
    if (pen.done.findIndex(d => d[0] === e) < 0) pen.done.push([e, v]);
    st.m[e] = to; anim.set(e, { t0: now(), dur: 150, v0: v, v1: to, from: a });
    const S = SND(); if (to === 1) { if (S && S.plank) S.plank(lines(), P.cells); hap(3); } else if (S && S.unplank) S.unplank(lines(), P.cells);
    chk = PE.check(P, st); kick(); return true;
  }
  function move(x, y) {
    if (!pen) return;
    if (!pen.drag) { if (Math.hypot(x - pen.x0, y - pen.y0) < Math.max(8, cell * .32)) return; pen.drag = true; hintFx = null; }
    const [x0, y0] = pen.last || [pen.x0, pen.y0], d = Math.hypot(x - x0, y - y0), steps = Math.max(1, Math.ceil(d / (cell * .25)));
    for (let s = 1; s <= steps; s++) {
      const px = x0 + (x - x0) * s / steps, py = y0 + (y - y0) * s / steps, c = cellAt(px, py);
      if (c < 0 || c === pen.i) continue;
      const u = (px - ox) / cell - (c % P.n) - .5, v = (py - oy) / cell - ((c / P.n) | 0) - .5; if (Math.max(Math.abs(u), Math.abs(v)) > .42) continue;
      const ax = pen.i % P.n, ay = (pen.i / P.n) | 0, bx = c % P.n, by = (c / P.n) | 0;
      if (Math.abs(ax - bx) + Math.abs(ay - by) === 1) { stepTo(pen.i, c); pen.i = c; }
      else if (Math.abs(ax - bx) === 1 && Math.abs(ay - by) === 1) { const mid = Math.abs(u) > Math.abs(v) ? ay * P.n + bx : by * P.n + ax; stepTo(pen.i, mid); stepTo(mid, c); pen.i = c; }
      else pen.i = c;
    }
    pen.last = [x, y];
  }
  function endDrag(p0) { if (p0.done.length) { st.hist.push(p0.done.slice()); afterChange(p0.done.map(d => d[0]), 'drag'); } else kick(); }
  function up() {
    if (!pen) return; const p0 = pen; pen = null;
    if (p0.drag) { endDrag(p0); return; }
    const e = edgeAt(p0.x0, p0.y0); if (e < 0) return;
    if (P.block[e]) { flash.set('e' + e, { t0: now(), e }); kick(); return; }
    const v = st.m[e], to = opts.tapLine && opts.tapLine() ? [1, 2, 0][v] : [2, 0, 0][v];
    put(e, to, 'tap');
  }
  const onDown = ev => { if (ev.button > 0 && ev.button !== 2) return; if (opts.passive) return; ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {} const [x, y] = loc(ev); down(x, y, ev.pointerId, ev.button); };
  const onMove = ev => { if (!pen) return; const [x, y] = loc(ev); move(x, y); };
  const onUp = () => up();
  const onCancel = () => { if (pen && pen.drag) endDrag(pen); pen = null; kick(); };
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onCancel);
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(layout, 40); }); ro.observe(cv); }

  return {
    load(p, s) { P = p; st = s || PE.newState(P); cleared = false; pen = null; hintFx = null; clearFx = null; anim.clear(); fx.length = 0; flash.clear(); chk = PE.check(P, st); layout(); },
    reset() { if (!P) return; const had = []; for (let e = 0; e < P.E; e++) if (st.m[e]) had.push(e); had.forEach((e, k) => anim.set(e, { t0: now() + k * 4, dur: 200, v0: st.m[e], v1: 0 }));
      st.m.fill(0); st.hist.length = 0; cleared = false; clearFx = null; hintFx = null; chk = PE.check(P, st);
      const S = SND(); if (S && S.unplank && had.length) S.unplank(0, P.cells); if (opts.onMove) opts.onMove(st, { type: 'reset' }); kick(); },
    undo() { if (!P || cleared) return false; const h = PE.undo(P, st); if (!h) return false; hintFx = null;
      h.forEach(([e, v0]) => anim.set(e, { t0: now(), dur: 160, v0: -1, v1: -1 }));
      const S = SND(); if (S && S.unplank) S.unplank(lines(), P.cells); chk = PE.check(P, st);
      if (opts.onMove) opts.onMove(st, { type: 'back', cells: h.map(x => x[0]) }); kick(); return true; },
    showHint(h) { if (!h || !P) return;
      if (h.kind === 'wrong') { flash.set('e' + h.i, { t0: now(), e: h.i }); setTimeout(() => { if (P) { flash.set('e' + h.i, { t0: now(), e: h.i }); kick(); } }, 720); hintFx = { kind: 'wrong', i: h.i }; }
      else if (h.kind === 'step') hintFx = { kind: 'step', i: h.i, v: h.v, cells: h.cells || [] };
      const S = SND(); if (S && S.hint) S.hint(); kick(); },
    clearHint() { hintFx = null; kick(); },
    setTheme(k) { T = SCENES[k] || SCENES.rose; layout(); },
    setPalette() {}, resize: layout,
    frameFor(p, aw, ah, cap, top) { top = top || 0; const c = fitCell(p, aw, ah - top, cap); fixCap = cap; fixTop = top; fixOn = true;
      const w = Math.floor(c * (p.n + BM)) + 4; return { tr: false, cell: c, w, h: w + top }; },
    unframe() { fixCap = 0; fixTop = 0; fixOn = false; },
    destroy() { if (ro) ro.disconnect(); wcv.remove(); cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onCancel); P = null; },
    set(e, v) { return put(e, v, 'auto'); },
    select() {},
    hintAt(e, v, cells) { hintFx = e < 0 ? null : { kind: 'step', i: e, v: v || 1, cells: cells || [] }; kick(); },
    synth(type, x, y) { if (type === 'down') down(x, y, -1, 0); else if (type === 'move') move(x, y); else up(); },
    get state() { return st; }, get puzzle() { return P; }, get penActive() { return !!pen; }, get cleared() { return cleared; }, get turned() { return false; },
    localXY: i => cxy(i), nodeXY: i => { const R0 = cv.getBoundingClientRect(), [x, y] = cxy(i); return [R0.left + x, R0.top + y]; },
    edgeXY: e => { const R0 = cv.getBoundingClientRect(), [x, y] = exy(e); return [R0.left + x, R0.top + y]; },
    get metrics() { return { cell, r: cell * .4, ox, oy, gut: 0, tr: false, layouts: layout.n | 0, draws: draw.n | 0, drawMs: draw.ms, raf, anim: [...anim.entries()] }; },
  };
}

// ------------------------------------------------------------------ a small still picture (lists, cards): the tray, its pearls, part of the loop
// o: { sol (edge → 1), ink: 0..1 (how much of the loop to show), at: { x, y, w, h, d } (a box of a shared canvas), pad, clear }
function thumb(cv, P, scene, o) {
  o = o || {}; const T = SCENES[scene] || SCENES.rose;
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
  const c = room / (P.n + .6), x0 = (w - c * P.n) / 2, y0 = (h - c * P.n) / 2;
  if (!(c > .8)) { g.restore(); return; }
  paintTray(g, P, T, x0, y0, c, seedOf(P), { mini: c < 14 });
  let sol = o.sol || null; if (!sol && o.ink) { if (!P._sol) P._sol = PE.solve(P); sol = P._sol; }
  const ink = o.ink == null ? 1 : o.ink, cxy = i => [x0 + (i % P.n + .5) * c, y0 + ((i / P.n | 0) + .5) * c];
  if (sol && ink > 0) {
    const m0 = Int8Array.from(sol), ord = []; let s0 = -1; for (let i = 0; i < P.N; i++) if (PE.degOf(P, m0, i)[0] === 2) { s0 = i; break; }
    if (s0 >= 0) { let cur = s0, prev = -1; do { ord.push(cur); let nx = -1; for (let k = 0; k < 4; k++) { const e = P.ce[cur * 4 + k]; if (e < 0 || m0[e] !== 1) continue; const ot = P.ends[e * 2] === cur ? P.ends[e * 2 + 1] : P.ends[e * 2]; if (ot !== prev) { nx = ot; break; } } prev = cur; cur = nx; } while (cur >= 0 && cur !== s0 && ord.length <= P.N); }
    const m = Math.round(ord.length * ink), segs = [];
    for (let k = 0; k < m; k++) { if (k + 1 >= ord.length && ink < 1) break; const a = cxy(ord[k]), b = cxy(ord[(k + 1) % ord.length]); segs.push([a[0], a[1], b[0], b[1]]); }
    drawCord(g, T, segs, Math.max(1.2, c * .17));
  }
  const dp = o.at ? o.at.d : d;
  for (const i of P.pearls) { const [x, y] = cxy(i); if (c >= 8) drawPearl(g, P.pearl[i], x, y, c * .33, dp, {}); else { g.fillStyle = P.pearl[i] === 1 ? '#fbf6ee' : P.pearl[i] === 2 ? '#22262e' : '#9a9ca6'; g.beginPath(); g.arc(x, y, Math.max(1, c * .34), 0, 7); g.fill(); } }
  g.restore();
}

const PALETTES = SC_ORDER.map(k => ({ k }));
const palOfStage = g => SC_ORDER.indexOf(sceneOf(g));
const palOfDaily = (d, k) => { let h = 7; for (const c of d + k) h = (h * 31 + c.charCodeAt(0)) % 100003; return h % SC_ORDER.length; };
function stops(_, k) { const C = colOf[SC_ORDER[(k | 0) % SC_ORDER.length]]; return [C.vel, C.wood, C.cord, mix(C.vel, [255, 255, 255], .5)]; }
function journey(_, k) { const S = stops(_, k), out = []; for (let i = 0; i <= 64; i++) { const f = i / 64 * 3, j = Math.min(2, Math.floor(f)); out.push(mix(S[j], S[j + 1], f - j)); } return out; }
window.PearlBoard = { create, thumb, SCENES, SC_ORDER, sceneOf, paintTray, drawPearl, drawCross, drawCord, PALETTES, palOfStage, palOfDaily, stops, journey };
})();
