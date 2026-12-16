// GHOST TRAIN (SFC): build the data banks from what tools/extract.js took out of the browser game.
//   node tools/pack.js            -> build/data.bin (banks $84 on) and build/data.inc (addresses for the code)
// Per stage: the layers (tools/layers.js) as streamed columns, the palettes, the backdrop line colours, and the course.
const fs = require('fs'), path = require('path');
const C = require('./conv'), L = require('./layers'), { Rom, w16, w24 } = require('./rom');
const { course } = require('./course'), SP = require('./sprpack'), BM = require('./beam');
const B = path.join(__dirname, '../build');
const TALLY = JSON.parse(fs.readFileSync(path.join(B, 'cards/tally.json'))), TKMAX = TALLY.tkMax;   // (tools/extract-tally.js)
const rom = new Rom(0x84);
const only = process.argv[2] != null ? [+process.argv[2]] : null;

// a layer → descriptor + tiles + attr + columns in ROM; attr(palette index) gives the map entry's high byte
function putLayer(name, lay, bpp, attrOf) {
  const tiles = lay.tiles.bytes();
  const tAddr = rom.putBig(tiles);
  const attr = Buffer.from(lay.tiles.tiles.map((_, i) => attrOf(lay.tpal[i] || 0)));
  const aAddr = rom.put(attr.length ? attr : Buffer.alloc(1));
  const colAddr = lay.cols.map(col => {
    const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length;
    col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); });
    return rom.put(b);
  });
  const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
  const d = Buffer.alloc(18);
  d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2);
  w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(lay.tiles.tiles.length, 16);
  const a = rom.put(d); rom.sym(name, a);
  return a;
}
// --- the set pieces a ride passes (browser scenery.js; tools/extract-scenery.js): on a stage with them the mid strip
// (BG2) is one long strip, the 640-px picture repeated, with the pieces baked in where the camera meets them (they cross
// at the mid's 0.35, not their own speed; a 'stay' piece does not stay). 'far' pieces go under the mid's picture, 'mid'
// pieces over it; their alpha (the mist) is blended with the sky's colour of the line, or the mid's pixel under it, and
// dithered out where it is thin. A piece goes in only if BG1 + BG2 still leave CONTINUE? / GAME OVER their slots
// (stack 1: 575 slots, 184 for the scenes) at every camera place, after merging alike tiles up to MAXE; else it is left out.
const SCN = fs.existsSync(path.join(L.ART, 'scenery.json')) ? JSON.parse(fs.readFileSync(path.join(L.ART, 'scenery.json'))) : null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ST1 = 575, SC_NEED = 184 + 8, MAXE = +(process.env.SCN_MAXE || 64 * 3 * 18 * 18);
function sceneryMid(st, th, T, world, mid640, grad) {
  const run = st.bossX || st.goal || 3000;
  const W = Math.ceil(((st.x1 + 64) * 90 / 256 + 264) / 8) * 8;
  const base = { w: W, h: 240, data: Buffer.alloc(W * 240 * 4) };
  for (let y = 0; y < 240; y++) for (let x = 0; x < W; x += 640) mid640.data.copy(base.data, (y * W + x) * 4, y * 640 * 4, (y * 640 + Math.min(640, W - x)) * 4);
  const pics = T.items.map((it, i) => ({ it, im: { w: it.pw, h: it.ph, data: fs.readFileSync(path.join(L.ART, th + '-piece' + i + '.rgba')) },
    // (its left in the strip: square in the middle of the SFC's view (cart at 64, not the browser's 100) when cam = at × run − 60)
    x: 124 - it.w / 2 - it.ed + Math.floor((it.at * run - 24) * 90 / 256) }));
  const make = (on) => {
    const im = { w: W, h: 240, data: Buffer.from(base.data) };
    for (const { it, im: p, x: X0 } of pics.filter((_, i) => on.includes(i))) for (let py = 0; py < p.h; py++) for (let px = 0; px < p.w; px++) {
      const po = (py * p.w + px) * 4, a = p.data[po + 3] / 255; if (!a) continue;
      const X = X0 + px, Y = it.y + py; if (X < 0 || X >= W) continue;
      const o = (Y * W + X) * 4, m = im.data[o + 3] >= 128;
      if (T.layer === 'far' && m) continue;
      const u = m ? [im.data[o], im.data[o + 1], im.data[o + 2]] : C.rgbOf(grad[Math.min(239, Y)]);
      if (!m && a < 0.12 + 0.55 * BAYER[(Y & 3) * 4 + (X & 3)] / 16) continue;
      const k = Math.min(1, a * 1.25);
      for (let c = 0; c < 3; c++) im.data[o + c] = Math.round(p.data[po + c] * k + u[c] * (1 - k));
      im.data[o + 3] = 255;
    }
    return im;
  };
  // BG1 + BG2 slots from stack 1 per camera place (BG1 has 255 of its own)
  const winU = (cols, j) => { const u = new Set(); for (let k = j; k < j + 34 && k < cols.length; k++) for (const e of cols[k]) u.add(e[1]); return u.size; };
  const wU = world.cols.map((_, j) => Math.max(0, winU(world.cols, j) - 255));
  const need = (cols) => { const mU = new Map(); let mx = 0;
    for (let c = Math.max(0, st.X0 + 36); c <= st.x1; c += 8) { const j = ((c * 90) >> 8) >> 3, wj = (c - st.X0) >> 3; if (!mU.has(j)) mU.set(j, winU(cols, j)); mx = Math.max(mx, (wU[Math.min(wU.length - 1, Math.max(0, wj))] || 0) + mU.get(j)); }
    return mx; };
  // (4 palettes, 3-6: BG palette 7 is the stage card's caption gold and the tally's)
  const cut = (im) => L.cutLayer(im, { bpp: 4, npal: 4, ncol: 15 });
  const cap = ST1 - SC_NEED;
  let lay = cut(make([])), on = [];
  const n0 = need(lay.cols);
  for (let i = 0; i < pics.length; i++) {
    const tryOn = [...on, i], t = cut(make(tryOn));
    const r = need(t.cols) <= cap ? 0 : L.reduceTiles(t, (cols) => need(cols) <= cap, 4, MAXE);
    console.log('  piece', i, r < 0 ? 'left out' : 'in' + (r ? ' (' + r + ' tiles merged)' : ''));
    if (r >= 0) { on = tryOn; lay = t; }
  }
  if (process.env.SCN_DUMP) {   // (a look at the strip as the SFC will show it: build/art/<theme>-long.rgba, W × 240)
    const out = Buffer.alloc(W * 240 * 4);
    lay.cols.forEach((col, cx) => { for (const [cy, n, h, v] of col) { const b = lay.tiles.tiles[n], pal = lay.pals[lay.tpal[n] || 0];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let q = 0; for (let k = 0; k < 4; k++) q |= ((b[(k >> 1) * 16 + y * 2 + (k & 1)] >> (7 - x)) & 1) << k; if (!q) continue;
        const X = cx * 8 + (h ? 7 - x : x), Y = cy * 8 + (v ? 7 - y : y), rgb = C.rgbOf(pal[q - 1]), o = (Y * W + X) * 4; out[o] = rgb[0]; out[o + 1] = rgb[1]; out[o + 2] = rgb[2]; out[o + 3] = 255; } } });
    fs.writeFileSync(path.join(L.ART, th + '-long.rgba'), out); fs.writeFileSync(path.join(L.ART, th + '-long.json'), JSON.stringify({ W, xs: pics.map(p => p.x), ws: pics.map(p => p.it.pw), on })); }
  console.log('  scenery: stack 1 at most', n0, '→', need(lay.cols), 'of', cap, 'pieces', on.join(',') || '-');
  return on.length ? lay : null;
}
const palBuf = (pals, n) => Buffer.concat(pals.map(p => { const b = Buffer.alloc(n * 2); p.forEach((c, i) => b.writeUInt16LE(c, (i + 1) * 2)); return b; }));

