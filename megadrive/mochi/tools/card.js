// PETTANTAN! (Mega Drive): the stage card (the moonlit hand scroll the browser version unrolls as a stage opens,
// bitbox/games/mochi/game.js drawIntro), made ahead of time as tiles: drawing it on the 68000 would cost many frames.
//   node megadrive/mochi/tools/card.js   -> megadrive/mochi/data/card.c, card.h (+ /tmp/card_<n>.png previews)
// The card is a 320×96 block (40×12 cells) in the overlay canvas, coloured with the first sprite palette only (P2 in
// tools/gfx.js; the play overlay can use only the sprite palettes, and each 8×8 tile takes one palette), so run this
// again whenever gfx.js changes that palette. Map 0 is the bare scroll (paper, borders, rollers); maps 1..5 add the
// stage's number in red lacquer letters (the browser's own BBCard lettering, bitbox/js/stagecard.js), the Mochi King,
// his seal with the number, and the stage's name on its ribbon. The ROM unrolls map 0 from the middle, then copies in
// the parts of the stage's map one after another (src/draw.c draw_intro); the king's words are drawn at run time.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load } = require('./mdart.js');
const PO = require('./palopt.js');
const A = load(), PAL = A.PAL, FONT = A.BB.FONT, SPR = A.BB.SPR;
PO.setPal(PAL);
const ROOT = path.join(__dirname, '../../..'), OUT = path.join(__dirname, '../data');
const W = 320, H = 96, CW = 40, CH = 12;

// the sprite palette line the card uses, as letters (index 1..15), read back from the generated gfx.c
const gfxc = fs.readFileSync(path.join(OUT, 'gfx.c'), 'utf8');
const words = gfxc.match(/PAL_SPR\[32\] = \{([^}]*)\}/)[1].split(',').map(Number).slice(0, 16);
const SLOT = words.map((w, i) => i === 0 ? null : Object.keys(PAL).find(l => PO.mdWord(l) === w));
const nearest = l => { if (l == null) return 0; const i = SLOT.indexOf(l); if (i > 0) return i; let b = 1, bd = 1e9; for (let k = 1; k < 16; k++) { if (!SLOT[k]) continue; const d = PO.dist(l, SLOT[k]); if (d < bd) { bd = d; b = k; } } return b; };

// the browser's lettering (BBCard.glyph), run against a stand-in canvas that keeps the pixels
const RGB = {}; for (const k in PAL) { const h = PAL[k]; RGB[k] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
const RGB2L = {}; for (const k in RGB) RGB2L[RGB[k].join(',')] = RGB2L[RGB[k].join(',')] || k;
const doc = { createElement: () => { const cv = { width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: im => { cv.img = im; } }) }; return cv; } };
const sb = { BB: { PAL, RGB, FONT, D: {} }, document: doc, window: {}, Math };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'bitbox/js/stagecard.js'), 'utf8'), sb);
const K = sb.window.BBCard;

