/* PANCAKE TOWER (パンケーキ・タワー) — the palette and the pictures, made once at load. claude/bitbox-pancake-spec.md §5.
   A 640×480 board in 15-bit colour (32,768 colours, like the high-end sprite-scaling boards): the pictures keep the
   PP colours below as their inks (batter and crust, butter, syrup, berries, mint, cream, chrome), and light and shade
   are painted over them (gradients, glows, beams) and worked in from each figure's shape (shade(): a rounded form lit
   from the upper left, highlight lines on the colour edges), with a dark 1-dot outline round every figure.
   Every picture is drawn once with canvas paths, then finished: alpha cut hard, shaded, every dot to 15 bits, the
   outline added. The game scales them in flight like a sprite-scaling board (nearest neighbour), and keeps the
   layers of the tower baked per size (layer()).
   window.PancakeArt. */
(function () {
'use strict';
const cv = BB.cv;

/* ---------------- the palette ---------------- */
const PP = {
  ink: '#1e1222', ink2: '#2f1d2e', ink3: '#46293c',
  // batter: the crust, the crumb, the fluffy edge
  pc0: '#4e220e', pc1: '#7e3c14', pc2: '#b2601e', pc3: '#d88a36', pc4: '#efb45c', pc5: '#fcd890', pc6: '#fff0c6',
  // burnt
  bu0: '#120c0c', bu1: '#28201e', bu2: '#433630', bu3: '#665448',
  // butter, syrup
  bt1: '#e8c440', bt2: '#fbe478', bt3: '#fff8cc',
  sy0: '#4a1806', sy1: '#7e300a', sy2: '#b85a14', sy3: '#e8922c', sy4: '#ffc66a',
  // strawberry and every red
  rd0: '#5e0a1c', rd1: '#a01a2e', rd2: '#dc3446', rd3: '#ff6e72', rd4: '#ffb8b0',
  // leaves, matcha
  gr0: '#14321c', gr1: '#245a28', gr2: '#3f8a36', gr3: '#7cc246', gr4: '#c4ea7c',
  // berries, evening blue
  bl0: '#16163e', bl1: '#262e78', bl2: '#4256b8', bl3: '#7c9aea', bl4: '#c2d6ff',
  // cream and white
  wh0: '#bdb09c', wh1: '#e2d6c2', wh2: '#fff5e6', white: '#ffffff',
  // banana
  yl1: '#dca21a', yl2: '#fcd040', yl3: '#fff094',
  // mint (Pom's dress, the diner tiles)
  mn0: '#0c4442', mn1: '#16726a', mn2: '#2eaa98', mn3: '#74dcc6', mn4: '#c6fcec',
  // pink (Pom's hair, the awnings)
  pk0: '#621640', pk1: '#a8346a', pk2: '#e4649c', pk3: '#ffa2c4', pk4: '#ffd6e6',
  // skin
  sk0: '#84463a', sk1: '#cc8466', sk2: '#f2b894', sk3: '#ffdac2',
  // fur and wood
  br0: '#2a1810', br1: '#4a2c1a', br2: '#764828', br3: '#a46e3c', br4: '#d29e5e', br5: '#f0c88c',
  // chrome (the plate, the griddle)
  mt0: '#262a3a', mt1: '#505872', mt2: '#8690aa', mt3: '#c0c8da', mt4: '#eef2fe',
  // gold
  gd0: '#744406', gd1: '#bc7c14', gd2: '#eeb42c', gd3: '#ffe076', gd4: '#fff6c2',
  // the Baron's violet, the carnival night
  pu0: '#1a0c2a', pu1: '#341a50', pu2: '#5a2c7c', pu3: '#8650a8', pu4: '#b884d4',
  // sky
  sb0: '#1c4686', sb1: '#3674bc', sb2: '#66aae6', sb3: '#a6d6fe', sb4: '#def2ff',
  // sunset
  or0: '#74260e', or1: '#bc4616', or2: '#ee782e', or3: '#ffae5c', or4: '#ffd8a0',
  // stone
  gy0: '#28242e', gy1: '#48424e', gy2: '#6c6674', gy3: '#98929e', gy4: '#c6c0ca',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = c => (255 << 24 | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0))) >>> 0;
const P = {}; for (const k in PP) P[k] = hex(PP[k]);
const ALL = Object.values(PP);
const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// the palette's colours as BBCard fills (it looks colours up by key: the hex is its own key)
for (const h of ALL) if (!BB.RGB[h]) BB.RGB[h] = hex(h);

/* ---------------- dots from paths ---------------- */
// The board's colour: 15-bit RGB (32,768 colours, like the high-end sprite-scaling boards), so light and shade can be
// painted in (こあ 2026-12-16「AAAクオリティの書き込みで」: the first version snapped everything to 88 flat colours).
// finish(): alpha cut hard; on a figure (an outline asked) the light is worked in from its shape (shade()); every pixel
// to 15 bits (or, with pal, to the nearest colour of that list: the cards keep their flat print look); then the dark
// 1-dot outline round what is there.
const TOON = true;
const q5 = v => { v = v < 0 ? 0 : v > 255 ? 255 : v; return (Math.round(v * 31 / 255) * 255 / 31) | 0; };
// Light from the upper left on a figure, from its silhouette and its colour areas:
//  - the form: a rounded bevel from the outline inward (the depth grows with the figure), lit by a light up-left and in
//    front, so a figure reads as round, not cut from paper;
//  - the creases: a dot of light on the upper-left edge of each colour area and a dot of shade on its lower-right
//    (the hand-placed highlight lines of high-end pixel art), and a soft occlusion where an area meets a darker one;
//  - a cool rim on the lower right, a warm sheen on the upper left.
function shade(d, w, h, k) {
  const n = w * h, m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = d[i * 4 + 3] >= 128 ? 1 : 0;
  // chamfer distance to the outside
  const D = new Float32Array(n), BIG = 1e6;
  for (let i = 0; i < n; i++) D[i] = m[i] ? BIG : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m[i]) continue; let v = D[i];
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) v = 1;
    if (x > 0) v = Math.min(v, D[i - 1] + 1); if (y > 0) { v = Math.min(v, D[i - w] + 1); if (x > 0) v = Math.min(v, D[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, D[i - w + 1] + 1.414); }
    D[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!m[i]) continue; let v = D[i];
    if (x < w - 1) v = Math.min(v, D[i + 1] + 1); if (y < h - 1) { v = Math.min(v, D[i + w] + 1); if (x < w - 1) v = Math.min(v, D[i + w + 1] + 1.414); if (x > 0) v = Math.min(v, D[i + w - 1] + 1.414); }
    D[i] = v;
  }
  let mx = 0; for (let i = 0; i < n; i++) if (D[i] > mx) mx = D[i];
  const R = Math.max(2.5, Math.min(18, mx * 0.85)), Hh = new Float32Array(n);
  for (let i = 0; i < n; i++) if (m[i]) { const t = Math.min(1, D[i] / R); Hh[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * R * 0.9; }
  // smooth the bevel (two box passes), so the light's edge runs in clean curves, not chamfer steps
  for (let pass = 0; pass < 2; pass++) {
    const T2 = new Float32Array(n), rr = 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i]) continue; let a = 0, c = 0; for (let dx = -rr; dx <= rr; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; a += Hh[i + dx]; c++; } T2[i] = a / c; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i]) continue; let a = 0, c = 0; for (let dy = -rr; dy <= rr; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; a += T2[i + dy * w]; c++; } Hh[i] = a / c; }
  }
  const lx = -0.55, ly = -0.7, lz = 0.85, ll = Math.hypot(lx, ly, lz), Lx = lx / ll, Ly = ly / ll, Lz = lz / ll;
  const lum = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  const same = (i, j) => Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]) < 24;
  const out = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!m[i]) continue;
    const hl = x > 0 ? Hh[i - 1] : 0, hr = x < w - 1 ? Hh[i + 1] : 0, hu = y > 0 ? Hh[i - w] : 0, hd = y < h - 1 ? Hh[i + w] : 0;
    const nx = (hl - hr) * 0.5, ny = (hu - hd) * 0.5, nl = Math.hypot(nx, ny, 1);
    let f = ((nx * Lx + ny * Ly + Lz) / nl) / Lz;          // 1 on the flat, more toward the light, less away
    f = 1 + (f - 1) * 0.55 * k;
    // the creases between colour areas
    const L0 = lum(i);
    const up = y > 0 && m[i - w] && !same(i, i - w), lf = x > 0 && m[i - 1] && !same(i, i - 1);
    const dn = y < h - 1 && m[i + w] && !same(i, i + w), rt = x < w - 1 && m[i + 1] && !same(i, i + 1);
    if (!TOON) { if (up || lf) f += (L0 < 200 ? 0.1 : 0.04) * k; if (dn || rt) f -= 0.1 * k; }
    // occlusion next to a darker area just above (a hem, a brim, a layer over a layer)
    if (!TOON && y > 1 && m[i - w] && m[i - 2 * w] && !same(i, i - 2 * w) && lum(i - 2 * w) < L0 - 30) f -= 0.07 * k;
    out[i] = f;
  }
  if (TOON) {
    // the 2D look (こあ 2026-12-16「3D的なキャラビジュアルではなく、抜け感のある2Dイラスト風」): the form's light in
    // three flat steps, an anime cel: a lavender shade away from the light, a soft lift toward it, the colours airy
    for (let i = 0; i < n; i++) if (m[i]) {
      const f = out[i]; let r = d[i * 4], g2 = d[i * 4 + 1], b = d[i * 4 + 2];
      r = r * 0.9 + 26; g2 = g2 * 0.9 + 24; b = b * 0.9 + 28;
      if (f < 0.9) { r = r * 0.8 + 18; g2 = g2 * 0.76 + 14; b = b * 0.84 + 40; }
      else if (f > 1.14) { r = r * 0.82 + 46; g2 = g2 * 0.82 + 46; b = b * 0.82 + 46; }
      d[i * 4] = r; d[i * 4 + 1] = g2; d[i * 4 + 2] = b;
    }
    return;
  }
  for (let i = 0; i < n; i++) if (m[i]) {
    const f = out[i], x = i % w, y = (i / w) | 0;
    let r = d[i * 4] * f, g2 = d[i * 4 + 1] * f, b = d[i * 4 + 2] * f;
    // a warm sheen where the light falls full, a cool bounce on the lower right of the form
    if (f > 1.08) { const s = (f - 1.08) * 160 * k; r += s; g2 += s * 0.9; b += s * 0.6; }
    const edge = D[i] < 2.5 && ((x < w - 1 && !m[i + 1]) || (y < h - 1 && !m[i + w]));
    if (edge) { r = r * 0.86 + 18; g2 = g2 * 0.9 + 26; b = b * 0.92 + 46; }
    d[i * 4] = r; d[i * 4 + 1] = g2; d[i * 4 + 2] = b;
  }
}
function finish(c, pal, ol, ow, sh) {
  const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h);
  const out = new Uint32Array(w * h);
  // un-premultiply the soft edges first, so the shading sees the colours drawn
  const d = new Float32Array(im.data.length);
  for (let i = 0, n = w * h; i < n; i++) {
    const a = im.data[i * 4 + 3]; d[i * 4 + 3] = a; if (a < 128) continue;
    const k = a < 255 ? 255 / a : 1;
    d[i * 4] = im.data[i * 4] * k; d[i * 4 + 1] = im.data[i * 4 + 1] * k; d[i * 4 + 2] = im.data[i * 4 + 2] * k;
  }
  if (sh == null ? ow && !pal : sh) shade(d, w, h, typeof sh === 'number' ? sh : 1);
  if (pal) {
    const cols = pal.map(hex), cache = new Map();
    for (let i = 0, n = w * h; i < n; i++) {
      if (d[i * 4 + 3] < 128) continue;
      const r = Math.min(255, d[i * 4]), gg = Math.min(255, d[i * 4 + 1]), b = Math.min(255, d[i * 4 + 2]);
      const key = (r >> 2) << 12 | (gg >> 2) << 6 | (b >> 2);
      let k = cache.get(key);
      if (k == null) { let best = 1e9; k = 0; for (let j = 0; j < cols.length; j++) { const q = cols[j], e = (q[0] - r) ** 2 * 0.3 + (q[1] - gg) ** 2 * 0.59 + (q[2] - b) ** 2 * 0.11; if (e < best) { best = e; k = j; } } cache.set(key, k); }
      out[i] = pack(cols[k]);
    }
  } else {
    for (let i = 0, n = w * h; i < n; i++) if (d[i * 4 + 3] >= 128) out[i] = pack([q5(d[i * 4]), q5(d[i * 4 + 1]), q5(d[i * 4 + 2])]);
  }
  if (ow) {
    const o = pack(hex(ol || PP.ink)), src = out.slice();
    // the line: ink on the cards and the flat pictures; on the shaded figures in the 2D look a coloured line, the
    // colour it bounds taken darker and toward violet (a "colour trace", so the figure reads light and airy)
    const tr = !pal && (sh == null ? true : !!sh) && TOON;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      const nb = [x > 0 && src[i - 1], x < w - 1 && src[i + 1], y > 0 && src[i - w], y < h - 1 && src[i + w]].filter(Boolean);
      if (!nb.length) continue;
      if (!tr) { out[i] = o; continue; }
      let r = 0, gg = 0, b = 0; for (const v of nb) { r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; }
      r /= nb.length; gg /= nb.length; b /= nb.length;
      out[i] = pack([q5(r * 0.42 + 40), q5(gg * 0.36 + 22), q5(b * 0.44 + 62)]);
    }
  }
  return out;
}
function toCanvas(d, w, h) {
  const c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  new Uint32Array(im.data.buffer).set(d); g.putImageData(im, 0, 0); return c;
}
// draw fn(g) into a w×h canvas and return it finished (snapped, outlined): the usual way every picture is made
function bake(w, h, fn, o) {
  o = o || {};
  const c = cv(w, h), g = c.getContext('2d'); fn(g, w, h);
  return toCanvas(finish(c, o.pal, o.ol, o.ow == null ? 1 : o.ow, o.shade), w, h);
}
// a canvas flipped left to right
function flip(c) { const f = cv(c.width, c.height), g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; }

