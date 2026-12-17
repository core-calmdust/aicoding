// GHOST TRAIN (NEOGEO): RGBA pictures -> C ROM sprite tiles and palettes.
// The art comes from the browser version as true-colour pixels (its backdrops are lit with see-through glows, haze and
// light shafts since #6568), so unlike PETTANTAN! (whose pictures were palette letters) every 16×16 tile here is
// quantised: each tile may use up to 15 colours of one 16-colour palette (slot 0 is see-through), and the tiles of a
// group (a stage's backdrop, the actors…) share that group's palettes. Colours are the NEOGEO's 5:5:5.
//   const Q = require('./ngrgb.js'); const g = Q.group('stage1', 128, 64);   // up to 128 palettes from palette 64
//   const ref = g.tile(rgba16x16);   ...   Q.solve();   ref.t, ref.pal, ref.fl after solving;  Q.encodeC()
'use strict';
const c5 = v => Math.min(31, (v * 31 + 127) / 255 | 0);
const key = (r, g, b) => (r << 10) | (g << 5) | b;           // a colour: 15 bits
const RR = k => (k >> 10) & 31, GG = k => (k >> 5) & 31, BB = k => k & 31;
const d2 = (a, b) => { const dr = RR(a) - RR(b), dg = GG(a) - GG(b), db = BB(a) - BB(b); return 3 * dr * dr + 4 * dg * dg + 2 * db * db; };
// NEOGEO colour word: bit 14/13/12 the low bit of R/G/B, bits 11-8 R4..1, 7-4 G4..1, 3-0 B4..1
const ngWord = k => { const R = RR(k), G = GG(k), B = BB(k); return ((R & 1) << 14) | ((G & 1) << 13) | ((B & 1) << 12) | ((R >> 1) << 8) | ((G >> 1) << 4) | (B >> 1); };

