// Render a packed layer descriptor straight from build/data.bin (checks the packing apart from the ROM code).
//   node tools/dview.js SYMBOL out.ppm bpp [palbase]
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '../build'), d = fs.readFileSync(path.join(B, 'data.bin'));
const syms = {}; for (const l of fs.readFileSync(path.join(B, 'data.inc'), 'utf8').split('\n')) { const m = l.match(/^(\w+) = \$(\w+)/); if (m) syms[m[1]] = parseInt(m[2], 16); }
const [sym, out, bppS] = process.argv.slice(2), bpp = +bppS;
const off = a => ((a >> 16) - 0x84) * 0x8000 + (a & 0x7fff), r16 = o => d.readUInt16LE(o), r24 = o => r16(o) | d[o + 2] << 16;
const st = sym.match(/^S\d+_/)[0], pal = d.subarray(off(syms[st + 'PAL']), off(syms[st + 'PAL']) + 256);
const b = off(syms[sym]), ncols = r16(b), tiles = r24(b + 4), attr = r24(b + 8), cols = r24(b + 12);
const tb = bpp * 8, W = ncols * 8, H = 256, img = Buffer.alloc(W * H * 3);
for (let c = 0; c < ncols; c++) {
  let p = off(r24(off(cols) + c * 3)); const n = d[p++];
  for (let i = 0; i < n; i++, p += 3) {
    const row = d[p], e = r16(p + 1), id = e & 0xfff, h = e & 0x4000, v = e & 0x8000, pl = (d[off(attr) + id] >> 2) & 7;
    const t = off(tiles + (id >> (bpp == 4 ? 10 : 11)) * 0x10000) + (id & (bpp == 4 ? 1023 : 2047)) * tb;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const yy = v ? 7 - y : y, xx = h ? 7 - x : x; let ci = 0;
      for (let q = 0; q < bpp / 2; q++) { const lo = d[t + q * 16 + yy * 2], hi = d[t + q * 16 + yy * 2 + 1]; ci |= ((lo >> (7 - xx)) & 1) << (q * 2) | ((hi >> (7 - xx)) & 1) << (q * 2 + 1); }
      if (!ci) continue;
      const cv = pal.readUInt16LE((bpp == 2 ? pl * 4 + ci : pl * 16 + ci) * 2), o = (((row * 8 + y) % H) * W + c * 8 + x) * 3;
      img[o] = (cv & 31) << 3; img[o + 1] = (cv >> 5 & 31) << 3; img[o + 2] = (cv >> 10 & 31) << 3;
    }
  }
}
fs.writeFileSync(out, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), img]));
