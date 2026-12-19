// GHOST TRAIN (SFC): the title, the opening and the ending (tools/extract-story.js → build/story/) → data banks, for
// src/story.s (claude/sfc-ghost-spec.md §16)
//
// A scene's screen (story mode: its own VRAM and CGRAM, set up in a forced blank at the scene's start):
//   BG3 (2bpp)  the sky's small things (stars, the moon) under all, the text box / the title's lines over all (the
//               priority bit); the sky's colour bands are the backdrop, a colour a line (HDMA from ROM)
//   BG2 (4bpp)  'front': the mid at its place and what stands in front of it (priority set): the gate, the station,
//               the rails; the title: the mid strip (512 wide), scrolled 0.3 px a frame
//   BG1 (4bpp)  the ferris wheel (behind the mid): the cells its spokes cross are re-sent at each step of its turn
//               (FN steps a spoke); the title's logo (priority set) and its little track (a 256-px strip shown on the
//               lines 192-207 through BG1's scroll per line)
//   sprites     the movie (tools/scenecap.js 'obj' groups, 16×16 pieces in 127 slots, as tools/cont.js), the wheel's
//               cars (8×8, OBJ tiles 0 / 1, priority 2: in front of the wheel, behind the mid)
//   the beam    the game's flashlight (beam.s) from the shapes of storyBeam's calls
//
// VRAM (words): $0000 BG1/BG2 tiles (one set: BG2's, BG1's still ones, the wheel's moving cells' slots), $4000 BG3
// tiles (512), $5000 BG2 map (64×32), $5800 BG1 map (32×32), $5C00 BG3 map (32×32), $6000 OBJ.
// CGRAM: 0-31 BG3 (8 × 4), 32-127 BG palettes 2-7, 128-255 OBJ palettes 0-7.
//
// ROM:
//   ST_HDR  64 bytes a scene (layout: HDR below)
//   ST_FR   per frame a 3-byte pointer to its record: nUp (u8), nRun (u8), nObj (u8), flags (u8), beam shape (u16,
//           $FFFF none), m (u8: its strength in 32nds), the lamp on screen (x s16, y s16), then nUp × (slot u8, piece 24-bit), nRun × (BG2 map cell u16, n u8,
//           n × entry u16), then the sprites as runs against the last frame's list (as CT_FR: n | $80 = the next n as
//           they were; n = n new: x s16, y u8, tile & attributes u16)
//   ST_FS   the wheel's sets (3-byte pointers): its moving cells' count nd (u16), its most tiles a step (u16), the cells
//           (24-bit: nd × the BG1 map word), then FN × 13: the step's tiles (24-bit, count u16; step FN − s for s > FN/2:
//           mirrored by the entries), its extra tiles (24-bit, count u16: cells that do not mirror, by the logo), its
//           entries (24-bit: nd × (0 blank, or 1 + tile | palette 2 | priority | flips))
//   ST_GON  the cars' places per step: FN × 10 × (dx s8, dy s8) from the wheel's centre
//   ST_BEAM, ST_BMX  the beam's shapes (3-byte pointers; tools/beam.js encodeShape) and their spans (least left, most
//           right, + 32)
//   ST_TXT  per panel (0-4) a 3-byte pointer: total letters (u8), the box's map when all is typed (256 words, rows
//           20-27), then per letter k (1..total) a 16-bit offset (from the panel's start) of its step: n (u8),
//           n × (cell u8 = row × 32 + col in the box, entry u16)
const fs = require('fs'), path = require('path'), v8 = require('v8');
// the title's lines on BG3 (src/story.s TT_HI / TT_START; tools/extract-story.js draws them on these rows): the HI-SCORE
// under the logo, PUSH START lower down (こあ2 2026-12-19「PUSH STARTの位置は下の方がいいかも」)
const TT_HI = 14, TT_START = 17;
const LZ = require('./lz'), S = require('./scene'), SC = require('./scenecap'), SP = require('./sprpack'), C = require('./conv'), BM = require('./beam'), L = require('./layers');
const B = path.join(__dirname, '../build/story');
const load = (n) => v8.deserialize(fs.readFileSync(path.join(B, n + '.bin')));
const NAMES = ['title', 'park', 'train', 'lumi', 'lights', 'party', 'theend'];
const SLOTS = 127;                       // sprite slots 1-127 (slot 0: the cars' tiles)
const NMI_LIM = 24000, E_COST = 420, B_COST = 1000 / 194, LOOK = 60;
const sprTile = (k) => (k >> 3) * 32 + (k & 7) * 2;
const BOX_ROW = 20;                      // the text box: screen rows 20-27 (y 160)
const BAND0 = 192, BAND1 = 208, STRIP = 224, BLACK = 206;   // the title's track band, its strip's rows in BG1, the black below
const K15 = (k) => C.c15(...SP.PAL[k]);
// THE END (claude/sfc-ghost-spec.md §19): played END_T frames; the movie's frames from END_L0 repeat each END_P
// (captured END_L0 + END_P + 1: the last is END_L0's look again, so the runs from it go on to END_L0 + 1)
const END_T = 800, END_L0 = 148, END_P = 32, END_SLOTS = 107;   // (slots 108-127: the fireworks, 4 a burst)
// the sign's bulbs by class k (extract-story.js): cross, centre; on when (k + (t >> 2)) % 3 ≠ 0
const BULB_MK = ['A', 'G', 'B', 'H', 'E', 'a'];
const bulbCol = (m, chase) => { const on = ((m >> 1) + chase) % 3 !== 0; return (m & 1) ? (on ? 'D' : 'd') : (on ? 'l' : 'd'); };

// pictures: { w, h, px: [key | null] } (alpha ≥ 128 counts)
function picOf(raw) {
  const d = Buffer.from(raw.b64, 'base64'), px = new Array(raw.w * raw.h);
  for (let i = 0; i < px.length; i++) { const o = i * 4; px[i] = d[o + 3] >= 128 ? S.keyOf(d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0')) : null; }
  return { w: raw.w, h: raw.h, px };
}
const rgbaOf = (raw) => ({ w: raw.w, h: raw.h, data: Buffer.from(raw.b64, 'base64') });
const blank = (w, h) => ({ w, h, px: new Array(w * h).fill(null) });
function over(dst, src, dx, dy, filt) { for (let y = 0; y < src.h; y++) { const Y = y + dy; if (Y < 0 || Y >= dst.h) continue; for (let x = 0; x < src.w; x++) { const X = x + dx; if (X < 0 || X >= dst.w) continue; const v = src.px[y * src.w + x]; if (v && (!filt || filt(X, Y))) dst.px[Y * dst.w + X] = v; } } return dst; }
const block = (p, cx, cy) => { const b = new Array(64); let any = false; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = p.px[(cy * 8 + y) * p.w + cx * 8 + x]; b[y * 8 + x] = v || null; if (v) any = true; } return any ? b : null; };
const setOf = (b) => new Set(b.filter(Boolean));
const keyB = (b) => b.map(v => v || '.').join('');

// ---- the ferris wheel (game.js drawFerris, its cars left out: sprites) at step s of FN a spoke, centre on the corner
// (120, 120) of a 240 × 240 picture, drawn so that it is mirror symmetric (left / right, up / down) about that corner:
// each quarter's pixels are the first quarter's mirrored (game.js rounds; here the pixel a point falls in)
function wheelPic(s, FN) {
  const p = blank(240, 240), X = 120, Y = 120;
  const put = (i, j, k) => { for (const [a, b] of [[i, j], [-1 - i, j], [i, -1 - j], [-1 - i, -1 - j]]) { const x = X + a, y = Y + b; if (x >= 0 && y >= 0 && x < 240 && y < 240) p.px[y * 240 + x] = k; } };
  // one quarter's pixels of a segment from the centre at angle a (folded into the first quarter), length r
  const ray = (a, r, w, k) => { const c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), n = Math.ceil(Math.max(c, sn) * r);
    const sx = Math.cos(a) < 0 ? -1 : 1, sy = Math.sin(a) < 0 ? -1 : 1;
    for (let i = 0; i <= n; i++) { const d = i / n * r, u = Math.floor(c * d + 1e-6), v = Math.floor(sn * d + 1e-6);
      for (let q = 0; q < w; q++) for (let e = 0; e < w; e++) { const ii = u + q, jj = v + e; const x = sx > 0 ? ii : -1 - ii, y = sy > 0 ? jj : -1 - jj; const xx = X + x, yy = Y + y; if (xx >= 0 && yy >= 0 && xx < 240 && yy < 240) p.px[yy * 240 + xx] = k; } } };
  // the rim: 64 dots of 2 × 2 (each round its point: (−c − 1) rounds to −(c + 1), so the dots mirror too)
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, i = Math.round(Math.cos(a) * 52 - 1), j = Math.round(Math.sin(a) * 52 - 1);
    for (let q = 0; q < 2; q++) for (let e = 0; e < 2; e++) p.px[(Y + j + e) * 240 + X + i + q] = '2'; }
  // the spokes: 10 at s / FN of a spoke's 36°
  const a0 = s / FN * Math.PI * 2 / 10;
  for (let k = 0; k < 10; k++) ray(a0 + k / 10 * Math.PI * 2, 52, 1, '2');
  // the legs (2 wide, to (±30, 110)) and the hub
  { const a = Math.atan2(110, 30), r = Math.hypot(30, 110); ray(a, r, 2, '2'); ray(Math.PI - a, r, 2, '2'); }
  for (let j = 0; j < 4; j++) { const w = Math.floor(Math.sqrt(16 - (j + 0.5) * (j + 0.5)) + 0.5); for (let i = 0; i < w; i++) put(i, j, '3'); }
  return p;
}

