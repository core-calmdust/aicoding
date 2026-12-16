// GHOST TRAIN (PC Engine): the station at each stage's goal (game.js bakeStation, drawGate: the ruined terminus, its
// stone and wood baked once), for tools/world.py to lay into the world's background around the goal.
//   node pcengine/ghost/tools/dump-station.js -> build/art/station.png, build/art/station.json
//   { ox, oy (the goal's point in the picture), stages: { n: [goal x, the rail's y under it] } }
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const P = await open();
  const r = await P.pg.evaluate(() => {
    const B = window.GhostBakeStation(), G = BBX.game, st = {};
    for (let n = 0; n < 16; n++) {
      G.newGame(); G.S.stage = n; G.loadStage(true);
      const L = G.L; if (!L.goal) continue;
      const rb = GhostPhys.railBelow(L, L.goal, -999); st[n] = [L.goal, Math.round(rb ? rb.y : 150)];
    }
    return { url: B.c.toDataURL(), ox: B.ox, oy: B.oy, stages: st };
  });
  fs.writeFileSync(path.join(OUT, 'station.png'), png(r.url));
  fs.writeFileSync(path.join(OUT, 'station.json'), JSON.stringify({ ox: r.ox, oy: r.oy, stages: r.stages }));
  console.log('station', r.ox, r.oy, JSON.stringify(r.stages));
  await P.close();
})();
