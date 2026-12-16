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
const SC = require('./scenecap');
const B = path.join(__dirname, '../build');
const PAL = JSON.parse(fs.readFileSync(B + '/art/themes.json')).pal;
const W = 320, H = 240, NC = 40, NR = 29, PY = 16, PH = 212;
const STAT = process.env.SC_STAT || '';

// ---- colours: a key is the VCE value (9 bits, GGGRRRBBB); −1 clear ----
const q = (v) => ((v * 7 + 127) / 255) | 0;
const KH = new Map();
// (snapped to the game's own colours first: a rotated picture's edges come out of the canvas blended)
const PALRGB = Object.values(PAL).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
const keyHex = (h) => { let k = KH.get(h); if (k === undefined) { let r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  let bd = 1e9, bc = null; for (const c of PALRGB) { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < bd) { bd = d; bc = c; } } [r, g, b] = bc;
  k = (q(g) << 6) | (q(r) << 3) | q(b); KH.set(h, k); } return k; };
const keyPal = (c) => keyHex(PAL[c].slice(1));
const K0 = keyPal('0');
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const load = (n) => v8.deserialize(fs.readFileSync(path.join(B, 'scene', n + '.bin')));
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
function sprCell(px, pal) {   // 256 keys → 64 words (plane 0's 16 rows, plane 1's, 2's, 3's)
  const b = Buffer.alloc(128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = px[y * 16 + x]; if (k < 0) continue; const c = pal.indexOf(k) + 1; if (c <= 0) throw new Error('sprite colour');
    for (let p = 0; p < 4; p++) if ((c >> p) & 1) b.writeUInt16LE(b.readUInt16LE(p * 32 + y * 2) | (0x8000 >> x), p * 32 + y * 2); }
  return b;
}

// ---- a movie ----
// spec: { cap, T, layers: [{ name, dy(t), dx }] in drawing order, dark: index of the first layer drawn after the dark
//   (GAME OVER), hole(t) → [cx, cy, r, lv] | null, dim(t) (0..16), beamUpTo }
function build(spec) {
  const { cap, T } = spec, P = pics(cap);
  const tiles = new Map(), tileList = [];   // bg tiles (deduped by pixels)
  const tileOf = (px) => { const s = px.join(','); let e = tiles.get(s); if (!e) { e = { id: tileList.length, px, set: new Set([...px].filter((k) => k >= 0)) }; tiles.set(s, e); tileList.push(e); } return e; };
  const pieces = new Map(), pieceList = [];
  const pieceOf = (px) => { const s = px.join(','); let e = pieces.get(s); if (!e) { e = { id: pieceList.length, px, set: new Set([...px].filter((k) => k >= 0)) }; pieces.set(s, e); pieceList.push(e); } return e; };
  const frames = [];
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
    const bg = new Map(); for (const [cell, px] of cells) bg.set(cell, tileOf(px).id);
    // the sprites: front first (the last drawn first)
    const spr = [];
    for (let li = spec.layers.length - 1; li >= 0; li--) {
      const ly = spec.layers[li], g = cap.groups[ly.name]; if (!g || g.empty || g.kind === 'bg') continue;
      const dy = ly.dy ? ly.dy(t) : 0, dx = ly.dx || 0, pre = spec.dark !== undefined && li < spec.dark;
      const inst = [];   // [x, y, w, h, px]
      if (g.kind === 'grid') g.frames[t].forEach((id, k) => { if (id >= 0) inst.push([g.x + dx + (k % g.cols) * 16, g.y + dy + ((k / g.cols) | 0) * 16, 16, 16, P.c16(id)]); });
      else for (const [, im, x, y] of g.frames[t].slice().reverse()) { const I = P.img(im); inst.push([x + dx, y + dy, I.w, I.h, I.px]); }
      for (const [x0, y0, w, h, px0] of inst) {
        let px = px0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (px[i] < 0) continue; const X = x0 + x, Y = y0 + y;
          if (opaqueAfter(li, X, Y) || X < 0 || X >= W || Y < 0 || Y >= H) { if (px === px0) px = Int16Array.from(px0); px[i] = -1; }
          else if (pre && dark(X, Y)) { if (px === px0) px = Int16Array.from(px0); px[i] = K0; } }
        for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const q16 = new Int16Array(256).fill(-1); let any = false;
          for (let yy = 0; yy < 16 && y + yy < h; yy++) for (let xx = 0; xx < 16 && x + xx < w; xx++) { const v = px[(y + yy) * w + x + xx]; q16[yy * 16 + xx] = v; if (v >= 0) any = true; }
          if (any) spr.push([x0 + x, y0 + y, pieceOf(q16).id]); }
      }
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
  return { frames, tileList, pieceList };
}

