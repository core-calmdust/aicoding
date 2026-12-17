// GHOST TRAIN (PC Engine): the story scenes over the world (CONTINUE?, GAME OVER) from their captures
// (tools/extract-scenes.js → build/scene/*.bin) → build/scenes.bin (page 3 of the card: tools/packall.py) and
// build/scenes.h. Played by src/scene.c. claude/pce-ghost-spec.md §6.6.
//
// The screen is the browser's 320 × 240 as it is. The world stays behind, still, its camera on whole tiles (scene.c):
// screen cell (col c, row r) shows world BAT (camx / 8 + c, camy / 8 + r − 2) for rows 2-28 and the HUD's BAT rows 60,
// 61 for rows 0, 1. A scene is a movie:
//   - its 'bg' groups are composited, frame by frame, into 8×8 tiles that take the place of the world's cells (BG
//     palettes 12, 13; a cell the scene leaves shows the world again, from scene.c's copy of its BAT palettes);
//   - the world's cells are shown in one of three palette sets: A (0 .. P−1: dimmed, and outside GAME OVER's round of
//     light the dark too), B (P .. 2P−1: dimmed only: inside the round of light), C (2P .. 3P−1: B lit by the beam);
//   - its 'grid' and 'obj' groups are 16×16 sprites (palettes 0 .. 12), what a later 'bg' group covers cut out of them,
//     GAME OVER's dark laid into those drawn before it;
//   - tiles and cells are brought into VRAM ahead of need (the slot freed is the one used again latest), a budget of
//     cycles a frame.
// What the ROM draws itself: CONTINUE?'s tickets and arrow (the choice is the player's), the CREDIT digit (1 or 2),
// GAME OVER's SCORE line.
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const SC = require('./scenecap'), LZ = require('./lzw');
const B = path.join(__dirname, '../build');
const PAL = JSON.parse(fs.readFileSync(B + '/art/themes.json')).pal;
const W = 320, H = 240, NC = 40, NR = 29, PY = 16, PH = 212;
const STAT = process.env.SC_STAT || '';

// ---- colours: a key is the VCE value (9 bits, GGGRRRBBB); −1 clear ----
const q = (v) => ((v * 7 + 127) / 255) | 0;
const KH = new Map();
// (snapped to the game's own colours first: a rotated picture's edges come out of the canvas blended)
const PALRGB = Object.values(PAL).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
let SNAP = true;   // (off after forceKeys: a screen's soft glow (the title's moon) is of its own shades)
const snap = (h) => { const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  if (!SNAP) return [r, g, b];
  let bd = 1e9, bc = null; for (const c of PALRGB) { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < bd) { bd = d; bc = c; } }
  return bc; };
const FORCED = new Map();   // (a snapped colour 'r,g,b' → its key: forceKeys)
const keyHex = (h) => { let k = KH.get(h); if (k === undefined) { const [r, g, b] = snap(h), f = FORCED.get(r + ',' + g + ',' + b);
  k = f !== undefined ? f : (q(g) << 6) | (q(r) << 3) | q(b); KH.set(h, k); } return k; };
// a screen's colours (hex strings → pixel counts) each to a VCE colour of its own: the most used first, each the nearest
// (OKLab) not taken yet (the 512 colours' plain rounding makes near ones one: the title's wheel, (43,35,80), on its sky,
// (36,22,64), was gone)
const oklab = (r, g, b) => { const l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; r = l(r); g = l(g); b = l(b);
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * L + 0.7936177850 * M - 0.0040720468 * S, 1.9779984951 * L - 2.4285922050 * M + 0.4505937099 * S, 0.0259040371 * L + 0.7827717662 * M - 0.8086757660 * S]; };
function forceKeys(counts, apart) {   // (apart: hex colours that each take a colour of their own, however near)
  SNAP = false; const ap = new Set((apart || []).map((h) => snap(h).join(',')));
  const n = new Map(); for (const [h, c] of counts) { const s = snap(h).join(','); n.set(s, (n.get(s) || 0) + c); }
  const V = []; for (let k = 0; k < 512; k++) V.push([k, oklab(((k >> 3) & 7) * 255 / 7, (k >> 6) * 255 / 7, (k & 7) * 255 / 7)]);
  const owner = new Map();   // (a VCE colour → the OKLab of the colour that took it)
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  let all = 0; for (const c of n.values()) all += c;
  for (const [s, c] of [...n].sort((a, b) => b[1] - a[1])) { const o = oklab(...s.split(',').map(Number)); let bd = 1e9, bk = -1, nd = 1e9, nk = -1;
    for (const [k, v] of V) { const d = d2(v, o); if (d < nd) { nd = d; nk = k; } if (!owner.has(k) && d < bd) { bd = d; bk = k; } }
    // (a shade of one already in, or a colour of a few dots (a soft glow's steps): the nearest, taken or not; else the
    // glow's steps come out rings each its own colour)
    if (owner.has(nk) && !ap.has(s) && (c < all / 500 || d2(owner.get(nk), o) < 0.035 ** 2)) { FORCED.set(s, nk); continue; }
    owner.set(bk, o); FORCED.set(s, bk); }
  KH.clear();
}
// a colour of no picture of the screen (the beam's lit colours: averages) to the nearest (OKLab) of the 512
const nearKey = (h) => { const o = oklab(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)); let bd = 1e9, bk = 0;
  for (let k = 0; k < 512; k++) { const v = oklab(((k >> 3) & 7) * 255 / 7, (k >> 6) * 255 / 7, (k & 7) * 255 / 7), d = (v[0] - o[0]) ** 2 + (v[1] - o[1]) ** 2 + (v[2] - o[2]) ** 2; if (d < bd) { bd = d; bk = k; } }
  return bk; };
const keyPal = (c) => keyHex(PAL[c].slice(1));
const K0 = keyPal('0');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const LOADED = new Map(), load = (n) => { if (!LOADED.has(n)) LOADED.set(n, v8.deserialize(fs.readFileSync(path.join(B, 'scene', n + '.bin')))); return LOADED.get(n); };
// a capture's pictures as Int16Arrays of keys
function pics(cap) {
  const t8 = new Map(), c16 = new Map(), im = new Map();
  const arr = (p) => Int16Array.from(p.px, (h) => h ? keyHex(h) : -1);
  return {
    t8: (id) => { let v = t8.get(id); if (!v) t8.set(id, v = arr(SC.parse(cap.tiles8[id], 8, 8))); return v; },
    c16: (id) => { let v = c16.get(id); if (!v) c16.set(id, v = arr(SC.parse(cap.cells16[id], 16, 16))); return v; },
    img: (id) => { let v = im.get(id); if (!v) { const p = SC.parse(cap.imgs[id]); im.set(id, v = { w: p.w, h: p.h, px: arr(p) }); } return v; },
  };
}

