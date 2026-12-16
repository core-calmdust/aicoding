// GHOST TRAIN (SFC): a stage's background layers, from the pictures tools/extract.js took out of the browser game.
//   world  the track layer (BG1, 4bpp, one palette): ground, rails, trestles, lamps, signs, the station
//   mid    the near strip, parallax 0.35 (BG2, 4bpp, up to 5 palettes), 640 wide, repeating
//   far    the far strip 0.15 with the sky's small things (stars ...) put under it (BG3, 2bpp, 6 palettes of 3)
//   sky    the top of the sky that does not scroll (BG3 too), and the backdrop: one colour a line (the sky's bands,
//          averaged where the browser dithers between two), set by HDMA
// Each layer is cut into 8×8 tiles, deduped (also flipped), and kept as columns: per column the rows that have a tile.
const fs = require('fs'), path = require('path');
const C = require('./conv');
const ART = path.join(__dirname, '../build/art');
const readImg = (name, w, h) => ({ w, h, data: fs.readFileSync(path.join(ART, name + '.rgba')) });
const pix = (im, x, y) => { const o = (y * im.w + x) * 4; return im.data[o + 3] < 128 ? null : C.c15(im.data[o], im.data[o + 1], im.data[o + 2]); };
// layer from an image: { cols: [[[row, id, h, v]...]], tiles: TileSet, tpal: [palette of tile id], pals }
function cutLayer(im, o) {
  const ncx = Math.ceil(im.w / 8), ncy = Math.ceil(im.h / 8), blocks = [], where = [];
  const seen = new Map();
  for (let cx = 0; cx < ncx; cx++) for (let cy = 0; cy < ncy; cy++) {
    const b = C.cut(im, cx, cy); if (!b) continue;
    const k = b.join(','); let u = seen.get(k); if (u == null) { u = blocks.length; seen.set(k, u); blocks.push(b); }
    where.push([cx, cy, u]);
  }
  const P = C.palettize(blocks, { npal: o.npal, ncol: o.ncol, fixed: o.fixed });
  const ts = new C.TileSet(o.bpp), tpal = [], ids = blocks.map((b, i) => {
    // a tile is its colour indices and its palette: the same picture in two palettes is two tiles
    const t = ts.add(P.idx[i].map(v => v)), key = t.n;
    if (tpal[key] != null && tpal[key] !== P.pal[i]) { /* same indices, other palette: make it its own tile */ const n = ts.tiles.length; ts.tiles.push(C.encode(P.idx[i], o.bpp)); tpal[n] = P.pal[i]; return { n, h: 0, v: 0 }; }
    tpal[key] = P.pal[i]; return t;
  });
  const cols = Array.from({ length: ncx }, () => []);
  for (const [cx, cy, u] of where) { const t = ids[u]; cols[cx].push([cy, t.n, t.h, t.v]); }
  for (const c of cols) c.sort((a, b) => a[0] - b[0]);
  return { cols, tiles: ts, tpal, pals: P.pals, ncx, ncy, blocks: blocks.length };
}
// the sky: per line, the band colour (the one or two colours that fill most of the line, averaged); what is left over
// (stars, the moon, a wall's pattern) stays as a picture
function splitSky(sky) {
  const grad = [], rest = { w: sky.w, h: sky.h, data: Buffer.from(sky.data) };
  for (let y = 0; y < sky.h; y++) {
    const m = new Map(); for (let x = 0; x < sky.w; x++) { const c = pix(sky, x, y); if (c != null) m.set(c, (m.get(c) || 0) + 1); }
    const top = [...m.entries()].sort((a, b) => b[1] - a[1]);
    let base = [top[0]]; if (top[1] && top[0][1] + top[1][1] > sky.w * 0.8 && top[1][1] > sky.w * 0.15) base.push(top[1]);
    let r = 0, g = 0, b = 0, n = 0; for (const [c, k] of base) { const p = C.rgbOf(c); r += p[0] * k; g += p[1] * k; b += p[2] * k; n += k; }
    grad.push(C.c15(r / n, g / n, b / n));
    const bs = new Set(base.map(e => e[0]));
    for (let x = 0; x < sky.w; x++) if (bs.has(pix(sky, x, y))) rest.data[(y * sky.w + x) * 4 + 3] = 0;
  }
  return { grad, rest };
}
// smoothSky (the colour pass, こあ 2026-12-16): the browser's skyBands lays n flat bands over h rows with a 3-row dither
// between each two; here the backdrop goes through the bands' colours smoothly line by line instead (straight between
// the bands' middles, flat above the first and below the last). A line is only changed where it still shows a band
// colour (or the dither of two): a line the theme painted over (a wall, storm clouds) keeps its colour. Each line is rounded to
// the nearest 5-bit colour (dithering the lines between two steps showed as fine stripes).
function skyBandsOf(th) {
  const src = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/ghost/game.js'), 'utf8');
  const m = src.match(new RegExp('\\b' + th + ": \\{ sky: \\[([^\\]]*)\\]")); if (!m) return null;
  let h = 240, n = m[1].split(',').length;
  const o = src.match(new RegExp("if \\(th === '" + th + "'\\) \\{[^\\n]*\\n\\s*skyBands\\(sg, (\\d+), \\[([^\\]]*)\\]"));
  if (o) { h = +o[1]; n = o[2].split(',').length; }
  return { h, n };
}
function smoothSky(grad, th) {
  if (['halls', 'attic', 'clock', 'tunnel', 'circus'].includes(th)) return grad;   // (indoor: the bands are painted over by a wall)
  const B = skyBandsOf(th); if (!B) return grad;
  const { h, n } = B, bh = h / n, out = grad.slice();
  const top = (i) => Math.floor(i * bh), mode = (a, b) => { const m = new Map(); for (let y = a; y < b; y++) m.set(grad[y], (m.get(grad[y]) || 0) + 1); return [...m.entries()].sort((p, q) => q[1] - p[1])[0][0]; };
  const stop = []; for (let i = 0; i < n; i++) stop.push(mode(top(i) + 1, Math.min(h, top(i + 1)) - 3));
  const mid = (i) => (top(i) + Math.min(h, top(i + 1))) / 2;
  const avg = (a, b) => { const A = C.rgbOf(a), Bq = C.rgbOf(b); return C.c15((A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2, (A[2] + Bq[2]) / 2); };
  for (let y = 0; y < h && y < grad.length; y++) {
    let i = 0; while (i + 1 < n && y >= top(i + 1)) i++;
    const ok = grad[y] === stop[i] || (i + 1 < n && (grad[y] === stop[i + 1] || grad[y] === avg(stop[i], stop[i + 1])));
    let a = i, t = 0; if (y < mid(i)) { a = i - 1; } if (a < 0) { a = 0; t = 0; } else if (a + 1 >= n) { a = n - 1; t = 0; } else t = (y - mid(a)) / (mid(a + 1) - mid(a));
    const P = C.rgbOf(stop[a]), Q = C.rgbOf(stop[Math.min(n - 1, a + 1)]), v = [0, 1, 2].map(k => (P[k] + (Q[k] - P[k]) * t) * 31 / 255);
    if (!ok) continue;
    const q = v.map(x => Math.max(0, Math.min(31, Math.round(x))));
    out[y] = q[0] | (q[1] << 5) | (q[2] << 10);
  }
  out.stops = stop;
  return out;
}
// reblendSky: what is left on the sky's lines (the moons' halos are 'screen'ed onto the band, stars and clouds laid on
// it) was made against the flat band. Over the smooth gradient, a faint pixel (a halo's) is taken back to what was
// screened on (1 − (1 − p) / (1 − band)) and screened onto the line's new colour; to keep BG3's few colours, it is
// then drawn with the colours its 8×8 cell already has, or left clear (the gradient itself), ordered-dithered between
// the two nearest. Bright pixels (the discs, stars) stay; leftovers of the bands' dither on smoothed lines are cleared.
function reblendSky(rest, oldG, newG, stops) {
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const at = (x, y) => { const o = (y * rest.w + x) * 4; return rest.data[o + 3] < 128 ? null : [rest.data[o], rest.data[o + 1], rest.data[o + 2]]; };
  const src = Buffer.from(rest.data);
  for (let cy = 0; cy < rest.h; cy += 8) for (let cx = 0; cx < rest.w; cx += 8) {
    let any = false; for (let y = cy; y < cy + 8; y++) if (oldG[y] !== newG[y]) any = true; if (!any) continue;
    const cell = new Map(); for (let y = cy; y < cy + 8; y++) for (let x = cx; x < cx + 8; x++) { const o = (y * rest.w + x) * 4; if (src[o + 3] >= 128) cell.set(C.c15(src[o], src[o + 1], src[o + 2]), [src[o], src[o + 1], src[o + 2]]); }
    for (let y = cy; y < cy + 8; y++) {
      if (oldG[y] === newG[y]) continue;
      const A = C.rgbOf(oldG[y]), N = C.rgbOf(newG[y]);
      for (let x = cx; x < cx + 8; x++) {
        const o = (y * rest.w + x) * 4; if (src[o + 3] < 128) continue;
        const c15 = C.c15(src[o], src[o + 1], src[o + 2]);
        if (stops.includes(c15)) { rest.data[o + 3] = 0; continue; }
        const gl = [0, 1, 2].map(k => { const p = src[o + k] / 255, a = A[k] / 255; return a >= 1 ? p : Math.max(0, 1 - (1 - p) / (1 - a)); });
        if (Math.max(...gl) > 0.45) continue;
        const T = gl.map((g, k) => 255 * (1 - (1 - g) * (1 - N[k] / 255)));
        const cand = [[null, N], ...[...cell.values()].map(v => [v, v])].map(([v, q]) => [v, q, (q[0] - T[0]) ** 2 + (q[1] - T[1]) ** 2 + (q[2] - T[2]) ** 2]).sort((a, b) => a[2] - b[2]);
        let pick = cand[0];
        if (cand[1]) { const a = cand[0][1], b = cand[1][1], d = [0, 1, 2].map(k => b[k] - a[k]), L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
          const t = L2 ? Math.max(0, Math.min(1, ((T[0] - a[0]) * d[0] + (T[1] - a[1]) * d[1] + (T[2] - a[2]) * d[2]) / L2)) : 0;
          if (t * 16 > BY[(y & 3) * 4 + (x & 3)] + 0.5) pick = cand[1]; }
        if (pick[0] == null) rest.data[o + 3] = 0; else { rest.data[o] = pick[0][0]; rest.data[o + 1] = pick[0][1]; rest.data[o + 2] = pick[0][2]; rest.data[o + 3] = 255; }
      }
    }
  }
}
// reduceTiles: when a layer's tiles do not fit its VRAM slots, the most alike tiles are merged (a cell drawn with the
// nearest other tile, flipped if that is nearer) until fits(cols) is true; the unused tiles are then dropped.
// Lossy, so it is only used where the budget demands it (BG3's 2bpp clouds and stars). Returns the merges made, or −1
// when the next merge would cost more than maxE (the layer is then half merged: cut it again).
function reduceTiles(lay, fits, bpp, maxE) {
  const dec = (b) => { const o = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let v = 0; for (let q = 0; q < bpp; q++) v |= ((b[(q >> 1) * 16 + y * 2 + (q & 1)] >> (7 - x)) & 1) << q; o[y * 8 + x] = v; } return o; };
  const T = lay.tiles.tiles.map(dec), N = T.length;
  const rgb = (i, v) => v ? C.rgbOf(lay.pals[lay.tpal[i] || 0][v - 1]) : null;
  const px = T.map((t, i) => t.map(v => rgb(i, v)));
  const cost = (a, b, f) => { let e = 0; const B = px[b]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const p = px[a][y * 8 + x], q = B[(f & 2 ? 7 - y : y) * 8 + (f & 1 ? 7 - x : x)];
      if (!p !== !q) e += 200000; else if (p) e += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; } return e; };
  const alive = new Array(N).fill(true), to = new Array(N).fill(null);
  const used = new Set(); for (const c of lay.cols) for (const e of c) used.add(e[1]);
  for (let i = 0; i < N; i++) if (!used.has(i)) alive[i] = false;
  // nearest live neighbour of each live tile
  const best = new Array(N).fill(null);
  const findBest = (a) => { let m = null; for (let b = 0; b < N; b++) if (b !== a && alive[b]) for (let f = 0; f < 4; f++) { const e = cost(a, b, f); if (!m || e < m.e) m = { b, f, e }; } best[a] = m; };
  for (let a = 0; a < N; a++) if (alive[a]) findBest(a);
  let merges = 0;
  while (!fits(lay.cols)) {
    let a = -1; for (let i = 0; i < N; i++) if (alive[i] && best[i] && (a < 0 || best[i].e < best[a].e)) a = i;
    if (a < 0) throw new Error('reduceTiles: cannot fit');
    if (maxE != null && best[a].e > maxE) return -1;   // (the next merge would show: give up, the caller drops something)
    const { b, f } = best[a]; alive[a] = false; merges++;
    for (const c of lay.cols) for (const e of c) if (e[1] === a) { e[1] = b; e[2] ^= f & 1; e[3] ^= f >> 1; }
    for (let i = 0; i < N; i++) if (alive[i] && best[i] && (best[i].b === a || i === b)) findBest(i);
  }
  // drop the dead tiles, renumber
  const ren = new Map(), ts = new C.TileSet(bpp), tpal = [];
  for (let i = 0; i < N; i++) if (alive[i]) { const n = ts.tiles.length; ts.tiles.push(lay.tiles.tiles[i]); tpal[n] = lay.tpal[i]; ren.set(i, n); }
  for (const c of lay.cols) for (const e of c) e[1] = ren.get(e[1]);
  lay.tiles = ts; lay.tpal = tpal;
  return merges;
}
module.exports = { readImg, pix, cutLayer, splitSky, smoothSky, reblendSky, reduceTiles, ART };
