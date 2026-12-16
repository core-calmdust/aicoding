// GHOST TRAIN (SFC): open the browser game (bitbox/games/ghost) in headless Chromium with the repository served at
// http://t.local/, so the conversion tools can run the game's own drawing code and read the pictures it makes.
// NODE_PATH=$(npm root -g) is needed for playwright.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
// xf: optional { 'path suffix': (text) => text } — a file's source changed on the way in (tools that draw parts of a
// picture the game draws in one go)
async function open(xf) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 800, height: 600 }, locale: 'en-US' });
  await ctx.route('http://t.local/**', r => {
    const u = new URL(r.request().url()); const p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      let body = fs.readFileSync(p);
      for (const k in xf || {}) if (p.endsWith(k)) body = xf[k](body.toString());
      r.fulfill({ body, contentType: TYPES[path.extname(p)] });
    }
    else r.fulfill({ status: 404, body: '' });
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('http://t.local/bitbox/index.html'); await pg.waitForTimeout(1500);
  await pg.evaluate(() => BBX.goGame('ghost', 0)); await pg.waitForTimeout(2500);
  return { browser: b, page: pg };
}
// an image as { w, h, data: Buffer RGBA } from a data URL / raw array returned by the page
function fromRaw(o) { return { w: o.w, h: o.h, data: Buffer.from(o.b64, 'base64') }; }
module.exports = { open, fromRaw, ROOT };
