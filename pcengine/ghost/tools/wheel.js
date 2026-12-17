// GHOST TRAIN (PC Engine): the ferris wheel (game.js drawFerris, unlit: S.stage 0) as the ROM draws it (src/wheel.c,
// page code bank 64), for every screen that shows it (the title, the mode select, the opening's park): → build/wheel.bin
// (the card's shared banks: packall wheel=) and build/wheels.bin (the still parts, raw: a bank of page 0, blob:wst).
// The wheel is 16 sprites of 32 × 32 round its hub (from (WGX, WGY): 128 × 128), behind the background (clear where
// the sky is its line's backdrop). Its picture at step k (of 32 a tenth of a turn: the spokes at a0 + j / 10 · 2π,
// a0 = k · 2π / 320) is made in the set of cells not shown: the still parts (the rim's 64 dots, the legs, the hub) from
// the card, then the ten spokes' dots and the ten cars over them, then the legs' dots that the browser draws over the
// cars at the bottom. A screen keeps the sprites that can show there (wheelMask: a bit each, 4 j + i).
// build/wheel.bin: the spokes of angles 0-40 (0-45°: the others are these turned by quarters (q = 80 r + w) and, past
// 45° (w > 40: as 80 − w), mirrored on the diagonal (all checked)): 41 offsets (u16, from the file's start), each
// x0, y0 (signed, from the hub), n, the last dot's x, y, then n − 1 steps a nibble each (high first): dx (1, 2) << 2 | dy (0-2) (the
// browser's line(): a dot each 1 / n of the way, n = ⌊the longer side⌋; its last dot the car's top left + (4, −1));
// then the legs' dots: n, n × (x, y from the grid's corner). build/wheels.bin: per sprite its 4 cells' planes 0-1 (64
// bytes a cell: the colours are 1-3).
'use strict';
const fs = require('fs'), path = require('path');
const WR = 52, WSTEP = 600 * Math.PI * 2 / 10 / 32;
const wstep = (t) => ((Math.round(t / WSTEP) % 32) + 32) % 32;   // (the step at frame t of S.frame = t)
const WGX = -56, WGY = -52;

function wheelParts() {
  const at = (q) => q / 320 * Math.PI * 2;   // angle q: step k's spoke j is q = 32 j + k
  const inHub = (x, y) => { if (y < -4 || y > 4) return false; const w = Math.floor(Math.sqrt(16 - y * y)); return x >= -w && x <= w; };
  const spokes = [], spokesAll = [], cars = [];
  for (let q = 0; q < 320; q++) {
    const ex = Math.cos(at(q)) * WR, ey = Math.sin(at(q)) * WR, n = Math.max(Math.abs(ex), Math.abs(ey)) | 0, pts = [];
    const all = []; for (let i = 0; i <= n; i++) { const tt = n ? i / n : 0, x = Math.round(ex * tt), y = Math.round(ey * tt); all.push([x, y]); if (!inHub(x, y)) pts.push([x, y]); }
    spokes.push(pts); spokesAll.push(all); cars.push([Math.round(ex - 4), Math.round(ey + 1)]);
  }
  // the still parts: the rim's 64 dots (2 × 2), the legs (2 wide), the hub (disc r 4, '3')
  const still = new Map(), rim = new Set(), legs = new Set();   // "x,y" → 1 ('2') or 3 ('3')
  const sq = (x, y, set) => { for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { still.set((x + u) + ',' + (y + v), 1); set.add((x + u) + ',' + (y + v)); } };
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; sq(Math.round(Math.cos(a) * WR), Math.round(Math.sin(a) * WR), rim); }
  for (const s of [-1, 1]) for (let i = 0; i <= 110; i++) sq(Math.round(s * 30 * i / 110), Math.round(110 * i / 110), legs);
  for (let y = -4; y <= 4; y++) { const w = Math.floor(Math.sqrt(16 - y * y)); for (let x = -w; x <= w; x++) still.set(x + ',' + y, 3); }
  return { spokes, spokesAll, cars, still, rim, legs };
}
const carPx = (x, y) => (y === 1 || y === 2) && x >= 1 && x <= 6 ? 2 : 1;
// step k as the browser draws it: the rim, the spokes and cars, then the legs and the hub over them
function wheelPic(W_, k) {
  const pic = new Map(); for (const p of W_.rim) pic.set(p, 1);
  for (let j = 0; j < 10; j++) { const q = 32 * j + k;
    for (const [x, y] of W_.spokesAll[q]) pic.set(x + ',' + y, 1);
    const [cx, cy] = W_.cars[q]; for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) pic.set((cx + x) + ',' + (cy + y), carPx(x, y)); }
  for (const [p, c] of W_.still) if (!W_.rim.has(p) || c === 3 || W_.legs.has(p)) pic.set(p, c);
  return pic;
}
// the ROM's way: the still parts, the ten spokes' dots, the ten cars over them, then the legs' dots in fix
function romPic(W_, k, fix) {
  const got = new Map(W_.still);
  for (let j = 0; j < 10; j++) { const q = 32 * j + k; for (const [x, y] of W_.spokes[q]) got.set(x + ',' + y, 1); }
  for (let j = 0; j < 10; j++) { const q = 32 * j + k;
    const [cx, cy] = W_.cars[q]; for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) got.set((cx + x) + ',' + (cy + y), carPx(x, y)); }
  for (const p of fix) got.set(p, 1);
  return got;
}
// the sprites (bit 4 j + i) with a dot of the wheel (any step) where clear(x, y) (from the hub) is true
function wheelMask(W_, clear) {
  const U = new Set(W_.still.keys());
  for (let q = 0; q < 320; q++) { for (const [x, y] of W_.spokes[q]) U.add(x + ',' + y); const [cx, cy] = W_.cars[q]; for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) U.add((cx + x) + ',' + (cy + y)); }
  let m = 0;
  for (const p of U) { const [x, y] = p.split(',').map(Number), X = x - WGX, Y = y - WGY; if (X < 0 || Y < 0 || X >= 128 || Y >= 128) continue;
    const b = (Y >> 5) * 4 + (X >> 5); if (!(m & (1 << b)) && clear(x, y)) m |= 1 << b; }
  return m;
}
// a step's picture as the 64 cells (sprite s = 4 j + i at (32 i, 32 j) from the grid's corner, its cells TL TR BL BR;
// colour index 1-3 in the planes 0, 1), for the checks of the screens that use it
function cellsOf(pic) {
  const b = Buffer.alloc(64 * 128);
  for (const [p, c] of pic) { const [x, y] = p.split(',').map(Number), X = x - WGX, Y = y - WGY; if (X < 0 || Y < 0 || X >= 128 || Y >= 128) continue;
    const s = (Y >> 5) * 4 + (X >> 5), cell = s * 4 + ((Y >> 4) & 1) * 2 + ((X >> 4) & 1), xx = X & 15, yy = Y & 15;
    for (let pl = 0; pl < 2; pl++) if ((c >> pl) & 1) b.writeUInt16LE(b.readUInt16LE(cell * 128 + pl * 32 + yy * 2) | (0x8000 >> xx), cell * 128 + pl * 32 + yy * 2); }
  return b;
}

