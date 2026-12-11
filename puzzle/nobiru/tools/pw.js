/* にょろろんアナゴン — playwright helper for the tools: Chrome, and the repository served from disk through request routing
   (http://nobi.test/<path> → the file; no server process needed). Other hosts (fonts, Firebase) are refused quickly. */
'use strict';
const path = require('path'), fs = require('fs');
const { chromium, devices } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.join(__dirname, '..', '..', '..');
const BASE = 'http://nobi.test/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain' };
async function route(ctx) {
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.host === 'fonts.gstatic.com' && process.env.PW_FONTS) {   // (PW_FONTS=1: the real web fonts, for screenshots — fetched once with curl, which knows the proxy, and kept in /tmp)
      const cf = path.join(require('os').tmpdir(), 'nobi-fonts', u.pathname.replace(/[^\w.-]/g, '_'));
      try { if (!fs.existsSync(cf)) { fs.mkdirSync(path.dirname(cf), { recursive: true }); require('child_process').execFileSync('curl', ['-sSfL', '--max-time', '30', '-o', cf, u.href]); }
        return r.fulfill({ status: 200, body: fs.readFileSync(cf), headers: { 'content-type': 'font/woff2', 'access-control-allow-origin': '*' } }); } catch (e) { return r.abort(); }
    }
    if (u.host !== 'nobi.test') return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } });
  });
}
async function browser() { return chromium.launch({ args: ['--disable-gpu-vsync'] }); }
async function context(b, o) { const ctx = await b.newContext(o); await route(ctx); return ctx; }
module.exports = { devices, browser, context, route, BASE, ROOT };
