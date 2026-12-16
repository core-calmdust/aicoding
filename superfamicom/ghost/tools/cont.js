// GHOST TRAIN (SFC): CONTINUE? (game.js drawContinue) for the ROM (src/scene.s), from tools/extract-cont.js's captures
// (build/cont/cont<cs>_<credits>.bin) through tools/scene.js. claude/sfc-ghost-spec.md §9c
//
// ROM (symbols):
//   CT_HDR   T (frames shown), PRE (frames of uploads before), the beam's origin x, y (SFC screen, at rest), the
//            tickets: per look (YES on, YES off, NO on, NO off) x, y (s16) and a 3-byte pointer to its pieces;
//            the arrow's piece pointer and its x, y from the chosen ticket; the bg slot count  (layout: hdr() below)
//   CT_PAL   BG palettes 6, 7 (16 words each, entry 0 unused), then OBJ palettes 0-5 (16 words each)
//   CT_FR    per frame (PRE + T) a 3-byte pointer to its record:
//              nBg (u8), nSpr (u8), nRef (u8), nScr (u8), nObj (u8), rise (u8: how far down the booth is this frame, px),
//              beam (u16: shape number, $FFFF none), m (u8: its strength in 32nds), flags (u8: 1 = the booth moved: send
//              all of it (CT_BCOL); 2 = send the sc_ref runs' cells), then
//              nBg × (bg slot u8, tile 24-bit), nSpr × (sprite slot u8, piece 24-bit),
//              nRef runs into sc_ref (the booth at rest: screen cell u16 = row × 32 + col, n u8, n × value u16),
//              nScr runs onto the screen (cell u16 | $8000 = the mid's own again, n u8, unless the mid's n × value u16),
//              (a value: (palette p (0 / 1 = 6 / 7) × 256 + bg slot) × 2, src/scene.s sc_slm), then
//              the nObj sprites as runs against the last frame's list: a byte n | $80 = the next n as they were; n = n
//              new ones follow, each (x s16, y u8, tile & attributes u16)
//   CT_BCOL  the booth at rest down its columns: n groups, each (first row, last row + 1, k, then its k columns)
//   CT_LIFT  per frame the chosen ticket's lift (u8)
//   CT_BEAM  3-byte pointers to the beam shapes (tools/beam.js format)
//   CT_CRD   the CREDIT 2 line: cells (screen cell u16, value u16 as above) that differ from CREDIT 1's, n first (u8)
const fs = require('fs'), path = require('path'), v8 = require('v8');
const S = require('./scene'), SC = require('./scenecap'), SP = require('./sprpack'), C = require('./conv'), BM = require('./beam');
const { w16, w24 } = require('./rom');

const BG_SLOTS = +(process.env.CT_BGS || 181), SPR_SLOTS = 72, BG_BUDGET = 1400, SPR_BUDGET = 1536, PRE = 8, LOOK = 60;
const NSL = 256;   // bg slots the ROM can map (sc_sl): the movie's, then CREDIT 2's
// the booth's tiles stay in VRAM while it rises (t < PIN_T): its picture at rest (sc_ref) is written before, its slots fixed
const PIN_T = 13;
// the first frames carry the scene's one-time uploads (src/scene.s ScUpOnce: the map read back, the tickets): the movie's
// own are kept small then
const PRE_LIGHT = 2, light = (b) => (t) => t < -PRE + PRE_LIGHT ? b >> 2 : b;
// sprite slots: OBJ rows 0-17 (pairs) → slots 0-71 (tile = pair × 32 + (k & 7) × 2); tickets: rows 24-31 (32 slots)
const sprTile = k => (k >> 3) * 32 + (k & 7) * 2;
const TK_TILE0 = 24 * 16;

function load(cs, cr) { return v8.deserialize(fs.readFileSync(path.join(__dirname, `../build/cont/cont${cs}_${cr}.bin`))); }

