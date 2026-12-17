// GHOST TRAIN (SFC): the mode select's data (the park's ticket booth: browser select.js, captured by
// tools/extract-select.js → build/select/cap.bin) for src/select.s (claude/sfc-ghost-spec.md §17b).
//
// The screen (VRAM words): BG tiles $0000- (BG1 and BG2 share them: char base 0), maps BG2 $5000, BG1 $5400 (64 × 32:
// the right half empty, for the slides), OBJ tiles $6000. No BG3.
//   BG2   the booth, the sky, the sign, the peep-show and its frame: one map (SL_M2). What changes is kept as tracks of
//         map runs: the bulbs' phase (24 steps of 4 frames) and the hint (the same phases; SL_HG its look once chosen),
//         the curtains (19 whole states: 0-17 swishing, 18 at rest), the plate (the mode's name; 3). The frame and the
//         curtains have the priority bit (inside the window only the curtains): the ride's sprites pass behind them.
//   BG1   the four tickets (EASY, NORMAL, ARCADE, the tutorial), each in its own 4 tile rows (rows 6-9, 10-13, 14-17,
//         18-21: 32 px apart): off (their tiles
//         stay), and the chosen one's looks: on and torn in slot A (SL_ONS), punched in slot B (SL_GOS). The entry's
//         slides, the pop, the go's slides and flight are BG1's scroll a band of lines (HDMA).
//   OBJ   every picture's 8×8 pieces in VRAM at once: Stella, the rides, the conductor, the stub, the shine, the best's
//         digits and the continues, the clock.
// ROM (symbols):
//   SL_CG     CGRAM (512 bytes): BG palettes 0-7, OBJ palettes 0-7
//   SL_BGT    (packed: tools/lz.js) the BG tiles always there (SL_BGN of them); SL_ONS / SL_GOS the first tile of the two slots
//   SL_M2     (packed) BG2's map, 28 rows (mode 0's plate, phase 0, curtains at rest); SL_M1 BG1's (tickets off)
//   SL_PH     24 × 3-byte pointers: the map runs from phase p − 1 to p; SL_HI the same for the hint; SL_CU 19: curtain
//             state c whole; SL_PL 3: the plate of mode m. Runs: n (u8), then n × (map cell u16 (row × 32 + column),
//             k (u8), k entries (u16)). These and the placed pictures (SL_BEST …) are in one bank each group.
//   SL_TK     4 tickets × 3 looks (on, punched, torn), then the tutorial's on and punched once done (its stub's check) × 3-byte
//             pointers: tiles n (u16), the 4 rows' map (256 bytes,
//             entries numbered from the look's slot), n tiles (32 bytes each)
//   SL_OBJT   (packed) OBJ tiles (SL_OBJN); SL_IMG 3-byte pointers per picture: n (u8), n × (dx + 8 u8, dy + 8 u8, attributes u16)
//   SL_RIDE   3 × 3-byte pointers (a mode each) to SL_T frames' 3-byte pointers, each frame: n (u8), beam shape (u16,
//             $FFFF none), m (u8), lamp x (s16), y (s16), then n × (picture u16, x s16, y s16)
//   SL_GO     3 × 3-byte pointers to SL_GT frames' pointers (go = 1 … SL_GT), each: n (u8), n × (picture u16, x s16,
//             y s16): the conductor, PUNCH! and the falling stub
//   SL_STI    Stella's placed pictures (standing, jumping, cheering) on row 1; SL_NW the tutorial's NEW! ('l', 'm') and CLEARED!; SL_BEST / SL_CONT a placed picture per
//             digit (the best's first digit, the continues'); SL_CKB / SL_CKL / SL_CKR the clock's box and its digits
//             ('m' 0-9, then 'p' 0-9); SL_BAR its bar by length (SL_BARW + 1 'n', then 'q'); SL_SHW / SL_SHT the shine's
//             picture per frame of its 110 (the whole ticket's box, the torn one's; $FFFF none)
//   SL_EN, SL_POP, SL_SLD, SL_FLX, SL_FLY, SL_OUT, SL_HOP, SL_GOY, SL_DIM  the moves' easings by frame
//   SL_BEAM / SL_BMX  the beam's shapes (tools/beam.js) and their spans, as the story's (ST_BEAM, ST_BMX)
const fs = require('fs'), path = require('path'), v8 = require('v8');
const LZ = require('./lz'), C = require('./conv'), SP = require('./sprpack'), S = require('./scene'), BM = require('./beam');
const w24 = (a) => { const b = Buffer.alloc(3); b.writeUIntLE(a, 0, 3); return b; };
const W = 256, H = 224, ROWS = 28;
const TK_ROW0 = 6, TK_ROWS = 4;            // the tickets' tile rows: 6 + 4r … 9 + 4r
const VX = 212 - 32, VY = 60 - 8, VW = 70, VH = 90;   // the peep-show's window on the SFC screen

