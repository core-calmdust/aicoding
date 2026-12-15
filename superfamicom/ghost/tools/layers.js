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
module.exports = { readImg, pix, cutLayer, splitSky, ART };
