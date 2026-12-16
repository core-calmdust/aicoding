// GHOST TRAIN (PC Engine): bake every theme's layers with the browser version's own code and save them as PNGs
// (build/art/<theme>_sky.png 320×240, _far.png and _mid.png 640×240), with the palette and the themes' colours
// (build/art/themes.json). node pcengine/ghost/tools/dump-themes.js [theme...]
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const P = await open();
  const want = process.argv.slice(2);
  const info = await P.pg.evaluate(() => ({ themes: window.GhostTHEMES, pal: BB.PAL }));
  const list = want.length ? want : Object.keys(info.themes);
  for (const th of list) {
    const r = await P.pg.evaluate((th) => { const B = BBX.game.bg(th); const o = {}; for (const k in B) { const c = B[k]; if (c && c.toDataURL) o[k] = c.toDataURL(); } return o; }, th);
    for (const k in r) fs.writeFileSync(path.join(OUT, `${th}_${k}.png`), png(r[k]));
    // the sky without its moon (the world's sky: the moon is a sprite, tools/moon.py)
    const nm = await P.pg.evaluate((th) => { window.GhostNoMoon = 1; const o = window.GhostBakeTheme(th); window.GhostNoMoon = 0; return o.sky.toDataURL(); }, th);
    fs.writeFileSync(path.join(OUT, `${th}_skynm.png`), png(nm));
    console.log(th, Object.keys(r).join(' '));
  }
  fs.writeFileSync(path.join(OUT, 'themes.json'), JSON.stringify(info, null, 1));
  await P.close();
})();
