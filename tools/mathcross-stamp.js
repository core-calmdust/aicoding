/* さんすうクロス — the 「よくできました」 stamp on the result card (2026-12-02 文字が円からはみ出し・×に近い)
   node tools/mathcross-stamp.js [baseURL] [--shots DIR]
   Solves a stage through the real keypad, waits for the result card, and for 1920×1080, 1366×768, 390×844, 360×740 × 14 languages
   checks (after the stamp animation has ended): every line of the stamp's words lies inside the circle's inner area (corners of each
   text line box measured with a Range against the circle's centre and inner radius), and the stamp does not touch the close
   button or the coin pill (8 px clearance). Exit 1 on any problem. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1]];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let n = 0;
  for (const [w, h, mob] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: mob ? 2 : 1 });
    await ctx.route(/googleapis|firebase|gstatic\.com\/firebasejs/, r => r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-mathcross-rules-seen', '1'); localStorage.setItem('atlas-profile-asked', '1'); } catch (e) {} });
    const p = await ctx.newPage();
    for (const lang of LANGS) {
      await p.goto(`${base}mathcross/?lang=${lang}`); await p.waitForTimeout(700);
      await p.evaluate(async () => {
        const ov = document.querySelector('#ov'); if (ov) ov.hidden = true;
        const S = MathCross.S; S.set.input = 'key'; const ds = new Date().toISOString().slice(0, 10); delete S.cur['d:' + ds + ':e'];
        await MathCross.startDaily(ds, 'e'); await new Promise(z => setTimeout(z, 300));
        const G = MathCross.G, d = () => G.debug();
        for (let g = 0; g < 60; g++) { const st = d(); if (st.done) break; const v = st.blanks.find(v => st.cur[v] !== st.P.ans[v]); if (v == null) break;
          if (st.sel !== v) document.querySelector(`.c.num[data-v="${v}"]`).click(); for (const ch of String(st.P.ans[v])) document.querySelector(`#pad .tile[data-k="${ch}"]`).click(); }
      });
      try { await p.waitForSelector('#dlg .rstamp', { timeout: 9000 }); } catch (e) { problems.push(`${w} ${lang}: no result card`); continue; }
      await p.waitForTimeout(1200); n++;
      const r = await p.evaluate(() => {
        const out = [], s = document.querySelector('#dlg .rstamp'), sb = s.querySelector('b'), cs = getComputedStyle(s);
        const R = s.getBoundingClientRect(), cx = (R.left + R.right) / 2, cy = (R.top + R.bottom) / 2, rad = s.offsetWidth / 2 - parseFloat(cs.borderTopWidth) - 1;
        const rg = document.createRange(); rg.selectNodeContents(sb);
        // line boxes are measured unrotated (the stamp is turned as a whole, the circle does not change under rotation)
        const prev = s.style.transform; s.style.transform = 'none'; const R0 = s.getBoundingClientRect(), x0 = (R0.left + R0.right) / 2, y0 = (R0.top + R0.bottom) / 2;
        for (const q of rg.getClientRects()) { const ink = { l: q.left, r: q.right, t: q.top + q.height * .12, b: q.bottom - q.height * .12 };   // the font's line box carries leading above and below the ink
          for (const [x, y] of [[ink.l, ink.t], [ink.r, ink.t], [ink.l, ink.b], [ink.r, ink.b]]) { const dd = Math.hypot(x - x0, y - y0); if (dd > rad + .5) { out.push(`text outside the circle by ${(dd - rad).toFixed(1)} px (“${sb.textContent}”, ${getComputedStyle(sb).fontSize})`); break; } } }
        s.style.transform = prev;
        const near = (a, B, m) => a.left < B.right + m && a.right > B.left - m && a.top < B.bottom + m && a.bottom > B.top - m;
        for (const sel of ['#dlg .dx', '#dlg .coinpill']) document.querySelectorAll(sel).forEach(e => { const q = e.getBoundingClientRect(); if (q.width && near(R, q, 8)) out.push(`stamp within 8 px of ${e.className || e.tagName}`); });
        if (R.right > innerWidth || R.left < 0) out.push('stamp off screen');
        return out;
      });
      r.forEach(x => problems.push(`${w}×${h} ${lang}: ${x}`));
      if (SHOTS && (lang === 'ja' || ['de', 'ru', 'ar', 'hi'].includes(lang))) await p.screenshot({ path: path.join(SHOTS, `${w}-${lang}.png`) });
    }
    await ctx.close();
  }
  await b.close();
  console.log(`stamp: ${n} result cards checked, ${problems.length} problems`); problems.forEach(x => console.log('  ' + x));
  process.exit(problems.length ? 1 : 0);
})();