// ---- the slots: Belady with a budget (the SFC port's allocate) ----
function allocate(need, nSlots, size, budget, pre, look, pool) {
  const T = need.length, next = new Map();
  need.forEach((s, t) => { for (const k of s) { let a = next.get(k); if (!a) next.set(k, a = []); a.push(t); } });
  const nextUse = (k, t) => { const a = next.get(k); if (!a) return 1e9; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return lo < a.length ? a[lo] : 1e9; };
  const slotOf = new Map(), held = nSlots.map((n) => new Array(n).fill(null));
  const ups = [], miss = [], where = [];
  for (let t = -pre; t < T; t++) {
    let left = budget(t); const u = [];
    const want = t >= 0 ? need[t] : new Set();
    const place = (k, until) => {
      const Hh = held[pool(k)]; let best = -1, far = -1;
      for (let i = 0; i < Hh.length; i++) { const h = Hh[i]; if (h === null) { best = i; far = 1e10; break; } if (want.has(h)) continue; const nu = nextUse(h, Math.max(0, t)); if (nu > far && nu > until) { far = nu; best = i; } }
      if (best < 0) return false;
      if (Hh[best] !== null) slotOf.delete(Hh[best]);
      Hh[best] = k; slotOf.set(k, best); u.push([k, best]); left -= size(k); return true;
    };
    for (const k of want) if (!slotOf.has(k)) { if (left < size(k) || !place(k, t)) miss.push([t, k]); }
    const stop = new Set();
    for (let a = Math.max(0, t + 1); a < Math.min(T, t + look) && left > 0 && stop.size < nSlots.length; a++) for (const k of need[a]) { if (slotOf.has(k) || stop.has(pool(k))) continue; if (left < size(k)) { stop.add(pool(k)); continue; } place(k, a); }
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
const BUDGET = +(process.env.SC_BUDGET || 30000);
const PRE = 8, LOOK = 60;

function encode(name, m, opt, blob) {
  const { frames, tileList, pieceList } = m, T = frames.length;
  // palettes: the scene's bg tiles (2), its sprites (13, a piece may be drawn once per palette it needs)
  const bgPals = solvePals([...new Set(frames.flatMap((f) => [...f.bg.values()]))].map((id) => tileList[id].set).concat(opt.bgExtra || []), 2, false);
  const usedP = [...new Set(frames.flatMap((f) => f.spr.map((s) => s[2])))];
  const sprPals = solvePals(usedP.map((id) => pieceList[id].set).concat(opt.sprExtra || []), 13, true);
  // a piece per palette it needs
  const split = new Map(); const parts = []; const partOf = new Map();
  const partId = (px, pal) => { const s = pal + ':' + px.join(','); let e = partOf.get(s); if (!e) { e = { id: parts.length, px, pal }; partOf.set(s, e); parts.push(e); } return e.id; };
  const splitOf = (id) => { let r = split.get(id); if (r) return r; const e = pieceList[id], cv = coverPals(sprPals, e.set), done = new Set();
    r = cv.map((pi) => { const keep = new Set([...e.set].filter((k) => sprPals[pi].includes(k) && !done.has(k))); keep.forEach((k) => done.add(k)); return partId(cv.length === 1 ? e.px : e.px.map((k) => keep.has(k) ? k : -1), pi); });
    split.set(id, r); return r; };
  const sprAt = frames.map((f) => { const o = []; for (const [x, y, id] of f.spr) for (const p of splitOf(id)) o.push([x, y, p]); return o; });
  if (process.env.SC_DUMP) for (const t of process.env.SC_DUMP.split(',').map(Number)) console.error(name, t, JSON.stringify(frames[t].spr.map(([x, y]) => [x, y])));
  // the per-line sprite count (16 at most on a line) and the frame's entries
  let maxLine = 0, maxN = 0, worstT = 0; const over16 = [];
  sprAt.forEach((l, t) => { maxN = Math.max(maxN, l.length); const c = new Int16Array(H + 32); for (const y of [...l.map((e) => e[1]), ...(opt.extra ? opt.extra(t) : [])]) for (let k = 0; k < 16; k++) if (y + k >= 0 && y + k < H) c[y + k]++; const mx = Math.max(...c); if (mx > 16) over16.push(t + ':' + mx + '@' + c.indexOf(mx)); if (mx > maxLine) { maxLine = mx; worstT = t; } });
  if (STAT && over16.length) console.error(name, 'lines over 16 sprites', over16.length, over16.slice(0, 20).join(' '));
  // slots
  const need = frames.map((f, t) => new Set([...[...f.bg.values()].map((id) => 'b' + id), ...sprAt[t].map((s) => 's' + s[2])]));
  const NB = opt.NB, NS = opt.NS;
  const size = (k) => k[0] === 'b' ? C_TILE : C_CELL;
  const A = allocate(need, [NB, NS], size, (t) => t < 0 ? BUDGET * 2 : BUDGET, PRE, LOOK, (k) => k[0] === 'b' ? 0 : 1);
  if (A.miss.length) { const ex = A.miss.slice(0, 8).map(([t, k]) => t + ':' + k).join(' '); throw new Error(name + ': ' + A.miss.length + ' not in VRAM in time (' + ex + ')'); }
  // the tiles and cells into the blob
  const tAt = new Map(), pAt = new Map();
  const tileAt = (id) => { let o = tAt.get(id); if (o === undefined) { const e = tileList[id], p = bgPals.findIndex((pl) => [...e.set].every((k) => pl.includes(k))); if (p < 0) throw new Error('bg tile palette'); o = blob.put(bgTile(e.px, bgPals[p]), 32); tAt.set(id, { o, p }); return tAt.get(id); } return o; };
  const partAt = (id) => { let o = pAt.get(id); if (o === undefined) { const e = parts[id]; o = blob.put(sprCell(e.px, sprPals[e.pal]), 128); pAt.set(id, o); } return o; };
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
  for (let f = 0; f < PRE + T; f++) {
    const t = f - PRE, U = A.ups[f];
    const ub = U.filter(([k]) => k[0] === 'b'), us = U.filter(([k]) => k[0] === 's');
    const parts2 = [];
    const hdr = Buffer.alloc(12);
    // uploads
    const ubB = Buffer.alloc(ub.length * 5); ub.forEach(([k, sl], i) => { const e = tileAt(+k.slice(1)); ubB.writeUInt16LE(sl, i * 5); far3(ubB, e.o, i * 5 + 2); });
    const usB = Buffer.alloc(us.length * 4); us.forEach(([k, sl], i) => { usB[i * 4] = sl; far3(usB, partAt(+k.slice(1)), i * 4 + 1); });
    maxUp = Math.max(maxUp, ub.length * C_TILE + us.length * C_CELL);
    // the BAT: runs of changed cells along a row
    const runs = [];
    if (t >= 0) {
      const v = vals(t);
      for (let r = 0; r < NR; r++) { let c = 0;
        while (c < NC) { if (v[r * 64 + c] === vram[r * 64 + c]) { c++; continue; } const c0 = c, vv = [];
          while (c < NC && (v[r * 64 + c] !== vram[r * 64 + c] || (c + 1 < NC && v[r * 64 + c + 1] !== vram[r * 64 + c + 1] && c - c0 < 60))) { vv.push(v[r * 64 + c]); vram[r * 64 + c] = v[r * 64 + c]; c++; }
          runs.push([r * 64 + c0, vv]); } }
    }
    const nv = runs.reduce((a, [, vv]) => a + vv.length, 0); ops += nv; maxOps = Math.max(maxOps, nv);
    const rB = Buffer.alloc(runs.length * 3 + nv * 2); { let o = 0; for (const [cell, vv] of runs) { rB.writeUInt16LE(cell, o); rB[o + 2] = vv.length; o += 3; for (const x of vv) { rB.writeUInt16LE(x, o); o += 2; } } }
    // the sprites (front first): x, y (s16), the cell's slot, the palette
    const sl = t >= 0 ? sprAt[t].filter(([x, y]) => x > -16 && x < W && y > -16 && y < H) : [];
    const sB = Buffer.alloc(sl.length * 6); sl.forEach(([x, y, p], i) => { sB.writeInt16LE(x, i * 6); sB.writeInt16LE(y, i * 6 + 2); sB[i * 6 + 4] = A.where[t].get('s' + p); sB[i * 6 + 5] = parts[p].pal; });
    if (runs.length > 255 || sl.length > 64 || ub.length > 255 || us.length > 255) throw new Error(name + ': a frame too full');
    hdr[0] = ub.length; hdr[1] = us.length; hdr[2] = runs.length; hdr[3] = sl.length;
    if (t >= 0) { const fr = frames[t]; hdr[4] = fr.dim; hdr[5] = fr.dark; hdr[6] = fr.lit; hdr[7] = opt.rise ? opt.rise(t) & 255 : 0; hdr[8] = opt.lift ? opt.lift(t) : 0; hdr[9] = opt.flags ? opt.flags(t) : 0; }
    else hdr[9] = 0x80;   // (before the movie: uploads only)
    recs.push(blob.put(Buffer.concat([hdr, ubB, usB, rB, sB])));
  }
  const ft = Buffer.alloc(recs.length * 3); recs.forEach((o, i) => far3(ft, o, i * 3));
  const ftO = blob.put(ft);
  const pal = Buffer.alloc((2 + 13) * 32);
  bgPals.forEach((p, i) => p.forEach((k, j) => pal.writeUInt16LE(k, i * 32 + (j + 1) * 2)));
  sprPals.forEach((p, i) => p.forEach((k, j) => pal.writeUInt16LE(k, 64 + i * 32 + (j + 1) * 2)));
  const palO = blob.put(pal);
  const st = { T, pre: PRE, bgTiles: tileList.length, pieces: parts.length, NB, NS, maxSprLine: maxLine + '@' + worstT, maxSpr: maxN, maxOps, avgOps: (ops / T).toFixed(0), maxUpCycles: maxUp, sprPals: sprPals.map((p) => p.length).join(','), bgPals: bgPals.map((p) => p.length).join(',') };
  if (STAT) console.error(name, st);
  return { ftO, palO, n: recs.length, st, bgPals, sprPals, tileAt, partId, partAt, parts, A };
}

// a picture cut into its 16×16 pieces (from its top left): [dx, dy, 256 keys]
const cut = (im) => { const out = []; for (let y = 0; y < im.h; y += 16) for (let x = 0; x < im.w; x += 16) { const q16 = new Int16Array(256).fill(-1); let any = false;
  for (let yy = 0; yy < 16 && y + yy < im.h; yy++) for (let xx = 0; xx < 16 && x + xx < im.w; xx++) { const v = im.px[(y + yy) * im.w + x + xx]; q16[yy * 16 + xx] = v; if (v >= 0) any = true; }
  if (any) out.push([x, y, q16]); } return out; };
const setOf = (q16) => new Set([...q16].filter((k) => k >= 0));
// a look the ROM puts itself (n ≤ 8 pieces): n, x s16, y s16, then per piece dx s8, dy s8, palette, its cell (far)
function look(e, blob, ps, x, y) {
  if (ps.length > 8) throw new Error('a look of ' + ps.length + ' pieces');
  const b = Buffer.alloc(64); b[0] = ps.length; b.writeInt16LE(x, 1); b.writeInt16LE(y, 3);
  ps.forEach(([dx, dy, q16], i) => { const p = e.sprPals.findIndex((pl) => [...setOf(q16)].every((k) => pl.includes(k))); if (p < 0) throw new Error('a look\'s piece in no one palette');
    b.writeInt8(dx, 5 + i * 6); b.writeInt8(dy, 6 + i * 6); b[7 + i * 6] = p; far3(b, blob.put(sprCell(q16, e.sprPals[p]), 128), 8 + i * 6); });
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
  const tkP = looks.map((L) => cut(L.im)), arP = cut(arrow.im), crP = cr.map((c) => cut(c.im));
  const sprExtra = [...tkP, arP, ...crP].flatMap((L) => L.map(([, , q16]) => setOf(q16)));
  const NB = +(process.env.SC_NB || 220), NS = +(process.env.SC_NS || 32);
  // (the tickets' and arrow's pieces on the lines, for the count of sprites a line)
  const extra = (t) => { if (t < 0) return []; const dy = rise(t), o = []; tkP.slice(0, 2).forEach((ps, i) => { const L = looks[i * 2]; for (const [dx, dy2] of ps) o.push(L.y + dy - (i ? 0 : lift(t)) + dy2); }); return o; };
  const e = encode('CONTINUE', m, { NB, NS, rise, lift, sprExtra, flags: (t) => (t >> 3) & 1, extra }, blob);
  const lk = Buffer.concat([...looks.map((L, i) => look(e, blob, tkP[i], L.x, restY)), look(e, blob, arP, arrow.dx, arrow.dy), ...cr.map((c, i) => look(e, blob, crP[i], c.x, c.y))]);
  return { e, lk, nx: 8 + 8 + 1 + 2 };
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
  const NB = +(process.env.SC_NB || 220), NS = +(process.env.SC_NS || 32);
  const e = encode('GAME OVER', m, { NB, NS, sprExtra: gl.flatMap((L) => L.map(([, , q16]) => setOf(q16))), extra: (t) => t > 70 ? new Array(13).fill(214) : [] }, blob);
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
    far3(hd, e.ftO, o + 8); far3(hd, e.palO, o + 11); hd[o + 14] = nx; far3(hd, blob.put(lk), o + 16); });
  hd.copy(blob.b, 0);
  fs.writeFileSync(B + '/scenes.bin', blob.b);
  const most = (k) => Math.max(...sc.map((s) => s.e.st[k]));
  fs.writeFileSync(B + '/scenes.h', ['/* generated by tools/scenes.js */', '#pragma once',
    `#define SC_NB ${most('NB')}   /* the scenes' BG tile slots */`, `#define SC_NS ${most('NS')}   /* their sprite cells (and after them the ROM's own looks: ${Math.max(...sc.map((s) => s.nx))}) */`,
    `#define SC_NX ${Math.max(...sc.map((s) => s.nx))}`, `#define SC_BANKS ${Math.ceil(blob.b.length / 8192)}`, ''].join('\n'));
  for (const s of sc) console.log(JSON.stringify(s.e.st));
  console.log('scenes.bin', blob.b.length, 'bytes', Math.ceil(blob.b.length / 8192), 'banks');
}
module.exports = { build, encode };
if (process.env.SC_DUMP) { const blob = new Blob(); blob.put(Buffer.alloc(8192)); const c = buildCont(blob); }