/* ---------------- drawing helpers (canvas paths) ---------------- */
const col = c => PP[c] || c;
const H = {
  fill(g, c) { g.fillStyle = col(c); g.fill(); },
  rect(g, x, y, w, h, c) { g.fillStyle = col(c); g.fillRect(x, y, w, h); },
  ell(g, x, y, rx, ry, c, rot) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); H.fill(g, c); },
  half(g, x, y, rx, ry, c, top) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, top ? Math.PI : 0, top ? Math.PI * 2 : Math.PI); g.closePath(); H.fill(g, c); },
  poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); H.fill(g, c); },
  line(g, pts, c, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); },
  curve(g, pts, c, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; g.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
    g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    g.strokeStyle = col(c); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  },
  // a closed blob through points (quadratic chain)
  blob(g, pts, c) {
    const n = pts.length / 2; g.beginPath();
    const mid = i => [(pts[(i * 2) % pts.length] + pts[((i + 1) * 2) % pts.length]) / 2, (pts[(i * 2 + 1) % pts.length] + pts[((i + 1) * 2 + 1) % pts.length]) / 2];
    let m = mid(n - 1); g.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) { m = mid(i); g.quadraticCurveTo(pts[i * 2], pts[i * 2 + 1], m[0], m[1]); }
    g.closePath(); H.fill(g, c);
  },
  star(g, x, y, r, c, n, k) { n = n || 5; k = k || 0.45; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i & 1 ? r * k : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); H.fill(g, c); },
  heart(g, x, y, r, c) { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.7, y - r * 1.3, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.1, x, y + r * 0.9); H.fill(g, c); },
  rr(g, x, y, w, h, r, c) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); H.fill(g, c); },
  // light and shade painted over a picture (15-bit colour keeps them): a soft round light (op 'lighter' adds, 'screen'
  // brightens, 'multiply' darkens) and a straight gradient across a box (stops: [[0..1, colour, alpha], ...])
  glow(g, x, y, rx, ry, c, a, op) {
    g.save(); g.globalCompositeOperation = op || 'lighter'; g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx), cc = hex(col(c));
    gr.addColorStop(0, `rgba(${cc},${a})`); gr.addColorStop(0.45, `rgba(${cc},${a * 0.45})`); gr.addColorStop(1, `rgba(${cc},0)`);
    g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
  },
  grad(g, x, y, w, h, stops, op, horiz) {
    g.save(); g.globalCompositeOperation = op || 'source-over';
    const gr = horiz ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    for (const [k, c, a] of stops) gr.addColorStop(k, `rgba(${hex(col(c))},${a})`);
    g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore();
  },
  // a shape of light (a sunbeam through a window, the light under a lamp): pts, colour, alpha, fading along the
  // way from (fx0, fy0) to (fx1, fy1)
  beam(g, pts, c, a, fx0, fy0, fx1, fy1, op) {
    g.save(); g.globalCompositeOperation = op || 'lighter'; g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath();
    const gr = g.createLinearGradient(fx0, fy0, fx1, fy1), cc = hex(col(c));
    gr.addColorStop(0, `rgba(${cc},${a})`); gr.addColorStop(1, `rgba(${cc},0)`); g.fillStyle = gr; g.fill(); g.restore();
  },
  // fine grain over a whole canvas (worn paint, stone, wood: ±amt of brightness a dot, seeded)
  grain(g, w, h, amt, seed) {
    const im = g.getImageData(0, 0, w, h), d = im.data, R = rndOf(seed || 5);
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = (R() - 0.5) * 2 * amt; d[i] += v; d[i + 1] += v; d[i + 2] += v * 0.9; }
    g.putImageData(im, 0, 0);
  },
  // an ordered 2×2 dither of colour c over a rect (for shading baked into a picture)
  dith(g, x, y, w, h, c, lv) {
    g.fillStyle = col(c); const M = [[0, 2], [3, 1]];
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (M[(y + yy) & 1][(x + xx) & 1] < lv) g.fillRect(x + xx, y + yy, 1, 1);
  },
};

