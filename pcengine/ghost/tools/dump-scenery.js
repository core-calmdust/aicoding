// GHOST TRAIN (PC Engine): the set pieces a ride passes (the browser's scenery.js, claude/bitbox-ghost-spec.md §14.1),
// each drawn by the browser's own code as the browser shows it (the baked piece, its live parts at frame 0, the fog
// band at its foot that reaches FE px past each side) on a clear canvas: build/art/sc_<theme>_<i>.png (and _nf.png: the
// same before the fog, so the converter can tell the fog's pixels), and
// build/art/scenery.json (per theme: its layer; per piece: at, p, w, h, dy, stay; per stage: its theme and run, the
// distance `at` is a share of: to the boss, or to the station).   node tools/dump-scenery.js
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
const FE = 34;   // (scenery.js fogBand: its feathered ends)
(async () => {
  const P = await open();
  const r = await P.pg.evaluate((FE) => {
    const SC = window.GhostScenery(window.GhostSceneryH()), out = {};
    for (const th of Object.keys(SC.PIECES)) {
      const PC = SC.PIECES[th]; out[th] = { layer: PC.layer, items: [] };
      PC.items.forEach((it, i) => {
        // a camera that puts piece i at (FE, 0) on a canvas FE wider each side (the others are far off: a long run)
        const run = 1e6, cx = it.at * run - 60 - (FE - 160 + it.w / 2) / it.p, cy = (it.dy - it.h) / it.p;
        const game = { S: { cam: { x: cx, y: cy }, frame: 0 }, L: { goal: run }, bgX() { return this.S.cam.x; } };
        const c = document.createElement('canvas'); c.width = it.w + 2 * FE; c.height = it.h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
        // (the picture just before the fog band, too: the first gradient drawn on this canvas is the fog's)
        let nofog = null; const lg = g.createLinearGradient.bind(g);
        g.createLinearGradient = (...a) => { if (!nofog) { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); nofog = d.toDataURL(); } return lg(...a); };
        SC.draw(game, g, th, PC.layer);
        out[th].items.push({ at: it.at, p: it.p, w: it.w, h: it.h, dy: it.dy, stay: it.stay == null ? null : it.stay, png: c.toDataURL(), nf: nofog });
      });
    }
    const runs = window.GhostStages.DEFS.map((d, n) => { const L = window.GhostStages.build(n); return { theme: d.theme, run: L.bossX || L.goal || 3000 }; });
    return { out, runs };
  }, FE);
  const { out: r0, runs } = r;

  const rr = r0;
  for (const th in rr) rr[th].items.forEach((it, i) => { fs.writeFileSync(path.join(OUT, `sc_${th}_${i}.png`), png(it.png)); fs.writeFileSync(path.join(OUT, `sc_${th}_${i}_nf.png`), png(it.nf)); delete it.png; delete it.nf; });
  fs.writeFileSync(path.join(OUT, 'scenery.json'), JSON.stringify({ fe: FE, themes: rr, stages: runs }, null, 1));
  console.log(Object.keys(rr).map((t) => t + ' ' + rr[t].layer + ' ' + rr[t].items.length).join('\n'));
  await P.close();
})();
