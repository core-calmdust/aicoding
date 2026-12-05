#!/usr/bin/env node
/* にょろろんアナゴン — the pixel aquarium, played by hand (2026-12-05): on an iPhone 13 (390×844 and held sideways 667×375, real touch
   drags through CDP) and on PC 1440×900 (a mouse drag), in both looks: a stage is filled by dragging from the face, the clear card comes,
   the top bar's ‹ goes home in one tap; on PC the shared header stays over the play screen and its ⚙ opens the settings; the settings'
   aquarium time switches the look at once; the rule course opens and its buttons answer taps. Exit 1 on a failure. */
'use strict';
const W = require('./pw.js');
const CASES = [[390, 844, 'day'], [667, 375, 'night'], [1440, 900, 'day'], [1440, 900, 'night']];
(async () => {
  const b = await W.browser(); const bad = [], ok = []; const chk = (c, m) => (c ? ok : bad).push(m);
  try {
    for (const [w, h, tn] of CASES) {
      const phone = w < 900, tag = `${w}×${h} ${tn}`;
      const ctx = await W.context(b, Object.assign(phone ? Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h }, screen: { width: w, height: h } }) : { viewport: { width: w, height: h } }, { locale: 'ja-JP' }));
      const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${tag}: JS ${e.message}`));
      await pg.addInitScript(t => { localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })); }, tn);
      await pg.goto(W.BASE + 'nobiru/?mock=1&stage=1-3', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1500);
      chk(await pg.evaluate(t => document.body.dataset.aq === t, tn), `${tag}: the look is ${tn}`);
      // the cells of the answer, in page coordinates
      const pts = await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(), E = NobiApp.E;
        const cells = [P.start]; for (let i = 1; i < P.sol.length; i++) cells.push(P.sol[i]);
        return cells.map(c => [r.left + m.x0 + (c % P.w + .5) * m.cs, r.top + m.y0 + (Math.floor(c / P.w) + .5) * m.cs]); });
      const path = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 6; k++) path.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 6, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 6]); path.push(pts[pts.length - 1]);
      if (phone) { const cdp = await ctx.newCDPSession(pg); const tp = ([x, y]) => [{ x, y, id: 1 }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(path[0]) });
        for (const p of path.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(p) }); await pg.waitForTimeout(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      else { await pg.mouse.move(...path[0]); await pg.mouse.down(); for (const p of path.slice(1)) { await pg.mouse.move(...p); await pg.waitForTimeout(12); } await pg.mouse.up(); }
      const cleared = await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).then(() => true, () => false);
      chk(cleared, `${tag}: a drag fills the room and the clear card comes`);
      await pg.waitForTimeout(1200);
      if (!phone) {
        chk(await pg.evaluate(() => { const h = document.querySelector('header.top'); const r = h && h.getBoundingClientRect(); return !!(h && h.offsetParent && r.top <= 1 && r.height > 30); }), `${tag}: the shared header stays at the top over the play screen`);
        await pg.click('#btnSet'); await pg.waitForTimeout(500); chk(await pg.evaluate(() => !document.getElementById('mw').hidden), `${tag}: ⚙ opens the settings during play`);
        await pg.click('#sClose'); await pg.waitForTimeout(400);
      }
      // ‹ in one tap → home
      if (phone) await pg.tap('#pBack'); else await pg.click('#pBack'); await pg.waitForTimeout(800);
      chk(await pg.evaluate(() => document.body.dataset.screen === 'home'), `${tag}: ‹ after the clear goes home in one tap`);
      chk(await pg.evaluate(() => { const h = document.querySelector('header.top'); return !!(h && h.offsetParent && h.getBoundingClientRect().top <= 1 && parseFloat(getComputedStyle(document.querySelector('#logo span')).fontSize) >= 16 || innerWidth < 1000); }), `${tag}: the header is on the home, its title at full size`);
      // the settings: the aquarium's time switches the look
      if (phone) await pg.tap('#btnSet'); else await pg.click('#btnSet'); await pg.waitForTimeout(500);
      const other = tn === 'day' ? 'night' : 'day';
      const sel = `.aqseg button[data-m="${other}"]`; const bx = await pg.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
      chk(bx[0] >= 44 && bx[1] >= 44, `${tag}: the aquarium-time buttons are ≥44 px (${bx.map(Math.round).join('×')})`);
      if (phone) await pg.tap(sel); else await pg.click(sel); await pg.waitForTimeout(400);
      chk(await pg.evaluate(t => document.body.dataset.aq === t && localStorage.getItem('aicoding-nobiru-aq') === t, other), `${tag}: ひる/よる switches at once and is kept`);
      if (phone) await pg.tap('#sClose'); else await pg.click('#sClose'); await pg.waitForTimeout(400);
      // the rule course opens and its next button answers
      if (phone) await pg.tap('#btnHelp'); else await pg.click('#btnHelp'); await pg.waitForTimeout(900);
      const rw = await pg.evaluate(() => !document.getElementById('rulesWrap').hidden); chk(rw, `${tag}: the rule course opens`);
      if (rw) { const nx = await pg.$('.hfr-nav button.go:not([hidden])'); if (nx) { const before = await pg.evaluate(() => document.getElementById('rulesBody').innerText.slice(0, 80)); if (phone) await nx.tap(); else await nx.click(); await pg.waitForTimeout(700);
          const after = await pg.evaluate(() => document.getElementById('rulesBody').innerText.slice(0, 80)); chk(after !== before, `${tag}: the rule course's next button answers a tap`); }
        await pg.screenshot({ path: `/tmp/nobi-aq-rules-${w}-${tn}.png` }); }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(`aqcheck: ${ok.length} ok, ${bad.length} failed`); bad.forEach(x => console.log('  ✗ ' + x)); process.exit(bad.length ? 1 : 0);
})();
