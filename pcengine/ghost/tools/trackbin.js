// GHOST TRAIN (PC Engine): a stage's track as the ROM reads it (tools/track-ref.js draws from the same data).
//   node pcengine/ghost/tools/trackbin.js [stage...] -> build/t<N>.bin
// layout (little-endian): u16 nrails, u16 H, u16 blocks; nrails × 9 u16 { x0, x1, yofs, pofs, npost, ex, ey, sx, sy } (stubs:
// 0xFFFF = none; drawn for x0 <= x < x1); the posts (u16 wx, u16 y·256, u8 ledgers?) at pofs; the rails' y (u8 a
// column) at yofs; at blocks: u16 the last block, then for each 64 px of x a u16 offset to its list (u8 count, u8 rail indices: the rails that can
// draw in it). Offsets from the start of the blob.
'use strict';
const fs = require('fs'), path = require('path');
const { trackData } = require('./track-ref.js');
// XOFF: the ROM's world x is the course's x + 640 (the course starts left of 0; 640 is the scenery's period and a whole
// number of trestle bays, so nothing else moves)
const XOFF = 640;
function build(n) {
  const D = trackData(n);
  for (const r of D.rails) { r.x0 += XOFF; r.x1 += XOFF; for (const p of r.posts) p.wx += XOFF; if (r.endStub) r.endStub.x += XOFF; if (r.startStub) r.startStub.x += XOFF; if (r.x0 < 0) throw new Error('rail left of the world'); }
  const head = 6 + D.rails.length * 18;
  let posts = [], ys = [];
  const recs = D.rails.map((r) => {
    const rec = { x0: r.x0, x1: r.x1, pofs: posts.length * 5, npost: r.posts.length, yofs: ys.length };
    for (const p of r.posts) posts.push(p);
    for (const y of r.ys) { if (y < 0 || y > 255) throw new Error('rail y ' + y); ys.push(y); }
    rec.e = r.endStub || { x: 0xFFFF, y: 0xFFFF }; rec.s = r.startStub || { x: 0xFFFF, y: 0xFFFF };
    return rec;
  });
  const pbase = head, ybase = head + posts.length * 5;
  // the blocks (a column's rails: those with x0 - 34 <= X + 8 and x1 + 4 >= X, as bg.c tests)
  const maxX = Math.max(...D.rails.map((r) => r.x1)) + 64, nb = Math.ceil(maxX / 64) + 1;   // (the last: empty; bg.c clamps to it)
  const lists = [];
  for (let k = 0; k < nb; k++) { const X0 = k * 64, X1 = X0 + 64; lists.push(D.rails.map((r, i) => (r.x0 - 34 <= X1 && r.x1 + 4 >= X0 ? i : -1)).filter((i) => i >= 0)); }
  const bbase = ybase + ys.length, lbase = bbase + 2 + nb * 2;
  const lsize = lists.reduce((a, l) => a + 1 + l.length, 0);
  const b = Buffer.alloc(lbase + lsize);
  b.writeUInt16LE(D.rails.length, 0); b.writeUInt16LE(D.H, 2); b.writeUInt16LE(bbase, 4); b.writeUInt16LE(nb - 1, bbase);
  { let o = lbase; lists.forEach((l, k) => { b.writeUInt16LE(o, bbase + 2 + k * 2); b[o++] = l.length; for (const i of l) b[o++] = i; }); }
  if (b.length > 16384) throw new Error('track over 16 KB');
  recs.forEach((r, i) => [r.x0, r.x1, ybase + r.yofs, pbase + r.pofs, r.npost, r.e.x, r.e.y, r.s.x, r.s.y].forEach((v, k) => b.writeUInt16LE(v & 0xFFFF, 6 + i * 18 + k * 2)));
  posts.forEach((p, i) => { b.writeUInt16LE(p.wx & 0xFFFF, pbase + i * 5); b.writeUInt16LE(p.y8, pbase + i * 5 + 2); b[pbase + i * 5 + 4] = p.led ? 1 : 0; });
  Buffer.from(ys).copy(b, ybase);
  return b;
}
module.exports = { build, XOFF };
if (require.main === module) {
  const list = process.argv.slice(2).map(Number); const ns = list.length ? list : [...Array(27).keys()];
  for (const n of ns) { const b = build(n); fs.writeFileSync(path.join(__dirname, `../build/t${n}.bin`), b); console.log(n, b.length); }
}
