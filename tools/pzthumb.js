#!/usr/bin/env node
/* The top-page pictures of the puzzle games (images/<game>.webp, 1200×900): the title on the left, the board on the right
   (2026-12-08 ユーザー「はちみつ、ひとふで、アナゴン、橋をかけろのSSをすうじループみたいな感じのレイアウトに」).
   Each game draws its own board in <game>/tools/thumb.html with its real board.js; the layout is tools/pzthumb.css.
   usage:  node tools/pzthumb.js [slither,mines,hitofude,nobiru,hashi,blackhole,neonmirror,sumcross]   (default: all)
   No local server: the repo's files are served to the page by Playwright (page.route); fonts come from fonts.gstatic.com.
   After retaking: bump the ?v= of the picture in index.html (GAMES thumb) and run `node tools/shots.js <id>` (atlas/shots,
   then SHOT_V in atlas/gamelist.js and its ?v= in atlas/index.html). Needs Playwright (global) and Python Pillow. */
const fs = require('fs'), path = require('path'), { execSync, execFileSync } = require('child_process');
const { fixUrl } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.resolve(__dirname, '..'), HOST = 'http://pz.local/';
const ALL = ['slither', 'mines', 'hitofude', 'nobiru', 'hashi', 'blackhole', 'neonmirror', 'sumcross'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
(async () => {
  const ids = (process.argv[2] || ALL.join(',')).split(',').filter(Boolean);
  const keep = process.argv.includes('--png');
  const b = await chromium.launch();
  for (const id of ids) {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
    await ctx.route(HOST + '**', async r => {
      const u = new URL(r.request().url()), f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => console.error(id, 'pageerror', e.message));
    await p.goto(fixUrl(HOST + id + '/tools/thumb.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    const png = path.join('/tmp', 'pzthumb-' + id + '.png'); await p.screenshot({ path: png });
    const out = path.join(ROOT, 'images', id + '.webp');
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').convert('RGB').resize((1200,900), Image.LANCZOS).save('${out}', 'WEBP', quality=88, method=6)`]);
    console.log('written', path.relative(ROOT, out), keep ? png : '');
    await ctx.close();
  }
  await b.close();
})();