/* =====================================================================================================
   POM, the roller-skating waitress of Café Fluffy, seen from behind (the camera rides behind her). Drawn in a
   PW×PH box, the feet at (PX, PY); the hand that carries the plate is at (PX + HX, PY + HY).
   o: { lean (-1 … 1: the way she skates/leans), leg (0..3: the stride), pose: '' | 'wobble' | 'oops' | 'serve' | 'cheer' | 'hurt', arm (0..1) }
   ===================================================================================================== */
const PW = 112, PH = 160, PX = 56, PY = 154, HX = 0, HY = -150;
function drawPomBack(g, o) {
  const lean = o.lean || 0, pose = o.pose || '', leg = o.leg || 0, ph = (o.ph || 0) * Math.PI * 2;
  g.save(); g.translate(PX, PY);
  // ---- the skates and legs: a stride pushes one skate out to the side ----
  const push = [0, -1, 0, 1][leg & 3] * (pose ? 0 : 1);
  const legs = [[-1, push < 0 ? 1 : 0], [1, push > 0 ? 1 : 0]];
  for (const [sd, out] of legs) {
    const fx = sd * (8 + out * 12) + lean * 4, fy = -6 + (out ? -2 : 0), kx = sd * (7 + out * 6) + lean * 6, ky = -26;
    // leg: white socks over the calves, skin above
    H.line(g, [sd * 8 + lean * 9, -44, kx, ky], 'sk1', 9);
    H.line(g, [kx, ky, fx, fy - 6], 'wh2', 9); H.line(g, [kx + sd * 2, ky + 2, fx + sd * 2, fy - 6], 'wh1', 3);
    H.rect(g, kx - 5, ky - 3, 10, 3, 'rd2');   // the red sock band
    // the boot of the skate (red, white laces) and the wheels under it, seen from behind
    H.rr(g, fx - 8, fy - 14, 16, 12, 4, 'rd1'); H.rr(g, fx - 7, fy - 14, 13, 9, 3, 'rd2'); H.rect(g, fx - 3, fy - 13, 6, 6, 'wh2');
    H.rect(g, fx - 2, fy - 12, 4, 1, 'rd1'); H.rect(g, fx - 2, fy - 10, 4, 1, 'rd1');
    H.rect(g, fx - 9, fy - 3, 18, 3, 'mt2'); H.rect(g, fx - 9, fy - 3, 18, 1, 'mt4');
    for (const wx of [-6, 5]) { H.ell(g, fx + wx, fy + 2, 3.2, 3.6, 'yl2'); H.ell(g, fx + wx, fy + 2, 1.2, 1.4, 'yl1'); }
  }
  // ---- the skirt: a mint bell with white petticoat lace, swinging the other way of the lean ----
  g.save(); g.rotate(lean * 0.1);
  const sw = -lean * 6 + Math.sin(ph) * 1.5;
  g.beginPath(); g.moveTo(-14, -80); g.quadraticCurveTo(-28 + sw, -60, -30 + sw, -44); g.quadraticCurveTo(0 + sw, -36, 30 + sw, -44); g.quadraticCurveTo(28 + sw, -60, 14, -80); g.closePath(); H.fill(g, 'mn2');
  g.beginPath(); g.moveTo(2, -80); g.quadraticCurveTo(20 + sw, -60, 30 + sw, -44); g.quadraticCurveTo(18 + sw, -40, 8 + sw, -40); g.quadraticCurveTo(10, -60, 2, -80); g.closePath(); H.fill(g, 'mn1');
  g.beginPath(); g.moveTo(-14, -80); g.quadraticCurveTo(-24 + sw, -64, -27 + sw, -50); g.lineTo(-22 + sw, -49); g.quadraticCurveTo(-18, -64, -8, -80); g.closePath(); H.fill(g, 'mn3');
  // pleats
  for (const px of [-14, -4, 6, 16]) H.line(g, [px * 0.55, -76, px + sw * 0.8, -43], 'mn1', 1.2);
  for (let i = -6; i <= 6; i++) { const x = i * 4.9 + sw, y = -42 + Math.abs(i) * -0.35 + (i & 1) * 1.2; H.ell(g, x, y, 3.2, 2.6, i > 1 ? 'wh1' : 'wh2'); }
  g.restore();
  // ---- the body: the dress bodice, the apron's straps crossing the back, the big bow ----
  g.save(); g.translate(lean * 7, 0); g.rotate(lean * 0.12);
  H.poly(g, [-13, -80, -15, -110, 15, -110, 13, -80], 'mn2');
  H.poly(g, [3, -80, 6, -110, 15, -110, 13, -80], 'mn1');
  H.poly(g, [-13, -80, -15, -110, -10, -110, -8, -80], 'mn3');
  H.line(g, [-10, -110, 8, -82], 'wh2', 4); H.line(g, [10, -110, -8, -82], 'wh2', 4); H.line(g, [10, -110, -8, -82], 'wh1', 1.5);
  H.rect(g, -15, -84, 30, 5, 'wh2'); H.rect(g, -15, -80, 30, 1, 'wh1');
  // the bow: two loops and two tails
  H.blob(g, [0, -82, -16, -92, -20, -82, -15, -74], 'wh2'); H.blob(g, [0, -82, 16, -92, 20, -82, 15, -74], 'wh2');
  H.blob(g, [0, -82, -12, -88, -14, -82, -10, -78], 'wh1'); H.blob(g, [0, -82, 12, -88, 14, -82, 10, -78], 'wh1');
  H.line(g, [-2, -80, -9 + Math.sin(ph) * 2, -60], 'wh2', 5); H.line(g, [2, -80, 9 + Math.sin(ph + 1) * 2, -61], 'wh2', 5);
  H.line(g, [2, -80, 9 + Math.sin(ph + 1) * 2, -61], 'wh1', 1.5);
  H.ell(g, 0, -82, 4, 4, 'rd2'); H.ell(g, -1, -83, 1.5, 1.5, 'rd4');
  // ---- the arms: the right one up under the plate (always), the left one out for balance ----
  const armUp = pose === 'serve' ? null : [12, -106, 24, -126, 6, -148];
  let armL;
  if (pose === 'oops') armL = [-12, -106, -28 + Math.sin(ph * 3) * 6, -122, -30 + Math.sin(ph * 3) * 8, -140];
  else if (pose === 'cheer') armL = [-12, -106, -22, -124, -18, -142];
  else if (pose === 'wobble') armL = [-12, -106, -30, -104 + Math.sin(ph * 2) * 8, -40, -112 + Math.sin(ph * 2) * 10];
  else armL = [-12, -106, -26 - lean * 6, -98, -34 - lean * 8, -104 + lean * 6];
  const arm = (pts, sleeve) => {
    H.line(g, pts.slice(0, 4), 'mn2', 9); H.line(g, [pts[0], pts[1], pts[0] + (pts[2] - pts[0]) * 0.45, pts[1] + (pts[3] - pts[1]) * 0.45], 'wh2', 10);   // the puff sleeve
    H.line(g, pts.slice(2), 'sk1', 6); H.line(g, [pts[2], pts[3], pts[4], pts[5]], 'sk2', 3);
    H.ell(g, pts[4], pts[5], 4, 4, 'sk2');
  };
  arm(armL);
  if (!armUp) arm([12, -106, 30, -110, 46, -118]);   // serving: the arm swings out to the side, sliding the plate away
  // ---- the head from behind: the pink bob, a white frilled headband with a strawberry clip ----
  const hx = 0, hy = -126;
  H.ell(g, hx, hy + 2, 18, 19, 'pk1');
  H.ell(g, hx - 2, hy - 1, 16, 17, 'pk2');
  H.ell(g, hx - 6, hy - 7, 7, 8, 'pk3');
  // the bob's ends curling in at the nape, a little swing
  for (const sd of [-1, 1]) H.blob(g, [sd * 18, hy + 2, sd * 20 + sw * 0.4, hy + 16, sd * 12, hy + 20, sd * 8, hy + 10], sd < 0 ? 'pk2' : 'pk1');
  for (let i = -3; i <= 3; i++) H.line(g, [hx + i * 4, hy - 12, hx + i * 5.2, hy + 16], i < 0 ? 'pk3' : 'pk1', 1);
  // the ears just showing
  H.ell(g, -18, hy + 2, 3, 4, 'sk1'); H.ell(g, 18, hy + 2, 3, 4, 'sk1');
  // the headband over the crown and its frill
  g.beginPath(); g.ellipse(hx, hy - 2, 18, 14, 0, Math.PI * 1.02, Math.PI * 1.98); g.strokeStyle = PP.wh2; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.13); H.ell(g, hx + Math.cos(a) * 19, hy - 2 + Math.sin(a) * 15, 3.2, 3.2, i & 1 ? 'wh1' : 'wh2'); }
  // the strawberry clip
  H.blob(g, [12, -140, 18, -138, 16, -131, 13, -133], 'rd2'); H.ell(g, 14, -139, 3, 1.6, 'gr3'); H.rect(g, 14, -136, 1, 1, 'yl3'); H.rect(g, 16, -135, 1, 1, 'yl3');
  // the plate arm last, over the hair: up beside the head, the elbow out, the hand flat under the plate's middle
  if (armUp) { arm(armUp); H.ell(g, 6, -149, 6, 2.6, 'sk2'); H.ell(g, 5, -150, 4, 1.4, 'sk3'); }
  g.restore();
  g.restore();
}
// the hand under the plate, for a lean (the body moves with it: lean * 7 at the waist, the arm rises from there)
const handAt = lean => [PX + 6 + lean * 24.8, PY - 151];
const POMC = new Map();
function pom(o) {
  o = o || {};
  const lean = Math.round((o.lean || 0) * 4) / 4, key = [lean, o.leg | 0, o.pose || '', Math.round((o.ph || 0) * 8) & 7].join(',');
  let c = POMC.get(key); if (c) return c;
  c = bake(PW, PH, g => drawPomBack(g, Object.assign({}, o, { lean, ph: (Math.round((o.ph || 0) * 8) & 7) / 8 })));
  POMC.set(key, c); return c;
}

