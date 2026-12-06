#!/usr/bin/env node
/* すうじループ — 結果のシェア (2026-12-07 ユーザー「共有ボタンが欲しい」; shared/sharecard.js).
   node slither/tools/share.js [baseURL] [--shots dir]
   On an iPhone-like page (390×844, touch) and a PC (1366×768): today's ふつう solved with real taps → the clear card has the share
   button (44 px or more) and its buttons keep their arrangement → the sheet opens with the 1200×630 card, the social sites (44 px or more)
   and its buttons; the text is the Wordle-like line (title, date, tier, time, stars — none of the answer) with the link; × closes it.
   Home: the solved card of today's puzzles has a share button that opens the same sheet. A stage and a variant share too.
   14 languages: the sheet's words in each, Arabic right to left. No page errors. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
(async () => {
  const b = await chromium.launch();
  for (const [name, phone] of [['iPhone', true], ['PC', false]]) {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => { if (!/Cloudflare Turnstile/.test(e.message)) errs.push(e.message); });   // (Turnstile's own messages off its domain: not the page's)
    await p.addInitScript(t => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja');
      localStorage.setItem('aicoding-slither', JSON.stringify({ gift: 1, migSeen: 1, login: { last: t, n: 1 }, auto: false, seenRule: { c: 1, t: 1 }, name: 'るーぷ' })); }, today);
    await p.goto(base + 'slither/?nofreeze&mock=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const tap = async (x, y) => { if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
    const tapSel = async s => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, s); if (r) await tap(r[0], r[1]); return !!r; };
    for (let i = 0; i < 3; i++) if (await p.evaluate(() => !document.getElementById('mw').hidden)) { await tapSel('#mX'); await p.waitForTimeout(400); }
    const solve = async () => { const es = await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), r = []; sol.forEach((v, e) => { if (v === 1) r.push(B.edgeXY(e)); }); return r; }); for (const [x, y] of es) { await tap(x, y); await p.waitForTimeout(35); } await p.waitForSelector('#clearOv.on', { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(900); };
    const sheet = async tag => {
      await p.waitForSelector('.scov.on .scimg img', { timeout: 8000 }).catch(() => {});
      const s = await p.evaluate(() => { const ov = document.querySelector('.scov.on'); if (!ov) return null; const im = ov.querySelector('.scimg img'), x = document.querySelector('.scov.on .scsn[data-s="x"]');
        return { img: im ? [im.naturalWidth, im.naturalHeight] : null, sns: [...ov.querySelectorAll('.scsn')].map(a => Math.round(a.getBoundingClientRect().width)), btns: [...ov.querySelectorAll('.sca button')].map(b => [b.dataset.k, Math.round(b.getBoundingClientRect().height)]), close: Math.round(ov.querySelector('.scx').getBoundingClientRect().width), xtext: x ? decodeURIComponent((x.href.match(/text=([^&]*)/) || [])[1] || '') : '' }; });
      ok(s && s.img && s.img[0] === 1200 && s.img[1] === 630, `${name} ${tag}: the sheet shows the 1200×630 card (${JSON.stringify(s && s.img)})`);
      ok(s && s.sns.length >= 5 && s.sns.every(w => w >= 44), `${name} ${tag}: the social sites, 44 px or more (${s && s.sns})`);
      ok(s && s.btns.some(b => b[0] === 'save') && s.btns.some(b => b[0] === 'copyT') && s.btns.every(b => b[1] >= 44) && s.close >= 44, `${name} ${tag}: save · copy text, 44 px or more (${JSON.stringify(s && s.btns)})`);
      if (shots) await p.screenshot({ path: path.join(shots, `${name}-${tag}-sheet.png`) });
      await tapSel('.scov.on .scx'); await p.waitForTimeout(400); ok(!(await p.evaluate(() => !!document.querySelector('.scov.on'))), `${name} ${tag}: × closes the sheet`);
      return s;
    };
    // today's ふつう
    await tapSel('#tabs button[data-t="daily"]'); await p.waitForTimeout(400); await tapSel('#dailyP .dcard[data-k="m"]'); await p.waitForTimeout(1000); await solve();
    const card = await p.evaluate(() => { const sb = document.querySelector('#clearOv .cshr .scbtn'), bs = [...document.querySelectorAll('#clearOv .cact .btn')].map(b => b.getBoundingClientRect()); const r = sb && sb.getBoundingClientRect(), e = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      // the buttons keep the arrangement they have without the share row (widths, and their places relative to the first)
      const lay = () => { const q = [...document.querySelectorAll('#clearOv .cact .btn')].map(b => b.getBoundingClientRect()); return q.map(x => [Math.round(x.width), Math.round(x.left - q[0].left), Math.round(x.top - q[0].top)].join(',')).join(' '); };
      const withS = lay(), row = sb.parentNode; row.style.display = 'none'; const without = lay(); row.style.display = '';
      return { h: r ? Math.round(r.height) : 0, top: !!(e && sb.contains(e)), row: withS === without, n: bs.length, lay: withS }; });
    ok(card.h >= 44 && card.top, `${name}: the clear card's share button (${card.h} px, on top: ${card.top})`);
    ok(card.row, `${name}: the clear card's buttons keep their arrangement (${card.lay})`);
    if (shots) await p.screenshot({ path: path.join(shots, `${name}-clear.png`) });
    await tapSel('#clearOv .cshr .scbtn'); const s1 = await sheet('daily');
    const md = (() => { const [, m, d] = today.split('-'); return (+m) + '/' + (+d); })();
    ok(s1 && s1.xtext.startsWith('すうじループ ' + md + ' ふつう ⏱') && /★/.test(s1.xtext) && !/[0-3.]{8}/.test(s1.xtext), `${name}: the daily line gives nothing away (${s1 && s1.xtext})`);
    // home: the solved card's share button
    await p.evaluate(() => { SlitherApp.closeClear(); SlitherApp.show('home'); }); await p.waitForTimeout(300); await tapSel('#tabs button[data-t="daily"]'); await p.waitForTimeout(500);
    const hb = await p.evaluate(() => { const e = document.querySelector('#dailyP .dshr[data-k="m"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), !!document.querySelector('#dailyP .dshr[data-k="e"]')]; });
    ok(hb && hb[0] >= 44 && hb[1] >= 44 && !hb[2], `${name}: home — the solved card has a share button (44 px), the unsolved one none (${JSON.stringify(hb)})`);
    if (shots) await p.screenshot({ path: path.join(shots, `${name}-home.png`) });
    await tapSel('#dailyP .dshr[data-k="m"]'); ok(await p.evaluate(() => document.body.dataset.screen === 'home'), `${name}: the home share button does not open the puzzle`); await sheet('home');
    // a stage and a variant
    await p.evaluate(() => SlitherApp.play(2, 0)); await p.waitForTimeout(900); await solve(); await tapSel('#clearOv .cshr .scbtn'); const s2 = await sheet('stage');
    ok(s2 && /^すうじループ LEVEL 3-1 ⏱/.test(s2.xtext), `${name}: the stage line (${s2 && s2.xtext})`);
    await p.evaluate(() => { SlitherApp.closeClear(); return SlitherApp.playVar('time', 0); }); await p.waitForTimeout(1000); await solve(); await tapSel('#clearOv .cshr .scbtn'); const s3 = await sheet('variant');
    ok(s3 && /^すうじループ タイムアタック 1 ⏱/.test(s3.xtext), `${name}: the variant line (${s3 && s3.xtext})`);
    // 14 languages (the sheet's words; Arabic right to left)
    if (phone) for (const lg of ['en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar']) {
      const r = await p.evaluate(lg => { const X = ShareCard.TX[lg]; return !!(X && X.h && X.share && X.save && X.copyT && X.btn); }, lg); ok(r, `${name}: the sheet's words in ${lg}`);
    }
    await p.evaluate(() => { localStorage.setItem('aicoding-lang', 'ar'); }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    for (let i = 0; i < 3; i++) if (await p.evaluate(() => !document.getElementById('mw').hidden)) { await tapSel('#mX'); await p.waitForTimeout(400); }
    await p.evaluate(() => SlitherApp.play(2, 0)); await p.waitForTimeout(900); await solve(); await tapSel('#clearOv .cshr .scbtn');
    await p.waitForSelector('.scov.on .scimg img', { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => { const o = document.querySelector('.scov.on'); return !!o && o.dir === 'rtl' && /مشاركة|شارك/.test(o.textContent); }), `${name}: Arabic sheet, right to left`);
    if (shots && phone) await p.screenshot({ path: path.join(shots, `${name}-ar-sheet.png`) });
    ok(!errs.length, `${name}: no page errors (${errs.slice(0, 2).join(' / ')})`);
    await ctx.close();
  }
  await b.close();
  console.log(`share.js: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
