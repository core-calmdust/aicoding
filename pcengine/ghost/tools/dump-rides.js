// GHOST TRAIN (PC Engine): the rides each stage shows far off behind its scenery (game.js drawWorld: the midway's Ferris
// wheel, the carousel, the swinger and the helter-skelter, the great wheel, the graveyard's gate), drawn by the browser
// version's own code. The browser slides each by at its own parallax, again every `per` px of the screen; here, as all
// the scenery, each goes by with the track: one patch of the world's map for each time the browser shows it, placed where
// the browser shows it when it is mid-screen (or at the start, for one already in view then), with the camera at the
// bottom of the world (as tools/world.py places the strips).
// For each: build/art/ride<n>_<j>.png (the background as the world has it there, the sky and the far strip, with the ride
// drawn in by the browser: its glows lit over what is really behind) and ride<n>_<j>_m.png (the ride alone: its pixels),
// build/art/rides.json (per stage: [{x0: world px of the picture's left, a multiple of 8, layer}]).   node tools/dump-rides.js
'use strict';
const fs = require('fs'), path = require('path');
const { open, png } = require('./page.js');
const OUT = path.join(__dirname, '../build/art'); fs.mkdirSync(OUT, { recursive: true });
const XOFF = 640;                            // the world's x = the course's x + 640 (main.c XOFF)
// (as drawWorld has them: each its source line, checked against game.js so a change there is not missed)
const RIDES = {
  midway: { layer: 'sky', p: 0.08, per: 900, src: "this.drawFerris(g, 70 - ((cx * 0.08) % 900), 96 - cy * 0.08)", list: [{ b: 70, fn: 'drawFerris', y: (cy) => 96 - cy * 0.08 }] },
  carousel: { layer: 'sky', p: 0.13, per: 1020, src: "rides[k % 3].call(this, g, 200 - ox + k * 340, 64 - cy * 0.13, 1)",
    list: [['drawCarousel', 200], ['drawSwinger', 540], ['drawHelter', 880]].map(([fn, b]) => ({ b, fn, y: (cy) => 64 - cy * 0.13, extra: [1] })) },
  ferris: { layer: 'sky', p: 0.2, per: 900, src: "this.drawBigWheel(g, 170 - ox + k * 900, 118 - cy * 0.2)", list: [{ b: 170, fn: 'drawBigWheel', y: (cy) => 118 - cy * 0.2 }] },
  grave: { layer: 'far', p: 0.25, per: 880, src: "this.drawGraveGate(g, 250 - ox + k * 880, 216 - 12 - Math.round(cy * 0.25), S.frame)", list: [{ b: 250, fn: 'drawGraveGate', y: (cy) => 216 - 12 - Math.round(cy * 0.25), extra: [0] }] },
};
(async () => {
  const P = await open();
  const src = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/ghost/game.js'), 'utf8');
  for (const th in RIDES) if (!src.includes(RIDES[th].src)) throw new Error('game.js drawWorld changed: ' + th);
  // (each stage's camera at the start: the rides in view then are where the browser shows them then)
  const stages = await P.pg.evaluate(() => window.GhostStages.DEFS.map((d, n) => { const L = window.GhostStages.build(n), G = BBX.game; G.newGame(); G.S.stage = n; G.loadStage(true);
    return { theme: d.theme, H: L.H, run: L.bossX || L.goal || 3000, x0: G.bgX() }; }));
  const out = {};
  for (let n = 0; n < stages.length; n++) {
    const st = stages[n], R = RIDES[st.theme]; if (!R) continue;
    const cy = st.H - 212; out[n] = [];
    for (const it of R.list) for (let j = Math.floor(R.p * st.x0 / R.per) - 1; ; j++) {
      const b = it.b + j * R.per, cxc = (b - 160) / R.p;      // the camera that has it mid-screen
      if (cxc > st.run) break;
      // (one in view at the start, or near: where the browser has it then, so the first screen is the browser's)
      const s0 = b - R.p * st.x0, cxs = s0 < 440 ? st.x0 : cxc, sx = b - R.p * cxs;
      const X = Math.round(cxs + sx) + XOFF;                    // its anchor in the world
      const r = await P.pg.evaluate(({ th, it, X, cy, layer, n }) => {
        const G = BBX.game; G.S.frame = 0; G.S.stage = n; const B = G.bg(th);
        window.GhostNoMoon = 1; const sky = window.GhostBakeTheme(th).sky; window.GhostNoMoon = 0;
        const y = new Function('cy', 'return ' + it.y)(cy), args = it.extra || [];
        // the ride alone, its anchor at 320: its extent
        const c0 = document.createElement('canvas'); c0.width = 640; c0.height = 240; const g0 = c0.getContext('2d'); g0.imageSmoothingEnabled = false;
        G[it.fn](g0, 320, y, ...args);
        const d = g0.getImageData(0, 0, 640, 240).data; let l = 640, r = -1;
        for (let yy = 0; yy < 240; yy++) for (let xx = 0; xx < 640; xx++) if (d[(yy * 640 + xx) * 4 + 3]) { if (xx < l) l = xx; if (xx > r) r = xx; }
        const x0 = Math.floor((X - 320 + l) / 8) * 8, x1 = Math.ceil((X - 320 + r + 1) / 8) * 8, w = x1 - x0;
        const draw = (g, bg) => {
          if (bg) {
            for (let k = -1; k <= Math.ceil(w / 320) + 1; k++) g.drawImage(sky, k * 320 - (((x0 % 320) + 320) % 320), -Math.round(cy * 0.05));
            if (layer === 'sky') G[it.fn](g, X - x0, y, ...args);
            for (let k = -1; k <= Math.ceil(w / 640) + 1; k++) g.drawImage(B.far, k * 640 - (((x0 % 640) + 640) % 640), -14 - Math.round(cy * 0.15));
            if (layer === 'far') G[it.fn](g, X - x0, y, ...args);
          } else G[it.fn](g, X - x0, y, ...args);
        };
        const mk = (bg) => { const c = document.createElement('canvas'); c.width = w; c.height = 240; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g, bg); return c.toDataURL(); };
        return { x0, w, pic: mk(true), mask: mk(false) };
      }, { th: st.theme, it: { fn: it.fn, y: it.y.toString().replace(/^\(cy\) => /, ''), extra: it.extra }, X, cy, layer: R.layer, n });
      if (r.x0 + r.w <= Math.round(st.x0) + XOFF) continue;    // (gone by the start)
      const k = out[n].length;
      fs.writeFileSync(path.join(OUT, `ride${n}_${k}.png`), png(r.pic)); fs.writeFileSync(path.join(OUT, `ride${n}_${k}_m.png`), png(r.mask));
      out[n].push({ x0: r.x0, w: r.w, layer: R.layer, fn: it.fn });
      console.log('stage', n, st.theme, it.fn, 'x', r.x0, 'w', r.w, 'start', st.x0);
    }
  }
  fs.writeFileSync(path.join(OUT, 'rides.json'), JSON.stringify(out, null, 1));
  await P.close();
})().catch((e) => { console.error(e); process.exit(1); });
