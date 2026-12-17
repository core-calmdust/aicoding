// GHOST TRAIN (SFC): run the browser game and take out, for each stage, exactly what it draws and plays:
//   build/art/<theme>-sky|far|mid.rgba  the theme's baked layers (game.js bakeTheme)
//   build/art/world<i>.rgba             the stage's track layer: ground, rails and trestles, gap lamps, signs, the
//                                       station gate, drawn by game.js drawWorld with everything else switched off
//   build/art/stage<i>.json             the course: rails (control points), items, waves, checkpoints, gaps ...
// usage: NODE_PATH=$(npm root -g) node tools/extract.js [stage ...]
const fs = require('fs'), path = require('path');
const { open, fromRaw } = require('./page');
const OUT = path.join(__dirname, '../build/art');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // (game.js's helpers for the lake's moon road below, made reachable)
  const { browser, page } = await open({ 'games/ghost/game.js': t => { const k = 'BB.add(G);\n})();'; if (!t.includes(k)) throw new Error('game.js end'); return t.replace(k, 'BB.add(G); window.__GTF = { streak, softBlit, glow, hsh };\n})();'); } });
  const want = process.argv.slice(2).map(Number);
  const n = await page.evaluate(() => window.GhostStages.DEFS.length);
  const list = want.length ? want : [...Array(n + 11).keys()];   // (n: the bonus stage GHOST PARADE, stages.js buildBonus; n + 1 … n + 10: the tutorial's lessons, TUT)
  const save = (name, o) => { const im = fromRaw(o); fs.writeFileSync(path.join(OUT, name + '.rgba'), im.data); return { w: im.w, h: im.h }; };
  for (const i of list) {
    const r = await page.evaluate((i) => {
      const raw = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; for (let k = 0; k < d.length; k += 0x8000) s += String.fromCharCode.apply(null, d.subarray(k, k + 0x8000)); return { w: c.width, h: c.height, b64: btoa(s) }; };
      const G = BBX.game; const ND = window.GhostStages.DEFS.length, tut = i > ND ? i - ND - 1 : -1, bonus = i === ND;
      if (tut >= 0) { G.startTutorial(); G.S.tut.i = tut; G.loadStage(true); } else G.newGame('normal');
      const S = G.S; if (tut < 0) { S.stage = bonus ? 0 : i; if (bonus) { S.bonusRun = 1; S.caught0 = 0; } G.loadStage(true); } const L = G.L, th = G.def().theme;
      const B = G.bg(th), layers = { sky: raw(B.sky), far: raw(B.far), mid: raw(B.mid) };
      // the lake (browser PR 6670): the moon's road is drawn live, translucent ('screen'): a soft column widening to the
      // shore and glints that swell and fade. It is baked here into the sky as at one moment (game.js drawAmbient's
      // lake, the mist and the boats left out)
      if (th === 'lake') {
        const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.drawImage(B.sky, 0, 0);
        const { streak, softBlit, glow, hsh } = window.__GTF, f = 150, cx = 0;
        for (let y = 141; y < 240; y += 6) { const k = (y - 141) / 98; softBlit(g, '5', 226 + Math.sin(f / 50 + y * 0.3) * k * 2, y + 3, 16 + k * 70, 9, 0.13 - k * 0.06, 'screen'); }
        glow(g, 226, 141, 14, '6', 0.3);
        for (let i = 0; i < 80; i++) { const y = 141 + Math.floor(hsh(i, 61) * 98), k = (y - 141) / 98, half = 5 + k * 27,
            ph = f / (34 + (i % 7) * 6) + hsh(61, i) * 6.3, life = Math.sin(ph), a = life * life * life;
          if (life <= 0.15) continue;
          const x = 226 + (hsh(i, 62) * 2 - 1) * half * 0.9 + Math.sin(f / 40 + i * 1.3) * (1 + k * 3), w = 4 + k * 16 + hsh(i, 63) * 10;
          streak(g, x, y, w, i % 5 === 0 ? 'D' : i % 2 ? '6' : '5', 0.9 * a);
          if (a > 0.45) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = (a - 0.45) * 1.4; g.fillStyle = 'rgb(' + BB.RGB[i % 3 ? '6' : 'D'] + ')'; g.fillRect(Math.round(x - w * 0.18), y, Math.max(1, Math.round(w * 0.36)), 1); g.restore(); }
          if (i % 6 === 0 && a > 0.7) { glow(g, x, y, 5 + k * 3, '6', 0.4 * a); g.fillStyle = 'rgb(' + BB.RGB['7'] + ')'; g.fillRect(Math.round(x), y, 1, 1); } }
        for (let i = 0; i < 36; i++) { const y = 144 + Math.floor(hsh(i, 71) * 95), k = (y - 144) / 95, life = Math.sin(f / (50 + (i % 5) * 9) + hsh(71, i) * 6.3);
          if (life <= 0.3) continue; const span = 460, x = ((hsh(i, 72) * span - cx * (0.06 + k * 0.1) + Math.sin(f / 60 + i) * 2) % span + span) % span - 70;
          if (Math.abs(x - 226) < 24 + k * 26) continue; streak(g, x, y, 5 + k * 12, k > 0.5 ? '5' : '4', 0.45 * (life - 0.3) / 0.7); }
        layers.sky = raw(c);
      }
      // the clockwork hall (browser PR 6672/6682): its sky is a wall with a great window reaching down behind the far
      // gallery, with dim gears (parallax 0.08 / 0.12), the well's pendulums and lanterns (drawPit) and a dusty air over
      // them. BG3 cannot hold a fixed sky that tall under a scrolling far strip, so all of it is laid into one 640-px far
      // strip (strip coordinates: the browser draws the strip at y −14): the sky twice, the gears at their places scaled
      // to 640, the far, the pit and its air. pack.js shows it from the top of the screen (stage flag 128).
      if (th === 'clock') {
        const [c, g] = (() => { const c = document.createElement('canvas'); c.width = 640; c.height = 240; return [c, c.getContext('2d')]; })();
        S.frame = 0; const scratch = document.createElement('canvas').getContext('2d'); G.drawGears(scratch, 0, 0);
        const GC = G._gearC, gear = (x, y, key) => { const im = GC[key + 0]; for (const dx of [-640, 0, 640]) g.drawImage(im, Math.round(x + dx - im.width / 2), Math.round(y + 14 - im.height / 2)); };
        for (const x of [0, 320]) { g.drawImage(B.sky, x, 14); g.drawImage(B.sky, 0, 0, 320, 1, x, 0, 320, 14); }
        g.save(); g.globalAlpha = 0.55; const k1 = 640 / 600;
        for (const [x, y, key] of [[60, 150, 'A'], [144, 100, 'B'], [330, 70, 'C'], [392, 92, 'D'], [480, 190, 'E']]) gear(x * k1, y, key);
        g.restore(); const k2 = 640 / 760;
        for (const [x, y, key] of [[220, 150, 'F'], [290, 132, 'G'], [600, 110, 'H']]) gear(x * k2, y, key);
        g.drawImage(B.far, 0, 0);
        for (const [x0, cxp] of [[0, 0], [320, 320 / 0.15]]) { g.save(); g.beginPath(); g.rect(x0, 0, 320, 240); g.clip(); g.translate(x0, 14); G.drawPit(g, cxp, 0); g.restore(); }
        layers.farfull = raw(c);
      }
      // the rides that turn behind the far strip in the browser (drawWorld: drawFerris at parallax 0.08, the carousel's
      // rides at 0.13, the great wheel at 0.2; game.js frame 0, still): they reach up into the sky's band, so they go
      // into a full far strip (stage flag 128) at the far's 0.15, under the far picture. The sky is not drawn here:
      // pack.js lays it in (twice across the 640, its moon's halo on fixed shades as in the sky)
      if (['midway', 'carousel', 'ferris'].includes(th)) {
        const c = document.createElement('canvas'); c.width = 640; c.height = 240; const g = c.getContext('2d');
        S.frame = 0; const sv = S.stage; if (th === 'midway') S.stage = 1;   // (drawFerris: its cabins lit as in the park's stages)
        const at = (x, fn) => { for (const dx of [-640, 0, 640]) { g.save(); g.translate(dx + x - 160, 14); fn(160); g.restore(); } };   // (drawn at 160: the browser skips a ride off its screen)
        // (strip x: where the SFC's camera (cart at 64, far ×0.15) shows the ride where the browser's does, mid-screen)
        if (th === 'midway') at(43, (x) => G.drawFerris(g, x, 96));
        if (th === 'carousel') { at(180, (x) => G.drawCarousel(g, x, 64, 1)); at(572, (x) => G.drawHelter(g, x, 64, 1)); }
        if (th === 'ferris') at(141, (x) => G.drawBigWheel(g, x, 118));
        S.stage = sv; g.drawImage(B.far, 0, 0); layers.farfull = raw(c);
      }
      // the cemetery's gate (drawGraveGate, parallax 0.25, after the far strip): once in the far strip, still
      if (th === 'grave') {
        const c = document.createElement('canvas'); c.width = 640; c.height = 240; const g = c.getContext('2d'); g.drawImage(B.far, 0, 0);
        S.frame = 0; for (const dx of [-640, 0, 640]) { g.save(); g.translate(dx + 187 - 160, 14); G.drawGraveGate(g, 160, 216 - 12, 0); g.restore(); }
        layers.far = raw(c);
      }
      // the indoor themes whose far pictures reach above the fixed sky's band (the halls' tall windows, the tunnel's ribs,
      // the attic's round window) and whose sky is a plain wall: the wall goes into the far strip too (stage flag 128)
      if (['halls', 'tunnel', 'attic'].includes(th)) {
        const c = document.createElement('canvas'); c.width = 640; c.height = 240; const g = c.getContext('2d');
        // (repeated by the wall's own period where it has one, from inside: the tunnel's left edge is not a brick's)
        const [P, X] = { tunnel: [32, 32], halls: [80, 40], attic: [320, 0] }[th];
        for (let x = 0; x < 640; x += P) { g.drawImage(B.sky, X, 0, P, 240, x, 14, P, 240); g.drawImage(B.sky, X, 0, P, 1, x, 0, P, 14); }
        g.drawImage(B.far, 0, 0); layers.farfull = raw(c);
      }
      // the track layer: the whole course, with no sky, strips, ambient, items, ghosts, cart, light or dark
      const blank = document.createElement('canvas'); blank.width = 2; blank.height = 2;
      const keep = G.bgs[th]; G.bgs[th] = { sky: blank, far: blank, mid: blank };
      const noop = () => {}, saved = {};
      for (const k of ['drawAmbient', 'drawFerris', 'drawCarousel', 'drawSwinger', 'drawHelter', 'drawGears', 'drawPit', 'drawBigWheel', 'drawGraveGate', 'drawCP', 'drawCart', 'drawBoss', 'drawDark', 'drawBeam']) { saved[k] = G[k]; G[k] = noop; }
      const dark = L.dark; L.dark = 0; const scn = G.scenery; G.scenery = { draw: noop };   // (the set pieces are tools/extract-scenery.js's)
      S.mode = 'play'; S.got = L.items.map(() => 1); S.gh = []; S.shots = []; S.fx = []; S.pops = []; S.boss = null; S.lit = 0; S.frame = 0; S.tchainT = 0; S.flash = 0;
      let xmin = 1e9; for (const q of L.rails) xmin = Math.min(xmin, q.x0);
      const X0 = Math.floor(xmin / 8) * 8 - 64, X1 = Math.ceil(L.x1 / 8) * 8 + 64, H = Math.ceil((L.H + 40) / 8) * 8;
      const world = document.createElement('canvas'); world.width = X1 - X0; world.height = H; const wg = world.getContext('2d');
      const ch = document.createElement('canvas'); ch.width = 320; ch.height = H; const cg = ch.getContext('2d');
      const oldG = BB.D.use(cg);   // (D.g is a getter: the text goes where D.use says)
      for (let x = X0; x < X1; x += 256) {
        cg.clearRect(0, 0, 320, H); S.cam = { x, y: 0 };
        G.drawWorld(cg);
        wg.drawImage(ch, 0, 0, 256, H, x - X0, 0, 256, H);
      }
      // the BIG JUMP signs are baked dark (frame 0 lights bulbs 0, 5, 10 and the first chevron: their neighbours' dark
      // pixels are copied over them); things.s DashDraw lights the running bulbs and chevron with sprites
      for (const sg of L.dashes || []) { const x = Math.round(sg.x) - X0, y = Math.round(sg.y), cp = (sx, sy, w, h, dx) => wg.putImageData(wg.getImageData(sx, sy, w, h), dx, sy);
        for (const i of [0, 5, 10]) for (const yy of [y - 59, y - 31]) cp(x - 34 + (i + 1) * 5, yy, 2, 1, x - 34 + i * 5);
        cp(x - 21, y - 45, 5, 8, x - 28); }
      BB.D.use(oldG); G.scenery = scn; for (const k in saved) G[k] = saved[k]; G.bgs[th] = keep; L.dark = dark;
      const course = { name: L.name, theme: th, music: L.music, H: L.H, x1: L.x1, X0, cruise: L.cruise, fast: L.fast, slow: L.slow,
        rails: L.rails.map(q => ({ pts: q.pts, main: q.main })), items: L.items, waves: L.waves, gi0: L.gi0, total: L.total,
        cps: L.cps, tkMax: L.tkMax, gaps: L.gaps, signs: L.signs, dashes: L.dashes || [], goal: L.goal, bossX: L.bossX, lap: L.lap, boss: L.boss, dark: L.dark, tups: L.tups,
        marks: L.marks, par: bonus || tut >= 0 ? 0 : window.GhostStages.DEFS[i].par, bonus: bonus ? 1 : 0, tut: tut >= 0 ? Object.assign({ i: tut }, window.GhostStages.TUT[tut], { make: undefined }) : null, def: bonus || tut >= 0 ? { name: L.name, theme: th } : Object.assign({}, window.GhostStages.DEFS[i], { make: undefined }) };
      return { th, layers, world: raw(world), course };
    }, i);
    for (const k in r.layers) r.layers[k] = save(r.th + '-' + k, r.layers[k]);
    r.course.world = save('world' + i, r.world); r.course.layers = r.layers;
    fs.writeFileSync(path.join(OUT, 'stage' + i + '.json'), JSON.stringify(r.course));
    console.log('stage', i, r.course.name, r.th, 'world', r.course.world.w + 'x' + r.course.world.h);
  }
  await browser.close();
})();
