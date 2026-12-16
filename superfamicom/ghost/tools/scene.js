// GHOST TRAIN (SFC): a captured scene (tools/scenecap.js) → a "movie" the ROM plays frame by frame (src/scene.s):
//   - 'bg' groups go into BG2's map (the mid layer's own map, its scroll put on whole tiles while the scene is up) as
//     tiles of BG palettes 6-7 with the priority bit: in front of the world (BG1) and the mid, behind sprites;
//   - 'grid' and 'obj' groups are 16×16 sprites (OBJ palettes 0-5);
//   - their tiles live in OBJ VRAM (BG2 reaches it: its char base is $1000, OBJ tile o = BG2 tile 320 + o): a region
//     of 8×8 slots for the BG tiles and one of 16×16 slots for the sprites, filled ahead of need with a byte budget a
//     frame (the slot freed is the one whose next use is farthest away);
//   - each frame: the uploads, the map cells that change (screen cells; $FFFF = the mid's own entry again) and the
//     sprites (screen x, y, tile and attributes).
// Screen: SFC = browser − (32, 6).
const SC = require('./scenecap'), SP = require('./sprpack'), C = require('./conv');

const SX0 = 32, SY0 = 6, SX = SX0, SY = SY0;
const KEY = new Map();
const keyOf = (h) => { let k = KEY.get(h); if (!k) { k = SP.snap(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)); KEY.set(h, k); } return k; };

// palettes: sets of colour keys → n palettes of 15 that each set fits in one of (greedy, the biggest sets first).
// With split: a set that fits in none may be spread over several (its picture is then drawn once per palette).
// (when the biggest-first order fails, orders shuffled by a fixed seed are tried, the one splitting the fewest sets kept)
function solvePals(sets, n, split, cap) {
  cap = cap || 15;
  const uniq = [...new Map(sets.map(s => [[...s].sort().join(''), s])).values()].sort((a, b) => b.size - a.size);
  try { return solveOrder(uniq, n, split, cap).pals; } catch (e) { if (!split) throw e; }
  let best = null, seed = 1;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF) / 0x80000000;
  for (let k = 0; k < 400; k++) {
    // (mostly biggest first, with some shuffling)
    const order = uniq.map(s => [s.size + rnd() * 8, s]).sort((a, b) => b[0] - a[0]).map(e => e[1]);
    try { const r = solveOrder(order, n, split, cap); if (!best || r.splits < best.splits) best = r; } catch (e) { }
  }
  if (!best) throw new Error('palettes: full');
  return best.pals;
}
function solveOrder(uniq, n, split, cap) {
  cap = cap || 15;
  const pals = []; while (pals.length < n) pals.push([]);
  let splits = 0;
  for (const s of uniq) {
    let best = -1, add = 99;
    for (let i = 0; i < pals.length; i++) { const miss = [...s].filter(k => !pals[i].includes(k)).length; if (pals[i].length + miss <= cap && miss < add) { add = miss; best = i; } }
    if (best >= 0) { for (const k of s) if (!pals[best].includes(k)) pals[best].push(k); continue; }
    if (!split) throw new Error('palettes: no room for ' + [...s].join(''));
    splits++;
    // the colours in no palette yet go where the set already has the most colours, while there is room
    const miss = [...s].filter(k => !pals.some(p => p.includes(k)));
    for (const k of miss) { const order = pals.map((p, i) => [i, [...s].filter(q => p.includes(q)).length]).filter(([i]) => pals[i].length < cap).sort((x, y) => y[1] - x[1]); if (!order.length) throw new Error('palettes: full'); pals[order[0][0]].push(k); }
  }
  return { pals, splits };
}
// the palettes a set is drawn with: one that holds it all, else a greedy cover
function coverPals(pals, s) {
  const one = pals.findIndex(p => [...s].every(k => p.includes(k))); if (one >= 0) return [one];
  const left = new Set(s), out = [];
  while (left.size) { let bi = -1, bn = 0; pals.forEach((p, i) => { const n = [...left].filter(k => p.includes(k)).length; if (n > bn) { bn = n; bi = i; } }); if (bi < 0) throw new Error('colour in no palette: ' + [...left].join('')); out.push(bi); for (const k of [...left]) if (pals[bi].includes(k)) left.delete(k); }
  return out;
}
// the sprite lists with each piece drawn once per palette it needs: [x, y, piece, prio, palette, its picture]
function expand(m, pals) {
  const cache = new Map();
  const parts = (e) => { let r = cache.get(e.id); if (r) return r; const cv = coverPals(pals, e.set); const done = new Set();
    r = cv.map(pi => { const keep = new Set([...e.set].filter(k => pals[pi].includes(k) && !done.has(k))); keep.forEach(k => done.add(k)); return [e.px.length === cv.length ? e : m.pieceOf(e.px.map(k => k && keep.has(k) ? k : null)), pi]; });
    if (cv.length === 1) r = [[e, cv[0]]];
    cache.set(e.id, r); return r; };
  m.sprAt = m.sprAt.map(list => { const out = []; for (const [x, y, e, pr, g] of list) for (const [pc, pi] of parts(e)) out.push([x, y, pc, pr, pi, g]); return out; });
  return m;
}
const palOf = (pals, s) => pals.findIndex(p => [...s].every(k => p.includes(k)));
// an 8×8 tile (64 palette indices) → 32 bytes 4bpp
function tile4(ix, w, x0, y0) {
  const t = Buffer.alloc(32);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = ix[(y0 + y) * w + x0 + x]; for (let b = 0; b < 4; b++) if (c >> b & 1) t[(b >> 1) * 16 + y * 2 + (b & 1)] |= 0x80 >> x; }
  return t;
}

