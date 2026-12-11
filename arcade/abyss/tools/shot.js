// 画面の確認用。node tools/shot.js [出力の頭] [幅] [高さ] [場面 title|play|…]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/abyss', W = +process.argv[3] || 390, H = +process.argv[4] || 844, LANG = process.env.LANG2 || 'ja';
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: W > 1000 ? 1 : 2, hasTouch: W < 1000, isMobile: W < 1000 });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://localhost:8737/arcade/abyss/?t=' + Date.now()); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); localStorage.setItem('abyss-meta-v4', JSON.stringify({ seenRules: 1 })); }, LANG); await p.reload();
    await p.waitForTimeout(900); await p.screenshot({ path: OUT + '-title.png' });
    await p.evaluate(() => { const E = AbyssEngine; AbyssApp.S = E.newRun(4242); AbyssApp.enterPlay(true); }); await p.waitForTimeout(1500);
    await p.screenshot({ path: OUT + '-play.png' });
    console.log(errs.join('\n') || 'no errors');
  } finally { await b.close(); }
})();
