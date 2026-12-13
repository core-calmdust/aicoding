// PETTANTAN! (NEOGEO): pictures (palette letters) -> C ROM sprite tiles, S ROM fix tiles and palettes.
// Every picture is drawn with the browser version's palette letters (bitbox/js/core.js PAL). The NEOGEO shows them in
// their own colours (15-bit, not the Mega Drive's 9): each 16×16 sprite tile picks one of up to 256 palettes of 15
// colours, so a tile only has to fit its own colours. Palettes are packed greedily from the tiles' letter sets.
'use strict';
let PAL = null, RGB = {};
function setPal(p) { PAL = p; RGB = {}; for (const k in p) { const h = p[k]; RGB[k] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; } }
// NEOGEO colour word: bit 15 dark, bits 14/13/12 the low bit of R/G/B, bits 11-8 R4..1, 7-4 G4..1, 3-0 B4..1
function ngWord(l) {
  if (l == null) return 0;
  const [r, g, b] = RGB[l], c = v => Math.min(31, Math.round(v * 31 / 255));
  const R = c(r), G = c(g), B = c(b);
  return ((R & 1) << 14) | ((G & 1) << 13) | ((B & 1) << 12) | ((R >> 1) << 8) | ((G >> 1) << 4) | (B >> 1);
}
const dist = (a, b) => { const p = RGB[a], q = RGB[b], dr = p[0] - q[0], dg = p[1] - q[1], db = p[2] - q[2]; return 3 * dr * dr + 4 * dg * dg + 2 * db * db; };

/* ---------------- palettes ---------------- */
// A palette: 16 slots, slot 0 transparent. Fixed palettes (text) keep their slots; packed ones fill slots as needed.
const pals = [];          // { slots: [16], fixed, set: Set }
const RESERVED = 16;      // 0..15: the fix layer's palettes (HUD), chosen by name below
for (let i = 0; i < 256; i++) pals.push(null);
const named = {};
function fixedPal(name, idx, slots) { const s = new Array(16).fill(null); slots.forEach((l, i) => { s[i] = l; }); pals[idx] = { slots: s, fixed: true }; named[name] = idx; return idx; }
// a sprite text colour: slot 1 the shadow ('1', or what the box fill is), slot 15 the ink
const textPals = {};
function textPal(ink, sh) {
  const k = ink + (sh || '1'); if (textPals[k] != null) return textPals[k];
  const s = new Array(16).fill(null); s[1] = sh || '1'; s[15] = ink;
  for (let i = RESERVED; i < 255; i++) if (!pals[i]) { pals[i] = { slots: s, fixed: true }; textPals[k] = i; return i; }
  throw new Error('out of palettes');
}
function packPal(set) {   // a palette holding every letter of set (a Set of at most 15 letters)
  let best = -1, bestAdd = 99;
  for (let i = RESERVED; i < 255; i++) {
    const p = pals[i]; if (!p || p.fixed) continue;
    let add = 0; for (const l of set) if (!p.set.has(l)) add++;
    if (p.set.size + add <= 15 && add < bestAdd) { best = i; bestAdd = add; if (!add) break; }
  }
  if (best < 0) { for (let i = RESERVED; i < 255; i++) if (!pals[i]) { pals[i] = { set: new Set(), fixed: false }; best = i; break; } }
  if (best < 0) throw new Error('out of palettes');
  for (const l of set) pals[best].set.add(l);
  return best;
}
// a letter set with more than 15 letters: merge the rarest into their nearest kept colour
function reduce(hist, max) {
  const ls = Object.keys(hist).sort((a, b) => hist[b] - hist[a]); if (ls.length <= max) return null;
  const keep = ls.slice(0, max), map = {}; for (const l of ls) map[l] = keep.includes(l) ? l : keep.reduce((b, k) => dist(l, k) < dist(l, b) ? k : b, keep[0]);
  return map;
}

