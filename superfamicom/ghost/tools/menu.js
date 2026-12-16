// GHOST TRAIN (SFC): the menus' data (src/menu.s, claude/sfc-ghost-spec.md §17): the mode select, the cast page, BEST 10
// and the name entry, as game.js draws them (drawSelect, drawAttract 'cast' / 'scores', drawEntry, BBSel's clock),
// laid out for the SFC's 256 × 224 (the browser's 320 × 240 less 32 left, 8 top; the lines that do not fit are noted).
//
// The screen: BG1 a 4bpp canvas the ROM draws into (src/menu.s: the arcade font FONT7 at any pixel, scale 1 or 2, with
// its shadow; rectangles), BG3 the night's dots (game.js nightBack: 60 dots, each hidden one 16-frame step in 7; a
// dot's step is its palette: classes 0-6 → BG3 palettes 0-6), sprites for Stella and the faces (tools/sprites.js
// 'menu1' / 'menu2', tools/sprpack.js frames). Static text and boxes are draw lists:
//   1 x y c s sh str… 0   text at its left x (s16), top y (s16), colour c (canvas index), scale s, shadow colour sh
//                         (0 none); str: ASCII, $80 + n the font's glyph 64 + n (★ ♥ ↑ ↓), $FE the mode's continues
//   2 x y w h c           a rectangle (s16, s16, u16, u16, c)
//   3 x y w h c           its outline
//   0                     the end
const fs = require('fs'), path = require('path');
const C = require('./conv'), SP = require('./sprpack');
const w24 = (a) => { const b = Buffer.alloc(3); b.writeUIntLE(a, 0, 3); return b; };

// canvas palette 0 (BG1 colours 1-15) and palette 1 (the entry's clock box)
const PAL0 = ['0', '1', '2', 'x', '7', 'm', '8', '9', 'C', 'E', 'n', '6', 'p', 'l', 'w'];
const PAL1 = ['0', '1', '3', '6', 'p', 'm', 'q', 'n'];
const ci = (k) => { if (typeof k === 'number') return k; const i = PAL0.indexOf(k); if (i < 0) throw new Error('menu: colour ' + k + ' not in the canvas palette'); return i + 1; };
const SX = 32, SY = 8;
const GLY = { '★': 0x80, '♥': 0x83, '↑': 0x84, '↓': 0x85, '#': 0xFE };   // ('#': the placeholder for the continues)

function List() {
  const b = [];
  const s16 = (v) => { v = Math.round(v) & 0xFFFF; b.push(v & 255, v >> 8); };
  return {
    // D.text(str, x, y, c, { a, s, sh }) at the browser's coordinates
    text(str, x, y, c, o) {
      o = o || {}; str = String(str).toUpperCase(); const s = o.s || 1, w = str.length * 8 * s - s;
      const x0 = Math.round(o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x);
      if (x0 - SX < 0 || x0 - SX + w > 256) throw new Error('menu: "' + str + '" off the SFC screen (' + (x0 - SX) + '…' + (x0 - SX + w) + ')');
      b.push(1); s16(x0 - SX); s16(y - SY); b.push(ci(c), s, o.sh === false ? 0 : ci(o.sh || '0'));
      for (const ch of str) { const g = GLY[ch]; if (g) b.push(g); else { const k = ch.charCodeAt(0); if (k < 32 || k > 95) throw new Error('menu: glyph ' + ch); b.push(k); } }
      b.push(0); return this;
    },
    rect(x, y, w, h, c) { b.push(2); s16(x - SX); s16(y - SY); s16(w); s16(h); b.push(ci(c)); return this; },
    frame(x, y, w, h, c) { b.push(3); s16(x - SX); s16(y - SY); s16(w); s16(h); b.push(ci(c)); return this; },
    bytes() { return Buffer.from(b.concat([0])); },
  };
}

