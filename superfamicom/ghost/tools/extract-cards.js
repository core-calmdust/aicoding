// GHOST TRAIN (SFC): capture the browser game's stage cards for tools/pack.js (tools/cardcap.js, tools/cards.js):
//   build/cards/intro<stage>_<0 fresh | 1 after a miss>.bin
// usage: NODE_PATH=$(npm root -g) node tools/extract-cards.js [stage ...]
const fs = require('fs'), path = require('path'), v8 = require('v8');
const { open } = require('./page'), CC = require('./cardcap');
const OUT = path.join(__dirname, '../build/cards');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { browser, page } = await open();
  const n = await page.evaluate(() => window.GhostStages.DEFS.length);
  const want = process.argv.slice(2).map(Number), list = want.length ? want : [...Array(n + 1).keys()];   // (n: the bonus stage, fresh only)
  for (const s of list) for (const again of s >= n ? [0] : [0, 1]) {
    const r = await CC.captureIntro(page, { stage: s, again: !!again });
    fs.writeFileSync(path.join(OUT, `intro${s}_${again}.bin`), v8.serialize(r));
    console.log('card', s, again, 'frames', r.T, Object.keys(r.groups).join(' '));
  }
  await browser.close();
})();