// ---- palettes (as the SFC port's tools/scene.js): sets of keys → n palettes of 15 ----
function solvePals(sets, n, split) {
  if (STAT) { const all = new Set(); sets.forEach((s) => s.forEach((k) => all.add(k))); console.error("solvePals", sets.length, "sets", all.size, "colours", "max set", Math.max(...sets.map((s) => s.size)), "into", n); }
  const uniq = [...new Map(sets.map((s) => [[...s].sort().join(','), s])).values()].sort((a, b) => b.size - a.size);
  try { return solveOrder(uniq, n, split).pals; } catch (e) { if (!split) throw e; }
  let best = null, seed = 1;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF) / 0x80000000;
  for (let k = 0; k < 400; k++) {
    const order = uniq.map((s) => [s.size + rnd() * 8, s]).sort((a, b) => b[0] - a[0]).map((e) => e[1]);
    try { const r = solveOrder(order, n, split); if (!best || r.splits < best.splits) best = r; } catch (e) { }
  }
  if (!best) throw new Error('palettes: full');
  return best.pals;
}
function solveOrder(uniq, n, split) {
  const pals = []; while (pals.length < n) pals.push([]);
  let splits = 0;
  for (const s of uniq) {
    let best = -1, add = 99;
    for (let i = 0; i < n; i++) { const miss = [...s].filter((k) => !pals[i].includes(k)).length; if (pals[i].length + miss <= 15 && miss < add) { add = miss; best = i; } }
    if (best >= 0) { for (const k of s) if (!pals[best].includes(k)) pals[best].push(k); continue; }
    if (!split) throw new Error('palettes: no room for ' + [...s].join(','));
    splits++;
    const miss = [...s].filter((k) => !pals.some((p) => p.includes(k)));
    for (const k of miss) { const order = pals.map((p, i) => [i, [...s].filter((x) => p.includes(x)).length]).filter(([i]) => pals[i].length < 15).sort((x, y) => y[1] - x[1]); if (!order.length) throw new Error('palettes: full'); pals[order[0][0]].push(k); }
  }
  return { pals, splits };
}
function coverPals(pals, s) {
  const one = pals.findIndex((p) => [...s].every((k) => p.includes(k))); if (one >= 0) return [one];
  const left = new Set(s), out = [];
  while (left.size) { let bi = -1, bn = 0; pals.forEach((p, i) => { const n = [...left].filter((k) => p.includes(k)).length; if (n > bn) { bn = n; bi = i; } }); if (bi < 0) throw new Error('colour in no palette'); out.push(bi); for (const k of [...left]) if (pals[bi].includes(k)) left.delete(k); }
  return out;
}

// ---- tile formats ----
function bgTile(px, pal) {   // 64 keys → 16 words (planes 0/1 rows, then 2/3)
  const b = Buffer.alloc(32);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = px[y * 8 + x]; if (k < 0) continue; const c = pal.indexOf(k) + 1; if (c <= 0) throw new Error('bg colour');
    for (let p = 0; p < 4; p++) if ((c >> p) & 1) b[(p >> 1) * 16 + y * 2 + (p & 1)] |= 0x80 >> x; }
  return b;
}
function sprCell(px, pal, w = 16, h = 16) {   // w × h keys → its cells (each: 64 words, plane 0's 16 rows, 1's, 2's, 3's), left to right, then down
  if (w > 16 || h > 16) { const out = []; for (let cy = 0; cy < h; cy += 16) for (let cx = 0; cx < w; cx += 16) { const q = new Int16Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) q[y * 16 + x] = px[(cy + y) * w + cx + x]; out.push(sprCell(q, pal)); } return Buffer.concat(out); }
  const b = Buffer.alloc(128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = px[y * 16 + x]; if (k < 0) continue; const c = pal.indexOf(k) + 1; if (c <= 0) throw new Error('sprite colour');
    for (let p = 0; p < 4; p++) if ((c >> p) & 1) b.writeUInt16LE(b.readUInt16LE(p * 32 + y * 2) | (0x8000 >> x), p * 32 + y * 2); }
  return b;
}

