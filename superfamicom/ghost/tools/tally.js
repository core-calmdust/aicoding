// GHOST TRAIN (SFC): the STAGE CLEAR tally (game.js drawClear) → data for src/tally.s.  claude/sfc-ghost-spec.md §13
// From tools/tallycap.js's capture:
//   - the bulb sign: BG2 tiles on the overlay map's rows 0-5, a movie (tile uploads into a pool of SIGN_SLOTS with
//     look-ahead eviction, and the cells' changes per frame); its bulbs are palette 6's animated entries
//   - the ticket's paper: BG2 tiles and maps for its bands (header, line bands 0, 1, 2, other, footer), "No.N" per stage
//     and the rubber stamp at rest as patches; the lines' text is the font's glyph tiles on whole cells (one tile a
//     character and colour), put in the map by the ROM
//   - the sprites (sheet ghost, cap and punch, sparks, chain links, torn rings, the stamp's slam): 8×8 pieces
//   - the per-frame tables of drawClear's motions
const fs = require('fs'), path = require('path');
const SP = require('./sprpack'), C = require('./conv'), CD = require('./cards');

const KEYS = Object.keys(SP.PAL);
const HEX = {}; for (const k of KEYS) HEX[SP.PAL[k].map(v => v.toString(16).padStart(2, '0')).join('')] = k;
const c15k = k => C.c15(...SP.PAL[k]);
const SX = -32, SY = -6;
const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);

// RGBA (b64) → keys; snap: map colours not in the palette to the nearest of `allow` (the stamp's alpha)
function keys(b64, w, h, allow) {
  const d = Buffer.from(b64, 'base64'), o = new Array(w * h).fill(null);
  for (let i = 0; i < w * h; i++) { if (!d[i * 4 + 3]) continue; const hx = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
    let k = HEX[hx]; if (!k) { if (!allow) throw new Error('colour not in the palette: #' + hx); let bd = 1e9; for (const a of allow) { const p = SP.PAL[a], dd = (p[0] - d[i * 4]) ** 2 + (p[1] - d[i * 4 + 1]) ** 2 + (p[2] - d[i * 4 + 2]) ** 2; if (dd < bd) { bd = dd; k = a; } } }
    o[i] = k; }
  return o;
}
// an 8×8 tile (4bpp) from 64 indices
function tile4(ix) { const t = Buffer.alloc(32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = ix[y * 8 + x]; for (let b = 0; b < 4; b++) if (c >> b & 1) t[(b >> 1) * 16 + y * 2 + (b & 1)] |= 0x80 >> x; } return t; }
class Tiles { constructor() { this.map = new Map(); this.list = []; } id(buf) { const h = buf.toString('hex'); let i = this.map.get(h); if (i == null) { i = this.list.length; this.map.set(h, i); this.list.push(buf); } return i; } }

// ---- palettes. 6: the sign's frame and bulbs (classes first). 7: the ticket and the text, and the sign's letters
// (the letters' 'e' takes the place of 'A' on the sign's lines: a CGRAM write by HDMA above and below the sign)
// The paper 'D' is entry 15 of both; entries 13 and 14 are 'E' in palette 6 and 'f' / 'u' in 7: a line's label is the
// same glyph tiles before it is added (palette 6: grey) and after (palette 7: ink, gold for the bonuses)
const P7 = ['1', 'q', 's', 'F', 'E', 'p', '7', 'r', 'n', 'A', 'I', 'l', 'f', 'u', 'D'];
const P7SWAP = { idx: P7.indexOf('A') + 1, key: 'e' };
const P6FIX = ['m', 'p', 'q', 'I', '1', 'r'];
const P6TAIL = ['E', 'E', 'D'];

