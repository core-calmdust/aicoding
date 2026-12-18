#!/usr/bin/env node
/* BITBOX CONSOLE — the pictures that go into each title's download ZIP (arcade/retro/zip.js): the package and the
   cartridge exactly as the portal draws them (CSS 3D boxes, SVG carts), on a transparent background.
   こあ2 2026-12-19「ROMデータはZIPにして、パッケージ・カセットの画像、簡単なクレジットテキストみたいなのを入れてください」
   Per title and language (arcade/retro/images/pack/, ja and en: the logos and the backs' texts differ; the ZIP of any other
   language takes the English set), kept as WebP here and turned into PNG by zip.js when the ZIP is made:
     <id>-<lang>-box.webp        the box turned a little, as the showcase first shows it
     <id>-<lang>-box-front.webp  the front, flat
     <id>-<lang>-box-back.webp   the back, flat
     <id>-<lang>-cart.webp       the cartridge (or card), flat
   Run from the repository root with a static server on it:
     npx http-server -p 8123 -s -c-1 . &
     NODE_PATH=$(npm root -g) CHROME=/usr/bin/google-chrome node tools/retro-packshots.js [id …]
   Run it again whenever a package, a cartridge or a title changes, and bump PACK_V in arcade/retro/zip.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/';
const OUT = path.join(__dirname, '..', 'arcade', 'retro', 'images', 'pack');
const LANGS = ['ja', 'en'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1500 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await ctx.addInitScript(() => localStorage.setItem('retro-tab', '"all"'));
  await page.goto(BASE + 'arcade/retro/?dev=1'); await page.waitForTimeout(1500);
  const all = await page.evaluate(() => window.RETRO_GAMES.filter((g) => !g.dev).map((g) => g.id));
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
  // only the package (or the cart) is left visible, on nothing
  const HIDE = `
    html,body,.rdet,.rd-bg,.rd-card,.rd-stage{overflow:visible!important;background:transparent!important;box-shadow:none!important;border-color:transparent!important;backdrop-filter:none!important}
    body *{visibility:hidden!important;animation:none!important;transition:none!important}
    body.ps-box #rdTurn,body.ps-box #rdTurn *{visibility:visible!important}
    body.ps-cart .rd-cart,body.ps-cart .rd-cart *{visibility:visible!important}
    .rd-card{transform:none!important;opacity:1!important}
    body.ps-cart .rd-cart{position:fixed!important;left:40px!important;top:40px!important;right:auto!important;bottom:auto!important;width:var(--cw)!important;max-width:none!important;transform:none!important;filter:none!important;translate:none!important}`;


  // the drawn area of what is visible, cut out of a shot of the whole window (its transparent margins trimmed)
  const grab = async (file) => {
    const png = await page.screenshot({ omitBackground: true });
    const out = await page.evaluate(async (b64) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let i = y * c.width * 4 + 3, xx = 0; xx < c.width; xx++, i += 4) if (d[i] > 4) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return null;
      const P = 8, w = x1 - x0 + 1 + P * 2, h = y1 - y0 + 1 + P * 2, o = document.createElement('canvas'); o.width = w; o.height = h;
      o.getContext('2d').drawImage(c, x0 - P, y0 - P, w, h, 0, 0, w, h);
      return { url: o.toDataURL('image/webp', 0.94), w, h };
    }, png.toString('base64'));
    if (!out) { console.log('  (nothing drawn)', file); return; }
    fs.writeFileSync(path.join(OUT, file), Buffer.from(out.url.split(',')[1], 'base64'));
    console.log('  ' + file, out.w + '×' + out.h);
  };

  for (const lang of LANGS) for (const id of ids) {
    console.log(id, lang);
    await page.evaluate((l) => localStorage.setItem('aicoding-lang', l), lang);
    await page.evaluate((id) => { location.hash = ''; history.replaceState(null, '', location.pathname + location.search + '#' + id); }, id);
    await page.reload(); await page.waitForTimeout(1800);
    await page.addStyleTag({ content: HIDE });
    // every picture on the package loaded
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#rdet img')].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
    const turn = async (tf) => { await page.evaluate((tf) => { const t = document.getElementById('rdTurn'); t.style.setProperty('transform', tf, 'important'); t.style.setProperty('translate', 'none', 'important'); }, tf); await page.waitForTimeout(250); };
    await page.evaluate(() => { document.body.classList.add('ps-box'); document.body.classList.remove('ps-cart'); });
    await turn('');
    await page.evaluate(() => document.getElementById('rdTurn').style.removeProperty('transform'));
    await page.waitForTimeout(250); await grab(id + '-' + lang + '-box.webp');
    await turn('none'); await grab(id + '-' + lang + '-box-front.webp');
    await turn('rotateY(180deg)'); await grab(id + '-' + lang + '-box-back.webp');
    await page.evaluate(() => { document.body.classList.remove('ps-box'); document.body.classList.add('ps-cart'); const s = window.RETRO_SYSTEMS.find((x) => document.querySelector('.rd-card').classList.contains('s-' + x.id)); document.querySelector('.rd-cart').style.setProperty('--cw', (s && s.cart === 'hu' ? 420 : 760) + 'px'); });
    await page.waitForTimeout(250); await grab(id + '-' + lang + '-cart.webp');
  }
  await b.close();
})();
