/* GHOST TAXI — the textures of the town (claude/bitbox-taxi-spec.md §5): the house fronts and the ground.
   A facade is 64 texels a cell wide and 64 a unit high, laid out top to bottom: the roof band (TB units: eaves, gables,
   cornices, chimneys — see-through above the roofline), one upper floor (repeated for each floor), the ground floor.
   The renderer reads a wall of height n + TB as: roof band at the top, the upper floor n − 1 times, the ground floor.
   A texel's alpha says what it is: 0 nothing (the sky shows), 254 a light of its own (lit windows, lanterns, signs: the
   night does not darken it), 255 paint. Each texture has its mips (box-shrunk; the lights kept).
   The ground of a town is one big picture, 32 texels a cell, with the kerbs and pavements, the lane lines, the
   crossings, manholes and puddles, and the light of every lamp, window and place already laid into it. */
(function () {
'use strict';
const A = window.TaxiArt, { RAMP, H, hex, pack, col, rndOf } = A, TW = window.TaxiTown;
const U = 64, TBP = 48;   // texels a unit; rows in the roof band (= TB · U)
const FH = TBP + 2 * U;   // a facade texture's height
const EMIS = new Set();   // colours that are lights (alpha 254 after drawing)
const LIT = ['#fff6d4', '#ffe28a', '#ffbf4a', '#fffbe0', '#fff0a0', '#ffd25a', '#c6ffe6', '#8af5cf', '#f2fff8', '#ff9ccf', '#ffd0ec', '#ff6a5a', '#ffb0a0'];
for (const c of LIT) EMIS.add(pack(hex(c)));

/* ---------------- texture objects ---------------- */
function mipsOf(t) {
  t.m = [t]; let s = t;
  while (s.w > 2 && s.h > 2 && t.m.length < 5) {
    const w = s.w >> 1, h = s.h >> 1, d = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let n = 0, r = 0, g = 0, b = 0, em = 0;
      for (let k = 0; k < 4; k++) { const v = s.d[(y * 2 + (k >> 1)) * s.w + x * 2 + (k & 1)]; if (v >>> 24) { n++; r += v & 255; g += (v >>> 8) & 255; b += (v >>> 16) & 255; if ((v >>> 24) === 254) em++; } }
      if (n >= 2) d[y * w + x] = ((em ? 254 : 255) << 24 | ((b / n) | 0) << 16 | ((g / n) | 0) << 8 | ((r / n) | 0)) >>> 0;
    }
    s = { w, h, d }; t.m.push(s);
  }
  return t;
}
function fromCanvas(c, o) {
  const w = c.width, h = c.height, im = c.getContext('2d').getImageData(0, 0, w, h), src = new Uint32Array(im.data.buffer), d = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const v = src[i]; if ((v >>> 24) < 128) continue;
    const p = (v | 0xff000000) >>> 0; d[i] = EMIS.has(p) ? (p & 0x00ffffff | 0xfe000000) >>> 0 : p;
  }
  return mipsOf(Object.assign({ w, h, d }, o || {}));
}

/* =====================================================================================================
   Facades. draw(g, v, r): g is a 64 × FH canvas; v the variant (0–3); r a seeded random. Rows: 0–47 roof band,
   48–111 upper floor, 112–175 ground floor.
   ===================================================================================================== */
const R = (g, x, y, w, h, c) => H.rect(g, x, y, w, h, c);
const UP = TBP, GF = TBP + U;   // first row of the upper floor, of the ground floor
// a window: frame, glass lit or dark (lit: warm, the curtains' shadow), sill
function win(g, x, y, w, h, lit, o) {
  o = o || {};
  R(g, x - 1, y - 1, w + 2, h + 2, o.frame || 'ink:1');
  if (lit) { R(g, x, y, w, h, o.lc || '#ffbf4a'); R(g, x, y, w, Math.ceil(h * 0.45), o.lc2 || '#ffe28a'); R(g, x + 1, y + 1, Math.max(1, (w >> 2)), h - 2, o.lc3 || '#fff6d4'); if (o.curtain) { R(g, x, y, 2, h, 'lamp:3'); R(g, x + w - 2, y, 2, h, 'lamp:3'); } }
  else { R(g, x, y, w, h, o.dc || 'glass:3'); R(g, x, y, w, 2, 'glass:2'); R(g, x + 1, y + 2, 1, h - 4, 'glass:1'); }
  if (o.bars) for (let k = 1; k < o.bars; k++) R(g, x + Math.round(k * w / o.bars), y, 1, h, o.frame || 'ink:1');
  if (o.mull) R(g, x, y + (h >> 1), w, 1, o.frame || 'ink:1');
  if (o.sill) R(g, x - 2, y + h + 1, w + 4, 2, o.sill);
}
function noise(g, x, y, w, h, cs, n, r) { for (let k = 0; k < n; k++) R(g, x + Math.floor(r() * w), y + Math.floor(r() * h), 1 + (r() < 0.3 ? 1 : 0), 1, cs[Math.floor(r() * cs.length)]); }
function bricks(g, x, y, w, h, c1, c2, mort, r) {
  R(g, x, y, w, h, mort);
  for (let yy = y, row = 0; yy < y + h; yy += 4, row++) for (let xx = x - (row & 1) * 4; xx < x + w; xx += 8) { const cc = r() < 0.2 ? c2 : c1; R(g, Math.max(x, xx), yy, Math.min(7, x + w - Math.max(x, xx), xx + 7 - Math.max(x, xx)), 3, cc); }
}
function tileEave(g, y, c1, c2, c3) { R(g, 0, y, U, 10, c1); for (let x = 0; x < U; x += 4) { R(g, x, y + 2, 2, 8, c2); R(g, x, y + 8, 4, 2, c3); } R(g, 0, y, U, 2, c3); }
// a gable: a triangle of roof over the top band (see-through outside it)
function gable(g, c1, c2, c3, peak) {
  g.beginPath(); g.moveTo(-2, TBP); g.lineTo(32, peak || 6); g.lineTo(66, TBP); g.closePath(); H.fill(g, c2);
  g.beginPath(); g.moveTo(4, TBP); g.lineTo(32, (peak || 6) + 6); g.lineTo(60, TBP); g.closePath(); H.fill(g, c1);
  H.line(g, [-2, TBP, 32, (peak || 6), 66, TBP], c3, 2);
}
function chimney(g, x, y, c) { R(g, x, y, 6, TBP - y, c || 'brick:3'); R(g, x - 1, y, 8, 2, 'stone:4'); R(g, x + 1, y - 3, 2, 3, 'ink:1'); }
const lit = (r, p) => r() < p;

