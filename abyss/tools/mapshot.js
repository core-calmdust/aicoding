// 地図だけの比較用スクリーンショット。node tools/mapshot.js <BASE> <出力.png> [幅] [高さ]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://localhost:8737/', OUT = process.argv[3] || '/tmp/map.png', W = +process.argv[4] || 390, H = +process.argv[5] || 844;
(async () => { const b = await chromium.launch(); try {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'ja-JP' });
  await p.goto(BASE + 'abyss/?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(() => { const E = ScrawlEngine, A = ScrawlApp; const S = E.newRun(31337, 'normal'); S.secs.forEach(s => s.open = 1); S.doors.forEach(d => d.open = 1); E.roll(S); S.pending = null;
    S.route = [[S.x, S.y], [S.x + 1, S.y], [S.x + 1, S.y - 1], [S.x + 1, S.y - 2], [S.x + 2, S.y - 2]]; A.S = S; A.enterPlay(false); });
  await p.waitForTimeout(800); const el = await p.$('#sheetBox'); await el.screenshot({ path: OUT });
} finally { await b.close(); } })();
