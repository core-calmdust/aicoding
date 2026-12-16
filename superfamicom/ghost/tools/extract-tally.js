// GHOST TRAIN (SFC): capture the browser game's STAGE CLEAR tally for tools/pack.js (tools/tallycap.js, tools/tally.js):
//   build/cards/tally.json, and each stage's ALL TICKETS count (L.tkMax)
// usage: NODE_PATH=$(npm root -g) node tools/extract-tally.js
const fs = require('fs'), path = require('path');
const { open } = require('./page'), TC = require('./tallycap');
const OUT = path.join(__dirname, '../build/cards');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  const r = await TC.capture(page, { head: 'STAGE CLEAR', T: 400 });
  // the bonus stage's sign (game.js drawClear: 'PARADE OVER'), the rest shared
  { const r2 = await TC.capture(page, { head: 'PARADE OVER', T: 400 }); r.sign2 = r2.sign; r.signBox2 = r2.signBox; r.sg2 = r2.sg; }
  r.tkMax = await page.evaluate(() => { const G = BBX.game, o = []; for (let i = 0; i < window.GhostStages.DEFS.length; i++) { G.newGame('normal'); G.S.stage = i; G.loadStage(true); o.push(G.L.tkMax || 0); } return o; });
  fs.writeFileSync(path.join(OUT, 'tally.json'), JSON.stringify(r));
  console.log('tally', r.sign.length, 'sign frames; tkMax', r.tkMax.join(' '));
  await browser.close();
})();