// ---- a movie ----
// spec: { cap, T, layers: [{ name, dy(t), dx }] in drawing order, dark: index of the first layer drawn after the dark
//   (GAME OVER), hole(t) → [cx, cy, r, lv] | null, dim(t) (0..16), beamUpTo }
const BUILT = new Map();
function build(spec) { if (BUILT.has(spec.cap)) return BUILT.get(spec.cap); const r = build1(spec); BUILT.set(spec.cap, r); return r; }
function build1(spec) {
  const { cap, T } = spec, P = pics(cap);
  const tiles = new Map(), tileList = [];   // bg tiles (deduped by pixels)
  const tileOf = (px) => { const s = px.join(','); let e = tiles.get(s); if (!e) { e = { id: tileList.length, px, set: new Set([...px].filter((k) => k >= 0)) }; tiles.set(s, e); tileList.push(e); } return e; };
  const pieces = new Map(), pieceList = [];
  const pieceOf = (px) => { const s = px.length + ':' + px.join(','); let e = pieces.get(s); if (!e) { e = { id: pieceList.length, px, w: px.length >> 4, set: new Set([...px].filter((k) => k >= 0)) }; pieces.set(s, e); pieceList.push(e); } return e; };
  // a row of 16 × 16 pieces (x → 256 keys) into sprites: two side by side as one 32 × 16 (the PC Engine's double width)
  const pairUp = (row, y, out) => { const xs = row.map((e) => e[0]), get = (i) => row[i][1];
    for (let i = 0; i < xs.length; i++) { const x = xs[i], a = get(i), b = xs[i + 1] === x + 16 ? get(i + 1) : null;
      if (b) { const q = new Int16Array(512); for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { q[yy * 32 + xx] = a[yy * 16 + xx]; q[yy * 32 + 16 + xx] = b[yy * 16 + xx]; } out.push([x, y, pieceOf(q).id]); i++; }
      else out.push([x, y, pieceOf(a).id]); } };
  const frames = [], hudCols = new Set();
  for (let t = 0; t < T; t++) {
    const hole = spec.hole ? spec.hole(t) : null, dk = hole ? Math.round(hole[3]) : 0;
    const dark = (x, y) => { if (!dk || y < PY || y >= PY + PH) return false; const dx = x + 0.5 - hole[0], dy = y + 0.5 - hole[1]; if (dx * dx + dy * dy < hole[2] * hole[2]) return false; return BAYER[(y & 3) * 4 + (x & 3)] < dk; };
    // the bg layers' cells this frame: per layer Map(cell → 64 keys)
    const L = spec.layers.map((ly) => {
      const g = cap.groups[ly.name]; if (!g || g.empty || g.kind !== 'bg') return null;
      const m = new Map(), dy = ly.dy ? ly.dy(t) : 0, f = g.frames[t];
      f.forEach((id, k) => { if (id < 0) return; const c = g.x / 8 + (k % g.cols), r = (g.y + dy) / 8 + ((k / g.cols) | 0); if (c < 0 || c >= NC || r < 0 || r >= NR) return; m.set(r * 64 + c, P.t8(id)); });
      return m;
    });
    const opaqueAfter = (li, x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const cell = (y >> 3) * 64 + (x >> 3), o = (y & 7) * 8 + (x & 7);
      for (let j = li + 1; j < L.length; j++) { const m = L[j]; if (!m) continue; const p = m.get(cell); if (p && p[o] >= 0) return true; } return false; };
    // the bg composite
    const cells = new Map();
    spec.layers.forEach((ly, li) => {
      if (li === spec.dark && dk) for (const [cell, px] of cells) { const r = cell >> 6, c = cell & 63; let o = null;
        for (let i = 0; i < 64; i++) if (px[i] >= 0 && dark(c * 8 + (i & 7), r * 8 + (i >> 3))) { if (!o) o = Int16Array.from(px); o[i] = K0; }
        if (o) cells.set(cell, o); }
      const m = L[li]; if (!m) return;
      for (const [cell, px] of m) { const o = cells.get(cell); if (!o) { cells.set(cell, px); continue; } const n = Int16Array.from(o); for (let i = 0; i < 64; i++) if (px[i] >= 0) n[i] = px[i]; cells.set(cell, n); }
    });
    // (a cell in the HUD's rows 0-1, such as the sign's top or its chains: the ROM shows the HUD's letters under it as
    // sprites behind the background, which its see-through pixels show)
    for (const cell of cells.keys()) if (cell >> 6 < 2) hudCols.add(cell & 63);
    const bg = new Map(); for (const [cell, px] of cells) bg.set(cell, tileOf(px).id);
    // the sprites: front first (the last drawn first)
    const spr = [];
    for (let li = spec.layers.length - 1; li >= 0; li--) {
      const ly = spec.layers[li], g = cap.groups[ly.name]; if (!g || g.empty || g.kind === 'bg') continue;
      const dy = ly.dy ? ly.dy(t) : 0, dx = ly.dx || 0, pre = spec.dark !== undefined && li < spec.dark;
      const inst = [], lp = [];   // [x, y, w, h, px]; the layer's 16 × 16 pieces [x, y, keys]
      if (g.kind === 'grid') g.frames[t].forEach((id, k) => { if (id >= 0) inst.push([g.x + dx + (k % g.cols) * 16, g.y + dy + ((k / g.cols) | 0) * 16, 16, 16, P.c16(id)]); });
      else for (const [, im, x, y] of g.frames[t].slice().reverse()) { const I = P.img(im); inst.push([x + dx, y + dy, I.w, I.h, I.px]); }
      for (const [x0, y0, w, h, px0] of inst) {
        let px = px0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (px[i] < 0) continue; const X = x0 + x, Y = y0 + y;
          if (opaqueAfter(li, X, Y) || X < 0 || X >= W || Y < 0 || Y >= H) { if (px === px0) px = Int16Array.from(px0); px[i] = -1; }
          else if (pre && dark(X, Y)) { if (px === px0) px = Int16Array.from(px0); px[i] = K0; } }
        for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const q16 = new Int16Array(256).fill(-1); let any = false;
          for (let yy = 0; yy < 16 && y + yy < h; yy++) for (let xx = 0; xx < 16 && x + xx < w; xx++) { const v = px[(y + yy) * w + x + xx]; q16[yy * 16 + xx] = v; if (v >= 0) any = true; }
          if (any) lp.push([x0 + x, y0 + y, q16]); }
      }
      // (the layer's pieces side by side on one line, as pairs: its pieces don't overlap each other, front first kept)
      const byY = new Map(); for (const [x, y, q] of lp) { let r = byY.get(y); if (!r) byY.set(y, r = []); r.push([x, q]); }
      for (const [y, r] of byY) { r.sort((a, b) => a[0] - b[0]); const seen = new Set(), ok = r.filter(([x]) => !seen.has(x) && seen.add(x)); if (ok.length === r.length) pairUp(r, y, spr); else for (const [x, q] of r) spr.push([x, y, pieceOf(q).id]); }
    }
    // the world's cells: their palette set (0 A, 1 B, 2 C)
    const mode = new Uint8Array(NR * 64);
    if (hole) for (let r = 2; r < NR; r++) for (let c = 0; c < NC; c++) { const dx = c * 8 + 4 - hole[0], dy = r * 8 + 4 - hole[1]; if (dx * dx + dy * dy < hole[2] * hole[2]) mode[r * 64 + c] = 1; }
    let lit = 0;
    const bm = cap.rec.storyBeam && cap.rec.storyBeam[t] && cap.rec.storyBeam[t][0];
    if (bm && (spec.beamUpTo === undefined || t < spec.beamUpTo)) {
      const [ox, oy, a, len, h, lv] = bm, hh = h * 0.8;
      lit = lv >= 7 ? 2 : 1;
      for (let r = 2; r < NR; r++) for (let c = 0; c < NC; c++) { if (hole && !mode[r * 64 + c]) continue; let n = 0;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const dx = c * 8 + x + 0.5 - ox, dy = r * 8 + y + 0.5 - oy, d = Math.hypot(dx, dy); if (d > len || d < 1) continue; let da = Math.atan2(dy, dx) - a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; if (Math.abs(da) <= hh) n++; }
        if (n >= 20) mode[r * 64 + c] = 2; }
    }
    frames.push({ bg, spr, mode, lit, dim: spec.dim(t), dark: dk, hole: !!hole });
  }
  // the HUD's letters as sprites: groups of 4 columns (32 × 16) from column hc0
  // (hn: the most groups the ROM may make, each from a column the scene takes, over a letter, 4 on)
  const hmask = Buffer.alloc(5); let hn = 0; for (let c = 0; c < 40; c++) if (hudCols.has(c)) hmask[c >> 3] |= 1 << (c & 7);
  for (let c = 0; c < 40; c++) if (hudCols.has(c)) { hn++; c += 3; }
  const hc0 = Math.min(...hudCols);
  return { frames, tileList, pieceList, hc0, hn, hmask };
}

