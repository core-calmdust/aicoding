// GHOST TRAIN (SFC): the tutorial's ten lessons (browser stages.js TUT, game.js startTutorial / stepTut / drawTutCap;
// claude/sfc-ghost-spec.md §21) → the data src/tut.s reads. The lessons themselves are stages 17-26 (tools/extract.js,
// pack.js); here: their goals, the caption box, the LESSON n letters, the pops and the clear banner.
//   TUT_TAB    per lesson 16 bytes: goal (0 goal, 1 catch, 2 chain, 3 bat, 4 up), n, kind ($FF any), 0, the battery at
//              the start (8.8, 0 = full), tups (0-2), the upper track's marks (x, y) × 2
//   TUT_CAP    per lesson a 24-bit pointer: the caption box on BG3 (its own 2bpp tiles in slots CAP_SLOT on, palette 7,
//              top colours: 1 = '0' the box, 2 its border, 3 the text): n tiles, first column, columns, rows, then the
//              tiles (16 bytes each) and the map (rows × columns bytes: the tile; the box lies on the sky's map rows 0-5,
//              line 16 = row 0, from line 20 as the browser's y 20)
//   TUT_BAN    the clear banner (game.js banner('TUTORIAL CLEAR!', 'm', -16): lines 88-113, wider than the screen): n
//              tiles, then the tiles and 32 × 4 map bytes (BG3 map rows 3-6 of the right screen, shown by HDMA)
//   TUT_OBJ    per lesson a 24-bit pointer: 32 OBJ tiles (OT 448-479: the big LESSON n letters, 16×16 each at
//              448 + 2g) then the LESSON n string: n, then per letter its x (from the left) and its 16×16 tile − 448
//   TUT_OBJS   the pops' letters (OBJ 480-495: OK! in 'm', TRY AGAIN! in 'p'), and TXT_TUT (ASCII − 32 → tile − 320,
//              the pops' font maps: OK! from TXT_TUT, TRY AGAIN! from TXT_TUT + 64)
//   TUT_HUD    per lesson and OK (i × 2 + ok) a 24-bit pointer: the HUD's top rows (64 cells of hud_buf)
//   TUT_OBJC   the clear's line (OBJ 448-: NOW PICK A MODE AND RIDE! in '7'): n tiles, the tiles, n letters, per letter
//              its x and tile − 448
const fs = require('fs'), path = require('path');
const C = require('./conv'), MI = require('./misc'), SP = require('./sprpack');
const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);
const GAME = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/ghost/game.js'), 'utf8');
const ART = path.join(__dirname, '../build/art');
const TUT0 = 17, NL = 10;
const CAP_SLOT = 288, CAP_MAX = 160;  // (BG3 slots 288-447: the far and sky strips keep 1-287 in a lesson, pack.js checks)
const KEYS = { J: 'B', F: 'Y' };      // (the pad's: B jumps, Y lights)

