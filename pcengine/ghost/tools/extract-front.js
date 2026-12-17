// GHOST TRAIN (PC Engine): capture the screens outside the game (the title …) from the browser game's own drawing, with
// tools/scenecap.js → build/front/<name>.bin; tools/front.js makes the ROM's data of them. claude/pce-ghost-spec.md §8.
//   title   game.js drawAttract, S.mode 'title' (660 frames); the park's strip (B.mid) and the sky are taken whole
// usage: node tools/extract-front.js [names…]
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), SC = require('./scenecap');
const OUT = path.join(__dirname, '../build/front');
const GRID = [0, 0];
// a canvas's pixels as one hex string (scenecap's form: 'rrggbb.' a dot, '-' clear)
const DUMP = `const hex = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = '';
  for (let i = 0; i < d.length; i += 4) s += d[i + 3] >= 128 ? d[i].toString(16).padStart(2, '0') + d[i + 1].toString(16).padStart(2, '0') + d[i + 2].toString(16).padStart(2, '0') + '.' : '-';
  return c.width + 'x' + c.height + ':' + s; };`;
const title = () => ({
  fn: 'drawAttract', T: 660, grid: GRID, margin: 96,
  // (the wheel turns in 32 steps a spoke (the tenth of a turn, 377 frames): its spokes' ends move about a dot a step)
  setup: `window.GhostQ = 1; G.S = G.attractState(); G.S.mode = 'title'; BB.startTxt = () => 'PUSH RUN BUTTON';   /* (the PC Engine's) */
    if (!window.GhostF0) window.GhostF0 = G.drawFerris; const f0 = window.GhostF0, P = 600 * Math.PI * 2 / 10 / 32;
    G.drawFerris = function (g, x, y) { const fr = this.S.frame; this.S.frame = Math.round(fr / P) * P; f0.call(this, g, x, y); this.S.frame = fr; };`,
  groups: [
    { name: 'sky', kind: 'bg', re: 'g\\.drawImage\\(B\\.sky, 0, -30\\)' },
    { name: 'ferris', kind: 'obj', re: 'this\\.drawFerris\\(g, 60, 150\\)' },
    { name: 'black', kind: 'bg', re: "R\\(g, 0, 214, SW, 26, '0'\\)" },
    { name: 'track', kind: 'bg', re: 'for \\(let x = 0; x < SW; x\\+\\+\\) \\{ const y = 206' },
    { name: 'stella', kind: 'obj', re: 'g\\.save\\(\\); g\\.translate\\(kx, ky - 7\\)' },
    { name: 'sheet', kind: 'obj', re: 'for \\(let i = 0; i < 3; i\\+\\+\\) \\{ const gx', split: true },
    { name: 'logo', kind: 'bg', re: 'this\\.logo\\(160, 22\\)' },
    { name: 'push', kind: 'bg', re: 'BB\\.startTxt\\(\\)' },
    { name: 'hi', kind: 'bg', re: "D\\.text\\('NORMAL '" },
    { name: 'copy', kind: 'bg', re: "'© 2026 CALMDUST'" },
    { name: 'coin', kind: 'bg', re: 'BB\\.coinTxt\\(\\)' },
  ],
  calc: `${DUMP} const B = G.bg('midway'); const r = { mid: hex(B.mid), sky: hex(B.sky), skyY: -30, midY: 40, logo: !!G.dotLogo() };
    // (the strip's place each frame: draw it as the title does and find its offset)
    const c = document.createElement('canvas'); c.width = 320; c.height = 1; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const row = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, 1).data; return d; };
    const m = document.createElement('canvas'); m.width = 640; m.height = 1; const mx = m.getContext('2d'); mx.drawImage(B.mid, 0, -180); const md = row(m);
    r.s = []; for (let t = 0; t < 660; t++) { x.clearRect(0, 0, 320, 1); x.drawImage(B.mid, -((t * 0.3) % 640), -180); x.drawImage(B.mid, 640 - ((t * 0.3) % 640), -180); const d = row(c); let hit = -1;
      for (let s = 0; s < 640 && hit < 0; s++) { let ok = true; for (let i = 0; i < 320 && ok; i++) { const j = ((i + s) % 640) * 4; ok = d[i * 4] === md[j] && d[i * 4 + 1] === md[j + 1] && d[i * 4 + 2] === md[j + 2] && d[i * 4 + 3] === md[j + 3]; } if (ok) hit = s; }
      r.s.push(hit); }
    return r;`,
});
// CAST (480 frames): the stars, the rows coming in, the shadows bobbing (sprites) with their '?'
const cast = () => ({
  fn: 'drawAttract', T: 481, grid: GRID, margin: 32,
  setup: `G.S = G.attractState(); G.S.mode = 'cast';`,
  groups: [
    { name: 'night', kind: 'bg', re: '^      this\\.nightBack\\(t\\);$' },
    { name: 'head', kind: 'bg', re: "D\\.text\\('- CAST -'" },
    { name: 'rows', kind: 'bg', re: 'rows\\.forEach\\(\\(r, i\\) => \\{ if \\(t < 20' },
    { name: 'shadow', kind: 'obj', re: "\\['splash0', 'frame0', 'spider0'\\]\\.forEach", split: true },
    { name: 'more', kind: 'bg', re: "'AND MORE YET UNSEEN" },
    { name: 'tips', kind: 'bg', re: "D\\.text\\('CATCH IN ONE BEAM" },
  ],
});
// BEST 10 (480 frames, per board): the stars and the heads; the rows are the ROM's (its own table)
const scores = (bd) => ({
  fn: 'drawAttract', T: 481, grid: GRID,
  setup: `G.S = G.attractState(); G.S.mode = 'scores'; G.S.board = '${bd}';`,
  groups: [
    { name: 'night', kind: 'bg', re: '^      this\\.nightBack\\(t\\);$' },
    { name: 'head', kind: 'bg', re: "D\\.text\\('BEST 10'" },
    { name: 'rows', kind: 'bg', re: 'this\\.scores\\(bd\\)\\.forEach' },
  ],
  calc: `return { rows: G.scores('${bd}') };`,
});
const ALL = { title: title(), cast: cast(), scores_normal: scores('normal'), scores_arcade: scores('arcade'), scores_easy: scores('easy') };
const FERRIS_P = 600 * Math.PI * 2 / 10 / 32;   // (the wheel's step in frames: front.js)
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ALL);
  const P = await open();
  try {
    for (let k = 0; k < 40 && !(await P.pg.evaluate(() => !!BBX.game.dotLogo())); k++) await P.pg.waitForTimeout(250);   // (the printed logo: the cabinet's fonts)
    for (const n of want) {
      const r = await SC.capture(P.pg, ALL[n]);
      fs.writeFileSync(path.join(OUT, n + '.bin'), v8.serialize(r));
      const gs = Object.entries(r.groups).map(([k, g]) => k + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows}@${g.x},${g.y})`)).join(' ');
      console.log(n, 'tiles8', r.tiles8.length, 'cells16', r.cells16.length, 'imgs', r.imgs.length, gs);
    }
  } finally { await P.close(); }
})();
