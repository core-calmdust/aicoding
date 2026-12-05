#!/usr/bin/env node
/* にょろろんアナゴン — the play screen and the pause (2026-12-05): PC 1440×900 and an iPhone 13, ひる / よる → screenshots; checks that the
   pause blurs the room, Space / Esc resume, the header works while paused, and the browser's back leaves cleanly.
   node nobiru/tools/pauseshots.js <out dir> [--nocheck] */
'use strict';
const W = require('./pw.js'), fs = require('fs');
const OUT = process.argv[2] || '/tmp/nb-pause'; fs.mkdirSync(OUT, { recursive: true }); const CHECK = !process.argv.includes('--nocheck');
(async () => { const b = await W.browser(); const bad = [], ok = []; const chk = (c, m) => (c ? ok : bad).push(m);
  try { for (const phone of [false, true]) for (const tn of ['day', 'night']) {
    const tag = (phone ? 'iphone' : '1440x900') + '-' + tn;
    const ctx = await W.context(b, Object.assign(phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: 1440, height: 900 } }, { locale: 'ja-JP' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${tag}: JS ${e.message}`));
    await pg.addInitScript(t => { localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })); }, tn);
    await pg.goto(W.BASE + 'nobiru/?mock=1', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 });
    await pg.evaluate(() => NobiApp.play(2, 4)); await pg.waitForTimeout(1800);
    await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < 8; i++) B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); }); await pg.waitForTimeout(900);
    await pg.screenshot({ path: `${OUT}/${tag}-play.png` });
    if (phone) await pg.tap('#pPause'); else await pg.click('#pPause'); await pg.waitForTimeout(700);
    await pg.screenshot({ path: `${OUT}/${tag}-paused.png` });
    if (!CHECK) { await ctx.close(); continue; }
    const st = await pg.evaluate(() => ({ ov: !document.getElementById('pauseOv').hidden, blur: getComputedStyle(document.getElementById('pBoardWrap')).filter, t: document.getElementById('pTime').textContent }));
    chk(st.ov && /blur\((2\d|[3-9]\d)px\)/.test(st.blur), `${tag}: paused, the room blurred (${st.blur})`);
    await pg.waitForTimeout(1300); chk(await pg.evaluate(() => document.getElementById('pTime').textContent) === st.t, `${tag}: the clock stops`);
    const r0 = await pg.evaluate(() => NobiApp.board.state.path.length); await pg.keyboard.press('ArrowRight'); chk(await pg.evaluate(() => NobiApp.board.state.path.length) === r0, `${tag}: arrows do nothing while paused`);
    await pg.keyboard.press(' '); await pg.waitForTimeout(300); chk(await pg.evaluate(() => document.getElementById('pauseOv').hidden && !NobiApp.G.paused), `${tag}: Space resumes`);
    await pg.keyboard.press(' '); await pg.waitForTimeout(300); chk(await pg.evaluate(() => !document.getElementById('pauseOv').hidden), `${tag}: Space pauses`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); chk(await pg.evaluate(() => document.getElementById('pauseOv').hidden), `${tag}: Esc resumes (and does not leave)`);
    chk(await pg.evaluate(() => document.body.dataset.screen === 'play'), `${tag}: still on the play screen`);
    if (phone) await pg.tap('#pPause'); else await pg.click('#pPause'); await pg.waitForTimeout(400);
    if (!phone) { await pg.click('#btnSet'); await pg.waitForTimeout(500); chk(await pg.evaluate(() => !document.getElementById('mw').hidden), `${tag}: the header's ⚙ works while paused`); await pg.click('#sClose'); await pg.waitForTimeout(400); }
    const bx = await pg.$eval('#pauseGo', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }); chk(bx[1] >= 44, `${tag}: つづける ${bx.map(Math.round).join('×')}`);
    if (phone) await pg.tap('#pauseBack'); else await pg.click('#pauseBack'); await pg.waitForTimeout(900);
    chk(await pg.evaluate(() => document.body.dataset.screen !== 'play' && document.getElementById('pauseOv').hidden && !document.body.classList.contains('paused')), `${tag}: もどる leaves the stage, the pause is gone`);
    await pg.evaluate(() => NobiApp.play(2, 4)); await pg.waitForTimeout(1500); if (phone) await pg.tap('#pPause'); else await pg.click('#pPause'); await pg.waitForTimeout(400);
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(1200);
    chk(await pg.evaluate(() => document.body.dataset.screen !== 'play' && document.getElementById('pauseOv').hidden && !document.body.classList.contains('paused')), `${tag}: the browser's back leaves cleanly`);
    await ctx.close(); } } finally { await b.close(); }
  console.log(`pauseshots: ${ok.length} ok, ${bad.length} failed`); bad.forEach(x => console.log('  ✗ ' + x)); process.exit(bad.length ? 1 : 0);
})();