function build() {
  const cap = load(0, 1), cap1 = load(1, 1), cap2 = load(0, 2), T = cap.T;
  const rise = cap.calc.by.map(b => Math.round((b - 58) / 8) * 8);
  const m = S.build({ cap, T, order: ['digit', 'ghost', 'drop', 'cart', 'heh', 'grin'], prio: { ghost: 2 }, rise, still: ['rail'], riseSpr: ['digit'] });
  // the CREDIT 2 line: the cells of cap2's bg that differ from cap's at a frame at rest
  const m2 = S.build({ cap: cap2, T, order: [], rise, still: ['rail'] });
  const t9 = 100, crd = [];
  for (const [cell, id] of m2.cellsAt[t9]) { const a = m.cellsAt[t9].get(cell), h2 = cap2.tiles8[id]; if (a === undefined || cap.tiles8[a] !== h2) crd.push([cell, h2]); }
  // the tickets (looks: YES on, YES off, NO on, NO off) and the arrow
  const tk = (c, i) => { for (let t = 0; t < T; t++) { const e = c.groups.ticket.frames[t].find(q => q[0] === i); if (e) return { img: e[1], x: e[2], y: e[3], c }; } };
  const looks = [tk(cap, 0), tk(cap1, 0), tk(cap1, 1), tk(cap, 1)];
  const yOn = cap.groups.ticket.frames.map(f => f.find(q => q[0] === 0)[3]);
  const lift = yOn.map(y => looks[1].y - y);
  const arr = cap.groups.arrow.frames.find(f => f.length)[0];
  const tOf = arr && cap.groups.arrow.frames.findIndex(f => f.length);
  const arrow = { img: arr[1], dx: arr[2] - looks[0].x, dy: arr[3] - yOn[tOf] };
  const tkPieces = looks.map(L => { const im = L.c.imgs[L.img]; const p = SC.parse(im); const k = p.px.map(h => h && S.keyOf(h)); const out = [];
    for (let y = 0; y < p.h; y += 16) for (let x = 0; x < p.w; x += 16) { const q = []; let any = false; for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const v = x + xx < p.w && y + yy < p.h ? k[(y + yy) * p.w + x + xx] : null; q.push(v); if (v) any = true; } if (any) out.push([x, y, q]); }
    return out; });
  const arP = (() => { const p = SC.parse(cap.imgs[arrow.img]); const k = p.px.map(h => h && S.keyOf(h)); const q = []; for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) q.push(xx < p.w && yy < p.h ? k[yy * p.w + xx] : null); return q; })();
  // palettes: BG (from the movie and CREDIT 2), OBJ (the pieces, the tickets, the arrow)
  const bgSets = [...m.bgTiles.values()].map(e => e.set);
  for (const [, h] of crd) bgSets.push(new Set(SC.parse(h, 8, 8).px.filter(Boolean).map(S.keyOf)));
  const bgPals = S.solvePals(bgSets, 2);
  const sprSets = [...m.pieces.values()].map(e => e.set);
  for (const L of tkPieces) for (const [, , q] of L) sprSets.push(new Set(q.filter(Boolean)));
  sprSets.push(new Set(arP.filter(Boolean)));
  const objPals = S.solvePals(sprSets, 6, true);
  S.expand(m, objPals);
  // the slots
  const pin = new Set(); for (let t = 0; t < PIN_T; t++) for (const id of m.refAt[t].values()) pin.add(id);
  const bgNeed = m.cellsAt.map((c, t) => new Set([...c.values(), ...(t < PIN_T ? pin : [])]));
  const spNeed = m.sprAt.map(l => new Set(l.map(e => e[2].id)));
  const A = S.allocate(bgNeed, BG_SLOTS, () => 32, light(BG_BUDGET), PRE, LOOK);
  const B = S.allocate(spNeed, SPR_SLOTS, () => 128, light(SPR_BUDGET), PRE, LOOK);
  if (A.miss.length || B.miss.length) throw new Error('CONTINUE: tiles not in VRAM in time: ' + A.miss.length + ' bg, ' + B.miss.length + ' sprites');
  // the beam: shapes per (aim, length)
  const shapes = new Map(), beam = cap.rec.storyBeam.map(f => { if (!f.length) return null; const [ox, oy, a, len, h, lv] = f[0]; const key = a + '|' + len + '|' + h; if (!shapes.has(key)) shapes.set(key, { n: shapes.size, buf: BM.encodeShape(BM.shapeOf(BM.fieldLH(a, len, h * 0.8, false))) }); return { n: shapes.get(key).n, ox, oy, lv }; });
  const bo = beam.find(Boolean);
  return { cap, T, rise, m, A, B, bgPals, objPals, looks, lift, arrow, tkPieces, arP, crd, beam, shapes, bo };
}

