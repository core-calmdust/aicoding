// GHOST TRAIN (SFC): the overlay cards (the stage card first) → sprite "movies" for the ROM.  claude/sfc-ghost-spec.md §9
// tools/cardcap.js captures each group of a card at rest, frame by frame, from the game's own drawing. Here:
//   - the colours are the game's palette keys; pixels whose colour runs through the same changes over the movie and
//     that are spread over many cells (the marquee's chasing bulbs) become "animated" palette entries: their colour is
//     rewritten each frame (CGRAM), so those cells never need new tiles;
//   - every other pixel takes its colour's fixed entry. A group is cut in 16×16 cells; each frame, each non-empty
//     cell is a 16×16 sprite piece, its palette (OBJ 4 or 5) the one that holds all its colours;
//   - pieces with the same pixels share VRAM; the frames' changes (new pieces to upload, the cells' pieces and
//     palettes) are what the ROM keeps.
// The caption under the ticket is not sprites: it is drawn on BG3 in a full-width band (tools/cards.js caption()).
const fs = require('fs'), path = require('path');
const SP = require('./sprpack'), C = require('./conv');

const KEYS = Object.keys(SP.PAL);
const HEX = {}; for (const k of KEYS) HEX[SP.PAL[k].map(v => v.toString(16).padStart(2, '0')).join('')] = k;

// RGBA frames → key frames (null = clear)
function keyFrames(g) {
  return g.frames.map(f => { const o = new Array(g.w * g.h).fill(null);
    for (let i = 0; i < g.w * g.h; i++) { const a = f[i * 4 + 3]; if (!a) continue; if (a !== 255) throw new Error('translucent pixel in card'); const h = [f[i * 4], f[i * 4 + 1], f[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); const k = HEX[h]; if (!k) throw new Error('colour not in the palette: #' + h); o[i] = k; }
    return o; });
}

// the animated classes of a group: signature (colours over the frames) → pixels, kept when they change ≥ 3 times
// and cover ≥ minCells cells
function animClasses(kf, w, h, minCells) {
  const T = kf.length, sig = new Map();
  for (let i = 0; i < w * h; i++) {
    let ch = 0, s = ''; for (let t = 0; t < T; t++) { const k = kf[t][i] || '.'; s += k; if (t && k !== (kf[t - 1][i] || '.')) ch++; }
    if (ch < 3) continue;
    let e = sig.get(s); if (!e) sig.set(s, e = { s, px: [], cells: new Set() }); e.px.push(i); e.cells.add(((i / w | 0) >> 4) * 64 + ((i % w) >> 4));
  }
  return [...sig.values()].filter(e => e.cells.size >= minCells);
}


// ---- the palettes ----
// P5 (OBJ palette 5): one fixed palette for the small groups (the chains, the peeking ghost, the conductor)
// P4 (OBJ palette 4): a "line program" down the card: the board's and the ticket's rows use more colours than one
// palette holds, but not on the same lines, so the entries change between them (HDMA, one colour a line) where
// neither the old nor the new colour is drawn. Returns { zones, init: [16 keys/classes], swaps: [{row, idx, key}] }
// rows: [{ y, set: Set }] top to bottom (y absolute, at rest), each set the entries the row needs (keys, '#n' classes)
function lineProgram(rows) {
  // zones: runs of rows whose entries fit in 15
  const zones = []; let cur = null;
  for (const r of rows) {
    if (!r.set.size) { if (cur) cur.rows.push(r); continue; }
    if (cur) { const u = new Set([...cur.set, ...r.set]); if (u.size <= 15) { cur.set = u; cur.rows.push(r); continue; } }
    cur = { set: new Set(r.set), rows: [r] }; zones.push(cur);
  }
  const first = (z, e) => { for (const r of z.rows) if (r.set.has(e)) return r.y; return 1e9; };
  const last = (z, e) => { let y = -1e9; for (const r of z.rows) if (r.set.has(e)) y = r.y; return y; };
  // zone 0: the classes first (they never move), then by first use
  const init = new Array(16).fill(null);
  let k = 1; for (const e of [...zones[0].set].sort((a, b) => (b[0] === '#') - (a[0] === '#') || first(zones[0], a) - first(zones[0], b))) init[k++] = e;
  const swaps = []; let pal = init.slice();
  for (let z = 1; z < zones.length; z++) {
    const Z = zones[z], P = zones[z - 1];
    const need = [...Z.set].filter(e => !pal.includes(e)).sort((a, b) => first(Z, a) - first(Z, b));
    const free = []; for (let i = 1; i < 16; i++) if (!pal[i] || !Z.set.has(pal[i])) free.push(i);
    free.sort((a, b) => (pal[a] ? last(P, pal[a]) : -1e9) - (pal[b] ? last(P, pal[b]) : -1e9));
    if (free.length < need.length) throw new Error('line program: zone ' + z + ' needs ' + need.length + ' entries, ' + free.length + ' free');
    // pair each new entry (by first use) with a free index (by the old colour's last use), then give each swap a line
    const jobs = need.map((e, i) => ({ e, idx: free[i], lo: pal[free[i]] ? last(P, pal[free[i]]) + 1 : -1e9, hi: first(Z, e) }));
    jobs.sort((a, b) => a.hi - b.hi);
    const taken = new Set(swaps.map(s => s.row));
    for (const j of jobs) {
      let y = Math.max(j.lo, j.hi - 40); while (taken.has(y) && y <= j.hi) y++;
      if (y > j.hi) throw new Error('line program: no line for ' + j.e + ' (' + j.lo + '..' + j.hi + ')');
      taken.add(y); swaps.push({ row: y, idx: j.idx, key: j.e }); pal[j.idx] = j.e;
    }
  }
  swaps.sort((a, b) => a.row - b.row);
  return { zones: zones.length, init, swaps };
}
// P4's index of entry e on row y (absolute, at rest)
function p4At(prog, y) { const pal = prog.init.slice(); for (const s of prog.swaps) if (s.row <= y) pal[s.idx] = s.key; return pal; }

module.exports = { keyFrames, animClasses, lineProgram, p4At };
