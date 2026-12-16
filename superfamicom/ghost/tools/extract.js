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
  const { browser, page } = await open();
  const want = process.argv.slice(2).map(Number);
  const n = await page.evaluate(() => window.GhostStages.DEFS.length);
  const list = want.length ? want : [...Array(n).keys()];
  const save = (name, o) => { const im = fromRaw(o); fs.writeFileSync(path.join(OUT, name + '.rgba'), im.data); return { w: im.w, h: im.h }; };
  for (const i of list) {
    const r = await page.evaluate((i) => {
      const raw = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = ''; for (let k = 0; k < d.length; k += 0x8000) s += String.fromCharCode.apply(null, d.subarray(k, k + 0x8000)); return { w: c.width, h: c.height, b64: btoa(s) }; };
      const G = BBX.game; G.newGame('normal'); const S = G.S; S.stage = i; G.loadStage(true); const L = G.L, th = G.def().theme;
      const B = G.bg(th), layers = { sky: raw(B.sky), far: raw(B.far), mid: raw(B.mid) };
      // the track layer: the whole course, with no sky, strips, ambient, items, ghosts, cart, light or dark
      const blank = document.createElement('canvas'); blank.width = 2; blank.height = 2;
      const keep = G.bgs[th]; G.bgs[th] = { sky: blank, far: blank, mid: blank };
      const noop = () => {}, saved = {};
      for (const k of ['drawAmbient', 'drawFerris', 'drawCarousel', 'drawSwinger', 'drawHelter', 'drawGears', 'drawBigWheel', 'drawGraveGate', 'drawCP', 'drawCart', 'drawBoss', 'drawDark', 'drawBeam']) { saved[k] = G[k]; G[k] = noop; }
      const dark = L.dark; L.dark = 0;
      S.mode = 'play'; S.got = L.items.map(() => 1); S.gh = []; S.shots = []; S.fx = []; S.pops = []; S.boss = null; S.lit = 0; S.frame = 0; S.tchainT = 0; S.flash = 0;
      let xmin = 1e9; for (const q of L.rails) xmin = Math.min(xmin, q.x0);
      const X0 = Math.floor(xmin / 8) * 8 - 64, X1 = Math.ceil(L.x1 / 8) * 8 + 64, H = Math.ceil((L.H + 40) / 8) * 8;
      const world = document.createElement('canvas'); world.width = X1 - X0; world.height = H; const wg = world.getContext('2d');
      const ch = document.createElement('canvas'); ch.width = 320; ch.height = H; const cg = ch.getContext('2d');
      const oldG = BB.D.g; BB.D.g = cg;
      for (let x = X0; x < X1; x += 256) {
        cg.clearRect(0, 0, 320, H); S.cam = { x, y: 0 };
        G.drawWorld(cg);
        wg.drawImage(ch, 0, 0, 256, H, x - X0, 0, 256, H);
      }
      BB.D.g = oldG; for (const k in saved) G[k] = saved[k]; G.bgs[th] = keep; L.dark = dark;
      const course = { name: L.name, theme: th, music: L.music, H: L.H, x1: L.x1, X0, cruise: L.cruise, fast: L.fast, slow: L.slow,
        rails: L.rails.map(q => ({ pts: q.pts, main: q.main })), items: L.items, waves: L.waves, gi0: L.gi0, total: L.total,
        cps: L.cps, tkMax: L.tkMax, gaps: L.gaps, signs: L.signs, goal: L.goal, bossX: L.bossX, lap: L.lap, boss: L.boss, dark: L.dark, tups: L.tups,
        marks: L.marks, par: window.GhostStages.DEFS[i].par, def: Object.assign({}, window.GhostStages.DEFS[i], { make: undefined }) };
      return { th, layers, world: raw(world), course };
    }, i);
    for (const k in r.layers) r.layers[k] = save(r.th + '-' + k, r.layers[k]);
    r.course.world = save('world' + i, r.world); r.course.layers = r.layers;
    fs.writeFileSync(path.join(OUT, 'stage' + i + '.json'), JSON.stringify(r.course));
    console.log('stage', i, r.course.name, r.th, 'world', r.course.world.w + 'x' + r.course.world.h);
  }
  await browser.close();
})();
