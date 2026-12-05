// 14言語 × スマホ（390×844・360×740）と PC（1440×900）で、カード（敵・宝箱・亡骸）と店の文字が重ならない・切れない・12px 未満がない、
// ダイアログのボタンが全部スクロールなしで画面内に見えて押せる（いちばん上が自分）か。node tools/cardlayout.js（SIZES=390x844,360x740,1440x900 LANGS=ja,en…）
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const LANGS = (process.env.LANGS || 'ja,en,zh,zh-TW,ko,es,fr,pt,de,ru,tr,id,hi,ar').split(',');
(async () => { const b = await chromium.launch(); let bad = 0; try {
  for (const sz of (process.env.SIZES || '390x844,360x740,1440x900').split(',')) {
  const [vw, vh] = sz.split('x').map(Number), pc = vw > 900;
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, hasTouch: !pc, isMobile: !pc });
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
      await p.waitForTimeout(400); await p.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(150);
      const r = await p.evaluate(() => {
        const o = []; const els = [...document.querySelectorAll('#mbox *')].filter(e => e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).display !== 'none');
        els.forEach(e => { if ((e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) && getComputedStyle(e).overflow !== 'visible') o.push('切れ ' + e.textContent.trim().slice(0, 18)); });
        els.forEach(e => { const c = e.closest('.card2'); if (!c) return; const a = e.getBoundingClientRect(), cr = c.getBoundingClientRect(); if (a.bottom > cr.bottom - 2 || a.right > cr.right + 1) o.push('カードの外 ' + e.textContent.trim().slice(0, 14)); });
        const rs = els.map(e => ({ t: e.textContent.trim().slice(0, 14), r: e.getBoundingClientRect() })).filter(x => x.r.width > 2);
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i].r, c = rs[j].r; if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) o.push('重なり ' + rs[i].t + '/' + rs[j].t); }
        els.forEach(e => { const sv = e.closest('svg'); let k = 1; if (sv && sv.viewBox && sv.viewBox.baseVal && sv.viewBox.baseVal.width) k = sv.getBoundingClientRect().width / sv.viewBox.baseVal.width; const fs = parseFloat(getComputedStyle(e).fontSize) * k; if (fs < 11.95) o.push('小さい ' + e.textContent.trim().slice(0, 12) + ' ' + fs.toFixed(1) + 'px'); });
        const hb = document.querySelector('header, #hdr, .hdr'); const top = hb ? hb.getBoundingClientRect().bottom : 0;
        document.querySelectorAll('#mbox button').forEach(x => { const r = x.getBoundingClientRect(); if (!r.width) return; const nm = x.textContent.trim().slice(0, 12);
          if (r.top < top - 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) { o.push('画面外 ' + nm + ' ' + Math.round(r.top) + '〜' + Math.round(r.bottom)); return; }
          const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(h === x || x.contains(h))) o.push('隠れ ' + nm); });
        return o;
      });
      r.forEach(x => out.push(kind + ': ' + x)); if (process.env.SHOT && r.length) await p.screenshot({ path: `/tmp/cl-${sz}-${lang}-${kind}.png` });
      await p.evaluate(() => { while (ScrawlApp.modal) ScrawlApp.closeModal(); });
    }
    console.log(sz, lang, out.length ? out.slice(0, 6).join(' | ') : 'OK'); bad += out.length;
  }
  await p.close(); }
} finally { await b.close(); } process.exit(bad ? 1 : 0); })();
