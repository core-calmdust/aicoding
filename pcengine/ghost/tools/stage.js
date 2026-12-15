// GHOST TRAIN (PC Engine): a stage's course from the browser version's own stages.js / physics.js (so the port runs the
// very same rails), as the ROM's binary: the rails with a height for every world pixel.
//   node pcengine/ghost/tools/stage.js <stage 0-15> -> build/stage<N>.bin, and prints a summary
// layout: u16 n, u16 W (world width), u16 H; n × { u16 x0, u16 x1, u16 yofs } ; then u8 y[x0..x1] for each rail
'use strict';
const fs = require('fs'), path = require('path');
const GB = path.join(__dirname, '../../../bitbox/games/ghost');
require(path.join(GB, 'physics.js')); require(path.join(GB, 'stages.js'));
const Ph = globalThis.GhostPhys, ST = globalThis.GhostStages;
function stage(n) {
  const L = n < 16 ? ST.build(n) : n < 16 + ST.TUT.length ? ST.buildTut(n - 16) : ST.buildBonus();
  const rails = L.rails.map((r) => {
    const x0 = Math.max(0, Math.floor(r.x0)), x1 = Math.ceil(r.x1), ys = [];
    for (let x = x0; x <= x1; x++) ys.push(Math.round(Ph.yAt(r, x)));
    return { x0, x1, ys };
  });
  return { L, rails };
}
function bin(n) {
  const { L, rails } = stage(n);
  const W = Math.ceil(L.x1 + 400), H = L.H;
  const head = [rails.length, W, H]; let yofs = 0; const body = [];
  for (const r of rails) { head.push(r.x0, r.x1, yofs); yofs += r.ys.length; for (const y of r.ys) { if (y < 0 || y > 255) throw new Error('rail y ' + y); body.push(y); } }
  const b = Buffer.alloc(head.length * 2 + body.length);
  head.forEach((v, i) => b.writeUInt16LE(v, i * 2)); Buffer.from(body).copy(b, head.length * 2);
  return { b, L, rails };
}
module.exports = { stage, bin };
if (require.main === module) {
  const n = +process.argv[2] || 0;
  const { b, L, rails } = bin(n);
  const out = path.join(__dirname, '../build/stage' + n + '.bin'); fs.writeFileSync(out, b);
  console.log('stage', n, L.name, 'rails', rails.length, 'bytes', b.length, 'H', L.H);
}
