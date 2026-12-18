// GHOST TRAIN (SFC): the BITBOX boot logo — the maker's logo and sound logo as the ROM starts (こあ2 2026-12-13「移植盤と
// 含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」, こあ 2026-12-18「bitboxロゴが入ってないのでなんとか入らないか」),
// the arcade's (bitbox/js/bootlogo.js) in the Super Famicom's own means; src/boot.s plays it, claude/sfc-ghost-spec.md §26.
// The dots are the arcade's (bitbox/js/bootart.js, size L 194×57); the tune is song MUS_BBLOGO (bitbox/js/bootsnd.js,
// tools/sound.js). Called by tools/pack.js:
//   BOOT_BGT   LZ: the pill's BG tiles (4bpp, tile 0 empty)
//   BOOT_M1    LZ: BG1's map rows 0-6 (the whole pill, columns 0-23)        BOOT_M2  LZ: BG2's (the pill's right cap)
//   BOOT_OBJ   LZ: the sprites' tiles (32×32: the cube in its 7 squashes, the 6 letters; 8×8: the dot, 3 stars, 2 dusts)
//   BOOT_PAL   the palettes: BG 0, OBJ 0-7 (288 bytes), then the lit mark (32: BG 0 / OBJ 4 in the flash)
//   BOOT_TAB   the cube's squashes (7 × dx, dy: the sprite's corner from the mark's corner), the 4 pill squashes
//              (hh, the top's offset, then hh source rows)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const LZ = require('./lz');
global.window = global; require(path.join(ROOT, 'bitbox/js/bootart.js'));
const A = window.BB_BOOTART.L;
const PAL = (() => { const src = fs.readFileSync(path.join(ROOT, 'bitbox/js/core.js'), 'utf8'); const m = src.match(/const PAL = (\{[\s\S]*?\});/); return eval('(' + m[1] + ')'); })();
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const c15 = ([r, g, b]) => ((b >> 3) << 10) | ((g >> 3) << 5) | (r >> 3);
const col = (k) => c15(hex(PAL[k]));
const scale = (rgb, a) => rgb.map(v => Math.round(v * a));

// the mark's colours: one palette (BG 0 and OBJ 4)
const IDX = { '1': 1, '7': 2, m: 3, l: 4, p: 5, q: 6, y: 7, z: 8 };
const LIT = { '1': '3', m: 'l', l: '7', p: 's', q: 't', y: 'x', z: 'y', '7': '7' };
const markPal = (map) => { const p = new Array(16).fill(0); for (const k in IDX) p[IDX[k]] = map(k); return p; };

// a part's dots → an index map of w × h (0 empty)
const grid = (p, w, h, ox, oy, map) => {
  const g = Array.from({ length: h }, () => new Array(w).fill(0));
  p.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const X = ox + x, Y = oy + y; if (X >= 0 && Y >= 0 && X < w && Y < h) g[Y][X] = map ? map(c) : IDX[c]; }));
  return g;
};
const tile4 = (g, tx, ty) => { const b = Buffer.alloc(32); let any = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = (g[ty * 8 + r] || [])[tx * 8 + c] || 0; any |= v; const m = 0x80 >> c;
    if (v & 1) b[r * 2] |= m; if (v & 2) b[r * 2 + 1] |= m; if (v & 4) b[16 + r * 2] |= m; if (v & 8) b[17 + r * 2] |= m; }
  return any ? b : null; };

// the mark's corner on the screen (bootlogo.js X0, Y0 for 256 × 224)
const X0 = Math.round(256 / 2 - A.w / 2), Y0 = Math.round(224 * 0.5 - A.h / 2);

