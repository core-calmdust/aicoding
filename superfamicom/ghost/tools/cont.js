// GHOST TRAIN (SFC): the story scenes played by src/scene.s, from their captures (tools/scenecap.js through tools/scene.js):
//   scene 0  CONTINUE? (game.js drawContinue; tools/extract-cont.js → build/cont/cont<cs>_<credits>.bin)
//   scene 1  GAME OVER (game.js drawOver; tools/extract-over.js → build/over/over.bin)
// claude/sfc-ghost-spec.md §9c, §9d
//
// ROM (symbols; a scene's own part of a shared table starts where its header says):
//   CT_HDR   64 bytes a scene (layout: encodeScene / encode below). The ROM copies its scene's to RAM (sc_h).
//   CT_NSL   bg slots the ROM takes from the shared stack for the scenes (the most either needs)
//   CT_PAL   256 bytes a scene: BG palettes 6, 7 (16 words each, entry 0 unused), then OBJ palettes 0-5
//   CT_FR    per frame (the scenes one after the other; a scene's first at its header's frame base) a 3-byte pointer to
//            its record:
//              nBg (u8), nSpr (u8), nRef (u8), nScr (u8), nObj (u8), rise (u8: how far down the rising picture is this
//              frame, px, + the scene's rise bias), beam (u16: shape number, $FFFF none), m (u8: its strength in 32nds),
//              flags (u8: 1 = the rising picture moved: send all of it (CT_BCOL); 2 = send the sc_ref runs' cells), then
//              nBg × (bg slot u8, tile 24-bit), nSpr × (sprite slot u8, piece 24-bit),
//              nRef runs into sc_ref (the rising picture at rest: screen cell u16 = row × 32 + col, n u8, n × value u16),
//              nScr runs onto the screen (cell u16 | $8000 = the mid's own again, n u8, unless the mid's n × value u16),
//              (a value: (palette p (0 / 1 = 6 / 7) × 256 + bg slot) × 2, src/scene.s sc_slm), then
//              the nObj sprites as runs against the last frame's list: a byte n | $80 = the next n as they were; n = n
//              new ones follow, each (x s16, y u8, tile & attributes u16)
//   CT_BCOL  the rising picture at rest down its columns: per scene n groups, each (first row, last row + 1, k, then its
//            k columns)
//   CT_BEAM  3-byte pointers to the beam shapes (tools/beam.js format), all scenes' shapes numbered together
//   CT_BMX   per shape its least left and most right (+32, as in the shape)
//   CT_BOR   per shape the lamp's place (SFC screen x s16, y s16)
//   CONTINUE? only:
//   CT_LIFT  per frame the chosen ticket's lift (u8)
//   CT_CRD   the CREDIT 2 line: cells (screen cell u16, value u16 as above) that differ from CREDIT 1's, n first (u8)
//   CT_TK0-3, CT_TKT, CT_TKT2  the tickets' looks: their pieces' places and palettes, and their tiles
//   GAME OVER only:
//   CT_SCT   the SCORE line's 8×8 tiles: 0-5 'SCORE ', 6 + d the first digit, 16 + 10a + b digit b after a, 116 + d the
//            cell after the last digit (its shadow)
//   CT_HOLE  per frame from the dark's first (header 56) a 3-byte pointer to window 2's HDMA table (the round of light
//            round Stella) and the dark's strength (u16: the colour taken off, BGR555)
//   CT_SGW   window 1's HDMA table: the sign's box at rest (no colour math there: it hides all behind it)
const fs = require('fs'), path = require('path'), v8 = require('v8');
const S = require('./scene'), SC = require('./scenecap'), SP = require('./sprpack'), C = require('./conv'), BM = require('./beam');

const NSL = 256;   // bg slots the ROM can map (sc_sl)
const SPR_SLOTS = 72, NMI_LIM = +(process.env.CT_LIM || 27000), E_COST = 420, B_COST = 1000 / 194, PRE = +(process.env.CT_PRE || 8), LOOK = 60;
const SLOTS = 184;   // bg slots taken from the shared stack (the least seen free there: stage 16, ~184)
// the first frames carry the scene's one-time uploads (src/scene.s ScUpOnce): the movie's own are kept small then
const PRE_LIGHT = 2;
// sprite slots: OBJ rows 0-17 (pairs) → slots 0-71 (tile = pair × 32 + (k & 7) × 2); tickets / the score: rows 24-31
const sprTile = k => (k >> 3) * 32 + (k & 7) * 2;
const FL_CONT = 1, FL_OVER = 2;
const HUD_TOP = 16, HUD_BOT = 215;   // the world's lines (16 .. 214)

const load = (f) => v8.deserialize(fs.readFileSync(path.join(__dirname, '../build', f)));
// a capture's 16×16 pieces of an image (palette keys), as tools/scene.js cuts them
const piecesOf = (cap, img) => { const p = SC.parse(cap.imgs[img]); const k = p.px.map(h => h && S.keyOf(h)); const out = [];
  for (let y = 0; y < p.h; y += 16) for (let x = 0; x < p.w; x += 16) { const q = []; let any = false; for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) { const v = x + xx < p.w && y + yy < p.h ? k[(y + yy) * p.w + x + xx] : null; q.push(v); if (v) any = true; } if (any) out.push([x, y, q]); }
  return out; };
