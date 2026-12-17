// GHOST TRAIN (SFC): picture → SNES tiles and palettes.
//   c15(r,g,b)            a colour as SNES BGR555
//   cut(img, bx, by)      the 8×8 block's pixels: null (clear) or BGR555, or null when the block is empty
//   palettize(blocks, o)  shares o.npal palettes of o.ncol colours (+ index 0 clear) among the blocks, as exactly as it can:
//                         blocks whose colours fit a palette keep them; the rest are matched to the closest palette
//   encode(idx, bpp)      64 colour indices → SNES planar tile bytes (2, 4 or 8 bpp)
//   TileSet               dedupes tiles (also flipped) and keeps their bytes
const c15 = (r, g, b) => ((b >> 3) << 10) | ((g >> 3) << 5) | (r >> 3);
const rgbOf = (c) => [(c & 31) * 255 / 31, ((c >> 5) & 31) * 255 / 31, ((c >> 10) & 31) * 255 / 31];
function dist(a, b) {   // perceptual-ish distance between two BGR555 colours (weighted RGB, the "redmean" formula)
  if (a === b) return 0;
  if ((a | b) & 0x8000) return 1e12;   // (a lamp's own entry, 0x8000 + its class: tools/pack.js lamps; nothing else is near it)
  const A = rgbOf(a), B = rgbOf(b), rm = (A[0] + B[0]) / 2, dr = A[0] - B[0], dg = A[1] - B[1], db = A[2] - B[2];
  return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
}
function cut(img, bx, by, alphaCut) {
  const px = new Array(64); let any = false;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = bx * 8 + x, Y = by * 8 + y;
    if (X < 0 || Y < 0 || X >= img.w || Y >= img.h) { px[y * 8 + x] = null; continue; }
    const o = (Y * img.w + X) * 4;
    if (img.data[o + 3] < (alphaCut || 128)) px[y * 8 + x] = null;
    else { const q = img.pseudo && img.pseudo.get(o >> 2); px[y * 8 + x] = q != null ? q : c15(img.data[o], img.data[o + 1], img.data[o + 2]); any = true; }
  }
  return any ? px : null;
}
// k-means of weighted colours into k colours (deterministic seeding: farthest points)
function kmeans(cols, k) {
  // (lamps' entries, 0x8000 + class, are kept as they are: the others share what is left)
  const lamps = [...cols.keys()].filter(c => c & 0x8000);
  if (lamps.length) { const rest = new Map([...cols].filter(([c]) => !(c & 0x8000))); return [...lamps, ...(k > lamps.length && rest.size ? kmeans(rest, k - lamps.length) : [])]; }
  const ent = [...cols.entries()]; if (ent.length <= k) return ent.map(e => e[0]);
  ent.sort((a, b) => b[1] - a[1]);
  const cent = [ent[0][0]];
  while (cent.length < k) { let best = null, bd = -1; for (const [c, w] of ent) { let d = Infinity; for (const q of cent) d = Math.min(d, dist(c, q)); d *= Math.sqrt(w); if (d > bd) { bd = d; best = c; } } cent.push(best); }
  let C = cent.map(rgbOf);
  for (let it = 0; it < 12; it++) {
    const acc = C.map(() => [0, 0, 0, 0]);
    for (const [c, w] of ent) { const p = rgbOf(c); let bi = 0, bd = Infinity; C.forEach((q, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); const a = acc[bi]; a[0] += p[0] * w; a[1] += p[1] * w; a[2] += p[2] * w; a[3] += w; }
    C = acc.map((a, i) => a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : C[i]);
  }
  // snap each centre to the nearest colour actually used (keeps the picture's own colours)
  return [...new Set(C.map(q => { let best = null, bd = Infinity; for (const [c] of ent) { const p = rgbOf(c), d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; best = c; } } return best; }))];
}
function hist(px) { const m = new Map(); for (const c of px) if (c != null) m.set(c, (m.get(c) || 0) + 1); return m; }
function nearest(c, pal) { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const d = dist(c, pal[i]); if (d < bd) { bd = d; bi = i; } } return [bi, bd]; }
// blocks: arrays of 64 (null | BGR555). Returns { pals: [[colours]], pal: [palette per block], idx: [[64 indices]] }
function palettize(blocks, o) {
  const npal = o.npal, ncol = o.ncol, fixed = o.fixed || [];   // fixed: palettes given (kept as they are, used first)
  const BW = o.weight || null;   // (weight: per block, how much its colours count where palettes are shared)
  const H = blocks.map(hist);
  const want = H.map(h => h.size > ncol ? new Set(kmeans(h, ncol)) : new Set(h.keys()));
  const pals = fixed.map(p => new Set(p)), nfix = fixed.length;
  const order = blocks.map((_, i) => i).sort((a, b) => want[b].size - want[a].size);
  const home = new Array(blocks.length).fill(-1);
  for (const i of order) {
    let best = -1, add = Infinity;
    for (let p = 0; p < pals.length; p++) { let n = 0; for (const c of want[i]) if (!pals[p].has(c)) n++; if (p < nfix && n) continue; if (pals[p].size + n <= ncol && n < add) { add = n; best = p; } }
    if (best < 0 && pals.length < npal) { pals.push(new Set()); best = pals.length - 1; }
    if (best >= 0) { for (const c of want[i]) pals[best].add(c); home[i] = best; }
  }
  // blocks that fit nowhere: refine the free palettes with k-means over everything that has to share them
  const left = order.filter(i => home[i] < 0);
  if (left.length) {
    let P = pals.map(s => [...s]);
    for (let it = 0; it < 4; it++) {
      const asg = blocks.map((b, i) => { if (home[i] >= 0 && (it === 0 || home[i] < nfix)) return home[i]; /* (a block on a fixed palette stays there) */ let bp = 0, be = Infinity; for (let p = 0; p < P.length; p++) { let e = 0; for (const [c, w] of H[i]) e += nearest(c, P[p])[1] * w * (BW ? BW[i] : 1); if (e < be) { be = e; bp = p; } } return bp; });
      for (let p = nfix; p < P.length; p++) { const m = new Map(); blocks.forEach((b, i) => { if (asg[i] === p) for (const [c, w] of H[i]) m.set(c, (m.get(c) || 0) + w * (BW ? BW[i] : 1)); }); if (m.size) P[p] = kmeans(m, ncol); }
      asg.forEach((p, i) => home[i] = p);
    }
    for (let p = 0; p < P.length; p++) pals[p] = new Set(P[p]);
  }
  const P = pals.map(s => [...s]);
  const idx = blocks.map((b, i) => b.map(c => c == null ? 0 : 1 + nearest(c, P[home[i]])[0]));
  return { pals: P, pal: home, idx };
}
function encode(idx, bpp) {
  const out = Buffer.alloc(8 * bpp);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = idx[y * 8 + x], bit = 7 - x;
    for (let p = 0; p < bpp; p++) if (v >> p & 1) { const base = (p >> 1) * 16 + y * 2 + (p & 1); out[base] |= 1 << bit; }
  }
  return out;
}
const flipIdx = (idx, f) => { const o = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = idx[(f & 2 ? 7 - y : y) * 8 + (f & 1 ? 7 - x : x)]; return o; };
class TileSet {
  constructor(bpp, flips = true) { this.bpp = bpp; this.flips = flips; this.map = new Map(); this.tiles = []; }
  // → { n, h, v } (tile number and the flips to draw it with)
  add(idx) {
    const k0 = idx.join(',');
    if (this.map.has(k0)) return { n: this.map.get(k0), h: 0, v: 0 };
    if (this.flips) for (const f of [1, 2, 3]) { const k = flipIdx(idx, f).join(','); if (this.map.has(k)) return { n: this.map.get(k), h: f & 1, v: f >> 1 }; }
    const n = this.tiles.length; this.tiles.push(encode(idx, this.bpp)); this.map.set(k0, n); return { n, h: 0, v: 0 };
  }
  bytes() { return Buffer.concat(this.tiles); }
}
const palBytes = (pal, n) => { const b = Buffer.alloc(n * 2); pal.forEach((c, i) => { if (i < n) b.writeUInt16LE(c, i * 2); }); return b; };
module.exports = { c15, rgbOf, dist, cut, kmeans, palettize, encode, TileSet, palBytes, nearest, hist, flipIdx };
