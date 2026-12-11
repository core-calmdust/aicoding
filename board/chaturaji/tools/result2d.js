// チャトラジ 2D：結果が出ているときにホームへ戻れるか（実タップ、iPhone 相当）: node chaturaji/tools/result2d.js [幅] [高さ]
// ①ヘッダーのホーム（a.home、大百科の skin ではヘッダーバーの戻る・ゲーム名）②結果のカードの「ホームへ」を、それぞれ結果を出した状態でタップし、
// 1回でページを離れるかを見る。?skin=atlas（大百科から来たとき）と素のページの両方。
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const HOST = process.env.CHT_HOST || 'http://localhost:8804', W = +(process.argv[2] || 390), H = +(process.argv[3] || 844);
(async () => {
  const browser = await pw.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => r.request().url().startsWith(HOST) ? r.continue() : r.abort());
  const bad = [], ok = [];
  const run = async (q, which) => {
    const page = await ctx.newPage(); page.setDefaultTimeout(240000); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(`try{localStorage.setItem('aicoding-lang','ja');sessionStorage.setItem('aicoding-home','/atlas/');}catch(e){}`);
    await page.goto(HOST + '/board/chaturaji/' + q, { waitUntil: 'load', timeout: 600000 }); await page.waitForTimeout(3000);
    await page.evaluate(() => document.querySelectorAll('.rt-skip, [data-x], .rto-close').forEach(b => { if (b.offsetParent) b.click(); }));
    await page.waitForFunction(() => window.__chtDbg && window.__chtDbg.G() && window.__chtDbg.G().s, null, { timeout: 120000 }); await page.evaluate(() => window.__chtDbg.end({ win: 0, why: 'resign', lost: 3 }));
    await page.waitForTimeout(1800);
    const shown = await page.evaluate(() => document.getElementById('resultOverlay').classList.contains('show'));
    if (!shown) { bad.push(q + '：結果が出ない'); await page.close(); return; }
    if (which === 'card') await page.screenshot({ path: '/tmp/chres-' + W + (q ? '-atlas' : '') + '.png', timeout: 240000 });
    // the target: the card's home button, or the header's home / back
    const r = await page.evaluate(which => {
      const cand = which === 'card' ? [document.getElementById('resHome')] : [...document.querySelectorAll('a.home, .hb-back, .hb-home, [data-hb="back"], .atlas-top a, .atlas-top [role=link]')];
      for (const el of cand) { if (!el || !el.getClientRects().length) continue; const q = el.getBoundingClientRect(); if (q.width < 4 || q.bottom < 0 || q.top > innerHeight) continue; const x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y); if (top && (top === el || el.contains(top))) return { x, y, what: el.className || el.id || el.tagName, href: el.href || '' }; }
      return null; }, which);
    if (!r) { bad.push(q + ' ' + which + '：押せるホーム／戻るが見つからない（結果の層に隠れている）'); await page.close(); return; }
    const u0 = page.url(); await page.touchscreen.tap(r.x, r.y);
    const left = await page.waitForURL(u => u.toString() !== u0, { timeout: 20000 }).then(() => true).catch(() => false);
    (left ? ok : bad).push(`${q || '(素)'} ${which}（${r.what}）：${left ? '1回のタップで ' + page.url().replace(HOST, '') + ' へ' : '離れない'}`);
    errs.forEach(e => bad.push('エラー: ' + e.slice(0, 140))); await page.close();
  };
  for (const q of ['', '?skin=atlas']) for (const w of ['card', 'header']) await run(q, w);
  console.log(JSON.stringify({ size: W + '×' + H, ok, problems: bad }, null, 1)); await browser.close(); process.exit(bad.length ? 1 : 0);
})();