const K15 = (k) => C.c15(...SP.PAL[k]);
function img(b64) { return Buffer.from(b64, 'base64'); }
// a cell of an RGBA image (W wide) → 64 × (c15 | null)
function cell(b, cx, cy, clear) {
  const o = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = ((cy * 8 + y) * W + cx * 8 + x) * 4; if (b[i + 3] < 128) { o.push(null); continue; } const c = C.c15(b[i], b[i + 1], b[i + 2]); o.push(clear && clear.has(c) ? null : c); }
  return o;
}
const keyOf = (px) => px.map(v => v == null ? '-' : v.toString(36)).join(',');
const empty = (px) => px.every(v => v == null);

// runs of map cells: [[cell, value]…] sorted → runs (the gaps of up to 2 cells in a row filled with the cells' values)
function runs(changes, full) {
  const m = new Map(changes); const cs = [...m.keys()].sort((a, b) => a - b), out = [];
  let i = 0;
  while (i < cs.length) {
    let a = cs[i], b = a; i++;
    while (i < cs.length && (cs[i] >> 5) === (a >> 5) && cs[i] - b <= 3) { b = cs[i]; i++; }
    const v = []; for (let c = a; c <= b; c++) v.push(m.has(c) ? m.get(c) : full[c]);
    out.push([a, v]);
  }
  const buf = [Buffer.from([out.length])];
  for (const [c, v] of out) { const q = Buffer.alloc(3 + v.length * 2); q.writeUInt16LE(c, 0); q[2] = v.length; v.forEach((e, k) => q.writeUInt16LE(e, 3 + k * 2)); buf.push(q); }
  if (out.length > 255) throw new Error('select: runs ' + out.length);
  return { buf: Buffer.concat(buf), n: out.length };
}
// tiles: palette + indices deduped (flips too; anyPal: the indices alone, the palette being the entry's)
function Tiles(anyPal) {
  const map = new Map(), tiles = [];
  return {
    tiles,
    add(idx, pal) {
      if (anyPal) pal = 0; const k0 = pal + ':' + idx.join(''); if (map.has(k0)) return { n: map.get(k0), f: 0 };
      for (const f of [1, 2, 3]) { const k = pal + ':' + C.flipIdx(idx, f).join(''); if (map.has(k)) return { n: map.get(k), f }; }
      const n = tiles.length; tiles.push(C.encode(idx, 4)); map.set(k0, n); return { n, f: 0 };
    },
  };
}