const FACADES = {
  // two-storey wooden town house: tiled eaves, a lattice upper window, a shop curtain (noren) below
  machiya(g, v, r) {
    const wood = ['wood:3', 'wood:2', 'wood:4', 'wood:3'][v];
    R(g, 0, UP, U, 2 * U, wood); noise(g, 0, UP, U, 2 * U, ['wood:2', 'wood:4'], 90, r);
    // roof: low tiled roof seen from below, a ridge
    R(g, 0, 22, U, TBP - 22, 'roof:4'); for (let x = 0; x < U; x += 5) R(g, x, 24, 3, TBP - 26, 'roof:3'); R(g, 0, 20, U, 3, 'roof:2'); R(g, 0, TBP - 4, U, 4, 'roof:5');
    if (v === 2) chimney(g, 44, 10, 'stone:4');
    // upper floor: mushiko lattice, lit behind
    const L = lit(r, 0.6); win(g, 8, UP + 18, 48, 22, L, { bars: 8, frame: 'wood:5', lc: '#ffbf4a' });
    R(g, 0, UP + 52, U, 4, 'tile:2'); for (let x = 0; x < U; x += 4) R(g, x, UP + 54, 2, 4, 'tile:3'); R(g, 0, UP + 58, U, 6, 'roof:5');
    // ground floor: lattice front (koshi), the curtain over the door
    for (let x = 2; x < U; x += 4) R(g, x, GF + 10, 2, 50, 'wood:4');
    R(g, 0, GF + 8, U, 3, 'wood:5');
    const nc = ['#2c3a6e', '#a81e34', '#40266e', '#13665a'][v];
    R(g, 20, GF + 10, 24, 18, nc); R(g, 31, GF + 10, 2, 18, 'ink:2'); R(g, 22, GF + 14, 20, 3, 'plaster:0');
    if (lit(r, 0.7)) { R(g, 21, GF + 28, 22, 32, '#ffbf4a'); R(g, 21, GF + 28, 22, 4, '#ffe28a'); } else R(g, 21, GF + 28, 22, 32, 'ink:1');
    R(g, 0, GF + 60, U, 4, 'stone:4');
  },
  machiya2(g, v, r) {
    FACADES.machiya(g, v, r);
    // a hanging lantern by the door and a plaster upper wall
    R(g, 0, UP + 4, U, 12, 'plaster:1'); noise(g, 0, UP + 4, U, 12, ['plaster:2'], 20, r);
    H.ell(g, 10, GF + 20, 5, 7, '#ff6a5a'); R(g, 7, GF + 12, 6, 2, 'ink:1'); R(g, 7, GF + 27, 6, 2, 'ink:1'); R(g, 9, GF + 17, 2, 6, '#ffb0a0');
  },
  // the white storehouse: thick plaster, a black-tiled hip, small iron-shuttered window, namako lattice below
  kura(g, v, r) {
    R(g, 0, UP, U, 2 * U, 'plaster:0'); noise(g, 0, UP, U, 2 * U, ['plaster:1', 'stone:1'], 70, r);
    R(g, 0, 18, U, TBP - 18, 'roof:5'); for (let x = 0; x < U; x += 4) R(g, x, 20, 2, TBP - 22, 'roof:4'); R(g, 0, 16, U, 3, 'roof:3'); R(g, 0, TBP - 3, U, 3, 'ink:1');
    win(g, 24, UP + 20, 16, 16, lit(r, 0.35), { frame: 'ink:0', bars: 3 });
    R(g, 20, UP + 18, 4, 20, 'stone:5'); R(g, 40, UP + 18, 4, 20, 'stone:5');
    // namako: diagonal tile grid on the lower wall
    R(g, 0, GF + 20, U, 44, 'stone:5');
    for (let y = GF + 20; y < GF + 64; y += 8) for (let x = ((y >> 3) & 1) * 4; x < U; x += 8) { R(g, x + 1, y + 1, 6, 6, 'stone:4'); R(g, x + 3, y + 3, 2, 2, 'plaster:0'); }
    if (v & 1) { R(g, 22, GF + 22, 20, 42, 'wood:4'); for (let y = GF + 26; y < GF + 64; y += 6) R(g, 22, y, 20, 1, 'wood:5'); R(g, 38, GF + 42, 2, 4, 'gold:2'); }
  },
  // an old teahouse: dark wood, a wide paper window glowing, a red parasol rail
  teahouse(g, v, r) {
    R(g, 0, UP, U, 2 * U, 'wood:4'); noise(g, 0, UP, U, 2 * U, ['wood:5', 'wood:3'], 60, r);
    gable(g, 'roof:3', 'roof:4', 'roof:2', 4);
    win(g, 6, UP + 14, 52, 30, true, { bars: 6, mull: 1, frame: 'wood:5', lc: '#ffe28a', lc2: '#fff6d4' });
    R(g, 0, UP + 50, U, 6, 'tile:2'); R(g, 0, UP + 56, U, 8, 'roof:5');
    R(g, 4, GF + 14, 56, 46, 'plaster:3'); R(g, 6, GF + 16, 52, 30, '#ffbf4a'); for (let x = 6; x < 58; x += 6) R(g, x, GF + 16, 1, 30, 'wood:5');
    R(g, 0, GF + 46, U, 4, 'red:2'); R(g, 0, GF + 60, U, 4, 'stone:4');
  },
  // red brick, arched windows, a white cornice
  brick(g, v, r) {
    const b1 = ['brick:2', 'brick:3', 'brick:2', 'brick:1'][v];
    bricks(g, 0, UP, U, 2 * U, b1, 'brick:3', 'brick:4', r);
    // flat roof and cornice with a chimney pair
    R(g, 0, 26, U, TBP - 26, 'stone:3'); R(g, 0, 24, U, 4, 'stone:1'); for (let x = 2; x < U; x += 6) R(g, x, 30, 3, 10, 'stone:2'); R(g, 0, TBP - 6, U, 6, 'stone:4');
    if (v !== 1) { chimney(g, 8, 8); chimney(g, 48, 12); }
    for (const x of [8, 36]) { win(g, x, UP + 14, 20, 34, lit(r, 0.5), { mull: 1, bars: 2, sill: 'stone:2' }); H.ell(g, x + 10, UP + 14, 11, 6, 'stone:2'); H.ell(g, x + 10, UP + 15, 9, 5, 'ink:1'); }
    win(g, 6, GF + 14, 22, 32, lit(r, 0.6), { mull: 1, bars: 2, sill: 'stone:2', curtain: 1 });
    R(g, 38, GF + 10, 18, 54, 'wood:4'); R(g, 40, GF + 12, 14, 52, 'wood:3'); R(g, 50, GF + 38, 2, 3, 'gold:2'); H.ell(g, 47, GF + 10, 10, 5, 'stone:2');
  },
  brick2(g, v, r) {
    bricks(g, 0, UP, U, 2 * U, 'brick:3', 'brick:2', 'brick:5', r);
    R(g, 0, 22, U, TBP - 22, 'roof:4'); g.beginPath(); g.moveTo(0, TBP); g.lineTo(8, 22); g.lineTo(56, 22); g.lineTo(64, TBP); g.closePath(); H.fill(g, 'roof:3');
    R(g, 26, 8, 12, 16, 'roof:3'); win(g, 29, 12, 6, 8, lit(r, 0.4), {});
    for (const x of [6, 26, 46]) win(g, x, UP + 16, 12, 30, lit(r, 0.45), { mull: 1, sill: 'stone:3' });
    R(g, 0, GF, U, 6, 'stone:3');
    R(g, 4, GF + 10, 56, 40, 'ink:1'); R(g, 6, GF + 12, 52, 36, lit(r, 0.6) ? '#ffbf4a' : 'glass:3'); for (let x = 6; x < 58; x += 13) R(g, x, GF + 12, 1, 36, 'ink:1');
    R(g, 0, GF + 6, U, 5, ['#a81e34', '#2c3a6e', '#13665a', '#62409c'][v]); for (let x = 0; x < U; x += 8) R(g, x, GF + 6, 4, 5, 'plaster:0');
  },
  // a tall plain warehouse: loading doors stacked, a hoist beam
  warehouse(g, v, r) {
    bricks(g, 0, UP, U, 2 * U, 'brick:3', 'brick:4', 'brick:5', r);
    R(g, 0, 28, U, TBP - 28, 'stone:4'); R(g, 0, 26, U, 3, 'stone:3');
    R(g, 26, 6, 12, 22, 'wood:4'); R(g, 20, 10, 24, 4, 'wood:5'); R(g, 30, 14, 1, 14, 'stone:2');
    R(g, 22, UP + 8, 20, 48, 'wood:4'); for (let y = UP + 10; y < UP + 56; y += 5) R(g, 22, y, 20, 1, 'wood:5'); if (lit(r, 0.3)) R(g, 30, UP + 8, 4, 48, '#ffbf4a');
    for (const x of [4, 48]) win(g, x, UP + 20, 10, 16, lit(r, 0.3), {});
    R(g, 16, GF + 4, 32, 60, 'wood:3'); for (let y = GF + 6; y < GF + 64; y += 6) R(g, 16, y, 32, 1, 'wood:5'); R(g, 31, GF + 4, 2, 60, 'wood:5');
    R(g, 0, GF + 2, U, 2, 'stone:3');
    if (v === 3) { R(g, 2, GF + 20, 12, 16, '#2c3a6e'); R(g, 4, GF + 22, 8, 2, 'plaster:0'); }
  },
  // grey stone town house: pilasters, a cornice with dentils, tall lit windows with iron balconies
  stone(g, v, r) {
    const s1 = ['stone:3', 'stone:2', 'stone:3', 'plaster:3'][v];
    R(g, 0, UP, U, 2 * U, s1); for (let y = UP; y < FH; y += 8) R(g, 0, y, U, 1, 'stone:4'); noise(g, 0, UP, U, 2 * U, ['stone:2', 'stone:4'], 60, r);
    R(g, 0, 16, U, TBP - 16, 'roof:3'); for (let x = 2; x < U; x += 10) { R(g, x, 20, 6, 12, 'roof:2'); win(g, x + 1, 23, 4, 6, lit(r, 0.3), {}); }
    R(g, 0, TBP - 8, U, 8, 'stone:1'); for (let x = 0; x < U; x += 4) R(g, x, TBP - 4, 2, 3, 'stone:3');
    R(g, 0, UP, 4, 2 * U, 'stone:1'); R(g, 60, UP, 4, 2 * U, 'stone:1');
    for (const x of [10, 36]) { win(g, x, UP + 10, 18, 36, lit(r, 0.55), { mull: 1, bars: 2, curtain: 1 }); R(g, x - 3, UP + 46, 24, 3, 'ink:1'); for (let k = 0; k < 24; k += 3) R(g, x - 3 + k, UP + 40, 1, 6, 'ink:1'); R(g, x - 2, UP + 6, 22, 3, 'stone:1'); }
    win(g, 8, GF + 12, 20, 36, lit(r, 0.5), { mull: 1, bars: 2, sill: 'stone:1' });
    R(g, 38, GF + 8, 18, 56, 'stone:1'); R(g, 40, GF + 10, 14, 54, ['#344e94', 'wood:4', '#a81e34', '#13665a'][v]); R(g, 50, GF + 36, 2, 2, 'gold:2'); win(g, 41, GF + 12, 12, 8, true, {});
    R(g, 0, GF + 60, U, 4, 'stone:4');
  },
  // a festival shop: striped awning, a big sign board, lanterns, goods in a lit window
  shop(g, v, r) {
    const wall = ['plaster:2', 'wood:3', 'plaster:3', 'brick:2'][v], aw = [['#e03444', '#fff6d4'], ['#344e94', '#fff6d4'], ['#24a084', '#fff6d4'], ['#f28a24', '#fff6d4']][v];
    R(g, 0, UP, U, 2 * U, wall); noise(g, 0, UP, U, 2 * U, ['plaster:3', 'wood:4'], 40, r);
    gable(g, 'tile:1', 'tile:2', 'tile:0', 8);
    win(g, 10, UP + 16, 44, 24, lit(r, 0.7), { bars: 4, frame: 'wood:5' });
    // sign board
    R(g, 4, UP + 46, 56, 16, 'wood:5'); R(g, 6, UP + 48, 52, 12, ['#a81e34', '#13665a', '#40266e', '#6e2a10'][v]);
    for (let k = 0; k < 5; k++) R(g, 10 + k * 10, UP + 51, 6, 6, 'gold:1');
    // awning
    for (let x = 0; x < U; x += 8) { R(g, x, GF, 4, 12, aw[0]); R(g, x + 4, GF, 4, 12, aw[1]); H.ell(g, x + 2, GF + 12, 2, 2, aw[0]); H.ell(g, x + 6, GF + 12, 2, 2, aw[1]); }
    R(g, 4, GF + 16, 56, 44, 'ink:1'); R(g, 6, GF + 18, 52, 40, '#ffbf4a'); R(g, 6, GF + 18, 52, 8, '#ffe28a');
    for (let k = 0; k < 6; k++) H.ell(g, 12 + k * 8, GF + 46, 3, 4, ['#e03444', '#24a084', '#f064a8', '#344e94'][(k + v) & 3]);
    R(g, 6, GF + 52, 52, 6, 'wood:3');
  },
  shop2(g, v, r) {
    FACADES.shop(g, (v + 2) & 3, r);
    // paper lanterns hanging in a row under the eave
    for (let k = 0; k < 4; k++) { const x = 8 + k * 16; R(g, x, GF - 2, 1, 4, 'ink:1'); H.ell(g, x, GF + 6, 5, 6, '#ff6a5a'); R(g, x - 4, GF + 1, 8, 1, 'ink:1'); R(g, x - 4, GF + 11, 8, 1, 'ink:1'); R(g, x - 1, GF + 3, 2, 6, '#ffb0a0'); }
  },
  // a dark manor: tall narrow windows, a steep roof with a dormer and a weathervane
  manor(g, v, r) {
    R(g, 0, UP, U, 2 * U, 'stone:4'); for (let y = UP; y < FH; y += 6) for (let x = (y / 6 & 1) * 6; x < U; x += 12) R(g, x, y, 11, 5, 'stone:3');
    g.beginPath(); g.moveTo(-2, TBP); g.lineTo(10, 4); g.lineTo(54, 4); g.lineTo(66, TBP); g.closePath(); H.fill(g, 'roof:5');
    for (let y = 8; y < TBP; y += 4) R(g, 4, y, 56, 1, 'roof:4');
    R(g, 24, 10, 16, 20, 'stone:4'); win(g, 28, 14, 8, 12, lit(r, 0.5), { lc: '#c6ffe6', lc2: '#f2fff8', lc3: '#f2fff8' });
    H.line(g, [32, 10, 32, 0], 'ink:1', 1); R(g, 28, 2, 8, 1, 'ink:1');
    for (const x of [8, 42]) { win(g, x, UP + 8, 14, 44, lit(r, 0.4), { mull: 1, bars: 2, lc: v & 1 ? '#c6ffe6' : '#ffbf4a' }); H.ell(g, x + 7, UP + 8, 7, 5, 'ink:1'); }
    R(g, 22, GF + 6, 20, 58, 'ink:1'); H.ell(g, 32, GF + 8, 10, 8, 'ink:1'); R(g, 24, GF + 10, 16, 54, 'wood:5'); R(g, 37, GF + 36, 2, 2, 'gold:2');
    for (const x of [6, 46]) win(g, x, GF + 14, 12, 30, lit(r, 0.35), { mull: 1, lc: '#c6ffe6' });
  },
  // a crooked cottage: timber frame, a mossy roof
  cottage(g, v, r) {
    R(g, 0, UP, U, 2 * U, 'plaster:2'); noise(g, 0, UP, U, 2 * U, ['plaster:3', 'plaster:1'], 80, r);
    for (const x of [0, 30, 60]) R(g, x, UP, 4, 2 * U, 'wood:5'); R(g, 0, UP + 30, U, 4, 'wood:5'); H.line(g, [4, UP + 60, 30, UP + 34], 'wood:5', 3); H.line(g, [34, UP + 34, 60, UP + 60], 'wood:5', 3);
    gable(g, 'green:3', 'green:4', 'green:2', 10); noise(g, 8, 20, 48, 26, ['green:2', 'green:5'], 40, r);
    chimney(g, 42, 6, 'stone:3');
    win(g, 12, UP + 10, 14, 16, lit(r, 0.6), { bars: 2, mull: 1 }); win(g, 40, UP + 38, 14, 16, lit(r, 0.5), { bars: 2, mull: 1 });
    R(g, 24, GF + 14, 16, 50, 'wood:4'); H.ell(g, 32, GF + 14, 8, 6, 'wood:4'); R(g, 36, GF + 38, 2, 2, 'gold:2');
    win(g, 6, GF + 20, 12, 14, lit(r, 0.6), { bars: 2, mull: 1 }); win(g, 46, GF + 20, 12, 14, lit(r, 0.6), { bars: 2, mull: 1 });
  },
  // the grand buildings round the clock tower: columns, a frieze, rows of tall bright windows
  grand(g, v, r) {
    R(g, 0, UP, U, 2 * U, 'plaster:1'); for (let y = UP; y < FH; y += 10) R(g, 0, y, U, 1, 'plaster:2');
    R(g, 0, 18, U, TBP - 18, 'stone:4'); R(g, 0, 14, U, 6, 'plaster:0'); for (let x = 0; x < U; x += 6) R(g, x, 20, 3, 4, 'plaster:2');
    R(g, 0, TBP - 10, U, 10, 'plaster:2'); for (let x = 2; x < U; x += 8) { R(g, x, TBP - 9, 4, 8, 'plaster:0'); }
    if (v === 1) { g.beginPath(); g.moveTo(8, 14); g.lineTo(32, 0); g.lineTo(56, 14); g.closePath(); H.fill(g, 'plaster:0'); H.ell(g, 32, 9, 4, 4, 'gold:2'); }
    for (const x of [6, 26, 46]) { win(g, x, UP + 12, 12, 34, lit(r, 0.7), { mull: 1, bars: 2, curtain: 1 }); R(g, x - 2, UP + 8, 16, 3, 'plaster:3'); R(g, x - 2, UP + 47, 16, 3, 'plaster:3'); }
    for (const x of [2, 22, 42, 60]) R(g, x, UP, 2, 2 * U, 'plaster:2');
    R(g, 0, GF, U, 8, 'plaster:2'); R(g, 24, GF + 10, 16, 54, 'ink:1'); R(g, 26, GF + 12, 12, 52, lit(r, 0.8) ? '#ffbf4a' : 'wood:4'); H.ell(g, 32, GF + 12, 8, 5, 'plaster:2');
    for (const x of [4, 46]) win(g, x, GF + 14, 14, 30, lit(r, 0.7), { mull: 1, bars: 2 });
  },
  grand2(g, v, r) {
    FACADES.grand(g, v, r);
    R(g, 0, UP + 52, U, 4, '#2c3a6e'); for (let x = 0; x < U; x += 4) R(g, x + 1, UP + 53, 2, 2, 'gold:2');
    R(g, 0, GF, U, 4, 'gold:3');
  },
};

