// runs the play-along tutorial to the end in the browser: node bridge/tools/tut-run.js lang w h phone outdir
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const [lang, w, h, phone, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!+phone, isMobile: !!+phone });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:8805/card/bridge/?lang=${lang}`, { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.BrTut, null, { timeout: 120000 }); await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.clear()); await p.goto(`http://localhost:8805/card/bridge/?lang=${lang}`, { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.BrTut, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.click('#toGo');
  const issues = [];
  let last = -1, n = 0;
  for (let i = 0; i < 900 && n < 60; i++) {
    const st = await p.evaluate(() => { const T = window.BrTut, st = T.step(); if (!T.on()) return { done: 1 }; return { id: st.id, k: st.k, idx: T.STEPS.indexOf(st), act: !!(st && window.BrApp.S && st.when(window.BrApp.S)) }; });
    if (st.done) break;
    if (st.act && st.idx !== last) {
      last = st.idx; n++;
      await p.waitForTimeout(1700);   // after the box's slide-in (place() runs again at 380 / 800 / 1400 ms)
      // checks: the bubble on screen, rings not covered by the bubble, no missing text keys
      const chk = await p.evaluate(() => {
        const box = document.querySelector('.tut-box').getBoundingClientRect(), W = innerWidth, H = innerHeight;
        const rings = [...document.querySelectorAll('.tut-ring')].map(e => e.getBoundingClientRect());
        const over = rings.filter(r => Math.min(box.right, r.right) - Math.max(box.left, r.left) > 6 && Math.min(box.bottom, r.bottom) - Math.max(box.top, r.top) > 6).length;
        const txt = document.querySelector('.tut-box').innerText;
        return { off: box.left < 0 || box.top < 0 || box.right > W + 1 || box.bottom > H + 1, over, miss: /\btu\.[a-z0-9]+\.[tb]\b|tu\.[a-zA-Z]+/.test(txt) };
      });
      if (chk.off || chk.over || chk.miss) issues.push(st.id + ':' + JSON.stringify(chk));
      if (out) await p.screenshot({ path: `${out}/${String(st.idx).padStart(2, '0')}-${st.id}.png` });
      if (st.k === 'info') await p.click('#tuNext');
      else if (st.k === 'quiz') {   // a wrong answer first (the bubble must explain), then the right one, then Next
        const q = await p.evaluate(i => window.BrTut.STEPS[i].q, st.idx);
        const wrong = q.opts.find(c => c !== q.ans);
        await p.click(`[data-qc="${wrong}"]`); await p.waitForTimeout(300);
        if (!(await p.evaluate(() => !!document.querySelector('.tq-fb.ng')))) issues.push(st.id + ':no-ng-feedback');
        await p.click(`[data-qc="${q.ans}"]`); await p.waitForTimeout(300);
        if (!(await p.evaluate(() => !!document.querySelector('.tq-fb.ok')))) issues.push(st.id + ':no-ok-feedback');
        if (out) await p.screenshot({ path: `${out}/${String(st.idx).padStart(2, '0')}-${st.id}-ok.png` });
        await p.click('#tuNext');
      }
      else if (st.k === 'call') { await p.evaluate(() => { const A = window.BrApp, c = window.BrTut.want()[0]; A.U.bidSel = c; A.render(); }); await p.click('#abBid'); }
      else if (st.k === 'play') { await p.evaluate(() => { const A = window.BrApp, S = A.S, c = window.BrTut.want()[0]; A.U.sel = c; A.render(); }); await p.evaluate(() => { const S = window.BrApp.S; const c = window.BrTut.want()[0]; document.querySelector('#abPlay').click(); }); }
    }
    await p.waitForTimeout(150);
  }
  const fin = await p.evaluate(() => ({ on: window.BrTut.on(), won: window.BrApp.S && window.BrApp.S.won }));
  console.log(lang, w + 'x' + h, 'steps', n, 'issues', issues.length ? issues.join(' ') : 'none', 'errors', errs.join(' | ') || 'none', JSON.stringify(fin));
  await b.close();
})();
