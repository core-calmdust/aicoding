// 14言語でカード（敵・宝箱・亡骸）と店の文字が重ならない・切れないか。node tools/cardlayout.js
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const LANGS = (process.env.LANGS || 'ja,en,zh,zh-TW,ko,es,fr,pt,de,ru,tr,id,hi,ar').split(',');
(async () => { const b = await chromium.launch(); let bad = 0; try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  for (const lang of LANGS) {
    await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); }, lang); await p.reload(); await p.waitForTimeout(400);
    const out = [];
    for (const kind of ['scribe', 'goblin', 'chest', 'shop', 'remains']) {
      await p.evaluate(k => { const E = ScrawlEngine, A = ScrawlApp; const S = E.newRun(4242, 'hard'); E.roll(S); S.pending = null;
        if (k === 'chest') S.pending = { type: 'chest', x: S.x, y: S.y, got: [], rolls: [3, 2], safe: 0 };
        if (k === 'shop') { S.pending = { type: 'shop', x: S.x, y: S.y, bought: {} }; S.potions = ['red', 'blue']; S.silver = 30; }
        if (k === 'remains') { S.pending = { type: 'remains', x: S.x, y: S.y, rolled: 0 }; S.ghost = { cls: 'knight' }; }
        A.S = S; A.enterPlay(false);
        if (k === 'scribe' || k === 'goblin') { const f = { id: 99, kind: k, lv: k === 'scribe' ? 5 : 2, x: 0, y: 0, hp: 30, hpMax: 30, known: 1 }; A.showFoe(f, 1); } }, kind);
      await p.waitForTimeout(1300);
      const r = await p.evaluate(() => {
        const o = []; const els = [...document.querySelectorAll('#mbox *')].filter(e => e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).display !== 'none');
        els.forEach(e => { if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') o.push('切れ ' + e.textContent.trim().slice(0, 18)); });
        const rs = els.map(e => ({ t: e.textContent.trim().slice(0, 14), r: e.getBoundingClientRect() })).filter(x => x.r.width > 2);
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i].r, c = rs[j].r; if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) o.push('重なり ' + rs[i].t + '/' + rs[j].t); }
        return o;
      });
      r.forEach(x => out.push(kind + ': ' + x));
      await p.evaluate(() => { while (ScrawlApp.modal) ScrawlApp.closeModal(); });
    }
    console.log(lang, out.length ? out.slice(0, 6).join(' | ') : 'OK'); bad += out.length;
  }
} finally { await b.close(); } process.exit(bad ? 1 : 0); })();
