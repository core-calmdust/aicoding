/* さんすうクロス — render the characters to WebP (mathcross/chars/img/<id>.webp, 320px) and a contact sheet (claude/mathcross-chars-sheet.webp).
   node tools/mathcross-chars.js [id,id,…]   (needs playwright + sharp; three.js from atlas/vendor) */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'mathcross', 'chars', 'img'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (/three\.min\.js/.test(u.pathname)) return route.fulfill({ status: 200, body: fs.readFileSync(ROOT + '/atlas/vendor/three-r186.min.js', 'utf8') + '\n' + fs.readFileSync(ROOT + '/atlas/vendor/three-compat.js', 'utf8'), headers: { 'content-type': 'application/javascript' } });
    if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') return route.continue();
    if (u.host !== 'local.test') return route.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
  });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('http://local.test/tools/mathcross-chars.html'); await page.waitForFunction(() => window.READY); await page.waitForTimeout(800);
  const all = await page.evaluate(() => MathCrossRoster.map(d => d.id));
  const ids = process.argv[2] ? process.argv[2].split(',') : all;
  for (const id of ids) {
    const url = await page.evaluate(id => window.shot(id, 640), id);
    const png = Buffer.from(url.split(',')[1], 'base64');
    const bu = await page.evaluate(id => window.shot(id, 384, true), id);
    await sharp(Buffer.from(bu.split(',')[1], 'base64')).resize(128, 128).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, id + '-b.webp'));
    await sharp(png).trim({ threshold: 1 }).resize(300, 300, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).extend({ top: 10, bottom: 10, left: 10, right: 10, background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 92 }).toFile(path.join(OUT, id + '.webp'));
  }
  await browser.close();
  // contact sheet with rarity bands
  const R = require(path.join(ROOT, 'mathcross', 'chars', 'roster.js'));
  const list = R.filter(d => !/-b$/.test(d.id)).filter(d => fs.existsSync(path.join(OUT, d.id + '.webp'))).map((d, i) => Object.assign({ i }, d)).sort((a, b) => a.r - b.r || a.i - b.i), C = 10, cell = 180, rows = Math.ceil(list.length / C);
  const bg = ['#f3efe6', '#e6f0fb', '#f0e8fb', '#fff2d0', '#ffe6f4'];
  const comps = [];
  for (let i = 0; i < list.length; i++) {
    const d = list[i], x = (i % C) * cell, y = Math.floor(i / C) * (cell + 28);
    comps.push({ input: await sharp({ create: { width: cell, height: cell + 28, channels: 4, background: bg[d.r] } }).png().toBuffer(), left: x, top: y });
    comps.push({ input: await sharp(path.join(OUT, d.id + '.webp')).resize(cell - 10, cell - 10).png().toBuffer(), left: x + 5, top: y + 2 });
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="28"><text x="${cell / 2}" y="19" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle" fill="#2f2b45">${['N', 'R', 'SR', 'SSR', 'UR'][d.r]} ${d.n.ja}</text></svg>`);
    comps.push({ input: label, left: x, top: y + cell });
  }
  await sharp({ create: { width: C * cell, height: rows * (cell + 28), channels: 4, background: '#ffffff' } }).composite(comps).webp({ quality: 80 }).toFile(path.join(ROOT, 'claude', 'mathcross-chars-sheet.webp'));
  console.log(list.length + ' characters');
})();