const list = only || [...Array(16).keys()];
const stageHdr = [];
for (const s of list) {
  const st = JSON.parse(fs.readFileSync(path.join(L.ART, 'stage' + s + '.json')));
  const th = st.theme, P = 'S' + s + '_';
  // --- world (BG1): one palette, CGRAM palette 2
  const world = L.cutLayer(L.readImg('world' + s, st.world.w, st.world.h), { bpp: 4, npal: 1, ncol: 15 });
  const H = {}; H.world = putLayer(P + 'WORLD', world, 4, () => 2 << 2);
  // --- mid (BG2): palettes 3-7
  // a theme with no mid strip shows its far strip on BG2 instead (4bpp: the hall's mirrors, the big top's stands)
  let mid = L.cutLayer(L.readImg(th + '-mid', 640, 240), { bpp: 4, npal: 5, ncol: 15 });
  const farMid = mid.tiles.tiles.length === 0;
  if (farMid) mid = L.cutLayer(L.readImg(th + '-far', 640, 240), { bpp: 4, npal: 5, ncol: 15 });
  let longMid = false;
  if (!farMid && SCN && SCN.themes[th]) { const r = sceneryMid(st, th, SCN.themes[th], world, L.readImg(th + '-mid', 640, 240), L.splitSky(L.readImg(th + '-sky', 320, 240)).grad); if (r) { mid = r; longMid = true; } }
  H.mid = putLayer(P + 'MID', mid, 4, (p) => (3 + p) << 2);
  // --- sky + far (BG3, 2bpp): the backdrop takes the sky's bands; the top of the sky stays put, the far strip scrolls
  const sky = L.splitSky(L.readImg(th + '-sky', 320, 240));
  const far = L.readImg(th + '-far', 640, 240);
  const SKYROWS = 12, F0 = 10;                          // sky region: map rows 0-11; far region: strip rows 10-29
  const comp = { w: 640, h: 240, data: Buffer.alloc(640 * 240 * 4) };
  for (let y = 0; y < 240; y++) for (let x = 0; x < 640; x++) {
    const o = (y * 640 + x) * 4;
    if (!farMid && far.data[o + 3] >= 128) { far.data.copy(comp.data, o, o, o + 4); continue; }
    const sy = y - 14; if (sy < 0 || sy >= 240) continue;
    const so = (sy * 320 + (x % 320)) * 4; if (sky.rest.data[so + 3] >= 128) sky.rest.data.copy(comp.data, o, so, so + 4);
  }
  const farCut = { w: 640, h: (30 - F0) * 8, data: comp.data.subarray(F0 * 640 * 32 * 0 + F0 * 8 * 640 * 4) };
  const skyTop = { w: 256, h: SKYROWS * 8, data: Buffer.alloc(256 * SKYROWS * 8 * 4) };
  for (let y = 0; y < SKYROWS * 8; y++) sky.rest.data.copy(skyTop.data, y * 256 * 4, (y * 320 + 32) * 4, (y * 320 + 288) * 4);
  // both share BG3's six palettes: cut them together so the palettes are shared
  const both = { w: 640 + 256, h: Math.max(farCut.h, skyTop.h), data: null };
  both.data = Buffer.alloc(both.w * both.h * 4);
  for (let y = 0; y < farCut.h; y++) farCut.data.copy(both.data, y * both.w * 4, y * 640 * 4, (y + 1) * 640 * 4);
  for (let y = 0; y < skyTop.h; y++) skyTop.data.copy(both.data, (y * both.w + 640) * 4, y * 256 * 4, (y + 1) * 256 * 4);
  const bg3 = L.cutLayer(both, { bpp: 2, npal: 6, ncol: 3 });
  // far and sky share BG3's slots 1-415 (416-511 are the HUD's): the sky stays in whole, the far strip a window of
  // 34 columns at a time; a theme with too many tiles (clouds, stars) has its most alike tiles merged
  const BG3_SLOTS = 415, winMax = (cols, w, cyc) => { let m = 0; const n = cols.length; for (let c = 0; c < (cyc ? n : Math.max(1, n - w)); c++) { const u = new Set(); for (let k = 0; k < w; k++) { const cc = cyc ? (c + k) % n : c + k; if (cc < n) for (const e of cols[cc]) u.add(e[1]); } m = Math.max(m, u.size); } return m; };
  const bg3Fits = (cols) => { const sk = new Set(); for (const c of cols.slice(80, 112)) for (const e of c) sk.add(e[1]); const fw = winMax(cols.slice(0, 80), 34, true); let both = 0; for (let c = 0; c < 80; c++) { const u = new Set(sk); for (let k = 0; k < 34; k++) for (const e of cols[(c + k) % 80]) u.add(e[1]); both = Math.max(both, u.size); } return both <= BG3_SLOTS; };
  const nm = L.reduceTiles(bg3, bg3Fits, 2); if (nm) console.log('  bg3: merged', nm, 'tiles to fit');
  const farL = Object.assign({}, bg3, { cols: bg3.cols.slice(0, 80) });
  const skyL = Object.assign({}, bg3, { cols: bg3.cols.slice(80, 112) });
  // one tile set for both: descriptors point at the same tiles (the sky's 32 columns are a second descriptor)
  const tAddr = rom.putBig(bg3.tiles.bytes());
  const attr = Buffer.from(bg3.tiles.tiles.map((_, i) => (bg3.tpal[i] || 0) << 2));
  const aAddr = rom.put(attr);
  for (const [nm, lay] of [['FAR', farL], ['SKY', skyL]]) {
    const colAddr = lay.cols.map(col => { const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length; col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); }); return rom.put(b); });
    const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
    const d = Buffer.alloc(18); d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2); w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(bg3.tiles.tiles.length, 16);
    rom.sym(P + nm, H[nm.toLowerCase()] = rom.put(d));
  }
  // --- palettes: CGRAM 0-31 (BG3: 6 palettes of 3 + 2 for the HUD), 32-47 world, 48-127 mid
  const cg = Buffer.alloc(256);
  palBuf(bg3.pals.slice(0, 6), 4).copy(cg, 0);
  palBuf(world.pals, 16).copy(cg, 64);
  palBuf(mid.pals, 16).copy(cg, 96);
  rom.sym(P + 'PAL', H.pal = rom.put(cg));
  // --- backdrop colours, one per sky row (240)
  // as HDMA data for the backdrop (CGADD 0, 0, colour): black, the HUD's separator ('2'), then the 240 sky rows
  const gb = Buffer.alloc(8 + 240 * 4 + 4); gb.writeUInt16LE(C.c15(...SP.PAL['2']), 6); gb.writeUInt16LE(C.c15(...SP.PAL['1']), 8 + 240 * 4 + 2);  // + the stage card's caption band ('1')
  sky.grad.forEach((c, i) => gb.writeUInt16LE(c, 8 + i * 4 + 2));
  rom.sym(P + 'GRAD', H.grad = rom.put(gb));
  // --- the course
  const co = course(st, b => rom.put(b));
  for (const k of ['rails', 'spawns', 'cps', 'items', 'waves']) H[k] = rom.put(co[k]);
  // --- the stage header (claude/sfc-ghost-spec.md §4): 24-bit pointers, then numbers
  const hd = Buffer.alloc(64), PTRS = ['world', 'mid', 'far', 'sky', 'pal', 'grad', 'rails', 'spawns', 'cps', 'items', 'waves'];
  PTRS.forEach((k, i) => hd.writeUIntLE(H[k], i * 3, 3));
  const n16 = (v, o) => hd.writeUInt16LE(Math.round(v) & 0xFFFF, o);
  n16(st.X0, 33); n16(st.H, 35); n16(st.goal || 0, 37); n16(st.x1, 39);
  n16(st.cruise * 256, 41); n16(st.fast * 256, 43); n16(st.slow * 256, 45);
  const KM = require('./course').KINDS; let km = 0; for (const w of st.waves) if (KM[w[1]] < 9) km |= 1 << KM[w[1]];
  n16(km, 55);
  { const nb = Buffer.from(st.name + '\0', 'latin1'); hd.writeUIntLE(rom.put(nb), 57, 3); } n16(st.par || 0, 60); n16(TKMAX[s] || 0, 62);
  n16(st.total || 0, 47); n16((st.dark ? 1 : 0) | (st.boss ? 2 : 0) | (farMid ? 4 : 0) | (longMid ? 8 : 0) | ((['ring', 'clock', 'storm', 'manor'].indexOf(st.boss) + 1) << 4), 49); n16(st.bossX || 0, 51); n16(st.lap || 0, 53);
  stageHdr[s] = rom.put(hd); rom.sym(P + 'HDR', stageHdr[s]);
  rom.sym(P + 'WORLDX0', st.X0 & 0xFFFF);
  rom.sym(P + 'WORLDTILES', world.tiles.tiles.length);
  rom.sym(P + 'MIDTILES', mid.tiles.tiles.length);
  rom.sym(P + 'BG3TILES', bg3.tiles.tiles.length);
  const skyU = new Set(); for (const c of skyL.cols) for (const e of c) skyU.add(e[1]);
  console.log('  window: world', winMax(world.cols, 34, false), 'mid', winMax(mid.cols, 34, !longMid), 'far', winMax(farL.cols, 34, true), 'sky', skyU.size);
  console.log('stage', s, th, 'world', world.tiles.tiles.length, 'mid', mid.tiles.tiles.length, 'bg3', bg3.tiles.tiles.length, 'pal', world.pals.length, mid.pals.length, bg3.pals.length);
}
// the stage table
const tb = Buffer.alloc(16 * 3); stageHdr.forEach((a, i) => tb.writeUIntLE(a || stageHdr[list[0]], i * 3, 3)); rom.sym('STAGES', rom.put(tb));
// --- sprites: per group a palette block (16 colours × palettes) and a frame pointer table (3 bytes a frame)
let stellaPals = null;
for (const g of ['stella', 'cart', 'arm', 'ghosts']) {
  const r = SP.packGroup(SP.load(g)), G = g.toUpperCase();
  if (g === 'stella') stellaPals = r.palKeys;
  const pb = Buffer.alloc(32 * r.pal.length); r.pal.forEach((p, i) => p.forEach((c, j) => pb.writeUInt16LE(c, i * 32 + (j + 1) * 2)));
  rom.sym('SPR_' + G + '_PAL', rom.put(pb));
  const fa = r.frames.map(f => rom.put(f));
  rom.sym('SPR_' + G, rom.put(Buffer.concat(fa.map(w24))));
  console.log('sprites', g, r.frames.length, 'frames, palettes', r.pal.length, 'max pieces', r.maxPieces);
}
// --- tables for the code: the cart's lean (rail slope → frame), in the air (|vy|/vx × 64 → frame), the shoulder
const angS = Buffer.alloc(201); for (let i = -100; i <= 100; i++) angS.writeInt8(Math.round(Math.atan(i * 4 / 256) / 0.09), i + 100);
rom.sym('TAB_ANGS', rom.put(angS));
const angA = Buffer.alloc(128); for (let i = 0; i < 128; i++) angA.writeInt8(Math.round(Math.min(0.5, Math.atan(i / 64) * 0.6) / 0.09), i);
rom.sym('TAB_ANGA', rom.put(angA));
const arm = Buffer.alloc(23 * 2); for (let k = -11; k <= 11; k++) { const a = k * 0.09, c = Math.cos(a), s = Math.sin(a); arm.writeInt8(Math.round(2 * c + 8 * s), (k + 11) * 2); arm.writeInt8(Math.round(2 * s - 8 * c) - 7, (k + 11) * 2 + 1); }
rom.sym('TAB_ARM', rom.put(arm));
// --- the flashlight: its shapes (tools/beam.js), the lamp's place per aim step, the flicker
const bsh = BM.shapes().map(b => rom.put(b));
rom.sym('BEAM_IDX', rom.put(Buffer.concat(bsh.map(w24))));
const lamp = Buffer.alloc(BM.NAIM * 2); for (let i = 0; i < BM.NAIM; i++) { const a = BM.A0 + i * BM.DA; lamp.writeInt8(Math.round(3 + Math.cos(a) * 10), i * 2); lamp.writeInt8(Math.round(-18 + Math.sin(a) * 10), i * 2 + 1); }
rom.sym('TAB_LAMP', rom.put(lamp));
const fl = Buffer.alloc(256); for (let f = 0; f < 256; f++) fl[f] = Math.round(32 * (0.96 + 0.03 * Math.sin(f * 0.23) * Math.sin(f * 0.071 + 1) + 0.015 * Math.sin(f * 1.7)));
rom.sym('TAB_FLICK', rom.put(fl));
// the game palette as constants C_<key> (15-bit)
for (const k in SP.PAL) rom.sym('C_' + k, C.c15(...SP.PAL[k]));
// the arcade font (core.js G7, 7×7 in an 8×8 cell): glyph g = ASCII 32-95 → 0-63, then 64 ★, 65 the clock, 66 a ghost,
// 67 ♥, 68 ↑, 69 ↓; 8 bytes a glyph, a row a byte (bit 7 = the left column)
{ const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8'), G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);
  const ICON = { 65: '.#####.#..#..##..#..##..##.##.....##.....#.#####.', 66: '.#####.##.#.#.#######################.#.#.#' };
  const f = Buffer.alloc(70 * 8);
  for (let gi = 0; gi < 70; gi++) {
    const ch = gi < 64 ? String.fromCharCode(32 + gi) : { 64: '★', 67: '♥', 68: '↑', 69: '↓' }[gi];
    let bits = ICON[gi] || (ch && G7[ch]); if (gi === 66) bits = '.#####.' + '#######' + '#.##.##' + '#######' + '#######' + '#######' + '#.#.#.#';
    if (!bits) continue; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (bits[r * 7 + c] === '#') f[gi * 8 + r] |= 0x80 >> c;
  }
  rom.sym('FONT7', rom.put(f)); }
