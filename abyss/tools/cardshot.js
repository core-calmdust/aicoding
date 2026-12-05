// カード表示の大きさの確認。node tools/cardshot.js <BASE> <出力の頭> 
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.argv[2] || 'http://localhost:8737/', OUT = process.argv[3] || '/tmp/card';
(async () => { const b = await chromium.launch(); try {
  for (const [w, h, m, tag] of [[1820, 2020, 0, 'pc'], [1366, 768, 0, 'pc1366'], [390, 844, 1, 'phone']]) {
    for (const kind of (process.env.KINDS || 'chest,foe,shop,remains').split(',')) {
      if (tag === 'pc1366' && kind !== 'chest') continue;
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: m ? 2 : 1, hasTouch: !!m, isMobile: !!m, locale: 'ja-JP' });
      await p.goto(BASE + 'abyss/?nofreeze'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForFunction(() => window.__baked, null, { timeout: 90000 }).catch(() => {});
      await p.evaluate(k => { const E = ScrawlEngine, A = ScrawlApp; const S = E.newRun(4242, 'normal', { x: 3, y: 9, route: [], cls: 'knight' }); E.roll(S);
        S.pending = k === 'chest' ? { type: 'chest', x: S.x, y: S.y, got: [], rolls: [], safe: 0 } : k === 'shop' ? { type: 'shop', x: S.x, y: S.y, bought: {} } : k === 'remains' ? { type: 'remains', x: S.x, y: S.y, rolled: 0 } : null;
        S.ghost = S.ghost || { cls: 'knight' }; A.S = S; A.enterPlay(false);
        if (k === 'foe') { const f = S.foes[0]; f.known = 1; A.showFoe(f, 1); } }, kind);
      await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}-${tag}-${kind}.png`, timeout: 120000 }); await p.close();
      if (BASE.includes('github') && kind !== 'chest') break;
    }
  }
} finally { await b.close(); } })();
