// BITBOX CONSOLE — writes the package art (arcade/retro/images/box/*.webp) from tools/retro-boxart.html.
// Usage: [PAGE=retro-boxart-ghost.html] node tools/retro-boxart.js [name-prefix]   (needs a static server: it starts one on a free port)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'arcade/retro/images/box');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const port = srv.address().port, only = process.argv[2] || '';
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error('page:', e.message));
  await p.goto(`http://127.0.0.1:${port}/tools/${process.env.PAGE || 'retro-boxart.html'}${only ? '?only=' + only : ''}`);
  await p.waitForFunction(() => window.DONE, null, { timeout: 30000 });
  const got = await p.evaluate(() => DONE.map((n) => { const c = [...document.querySelectorAll('canvas')].find((x) => x.title === n); return [n, c.toDataURL('image/webp', /logo|cast/.test(n) ? 0.9 : 0.84)]; }));
  fs.mkdirSync(out, { recursive: true });
  for (const [n, d] of got) { const f = path.join(out, n + '.webp'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); }
  await b.close(); srv.close();
});
