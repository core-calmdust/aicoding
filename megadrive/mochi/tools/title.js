// PETTANTAN! (Mega Drive): the title screen's moon and logo, made ahead of time (drawing them on the 68000 took ~35 frames).
//   node megadrive/mochi/tools/title.js   -> megadrive/mochi/data/title.c, title.h (+ /tmp/title_<lang>.png previews)
// The logo is the browser's own dotLogo() (the cabinet logo drawn small and snapped to the palette), saved by
// tools/logo-export.js as art/logo_ja.png and art/logo_en.png. The moon is game.js drawAttract's: two discs and four
// craters, drawn with the canvas rule (pixel centres inside the circle). Then "DANGO COLLECTOR" in the arcade font.
// Output: two 16-colour palettes for the title, and per language a block of cells (tiles + map) that the ROM copies into
// its full-screen canvas; stars and the other texts are drawn there at run time.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { load } = require('./mdart.js');
const PO = require('./palopt.js');
const png = require('./png.js');
const A = load(), PAL = A.PAL, FONT = A.BB.FONT;
PO.setPal(PAL);
const FDY = -8;                         // menus sit 8 px higher than the browser's 240-line screen
const X0 = 8, Y0 = 0, CW = 38, CH = 14; // the block: cells (1..38, 0..12) -> pixels x 8..311, y 0..111 (browser y 8..119)

// ---- a minimal PNG reader (8-bit RGBA / RGB, not interlaced) ----
function readPng(file) {
  const b = fs.readFileSync(file); let p = 8, w, h, ct, idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('png: 8-bit, no interlace only'); }
    else if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('png: RGB(A) only');
  const raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), st = w * bpp, prev = Buffer.alloc(st), cur = Buffer.alloc(st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)]; raw.copy(cur, 0, y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let x = 0; x < st; x++) { const a = x >= bpp ? cur[x - bpp] : 0, u = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      const pr = f === 4 ? (() => { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? u : c; })() : 0;
      cur[x] = (cur[x] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? pr : 0)) & 255; }
    for (let x = 0; x < w; x++) { out[(y * w + x) * 4] = cur[x * bpp]; out[(y * w + x) * 4 + 1] = cur[x * bpp + 1]; out[(y * w + x) * 4 + 2] = cur[x * bpp + 2]; out[(y * w + x) * 4 + 3] = bpp === 4 ? cur[x * bpp + 3] : 255; }
    cur.copy(prev);
  }
  return { w, h, d: out };
}
const HEX = {}; for (const k in PAL) HEX[PAL[k].toLowerCase()] = k;
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

function picture(lang) {
  const W = 320, H = 240, img = new Array(W * H).fill(null);
  const set = (x, y, l) => { if (x >= 0 && y >= 0 && x < W && y < H) img[y * W + x] = l; };
  const arc = (cx, cy, r, l) => { for (let y = cy - r; y < cy + r; y++) for (let x = cx - r; x < cx + r; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy < r * r) set(x, y, l); } };
  arc(160, 74, 46, '6'); arc(160, 74, 43, 'D');
  for (const [x, y, r] of [[146, 60, 7], [176, 82, 5], [170, 56, 3], [150, 92, 4]]) arc(x, y, r, 'E');
  const L = readPng(path.join(__dirname, '../art/logo_' + lang + '.png'));
  const lx = Math.round(160 - L.w / 2), ly = 52 - 46;
  // dotLogo snaps the cabinet logo's soft edge to the palette, which leaves single dark-red pixels scattered along the
  // dark outline (they read as red specks on the black sky). A dark-red pixel that touches no letter colour is outline.
  const at = (x, y) => { if (x < 0 || y < 0 || x >= L.w || y >= L.h) return null; const o = (y * L.w + x) * 4;
    return L.d[o + 3] < 128 ? null : hex(L.d[o], L.d[o + 1], L.d[o + 2]); };
  const OUT = PAL['1'].toLowerCase(), SPECK = PAL['r'].toLowerCase();
  const fix = [];
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { if (at(x, y) !== SPECK) continue; let lone = true;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = at(x + dx, y + dy); if (n && n !== OUT && n !== SPECK) lone = false; }
    if (lone) fix.push((y * L.w + x) * 4); }
  const oc = [1, 3, 5].map(i => parseInt(OUT.slice(i, i + 2), 16));
  for (const o of fix) { L.d[o] = oc[0]; L.d[o + 1] = oc[1]; L.d[o + 2] = oc[2]; }
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const o = (y * L.w + x) * 4; if (L.d[o + 3] < 128) continue;
    const l = HEX[hex(L.d[o], L.d[o + 1], L.d[o + 2])]; if (!l) throw new Error('logo colour not in the palette'); set(lx + x, ly + y, l); }
  // "DANGO COLLECTOR", centred at y 82, with the 1-px shadow (D.text)
  const txt = 'DANGO COLLECTOR', tw = txt.length * 8 - 1, tx = Math.round(160 - tw / 2);
  for (const [dx, dy, l] of [[1, 1, '1'], [0, 0, 'm']]) [...txt].forEach((ch, i) => { const g = FONT[ch]; if (!g) return; for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') set(tx + i * 8 + q + dx, 82 + r + dy, l); });
  return img;
}

// the two palettes: P0 = the logo's colours, P1 = the moon's, the stars' and the texts', plus the logo colours that sit
// on the moon most often (tiles pick the palette that fits them best)
const pics = { ja: picture('ja'), en: picture('en') };
const cellsOf = img => { const out = []; for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) { const px = []; let any = false;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const l = img[(Y0 + cy * 8 + y - FDY) * 320 + X0 + cx * 8 + x]; px.push(l); if (l) any = true; }
  out.push(any ? px : null); } return out; };
