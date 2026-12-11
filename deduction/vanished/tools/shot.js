#!/usr/bin/env node
/* Opens a page of this repository in headless Chromium (files served from the working tree, no local server) and saves
   window.SHOT (a PNG data URL) when it appears.  node vanished/tools/shot.js '<path?query>' out.png [width height] */
'use strict';
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.resolve(__dirname, '..', '..', '..');
const [, , page0, out, w, h] = process.argv;
const TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: +w || 800, height: +h || 800 } });
    await ctx.route('http://repo.local/**', r => { const u = new URL(r.request().url()), f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
      r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
    await ctx.route(/^https?:\/\/(?!repo\.local)/, r => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', e => console.error('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
    await p.goto('http://repo.local/' + page0);
    await p.waitForFunction(() => window.SHOT, null, { timeout: 240000 });
    const url = await p.evaluate(() => window.SHOT);
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log('saved', out);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
