// PETTANTAN! (Famicom): the BITBOX boot logo — the maker's logo and sound logo as the ROM starts (こあ2 2026-12-13
// 「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」), the arcade's bitbox/js/bootlogo.js replayed frame
// by frame in the Famicom's means. The dots are the arcade's mark at the same share of the screen (bitbox/js/bootart.js,
// size M, 153×45; 12-13: the CHR room made by tools/chrpack.py brought it back from the small S, 123×36); the tune is
// song MUS_LOGO (bitbox/js/bootsnd.js through tools/build-music.js). src/boot.s plays what this writes:
//   src/gen/boot.inc   the metasprites, and a stream of frames: each frame's VRAM writes (in vbuf's own format:
//                      nametable cells, attribute bytes, palette entries) and its sprites (metasprite, x, y, palette)
//   build/boot-chr.json  the tiles, 64 to a CHR bank (up to 4: windows 0-3, BG and 8×8 sprites both from $0000;
//                      tools/build-chr.py allocates them, CHR_BOOT0-3)
// How the moves are made here:
//  - the white pill (cream before 2026-12-15) is the BACKDROP colour (index 0) and the screen around it solid tiles of index 3 (black): so the
//    letters' cells (ink on cream) are their own sprites too (cream is a sprite's clear), and a letter can jump up as a
//    sprite and drop into the background where it lands (the arcade's pop-up), with no tiles of its own
//  - the pill grows 8 dots a step (its right cap is the same cells wherever it is); the cube (two palettes of sprites)
//    falls, its trail in the darkest blue (one layer, cut to the sprite rows above the cube's: no line has both),
//    squashes on landing (drawn ahead), the dust flies; the i's dot is a sprite
//  - the warm-up line is cells of index 2 (two rows a frame), its colour fading by the palette; the white flash, the
//    fade and the band of light are palette work (the band: the lit palette on the 16-dot attribute squares it covers)
//  - every frame's writes fit the V-blank's budget (core.s VB_COST) and every line has at most 8 sprites (checked here)
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const sb = {}; sb.window = sb;
new Function('window', fs.readFileSync(path.join(ROOT, 'bitbox/js/bootart.js'), 'utf8'))(sb);
const A = sb.BB_BOOTART.M, AL = sb.BB_BOOTART.L;
const KS = A.w / AL.w;   // the mark against the arcade's: its distances shrink alike
const sc = v => Math.round(v * KS);
const W = 256, H = 240, END = 166, X0 = 52, Y0 = 97;    // X0 52: centred (153 wide);
// Y0 97: centred (45 high), and the letters' lines (15-29) in one row of attribute squares of their own (the band of light)
const YB = 24, XB = 64;  // the offsets are from (X0 + XB, Y0 - YB): the cube starts its fall far above, the stars reach far right
const VB_COST = 100, VB_ENTRY = 4, VBUF = 159;

