// GHOST TRAIN (NEOGEO): open the browser game (bitbox/?g=ghost) in headless Chromium with the repository served from
// disk (ctx.route on http://t.local/), so the art tools can run the browser version's own drawing code and read back
// its pixels: the NEOGEO art is converted from exactly what the arcade original draws, not redrawn by hand.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '../../..');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
async function open(q) {
  let b; try { b = await pw.chromium.launch(); } catch (e) { b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const ctx = await b.newContext({ viewport: { width: 960, height: 720 } });
  await ctx.route('http://t.local/**', r => {
    let u = decodeURIComponent(new URL(r.request().url()).pathname); if (u.endsWith('/')) u += 'index.html';
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    // the game's own drawing helpers and tables, handed out to the art tools (window.__GT); the moon can be left out
    // of the sky (window.__NOMOON) so that the tools can cut it out as a picture of its own
    if (u === '/bitbox/games/ghost/game.js') {
      let s = body.toString();
      s = s.replace('function moon(g, x, y, r) {', 'function moon(g, x, y, r) { if (window.__NOMOON) return;');
      s = s.replace(/BB\.add\(G\);\s*\}\)\(\);\s*$/, 'BB.add(G);\nwindow.__GT = { ev: s => eval(s), THEMES, bakeTheme, bakeStation, glowSpr, GH, AIM, GTIERS, OPENING, ENDING, JA, NWF, INTRO_Q, R, disc, line, dither, glow, haze, shaft, poly, crescent, canvas, moon, stars, skyBands, hsh, blinkAt, G, SW, SH, PY, PH, CARTX };\n})();\n');
      if (!s.includes('window.__GT')) throw new Error('game.js: could not hand out its helpers');
      body = Buffer.from(s);
    }
    r.fulfill({ status: 200, body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  });
  await ctx.route(u => !u.href.startsWith('http://t.local/') && !u.href.startsWith('data:'), r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://t.local/bitbox/?g=ghost' + (q || ''));
  await p.waitForFunction(() => window.BBX && BBX.game && window.GhostStages && window.GhostPhys && window.__GT, null, { timeout: 60000 });
  await p.evaluate(() => { window.__px = (c, x, y, w, h) => { const d = c.getContext('2d').getImageData(x || 0, y || 0, w || c.width, h || c.height).data; let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000)); return btoa(s); }; });
  return { b, p, errs, close: () => b.close() };
}
// a canvas's pixels (RGBA) from the page: await px(p, 'expr giving a canvas', x, y, w, h) -> { w, h, d: Buffer }
async function px(p, expr, x, y, w, h) {
  const r = await p.evaluate(([e, x, y, w, h]) => { const c = eval(e); return [c.width, c.height, window.__px(c, x, y, w, h)]; }, [expr, x, y, w, h]);
  return { w: w || r[0], h: h || r[1], d: Buffer.from(r[2], 'base64') };
}
module.exports = { open, px, ROOT };