// the small things (tools/misc.js): sprite palettes 6-7, the 8×8 tiles (TL_<name> = tile in MISC_SM), the font's
// maps (TXT_A/B/D: ASCII − 32 → tile, $FF none), the items' frames, the checkpoint's frames (pennant 0-21, plates 22-24)
const MI = require('./misc');
{ const M = MI.build(stellaPals); rom.sym('LIFE_PAL', M.small.lifePal);
  rom.sym('MISC_PAL', rom.put(M.pal));
  rom.sym('MISC_SM', rom.put(Buffer.concat(M.small.tiles))); rom.sym('MISC_SMN', M.small.tiles.length);
  for (const n in M.small.names) rom.sym('TL_' + n.replace(/[^A-Za-z0-9]/g, c => '_' + c.charCodeAt(0)), M.small.names[n]);
  for (const s in M.small.maps) rom.sym('TXT_' + s, rom.put(M.small.maps[s]));
  for (const [nm, r] of [['ITEMS', M.items], ['CP', M.cp]]) { const fa = r.frames.map(f => rom.put(f)); rom.sym('SPR_' + nm, rom.put(Buffer.concat(fa.map(w24)))); console.log('misc', nm, r.frames.length, 'frames, max pieces', r.maxPieces); }
  console.log('small tiles', M.small.tiles.length); }