// ---- colours: the site's emulator's palette (arcade/retro/nes/nes.js), the nearest of each arcade colour
global.window = global;
require(path.join(ROOT, 'arcade/retro/nes/nes.js'));
const NESP = (() => { const N = new window.RetroNES(new Uint8Array(fs.readFileSync(path.join(__dirname, '../pettantan.nes')))); return i => { const v = N.palette[i]; return [v & 255, (v >> 8) & 255, (v >> 16) & 255]; }; })();
const PAL = (() => { const src = fs.readFileSync(path.join(ROOT, 'bitbox/js/core.js'), 'utf8'); const m = src.match(/const PAL = (\{[\s\S]*?\});/); return eval('(' + m[1] + ')'); })();
const rgbOf = c => { const h = c[0] === '#' ? c : PAL[c]; return [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); };
const OK = []; for (let i = 0; i < 64; i++) { const lo = i & 15; if (lo >= 14 || i === 0x0D || i === 0x1D) continue; OK.push(i); }
const near = (rgb, noBlack) => { let b = 0x0F, bd = 1e9; for (const i of OK.concat([0x0F])) { if (noBlack && (i === 0x0F || i === 0x0D)) continue; const c = NESP(i), d = 2 * (c[0] - rgb[0]) ** 2 + 4 * (c[1] - rgb[1]) ** 2 + 3 * (c[2] - rgb[2]) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
const nes = (c, k) => near(rgbOf(c).map(v => v * (k == null ? 1 : k)));
const ramp = (c, k, list) => { const w = rgbOf(c).map(v => v * k), lum = q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]; let b = list[0], bd = 1e9; for (const i of list) { const d = Math.abs(lum(NESP(i)) - lum(w)); if (d < bd) { bd = d; b = i; } } return b; };
const lighter = (base, lit) => { const a = nes(base), b = nes(lit); return a !== b ? b : a >= 0x30 ? 0x30 : a + 0x10; };
const BLK = 0x0F;
const C = {
  cream: nes('7'), ink: nes('1'), inkLit: 0x12,   // (lit ink: the arcade's '3', #3d3a7a — $12 is its very hue; the nearest by distance, $2D, is grey)
  m: nes('m'), p: nes('p'), q: nes('q'), y: nes('y'), z: nes('z'), w: nes('7'),
  mL: nes('m'),   // (lit, the top face would go white and vanish into the cream: it keeps its yellow)
   pL: lighter('p', 's'), qL: lighter('q', 't'), yL: lighter('y', 'x'), zL: lighter('z', 'y'),
  yel: nes('#fff27a'), blue: nes('#c3c8ff'), dustC: nes('#f9f6e8'), dustG: nes('#9aa0b5'),
  trail: near(rgbOf('3').map(v => v * 0.45), true),
};

// ---- tiles: 8×8 cells of 2-bit pixels; BG and sprites share them (both pattern tables are CHR windows 0-1 here)
const tiles = [], tkey = new Map();
const keyOf = px => px.join('');
const flip = (px, h, v) => { const o = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o.push(px[(v ? 7 - y : y) * 8 + (h ? 7 - x : x)]); return o; };
function tileOf(px, sprite) {   // -> { t, fl } (fl: sprite mirror bits $40 H, $80 V)
  const k = keyOf(px); if (tkey.has(k)) return { t: tkey.get(k), fl: 0 };
  if (sprite) for (const [h, v, fl] of [[1, 0, 0x40], [0, 1, 0x80], [1, 1, 0xC0]]) { const k2 = keyOf(flip(px, h, v)); if (tkey.has(k2)) return { t: tkey.get(k2), fl }; }
  tkey.set(k, tiles.length); tiles.push(px); return { t: tiles.length - 1, fl: 0 };
}
tileOf(new Array(64).fill(3));   // tile 0: solid black (index 3) — the screen is cleared to it

// ---- the mark's parts as index maps (0 clear unless said)
const rows = p => p.rows.map(r => [...r]);
const PILL = rows(A.pill).map(r => r.map(c => c === '1' ? 1 : c === '7' ? 0 : 3));   // 0 white (backdrop), 1 rim, 3 outside
const PW = PILL[0].length, PH = PILL.length, CAP = Math.ceil(A.h / 2) + 2;
const LET = A.letters.map(l => ({ x: l.x, y: l.y, px: rows(l).map(r => r.map(c => c === '1' ? 1 : 0)) }));
const CUBE = rows(A.cube), CW = CUBE[0].length, CH = CUBE.length;
const LAYA = { m: 1, l: 1, p: 2, q: 3 }, LAYB = { '7': 1, y: 2, z: 3 };   // palette 0: top, left face, its foot; palette 1: the highlight, right face, its foot
const DOT = rows(A.dot).map(r => r.map(c => c === '.' ? 0 : 2));
const LY0 = Math.min(...LET.map(l => l.y)), LY1 = Math.max(...LET.map(l => l.y + l.px.length));

// ---- metasprites: an image (index maps per palette layer) cut into 8×8 sprites on a grid from (gx, gy)
const MS = [];
function metasprite(name, layers, gx, gy) {   // layers: [{ px: 2D, pal, ox, oy }] in front-first order; gx, gy: the grid origin in the same coordinates
  const spr = [];
  for (const L of layers) {
    const h = L.px.length, w = h ? L.px[0].length : 0;
    const c0 = Math.floor((L.ox - gx) / 8), c1 = Math.floor((L.ox + w - 1 - gx) / 8), r0 = Math.floor((L.oy - gy) / 8), r1 = Math.floor((L.oy + h - 1 - gy) / 8);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const px = []; let any = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = gx + c * 8 + x - L.ox, Y = gy + r * 8 + y - L.oy; const v = Y >= 0 && Y < h && X >= 0 && X < w ? L.px[Y][X] : 0; px.push(v); any |= v; }
      if (!any) continue;
      const T = tileOf(px, true);
      spr.push({ dx: gx + c * 8, dy: gy + r * 8, t: T.t, at: T.fl | L.pal });
    }
  }
  MS.push({ name, spr }); return MS.length - 1;
}
const scale2 = (src, w, h) => { const sh = src.length, sw = src[0].length;
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => src[Math.min(sh - 1, Math.floor((y + 0.5) * sh / h))][Math.min(sw - 1, Math.floor((x + 0.5) * sw / w))])); };
// the cube at a squash (sx, sy) about the middle of its foot, its two palette layers; positions relative to the mark
const SQ = [[1, 1], [1.25, 0.72], [1.18, 0.8], [0.92, 1.1], [0.95, 1.06], [1.04, 0.96], [1.02, 0.98]];
// the trail: the cube's shape in one layer (palette 3: every index the trail's colour), cut to its first k sprite rows
const SIL = CUBE.map(r => r.map(c => (LAYA[c] || LAYB[c]) ? 1 : 0));
const TRAILMS = [1, 2, 3, 4].map(k => metasprite('trail' + k, [{ px: SIL.slice(0, Math.min(CH, k * 8)), pal: 0, ox: A.cube.x, oy: A.cube.y }], A.cube.x, A.cube.y));
const CUBEMS = SQ.map(([sx, sy], i) => {
  const w = Math.round(CW * sx), h = Math.round(CH * sy), img = sx === 1 && sy === 1 ? CUBE : scale2(CUBE, w, h);
  const ox = A.cube.x + Math.round(CW / 2 - w / 2), oy = A.cube.y + CH - h;
  const lay = map => img.map(r => r.map(c => map[c] || 0));
  return metasprite('cube' + i, [{ px: lay(LAYA), pal: 0, ox, oy }, { px: lay(LAYB), pal: 1, ox, oy }], ox, oy);
});
// the letters on the screen's cell grid (so that a landed letter's cells are the very tiles it jumped as)
const gridX = -(X0 & 7), gridY = -(Y0 & 7);   // mark coordinates of a screen cell corner
const LETMS = LET.map((l, i) => metasprite('let' + i, [{ px: l.px, pal: 0, ox: l.x, oy: l.y }], gridX + 8 * Math.floor((l.x - gridX) / 8), gridY + 8 * Math.floor((l.y - gridY) / 8)));
const DOTMS = metasprite('dot', [{ px: DOT, pal: 0, ox: A.dot.x, oy: A.dot.y }], A.dot.x, A.dot.y);
const shape = s => s.map(r => [...r].map(c => c === '.' ? 0 : 1));
const STAR1 = metasprite('star1', [{ px: [[1]], pal: 0, ox: 0, oy: 0 }], 0, 0);
const STAR3 = metasprite('star3', [{ px: shape(['.7.', '777', '.7.']), pal: 0, ox: -1, oy: -1 }], -1, -1);
const STAR5 = metasprite('star5', [{ px: shape(['..7..', '..7..', '77777', '..7..', '..7..']), pal: 0, ox: -2, oy: -2 }], -2, -2);
const DUST2 = metasprite('dust2', [{ px: [[1, 1], [1, 1]], pal: 0, ox: 0, oy: 0 }], 0, 0);

