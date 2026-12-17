// GHOST TRAIN (SFC) — the pause's word: PAUSE in 16 × 16 sprites (src/pause.s), OBJ palette 7 (tools/misc.js PAL7).
// The browser's 7 × 7 font (bitbox core.js G7) doubled, white over light gold over gold, a dark rim.
// → build/pause.bin: the 5 letters' top tiles (10, in a row), then their bottom tiles (10).
const fs = require('fs'), path = require('path');
const G7 = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8').match(/const G7 = (\{.*?\});/)[1]);
const { PAL7 } = require('./misc');
const I = k => PAL7.indexOf(k) + 1;
const WORD = 'PAUSE';
// a letter: 16 × 16 of colour indices
const letter = ch => {
  const g = G7[ch], px = new Array(256).fill(0);
  if (!g) throw new Error('pause: no glyph ' + ch);
  const on = (x, y) => x >= 0 && y >= 0 && x < 7 && y < 7 && g[y * 7 + x] === '#';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const gx = (x - 1) >> 1, gy = (y - 1) >> 1;
    if (x >= 1 && y >= 1 && on(gx, gy)) px[y * 16 + x] = y <= 6 ? I('7') : y <= 10 ? I('l') : I('m');
  }
  // the rim: every empty dot beside a lit one (8 ways)
  const lit = px.slice();
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!lit[y * 16 + x]) {
    let n = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < 16 && Y < 16 && lit[Y * 16 + X]) n = true; }
    if (n) px[y * 16 + x] = I('1');
  }
  return px;
};
const tile4 = (px, ox, oy) => { const b = Buffer.alloc(32);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = px[(oy + r) * 16 + ox + c], m = 0x80 >> c;
    if (v & 1) b[r * 2] |= m; if (v & 2) b[r * 2 + 1] |= m; if (v & 4) b[16 + r * 2] |= m; if (v & 8) b[17 + r * 2] |= m; }
  return b; };
const L = [...WORD].map(letter);
const top = [], bot = [];
for (const px of L) { top.push(tile4(px, 0, 0), tile4(px, 8, 0)); bot.push(tile4(px, 0, 8), tile4(px, 8, 8)); }
const out = Buffer.concat([...top, ...bot]);
fs.mkdirSync(path.join(__dirname, '../build'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../build/pause.bin'), out);