/* ---------------- the places: the district's house front with a big sign and a ghost-green marker ---------------- */
const PLACE = {
  teahouseL: ['teahouse', '#a81e34', 'TEA'], bathL: ['machiya', '#2c3a6e', 'BATH'], tofuL: ['machiya2', '#13665a', 'TOFU'], shrineL: ['teahouse', '#e03444', 'SHRINE'], lanternL: ['machiya2', '#f28a24', 'LANTERNS'],
  fishL: ['warehouse', '#2e5c8e', 'FISH'], whL: ['warehouse', '#6e2a10', '13'], lightL: ['stone', '#e03444', 'LIGHT'], boatL: ['brick2', '#1c3c68', 'BOATS'], customsL: ['stone', '#40266e', 'CUSTOMS'],
  theaterL: ['grand', '#a81e34', 'THEATER'], maskL: ['shop', '#62409c', 'MASKS'], taikoL: ['shop2', '#a81e34', 'TAIKO'], sweetsL: ['shop', '#f064a8', 'SWEETS'], fishpondL: ['shop2', '#e8700e', 'GOLDFISH'],
  chapelL: ['manor', '#344e94', 'CHAPEL'], mansionL: ['manor', '#40266e', 'MANOR'], millL: ['cottage', '#6c3c1e', 'MILL'], innL: ['cottage', '#26163f', 'INN'], gateL: ['stone', '#13665a', 'GATE'],
  stationL: ['grand', '#13665a', 'STATION'], hotelL: ['grand2', '#a81e34', 'HOTEL'], museumL: ['grand', '#40266e', 'MUSEUM'], operaL: ['grand2', '#62409c', 'OPERA'], clockL: ['stone', '#c27c12', 'CLOCK'],
  garageL: ['kura', '#2c3a6e', 'GARAGE'], schoolL: ['machiya', '#13665a', 'SCHOOL'],
};
function placeTex(key, name) {
  const [base, sc, word] = PLACE[key] || ['stone', '#13665a', name];
  const c = BB.cv(U, FH), g = c.getContext('2d'), r = rndOf(key.length * 977 + 13);
  FACADES[base](g, 1, () => 0.2 + r() * 0.1);   // its windows all lit
  // the sign: a board over the ground floor with the name in the arcade letters, a ghost-green bulb each side
  const wd = Math.min(60, word.length * 8 + 6), sx = (U - wd) >> 1;
  R(g, sx - 2, UP + 34, wd + 4, 18, 'ink:2'); R(g, sx, UP + 36, wd, 14, sc); R(g, sx, UP + 36, wd, 2, 'plaster:0');
  const o = BB.D.use(g); try { BB.D.text(word.length * 8 > 58 ? word.slice(0, 7) : word, U / 2, UP + 40, '#fff6d4', { a: 'c', sh: '#120d1a' }); } finally { BB.D.use(o); }
  for (const x of [sx - 4, sx + wd + 2]) { H.ell(g, x + 1, UP + 43, 3, 3, '#8af5cf'); H.ell(g, x, UP + 42, 1.2, 1.2, '#f2fff8'); }
  // the door glows green: the dead's door
  R(g, 22, GF + 10, 20, 54, 'ink:1'); R(g, 24, GF + 12, 16, 52, '#8af5cf'); R(g, 24, GF + 12, 16, 10, '#c6ffe6'); R(g, 31, GF + 12, 2, 52, '#4ad6ac');
  return fromCanvas(c);
}
// the clock tower (sty 255): one picture, the whole 13.75 units high (row 0 = the top of the spire)
function towerTex() {
  const h = Math.round((13 + TW.TB) * U), c = BB.cv(U, h), g = c.getContext('2d'), r = rndOf(99);
  R(g, 0, 0, U, h, 'stone:3'); for (let y = 0; y < h; y += 8) for (let x = ((y >> 3) & 1) * 8; x < U; x += 16) R(g, x, y, 15, 7, 'stone:2');
  noise(g, 0, 0, U, h, ['stone:4', 'stone:1'], 400, r);
  // the spire (see-through round it) and the belfry
  g.clearRect(0, 0, U, 200);
  g.beginPath(); g.moveTo(32, 0); g.lineTo(56, 150); g.lineTo(8, 150); g.closePath(); H.fill(g, 'roof:3');
  for (let y = 20; y < 150; y += 8) { const w = (y / 150) * 48; R(g, 32 - w / 2, y, w, 1, 'roof:2'); }
  R(g, 4, 150, 56, 50, 'stone:2'); for (const x of [10, 28, 46]) { R(g, x, 158, 10, 34, 'ink:1'); H.ell(g, x + 5, 158, 5, 4, 'ink:1'); }
  H.ell(g, 32, 184, 8, 6, 'gold:2');   // the bell
  R(g, 0, 196, U, 6, 'stone:1');
  // the clock: a big lit face
  H.ell(g, 32, 260, 28, 28, 'stone:1'); H.ell(g, 32, 260, 25, 25, '#fff6d4'); H.ell(g, 32, 260, 23, 23, '#ffe28a');
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; R(g, 32 + Math.cos(a) * 19 - 1, 260 + Math.sin(a) * 19 - 1, 3, 3, 'ink:1'); }
  H.line(g, [32, 260, 32, 243], 'ink:1', 3); H.line(g, [32, 260, 44, 266], 'ink:1', 2);
  R(g, 0, 296, U, 6, 'stone:1');
  for (let y = 330; y < h - 120; y += 90) { win(g, 24, y, 16, 40, true, { mull: 1, bars: 2 }); H.ell(g, 32, y, 8, 5, 'stone:1'); }
  R(g, 18, h - 110, 28, 110, 'ink:1'); H.ell(g, 32, h - 108, 14, 10, 'ink:1'); R(g, 20, h - 104, 24, 104, '#8af5cf'); R(g, 31, h - 104, 2, 104, '#4ad6ac');
  return fromCanvas(c, { full: 1 });
}
// low walls (full height pictures, row 0 = the top): 1 the canal's quay railing (iron bars over a stone kerb), 2 the
// cemetery's mossy stone wall
function lowTex(k) {
  const h = 28, c = BB.cv(U, h), g = c.getContext('2d'), r = rndOf(k * 31);
  if (k === 1) {
    R(g, 0, 18, U, 10, 'stone:3'); R(g, 0, 18, U, 2, 'stone:1'); noise(g, 0, 20, U, 8, ['stone:4'], 20, r);
    R(g, 0, 2, U, 2, 'ink:1'); for (let x = 2; x < U; x += 6) { R(g, x, 2, 2, 16, 'ink:1'); R(g, x, 0, 2, 2, 'gold:1'); }
    R(g, 0, 10, U, 1, 'ink:1');
  } else {
    R(g, 0, 0, U, h, 'stone:3'); for (let y = 0; y < h; y += 7) for (let x = ((y / 7) & 1) * 6; x < U; x += 12) R(g, x, y, 11, 6, 'stone:2');
    R(g, 0, 0, U, 3, 'stone:1'); noise(g, 0, 0, U, 10, ['green:3', 'green:4'], 60, r);
  }
  return fromCanvas(c, { full: 1, cap: k === 2 ? hex(RAMP.stone[2]) : null });
}

