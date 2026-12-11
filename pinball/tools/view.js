// The table's layout as a picture (and ball paths): node pinball/tools/view.js [out.svg] [--shots N] [--seed S]
// Draws the static walls, flippers (rest + up), rails, rollovers, scoops, bumpers, and the paths of N test shots
// (a ball cradled on a flipper, flipped at a random moment as it rolls down the other flipper / inlane).
const fs = require('fs'), path = require('path');
const P = require('../engine.js'); global.PinPhys = P;
const TB = require('../tables/observatory.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '/tmp/pin.svg';
const T = TB.build(), S = 1;
const Y = y => (T.H + 40 - y) * S, X = x => (x + 20) * S;
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${(T.W + 40) * S}" height="${(T.H + 80) * S}" style="background:#122"><g fill="none" stroke-linecap="round">`;
T.prims.forEach(p => {
  const col = { wall: '#9ab', rubber: '#fff', post: '#fd6', bumper: '#f55', sling: '#f80', target: '#6f6', drop: '#4cf', gate: '#c9f' }[p.kind] || '#9ab';
  if (p.t === 's') s += `<line x1="${X(p.ax)}" y1="${Y(p.ay)}" x2="${X(p.bx)}" y2="${Y(p.by)}" stroke="${col}" stroke-width="${Math.max(1, p.r * 2 * S)}"/>`;
  else s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r * S}" stroke="${col}" stroke-width="1.5"/>`;
});
T.flippers.forEach(f => { [f.rest, f.up].forEach((a, k) => { const tx = f.x + Math.cos(a) * f.L, ty = f.y + Math.sin(a) * f.L; s += `<line x1="${X(f.x)}" y1="${Y(f.y)}" x2="${X(tx)}" y2="${Y(ty)}" stroke="${k ? '#f0f8' : '#f0f'}" stroke-width="${(f.r0 + f.r1) * S}"/>`; }); });
T.rails.forEach(r => { s += `<polyline points="${r.path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" stroke="#39f8" stroke-width="${r.width * S * .5}"/>`; s += `<line x1="${X(r.entry.a[0])}" y1="${Y(r.entry.a[1])}" x2="${X(r.entry.b[0])}" y2="${Y(r.entry.b[1])}" stroke="#3ff" stroke-width="3" stroke-dasharray="4 3"/>`; });
T.rollovers.forEach(r => { s += `<circle cx="${X(r.x)}" cy="${Y(r.y)}" r="${r.r * S}" stroke="#ff0" stroke-dasharray="2 2"/>`; });
T.scoops.forEach(r => { s += `<circle cx="${X(r.x)}" cy="${Y(r.y)}" r="${r.r * S}" stroke="#f0f" stroke-width="2"/>`; });
T.kickers.forEach(r => { s += `<circle cx="${X(r.x)}" cy="${Y(r.y)}" r="${r.r * S}" stroke="#0f8" stroke-width="2"/>`; });
T.spinners.forEach(r => { s += `<line x1="${X(r.a[0])}" y1="${Y(r.a[1])}" x2="${X(r.b[0])}" y2="${Y(r.b[1])}" stroke="#ff0" stroke-width="3"/>`; });
if (T.plunger) s += `<rect x="${X(T.plunger.x - 8)}" y="${Y(T.plunger.y)}" width="16" height="30" fill="#888"/>`;
// test shots
const N = +arg('--shots', 0), seed = +arg('--seed', 1);
const cols = ['#f66', '#6f6', '#66f', '#ff6', '#6ff', '#f6f', '#fa6', '#afa'];
for (let k = 0; k < N; k++) {
  const w = P.World(TB.build(), seed + k), r = P.rng(seed * 99 + k);
  const left = k % 2 === 0;
  // a ball dropped onto the inlane, the flipper held up to cradle, then a flip at a random moment while it rolls down
  const b = left ? w.addBallAt(80, 330, 0, -200) : w.addBallAt(2 * TB.CX - 80, 330, 0, -200);
  const side = left ? 'left' : 'right';
  const tFlip = .25 + r() * .5;
  const pts = []; let t = 0, flipped = false;
  while (t < 4 && w.balls.length) { w.step(1 / 120); t += 1 / 120; if (!flipped && t > tFlip) { w.flip(side, true); flipped = true; } if (flipped && t > tFlip + .25) w.flip(side, false); const q = w.balls[0]; if (q) pts.push([q.x, q.y]); }
  s += `<polyline points="${pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" stroke="${cols[k % cols.length]}" stroke-width="1.2" opacity=".85"/>`;
}
s += '</g></svg>';
fs.writeFileSync(out, s);
console.log(out);