const cells = { ja: cellsOf(pics.ja), en: cellsOf(pics.en) };
const LOGO = '17spqrlmnoxyz6'.split('');
const P0 = [null].concat(LOGO, ['9']);                    // 15 colours
const onMoon = {};
for (const k of ['ja', 'en']) for (const c of cells[k]) if (c && c.some(l => l === 'D' || l === 'E')) for (const l of c) if (l && l !== 'D' && l !== 'E' && l !== '6') onMoon[l] = (onMoon[l] || 0) + 1;
const P1 = [null, 'D', 'E', '6', '3', '5', '8'].concat(Object.keys(onMoon).sort((a, b) => onMoon[b] - onMoon[a]).slice(0, 9));
while (P1.length < 16) P1.push('3');
const near = (l, pal) => { let bi = 1, be = Infinity; for (let i = 1; i < pal.length; i++) if (pal[i]) { const e = PO.dist(l, pal[i]); if (e < be) { be = e; bi = i; } } return bi; };

let c = '/* generated by megadrive/mochi/tools/title.js — do not edit */\n#include "md.h"\n#include "title.h"\n';
c += `const u16 TITLE_PAL[32] = {${[P0, P1].map(p => p.map(l => l ? PO.mdWord(l) : 0).join(',')).join(',')}};\n`;
let h = `/* generated by megadrive/mochi/tools/title.js */\n#ifndef TITLE_H\n#define TITLE_H\n#define TITLE_CX ${X0 / 8}\n#define TITLE_CY ${Y0 / 8}\n#define TITLE_CW ${CW}\n#define TITLE_CH ${CH}\nextern const u16 TITLE_PAL[32];\n`;
let err = 0;
for (const k of ['ja', 'en']) {
  const tiles = [], map = [], prev = new Array(320 * 224 * 3).fill(0);
  cells[k].forEach((px, i) => {
    if (!px) { map.push(0); return; }
    const pals = [P0, P1]; let best = 0, be = Infinity;
    pals.forEach((pal, pi) => { let e = 0; for (const l of px) if (l) e += PO.dist(l, pal[near(l, pal)]); if (e < be) { be = e; best = pi; } });
    err += be;
    const pal = pals[best], words = [];
    for (let y = 0; y < 8; y++) { let w = 0; for (let x = 0; x < 8; x++) { const l = px[y * 8 + x]; w = (w << 4) | (l ? near(l, pal) : 0); } words.push(w >>> 0); }
    tiles.push(words); map.push((best << 13) | tiles.length);   /* tile numbers from 1; bit 13 = palette 1 */
    // preview
    const cx = i % CW, cy = (i / CW) | 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (words[y] >>> (28 - x * 4)) & 15; if (!v) continue; const rgb = PO.rgb8(pal[v]); const o = ((Y0 + cy * 8 + y) * 320 + X0 + cx * 8 + x) * 3; prev[o] = rgb[0]; prev[o + 1] = rgb[1]; prev[o + 2] = rgb[2]; }
  });
  png.write(`/tmp/title_${k}.png`, 320, 224, prev);
  c += `const u32 TITLE_TILES_${k.toUpperCase()}[${tiles.length * 8}] = {${tiles.map(t => t.map(w => '0x' + w.toString(16)).join(',')).join(',\n')}};\n`;
  c += `const u16 TITLE_MAP_${k.toUpperCase()}[${map.length}] = {${map.join(',')}};\n`;
  h += `extern const u32 TITLE_TILES_${k.toUpperCase()}[];\nextern const u16 TITLE_MAP_${k.toUpperCase()}[];\n`;
  console.log(k, tiles.length, 'tiles');
}
h += '#endif\n';
console.log('P0', P0.join(''), 'P1', P1.join(''), 'error', err);
fs.writeFileSync(path.join(__dirname, '../data/title.c'), c); fs.writeFileSync(path.join(__dirname, '../data/title.h'), h);
