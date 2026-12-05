// 戻るの検査：ブラウザの戻る・ヘッダーの ‹ で、ダイアログ→プレイ画面→タイトルの順に1段ずつ戻る。結果画面から戻れる。
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const b = await chromium.launch(); let ng = 0; const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) ng++; };
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    await p.goto('http://localhost:8737/abyss/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
    const scr = () => p.evaluate(() => document.body.dataset.screen), modal = () => p.evaluate(() => ScrawlApp.modal);
    await p.tap('#tMenu [data-o="new"]'); await p.waitForTimeout(1500); ok(await scr() === 'play', '冒険に出るでプレイ画面');
    await p.tap('#bBag'); await p.waitForTimeout(300); ok(await modal() === 1, '持ち物が開く');
    await p.goBack().catch(() => {}); await p.waitForTimeout(400); ok(await modal() === 0 && await scr() === 'play', 'ブラウザの戻る1回目：ダイアログだけ閉じる');
    await p.goBack().catch(() => {}); await p.waitForTimeout(400); ok(await scr() === 'title', 'ブラウザの戻る2回目：タイトルへ');
    ok(await p.$('#tMenu [data-o="cont"]') !== null, '続きからが出る');
    await p.tap('#tMenu [data-o="cont"]'); await p.waitForTimeout(800); ok(await scr() === 'play', '続きから再開');
    await p.tap('#bRules'); await p.waitForTimeout(300); await p.tap('#bBack'); await p.waitForTimeout(300); ok(await modal() === 0 && await scr() === 'play', 'ヘッダーの ‹ でルールだけ閉じる');
    await p.tap('#bBack'); await p.waitForTimeout(400); ok(await scr() === 'title', 'ヘッダーの ‹ でタイトルへ');
    // 結果画面：ヘッダーの ‹ とホームが効く
    await p.tap('#tMenu [data-o="cont"]'); await p.waitForTimeout(800);
    await p.evaluate(async () => { const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.foes.push({ id: 999, kind: 'warden2', lv: 4, x: S.x, y: S.y - 1, hp: 11, awake: 1, known: 1 }); S.torch = 0; S.shadow = { x: S.x, y: S.y, trail: [[S.x, S.y]] }; });
    for (let k = 0; k < 6 && !(await p.evaluate(() => ScrawlApp.S && ScrawlApp.S.over)); k++) { await p.evaluate(() => { const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.block = 0; S.armor = 0; S.dice.forEach(d => d.used = 1); S.hp = 1; S.foes.forEach(f => { if (f.id === 999) { f.x = S.x; f.y = S.y - 1; } }); }); await p.evaluate(() => ScrawlApp.endTurn()); await p.waitForTimeout(800); }
    await p.waitForTimeout(800);
    await p.waitForTimeout(2200); ok(await modal() === 1, '倒れると結果が出る（地図を見せてから）');
    await p.tap('#bBack'); await p.waitForTimeout(500); ok(await modal() === 0 && await scr() === 'title', '結果画面でヘッダーの ‹ → タイトル');
    await p.tap('#tMenu [data-o="new"]'); await p.waitForTimeout(1200); await p.tap('#bBag'); await p.waitForTimeout(300);
    const box = await (await p.$('#bHome')).boundingBox(); const top = await p.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('#bHome') !== null, [box.x + box.width / 2, box.y + box.height / 2]);
    ok(top, 'ダイアログが開いていてもヘッダーのホームが押せる');
  } finally { await b.close(); }
  process.exit(ng ? 1 : 0);
})();
