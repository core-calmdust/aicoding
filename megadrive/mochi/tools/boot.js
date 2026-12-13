// PETTANTAN! (Mega Drive): the BITBOX boot logo — the maker's logo and sound logo as the ROM starts (こあ2 2026-12-13
// 「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」), the arcade's (bitbox/js/bootlogo.js) in the Mega
// Drive's own means. The dots are the arcade's (bitbox/js/bootart.js, size L); the tune is song MU_LOGO (bitbox/js/bootsnd.js).
//   node megadrive/mochi/tools/boot.js   -> megadrive/mochi/data/bootlogo.c, bootlogo.h (src/boot.c plays it)
// How the moves are made here:
//  - the cream pill is plane B (cells laid on the screen's grid); while it grows its right end is plane A (the pill's own
//    right cap) slid by the horizontal scroll, the cells of plane B under it opened column by column
//  - the cube, the letters and the dot are sprites; the cube's squash on landing is drawn ahead (BOOT_CUBE: 7 sizes), its trail
//    is the same cells in a dark palette; once everything has landed plane B takes the whole mark (BOOT_FULL) and the sprites go
//  - the white flash and the fade are palette work; the band of light is the VDP's highlight: a slanted sprite of operator
//    colour 14 (palette 3) with shadow/highlight on, which lights the plane under it
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
global.window = global; require(path.join(ROOT, 'bitbox/js/bootart.js'));
const A = window.BB_BOOTART.L;
const PAL = (() => { const src = fs.readFileSync(path.join(ROOT, 'bitbox/js/core.js'), 'utf8'); const m = src.match(/const PAL = (\{[\s\S]*?\});/); return eval('(' + m[1] + ')'); })();
const W = 320, H = 224, TILE0 = 16;   // VRAM cells from 16 on (src/boot.c)
const X0 = Math.round(W / 2 - A.w / 2), Y0 = Math.round(H / 2 - A.h / 2);

// ---- palettes: 0 the mark, 1 the mark lit (the flash and the band's colours), 2 all white (a letter's flash), 3 the trail
// (all dark) with the highlight operator at 14
const IDX = { '1': 1, D: 2, m: 3, l: 4, p: 5, q: 6, y: 7, z: 8, '7': 9, '3': 10, '6': 11, '8': 12 };
const LIT = { '1': '3', D: '7', m: 'l', l: '7', p: 's', q: 't', y: 'x', z: 'y', '7': '7', '3': '5', '6': '7', '8': 'E' };
const md = l => { const h = PAL[l], c = k => Math.round(parseInt(h.slice(k, k + 2), 16) * 7 / 255); return (c(5) << 9) | (c(3) << 5) | (c(1) << 1); };
const pals = [[], [], [], []];
for (let p = 0; p < 4; p++) for (let i = 0; i < 16; i++) pals[p][i] = 0;
for (const l in IDX) { const i = IDX[l]; pals[0][i] = md(l); pals[1][i] = md(LIT[l]); pals[2][i] = md('7'); pals[3][i] = md('3'); }
pals[3][14] = md('7');   // (an operator: its colour is not shown)

// ---- the mark's parts as pixel maps
const blank = () => Array.from({ length: H }, () => new Array(W).fill(0));
const stamp = (g, part, dx, dy, map) => part.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { const yy = dy + part.y + y, xx = dx + part.x + x; if (yy >= 0 && yy < H && xx >= 0 && xx < W) g[yy][xx] = map ? map(c) : IDX[c]; } }));

// ---- cells
const tiles = [], tkey = new Map();
function cell(g, cx, cy) {   // the 8×8 cell at cx, cy of a pixel map (with x0, y0 the map's origin): its tile index, 0 empty
  const rows = []; let any = 0;
  for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) { const c = (g[cy * 8 + y] || [])[cx * 8 + x] || 0; v = (v << 4) | c; any |= c; } rows.push(v >>> 0); }
  if (!any) return 0;
  const k = rows.join(','); if (!tkey.has(k)) { tkey.set(k, tiles.length); tiles.push(rows); }
  return TILE0 + tkey.get(k);
}
const ATTR = (pal, pri, idx) => ((pri << 15) | (pal << 13) | idx);
// a plane picture: the cells of the box [c0, c0 + cw) × [r0, r0 + rh) in screen cells
function planeMap(g, c0, r0, cw, rh) { const m = []; for (let r = 0; r < rh; r++) for (let c = 0; c < cw; c++) { const t = cell(g, c0 + c, r0 + r); m.push(t ? ATTR(0, 1, t) : 0); } return m; }
// a sprite from a part image (rows, '.' clear) with its top-left at 0,0: cells in the VDP's column order
function sprite(rows, map) {
  const w = rows[0].length, h = rows.length, cw = Math.ceil(w / 8), ch = Math.ceil(h / 8);
  if (cw > 4 || ch > 4) throw new Error('sprite too big ' + w + 'x' + h);
  const g = rows.map(r => [...r].map(c => c === '.' ? 0 : map ? map(c) : IDX[c]));
  const first = tiles.length; let n = 0;
  for (let c = 0; c < cw; c++) for (let r = 0; r < ch; r++) {   // (no sharing: a sprite's cells must be consecutive)
    const rowsT = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) v = (v << 4) | ((g[r * 8 + y] || [])[c * 8 + x] || 0); rowsT.push(v >>> 0); }
    tiles.push(rowsT); n++;
  }
  return { tile: TILE0 + first, w: cw, h: ch };
}

