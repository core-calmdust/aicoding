// GHOST TRAIN (SFC): build the data banks from what tools/extract.js took out of the browser game.
//   node tools/pack.js            -> build/data.bin (banks $84 on) and build/data.inc (addresses for the code)
// Per stage: the layers (tools/layers.js) as streamed columns, the palettes, the backdrop line colours, and the course.
const fs = require('fs'), path = require('path');
const C = require('./conv'), L = require('./layers'), { Rom, w16, w24 } = require('./rom');
const B = path.join(__dirname, '../build');
const rom = new Rom(0x84);
const only = process.argv[2] != null ? [+process.argv[2]] : null;

// a layer → descriptor + tiles + attr + columns in ROM; attr(palette index) gives the map entry's high byte
function putLayer(name, lay, bpp, attrOf) {
  const tiles = lay.tiles.bytes();
  const tAddr = rom.putBig(tiles);
  const attr = Buffer.from(lay.tiles.tiles.map((_, i) => attrOf(lay.tpal[i] || 0)));
  const aAddr = rom.put(attr.length ? attr : Buffer.alloc(1));
  const colAddr = lay.cols.map(col => {
    const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length;
    col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); });
    return rom.put(b);
  });
  const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
  const d = Buffer.alloc(18);
  d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2);
  w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(lay.tiles.tiles.length, 16);
  const a = rom.put(d); rom.sym(name, a);
  return { addr: a, ntiles: lay.tiles.tiles.length };
}
const palBuf = (pals, n) => Buffer.concat(pals.map(p => { const b = Buffer.alloc(n * 2); p.forEach((c, i) => b.writeUInt16LE(c, (i + 1) * 2)); return b; }));

const list = only || [...Array(16).keys()];
for (const s of list) {
  const st = JSON.parse(fs.readFileSync(path.join(L.ART, 'stage' + s + '.json')));
  const th = st.theme, P = 'S' + s + '_';
  // --- world (BG1): one palette, CGRAM palette 2
  const world = L.cutLayer(L.readImg('world' + s, st.world.w, st.world.h), { bpp: 4, npal: 1, ncol: 15 });
  putLayer(P + 'WORLD', world, 4, () => 2 << 2);
  // --- mid (BG2): palettes 3-7
  const mid = L.cutLayer(L.readImg(th + '-mid', 640, 240), { bpp: 4, npal: 5, ncol: 15 });
  putLayer(P + 'MID', mid, 4, (p) => (3 + p) << 2);
  // --- sky + far (BG3, 2bpp): the backdrop takes the sky's bands; the top of the sky stays put, the far strip scrolls
  const sky = L.splitSky(L.readImg(th + '-sky', 320, 240));
  const far = L.readImg(th + '-far', 640, 240);
  const SKYROWS = 12, F0 = 10;                          // sky region: map rows 0-11; far region: strip rows 10-29
  const comp = { w: 640, h: 240, data: Buffer.alloc(640 * 240 * 4) };
  for (let y = 0; y < 240; y++) for (let x = 0; x < 640; x++) {
    const o = (y * 640 + x) * 4;
    if (far.data[o + 3] >= 128) { far.data.copy(comp.data, o, o, o + 4); continue; }
    const sy = y - 14; if (sy < 0 || sy >= 240) continue;
    const so = (sy * 320 + (x % 320)) * 4; if (sky.rest.data[so + 3] >= 128) sky.rest.data.copy(comp.data, o, so, so + 4);
  }
  const farCut = { w: 640, h: (30 - F0) * 8, data: comp.data.subarray(F0 * 640 * 32 * 0 + F0 * 8 * 640 * 4) };
  const skyTop = { w: 256, h: SKYROWS * 8, data: Buffer.alloc(256 * SKYROWS * 8 * 4) };
  for (let y = 0; y < SKYROWS * 8; y++) sky.rest.data.copy(skyTop.data, y * 256 * 4, (y * 320 + 32) * 4, (y * 320 + 288) * 4);
  // both share BG3's six palettes: cut them together so the palettes are shared
  const both = { w: 640 + 256, h: Math.max(farCut.h, skyTop.h), data: null };
  both.data = Buffer.alloc(both.w * both.h * 4);
  for (let y = 0; y < farCut.h; y++) farCut.data.copy(both.data, y * both.w * 4, y * 640 * 4, (y + 1) * 640 * 4);
  for (let y = 0; y < skyTop.h; y++) skyTop.data.copy(both.data, (y * both.w + 640) * 4, y * 256 * 4, (y + 1) * 256 * 4);
  const bg3 = L.cutLayer(both, { bpp: 2, npal: 6, ncol: 3 });
  const farL = Object.assign({}, bg3, { cols: bg3.cols.slice(0, 80) });
  const skyL = Object.assign({}, bg3, { cols: bg3.cols.slice(80, 112) });
  // one tile set for both: descriptors point at the same tiles (the sky's 32 columns are a second descriptor)
  const tAddr = rom.putBig(bg3.tiles.bytes());
  const attr = Buffer.from(bg3.tiles.tiles.map((_, i) => (bg3.tpal[i] || 0) << 2));
  const aAddr = rom.put(attr);
  for (const [nm, lay] of [['FAR', farL], ['SKY', skyL]]) {
    const colAddr = lay.cols.map(col => { const b = Buffer.alloc(1 + col.length * 3); b[0] = col.length; col.forEach(([row, n, h, v], i) => { b[1 + i * 3] = row; b.writeUInt16LE(n | (h << 14) | (v << 15), 2 + i * 3); }); return rom.put(b); });
    const cAddr = rom.put(Buffer.concat(colAddr.map(w24)));
    const d = Buffer.alloc(18); d.writeUInt16LE(lay.cols.length, 0); d.writeUInt16LE(lay.ncy, 2); w24(tAddr).copy(d, 4); w24(aAddr).copy(d, 8); w24(cAddr).copy(d, 12); d.writeUInt16LE(bg3.tiles.tiles.length, 16);
    rom.sym(P + nm, rom.put(d));
  }
  // --- palettes: CGRAM 0-31 (BG3: 6 palettes of 3 + 2 for the HUD), 32-47 world, 48-127 mid
  const cg = Buffer.alloc(256);
  palBuf(bg3.pals.slice(0, 6), 4).copy(cg, 0);
  palBuf(world.pals, 16).copy(cg, 64);
  palBuf(mid.pals, 16).copy(cg, 96);
  rom.sym(P + 'PAL', rom.put(cg));
  // --- backdrop colours, one per sky row (240)
  const gb = Buffer.alloc(480); sky.grad.forEach((c, i) => gb.writeUInt16LE(c, i * 2));
  rom.sym(P + 'GRAD', rom.put(gb));
  rom.sym(P + 'WORLDX0', st.X0 & 0xFFFF);
  rom.sym(P + 'WORLDTILES', world.tiles.tiles.length);
  rom.sym(P + 'MIDTILES', mid.tiles.tiles.length);
  rom.sym(P + 'BG3TILES', bg3.tiles.tiles.length);
  console.log('stage', s, th, 'world', world.tiles.tiles.length, 'mid', mid.tiles.tiles.length, 'bg3', bg3.tiles.tiles.length, 'pal', world.pals.length, mid.pals.length, bg3.pals.length);
}
fs.writeFileSync(path.join(B, 'data.bin'), rom.bytes());
rom.writeInc(path.join(B, 'data.inc'));
console.log('data banks', (rom.bytes().length / 32768).toFixed(1));