// ---- the night's dots (game.js nightBack): x = (i × 97 + 13) % 320, y = (i × 61 + 7) % 240, colour i % 3 ? '2' : '4';
// shown unless ((t >> 4) + i) % 7 = 0
function dots() {
  const cells = new Map();
  for (let i = 0; i < 60; i++) {
    const x = (i * 97 + 13) % 320 - SX, y = (i * 61 + 7) % 240 - SY;
    if (x < 0 || x > 255 || y < 0 || y > 223) continue;
    const k = (y >> 3) * 32 + (x >> 3); let c = cells.get(k); if (!c) cells.set(k, c = { cls: i % 7, px: new Array(64).fill(0) });
    c.px[(y & 7) * 8 + (x & 7)] = i % 3 ? 1 : 2;
  }
  const tiles = [Buffer.alloc(16)], map = Buffer.alloc(32 * 28 * 2);
  for (const [k, c] of cells) {
    const t = Buffer.alloc(16); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = c.px[y * 8 + x]; if (v & 1) t[y * 2] |= 0x80 >> x; if (v & 2) t[y * 2 + 1] |= 0x80 >> x; }
    map.writeUInt16LE(tiles.length | (c.cls << 10), k * 2); tiles.push(t);
  }
  return { tiles: Buffer.concat(tiles), map, n: tiles.length };
}

// ---- the screens
// the mode select (drawSelect): the browser's four rows less TUTORIAL (not on the SFC), the three moved down 20 to sit
// where the four did
const SEL_ROWS = [['EASY', 'CONTINUE X 2', 'SLOWER GHOSTS - 1 ROUND'], ['NORMAL', 'CONTINUE X #', 'THE REAL RIDE'], ['ARCADE', 'CONTINUE X #', 'FAST GHOSTS + PEEKABOO']];
const SEL_Y = (i) => 64 + i * 41;
// each row is drawn once in its own colours 1-6 (the fill, the frame, the three lines, the shadow) and shown in BG palette
// 4 (chosen) or 5: its tile rows are its own (rows 7-11, 12-16, 17-21), so a move only changes the map's palettes
const SEL_ON = ['2', 'x', 'm', 'x', '7', '0'], SEL_OFF = ['0', '9', '8', '9', '9', '0'];
function selRow(i) {
  const r = SEL_ROWS[i], y = SEL_Y(i), L = List(), o = { sh: 6 };
  L.rect(48, y, 224, 38, 1).frame(48, y, 224, 38, 2);
  L.text(r[0], 84, y + 4, 3, { s: 2, sh: 6 }).text(r[1], 84, y + 20, 4, o).text(r[2], 84, y + 29, 5, o);
  return L.bytes();
}
// the cast (drawAttract 'cast'); the SFC's lines start at 68 (the browser's 76) and two are shortened to fit 256; the
// points go to the screen's right edge; Stella's light is Y here
const CAST = [['STELLA', 'GHOST CATCHER - Y = LIGHT', 'm', 0], ['FUWARIN', 'DRIFTS IN WAVES', '7', 200], ['POPCORN', 'FLIES IN A FLOCK - ALL 1000', 'l', 100],
  ['BOLTON', 'HOPS ON RAILS-LIGHT OR JUMP', 'C', 300], ['PEEKABOO', 'SEEN ONLY IN THE LIGHT', 'x', 500], ['BALLOON', 'DROPS IN FROM ABOVE', 'w', 300]];
const CAST_X = 68;
function castRow(i) { const r = CAST[i], y = 33 + i * 25, L = List(); L.text(r[0], CAST_X, y + 1, r[2]).text(r[1], CAST_X, y + 11, '8'); if (r[3]) L.text(String(r[3]), 286, y + 1, '7', { a: 'r' }); return L.bytes(); }