// ---- the slots: Belady with a budget (the SFC port's allocate) ----
// (a slot the last frame shows may take a new piece: the ROM sends it once the raster has passed where it shows; u:
// [key, slot, the key it held])
function allocate(need, nSlots, size, budget, pre, look, pool, cap) {
  const T = need.length, next = new Map();
  need.forEach((s, t) => { for (const k of s) { let a = next.get(k); if (!a) next.set(k, a = []); a.push(t); } });
  const nextUse = (k, t) => { const a = next.get(k); if (!a) return 1e9; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return lo < a.length ? a[lo] : 1e9; };
  const slotOf = new Map(), held = nSlots.map((n) => new Array(n).fill(null));
  const ups = [], miss = [], where = [];
  for (let t = -pre; t < T; t++) {
    let left = budget(t); const u = [], fresh = new Set();
    const want = t >= 0 ? need[t] : new Set();
    // (a slot the last frame showed can only be written once the raster has passed its last row there: the late rows' work
    // runs past the frame's end. So such a slot only when no other will do, and never for a key not yet needed)
    const shown = t >= 1 ? need[t - 1] : null;
    const place = (k, until, must) => {
      const Hh = held[pool(k)]; let best = -1, far = -1;
      for (let pass = 0; pass < (must ? 2 : 1) && best < 0; pass++)
        for (let i = 0; i < Hh.length; i++) { const h = Hh[i]; if (h === null) { best = i; far = 1e10; break; } if (want.has(h) || fresh.has(h)) continue; if (!pass && shown && shown.has(h)) continue; const nu = nextUse(h, Math.max(0, t)); if (nu > far && nu > until) { far = nu; best = i; } }
      if (best < 0) return false;
      const old = Hh[best]; if (old !== null) slotOf.delete(old);
      Hh[best] = k; slotOf.set(k, best); fresh.add(k); u.push([k, best, old]); left -= size(k); return true;
    };
    for (const k of want) if (!slotOf.has(k)) { if (left <= 0 || !place(k, t, true)) miss.push([t, k]); }   // (one over the frame's share rather than none: a packed cell can be over a low cap)
    const stop = new Set();
    // (what is needed later: as the frame's time allows, cap(t), and within the budget)
    const b0 = budget(t), c0 = cap ? cap(t) : b0, room = () => Math.min(left, c0 - (b0 - left));
    for (let a = Math.max(0, t + 1); a < Math.min(T, t + look) && room() > 0 && stop.size < nSlots.length; a++) for (const k of need[a]) { if (slotOf.has(k) || stop.has(pool(k))) continue; if (room() < size(k)) { if (size(k) <= c0) stop.add(pool(k)); continue; } place(k, a); }
    ups.push(u);
    if (t >= 0) { const w = new Map(); for (const k of want) if (slotOf.has(k)) w.set(k, slotOf.get(k)); where.push(w); }
  }
  return { ups, miss, where };
}

// ---- the blob (page 3): bank-sized pieces, never across a bank ----
class Blob {
  constructor() { this.b = Buffer.alloc(0); this.parts = []; }
  put(buf, align) {   // → byte offset
    let o = this.b.length; if (align && o % align) o += align - (o % align);
    if ((o >> 13) !== ((o + buf.length - 1) >> 13)) o = (o + 8191) & ~8191;
    if (buf.length > 8192) throw new Error('blob piece over a bank');
    if (o > this.b.length) this.b = Buffer.concat([this.b, Buffer.alloc(o - this.b.length)]);
    this.b = Buffer.concat([this.b, buf]); return o;
  }
}
const far3 = (buf, o, at) => { buf[at] = o >> 13; buf.writeUInt16LE(o & 8191, at + 1); };

// cycles (the 6280's block transfer to the VDC: 6 a byte, and setting up)
const C_TILE = 32 * 6 + 120, C_CELL = 128 * 6 + 120;
const OPS = {};
const BUDGET = +(process.env.SC_BUDGET || 30000);
const PRE = 8, LOOK = 60;
const ROWK = (r) => ((32 + r * 8) * 57 + 127) >> 7 << 10;   // (scene.c ROWK: the time the raster has passed screen row r)
const LASTROW = 29;   // (the screen's last row: lines 232-239)

