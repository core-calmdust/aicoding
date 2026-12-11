#!/usr/bin/env node
/* Screen check of the game page (files served from the working tree, no local server).
   node vanished/tools/page.js '<path?query>' out.png [w h] [--mobile] [--js "<code run in the page>"] [--wait ms] [--steps file.js]
   --steps: a node module exporting async (page, shot) => {} for multi-step checks (shot(name) saves out-<name>.png). */
'use strict';
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.resolve(__dirname, '..', '..', '..');
const args = process.argv.slice(2), flag = k => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const mobile = args.includes('--mobile'); if (mobile) args.splice(args.indexOf('--mobile'), 1);
const js = flag('--js'), wait = +(flag('--wait') || 1500), steps = flag('--steps');
const [page0, out, w, h] = args;
const TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: +w || 1440, height: +h || 900 } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
    await ctx.route('http://repo.local/**', r => { const u = new URL(r.request().url()), f = path.join(ROOT, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
      r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
    await ctx.route(/^https?:\/\/(?!repo\.local)/, r => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', e => console.error('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.error('console:', m.text()); });
    await p.goto('http://repo.local/' + page0);
    await p.waitForTimeout(wait);
    const shot = async name => { const f = name ? out.replace(/\.png$/, '-' + name + '.png') : out; await p.screenshot({ path: f }); console.log('saved', f); };
    if (steps) { await require(path.resolve(steps))(p, shot); return; }
    if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log('js:', JSON.stringify(r)); await p.waitForTimeout(600); }
    await shot();
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
