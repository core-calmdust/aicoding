// GHOST TRAIN (SFC): the small things of the world and the HUD, for tools/pack.js. All of them use the two sprite
// palettes 6 and 7 (MISC_PAL); their colours are chosen so that one glyph tile gives two text colours:
//   index 1 = '0' (the text shadow) in both, 2 = x | C, 3 = 7 | m, 4 = h | p   (palette 6 | palette 7)
// so GOTCHA! (x) and CHECK! (C) share their letters, the points in white and in gold share their digits, POWER! (h)
// and SPEED UP! (p) theirs.
//   items   ticket, ticket1 (8×8 tiles), battery, candy, apple (16×16 frames, sprpack format)
//   small   8×8 tiles: the font (three sets), sparks, the speed arrows, the route, the pole of a checkpoint ...
//   cp      the checkpoint's pennant (11 phases, up / done) and its plate (3 states): frames sent when they change
const fs = require('fs'), path = require('path');
const SP = require('./sprpack'), C = require('./conv');

const PAL6 = ['0', 'x', '7', 'h', '1', 'p', 'q', 'r', 's', 't', 'g', 'i', 'E', 'F', '9'];
const PAL7 = ['0', 'C', 'm', 'p', '1', '7', 'l', 's', '8', '2', '3', 'j', 'x', 'q', 'r'];
const idx6 = k => PAL6.indexOf(k) + 1, idx7 = k => PAL7.indexOf(k) + 1;
const palBytes = () => { const b = Buffer.alloc(64); [PAL6, PAL7].forEach((pl, p) => pl.forEach((k, i) => b.writeUInt16LE(C.c15(...SP.PAL[k]), p * 32 + (i + 1) * 2))); return b; };

const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);

// an 8×8 4bpp tile from a function (x, y) → colour index
const tile = (f) => { const t = Buffer.alloc(32); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = f(x, y) | 0; for (let b = 0; b < 4; b++) if (c >> b & 1) t[(b >> 1) * 16 + y * 2 + (b & 1)] |= 0x80 >> x; } return t; };
const glyph = (ch, body) => { const g = G7[ch]; if (!g) throw new Error('glyph ' + ch); const on = (x, y) => x >= 0 && y >= 0 && x < 7 && y < 7 && g[y * 7 + x] === '#'; return tile((x, y) => on(x, y) ? body : on(x - 1, y - 1) ? 1 : 0); };

// the font's sets: A digits and the gold letters (index 3: 7 | m), B (index 2: x | C), D (index 4: h | p)
const SETS = { A: [3, '0123456789X!ALCUGHTP'], B: [2, 'GOTCHAEK!'], D: [4, 'POWER!SDUTF'] };   // (TF: the bonus stage's OUT OF POWER!)
function small() {
  const tiles = [], names = {};
  const add = (name, t) => { names[name] = tiles.length; tiles.push(t); };
  // the font: set A digits and the gold letters (index 3: 7 | m), set B (index 2: x | C), set D (index 4: h | p)
  const sets = SETS, maps = {};
  for (const s in sets) { const [ix, chs] = sets[s]; maps[s] = Buffer.alloc(64, 0xFF); for (const ch of chs) { maps[s][ch.charCodeAt(0) - 32] = tiles.length; add('g' + s + ch, glyph(ch, ix)); } }
  // sparks: a dot of each index (palette 6 | 7): 2 = x | C, 3 = 7 | m, 4 = h | p, and l, s, 8 (palette 7)
  for (const [n, i] of [['dot2', 2], ['dot3', 3], ['dot4', 4], ['dotl', idx7('l')], ['dots', idx7('s')], ['dot8', idx7('8')], ['dotx', idx7('x')]]) add(n, tile((x, y) => x === 0 && y === 0 ? i : 0));
  // the speed arrows: '>' lit (p or x, palette 7) and dim ('2')
  for (const [n, k] of [['arrp', 'p'], ['arrx', 'x'], ['arr2', '2']]) { const g = G7['>']; add(n, tile((x, y) => x < 7 && y < 7 && g[y * 7 + x] === '#' ? idx7(k) : 0)); }
  // the route: a line of '3' and the marker (3×5 'm')
  add('rail', tile((x, y) => y === 2 ? idx7('3') : 0));
  add('mark', tile((x, y) => x < 3 && y < 5 ? idx7('m') : 0));
  // the checkpoint's pole (palette 6): '7' and '9' columns, its foot (12 × 3: '1' with a '9' top), the knob (C | m, palette 7)
  add('pole', tile((x, y) => x === 0 ? idx6('7') : x === 1 ? idx6('9') : 0));
  for (const [n, x0] of [['footl', 0], ['footr', 8]]) add(n, tile((x, y) => { const X = x0 + x; if (X >= 12 || y >= 3) return 0; return y === 0 && X >= 1 && X < 11 ? idx6('9') : idx6('1'); }));
  // (the tile at x − 1, top − 4: the disc about (2, 2), r 2, its glint at (1, 1))
  for (const [n, k] of [['knobu', 'm'], ['knobd', 'C']]) add(n, tile((x, y) => { const dx = x - 2, dy = y - 2; if (x === 1 && y === 1) return idx7('7'); return dx * dx + dy * dy <= 5 ? idx7(k) : 0; }));
  // the warning lamp by a broken rail in its dark half-blink (game.js: disc r 2 of 'r' inside the '1' ring the world
  // already has; the lit half is the world's own picture): centre at (3, 3)
  add('lampoff', tile((x, y) => { const dy = y - 3, w = Math.floor(Math.sqrt(Math.max(0, 4 - dy * dy))); return Math.abs(dy) <= 2 && Math.abs(x - 3) <= w ? idx6('r') : 0; }));
  // the BIG JUMP sign's running lights (game.js; the world has them all dark): a marquee bulb (2 × 1 of '7') and the
  // lit chevron (5 × 8 of 'l': two strokes of 2 meeting at the right)
  add('bulb', tile((x, y) => y === 0 && x < 2 ? idx7('7') : 0));
  add('dotlw', tile((x, y) => y === 0 && x < 2 ? idx7('l') : 0));   // (the wheels' sparks at age 2)
  add('chev', tile((x, y) => { const d = y < 4 ? y : 7 - y; return x >= d && x < d + 2 ? idx7('l') : 0; }));
  return { tiles, names, maps };
}