function encode(name, m, opt, blob) {
  const { frames, tileList, pieceList } = m, T = frames.length;
  // palettes: the scene's bg tiles (2), its sprites (13, a piece may be drawn once per palette it needs)
  const bgPals = solvePals([...new Set(frames.flatMap((f) => [...f.bg.values()]))].map((id) => tileList[id].set).concat(opt.bgExtra || []), 2, false);
  const usedP = [...new Set(frames.flatMap((f) => f.spr.map((s) => s[2])))];
  const sprPals = solvePals(usedP.map((id) => pieceList[id].set).concat(opt.sprExtra || []), 12, true);   // (12: the HUD's letters)
  // a piece per palette it needs
  const split = new Map(); const parts = []; const partOf = new Map();
  const partId = (px, pal) => { const s = pal + ':' + px.length + ':' + px.join(','); let e = partOf.get(s); if (!e) { e = { id: parts.length, px, pal, w: px.length >> 4 }; partOf.set(s, e); parts.push(e); } return e.id; };
  const splitOf = (id) => { let r = split.get(id); if (r) return r; const e = pieceList[id], cv = coverPals(sprPals, e.set), done = new Set();
    r = cv.map((pi) => { const keep = new Set([...e.set].filter((k) => sprPals[pi].includes(k) && !done.has(k))); keep.forEach((k) => done.add(k)); return partId(cv.length === 1 ? e.px : e.px.map((k) => keep.has(k) ? k : -1), pi); });
    split.set(id, r); return r; };
  const sprAt = frames.map((f) => { const o = []; for (const [x, y, id] of f.spr) for (const p of splitOf(id)) o.push([x, y, p]); return o; });
  if (process.env.SC_DUMP) for (const t of process.env.SC_DUMP.split(',').map(Number)) console.error(name, t, JSON.stringify(frames[t].spr.map(([x, y]) => [x, y])));
  // the per-line sprite count (16 at most on a line) and the frame's entries
  let maxLine = 0, maxN = 0, worstT = 0; const over16 = [];
  sprAt.forEach((l, t) => { maxN = Math.max(maxN, l.length); const c = new Int16Array(H + 32); for (const [y, n] of [...l.map((e) => [e[1], parts[e[2]].w >> 4]), ...(opt.extra ? opt.extra(t) : []), [0, m.hn * 2]]) for (let k = 0; k < 16; k++) if (y + k >= 0 && y + k < H) c[y + k] += n; const mx = Math.max(...c); if (mx > 16) over16.push(t + ':' + mx + '@' + c.indexOf(mx)); if (mx > maxLine) { maxLine = mx; worstT = t; } });
  if (process.env.SC_CNT) { const h = {}; sprAt.forEach((l, t) => { const k = l.length; (h[k] = h[k] || []).push(t); }); for (const k of Object.keys(h).map(Number).sort((a, b) => b - a).slice(0, 6)) console.log(name, k, h[k].length, h[k].slice(0, 12).join(",")); }
  if (STAT && over16.length) console.error(name, 'lines over 16 sprites', over16.length, over16.slice(0, 20).join(' '));
  // slots
  const kOf = (p) => (parts[p].w > 16 ? 'w' : 's') + p;
  const need = frames.map((f, t) => new Set([...[...f.bg.values()].map((id) => 'b' + id), ...sprAt[t].map((s) => kOf(s[2]))]));
  const NB = opt.NB, NS = opt.NS, NW = opt.NW;
  const pkd = new Map(), packed = (id) => { let b = pkd.get(id); if (!b) { const e = parts[id]; b = LZ.pack(sprCell(e.px, sprPals[e.pal], e.w)); pkd.set(id, b); } return b; };   // (the cells packed: scenea.s sc_lzv)
  const PK = +(process.env.SC_PK || (opt.pack ? 99 : 0)), rawP = new Set(process.env.SC_NOPACK ? parts.map((_, i) => i) : parts.map((_, i) => i).filter((i) => LZ.cost(packed(i)) > PK * (parts[i].w > 16 ? C_CELL * 2 - 120 : C_CELL)));   // (cells kept unpacked: where unpacking them would make a frame miss one)
  const size = (k) => k[0] === 'b' ? C_TILE : rawP.has(+k.slice(1)) ? (k[0] === 'w' ? C_CELL * 2 - 120 : C_CELL) : LZ.cost(packed(+k.slice(1)));
  if (process.env.SC_PEAK) { for (const c of ['s', 'w', 'b']) { let mx = 0, at = 0; need.forEach((n, t) => { const u = new Set([...n, ...(t ? need[t - 1] : [])].filter((k) => k[0] === c)); if (u.size > mx) { mx = u.size; at = t; } }); const now = [...need[at]].filter((k) => k[0] === c).length; console.log(name, c, 'peak', mx, 'at', at, 'now', now); } }
  // (a frame's time for uploads ahead of need: less where its own cells change a lot, or its palettes)
  const cellsAt = frames.map((f, t) => { if (!t) return NR * NC; const g = frames[t - 1]; let n = 0;
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = r * 64 + c; if (f.mode[i] !== g.mode[i] || f.bg.get(i) !== g.bg.get(i)) n++; } return n; });
  const palAt = frames.map((f, t) => !t || f.dim !== frames[t - 1].dim || f.dark !== frames[t - 1].dark || f.lit !== frames[t - 1].lit);
  const BUD = BUDGET * (+process.env.SC_BUD || opt.bud || 1);   // (a scene's own budget: GAME OVER's busier frames)
  const cap = (t) => t < 0 ? BUD * 2 : Math.max(4000, Math.min(BUD, 85000 - cellsAt[t] * 200 - (palAt[t] ? 40000 : 0)));
  let A;
  for (let it = 0; ; it++) {
    A = allocate(need, [NB, NS, NW], size, (t) => t < 0 ? BUD * 2 : BUD, PRE, LOOK, (k) => k[0] === 'b' ? 0 : k[0] === 's' ? 1 : 2, cap);
    // (opt.rawT: frames found slow on the ROM (a decompression on top of a busy frame): their own uploads kept raw)
    if (!A.miss.length && opt.rawT && it < 60) { let n = 0; for (const t of opt.rawT) for (const [k] of A.ups[t + PRE] || []) { const id = +k.slice(1); if (k[0] !== 'b' && !rawP.has(id)) { rawP.add(id); n++; } } if (n) continue; }
    if (!A.miss.length || it > 60) break;
    // (each miss: its frame's and the frames' before it new cells unpacked, the nearest first)
    let n = 0; for (const [t] of A.miss) for (let a = t; a >= Math.max(-PRE, t - LOOK) && n < 4 * (it + 1); a--) for (const [k] of A.ups[a + PRE]) { const id = +k.slice(1); if (k[0] !== 'b' && !rawP.has(id)) { rawP.add(id); n++; } }
    if (!n) break;
  }
  if (STAT || process.env.SC_RAW) console.error(name, 'cells unpacked', rawP.size, 'of', new Set([...need].flatMap((x) => [...x]).filter((k) => k[0] !== 'b')).size);
  // (the lowest screen row where each key shows in each frame: a slot it leaves takes its new piece once the raster has
  // passed it)
  const lastRow = frames.map((f, t) => { const m = new Map(), up = (k, r) => { if (!(m.get(k) >= r)) m.set(k, r); };
    for (const [cell, id] of f.bg) if (cell >> 6 <= LASTROW) up('b' + id, cell >> 6);
    for (const [x, y, p] of sprAt[t]) if (x > -16 && x < W && y > -16 && y < H) up(kOf(p), Math.min(LASTROW, Math.max(0, (y + 15) >> 3)));
    return m; });
  const slotOfK = (k, t) => { const s = A.where[t].get(k); return k[0] === 'w' ? NS + s : s; };
  { const has = new Map(); A.ups.forEach((u, f) => { for (const [k, sl] of u) has.set(k[0] + sl, k); const t = f - PRE; if (t < 0) return;
      for (const [, , p] of sprAt[t]) { const k = kOf(p), sl = A.where[t].get(k); if (sl !== undefined && has.get(k[0] + sl) !== k) throw new Error(name + ': slot check ' + t + ' ' + k); } }); }
  if (A.miss.length) { const ex = A.miss.slice(0, 8).map(([t, k]) => t + ':' + k).join(' '); throw new Error(name + ': ' + A.miss.length + ' not in VRAM in time (' + ex + ')'); }
  // the tiles and cells into the blob
  const tAt = new Map(), pAt = new Map();
  const tileAt = (id) => { let o = tAt.get(id); if (o === undefined) { const e = tileList[id], p = bgPals.findIndex((pl) => [...e.set].every((k) => pl.includes(k))); if (p < 0) throw new Error('bg tile palette'); o = blob.put(bgTile(e.px, bgPals[p]), 32); tAt.set(id, { o, p }); return tAt.get(id); } return o; };
  const partAt = (id) => { let o = pAt.get(id); if (o === undefined) { const e = parts[id]; o = rawP.has(id) ? blob.put(sprCell(e.px, sprPals[e.pal], e.w), 128) + 0x100000 : blob.put(packed(id)); pAt.set(id, o); } return o; };
  // the frames
  const recs = [];
  let vram = new Int32Array(NR * 64).fill(0);   // the ROM's BAT: scene value, or the world in palette set m (0..2)
  let lastLit = -1, ops = 0, maxOps = 0, maxUp = 0;
  const vals = (t) => {   // this frame's BAT values
    const v = new Int32Array(NR * 64), f = frames[t];
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) v[r * 64 + c] = f.mode[r * 64 + c];
    for (const [cell, id] of f.bg) { const e = tileAt(id), sl = A.where[t].get('b' + id); v[cell] = 0x8000 | (e.p << 14) | sl; }
    return v;
  };
  // a frame: its header, its sprites (front first: x, y s16, the cell's slot, the palette), then its groups of work,
  // each [the screen row the raster must have passed (255: none), tile uploads, cell uploads, BAT runs] + those, in
  // order: an upload into a slot the last frame shows waits for the raster to pass where it showed; a BAT cell waits
  // for the raster to pass it (the frame on the screen shows the last frame whole: the next shows this one, with its
  // sprites) and for its tile's upload
  let maxWait = 0, deferred = 0;
  for (let f = 0; f < PRE + T; f++) {
    const t = f - PRE, U = A.ups[f];
    const hdr = Buffer.alloc(12);
    const G = new Map(), grp = (key) => { let g = G.get(key); if (!g) G.set(key, g = { ub: [], us: [], cells: [] }); return g; };
    const upKey = new Map();
    for (const [k, sl, old] of U) {
      const key = t >= 1 && old !== null && lastRow[t - 1].has(old) ? lastRow[t - 1].get(old) : 255;
      upKey.set(k, key); (k[0] === 'b' ? grp(key).ub : grp(key).us).push([k, sl]);
    }
    maxUp = Math.max(maxUp, U.reduce((a, [k]) => a + size(k), 0));
    if (t >= 0) {
      const v = vals(t), fb = frames[t].bg;
      // (a frame with more changed cells than a frame's time: the world's own cells changing set (the dark's dither)
      // wait a frame, every other one first: they show as they were, a frame longer)
      { // the frame's time (a model of scene.c / scenea.s, in cycles): the palettes when they change, the sprites, the
        // uploads, then row by row behind the raster (a row's work starts when the raster has passed it), all done before
        // the raster comes round to the screen's top again; past that, the world's cells' changes of set wait a frame,
        // from the bottom rows up, every other one first (they show as they were, a frame longer)
        const fr = frames[t], pr = t > 0 ? frames[t - 1] : null;
        const t0 = (!pr || fr.dim !== pr.dim || fr.dark !== pr.dark || fr.lit !== pr.lit ? 45000 : 6000) + 15000 + U.reduce((a, [k]) => a + size(k), 0);
        const ww = [], oth = new Int32Array(NR), wn = new Int32Array(NR);
        for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = r * 64 + c; if (v[i] === vram[i]) continue; if (r >= 2 && v[i] < 0x8000 && vram[i] < 0x8000) { wn[r]++; ww.push(i); } else oth[r]++; }
        const fits = () => { let x = t0; for (let r = 0; r < NR; r++) { if (!wn[r] && !oth[r]) continue; x = Math.max(x, ROWK(r)) + 600 + wn[r] * 100 + oth[r] * 250; } return x <= 116 * 1024; };
        ww.sort((a, b) => (b >> 6) - (a >> 6) || (((b >> 6) + b) & 1) - (((a >> 6) + a) & 1));
        for (const i of ww) { if (fits()) break; v[i] = vram[i]; wn[i >> 6]--; deferred++; }
        if (process.env.SC_X && name === process.env.SC_X) { let x = t0; for (let r = 0; r < NR; r++) { if (!wn[r] && !oth[r]) continue; x = Math.max(x, ROWK(r)) + 600 + wn[r] * 100 + oth[r] * 250; } console.error("model", t, t0 >> 10, x >> 10, [...oth].join(","), [...wn].join(",")); }
        let n = 0; for (let i = 0; i < v.length; i++) if (v[i] !== vram[i]) n++;
        if (process.env.SC_MIX && n > 200) { const k = {}; for (let i = 0; i < v.length; i++) if (v[i] !== vram[i]) { const kk = (vram[i] >= 0x8000 ? 's' : 'w') + (v[i] >= 0x8000 ? 's' : 'w'); k[kk] = (k[kk] || 0) + 1; } console.error(name, t, JSON.stringify(k)); } }
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = r * 64 + c; if (v[i] === vram[i]) continue;
        const k = fb.has(i) ? 'b' + fb.get(i) : null, uk = k && upKey.has(k) ? upKey.get(k) : -1;
        grp(Math.max(r > LASTROW ? -1 : r, uk === 255 ? -1 : uk)).cells.push(i); }
      if (G.has(-1)) { const g = G.get(-1); G.delete(-1); const e = grp(255); e.cells.push(...g.cells); }
      for (const [, g] of G) g.cells.sort((a, b) => a - b);
      var vNow = v;
    }
    const parts3 = [];
    const keys = [...G.keys()].sort((a, b) => (a === 255 ? -1 : a) - (b === 255 ? -1 : b));
    let nv = 0;
    for (const key of keys) { const g = G.get(key);
      const ubB = Buffer.alloc(g.ub.length * 5); g.ub.forEach(([k, sl], i) => { const e = tileAt(+k.slice(1)); ubB.writeUInt16LE(sl, i * 5); far3(ubB, e.o, i * 5 + 2); });
      const usB = Buffer.alloc(g.us.length * 4); g.us.forEach(([k, sl], i) => { usB[i * 4] = k[0] === 'w' ? NS + sl : sl; far3(usB, partAt(+k.slice(1)), i * 4 + 1); });
      // (runs: cells side by side in a row; one unchanged cell between two is written again rather than start a run.
      // A run of the world's own cells changing set only (rows 2 ..: not the HUD's) is a delta run: scenea.s reads
      // each cell's word and moves its palette from set to set, a byte a cell: old set × 3 + new set)
      const runs = []; const isW = (i) => (i >> 6) >= 2 && vram[i] < 0x8000 && vNow[i] < 0x8000;
      for (const i of g.cells) { const last = runs[runs.length - 1], d = isW(i);
        if (last && last[2] === d && (i >> 6) === (last[0] >> 6) && i - last[0] - last[1].length <= 1 && last[1].length < 60 && (i - last[0] - last[1].length === 0 || !d || isW(i - 1))) { if (i - last[0] - last[1].length === 1) last[1].push(i - 1); last[1].push(i); }
        else runs.push([i, [i], d]); }
      if (key !== 255 && key > maxWait) maxWait = key;
      const rn = runs.reduce((a, [, vv]) => a + vv.length, 0); nv += rn;
      const rB = Buffer.alloc(runs.reduce((a, [, vv, d]) => a + 3 + vv.length * (d ? 1 : 2), 0));
      { let o = 0; for (const [cell, vv, d] of runs) { rB.writeUInt16LE(cell | (d ? 0x8000 : 0), o); rB[o + 2] = vv.length; o += 3;
          for (const i of vv) { if (d) rB[o++] = vram[i] * 3 + vNow[i]; else { rB.writeUInt16LE(vNow[i], o); o += 2; } } } }
      if (runs.length > 255 || g.ub.length > 255 || g.us.length > 255) throw new Error(name + ': a frame too full');
      if (process.env.SC_GRP && name === 'GAME OVER' && t === +process.env.SC_GRP) console.error('key', key, 'ub', g.ub.length, 'us', g.us.length, 'cells', runs.map(([c, vv]) => (c >> 6) + ':' + (c & 63) + 'x' + vv.length).join(' '));
      parts3.push(Buffer.from([key, g.ub.length, g.us.length, runs.length]), ubB, usB, rB);
    }
    // (an unchanged cell written again inside a run wrote the value it has: the model is the same)
    if (t >= 0) for (let i = 0; i < vNow.length; i++) vram[i] = vNow[i];
    ops += nv; maxOps = Math.max(maxOps, nv); if (process.env.SC_OPS) { (OPS[name] = OPS[name] || []).push(nv); if (f === PRE + T - 1) console.error(name, OPS[name].map((x, i) => x > 150 ? (i - PRE) + ":" + x : "").filter(Boolean).join(" ")); }
    const sl = t >= 0 ? sprAt[t].filter(([x, y]) => x > -16 && x < W && y > -16 && y < H) : [];
    const sB = Buffer.alloc(sl.length * 6); sl.forEach(([x, y, p], i) => { sB.writeInt16LE(x, i * 6); sB.writeInt16LE(y, i * 6 + 2); sB[i * 6 + 4] = slotOfK(kOf(p), t); sB[i * 6 + 5] = parts[p].pal; });
    if (sl.length > 64 || keys.length > 255) throw new Error(name + ': a frame too full');
    hdr[0] = keys.length; hdr[3] = sl.length;
    if (t >= 0) { const fr = frames[t]; hdr[4] = fr.dim; hdr[5] = fr.dark; hdr[6] = fr.lit; hdr[7] = opt.rise ? opt.rise(t) & 255 : 0; hdr[8] = opt.lift ? opt.lift(t) : 0; hdr[9] = opt.flags ? opt.flags(t) : 0; }
    else hdr[9] = 0x80;   // (before the movie: uploads only)
    recs.push(blob.put(Buffer.concat([hdr, sB, ...parts3])));
  }
  const ft = Buffer.alloc(recs.length * 3); recs.forEach((o, i) => far3(ft, o, i * 3));
  const ftO = blob.put(ft);
  const pal = Buffer.alloc((2 + 13) * 32);
  bgPals.forEach((p, i) => p.forEach((k, j) => pal.writeUInt16LE(k, i * 32 + (j + 1) * 2)));
  sprPals.forEach((p, i) => p.forEach((k, j) => pal.writeUInt16LE(k, 64 + i * 32 + (j + 1) * 2)));
  const palO = blob.put(pal);
  const st = { T, pre: PRE, bgTiles: tileList.length, pieces: parts.length, NB, NS, NW, hud: m.hn, maxSprLine: maxLine + '@' + worstT, maxSpr: maxN, maxOps, deferred, avgOps: (ops / T).toFixed(0), maxUpCycles: maxUp, sprPals: sprPals.map((p) => p.length).join(','), bgPals: bgPals.map((p) => p.length).join(',') };
  if (STAT) console.error(name, st);
  if (m.hn > 8) throw new Error(name + ": the HUD's letters in over 8 groups (scene.h ZHG: rowhit 22 .. 29)");
  return { ftO, palO, n: recs.length, st, hc0: m.hc0, hn: m.hn, hmask: m.hmask, bgPals, sprPals, tileAt, partId, partAt, parts, A };
}