// the beam: shapes per (aim, length to a pixel, height, lamp)
function beams(cap, upTo, dx) {
  const shapes = new Map();
  const beam = cap.rec.storyBeam.map((f, t) => { if (!f.length || t >= upTo) return null; const [ox, oy, a, len, h, lv] = f[0]; const L = Math.round(len), key = [a, L, h, ox, oy].join('|');
    if (!shapes.has(key)) shapes.set(key, { n: shapes.size, ox: ox - S.SX + (dx || 0), oy: oy - S.SY, buf: BM.encodeShape(BM.shapeOf(BM.fieldLH(a, L, h * 0.8, false))) });
    return { n: shapes.get(key).n, lv }; });
  return { beam, shapes };
}

// ---- CONTINUE? ----
function buildCont() {
  const cap = load('cont/cont0_1.bin'), cap1 = load('cont/cont1_1.bin'), cap2 = load('cont/cont0_2.bin'), T = cap.T;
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
  const tkPieces = looks.map(L => piecesOf(L.c, L.img));
  const arP = piecesOf(cap, arrow.img)[0][2];
  // palettes: BG (from the movie and CREDIT 2), OBJ (the pieces, the tickets, the arrow)
  const bgSets = [...m.bgTiles.values()].map(e => e.set);
  for (const [, h] of crd) bgSets.push(new Set(SC.parse(h, 8, 8).px.filter(Boolean).map(S.keyOf)));
  const bgPals = S.solvePals(bgSets, 2);
  const sprSets = [...m.pieces.values()].map(e => e.set);
  for (const L of tkPieces) for (const [, , q] of L) sprSets.push(new Set(q.filter(Boolean)));
  sprSets.push(new Set(arP.filter(Boolean)));
  const objPals = S.solvePals(sprSets, 6, true);
  S.expand(m, objPals);
  const { beam, shapes } = beams(cap, T);
  // (the booth's tiles stay in VRAM while it rises (t < 13); it is read into sc_ref in the frames before)
  // (ScUpOnce: the tickets' 2 KB twice, then the arrow's halves and CREDIT 2's tiles)
  return { name: 'CONTINUE', up: [[1, 2048], [1, 2048], [2 + crd.length, 128 + 32 * crd.length]], flags: FL_CONT, cap, T, rise, bias: 0, m, bgPals, objPals, bgSlots: SLOTS - 3, pin: [0, 13],
    preRef: [-PRE + PRE_LIGHT, 0, 0], looks, lift, arrow, tkPieces, arP, crd, beam, shapes, dim: 0 };
}