function encode(rom) {
  // ---- the pill: BG1 (whole), BG2 (its right cap: columns 20-23, the cap's 31 dots from 161 on)
  const PW = A.pill.rows[0].length, PH = A.pill.rows.length;   // 192 × 55
  if (PW !== 192 || PH > 56) throw new Error('boot: the pill is ' + PW + '×' + PH);
  const pg = grid({ rows: A.pill.rows }, 192, 56, 0, 0);
  const bgT = [Buffer.alloc(32)], key = new Map(), m1 = Buffer.alloc(7 * 64), m2 = Buffer.alloc(7 * 64);
  for (let ty = 0; ty < 7; ty++) for (let tx = 0; tx < 24; tx++) {
    const t = tile4(pg, tx, ty); let n = 0;
    if (t) { const k = t.toString('base64'); n = key.get(k); if (n == null) { n = bgT.length; bgT.push(t); key.set(k, n); } }
    m1.writeUInt16LE(n, ty * 64 + tx * 2);
    if (tx >= 20) m2.writeUInt16LE(n, ty * 64 + (tx - 20) * 2);
  }
  // ---- the sprites
  const OT = Buffer.alloc(262 * 32);
  const put32 = (k, g) => { const t0 = (k >> 2) * 64 + (k & 3) * 4;   // the k-th 32×32: tiles t0 + 16r + c
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = tile4(g, c, r); if (t) t.copy(OT, (t0 + r * 16 + c) * 32); } };
  const put8 = (n, g) => { const t = tile4(g, 0, 0); if (t) t.copy(OT, (256 + n) * 32); };
  // the cube: 7 squashes (the arcade's drawImage, nearest dots), its foot on the 32×32's bottom
  const C = A.cube, CW = C.rows[0].length, CH = C.rows.length;   // 24 × 26
  const SQ = [[1, 1], [1.25, 0.72], [1.18, 0.8], [0.92, 1.1], [0.95, 1.06], [1.04, 0.96], [1.02, 0.98]];
  const tab = [];
  SQ.forEach(([sx, sy], k) => {
    const w = Math.round(CW * sx), h = Math.round(CH * sy); if (w > 32 || h > 32) throw new Error('boot: cube ' + w + '×' + h);
    const ax = (32 - w) >> 1, ay = 32 - h, g = Array.from({ length: 32 }, () => new Array(32).fill(0));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = C.rows[Math.floor((j + 0.5) * CH / h)][Math.floor((i + 0.5) * CW / w)]; if (c !== '.') g[ay + j][ax + i] = IDX[c];
    }
    put32(k, g);
    const X = Math.round(C.x + CW / 2 - w / 2), Y = C.y + CH - h;   // (bootlogo.js put: about the part's foot)
    tab.push(X - ax, Y - ay);
  });
  A.letters.forEach((L, i) => put32(7 + i, grid(L, 32, 32, 0, 0)));
  put8(0, grid(A.dot, 8, 8, 0, 0));
  const ST = [['..7..', '..7..', '77777', '..7..', '..7..'], ['.7.', '777', '.7.'], ['7']];
  ST.forEach((rows, i) => put8(1 + i, grid({ rows }, 8, 8, 0, 0, () => 1)));
  put8(4, [[2, 2], [2, 2]]); put8(5, [[2]]);
  // ---- palettes: BG 0 the mark; OBJ 0-2 the stars' (yellow, white, blue at 1), 0 / 1 the dust's (cream / grey at 2);
  // OBJ 4 the mark, 5 all white (a letter's first frames), 6 / 7 the cube's trail (its shadow '3' at 45% / 22% over black)
  const P = Array.from({ length: 9 }, () => new Array(16).fill(0));
  P[0] = markPal(col);
  P[1][1] = c15(hex('#fff27a')); P[1][2] = c15(hex('#f9f6e8'));
  P[2][1] = c15(hex('#ffffff')); P[2][2] = c15(hex('#9aa0b5'));
  P[3][1] = c15(hex('#c3c8ff'));
  P[5] = markPal(col);
  P[6] = markPal(() => col('7'));
  P[7] = markPal(() => c15(scale(hex(PAL['3']), 0.45)));
  P[8] = markPal(() => c15(scale(hex(PAL['3']), 0.22)));
  const pal = Buffer.alloc(288 + 32);
  P.forEach((p, i) => p.forEach((c, j) => pal.writeUInt16LE(c, i * 32 + j * 2)));
  markPal(k => col(LIT[k])).forEach((c, j) => pal.writeUInt16LE(c, 288 + j * 2));
  // ---- the pill's squash on landing (t 44-47: 0.5, 0.75, 1.12, 1.04 about its middle)
  for (const sy of [0.5, 0.75, 1.12, 1.04]) {
    const hh = Math.round(PH * sy), top = Math.round(PH / 2 - hh / 2);   // (from the pill's own top, bootlogo.js drawPill)
    tab.push(hh, top & 255);
    for (let j = 0; j < hh; j++) tab.push(Math.floor((j + 0.5) * PH / hh));
  }
  // ---- the moves, frame by frame (bootlogo.js draw), worked out here
  const s16 = (a) => { const b = Buffer.alloc(a.length * 2); a.forEach((v, i) => b.writeInt16LE(v, i * 2)); return b; };
  const s8 = (a) => Buffer.from(a.map(v => { if (v < -128 || v > 255) throw new Error('boot: byte ' + v); return v & 255; }));
  const in2 = x => x * x, outBack = x => { const c = 1.9; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // the cube's fall (t 12-39) and its trail (two shadows, or $8000: none): the sprite's y offset
  const FALL = [], drop = Y0 + C.y + CH + 4;
  for (let t = 12; t < 40; t++) {
    const k = clamp((t - 12) / 28, 0, 1), fall = -Math.round(drop * (1 - in2(k)));
    const tr = [1, 2].map(j => { const kk = clamp((t - j * 1.5 - 12) / 28, 0, 1), f2 = -Math.round(drop * (1 - in2(kk))); return f2 - fall < -3 ? f2 : -0x8000; });
    FALL.push(fall, ...tr);
  }
  // the pill's width (t 44-61; 192 on: whole)
  const PILLW = []; { const w0 = C.x + CW + 10; for (let t = 44; t < 62; t++) { const k = clamp((t - 44) / 18, 0, 1); PILLW.push(Math.min(192, Math.max(w0, Math.round(w0 + (192 - w0) * outBack(k))))); } }
  // the dot's drop and bounce (u 0-12)
  const DOT = []; for (let u = 0; u < 13; u++) DOT.push(u < 8 ? -Math.round(40 * (1 - in2(u / 8))) : -[0, 2, 3, 2, 0][u - 8]);
  // the dust (u 0-11): six dots from the cube's foot
  const DUST = [], PV = [[-1.6, -1.1], [-1.1, -1.7], [-2.2, -0.5], [1.6, -1.1], [1.1, -1.7], [2.2, -0.5]];
  for (let u = 0; u < 12; u++) for (const [vx, vy] of PV) DUST.push(Math.round(vx * u * 3.2 * (1 - u / 30)), Math.round(vy * u * 2 + 0.25 * u * u) - 2);
  // the tube warming up (t 0-11): top, lines, left, right, the light's colour (5 bits × its fade)
  const WARM = [];
  for (let t = 0; t < 12; t++) {
    const W = 256, H = 224, a = 1 - t / 12, lw = Math.min(W, W * (t + 1) / 4), lh = t < 4 ? 1 : 1 + (t - 4) * (H / 16);
    const x = Math.round(W / 2 - lw / 2), w = Math.round(lw), y = Math.round(H / 2 - lh / 2), h = Math.max(1, Math.round(lh));
    const c = hex(t < 4 ? '#ffffff' : '#c3c8ff').map(v => Math.round((v >> 3) * a));
    WARM.push(y, h, x, Math.min(255, x + w - 1), ...c);
  }
  // the band of light's left edge on its 65 lines (from the mark's top − 4), from its top corner
  const BAND = []; for (let yy = 0; yy < 65; yy++) BAND.push(Math.ceil(-22 * (yy + 0.5) / 65 - 0.5));
  // a twinkle's look by its step n (0-11): its tile (1-3: 5×5, 3×3, a dot) and colour (OBJ palette 0 yellow, 1 white, 2 blue)
  const STAR = []; for (let n = 0; n < 12; n++) STAR.push(n < 2 || n >= 9 ? 3 : n < 4 || n >= 7 ? 2 : 1, n === 4 || n === 5 ? 1 : n < 4 ? 0 : 2);
  const STARS = [[-14, 6, 100], [204, 12, 106], [186, -10, 113], [6, 58, 118], [120, -12, 124], [-6, 34, 131], [212, 44, 109]];
  rom.sym('BOOT_FALL', rom.put(s16(FALL)));
  rom.sym('BOOT_PILLW', rom.put(s8(PILLW)));
  rom.sym('BOOT_DOT', rom.put(s8(DOT)));
  rom.sym('BOOT_DUST', rom.put(s8(DUST)));
  rom.sym('BOOT_WARM', rom.put(s8(WARM)));
  rom.sym('BOOT_BAND', rom.put(s8(BAND)));
  rom.sym('BOOT_STAR', rom.put(s8(STAR)));
  rom.sym('BOOT_STARS', rom.put(s16(STARS.flat())));
  rom.sym('BOOT_LET', rom.put(s8(A.letters.flatMap(l => [l.x, l.y]))));
  rom.sym('BOOT_DOTXY', A.dot.x | A.dot.y << 8);
  rom.sym('BOOT_X0', X0); rom.sym('BOOT_Y0', Y0);
  rom.sym('BOOT_BGT', rom.put(LZ.pack(Buffer.concat(bgT))));
  rom.sym('BOOT_M1', rom.put(LZ.pack(m1)));
  rom.sym('BOOT_M2', rom.put(LZ.pack(m2)));
  rom.sym('BOOT_OBJ', rom.put(LZ.pack(OT)));
  rom.sym('BOOT_PAL', rom.put(pal));
  rom.sym('BOOT_TAB', rom.put(Buffer.from(tab.map(v => v & 255))));
  rom.sym('BOOT_NBG', bgT.length);
  return { bgTiles: bgT.length, objLz: LZ.pack(OT).length, bgLz: LZ.pack(Buffer.concat(bgT)).length, tab: tab.length };
}
const parts = () => ({ X0, Y0, pill: [A.pill.x, A.pill.y], letters: A.letters.map(l => [l.x, l.y]), dot: [A.dot.x, A.dot.y, A.dot.rows[0].length], cube: [A.cube.x, A.cube.y, A.cube.rows[0].length, A.cube.rows.length] });
module.exports = { encode, parts };
if (require.main === module) console.log(JSON.stringify(parts()));
