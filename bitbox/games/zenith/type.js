/* ZENITH GP — its own lettering (claude/bitbox-zenith-spec.md §5「文字」).
   Not the arcade dot font: a squared, chamfered techno face drawn as strokes on a 4×6 grid, sheared into italics and
   stroked with antialiasing at any size, so the HUD, the menus and the logo read like the clean racing graphics of a
   late-90s board rather than a 16-bit sprite font. Each glyph: [width, ...polylines], a polyline a flat list x,y,x,y….
   text(g, str, x, y, size, fill, o): size = the height of a capital in screen px; fill = a colour or a list of colours
   (top → bottom); o.a = 'l' | 'c' | 'r', o.wt = stroke weight (× size/6), o.it = slant, o.sh = a shadow colour (false =
   none), o.glow = a halo colour, o.sp = extra spacing. */
(function () {
'use strict';
const C = 1;   // chamfer
const GL = {
  '0': [4, [C, 0, 4 - C, 0, 4, C, 4, 6 - C, 4 - C, 6, C, 6, 0, 6 - C, 0, C, C, 0]],
  '1': [2.2, [0, 1.2, 1.4, 0, 1.4, 6]],
  '2': [4, [0, C, C, 0, 4 - C, 0, 4, C, 4, 2.3, 0, 5.2, 0, 6, 4, 6]],
  '3': [4, [0, C, C, 0, 4 - C, 0, 4, C, 4, 2.1, 3.1, 3, 1.4, 3], [3.1, 3, 4, 3.9, 4, 6 - C, 4 - C, 6, C, 6, 0, 6 - C]],
  '4': [4, [3, 6, 3, 0, 0, 4, 4, 4]],
  '5': [4, [4, 0, 0, 0, 0, 2.7, 4 - C, 2.7, 4, 3.7, 4, 6 - C, 4 - C, 6, 0, 6]],
  '6': [4, [4 - 0.4, 0, C, 0, 0, C, 0, 6 - C, C, 6, 4 - C, 6, 4, 6 - C, 4, 3.7, 4 - C, 2.7, 0, 2.7]],
  '7': [4, [0, 0, 4, 0, 4, 1, 1.4, 6]],
  '8': [4, [C, 0, 4 - C, 0, 4, C, 4, 2.1, 3.1, 3, 0.9, 3, 0, 2.1, 0, C, C, 0], [0.9, 3, 0, 3.9, 0, 6 - C, C, 6, 4 - C, 6, 4, 6 - C, 4, 3.9, 3.1, 3]],
  '9': [4, [4, 3.3, C, 3.3, 0, 2.3, 0, C, C, 0, 4 - C, 0, 4, C, 4, 6 - C, 4 - C, 6, 0.4, 6]],
  A: [4, [0, 6, 0, C, C, 0, 4 - C, 0, 4, C, 4, 6], [0, 3.4, 4, 3.4]],
  B: [4, [0, 0, 4 - C, 0, 4, C, 4, 2.1, 3.1, 3, 0, 3], [3.1, 3, 4, 3.9, 4, 6 - C, 4 - C, 6, 0, 6, 0, 0]],
  C: [4, [4, 0, C, 0, 0, C, 0, 6 - C, C, 6, 4, 6]],
  D: [4, [0, 0, 4 - C, 0, 4, C, 4, 6 - C, 4 - C, 6, 0, 6, 0, 0]],
  E: [3.8, [3.8, 0, 0, 0, 0, 6, 3.8, 6], [0, 3, 2.9, 3]],
  F: [3.8, [3.8, 0, 0, 0, 0, 6], [0, 3, 2.9, 3]],
  G: [4, [4, C, 4 - C, 0, C, 0, 0, C, 0, 6 - C, C, 6, 4, 6, 4, 3.2, 2.2, 3.2]],
  H: [4, [0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [0, [0, 0, 0, 6]],
  J: [3.6, [3.6, 0, 3.6, 6 - C, 3.6 - C, 6, C, 6, 0, 6 - C]],
  K: [4, [0, 0, 0, 6], [4, 0, 1.3, 3, 0, 3], [1.3, 3, 4, 6]],
  L: [3.6, [0, 0, 0, 6, 3.6, 6]],
  M: [4.8, [0, 6, 0, 0, 2.4, 2.8, 4.8, 0, 4.8, 6]],
  N: [4, [0, 6, 0, 0, 4, 6, 4, 0]],
  O: [4, [C, 0, 4 - C, 0, 4, C, 4, 6 - C, 4 - C, 6, C, 6, 0, 6 - C, 0, C, C, 0]],
  P: [4, [0, 6, 0, 0, 4 - C, 0, 4, C, 4, 2.4, 3, 3.4, 0, 3.4]],
  Q: [4, [C, 0, 4 - C, 0, 4, C, 4, 6 - C, 4 - C, 6, C, 6, 0, 6 - C, 0, C, C, 0], [2.4, 4.4, 4.2, 6.2]],
  R: [4, [0, 6, 0, 0, 4 - C, 0, 4, C, 4, 2.4, 3, 3.4, 0, 3.4], [2.2, 3.4, 4, 6]],
  S: [4, [4, 0, C, 0, 0, C, 0, 2.1, 0.9, 3, 3.1, 3, 4, 3.9, 4, 6 - C, 4 - C, 6, 0, 6]],
  T: [4, [0, 0, 4, 0], [2, 0, 2, 6]],
  U: [4, [0, 0, 0, 6 - C, C, 6, 4 - C, 6, 4, 6 - C, 4, 0]],
  V: [4, [0, 0, 0, 3.4, 2, 6, 4, 3.4, 4, 0]],
  W: [4.8, [0, 0, 0, 6, 2.4, 3.4, 4.8, 6, 4.8, 0]],
  X: [4, [0, 0, 4, 6], [4, 0, 0, 6]],
  Y: [4, [0, 0, 2, 3, 4, 0], [2, 3, 2, 6]],
  Z: [4, [0, 0, 4, 0, 0, 6, 4, 6]],
  x: [3, [0, 2.4, 3, 6], [3, 2.4, 0, 6]],
  '.': [0, [0, 5.5, 0, 6]],
  ',': [0.5, [0.5, 5.4, 0, 6.6]],
  ':': [0, [0, 1.6, 0, 2.2], [0, 4.8, 0, 5.4]],
  "'": [0, [0, 0, 0, 1.8]],
  '"': [1.2, [0, 0, 0, 1.8], [1.2, 0, 1.2, 1.8]],
  '/': [3, [3, 0, 0, 6]],
  '-': [2.6, [0, 3, 2.6, 3]],
  '+': [3, [0, 3, 3, 3], [1.5, 1.5, 1.5, 4.5]],
  '!': [0, [0, 0, 0, 4], [0, 5.5, 0, 6]],
  '?': [4, [0, C, C, 0, 4 - C, 0, 4, C, 4, 2, 2, 3.6, 2, 4.2], [2, 5.5, 2, 6]],
  '%': [4, [4, 0, 0, 6], [0, 0, 0, 1.2], [4, 4.8, 4, 6]],
  '>': [3, [0, 0, 3, 3, 0, 6]],
  '<': [3, [3, 0, 0, 3, 3, 6]],
  '(': [1.2, [1.2, 0, 0, 1.5, 0, 4.5, 1.2, 6]],
  ')': [1.2, [0, 0, 1.2, 1.5, 1.2, 4.5, 0, 6]],
  '_': [4, [0, 6, 4, 6]],
  '©': [5.2, [1.3, 0, 3.9, 0, 5.2, 1.3, 5.2, 4.7, 3.9, 6, 1.3, 6, 0, 4.7, 0, 1.3, 1.3, 0], [3.5, 1.9, 1.9, 1.9, 1.6, 2.2, 1.6, 3.8, 1.9, 4.1, 3.5, 4.1]],
  '★': [4.4, [2.2, 0, 2.9, 2.2, 4.4, 2.2, 3.2, 3.6, 3.7, 6, 2.2, 4.6, 0.7, 6, 1.2, 3.6, 0, 2.2, 1.5, 2.2, 2.2, 0]],
  '♥': [4, [2, 6, 0, 3, 0, 1, 1, 0, 2, 1, 3, 0, 4, 1, 4, 3, 2, 6]],
  '↑': [3, [1.5, 6, 1.5, 0], [0, 1.6, 1.5, 0, 3, 1.6]],
  '↓': [3, [1.5, 0, 1.5, 6], [0, 4.4, 1.5, 6, 3, 4.4]],
  '←': [4, [4, 3, 0, 3], [1.6, 1.4, 0, 3, 1.6, 4.6]],
  '→': [4, [0, 3, 4, 3], [2.4, 1.4, 4, 3, 2.4, 4.6]],
};
const GAP = 1.7;
function adv(ch, k, sp) { const q = GL[ch] || GL[ch.toUpperCase()]; return ch === ' ' ? 3 * k + sp : ((q ? q[0] : 4) + GAP) * k + sp; }
function width(str, size, o) { const k = size / 6, sp = (o && o.sp) || 0; let w = 0; for (const ch of String(str)) w += adv(ch, k, sp); return Math.max(0, w - GAP * k - sp); }
function path(g, str, x, y, k, it, sp) {
  g.beginPath();
  for (const ch of String(str)) {
    const q = GL[ch] || GL[ch.toUpperCase()];
    if (q) for (let p = 1; p < q.length; p++) {
      const L = q[p];
      for (let j = 0; j < L.length; j += 2) { const yy = L[j + 1], px = x + L[j] * k + (6 - yy) * k * it, py = y + yy * k; j ? g.lineTo(px, py) : g.moveTo(px, py); }
    }
    x += adv(ch, k, sp);
  }
}
const GR = {};
function fillOf(g, fill, y, size) {
  if (!Array.isArray(fill)) return fill;
  const key = fill.join() + '|' + Math.round(y * 2) + '|' + size;
  let q = GR[key];
  if (!q) {
    q = g.createLinearGradient(0, y - size * 0.1, 0, y + size * 1.1);
    fill.forEach((c, i) => q.addColorStop(i / Math.max(1, fill.length - 1), c));
    if (Object.keys(GR).length > 400) for (const k in GR) delete GR[k];
    GR[key] = q;
  }
  return q;
}
function text(g, str, x, y, size, fill, o) {
  o = o || {};
  str = String(str);
  const k = size / 6, it = o.it == null ? 0.2 : o.it, sp = o.sp || 0, w = width(str, size, o);
  let x0 = o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x;
  x0 -= it * size * 0.5;
  const lw = Math.max(1, size * 0.17 * (o.wt || 1));
  g.save();
  g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'square'; g.lineWidth = lw;
  if (o.sh !== false) {
    // a dark cut under the letters (they sit on a moving 3D picture)
    path(g, str, x0 + Math.max(1, size * 0.08), y + Math.max(1, size * 0.1), k, it, sp);
    g.strokeStyle = o.sh || 'rgba(6,2,20,0.85)'; g.lineWidth = lw + (o.out || 1.2); g.stroke(); g.lineWidth = lw;
  }
  path(g, str, x0, y, k, it, sp);
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.gb || Math.max(3, size * 0.6); }
  g.strokeStyle = fillOf(g, fill, y, size); g.stroke();
  g.restore();
  return w;
}
window.ZenithType = { text, width, GL };
})();