const CACHE = new Map();
// all the wall textures a town needs: by style id (sty byte: style·4 + variant), places (200 + k), the tower (255), low walls
function forTown(T) {
  const st = T.st, out = { fac: [], place: [], tower: null, low: [] };
  st.styles.forEach((s, si) => {
    for (let v = 0; v < 4; v++) {
      const key = s + v; let t = CACHE.get(key);
      if (!t) { const c = BB.cv(U, FH), g = c.getContext('2d'); FACADES[s](g, v, rndOf(s.length * 131 + v * 17 + 5)); t = fromCanvas(c); CACHE.set(key, t); }
      out.fac[si * 4 + v] = t;
    }
  });
  T.places.forEach(p => { const key = 'P' + p.tex; let t = CACHE.get(key); if (!t) { t = placeTex(p.tex, p.name); CACHE.set(key, t); } out.place[p.id] = t; });
  if (T.landmarkTall) { let t = CACHE.get('tower'); if (!t) { t = towerTex(); CACHE.set('tower', t); } out.tower = t; }
  for (const k of [1, 2]) { let t = CACHE.get('low' + k); if (!t) { t = lowTex(k); CACHE.set('low' + k, t); } out.low[k] = t; }
  return out;
}

/* =====================================================================================================
   The ground: GT texels a cell; the whole town in one picture with its mips.
   ===================================================================================================== */