// opts: { cap, T, pre (frames of uploads before frame 0), budget (bytes a frame), bgSlots (8×8 slot count), sprSlots
//   (16×16 slots: [OBJ tile of each]), prio: { group: 2|3 }, order: [groups, front first], bgPals: [6, 7] (CGRAM 96-127),
//   sprPals: 6, rise: [{ t, dy }] per frame (the 'bg' groups' offset), still: [groups that do not rise], skip: [bg groups left out],
//   dx: { group: px } (sprite groups moved across) }
function build(o) {
  const cap = o.cap, T = o.T, SX = o.sx != null ? o.sx : SX0, SY = o.sy != null ? o.sy : SY0;
  // ---- the BG cells: per frame, screen cell → tile id (deduped tile8 ids → our bg tile index)
  const bgG = Object.entries(cap.groups).filter(([n, g]) => g.kind === 'bg' && !g.empty && !(o.skip || []).includes(n));
  const bgTiles = new Map();   // capture tile8 id → { px keys, set }
  const tileInfo = (id) => { let e = bgTiles.get(id); if (!e) { const p = SC.parse(cap.tiles8[id], 8, 8).px.map(h => h && keyOf(h)); e = { id, px: p, set: new Set(p.filter(Boolean)) }; bgTiles.set(id, e); } return e; };
  const cellsAt = [], movAt = [], refAt = [];   // per frame: Map(screen cell (r*32+c) → tile8 id); the cells of the rising groups
  for (let t = 0; t < T; t++) {
    const m = new Map(), mv = new Set(), rf = new Map();
    for (const [n, g] of bgG) {
      const dy = (o.still || []).includes(n) ? 0 : (o.rise ? o.rise[t] : 0);
      const f = g.frames[t];
      f.forEach((id, k) => { if (id < 0) return; const c = (g.x - SX) / 8 + k % g.cols, r = (g.y - SY + dy) / 8 + (k / g.cols | 0);
        if (dy !== 0 || (o.rise && !(o.still || []).includes(n))) { const r0 = r - dy / 8; if (c >= 0 && c < 32 && r0 >= 0 && r0 < 32) { tileInfo(id); rf.set(r0 * 32 + c, id); } } if (c < 0 || c > 31 || r < 2 || r > 26) return; tileInfo(id); m.set(r * 32 + c, id); if (dy || (o.rise && !(o.still || []).includes(n))) mv.add(r * 32 + c); });
    }
    cellsAt.push(m); movAt.push(mv); refAt.push(rf);
  }
  const bgPals = solvePals([...bgTiles.values()].map(e => e.set), 2);
  // ---- the sprites: per frame a list of [x, y, piece id, prio, flip]; pieces = 16×16 pictures (palette keys)
  const pieces = new Map();   // hex (keys) → { id, px, set }
  const pieceOf = (px) => { const s = px.map(k => k || '.').join(''); let e = pieces.get(s); if (!e) { e = { id: pieces.size, px, set: new Set(px.filter(Boolean)) }; pieces.set(s, e); } return e; };
  const C16 = new Map(), IM = new Map();
  const cell16 = (id) => { let e = C16.get(id); if (!e) { e = pieceOf(SC.parse(cap.cells16[id], 16, 16).px.map(h => h && keyOf(h))); C16.set(id, e); } return e; };
  const img = (id) => { let e = IM.get(id); if (e) return e; const p = SC.parse(cap.imgs[id]); const k = p.px.map(h => h && keyOf(h)); const list = [];
    for (let y = 0; y < p.h; y += 16) for (let x = 0; x < p.w; x += 16) { const q = []; let any = false; for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const v = x + xx < p.w && y + yy < p.h ? k[(y + yy) * p.w + x + xx] : null; q.push(v); if (v) any = true; } if (any) list.push([x, y, pieceOf(q)]); }
    IM.set(id, e = list); return e; };
  const sprAt = [];
  const order = o.order;   // front first
  for (let t = 0; t < T; t++) {
    const list = [];
    for (const n of order) { const g = cap.groups[n]; if (!g || g.empty) continue; const f = g.frames[t], pr = (o.prio && o.prio[n]) || 3;
      const ry = (o.riseSpr || []).includes(n) && o.rise ? o.rise[t] : 0;
      const dx = (o.dx && o.dx[n]) || 0;
      if (g.kind === 'grid') f.forEach((id, k) => { if (id < 0) return; list.push([g.x - SX + dx + (k % g.cols) * 16, g.y - SY + ry + (k / g.cols | 0) * 16, cell16(id), pr, n]); });
      else if (g.kind === 'obj') f.slice().reverse().forEach(([, im, x, y], j) => { for (const [px, py, pc] of img(im)) list.push([x - SX + dx + px, y - SY + py, pc, pr, n + '#' + j]); });
    }
    sprAt.push(list);
  }
  return { cellsAt, movAt, refAt, bgTiles, bgPals, pieces, sprAt, img, pieceOf, keyOf };
}

