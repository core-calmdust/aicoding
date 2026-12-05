// 画面サイズごとのはみ出し・文字切れの確認とスクリーンショット。node tools/layout.js [出力先]
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const OUT = process.argv[2] || '/tmp/abyss-layout';
require('fs').mkdirSync(OUT, { recursive: true });
const SIZES = [[390, 844, 1], [360, 740, 1], [1920, 1080, 0], [1366, 768, 0]]; // スマホ横は対象外（ユーザー指示）
(async () => {
  const b = await chromium.launch(); let bad = 0;
  try {
    for (const lang of (process.env.LANGS || 'ja,en').split(',')) for (const [w, h, mob] of SIZES) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: !!mob, isMobile: !!mob });
      await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(l => { localStorage.clear(); localStorage.setItem('aicoding-lang', l); }, lang); await p.reload(); await p.waitForTimeout(500);
      await p.evaluate(() => { const A = ScrawlApp; A.S = ScrawlEngine.newRun(777, 'normal'); ScrawlEngine.roll(A.S); A.S.pending = null; A.enterPlay(false); A.tapDie(0); }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const out = []; const vw = innerWidth, vh = innerHeight;
        document.querySelectorAll('#sPlay button, #sPlay .hint, .bar *').forEach(e => {
          const b = e.getBoundingClientRect(); if (!b.width) return;
          if (b.right > vw + 1 || b.bottom > vh + 1 || b.left < -1) out.push('はみ出し ' + (e.className || e.id) + ' ' + Math.round(b.right) + ',' + Math.round(b.bottom));
          if ((e.matches('button') || e.matches('.hint')) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push('文字切れ ' + (e.className || e.id) + ' ' + e.textContent.trim().slice(0, 20));
        });
        document.querySelectorAll('#acts .chipa, .end, .fb, .hint').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push('文字切れ ' + e.className + ' ' + e.textContent.trim().slice(0, 16)); const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 10.5) out.push('小さい文字 ' + fs); });
        // 紙の上の文字：重なり・はみ出し・小ささ
        const ts = [...document.querySelectorAll('#sheet text')].map(t => ({ t: t.textContent, r: t.getBoundingClientRect(), fs: parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize) })).filter(o => o.r.width > 0);
        const svr = document.getElementById('sheet').getBoundingClientRect(), sc = svr.width / 380;
        ts.forEach(o => { if (o.r.right > svr.right + 1 || o.r.left < svr.left - 1) out.push('紙の文字がはみ出し ' + o.t); if (o.fs * sc < 11.5 && o.t.trim().length > 1) out.push('紙の文字が小さい ' + o.t + ' ' + (o.fs * sc).toFixed(1)); });
        const top = ts.filter(o => o.r.bottom < svr.top + 75 * sc);
        for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) { const a = top[i].r, b = top[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('紙の文字が重なる ' + top[i].t + '/' + top[j].t); }
        const sv = document.getElementById('sheet').getBoundingClientRect(); const cell = sv.width / 380 * 34;
        if (cell < 26) out.push('マスが小さい ' + cell.toFixed(1) + 'px');
        return { out, cell: cell.toFixed(1) };
      });
      console.log(lang, w + 'x' + h, 'マス ' + r.cell + 'px', r.out.length ? r.out.join(' / ') : 'OK'); bad += r.out.length;
      await p.screenshot({ path: `${OUT}/${lang}-${w}x${h}.png` }); await p.close();
    }
  } finally { await b.close(); }
  process.exit(bad ? 1 : 0);
})();
