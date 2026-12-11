// node hanafuda/tools/lv-check.js [baseURL] [shotDir] : the 2026-12-05 AI ladder (Lv.1–9) in the 2D game —
// the move of saved data from the old Lv.1–20 (chosen level, a match in progress, the record, the rated history; once only),
// the level picker (max, description in each language) and a match started at a chosen level that the AI plays.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8731/card/hanafuda/', OUT = process.argv[3] || '/tmp/hf/shots';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 900, n: 'pc' }, { width: 390, height: 844, n: 'sp' }]) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.n === 'sp' ? 2 : 1 });
    await ctx.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + 'cards.js', { waitUntil: 'domcontentloaded' });
    // the old data: Lv.20 chosen, records against Lv.20 / Lv.10 / rated Lv.14, a 花合わせ record, a rated history entry at Lv.14
    await p.evaluate(() => {
      localStorage.clear(); localStorage.setItem('aicoding-hanafuda-tut', 'seen');
      localStorage.setItem('aicoding-hanafuda', JSON.stringify({ set: { mode: 'ai', lv: 20, preset: 'nintendo', opts: {}, back: 'black', table: 'indigo', coach: 1, sound: false, game: 'koikoi' } }));
      localStorage.setItem('atlas-rec-hanafuda', JSON.stringify([{ t: 1, mode: 'ai', res: 'w', side: 0, opp: 'AI Lv.20', key: 'ai:20', n: 12, v: 'koikoi' }, { t: 2, mode: 'ai', res: 'l', side: 0, opp: 'AI Lv.10', key: 'ai:10', n: 6 },
        { t: 3, mode: 'rated', res: 'w', side: 0, opp: 'AI Lv.14', key: 'rated:14', n: 6, v: 'koikoi' }, { t: 4, mode: 'ai', res: 'w', side: 0, opp: 'AI Lv.5', key: 'hana:5', n: 6, v: 'hana' }]));
      localStorage.setItem('aicoding-hanafuda-rated', JSON.stringify({ r: 1000, n: 1, w: 1, l: 0, d: 0, hist: [{ id: 'x', t: 3, lv: 14, or: 1340, s: 1, d: 20, r: 1000 }] }));
    });
    await p.goto(BASE + '?lang=ja', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const get = () => p.evaluate(() => ({ D: JSON.parse(localStorage.getItem('aicoding-hanafuda')), rec: JSON.parse(localStorage.getItem('atlas-rec-hanafuda')), rt: JSON.parse(localStorage.getItem('aicoding-hanafuda-rated')) }));
    let g = await get();
    ok(g.D.lvV === 2 && g.D.set.lv === 9, `${vp.n}: chosen Lv.20 → Lv.${g.D.set.lv}`);
    ok(g.rec.map(x => x.key).join() === 'ai:9,ai:6,rated:8,hana:5' && g.rec[0].opp === 'AI Lv.9', `${vp.n}: record keys ${g.rec.map(x => x.key).join()}`);
    ok(g.rt.hist[0].lv === 8 && g.rt.lvV === 2 && g.rt.r === 1000, `${vp.n}: rated history Lv.14 → Lv.${g.rt.hist[0].lv}, R kept`);
    ok(g.D.m && g.D.m.lv === 9, `${vp.n}: the first match is at Lv.${g.D.m && g.D.m.lv}`);
    // once only: a reload does not move the levels again
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2000); g = await get();
    ok(g.D.set.lv === 9 && g.rec[0].key === 'ai:9' && g.rt.hist[0].lv === 8, `${vp.n}: reload keeps Lv.9 / ai:9 / rated Lv.8`);
    // a match in progress saved by the old version (no lvV) at Lv.14 → Lv.8
    await p.evaluate(() => { const D = JSON.parse(localStorage.getItem('aicoding-hanafuda')); delete D.lvV; D.m.lv = 14; D.set.lv = 14; localStorage.setItem('aicoding-hanafuda', JSON.stringify(D)); localStorage.setItem('atlas-rec-hanafuda', '[]'); });
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2000); g = await get();
    ok(g.D.m.lv === 8 && g.D.set.lv === 8, `${vp.n}: match in progress Lv.14 → Lv.${g.D.m.lv}`);
    ok(await p.evaluate(() => /Lv\.8/.test(document.body.textContent)), `${vp.n}: the page shows Lv.8`);
    // the picker: max 9, description per band, start at Lv.2, the AI moves
    for (const lang of ['ja', 'de', 'ar']) {
      await p.goto(BASE + '?lang=' + lang, { waitUntil: 'load' }); await p.waitForTimeout(1500);
      await p.click('#btnNew'); await p.waitForTimeout(500);
      const sl = await p.evaluate(() => { const r = document.querySelector('#ngLv'); return r && { max: r.max, v: r.value, d: document.querySelector('#ngLvD').textContent }; });
      ok(sl && sl.max === '9' && sl.d.length > 10, `${vp.n} ${lang}: slider max ${sl && sl.max}, «${sl && sl.d}»`);
      const setLv = n => p.evaluate(n => { const r = document.querySelector('#ngLv'); r.value = n; r.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('#ngLvD').textContent; }, n);
      const d9 = await setLv(9), d7 = await setLv(7);
      await setLv(2);
      const d2 = await p.evaluate(() => [document.querySelector('#ngLvB').textContent, document.querySelector('#ngLvD').textContent]);
      ok(d2[0] === 'Lv.2' && d2[1] !== d9 && d9 !== d7 && d7 !== d2[1], `${vp.n} ${lang}: Lv.2 «${d2[1]}»`);
      await p.evaluate(() => document.querySelector('#ngLvD').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
      ok(await p.evaluate(() => { const d = document.querySelector('#ngLvD'), r = d.getBoundingClientRect(); return d.scrollWidth <= d.clientWidth + 1 && r.right <= innerWidth && r.left >= 0; }), `${vp.n} ${lang}: the description fits`);
      await p.screenshot({ path: `${OUT}/hf-lv-${vp.n}-${lang}.png`, timeout: 90000 });
      if (lang !== 'ja') { await p.click('#btnNewClose'); await p.waitForTimeout(300); continue; }
      await p.click('#btnStart'); await p.waitForTimeout(1500);
      g = await get(); ok(g.D.m.lv === 2 && g.D.set.lv === 2, `${vp.n}: match started at Lv.${g.D.m.lv}`);
      // play until the AI has played a card (or the month ends)
      let cpu = false;
      for (let i = 0; i < 40 && !cpu; i++) {
        const can = await p.$('#field .hf.pickable') || await p.$('#myHand .hf.can'); if (can) { try { await can.click({ timeout: 2000 }); } catch (e) {} }
        await p.waitForTimeout(1200);
        cpu = await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('aicoding-hanafuda')).m; return !!(m && m.s && m.s.log.some(x => x.p === 1)); });
      }
      ok(cpu, `${vp.n}: the Lv.2 AI played`);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${vp.n}: no sideways overflow`);
      await p.screenshot({ path: `${OUT}/hf-lv-${vp.n}-play.png`, timeout: 90000 });
    }
    ok(!errs.length, `${vp.n}: no page errors ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(fail ? fail + ' FAILED' : 'all ok'); process.exit(fail ? 1 : 0);
})();