// the wheel's cars (game.js drawFerris: an 8 × 6 box of '2', its window 6 × 2 one row down, '1' or lit 'm'): OBJ
// tiles 0 (dark) and 1 (lit) in the cars' palette
function gonTiles(pal) {
  const t = (w) => { const ix = new Array(64).fill(0); for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) ix[y * 8 + x] = pal.indexOf(y >= 1 && y <= 2 && x >= 1 && x <= 6 ? w : '2') + 1; return S.tile4(ix, 8, 0, 0); };
  return Buffer.concat([t('1'), t('m')]);
}
// ---- the title's foot in each language: the © line (the browser's, moved to the left edge) and the switch on the right:
// SELECT: in '8' from x 136, then the other language's name in 'x' (日本語 in tools/jp.js's glyphs, 16 high, over rows 26-27;
// ENGLISH in the arcade font on the ©'s line), each with its shadow as the ©'s (the colours change on a cell's edge)
const G7S = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8').match(/const G7 = (\{.*?\});/)[1]);
function langPics(copy) {
  const JP = require('./jp'), SH = S.keyOf('000000'), CY = 216;
  return [0, 1].map(l => {
    const p = { w: 256, h: 224, px: new Array(256 * 224).fill(null) }, set = (x, y, k) => { if (x >= 0 && x < 256 && y >= 0 && y < 224 && (k !== SH || !p.px[y * 256 + x])) p.px[y * 256 + x] = k; };
    for (let y = 0; y < 224; y++) for (let x = 0; x < 256; x++) { const k = copy.px[y * copy.w + x]; if (k) set(x - 60, y, k); }
    const t7 = (str, x, y, k) => { for (const ch of str) { const g = G7S[ch]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') { set(x + q, y + r, k); set(x + q + 1, y + r + 1, SH); } x += 8; } return x; };
    let x = t7('SELECT:', 136, CY, '8');
    if (l === 0) { const b = JP.bits(require('./ja').lang); for (let r = 0; r < 16; r++) for (let q = 0; q < b[r].length; q++) if (b[r][q]) { set(x + q, CY - 8 + r, 'x'); set(x + q + 1, CY - 7 + r, SH); } }
    else t7('ENGLISH', x, CY, 'x');
    return p; });
}

// ---- the scenes' layers ----
function build(rom) {
  const P = load('pics'), pc = P.pics.common, FN = P.FN;
  const logo = picOf(pc.logo), mid = picOf(pc.mid), track = picOf(P.pics.track);
  // ---- the wheel's two sets: 0 the title's (on screen at (28, 142): BG1 scrolled (4, 2), so its centre is (32, 144) of
  // BG1's picture, with the logo over it), 1 the story's (centre (128, 96) of BG1's picture). Its centre on a corner of
  // the tile grid: drawn here symmetric (wheelPic), step FN − s is step s mirrored (its tiles flipped, not sent again)
  const sets = [];
  const titleBG1 = (s) => { const p = blank(256, 256); over(p, wheelPic(s, FN), 32 - 120, 144 - 120, (X, Y) => Y < BAND0 + 2); over(p, logo, 7, 4);
    // the track's strip (its rows 200 .. 215 of the browser's screen) in rows 224 .. 239
    for (let y = 0; y < 16; y++) for (let x = 0; x < 256; x++) p.px[(STRIP + y) * 256 + x] = track.px[(y + 4) * track.w + x];
    return p; };
  const storyBG1 = (s) => { const p = blank(256, 256); over(p, wheelPic(s, FN), 128 - 120, 96 - 120); return p; };
  for (const [make, X] of [[titleBG1, 32], [storyBG1, 128]]) {
    const pics = []; for (let s = 0; s < FN; s++) pics.push(make(s));
    const dyn = [], cells = [];
    for (let cy = 0; cy < 32; cy++) for (let cx = 0; cx < 32; cx++) {
      const bs = pics.map(p => block(p, cx, cy)), k0 = bs[0] ? keyB(bs[0]) : '';
      const moving = bs.some(b => (b ? keyB(b) : '') !== k0);
      cells.push({ cx, cy, bs, moving });
      if (moving) dyn.push(cells[cells.length - 1]);
    }
    const u = new Set(); for (const cl of dyn) for (const b of cl.bs) if (b) for (const v of b) if (v) u.add(v);
    if (u.size > 15) throw new Error('wheel set colours ' + u.size);
    sets.push({ pics, cells, dyn, pal: [...u], mx: X / 8 });
  }
  // the logo's cells and the strip's go over the mid (priority); the wheel's under it
  const prioTitle = (cx, cy) => cy * 8 >= STRIP || (cy * 8 < 104 && logoAt(logo, cx, cy));
  // ---- per scene
  const scenes = NAMES.map((name, si) => {
    const cap = load(name), sx = cap.sx, sy = cap.sy, panel = name === 'theend' ? -1 : si - 1;
    const sc = { name, si, cap, sx, sy, T: cap.T };
    // the sky: per line the band's colour (the backdrop), the rest on BG3
    const skyRaw = rgbaOf(name === 'title' ? pc.skyT : pc.skyS);
    const crop = { w: 256, h: 224, data: Buffer.alloc(256 * 224 * 4) };
    for (let y = 0; y < 224; y++) skyRaw.data.copy(crop.data, y * 1024, ((y + sy) * 320 + sx) * 4, ((y + sy) * 320 + sx + 256) * 4);
    // (rows the sky does not reach: the row above's)
    for (let y = 1; y < 224; y++) { let any = false; for (let x = 0; x < 256 && !any; x++) if (crop.data[(y * 256 + x) * 4 + 3] >= 128) any = true; if (!any) crop.data.copy(crop.data, y * 1024, (y - 1) * 1024, y * 1024); }
    const ss = L.splitSky(crop);
    sc.grad = ss.grad.map((c, y) => name === 'title' && y >= BLACK ? 0 : c);
    sc.skyRest = ss.rest;
    if (name === 'title') for (let y = BLACK; y < 224; y++) for (let x = 0; x < 256; x++) sc.skyRest.data[(y * 256 + x) * 4 + 3] = 0;   // (black below the track: game.js R(g, 0, 214, ..., '0'))
    // BG2: the front (the panels: frame 0 and the cells that change) or the title's mid strip
    if (name === 'title') {
      const p = blank(512, 224); over(p, mid, -32, 40 - sy, (X, Y) => Y < BLACK); sc.front = { w: 64, frames: null, pic: p };
    } else {
      const g = cap.groups.front, frames = [];
      for (let t = 0; t < cap.T; t++) { const m = new Map(); g.frames[t].forEach((id, k) => { if (id < 0) return; const c = (g.x - sx) / 8 + k % g.cols, r = (g.y - sy) / 8 + Math.floor(k / g.cols); if (c < 0 || c > 31 || r < 0 || r > 27) return; m.set(r * 32 + c, id); }); frames.push(m); }
      sc.front = { w: 32, frames, tiles8: cap.tiles8 };
    }
    if (panel >= 0) sc.full = P.panels[panel].l.join('').length * 2 + 20;
    sc.ferris = name === 'title' ? 0 : (name === 'park' || name === 'lights' || name === 'party' || name === 'theend') ? 1 : -1;
    sc.lit = name === 'lights' || name === 'party' || name === 'theend';
    if (name === 'theend') { sc.Tplay = END_T; sc.front.w = 64; }
    sc.panel = panel;
    return sc;
  });
  scenes[5].fbase = scenes[4].T;   // (the wheel turns on from the lights into the party)
  return { P, FN, sets, scenes, prioTitle };
}
function logoAt(logo, cx, cy) { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = cx * 8 + x - 7, Y = cy * 8 + y - 4; if (X >= 0 && Y >= 0 && X < logo.w && Y < logo.h && logo.px[Y * logo.w + X]) return true; } return false; }

// ---- encode ----
function encode(rom) {
  const W = build(rom), { P, FN, sets, scenes } = W;
  const hdrs = [], frRecs = [], shapes = [], stat = {};
  const fsTab = [];   // per set: [first tile, nd, step ptrs]
  // the cars' places per step
  const gon = Buffer.alloc(FN * 10 * 2);
  for (let s = 0; s < FN; s++) for (let k = 0; k < 10; k++) { const a = s / FN * Math.PI * 2 / 10 + k / 10 * Math.PI * 2, ex = Math.cos(a) * 52, ey = Math.sin(a) * 52;
    gon.writeInt8(Math.round(ex - 4), (s * 10 + k) * 2); gon.writeInt8(Math.round(ey + 1), (s * 10 + k) * 2 + 1); }
  rom.sym('ST_GON', rom.put(gon));
  // the text panels
  const txt = Buffer.alloc(5 * 3);
  const textSteps = [];
  P.pics.boxes.forEach((frames, pi) => {
    const pics = frames.map(picOf), total = pics.length - 1;
    const cellsOf = (p) => { const o = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 32; c++) o.push(block(p, c, r)); return o; };
    const all = pics.map(cellsOf);
    textSteps.push({ all, total });
  });
  // the BG3 palettes of the text (exact, first) and of the title's lines
  const TXT_PALS = [['0', 'x', '1'], ['0', '7', '1'], ['0', '9', 'x']].map(a => a.map(K15));
  const TTL_PALS = [['m', '1'], ['x', '1'], ['8', '1']].map(a => a.map(K15));
  for (const sc of scenes) {
    const { cap, sx, sy, T, name } = sc;
    // ---- BG3: sky rest + the box (panels) / the title's lines
    const bg3 = [];   // [cell (row × 32 + col), block of c15 | null, prio]
    for (let r = 0; r < 28; r++) for (let c = 0; c < 32; c++) { const b = C.cut(sc.skyRest, c, r); if (b) bg3.push([r * 32 + c, b, 0]); }
    let txtBlocks = [];
    if (sc.panel >= 0) {
      const ts = textSteps[sc.panel];
      // the box rows hide the sky there
      for (let i = bg3.length - 1; i >= 0; i--) if ((bg3[i][0] >> 5) >= BOX_ROW) bg3.splice(i, 1);
      ts.all.forEach(cells => cells.forEach(b => { if (b) txtBlocks.push(b.map(k => k ? K15(k) : null)); }));
    } else if (sc.name === 'title') {
      const t = P.pics.ttext; for (const k of ['start', 'hi', 'digits']) { const p = picOf(t[k]); for (let r = 0; r < 28; r++) for (let c = 0; c < 32; c++) { const b = block(p, c, r); if (b) txtBlocks.push(b.map(v => v ? K15(v) : null)); } }
      sc.langPics = langPics(picOf(t.copy)); for (const p of sc.langPics) for (let r = 26; r < 28; r++) for (let c = 0; c < 32; c++) { const b = block(p, c, r); if (b) txtBlocks.push(b.map(v => v ? K15(v) : null)); }
    }
    // palettize: the text's palettes fixed, then the sky's
    const allB = bg3.map(e => e[1]).concat(txtBlocks);
    const fixed = sc.panel >= 0 ? TXT_PALS : sc.name === 'title' ? TTL_PALS : [];
    const PZ = C.palettize(allB, { npal: 8, ncol: 3, fixed });
    const ts3 = new C.TileSet(2), ent3 = new Map(); ts3.add(new Array(64).fill(0));   // block key → map entry (tile 0 blank)
    const entOf = (b, i, prio) => { const k = b.join(',') + '|' + prio; if (ent3.has(k)) return ent3.get(k); const t = ts3.add(PZ.idx[i]); const e = t.n | (PZ.pal[i] << 10) | (prio << 13) | (t.h << 14) | (t.v << 15); ent3.set(k, e); return e; };
    const map3 = new Array(1024).fill(0);
    bg3.forEach(([cell, b], i) => { map3[cell] = entOf(b, i, 0); });
    // (index of a block in allB: the text's follow the sky's)
    const txtIndex = new Map(); txtBlocks.forEach((b, j) => { const k = b.join(','); if (!txtIndex.has(k)) txtIndex.set(k, bg3.length + j); });
    const tEnt = (b) => { const kb = b.map(k => k ? K15(k) : null); return entOf(kb, txtIndex.get(kb.join(',')), 1); };
    sc.tEnt = tEnt;
    if (sc.panel >= 0) {
      const ts = textSteps[sc.panel], cells0 = ts.all[0];
      cells0.forEach((b, i) => { if (b) map3[(BOX_ROW + (i >> 5)) * 32 + (i & 31)] = tEnt(b); });
      sc.jaBase = ts3.tiles.length;   // (Japanese: its letters' tiles over the English letters', from here)
      // the steps
      const head = Buffer.alloc(1 + 512 + ts.total * 2); head[0] = ts.total;
      const fin = ts.all[ts.total]; fin.forEach((b, i) => head.writeUInt16LE(b ? tEnt(b) : 0, 1 + i * 2));
      const steps = []; let off = head.length;
      for (let k = 1; k <= ts.total; k++) { const ch = []; ts.all[k].forEach((b, i) => { const p = ts.all[k - 1][i]; if ((b ? keyB(b) : '') !== (p ? keyB(p) : '')) ch.push([i, b ? tEnt(b) : 0]); });
        const sb = Buffer.alloc(1 + ch.length * 3); sb[0] = ch.length; ch.forEach(([i, e], j) => { sb[1 + j * 3] = i; sb.writeUInt16LE(e, 2 + j * 3); }); head.writeUInt16LE(off, 1 + 512 + (k - 1) * 2); off += sb.length; steps.push(sb); }
      sc.txtPtr = rom.put(Buffer.concat([head, ...steps]));
      sc.txtCells = ts.all.map((cells, k) => k);   // (the frames' costs: below)
      sc.txtChange = []; for (let k = 1; k <= ts.total; k++) { const rows = new Set(); ts.all[k].forEach((b, i) => { const p = ts.all[k - 1][i]; if ((b ? keyB(b) : '') !== (p ? keyB(p) : '')) rows.add(i >> 5); }); sc.txtChange.push(rows.size); }
    } else if (sc.name === 'title') {
      // the title's lines: PUSH START (on / off by the ROM), HI-SCORE, the digits (the ROM writes them), ©
      const t = P.pics.ttext, put = (k, row) => { const p = picOf(t[k]); const o = []; for (let c = 0; c < 32; c++) { const b = block(p, c, row); if (b) o.push([row * 32 + c, tEnt(b)]); } return o; };
      sc.row14 = map3.slice(TT_START * 32, (TT_START + 1) * 32); sc.start = put('start', TT_START); for (const [cell, e] of put('hi', TT_HI)) map3[cell] = e;
      // the foot (rows 26-27) per language: © on the left, the language switch on the right (src/story.s StLang)
      sc.langRows = Buffer.alloc(2 * 128); const m0 = map3.slice(); sc.langPics.forEach((p, l) => { for (let r = 26; r < 28; r++) for (let c = 0; c < 32; c++) { const b = block(p, c, r), e = b ? tEnt(b) : m0[r * 32 + c];
        sc.langRows.writeUInt16LE(e, l * 128 + (r - 26) * 64 + c * 2); if (l === 0) map3[r * 32 + c] = e; } });
      sc.digits = put('digits', TT_HI).filter((_, i) => true).map(([cell, e]) => e);   // (digit d at column 2d)
      if (sc.digits.length !== 10) throw new Error('title digits: ' + sc.digits.length);
      for (const [cell, e] of sc.start) map3[cell] = e;
    }
    if (ts3.tiles.length > 384) throw new Error(name + ': BG3 tiles ' + ts3.tiles.length);
    sc.bg3 = { tiles: ts3.bytes(), n: ts3.tiles.length, map: map3, pals: PZ.pals };
    // ---- BG1 / BG2 tiles (4bpp, one set), palettes 2-7
    const fr = sc.front, bgBlocks = new Map();   // keyB → { b, set }
    const addB = (b) => { const k = keyB(b); if (!bgBlocks.has(k)) bgBlocks.set(k, { b, set: setOf(b) }); return k; };
    let frontPic = null;
    if (fr.pic) { frontPic = fr.pic; for (let r = 0; r < 28; r++) for (let c = 0; c < 64; c++) { const b = block(fr.pic, c, r); if (b) addB(b); } }
    else { const ids = new Set(); for (const m of fr.frames) for (const id of m.values()) ids.add(id); fr.blk = new Map(); for (const id of ids) { const p = SC.parse(fr.tiles8[id], 8, 8).px.map(h => h && S.keyOf(h)); fr.blk.set(id, p); addB(p); } }
    // THE END: the ticket (BG2's rows 28-31, its first screen: the ROM slides it in by the lines' scroll), its digits
    // (on the paper, at x 120 of the ticket: the ROM writes the score), the sign's letters hot one at a time (the sweep)
    let endB = null;
    if (name === 'theend') {
      const tk = picOf(P.pics.ticket.card), dg = picOf(P.pics.ticket.digits), signs = P.pics.ticket.signs.map(picOf);
      const at = (p, c, r) => { const b = new Array(64); let any = false; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = p.px[(r * 8 + y + sy) * p.w + c * 8 + x + sx]; b[y * 8 + x] = v || null; if (v) any = true; } return any ? b : null; };
      endB = { tk: [], dg: [], sw: [] };
      for (let r = 0; r < 4; r++) for (let c = 0; c < 25; c++) { const b = block(tk, c, r); if (b) { addB(b); endB.tk.push([(28 + r) * 32 + c, b]); } }
      for (let d = 0; d < 10; d++) { const b = block(dg, d, 2); addB(b); endB.dg.push(b); }
      for (let i = 0; i < 7; i++) { const l = []; for (let r = 0; r < 28; r++) for (let c = 0; c < 32; c++) { const a = at(signs[0], c, r), b = at(signs[i + 1], c, r); if ((a ? keyB(a) : '') === (b ? keyB(b) : '')) continue; if (b) addB(b); if (a) addB(a); l.push([r * 32 + c, b, a]); } endB.sw.push(l); }
    }
    const set = sc.ferris >= 0 ? sets[sc.ferris] : null;
    if (set) { for (const cl of set.cells) if (!cl.moving && cl.bs[0]) addB(cl.bs[0]); }
    // (the wheel's moving cells: one palette of their own, BG palette 2, the same in every scene of the set)
    const sets4 = [...bgBlocks.values()].map(e => e.set).filter(s => !(set && [...s].every(k => set.pal.includes(k))));
    const nfree = set ? 5 : 6;
    let pals4; try { pals4 = S.solvePals(sets4, nfree, false); } catch (e) { pals4 = S.solvePals(sets4, nfree, true); console.error(name, 'BG palettes split'); }
    if (set) pals4 = [set.pal.slice(), ...pals4];
    sc.pals4 = pals4;
    const ts4 = new C.TileSet(4), ent4 = new Map(); ts4.add(new Array(64).fill(0));
    const ent = (b, prio) => { const k = keyB(b); let e = ent4.get(k); if (e === undefined) { const s = setOf(b), p = S.palOf(pals4, s); if (p < 0) throw new Error(name + ': no BG palette for ' + [...s].join('')); const t = ts4.add(b.map(v => v ? pals4[p].indexOf(v) + 1 : 0)); e = t.n | ((2 + p) << 10) | (t.h << 14) | (t.v << 15); ent4.set(k, e); } return e | (prio << 13); };
    // BG2's map: rows 0-27 (64 wide for the title)
    const map2 = new Array(64 * 32).fill(0);
    if (frontPic) { for (let r = 0; r < 28; r++) for (let c = 0; c < 64; c++) { const b = block(frontPic, c, r); if (b) map2[r * 32 + (c & 31) + (c >> 5) * 1024] = ent(b, 1); } }
    else { for (const [cell, id] of fr.frames[0]) map2[(cell >> 5) * 32 + (cell & 31)] = ent(fr.blk.get(id), 1); }
    if (endB) { for (const [cell, b] of endB.tk) map2[cell] = ent(b, 1);
      sc.end = { dig: endB.dg.map(b => ent(b, 1)), sw: endB.sw.map(l => l.map(([cell, h, a]) => [cell, h ? ent(h, 1) : 0, a ? ent(a, 1) : 0])) }; }
    // (every tile the front's frames show, in the set now: the moving cells' slots come after them all)
    if (fr.blk) for (const b of fr.blk.values()) ent(b, 1);
    // BG1: the wheel's still cells, the logo, the strip; the moving cells' slots after all the still tiles
    const map1 = new Array(1024).fill(0);
    let dynFirst = 0, dynN = 0;
    if (set) {
      for (const cl of set.cells) if (!cl.moving && cl.bs[0]) map1[cl.cy * 32 + cl.cx] = ent(cl.bs[0], sc.ferris === 0 && W.prioTitle(cl.cx, cl.cy) ? 1 : 0);
      dynFirst = ts4.tiles.length; dynN = set.dyn.length;
      // (the moving cells are written by the ROM from the step's entries)
    }
    if (dynFirst + dynN > 1024) throw new Error(name + ': BG tiles ' + (dynFirst + dynN));
    sc.bg = { tiles: ts4.bytes(), n: ts4.tiles.length, map1, map2, dynFirst, dynN };
    // BG2's changes per frame (the panels): entries
    sc.bgRuns = [];
    if (!frontPic) { let prev = new Map(fr.frames[0]); for (let t = 0; t < T; t++) { const m = fr.frames[t], ch = [];
        const cells = new Set([...prev.keys(), ...m.keys()]); for (const cell of cells) { const a = prev.get(cell), b = m.get(cell); if (a !== b) ch.push([cell, b === undefined ? 0 : ent(fr.blk.get(b), 1)]); }
        ch.sort((p, q) => p[0] - q[0]); const runs = []; for (const [cell, e] of ch) { const r = runs[runs.length - 1]; if (r && r.c + r.v.length === cell && (cell >> 5) === (r.c >> 5)) r.v.push(e); else runs.push({ c: cell, v: [e] }); }
        sc.bgRuns.push(runs); prev = m; } }
    else for (let t = 0; t < T; t++) sc.bgRuns.push([]);
    sc.cg = Buffer.alloc(512);
    sc.bg3.pals.forEach((pl, i) => pl.forEach((c, j) => sc.cg.writeUInt16LE(c, (i * 4 + j + 1) * 2)));
    pals4.forEach((pl, i) => pl.forEach((k, j) => sc.cg.writeUInt16LE(K15(k), (32 + i * 16 + j + 1) * 2)));
    if (sc.end) { const bl = []; pals4.forEach((pl, i) => pl.forEach((k, j) => { const m = BULB_MK.indexOf(k); if (m >= 0) bl.push([32 + i * 16 + j + 1, m]); }));
      sc.end.bulb = bl; for (const [a, m] of bl) sc.cg.writeUInt16LE(K15(bulbCol(m, 0)), a * 2); }
  }
  // ---- the wheel's steps: per set and step its moving cells' tiles (deduped, flips too) and their map entries
  // (0: the blank tile; else 1 + the step's tile, flips, the set's palette (BG palette 2), the priority)
  const fsb = [];
  sets.forEach((set, si) => {
    const ix = (b) => b.map(v => v ? set.pal.indexOf(v) + 1 : 0), prio = (cl) => (si === 0 && W.prioTitle(cl.cx, cl.cy) ? 1 : 0) << 13;
    const H = FN / 2, base = [];
    // steps 0 .. FN/2: their own tiles (deduped, flips too); where they are in the step's set: base[s].at(cell i)
    for (let s = 0; s <= H; s++) { const ts = new C.TileSet(4), at = set.dyn.map(cl => cl.bs[s] ? ts.add(ix(cl.bs[s])) : null); base.push({ ts, at }); }
    const cellAt = new Map(); set.dyn.forEach((cl, i) => cellAt.set(cl.cy * 32 + cl.cx, i));
    const flipH = (b) => { const o = new Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = b[y * 8 + 7 - x]; return o; };
    let maxU = 0; const steps = [];
    for (let s = 0; s < FN; s++) {
      const bs = s <= H ? s : FN - s, B0 = base[bs], ents = Buffer.alloc(set.dyn.length * 2), extra = new C.TileSet(4);
      set.dyn.forEach((cl, i) => { const b = cl.bs[s]; if (!b) return; let t = null, n0 = 0;
        if (s <= H) t = B0.at[i];
        else { const mi = cellAt.get(cl.cy * 32 + 2 * set.mx - 1 - cl.cx), mb = mi === undefined ? null : set.dyn[mi].bs[bs];
          if (mb && keyB(flipH(mb)) === keyB(b)) { const q = B0.at[mi]; t = { n: q.n, h: q.h ^ 1, v: q.v }; } }
        if (!t) { t = extra.add(ix(b)); n0 = B0.ts.tiles.length; }
        ents.writeUInt16LE((n0 + t.n + 1) | (2 << 10) | prio(cl) | (t.h << 14) | (t.v << 15), i * 2); });
      const U = B0.ts.tiles.length + extra.tiles.length; maxU = Math.max(maxU, U);
      steps.push({ a: B0.ts, an: B0.ts.tiles.length, e: extra, en: extra.tiles.length, ents });
    }
    set.maxU = maxU;
    // the cells (BG1 map words: row × 32 + col), then per step: its tiles (24-bit, count u16), the extra (24-bit, u16),
    // the entries (24-bit)
    const cells = Buffer.alloc(set.dyn.length * 2); set.dyn.forEach((cl, i) => cells.writeUInt16LE(cl.cy * 32 + cl.cx, i * 2));
    const tab = Buffer.alloc(10 + FN * 13); tab.writeUInt16LE(set.dyn.length, 0); tab.writeUInt16LE(maxU, 2); tab.writeUIntLE(rom.put(cells), 4, 3);
    tab[7] = Math.min(...set.dyn.map(c => c.cy)); tab[8] = Math.max(...set.dyn.map(c => c.cy));
    let bytes = 0;
    steps.forEach((st, k) => { const o = 10 + k * 13; tab.writeUIntLE(rom.put(st.a.bytes()), o, 3); tab.writeUInt16LE(st.an, o + 3); tab.writeUIntLE(st.en ? rom.put(st.e.bytes()) : 0, o + 5, 3); tab.writeUInt16LE(st.en, o + 8); tab.writeUIntLE(rom.put(st.ents), o + 10, 3);
      bytes += (k <= H ? st.an * 32 : 0) + st.en * 32 + st.ents.length; });
    fsb.push(rom.put(tab));
    stat['wheel' + si] = { cells: set.dyn.length, maxU, bytes, extra: steps.reduce((a, q) => a + q.en, 0) };
  });
  const fst = Buffer.alloc(6); fsb.forEach((a, i) => fst.writeUIntLE(a, i * 3, 3)); rom.sym('ST_FS', rom.put(fst));
  for (const sc of scenes) if (sc.ferris >= 0) { const set = sets[sc.ferris]; if (sc.bg.dynFirst + 2 * set.maxU > 1024) throw new Error(sc.name + ': BG tiles with the wheel ' + (sc.bg.dynFirst + 2 * set.maxU)); }
  // ---- the movies
  const G = { frames: [], shapes: new Map() };
  let fbase = 0;
  for (const sc of scenes) encodeMovie(sc, G, rom, W, stat);
  // ---- the shared tables
  // (a scene whose frames come to 24 KB or less keeps them packed in one record (tools/lz.js), unpacked into LZBUF at
  // the scene's load: their pointers point there; the rest (the park) are read from the ROM)
  const fr = Buffer.alloc(G.frames.length * 3), fz = Buffer.alloc(scenes.length * 3);
  for (const sc of scenes) {
    const fs0 = G.frames.slice(sc.frame0, sc.frame0 + sc.T), all = Buffer.concat(fs0);
    if (all.length <= LZ.LZMAX) { let o = 0x7F8000; fs0.forEach((b, i) => { fr.writeUIntLE(o, (sc.frame0 + i) * 3, 3); o += b.length; }); fz.writeUIntLE(rom.put(LZ.pack(all)), sc.si * 3, 3); stat.packedFrames = (stat.packedFrames || 0) + all.length; }
    else fs0.forEach((b, i) => fr.writeUIntLE(rom.put(b), (sc.frame0 + i) * 3, 3));
  }
  rom.sym('ST_FR', rom.put(fr)); rom.sym('ST_FZ', rom.put(fz));
  const shl = [...G.shapes.values()].sort((p, q) => p.n - q.n);
  const bi = Buffer.alloc(Math.max(1, shl.length) * 3); shl.forEach((q, i) => bi.writeUIntLE(rom.put(q.buf), i * 3, 3)); rom.sym('ST_BEAM', rom.put(bi));
  // (per shape its least left and most right, + 32: the ROM's fast lines when it is all on screen across)
  const bx = Buffer.alloc(Math.max(1, shl.length) * 2); shl.forEach((q, i) => { let a = 255, b = 0; for (let o = 2; o < q.buf.length; o += 4) { a = Math.min(a, q.buf[o]); b = Math.max(b, q.buf[o] + q.buf[o + 1] - 1); } bx[i * 2] = a; bx[i * 2 + 1] = Math.min(255, b); }); rom.sym('ST_BMX', rom.put(bx));
  // ---- the scenes' headers
  const H = Buffer.alloc(64 * scenes.length);
  for (const sc of scenes) {
    const o = sc.si * 64, h = (v, at) => H.writeUInt16LE(v & 0xFFFF, o + at), p24 = (v, at) => H.writeUIntLE(v, o + at, 3);
    h(sc.Tplay || sc.T, 0); h(sc.frame0, 2);
    p24(rom.put(LZ.pack(sc.bg3.tiles)), 4); h(sc.bg3.n, 7);
    const m3 = Buffer.alloc(28 * 64); for (let i = 0; i < 28 * 32; i++) m3.writeUInt16LE(sc.bg3.map[i], i * 2); p24(rom.put(LZ.pack(m3)), 9);
    p24(rom.put(LZ.pack(sc.bg.tiles)), 12); h(sc.bg.n, 15);
    const w2 = sc.front.w, m2 = Buffer.alloc(2048 * (w2 / 32)); for (let i = 0; i < 1024 * (w2 / 32); i++) m2.writeUInt16LE(sc.bg.map2[i], i * 2);   // (32 rows a screen: THE END's ticket is in rows 28-31)
    p24(rom.put(LZ.pack(m2)), 17); H[o + 20] = w2;
    const m1 = Buffer.alloc(32 * 64); for (let i = 0; i < 1024; i++) m1.writeUInt16LE(sc.bg.map1[i], i * 2); p24(rom.put(LZ.pack(m1)), 21);
    p24(rom.put(sc.cg), 24);
    // the backdrop: HDMA (CGADD, CGADD, CGDATA, CGDATA), a colour a line: 2 × (repeat 112 lines), end
    const bk = Buffer.alloc(2 + 224 * 4 + 1); let q = 0; for (let half = 0; half < 2; half++) { bk[q++] = 0x80 | 112; for (let y = half * 112; y < half * 112 + 112; y++) { bk[q++] = 0; bk[q++] = 0; bk.writeUInt16LE(sc.grad[y], q); q += 2; } } bk[q] = 0;
    p24(rom.put(bk), 27);
    const fl = (sc.name === 'title' ? 1 : 0) | (sc.ferris >= 0 ? 2 : 0) | (sc.lit ? 4 : 0) | (sc.panel >= 0 && sc.panel < 3 ? 8 : 0) | (sc.panel >= 3 ? 16 : 0) | (sc.name === 'park' ? 32 : 0) | (sc.name === 'theend' ? 64 : 0);
    h(fl, 30);
    H[o + 32] = sc.ferris < 0 ? 0 : sc.ferris; h(sc.bg.dynFirst, 33);
    // the wheel: BG1's scroll at t 0, the cars' centre on screen at t 0
    const wc = sc.ferris === 0 ? [4, 2, 28, 142] : sc.ferris === 1 ? (sc.name === 'park' ? [16, 4, 112, 92] : [0, 4, 128, 92]) : [0, 0, 0, 0];
    h(wc[0], 36); h(wc[1], 38); h(wc[2], 49); h(wc[3], 51);
    p24(sc.txtPtr || 0, 42); h(sc.full || 0, 45); h(sc.fbase || 0, 47);
    // Japanese: the panel's 3 lines (src/story.s StJa makes its text record), its tiles from BG3 slot n
    if (sc.panel >= 0 && sc.name !== 'theend') { const JP = require('./jp'), L = JP.JA.story[sc.name];
      if (!L || L.length !== 3) throw new Error('story: no Japanese lines for ' + sc.name);
      const u = L.reduce((a, l) => a + JP.units(l), 0); if (L.some(l => JP.units(l) > 30)) throw new Error('story: a Japanese line over 30 units in ' + sc.name);
      if (sc.jaBase + 2 * u > 384) throw new Error('story: ' + sc.name + ' BG3 ' + sc.jaBase + ' + Japanese ' + 2 * u + ' over 384');
      h(sc.jaBase, 40); p24(rom.put(Buffer.concat(L.map(JP.enc))), 53); stat['ja_' + sc.name] = sc.jaBase + '+' + 2 * u + '/' + sc.bg3.n; }
    if (sc.ferris >= 0) { H[o + 59] = sc.gonPal; p24(rom.put(gonTiles(sc.objPals[sc.gonPal])), 60); }
    if (sc.name === 'title') rom.sym('ST_LANGR', rom.put(sc.langRows));
    if (sc.name === 'title') { const st = Buffer.alloc(128); sc.row14.forEach((e, i) => st.writeUInt16LE(e, i * 2)); sc.row14.forEach((e, i) => st.writeUInt16LE(e, 64 + i * 2)); sc.start.forEach(([cell, e]) => st.writeUInt16LE(e, 64 + (cell & 31) * 2)); p24(rom.put(st), 53);
      const dg = Buffer.alloc(20); sc.digits.forEach((e, i) => dg.writeUInt16LE(e, i * 2)); p24(rom.put(dg), 56); }
  }
  rom.sym('ST_HDR', rom.put(H));
  // ---- THE END's own parts (src/story.s StEnd*)
  { const sc = scenes.find(q => q.name === 'theend'), E = sc.end;
    // the sign's sweep: per letter 0-6 an offset (u16, from the table's start) of: runs (u8), per run along a row: BG2
    // map cell (u16), n (u8), n × hot (u16), n × at rest (u16)
    const parts = E.sw.map(l => { const runs = []; for (const [c, h, a] of l.sort((p, q) => p[0] - q[0])) { const r = runs[runs.length - 1]; if (r && r.c + r.h.length === c && (c >> 5) === (r.c >> 5)) { r.h.push(h); r.a.push(a); } else runs.push({ c, h: [h], a: [a] }); }
      return Buffer.concat([Buffer.from([runs.length]), ...runs.map(r => { const b = Buffer.alloc(3 + r.h.length * 4); b.writeUInt16LE(r.c, 0); b[2] = r.h.length; r.h.forEach((v, i) => b.writeUInt16LE(v, 3 + i * 2)); r.a.forEach((v, i) => b.writeUInt16LE(v, 3 + r.h.length * 2 + i * 2)); return b; })]); });
    const sw = Buffer.alloc(14); let o = 14; parts.forEach((b, i) => { sw.writeUInt16LE(o, i * 2); o += b.length; });
    rom.sym('ST_END_SW', rom.put(Buffer.concat([sw, ...parts])));
    // the bulbs: n (u8), n × (CGRAM index u8, kind u8: class × 2 + centre), then per chase phase 0-2 per kind its colour (u16)
    const bb = Buffer.alloc(1 + E.bulb.length * 2 + 3 * 6 * 2); bb[0] = E.bulb.length; E.bulb.forEach(([a, m], i) => { bb[1 + i * 2] = a; bb[2 + i * 2] = m; });
    for (let ph = 0; ph < 3; ph++) for (let m = 0; m < 6; m++) bb.writeUInt16LE(K15(bulbCol(m, ph)), 1 + E.bulb.length * 2 + (ph * 6 + m) * 2);
    rom.sym('ST_END_BULB', rom.put(bb)); rom.sym('ST_END_BULBN', E.bulb.length);
    rom.sym('ST_END_CG0', Math.min(...E.bulb.map(q => q[0]))); rom.sym('ST_END_CG1', Math.max(...E.bulb.map(q => q[0])));   // (the colours the ROM sends again: CGRAM CG0-CG1)
    // the score's digits (BG2 entries) and the ticket's x on screen for t 60-76 (game.js: K.back(K.k(t, 60, 76)))
    const dg = Buffer.alloc(20); E.dig.forEach((e, i) => dg.writeUInt16LE(e, i * 2)); rom.sym('ST_END_DIG', rom.put(dg));
    const back = (k) => { const q = 1.9; k -= 1; return 1 + k * k * ((q + 1) * k + q); };
    const tx = Buffer.alloc(17 * 2); for (let t = 60; t <= 76; t++) tx.writeInt16LE(Math.round(62 + (1 - back((t - 60) / 16)) * 260) - sc.sx, (t - 60) * 2);
    rom.sym('ST_END_TKX', rom.put(tx));
    rom.sym('END_L0', END_L0); rom.sym('END_P', END_P); rom.sym('END_NF', sc.cap.T);
    const fw = fireworks(rom, sc); stat.fireworks = fw; }
  stat.frames = G.frames.length; stat.shapes = G.shapes.size; stat.recBytes = G.frames.reduce((a, b) => a + b.length, 0);
  return { W, scenes, stat };
}

