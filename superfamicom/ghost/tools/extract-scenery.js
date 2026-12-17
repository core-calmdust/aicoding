// GHOST TRAIN (SFC): take out the set pieces a ride passes (the browser's scenery.js, claude/bitbox-ghost-spec.md §14.1)
//   build/art/<theme>-piece<i>.rgba  each piece as the browser draws it at its square-in-the-middle moment (what is
//                                     seen through it, the baked picture, its lamps at frame 0, the mist at its foot),
//                                     with its alpha; 34 px of the mist's feathered ends on each side
//   build/art/scenery.json           per theme: the layer ('far' / 'mid') and per piece at, p, w, h, dy, stay, the
//                                     picture's top (y), size (pw × ph), and per stage the run (bossX, goal)
// usage: NODE_PATH=$(npm root -g) node tools/extract-scenery.js
const fs = require('fs'), path = require('path');
const { open, fromRaw } = require('./page');
const OUT = path.join(__dirname, '../build/art');
const ED = 34;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  const r = await page.evaluate((ED) => {
    const raw = (c, x, y, w, h) => { const d = c.getContext('2d').getImageData(x, y, w, h).data; let s = ''; for (let k = 0; k < d.length; k += 0x8000) s += String.fromCharCode.apply(null, d.subarray(k, k + 0x8000)); return { w, h, b64: btoa(s) }; };
    const G = BBX.game, out = { themes: {}, stages: {}, pics: {}, anim: {} };
    // (drawWorld makes game.scenery on its first call)
    G.newGame('normal'); G.S.stage = 0; G.loadStage(true); { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const old = BB.D.use(c.getContext('2d')); try { G.drawWorld(BB.D.g); } finally { BB.D.use(old); } }
    const SC = G.scenery, PIECES = SC.PIECES, n = window.GhostStages.DEFS.length;
    for (let s = 0; s < n; s++) {
      G.newGame('normal'); const S = G.S; S.stage = s; G.loadStage(true); const L = G.L, th = G.def().theme;
      out.stages[s] = { theme: th, run: L.bossX || L.goal || 3000 };
      if (!PIECES[th] || out.themes[th]) continue;
      const P = PIECES[th], items = P.items, run = out.stages[s].run;
      out.themes[th] = { layer: P.layer, items: [] };
      items.forEach((it, i) => {
        const cv = document.createElement('canvas'); cv.width = 320 + 2 * ED; cv.height = 240; const g = cv.getContext('2d');
        // (the piece alone: the others taken out of the list for the draw)
        P.items = []; P.items[i] = it;
        const cam = S.cam; S.cam = { x: it.at * run - 60, y: 0 }; S.frame = 0;
        g.translate(ED, 0);
        try { SC.draw(G, g, th, P.layer); } finally { P.items = items; S.cam = cam; }
        const x = Math.round(160 - it.w / 2), y = Math.round(it.dy - it.h);
        const y0 = Math.max(0, y), ph = Math.min(240, y + it.h) - y0;
        out.pics[th + '-piece' + i] = raw(cv, x, y0, it.w + 2 * ED, ph);
        // its lamps over 256 frames (live(f)): the pixels that take exactly two looks, each with its on/off by frame
        // (claude/sfc-ghost-spec.md §22: they blink by palette); pixels of more looks (the glows' breathing) stay as frame 0
        { const W = it.w + 2 * ED, N = W * ph, A = new Uint32Array(N), B = new Uint32Array(N), bits = new Array(N), many = new Uint8Array(N);
          const d0 = g.getImageData(x, y0, W, ph).data; for (let k = 0; k < N; k++) A[k] = (d0[k * 4] << 24 | d0[k * 4 + 1] << 16 | d0[k * 4 + 2] << 8 | d0[k * 4 + 3]) >>> 0;
          for (let f = 1; f < 256; f++) {
            g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(ED, 0);
            P.items = []; P.items[i] = it; S.cam = { x: it.at * run - 60, y: 0 }; S.frame = f;
            try { SC.draw(G, g, th, P.layer); } finally { P.items = items; S.cam = cam; }
            const d = g.getImageData(x, y0, W, ph).data;
            for (let k = 0; k < N; k++) { if (many[k]) continue; const v = (d[k * 4] << 24 | d[k * 4 + 1] << 16 | d[k * 4 + 2] << 8 | d[k * 4 + 3]) >>> 0; if (v === A[k]) continue;
              if (!bits[k]) { B[k] = v; bits[k] = new Uint8Array(32); } else if (v !== B[k]) { many[k] = 1; continue; }
              bits[k][f >> 3] |= 1 << (f & 7); }
          }
          S.frame = 0;
          const px = []; for (let k = 0; k < N; k++) if (bits[k] && !many[k]) px.push([k % W, (k / W) | 0, A[k], B[k], Array.from(bits[k], q => q.toString(16).padStart(2, '0')).join('')]);
          out.anim[th + '-piece' + i] = { px, many: many.reduce((a, q) => a + q, 0) };
        }
        out.themes[th].items.push({ at: it.at, p: it.p, w: it.w, h: it.h, dy: it.dy, stay: it.stay == null ? null : it.stay, y: y0, pw: it.w + 2 * ED, ph, ed: ED });
      });
    }
    return out;
  }, ED);
  for (const k in r.pics) { const im = fromRaw(r.pics[k]); fs.writeFileSync(path.join(OUT, k + '.rgba'), im.data); }
  fs.writeFileSync(path.join(OUT, 'scenery.json'), JSON.stringify({ themes: r.themes, stages: r.stages }, null, 1));
  fs.writeFileSync(path.join(OUT, 'scenery-anim.json'), JSON.stringify(r.anim));
  for (const k in r.anim) console.log(' ', k, 'two-look pixels', r.anim[k].px.length, 'more', r.anim[k].many);
  console.log('themes', Object.keys(r.themes).join(' '), 'pictures', Object.keys(r.pics).length);
  await browser.close();
})();
