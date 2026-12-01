/* 共通キャラ図鑑：3作（まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン）の画面を4サイズで撮り、はみ出しを測る。
   node tools/shared-chars-shots.js OUTDIR [sizes=1920x1080,1366x768,390x844,360x740] */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || '/tmp/sc-shots';
const SIZES = (process.argv[3] || '1920x1080,1366x768,390x844,360x740').split(',').map(s => s.split('x').map(Number));
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
fs.mkdirSync(OUT, { recursive: true });
const own = {}; for (let i = 0; i < 101; i += 3) own[i] = 1 + (i % 4 === 0 ? 1 : 0);
const SAVE = { pts: 60000, ptsAll: 90000, icons: {}, ch: own, prof: { name: 'テスト', icon: -1, ch: 86 }, mig2: { at: 1, coins: 0, n: 0, rows: {}, gift: -1, seen: 1 }, set: {}, daily: {}, col: {}, seenHelp: 1, seenTut: 1, seenRule: { a: 1 } };
(async () => {
  const browser = await chromium.launch();
  const report = [];
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ja-JP', deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 });
    await ctx.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.host !== 'local.test') return route.abort();
      let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
      route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } });
    });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://local.test/__blank');
    await page.evaluate(S => { localStorage.clear(); localStorage.setItem('mainichi-sudoku-v1', JSON.stringify(S)); localStorage.setItem('aicoding-mathcross', JSON.stringify({ name: 'テスト', gift: 1, migSeen: 1, mxcMoved: 1, set: {}, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1'); }, SAVE);
    const tag = w + 'x' + h;
    const shot = async (n) => { await page.waitForTimeout(700); await page.screenshot({ path: path.join(OUT, `${n}-${tag}.png`) }); };
    const over = async (n) => { const o = await page.evaluate(() => { const W = innerWidth; let bad = 0; document.querySelectorAll('.modal.on *, .dlg *, #profCard *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad++; }); return bad; }); report.push(`${tag} ${n}: overflow ${o}`); };
    // まいにち数独
    await page.goto('http://local.test/sudoku/?debug'); await page.waitForTimeout(1500); await shot('sudoku-home');
    await page.evaluate(() => window.__sudokuCore.openZukan()); await shot('sudoku-zukan'); await over('sudoku-zukan');
    await page.evaluate(() => { window.__sudokuCore.closeModals(); window.__sudokuCore.openGacha(); }); await shot('sudoku-gacha');
    await page.click('#ga10', { force: true }); await page.waitForTimeout(3200); await shot('sudoku-gacha10'); await over('sudoku-gacha10');
    // すぴーど数独
    await page.goto('http://local.test/speed-sudoku/?debug'); await page.waitForTimeout(1500); await shot('speed-home');
    // さんすうクロス
    await page.goto('http://local.test/mathcross/'); await page.waitForTimeout(1800); await shot('mathcross-home');
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /キャラ図鑑/.test(x.textContent) && x.offsetParent); if (b) b.click(); }); await shot('mathcross-zukan'); await over('mathcross-zukan');
    report.push(`${tag} errors: ${errs.length ? errs.slice(0, 3).join(' | ') : 'none'}`);
    await ctx.close();
  }
  await browser.close();
  console.log(report.join('\n'));
})();