// ---- the screen: the nametable as it stands, and the palette
const NT = new Array(32 * 30).fill(0), AT = new Array(64).fill(0);
const palNow = new Array(32).fill(BLK);
const ease = { in2: x => x * x, outBack: x => { const c = 1.9; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; } };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const STARS = [[-14, 6, 100], [204, 12, 106], [186, -10, 113], [6, 58, 118], [120, -12, 124], [-6, 34, 131], [212, 44, 109]].map(([x, y, t]) => [sc(x), sc(y), t]);
const LIFT = [3, 5, 5, 3, 1, 0].map(sc), JOLT = [2, -1, 1, 0].map(sc);
const stream = []; let maxCost = 0, maxSpr = 0, maxLine = 0;

for (let t = 0; t < END; t++) {
  const ent = [];   // VRAM entries: [addr, bytes, down]
  // ---- the background picture of this frame (cells wholly black are left as they are: black either way)
  const want = new Map();   // cell index -> tile
  if (t < 12) {   // the warm-up line, then the band of light opening (index 2), 8-dot rows, symmetric about line 120
    const lw = Math.min(W, W * (t + 1) / 4), lh = t < 5 ? 1 : 16 * Math.max(1, Math.round((1 + (t - 4) * (H / 16)) / 16));
    const x0 = Math.round(W / 2 - lw / 2), x1 = x0 + Math.round(lw);
    for (let r = 0; r < 30; r++) for (let c = 0; c < 32; c++) {
      if (c * 8 < x0 || c * 8 >= x1) continue;
      let px;
      if (lh === 1) { if (r !== 15) continue; px = Array.from({ length: 64 }, (_, i) => i < 8 ? 2 : 3); }
      else { if (r * 8 < 120 - lh / 2 || r * 8 >= 120 + lh / 2) continue; px = new Array(64).fill(2); }
      want.set(r * 32 + c, tileOf(px).t);
    }
  }
  const flash = t >= 96 && t < 99;
  if (t >= 44) {   // the pill and the letters that have landed
    const k = clamp((t - 44) / 18, 0, 1), w0 = A.cube.x + CW + sc(10);
    const wantW = t >= 62 ? PW : Math.max(w0, Math.round(w0 + (PW - w0) * ease.outBack(k)));
    // the right cap goes where the whole pill has it, less whole cells (its cells are the same then)
    let left = PW - CAP; if (wantW < PW) left = PW - CAP - 8 * Math.round((PW - wantW) / 8);
    left = Math.max(left, PW - CAP - 8 * Math.floor((PW - CAP - (w0 - CAP)) / 8));
    const img = Array.from({ length: A.h }, () => new Array(A.w).fill(3));
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      let sx; if (x < left) sx = x; else if (x < left + CAP) sx = PW - CAP + (x - left); else continue;
      img[A.pill.y + y][A.pill.x + x] = PILL[y][sx];
    }
    // (a letter's last frame of the jump, a dot up, is drawn here too: then only one letter at a time is sprites)
    LET.forEach((l, i) => { const u = t - (64 + i * 4); if (u >= 4) { const ly = u < 5 ? LIFT[u] : 0; l.px.forEach((r, y) => r.forEach((v, x) => { if (v) img[l.y + y - ly][l.x + x] = 1; })); } });
    for (let r = Math.floor(Y0 / 8); r * 8 < Y0 + A.h; r++) for (let c = Math.floor(X0 / 8); c * 8 < X0 + A.w; c++) {
      const px = []; let any = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = c * 8 + x - X0, Y = r * 8 + y - Y0; const v = X >= 0 && Y >= 0 && X < A.w && Y < A.h ? img[Y][X] : 3; px.push(v); any |= v !== 3; }
      if (any) want.set(r * 32 + c, tileOf(px).t);
    }
  }
  // cells to write: runs along a row
  const ch = [...want].filter(([i, v]) => NT[i] !== v).map(([i]) => i).sort((a, b) => a - b);
  for (let i = 0; i < ch.length;) {
    let j = i; while (j + 1 < ch.length && ch[j + 1] - ch[j] <= 4 && ((ch[j + 1] / 32) | 0) === ((ch[i] / 32) | 0)) j++;
    const a = ch[i], b = ch[j], bytes = []; for (let q = a; q <= b; q++) { const v = want.has(q) ? want.get(q) : NT[q]; bytes.push(v); NT[q] = v; }
    ent.push([0x2000 + a, bytes, true]); i = j + 1;
  }
  // ---- the band of light: the lit palette (1) on the attribute squares it covers (rows of the mark: its lines -8..39)
  const bandAt = t >= 99 && t < 122 ? (() => { const k = (t - 99) / 22; return -sc(30) + k * (A.w + sc(70)); })() : null;
  const bandHits = (x0, x1, y) => { if (bandAt == null) return false; const xl = bandAt - sc(22) * (y + sc(4)) / (A.h + sc(8)); return xl < x1 && xl + sc(16) > x0; };
  const at = new Array(64).fill(0);
  // (only the letters' rows of squares: lit squares of the rim read as stray bars)
  if (bandAt != null) for (let qy = (Y0 + LY0) >> 4; qy * 16 < Y0 + LY1; qy++) for (let qx = Math.floor(X0 / 16); qx * 16 < X0 + A.w; qx++) {
    if (!bandHits(qx * 16 - X0, qx * 16 + 16 - X0, qy * 16 + 8 - Y0)) continue;
    const ai = (qy >> 1) * 8 + (qx >> 1), sh = ((qy & 1) << 2) | ((qx & 1) << 1); at[ai] |= 1 << sh;
  }
  const ac = []; for (let i = 0; i < 64; i++) if (at[i] !== AT[i]) ac.push(i);
  for (let i = 0; i < ac.length;) { let j = i; while (j + 1 < ac.length && ac[j + 1] - ac[j] <= 3) j++;
    const bytes = []; for (let q = ac[i]; q <= ac[j]; q++) { bytes.push(at[q]); AT[q] = at[q]; } ent.push([0x23C0 + ac[i], bytes]); i = j + 1; }
  // ---- the palette
  const fade = t >= 150 ? Math.min(4, 1 + ((t - 150) >> 2)) : 0;
  const cubeLit = flash || bandHits(A.cube.x, A.cube.x + CW, A.cube.y + CH / 2);
  const P = new Array(32).fill(BLK);
  // (the warm-up's colour, fading: the nearest step of a white or a blue ramp, so its hue stays)
  const warmC = t < 12 ? ramp(t < 4 ? '#ffffff' : '#c3c8ff', 1 - t / 12, t < 4 ? [0x20, 0x10, 0x00, 0x2D, BLK] : [0x32, 0x22, 0x00, 0x2D, BLK]) : BLK;
  P[0] = C.cream; P[1] = flash ? C.inkLit : C.ink; P[2] = warmC; P[3] = BLK;
  P[5] = C.inkLit; P[6] = BLK; P[7] = BLK;
  P[17] = cubeLit ? C.mL : C.m; P[18] = cubeLit ? C.pL : C.p; P[19] = cubeLit ? C.qL : C.q;
  P[21] = C.w; P[22] = cubeLit ? C.yL : C.y; P[23] = cubeLit ? C.zL : C.z;
  P[25] = C.w;
  // palette 3: the trail (12-39), the dust (40-51: cream, then grey), the letters' ink (64-89), then the stars' blue; index 2: the dot's white
  P[29] = t < 40 ? C.trail : t < 52 ? (t - 40 < 6 ? C.dustC : C.dustG) : t < 90 ? C.ink : C.blue;
  P[30] = t < 40 ? C.trail : C.w; P[31] = t < 40 ? C.trail : BLK;
  // the fade: the Famicom's own, a brightness row down a step (the hue kept)
  if (fade) for (let i = 0; i < 32; i++) if ((i & 3) || i === 0) { let c = P[i]; if (c === BLK) continue; if (c === 0x30) c = 0x20; c -= 0x10 * fade; P[i] = c < 0 ? BLK : c; }
  const pc = []; for (let i = 0; i < 32; i++) if ((i & 3) && P[i] !== palNow[i]) pc.push(i); else if (i === 0 && P[0] !== palNow[0]) pc.push(0);
  for (let i = 0; i < pc.length;) { let j = i; while (j + 1 < pc.length && pc[j + 1] - pc[j] <= 3 && (pc[j + 1] < 16) === (pc[i] < 16)) j++;   // ($3F10 mirrors the backdrop: never written)
    const bytes = []; for (let q = pc[i]; q <= pc[j]; q++) { if (q === 16) throw new Error('palette run over $3F10'); bytes.push(P[q]); palNow[q] = P[q]; } ent.push([0x3F00 + pc[i], bytes]); i = j + 1; }
  // ---- the budget
  const cost = ent.reduce((s, e) => s + e[1].length + VB_ENTRY, 0), size = ent.reduce((s, e) => s + e[1].length + 3, 0);
  if (cost > VB_COST - 4 || size > VBUF) throw new Error(`frame ${t}: VRAM writes cost ${cost}, ${size} bytes`);
  maxCost = Math.max(maxCost, cost);
  // ---- sprites, front first: [metasprite, x, y (relative to the mark), palette or 4 = its own]
  const S = [];
  const put = (ms, dx, dy, pal, opt) => S.push([ms, dx, dy, pal == null ? 4 : pal, opt]);
  let jy = 0; if (t >= 40 && t < 44) jy = JOLT[t - 40];
  // stars (front)
  const star = (x, y, u, slow) => { const n = slow ? u >> 1 : u; if (n >= 12) return;
    const ms = n < 2 || n >= 9 ? STAR1 : n < 4 || n >= 7 ? STAR3 : STAR5, pal = n === 4 || n === 5 ? 2 : n < 4 ? 0 : 3;
    put(ms, Math.round(x), Math.round(y), pal); };
  for (const [sx, sy, s0] of STARS) if (t >= s0 && t < s0 + 26) star(sx, sy, t - s0, true);
  if (t >= 92 && t < 104) star(A.dot.x + (DOT[0].length >> 1), A.dot.y - sc(3), t - 92, false);
  // the dust
  if (t >= 40 && t < 52) { const u = t - 40, x = A.cube.x + CW / 2, y = A.cube.y + CH;
    for (const [vx, vy] of [[-1.6, -1.1], [-1.1, -1.7], [-2.2, -0.5], [1.6, -1.1], [1.1, -1.7], [2.2, -0.5]]) {
      const px = x + vx * u * 3.2 * KS * (1 - u / 30), py = y + (vy * u * 2 + 0.25 * u * u) * KS;
      if (u) put(u < 5 ? DUST2 : STAR1, Math.round(px), Math.round(py) - 2 + jy, 3, true); } }   // (at u 0 they are all under the cube)
  // the dot of the i
  if (t >= 84) { const u = t - 84; let dy = 0;
    if (u < 8) dy = -Math.round(sc(40) * (1 - ease.in2(u / 8))); else if (u < 13) dy = -sc([0, 2, 3, 2, 0][u - 8]);
    put(DOTMS, 0, dy, u >= 8 && u < 10 ? 3 : 4); }
  // the letters jumping in (white for their first 2 frames), until they land in the background
  LET.forEach((l, i) => { const u = t - (64 + i * 4); if (u < 0 || u >= 4) return; put(LETMS[i], 0, -LIFT[u], u < 2 && !flash ? 2 : 3); });
  // the cube, and its trail
  if (t >= 12) {
    const k = clamp((t - 12) / 28, 0, 1), fallTo = Y0 + A.cube.y + CH + sc(4);
    const fall = t < 40 ? -Math.round(fallTo * (1 - ease.in2(k))) : 0;
    const sqi = t >= 40 && t < 46 ? t - 40 + 1 : 0;
    put(CUBEMS[sqi], 0, fall + jy);
    if (t < 40) { const kk = clamp((t - 1.5 - 12) / 28, 0, 1), f2 = -Math.round(fallTo * (1 - ease.in2(kk)));
      if (f2 - fall < -sc(3)) {   // the sprite rows of it wholly above the cube's top line (8×8 rows from its own top)
        const k = Math.min(4, Math.floor((fall - f2) / 8)); if (k > 0) put(TRAILMS[k - 1], 0, f2, 3); } }
  }
  // (a metasprite with no sprite on the screen is left out: the cube high above at the start of its fall)
  for (let i = S.length - 1; i >= 0; i--) { const [ms, dx, dy] = S[i]; if (!MS[ms].spr.some(s => { const x = X0 + dx + s.dx, y = Y0 + dy + s.dy; return x >= 0 && x <= 255 && y >= 0 && y <= 238; })) S.splice(i, 1); }
  // the dust gives way where a line would have more than 8 sprites (it is the least of it)
  { const lines = new Array(240).fill(0), add = (e, k) => { for (const sp of MS[e[0]].spr) { const y = Y0 + e[2] + sp.dy; for (let q = 0; q < 8; q++) if (y + q >= 0 && y + q < 240) lines[y + q] += k; } };
    S.filter(e => !e[4]).forEach(e => add(e, 1));
    for (let i = 0; i < S.length; i++) if (S[i][4]) { add(S[i], 1); if (Math.max(...lines) > 8) { add(S[i], -1); S.splice(i--, 1); } } }
  // check: on screen, at most 64 sprites and 8 on a line
  const lines = new Array(240).fill(0); let ns = 0;
  for (const [ms, dx, dy] of S) for (const s of MS[ms].spr) { const x = X0 + dx + s.dx, y = Y0 + dy + s.dy; if (x < 0 || x > 255 || y < 0 || y > 238) continue; ns++; for (let k = 0; k < 8; k++) if (y + k < 240) lines[y + k]++; }
  const ml = Math.max(...lines.slice(8, 232)); if (ml > 8) throw new Error(`frame ${t}: ${ml} sprites on a line`); if (ns > 64) throw new Error(`frame ${t}: ${ns} sprites`);
  maxSpr = Math.max(maxSpr, ns); maxLine = Math.max(maxLine, ml);
  for (const [, dx, dy] of S) if (dx - XB < -128 || dx - XB > 127 || dy + YB < -128 || dy + YB > 127) throw new Error(`frame ${t}: offset ${dx},${dy}`);
  stream.push({ ent, S });
}