/* =====================================================================================================
   The tower: the plate and the layers. Seen from behind and above: a layer is a top ellipse rx × ry (ry = rx·k, k
   the tilt toward the camera) on a side band th dots thick. Baked per kind, size and tilt (kept); the game draws them
   bottom to top, each at its sway.
   kinds: plain, choco, matcha, golden, burnt (pancakes); berry (strawberry slices), blue (blueberries), banana,
   cream (a swirl), butter (a pat on top), syrup (a glaze over the layer below)
   ===================================================================================================== */
const LAYER = {
  plain: { side: ['pc1', 'pc2', 'pc3'], rim: 'pc5', top: ['pc3', 'pc4', 'pc5'], ring: 'pc2', th: 0.20 },
  choco: { side: ['br0', 'br1', 'br2'], rim: 'br3', top: ['br1', 'br2', 'br3'], ring: 'br1', th: 0.20 },
  matcha: { side: ['gr0', 'gr1', 'gr2'], rim: 'gr4', top: ['gr1', 'gr2', 'gr3'], ring: 'gr1', th: 0.20 },
  golden: { side: ['gd0', 'gd1', 'gd2'], rim: 'gd4', top: ['gd2', 'gd3', 'gd4'], ring: 'gd1', th: 0.20 },
  burnt: { side: ['bu0', 'bu1', 'bu2'], rim: 'bu3', top: ['bu1', 'bu2', 'bu3'], ring: 'bu0', th: 0.20 },
  berry: { th: 0.09 }, blue: { th: 0.09 }, banana: { th: 0.09 }, cream: { th: 0.12 }, butter: { th: 0.06 }, syrup: { th: 0.03 },
};
const LC = new Map();
// rx: half width in dots (whole), k: tilt 0..1 (quantised), the side band's thickness in dots
function layer(kind, rx, k, thd, seed) {
  rx = Math.max(3, Math.round(rx)); k = Math.round(k * 20) / 20; thd = Math.max(1, Math.round(thd));
  const key = kind + ',' + rx + ',' + k + ',' + thd + ',' + (seed & 3); let c = LC.get(key); if (c) return c;
  if (LC.size > 900) LC.clear();
  const top = kind === 'cream' ? Math.ceil(rx * 0.9) : kind === 'butter' ? Math.ceil(rx * 0.3) : 0;
  const ry = Math.max(1.5, rx * k), w = rx * 2 + 8, h = Math.ceil(ry * 2 + thd + 8 + top), cx = w / 2, cy = ry + 4 + top;
  const L = LAYER[kind] || LAYER.plain, R = rndOf(seed * 97 + rx);
  c = bake(w, h, g => {
    if (L.side) {
      // the side band, lit like a cylinder (light from the upper left): the browned skins top and bottom, the pale fluffy
      // crumb between them with its little air holes
      const cyl = (cA, cB, cC) => { const gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0); gr.addColorStop(0, col(cA)); gr.addColorStop(0.28, col(cC)); gr.addColorStop(0.55, col(cB)); gr.addColorStop(1, col(cA)); return gr; };
      g.fillStyle = cyl(L.side[0], L.side[1], L.side[2]);
      g.beginPath(); g.ellipse(cx, cy + thd, rx, ry, 0, 0, Math.PI); g.lineTo(cx - rx, cy); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
      if (thd >= 3 && kind !== 'burnt') {
        // the crumb: a paler band round the middle of the side
        g.save(); g.beginPath(); g.ellipse(cx, cy + thd * 0.72, rx * 0.995, ry, 0, 0, Math.PI); g.lineTo(cx - rx, cy + thd * 0.3); g.ellipse(cx, cy + thd * 0.3, rx * 0.995, ry, 0, Math.PI, 0, true); g.closePath();
        g.fillStyle = cyl(L.side[1], L.rim, L.rim); g.globalAlpha = 0.75; g.fill(); g.restore();
        for (let i = 0; i < Math.round(rx / 2.5); i++) { const a = 0.15 + R() * (Math.PI - 0.3); H.rect(g, Math.round(cx + Math.cos(a) * rx * 0.96), Math.round(cy + Math.sin(a) * ry + thd * (0.35 + R() * 0.35)), 1, 1, L.side[1]); }
      }
      // the top: the browned face, darkest in the middle where the griddle was hottest, lighter toward the edge,
      // lacy spots, a soft sheen of butter on the upper left
      const rg = g.createRadialGradient(cx - rx * 0.1, cy - ry * 0.1, 0, cx, cy, rx);
      rg.addColorStop(0, col(L.top[0])); rg.addColorStop(0.3, col(L.top[1])); rg.addColorStop(0.62, col(L.top[1])); rg.addColorStop(0.86, col(L.top[2])); rg.addColorStop(1, col(L.top[0]));
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.translate(-cx, -cy); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, rx, 0, Math.PI * 2); g.fill(); g.restore();
      if (rx > 8) {
        for (let i = 0; i < Math.round(rx * 0.9); i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.7; g.globalAlpha = 0.35 + R() * 0.3; H.ell(g, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 0.6 + R() * rx * 0.06, (0.6 + R() * rx * 0.06) * Math.max(0.35, k), L.top[0]); }
        g.globalAlpha = 1;
        H.glow(g, cx - rx * 0.32, cy - ry * 0.35, rx * 0.5, ry * 0.42, 'white', 0.28);
        for (let i = 0; i < Math.round(rx / 5); i++) { const a = R() * Math.PI * 2, d = 0.3 + R() * 0.55; H.rect(g, Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), 1, 1, L.ring); }
      }
      if (kind === 'golden') { H.star(g, cx, cy, Math.min(rx * 0.35, ry * 1.4), 'gd4', 4, 0.3); }
      if (kind === 'burnt') { for (let i = 0; i < 6; i++) H.ell(g, cx + (R() - 0.5) * rx * 1.4, cy + (R() - 0.5) * ry * 1.2, rx * 0.12, ry * 0.12, 'bu0'); for (let i = 0; i < 3; i++) H.glow(g, cx + (R() - 0.5) * rx, cy + (R() - 0.5) * ry, rx * 0.25, ry * 0.25, 'or1', 0.4); }
      return;
    }
    if (kind === 'syrup') {
      H.ell(g, cx, cy, rx * 0.9, ry * 0.88, 'sy2'); H.ell(g, cx - rx * 0.15, cy - ry * 0.15, rx * 0.55, ry * 0.5, 'sy3');
      H.ell(g, cx - rx * 0.3, cy - ry * 0.3, rx * 0.15, ry * 0.15, 'sy4');
      // drips over the edge
      for (let i = 0; i < 5; i++) { const a = 0.4 + i * 0.55, x = cx + Math.cos(a) * rx * 0.92, y = cy + Math.sin(a) * ry * 0.92; H.rr(g, x - 1.5, y - 1, 3, thd + 4 + (i % 3) * 3, 1.5, 'sy2'); }
      return;
    }
    if (kind === 'butter') {
      const bw = rx * 0.42, bh = Math.max(2, rx * 0.16);
      H.rect(g, cx - bw / 2, cy - bh, bw, bh + 2, 'bt1'); H.rect(g, cx - bw / 2, cy - bh - ry * 0.35, bw, ry * 0.35 + 1, 'bt2');
      H.rect(g, cx - bw / 2 + 1, cy - bh - ry * 0.35 + 1, bw * 0.45, 1, 'bt3');
      H.ell(g, cx, cy + 1, rx * 0.32, ry * 0.3, 'bt2');
      return;
    }
    // toppings spread over the face: a ring of slices / berries / a cream swirl
    const n = kind === 'blue' ? 11 : kind === 'cream' ? 1 : 7;
    if (kind === 'cream') {
      for (let i = 0; i < 4; i++) { const r = 1 - i * 0.22; H.ell(g, cx, cy - i * ry * 0.4 - i * 1.5, rx * 0.7 * r, ry * 0.75 * r + 1, i & 1 ? 'wh1' : 'wh2'); }
      H.ell(g, cx - rx * 0.1, cy - ry * 1.6 - 5, rx * 0.12, rx * 0.14, 'rd2');   // a cherry on top
      H.ell(g, cx - rx * 0.13, cy - ry * 1.6 - 6, rx * 0.04 + 0.5, rx * 0.04 + 0.5, 'rd4');
      return;
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3, d = kind === 'blue' ? (i % 2 ? 0.35 : 0.68) : 0.6;
      const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, s = Math.max(1.6, rx * (kind === 'blue' ? 0.12 : 0.17));
      if (kind === 'berry') { H.blob(g, [x - s, y - s * 0.5, x + s, y - s * 0.5, x + s * 0.4, y + s * 0.9, x - s * 0.4, y + s * 0.9], 'rd2'); H.ell(g, x, y - s * 0.2, s * 0.45, s * 0.35, 'rd4'); }
      else if (kind === 'blue') { H.ell(g, x, y, s, s * 0.9, 'bl1'); H.ell(g, x - s * 0.3, y - s * 0.3, s * 0.4, s * 0.35, 'bl3'); }
      else { H.ell(g, x, y, s * 1.2, s * 0.8, 'yl2'); H.ell(g, x, y, s * 0.4, s * 0.25, 'yl1'); }
    }
    if (kind === 'berry') H.ell(g, cx, cy - ry * 0.4, rx * 0.18, rx * 0.12, 'gr3');
  }, { shade: 0.45 });
  c.ax = cx; c.ay = cy; LC.set(key, c); return c;
}
// the plate: a silver disc with a raised rim, the same projection as a layer
const PLC = new Map();
function plate(rx, k) {
  rx = Math.max(4, Math.round(rx)); k = Math.round(k * 20) / 20;
  const key = rx + ',' + k; let c = PLC.get(key); if (c) return c;
  const ry = Math.max(1.5, rx * k), th = Math.max(2, Math.round(rx * 0.08)), w = rx * 2 + 8, h = Math.ceil(ry * 2 + th + 8), cx = w / 2, cy = ry + 4;
  c = bake(w, h, g => {
    H.ell(g, cx, cy + th, rx, ry, 'mt1'); g.fillStyle = PP.mt1; g.fillRect(cx - rx, cy, rx * 2, th);
    H.ell(g, cx, cy + th * 0.5, rx, ry, 'mt2');
    H.ell(g, cx, cy, rx, ry, 'mt3');
    H.ell(g, cx, cy + ry * 0.04, rx * 0.8, ry * 0.78, 'mt2');
    H.ell(g, cx, cy + ry * 0.08, rx * 0.74, ry * 0.7, 'mt3');
    g.beginPath(); g.ellipse(cx, cy, rx * 0.96, ry * 0.94, 0, Math.PI * 1.15, Math.PI * 1.55); g.strokeStyle = PP.mt4; g.lineWidth = Math.max(1, rx * 0.04); g.stroke();
    H.ell(g, cx - rx * 0.35, cy - ry * 0.25, rx * 0.12, ry * 0.1, 'mt4');
  });
  c.ax = cx; c.ay = cy; PLC.set(key, c); return c;
}