// ---- GAME OVER ----
// Stella's corner (she, the torch, the cart and the ghosts, the grin: all sprites) is moved right by DX: the SFC's screen
// (the browser's x 32-287) would have her and her round of light off its left edge
const DX = 28;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // (BBCard.dith's: the dark is a dither there)
function buildOver() {
  const cap = load('over/over.bin'), T = cap.T;
  // the sign drops from above (the capture holds it at rest: the ROM moves it by whole tiles)
  const rise = cap.calc.sgy.map(y => Math.round((y - 56) / 8) * 8);
  const dx = {}; for (const n of ['cart', 'roll', 'stella', 'stars', 'torch', 'ghost', 'boo', 'grin', 'haha']) dx[n] = DX;
  // (the SCORE line is the ROM's: sprites, out of the dark)
  const m = S.build({ cap, T, order: ['plate', 'haha', 'grin', 'boo', 'ghost', 'torch', 'stars', 'stella', 'roll', 'cart'], rise, still: ['rail', 'chain'], skip: ['score'], dx });
  // the dark (t > 120): window 2 per line round Stella (no colour math inside), its strength
  const hole = cap.calc.hole, DARK = hole.findIndex(Boolean), holes = [], spans = [];
  for (let t = DARK; t < T; t++) { const [cx, cy, r, lv] = hole[t], L = holeLines(cx + DX, cy, r), lr = Math.round(lv);
    // (the browser's dark leaves 4 pixels in 16 of the world as they are, after its dim (11 / 16 toward '1') left 5: the
    // SFC's dim is a blend (12 / 16) and the dark takes off what of '1' is left in it)
    const c1 = SP.PAL['1'].map(v => C.c15(v, v, v) & 31), F = c1.map(v => Math.round(v * lr / 16));
    holes.push({ tab: hdma2(L), F: F[0] | F[1] << 5 | F[2] << 10 }); spans[t] = L; }
  // the rail outside the round of light: the browser's dither of black over it (drawn after the dim, it is its own
  // colours under the dark's dither; the colour math takes little off them)
  const railIds = new Set(); for (const f of cap.groups.rail.frames) for (const id of f) if (id >= 0) railIds.add(id);
  const synth = new Map();
  for (let t = DARK; t < T; t++) { const L = spans[t], lr = Math.round(hole[t][3]);
    for (const [cell, id] of [...m.cellsAt[t]]) { if (!railIds.has(id)) continue;
      const r = cell >> 5, c = cell & 31, px = m.bgTiles.get(id).px;
      const out = px.map((k, i) => { const x = c * 8 + (i & 7), l = r * 8 + (i >> 3), [a, b] = L[l], bx = x + S.SX, by = l + S.SY;
        return k && !(a <= b && x >= a && x <= b) && BAYER[(by & 3) * 4 + (bx & 3)] < lr ? '0' : k; });
      const key = out.map(k => k || '.').join(','); if (key === px.map(k => k || '.').join(',')) continue;
      let sid = synth.get(key); if (sid === undefined) { sid = 's' + synth.size; synth.set(key, sid); m.bgTiles.set(sid, { id: sid, px: out, set: new Set(out.filter(Boolean)) }); }
      m.cellsAt[t].set(cell, sid); } }
  const bgPals = S.solvePals([...m.bgTiles.values()].map(e => e.set), 2);
  // the SCORE line: 'SCORE ' (as the movie has it at t 71) and the digits' cells (tools/extract-over.js r.digits)
  const sc = cap.groups.score, t71 = 71, sct = [];
  for (let c = 0; c < 6; c++) { const id = sc.frames[t71][c]; sct.push(id < 0 ? null : cap.tiles8[id]); }
  const D = cap.digits;
  for (let d = 0; d < 10; d++) sct[6 + d] = D[' ' + d];
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) sct[16 + a * 10 + b] = D[a + '' + b];
  for (let d = 0; d < 10; d++) sct[116 + d] = D[d + '.'];
  const scKeys = sct.map(h => h ? SC.parse(h, 8, 8).px.map(x => x && S.keyOf(x)) : new Array(64).fill(null));
  const scSet = new Set(scKeys.flat().filter(Boolean));
  const objPals = S.solvePals([...[...m.pieces.values()].map(e => e.set), scSet], 6, true);
  S.expand(m, objPals);
  // window 1: the sign's box at rest, line by line (all opaque: nothing behind it shows)
  const sgw = signTable(cap);
  // (the torch's beam stops when the dark comes: the dark takes the colour math)
  const { beam, shapes } = beams(cap, DARK - 1, DX);
  // (the sign's tiles stay in VRAM while it drops and bounces (t < 82); it is read into sc_ref in t 30-49)
  // (ScUpOver: the map's rows 2-14, then 15-26 (a row up to 2 entries: the map's halves), then the score's cells)
  return { name: 'GAME OVER', up: [[26, 13 * 64], [24, 12 * 64], [13, 13 * 32]], flags: FL_OVER, cap, T, rise, bias: 128, m, bgPals, objPals, bgSlots: SLOTS,
    pin: [30, 82], preRef: [30, 50, 51], sct: scKeys, scSet, beam, shapes, dark: DARK, holes, sgw, dim: 1 };
}
// window 2 round Stella: the pixels whose centres are inside the circle; the HUD's lines all inside (no colour math)
function holeLines(cx, cy, r) {
  const L = []; for (let l = 0; l < 224; l++) {
    if (l < HUD_TOP || l >= HUD_BOT) { L.push([0, 255]); continue; }
    const yc = l + S.SY + 0.5 - cy, d2 = r * r - yc * yc; if (d2 <= 0) { L.push([255, 0]); continue; }
    const dx = Math.sqrt(d2), a = Math.ceil(cx - dx - 0.5) - S.SX, b = Math.floor(cx + dx - 0.5) - S.SX;
    L.push(b < 0 || a > 255 || a > b ? [255, 0] : [Math.max(0, a), Math.min(255, b)]); }
  return L;
}
function signTable(cap) {
  const g = cap.groups.sign, T8 = cap.tiles8.map(h => h && SC.parse(h, 8, 8).px), L = []; for (let l = 0; l < 224; l++) L.push([255, 0]);
  for (let t = 121; t < cap.T; t++) { const f = g.frames[t]; for (let y = 48; y < g.rows * 8; y++) { let a = 999, b = -1;   // (above 48: the wires, palette 7)
    for (let c = 0; c < g.cols; c++) { const id = f[(y >> 3) * g.cols + c]; if (id < 0) continue; const p = T8[id]; for (let x = 0; x < 8; x++) if (p[(y & 7) * 8 + x]) { a = Math.min(a, c * 8 + x); b = Math.max(b, c * 8 + x); } }
    if (b < 0) continue;
    const l = g.y - S.SY + y, X0 = g.x - S.SX; if (l < HUD_TOP || l >= HUD_BOT) continue;
    const s = [Math.max(0, X0 + a), Math.min(255, X0 + b)], o = L[l];
    if (o[0] === 255 && o[1] === 0) L[l] = s; else if (o[0] !== s[0] || o[1] !== s[1]) throw new Error('GAME OVER: the sign moves at ' + t); } }
  return hdma2(L);
}
// an HDMA table of (left, right) per line: runs of the same as one entry, the rest in repeat entries
function hdma2(L) {
  const out = []; let i = 0;
  const eq = (a, b) => L[a][0] === L[b][0] && L[a][1] === L[b][1];
  while (i < L.length) {
    let n = 1; while (i + n < L.length && n < 127 && eq(i + n, i)) n++;
    if (n > 1) { out.push(n, L[i][0], L[i][1]); i += n; continue; }
    let k = 1; while (i + k < L.length && k < 127 && !(i + k + 1 < L.length && eq(i + k, i + k + 1))) k++;
    out.push(0x80 | k); for (let j = 0; j < k; j++) out.push(L[i + j][0], L[i + j][1]); i += k;
  }
  out.push(0); return Buffer.from(out);
}