/* ---------------- C ROM tiles ---------------- */
// a tile before encoding: px = 256 letters (null transparent) with a packed palette, or idx = 256 raw indices (text)
const ctiles = [{ blank: true }];   // tile 0: transparent
const ckeys = new Map();
function finishPal(pi) { const p = pals[pi]; if (p.fixed || p.slots) return; p.slots = [null].concat([...p.set]); while (p.slots.length < 16) p.slots.push(null); }
// add a 16×16 tile: returns { t, pal, fl } (t 0 = blank). A tile that is a mirror image of one already in the ROM
// (left-right, upside down or both) shares it: fl is the sprite attribute's mirror bits (1 H, 2 V), which the
// uploader (spra.s) XORs with the frame's own mirroring. noFlip: for tiles drawn through the one-tile path (amb.c),
// which writes the palette alone.
const flipPx = (px, h, v) => { const o = new Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) o[y * 16 + x] = px[(v ? 15 - y : y) * 16 + (h ? 15 - x : x)]; return o; };
function ctile(px, palHint, noFlip) {
  if (px.every(l => l == null)) return { t: 0, pal: 0 };
  const hist = {}; for (const l of px) if (l != null) hist[l] = (hist[l] || 0) + 1;
  const m = reduce(hist, 15); if (m) px = px.map(l => l == null ? null : m[l]);
  const set = new Set(px.filter(l => l != null));
  const pal = palHint != null ? palHint : packPal(set);
  const kf = q => pal + ':' + q.map(l => l || '.').join(''), key = kf(px);
  if (ckeys.has(key)) return { t: ckeys.get(key), pal, fl: 0 };
  if (!noFlip) for (const fl of [1, 2, 3]) { const k = kf(flipPx(px, fl & 1, fl & 2)); if (ckeys.has(k)) return { t: ckeys.get(k), pal, fl }; }
  const t = ctiles.length; ctiles.push({ px, pal }); ckeys.set(key, t); return { t, pal, fl: 0 };
}
function ctileIdx(idx) {   // raw indices 0..15 (text, boxes): the palette is chosen when drawn
  if (idx.every(v => !v)) return { t: 0, pal: 0 };
  const key = 'i:' + idx.join(',');
  if (ckeys.has(key)) return { t: ckeys.get(key), pal: 0 };
  const t = ctiles.length; ctiles.push({ idx }); ckeys.set(key, t); return { t, pal: 0 };
}
function encodeC() {   // -> Buffer, C1/C2 interleaved (as the .neo stores it), padded to whole 512 KB (the emulator masks tile numbers to a power of two and wraps by the size: a 4.5 MB C ROM shows every tile, checked frame by frame against the same tiles padded to 5 MB)
  for (let i = 0; i < 256; i++) if (pals[i] && !pals[i].fixed) finishPal(i);
  let n = ctiles.length * 128, step = 1 << 19, size = step; while (size < n) size += step;
  const out = Buffer.alloc(size);
  ctiles.forEach((T, ti) => {
    if (T.blank) return;
    const o = ti * 128, slot = T.idx ? null : pals[T.pal].slots;
    const ix = T.idx || T.px.map(l => { if (l == null) return 0; const k = slot.indexOf(l); if (k < 1) throw new Error('letter ' + l + ' not in palette ' + T.pal); return k; });
    for (let half = 0; half < 2; half++) for (let y = 0; y < 16; y++) {
      const b = [0, 0, 0, 0];
      for (let x = 0; x < 8; x++) { const v = ix[y * 16 + (half === 0 ? 8 : 0) + x]; for (let pl = 0; pl < 4; pl++) if ((v >> pl) & 1) b[pl] |= 1 << x; }
      const base = o + half * 64 + y * 4; out[base] = b[0]; out[base + 1] = b[2]; out[base + 2] = b[1]; out[base + 3] = b[3];
    }
  });
  return out;
}

