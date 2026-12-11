/* The trap scan: a ball let go at rest from every point of a grid over the playfield (no flipping, all devices as they stand
   at the start; --lifts: the dome's doors up, --comet: the comet up) must end in the drain, on a flipper, in the shooter lane, in
   a scoop or on the magnet's ride. Any other resting place is a ball trap (a gap a little narrower than the ball, a hollow).
   node arcade/pinball/tools/traps.js [table=observatory] [--step 12] [--lifts] [--comet] */
const path = require('path');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const TABLE = args.find(a => /^[a-z]+$/.test(a)) || 'observatory', STEP = +arg('--step', 12);
const P = require(path.join(__dirname, '..', 'engine.js')), Tb = require(path.join(__dirname, '..', 'tables', TABLE + '.js'));
const T0 = Tb.build(), BR = 13.5;
const segD = (q, x, y) => { const ex = q.bx - q.ax, ey = q.by - q.ay, L2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((x - q.ax) * ex + (y - q.ay) * ey) / L2)); return Math.hypot(x - q.ax - ex * t, y - q.ay - ey * t); };
if (args.includes('--lifts')) T0.lifts.forEach(L => L.ps.forEach(p => { p.on = true; }));
const free = (x, y) => T0.prims.every(q => !q.on || (q.t === 's' ? segD(q, x, y) > q.r + BR + 1 : Math.hypot(x - q.x, y - q.y) > (q.r || 0) + BR + 1));
// the cells a ball can reach: a flood fill from the middle of the playfield over the grid, through any gap the ball passes (the
// one-way gates count as open, the dome's doors and the comet as down); dead corners walled off from play are not scanned
const passable = (x0, y0, x1, y1) => { for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4, y = y0 + (y1 - y0) * k / 4; if (!T0.prims.every(q => !q.on || q.kind === 'gate' || (q.t === 's' ? segD(q, x, y) > q.r + BR + .5 : Math.hypot(x - q.x, y - q.y) > (q.r || 0) + BR + .5))) return false; } return true; };
const G = 6, key = (i, j) => i + ',' + j, seen = new Set([key(Math.round(238 / G), Math.round(500 / G))]), queue = [[Math.round(238 / G), Math.round(500 / G)]];
while (queue.length) { const [i, j] = queue.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => { const a = i + di, c = j + dj, k = key(a, c); if (seen.has(k) || a * G < 0 || a * G > T0.W || c * G < 0 || c * G > T0.H) return; if (passable(i * G, j * G, a * G, c * G)) { seen.add(k); queue.push([a, c]); } }); }
const reach = (x, y) => seen.has(key(Math.round(x / G), Math.round(y / G)));
const traps = [];
let n = 0;
for (let y = 230; y < T0.H - 20; y += STEP) for (let x = 24; x < T0.W - 4; x += STEP) {
  if (!free(x, y) || !reach(x, y)) continue;
  const T = Tb.build(), w = P.World(T, 1);
  if (args.includes('--lifts')) T.lifts.forEach(L => { L.up = true; L.h = 1; L.ps.forEach(p => { p.on = true; }); });
  if (args.includes('--comet')) T.movers.forEach(M => { M.up = true; M.h = 1; });
  const b = w.addBallAt(x, y, 0, 0); n++;
  let t = 0, still = 0;
  while (t < 10 && w.balls.includes(b)) { w.step(1 / 120); t += 1 / 120; if (b.mode === 'pf' && Math.hypot(b.vx, b.vy) < 3) still += 1 / 120; else still = 0; if (still > 1.5) break; }
  if (!w.balls.includes(b) || b.mode !== 'pf') continue;
  const atFlip = b.y < 230 && b.y > 120 && b.x > 100 && b.x < 380, inLane = b.x > 476 && b.y < 200, kick = b.y < 160 && b.x < 52;
  if (atFlip || inLane || kick) continue;
  if (Math.hypot(b.vx, b.vy) < 3) traps.push([b.x, b.y, x, y, t >= 10 ? 'moving' : 'rest']);
}
const groups = [];
traps.forEach(tp => { const g = groups.find(q => Math.hypot(q[0] - tp[0], q[1] - tp[1]) < 10); if (g) g[5]++; else groups.push(tp.concat(1)); });
console.log(`${n} drops, ${traps.length} ended away from the flippers/drain/lane/scoops`);
groups.forEach(g => console.log(`  trap at ${g[0].toFixed(1)},${g[1].toFixed(1)} (${g[4]}) ×${g[5]} e.g. from ${g[2]},${g[3]}`));
process.exitCode = groups.length ? 1 : 0;