// ---- the movie of a scene: tiles, slots, records ----
function encodeScene(c, rom, G, fixed) {
  const { cap, T, m, bgPals, objPals } = c;
  const idx = (pals, s) => { const p = S.palOf(pals, s); if (p < 0) throw new Error('no palette for ' + [...s].join('')); return p; };
  // the slots: the rising picture's tiles stay in VRAM while it moves (pin) and from when it is read in ahead (preRef)
  const [pa, pb, pat] = c.preRef;
  // (each frame its own looks: sc_ref is kept up to date; before the picture's first frame, that frame's)
  const pinAt = (t) => t >= Math.max(0, pa) && t < pb ? m.refAt[pat].values() : t >= c.pin[0] && t < c.pin[1] ? (t < pat ? m.refAt[pat] : m.refAt[t]).values() : [];
  const bgNeed = m.cellsAt.map((cl, t) => new Set([...cl.values(), ...pinAt(t)]));
  if (process.env.CT_STAT) console.error(c.name, 'bg tiles a frame (most)', Math.max(...bgNeed.map(s => s.size)), process.env.CT_STAT === '2' ? bgNeed.map((s, t) => t + ':' + s.size).join(' ') : '');
  const spNeed = m.sprAt.map(l => new Set(l.map(e => e[2].id)));
  // (a tile that cannot be in VRAM in time (the slots full, or the frame's NMI time spent) is put off: its cell keeps
  // the frame before's a frame longer). The budget is the NMI's time: an upload costs its DMA entry's setting up
  // (about 0.42 of a line) and its bytes (8 master cycles a byte); the frame's map and column entries come first
  // (`fixed`, from the pass before)
  const back = new Map(), kb = (id) => { const k = 'b' + id; back.set(k, id); return k; }, ks = (id) => { const k = 's' + id; back.set(k, id); return k; };
  const cost = (k) => k[0] === 'b' ? E_COST + 32 * B_COST : 2 * E_COST + 128 * B_COST;
  // (the scene's first three frames also send what ScUpOnce sends: c.up, per frame [entries, bytes])
  const upC = (f) => { const u = (c.up || [])[f]; return u ? u[0] * E_COST + u[1] * B_COST : 0; };
  const budget = (t) => { let b = NMI_LIM - (fixed ? fixed[t + PRE] || 0 : 0) - upC(t + PRE); if (t < -PRE + PRE_LIGHT) b /= 2; return Math.max(0, b); };
  const split = (J, ch) => ({ ups: J.ups.map(u => u.filter(([k]) => k[0] === ch).map(([k, sl]) => [back.get(k), sl])),
    where: J.where.map(w => { const o = new Map(); for (const [k, sl] of w) if (k[0] === ch) o.set(back.get(k), sl); return o; }),
    miss: J.miss.filter(([, k]) => k[0] === ch).map(([t, k]) => [t, back.get(k)]) });
  let A, B, late = 0, lateS = 0;
  for (let k = 0; ; k++) {
    const need = bgNeed.map((s, t) => new Set([...[...s].map(kb), ...[...spNeed[t]].map(ks)]));
    const J = S.allocate(need, [c.bgSlots, SPR_SLOTS], cost, budget, PRE, LOOK, (q) => q[0] === 'b' ? 0 : 1);
    A = split(J, 'b'); B = split(J, 's');
    if ((!A.miss.length && !B.miss.length) || k > 80) break;
    for (const [t, id] of A.miss) { if (t < 1) continue; const cl = m.cellsAt[t];
      for (const [cell, v] of [...cl]) if (v === id) { const p = m.cellsAt[t - 1].get(cell); if (p === undefined) cl.delete(cell); else cl.set(cell, p); late++; }
      bgNeed[t] = new Set([...cl.values(), ...pinAt(t)]); }
    // (a sprite: the frame shows that picture of the frame before, all its pieces)
    const bad = new Map(); for (const [t, id] of B.miss) { if (t < 1) continue; if (!bad.has(t)) bad.set(t, new Set()); for (const e of m.sprAt[t]) if (e[2].id === id) bad.get(t).add(e[5]); }
    for (const [t, gs] of [...bad].sort((p, q) => p[0] - q[0])) { const keep = m.sprAt[t].filter(e => !gs.has(e[5])), old = m.sprAt[t - 1].filter(e => gs.has(e[5]));
      // (in the list's order: where the first of the pictures was)
      const at = m.sprAt[t].findIndex(e => gs.has(e[5])); m.sprAt[t] = [...keep.slice(0, at), ...old, ...keep.slice(at)]; lateS += gs.size; if (process.env.CT_STAT === '4') console.error(c.name, 'late', t, [...gs].join(' '));
      spNeed[t] = new Set(m.sprAt[t].map(e => e[2].id)); }
  }
  if (process.env.CT_STAT) console.error(c.name, 'cells put off a frame', late, 'sprites', lateS);
  if (A.miss.length || B.miss.length) throw new Error(c.name + ': tiles not in VRAM in time: ' + A.miss.length + ' bg, ' + B.miss.length + ' sprites');
  // tiles
  const bgTileAddr = new Map(), bgPalOf = new Map();
  const bgTileK = (px, pp) => { const p = pp === undefined ? idx(bgPals, new Set(px.filter(Boolean))) : pp; const ix = px.map(k => k ? bgPals[p].indexOf(k) + 1 : 0); return { buf: S.tile4(ix, 8, 0, 0), p }; };
  const bgTile = (hex, pp) => bgTileK(SC.parse(hex, 8, 8).px.map(h => h && S.keyOf(h)), pp);
  for (const [id, e] of m.bgTiles) { const r = bgTileK(e.px); bgTileAddr.set(id, rom.put(r.buf)); bgPalOf.set(id, r.p); }
  const pieceBuf = (px, pp) => { const s = new Set(px.filter(Boolean)), p = pp === undefined ? idx(objPals, s) : pp, ix = px.map(k => k ? objPals[p].indexOf(k) + 1 : 0);
    return { buf: Buffer.concat([S.tile4(ix, 16, 0, 0), S.tile4(ix, 16, 8, 0), S.tile4(ix, 16, 0, 8), S.tile4(ix, 16, 8, 8)]), p }; };
  const pcAddr = new Map();
  const used = new Map(); for (const l of m.sprAt) for (const [, , pc, , pi] of l) used.set(pc.id, [pc, pi]);
  for (const [id, [pc, pi]] of used) pcAddr.set(id, rom.put(pieceBuf(pc.px, pi).buf));
  // palettes
  const pal = Buffer.alloc(256);
  bgPals.forEach((pl, i) => pl.forEach((k, j) => pal.writeUInt16LE(C.c15(...SP.PAL[k]), i * 32 + (j + 1) * 2)));
  objPals.forEach((pl, i) => pl.forEach((k, j) => pal.writeUInt16LE(C.c15(...SP.PAL[k]), 64 + i * 32 + (j + 1) * 2)));
  G.pal.push(pal);
  // the beam's shapes: numbered after the scenes' before
  const sh0 = G.shapes.length; for (const s of [...c.shapes.values()].sort((a, b) => a.n - b.n)) G.shapes.push(s);
  // frames
  const PRE_ = A.ups.length - T, frame0 = G.frames.length;
  // the rising picture down its columns (the ROM's DMA when it moves: VRAM's address steps a row a word)
  const BCOL = []; { const col = new Map(); for (const rf of m.refAt) for (const k of rf.keys()) { const x = k & 31; if (!col.has(x)) col.set(x, new Set()); col.get(x).add(k >> 5); }
    for (const [x, rs] of [...col].sort((p, q) => p[0] - q[0])) { const a = [...rs].sort((p, q) => p - q); let r0 = a[0], r1 = a[0] + 1; for (const r of a.slice(1)) { if (r === r1) r1++; else { BCOL.push([x, r0, r1]); r0 = r; r1 = r + 1; } } BCOL.push([x, r0, r1]); } }
  // the ROM's state: VRAM's map (screen cells: −1 the mid's own) and sc_ref (the rising picture at rest)
  const vis = (s) => s >= 2 && s <= 26;
  const fx = [], nmi = []; let vram = new Array(1024).fill(-1), ref = new Array(1024).fill(-3), prevR = null, prevObjs = [], qMax = 0;
  const runsOf = (list, val) => { list.sort((p, q) => p[0] - q[0]); const runs = [];
    for (const [cell, v] of list) { const r = runs[runs.length - 1], org = v < 0; if (r && r.org === org && cell === r.c + r.v.length && (cell >> 5) === (r.c >> 5)) r.v.push(v); else runs.push({ c: cell, org, v: [v] }); }
    // (a run costs the ROM about as much as 8 cells: runs a few cells apart join, the cells between written as they are)
    for (let i = runs.length - 1; i > 0; i--) { const p = runs[i - 1], q = runs[i], e = p.c + p.v.length, g = q.c - e;
      if (p.org || q.org || (p.c >> 5) !== (q.c >> 5) || g > 6) continue; const gap = []; for (let k = e; k < q.c; k++) gap.push(val[k]); if (gap.some(v => v < 0)) continue;
      p.v.push(...gap, ...q.v); runs.splice(i, 1); }
    return runs; };
  const runBuf = (runs) => Buffer.concat(runs.map(r => { const q = Buffer.alloc(3 + (r.org ? 0 : r.v.length * 2)); q.writeUInt16LE(r.c | (r.org ? 0x8000 : 0), 0); q[2] = r.v.length; if (!r.org) r.v.forEach((v, i) => q.writeUInt16LE(v, 3 + i * 2)); return q; }));
  const valOf = (id, t) => (bgPalOf.get(id) * NSL + A.where[t].get(id)) * 2;
  for (let f = 0; f < PRE_ + T; f++) {
    const t = f - PRE_;
    const bgU = A.ups[f].map(([id, sl]) => [sl, bgTileAddr.get(id)]);
    const spU = B.ups[f].map(([pid, sl]) => [sl, pcAddr.get(pid)]);
    const objs = [], ch = [];
    let rise = c.bias, bm = null, flags = 0, q = bgU.length + spU.length * 2, scrRuns = [], fb = 0;
    // the rising picture read into sc_ref ahead, a share of its rows a frame (its slots are pinned from then)
    if (t >= pa && t < pb) { const n = pb - pa, i = t - pa, tw = Math.max(0, t);
      for (const [k, id] of m.refAt[pat]) { if ((k >> 5) % n !== i) continue; const v = valOf(id, tw); if (ref[k] !== v) { ch.push([k, v]); ref[k] = v; } } }
    if (t >= 0) {
      // sc_ref: the picture now
      for (const [k, id] of m.refAt[t]) { if (A.where[t].get(id) === undefined) continue; const v = valOf(id, t); if (ref[k] !== v) { ch.push([k, v]); ref[k] = v; } }
    }
    const refRuns = runsOf(ch, ref);
    if (t >= 0) {
      const R = c.rise[t] >> 3;
      if (prevR !== R) { flags = 1; for (const [x, r0, r1] of BCOL) { const s0 = Math.max(2, r0 + R), s1 = Math.min(27, r1 + R); if (s0 >= s1) continue; q += 1; fb += (s1 - s0) * 2; for (let sr = s0; sr < s1; sr++) vram[sr * 32 + x] = ref[(sr - R) * 32 + x]; } }
      else { flags = 2; for (const run of refRuns) { const r = run.c >> 5; if (!vis(r + R)) continue; q += 2; fb += run.v.length * 2; for (let i = 0; i < run.v.length; i++) vram[(r + R) * 32 + (run.c & 31) + i] = ref[run.c + i]; } }
      prevR = R;
      // then the screen: what still differs
      const want = new Array(1024).fill(-1);
      for (const [cell, id] of m.cellsAt[t]) want[cell] = valOf(id, t);
      const sc = []; for (let k = 0; k < 1024; k++) if (vram[k] !== want[k]) { sc.push([k, want[k]]); vram[k] = want[k]; }
      scrRuns = runsOf(sc, vram); q += scrRuns.length * 2; for (const r of scrRuns) fb += r.v.length * 2;
      for (const [x, y, pc, pr, pi] of m.sprAt[t]) { if (y <= -16 || y >= 224 || x <= -16 || x >= 256) continue; objs.push([x, y & 255, sprTile(B.where[t].get(pc.id)) | (pi << 9) | (pr << 12)]); }
      rise = c.rise[t] + c.bias; bm = c.beam[t];
      if (rise < 0 || rise > 255) throw new Error(c.name + ': rise ' + rise);
    }
    qMax = Math.max(qMax, q);
    fx.push((q - bgU.length - spU.length * 2) * E_COST + fb * B_COST);
    nmi.push(fx[f] + upC(f) + bgU.length * cost('b') + spU.length * cost('s'));
    // the sprites as runs against the last frame's list: (n | $80) = the next n entries as they were, n = n new entries
    const ops = []; { let i = 0; while (i < objs.length) { const same = (j) => prevObjs[j] && prevObjs[j][0] === objs[j][0] && prevObjs[j][1] === objs[j][1] && prevObjs[j][2] === objs[j][2];
      let n = 0; while (i + n < objs.length && same(i + n) && n < 127) n++; if (n) { ops.push(Buffer.from([0x80 | n])); i += n; continue; }
      while (i + n < objs.length && !same(i + n) && n < 127) n++; const nb = Buffer.alloc(1 + n * 5); nb[0] = n; for (let k = 0; k < n; k++) { const [x, y, v] = objs[i + k]; nb.writeInt16LE(x, 1 + k * 5); nb[3 + k * 5] = y; nb.writeUInt16LE(v, 4 + k * 5); } ops.push(nb); i += n; } }
    prevObjs = objs;
    const ob = Buffer.concat(ops);
    const rr = runBuf(refRuns), sr = runBuf(scrRuns);
    if (refRuns.length > 255 || scrRuns.length > 255) throw new Error(c.name + ': runs');
    const b = Buffer.alloc(10 + bgU.length * 4 + spU.length * 4 + rr.length + sr.length + ob.length);
    b[0] = bgU.length; b[1] = spU.length; b[2] = refRuns.length; b[3] = scrRuns.length; b[4] = objs.length; b[5] = rise;
    b.writeUInt16LE(bm ? sh0 + bm.n : 0xFFFF, 6); b[8] = bm ? Math.min(255, Math.round(32 * bm.lv / 7 * (0.97 + 0.03 * Math.sin(t * 0.23)))) : 0;
    b[9] = flags;
    let o = 10;
    for (const [sl, a] of bgU) { b[o] = sl; b.writeUIntLE(a, o + 1, 3); o += 4; }
    for (const [sl, a] of spU) { b[o] = sl; b.writeUIntLE(a, o + 1, 3); o += 4; }
    rr.copy(b, o); o += rr.length; sr.copy(b, o); o += sr.length;
    ob.copy(b, o);
    G.frames.push(b);
    if (process.env.CT_STAT) console.error(c.name, f, bgU.length, spU.length, refRuns.length, scrRuns.length, refRuns.reduce((a, r) => a + r.v.length, 0) + scrRuns.reduce((a, r) => a + (r.org ? 0 : r.v.length), 0), objs.length, rise, q);
  }
  if (qMax > 120) throw new Error(c.name + ': VRAM queue ' + qMax);
  // (grouped by their rows: the ROM works a group's rows out once a frame)
  const grp = new Map(); for (const [x, r0, r1] of BCOL) { const k = r0 + ',' + r1; if (!grp.has(k)) grp.set(k, [r0, r1, []]); grp.get(k)[2].push(x); }
  const bcol0 = G.bcol.length; G.bcol.push(grp.size, ...[...grp.values()].flatMap(([r0, r1, xs]) => [r0, r1, xs.length, ...xs]));
  // the header: 0 T, 2 frames before t 0, 32 bg slots used, 34 colour '1' (the dim's), 36 the scene's first frame in
  // CT_FR, 38 its part of CT_BCOL, 40 flags (1 CONTINUE?, 2 GAME OVER), 42 the rise's bias, 58 the dim's pace
  // (0: a level every 2 frames, 1: every 4); the scene's own fields are filled by encode()
  const hd = Buffer.alloc(64);
  hd.writeUInt16LE(T, 0); hd.writeUInt16LE(PRE_, 2);
  hd.writeUInt16LE(c.bgSlots, 32); hd.writeUInt16LE(C.c15(...SP.PAL['1']), 34);
  hd.writeUInt16LE(frame0, 36); hd.writeUInt16LE(bcol0, 38); hd.writeUInt16LE(c.flags, 40); hd.writeUInt16LE(c.bias, 42); hd.writeUInt16LE(c.dim, 58);
  G.hdr.push(hd);
  return { hd, bgTile, pieceBuf, fx, nmi, stat: { frames: PRE_ + T, bgTiles: m.bgTiles.size, pieces: m.pieces.size, shapes: c.shapes.size, bgPals: bgPals.map(p => p.length), objPals: objPals.map(p => p.length) } };
}

