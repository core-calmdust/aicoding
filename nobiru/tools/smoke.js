#!/usr/bin/env node
/* のびのびニョロロン — a quick look: home, a level, a stage half-filled, the clear card (PC and phone) → screenshots, page errors. */
'use strict';
const W = require('./pw.js'); const out = process.argv[2] || '/tmp/nobi/shots';
(async () => {
  const b = await W.browser(); let errs = 0;
  for (const [w, h, mob] of [[1366, 768, 0], [390, 844, 1]]) {
    const ctx = await W.context(b, { viewport: { width: w, height: h }, deviceScaleFactor: mob ? 3 : 1, hasTouch: !!mob, isMobile: !!mob });
    const pg = await ctx.newPage(); pg.on('pageerror', e => { errs++; console.log('ERR', e.message); }); pg.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
    await pg.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); });
    await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForTimeout(1500);
    // close the welcome gift / stamp if shown
    for (let i = 0; i < 3; i++) { const x = await pg.$('#mw:not([hidden]) #mX'); if (x) { await x.click(); await pg.waitForTimeout(300); } }
    await pg.screenshot({ path: `${out}/home-${w}.png` });
    await pg.evaluate(() => { const b = document.querySelector('#tabs button[data-t="stages"]'); b && b.click(); }); await pg.waitForTimeout(600);
    await pg.screenshot({ path: `${out}/stages-${w}.png` });
    await pg.goto(W.BASE + 'nobiru/?mock=1&stage=' + (process.argv[3] || '5-14')); await pg.waitForTimeout(1600);
    for (let i = 0; i < 3; i++) { const x = await pg.$('#mw:not([hidden]) #mX'); if (x) { await x.click(); await pg.waitForTimeout(300); } }
    // half the answer
    await pg.evaluate(async () => { const A = window.NobiApp, bd = A.board, P = bd.puzzle, E = A.E; const sol = P.sol; for (let i = 1; i < sol.length * .55; i++) { const h = bd.state.path[bd.state.path.length - 1]; if (bd.state.path.length > i) continue; bd.go(E.dirOf(P, h, sol[i])); await new Promise(r => setTimeout(r, 40)); } });
    await pg.waitForTimeout(700); await pg.screenshot({ path: `${out}/play-${w}.png` });
    await pg.evaluate(async () => { const A = window.NobiApp, bd = A.board, P = bd.puzzle, E = A.E; const sol = P.sol; for (let i = bd.state.path.length; i < sol.length; i++) { if (bd.state.path.length > i) continue; const h = bd.state.path[bd.state.path.length - 1]; bd.go(E.dirOf(P, h, sol[i])); await new Promise(r => setTimeout(r, 30)); } });
    await pg.waitForTimeout(450); await pg.screenshot({ path: `${out}/win-${w}.png` });
    await pg.waitForTimeout(1800); await pg.screenshot({ path: `${out}/clear-${w}.png` });
    await ctx.close();
  }
  await b.close(); console.log('errors', errs);
})();