/* =====================================================================================================
   Things in the air, drawn big (about 64 dots across) and scaled down in flight. Each kind has 8 frames of its spin.
   ===================================================================================================== */
const IS = 64;
const ITEMC = new Map();
function item(kind, f) {
  f &= 7; const key = kind + f; let c = ITEMC.get(key); if (c) return c;
  const a = f / 8 * Math.PI * 2;
  c = bake(IS + 8, IS + 8, g => {
    const cx = IS / 2 + 4, cy = IS / 2 + 4, r = IS * 0.46;
    if (LAYER[kind] && LAYER[kind].side) {
      // a pancake flipping end over end: the face seen at the angle of its turn, its underside when it is over
      const k = Math.cos(a), ry = Math.max(2, Math.abs(k) * r * 0.9), up = k > 0, L = LAYER[kind];
      const th = 6;
      H.ell(g, cx, cy + (up ? th / 2 : -th / 2), r, ry, L.side[0]); g.fillStyle = col(L.side[1]); g.fillRect(cx - r, cy - th / 2, r * 2, th);
      H.ell(g, cx, cy, r, ry, L.side[1]);
      const fy = cy + (up ? -th / 2 : th / 2);
      H.ell(g, cx, fy, r, ry, up ? L.top[0] : L.side[1]);
      H.ell(g, cx, fy - ry * 0.05, r * 0.93, ry * 0.9, up ? L.top[1] : L.side[2]);
      if (up) { H.ell(g, cx - r * 0.12, fy - ry * 0.15, r * 0.6, ry * 0.55, L.top[2]); if (ry > 6) { g.beginPath(); g.ellipse(cx, fy, r * 0.5, ry * 0.5, 0, 0, Math.PI * 2); g.strokeStyle = col(L.ring); g.lineWidth = 1.5; g.stroke(); } }
      else H.ell(g, cx + r * 0.1, fy + ry * 0.1, r * 0.55, ry * 0.5, L.side[1]);
      if (kind === 'golden' && up) H.star(g, cx, fy, Math.min(r * 0.3, ry), 'gd4', 4, 0.35);
      if (kind === 'burnt') { H.ell(g, cx - 8, fy - 2, 5, Math.max(1, ry * 0.2), 'bu0'); H.ell(g, cx + 10, fy + 3, 4, Math.max(1, ry * 0.15), 'bu0'); }
      return;
    }
    g.translate(cx, cy); g.rotate(a * (kind === 'boot' || kind === 'fish' || kind === 'can' ? 1 : 0.25));
    if (kind === 'berry') {
      H.blob(g, [-20, -12, 20, -12, 14, 12, 0, 24, -14, 12], 'rd1'); H.blob(g, [-18, -12, 16, -12, 10, 10, -2, 20, -12, 10], 'rd2');
      H.ell(g, -6, -4, 6, 5, 'rd3'); H.ell(g, -8, -6, 2.5, 2, 'rd4');
      for (const [x, y] of [[-8, 4], [4, 0], [8, 8], [-2, 12], [-12, -4], [10, -6], [0, -8]]) H.rect(g, x, y, 2, 2, 'yl3');
      H.star(g, 0, -14, 12, 'gr2', 5, 0.45); H.star(g, 0, -14, 6, 'gr3', 5, 0.45); H.rect(g, -1, -24, 2, 6, 'gr1');
    } else if (kind === 'blue') {
      for (const [x, y] of [[-10, 6], [10, 6], [0, -8]]) { H.ell(g, x, y, 11, 10, 'bl1'); H.ell(g, x - 3, y - 3, 4, 3, 'bl3'); H.star(g, x + 1, y - 8, 3, 'bl0', 5, 0.5); }
    } else if (kind === 'banana') {
      g.beginPath(); g.arc(0, -26, 34, 0.55 * Math.PI, 0.95 * Math.PI, false); g.arc(4, -40, 34, 0.92 * Math.PI, 0.55 * Math.PI, true); g.closePath(); H.fill(g, 'yl2');
      g.beginPath(); g.arc(0, -26, 34, 0.55 * Math.PI, 0.95 * Math.PI, false); g.arc(1, -32, 32, 0.95 * Math.PI, 0.6 * Math.PI, true); g.closePath(); H.fill(g, 'yl1');
      H.rect(g, -32, -24, 4, 6, 'br2'); H.rect(g, -10, 6, 4, 4, 'br1');
    } else if (kind === 'cream') {
      H.poly(g, [-14, 4, 14, 4, 6, 26, -6, 26], 'wh1'); for (let i = -2; i <= 2; i++) H.line(g, [i * 5, 6, i * 2.5, 24], 'wh0', 1);
      for (let i = 0; i < 4; i++) H.ell(g, 0, 2 - i * 6, 16 - i * 3.5, 7 - i, i & 1 ? 'wh1' : 'wh2');
      H.ell(g, 2, -24, 6, 6, 'rd2'); H.ell(g, 0, -26, 2, 2, 'rd4'); H.curve(g, [3, -29, 6, -36, 12, -38], 'gr1', 1.5);
    } else if (kind === 'butter') {
      H.poly(g, [-18, -4, 6, -14, 22, -4, -2, 8], 'bt3'); H.poly(g, [-18, -4, -2, 8, -2, 18, -18, 6], 'bt1'); H.poly(g, [-2, 8, 22, -4, 22, 6, -2, 18], 'bt2');
      H.line(g, [-12, -5, 4, -11], 'white', 2);
    } else if (kind === 'syrup') {
      // a little glass bottle of maple syrup with a cork and a label
      H.rr(g, -12, -8, 24, 32, 8, 'sy1'); H.rr(g, -10, -6, 20, 28, 7, 'sy2'); H.rect(g, -6, -22, 12, 16, 'sy2'); H.rect(g, -7, -28, 14, 7, 'br3');
      H.rr(g, -11, 2, 22, 14, 3, 'wh2'); H.heart(g, 0, 9, 4, 'rd2'); H.rect(g, -6, -4, 3, 22, 'sy4');
    } else if (kind === 'boot') {
      H.poly(g, [-10, -24, 8, -24, 8, 8, 24, 12, 24, 22, -12, 22], 'br1'); H.poly(g, [-8, -22, 6, -22, 6, 6, 22, 12, 22, 16, -10, 16], 'br2');
      H.rect(g, -12, 20, 38, 5, 'bu1'); H.rect(g, -10, -26, 20, 5, 'br3'); for (let i = 0; i < 4; i++) H.rect(g, -6, -16 + i * 6, 10, 1.5, 'wh1');
      H.ell(g, 18, -30, 3, 6, 'bl3');   // a drip of muddy water
    } else if (kind === 'fish') {
      H.blob(g, [-24, 0, -6, -12, 14, -8, 20, 0, 14, 8, -6, 12], 'gy3'); H.poly(g, [18, 0, 30, -12, 28, 0, 30, 12], 'gy2');
      for (let i = 0; i < 4; i++) H.line(g, [-6 + i * 6, -8, -4 + i * 6, 8], 'gy1', 1.5);
      H.ell(g, -14, -3, 3.5, 3.5, 'white'); H.rect(g, -15, -4, 2, 2, 'ink'); H.line(g, [-24, 2, -18, 4], 'ink', 1.2);
    } else if (kind === 'can') {
      H.rect(g, -12, -16, 24, 32, 'mt2'); H.rect(g, -12, -16, 6, 32, 'mt3'); H.rect(g, 6, -16, 6, 32, 'mt1'); H.ell(g, 0, -16, 12, 4, 'mt3'); H.ell(g, 0, -16, 9, 2.6, 'mt1');
      H.rect(g, -12, -6, 24, 12, 'rd1'); H.rect(g, -12, -6, 24, 2, 'rd2'); H.poly(g, [-4, -3, 4, -3, 0, 4], 'gd2');
    } else if (kind === 'gem') {
      H.poly(g, [-16, -6, -8, -16, 8, -16, 16, -6, 0, 18], 'pk2'); H.poly(g, [-16, -6, 16, -6, 0, 18], 'pk1'); H.poly(g, [-8, -16, 0, -6, 8, -16], 'pk3'); H.line(g, [-10, -10, -4, -14], 'white', 2);
    }
  });
  ITEMC.set(key, c); return c;
}