// (twice: the first, a dry run, gives each frame's map and column entries; the second spends what is left on tiles)
function encodeTwice(make, rom, G) {
  const dryRom = { put: () => 0, sym: () => {} };
  // (then again while a frame's map entries came out more than the pass before's: the most of each frame's so far)
  let fx = null;
  for (let k = 0; k < 4; k++) { const d = encodeScene(make(), dryRom, { frames: [], bcol: [], shapes: [], pal: [], hdr: [] }, fx);
    const nx = d.fx.map((v, f) => Math.max(v, fx ? fx[f] || 0 : 0)); const same = fx && nx.every((v, f) => v === fx[f]); fx = nx; if (same) break; }
  const c = make(), e = encodeScene(c, rom, G, fx), d = { fx };
  const over = e.nmi.filter(v => v > NMI_LIM).length;
  if (process.env.CT_STAT === '3') e.nmi.forEach((v, f) => { if (v > NMI_LIM) console.error(c.name, 'over', f, (v / 1000).toFixed(1), 'fixed', (e.fx[f] / 1000).toFixed(1), 'planned', ((d.fx[f] || 0) / 1000).toFixed(1)); });
  if (process.env.CT_STAT) console.error(c.name, 'NMI lines (most)', (Math.max(...e.nmi) / 1000).toFixed(1), 'frames over', over);
  return { c, e };
}

