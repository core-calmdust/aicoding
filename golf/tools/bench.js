// Flick Links — how the AI levels score: each level plays the given holes alone (items off), several rounds; mean strokes vs par.
//   node golf/tools/bench.js [levels=1,5,10,15,20] [rounds=3] [holes=all|hills,city]
'use strict';
const E = require('../engine.js'), H = require('../holes.js');
const lvs = (process.argv[2] || '1,5,10,15,20').split(',').map(Number), N = +process.argv[3] || 3, only = process.argv[4] || '';
const ids = []; H.courses.forEach(c => { if (!only || only.split(',').includes(c.id)) c.holes.forEach(id => ids.push(id)); });
let seed = 1;
for (const lv of lvs) {
  let tot = 0, par = 0, pen = 0, t0 = Date.now(), maxMs = 0;
  for (const id of ids) for (let r = 0; r < N; r++) {
    const h = H.holes[id]; let m = E.newMatch({ holes: [id], n: 1 }); E.startHole(m, h);
    while (!m.holeOver) { const b = m.balls[0], ts = Date.now(); const s = E.think(h, b.x, b.y, lv, seed++, m.inv[0]); maxMs = Math.max(maxMs, Date.now() - ts); const w = E.perform(s, lv, seed++); const sim = E.simulate(h, b.x, b.y, w, { items: m.items }); const a = E.apply(m, h, sim, s.sk || ''); if (a.info.pen) pen++; m = a.m; }
    tot += m.card[0][0]; par += h.par;
  }
  console.log(`Lv.${lv}: ${(tot / (ids.length * N)).toFixed(2)} per hole, ${((tot - par) / (ids.length * N)).toFixed(2)} vs par, penalties ${(pen / (ids.length * N)).toFixed(2)}, ${((Date.now() - t0) / 1000).toFixed(0)}s, slowest think ${maxMs}ms`);
}