// the glyphs' inks: [palette index, palette] — 0: label (13), 1: bonus label (14), then F q A r n E in palette 7
const TEXT_COLS = [[13, 7], [14, 7], ['F', 7], ['q', 7], ['A', 7], ['r', 7], ['n', 7], ['E', 7]].map(([k, p]) => typeof k === 'number' ? k : P7.indexOf(k) + 1);
const CHARS = [' '].concat(Object.keys(G7).filter(c => c.length === 1 && G7[c].length === 49));

function build(cap) {
  const out = {};
  // ---- the sign (and the bonus stage's: PARADE OVER). The two keep one list of tiles (their frames and bulbs are
  // alike; TL_SIGNT2 is TL_SIGNT: encode), which the kerned letters made worth it (STAGE CLEAR 227, PARADE OVER 209)
  const sharedTiles = new Tiles();
  // (the slots: what the busiest frame needs and as little room to load ahead as still keeps every frame to 12 uploads,
  // so that what is left of area B goes to the glyph pool (encode: it needs 90). The kerned STAGE CLEAR (game.js
  // CARD_KERN) needs 92 at its busiest frame and fits in 93; the font's 8-dot pitch needed 89 and was given 97)
  const signOf = (B, signFr) => { for (let extra = 0; ; extra++) { try { return signOf1(B, signFr, extra); } catch (e) { if (extra >= 32 || !/uploads at|out of slots/.test(e.message)) throw e; } } };
  const signOf1 = (B, signFr, extra) => {
  const  w = B.x1 - B.x, h = B.y1 - B.y, sx = B.x + SX, F0 = 30;   // (before 30 the sign is above the screen)
  const fr = signFr.slice(F0 - 24).map(b => keys(b, w, h));
  const cls = CD.animClasses(fr, w, h, 8); if (cls.length > 9) throw new Error('sign classes ' + cls.length);
  const inC = new Map(); cls.forEach((c, i) => c.px.forEach(p => inC.set(p, i)));
  const P6 = cls.map((c, i) => '#' + i).concat(P6FIX); if (P6.length > 12) throw new Error('palette 6 over 12');
  const P7s = P7.slice(); P7s[P7SWAP.idx - 1] = P7SWAP.key;
  const signTiles = sharedTiles, need = [];
  for (const f of fr) {
    const cells = new Map();
    for (let i = 0; i < w * h; i++) { if (!f[i]) continue; const X = sx + i % w, Y = i / w | 0, ck = (Y >> 3) * 32 + (X >> 3);
      let c = cells.get(ck); if (!c) cells.set(ck, c = new Array(64).fill(null)); c[(Y & 7) * 8 + (X & 7)] = inC.has(i) ? '#' + inC.get(i) : f[i]; }
    const m = new Map();
    for (const [ck, c] of cells) { const ks = c.filter(Boolean); const p6 = ks.every(k => P6.includes(k)), p7 = ks.every(k => P7s.includes(k));
      if (!p6 && !p7) throw new Error('sign cell fits no palette: ' + [...new Set(ks)].join(''));
      const pl = p6 ? P6 : P7s, ix = c.map(k => k ? pl.indexOf(k) + 1 : 0);
      m.set(ck, (signTiles.id(tile4(ix)) << 1) | (p6 ? 0 : 1)); }
    need.push(m);
  }
  // VRAM: SIGN_SLOTS slots, ≤ SIGN_UP uploads a frame (the first frame: all it needs), look-ahead eviction
  const T = need.length, NS = Math.max(...need.map(m => new Set([...m.values()].map(v => v >> 1)).size)) + extra, UP = 12;
  const tid = v => v >> 1;
  const firstUse = new Map(); need.forEach((m, t) => { for (const v of m.values()) if (!firstUse.has(tid(v))) firstUse.set(tid(v), t); });
  const nextUse = (id, t) => { for (let u = t; u < T; u++) for (const v of need[u].values()) if (tid(v) === id) return u; return 1e9; };
  const slotOf = new Map(), free = []; for (let i = NS - 1; i >= 0; i--) free.push(i);
  const frames = [], cellVal = new Map(); let maxRes = 0;
  for (let t = 0; t < T; t++) {
    const want = new Set([...need[t].values()].map(tid));
    const ups = [];
    const evict = lim => { let best = null, bu = -1; for (const [id] of slotOf) { if (want.has(id)) continue; const u = nextUse(id, t); if (u > bu) { bu = u; best = id; } } if (best == null || (lim != null && bu <= lim)) return false; free.push(slotOf.get(best)); slotOf.delete(best); return true; };
    for (const id of want) if (!slotOf.has(id)) { if (!free.length && !evict()) throw new Error('sign: out of slots at ' + t); const sl = free.pop(); slotOf.set(id, sl); ups.push([sl, id]); }
    if (t && ups.length > UP) throw new Error('sign: ' + ups.length + ' uploads at ' + t);
    for (let u = t + 1; u < Math.min(T, t + 30) && ups.length < UP; u++) for (const v of need[u].values()) { const id = tid(v); if (ups.length >= UP) break; if (slotOf.has(id)) continue; if (!free.length && !evict(u)) break; const sl = free.pop(); slotOf.set(id, sl); ups.push([sl, id]); }
    maxRes = Math.max(maxRes, slotOf.size);
    const ch = [], seen = new Set();
    for (const [ck, v] of need[t]) { seen.add(ck); const val = ((slotOf.get(tid(v)) + 1) << 1) | (v & 1); if (cellVal.get(ck) !== val) { cellVal.set(ck, val); ch.push([ck, val]); } }
    for (const ck of [...cellVal.keys()]) if (!seen.has(ck) && cellVal.get(ck)) { cellVal.set(ck, 0); ch.push([ck, 0]); }
    frames.push({ ups, ch, cls: cls.map(c => { const k = c.s[t]; return k === '.' ? 0 : c15k(k); }) });
  }
  return { need: need.map(m => new Set([...m.values()].map(v => v >> 1)).size), x: sx, w, h, F0, frames, tiles: signTiles.list, P6, maxRes, classes: cls.length };
  };
  out.sign = signOf(cap.signBox, cap.sign);
  if (cap.sign2) { out.sign2 = signOf(cap.signBox2, cap.sign2); for (const k of ['x', 'w', 'h', 'F0', 'classes']) if (out.sign2[k] !== out.sign[k]) throw new Error('PARADE OVER sign differs: ' + k); if (out.sign2.frames.length !== out.sign.frames.length) throw new Error('sign frames'); }

  // ---- the ticket's paper: bands. Ticket lines: header 0-34 (map lines 0-19, then 20-34 at 24-38), line i 35+12i
  // (16 map lines a band, 12 shown), footer from 35+12n (map lines of 3 rows; 19 lines + the shadow's 2 + 1)
  const tk = cap.tk, Tg = cap.ticket, TWd = Tg.w, THd = Tg.h, tx0 = Tg.x + SX, ty0 = 4;   // ticket line 0 = grab row 4
  const bgTiles = new Tiles(); bgTiles.id(Buffer.alloc(32));   // tile 0 = clear
  const tkKeys = b => keys(b, TWd, THd, P7);
  const kk = tkKeys(Tg.b64);
  // a band: map rows of 32 cells from ticket lines [a, b) placed at map line `at` of the band (shown lines only)
  const band = (k, segs, rows) => { const m = Buffer.alloc(rows * 32);
    for (let r = 0; r < rows; r++) for (let c = 0; c < 32; c++) { const ix = new Array(64).fill(0); let any = false;
      for (let y = 0; y < 8; y++) { const ml = r * 8 + y; const sg = segs.find(s => ml >= s.at && ml < s.at + (s.b - s.a)); if (!sg) continue; const Y = ty0 + sg.a + ml - sg.at; if (Y < 0 || Y >= THd) continue;
        for (let x = 0; x < 8; x++) { const X = c * 8 + x - tx0; if (X < 0 || X >= TWd) continue; const kq = k[Y * TWd + X]; if (kq) { ix[y * 8 + x] = P7.indexOf(kq) + 1; any = true; } } }
      m[r * 32 + c] = any ? bgTiles.id(tile4(ix)) : 0; }
    return m; };
  // a line's hole (the punched disc, the open ring) at x lx-6, band line 3, on the paper of a band's cell (the tear's dots)
  const hole = (pic) => { const cx = tk.lx - 6 + SX, cell = cx >> 3, k = keys(pic.b64, pic.w, pic.h), ix = new Array(64).fill(0);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = kk[(ty0 + 35 + 36 + y) * TWd + cell * 8 + x - tx0]; ix[y * 8 + x] = q ? P7.indexOf(q) + 1 : 0; }
    for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) { const q = k[y * pic.w + x]; if (!q) continue; const X = cx + pic.ox + x - cell * 8, Y = 3 + pic.oy + y; if (X < 0 || X > 7 || Y < 0 || Y > 7) throw new Error('hole off its cell'); ix[Y * 8 + X] = P7.indexOf(q) + 1; }
    return { cell, tile: bgTiles.id(tile4(ix)) }; };
  const n = tk.n, foot = 35 + 12 * n;
  let nBase = 0;
  const HEAD = [{ a: -4, b: 20, at: 4 }, { a: 20, b: 35, at: 32 }];   // the name's line (8) on map line 16, TIME's (20) on 32
  const bands = {};
  bands.head = band(kk, HEAD, 6);
  for (let i = 0; i < 4; i++) { const li = i < 3 ? i : 3; bands['l' + i] = band(kk, [{ a: 35 + 12 * li, b: 47 + 12 * li, at: 0 }], 2); }
  const hDisc = hole(cap.pics.hole), hRing = hole(cap.pics.ring2);
  bands.foot = band(kk, [{ a: foot - 1, b: tk.th + 3, at: 0 }], 3);   // A NEXT RIDE's line (foot + 7) on map line 8
  // patches against a band: the cells that differ
  const patch = (k2, segs, rows, base) => { const m = band(k2, segs, rows), p = []; for (let i = 0; i < m.length; i++) if (m[i] !== base[i]) p.push([i, m[i]]); return p; };
  nBase = bgTiles.list.length;
  const noP = cap.no.map(b => patch(tkKeys(b), [{ a: foot - 1, b: tk.th + 3, at: 0 }], 3, bands.foot));
  // the stamp at rest: over the footer and the last line's band (the last line is the stamp's own)
  const stP = cap.stampRest.map(b => { const k2 = tkKeys(b);
    return { last: patch(k2, [{ a: foot - 12, b: foot, at: 0 }], 2, band(kk, [{ a: foot - 12, b: foot, at: 0 }], 2)), foot: patch(k2, [{ a: foot - 1, b: tk.th + 3, at: 0 }], 3, bands.foot) }; });
  // the glyphs on paper: tile per (char, colour)
  const gTiles = [];
  for (let ci = 0; ci < TEXT_COLS.length; ci++) for (const ch of CHARS) { const g = G7[ch] || '', ix = new Array(64).fill(15);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (g[y * 7 + x] === '#') ix[y * 8 + x] = TEXT_COLS[ci];
    gTiles.push(tile4(ix)); }
  out.ticket = { nBase, tx: tx0, bands, noP, stP, hDisc, hRing, tiles: bgTiles.list, glyphs: gTiles, lxCell: (tk.lx + SX) >> 3, rxCell: (tk.rx + SX) >> 3 };

  // ---- sprites (8×8 pieces). Palette 4: the ghosts' and the conductor's colours, sparks, chains, rings; 5: the stamp
  const spTiles = new Tiles(); spTiles.id(Buffer.alloc(32));
  const p4 = [], p5 = [];
  const slTiles = new Tiles(), slTiles2 = new Tiles();   // (the stamps' slams: NO MISS, PERFECT!, each from tile 0)
  const pieces = (pic, pal, store) => { store = store || spTiles; const k = keys(pic.b64, pic.w, pic.h); const P = pal === 4 ? p4 : p5;
    for (const q of k) if (q && !P.includes(q)) P.push(q);
    if (P.length > 15) throw new Error('sprite palette ' + pal + ' over 15: ' + P.join(''));
    const list = [];
    for (let by = 0; by < pic.h; by += 8) for (let bx = 0; bx < pic.w; bx += 8) { const ix = new Array(64).fill(0); let any = false;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = bx + x, Y = by + y; if (X >= pic.w || Y >= pic.h) continue; const q = k[Y * pic.w + X]; if (q) { ix[y * 8 + x] = P.indexOf(q) + 1; any = true; } }
      if (any) list.push([pic.ox + bx, pic.oy + by, store.id(tile4(ix)) + (pal === 5 ? 64 : 0), pal]); }   // (the slam's tiles: 64 + its own)
    return list; };
  const PI = cap.pics, spr = {};
  for (const nm of ['sheet0', 'sheet1', 'spark1', 'spark2', 'link', 'ring3', 'ring4', 'ring5']) spr[nm] = pieces(PI[nm], 4);
  // the conductor's cap (it bobs on its own) and hand (open, punching): conductor() drawn without its ghost, cut at y -3
  const part = (pic, top) => { const d = Buffer.from(pic.b64, 'base64'); for (let y = 0; y < pic.h; y++) if ((pic.oy + y < -3) !== top) d.fill(0, y * pic.w * 4, (y + 1) * pic.w * 4); return Object.assign({}, pic, { b64: d.toString('base64') }); };
  spr.cap = pieces(part(PI.cond0, true), 4); spr.hand0 = pieces(part(PI.cond0, false), 4); spr.hand1 = pieces(part(PI.cond1, false), 4);
  // the stamp's slam: one frame (k = 5/6, ×1.23, alpha 0.6 over the paper: composited here) for the five frames of it
  const D = SP.PAL.D, q = SP.PAL.q, mix = [0, 1, 2].map(i => Math.round(q[i] * 0.6 + D[i] * 0.4));
  const mixKey = '~'; SP.PAL[mixKey] = mix; HEX[mix.map(v => v.toString(16).padStart(2, '0')).join('')] = mixKey;
  spr.slam0 = spr.slam1 = null;
  cap.stamp.forEach((frs, i) => { const p = frs[5], d = Buffer.from(p.b64, 'base64'); for (let j = 0; j < p.w * p.h; j++) if (d[j * 4 + 3]) { d[j * 4 + 3] = 255; d[j * 4] = mix[0]; d[j * 4 + 1] = mix[1]; d[j * 4 + 2] = mix[2]; }
    spr['slam' + i] = pieces(Object.assign({}, p, { b64: d.toString('base64') }), 5, i ? slTiles2 : slTiles); });
  out.spr = { pieces: spr, tiles: spTiles.list, slam: slTiles.list, slam2: slTiles2.list, p4, p5 };
  // ---- tables per frame
  out.tab = { sy: cap.sy, rise: cap.rise, sheetX: cap.sheetX, sheetY: cap.sheetY, sheetF: cap.sheetF, sparks: cap.sparks, condK: cap.condK, bob: cap.bob, capBob: cap.capBob, sg: cap.sg };
  out.P7 = P7; out.P7SWAP = P7SWAP; out.TEXT_COLS = TEXT_COLS; out.CHARS = CHARS;
  return out;
}
module.exports = { build, P7, TEXT_COLS, CHARS, SX, SY };

