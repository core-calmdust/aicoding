// 決まった場面を作って撮る。node tools/scene.js [出力の頭] [幅] [高さ]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/sc', W = +process.argv[3] || 390, H = +process.argv[4] || 844, LANG = process.env.LANG2 || 'ja';
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: W > 1000 ? 1 : 2, hasTouch: W < 1000, isMobile: W < 1000 });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://localhost:8737/arcade/abyss/?t=' + Date.now()); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); }, LANG); await p.reload(); await p.waitForTimeout(900);
    await p.screenshot({ path: OUT + '-title.png' });
    await p.locator('#tRules').click(); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '-rules.png' }); await p.locator('.ov .btn.go').click(); await p.waitForTimeout(300);
    // 主の階：道具を持って主の隣に立つ
    await p.evaluate(() => { const E = AbyssEngine; let S; for (let s = 1; s < 50; s++) { S = E.newRun(s); S.floor = 2; S.pend = []; S.pend.push({ type: 'stairs' }); E.choose(S, 0); E.choose(S, 0); const bs = S.foes.find(f => f.id === S.boss); S.secs.forEach(q => q.open = true); S.x = bs.x; S.y = bs.y + 1; S.route = [[S.x, S.y]]; S.gear = ['blade', 'mail', 'lantern']; S.potions = 2; S.silver = 14; S.key = 1; S.moon = 2; S.dice = [4, 5, 6]; break; } AbyssApp.S = S; AbyssApp.enterPlay(false); });
    await p.waitForTimeout(700); await p.screenshot({ path: OUT + '-boss0.png' });
    const pt = await p.evaluate(() => { const S = AbyssApp.S, f = S.foes.find(q => q.id === S.boss), svg = document.getElementById('sheet'), m = svg.getScreenCTM(); return [m.a * (18 + f.x * 34 + 17) + m.e, m.d * (82 + f.y * 34 + 17) + m.f]; });
    if (W < 1000) await p.touchscreen.tap(pt[0], pt[1]); else await p.mouse.click(pt[0], pt[1]);
    await p.waitForTimeout(2200); await p.screenshot({ path: OUT + '-boss1.png' });
    await p.locator('.ov.in .btn.go').click(); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '-boss2.png' });
    console.log(errs.join('\n') || 'no errors');
  } finally { await b.close(); }
})();