// ---- the static pages drawn here (as src/menu.s draws: the arcade font, its shadow at +s, rectangles) into a 256 × 224
// canvas of colour indices, sent as the cells that are not blank: n, then n × (cell, its 32 bytes of 4bpp tile)
let FONT = null;
function font() {
  if (FONT) return FONT;
  const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8'), G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);
  FONT = (code) => { const ch = code < 128 ? String.fromCharCode(code) : { 0x80: '★', 0x83: '♥', 0x84: '↑', 0x85: '↓' }[code]; return G7[ch] || null; };
  return FONT;
}
function paint(cv, buf, cont) {
  const F = font(); let i = 0;
  const u8 = () => buf[i++], s16 = () => { const v = buf.readInt16LE(i); i += 2; return v; };
  const rect = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && xx < 256 && yy >= 0 && yy < 224) cv[yy * 256 + xx] = c; };
  for (;;) {
    const op = u8(); if (!op) return;
    if (op === 1) {
      const x = s16(), y = s16(), c = u8(), s = u8(), sh = u8(); const str = []; for (let k; (k = u8());) str.push(k === 0xFE ? 48 + cont : k);
      const pass = (x0, y0, col) => str.forEach((k, n) => { const b = F(k); if (!b) return; for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (b[r * 7 + q] === '#') rect(x0 + n * 8 * s + q * s, y0 + r * s, s, s, col); });
      if (sh) pass(x + s, y + s, sh); pass(x, y, c);
    } else if (op === 2) { const x = s16(), y = s16(), w = s16(), h = s16(), c = u8(); rect(x, y, w, h, c); }
    else if (op === 3) { const x = s16(), y = s16(), w = s16(), h = s16(), c = u8(); rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c); }
    else throw new Error('menu: op ' + op);
  }
}
function page(lists, cont) {
  const cv = new Uint8Array(256 * 224); lists.forEach(b => paint(cv, b, cont || 1));
  const cells = [], tiles = [], seen = new Map();
  for (let cell = 0; cell < 32 * 28; cell++) {
    const cx = (cell & 31) * 8, cy = (cell >> 5) * 8, t = Buffer.alloc(32); let any = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = cv[(cy + y) * 256 + cx + x]; if (!v) continue; any = 1; for (let p = 0; p < 4; p++) if (v & (1 << p)) t[(p >> 1) * 16 + y * 2 + (p & 1)] |= 0x80 >> x; }
    if (!any) continue; if (cell === 0) throw new Error('menu: cell 0 must stay blank');
    const k = t.toString('base64'); let ti = seen.get(k); if (ti === undefined) { seen.set(k, ti = tiles.length); tiles.push(t); }
    cells.push(cell, ti);
  }
  // n, u, then n × (cell, tile), u tiles of 32 bytes
  const hd = Buffer.alloc(4 + cells.length * 2); hd.writeUInt16LE(cells.length / 2, 0); hd.writeUInt16LE(tiles.length, 2); cells.forEach((v, i) => hd.writeUInt16LE(v, 4 + i * 2));
  return Buffer.concat([hd, ...tiles]);
}