// ---- VRAM (OBJ tile numbers; BG2 sees OBJ tile n as 512 + n with its base at $4000). The overlay's map: 448-505.
//   A (from the station's first frame): 96-127, 288-319 (the checkpoint's), 390-447, 506-511
//   B (from frame 16: the ghosts are hidden): 128-287
//   C (from frame 60: the score pops are done): 320-357 (their font)
const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };
const AREA_A = [...range(96, 127), ...range(288, 319), ...range(390, 447), ...range(506, 511)], AREA_B = range(128, 287), AREA_C = range(320, 357);
const NO_SLOTS = 12, STAMP_SLOTS = 48;

// patches → { tiles: [Buffer], cells: [[cell, ref]] } (ref: base tile id, or $8000 + local tile)
function localPatch(p, all, nBase) { const loc = new Tiles(); return { cells: p.map(([c, id]) => [c, id < nBase ? id : 0x8000 | loc.id(all[id])]), tiles: loc.list }; }

function encode(o, rom) {
  const w16 = v => { const b = Buffer.alloc(2); b.writeUInt16LE(v & 0xFFFF); return b; };
  const words = a => Buffer.concat(a.map(w16));
  const S = o.sign, K = o.ticket, P = o.spr, T = o.tab;
  // the areas
  const A = AREA_A.slice(), B = AREA_B.slice(), Cc = AREA_C.slice();
  const take = (arr, n, what) => { if (arr.length < n) throw new Error('VRAM: no room for ' + what); return arr.splice(0, n); };
  const sprSlots = take(A, P.tiles.length - 1, 'sprites');
  const baseSlots = take(A, K.nBase, 'ticket');   // (id 0: the blank tile, for the map's empty cells)
  const noP = K.noP.map(p => localPatch(p, K.tiles, K.nBase)), stP = K.stP.map(p => ({ last: localPatch(p.last, K.tiles, K.nBase), foot: localPatch(p.foot, K.tiles, K.nBase) }));
  const noMax = Math.max(...noP.map(p => p.tiles.length)); if (noMax > NO_SLOTS) throw new Error('No. patch ' + noMax);
  const noSlots = take(A, NO_SLOTS, 'No.');
  const nSl = S2 => S2 ? Math.max(...S2.frames.flatMap(f => f.ups.map(u => u[0]))) + 1 : 0;
  const signSlots = take(B, Math.max(nSl(S), nSl(o.sign2)), 'sign');
  const stampSlots = take(B, STAMP_SLOTS, 'stamp');
  for (const st of stP) { const n = new Set([...st.last.tiles, ...st.foot.tiles].map(b => b.toString('hex'))).size; if (n > STAMP_SLOTS) throw new Error('stamp patch ' + n); }
  for (const sl of ['slam0', 'slam1']) { const n = new Set(P.pieces[sl].map(q => q[2])).size; if (n > STAMP_SLOTS) throw new Error(sl + ' ' + n); }
  if (Math.max(...P.pieces.slam0.concat(P.pieces.slam1).map(q => q[2] - 64)) >= STAMP_SLOTS || P.tiles.length > 64) throw new Error('slam / sprite tiles over the ROM\'s table');
  const glyphPool = [...A, ...B, ...Cc];
  if (glyphPool.length < 90) throw new Error('glyph pool ' + glyphPool.length);
  // the stamp's rest patch shares one tile list (last band + footer)
  const stMerged = stP.map(st => { const loc = new Tiles(); const fix = q => q.cells.map(([c, r]) => [c, r & 0x8000 ? 0x8000 | loc.id(q.tiles[r & 0x7FFF]) : r]); return { last: fix(st.last), foot: fix(st.foot), tiles: loc.list }; });
  // ---- records
  const parts = {};
  // sign frames: per frame: class colours (n words), ups n, (slot, tile word), changes n, (cell, value: slot+1 << 1 | palette 7)
  for (const [S2, sfx] of [[S, ''], [o.sign2 || S, '2']]) { const offs = [], recs = []; let at = S2.frames.length * 2;
    for (const f of S2.frames) { const b = [words(f.cls), Buffer.from([f.ups.length])]; for (const [sl, id] of f.ups) b.push(Buffer.from([sl]), w16(id)); b.push(Buffer.from([f.ch.length])); for (const [ck, v] of f.ch) b.push(Buffer.from([ck, v & 0xFF, v >> 8])); const r = Buffer.concat(b); offs.push(at); recs.push(r); at += r.length; }
    parts['TL_SIGNF' + sfx] = Buffer.concat([words(offs), ...recs]);
    parts['TL_SIGNT' + sfx] = Buffer.concat(S2.tiles); }
  parts.TL_BGT = Buffer.concat(K.tiles.slice(0, K.nBase));
  parts.TL_GLY = Buffer.concat(K.glyphs);
  parts.TL_SPRT = Buffer.concat(P.tiles);
  parts.TL_SLAMT = Buffer.concat(P.slam.length ? P.slam : [Buffer.alloc(32)]);
  parts.TL_SLAMT2 = Buffer.concat(P.slam2.length ? P.slam2 : [Buffer.alloc(32)]);
  // patches: n, n × (cell, ref word), tiles n, tiles
  const patchBuf = (cells, tiles) => Buffer.concat([Buffer.from([cells.length]), ...cells.map(([c, r]) => Buffer.concat([Buffer.from([c]), w16(r)])), Buffer.from([tiles.length]), ...tiles]);
  { const recs = noP.map(p => patchBuf(p.cells, p.tiles)); let at = 32; const offs = recs.map(r => { const v = at; at += r.length; return v; }); parts.TL_NO = Buffer.concat([words(offs), ...recs]); }
  { const recs = stMerged.map(st => Buffer.concat([patchBuf(st.last, []), patchBuf(st.foot, st.tiles)])); parts.TL_STAMP = Buffer.concat([w16(4), w16(4 + recs[0].length), ...recs]); }
  // sprite pieces: per picture n, n × (dx, dy, tile index, palette)
  const PICS = ['sheet0', 'sheet1', 'spark1', 'spark2', 'link', 'ring3', 'ring4', 'ring5', 'cap', 'hand0', 'hand1', 'slam0', 'slam1'];
  { const recs = PICS.map(k => Buffer.concat([Buffer.from([P.pieces[k].length]), ...P.pieces[k].map(([dx, dy, t, pl]) => { const b = Buffer.alloc(4); b.writeInt8(dx, 0); b.writeInt8(dy, 1); b[2] = t; b[3] = pl; return b; })]));
    let at = PICS.length * 2; const offs = recs.map(r => { const v = at; at += r.length; return v; }); parts.TL_PCS = Buffer.concat([words(offs), ...recs]); }
  // per-frame tables (12 bytes) and the sparks
  { const n = T.sy.length, tb = Buffer.alloc(n * 12); const sp = [];
    for (let t = 0; t < n; t++) { const o2 = t * 12; tb.writeInt8(Math.max(-128, T.sy[t] + SY), o2); tb[o2 + 1] = Math.min(255, T.rise[t]); tb.writeInt8(T.sheetX[t], o2 + 2); tb.writeInt8(T.sheetY[t], o2 + 3); tb[o2 + 4] = T.sheetF[t]; tb[o2 + 5] = T.condK[t][0]; tb[o2 + 6] = T.condK[t][1]; tb.writeInt8(T.bob[t], o2 + 7); tb.writeInt8(T.capBob[t], o2 + 8); tb[o2 + 9] = T.sparks[t].length; tb.writeUInt16LE(n * 12 + sp.length * 3, o2 + 10); for (const s3 of T.sparks[t]) sp.push(s3); }
    const sb = Buffer.alloc(sp.length * 3); sp.forEach(([x, y, r], i) => { sb[i * 3] = x; sb.writeInt8(y, i * 3 + 1); sb[i * 3 + 2] = r; }); parts.TL_TAB = Buffer.concat([tb, sb]); }
  // the header: numbers, palettes, slots, band maps, holes, the character map
  const pal = keysArr => words(Array.from({ length: 15 }, (_, i) => { const k = keysArr[i]; return !k || k[0] === '#' ? 0 : c15k(k); }));
  const chmap = Buffer.alloc(128); CHARS.forEach((c, i) => { const a = c === '★' ? 0x7F : c.charCodeAt(0); if (a < 128) chmap[a] = i; });
  const H = [];
  const hdr = Buffer.alloc(64);
  hdr.writeUInt16LE(T.sy.length, 0); hdr.writeUInt16LE(S.F0, 2); hdr.writeUInt16LE(S.frames.length, 4); hdr.writeUInt16LE(S.classes, 6);
  hdr.writeInt16LE(S.x, 8); hdr.writeUInt16LE(S.h, 10); hdr.writeUInt16LE(P.tiles.length - 1, 12); hdr.writeUInt16LE(K.nBase, 14);
  hdr.writeUInt16LE(CHARS.length, 16); hdr.writeUInt16LE(glyphPool.length, 18); hdr[20] = P7SWAP.idx; hdr.writeUInt16LE(c15k(P7SWAP.key), 21); hdr.writeUInt16LE(c15k('A'), 23);
  hdr[25] = K.hDisc.cell; hdr.writeUInt16LE(K.hDisc.tile, 26); hdr.writeUInt16LE(K.hRing.tile, 28); hdr.writeInt16LE(T.sg.pw, 30); hdr.writeInt16LE(T.sg.ph, 32); hdr.writeInt16LE(T.sg.px + SX, 34);
  hdr.writeUInt16LE(K.lxCell, 36); hdr.writeUInt16LE(K.rxCell, 38); hdr.writeUInt16LE(signSlots.length, 40); hdr.writeUInt16LE(c15k('1'), 42);   // the dim's colour
  H.push(hdr);                                                     // 0
  H.push(pal(o.spr.p4), pal(o.spr.p5), pal(S.P6.concat(P6TAIL)), pal(P7));   // 64, 94, 124, 154
  H.push(words(sprSlots.concat(new Array(32 - sprSlots.length).fill(0))));   // 184 (32 words)
  H.push(words(baseSlots.concat(new Array(96 - baseSlots.length).fill(0)))); // 248 (96 words)
  H.push(words(noSlots));                                          // 440 (12)
  H.push(words(signSlots.concat(new Array(112 - signSlots.length).fill(0)))); // 464 (112)
  H.push(words(stampSlots));                                       // 688 (48)
  H.push(words(glyphPool.concat(new Array(128 - glyphPool.length).fill(0)))); // 784 (128)
  H.push(K.bands.head, K.bands.l0, K.bands.l1, K.bands.l2, K.bands.l3, K.bands.foot);  // 1040: 6 + 2×4 + 3 rows of 32
  H.push(chmap);                                                    // 1584
  if (baseSlots.length > 96 || signSlots.length > 112 || sprSlots.length > 32 || glyphPool.length > 128) throw new Error('header tables too small');
  parts.TL_HDR = Buffer.concat(H);
  if (parts.TL_HDR.length !== 1712) throw new Error('TL_HDR ' + parts.TL_HDR.length);
  // the signs' tiles (one list for both: build) go in a code bank's free room, not the data banks (which the kerned
  // letters' 12 KB of tiles would overrun): build/signt.bin, src/tally.s TL_SIGNT (and TL_SIGNT2, the same)
  if (o.sign2 && o.sign2.tiles !== S.tiles) throw new Error('the two signs should share their tiles');
  fs.writeFileSync(path.join(__dirname, '../build/signt.bin'), parts.TL_SIGNT); delete parts.TL_SIGNT; delete parts.TL_SIGNT2;
  for (const k in parts) rom.sym(k, rom.put(parts[k]));
  return { sprSlots: sprSlots.length, baseSlots: baseSlots.length, signSlots: signSlots.length, glyphPool: glyphPool.length, bytes: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.length])) };
}
module.exports.encode = encode;