/* =====================================================================================================
   Little screen pictures: the splat a dropped pancake leaves, the dithered shadow, the landing ring, the plate icon
   for the HUD, hearts
   ===================================================================================================== */
const MISC = {};
const misc = (k, fn) => MISC[k] || (MISC[k] = fn());
const SHC = new Map();
// a shadow: a soft dark ellipse rx × ry (dark in the middle, fading to its edge in four steps, so it stays dots)
function shadow(rx, ry) {
  rx = Math.max(2, Math.round(rx)); ry = Math.max(1, Math.round(ry)); const key = rx + ',' + ry; let c = SHC.get(key); if (c) return c;
  if (SHC.size > 300) SHC.clear();
  c = cv(rx * 2 + 1, ry * 2 + 1); const g = c.getContext('2d'), im = g.createImageData(rx * 2 + 1, ry * 2 + 1), d = im.data, ink = P.ink;
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const e = (x * x) / (rx * rx) + (y * y) / (ry * ry); if (e > 1) continue;
    const a = e < 0.3 ? 0.62 : e < 0.55 ? 0.5 : e < 0.8 ? 0.36 : 0.2, i = ((y + ry) * (rx * 2 + 1) + x + rx) * 4;
    d[i] = ink[0]; d[i + 1] = ink[1]; d[i + 2] = ink[2]; d[i + 3] = a * 255;
  }
  g.putImageData(im, 0, 0); SHC.set(key, c); return c;
}
function splat(kind) {
  return misc('splat' + kind, () => bake(64, 26, g => {
    const L = LAYER[kind] && LAYER[kind].top ? LAYER[kind].top : ['rd1', 'rd2', 'rd3'];
    H.blob(g, [4, 14, 14, 6, 30, 4, 46, 6, 60, 12, 50, 20, 32, 22, 12, 21], L[0]);
    H.blob(g, [10, 13, 18, 8, 32, 7, 44, 9, 52, 13, 44, 17, 30, 18, 16, 17], L[1]);
    H.ell(g, 26, 11, 9, 3, L[2]);
    for (const [x, y] of [[2, 6], [60, 4], [56, 22], [6, 22], [36, 2]]) H.ell(g, x, y, 2, 1.5, L[1]);
  }));
}

/* the faces and the bigger pictures (screens, select, story) are in faces.js */
window.PancakeArt = { PP, P, hex, pack, ALL, rndOf, finish, toCanvas, bake, flip, H, col, cv,
  pom, drawPomBack, handAt, PW, PH, PX, PY, layer, plate, LAYER, item, IS, shadow, splat, misc };
})();
