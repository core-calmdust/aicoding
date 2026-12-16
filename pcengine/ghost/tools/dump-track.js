// GHOST TRAIN (PC Engine): draw every stage's track (rails, ties, trestles: the browser version's own drawRail) on a
// transparent canvas as wide as the stage, world coordinates (y 0 at the top of the world, the ground at y = H).
//   node pcengine/ghost/tools/dump-track.js [stage...] -> build/art/track<N>.png, build/art/track<N>.json {W, H, theme}
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const P = await open();
  const want = process.argv.slice(2).map(Number);
  const list = want.length ? want : [...Array(16).keys()];
  for (const n of list) {
    const r = await P.pg.evaluate((n) => {
      const G = BBX.game; G.newGame(); G.S.stage = n; G.loadStage(true); G.S.mode = 'play';
      const S = G.S, L = G.L, th = G.def().theme, T = window.GhostTHEMES[th];
      const W = Math.ceil(L.x1 + 400), H = L.H;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      S.cam.y = 0;
      for (let x = 0; x < W; x += 320) { S.cam.x = x; g.save(); g.translate(x, 0); for (const r of L.rails) G.drawRail(g, r, T); g.restore(); }
      return { url: c.toDataURL(), W, H, theme: th, name: L.name };
    }, n);
    fs.writeFileSync(path.join(OUT, `track${n}.png`), png(r.url));
    fs.writeFileSync(path.join(OUT, `track${n}.json`), JSON.stringify({ W: r.W, H: r.H, theme: r.theme, name: r.name }));
    console.log(n, r.name, r.W, r.H);
  }
  await P.close();
})();
