// GHOST TRAIN (SFC): capture GAME OVER (game.js drawOver) with tools/scenecap.js → build/over/over.bin
// (the dark closing round Stella is not drawn: the ROM makes it with a window; its circle comes in calc)
// usage: NODE_PATH=$(npm root -g) node tools/extract-over.js
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), SC = require('./scenecap');
const OUT = path.join(__dirname, '../build/over');
const spec = {
  fn: 'drawOver', T: 300,
  setup: `G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'gameover'; S.score = 12340; S.fin = 0;`,
  rest: [[50, 78, 1]],
  rec: ['storyBeam'],
  // (the CLOSED plate's swing in steps of 0.03 rad, 1 px at its ends: its turned looks come back instead of a new one a frame)
  quant: { swing: { '46,60': 0.12 } },
  groups: [
    { name: 'rail', kind: 'bg', re: 'this\\.storyRail\\(' },
    { name: 'cart', kind: 'grid', re: 'if \\(!tossed\\) this\\.storyCart\\(' },
    { name: 'roll', kind: 'obj', re: "D\\.spr\\(\\(t >> 2\\) & 1 \\? 'cart1'" },
    { name: 'stella', kind: 'obj', re: "if \\(sk < 1\\) \\{ g\\.save|const sit = t < 110|D\\.spr\\(sprN|if \\(!sit\\)|if \\(t > 120\\) \\{ const k2" },
    { name: 'stars', kind: 'obj', re: "D\\.text\\('★'" },
    { name: 'torch', kind: 'obj', re: "if \\(fk < 1\\) \\{ g\\.save|else \\{ R\\(g, fx - 3" },
    { name: 'ghost', kind: 'obj', re: 'this\\.ghostAt\\(', wrap: 'ghostAt' },
    { name: 'boo', kind: 'obj', re: "D\\.text\\('BOO!'" },
    { name: 'grin', kind: 'grid', re: 'this\\.midnightGrin\\(' },
    { name: 'haha', kind: 'grid', re: "'HA HA HA!'" },
    { name: 'sign', kind: 'bg', re: "this\\.bulbSign\\('GAME OVER'", to: '// the chain' },
    { name: 'chain', kind: 'bg', re: "for \\(let x = x0; x < x1; x \\+= 4\\)" },
    { name: 'plate', kind: 'obj', re: "g\\.translate\\(180, py\\)", to: 'g\\.restore\\(\\);' },
    { name: 'score', kind: 'bg', re: "D\\.text\\('SCORE '" },
  ],
  calc: `const r = { sgy: [], hole: [] }; for (let t = 0; t < 300; t++) { const d = K.bounce(K.k(t, 50, 78)); r.sgy.push(Math.round(56 - (1 - d) * 120));
    const sk = K.k(t, 24, 46), sx = 58 - 2 - 40 * sk; r.hole.push(t > 120 ? [Math.round(sx + 6), 204 - 14, Math.max(30, 200 - (t - 120) * 1.6), Math.min(12, (t - 120) / 6)] : null); } return r;`,
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  const r = await SC.capture(page, spec);
  // the score's digits (the ROM writes them): each digit cell as it looks after each left neighbour (' ' = the space after
  // SCORE), and the cell after the last digit (its shadow), cut on the SFC grid from 'SCORE dddddd' as drawOver draws it
  r.digits = await page.evaluate(() => {
    const D = BB.D, W = 320, H = 240, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const old = D.use(x), out = {};
    const cell = (c) => { const d = x.getImageData(152 + c * 8, 214, 8, 8).data; let s = ''; for (let i = 0; i < 64; i++) { const o = i * 4; s += d[o + 3] ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + (d[o + 3] === 255 ? '' : '~' + d[o + 3].toString(16).padStart(2, '0')) + '.' : '-'; } return s; };
    try {
      for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
        x.clearRect(0, 0, W, H); D.text('SCORE ' + a + b + '0000', 200, 214, '7', { a: 'c', sh: '1' });
        out[' ' + a] = cell(6); out[a + '' + b] = cell(7);
        x.clearRect(0, 0, W, H); D.text('SCORE 0000' + a + b, 200, 214, '7', { a: 'c', sh: '1' });
        out[b + '.'] = cell(12);
      }
    } finally { D.use(old); }
    return out;
  });
  fs.writeFileSync(path.join(OUT, 'over.bin'), v8.serialize(r));
  const gs = Object.entries(r.groups).map(([n, g]) => n + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows})`)).join(' ');
  console.log('over tiles8', r.tiles8.length, 'cells16', r.cells16.length, 'imgs', r.imgs.length, gs);
  await browser.close();
})();
