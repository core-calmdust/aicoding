// GHOST TRAIN (SFC): capture CONTINUE? (game.js drawContinue) with tools/scenecap.js → build/cont/cont<cs>_<credits>.bin
// (cs: the ticket chosen, 0 YES / 1 NO: the tickets and the arrow differ; credits 1 or 2: CREDIT n)
// usage: NODE_PATH=$(npm root -g) node tools/extract-cont.js
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), SC = require('./scenecap');
const OUT = path.join(__dirname, '../build/cont');
const spec = (cs, cont) => ({
  fn: 'drawContinue', T: 600,
  setup: `G.newGame('normal'); const S = G.S; S.stage = 0; G.loadStage(true); S.mode = 'continue'; S.cont = ${cont}; S.cs = ${cs};`,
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
    // the booth, its ring of bulbs, CREDIT n and the sign: one picture (they overlap)
    { name: 'booth', kind: 'bg', re: "const up = K\\.out|D\\.rect\\(bx, by \\+ 84|if \\(on\\) \\{ K\\.disc|'CREDIT '|this\\.bulbSign\\('CONTINUE", to: 'const cx = 160' },
    { name: 'digit', kind: 'grid', re: 'K\\.big\\(String\\(n\\)' },
    { name: 'ticket', kind: 'obj', re: 'this\\.ticketCard\\(|D\\.text\\(w, tx|D\\.px\\(tx \\+ 7', wrap: 'ticketCard' },
    { name: 'arrow', kind: 'obj', re: "D\\.text\\('>'" },
  ],
  calc: `const r = { by: [], n: [], aim: [], lv: [] }; for (let t = 0; t < 600; t++) { r.by.push(Math.round(58 + (1 - K.out(K.k(t, 0, 16))) * 170)); } return r;`,
});
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  for (const [cs, cont] of [[0, 1], [1, 1], [0, 2]]) {
    const r = await SC.capture(page, spec(cs, cont));
    fs.writeFileSync(path.join(OUT, `cont${cs}_${cont}.bin`), v8.serialize(r));
    const gs = Object.entries(r.groups).map(([n, g]) => n + (g.kind === 'obj' ? '' : `(${g.cols}x${g.rows})`)).join(' ');
    console.log('cont', cs, 'tiles8', r.tiles8.length, 'cells16', r.cells16.length, 'imgs', r.imgs.length, gs);
  }
  await browser.close();
})();