function encode(c, rom) {
  const { cap, T, m, A, B, bgPals, objPals } = c;
  const idx = (pals, s) => { const p = S.palOf(pals, s); if (p < 0) throw new Error('no palette for ' + [...s].join('')); return p; };
  // tiles
  const bgTileAddr = new Map();   // capture tile8 id → address
  const bgPalOf = new Map();
  const bgTile = (id, hex) => { const px = SC.parse(hex, 8, 8).px.map(h => h && S.keyOf(h)); const p = idx(bgPals, new Set(px.filter(Boolean))); const ix = px.map(k => k ? bgPals[p].indexOf(k) + 1 : 0); return { buf: S.tile4(ix, 8, 0, 0), p }; };
  for (const [id] of m.bgTiles) { const r = bgTile(id, cap.tiles8[id]); bgTileAddr.set(id, rom.put(r.buf)); bgPalOf.set(id, r.p); }
  const pieceBuf = (px, pp) => { const s = new Set(px.filter(Boolean)), p = pp === undefined ? idx(objPals, s) : pp, ix = px.map(k => k ? objPals[p].indexOf(k) + 1 : 0);
    return { buf: Buffer.concat([S.tile4(ix, 16, 0, 0), S.tile4(ix, 16, 8, 0), S.tile4(ix, 16, 0, 8), S.tile4(ix, 16, 8, 8)]), p }; };
  const pcAddr = new Map(), pcPal = new Map();
  const used = new Map(); for (const l of m.sprAt) for (const [, , pc, , pi] of l) used.set(pc.id, [pc, pi]);
  for (const [id, [pc, pi]] of used) { const r = pieceBuf(pc.px, pi); pcAddr.set(id, rom.put(r.buf)); pcPal.set(id, pi); }
  // palettes
  const pal = Buffer.alloc(32 * 2 + 32 * 6);
  bgPals.forEach((pl, i) => pl.forEach((k, j) => pal.writeUInt16LE(C.c15(...SP.PAL[k]), i * 32 + (j + 1) * 2)));
  objPals.forEach((pl, i) => pl.forEach((k, j) => pal.writeUInt16LE(C.c15(...SP.PAL[k]), 64 + i * 32 + (j + 1) * 2)));
  rom.sym('CT_PAL', rom.put(pal));
  // frames
  const PRE_ = A.ups.length - T;
  const frames = [];
  // the booth's rows (its cells at rest, all frames): the ROM sends these spans of sc_ref to VRAM when it moves
  const brow = new Map(); for (const rf of m.refAt) for (const k of rf.keys()) { const r = k >> 5, x = k & 31, e = brow.get(r); if (!e) brow.set(r, [x, x + 1]); else { e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x + 1); } }
  const BROW = [...brow].sort((p, q) => p[0] - q[0]);
  // ... and down its columns (the ROM's DMA when it moves: VRAM's address steps a row a word): (column, first row, end)
  const BCOL = []; { const col = new Map(); for (const rf of m.refAt) for (const k of rf.keys()) { const x = k & 31; if (!col.has(x)) col.set(x, new Set()); col.get(x).add(k >> 5); }
    for (const [x, rs] of [...col].sort((p, q) => p[0] - q[0])) { const a = [...rs].sort((p, q) => p - q); let r0 = a[0], r1 = a[0] + 1; for (const r of a.slice(1)) { if (r === r1) r1++; else { BCOL.push([x, r0, r1]); r0 = r; r1 = r + 1; } } BCOL.push([x, r0, r1]); } }
  // the ROM's state: VRAM's map (screen cells: −1 the mid's own, −3 not known) and sc_ref (the booth at rest)
  const vis = (s) => s >= 2 && s <= 26;
  let vram = new Array(1024).fill(-1), ref = new Array(1024).fill(-3), prevR = null, prevObjs = [], qMax = 0;
  const runsOf = (list, val) => { list.sort((p, q) => p[0] - q[0]); const runs = [];
    for (const [cell, v] of list) { const r = runs[runs.length - 1], org = v < 0; if (r && r.org === org && cell === r.c + r.v.length && (cell >> 5) === (r.c >> 5)) r.v.push(v); else runs.push({ c: cell, org, v: [v] }); }
    // (a run costs the ROM about as much as 8 cells: runs a few cells apart join, the cells between written as they are)
    for (let i = runs.length - 1; i > 0; i--) { const p = runs[i - 1], q = runs[i], e = p.c + p.v.length, g = q.c - e;
      if (p.org || q.org || (p.c >> 5) !== (q.c >> 5) || g > 6) continue; const gap = []; for (let k = e; k < q.c; k++) gap.push(val[k]); if (gap.some(v => v < 0)) continue;
      p.v.push(...gap, ...q.v); runs.splice(i, 1); }
    return runs; };
  const runBuf = (runs) => Buffer.concat(runs.map(r => { const q = Buffer.alloc(3 + (r.org ? 0 : r.v.length * 2)); q.writeUInt16LE(r.c | (r.org ? 0x8000 : 0), 0); q[2] = r.v.length; if (!r.org) r.v.forEach((v, i) => q.writeUInt16LE(v, 3 + i * 2)); return q; }));
  for (let f = 0; f < PRE_ + T; f++) {
    const t = f - PRE_;
    const bgU = A.ups[f].map(([id, sl]) => [sl, bgTileAddr.get(id)]);
    const spU = B.ups[f].map(([pid, sl]) => [sl, pcAddr.get(pid)]);
    const objs = [];
    let rise = 0, bm = null, flags = 0, refRuns = [], scrRuns = [], q = bgU.length + spU.length * 2;
    if (t >= 0) {
      const R = c.rise[t] >> 3;
      // sc_ref: the booth now
      const ch = []; for (const [k, id] of m.refAt[t]) { const sl = A.where[t].get(id); if (sl === undefined) continue; const v = (bgPalOf.get(id) * NSL + sl) * 2; if (ref[k] !== v) { ch.push([k, v]); ref[k] = v; } }
      refRuns = runsOf(ch, ref);
      if (prevR !== R) { flags = 1; for (const [x, r0, r1] of BCOL) { const s0 = Math.max(2, r0 + R), s1 = Math.min(27, r1 + R); if (s0 >= s1) continue; q += 2; for (let sr = s0; sr < s1; sr++) vram[sr * 32 + x] = ref[(sr - R) * 32 + x]; } }
      else { flags = 2; for (const run of refRuns) { const r = run.c >> 5; if (!vis(r + R)) continue; q += 2; for (let i = 0; i < run.v.length; i++) vram[(r + R) * 32 + (run.c & 31) + i] = ref[run.c + i]; } }
      prevR = R;
      // then the screen: what still differs
      const want = new Array(1024).fill(-1);
      for (const [cell, id] of m.cellsAt[t]) want[cell] = (bgPalOf.get(id) * NSL + A.where[t].get(id)) * 2;
      const sc = []; for (let k = 0; k < 1024; k++) if (vram[k] !== want[k]) { sc.push([k, want[k]]); vram[k] = want[k]; }
      scrRuns = runsOf(sc, vram); q += scrRuns.length * 2;
      for (const [x, y, pc, pr, pi] of m.sprAt[t]) { if (y <= -16 || y >= 224 || x <= -16 || x >= 256) continue; objs.push([x, y & 255, sprTile(B.where[t].get(pc.id)) | (pi << 9) | (pr << 12)]); }
      rise = c.rise[t]; bm = c.beam[t];
    }
    else if (t >= -PRE + PRE_LIGHT) {
      // the booth at t = 0 into sc_ref ahead, a share of its rows a frame
      const n = PRE - PRE_LIGHT, i = t + PRE - PRE_LIGHT, ch = [];
      for (const [k, id] of m.refAt[0]) { if ((k >> 5) % n !== i) continue; const v = (bgPalOf.get(id) * NSL + A.where[0].get(id)) * 2; if (ref[k] !== v) { ch.push([k, v]); ref[k] = v; } }
      refRuns = runsOf(ch, ref);
    }
    qMax = Math.max(qMax, q);
    // the sprites as runs against the last frame's list: (n | $80) = the next n entries as they were, n = n new entries
    const ops = []; { let i = 0; while (i < objs.length) { const same = (j) => prevObjs[j] && prevObjs[j][0] === objs[j][0] && prevObjs[j][1] === objs[j][1] && prevObjs[j][2] === objs[j][2];
      let n = 0; while (i + n < objs.length && same(i + n) && n < 127) n++; if (n) { ops.push(Buffer.from([0x80 | n])); i += n; continue; }
      while (i + n < objs.length && !same(i + n) && n < 127) n++; const nb = Buffer.alloc(1 + n * 5); nb[0] = n; for (let k = 0; k < n; k++) { const [x, y, v] = objs[i + k]; nb.writeInt16LE(x, 1 + k * 5); nb[3 + k * 5] = y; nb.writeUInt16LE(v, 4 + k * 5); } ops.push(nb); i += n; } }
    prevObjs = objs;
    const ob = Buffer.concat(ops);
    if (process.env.CT_RUNS && f == +process.env.CT_RUNS) console.error(flags, [refRuns, scrRuns].map(rr => rr.map(r => (r.c >> 5) + ":" + (r.c & 31) + (r.org ? "o" : "s") + r.v.length).join(" ")).join(" | "));
    const rr = runBuf(refRuns), sr = runBuf(scrRuns);
    if (refRuns.length > 255 || scrRuns.length > 255) throw new Error('CONTINUE: runs');
    const b = Buffer.alloc(10 + bgU.length * 4 + spU.length * 4 + rr.length + sr.length + ob.length);
    b[0] = bgU.length; b[1] = spU.length; b[2] = refRuns.length; b[3] = scrRuns.length; b[4] = objs.length; b[5] = rise;
    b.writeUInt16LE(bm ? bm.n : 0xFFFF, 6); b[8] = bm ? Math.min(255, Math.round(32 * bm.lv / 7 * (0.97 + 0.03 * Math.sin(t * 0.23)))) : 0;
    b[9] = flags;
    let o = 10;
    for (const [sl, a] of bgU) { b[o] = sl; b.writeUIntLE(a, o + 1, 3); o += 4; }
    for (const [sl, a] of spU) { b[o] = sl; b.writeUIntLE(a, o + 1, 3); o += 4; }
    rr.copy(b, o); o += rr.length; sr.copy(b, o); o += sr.length;
    ob.copy(b, o);
    frames.push(b); if (process.env.CT_STAT) console.error(f, bgU.length, spU.length, refRuns.length, scrRuns.length, refRuns.reduce((a, r) => a + r.v.length, 0) + scrRuns.reduce((a, r) => a + (r.org ? 0 : r.v.length), 0), objs.length, rise, q);
  }
  const fr = Buffer.alloc(frames.length * 3); frames.forEach((b, i) => fr.writeUIntLE(rom.put(b), i * 3, 3));
  rom.sym('CT_FR', rom.put(fr));
  if (qMax > 100) throw new Error('CONTINUE: VRAM queue ' + qMax);
  // (grouped by their rows: the ROM works a group's rows out once a frame)
  const grp = new Map(); for (const [x, r0, r1] of BCOL) { const k = r0 + ',' + r1; if (!grp.has(k)) grp.set(k, [r0, r1, []]); grp.get(k)[2].push(x); }
  rom.sym('CT_BCOL', rom.put(Buffer.from([grp.size, ...[...grp.values()].flatMap(([r0, r1, xs]) => [r0, r1, xs.length, ...xs])])));
  rom.sym('CT_LIFT', rom.put(Buffer.from(c.lift.map(v => v & 255))));
  const sh = [...c.shapes.values()].sort((a, b) => a.n - b.n), bi = Buffer.alloc(sh.length * 3); sh.forEach((s, i) => bi.writeUIntLE(rom.put(s.buf), i * 3, 3));
  rom.sym('CT_BEAM', rom.put(bi));
  // per shape: its least left and most right (+32, as in the shape) — the ROM's fast path when the beam is all on screen
  const bx = Buffer.alloc(sh.length * 2); sh.forEach((s, i) => { let a = 255, b = 0; for (let o = 2; o < s.buf.length; o += 4) { a = Math.min(a, s.buf[o]); b = Math.max(b, s.buf[o] + s.buf[o + 1] - 1); } bx[i * 2] = a; bx[i * 2 + 1] = Math.min(255, b); });
  if (process.env.CT_STAT) console.log('beam x', Math.min(...[...bx].filter((_, i) => !(i & 1))), Math.max(...[...bx].filter((_, i) => i & 1)));
  rom.sym('CT_BMX', rom.put(bx));
  // CREDIT 2: its tiles go in the bg slots after the movie's (BG_SLOTS ...): n, then (cell, slot | palette, tile 24-bit)
  const cr = Buffer.alloc(1 + c.crd.length * 7); cr[0] = c.crd.length;
  c.crd.forEach(([cell, hex], i) => { const r = bgTile(-1, hex); cr.writeUInt16LE(cell, 1 + i * 7); cr.writeUInt16LE((BG_SLOTS + i) | ((6 + r.p) << 10) | 0x2000, 3 + i * 7); cr.writeUIntLE(rom.put(r.buf), 5 + i * 7, 3); });
  rom.sym('CT_CRD', rom.put(cr));
  if (BG_SLOTS + c.crd.length > NSL) throw new Error('CONTINUE: bg slots');
  // tickets and arrow: their pieces (in the ticket slots: look L's piece k at slot L × 8 + k) and places
  // (in VRAM order: look L is OBJ rows 24 + 2L (the pieces' top halves) and 25 + 2L (their bottom halves))
  const vr = Buffer.alloc(4096);
  c.tkPieces.forEach((L, li) => { if (L.length > 8) throw new Error('ticket: ' + L.length + ' pieces'); const h = Buffer.alloc(1 + L.length * 3); h[0] = L.length;
    L.forEach(([x, y, q], k) => { const r = pieceBuf(q); h.writeInt8(x, 1 + k * 3); h.writeInt8(y, 2 + k * 3); h[3 + k * 3] = r.p; r.buf.copy(vr, li * 1024 + k * 64, 0, 64); r.buf.copy(vr, li * 1024 + 512 + k * 64, 64, 128); }); rom.sym('CT_TK' + li, rom.put(h)); });
  rom.sym('CT_TKT', rom.put(vr.subarray(0, 2048))); rom.sym('CT_TKT2', rom.put(vr.subarray(2048)));
  const ar = pieceBuf(c.arP);
  const hd = Buffer.alloc(64);
  hd.writeUInt16LE(T, 0); hd.writeUInt16LE(PRE_, 2); hd.writeInt16LE(c.bo.ox - S.SX, 4); hd.writeInt16LE(c.bo.oy - S.SY, 6);
  // (each look at the unlifted ticket's place: the ROM lifts the chosen one by CT_LIFT)
  c.looks.forEach((L, i) => { hd.writeInt16LE(L.x - S.SX, 8 + i * 4); hd.writeInt16LE(c.looks[i | 1].y - S.SY, 10 + i * 4); });
  hd.writeUInt16LE(C.c15(...SP.PAL['1']), 34);
  hd.writeInt16LE(c.arrow.dx, 24); hd.writeInt16LE(c.arrow.dy, 26); hd.writeUIntLE(rom.put(ar.buf), 28, 3); hd[31] = ar.p;
  hd.writeUInt16LE(BG_SLOTS + c.crd.length, 32);
  // the ticket looks' piece counts (for the ROM's tile numbers: look L's pieces start at piece L × 8)
  rom.sym('CT_HDR', rom.put(hd));
  return { frames: frames.length, bytes: frames.reduce((a, b) => a + b.length, 0), bgTiles: m.bgTiles.size, pieces: m.pieces.size, shapes: sh.length, crd: c.crd.length, bgPals: bgPals.map(p => p.length), objPals: objPals.map(p => p.length) };
}
module.exports = { build, encode, BG_SLOTS, SPR_SLOTS, sprTile, TK_TILE0 };
