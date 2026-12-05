// （レビュー第2回の計測をもとに）// 体感の速さ：CPU 1/4 のスマホ相当で、読み込み直後（焼く前）と焼いた後に、カードの表が正面を向くまでの時間・裏が見える時間
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => { const b = await chromium.launch(); try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => { const S = ScrawlEngine.newRun(4242, 'normal'); ScrawlEngine.roll(S); S.pending = null; ScrawlApp.S = S; ScrawlApp.enterPlay(false); });
  const probe = () => p.evaluate(async () => { const t0 = performance.now(); ScrawlApp.showFoe({ id: 9, kind: 'warden', lv: 3, x: 0, y: 0, hp: 8, known: 1 }, 1); const samples = [];
    return await new Promise(res => { const tick = () => { const c = document.querySelector('#mbox .card2'); const t = performance.now() - t0; if (c) { const m = new DOMMatrix(getComputedStyle(c).transform); const face = m.m11; samples.push([Math.round(t), +face.toFixed(2)]); if (face > 0.95 && t > 200) { ScrawlApp.closeModal(); return res({ front: Math.round(t), samples: samples.filter((_, i) => i % 3 === 0).slice(0, 25) }); } } if (t > 8000) { ScrawlApp.closeModal(); return res({ timeout: 1, samples }); } requestAnimationFrame(tick); }; tick(); }); });
  console.log('読み込み直後（焼く前）', JSON.stringify(await probe())); await p.waitForTimeout(500);
  await p.waitForFunction(() => window.__baked, null, { timeout: 90000 }).catch(() => console.log('焼き終わり待ちタイムアウト'));
  console.log('焼いた後', JSON.stringify(await probe()));
} finally { await b.close(); } })();