// the capture ring (game.js drawGhost: n of 24 dots at radius 8 / 9 / 10 / 12, clockwise from the top): a 16×16 piece per
// radius, quadrant (top-right, bottom-right, bottom-left, top-left; its top-left at the ring's centre + RING_O) and fill 1..6
{ const XI = MI.idx7('x');
  const O = [[0, -15], [0, 0], [-15, 0], [-15, -15]], out = [];
  [8, 9, 10, 12].forEach(rr => O.forEach(([ox, oy], q) => { for (let m = 1; m <= 6; m++) {
    const px = new Set(); for (let i = q * 6; i < q * 6 + m; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI * 2, x = Math.round(Math.cos(a) * rr) - ox, y = Math.round(Math.sin(a) * rr) - oy; if (x < 0 || y < 0 || x > 15 || y > 15) throw new Error('ring dot'); px.add(x + ',' + y); }
    const b = Buffer.alloc(128), tile = (x0, y0, o) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (px.has((x0 + x) + ',' + (y0 + y))) for (let bp = 0; bp < 4; bp++) if (XI >> bp & 1) b[o + (bp >> 1) * 16 + y * 2 + (bp & 1)] |= 0x80 >> x; };
    tile(0, 0, 0); tile(8, 0, 32); tile(0, 8, 64); tile(8, 8, 96); out.push(b); } }));
  rom.sym('RING_PCS', rom.put(Buffer.concat(out))); }
