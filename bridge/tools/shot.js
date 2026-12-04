// quick screenshot: node bridge/tools/shot.js url out.png [w h] [phone] [js-to-run-before]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const [url, out, w, h, phone, js, wait] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const ctx = await b.newContext({ viewport: { width: +w || 1440, height: +h || 900 }, hasTouch: !!+phone, isMobile: !!+phone, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForTimeout(+wait || 2500);
  if (js) { await p.evaluate(js); await p.waitForTimeout(1500); }
  await p.screenshot({ path: out });
  console.log('errors:', errs.filter(e => !/firebase|AppCheck|net::|Failed to load resource/i.test(e)).slice(0, 8).join(' | ') || 'none');
  await b.close();
})();
