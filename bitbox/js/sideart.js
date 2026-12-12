/* BITBOX — a small kit for the cabinets' side art (window.BBArt): print textures and patterns the games' side panels are
   painted with (games/<id>/cab/cabinet.js side()). Each side is a tall poster of its own (こあ 2026-12-11「一個一個にコレクテ
   ィブ性を感じられるくらいのアート性高いもの」); these are only the brushes. Everything is drawn on a 2D canvas at the
   sheet's size, so it stays sharp however large the sheet is. claude/bitbox-spec.md §3. */
(function () {
'use strict';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const A = {
  rnd,
  // a linear gradient top to bottom (stops: [[t, colour], …]) over the box
  vgrad(g, x, y, w, h, stops) { const gr = g.createLinearGradient(0, y, 0, y + h); for (const [t, c] of stops) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(x, y, w, h); },
  // a soft round glow
  glow(g, cx, cy, r, col, a = 1) {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.restore();
  },
  // rays from a point (a sunburst), alternate wedges
  rays(g, cx, cy, n, r, col, a = 1, rot = 0) {
    g.save(); g.globalAlpha = a; g.fillStyle = col;
    for (let i = 0; i < n; i++) { const a0 = rot + i * Math.PI * 2 / n, a1 = a0 + Math.PI / n; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); g.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r); g.closePath(); g.fill(); }
    g.restore();
  },
  // print halftone: dots on a 45° grid, their size following f(x, y) in 0..1
  halftone(g, x, y, w, h, step, col, f) {
    g.save(); g.fillStyle = col; g.beginPath();
    for (let j = 0, yy = y; yy < y + h + step; j++, yy += step * 0.5) for (let xx = x + (j % 2) * step * 0.5; xx < x + w + step; xx += step) {
      const k = f(xx, yy); if (k <= 0.02) continue; const r = Math.min(0.62, k * 0.62) * step; g.moveTo(xx + r, yy); g.arc(xx, yy, r, 0, Math.PI * 2);
    }
    g.fill(); g.restore();
  },
  // paper/ink grain over everything
  grain(g, w, h, n, a, seed = 3) { const r = rnd(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r()); } },
  stars(g, x, y, w, h, n, seed, col = '#fff') {
    const r = rnd(seed); g.save(); g.fillStyle = col;
    for (let i = 0; i < n; i++) { const sx = x + r() * w, sy = y + r() * h, s = r(); g.globalAlpha = 0.3 + s * 0.7; if (s > 0.93) A.twinkle(g, sx, sy, 3 + s * 6, col); else { g.beginPath(); g.arc(sx, sy, 0.6 + s * 1.6, 0, 7); g.fill(); } }
    g.restore();
  },
  // a four-pointed sparkle
  twinkle(g, x, y, r, col) {
    g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore();
  },
  // seigaiha (blue-sea waves): rows of nested arcs, each ring a colour of rings[]
  seigaiha(g, x, y, w, h, r, rings, line) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let row = 0, yy = y + h + r; yy > y - r; row++, yy -= r * 0.5) for (let xx = x - r + (row % 2) * r; xx < x + w + r; xx += r * 2) {
      for (let i = 0; i < rings.length; i++) { const rr = r * (1 - i / rings.length); g.beginPath(); g.arc(xx, yy, rr, Math.PI, 0); g.closePath(); g.fillStyle = rings[i]; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = r * 0.04; g.stroke(); } }
    }
    g.restore();
  },
  // a stylised cloud band (suyari-gasumi): a long rounded bar with scalloped ends, flat fill and an ink line
  kumo(g, x, y, w, h, fill, line, lw) {
    g.save(); g.beginPath();
    const r = h / 2; g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x + r, y + h); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
    g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = lw || h * 0.08; g.stroke(); }
    // the swirls inside the ends
    if (line) { g.lineWidth = (lw || h * 0.08) * 0.8; for (const cx of [x + r, x + w - r]) { g.beginPath(); g.arc(cx, y + r, r * 0.55, 0, Math.PI * 1.5); g.stroke(); } }
    g.restore();
  },
  // a lobed cloud (zuiun): bumps along the top over a flat rounded base; an ink rim, a gradient fill, a curl in a few lobes
  cloud(g, x, y, w, h, fill, ink, seed = 1, lw) {
    const r = rnd(seed), n = Math.max(2, Math.round(w / (h * 0.85))), L = [];
    for (let i = 0; i < n; i++) L.push([x + h * 0.45 + (w - h * 0.9) * (n === 1 ? 0.5 : i / (n - 1)), y + h * (0.42 + r() * 0.12), h * (0.42 + r() * 0.2)]);
    lw = lw || h * 0.09;
    const shape = (e) => { g.beginPath(); for (const [cx, cy, rr] of L) { g.moveTo(cx + rr + e, cy); g.arc(cx, cy, rr + e, 0, Math.PI * 2); }
      const by = y + h * 0.5, bh = h * 0.5, br = bh * 0.5; g.moveTo(x + br - e, by - e); g.roundRect ? g.roundRect(x - e, by - e, w + 2 * e, bh + 2 * e, br + e) : g.rect(x - e, by - e, w + 2 * e, bh + 2 * e); };
    g.save();
    if (ink) { g.fillStyle = ink; shape(lw); g.fill(); }
    const gr = g.createLinearGradient(0, y, 0, y + h); (Array.isArray(fill) ? fill : [fill, fill]).forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c)); g.fillStyle = gr; shape(0); g.fill();
    if (ink) { g.strokeStyle = ink; g.lineWidth = lw * 0.7; g.lineCap = 'round'; L.forEach(([cx, cy, rr], i) => { if (i % 2) return; g.beginPath(); g.arc(cx, cy + rr * 0.1, rr * 0.5, Math.PI * 0.9, Math.PI * 2.3); g.stroke(); }); }
    g.restore();
  },
  // speed lines toward a vanishing point
  speed(g, cx, cy, n, r0, r1, col, a, seed) {
    const r = rnd(seed); g.save(); g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const an = r() * Math.PI * 2, w = 1 + r() * 3, k0 = r0 * (0.8 + r() * 0.6); g.globalAlpha = a * (0.4 + r() * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(cx + Math.cos(an) * k0, cy + Math.sin(an) * k0); g.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); g.stroke(); }
    g.restore();
  },
  // draw an image as one flat colour (a silhouette), by its height, centred at (cx, cy)
  tint(g, img, cx, cy, h, col, o = {}) {
    if (!img) return; const w = h * img.width / img.height, c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
    const cg = c.getContext('2d'); cg.drawImage(img, 0, 0, c.width, c.height); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = col; cg.fillRect(0, 0, c.width, c.height);
    g.save(); g.translate(cx, cy); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha; g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
  },
  // where a title can stand on the side: the span the cabinet leaves showing on every row from y0 to y1 (safe: side()'s
  // 5th argument, see cabinet3d.js sideSafe), less pad of the art's width each side. Without safe (a preview) the whole
  // width. → { cx, w }: centre the title on cx and keep it within w (こあ 2026-12-12「ロゴが全部見えるように」)
  fit(safe, w, y0, y1, pad = 0.015) {
    const b = safe ? safe.box(y0, y1) : { x0: 0, x1: w }, p = w * pad;
    return { cx: (b.x0 + b.x1) / 2, w: Math.max(0, b.x1 - b.x0 - 2 * p), x0: b.x0 + p, x1: b.x1 - p };
  },
  // a soft dark edge round the sheet
  vignette(g, w, h, a) { const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, w, h); },
  // the side's collector's plate: a small enamelled badge with the cabinet's number in the series
  plate(g, x, y, s, no, title, col, ink) {
    g.save(); g.translate(x, y);
    const w = s * 3.2, h = s;
    g.fillStyle = ink; g.beginPath(); g.roundRect ? g.roundRect(-w / 2, -h / 2, w, h, h * 0.22) : g.rect(-w / 2, -h / 2, w, h); g.fill();
    g.strokeStyle = col; g.lineWidth = s * 0.06; g.beginPath(); g.roundRect ? g.roundRect(-w / 2 + s * 0.08, -h / 2 + s * 0.08, w - s * 0.16, h - s * 0.16, h * 0.16) : g.rect(-w / 2, -h / 2, w, h); g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${s * 0.2}px system-ui,sans-serif`; g.fillText('BITBOX ARCADE', 0, -h * 0.24);
    g.font = `900 ${s * 0.42}px system-ui,sans-serif`; g.fillText('No.' + String(no).padStart(2, '0'), 0, h * 0.1);
    g.font = `700 ${s * 0.15}px system-ui,sans-serif`; g.fillText(title, 0, h * 0.36);
    g.restore();
  },
};
window.BBArt = A;
})();