function encode(rom) {
  const cap = v8.deserialize(fs.readFileSync(path.join(__dirname, '../build/select/cap.bin')));
  const st = {};
  // (tables read with one bank: placed together)
  const grp = [], gp = (n, b) => grp.push([n, b]);
  // ---------------------------------------------------------------- BG
  const bgKeys = Object.keys(cap.bg), bgImg = {}; for (const k of bgKeys) bgImg[k] = img(cap.bg[k]);
  const frImg = {}; for (const k in cap.front) frImg[k] = img(cap.front[k]);
  const I15 = K15('I');
  // every BG2 cell's contents in each picture
  const at = (k, cx, cy) => cell(bgImg[k], cx, cy);
  const NC = 32 * ROWS, blocks = [], bkey = new Map(), blockOf = (px) => { const k = keyOf(px); let i = bkey.get(k); if (i === undefined) { i = blocks.length; bkey.set(k, i); blocks.push(px); } return i; };
  const B2 = {};   // picture → cell → block
  for (const k of bgKeys) { const a = new Array(NC); for (let c = 0; c < NC; c++) a[c] = blockOf(at(k, c & 31, c >> 5)); B2[k] = a; }
  const cuImg = {}; for (const k in cap.curt) cuImg[k] = img(cap.curt[k]);
  const front = (c, cs) => { const b = frImg['c' + cs], u = cuImg['c' + cs]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const px = (c & 31) * 8 + x, py = (c >> 5) * 8 + y, i = (py * W + px) * 4 + 3, inside = px >= VX && px < VX + VW && py >= VY && py < VY + VH;
    if ((inside ? u : b)[i] >= 128) return true; } return false; };
  // the tracks: which cells change with the phase, the plate, the curtains (they must not share cells)
  const kOf = (s, p, c) => `s${s}p${p}c${c}`;
  const varies = (ks, c) => new Set(ks.map(k => B2[k][c])).size > 1;
  const phK = [...Array(24).keys()].map(p => kOf(0, p, 18)), plK = [0, 1, 2, 3].map(s => kOf(s, 0, 18)), cuK = [...Array(19).keys()].map(c => kOf(0, 0, c));
  const phC = [], plC = [], cuC = [], hC = [];
  for (let c = 0; c < NC; c++) { const a = varies(phK, c), b = varies(plK, c), d = varies(cuK, c); if (a + b + d > 1) throw new Error('select: cell ' + c + ' in two tracks'); if (B2.go[c] !== B2[kOf(0, 0, 18)][c]) { if (b || d) throw new Error('select: the go changes cell ' + c); hC.push(c); } else if (a) phC.push(c); if (b) plC.push(c); if (d) cuC.push(c); }
  // check: the plate's cells do not change with the phase in the other modes, etc. (the pictures are separable)
  for (let s = 0; s < 4; s++) for (let p = 0; p < 24; p++) for (let c = 0; c < NC; c++) {
    const want = plC.includes(c) ? B2[kOf(s, 0, 18)][c] : phC.includes(c) || hC.includes(c) ? B2[kOf(0, p, 18)][c] : B2[kOf(0, 0, 18)][c];
    if (B2[kOf(s, p, 18)][c] !== want) throw new Error(`select: picture s${s}p${p} cell ${c} is not its tracks'`);
  }
  // BG1: the tickets. Pixels of the booth's colour are clear (the corner and stub discs cut into the ticket: the booth
  // shows through, as the browser paints it)
  const clr = new Set([I15]);
  const tkImg = {}; for (const k in cap.tk) tkImg[k] = img(cap.tk[k]);
  const B1 = {};   // look → cell → block (or −1)
  const rowCells = (r) => { const o = []; for (let y = TK_ROW0 + TK_ROWS * r; y < TK_ROW0 + TK_ROWS * (r + 1); y++) for (let x = 0; x < 32; x++) o.push(y * 32 + x); return o; };
  const LOOKS = [];   // [look, row]: off, on, hole, torn for each row; the tutorial's done 'ond' (its stub's check)
  for (let r = 0; r < 4; r++) for (const look of ['off', 'on', 'hole', 'torn']) LOOKS.push([look, r]);
  LOOKS.push(['ond', 3], ['hod', 3]);
  for (const [look, r] of LOOKS) {
    const b = tkImg[look + r], a = new Map();
    // (off: the picture holds all three off but the one chosen; this row only)
    for (let c = 0; c < NC; c++) { const px = cell(b, c & 31, c >> 5, clr); if (empty(px)) continue; if (!rowCells(r).includes(c)) { if (look === 'off') continue; throw new Error(`select: ticket ${look}${r} outside its rows (cell ${c})`); } a.set(c, blockOf(px)); }
    B1[look + r] = a;
  }
  // the palettes: BG 1-7 for every block
  // (the tickets' blocks weigh more where palettes are shared: their letters and icons are small, a wrong colour shows)
  const wt = new Array(blocks.length).fill(1); for (const k in B1) for (const [, bi] of B1[k]) wt[bi] = 72;
  const P = C.palettize(blocks, { npal: 8, ncol: 15, weight: wt });   // (BG palettes 0-7: no BG3 here)
  if (process.env.SLDBG) { let bad = 0; blocks.forEach((b, i) => { const pl = P.pals[P.pal[i]]; let e = 0; b.forEach((v, k) => { if (v == null) return; const q = P.idx[i][k]; if (!q || pl[q - 1] !== v) e++; }); if (e) { bad++; if (bad < 6) console.log("block", i, "wrong px", e); } }); console.log("blocks off", bad); const err = (i) => { const pl = P.pals[P.pal[i]]; let e = 0; blocks[i].forEach((v, k) => { if (v != null && pl[P.idx[i][k] - 1] !== v) e++; }); return e; }; for (const k in B1) { let e = 0; const pr = {}; for (const [, bi] of B1[k]) { e += err(bi); const pl = P.pals[P.pal[bi]]; blocks[bi].forEach((v, q) => { const g = pl[P.idx[bi][q] - 1]; if (v != null && g !== v) { const key = v.toString(16) + ">" + (g == null ? "0" : g.toString(16)); pr[key] = (pr[key] || 0) + 1; } }); } if (e) console.log("look", k, e, JSON.stringify(pr)); } const e2 = {}; for (const k of [kOf(0, 0, 18), kOf(3, 0, 18)]) { let e = 0; const pr = {}; B2[k].forEach(bi => { e += err(bi); const pl = P.pals[P.pal[bi]]; blocks[bi].forEach((v, q) => { const g = pl[P.idx[bi][q] - 1]; if (v != null && g !== v) { const key = v.toString(16) + ">" + (g == null ? "0" : g.toString(16)); pr[key] = (pr[key] || 0) + 1; } }); }); console.log("bg", k, e, JSON.stringify(pr)); } }
  st.bgPal = P.pals.length; st.blocks = blocks.length;
  // the permanent tiles: BG2's (all states) and the tickets off
  const T0 = Tiles(), entryOf = (T, i, base, prio) => { const t = T.add(P.idx[i], P.pal[i]); return ((base + t.n) & 1023) | (P.pal[i] << 10) | (prio ? 0x2000 : 0) | ((t.f & 1) << 14) | ((t.f >> 1) << 15); };
  T0.add(new Array(64).fill(0), -1);   // tile 0: clear
  const prioOf = (c, cs) => front(c, cs);
  const E2 = {}; for (const k of bgKeys) { const cs = k === 'go' ? 18 : +k.match(/c(\d+)$/)[1]; E2[k] = B2[k].map((bi, c) => entryOf(T0, bi, 0, prioOf(c, cs))); }
  const off = []; for (let r = 0; r < 4; r++) for (const [c, bi] of B1['off' + r]) off.push([c, entryOf(T0, bi, 0, false)]);
  const NPERM = T0.tiles.length;
  // the slots: the chosen ticket's look (on), then the go's (punched / torn)
  const looks = {}; let maxOn = 0, maxGo = 0;
  const SLK = LOOKS.filter(([l]) => l !== 'off');
  for (const [look, r] of SLK) { const T = Tiles(); T.add(new Array(64).fill(0), -1); const e = new Map(); for (const [c, bi] of B1[look + r]) e.set(c, bi); looks[look + r] = { T, e }; }
  for (const [look, r] of SLK) { const L = looks[look + r]; for (const [c, bi] of L.e) L.T.add(P.idx[bi], P.pal[bi]); if (look !== 'hole' && look !== 'hod') maxOn = Math.max(maxOn, L.T.tiles.length); else maxGo = Math.max(maxGo, L.T.tiles.length); }
  const ONS = NPERM, GOS = ONS + maxOn;
  if (GOS + maxGo > 1024) throw new Error('select: BG tiles ' + (GOS + maxGo));
  st.bgTiles = NPERM + '+' + maxOn + '+' + maxGo;
  rom.sym('SL_BGT', rom.put(LZ.pack(Buffer.concat(T0.tiles)))); rom.sym('SL_BGN', NPERM); rom.sym('SL_ONS', ONS); rom.sym('SL_GOS', GOS);
  // the maps
  const k0 = kOf(0, 0, 18), m2 = Buffer.alloc(NC * 2); E2[k0].forEach((e, c) => m2.writeUInt16LE(e, c * 2)); rom.sym('SL_M2', rom.put(LZ.pack(m2)));
  const m1 = Buffer.alloc(NC * 2); for (const [c, e] of off) m1.writeUInt16LE(e, c * 2); rom.sym('SL_M1', rom.put(m1));
  // the tracks
  let maxRuns = 0;
  const track = (ks, cells, from) => ks.map((k, i) => { const prev = from(i), ch = []; for (const c of cells) if (E2[k][c] !== E2[prev][c]) ch.push([c, E2[k][c]]); const r = runs(ch, E2[k]); maxRuns = Math.max(maxRuns, r.n); return rom.put(r.buf); });
  const ph = track(phK, phC, (i) => phK[(i + 23) % 24]), hi = track(phK, hC, (i) => phK[(i + 23) % 24]);
  const cu = cuK.map((k) => { const r = runs(cuC.map(c => [c, E2[k][c]]), E2[k]); maxRuns = Math.max(maxRuns, r.n); return rom.put(r.buf); });   // (whole: a new choice may come mid-swish)
  const pl = plK.map((k) => { const r = runs(plC.map(c => [c, E2[k][c]]), E2[k]); maxRuns = Math.max(maxRuns, r.n); return rom.put(r.buf); });
  gp('SL_PH', Buffer.concat(ph.map(w24))); gp('SL_CU', Buffer.concat(cu.map(w24))); gp('SL_PL', Buffer.concat(pl.map(w24)));
  gp('SL_HI', Buffer.concat(hi.map(w24)));
  { const r = runs(hC.map(c => [c, E2.go[c]]), E2.go); rom.sym('SL_HG', rom.put(r.buf)); }
  st.tracks = `phase ${phC.length} cells, hint ${hC.length}, plate ${plC.length}, curtains ${cuC.length}, runs ≤ ${maxRuns}`;
  // the tickets' looks
  const tk = [];
  for (const [look, r] of [...LOOKS.filter(([l, r]) => l !== 'off' && l !== 'ond' && l !== 'hod'), ['ond', 3], ['hod', 3]]) {
    const L = looks[look + r], base = look !== 'hole' && look !== 'hod' ? ONS : GOS, mp = Buffer.alloc(TK_ROWS * 64);
    for (const [c, bi] of L.e) { const e = entryOf(L.T, bi, base, false), row = (c >> 5) - (TK_ROW0 + TK_ROWS * r); mp.writeUInt16LE(e, (row * 32 + (c & 31)) * 2); }
    const hd = Buffer.alloc(2); hd.writeUInt16LE(L.T.tiles.length, 0);
    tk.push(rom.put(Buffer.concat([hd, mp, ...L.T.tiles])));
  }
  rom.sym('SL_TK', rom.put(Buffer.concat(tk.map(w24))));
  // ---------------------------------------------------------------- sprites
  // pictures: the captured ones (by id), then the shine's (one per frame of its round, the chosen ticket whole and torn),
  // the clock's bar (by length, two colours)
  const parse = (s) => { const m = s.match(/^(\d+)x(\d+):/); const w = +m[1], h = +m[2], a = []; let i = m[0].length; while (i < s.length) { if (s[i] === '-') { a.push(null); i++; continue; } const j = s.indexOf('.', i); a.push(SP.snap(parseInt(s.slice(i, i + 2), 16), parseInt(s.slice(i + 2, i + 4), 16), parseInt(s.slice(i + 4, i + 6), 16))); i = j + 1; } return { w, h, a }; };
  const used = new Set();
  cap.ride.forEach(m => m.frames.forEach(f => f.forEach(o => used.add(o[1])))); cap.go.forEach(m => { m.frames.forEach(f => f.forEach(o => used.add(o[1]))); m.stub.forEach(s => s && used.add(s[0])); });
  for (const k in cap.stella) used.add(cap.stella[k][1]);
  for (const q of [...cap.best, ...cap.cont, ...cap.nw, cap.ckBox, ...cap.ckL.m, ...cap.ckL.p, ...cap.ckR.m, ...cap.ckR.p]) used.add(q[0]);
  const ids = [...used].sort((a, b) => a - b), imgIx = new Map(ids.map((id, i) => [id, i]));
  const pics = ids.map(id => parse(cap.imgs[id]));
  // the shine (modesel.js shine: per 110, a band of 4 and a line 2 to its right, '7'), relative to its box: the whole
  // ticket's (TW − 8 × TH − 8) and the torn one's (TW − stub − 8)
  const SH_PER = 110, shineOf = (w, h, t) => { const ph = (t % SH_PER) / SH_PER * (w + h + 8) - h - 4; if (ph > w + 4) return null; const a = new Array(w * h).fill(null); let any = false;
    for (let yy = 0; yy < h; yy++) { const sx = Math.round(ph + (h - yy)); for (const x of [sx, sx + 1, sx + 2, sx + 3, sx + 6]) if (x >= 0 && x < w) { a[yy * w + x] = '7'; any = true; } }
    return any ? { w, h, a } : null; };
  const shIx = (w) => [...Array(SH_PER).keys()].map(t => { const p = shineOf(w, 23, t); if (!p) return 0xFFFF; pics.push(p); return pics.length - 1; });
  const SHW = shIx(132), SHT = shIx(114);   // (TH 31: the box 23 high)
  const bar = {}; for (const c of ['n', 'q']) bar[c] = [...Array(cap.ck.bw + 1).keys()].map(n => { if (!n) return 0xFFFF; pics.push({ w: n, h: 1, a: new Array(n).fill(c) }); return pics.length - 1; });
  // each picture's 8×8 pieces (a grid from its top left); the palettes over the pieces' colour sets
  // (the grid's offset (−7 … 0) chosen per picture for the fewest pieces; (0, 0) when no better: shared pieces stay alike)
  const cut = ({ w, h, a }, ox, oy) => { const out = [];
    for (let ty = -oy; ty < h; ty += 8) for (let tx = -ox; tx < w; tx += 8) { const px = []; let any = false; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = tx + x, Y = ty + y, v = X >= 0 && Y >= 0 && X < w && Y < h ? a[Y * w + X] : null; if (v) any = true; px.push(v); } if (any) out.push({ dx: tx, dy: ty, px, set: new Set(px.filter(Boolean)) }); }
    return out; };
  const pieces = pics.map((p) => { let best = cut(p, 0, 0); for (let oy = 0; oy < 8; oy++) for (let ox = 0; ox < 8; ox++) { const c = cut(p, ox, oy); if (c.length < best.length) best = c; } return best; });
  const sets = pieces.flat().map(p => p.set);
  const pals = S.solvePals(sets, 8, false);
  const OT = Tiles(true);
  const imgBufs = pieces.map(ps => { const b = Buffer.alloc(1 + ps.length * 4); b[0] = ps.length; ps.forEach((p, i) => { const pi = pals.findIndex(pl => [...p.set].every(k => pl.includes(k))); const t = OT.add(p.px.map(k => k ? pals[pi].indexOf(k) + 1 : 0), pi);
    b.writeUInt8(p.dx + 8, 1 + i * 4); b.writeUInt8(p.dy + 8, 2 + i * 4); b.writeUInt16LE(t.n | (pi << 9) | ((t.f & 1) << 14) | ((t.f >> 1) << 15), 3 + i * 4); }); return b; });
  if (OT.tiles.length > 512) throw new Error('select: OBJ tiles ' + OT.tiles.length);
  st.obj = OT.tiles.length + ' tiles, ' + pics.length + ' pictures, palettes ' + pals.map(p => p.length).join(',');
  rom.sym('SL_OBJT', rom.put(LZ.pack(Buffer.concat(OT.tiles)))); rom.sym('SL_OBJN', OT.tiles.length);
  rom.sym('SL_IMG', rom.put(Buffer.concat(imgBufs.map(b => w24(rom.put(b))))));
  const u16s = (a) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeUInt16LE(v & 0xFFFF, i * 2)); return b; };
  const s8s = (a) => { const b = Buffer.alloc(a.length); a.forEach((v, i) => b.writeInt8(v, i)); return b; };
  const u8s = (a) => Buffer.from(a);
  rom.sym('SL_SHW', rom.put(u16s(SHW))); rom.sym('SL_SHT', rom.put(u16s(SHT)));
  // a placed picture: picture u16, x s16, y s16
  const placed = (l) => { const b = Buffer.alloc(l.length * 6); l.forEach(([id, x, y], i) => { b.writeUInt16LE(imgIx.get(id), i * 6); b.writeInt16LE(x, i * 6 + 2); b.writeInt16LE(y, i * 6 + 4); }); return b; };
  gp('SL_BEST', placed(cap.best)); gp('SL_CONT', placed(cap.cont)); gp('SL_NW', placed(cap.nw));
  gp('SL_CKB', placed([cap.ckBox]));
  gp('SL_CKL', Buffer.concat([placed(cap.ckL.m), placed(cap.ckL.p)])); gp('SL_CKR', Buffer.concat([placed(cap.ckR.m), placed(cap.ckR.p)]));
  rom.sym('SL_BAR', rom.put(u16s([...bar.n, ...bar.q]))); rom.sym('SL_BARX', cap.ck.bx); rom.sym('SL_BARY', cap.ck.by); rom.sym('SL_BARW', cap.ck.bw);
  // the moves (stepSelect / drawSelect's easings: BBCard k, out, inn, back)
  const k = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = (q) => 1 - (1 - q) ** 3, inn = (q) => q * q * q, back = (q) => { q -= 1; return 1 + q * q * (2.9 * q + 1.9); };
  const G1 = [...Array(cap.GO_T + 1).keys()];
  rom.sym('SL_EN', rom.put(u8s([0, 1, 2, 3].flatMap(i => [...Array(32).keys()].map(t => Math.round((1 - out(k(t, 4 + i * 5, 20 + i * 5))) * 240))))));
  rom.sym('SL_POP', rom.put(s8s([...Array(16).keys()].map(q => Math.round(back(k(q, 0, 14)) * 4) - 4))));
  rom.sym('SL_SLD', rom.put(u8s(G1.map(g => Math.round(inn(k(g, 2, 22)) * 240)))));
  rom.sym('SL_FLX', rom.put(u8s(G1.map(g => Math.round(inn(k(g, 24, 44)) * 200)))));
  rom.sym('SL_FLY', rom.put(u8s(G1.map(g => Math.round(inn(k(g, 24, 44)) * 30)))));
  rom.sym('SL_OUT', rom.put(u8s([...Array(8).keys()].map(q => Math.min(255, Math.round(out(k(q, 0, 8)) * 256))))));   // (8: 256, the row itself)
  rom.sym('SL_HOP', rom.put(u8s([...Array(8).keys()].map(q => Math.round(Math.sin(q / 8 * Math.PI) * 8)))));
  rom.sym('SL_GOY', rom.put(u8s(G1.map(g => Math.round(Math.abs(Math.sin(g / 8 * Math.PI)) * 6)))));
  rom.sym('SL_DIM', rom.put(u8s(G1.map(g => 15 - Math.round(15 * k(g, 30, 50))))));
  // the colours
  const cg = Buffer.alloc(512);
  P.pals.forEach((pl, i) => pl.forEach((c, j) => cg.writeUInt16LE(c, (i * 16 + j + 1) * 2)));
  pals.forEach((pl, i) => pl.forEach((q, j) => cg.writeUInt16LE(K15(q), (128 + i * 16 + j + 1) * 2)));
  rom.sym('SL_CG', rom.put(cg));
  // ---------------------------------------------------------------- the beam, the rides, the go
  const shapes = new Map(), shapeBufs = [];
  const beamOf = (b, t) => { if (!b) return null; const [ox, oy, a0, len, h, lv] = b; const a = Math.round(a0 / 0.02) * 0.02, Lr = Math.round(len), key = [a.toFixed(2), Lr, h, Math.round(oy)].join('|');
    if (!shapes.has(key)) { shapes.set(key, shapes.size); shapeBufs.push(BM.encodeShape(shapeRel(BM.fieldLH(a, Lr, h * 0.8, false)).filter(([dy]) => { const y = Math.round(oy) + dy; return y >= VY && y < VY + VH; }))); }
    return { n: shapes.get(key), x: Math.round(ox), y: Math.round(oy), m: Math.min(255, Math.round(32 * lv / 7 * (0.97 + 0.03 * Math.sin(t * 0.23)))) }; };
  const ride = cap.ride.map((m) => { const parts = [];
    m.frames.forEach((f, t) => { const bm = beamOf(m.beams[t][0], t); const hd = Buffer.alloc(8 + f.length * 6); hd[0] = f.length; hd.writeUInt16LE(bm ? bm.n : 0xFFFF, 1); hd[3] = bm ? bm.m : 0; hd.writeInt16LE(bm ? bm.x : 0, 4); hd.writeInt16LE(bm ? bm.y : 0, 6);
      f.forEach(([, id, x, y], i) => { hd.writeUInt16LE(imgIx.get(id), 8 + i * 6); hd.writeInt16LE(x, 10 + i * 6); hd.writeInt16LE(y, 12 + i * 6); }); parts.push(w24(rom.put(hd))); });
    return rom.put(Buffer.concat(parts)); });
  rom.sym('SL_RIDE', rom.put(Buffer.concat(ride.map(w24)))); rom.sym('SL_T', cap.T);
  const go = cap.go.map((m) => { const parts = [];
    m.frames.forEach((f, i) => { const l = f.map(([, id, x, y]) => [id, x, y]); if (m.stub[i]) l.push(m.stub[i]); const b = Buffer.alloc(1 + l.length * 6); b[0] = l.length; l.forEach(([id, x, y], k) => { b.writeUInt16LE(imgIx.get(id), 1 + k * 6); b.writeInt16LE(x, 3 + k * 6); b.writeInt16LE(y, 5 + k * 6); }); parts.push(w24(rom.put(b))); });
    return rom.put(Buffer.concat(parts)); });
  rom.sym('SL_GO', rom.put(Buffer.concat(go.map(w24)))); rom.sym('SL_GT', cap.GO_T);
  rom.sym('SL_STI', rom.put(placed(['lumi', 'lumi_jump', 'lumi_cheer'].map(k => cap.stella[k].slice(1)))));
  rom.sym('SL_BEAM', rom.put(Buffer.concat(shapeBufs.map(b => w24(rom.put(b))))));
  { const b = Buffer.alloc(Math.max(1, shapeBufs.length) * 2); shapeBufs.forEach((q, i) => { let a = 255, e = 0; for (let o = 2; o < q.length; o += 4) { a = Math.min(a, q[o]); e = Math.max(e, q[o] + q[o + 1] - 1); } b[i * 2] = a; b[i * 2 + 1] = Math.min(255, e); }); rom.sym('SL_BMX', rom.put(b)); }
  st.shapes = shapes.size;
  { const a = rom.put(Buffer.concat(grp.map(g => g[1]))); let o = 0; for (const [n, b] of grp) { rom.sym(n, a + o); o += b.length; } }
  return st;
}
function shapeRel(rows) {
  return BM.shapeOf(rows.map(([dy, px]) => { const m = Math.max(0, ...px.map(p => (p[1] + p[2]) / 2)); return [dy, px.filter(p => (p[1] + p[2]) / 2 >= m * 0.3)]; }));
}
module.exports = { encode };
if (require.main === module) { let n = 0; const dry = { put: (b) => { n += b.length; return 0x808000; }, putBig: (b) => { n += b.length; return 0x808000; }, sym() {} }; console.log(encode(dry), 'bytes', n); }