// the English lines (game.js I18N en gTut1-10), as tutLines: the keys, upper case, words wrapped to the width
function lines(i) {
  const en = GAME.split('\n').find(l => l.trim().startsWith('en: { gLight'));
  const t = en.match(new RegExp('gTut' + (i + 1) + ': "([^"]*)"'))[1];
  const u = t.replace(/\{J\}/g, KEYS.J).replace(/\{F\}/g, KEYS.F).replace(/[\u2018\u2019]/g, "'").toUpperCase();
  const l = []; let cur = '';
  for (const w of u.split(' ')) { const n = cur ? cur + ' ' + w : w; if (n.length > 29 && cur) { l.push(cur); cur = w; } else cur = n; }   // (256 px: 29 letters and the box's 20)
  if (cur) l.push(cur);
  if (l.length > 3) throw new Error('tut: lesson ' + (i + 1) + ' over 3 lines');
  for (const s of l) for (const ch of s) if (ch !== ' ' && !G7[ch]) throw new Error('tut: no glyph ' + ch);
  return l;
}
// a picture of colour indices (0 none)
const pic = (w, h) => ({ w, h, p: new Uint8Array(w * h) });
const set = (im, x, y, c) => { if (x >= 0 && y >= 0 && x < im.w && y < im.h) im.p[y * im.w + x] = c; };
const rect = (im, x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(im, xx, yy, c); };
const text = (im, s, x, y, c, sc, sh) => { sc = sc || 1; for (const ch of s) { const g = G7[ch]; if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') { if (sh) rect(im, x + q * sc + sc, y + r * sc + sc, sc, sc, sh); } if (g) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) if (g[r * 7 + q] === '#') rect(im, x + q * sc, y + r * sc, sc, sc, c); x += 8 * sc; } };
// D.rect + D.frame as the browser draws the box (drawTutCap: the corners cut, a dot inside each)
function box(im, x, y, w, h, fill, edge) {
  rect(im, x + 1, y, w - 2, h, fill); rect(im, x, y + 1, w, h - 2, fill);
  rect(im, x + 2, y, w - 4, 1, edge); rect(im, x + 2, y + h - 1, w - 4, 1, edge); rect(im, x, y + 2, 1, h - 4, edge); rect(im, x + w - 1, y + 2, 1, h - 4, edge);
  set(im, x + 1, y + 1, edge); set(im, x + w - 2, y + 1, edge); set(im, x + 1, y + h - 2, edge); set(im, x + w - 2, y + h - 2, edge);
}
// cut a picture (cell-aligned) into deduped 2bpp tiles: { tiles: [Buffer 16], map: [cy][cx] index }
function cut2(im, cx0, cy0, cw, ch) {
  const seen = new Map(), tiles = [], map = [];
  for (let cy = 0; cy < ch; cy++) { const row = []; for (let cx = 0; cx < cw; cx++) {
    const t = Buffer.alloc(16);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = (cx0 + cx) * 8 + x, Y = (cy0 + cy) * 8 + y, c = X < im.w && Y < im.h ? im.p[Y * im.w + X] : 0; if (c & 1) t[y * 2] |= 0x80 >> x; if (c & 2) t[y * 2 + 1] |= 0x80 >> x; }
    const k = t.toString('hex'); let n = seen.get(k); if (n == null) { n = tiles.length; seen.set(k, n); tiles.push(t); }
    row.push(n); } map.push(row); }
  return { tiles, map };
}
// the caption box of lesson i (screen 256 × 64 from line 16): browser drawTutCap with x 160 → 128, its width and
// columns on whole cells, the lines centred on whole cells
function caption(i) {
  const l = lines(i), lh = 10, h = l.length * lh + 8, tw = Math.max(...l.map(s => s.length * 8 - 1));
  const w = Math.min(256, Math.ceil((tw + 20) / 8) * 8), x = 128 - w / 2, y = 4;   // (line 20)
  const im = pic(256, 64); box(im, x, y, w, h, 1, 2);
  l.forEach((s, k) => { const sw = s.length * 8 - 1; text(im, s, x + Math.round((w - sw) / 2 / 8) * 8, y + 5 + k * lh, 3); });
  const rows = Math.ceil((y + h) / 8), c = cut2(im, x / 8, 0, w / 8, rows);
  if (c.tiles.length > CAP_MAX) throw new Error('tut: caption ' + (i + 1) + ' has ' + c.tiles.length + ' tiles');
  const b = Buffer.alloc(6 + c.tiles.length * 16 + rows * (w / 8));
  b.writeUInt16LE(c.tiles.length, 0); b[2] = x / 8; b[3] = w / 8; b[4] = rows;
  Buffer.concat(c.tiles).copy(b, 6); let o = 6 + c.tiles.length * 16; for (const row of c.map) for (const n of row) b[o++] = n;
  return { b, n: c.tiles.length, l };
}
// the same box in Japanese (tools/ja.js tut: 2 lines): the box's tiles and map as above, the lines' cells on whole
// cells (2 rows a line: rows 1-2 and 3-4, the box from line 20, 40 high); their tiles drawn by the ROM (src/jp.s TutJa:
// JpLine, 2bpp, 3 on 1) into the slots after the box's, in the order JpLine makes them (each unit's top, its bottom).
// Byte 5: the lines (then their codes, each ending in 0, after the map)
function captionJa(i) {
  const JP = require('./jp'), l = require('./ja').tut[i], u = l.map(s => JP.units(s)), wu = Math.max(...u);
  const w8 = Math.min(32, (wu + 3) & ~1), x0 = 16 - w8 / 2, rows = 6;
  const im = pic(256, 64); box(im, x0 * 8, 4, w8 * 8, 40, 1, 2);
  const c = cut2(im, x0, 0, w8, rows), nb = c.tiles.length;
  let base = nb; l.forEach((s, k) => { const cx = Math.floor((w8 - u[k]) / 2);
    if (cx < 1) throw new Error('tut: Japanese line too wide: ' + s);
    for (let j = 0; j < u[k]; j++) for (let h = 0; h < 2; h++) c.map[1 + 2 * k + h][cx + j] = base + 2 * j + h;
    base += 2 * u[k]; });
  if (base > CAP_MAX) throw new Error('tut: Japanese caption ' + (i + 1) + ' has ' + base + ' tiles');
  const codes = Buffer.concat(l.map(s => JP.enc(s)));
  const b = Buffer.alloc(6 + nb * 16 + rows * w8);
  b.writeUInt16LE(nb, 0); b[2] = x0; b[3] = w8; b[4] = rows; b[5] = l.length;
  Buffer.concat(c.tiles).copy(b, 6); let o = 6 + nb * 16; for (const row of c.map) for (const n of row) b[o++] = n;
  return { b: Buffer.concat([b, codes]), n: base, l };
}
// the clear banner: screen lines 88-113 (game.js banner(…, −16): the box 104 − 16, 26 high, the text at 110 − 16, × 2)
function banner() {
  const txt = 'TUTORIAL CLEAR!', w = txt.length * 16 - 2 + 24, im = pic(256, 32), x = 128 - Math.round(w / 2);
  rect(im, x, 0, w, 26, 1);
  // D.frame: a 1-px outline
  rect(im, x, 0, w, 1, 2); rect(im, x, 25, w, 1, 2); rect(im, x, 0, 1, 26, 2); rect(im, x + w - 1, 0, 1, 26, 2);
  text(im, txt, 128 - Math.round((txt.length * 16 - 2) / 2), 6, 3, 2, 1);
  const c = cut2(im, 0, 0, 32, 4); if (c.tiles.length > CAP_MAX) throw new Error('tut: banner tiles ' + c.tiles.length);
  const b = Buffer.alloc(2 + c.tiles.length * 16 + 128); b.writeUInt16LE(c.tiles.length, 0); Buffer.concat(c.tiles).copy(b, 2);
  let o = 2 + c.tiles.length * 16; for (const row of c.map) for (const n of row) b[o++] = n;
  return { b, n: c.tiles.length };
}
// a 4bpp OBJ tile from a picture's 8×8 at (x, y)
function tile4(im, x0, y0) { const t = Buffer.alloc(32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = im.p[(y0 + y) * im.w + x0 + x]; for (let b = 0; b < 4; b++) if (c >> b & 1) t[(b >> 1) * 16 + y * 2 + (b & 1)] |= 0x80 >> x; } return t; }
// LESSON n in the big letters (× 2, its shadow '0' at +2: misc palettes 6 | 7, index 3 = 7 | m, 1 = '0'), a 16×16 OBJ
// per letter: 32 tiles from 448 (letter g at 448 + 2g: two rows of 16 tiles)
function lessonObj(i) {
  const s = 'LESSON ' + (i + 1), gl = [...new Set(s.replace(/ /g, ''))];
  if (gl.length > 8) throw new Error('tut: LESSON letters');
  const tiles = Array.from({ length: 32 }, () => Buffer.alloc(32));
  gl.forEach((ch, g) => { const im = pic(16, 16); text(im, ch, 0, 0, 3, 2, 1); tiles[g * 2] = tile4(im, 0, 0); tiles[g * 2 + 1] = tile4(im, 8, 0); tiles[16 + g * 2] = tile4(im, 0, 8); tiles[16 + g * 2 + 1] = tile4(im, 8, 8); });
  const x0 = 128 - Math.round((s.length * 16 - 2) / 2), letters = [...s].map((ch, k) => [x0 + k * 16, ch]).filter(([, ch]) => ch !== ' ');
  const b = Buffer.alloc(1 + letters.length * 2); b[0] = letters.length; letters.forEach(([x, ch], k) => { b[1 + k * 2] = x; b[2 + k * 2] = gl.indexOf(ch) * 2; });
  return Buffer.concat([...tiles, b]);
}
// the pops' letters (OBJ 480-): OK! (index 3: 'm' in palette 7), TRY AGAIN! (index 4: 'p'); the maps (tile − 320)
function popObj() {
  const tiles = [], map = Buffer.alloc(128, 0xFF);
  for (const [m, ix, s] of [[0, 3, 'OK!'], [1, 4, 'TRY AGAIN!']]) for (const ch of s) { if (ch === ' ' || map[m * 64 + ch.charCodeAt(0) - 32] !== 0xFF) continue; map[m * 64 + ch.charCodeAt(0) - 32] = 480 - 320 + tiles.length; tiles.push(MI.glyph(ch, ix)); }
  if (tiles.length > 16) throw new Error('tut: pop letters');
  return { tiles: Buffer.concat(tiles), map };
}
// the clear's second line: NOW PICK A MODE AND RIDE! (game.js: y 136, '7' = index 3 of palette 6)
function clearObj() {
  const s = 'NOW PICK A MODE AND RIDE!', gl = [...new Set(s.replace(/ /g, ''))];
  const tiles = gl.map(ch => MI.glyph(ch, 3)), x0 = 128 - Math.round((s.length * 8 - 1) / 2);
  const letters = [...s].map((ch, k) => [x0 + k * 8, ch]).filter(([, ch]) => ch !== ' ');
  const b = Buffer.alloc(2 + tiles.length * 32 + 1 + letters.length * 2); b.writeUInt16LE(tiles.length, 0); Buffer.concat(tiles).copy(b, 2);
  let o = 2 + tiles.length * 32; b[o++] = letters.length; for (const [x, ch] of letters) { b[o++] = x; b[o++] = gl.indexOf(ch); }
  return b;
}
// the HUD's top rows in a lesson (game.js drawHud S.tut: TUTORIAL in 'm' at 8, n / 10 in '7' right-aligned to 248, the
// ten pips 7 × 4 at 80 + 10i, y 6: 'm' done (and this one once OK), '7' this one, '2' the rest), as hud.s's hud_buf
// cells 0-63 (2bpp, BG3 palette 6: 1 = '2', 2 = 'm', 3 = '7')
function hudTop(i, ok) {
  const im = pic(256, 16);
  text(im, 'TUTORIAL', 8, 4, 2);
  const n = (i + 1) + ' / ' + NL; text(im, n, 248 - (n.length * 8 - 1), 4, 3);
  for (let k = 0; k < NL; k++) rect(im, 80 + k * 10, 6, 7, 4, k < i || (k === i && ok) ? 2 : k === i ? 3 : 1);
  const b = Buffer.alloc(64 * 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 256; x++) { const c = im.p[y * 256 + x], o = ((y >> 3) * 32 + (x >> 3)) * 16 + (y & 7) * 2; if (c & 1) b[o] |= 0x80 >> (x & 7); if (c & 2) b[o + 1] |= 0x80 >> (x & 7); }
  return b;
}
function encode(rom) {
  const { w24 } = require('./rom'), KM = require('./course').KINDS, GOALS = ['goal', 'catch', 'chain', 'bat', 'up'];
  const tab = Buffer.alloc(NL * 16), capT = Buffer.alloc(NL * 3), capJ = Buffer.alloc(NL * 3), objT = Buffer.alloc(NL * 3), stat = { cap: [] };
  for (let i = 0; i < NL; i++) {
    const st = JSON.parse(fs.readFileSync(path.join(ART, 'stage' + (TUT0 + i) + '.json'))), d = st.tut;
    tab[i * 16] = GOALS.indexOf(d.goal); if (tab[i * 16] === 255) throw new Error('tut goal ' + d.goal);
    tab[i * 16 + 1] = d.n || 0; tab[i * 16 + 2] = d.kind ? KM[d.kind] : 0xFF;
    tab.writeUInt16LE(d.bat != null ? Math.round(d.bat * 256) : 0, i * 16 + 4);
    const tu = st.tups || []; if (tu.length > 2) throw new Error('tut: tups'); tab.writeUInt16LE(tu.length, i * 16 + 6);
    tu.forEach((u, k) => { tab.writeInt16LE(u.x, i * 16 + 8 + k * 4); tab.writeInt16LE(u.y, i * 16 + 10 + k * 4); });
    const c = caption(i); w24(rom.put(c.b)).copy(capT, i * 3); stat.cap.push(c.n);
    const cj = captionJa(i); w24(rom.put(cj.b)).copy(capJ, i * 3); stat.cap.push('ja ' + cj.n);
    w24(rom.put(lessonObj(i))).copy(objT, i * 3);
  }
  const hud = Buffer.alloc(NL * 2 * 3); for (let i = 0; i < NL; i++) for (const ok of [0, 1]) w24(rom.put(hudTop(i, ok))).copy(hud, (i * 2 + ok) * 3);
  rom.sym('TUT_HUD', rom.put(hud));
  rom.sym('TUT_TAB', rom.put(tab)); rom.sym('TUT_CAP', rom.put(capT)); rom.sym('TUT_CAPJ', rom.put(capJ)); rom.sym('TUT_OBJ', rom.put(objT));
  const bn = banner(); rom.sym('TUT_BAN', rom.put(bn.b)); stat.banner = bn.n;
  const po = popObj(); rom.sym('TUT_OBJS', rom.put(po.tiles)); rom.sym('TUT_OBJSN', po.tiles.length / 32); rom.sym('TXT_TUT', rom.put(po.map));
  rom.sym('TUT_OBJC', rom.put(clearObj()));
  rom.sym('TUT_CAPSLOT', CAP_SLOT);
  return stat;
}
module.exports = { encode, caption, captionJa, lines, CAP_SLOT };
if (require.main === module) for (let i = 0; i < NL; i++) { const c = caption(i), j = captionJa(i); console.log(i + 1, c.n, 'tiles', c.l.join(' | '), '/', j.n, j.l.join(' | ')); }