// the checkpoint's pennant (game.js drawCP) at phase f, as palette keys about the pole's top (x, top)
function pennant(f, done) {
  const W = 24, H = 14, body = done ? 'h' : 'p', edge = done ? 'i' : 'q', px = {};
  const R = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) px[xx + ',' + yy] = c; };
  for (let c = 0; c < W; c++) {
    const k = c / W, dy = Math.round(Math.sin(c / 4 - f / 7) * 2 * k), hh = Math.round(H - k * 3);
    R(2 + c, dy + Math.round(k * 1.5), 1, hh, body); R(2 + c, dy + Math.round(k * 1.5) + hh - 1, 1, 1, edge);
    if (c === W - 1 || (c > W - 4 && c % 2)) R(2 + c, dy + 1, 1, hh - 2, edge);
  }
  const mx = 9, my = Math.round(Math.sin(7 / 4 - f / 7) * 2 * 7 / W) + 3;
  if (done) { for (const [a, b] of [[0, 4], [1, 5], [2, 6], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1]]) R(mx + a, my + b, 2, 2, '7'); }
  else for (const [a, b, w] of [[3, 0, 1], [3, 1, 1], [0, 2, 7], [1, 3, 5], [2, 4, 3], [1, 5, 2], [4, 5, 2], [0, 6, 1], [6, 6, 1]]) R(mx + a, my + b, w, 1, 'l');
  return frameOf(px);
}
// the plate: 44 × 11 at (x − 21, y − 30) from the pole's foot: CHECK in l / m (to pass) or C (passed)
function plate(state) {
  const px = {}, R = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) px[xx + ',' + yy] = c; };
  R(-21, 0, 44, 11, '0'); R(-20, 1, 42, 9, state === 2 ? 'j' : 'r');
  const col = state === 2 ? 'C' : state ? 'm' : 'l', s = 'CHECK', w = s.length * 8 - 1, x0 = Math.round(1 - w / 2);
  for (const [dx, dy, c] of [[1, 1, '0'], [0, 0, col]]) [...s].forEach((ch, i) => { const g = G7[ch]; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (g[y * 7 + x] === '#') px[(x0 + i * 8 + x + dx) + ',' + (2 + y + dy)] = c; });
  return frameOf(px);
}
const frameOf = (px) => {
  const ks = Object.keys(px).map(s => s.split(',').map(Number)); const x0 = Math.min(...ks.map(p => p[0])), y0 = Math.min(...ks.map(p => p[1])), x1 = Math.max(...ks.map(p => p[0])), y1 = Math.max(...ks.map(p => p[1]));
  const w = x1 - x0 + 1, h = y1 - y0 + 1, a = new Array(w * h).fill(null); for (const s in px) { const [x, y] = s.split(',').map(Number); a[(y - y0) * w + x - x0] = px[s]; }
  return { w, h, ox: -x0, oy: -y0, px: a };
};

function build(lifePals) {
  const pals = [PAL6, PAL7];
  // items from the browser's pictures, snapped to the palettes
  const it = SP.packGroup(SP.load('items').filter(f => !f.k.startsWith('ticket')), { pals });
  const tk = SP.load('items').filter(f => f.k.startsWith('ticket'));
  const sm = small();
  // the tickets as 8×8 tiles (6 rows, the origin at their centre: x − 4, y − 3)
  for (const f of tk) { const d = Buffer.from(f.b64, 'base64'); sm.names[f.k] = sm.tiles.length; sm.tiles.push(tile((x, y) => { if (x >= f.w || y >= f.h) return 0; const o = (y * f.w + x) * 4; if (d[o + 3] < 128) return 0; return idx6(SP.snap(d[o], d[o + 1], d[o + 2])); })); }
  // the lives on the HUD: 'life' (8×7) in Stella's palettes (pack.js passes them in)
  if (lifePals) { const f = SP.load('life')[0], d = Buffer.from(f.b64, 'base64'), keys = []; for (let i = 0; i < f.w * f.h; i++) keys.push(d[i * 4 + 3] >= 128 ? SP.snap(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) : null);
    const pi = lifePals.findIndex(pl => keys.every(k => !k || pl.includes(k))); if (pi < 0) throw new Error('life: colours over two palettes');
    sm.names.life = sm.tiles.length; sm.lifePal = pi; sm.tiles.push(tile((x, y) => x < f.w && y < f.h && keys[y * f.w + x] ? lifePals[pi].indexOf(keys[y * f.w + x]) + 1 : 0)); }
  const cpF = [], NPH = 11;
  for (const done of [0, 1]) for (let i = 0; i < NPH; i++) cpF.push(pennant(i * 4, done));
  for (let s = 0; s < 3; s++) cpF.push(plate(s));
  const cp = SP.packGroup(cpF, { pals });
  return { pal: palBytes(), items: it, small: sm, cp, NPH, idx6, idx7 };
}
module.exports = { build, PAL6, PAL7, idx6, idx7, glyph, tile, SETS };
