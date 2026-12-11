// 戻る操作の確認（ヘッダーの ‹・ブラウザの戻る・重ねた画面）。node tools/back.js
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'NG  ') + m); if (!c) bad++; };
  try {
    for (const [W, H] of [[390, 844], [1440, 900]]) {
      const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: W < 1000, isMobile: W < 1000 });
      const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto('http://localhost:8737/arcade/abyss/?t=' + Date.now()); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForTimeout(600);
      const scr = () => p.evaluate(() => document.body.dataset.screen), ovs = () => p.locator('.ov.in').count();
      await p.locator('#tNew').click(); await p.waitForTimeout(900);
      ok(await scr() === 'play' && await ovs() === 1, W + ' 初回は冒険の前にあそびかたが出る');
      await p.locator('#bBack').click(); await p.waitForTimeout(400); ok(await ovs() === 0 && await scr() === 'play', W + ' ‹ であそびかたを閉じる');
      await p.locator('#bRules').click(); await p.waitForTimeout(400); await p.goBack(); await p.waitForTimeout(400); ok(await ovs() === 0 && await scr() === 'play', W + ' ブラウザの戻るであそびかたを閉じる');
      await p.locator('#bBack').click(); await p.waitForTimeout(400); ok(await scr() === 'title' && await p.locator('#tCont').count() === 1, W + ' ‹ でタイトルへ（つづきからが出る）');
      await p.locator('#tCont').click(); await p.waitForTimeout(600); ok(await scr() === 'play', W + ' つづきから');
      await p.goBack(); await p.waitForTimeout(400); ok(await scr() === 'title', W + ' ブラウザの戻るでタイトルへ');
      await p.locator('#tCont').click(); await p.waitForTimeout(500);
      // 答えが要る場面（焚き火）で戻る → 保存され、つづきからで同じ場面
      await p.evaluate(() => { const S = AbyssApp.S; S.pend.push({ type: 'camp', at: [S.x, S.y] }); AbyssApp.enterPlay(false); }); await p.waitForTimeout(700);
      ok(await ovs() === 1, W + ' 焚き火のカードが出る');
      await p.locator('#bBack').click(); await p.waitForTimeout(400); ok(await scr() === 'title', W + ' 答えが要る場面でも ‹ でタイトルへ');
      await p.locator('#tCont').click(); await p.waitForTimeout(800); ok(await scr() === 'play' && await ovs() === 1, W + ' つづきからで同じカードに戻る');
      await p.locator('.ov.in .btns .btn').first().click(); await p.waitForTimeout(900); ok(await ovs() === 0 && !(await p.evaluate(() => AbyssApp.busy)), W + ' 答えると続けられる');
      await p.locator('#bOpt').click(); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await ovs() === 0, W + ' Esc で設定を閉じる');
      ok(!errs.length, W + ' エラーなし ' + errs.join('|')); await p.close();
    }
  } finally { await b.close(); }
  console.log(bad ? 'NG ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