// the slots: Belady with a budget. items: per frame a Set of keys; size(key) its cost; returns per frame the uploads
// [[key, slot]] and where each key lives, and the frames where a key was wanted but not in (misses). nSlots: a number,
// or per pool a number with pool(key) its pool (the pools share the budget: what a frame shows first, then ahead)
function allocate(need, nSlots, size, budget, pre, look, pool) {
  const T = need.length, next = new Map();   // key → sorted frames of use
  const NS = Array.isArray(nSlots) ? nSlots : [nSlots], poolOf = pool || (() => 0);
  need.forEach((s, t) => { for (const k of s) { let a = next.get(k); if (!a) next.set(k, a = []); a.push(t); } });
  const nextUse = (k, t) => { const a = next.get(k); if (!a) return 1e9; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < t) lo = m + 1; else hi = m; } return lo < a.length ? a[lo] : 1e9; };
  const slotOf = new Map(), held = NS.map(n => new Array(n).fill(null));
  const ups = [], miss = [], where = [];
  let maxUsed = 0;
  for (let t = -pre; t < T; t++) {
    let left = typeof budget === 'function' ? budget(t) : budget, u = [];
    const want = t >= 0 ? need[t] : new Set();
    const place = (k, until) => {   // a slot for k (needed at `until`): free, or the one used farthest after `until`
      const H = held[poolOf(k)];
      let best = -1, far = -1;
      for (let i = 0; i < H.length; i++) { const h = H[i]; if (h === null) { best = i; far = 1e10; break; } if (want.has(h)) continue; const nu = nextUse(h, Math.max(0, t)); if (nu > far && nu > until) { far = nu; best = i; } }
      if (best < 0) return false;
      if (H[best] !== null) slotOf.delete(H[best]);
      H[best] = k; slotOf.set(k, best); u.push([k, best]); left -= size(k); return true;
    };
    // what this frame shows
    for (const k of want) if (!slotOf.has(k)) { if (left < size(k) || !place(k, t)) miss.push([t, k]); }
    // ahead (nearest first; a key too dear for what is left stops its pool's look ahead this frame)
    const stop = new Set();
    for (let a = Math.max(0, t + 1); a < Math.min(T, t + look) && left > 0 && stop.size < NS.length; a++) for (const k of need[a]) { if (slotOf.has(k) || stop.has(poolOf(k))) continue; if (left < size(k)) { stop.add(poolOf(k)); continue; } place(k, a); }
    ups.push(u); maxUsed = Math.max(maxUsed, held.reduce((n, H) => n + H.filter(h => h !== null).length, 0));
    if (t >= 0) { const w = new Map(); for (const k of want) if (slotOf.has(k)) w.set(k, slotOf.get(k)); where.push(w); }
  }
  return { ups, miss, maxUsed, where };
}
module.exports = { build, allocate, solvePals, coverPals, expand, palOf, tile4, keyOf, SX, SY };