const groups = [];
const tiles = [{ blank: true }];          // the C ROM: tile 0 see-through
function group(name, npal, pal0) {
  const G = { name, npal, pal0, pend: [], pals: null };
  G.tile = (rgba, opt) => {             // rgba: 16*16*4 bytes. -> a ref { t, pal, fl } filled in by solve()
    const px = new Int32Array(256); let any = false;
    for (let i = 0; i < 256; i++) { if (rgba[i * 4 + 3] < 128) px[i] = -1; else { px[i] = key(c5(rgba[i * 4]), c5(rgba[i * 4 + 1]), c5(rgba[i * 4 + 2])); any = true; } }
    const ref = { t: 0, pal: 0, fl: 0 };
    if (!any) return ref;
    G.pend.push({ px, ref, noFlip: opt && opt.noFlip }); return ref;
  };
  // eight tiles the hardware steps through (auto-animation, 3 bits): one palette for the eight, placed at a tile number
  // that is a multiple of 8, never shared or mirrored
  G.tile8 = rgbas => {
    const pxs = rgbas.map(rgba => { const px = new Int32Array(256); for (let i = 0; i < 256; i++) px[i] = rgba[i * 4 + 3] < 128 ? -1 : key(c5(rgba[i * 4]), c5(rgba[i * 4 + 1]), c5(rgba[i * 4 + 2])); return px; });
    const ref = { t: 0, pal: 0, fl: 0, an: 8 };
    G.pend.push({ px: Int32Array.from(pxs.flatMap(a => [...a])), ref, eight: pxs }); return ref;
  };
  groups.push(G); return G;
}
// reduce a histogram (Map colour->count) to at most n colours: repeatedly merge the closest pair (weighted)
function reduce(hist, n) {
  let cs = [...hist.entries()].map(([k, w]) => ({ r: RR(k), g: GG(k), b: BB(k), w, ks: [k] }));
  while (cs.length > n) {
    let bi = 0, bj = 1, bd = Infinity;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], dr = a.r - b.r, dg = a.g - b.g, db = a.b - b.b, d = (3 * dr * dr + 4 * dg * dg + 2 * db * db) * a.w * b.w / (a.w + b.w);
      if (d < bd) { bd = d; bi = i; bj = j; }
    }
    const a = cs[bi], b = cs[bj], w = a.w + b.w;
    cs[bi] = { r: (a.r * a.w + b.r * b.w) / w, g: (a.g * a.w + b.g * b.w) / w, b: (a.b * a.w + b.b * b.w) / w, w, ks: a.ks.concat(b.ks) };
    cs.splice(bj, 1);
  }
  const map = new Map(), out = [];
  for (const c of cs) { const k = key(Math.round(c.r), Math.round(c.g), Math.round(c.b)); out.push(k); for (const o of c.ks) map.set(o, k); }
  return { cols: out, map };
}
const nearest = (k, pal) => { let bi = 0, bd = Infinity; for (let i = 0; i < pal.length; i++) { const d = d2(k, pal[i]); if (d < bd) { bd = d; bi = i; } } return bi; };
// a group's palettes: tiles' colour sets packed greedily into palettes of 15; if that takes more than the group's
// budget, the palettes whose union loses least are merged (reduced to 15) until it fits; every tile then takes the
// palette that draws it best
function solveGroup(G) {
  const T = G.pend.map(p => { const h = new Map(); for (const k of p.px) if (k >= 0) h.set(k, (h.get(k) || 0) + 1);
    if (h.size > 15) { const { map } = reduce(h, 15); const h2 = new Map(); for (const [k, w] of h) { const m = map.get(k); h2.set(m, (h2.get(m) || 0) + w); } return { p, h: h2 }; }
    return { p, h }; });
  // greedy packing, biggest sets first
  const order = T.map((t, i) => i).sort((a, b) => T[b].h.size - T[a].h.size);
  let pals = [];   // { set: Map colour->weight }
  for (const i of order) {
    const h = T[i].h; let best = -1, bestAdd = 99;
    for (let k = 0; k < pals.length; k++) { let add = 0; for (const c of h.keys()) if (!pals[k].set.has(c)) add++; if (pals[k].set.size + add <= 15 && add < bestAdd) { bestAdd = add; best = k; if (!add) break; } }
    if (best < 0) { pals.push({ set: new Map() }); best = pals.length - 1; }
    for (const [c, w] of h) pals[best].set.set(c, (pals[best].set.get(c) || 0) + w);
  }
  // merge down to the budget: the pair whose colours lie closest (each colour of one set to its nearest in the other,
  // by weight) goes first; the union, when over 15, is reduced (a cost table kept per pair, recomputed for the merged one)
  const near = (A, B) => { let e = 0; for (const [c, w] of A) { if (B.has(c)) continue; let bd = Infinity; for (const k of B.keys()) { const d = d2(c, k); if (d < bd) bd = d; } e += bd * w + 1; } return e; };
  const pc = (i, j) => { let un = pals[i].set.size; for (const c of pals[j].set.keys()) if (!pals[i].set.has(c)) un++; return un <= 15 ? -1e9 + un : Math.min(near(pals[i].set, pals[j].set), near(pals[j].set, pals[i].set)); };
  if (pals.length > G.npal) {
    let cost = pals.map((_, i) => pals.map((_, j) => j > i ? pc(i, j) : 0));
    while (pals.length > G.npal) {
      let bi = 0, bj = 1, bc = Infinity;
      for (let i = 0; i < pals.length; i++) for (let j = i + 1; j < pals.length; j++) if (cost[i][j] < bc) { bc = cost[i][j]; bi = i; bj = j; }
      const m = new Map(pals[bi].set); for (const [c, w] of pals[bj].set) m.set(c, (m.get(c) || 0) + w);
      pals[bi] = { set: m.size > 15 ? (() => { const r = reduce(m, 15); const o = new Map(); for (const [c, w] of m) { const q = r.map.get(c); o.set(q, (o.get(q) || 0) + w); } return o; })() : m };
      pals.splice(bj, 1); cost.splice(bj, 1); for (const row of cost) row.splice(bj, 1);
      for (let k = 0; k < pals.length; k++) if (k !== bi) { if (k < bi) cost[k][bi] = pc(k, bi); else cost[bi][k] = pc(bi, k); }
    }
  }
  G.pals = pals.map(p => [...p.set.keys()]);
  // each tile: the palette with the least error (lossless when it fits), then its indices
  for (const { p, h } of T) {
    let bp = 0, be = Infinity;
    for (let k = 0; k < G.pals.length; k++) { const P = G.pals[k]; let e = 0; for (const [c, w] of h) { if (!P.includes(c)) e += d2(c, P[nearest(c, P)]) * w + 1; if (e >= be) break; } if (e < be) { be = e; bp = k; if (!e) break; } }
    const P = G.pals[bp];
    if (p.eight) { p.ref.pal = G.pal0 + bp; p.ref.t = place8(p.eight.map(px => { const idx = new Uint8Array(256); for (let i = 0; i < 256; i++) idx[i] = px[i] < 0 ? 0 : 1 + nearest(px[i], P); return idx; })); continue; }
    const idx = new Uint8Array(256);
    for (let i = 0; i < 256; i++) idx[i] = p.px[i] < 0 ? 0 : 1 + nearest(p.px[i], P);
    p.ref.pal = G.pal0 + bp; Object.assign(p.ref, place(idx, G.pal0 + bp, p.noFlip, P));
  }
}
function mergeCost(a, b) {
  const m = new Map(a); for (const [c, w] of b) m.set(c, (m.get(c) || 0) + w);
  const r = reduce(m, 15); let e = 0; for (const [c, w] of m) e += d2(c, r.map.get(c)) * w; return e;
}
// tiles: shared when the same indices and palette (or a mirror image of one)
const tkeys = new Map();
const flipIdx = (ix, h, v) => { const o = new Uint8Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) o[y * 16 + x] = ix[(v ? 15 - y : y) * 16 + (h ? 15 - x : x)]; return o; };
function place(idx, pal, noFlip, P) {
  const k = pal + ':' + Buffer.from(idx).toString('base64');
  if (tkeys.has(k)) return { t: tkeys.get(k), fl: 0 };
  if (!noFlip) for (const fl of [1, 2, 3]) { const kk = pal + ':' + Buffer.from(flipIdx(idx, fl & 1, fl & 2)).toString('base64'); if (tkeys.has(kk)) return { t: tkeys.get(kk), fl }; }
  if (NEAR && P) { const m = near.find(idx, pal, noFlip, P); if (m) return m; }
  const t = tiles.length; tiles.push({ idx, pal }); tkeys.set(k, t);
  if (NEAR && P) near.add(idx, pal, t, P);
  return { t, fl: 0 };
}
// NG8 (the 8 MB C ROM trial): a tile that differs from one already placed (same palette, same see-through dots) by
// little enough takes that one. The error: the colour distance d2 summed over the dots (NG8_E); a tile's colours are
// looked up through a grid of their mean (a lower bound of the sum), so only near ones are compared
const NEAR = !!process.env.NG8, NEAR_E = +(process.env.NG8_E || 0), NEAR_M = +(process.env.NG8_M || 1e6), NEAR_LOG = [];
const near = (() => {
  const buckets = new Map(), dtab = new Map(), S = 1.5;
  const tab = (pal, P) => { const pk = pal + ':' + P.join(','); let d = dtab.get(pk); if (d) return d; d = new Int32Array(256);   /* (by the colours: the stages' backdrops share their palette numbers) */
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) d[a * 16 + b] = a && b && P[a - 1] != null && P[b - 1] != null ? d2(P[a - 1], P[b - 1]) : (a === b ? 0 : NEAR_M);
    dtab.set(pk, d); return d; };
  // (the see-through dots: all of them must match, or with NG8_M a 4×4 map of the blocks at least half drawn)
  const sig = (idx, P) => { let n = 0, r = 0, g = 0, b = 0; const m = Buffer.alloc(32), q = new Uint8Array(16);
    for (let i = 0; i < 256; i++) if (idx[i]) { m[i >> 3] |= 1 << (i & 7); q[((i >> 6) << 2) | ((i & 15) >> 2)]++; const c = P[idx[i] - 1] || 0; r += RR(c); g += GG(c); b += BB(c); n++; }
    const mk = NEAR_M < 1e6 ? [...q].map(v => v >= 8 ? 1 : 0).join('') : m.toString('base64');
    return { mk, n, v: [r / n * Math.sqrt(3), g / n * 2, b / n * Math.sqrt(2)] }; };
  const cellOf = v => v.map(x => Math.floor(x / S));
  function add(idx, pal, t, P) { const s = sig(idx, P), c = cellOf(s.v), k = pal + '|' + s.mk + '|' + c.join(',');
    let L = buckets.get(k); if (!L) buckets.set(k, L = []); L.push({ t, idx }); }
  function find(idx0, pal, noFlip, P) {
    const d = tab(pal, P); let best = null, be = NEAR_E + 1;
    for (const fl of noFlip ? [0] : [0, 1, 2, 3]) {
      const idx = fl ? flipIdx(idx0, fl & 1, fl & 2) : idx0, s = sig(idx, P); if (!s.n) continue;
      const c = cellOf(s.v), R = Math.ceil(Math.sqrt(NEAR_E / s.n) / S);
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let l = -R; l <= R; l++) {
        const L = buckets.get(pal + '|' + s.mk + '|' + (c[0] + i) + ',' + (c[1] + j) + ',' + (c[2] + l)); if (!L) continue;
        for (const o of L) { let e = 0; const ix = o.idx; for (let q = 0; q < 256 && e < be; q++) e += d[idx[q] * 16 + ix[q]];
          if (e < be) { be = e; best = { t: o.t, fl }; } }
      }
    }
    NEAR_LOG.push(best ? be : -1);
    return best;
  }
  return { add, find };
})();
const p8 = new Map();
function place8(idxs) {
  const k = idxs.map(ix => Buffer.from(ix).toString('base64')).join('|');
  if (p8.has(k)) return p8.get(k);
  while (tiles.length & 7) tiles.push({ blank: true });
  const t = tiles.length; for (const ix of idxs) tiles.push({ idx: ix }); p8.set(k, t); return t;
}
// raw-index tiles (text, boxes): the palette is chosen when drawn
function idxTile(idx) {
  if (idx.every(v => !v)) return { t: 0, pal: 0, fl: 0 };
  const k = 'i:' + Buffer.from(idx).toString('base64');
  if (tkeys.has(k)) return { t: tkeys.get(k), pal: 0, fl: 0 };
  const t = tiles.length; tiles.push({ idx: Uint8Array.from(idx) }); tkeys.set(k, t); return { t, pal: 0, fl: 0 };
}
function solve() { for (const G of groups) if (G.pend.length) { solveGroup(G); G.pend = []; } }
// the palette RAM words of every group (4096 words; unused palettes black)
function palWords(base) {
  const w = base ? base.slice() : new Array(4096).fill(0);
  for (const G of groups) if (G.pals) G.pals.forEach((P, i) => { for (let k = 0; k < 15; k++) w[(G.pal0 + i) * 16 + 1 + k] = P[k] != null ? ngWord(P[k]) : 0; });
  return w;
}
function encodeC() {   // C1/C2 interleaved as the .neo stores it, padded to a power of two (the chip's tile number wraps at it)
  let n = tiles.length * 128, size = 1 << 19; while (size < n) size *= 2;
  const out = Buffer.alloc(size);
  tiles.forEach((T, ti) => {
    if (T.blank) return;
    const o = ti * 128, ix = T.idx;
    for (let half = 0; half < 2; half++) for (let y = 0; y < 16; y++) {
      const b = [0, 0, 0, 0];
      for (let x = 0; x < 8; x++) { const v = ix[y * 16 + (half === 0 ? 8 : 0) + x]; for (let pl = 0; pl < 4; pl++) if ((v >> pl) & 1) b[pl] |= 1 << x; }
      const base = o + half * 64 + y * 4; out[base] = b[0]; out[base + 1] = b[2]; out[base + 2] = b[1]; out[base + 3] = b[3];
    }
  });
  return out;
}
// the sprite attribute word of a tile ref: palette, tile bits 16-19, mirror bits
const attr = r => ((r.pal & 255) << 8) | (((r.t >> 16) & 15) << 4) | (r.an === 8 ? 8 : 0) | (r.fl || 0);
module.exports = { NEAR_LOG, group, groups, solve, palWords, encodeC, idxTile, tiles, attr, ngWord, key, c5 };
