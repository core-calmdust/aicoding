#!/usr/bin/env node
/* にょろろんアナゴン — phones: play / clear / pause at 390×844, 375×667, 430×932 in ひる・よる → screenshots and the board's share of the
   screen (its frame's area ÷ the viewport's, and its width ÷ the viewport's). node nobiru/tools/phoneshots.js <out dir> */
'use strict';
const W = require('./pw.js'), fs = require('fs');
const OUT = process.argv[2] || '/tmp/nb-phone'; fs.mkdirSync(OUT, { recursive: true });
const SZ = [[390, 844], [375, 667], [430, 932], [1440, 900]], day = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
(async () => { const b = await W.browser(); const rows = [];
  try { for (const [w, h] of SZ) for (const tn of ['day', 'night']) {
    const pc = w > 999; const ctx = await W.context(b, pc ? { viewport: { width: w, height: h }, locale: 'ja-JP' } : Object.assign({}, W.devices['iPhone 13'], { viewport: { width: w, height: h }, screen: { width: w, height: h }, locale: 'ja-JP' })); const pg = await ctx.newPage();
    await pg.addInitScript(([t, d]) => { localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: d, n: 1 } })); }, [tn, day]);
    await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });
    await pg.evaluate(() => NobiApp.play(2, 16)); await pg.waitForTimeout(1800);
    await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < 6; i++) B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); }); await pg.waitForTimeout(900);
    const m = await pg.evaluate(() => { const B = NobiApp.board, m = B.metrics, P = B.puzzle, r = document.getElementById('pBoardWrap').getBoundingClientRect(), k = m.cs / 16;
      const fw = P.w * m.cs + 14 * k, fh = P.h * m.cs + 17 * k; return { cell: +m.cs.toFixed(1), fw: Math.round(fw), fh: Math.round(fh), area: +(fw * fh / (innerWidth * innerHeight) * 100).toFixed(1), wide: +(fw / innerWidth * 100).toFixed(1),
        bar: Math.round(document.querySelector('.pbar').getBoundingClientRect().height), band: Math.round(document.querySelector('.pctl').getBoundingClientRect().height) }; });
    rows.push(Object.assign({ size: `${w}×${h}`, tone: tn }, m));
    await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-play.png` });
    await (pc ? pg.click('#pPause') : pg.tap('#pPause')); await pg.waitForTimeout(600); await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-pause.png` }); await (pc ? pg.click('#pauseGo') : pg.tap('#pauseGo')); await pg.waitForTimeout(400);
    await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
    await pg.waitForTimeout(2600); await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-clear.png` }); await ctx.close(); } } finally { await b.close(); }
  console.table(rows); fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(rows, null, 1)); })();
