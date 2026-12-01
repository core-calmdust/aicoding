/* さんすうクロス — home density & colour count (2026-12-01 v5)
   node tools/mathcross-homemeasure.js
   For the home's first tab (デイリー) at 1366×768 and 390×844, paper look:
     · colours: distinct hues used by visible UI elements (text, backgrounds, borders; SVG fills/strokes inside the UI;
       neutrals — near-grey / paper tones with saturation < 18 % — are counted as one group; the medal metals are listed apart)
     · first screen: cards, buttons / links, and blocks of text fully or partly inside the first viewport */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
(async () => {
  const browser = await chromium.launch();
  for (const [w, h, mob] of [[1366, 768, false], [390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob });
    await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'local.test') return r.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-mathcross-rules-seen', '1'); localStorage.setItem('atlas-profile-asked', '1'); } catch (e) {} });
    const page = await ctx.newPage(); await page.goto('http://local.test/mathcross/?lang=ja'); await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const vh = innerHeight, hues = new Map(), seen = new Set();
      const parse = c => { const f = /^color\(/.test(c); const m = c.replace(/^color\(srgb/, '').match(/[\d.]+/g); if (!m) return null; let [r, g, b, a] = m.map(Number); if (f) { r *= 255; g *= 255; b *= 255; } if (a !== undefined && a < .25 && !/rgb\(/.test(c)) return null; return [r, g, b, a === undefined ? 1 : a]; };
      const add = c => { const p = parse(c); if (!p || p[3] < .25) return; const [r, g, b] = p.map(x => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); let hh = 0; if (mx !== mn) { hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hh = Math.round((hh * 60 + 360) % 360 / 30) * 30 % 360; } const k = s < .18 || l > .93 || l < .12 ? 'neutral' : 'hue' + hh; hues.set(k, (hues.get(k) || 0) + 1); };
      document.querySelectorAll('#home *').forEach(el => { const b = el.getBoundingClientRect(); if (!b.width || !b.height || b.top > vh || b.bottom < 0 || el.closest('[hidden]')) return; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return; add(cs.color); add(cs.backgroundColor); if (parseFloat(cs.borderTopWidth) > 0) add(cs.borderTopColor); if (el instanceof SVGElement) { add(cs.fill); add(cs.stroke); } });
      const vis = sel => [...document.querySelectorAll(sel)].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height && b.top < vh && b.bottom > 0 && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none'; });
      return { hues: [...hues.keys()].sort(), cards: vis('#home .card').length, actions: vis('#home button, #home a').length, texts: vis('#home p, #home h2, #home small, #home b').length };
    });
    console.log(`${w}×${h}: hue groups ${r.hues.length} (${r.hues.join(' ')}) · first screen: ${r.cards} cards, ${r.actions} buttons/links, ${r.texts} text blocks`);
    await ctx.close();
  }
  await browser.close();
})();
