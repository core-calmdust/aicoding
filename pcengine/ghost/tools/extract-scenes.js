// GHOST TRAIN (PC Engine): capture the story scenes of the browser game with tools/scenecap.js → build/scene/<name>.bin
//   cont<cs>_<credits>  CONTINUE? (game.js drawContinue; cs: the ticket chosen, 0 YES / 1 NO; credits 1 or 2: CREDIT n;
//                       contB: no number)
//   over                GAME OVER (game.js drawOver)
// The groups are the SFC port's (superfamicom/ghost/tools/extract-cont.js, extract-over.js); the PC Engine's screen is the
// browser's 320 × 240 as it is (the BG grid at x ≡ 0, y ≡ 0 (mod 8): the ROM puts the world's camera on it for a scene).
// usage: node tools/extract-scenes.js [names…]
'use strict';
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), SC = require('./scenecap');
const OUT = path.join(__dirname, '../build/scene');
const GRID = [0, 0];
const cont = (cs, credits) => ({
  fn: 'drawContinue', T: 600, grid: GRID,
  setup: `G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'continue'; S.cont = ${credits}; S.cs = ${cs};`,
  rest: [[0, 16, 1]],
  quant: { aim: 0.05 },
  rec: ['storyBeam'],
  groups: [
    { name: 'rail', kind: 'bg', re: 'this\\.storyRail\\(' },
    { name: 'grin', kind: 'grid', re: 'this\\.midnightGrin\\(' },
    { name: 'heh', kind: 'grid', re: "'HEH HEH'" },
    { name: 'cart', kind: 'grid', re: 'this\\.storyCart\\(' },
    { name: 'drop', kind: 'obj', re: 'R\\(g, cx0 - 12' },
    { name: 'ghost', kind: 'obj', re: 'this\\.ghostAt\\(', wrap: 'ghostAt' },
    { name: 'booth', kind: 'bg', re: "const up = K\\.out|D\\.rect\\(bx, by \\+ 84|if \\(on\\) \\{ K\\.disc|'CREDIT '|this\\.bulbSign\\('CONTINUE", to: 'const cx = 160' },
    { name: 'digit', kind: 'grid', re: 'K\\.big\\(String\\(n\\)' },
    { name: 'ticket', kind: 'obj', re: 'this\\.ticketCard\\(|D\\.text\\(w, tx|D\\.px\\(tx \\+ 7', wrap: 'ticketCard' },
    { name: 'arrow', kind: 'obj', re: "D\\.text\\('>'" },
  ],
  calc: `const r = { by: [] }; for (let t = 0; t < 600; t++) r.by.push(Math.round(58 + (1 - K.out(K.k(t, 0, 16))) * 170)); return r;`,
});
const over = () => ({
  fn: 'drawOver', T: 300, grid: GRID,
  setup: `G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'gameover'; S.score = 12340; S.fin = 0;`,
  rest: [[50, 78, 1]],
  rec: ['storyBeam'],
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
    { name: 'chain', kind: 'bg', re: 'for \\(let x = x0; x < x1; x \\+= 4\\)' },
    { name: 'plate', kind: 'obj', re: 'g\\.translate\\(180, py\\)', to: 'g\\.restore\\(\\);' },
    { name: 'score', kind: 'bg', re: "D\\.text\\('SCORE '" },
  ],
  calc: `const r = { sgy: [], hole: [] }; for (let t = 0; t < 300; t++) { const d = K.bounce(K.k(t, 50, 78)); r.sgy.push(Math.round(56 - (1 - d) * 120));
    const sk = K.k(t, 24, 46), sx = 58 - 2 - 40 * sk; r.hole.push(t > 120 ? [Math.round(sx + 6), 204 - 14, Math.max(30, 200 - (t - 120) * 1.6), Math.min(12, (t - 120) / 6)] : null); }
    // (the SCORE line's letters, each with its shadow, for the ROM to set itself: the score is the player's)
    const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const old = D.use(x); r.glyph = {};
    for (const ch of 'SCORE0123456789') { x.clearRect(0, 0, 16, 16); r.adv = D.text(ch, 0, 0, '7', { sh: '1' }); const d = x.getImageData(0, 0, 16, 16).data; let s = '';
      for (let i = 0; i < 256; i++) s += d[i * 4 + 3] ? d[i * 4].toString(16).padStart(2, '0') + d[i * 4 + 1].toString(16).padStart(2, '0') + d[i * 4 + 2].toString(16).padStart(2, '0') + '.' : '-'; r.glyph[ch] = s; }
    r.w12 = D.text('SCORE 012340', 0, 0, '7', { sh: '1' }); x.clearRect(0, 0, 16, 16); D.use(old); return r;`,
});
// (contB: the CREDIT line without its number, the movie's own; the ROM sets the number, and the tickets, itself)
const ALL = { contB: cont(0, "' '"), cont0_1: cont(0, 1), cont1_1: cont(1, 1), cont0_2: cont(0, 2), over: over() };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ALL);
  const P = await open();
  try {
    for (const n of want) {
      const r = await SC.capture(P.pg, ALL[n]);
      fs.writeFileSync(path.join(OUT, n + '.bin'), v8.serialize(r));
      const gs = Object.entries(r.groups).map(([k, g]) => k + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows}@${g.x},${g.y})`)).join(' ');
      console.log(n, 'tiles8', r.tiles8.length, 'cells16', r.cells16.length, 'imgs', r.imgs.length, gs);
    }
  } finally { await P.close(); }
})();