// a picture cut into its 16×16 pieces (from its top left): [dx, dy, 256 keys]
// (cut32: in 32 × 32 pieces, the PC Engine's biggest sprite but one, which take four cells in a row)
const cut = (im, S = 16) => { const out = []; for (let y = 0; y < im.h; y += S) for (let x = 0; x < im.w; x += S) { const q = new Int16Array(S * S).fill(-1); let any = false;
  for (let yy = 0; yy < S && y + yy < im.h; yy++) for (let xx = 0; xx < S && x + xx < im.w; xx++) { const v = im.px[(y + yy) * im.w + x + xx]; q[yy * S + xx] = v; if (v >= 0) any = true; }
  if (any) out.push([x, y, q, S]); } return out; };
const setOf = (q16) => new Set([...q16].filter((k) => k >= 0));
// a look the ROM puts itself (n ≤ 8 pieces, 8 cells at most): n, x s16, y s16, then per piece dx s8, dy s8, palette
// (| 0x10: 32 × 32, four cells), its cells (far)
function look(e, blob, ps, x, y) {
  if (ps.length > 8 || ps.reduce((a, [, , , S]) => a + (S === 32 ? 4 : 1), 0) > 8) throw new Error('a look of ' + ps.length + ' pieces');
  const b = Buffer.alloc(64); b[0] = ps.length; b.writeInt16LE(x, 1); b.writeInt16LE(y, 3);
  ps.forEach(([dx, dy, q, S], i) => { const p = e.sprPals.findIndex((pl) => [...setOf(q)].every((k) => pl.includes(k))); if (p < 0) throw new Error('a look\'s piece in no one palette');
    b.writeInt8(dx, 5 + i * 6); b.writeInt8(dy, 6 + i * 6); b[7 + i * 6] = p | (S === 32 ? 0x10 : 0); far3(b, blob.put(sprCell(q, e.sprPals[p], S, S), 128), 8 + i * 6); });
  return b;
}