// the ghosts' frames (tools/sprites.js 'ghosts': per face 0, 1, lit, caught ×0.75 / 0.5 / 0.3) and their numbers
{ const G = JSON.parse(fs.readFileSync(path.join(B, 'spr/ghosts.json'))).map(f => f.k), t = Buffer.alloc(9 * 6);
  ['sheet', 'pop', 'imp', 'peek', 'bal', 'splash', 'comet', 'frame', 'spider'].forEach((k, i) => { const f = n => G.indexOf(k + n); const f1 = f('1') >= 0 ? f('1') : f('0'); [f('0'), f1, f('_lit'), f('_c0.75'), f('_c0.5'), f('_c0.3')].forEach((v, j) => t[i * 6 + j] = v); });
  rom.sym('TAB_GFR', rom.put(t)); }
// sine × 256, 256 steps a turn (signed words)
// round(sin × 1.5), 256 steps a turn (the items' bob)
{ const b = Buffer.alloc(256); for (let i = 0; i < 256; i++) b.writeInt8(Math.round(Math.sin(i / 256 * Math.PI * 2) * 1.5), i); rom.sym('TAB_BOB', rom.put(b)); }
const sn = Buffer.alloc(512); for (let i = 0; i < 256; i++) sn.writeInt16LE(Math.round(Math.sin(i / 256 * Math.PI * 2) * 256), i * 2);
rom.sym('TAB_SIN', rom.put(sn));
// the beam's edges per shape: cos/sin of aim − half and aim + half (× 127), and the reach (len) in pixels
{ const e = Buffer.alloc(BM.NAIM * BM.NBAT * 6); for (let ai = 0; ai < BM.NAIM; ai++) for (let bl = 0; bl < BM.NBAT; bl++) { const a = BM.A0 + ai * BM.DA, bat = bl * 4, h = (10 + bat * 0.08) * Math.PI / 180, o = (ai * BM.NBAT + bl) * 6;
  e.writeInt8(Math.round(Math.cos(a - h) * 127), o); e.writeInt8(Math.round(Math.sin(a - h) * 127), o + 1); e.writeInt8(Math.round(Math.cos(a + h) * 127), o + 2); e.writeInt8(Math.round(Math.sin(a + h) * 127), o + 3); e.writeUInt16LE(Math.round(40 + bat * 0.9), o + 4); }
  rom.sym('TAB_EDGE', rom.put(e)); }