// the pill alone, and the whole mark, on the screen's grid
const MC0 = X0 >> 3, MR0 = Y0 >> 3, MCW = ((X0 + A.w + 7) >> 3) - MC0, MRH = ((Y0 + A.h + 7) >> 3) - MR0;
const gPill = blank(); stamp(gPill, A.pill, X0, Y0);
const pillMap = planeMap(gPill, MC0, MR0, MCW, MRH);
const gFull = blank(); stamp(gFull, A.pill, X0, Y0); A.letters.forEach(l => stamp(gFull, l, X0, Y0)); stamp(gFull, A.dot, X0, Y0); stamp(gFull, A.cube, X0, Y0);
const fullMap = planeMap(gFull, MC0, MR0, MCW, MRH);
// the right cap: the pill's last CAP columns, at its place when the pill is whole (plane A, slid left by the scroll as it grows)
const CAP = Math.ceil(A.h / 2) + 2, PW = A.pill.rows[0].length;   // (the arcade's CV.cap; PW: the pill's width)
const gCap = blank(); stamp(gCap, { x: A.pill.x, y: A.pill.y, rows: A.pill.rows.map(r => [...r].map((c, x) => x >= PW - CAP ? c : '.').join('')) }, X0, Y0);
const capMap = planeMap(gCap, MC0, MR0, MCW, MRH);

// the cube in its sizes (scaled about the middle of its foot), the letters, the dot
const SQ = [[1, 1], [1.25, 0.72], [1.18, 0.8], [0.92, 1.1], [0.95, 1.06], [1.04, 0.96], [1.02, 0.98]];
const cubeR = A.cube.rows, cw0 = cubeR[0].length, ch0 = cubeR.length;
const cubes = SQ.map(([sx, sy]) => {
  const w = Math.round(cw0 * sx), h = Math.round(ch0 * sy);
  const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => cubeR[Math.min(ch0 - 1, Math.floor(y * ch0 / h))][Math.min(cw0 - 1, Math.floor(x * cw0 / w))]).join(''));
  const s = sprite(rows);
  return Object.assign(s, { x: X0 + A.cube.x + Math.round(cw0 / 2 - w / 2), y: Y0 + A.cube.y + ch0 - h });
});
const letters = A.letters.map(l => Object.assign(sprite(l.rows), { x: X0 + l.x, y: Y0 + l.y }));
const dot = Object.assign(sprite(A.dot.rows), { x: X0 + A.dot.x, y: Y0 + A.dot.y });
// small pieces: the stars (dot, cross, big cross) and the dust in the middle of a cell, the warm-up line and its band, the
// band of light (operator colour 14, a slanted stripe 16 wide leaning 22 over the mark's height + 8)
const pad8 = (rows, ch) => { const h = rows.length, w = rows[0].length, oy = (8 - h) >> 1, ox = (8 - w) >> 1; return Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => { const r = rows[y - oy]; const c = r && r[x - ox]; return c && c !== '.' ? ch : '.'; }).join('')); };
const stars = [sprite(pad8(['7'], '7')), sprite(pad8(['.7.', '777', '.7.'], 'l')), sprite(pad8(['..7..', '..7..', '77777', '..7..', '..7..'], '7'))];
const dust = [sprite(pad8(['77', '77'], 'D')), sprite(pad8(['7'], '8'))];
const line = sprite(['7'.repeat(32), ...Array(7).fill('.'.repeat(32))]);   // 32 × 8: ten across the screen (20 a line at most)
const band = sprite(Array(8).fill('6'.repeat(32)));
const SH = A.h + 8, shine = [];
// (src/boot.c fills these cells each frame with the stripe where it lies over the mark, BOOT_MASK: the highlight must not
// fall on the black round it, which it would turn grey)
const MASKW = Math.ceil(A.w / 8), MASK = [];
for (let y = 0; y < A.h; y++) for (let b = 0; b < MASKW; b++) { let v = 0; for (let k = 0; k < 8; k++) { const x = b * 8 + k; v = (v << 1) | ((gFull[Y0 + y] || [])[X0 + x] ? 1 : 0); } MASK.push(v); }
// the stripe as bytes: row y, cell column c (0..4) of the 40-dot-wide band, a bit a dot (bit 7 the left)
const STRIPE = []; for (let y = 0; y < 64; y++) { const x0 = y < SH ? Math.round(22 * (1 - y / SH)) : 99; for (let cc = 0; cc < 5; cc++) { let v = 0; for (let k = 0; k < 8; k++) { const x = cc * 8 + k; v = (v << 1) | (x >= x0 && x < x0 + 16 ? 1 : 0); } STRIPE.push(v); } }
{ const rows = Array.from({ length: 64 }, (_, y) => Array.from({ length: 40 }, (_, x) => { const k = y / SH, x0 = 22 * (1 - k); return y < SH && x >= x0 && x < x0 + 16 ? 'O' : '.'; }).join(''));
  for (const [c0, r0, cw, rh] of [[0, 0, 4, 4], [4, 0, 1, 4], [0, 4, 4, 4], [4, 4, 1, 4]]) {
    const part = rows.slice(r0 * 8, r0 * 8 + rh * 8).map(r => r.slice(c0 * 8, c0 * 8 + cw * 8));
    shine.push(Object.assign(sprite(part, c => c === 'O' ? 14 : 0), { dx: c0 * 8, dy: r0 * 8 }));
  } }

