'use strict';
const fs = require('fs'), path = require('path');
const { open } = require('./page.js');
(async () => {
  const P = await open();
  const r = await P.pg.evaluate(() => {
    const G = BBX.game, out = [];
    const S0 = G.S;
    for (const t of [10, 30, 50, 66, 80]) {
      const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.fillStyle = '#204030'; g.fillRect(0, 0, 320, 240);
      G.S = Object.assign({}, S0, { mode: 'intro', t, stage: 3, round: 1, frame: t, bonusRun: false, miss: 0, t0: 0, tut: null });
      const o = BB.D.use(g); try { G.drawIntro(); } catch (e) { return 'ERR ' + e.stack; } finally { BB.D.use(o); }
      out.push(c.toDataURL());
    }
    G.S = S0; return out;
  });
  if (typeof r === 'string') { console.log(r); } else r.forEach((u, i) => fs.writeFileSync('/tmp/art/intro' + i + '.png', Buffer.from(u.split(',')[1], 'base64')));
  await P.close();
})();
