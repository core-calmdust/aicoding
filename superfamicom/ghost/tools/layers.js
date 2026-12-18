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
function cutLayer(im, o) { return cutLayers([im], o)[0]; }
// cutLayers: several pictures cut with one palette set and one tile set (the tutorial's lessons share their world tiles:
// each lesson's layer has its own columns over the same tiles)
function cutLayers(ims, o) {
  const blocks = [], seen = new Map(), wheres = ims.map(im => {
    const ncx = Math.ceil(im.w / 8), ncy = Math.ceil(im.h / 8), where = [];
    for (let cx = 0; cx < ncx; cx++) for (let cy = 0; cy < ncy; cy++) {
      const b = C.cut(im, cx, cy); if (!b) continue;
      const k = b.join(','); let u = seen.get(k); if (u == null) { u = blocks.length; seen.set(k, u); blocks.push(b); }
      where.push([cx, cy, u]);
    }
    return { ncx, ncy, where };
  });
  const P = C.palettize(blocks, { npal: o.npal, ncol: o.ncol, fixed: o.fixed });
  const ts = new C.TileSet(o.bpp), tpal = [], ids = blocks.map((b, i) => {
    // a tile is its colour indices and its palette: the same picture in two palettes is two tiles
    const t = ts.add(P.idx[i].map(v => v)), key = t.n;
    if (tpal[key] != null && tpal[key] !== P.pal[i]) { /* same indices, other palette: make it its own tile */ const n = ts.tiles.length; ts.tiles.push(C.encode(P.idx[i], o.bpp)); tpal[n] = P.pal[i]; return { n, h: 0, v: 0 }; }
    tpal[key] = P.pal[i]; return t;
  });
  return wheres.map(({ ncx, ncy, where }) => {
    const cols = Array.from({ length: ncx }, () => []);
    for (const [cx, cy, u] of where) { const t = ids[u]; cols[cx].push([cy, t.n, t.h, t.v]); }
    for (const c of cols) c.sort((a, b) => a[0] - b[0]);
    return { cols, tiles: ts, tpal, pals: P.pals, ncx, ncy, blocks: blocks.length };
  });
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
  // (a tile with a lamp's own entry (0x8000 + class) is neither merged away nor merged into)
  const lampT = T.map((t, i) => t.some(v => v && (lay.pals[lay.tpal[i] || 0][v - 1] & 0x8000)));
  // (the cost: per pixel a quarter, and per 2×2 the mean in full: two dithers of the same shade merge cheaply, as they
  // look alike from a step back, the moon's halo above all)
  const cost = (a, b, f) => { let e = 0; const B = px[b], S = new Float64Array(48); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const p = px[a][y * 8 + x], q = B[(f & 2 ? 7 - y : y) * 8 + (f & 1 ? 7 - x : x)];
      if (!p !== !q) e += 200000; else if (p) { e += ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / 4; const k = ((y >> 1) * 4 + (x >> 1)) * 3; for (let i = 0; i < 3; i++) S[k + i] += p[i] - q[i]; } }
    for (let k = 0; k < 48; k++) e += S[k] ** 2 / 4; return e; };
  const alive = new Array(N).fill(true), to = new Array(N).fill(null);
  const used = new Set(); for (const c of lay.cols) for (const e of c) used.add(e[1]);
  for (let i = 0; i < N; i++) if (!used.has(i)) alive[i] = false;
  // nearest live neighbour of each live tile
  const best = new Array(N).fill(null);
  const findBest = (a) => { if (lampT[a]) { best[a] = null; return; } let m = null; for (let b = 0; b < N; b++) if (b !== a && alive[b] && !lampT[b]) for (let f = 0; f < 4; f++) { const e = cost(a, b, f); if (!m || e < m.e) m = { b, f, e }; } best[a] = m; };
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
// moonHalo (こあ 2026-12-17「月の周囲がモザイク状なのは治せますか？」): BG3 has 3 colours a tile, and the palettizer took
// the nearest of each tile's own few, so the halo came out in blocks and stray patterns. The halo (game.js moon(): three
// 'screen' glows out to r + 34) is drawn here on fixed steps instead: five shades of it (k-means of the halo as it lies on
// the gradient) in three palettes that overlap ([h1 h2 h3] [h3 h4 h5] [h5 D E], the last with the disc's colours), each
// 8×8 cell on the palette that suits it best, each pixel ordered-dithered between its two nearest (the clear backdrop
// counts as a shade: the gradient line). → the fixed palettes for cutLayer (BG3 keeps 3 of its 6 for the far strip).
const MOONS = { midway: [258, 46, 15], carousel: [60, 58, 13], lake: [226, 44, 14], grave: [232, 58, 19, { up: 16, x0: 140, heal: true }], belfry: [250, 52, 16, { up: 16 }], manor: [236, 50, 15] };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function moonHalo(rest, grad, th, rows, yoff = 0, cut = null) {
  const m = MOONS[th]; if (!m) return null;
  const [ox, oy, mr, mo] = m, R = mr + 34, H = Math.min(rows, rest.h);
  // the moon moved (≤4 px) so the disc sits on whole cells: then the cells that hold the disc hold little halo
  // (mo.up: a moon low enough to reach line 66, where the far strip takes over the sky (with its own parallax), goes up
  // with everything right of mo.x0 (the grave's thin clouds across it), so the disc is never shown twice)
  const mx = Math.round(ox / 8) * 8, my = Math.round(oy / 8) * 8 - ((mo && mo.up) || 0), dx = mx - ox, dy = my - oy;
  if (dx || dy) {
    const src = Uint8ClampedArray.from(rest.data), cl = mo && mo.x0 != null ? (x, y) => x >= mo.x0 && y >= 0 : (x, y) => (x - ox) ** 2 + (y - oy) ** 2 <= (R + 2) ** 2;
    const rect = mo && mo.x0 != null, ya = rect ? 0 : Math.max(0, oy - R - 8), yb = rect ? H : Math.min(H, oy + R + 8), xa = rect ? mo.x0 : Math.max(0, ox - R - 8), xb = rect ? rest.w : Math.min(rest.w, ox + R + 8);
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
      const o = (y * rest.w + x) * 4, sx = x - dx, sy = y - dy;
      if (cl(sx, sy) && sx >= 0 && sy >= 0 && sx < rest.w && sy < H) { const so = (sy * rest.w + sx) * 4; for (let i = 0; i < 4; i++) rest.data[o + i] = src[so + i]; }
      else if (cl(x, y)) rest.data[o + 3] = 0;
    }
  }
  const at = (x, y) => { const o = (y * rest.w + x) * 4; return rest.data[o + 3] >= 128 ? C.c15(rest.data[o], rest.data[o + 1], rest.data[o + 2]) : grad[y]; };
  const inHalo = (x, y) => (x - mx) ** 2 + (y - my) ** 2 <= R * R, inDisc = (x, y) => (x - mx + 0.5) ** 2 + (y - my + 0.5) ** 2 <= (mr + 0.5) ** 2,
    inRim = (x, y) => (x - mx + 0.5) ** 2 + (y - my + 0.5) ** 2 <= (mr + 2) ** 2;   // (the disc's soft edge: kept out of the halo's shades)
  // what is not the halo (bunting, clouds, cloud streaks, stars): the halo is round, so per distance from the moon its
  // light over the gradient is the median of that ring; a pixel far from it is the theme's own. A cell with several such
  // pixels is left as it is (to the palettizer), one with a stray star or two is drawn as halo.
  const rr = (x, y) => Math.round(Math.sqrt((x - mx) ** 2 + (y - my) ** 2));
  const ring = Array.from({ length: R + 2 }, () => [[], [], []]);
  for (let y = Math.max(0, my - R); y < Math.min(H, my + R + 1); y++) for (let x = Math.max(0, mx - R); x < Math.min(rest.w, mx + R + 1); x++) {
    if (!inHalo(x, y)) continue; const c = C.rgbOf(at(x, y)), g = C.rgbOf(grad[y]), d = rr(x, y); for (let i = 0; i < 3; i++) ring[d][i].push(c[i] - g[i]); }
  const med = ring.map(r => r.map(v => { v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; }));
  const decor = (x, y) => { if (inRim(x, y)) return false; const c = C.rgbOf(at(x, y)), g = C.rgbOf(grad[y]), m = med[rr(x, y)]; let e = 0; for (let i = 0; i < 3; i++) e += Math.abs(c[i] - g[i] - m[i]); return e > 60; };
  // (mo.heal: the thin clouds drawn across the moon (the graveyard) came out as hard dark bars over a still disc: here
  // the moon is shown clear, the clouds' pixels in the halo taken back to the ring's light and in the disc to its face)
  if (mo && mo.heal) {
    const face = new Map(); for (let y = my - mr; y <= my + mr; y++) for (let x = mx - mr; x <= mx + mr; x++) if (y >= 0 && y < H && inDisc(x, y)) { const c = at(x, y); face.set(c, (face.get(c) || 0) + 1); }
    const f0 = [...face.entries()].sort((a, b) => b[1] - a[1])[0][0], fl = C.rgbOf(f0), L = (v) => v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    const set = (x, y, v) => { const o = (y * rest.w + x) * 4; rest.data[o] = Math.round(Math.max(0, Math.min(255, v[0]))); rest.data[o + 1] = Math.round(Math.max(0, Math.min(255, v[1]))); rest.data[o + 2] = Math.round(Math.max(0, Math.min(255, v[2]))); rest.data[o + 3] = 255; };
    for (let y = Math.max(0, my - R); y < Math.min(H, my + R + 1); y++) for (let x = Math.max(0, mx - R); x < Math.min(rest.w, mx + R + 1); x++) {
      if (!inHalo(x, y)) continue;
      if (inDisc(x, y)) { if (L(C.rgbOf(at(x, y))) < L(fl) * 0.6) set(x, y, fl); continue; }
      if (inRim(x, y) ? L(C.rgbOf(at(x, y))) < L(fl) * 0.3 : decor(x, y)) { const g = C.rgbOf(grad[y]), m = med[rr(x, y)]; set(x, y, [g[0] + m[0], g[1] + m[1], g[2] + m[2]]); }
    }
  }
  // the halo's shades (the disc's own two colours apart)
  const hh = new Map(); let dc = new Map();
  for (let y = Math.max(0, my - R); y < Math.min(H, my + R + 1); y++) for (let x = Math.max(0, mx - R); x < Math.min(rest.w, mx + R + 1); x++) {
    if (!inHalo(x, y)) continue; const c = at(x, y);
    if (inDisc(x, y)) { dc.set(c, (dc.get(c) || 0) + 1); continue; }
    if (inRim(x, y) || decor(x, y)) continue;
    if (c === grad[y]) continue; hh.set(c, (hh.get(c) || 0) + 1);
  }
  const lum = (c) => { const [r, g, b] = C.rgbOf(c); return r * 0.3 + g * 0.59 + b * 0.11; };
  const h = C.kmeans(hh, 4).sort((a, b) => lum(a) - lum(b));
  while (h.length < 4) h.push(h[h.length - 1]);
  const discAll = [...dc.entries()].sort((a, b) => b[1] - a[1]);
  const disc = discAll.slice(0, 2).map(e => e[0]);
  // the disc's cells: their halo (what lies just round the disc) gets a shade of its own, the mean of it
  const hd = new Map(), dcell = (x, y) => { for (let yy = y & ~7; yy < (y & ~7) + 8; yy++) for (let xx = x & ~7; xx < (x & ~7) + 8; xx++) if (inDisc(xx, yy)) return true; return false; };
  for (let y = Math.max(0, my - R); y < Math.min(H, my + R + 1); y++) for (let x = Math.max(0, mx - R); x < Math.min(rest.w, mx + R + 1); x++) {
    if (!inHalo(x, y) || inRim(x, y)) continue; const c = at(x, y); if (c === grad[y] || !dcell(x, y)) continue; hd.set(c, (hd.get(c) || 0) + 1); }
  const X = h[3];
  // (cut: the sky's line where the far strip takes over (66): the halo would go on below it at the far strip's own
  // parallax and break off there as the screen scrolls (こあ 2026-12-17「ズレ」); it fades out over the 16 lines above,
  // ordered-dithered into the gradient, and is gone below)
  const faded = (q) => cut != null && !q.dec && (q.y >= cut || (cut - q.y) * 16 / 16 <= BAYER[(q.y & 3) * 4 + (q.x & 3)] + 0.5);
  // [h0 h1 h2] the outer halo, [h2 h3 D] the inner halo and the disc's edge cells, [X D E] the cells the disc fills
  const PALS = [[h[0], h[1], h[2]], [h[2], h[3], disc[0]], [X, ...disc]];
  const lin = (c) => C.rgbOf(c);
  // per cell its palette, per pixel the dither between its two nearest (null = clear)
  // (yoff: the cells' rows start at yoff + 8k: the far strip takes the sky's lower rows on a grid 2 lines down, pack.js)
  const rowsAt = []; if (yoff) rowsAt.push([0, yoff]); for (let y = yoff; y < H; y += 8) rowsAt.push([y, Math.min(H, y + 8)]);
  for (const [y0, y1] of rowsAt) for (let cx = 0; cx * 8 < rest.w; cx++) {
    let any = false; for (let y = y0; y < y1; y++) for (let x = cx * 8; x < cx * 8 + 8; x++) if (inHalo(x, y)) any = true;
    if (!any) continue;
    let nd = 0, dsk = false; for (let y = y0; y < y1; y++) for (let x = cx * 8; x < cx * 8 + 8; x++) { if (inHalo(x, y) && decor(x, y)) nd++; if (inDisc(x, y)) dsk = true; }
    // (a cell with the theme's own pixels in it (cloud streaks, cloud edges) is drawn on the halo's shades too, those
    // pixels on their nearest shade undithered, when the shades can show them; else (the bunting) it is left alone)
    if (nd && !dsk) { let ok = true; for (let y = y0; y < y1 && ok; y++) for (let x = cx * 8; x < cx * 8 + 8; x++) if (inHalo(x, y) && decor(x, y)) {
      const t = C.rgbOf(at(x, y)); let e = Infinity; for (const c of [grad[y], ...PALS[0], ...PALS[1].slice(0, 2)]) { const v = C.rgbOf(c); e = Math.min(e, Math.abs(v[0] - t[0]) + Math.abs(v[1] - t[1]) + Math.abs(v[2] - t[2])); }
      if (e > 60) { ok = false; break; } }
      if (!ok) continue; }
    const px = []; let hasDisc = false;
    for (let y = y0; y < y1; y++) for (let x = cx * 8; x < cx * 8 + 8; x++) { if (!inHalo(x, y)) { px.push(null); continue; } const d = inRim(x, y); if (inDisc(x, y)) hasDisc = true; px.push({ x, y, c: at(x, y), d, rim: d && !inDisc(x, y), dec: !d && decor(x, y) }); }
    // a cell that also holds pixels outside the halo (stars): those stay as they were only if the palette has them
    // (in the disc's cells, which the disc almost fills, the halo dithers between its own shade and the disc's darker colour)
    const cand = (p, y) => (p === 2 ? [PALS[2][0], PALS[2][2]].map(c => ({ c })) : [{ c: grad[y], clear: true }].concat((p === 1 ? PALS[1].slice(0, 2) : PALS[0]).map(c => ({ c }))));
    const pick = (q, cs) => { const t = lin(q.c); let a = null, b = null, da = Infinity, db = Infinity;
      for (const k of cs) { const v = lin(k.c), d = (v[0] - t[0]) ** 2 + (v[1] - t[1]) ** 2 + (v[2] - t[2]) ** 2; if (d < da) { b = a; db = da; a = k; da = d; } else if (d < db) { b = k; db = d; } }
      if (!b || da === 0 || q.dec) return a;
      const va = lin(a.c), vb = lin(b.c), ab = [vb[0] - va[0], vb[1] - va[1], vb[2] - va[2]], L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
      const u = L2 ? Math.max(0, Math.min(1, ((t[0] - va[0]) * ab[0] + (t[1] - va[1]) * ab[1] + (t[2] - va[2]) * ab[2]) / L2)) : 0;
      return u * 16 > BAYER[(q.y & 3) * 4 + (q.x & 3)] + 0.5 ? b : a; };
    const discCol = (q, p) => { const cs = (q.rim ? [grad[q.y]] : []).concat(PALS[p]), n = C.nearest(q.c, cs)[0]; return q.rim && n === 0 ? null : cs[n]; };   // (the disc never clear, its rim may be)
    let best = -1, be = Infinity;
    for (let p = 0; p < 3; p++) {
      if (hasDisc ? p === 0 : p === 2) continue;
      let e = 0; for (const q of px) if (q) { const k = q.d ? { c: discCol(q, p) || grad[q.y] } : pick(q, cand(p, q.y)); const v = lin(k.c), t = lin(q.c); e += (v[0] - t[0]) ** 2 + (v[1] - t[1]) ** 2 + (v[2] - t[2]) ** 2; }
      if (e < be) { be = e; best = p; }
    }
    for (const q of px) if (q) {
      const o = (q.y * rest.w + q.x) * 4;
      let c;
      if (q.d) { c = discCol(q, best); if (c === null) { rest.data[o + 3] = 0; continue; } }
      else { const k = pick(q, cand(best, q.y)); if (k.clear || faded(q)) { rest.data[o + 3] = 0; continue; } c = k.c; }
      const [r, g, b] = C.rgbOf(c); rest.data[o] = Math.round(r); rest.data[o + 1] = Math.round(g); rest.data[o + 2] = Math.round(b); rest.data[o + 3] = 255;
    }
  }
  return PALS;
}
module.exports = { readImg, pix, cutLayer, cutLayers, splitSky, smoothSky, reblendSky, reduceTiles, moonHalo, ART };