// ---- tables of the moves (frames as the arcade's draw())
const ease2 = x => x * x, outBack = x => { const c = 1.9; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const cube0 = cubes[0], fallH = cube0.y + ch0 + 4;
const FALL = []; for (let t = 12; t <= 40; t++) FALL.push(-Math.round(fallH * (1 - ease2(Math.min(1, (t - 12) / 28)))));
const FALLT = []; for (let h = 0; h <= 80; h++) FALLT.push(-Math.round(fallH * (1 - ease2(Math.max(0, Math.min(1, (h / 2 - 12) / 28))))));   // at half frames (the trail)
const w0 = A.cube.x - A.pill.x + cw0 + 10;
const WANT = []; for (let t = 44; t <= 62; t++) WANT.push(t >= 62 ? PW : Math.min(PW, Math.max(w0, Math.round(w0 + (PW - w0) * outBack((t - 44) / 18)))));   // (as the arcade's drawPill: never past whole)
const DOT = []; for (let u = 0; u < 13; u++) DOT.push(u < 8 ? -Math.round(40 * (1 - ease2(u / 8))) : -[0, 2, 3, 2, 0][u - 8]);
const LIFT = [3, 5, 5, 3, 1, 0];
const STARS = [[-14, 6, 100], [204, 12, 106], [186, -10, 113], [6, 58, 118], [120, -12, 124], [-6, 34, 131], [212, 44, 109]];
// the dust: 6 dots flying out from the cube's foot (x, y for u = 0..11)
const DUSTV = [[-1.6, -1.1], [-1.1, -1.7], [-2.2, -0.5], [1.6, -1.1], [1.1, -1.7], [2.2, -0.5]];
const DUST = []; for (let u = 0; u < 12; u++) for (const [vx, vy] of DUSTV) DUST.push(Math.round(vx * u * 3.2 * (1 - u / 30)), Math.round(vy * u * 2 + 0.25 * u * u) - 2);

// ---- out
const hex = v => '0x' + (v >>> 0).toString(16).toUpperCase();
const spr = s => `{${s.x | 0},${s.y | 0},${s.tile},${s.w},${s.h}}`;
let c = '/* generated by megadrive/mochi/tools/boot.js — do not edit */\n#include "bootlogo.h"\n';
c += `const u16 BOOT_PAL[64] = {${pals.flat().join(',')}};\n`;
c += `const u32 BOOT_TILES[${tiles.length * 8}] = {${tiles.flat().map(hex).join(',')}};\n`;
c += `const u16 BOOT_PILL[${pillMap.length}] = {${pillMap.join(',')}};\nconst u16 BOOT_FULL[${fullMap.length}] = {${fullMap.join(',')}};\nconst u16 BOOT_CAPM[${capMap.length}] = {${capMap.join(',')}};\n`;
c += `const BootSpr BOOT_CUBE[${cubes.length}] = {${cubes.map(spr).join(',')}};\n`;
c += `const BootSpr BOOT_LET[${letters.length}] = {${letters.map(spr).join(',')}};\nconst BootSpr BOOT_DOT = ${spr(dot)};\n`;
c += `const BootSpr BOOT_STAR[3] = {${stars.map(s => spr(Object.assign(s, { x: -4, y: -4 }))).join(',')}};\nconst BootSpr BOOT_DUST[2] = {${dust.map(s => spr(Object.assign(s, { x: -4, y: -4 }))).join(',')}};\n`;
c += `const BootSpr BOOT_LINE = ${spr(Object.assign(line, { x: 0, y: 0 }))};\nconst BootSpr BOOT_BAND = ${spr(Object.assign(band, { x: 0, y: 0 }))};\n`;
c += `const BootSpr BOOT_SHINE[4] = {${shine.map(s => spr(Object.assign(s, { x: s.dx, y: s.dy }))).join(',')}};\n`;
c += `const u8 BOOT_MASK[${MASK.length}] = {${MASK.join(',')}};\nconst u8 BOOT_STRIPE[320] = {${STRIPE.join(',')}};\n`;
c += `const u32 BOOT_NIB[256] = {${Array.from({ length: 256 }, (_, b) => { let v = 0; for (let k = 7; k >= 0; k--) v = (v * 16) + ((b >> k) & 1 ? 14 : 0); return hex(v); }).join(',')}};\n`;
c += `const s16 BOOT_FALL[${FALL.length}] = {${FALL.join(',')}};\nconst s16 BOOT_FALLT[${FALLT.length}] = {${FALLT.join(',')}};\n`;
c += `const s16 BOOT_WANT[${WANT.length}] = {${WANT.join(',')}};\nconst s8 BOOT_DOTDY[${DOT.length}] = {${DOT.join(',')}};\nconst s8 BOOT_LIFT[6] = {${LIFT.join(',')}};\n`;
c += `const s16 BOOT_STARS[${STARS.length * 3}] = {${STARS.flat().join(',')}};\nconst s8 BOOT_DUSTXY[${DUST.length}] = {${DUST.join(',')}};\n`;
let h = '/* generated by megadrive/mochi/tools/boot.js */\n#ifndef BOOT_DATA_H\n#define BOOT_DATA_H\n#include "md.h"\n';
h += 'typedef struct { s16 x, y; u16 tile; u8 w, h; } BootSpr;\n';
h += `#define BOOT_X0 ${X0}\n#define BOOT_Y0 ${Y0}\n#define BOOT_W ${A.w}\n#define BOOT_H ${A.h}\n#define BOOT_CAP ${CAP}\n#define BOOT_PX ${X0 + A.pill.x}\n#define BOOT_PW ${PW}\n#define BOOT_TILE0 ${TILE0}\n#define BOOT_NTILES ${tiles.length}\n`;
h += `#define BOOT_MC0 ${MC0}\n#define BOOT_MR0 ${MR0}\n#define BOOT_MCW ${MCW}\n#define BOOT_MRH ${MRH}\n#define BOOT_CUBE_FOOT ${cube0.y + ch0}\n#define BOOT_CUBE_CX ${cube0.x + (cw0 >> 1)}\n#define BOOT_NSTARS ${STARS.length}\n#define BOOT_MASKW ${MASKW}\n`;
h += 'extern const u16 BOOT_PAL[64], BOOT_PILL[], BOOT_FULL[], BOOT_CAPM[];\nextern const u32 BOOT_TILES[];\n';
h += 'extern const BootSpr BOOT_CUBE[7], BOOT_LET[6], BOOT_DOT, BOOT_STAR[3], BOOT_DUST[2], BOOT_LINE, BOOT_BAND, BOOT_SHINE[4];\n';
h += 'extern const s16 BOOT_FALL[], BOOT_FALLT[], BOOT_WANT[], BOOT_STARS[];\nextern const s8 BOOT_DOTDY[], BOOT_LIFT[6], BOOT_DUSTXY[];\nextern const u8 BOOT_MASK[], BOOT_STRIPE[320];\nextern const u32 BOOT_NIB[256];\n#endif\n';
fs.writeFileSync(path.join(__dirname, '../data/bootlogo.c'), c); fs.writeFileSync(path.join(__dirname, '../data/bootlogo.h'), h);
console.log('boot: ' + tiles.length + ' cells (' + (tiles.length * 32 / 1024).toFixed(1) + ' KB), plane ' + MCW + '×' + MRH + ' at ' + MC0 + ',' + MR0);