function picture(n) {   // n 0: the bare scroll; 1..5: stage n
  // the rows, top to bottom (each part on cell rows of its own, since the ROM copies the parts in one after another):
  // waves 3-12, red line 14, king/lettering/seal 11-43 (cell rows 1-5), ribbon 48-60 (rows 6-7), the king's words
  // 61-79 (drawn by the ROM: Japanese ink 63-78 and its shadow, draw.c draw_intro), red line 81, waves 83-92
  const img = new Array(W * H).fill(null);
  const set = (x, y, l) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H && l) img[y * W + x] = l; };
  const rect = (x, y, w, h, l) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, l); };
  const text = (s, x, y, l, sc) => { sc = sc || 1; for (const ch of String(s).toUpperCase()) { const f = FONT[ch]; if (f) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') rect(x + q * sc, y + r * sc, sc, sc, l); x += 8 * sc; } };
  const tw = (s, sc) => String(s).length * 8 * (sc || 1) - (sc || 1);
  // paper and its edges
  rect(8, 3, 304, 90, 'D'); rect(8, 4, 304, 1, 'E'); rect(8, 91, 304, 1, 'E');
  for (let x = 13; x < 312; x += 23) { set(x, 30 + (x * 7) % 40, 'E'); set(x + 9, 24 + (x * 13) % 44, 'E'); }
  // seigaiha borders (indigo waves, lavender rings, gold rim), as on the browser's scroll
  for (const y0 of [3, 83]) {
    rect(8, y0, 304, 10, '2');
    for (let y = 0; y < 10; y++) for (let x = 8; x < 312; x++) {
      let best = 99; for (const [cx, cy] of [[((x + 8) >> 4) * 16, 12], [(x >> 4) * 16 + 8, 18]]) { const d = Math.hypot(x - cx, y - cy); if (d < 12 && cy === 12) best = Math.min(best, d); else if (best === 99 && d < 12) best = d; }
      if (best === 99) continue; const r = Math.floor(best / 2); set(x, y0 + y, r === 5 ? 'm' : r % 2 ? '8' : '2');
    }
    rect(8, y0, 304, 1, 'm'); rect(8, y0 + 9, 304, 1, 'm');
  }
  rect(8, 14, 304, 1, 'q'); rect(8, 81, 304, 1, 'q');
  // the lacquered rollers, one cell wide at each end, with gold caps
  for (const rx of [0, 312]) { rect(rx + 1, 0, 6, 96, 'r'); rect(rx + 2, 0, 1, 96, 'q'); rect(rx + 5, 0, 1, 96, '1'); rect(rx, 0, 8, 3, 'm'); rect(rx, 93, 8, 3, 'm'); rect(rx, 0, 8, 1, '7'); rect(rx, 95, 8, 1, '1'); }
  if (!n) return img;
  // the stage number in red lacquer (same style as the browser card)
  const st = 'STAGE ' + n, sty = { s: 3, fill: ['p', 'p', 'q', 'q', 'q', 'r', 'r'], hi: 't', ol: '1', ol2: 'D', sh: 'E', sd: 2 };
  let x = Math.round(160 - K.w(st, sty) / 2); const pad = K.pad(sty), by = 18;
  for (const ch of st) {
    if (ch !== ' ') { const cv = K.glyph(ch, sty), d = cv.img.data; for (let yy = 0; yy < cv.img.height; yy++) for (let xx = 0; xx < cv.img.width; xx++) { const i = (yy * cv.img.width + xx) * 4; if (d[i + 3]) set(x - pad + xx, by - pad + yy, RGB2L[d[i] + ',' + d[i + 1] + ',' + d[i + 2]]); } }
    x += 24;
  }
  // the king (left) and his seal (right)
  const k = SPR.king0; k.rows.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) if (row[xx] !== '.') set(14 + xx, 11 + yy, row[xx]); });
  const sy = 16;   // the seal, level with the lettering
  rect(266, sy, 26, 26, 'q'); rect(268, sy + 2, 22, 1, 'D'); rect(268, sy + 23, 22, 1, 'D'); rect(268, sy + 2, 1, 22, 'D'); rect(289, sy + 2, 1, 22, 'D'); set(266, sy, 'D'); set(291, sy + 25, 'D'); set(291, sy + 3, 'p'); set(270, sy + 25, 'p');
  text(String(n), 279 - 7, sy + 6, 'D', 2); rect(271, sy + 6, 1, 3, 'p'); rect(283, sy + 16, 2, 1, 'p');
  // the ribbon with the stage's name
  const name = A.STAGES[n - 1].name, w = tw(name) + 28, rx = 160 - (w >> 1), ry = 48;
  rect(rx, ry, w, 13, '2'); rect(rx, ry + 1, w, 1, 'm'); rect(rx, ry + 11, w, 1, 'm');
  for (let i = 0; i < 6; i++) { rect(rx - 8 + i, ry + 1 + i, 8 - i, 1, '1'); rect(rx - 8 + i, ry + 11 - i, 8 - i, 1, '1'); rect(rx + w, ry + 1 + i, 8 - i, 1, '1'); rect(rx + w, ry + 11 - i, 8 - i, 1, '1'); }
  text(name, 160 - (tw(name) >> 1) + 1, ry + 4, '1'); text(name, 160 - (tw(name) >> 1), ry + 3, 'm');
  return img;
}

// tiles: 4bpp words (leftmost pixel in the high nibble), shared between the maps
const tiles = [], tix = new Map(), maps = [];
const blank = '0'.repeat(8 * 8);
tiles.push(new Array(8).fill(0)); tix.set(blank, 0);
for (let n = 0; n <= 5; n++) {
  const img = picture(n), map = [];
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    const ws = [], key = [];
    for (let y = 0; y < 8; y++) { let wv = 0; for (let x = 0; x < 8; x++) { const v = nearest(img[(cy * 8 + y) * W + cx * 8 + x]); wv = (wv * 16 + v) >>> 0; key.push(v.toString(16)); } ws.push(wv >>> 0); }
    const k = key.join(''); let t = tix.get(k); if (t == null) { t = tiles.length; tiles.push(ws); tix.set(k, t); }
    map.push(t);
  }
  maps.push(map);
  // a preview
  try {
    const png = require('./png.js'), px = [];
    for (let i = 0; i < W * H; i++) { const l = SLOT[nearest(img[i])], c = l ? RGB[l] : [40, 60, 40]; px.push(c[0], c[1], c[2]); }
    png.write('/tmp/card_' + n + '.png', W, H, px);
  } catch (e) {}
}
let c = '/* generated by megadrive/mochi/tools/card.js */\n#include "card.h"\n';
c += `const u32 CARD_TILES[${tiles.length * 8}] = {${tiles.map(t => t.map(v => '0x' + v.toString(16).toUpperCase()).join(',')).join(',\n')}};\n`;
c += `const u16 CARD_MAPS[6][${CW * CH}] = {\n${maps.map(m => '{' + m.join(',') + '}').join(',\n')}};\n`;
const h = `/* generated by megadrive/mochi/tools/card.js */\n#ifndef CARD_H\n#define CARD_H\n#include "md.h"\n#define CARD_CW ${CW}\n#define CARD_CH ${CH}\n#define CARD_NT ${tiles.length}\n#define CARD_PAL 2\n#define CARD_PC_RED 0x${(0x20 | nearest('q')).toString(16)}\n#define CARD_PC_DARK 0x${(0x20 | nearest('r')).toString(16)}\nextern const u32 CARD_TILES[];\nextern const u16 CARD_MAPS[6][${CW * CH}];\n#endif\n`;
fs.writeFileSync(path.join(OUT, 'card.c'), c); fs.writeFileSync(path.join(OUT, 'card.h'), h);
console.log('card: palette', SLOT.map(l => l || '.').join(''), 'tiles', tiles.length, '=', tiles.length * 32, 'bytes, maps', 6 * CW * CH * 2, 'bytes');
