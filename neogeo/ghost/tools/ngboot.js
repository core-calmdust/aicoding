// GHOST TRAIN (NEOGEO): the BITBOX boot logo — the maker's logo and sound logo as the cartridge starts (こあ2 2026-12-13
// 「移植盤と含めた各ゲーム、bitboxロゴとサウンドロゴを起動時につけてください」; こあ 2026-12-16「起動ロゴがない」), the arcade's
// (bitbox/js/bootlogo.js) frame by frame, as the NEOGEO PETTANTAN! does it (neogeo/mochi/tools/ngart7.js, of which this is
// a copy for the ghost's art tools). Called by tools/ngart.js. The dots are the arcade's (bitbox/js/bootart.js, size L);
// the tune is song SONG_LOGO (bitbox/js/bootsnd.js through tools/gtmusic.js).
//   - every picture it draws (the pill at each width and squash it grows through, the cube at each squash, the letters,
//     the dot, the whole mark, the band of light at each step, the twinkles, the dust, the warm-up line) is a frame of
//     raw-index tiles, the mark's colours in fixed slots, so one frame shows in any of the boot's palettes
//   - BOOT_DL: for each frame, its draws (frame, x, y, palette), front first; src/boot.c puts them up
//   - the fade (the arcade's black veil at a quarter a step) is the palettes darkened: BOOT_PAL[level]
// The palettes are the stage's (BG_PAL0..): the boot runs before any screen loads them.
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function (X) {
  const { addIdx, RGB: RGBL, pal0 } = X;   // addIdx(name, w, h, flat indices) -> frame number
  const ROOT = path.join(__dirname, '../../..');
  const sb = {}; sb.window = sb;
  new Function('window', fs.readFileSync(path.join(ROOT, 'bitbox/js/bootart.js'), 'utf8'))(sb);
  const A = sb.BB_BOOTART.L;
  const W = 320, H = 224, END = 166;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const SLOT = {}; let ns = 1;
  for (const p of [A.pill, A.dot, A.cube, ...A.letters]) for (const r of p.rows) for (const c of r) if (c !== '.' && !SLOT[c]) SLOT[c] = ns++;
  if (ns > 15) throw new Error('boot: too many colours');
  const LIT = { D: '7', '1': '3', m: 'l', l: '7', p: 's', q: 't', y: 'x', z: 'y', '7': '7', a: '7' };   // bootlogo.js LIT
  const markPal = map => { const s = new Array(16).fill(null); for (const l in SLOT) s[SLOT[l]] = RGBL[map ? map(l) : l]; return s; };
  const one = rgb => { const s = new Array(16).fill(null); s[15] = rgb; return s; };
  const dark = RGBL['3'], mul = (c, k) => c.map(v => v * k);
  const PALS = {
    mark: markPal(), lit: markPal(l => LIT[l] || l), white: markPal(() => '7'),
    tr1: markPal(() => '3').map(c => c && mul(dark, 0.45)), tr2: markPal(() => '3').map(c => c && mul(dark, 0.22)),
    sy: one(hex('#fff27a')), sw: one(hex('#ffffff')), sb: one(hex('#c3c8ff')), dc: one(hex('#f9f6e8')), dg: one(hex('#9aa0b5')),
  };
  const PN = Object.keys(PALS), PNUM = {}; PN.forEach((k, i) => { PNUM[k] = pal0 + i; });
  const PWARM = pal0 + PN.length;
  const word = rgb => {
    if (!rgb) return 0;
    const c = v => Math.max(0, Math.min(31, Math.round(v * 31 / 255))), R = c(rgb[0]), G = c(rgb[1]), B = c(rgb[2]);
    return ((R & 1) << 14) | ((G & 1) << 13) | ((B & 1) << 12) | ((R >> 1) << 8) | ((G >> 1) << 4) | (B >> 1);
  };
  const fkey = new Map(); let nf = 0;
  const frameOf = rows => {
    const h = rows.length, w = h ? rows[0].length : 0; if (!w || !h) return -1;
    const k = w + 'x' + h + ':' + rows.map(r => r.join(',')).join('/');
    if (fkey.has(k)) return fkey.get(k);
    const d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = rows[y][x] || 0;
    const f = addIdx('boot' + (nf++ ? nf - 1 : '_mark'), w, h, d); fkey.set(k, f); return f;
  };
  const partRows = p => p.rows.map(r => [...r].map(c => c === '.' ? 0 : SLOT[c]));
  const scaleRows = (src, w, h) => { const sh = src.length, sw = src[0].length;
    return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => src[Math.min(sh - 1, Math.floor((y + 0.5) * sh / h))][Math.min(sw - 1, Math.floor((x + 0.5) * sw / w))])); };
  const P = { pill: partRows(A.pill), cube: partRows(A.cube), dot: partRows(A.dot), letters: A.letters.map(partRows) };
  const CAP = Math.ceil(A.h / 2) + 2, PW = P.pill[0].length, PH = P.pill.length;
  const pillRows = (w, hh) => {
    let rows;
    if (w >= PW) rows = P.pill.map(r => r.slice());
    else { const left = Math.max(0, w - CAP); rows = P.pill.map(r => r.slice(0, left).concat(r.slice(PW - CAP))); }
    return hh === PH ? rows : scaleRows(rows, rows[0].length, hh);
  };
  const full = Array.from({ length: A.h }, () => new Array(A.w).fill(0));
  const stamp = (g, p, rows) => rows.forEach((r, y) => r.forEach((v, x) => { if (v) g[p.y + y][p.x + x] = v; }));
  stamp(full, A.pill, P.pill); A.letters.forEach((l, i) => stamp(full, l, P.letters[i])); stamp(full, A.dot, P.dot); stamp(full, A.cube, P.cube);
  const F_FULL = frameOf(full);
  const F_LET = P.letters.map(r => frameOf(r)), F_DOT = frameOf(P.dot);
  const STAR = ['..7..', '..7..', '77777', '..7..', '..7..'], STAR2 = ['.7.', '777', '.7.'];
  const shape = s => s.map(r => [...r].map(c => c === '.' ? 0 : 15));
  const F_S1 = frameOf([[15]]), F_S3 = frameOf(shape(STAR2)), F_S5 = frameOf(shape(STAR));
  const F_D2 = frameOf([[15, 15], [15, 15]]);
  const ease = { in2: x => x * x, outBack: x => { const c = 1.9; x -= 1; return 1 + (c + 1) * x * x * x + c * x * x; } };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const X0 = Math.round(W / 2 - A.w / 2), Y0 = Math.round(H * 0.5 - A.h / 2);
  const STARS = [[-14, 6, 100], [204, 12, 106], [186, -10, 113], [6, 58, 118], [120, -12, 124], [-6, 34, 131], [212, 44, 109]];
  const DL = [], WARM = [];
  for (let t = 0; t < END; t++) {
    const L = [], put = (f, x, y, p) => { if (f >= 0) L.push([f, x, y, PNUM[p]]); };
    if (t < 12) {
      const a = 1 - t / 12, lw = Math.min(W, W * (t + 1) / 4), lh = t < 4 ? 1 : 1 + (t - 4) * (H / 16);
      const w = Math.round(lw), h = Math.max(1, Math.round(lh));
      const f = frameOf(Array.from({ length: h }, () => new Array(w).fill(15)));
      L.push([f, Math.round(W / 2 - lw / 2), Math.round(H / 2 - lh / 2), PWARM]);
      WARM.push(word(mul(t < 4 ? [255, 255, 255] : hex('#c3c8ff'), a)));
    }
    let jy = 0; if (t >= 40 && t < 44) jy = [2, -1, 1, 0][t - 40];
    const ox = X0, oy = Y0 + jy;
    const flash = t >= 96 && t < 99, S = flash ? 'lit' : 'mark';
    const settled = t >= 97;
    if (settled) put(F_FULL, ox, oy, S);
    else {
      if (t >= 44) {
        const k = clamp((t - 44) / 18, 0, 1), w0 = A.cube.x + A.cube.rows[0].length + 10;
        const want = t >= 62 ? PW : Math.round(w0 + (PW - w0) * ease.outBack(k));
        const sy = t < 48 ? [0.5, 0.75, 1.12, 1.04][t - 44] : 1, hh = Math.round(PH * sy);
        put(frameOf(pillRows(Math.max(w0, want), hh)), ox + A.pill.x, Math.round(oy + A.pill.y + PH / 2 - hh / 2), S);
      }
      for (let i = 0; i < 6; i++) {
        const t0 = 64 + i * 4; if (t < t0) continue;
        const u = t - t0, lift = u < 6 ? [3, 5, 5, 3, 1, 0][u] : 0;
        put(F_LET[i], ox + A.letters[i].x, oy + A.letters[i].y - lift, u < 2 && !flash ? 'white' : S);
      }
      if (t >= 84) {
        const u = t - 84; let dy = 0;
        if (u < 8) dy = -Math.round(40 * (1 - ease.in2(u / 8))); else if (u < 13) dy = -[0, 2, 3, 2, 0][u - 8];
        put(F_DOT, ox + A.dot.x, oy + A.dot.y + dy, u >= 8 && u < 10 ? 'white' : S);
      }
    }
    if (t >= 84 && t - 84 >= 8 && t - 84 < 20) star(L, ox + A.dot.x + (A.dot.rows[0].length >> 1), oy + A.dot.y - 3, t - 92, false);
    if (t >= 12 && !settled) {
      const c = A.cube, cw = c.rows[0].length, ch = c.rows.length, k = clamp((t - 12) / 28, 0, 1);
      const fall = t < 40 ? -Math.round((oy + c.y + ch + 4) * (1 - ease.in2(k))) : 0;
      if (t < 40) for (let j = 1; j <= 2; j++) {
        const kk = clamp((t - j * 1.5 - 12) / 28, 0, 1), f2 = -Math.round((oy + c.y + ch + 4) * (1 - ease.in2(kk)));
        if (f2 - fall < -3) put(frameOf(P.cube), ox + c.x, oy + c.y + f2, j === 1 ? 'tr1' : 'tr2');
      }
      const sq = t >= 40 && t < 48 ? [[1.25, 0.72], [1.18, 0.8], [0.92, 1.1], [0.95, 1.06], [1.04, 0.96], [1.02, 0.98], [1, 1], [1, 1]][t - 40] : [1, 1];
      const w = Math.round(cw * sq[0]), h = Math.round(ch * sq[1]);
      const rows = w === cw && h === ch ? P.cube : scaleRows(P.cube, w, h);
      put(frameOf(rows), Math.round(ox + c.x + cw / 2 - w / 2), Math.round(oy + c.y + ch - h + fall), S);
      if (t >= 40 && t < 52) dust(L, ox + c.x + cw / 2, oy + c.y + ch, t - 40);
    }
    if (t >= 99 && t < 122) {
      const k = (t - 99) / 22, bx = -30 + k * (A.w + 70);
      const inside = (x, y) => { const yy = y + 0.5, xl = bx - 22 * (yy + 4) / (A.h + 8), xx = x + 0.5; return xx >= xl && xx < xl + 16; };
      let x0 = 1e9, x1 = -1;
      const g = full.map((r, y) => r.map((v, x) => { if (v && inside(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); return v; } return 0; }));
      if (x1 >= 0) put(frameOf(g.map(r => r.slice(x0, x1 + 1))), ox + x0, oy, 'lit');
    }
    for (const [sx, sy, s0] of STARS) if (t >= s0 && t < s0 + 26) star(L, ox + sx, oy + sy, t - s0, true);
    DL.push(L.reverse());
  }
  function star(L, x, y, u, slow) {
    const n = slow ? u >> 1 : u; if (n >= 12) return;
    const big = n < 2 || n >= 9 ? 0 : n < 4 || n >= 7 ? 1 : 2, w = [1, 3, 5][big];
    const p = n === 4 || n === 5 ? 'sw' : n < 4 ? 'sy' : 'sb';
    L.push([[F_S1, F_S3, F_S5][big], Math.round(x - (w >> 1)), Math.round(y - (w >> 1)), PNUM[p]]);
  }
  function dust(L, x, y, u) {
    const Pd = [[-1.6, -1.1], [-1.1, -1.7], [-2.2, -0.5], [1.6, -1.1], [1.1, -1.7], [2.2, -0.5]];
    const p = u < 6 ? 'dc' : 'dg';
    for (const [vx, vy] of Pd) {
      const px = x + vx * u * 3.2 * (1 - u / 30), py = y + vy * u * 2 + 0.25 * u * u;
      L.push([u < 5 ? F_D2 : F_S1, Math.round(px), Math.round(py) - 2, PNUM[p]]);
    }
  }
  const ents = [], offs = [];
  for (const L of DL) { offs.push(ents.length / 4); for (const e of L) ents.push(e[0], e[1] & 0xFFFF, e[2] & 0xFFFF, e[3]); }
  offs.push(ents.length / 4);
  const fadePal = lv => PN.flatMap(k => PALS[k].map(c => word(c && mul(c, 1 - lv / 4))));
  let c = `const u16 BOOT_DL[${ents.length}] = {${ents.join(',')}};\nconst u16 BOOT_DLO[${offs.length}] = {${offs.join(',')}};\n`;
  c += `const u16 BOOT_PAL[5][${PN.length * 16}] = {${[0, 1, 2, 3, 4].map(lv => '{' + fadePal(lv).join(',') + '}').join(',')}};\n`;
  c += `const u16 BOOT_WARM[12] = {${WARM.join(',')}};\n`;
  let h = `extern const u16 BOOT_DL[], BOOT_DLO[], BOOT_PAL[5][${PN.length * 16}], BOOT_WARM[12];\n`;
  h += `#define BOOT_END ${END}\n#define BOOT_NPAL ${PN.length}\n#define BOOT_PAL0 ${pal0}\n#define BOOT_PWARM ${PWARM}\n`;
  console.log('boot logo: frames', fkey.size, 'draws', ents.length / 4, 'max a frame', Math.max(...DL.map(l => l.length)));
  return { c, h };
};
