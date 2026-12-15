// Render a VRAM dump (lakerun "V file": vram 64K, cgram 512, oam 512) — one BG map as a PNG, for debugging.
//   node tools/vview.js dump.bin out.png map=5000 chr=0000 bpp=4 [w=64 h=32]
const fs = require('fs'), { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();
const a = process.argv.slice(2), d = fs.readFileSync(a[0]), opt = {};
for (const s of a.slice(2)) { const [k, v] = s.split('='); opt[k] = v; }
const map = parseInt(opt.map, 16), chr = parseInt(opt.chr, 16), bpp = +(opt.bpp || 4), W = +(opt.w || 64), H = +(opt.h || 32);
const vw = i => d.readUInt16LE((i & 0x7fff) * 2), cg = i => d.readUInt16LE(0x10000 + i * 2);
const out = Buffer.alloc(W * 8 * H * 8 * 3);
for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
  const sc = (tx >= 32 ? 0x400 : 0) + (ty >= 32 ? (W > 32 ? 0x800 : 0x400) : 0);
  const e = vw(map + sc + (ty & 31) * 32 + (tx & 31)), t = e & 1023, pal = (e >> 10) & 7, hf = e & 0x4000, vf = e & 0x8000;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const yy = vf ? 7 - y : y, xx = hf ? 7 - x : x, base = chr + t * (bpp * 4);
    let c = 0;
    for (let p = 0; p < bpp / 2; p++) { const w = vw(base + p * 8 + yy); c |= ((w >> (7 - xx)) & 1) << (p * 2); c |= ((w >> (15 - xx)) & 1) << (p * 2 + 1); }
    const ci = c ? (bpp == 2 ? pal * 4 + c : pal * 16 + c) : 0, v = cg(ci), o = ((ty * 8 + y) * W * 8 + tx * 8 + x) * 3;
    out[o] = (v & 31) << 3; out[o + 1] = ((v >> 5) & 31) << 3; out[o + 2] = ((v >> 10) & 31) << 3;
  }
}
const w = W * 8, h = H * 8;
fs.writeFileSync(a[1].replace(/\.png$/, '.ppm'), Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), out]));
