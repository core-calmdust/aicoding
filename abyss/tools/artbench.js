// カードの絵の比較画像と、スマホ相当で「カードを開いてから絵が出るまで」の時間。node tools/artbench.js <出力の頭>
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/art';
(async () => { const b = await chromium.launch(); try {
  const g = await b.newPage({ viewport: { width: 1500, height: 480 }, deviceScaleFactor: 2 });
  await g.goto('http://localhost:8737/abyss/tools/gallery.html?' + Date.now()); await g.waitForTimeout(1500);
  await g.screenshot({ path: OUT + '-all.png', fullPage: true }); await g.close();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForFunction(() => window.ScrawlCards && window.__baked, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500);
  await p.evaluate(() => { const S = ScrawlEngine.newRun(4242, 'normal'); ScrawlEngine.roll(S); S.pending = null; ScrawlApp.S = S; ScrawlApp.enterPlay(false); }); await p.waitForTimeout(800);
  const times = [];
  for (const k of ['goblin', 'warden', 'scribe', 'goblin', 'warden', 'scribe']) {
    const t = await p.evaluate(async k => { const t0 = performance.now(); ScrawlApp.showFoe({ id: 9, kind: k, lv: 2, x: 0, y: 0, hp: 9, known: 1 }, 0);
      const imgs = [...document.querySelectorAll('#mbox img')]; await Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => {}) : 0));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const t1 = performance.now(); ScrawlApp.closeModal(); return t1 - t0; }, k);
    times.push(Math.round(t)); await p.waitForTimeout(300);
  }
  const baked = await p.evaluate(() => window.__baked); console.log('先に焼く時間（10枚、待ち時間に分散）：' + baked + 'ms');
  console.log('カードを開いて絵が出るまで（ms、CPU 1/4）：' + times.join(' ') + '  初回3枚平均 ' + Math.round((times[0] + times[1] + times[2]) / 3) + '・2回目3枚平均 ' + Math.round((times[3] + times[4] + times[5]) / 3));
} finally { await b.close(); } })();