// the beam's lines as the window takes them (one colour a line): the part of a line at least 0.3 of its brightest
// (beam.js shapeOf takes all ≥ 5 / 255: the long story beams' faint edges made them read much wider than the browser's)
function shapeRel(rows) {
  return BM.shapeOf(rows.map(([dy, px]) => { const m = Math.max(0, ...px.map(p => (p[1] + p[2]) / 2)); return [dy, px.filter(p => (p[1] + p[2]) / 2 >= m * 0.3)]; }));
}
// ---- THE END's fireworks (game.js drawTheEnd: 5 bursts), drawn by the ROM as sprites from pictures made here: a burst's
// look at a phase is symmetric (left / right, up / down) about its centre's pixel, so one quarter is kept (the bottom
// right, its row and column 0 on the centre's) and shown 4 times flipped; its parts in palette indices 1 the burst's
// colour, 2 '9', 3 'D' (the burst's OBJ palette 3 + i: 4 'm' the rocket). The rings drop together (k² × 10).
//   ST_FW_ST   per look a 3-byte pointer: n (u8) pieces, n × (dx u8, dy u8: the piece's corner from the centre, 24-bit
//              its 128 bytes)
//   ST_FW_B    per burst i a 3-byte pointer: per phase ph 12 .. per − 1: the look (u8; bit 7: hidden on odd frames), the drop (u8)
//   ST_FW_IN   per burst: per (u16), ph at t 0, (i × 67 + cyc × 113) mod 272, (i × 29 + cyc × 41) mod 80, colour index at t 0 (u16)
//   ST_FW_COL  the 5 colours (u16)
const FW_NMI = 2 * (E_COST + 512 * B_COST);   // (the movie leaves room for two bursts' pieces a frame)
function fireworks(rom, sc) {
  const out = (k) => 1 - (1 - k) ** 3, looks = new Map(), lookList = [];
  const lookOf = (k) => {
    const r0 = 4 + out(k) * 22, rad = r0 < 14 ? Math.round(r0) : Math.round(r0 / 2) * 2, Q = 32, px = new Array(Q * Q).fill(0);   // (the radius in whole pixels, by 2 past 14: fewer looks)
    const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < Q && y < Q) px[y * Q + x] = v; };
    // the quarter's share of a symmetric dot of w × w at offset (ox, oy) (a dot on an axis is w × 1 there)
    const dot = (a, d, w, v) => { const ox = Math.round(Math.abs(Math.cos(a)) * d), oy = Math.round(Math.abs(Math.sin(a)) * d);
      for (let i = 0; i < (ox ? w : 1); i++) for (let j = 0; j < (oy ? w : 1); j++) put(ox + i, oy + j, v); };
    for (let a = 0; a <= 5; a++) { const an = a * Math.PI / 10;
      dot(an, rad, 2, k < 0.5 ? 1 : (a & 1 ? 1 : 2));
      dot(an, rad * 0.78, 1, k < 0.4 ? 3 : 1);
      if (k < 0.5) dot(an, rad * 0.5, 1, 3); }
    if (k < 0.15) { const r = Math.round(3 - k * 18); for (let y = 0; y <= 3; y++) for (let x = 0; x <= 3; x++) if (x * x + y * y <= r * r) put(x, y, 3); }
    const key = px.join('');
    if (!looks.has(key)) {
      const pcs = [];
      for (const [dx, dy] of [[0, 0], [16, 0], [0, 16], [16, 16]]) { const ix = new Array(256); let any = false; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = px[(dy + y) * Q + dx + x]; ix[y * 16 + x] = v; if (v) any = true; }
        if (any) pcs.push([dx, dy, rom.put(Buffer.concat([S.tile4(ix, 16, 0, 0), S.tile4(ix, 16, 8, 0), S.tile4(ix, 16, 0, 8), S.tile4(ix, 16, 8, 8)]))]); }
      if (pcs.length > 4) throw new Error('fireworks: pieces');
      const b = Buffer.alloc(1 + pcs.length * 5); b[0] = pcs.length; pcs.forEach(([dx, dy, a], i) => { b[1 + i * 5] = dx; b[2 + i * 5] = dy; b.writeUIntLE(a, 3 + i * 5, 3); });
      looks.set(key, lookList.length); lookList.push(b);
    }
    return looks.get(key);
  };
  const bt = Buffer.alloc(15), inT = Buffer.alloc(5 * 10);
  for (let i = 0; i < 5; i++) {
    const per = 70 + i * 9, tb = Buffer.alloc((per - 12) * 2);
    for (let ph = 12; ph < per; ph++) { const k = (ph - 12) / (per - 12); tb[(ph - 12) * 2] = lookOf(k) | (k > 0.85 ? 0x80 : 0); tb[(ph - 12) * 2 + 1] = Math.round(k * k * 10); }
    bt.writeUIntLE(rom.put(tb), i * 3, 3);
    const u = i * 23, cyc = Math.floor(u / per);
    inT.writeUInt16LE(per, i * 10); inT.writeUInt16LE(u % per, i * 10 + 2);
    inT.writeInt16LE((i * 67 + cyc * 113) % 272, i * 10 + 4); inT.writeInt16LE((i * 29 + cyc * 41) % 80, i * 10 + 6);   // (x = 24 + that − 32, y = 22 + that − 8 on screen) inT.writeUInt16LE((i + cyc) % 5, i * 10 + 8);
  }
  const st = Buffer.alloc(lookList.length * 3); lookList.forEach((b, i) => st.writeUIntLE(rom.put(b), i * 3, 3));
  rom.sym('ST_FW_ST', rom.put(st)); rom.sym('ST_FW_B', rom.put(bt)); rom.sym('ST_FW_IN', rom.put(inT));
  const col = Buffer.alloc(10); [...'lpxCw'].forEach((k, i) => col.writeUInt16LE(K15(k), i * 2)); rom.sym('ST_FW_COL', rom.put(col));
  // the fireworks' palettes (OBJ 3-7: 1 the colour (set by the ROM), 2 '9', 3 'D', 4 'm') and the rocket's tile (OBJ tile 16: 1 × 3 of 4)
  { const ix = new Array(64).fill(0); for (let y = 0; y < 3; y++) ix[y * 8] = 4; rom.sym('ST_FW_ROCK', rom.put(S.tile4(ix, 8, 0, 0))); }
  return { looks: lookList.length, pieces: lookList.reduce((a, b) => a + b[0], 0) };
}
// ---- a scene's movie: its sprites in 127 slots, records ----
function encodeMovie(sc, G, rom, W, stat) {
  const cap = sc.cap, T = sc.T, sx = sc.sx, sy = sc.sy;
  const objs = Object.entries(cap.groups).filter(([, g]) => g.kind === 'obj').map(([n]) => n).reverse();
  const m = S.build({ cap, T, order: objs, sx, sy, skip: Object.keys(cap.groups).filter(n => cap.groups[n].kind === 'bg') });
  const sets = [...m.pieces.values()].map(e => e.set).filter(s => s.size); sets.push(new Set(['2', '1', 'm']));
  const END = sc.name === 'theend', NPAL = END ? 3 : 8, NSLOT = END ? END_SLOTS : SLOTS;   // (THE END: OBJ palettes 3-7 and slots 108-127 are the fireworks')
  const objPals = S.solvePals(sets, NPAL, true); S.expand(m, objPals);
  sc.objPals = objPals;
  objPals.forEach((pl, i) => pl.forEach((k, j) => sc.cg.writeUInt16LE(K15(k), (128 + i * 16 + j + 1) * 2)));
  if (END) for (let p = 3; p < 8; p++) ['l', '9', 'D', 'm'].forEach((k, j) => sc.cg.writeUInt16LE(K15(k), (128 + p * 16 + j + 1) * 2));   // (the fireworks' palettes: the ROM sets colour 1)
  sc.gonPal = S.palOf(objPals, new Set(['2', '1', 'm']));
  // the fixed work a frame (NMI): the wheel's next step (a share each frame), the text's rows, the front's runs
  const fixed = new Array(T).fill(0);
  for (let t = 0; t < T; t++) {
    if (sc.ferris >= 0) fixed[t] += 2 * E_COST + 600 * B_COST;
    for (const r of sc.bgRuns[t]) fixed[t] += E_COST + r.v.length * 2 * B_COST;
    if (sc.txtChange) { const k = Math.floor(t / 2), k0 = t ? Math.floor((t - 1) / 2) : 0; for (let j = k0 + 1; j <= Math.min(k, sc.txtChange.length); j++) fixed[t] += sc.txtChange[j - 1] * (E_COST + 64 * B_COST); }
    if (sc.name === 'title' && t % 32 === 0) fixed[t] += E_COST + 64 * B_COST;
  }
  const need = m.sprAt.map(l => new Set(l.map(e => e[2].id)));
  const cost = () => 2 * E_COST + 128 * B_COST;
  const budget = (t) => t <= 0 ? 1e9 : Math.max(0, NMI_LIM - fixed[t] - (END ? FW_NMI : 0));
  let J;
  for (let k = 0; ; k++) {
    J = S.allocate(need, NSLOT, cost, budget, 0, LOOK);
    if (!J.miss.length || k > 80) break;
    // (a picture not in time: shown as the frame before's)
    const bad = new Map(); for (const [t, id] of J.miss) { if (t < 1) continue; if (!bad.has(t)) bad.set(t, new Set()); for (const e of m.sprAt[t]) if (e[2].id === id) bad.get(t).add(e[5]); }
    for (const [t, gs] of [...bad].sort((p, q) => p[0] - q[0])) { const keep = m.sprAt[t].filter(e => !gs.has(e[5])), old = m.sprAt[t - 1].filter(e => gs.has(e[5]));
      const at = m.sprAt[t].findIndex(e => gs.has(e[5])); m.sprAt[t] = [...keep.slice(0, at), ...old, ...keep.slice(at)]; need[t] = new Set(m.sprAt[t].map(e => e[2].id)); }
  }
  if (J.miss.length) throw new Error(sc.name + ': sprites not in VRAM in time: ' + J.miss.length);
  const pcAddr = new Map();
  const pieceBuf = (px, p) => { const ix = px.map(k => k ? objPals[p].indexOf(k) + 1 : 0); return Buffer.concat([S.tile4(ix, 16, 0, 0), S.tile4(ix, 16, 8, 0), S.tile4(ix, 16, 0, 8), S.tile4(ix, 16, 8, 8)]); };
  const palOfPiece = new Map(); for (const l of m.sprAt) for (const [, , pc, , pi] of l) palOfPiece.set(pc.id, [pc, pi]);
  for (const [id, [pc, pi]] of palOfPiece) pcAddr.set(id, rom.put(pieceBuf(pc.px, pi)));
  // the beam: shapes by (aim in 0.02 rad, length, half angle, lamp)
  const beam = cap.rec.storyBeam.map((f, t) => { if (!f.length) return null; const [ox, oy, a0, len, h, lv] = f[0]; const a = Math.round(a0 / 0.02) * 0.02, Lr = Math.round(len), key = [a.toFixed(2), Lr, h, Math.round(oy) - sy].join('|');
    if (!G.shapes.has(key)) G.shapes.set(key, { n: G.shapes.size, buf: BM.encodeShape(shapeRel(BM.fieldLH(a, Lr, h * 0.8, false)).filter(([dy]) => { const y = Math.round(oy) - sy + dy; return y >= 0 && y < BOX_ROW * 8; })) });
    return { n: G.shapes.get(key).n, x: Math.round(ox) - sx, y: Math.round(oy) - sy, m: Math.min(255, Math.round(32 * lv / 7 * (0.97 + 0.03 * Math.sin(t * 0.23)))) }; });
  sc.frame0 = G.frames.length;
  let prevObjs = [];
  let nmiMax = 0;
  for (let t = 0; t < T; t++) {
    const ups = J.ups[t].map(([pid, sl]) => [sl + 1, pcAddr.get(pid)]);
    const list = [];
    for (const [x, y, pc, pr, pi] of m.sprAt[t]) { if (y <= -16 || y >= 224 || x <= -16 || x >= 256) continue; list.push([x, y & 255, sprTile(J.where[t].get(pc.id) + 1) | (pi << 9) | (pr << 12)]); }
    const ops = []; { let i = 0; while (i < list.length) { const same = (j) => prevObjs[j] && prevObjs[j][0] === list[j][0] && prevObjs[j][1] === list[j][1] && prevObjs[j][2] === list[j][2];
      let n = 0; while (i + n < list.length && same(i + n) && n < 127) n++; if (n) { ops.push(Buffer.from([0x80 | n])); i += n; continue; }
      while (i + n < list.length && !same(i + n) && n < 127) n++; const nb = Buffer.alloc(1 + n * 5); nb[0] = n; for (let k = 0; k < n; k++) { const [x, y, v] = list[i + k]; nb.writeInt16LE(x, 1 + k * 5); nb[3 + k * 5] = y; nb.writeUInt16LE(v, 4 + k * 5); } ops.push(nb); i += n; } }
    prevObjs = list;
    if (list.length > 110) throw new Error(sc.name + ': sprites ' + list.length + ' at ' + t);
    const runs = sc.bgRuns[t].map(r => { const q = Buffer.alloc(3 + r.v.length * 2); q.writeUInt16LE(r.c, 0); q[2] = r.v.length; r.v.forEach((v, i) => q.writeUInt16LE(v, 3 + i * 2)); return q; });
    const bm = beam[t];
    const hd = Buffer.alloc(11); hd[0] = ups.length; hd[1] = runs.length; hd[2] = list.length; hd[3] = 0; hd.writeUInt16LE(bm ? bm.n : 0xFFFF, 4); hd[6] = bm ? bm.m : 0;
    if (bm) { hd.writeInt16LE(bm.x, 7); hd.writeInt16LE(bm.y, 9); }
    const ub = Buffer.alloc(ups.length * 4); ups.forEach(([sl, a], i) => { ub[i * 4] = sl; ub.writeUIntLE(a, i * 4 + 1, 3); });
    G.frames.push(Buffer.concat([hd, ub, ...runs, ...ops]));
    if (t) nmiMax = Math.max(nmiMax, fixed[t] + ups.length * cost());
    if (t && ups.length * 2 + runs.length + 12 > 120) throw new Error(sc.name + ': VRAM queue at ' + t + ': ' + (ups.length * 2 + runs.length));
  }
  stat[sc.name] = { T, pieces: palOfPiece.size, objPals: objPals.map(p => p.length).join(','), nmiMax: (nmiMax / 1000).toFixed(1) };
}
module.exports = { encode, build };
if (require.main === module) { let n = 0; const seen = new Set(), by = {}; const dry = { put: (b) => { const k = b.toString('base64'); if (!seen.has(k)) { seen.add(k); n += b.length; const st = new Error().stack.split('\n')[2].match(/story\.js:(\d+)/); const l = st ? st[1] : '?'; by[l] = (by[l] || 0) + b.length; } return 0x8000; }, sym: () => {} }; const r = encode(dry); for (const sc of r.scenes) console.log(sc.name, 'BG3', sc.bg3.n, 'BG', sc.bg.n, 'dyn', sc.bg.dynFirst, sc.bg.dynN, 'pals4', sc.pals4.map(p => p.length).join(','), 'bg3pals', sc.bg3.pals.map(p => p.length).join(',')); console.log(JSON.stringify(r.stat)); console.log('bytes', n, JSON.stringify(by)); }
