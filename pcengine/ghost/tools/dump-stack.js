// GHOST TRAIN (PC Engine): the stages whose background has moving parts between the sky and the far strip that the
// world must bake with the strip (the clockworks, game.js drawGears and drawPit: the wheels behind the far strip, the
// well's pendulums and lamps in front of it, the dusty air laid over all of it), drawn by the browser version's own code
// as the browser shows them with the camera at the bottom of the world (as tools/world.py places the strips), on a
// 640-px strip: build/art/stack<n>.png (the sky, the wheels, the far strip, the well and the air; world.py takes it for
// the sky and the far strip).   node tools/dump-stack.js
// The wheels turn at their own parallax with a period of their own (600 and 760 px); here, as all the scenery, they go
// by with the track, so each row of them is spread over the strip's 640 px (the same wheels, the same heights).
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
const STACK = ['clock'];
(async () => {
  const P = await open();
  const r = await P.pg.evaluate((STACK) => {
    const G = BBX.game, out = {};
    window.GhostStages.DEFS.forEach((d, n) => {
      if (!STACK.includes(d.theme)) return;
      const th = d.theme, L = window.GhostStages.build(n), cy = L.H - 212;
      G.S.frame = 0;
      const B = G.bg(th); window.GhostNoMoon = 1; const sky = window.GhostBakeTheme(th).sky; window.GhostNoMoon = 0;
      const c = document.createElement('canvas'); c.width = 640; c.height = 240; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      for (const x of [0, 320]) g.drawImage(sky, x, -Math.round(cy * 0.05));
      // the wheels: where drawGears puts each (a recording context), then each row spread over 640 px
      const rec = [];
      const fake = { a: 1, st: [], save() { this.st.push(this.a); }, restore() { this.a = this.st.pop(); }, set globalAlpha(v) { this.a = v; }, get globalAlpha() { return this.a; },
        drawImage(im, x, y) { rec.push({ im, x, y, a: this.a, cx: this.cx }); } };
      for (const cx of [0, 300 / 0.08, 600 / 0.08 - 1e-3]) { fake.cx = cx; G.drawGears(fake, cx, cy); }
      const seen = new Map();
      for (const e of rec) {
        const far = e.a < 1, per = far ? 600 : 760, p = far ? 0.08 : 0.12, ox = ((e.cx * p) % per + per) % per;
        const mid = (((e.x + e.im.width / 2 + ox) % per) + per) % per, k = Object.keys(G._gearC).find((q) => G._gearC[q] === e.im).replace(/\d+$/, '');
        if (!seen.has(k)) seen.set(k, { k, im: e.im, mx: mid * 640 / per, y: e.y, a: e.a, far });
      }
      const ws = [...seen.values()].sort((u, v) => (v.far - u.far));        // (the far row under the near one)
      for (const w of ws) for (const dx of [-640, 0, 640]) { g.globalAlpha = w.a; g.drawImage(w.im, Math.round(w.mx - w.im.width / 2) + dx, w.y); }
      g.globalAlpha = 1;
      g.drawImage(B.far, 0, -14 - Math.round(cy * 0.15));
      // the well (its period is the far strip's): two passes, each kept to its half of the strip
      for (const [cx, x0] of [[0, 0], [320 / 0.15 + 0.01, 320]]) {
        g.save(); g.beginPath(); g.rect(x0, 0, 320, 240); g.clip(); g.translate(x0, 0); G.drawPit(g, cx, cy); g.restore();
      }
      out[n] = { png: c.toDataURL(), gears: ws.map((w) => w.k + Math.round(w.mx)).join(' ') };
    });
    return out;
  }, STACK);
  for (const n in r) { fs.writeFileSync(path.join(OUT, `stack${n}.png`), png(r[n].png)); console.log('stack', n, r[n].gears); }
  await P.close();
})();