const GT = 32;
function ground(T) {
  const st = T.st, MW = T.MW, MH = T.MH, W = MW * GT, Hh = MH * GT, d = new Uint32Array(W * Hh), r = rndOf(st.seed + 7);
  const rgb = new Float32Array(W * Hh * 3);   // painted first in floats, then the lights added, then packed
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= Hh) return; const k = (y * W + x) * 3; rgb[k] = c[0]; rgb[k + 1] = c[1]; rgb[k + 2] = c[2]; };
  const C = n => hex(col(n));
  const at = T.at, isRoad = (i, j) => { const t = at(i, j); return t === TW.ROAD || t === TW.PLAZA; };
  const ASPH = RAMP.asph.map(hex), COB = [C('stone:3'), C('stone:4'), C('stone:2'), C('roof:3')], DIRT = [C('wood:4'), C('wood:5'), C('brick:4'), C('wood:3')];
  const WALK = [C('stone:2'), C('stone:3'), C('stone:4')], CURB = C('stone:1'), CURB2 = C('stone:5');
  const GRS = RAMP.green.slice(2).map(hex), WAT = RAMP.water.slice(2).map(hex);
  const h2 = (x, y) => { let v = (x * 374761393 + y * 668265263) >>> 0; v = Math.imul(v ^ (v >>> 13), 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const t = at(i, j), x0 = i * GT, y0 = j * GT;
    for (let y = 0; y < GT; y++) for (let x = 0; x < GT; x++) {
      const gx = x0 + x, gy = y0 + y, n = h2(gx, gy); let c;
      if (t === TW.ROAD) {
        if (st.ground === 'cobble') {
          // round cobbles in offset rows: a stone, its dark seam, a highlight on the top-left
          const row = Math.floor(gy / 6), ox = (row & 1) * 3, cxp = (gx + ox) % 6, cyp = gy % 6; const seam = cxp === 0 || cyp === 0;
          const id = h2(Math.floor((gx + ox) / 6), row); c = seam ? C('stone:6') : COB[Math.floor(id * 3.2) % 4];
          if (!seam && cxp === 1 && cyp === 1) c = C('stone:2');
        } else if (st.ground === 'dirt') { c = DIRT[n < 0.6 ? 0 : n < 0.85 ? 3 : n < 0.95 ? 1 : 2]; }
        else c = ASPH[n < 0.55 ? 2 : n < 0.85 ? 3 : n < 0.95 ? 1 : 4];
      } else if (t === TW.PLAZA) {
        const fx = gx % 16, fy = gy % 16; c = fx === 0 || fy === 0 ? C('stone:5') : (h2(gx >> 4, gy >> 4) < 0.5 ? C('stone:3') : C('stone:2'));
        if (n > 0.97) c = C('stone:4');
      } else if (t === TW.GRASS) c = GRS[Math.floor(n * 3.99)];
      else if (t === TW.WATER) { const ripple = Math.sin(gx * 0.5 + Math.sin(gy * 0.3) * 2) > 0.9; c = ripple ? hex(RAMP.water[1]) : WAT[Math.floor(n * 3.99)]; }
      else c = C('ink:2');
      put(gx, gy, c);
    }
    // pavements: the road cells against a wall get a paved strip and a kerb on that side
    if (t === TW.ROAD) {
      const wallS = [!isRoad(i, j - 1) && at(i, j - 1) !== TW.GRASS, !isRoad(i + 1, j) && at(i + 1, j) !== TW.GRASS, !isRoad(i, j + 1) && at(i, j + 1) !== TW.GRASS, !isRoad(i - 1, j) && at(i - 1, j) !== TW.GRASS];
      const PW = 9;
      for (let y = 0; y < GT; y++) for (let x = 0; x < GT; x++) {
        const inW = (wallS[0] && y < PW) || (wallS[2] && y >= GT - PW) || (wallS[3] && x < PW) || (wallS[1] && x >= GT - PW);
        if (!inW) continue;
        const gx = x0 + x, gy = y0 + y; let c;
        const kerb = (wallS[0] && y === PW - 1) || (wallS[2] && y === GT - PW) || (wallS[3] && x === PW - 1) || (wallS[1] && x === GT - PW);
        const kerb2 = (wallS[0] && y === PW - 2) || (wallS[2] && y === GT - PW + 1) || (wallS[3] && x === PW - 2) || (wallS[1] && x === GT - PW + 1);
        if (kerb) c = CURB; else if (kerb2) c = CURB2;
        else { const fx = gx % 8, fy = gy % 8; c = fx === 0 || fy === 0 ? C('stone:4') : WALK[Math.floor(h2(gx >> 3, gy >> 3) * 2.99)]; }
        put(gx, gy, c);
      }
    }
  }
  // lane lines along the streets (asphalt): a dashed line on the middle; crossings at the ends of each segment
  if (st.ground === 'asph') {
    const line = C('plaster:1'), zebra = C('plaster:2');
    for (const e of T.edges) {
      const A = T.nodes[e.a], B = T.nodes[e.b];
      if (e.h) {
        const yc = A.y, x0 = (T.XS[A.xi][0] + T.XS[A.xi][1]) * GT, x1 = T.XS[B.xi][0] * GT, cy = Math.round(yc * GT);
        for (let x = x0 + 6; x < x1 - 6; x++) if ((x >> 3) % 2 === 0) { put(x, cy - 1, line); put(x, cy, line); }
        for (const xs of [x0 + 2, x1 - 9]) for (let y = Math.round((yc - T.YS[A.yi][1] / 2) * GT) + 10; y < Math.round((yc + T.YS[A.yi][1] / 2) * GT) - 10; y++) if ((y >> 2) % 2 === 0) for (let x = xs; x < xs + 7; x++) put(x, y, zebra);
      } else {
        const xc = A.x, y0 = (T.YS[A.yi][0] + T.YS[A.yi][1]) * GT, y1 = T.YS[B.yi][0] * GT, cx = Math.round(xc * GT);
        for (let y = y0 + 6; y < y1 - 6; y++) if ((y >> 3) % 2 === 0) { put(cx - 1, y, line); put(cx, y, line); }
        for (const ys of [y0 + 2, y1 - 9]) for (let x = Math.round((xc - T.XS[A.xi][1] / 2) * GT) + 10; x < Math.round((xc + T.XS[A.xi][1] / 2) * GT) - 10; x++) if ((x >> 2) % 2 === 0) for (let y = ys; y < ys + 7; y++) put(x, y, zebra);
      }
    }
  }
  // manholes, fallen leaves, puddles
  for (let k = 0; k < MW * MH / 6; k++) {
    const i = Math.floor(r() * MW), j = Math.floor(r() * MH); if (at(i, j) !== TW.ROAD) continue;
    const cx = i * GT + 8 + Math.floor(r() * 16), cy = j * GT + 8 + Math.floor(r() * 16), kind = r();
    if (kind < 0.25) { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q = x * x + y * y; if (q <= 16) put(cx + x, cy + y, q > 10 ? C('ink:1') : (x + y) & 1 ? C('stone:4') : C('stone:5')); } }
    else if (kind < 0.55) { const lc = [C('pumpkin:2'), C('brick:1'), C('gold:2')]; for (let n = 0; n < 7; n++) { const x = cx + Math.floor(r() * 14) - 7, y = cy + Math.floor(r() * 14) - 7; put(x, y, lc[n % 3]); put(x + 1, y, lc[n % 3]); } }
    else if (kind < 0.75) { const rx = 5 + Math.floor(r() * 5), ry = 3 + Math.floor(r() * 2); for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) put(cx + x, cy + y, (y === -ry + 1 && x > -2 && x < 3) ? C('sky:0') : C('water:4')); }
  }
  // the lights: each lamp's pool, warm; the places' green; the windows' glow along the pavements
  const light = (lx, ly, rr, c, a) => {
    const x0 = Math.max(0, Math.floor((lx - rr) * GT)), x1 = Math.min(W - 1, Math.ceil((lx + rr) * GT)), y0 = Math.max(0, Math.floor((ly - rr) * GT)), y1 = Math.min(Hh - 1, Math.ceil((ly + rr) * GT));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dd = Math.hypot(x / GT - lx, y / GT - ly) / rr; if (dd >= 1) continue;
      const f = (1 - dd) * (1 - dd) * a, k = (y * W + x) * 3;
      // light lifts what is there and tints it (a lit surface is its colour times the light, plus a little glow)
      rgb[k] += rgb[k] * f * 1.25 * c[0] / 255 + f * 26 * c[0] / 255; rgb[k + 1] += rgb[k + 1] * f * 1.25 * c[1] / 255 + f * 20 * c[1] / 255; rgb[k + 2] += rgb[k + 2] * f * 1.25 * c[2] / 255 + f * 14 * c[2] / 255;
    }
  };
  // the night: everything a little darker and bluer before the lights go on
  for (let k = 0; k < W * Hh; k++) { rgb[k * 3] *= 0.62; rgb[k * 3 + 1] *= 0.66; rgb[k * 3 + 2] = rgb[k * 3 + 2] * 0.74 + 6; }
  for (const L of T.lights) light(L.x, L.y, L.r, L.c, L.a);
  for (const f of T.faces) if (((f.i * 31 + f.j * 17 + f.d) % 3) === 0) { const lx = f.i + 0.5 + [1, 0, -1, 0][f.d] * 0.75, ly = f.j + 0.5 + [0, 1, 0, -1][f.d] * 0.75; light(lx, ly, 0.9, [255, 190, 110], 0.45); }
  for (let k = 0; k < W * Hh; k++) d[k] = (255 << 24 | (Math.min(255, rgb[k * 3 + 2]) << 16) | (Math.min(255, rgb[k * 3 + 1]) << 8) | Math.min(255, rgb[k * 3])) >>> 0;
  return mipsOf({ w: W, h: Hh, d, gt: GT });
}

window.TaxiTex = { forTown, ground, GT, U, TBP, FH, FACADES, PLACE, mipsOf, fromCanvas };
})();