// ---- tiles out: 64 to a bank, windows 0-3
if (tiles.length > 256) throw new Error('boot logo: ' + tiles.length + ' tiles');
const tid = i => i;   // the tile number as the PPU sees it
const chrBytes = px => { const b = new Array(16).fill(0); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = px[y * 8 + x]; if (v & 1) b[y] |= 0x80 >> x; if (v & 2) b[8 + y] |= 0x80 >> x; } return b; };
const banks = []; tiles.forEach((px, i) => { if (!(i & 63)) banks.push(new Array(1024).fill(0)); chrBytes(px).forEach((v, k) => { banks[i >> 6][(i & 63) * 16 + k] = v; }); });
fs.mkdirSync(path.join(__dirname, '../build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../build/boot-chr.json'), JSON.stringify({ banks }));

// ---- the stream and the metasprites out
const hx = v => '$' + (v & 255).toString(16).padStart(2, '0');
const L = ['; generated by tools/bootlogo.js — do not edit', `BOOT_END = ${END}`, `BOOT_X0 = ${X0}`, `BOOT_Y0 = ${Y0}`, `BOOT_YB = ${Y0 - YB}`, `BOOT_XB = ${X0 + XB}`, '.segment "SCREENS"'];
L.push('boot_ms_lo: .byte ' + MS.map((_, i) => '<boot_ms' + i).join(','));
L.push('boot_ms_hi: .byte ' + MS.map((_, i) => '>boot_ms' + i).join(','));
MS.forEach((m, i) => L.push(`boot_ms${i}: .byte ${m.spr.length}` + m.spr.map(s => ',' + [s.dy, tid(s.t), s.at, s.dx].map(hx).join(',')).join('') + `   ; ${m.name}`));
let bytes = 0;
L.push('boot_stream:');
stream.forEach((f, t) => {
  const b = [];
  for (const [a, d, nt] of f.ent) b.push(d.length, a >> 8, a & 255, ...(nt ? d.map(tid) : d));   // (cells: the PPU's tile numbers)
  b.push(0);
  for (const [ms, dx, dy, pal] of f.S) b.push(ms | (pal << 5), (dx - XB) & 255, (dy + YB) & 255);
  b.push(0xFF);
  bytes += b.length;
  for (let j = 0; j < b.length; j += 32) L.push('  .byte ' + b.slice(j, j + 32).map(hx).join(',') + (j ? '' : '   ; ' + t));
});
fs.writeFileSync(path.join(__dirname, '../src/gen/boot.inc'), L.join('\n') + '\n');
console.error(`boot logo: ${tiles.length} tiles (${banks.length} CHR banks), ${MS.length} metasprites, stream ${bytes} bytes, VRAM cost at most ${maxCost}, sprites at most ${maxSpr} (${maxLine} on a line); colours ${JSON.stringify(Object.fromEntries(Object.entries(C).map(([k, v]) => [k, hx(v)])))}`);
