// GHOST TRAIN (SFC): the Japanese glyphs and lines (claude/sfc-ghost-spec.md §23, src/jp.s). The lines are tools/ja.js;
// the glyphs the browser game's own (bitbox/games/ghost/jpfont.js: DotGothic16 16×16, thinned; ASCII 8 wide in the
// left half). A line is bytes of glyph codes, 0 at its end: codes 1 … JP_FULL0−1 are half width (8 dots), the rest
// full (16). JP_FONT: 32 bytes a code (16 rows × 2 bytes, bit 7 of the first byte the left dot), code 0 blank.
// The ROM draws a line as columns of 8 dots ("units": a half glyph one, a full glyph two), 16 rows high.
const fs = require('fs'), path = require('path');
const JA = require('./ja');
const SRC = path.join(__dirname, '../../../bitbox/games/ghost/jpfont.js');

const EXTRA = path.join(__dirname, 'jpextra.json');   // (tools/jpfont.py: the glyphs the browser's lines do not use)
function loadFont() { const w = {}; new Function('window', fs.readFileSync(SRC, 'utf8'))(w); return Object.assign({}, fs.existsSync(EXTRA) ? JSON.parse(fs.readFileSync(EXTRA, 'utf8')) : {}, w.GhostJP.g); }
function missing() { const G = loadFont(), s = new Set(); for (const l of allLines()) for (const ch of l) if (!G[ch]) s.add(ch); return [...s]; }

// every line the ROM may draw (keys put in)
function allLines() {
  const k = (s) => s.replace(/\{J\}/g, JA.keys.J).replace(/\{F\}/g, JA.keys.F), o = [];
  for (const v of Object.values(JA.story)) o.push(...v);
  o.push(...JA.intro, JA.again, JA.bonus, JA.more, JA.lang, ...Object.values(JA.cast));
  for (const v of Object.values(JA.nw)) o.push(...v);
  for (const v of JA.tut) o.push(...v.map(k));
  return o;
}

let CODES = null;
function codes() {
  if (CODES) return CODES;
  const G = loadFont(), chars = new Set(); for (const s of allLines()) for (const ch of s) chars.add(ch);
  const half = [...chars].filter(c => c.charCodeAt(0) < 128).sort(), full = [...chars].filter(c => c.charCodeAt(0) >= 128).sort();
  const miss = [...half, ...full].filter(c => !G[c]);
  if (miss.length) throw new Error('jp: no glyph for ' + miss.join('') + ' (tools/jpfont.py)');
  const list = [null, ...half, ...full];
  if (list.length > 256) throw new Error('jp: over 255 glyphs');
  const map = new Map(list.map((c, i) => [c, i]));
  return CODES = { G, list, map, full0: 1 + half.length };
}
const keyed = (s) => s.replace(/\{J\}/g, JA.keys.J).replace(/\{F\}/g, JA.keys.F);
// a line → its codes, 0 at the end (no spaces in the lines)
function enc(s) {
  const C = codes(), o = [];
  for (const ch of keyed(s)) { const c = C.map.get(ch); if (c == null) throw new Error('jp: ' + JSON.stringify(ch) + ' in ' + s); o.push(c); }
  return Buffer.from([...o, 0]);
}
// its width in units (8 dots)
function units(s) { let n = 0; for (const ch of keyed(s)) n += ch.charCodeAt(0) < 128 ? 1 : 2; return n; }
// the font (ROM: JP_FONT) and its code ranges
function font() {
  const C = codes(), b = Buffer.alloc(C.list.length * 32);
  C.list.forEach((ch, i) => { if (!ch) return; const h = C.G[ch]; for (let r = 0; r < 16; r++) b.writeUInt16BE(parseInt(h.substr(r * 4, 4), 16), i * 32 + r * 2); });
  return b;
}
// a line's dots (for the pack's checks and pictures): [rows][x] 0/1, 16 high, units × 8 wide
function bits(s) {
  const C = codes(), w = units(s) * 8, o = Array.from({ length: 16 }, () => new Uint8Array(w)); let x = 0;
  for (const ch of keyed(s)) { const half = ch.charCodeAt(0) < 128, h = C.G[ch];
    if (h) for (let r = 0; r < 16; r++) { const v = parseInt(h.substr(r * 4, 4), 16); for (let q = 0; q < (half ? 8 : 16); q++) if (v & (0x8000 >> q)) o[r][x + q] = 1; }
    x += half ? 8 : 16; }
  return o;
}
function encode(rom) {
  const C = codes();
  rom.sym('JP_FONT', rom.put(font()));
  rom.sym('JP_FULL0', C.full0);
  return { glyphs: C.list.length - 1, half: C.full0 - 1, bytes: C.list.length * 32 };
}
module.exports = { missing, JA, codes, enc, units, bits, font, encode, keyed };
if (require.main === module) { const C = codes(); console.log('glyphs', C.list.length - 1, 'half', C.full0 - 1, 'font bytes', C.list.length * 32);
  for (const s of allLines()) { const u = units(s); if (u > 30) console.log('long', u, s); } }