function encode(rom) {
  const G = { frames: [], bcol: [], shapes: [], pal: [], hdr: [] }, out = {};
  // CONTINUE?: header 8-23 the tickets' looks (x, y s16 each), 24 / 26 the arrow's place from the chosen ticket, 28 its
  // piece (24-bit), 31 its palette
  { const { c, e } = encodeTwice(buildCont, rom, G), hd = e.hd;
    rom.sym('CT_LIFT', rom.put(Buffer.from(c.lift.map(v => v & 255))));
    // CREDIT 2: its tiles go in the bg slots after the movie's: n, then (cell, slot | palette, tile 24-bit)
    const cr = Buffer.alloc(1 + c.crd.length * 7); cr[0] = c.crd.length;
    c.crd.forEach(([cell, hex], i) => { const r = e.bgTile(hex); cr.writeUInt16LE(cell, 1 + i * 7); cr.writeUInt16LE((c.bgSlots + i) | ((6 + r.p) << 10) | 0x2000, 3 + i * 7); cr.writeUIntLE(rom.put(r.buf), 5 + i * 7, 3); });
    rom.sym('CT_CRD', rom.put(cr));
    if (c.bgSlots + c.crd.length > Math.min(NSL, SLOTS)) throw new Error('CONTINUE: bg slots');
    // tickets and arrow: their pieces (look L's piece k in OBJ rows 24 + 2L (top halves) and 25 + 2L (bottom halves))
    const vr = Buffer.alloc(4096);
    c.tkPieces.forEach((L, li) => { if (L.length > 8) throw new Error('ticket: ' + L.length + ' pieces'); const h = Buffer.alloc(1 + L.length * 3); h[0] = L.length;
      L.forEach(([x, y, q], k) => { const r = e.pieceBuf(q); h.writeInt8(x, 1 + k * 3); h.writeInt8(y, 2 + k * 3); h[3 + k * 3] = r.p; r.buf.copy(vr, li * 1024 + k * 64, 0, 64); r.buf.copy(vr, li * 1024 + 512 + k * 64, 64, 128); }); rom.sym('CT_TK' + li, rom.put(h)); });
    rom.sym('CT_TKT', rom.put(vr.subarray(0, 2048))); rom.sym('CT_TKT2', rom.put(vr.subarray(2048)));
    const ar = e.pieceBuf(c.arP);
    // (each look at the unlifted ticket's place: the ROM lifts the chosen one by CT_LIFT)
    c.looks.forEach((L, i) => { hd.writeInt16LE(L.x - S.SX, 8 + i * 4); hd.writeInt16LE(c.looks[i | 1].y - S.SY, 10 + i * 4); });
    hd.writeInt16LE(c.arrow.dx, 24); hd.writeInt16LE(c.arrow.dy, 26); hd.writeUIntLE(rom.put(ar.buf), 28, 3); hd[31] = ar.p;
    hd.writeUInt16LE(c.bgSlots + c.crd.length, 32);
    out.cont = { ...e.stat, crd: c.crd.length }; }
  // GAME OVER: header 47 the score's palette, 56 the dark's first frame
  { const { c, e } = encodeTwice(buildOver, rom, G), hd = e.hd;
    const sp = S.palOf(c.objPals, c.scSet); if (sp < 0) throw new Error('GAME OVER: the score\'s palette');
    rom.sym('CT_SCT', rom.put(Buffer.concat(c.sct.map(px => S.tile4(px.map(k => k ? c.objPals[sp].indexOf(k) + 1 : 0), 8, 0, 0)))));
    hd[47] = sp;
    const ho = Buffer.alloc(c.holes.length * 5); c.holes.forEach((h, i) => { ho.writeUIntLE(rom.put(h.tab), i * 5, 3); ho.writeUInt16LE(h.F, i * 5 + 3); });
    rom.sym('CT_HOLE', rom.put(ho));
    rom.sym('CT_SGW', rom.put(c.sgw));
    hd.writeUInt16LE(c.dark, 56);
    out.over = { ...e.stat, dark: c.dark, holeBytes: c.holes.reduce((a, h) => a + h.tab.length, 0) }; }
  // the shared tables
  const fr = Buffer.alloc(G.frames.length * 3); G.frames.forEach((b, i) => fr.writeUIntLE(rom.put(b), i * 3, 3));
  rom.sym('CT_FR', rom.put(fr));
  rom.sym('CT_BCOL', rom.put(Buffer.from(G.bcol)));
  rom.sym('CT_PAL', rom.put(Buffer.concat(G.pal)));
  rom.sym('CT_HDR', rom.put(Buffer.concat(G.hdr)));
  rom.sym('CT_NSL', Math.max(...G.hdr.map(h => h.readUInt16LE(32))));
  const bi = Buffer.alloc(G.shapes.length * 3); G.shapes.forEach((s, i) => bi.writeUIntLE(rom.put(s.buf), i * 3, 3));
  rom.sym('CT_BEAM', rom.put(bi));
  // per shape: its least left and most right (+32, as in the shape) — the ROM's fast path when the beam is all on screen
  const bx = Buffer.alloc(G.shapes.length * 2); G.shapes.forEach((s, i) => { let a = 255, b = 0; for (let o = 2; o < s.buf.length; o += 4) { a = Math.min(a, s.buf[o]); b = Math.max(b, s.buf[o] + s.buf[o + 1] - 1); } bx[i * 2] = a; bx[i * 2 + 1] = Math.min(255, b); });
  rom.sym('CT_BMX', rom.put(bx));
  const bo = Buffer.alloc(G.shapes.length * 4); G.shapes.forEach((s, i) => { bo.writeInt16LE(s.ox, i * 4); bo.writeInt16LE(s.oy, i * 4 + 2); });
  rom.sym('CT_BOR', rom.put(bo));
  out.shapes = G.shapes.length; out.frames = G.frames.length; out.bytes = G.frames.reduce((a, b) => a + b.length, 0);
  return out;
}
module.exports = { encode, SPR_SLOTS, sprTile, _buildOver: () => buildOver(), _buildCont: () => buildCont() };