function encode(rom) {
  const st = {};
  // palettes: canvas 0 and 1, BG3's dot classes are made by the ROM (colours 2 and 4)
  const cp = Buffer.alloc(64); PAL0.forEach((k, i) => cp.writeUInt16LE(C.c15(...SP.PAL[k]), (i + 1) * 2)); PAL1.forEach((k, i) => cp.writeUInt16LE(C.c15(...SP.PAL[k]), 32 + (i + 1) * 2));
  rom.sym('MN_CPAL', rom.put(cp));
  const P1 = (k) => PAL1.indexOf(k) + 1;
  for (const k of PAL1) rom.sym('MN_K1_' + k, P1(k));
  for (const k of PAL0) rom.sym('MN_K_' + k, ci(k));
  const d = dots(); rom.sym('MN_DOTT', rom.put(d.tiles)); rom.sym('MN_DOTM', rom.put(d.map)); rom.sym('MN_DOTN', d.n); st.dots = d.n;
  // sprites: menu1 (Stella) OBJ palettes 0-1, menu2 (the faces) 2-3
  ['menu1', 'menu2'].forEach((g, gi) => {
    const r = SP.packGroup(SP.load(g)), G = g.toUpperCase(), keys = SP.load(g).map(f => f.k);
    if (r.pal.length > 2) throw new Error(g + ': more than 2 palettes'); const pb = Buffer.alloc(32 * 2); r.pal.forEach((p, i) => p.forEach((c, j) => pb.writeUInt16LE(c, i * 32 + (j + 1) * 2)));
    rom.sym('MN_' + G + '_PAL', rom.put(pb)); rom.sym('MN_' + G + '_NP', r.pal.length);
    const fa = r.frames.map(f => rom.put(f)); rom.sym('MN_' + G, rom.put(Buffer.concat(fa.map(w24)))); rom.sym('MN_' + G + '_N', fa.length);
    keys.forEach((k, i) => rom.sym('MF_' + k.toUpperCase(), i));
    if (r.maxPieces > 8) throw new Error(g + ': a frame of more than 8 pieces');
    st[g] = r.frames.length + ' frames, ' + r.pal.length + ' palettes';
  });
  // the select
  { const h = List().text('SELECT MODE', 160, 22, 'x', { a: 'c', s: 2 }).text('A / START = GO', 160, 212, '8', { a: 'c' }).bytes();
    const L = [h, selRow(0), selRow(1), selRow(2)];
    rom.sym('MN_PG_SEL1', rom.put(page(L, 1))); rom.sym('MN_PG_SEL2', rom.put(page(L, 2)));
    const sp = Buffer.alloc(64); [SEL_ON, SEL_OFF].forEach((P, j) => P.forEach((k, i) => sp.writeUInt16LE(C.c15(...SP.PAL[k]), j * 32 + (i + 1) * 2)));
    rom.sym('MN_SELP', rom.put(sp)); rom.sym('MN_SELY0', SEL_Y(0) - SY); rom.sym('MN_SELDY', 41); }
  // the cast: its title; per row its text; the faces to come; the two lines at the foot
  { const L = [List().text('- CAST -', 160, 10, 'x', { a: 'c', s: 2 }).bytes()];
    for (let i = 0; i < 6; i++) L.push(castRow(i));
    L.push(List().text('AND MORE YET UNSEEN...!?', 96, 186, 'x').bytes());
    L.push(List().text('CATCH IN ONE BEAM = x2 x4 x8 x16', 160, 212, 'm', { a: 'c' }).text('MIND THE BATTERY!', 160, 224, 'l', { a: 'c' }).bytes());
    rom.sym('MN_PG_CAST', rom.put(page(L)));
    // per row the face's place (its top-left: game.js 40 + w, y + w; Stella 36, y − 2) and frame
    const F = ['LUMI', 'SHEET0', 'POP0', 'IMP0', 'PEEK0', 'BAL0'], W = [0, 0, 4, 2, 0, 2], b = Buffer.alloc(6 * 6);
    F.forEach((f, i) => { const y = 33 + i * 25, x = i === 0 ? 36 : 40 + W[i], yy = i === 0 ? y - 2 : y + W[i]; b.writeInt16LE(x - SX, i * 6); b.writeInt16LE(yy - SY, i * 6 + 2); b.writeUInt16LE(i === 0 ? 0 : 1, i * 6 + 4); });
    rom.sym('MN_CASTS', rom.put(b)); }
  // BEST 10: per board its title (NORMAL / ARCADE / EASY in their colours, the SFC's modes 0, 2, 1 → 0, 1, 2 here)
  { const t = Buffer.alloc(3 * 3); [['NORMAL', 'm'], ['EASY', 'C'], ['ARCADE', 'p']].forEach(([n, c], i) => w24(rom.put(page([List().text('BEST 10', 160, 8, 'x', { a: 'c', s: 2 }).text(n, 160, 28, c, { a: 'c' }).bytes()]))).copy(t, i * 3));
    rom.sym('MN_PG_SCH', rom.put(t)); }
  // the name entry
  rom.sym('MN_PG_ENH', rom.put(page([List().text('CONGRATULATIONS!', 160, 38, 'x', { a: 'c', s: 2 }).text('ENTER YOUR NAME', 160, 66, '7', { a: 'c' })
    .text('↑↓ SELECT   A NEXT   B BACK', 160, 164, '8', { a: 'c' }).text('START = DONE', 160, 176, '8', { a: 'c' }).bytes()])));
  // the cast's shadows' bob: round(sin(a) × 1.5), 256 steps a turn
  { const b = Buffer.alloc(256); for (let k = 0; k < 256; k++) b.writeInt8(Math.round(Math.sin(k * Math.PI * 2 / 256) * 1.5), k); rom.sym('MN_BOB', rom.put(b)); }
  // scale 2: a font row's 8 dots doubled to 16 (bit 7 → bits 15, 14 …)
  { const b = Buffer.alloc(512); for (let v = 0; v < 256; v++) { let d = 0; for (let i = 0; i < 8; i++) if (v & (1 << i)) d |= 3 << (i * 2); b.writeUInt16LE(d, v * 2); } rom.sym('MN_DBL', rom.put(b)); }
  st.pages = 'sel ' + page([]).length;
  return st;
}
module.exports = { encode, PAL0, PAL1 };
