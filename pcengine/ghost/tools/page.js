// GHOST TRAIN (PC Engine): open the browser version in headless Chromium and hand back the page, so the tools can run
// the game's own drawing code (the same canvases the browser bakes) and read its stages. Files are served straight from
// the repository (http://t.local/...). game.js is served with THEMES exposed as window.GhostTHEMES, and its R, disc and
// line as window.GhostR, GhostDisc, GhostLine, and the helpers scenery.js is given as window.GhostSceneryH().
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'))); }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
async function open() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  await ctx.route('http://t.local/**', (r) => {
    const u = new URL(r.request().url()); let p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(p);
    if (p.endsWith(path.join('ghost', 'game.js'))) {
      // (the helpers scenery.js is given: the same object literal the game passes it, taken from its source)
      const src = body.toString(), hm = src.match(/window\.GhostScenery\((\{[^}]*\})\)/);
      if (!hm) throw new Error('game.js: the GhostScenery(...) call not found');
      body = Buffer.from(src.replace('const THEMES = {', `window.GhostR = R; window.GhostDisc = disc; window.GhostLine = line; window.GhostBakeStation = bakeStation; window.GhostSceneryH = () => (${hm[1]});\nconst THEMES = window.GhostTHEMES = {`));
    }
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' } });
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.error('page error:', e.message));
  await pg.goto('http://t.local/bitbox/index.html'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => BBX.goGame('ghost', 0)); await pg.waitForTimeout(2000);
  for (let k = 0; k < 40 && !(await pg.evaluate(() => !!(window.BBX && BBX.game && BBX.game.drawWorld))); k++) await pg.waitForTimeout(500);   // (the game can take longer to come up)
  return { browser, pg, close: () => browser.close() };
}
// a data: URL to a Buffer
const png = (url) => Buffer.from(url.split(',')[1], 'base64');
module.exports = { open, png, ROOT };