/* ---------------- S ROM (fix) tiles ---------------- */
const stiles = [new Array(64).fill(0)];   // tile 0: transparent
const skeys = new Map([['0'.repeat(64), 0]]);
function stile(idx) {   // 64 indices -> tile number
  const k = idx.map(v => v.toString(16)).join('');
  if (skeys.has(k)) return skeys.get(k);
  const t = stiles.length; stiles.push(idx); skeys.set(k, t); if (t >= 4096) throw new Error('S ROM full'); return t;
}
// a fix cell from letters with a fixed palette (one of the reserved 16): returns the map word
function scell(px, pi) {
  const slot = pals[pi].slots; const idx = px.map(l => { if (l == null) return 0; let k = slot.indexOf(l); if (k < 1) { k = 1; let bd = 1e9; for (let i = 1; i < 16; i++) if (slot[i] && dist(slot[i], l) < bd) { bd = dist(slot[i], l); k = i; } } return k; });
  const t = stile(idx); return t ? (pi << 12) | t : 0;
}
function encodeS() {
  const out = Buffer.alloc(128 * 1024);
  stiles.forEach((idx, t) => { const o = t * 32;
    for (let y = 0; y < 8; y++) [0x10, 0x18, 0x00, 0x08].forEach((f, p) => { out[o + f + y] = idx[y * 8 + 2 * p] | (idx[y * 8 + 2 * p + 1] << 4); }); });
  return out;
}

/* ---------------- frames ---------------- */
// an image: { w, h, px: rows of letters } with ox, oy (where its top-left sits from the draw position).
// A frame is its 16 px columns, each trimmed to the tiles that hold something: { dx, dy, n, ents: [tile, attr] × n }.
// attr = palette << 8 | tile bits 16-19 << 4 | mirror bits. Text frames (mode 'idx') hold raw indices and take a palette when drawn.
const frames = [], fnames = new Map();
function addFrame(name, im, ox, oy, mode, opt) {
  opt = opt || {};
  const cols = [], tw = Math.ceil(im.w / 16), th = Math.ceil(im.h / 16);
  const at = (x, y) => y >= 0 && x >= 0 && y < im.h && x < im.w ? im.px[y][x] : null;
  for (let c = 0; c < tw; c++) {
    const ents = [];
    for (let r = 0; r < th; r++) {
      const px = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px.push(at(c * 16 + x, r * 16 + y));
      let e;
      if (mode === 'idx') e = ctileIdx(px.map(v => v || 0));
      else e = ctile(px, opt.pal, opt.noFlip);
      ents.push(e);
    }
    let a = 0, b = ents.length; if (!opt.whole) { while (a < b && !ents[a].t) a++; while (b > a && !ents[b - 1].t) b--; }   // (whole: every tile kept, the chip shrinks the columns alike)
    if (a === b) continue;
    cols.push({ dx: c * 16, dy: r16(a), ents: ents.slice(a, b) });
  }
  const f = { name, w: im.w, h: im.h, ox: ox || 0, oy: oy || 0, cols, mode };
  if (fnames.has(name)) throw new Error('frame twice: ' + name);
  fnames.set(name, frames.length); frames.push(f); return frames.length - 1;
}
const r16 = a => a * 16;
const fid = n => { const i = fnames.get(n); if (i == null) throw new Error('no frame ' + n); return i; };

/* ---------------- helpers ---------------- */
const img = (w, h) => ({ w, h, px: Array.from({ length: h }, () => new Array(w).fill(null)) });
const blit = (dst, src, x0, y0) => { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.px[y][x]; if (c != null && y + y0 >= 0 && y + y0 < dst.h && x + x0 >= 0 && x + x0 < dst.w) dst.px[y + y0][x + x0] = c; } };
const fromCanvas = (cv, x0, y0, w, h) => { const o = img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.px[y][x] = cv.get(x0 + x, y0 + y); return o; };
const scale = (s, k) => { const o = img(s.w * k, s.h * k); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.px[y][x] = s.px[(y / k) | 0][(x / k) | 0]; return o; };

module.exports = { setPal, ngWord, pals, named, fixedPal, textPal, packPal, ctile, ctileIdx, encodeC, stile, scell, encodeS, frames, addFrame, fid, img, blit, fromCanvas, scale, RGB: () => RGB, dist, RESERVED, ctiles };