function build() {
  const WP = wheelParts();
  // the legs over the bottom cars: their dots set back after the cars (the union over the steps)
  const fix = new Set();
  for (let k = 0; k < 32; k++) { const want = wheelPic(WP, k), got = romPic(WP, k, []); for (const [p, c] of want) if (got.get(p) !== c && c === 1 && WP.legs.has(p)) fix.add(p); }
  for (let k = 0; k < 32; k++) { const want = wheelPic(WP, k), got = romPic(WP, k, fix); let bad = 0;
    for (const [p, c] of want) if (got.get(p) !== c) bad++; for (const [p] of got) if (!want.has(p)) bad++;
    if (bad) throw new Error('wheel step ' + k + ' differs at ' + bad); }
  // the spokes
  const tf = (q, [x, y]) => { const r = (q / 80) | 0, w = q % 80; let u = x, v = y; if (w > 40) [u, v] = [v, u]; for (let i = 0; i < r; i++) [u, v] = [-v, u]; return [u, v]; };
  const sp = [];
  for (let w = 0; w <= 40; w++) { const pts = WP.spokes[w], nb = Buffer.alloc(pts.length >> 1);
    for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      if (dx < 1 || dx > 2 || dy < 0 || dy > 2) throw new Error('spoke ' + w + ' step ' + dx + ',' + dy);
      nb[(i - 1) >> 1] |= ((dx << 2) | dy) << ((i - 1) & 1 ? 0 : 4); }
    const L = pts[pts.length - 1]; sp.push(Buffer.concat([Buffer.from([pts[0][0] & 255, pts[0][1] & 255, pts.length, L[0] & 255, L[1] & 255]), nb])); }
  for (let q = 0; q < 320; q++) { const w = q % 80, base = WP.spokes[w > 40 ? 80 - w : w].map((p) => tf(q, p).join()).join(' ');
    if (base.replace(/-0\b/g, '0') !== WP.spokes[q].map((p) => p.join()).join(' ').replace(/-0\b/g, '0')) throw new Error('spoke ' + q + ' is not its turn');
    const L = WP.spokes[q][WP.spokes[q].length - 1]; if (L[0] - 4 !== WP.cars[q][0] || L[1] + 1 !== WP.cars[q][1]) throw new Error('car ' + q); }
  // the still parts, per sprite
  // (the still parts: raw, 16 sprites × 4 cells (build/wheels.bin: page 0, packall blob:wst; a raw copy is a fifth of
  //  the time the unpacking took))
  const still = cellsOf(WP.still);
  const fixB = Buffer.from([fix.size, ...[...fix].flatMap((p) => { const [x, y] = p.split(',').map(Number); return [x - WGX, y - WGY]; })]);
  // the file
  const head = Buffer.alloc(41 * 2); let o = head.length; const parts = [head];
  sp.forEach((b, w) => { head.writeUInt16LE(o, w * 2); parts.push(b); o += b.length; });
  const FIX = o; parts.push(fixB);
  const out = Buffer.concat(parts); if (out.length > 8192) throw new Error('wheel.bin over a bank');
  // (planes 0 and 1 of each cell only: 2 and 3 are clear, set so once (wh_setup))
  const st = Buffer.alloc(16 * 4 * 64); for (let c = 0; c < 64; c++) { if (still.subarray(c * 128 + 64, c * 128 + 128).some((v) => v)) throw new Error('plane 2-3'); still.copy(st, c * 64, c * 128, c * 128 + 64); }
  return { out, FIX, WP, fix, still: st };
}

if (require.main === module) {
  const { out, FIX, still } = build();
  fs.writeFileSync(path.join(__dirname, '../build/wheel.bin'), out);
  fs.writeFileSync(path.join(__dirname, '../build/wheels.bin'), still);
  fs.writeFileSync(path.join(__dirname, '../build/wheel.h'), ['/* generated by tools/wheel.js */', '#pragma once', `#define WH_FIX 0x${FIX.toString(16)}`, `#define WGX ${WGX}`, `#define WGY ${WGY}`].join('\n') + '\n');
  console.log('wheel.bin', out.length, 'bytes');
}
module.exports = { WGX, WGY, WSTEP, wstep, wheelParts, wheelPic, romPic, wheelMask, cellsOf, build };
