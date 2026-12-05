// 戻るの検査（node tools/back.js [BASE]、本番は https://core-calmdust.github.io/aicoding/）：ブラウザの戻る・ヘッダーの ‹ で、ダイアログ→プレイ画面→タイトルの順に1段ずつ戻る。結果画面から戻れる。
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const b = await chromium.launch(); let ng = 0; const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) ng++; };
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const scr = () => p.evaluate(() => document.body.dataset.screen), modal = () => p.evaluate(() => ScrawlApp.modal);
    // 決め打ちの待ち時間ではなく、状態が変わるまで待つ（遅い機械でも止まらない）
    const until = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000 }).catch(() => {});
    const idle = () => until(() => window.ScrawlApp && !ScrawlApp.busy);
    const settle = async () => { await idle(); await p.waitForTimeout(150); };
    const BASE = process.argv[2] || 'http://localhost:8737/'; await p.goto(BASE + 'abyss/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await until(() => window.ScrawlApp && document.body.dataset.screen === 'title');
    await p.tap('#tMenu [data-o="new"]'); await settle(); ok(await scr() === 'play', '冒険に出るでプレイ画面');
    await p.tap('#bBag'); await settle(); ok(await modal() === 1, '持ち物が開く');
    await p.goBack().catch(() => {}); await settle(); ok(await modal() === 0 && await scr() === 'play', 'ブラウザの戻る1回目：ダイアログだけ閉じる');
    await p.goBack().catch(() => {}); await settle(); ok(await scr() === 'title', 'ブラウザの戻る2回目：タイトルへ');
    ok(await p.$('#tMenu [data-o="cont"]') !== null, '続きからが出る');
    await p.tap('#tMenu [data-o="cont"]'); await settle(); ok(await scr() === 'play', '続きから再開');
    await p.tap('#bRules'); await settle(); await p.tap('#bBack'); await settle(); ok(await modal() === 0 && await scr() === 'play', 'ヘッダーの ‹ でルールだけ閉じる');
    await p.tap('#bBack'); await settle(); ok(await scr() === 'title', 'ヘッダーの ‹ でタイトルへ');
    // 結果画面：ヘッダーの ‹ とホームが効く
    await p.tap('#tMenu [data-o="cont"]'); await settle();
    await p.evaluate(async () => { const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.foes.push({ id: 999, kind: 'warden2', lv: 4, x: S.x, y: S.y - 1, hp: 11, awake: 1, known: 1 }); S.torch = 0; S.shadow = { x: S.x, y: S.y, trail: [[S.x, S.y]] }; });
    for (let k = 0; k < 6 && !(await p.evaluate(() => ScrawlApp.S && ScrawlApp.S.over)); k++) { await p.evaluate(() => { const S = ScrawlApp.S; S.pending = null; S.hp = 1; S.block = 0; S.armor = 0; S.dice.forEach(d => d.used = 1); S.hp = 1; S.foes.forEach(f => { if (f.id === 999) { f.x = S.x; f.y = S.y - 1; } }); }); await p.evaluate(() => ScrawlApp.endTurn()); await settle(); }
    await until(() => ScrawlApp.modal === 1); await settle(); ok(await modal() === 1, '倒れると結果が出る（地図を見せてから）');
    await p.tap('#bBack'); await settle(); ok(await modal() === 0 && await scr() === 'title', '結果画面でヘッダーの ‹ → タイトル');
    await p.tap('#tMenu [data-o="new"]'); await settle(); await p.tap('#bBag'); await settle();
    const box = await (await p.$('#bHome')).boundingBox(); const top = await p.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('#bHome') !== null, [box.x + box.width / 2, box.y + box.height / 2]);
    ok(top, 'ダイアログが開いていてもヘッダーのホームが押せる');
    // 答えが要るダイアログ（奇跡・宝箱・亡骸・階段・野営）：‹ でもブラウザの戻るでも、答えずに保存してタイトルへ。続きからで同じダイアログが戻る
    await p.evaluate(() => { while (ScrawlApp.modal) ScrawlApp.closeModal(); }); await p.tap('#bBack'); await settle();
    for (const kind of ['miracle', 'chest', 'remains', 'stairs', 'camp']) for (const how of ['header', 'browser']) {
      await p.evaluate(k => { const A = ScrawlApp, E = ScrawlEngine; const S = E.newRun(777, 'normal'); E.roll(S); S.food = 2;
        S.pending = k === 'chest' ? { type: 'chest', x: S.x, y: S.y, got: [], rolls: [], safe: 0 } : k === 'remains' ? { type: 'remains', x: S.x, y: S.y, rolled: 0 } : { type: k };
        if (k === 'remains') A.meta().ghost = A.meta().ghost || { cls: 'knight', floor: 1, x: S.x, y: S.y };
        A.S = S; A.enterPlay(false); }, kind); await settle();
      ok(await modal() === 1, `${kind}：ダイアログが開く`);
      if (how === 'header') await p.tap('#bBack'); else await p.goBack().catch(() => {});
      await settle();
      ok(await modal() === 0 && await scr() === 'title', `${kind}：${how === 'header' ? 'ヘッダーの ‹' : 'ブラウザの戻る'}1回でタイトルへ（開き直さない）`);
      if (how === 'header') { await p.tap('#tMenu [data-o="cont"]'); await settle(); ok(await scr() === 'play' && await modal() === 1, `${kind}：続きからで同じダイアログが戻る`); await p.tap('#bBack'); await settle(); }
    }
    // 店：‹ は店を出る（プレイ画面に残る）
    await p.evaluate(() => { const A = ScrawlApp, E = ScrawlEngine; const S = E.newRun(777, 'normal'); E.roll(S); S.pending = { type: 'shop', x: S.x, y: S.y, bought: {} }; A.S = S; A.enterPlay(false); }); await settle();
    await p.tap('#bBack'); await settle(); ok(await modal() === 0 && await scr() === 'play', '店：‹ で店を出てプレイ画面に残る');
  } finally { await b.close(); }
  process.exit(ng ? 1 : 0);
})();
