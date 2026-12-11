// node hanafuda/tools/atlas-lv-check.js [atlasURL] [shotDir] : 大百科 — the 花札 card opens the 2D game (it has no level picker of its own:
// the level is chosen in the 2D game), and picking a level in a card's level sheet keeps the card open (the 2026-12-05 fix, checked on reversi).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8731/atlas/index.html', OUT = process.argv[3] || '/tmp/hf/shots';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 900, n: 'pc' }, { width: 390, height: 844, n: 'sp' }]) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'ja-JP', deviceScaleFactor: vp.n === 'sp' ? 2 : 1, hasTouch: vp.n === 'sp', isMobile: vp.n === 'sp' });
    await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const calm = async () => { for (let i = 0; i < 6; i++) { const bt = await p.$('.wpop button.go, .wpop .btn, .lbpop button, .welcome button'); if (!bt) break; try { await bt.click({ timeout: 2000 }); } catch (e) {} await p.waitForTimeout(800); } await p.keyboard.press('Escape').catch(() => {}); };
    let first = true;
    const open = async id => { await p.goto(BASE + '#games/' + id, { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(8000);
      if (first) { first = false;   // the first visit's welcome (login bonus): take it, then load the card again
        for (let i = 0; i < 4; i++) { const has = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(x => x.offsetParent && /受け取る|Collect|OK|閉じる/.test(x.textContent) && x.closest('[class*=pop], [class*=wel], [role=dialog]')); if (x) x.click(); return !!x; }); if (!has) break; await p.waitForTimeout(1500); }
        await p.reload({ waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(8000); }
      else { await p.reload({ waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(8000); } };   // (a hash change alone does not switch the card)
    const bvOpen = () => p.evaluate(() => { const v = document.querySelector('#bv'); return !!(v && v.classList.contains('on')); });
    // reversi: pick a level in the sheet → the card stays
    await open('reversi'); ok(await bvOpen(), `${vp.n}: reversi card open`);
    const pk = await p.evaluate(() => { const x = document.querySelector('#bvLv + .lvpick'); return !!(x && x.offsetParent); }); ok(pk, `${vp.n}: level picker`);
    if (pk) { await p.evaluate(() => document.querySelector('#bvLv + .lvpick').click()); await p.waitForTimeout(700); ok(!!(await p.$('.lvsheet.on')), `${vp.n}: level sheet open`);
      await p.screenshot({ path: `${OUT}/atlas-${vp.n}-lvsheet.png`, timeout: 150000 });
      await p.evaluate(() => { const bs = [...document.querySelectorAll('.lvsheet [data-v]')].filter(x => +x.dataset.v > 0); bs[Math.min(3, bs.length - 1)].click(); }); await p.waitForTimeout(1500);
      const v = await p.evaluate(() => document.querySelector('#bvLv').value);
      ok(await bvOpen() && !(await p.$('.lvsheet')), `${vp.n}: after picking Lv.${v} the card is still open (not back to the list)`);
      await p.screenshot({ path: `${OUT}/atlas-${vp.n}-picked.png`, timeout: 150000 }); }
    // 花札: Play opens the 2D game
    await open('hanafuda'); ok(await bvOpen() && await p.evaluate(() => [...document.querySelectorAll('#bv a.btn.big')].some(x => x.offsetParent && /hanafuda/.test(x.getAttribute('href')))), `${vp.n}: hanafuda card open`);
    await p.screenshot({ path: `${OUT}/atlas-${vp.n}-hanafuda.png`, timeout: 150000 });
    await p.evaluate(() => { const x = [...document.querySelectorAll('#bv a.btn.big')].find(x => x.offsetParent); x && x.click(); });
    for (let i = 0; i < 40 && !/\/hanafuda\//.test(p.url()); i++) await p.waitForTimeout(1000);
    await p.waitForTimeout(3000);
    ok(/\/hanafuda\//.test(p.url()), `${vp.n}: Play → ${p.url()}`);
    ok(await p.evaluate(() => !!document.querySelector('#btnNew')), `${vp.n}: the 2D game is up`);
    ok(!errs.length, `${vp.n}: no page errors ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
})();