// ---- CONTINUE? ----
// the movie: contB (the CREDIT line without its number); the tickets (YES / NO, on / off), the arrow and the number
// are the ROM's (sprites)
function buildCont(blob) {
  const cap = load('contB'), cap1 = load('cont1_1'), c01 = load('cont0_1'), c02 = load('cont0_2'), T = cap.T;
  const rise = (t) => Math.round((cap.calc.by[t] - 58) / 8) * 8;
  const m = build({ cap, T, dim: (t) => Math.min(12, t),
    layers: [{ name: 'rail' }, { name: 'grin' }, { name: 'heh' }, { name: 'cart' }, { name: 'drop' }, { name: 'ghost' }, { name: 'booth', dy: rise }, { name: 'digit', dy: rise }] });
  const P0 = pics(cap), P1 = pics(cap1);
  const tk = (c, P, i) => { for (let t = 20; t < T; t++) { const e = c.groups.ticket.frames[t].find((q) => q[0] === i); if (e) return { im: P.img(e[1]), x: e[2], y: e[3] }; } };
  const looks = [tk(cap, P0, 0), tk(cap1, P1, 0), tk(cap1, P1, 1), tk(cap, P0, 1)];   // YES on, YES off, NO on, NO off
  const yOn = cap.groups.ticket.frames.map((f) => (f.find((q) => q[0] === 0) || [0, 0, 0, 0])[3]);
  const restY = looks[1].y;   // (an unchosen ticket's y at rest)
  const lift = (t) => restY - yOn[t];
  const af = cap.groups.arrow.frames.findIndex((f) => f.length), ar = cap.groups.arrow.frames[af][0];
  const arrow = { im: P0.img(ar[1]), dx: ar[2] - looks[0].x, dy: ar[3] - yOn[af] };
  // the number: CREDIT 1 / 2 less the line without it (the booth at rest)
  const num = (c) => { const Pc = pics(c), g = c.groups.booth, gb = cap.groups.booth, t9 = 100; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const px = new Map();
    g.frames[t9].forEach((id, k) => { const idb = gb.frames[t9][k]; if (id === idb) return; const a = id >= 0 ? Pc.t8(id) : null, b = idb >= 0 ? P0.t8(idb) : null; const cx = g.x + (k % g.cols) * 8, cy = g.y + ((k / g.cols) | 0) * 8;
      for (let i = 0; i < 64; i++) { const va = a ? a[i] : -1, vb = b ? b[i] : -1; if (va === vb || va < 0) continue; const X = cx + (i & 7), Y = cy + (i >> 3); px.set(X + ',' + Y, va); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); } });
    const w = x1 - x0 + 1, h = y1 - y0 + 1, im = { w, h, px: new Int16Array(w * h).fill(-1) }; for (const [k, v] of px) { const [X, Y] = k.split(',').map(Number); im.px[(Y - y0) * w + X - x0] = v; }
    return { im, x: x0, y: y0 }; };
  const cr = [num(c01), num(c02)];
  if (STAT) console.error("tickets", looks.map((L) => L.im.w + "x" + L.im.h).join(" "));
  const tkP = looks.map((L) => cut(L.im, 32)), arP = cut(arrow.im), crP = cr.map((c) => cut(c.im));
  const sprExtra = [...tkP, arP, ...crP].flatMap((L) => L.map(([, , q16]) => setOf(q16)));
  const NB = +(process.env.SC_NB || 165), NS = +(process.env.SC_NS || 7), NW = +(process.env.SC_NW || 11);   // (the least VRAM: /tmp search)
  // (the tickets' and arrow's pieces on the lines, for the count of sprites a line)
  const extra = (t) => { if (t < 0) return []; const dy = rise(t), o = []; tkP.slice(0, 2).forEach((ps, i) => { const L = looks[i * 2]; for (const [dx, dy2, , S] of ps) for (let k = 0; k < S; k += 16) o.push([L.y + dy - (i ? 0 : lift(t)) + dy2 + k, S >> 4]); }); return o; };
  const e = encode('CONTINUE', m, { NB, NS, NW, rise, lift, sprExtra, flags: (t) => (t >> 3) & 1, extra, pack: 1 }, blob);
  const lk = Buffer.concat([...looks.map((L, i) => look(e, blob, tkP[i], L.x, restY)), look(e, blob, arP, arrow.dx, arrow.dy), ...cr.map((c, i) => look(e, blob, crP[i], c.x, c.y))]);
  return { e, lk, nx: 8 * 4 + 1 + 2 };   // (the four tickets' looks all kept: YES on, off, NO on, off)
}