// the stage cards (tools/extract-cards.js → build/cards, tools/cards.js): a movie per stage, fresh and after a miss
// (that one from the card's frame 60, as the game does), and their pieces (128 bytes each, piece n at bank + n / 256)
{ const CD = require('./cards'), v8 = require('v8'), store = { map: new Map(), blocks: [] }, tab = Buffer.alloc(16 * 2 * 3);
  let nm = 0;
  for (const s of list) for (const again of [0, 1]) {
    const f = path.join(B, 'cards', `intro${s}_${again}.bin`); if (!fs.existsSync(f)) continue;
    const cap = v8.deserialize(fs.readFileSync(f)); delete cap.groups.plate;
    const m = CD.buildIntro(cap, store, { slots: again ? 98 : 106, budget: 18, pre: true, t0: again ? 60 : 0 });
    m.capT = m.cap && cap.q ? CD.captionTiles(cap.q) : null;
    tab.writeUIntLE(rom.put(CD.encode(m)), (s * 2 + again) * 3, 3); nm++;
  }
  rom.sym('CARD_INTRO', rom.put(tab));
  rom.sym('CARD_BLK', store.blocks.length ? rom.putBig(Buffer.concat(store.blocks)) : 0);
  console.log('cards', nm, 'movies,', store.blocks.length, 'pieces'); }
// the STAGE CLEAR tally (tools/extract-tally.js → build/cards/tally.json, tools/tally.js)
{ const TL = require('./tally'); const r = TL.encode(TL.build(TALLY), rom); console.log('tally', JSON.stringify(r)); }
// CONTINUE? and GAME OVER (tools/extract-cont.js → build/cont/, tools/extract-over.js → build/over/, tools/cont.js; src/scene.s)
{ const CT = require('./cont'); const r = CT.encode(rom); console.log('scenes', JSON.stringify(r)); }
fs.writeFileSync(path.join(B, 'data.bin'), rom.bytes());
rom.writeInc(path.join(B, 'data.inc'));
console.log('data banks', (rom.bytes().length / 32768).toFixed(1));
