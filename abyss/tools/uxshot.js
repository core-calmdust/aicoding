// 操作の流れ（ダイス選択→範囲表示→タップ）の3コマ。node tools/uxshot.js <出力フォルダ>
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/ux';
(async () => { const b = await chromium.launch(); try {
  for (const [w, h, m, tag] of [[390, 844, 1, 'phone'], [1600, 1000, 0, 'pc']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: m ? 3 : 1, hasTouch: !!m, isMobile: !!m, locale: 'ja-JP' });
    await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForTimeout(500);
    await p.evaluate(() => { const E = ScrawlEngine, A = ScrawlApp; const S = E.newRun(31337, 'normal'); E.roll(S); S.pending = null; S.dice = [{ v: 4, used: 0 }, { v: 3, used: 0 }, { v: 5, used: 0 }, { v: 2, used: 0 }]; A.S = S; A.enterPlay(false); });
    await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${tag}-1-dice.png`, timeout: 120000 });
    const d = await (await p.$('#dice .die[data-i="0"]')).boundingBox(); if (m) await p.touchscreen.tap(d.x + 20, d.y + 20); else await p.mouse.click(d.x + 20, d.y + 20);
    await p.waitForTimeout(500);
    // 行ける一番遠いマスを探して、その上にマウスを置く（PC は経路が出る）
    const tgt = await p.evaluate(() => { const S = ScrawlApp.S, R = ScrawlEngine.reach(S, 4); let best = null, bd = -1; for (const k in R) if (R[k].c > bd) { bd = R[k].c; best = k; } const [x, y] = best.split(',').map(Number); const svg = document.getElementById('sheet'), m = svg.getScreenCTM(), pt = svg.createSVGPoint(); pt.x = 18 + x * 34 + 17; pt.y = 82 + y * 34 + 17; const q = pt.matrixTransform(m); return [q.x, q.y]; });
    if (!m) { await p.mouse.move(tgt[0], tgt[1]); await p.waitForTimeout(300); }
    await p.screenshot({ path: `${OUT}/${tag}-2-range.png`, timeout: 120000 });
    if (m) await p.touchscreen.tap(tgt[0], tgt[1]); else await p.mouse.click(tgt[0], tgt[1]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${tag}-3-moved.png`, timeout: 120000 });
    await p.close();
  }
} finally { await b.close(); } })();
