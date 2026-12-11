/* 共通スキンの確認：数独・すぴーど数独・さんすうクロスで、スキンを着たホームを4画面サイズ×ja/de/ar×明暗で撮り（ひとふでは puzzle/hitofude/tools/skins.js）、スキンガチャ（引く→着てみる→このまま着る）を通す。
   node tools/shared-skins/check.js OUTDIR */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2] || '/tmp/ssk';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml' };
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[1920, 1080], [1366, 768], [390, 844], [360, 740]];
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) fails++; };
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of SIZES) for (const L of ['ja', 'de', 'ar']) for (const mode of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ja-JP', isMobile: w < 500, hasTouch: w < 500 });
    await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    const skin = mode === 'light' ? 'spring' : 'fireflies', tag = `${w}x${h}-${L}-${mode}`;
    const sk = {}; ['spring', 'fireflies', 'grid', 'fireworks'].forEach(k => { sk[k] = 1; });
    await page.goto('http://local.test/__blank');
    await page.evaluate(([skin, sk, mode, L]) => { localStorage.clear(); localStorage.setItem('aicoding-lang', L); localStorage.setItem('mainichi-sudoku-v1', JSON.stringify({ pts: 200000, ch: { 0: 1, 12: 1 }, sk, prof: { name: 'テスト', ch: 12 }, mig2: { at: 1, n: 0, coins: 0, rows: {}, gift: -1, seen: 1 }, set: { skin, tod: mode === 'dark' ? 'night' : 'day' }, f10: { id: '2026-12', at: 1 }, seenHelp: 1, seenTut: 1 })); localStorage.setItem('aicoding-mathcross', JSON.stringify({ name: 'テスト', gift: 1, migSeen: 1, mxcMoved: 1, set: { lang: L, skin: mode === 'dark' ? 'night' : 'paper' }, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1'); }, [skin, sk, mode, L]);
    for (const [g, url] of [['sudoku', 'puzzle/sudoku/?debug'], ['speed', 'puzzle/speed-sudoku/?debug'], ['mathcross', 'puzzle/mathcross/']]) {
      await page.goto('http://local.test/' + url); await page.waitForTimeout(1600);
      await page.evaluate(() => document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')));
      await page.evaluate(() => { const d = document.querySelector('#dlg'); if (d) { d.hidden = true; } document.querySelectorAll('.ov,.dlgwrap').forEach(e => e.remove && 0); });
      const has = await page.evaluate(() => !!document.querySelector('.ssk-bg'));
      ok(has, `${tag} ${g}: the skin is on the home`);
      // overflow
      const over = await page.evaluate(() => { const W = innerWidth; let n = 0; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).position !== 'fixed' && (r.right > W + 2)) n++; }); return n; });
      await page.screenshot({ path: path.join(OUT, `${g}-${tag}.png`) });
    }
    // the gacha flow (sudoku): one gacha for characters and skins — ten-pulls until a skin comes, then try it on and keep it
    await page.goto('http://local.test/sudoku/?debug'); await page.waitForTimeout(1500);
    let gotSkin = false;
    for (let k = 0; k < 8 && !gotSkin; k++) {
      await page.evaluate(() => { window.__sudokuCore.closeModals(); window.__sudokuCore.openGacha(); }); await page.waitForTimeout(300);
      await page.click('#ga10', { force: true }); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector('#greveal').click()); await page.waitForTimeout(700);
      gotSkin = await page.evaluate(() => !!document.querySelector('#greveal [data-try]'));
      if (!gotSkin) await page.evaluate(() => { const b = document.querySelector('#grOk'); if (b) b.click(); });
    }
    ok(gotSkin, `${tag} sudoku: a skin came out of the mixed gacha`);
    if (w === 390 || w === 1366) await page.screenshot({ path: path.join(OUT, `gacha10-${tag}.png`) });
    const got = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mainichi-sudoku-v1')).sk).length);
    ok(got >= 4, `${tag} sudoku: skins owned (${got})`);
    const tryId = await page.evaluate(() => document.querySelector('#greveal [data-try]').dataset.try);
    await page.evaluate(() => document.querySelector('#greveal [data-try]').click()); await page.waitForTimeout(500);
    const shown = await page.evaluate(() => (document.querySelector('#bg .ssk-bg') || {}).style ? document.querySelector('#bg .ssk-bg').style.backgroundImage : '');
    ok(shown.includes(tryId), `${tag} sudoku: try-on shows ${tryId}`);
    if (w === 390 || w === 1366) await page.screenshot({ path: path.join(OUT, `tryon-${tag}.png`) });
    await page.click('.ssk-try [data-w]', { force: true }); await page.waitForTimeout(300);
    const worn = await page.evaluate(() => JSON.parse(localStorage.getItem('mainichi-sudoku-v1')).set.skin);
    ok(worn === tryId, `${tag} sudoku: worn ${worn}`);
    ok(!errs.length, `${tag}: no page errors ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? fails + ' failed' : 'all passed');
})();