// ---- GAME OVER ----
function buildOver(blob) {
  const cap = load('over'), T = cap.T;
  const drop = (t) => Math.round((cap.calc.sgy[t] - 56) / 8) * 8;
  const m = build({ cap, T, dim: (t) => Math.min(11, (t / 2) | 0), hole: (t) => cap.calc.hole[t],
    layers: [{ name: 'rail' }, { name: 'cart' }, { name: 'roll' }, { name: 'stella' }, { name: 'stars' }, { name: 'torch' }, { name: 'ghost' }, { name: 'boo' },
      { name: 'grin' }, { name: 'haha' }, { name: 'sign', dy: drop }, { name: 'chain' }, { name: 'plate' }], dark: 8 });
  // the SCORE line's letters (each with its shadow)
  const GL = 'SCORE0123456789', gl = [...GL].map((ch) => { const p = SC.parse(cap.calc.glyph[ch], 16, 16); return cut({ w: 16, h: 16, px: Int16Array.from(p.px, (h) => h ? keyHex(h) : -1) }); });
  const NB = +(process.env.SC_NB || 183), NS = +(process.env.SC_NS || 11), NW = +(process.env.SC_NW || 12);   // (the least VRAM)
  const e = encode('GAME OVER', m, { NB, NS, NW, pack: 1, bud: 0.75, rawT: Array.from({ length: 31 }, (_, i) => 185 + i), sprExtra: gl.flatMap((L) => L.map(([, , q16]) => setOf(q16))), extra: (t) => t > 70 ? new Array(13).fill([214, 1]) : [] }, blob);
  const lk = Buffer.concat(gl.map((ps) => look(e, blob, ps, 0, 0)));
  if (cap.calc.adv !== 7 || cap.calc.w12 !== 95) throw new Error('SCORE: letters ' + cap.calc.adv + ' wide, the line ' + cap.calc.w12);
  return { e, lk, nx: GL.length };
}

if (require.main === module && !process.env.SC_DUMP) {
  const blob = new Blob();
  blob.put(Buffer.alloc(8192));   // (bank 0: the headers)
  const sc = [buildCont(blob), buildOver(blob)];
  // the headers: per scene 32 bytes: frames (PRE + T) u16, T u16, PRE, NS, NB u16, the frames' table (far), the
  // palettes (far: BG 12, 13 then sprites 0-12, 16 words each), the extra cells, its looks (far)
  const hd = Buffer.alloc(8192);
  sc.forEach(({ e, lk, nx }, i) => { const o = i * 32; hd.writeUInt16LE(e.n, o); hd.writeUInt16LE(e.st.T, o + 2); hd[o + 4] = e.st.pre; hd[o + 5] = e.st.NS; hd.writeUInt16LE(e.st.NB, o + 6);
    far3(hd, e.ftO, o + 8); far3(hd, e.palO, o + 11); hd[o + 14] = nx; hd[o + 15] = e.st.NW; far3(hd, blob.put(lk), o + 16); hd[o + 20] = e.hn; e.hmask.copy(hd, o + 21); });
  hd.copy(blob.b, 0);
  fs.writeFileSync(B + '/scenes.bin', blob.b);
  const most = (k) => Math.max(...sc.map((s) => s.e.st[k]));
  fs.writeFileSync(B + '/scenes.h', ['/* generated by tools/scenes.js */', '#pragma once',
    `#define SC_NB ${most('NB')}   /* the scenes' BG tile slots */`, `#define SC_NS ${most('NS')}   /* their sprite cells (and after them the ROM's own looks: ${Math.max(...sc.map((s) => s.nx))}) */`,
    `#define SC_NW ${most('NW')}   /* their double cells (32 × 16) */`, `#define SC_NX ${Math.max(...sc.map((s) => s.nx))}`, `#define SC_BANKS ${Math.ceil(blob.b.length / 8192)}`, ''].join('\n'));
  for (const s of sc) console.log(JSON.stringify(s.e.st));
  console.log('scenes.bin', blob.b.length, 'bytes', Math.ceil(blob.b.length / 8192), 'banks');
}
module.exports = { oklab, snap, nearKey, forceKeys, build, encode, buildCont, buildOver, Blob, keyHex, keyPal, pics, solvePals, coverPals, bgTile, sprCell, far3, PAL };
if (process.env.SC_DUMP) { const blob = new Blob(); blob.put(Buffer.alloc(8192)); const c = buildCont(blob); }
