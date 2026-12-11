#!/usr/bin/env node
/* すうじループ — back buttons, history and every button answering (iPhone-like: 390×844, deviceScaleFactor 3, touch).
   node slither/tools/nav.js [baseURL]
   1 home → level → stage; the screen's ‹ buttons (play → level → home) and the browser back (play → level → home)
   2 today's puzzle → ‹ → home; again → browser back → home
   3 a stage half marked → back → the same stage again: the marks are back; cleared → gone
   4 the clear card → Next → back → the level (the next stage replaced the entry)
   5 a dialog: back closes it and the screen stays; its × closes it
   6 the edge swipe on a stage → the level; a short one springs back
   7 a drag that starts on the board's left column of points is never taken for the swipe
   8 every visible button on home (each tab), level and play: tap it → something answers (screen, dialog, tab, class or marks
     change), then back to where we were. A button that does nothing is reported.
   9 the clear card shows, and the top bar’s ‹ works while it is up (a stage, today’s puzzle)
   10 the rules course step by step with real taps (the example stopped by a tap, the answer tapped edge by edge) */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
  await p.addInitScript(() => { window.__mut = 0; addEventListener('DOMContentLoaded', () => new MutationObserver(m => { window.__mut += m.filter(r => !(r.target.closest ? r.target.closest('#pTime') : r.target.parentElement && r.target.parentElement.closest('#pTime'))).length; }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })); });
  await p.addInitScript(t => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja');
    localStorage.setItem('aicoding-slither', JSON.stringify({ gift: 1, migSeen: 1, login: { last: t, n: 1 }, auto: false, seenRule: { c: 1, t: 1 }, name: 'nav' })); }, today);
  await p.goto(base + 'slither/?mock=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  const scr = () => p.evaluate(() => document.body.dataset.screen), wait = ms => p.waitForTimeout(ms);
  const back = async () => { await p.evaluate(() => history.back()); await wait(500); };
  const closeDlg = () => p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) document.getElementById('mX').click(); });
  const lv0 = async () => { await p.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); if (t && !t.classList.contains('on')) t.click(); }); await wait(350);
    await p.evaluate(() => { const c = document.querySelector('#sgBar button[data-sg="p"]'); if (c && !c.classList.contains('on')) c.click(); }); await wait(250);
    await p.tap('#lvGrid .lv[data-l="0"]'); await wait(500); };
  await closeDlg(); await wait(300);
  // 1
  await lv0(); ok(await scr() === 'level', '1 the level opens');
  await p.tap('#stGrid .stt[data-s="1"]'); await wait(700); ok(await scr() === 'play', '1 the stage opens');
  await p.tap('#pBack'); await wait(600); ok(await scr() === 'level', '1 ‹ on the stage → the level');
  await p.tap('#lvBack'); await wait(600); ok(await scr() === 'home', '1 ‹ on the level → home');
  await lv0(); await p.tap('#stGrid .stt[data-s="1"]'); await wait(700);
  await back(); ok(await scr() === 'level', '1 browser back → the level'); await back(); ok(await scr() === 'home', '1 browser back → home');
  // 2
  await p.tap('#tabs button[data-t="daily"]'); await wait(400); await p.tap('#dailyP .dcard[data-k="e"]'); await wait(700); ok(await scr() === 'play', '2 today’s puzzle');
  await p.tap('#pBack'); await wait(600); ok(await scr() === 'home', '2 ‹ → home');
  await p.tap('#dailyP .dcard[data-k="m"]'); await wait(700); await back(); ok(await scr() === 'home', '2 browser back → home');
  // 3
  await lv0(); await p.tap('#stGrid .stt[data-s="1"]'); await wait(800);
  const n2 = await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v && es.length < 3) es.push(e); }); B.set(es.map(e => [e, 1])); SlitherApp.ensureBoard(); return B.marks.filter(v => v === 1).length; });
  await p.evaluate(() => { document.getElementById('cUndo').disabled = false; }); // keep state in DB.cur via onMove
  ok(n2 === 3, '3 three lines marked');
  await back(); ok(await scr() === 'level', '3 back → the level');
  await p.tap('#stGrid .stt[data-s="1"]'); await wait(900);
  ok(await p.evaluate(() => SlitherApp.board.marks.filter(v => v === 1).length) === 3, '3 the marks are back');
  // 4 finish, Next, back
  await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); B.set(es.map(e => [e, 1])); });
  await p.waitForSelector('#clearOv.on', { timeout: 6000 }).catch(() => {}); await wait(500);
  ok(await p.evaluate(() => !JSON.parse(localStorage.getItem('aicoding-slither')).cur), '3 the kept marks are gone after the clear');
  await p.tap('#cNext'); await wait(900);
  ok(await p.evaluate(() => SlitherApp.G && SlitherApp.G.s) === 2, '4 Next → stage 3'); await back(); ok(await scr() === 'level', '4 back → the level');
  // 4b paused, then back (the browser's, or the veil's own ‹): the level, and the veil is gone from the next stage (2026-12-04 レビュー)
  await p.tap('#stGrid .stt[data-s="0"]'); await wait(800); await p.tap('#pPause'); await wait(300);
  // (2026-12-05 shared/pauseveil.js: the browser's back while paused closes the veil first — one more back leaves)
  await back(); ok(await scr() === 'play' && await p.evaluate(() => document.getElementById('pauseOv').hidden), '4b paused + back → the veil closes, the stage stays');
  await back(); ok(await scr() === 'level', '4b …back again → the level');
  await p.tap('#stGrid .stt[data-s="0"]'); await wait(800);
  ok(await p.evaluate(() => document.getElementById('pauseOv').hidden), '4b the pause veil does not stay over the next stage');
  await p.tap('#pPause'); await wait(300); await p.tap('#pauseQuit'); await wait(600); ok(await scr() === 'level', '4b the veil’s ‹ → the level');
  // 4c the automatic next into the next LEVEL (the last stage of LEVEL 1 「ちいさな輪」, ★3): the entry names the new stage, back is the new LEVEL's list
  await p.evaluate(() => { SlitherApp.DB.auto = true; SlitherApp.play(0, 14); }); await wait(900);
  await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); B.set(es.map(e => [e, 1])); });
  await wait(12000);
  ok(await p.evaluate(() => history.state && history.state.l === 1 && history.state.s === 0 && SlitherApp.G && SlitherApp.G.l === 1), '4c auto next → LEVEL 2-1 and the history entry says so');
  await back(); ok(await p.evaluate(() => document.body.dataset.screen === 'level' && history.state && history.state.l === 1), '4c back → LEVEL 2’s list');
  await p.evaluate(() => { SlitherApp.DB.auto = false; });
  // 5 dialogs
  await back(); ok(await scr() === 'home', '5 back → home');
  await p.tap('#btnSet'); await wait(450); ok(await p.evaluate(() => !document.getElementById('mw').hidden), '5 settings open');
  await back(); ok(await p.evaluate(() => document.getElementById('mw').hidden), '5 back closes the dialog'); ok(await scr() === 'home', '5 …and the screen stays');
  await p.tap('#btnSet'); await wait(450); await p.tap('#mX'); await wait(400); ok(await p.evaluate(() => document.getElementById('mw').hidden), '5 × closes the dialog');
  // 5b the rules course: back closes it, the screen stays; its × closes it and a later back still works
  await p.evaluate(() => SlitherApp.openRules(1)); await wait(600); ok(await p.evaluate(() => !document.getElementById('rulesWrap').hidden), '5b rules open');
  await back(); ok(await p.evaluate(() => document.getElementById('rulesWrap').hidden), '5b back closes the rules'); ok(await scr() === 'home', '5b …and the screen stays home');
  await p.evaluate(() => SlitherApp.openRules(0)); await wait(500); await p.evaluate(() => document.querySelector('.hfr-x').click()); await wait(500);
  ok(await p.evaluate(() => document.getElementById('rulesWrap').hidden && !(history.state && history.state.slRules)), '5b × closes the rules and takes its entry back');
  // 6 the edge swipe
  await lv0(); await p.tap('#stGrid .stt[data-s="0"]'); await wait(800);
  await touch('touchStart', 4, 420); for (let x = 20; x <= 60; x += 20) { await touch('touchMove', x, 422); await wait(16); } await touch('touchEnd', 0, 0); await wait(500);
  ok(await scr() === 'play', '6 a short swipe springs back');
  await touch('touchStart', 4, 420); for (let x = 30; x <= 300; x += 30) { await touch('touchMove', x, 424); await wait(16); } await touch('touchEnd', 0, 0); await wait(900);
  ok(await scr() === 'level', '6 a long swipe → the level');
  // 7 a drag from the left column of points
  await p.tap('#stGrid .stt[data-s="0"]'); await wait(900);
  const pt = await p.evaluate(() => { const B = SlitherApp.board, P = B.puzzle, w1 = P.w + 1; return { a: B.pointXY(w1), b: B.pointXY(w1 * 2) }; });
  await touch('touchStart', pt.a[0] + 1, pt.a[1]); for (let k = 1; k <= 8; k++) { await touch('touchMove', pt.a[0] + 1, pt.a[1] + (pt.b[1] - pt.a[1]) * k / 8); await wait(16); } await touch('touchEnd', 0, 0); await wait(500);
  ok(await scr() === 'play', '7 a drag from the left column stays on the stage (' + pt.a[0].toFixed(0) + 'px)');
  // 8 every button answers
  const snap = () => p.evaluate(() => { const q = s => document.querySelector(s), on = s => { const e = q(s); return !!(e && !e.hidden); }, B = window.SlitherApp && SlitherApp.board;
    return JSON.stringify({ s: document.body.dataset.screen, mw: on('#mw'), rw: on('#rulesWrap'), tab: (q('#tabs button.on') || { dataset: {} }).dataset.t, ov: !!q('.ssk-ov, [data-hmodal], .lpk, #gaOv, .gov'), pa: on('#pauseOv'),
      m: B && B.marks ? Array.from(B.marks).join('') : '', mode: B ? B.mode : '', hint: !!(q('#pToast') && q('#pToast').classList.contains('on')), toast: !!(q('#homeToast') && q('#homeToast').classList.contains('on')), sc: scrollY,
      html: (q('.screen:not([hidden])') || { innerHTML: '' }).innerHTML.length, ext: document.body.innerHTML.length, mut: window.__mut }); });
  const restore = async (where) => {
    await p.evaluate(() => { document.querySelectorAll('.lpk').forEach(e => e.remove()); const rw = document.getElementById('rulesWrap'); if (rw && !rw.hidden && window.SlitherRules) SlitherRules.close(); const pa = document.getElementById('pauseOv'); if (pa && !pa.hidden) document.getElementById('pauseGo').click(); });
    for (let i = 0; i < 4 && await p.evaluate(() => !document.getElementById('mw').hidden || !!document.querySelector('.ssk-ov, [data-hmodal], #gaOv, .gov')); i++) {
      await p.evaluate(() => { const x = [...document.querySelectorAll('#mX, .ssk-ov .mclose, [data-hmodal] .mclose, [data-hmodal] [aria-label], .gov .mclose')].find(e => e.offsetParent); if (x) x.click(); }); await wait(350);
      if (await p.evaluate(() => !document.getElementById('mw').hidden || !!document.querySelector('.ssk-ov, [data-hmodal], #gaOv, .gov'))) { await p.keyboard.press('Escape'); await wait(300); } }
    await wait(400);   // a dialog's own history step (closeModal → history.back 90 ms later) must land first
    if (await scr() !== where.s) { if (where.s === 'home') await p.evaluate(() => SlitherApp.show('home')); else if (where.s === 'play') await p.evaluate(() => SlitherApp.play(0, 0)); }
  };
  // tag the buttons once by the same rule each time (visible, enabled), so a redrawn screen gets the same keys back
  const tag = sel => p.evaluate(s => (document.querySelectorAll('[data-navk]').forEach(e => e.removeAttribute('data-navk')), [...document.querySelectorAll(s)]).filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && !e.disabled && !e.closest('[hidden]'); })
    .map((e, i) => { e.dataset.navk = 'k' + i; return { k: 'k' + i, n: (e.id || e.dataset.t || e.dataset.k || e.className || e.tagName) + ' ' + (e.textContent || e.title || '').trim().slice(0, 14) }; }), sel);
  const sweep = async (label, sel) => {
    const ids = await tag(sel);
    for (const it of ids) {
      await tag(sel);
      const ex = await p.evaluate(k => { const e = document.querySelector(`[data-navk="${k}"]`); if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; }, it.k);
      if (!ex) continue;
      await wait(250);
      const before = JSON.parse(await snap());
      const okTap = await p.tap(`[data-navk="${it.k}"]`, { timeout: 6000, force: true }).then(() => true).catch(e => String(e).split('\n').filter(l => /not|intercept|detached|outside/.test(l)).slice(-1)[0] || 'error');
      if (okTap !== true) { ok(false, `8 ${label}: “${it.n}” could not be tapped (${okTap} · screen ${await scr()})`); continue; }
      await wait(450);
      const after = await snap();
      ok(after !== JSON.stringify(before), `8 ${label}: “${it.n}” does nothing`);
      await restore(before);
      if (label.startsWith('play') && await scr() !== 'play') { await wait(400); await p.evaluate(() => SlitherApp.play(0, 0)); await wait(700); }
      if (label.startsWith('home/') && await scr() === 'home') { const tb = label.slice(5); await p.evaluate(t => { const b = document.querySelector(`#tabs button[data-t="${t}"]`); if (b && !b.classList.contains('on')) b.click(); }, tb); await wait(300); }
      await wait(200);
    }
  };
  await p.evaluate(() => SlitherApp.show('home')); await wait(400);
  for (const tb of ['daily', 'stages', 'var', 'rec', 'me']) { await restore({ s: 'home' }); await p.tap(`#tabs button[data-t="${tb}"]`); await wait(450); await p.evaluate(() => scrollTo(0, 0)); await sweep('home/' + tb, '.screen#home header button, .tabp:not([hidden]) button'); await p.evaluate(() => SlitherApp.show('home')); await wait(200); }
  await restore({ s: 'home' }); await wait(500); await p.evaluate(() => SlitherApp.play(0, 0)); await wait(900);
  await sweep('play', '#play .pbar button, #play .pctl button');
  ok(await p.evaluate(() => /\.\.\/$/.test(document.getElementById('homeLink').getAttribute('href'))), '8 the home link points to the site top');
  // 9 (2026-12-05 COMMON) the clear card: it shows, and the top bar's ‹ answers while it is up (a stage → its list; today's → home)
  for (const k of ['stage', 'daily']) {
    if (k === 'stage') { await p.evaluate(() => SlitherApp.show('home')); await wait(300); await lv0(); await p.tap('#stGrid .stt[data-s="1"]'); }
    else { await p.evaluate(() => SlitherApp.show('home')); await wait(300); await p.tap('#tabs button[data-t="daily"]'); await wait(400); await p.tap('#dailyP .dcard[data-k="m"]'); }
    await wait(900);
    await p.evaluate(() => { const B = SlitherApp.board, sol = SlitherEngine.solution(B.puzzle), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); B.set(es.map(e => [e, 1])); });
    ok(await p.waitForSelector('#clearOv.on', { timeout: 6000 }).then(() => true).catch(() => false), `9 ${k}: the clear card shows`);
    await wait(1200);
    let tapped = true; try { await p.tap('#pBack', { timeout: 3000 }); } catch (e) { tapped = false; }
    await wait(700);
    ok(tapped && await scr() === (k === 'stage' ? 'level' : 'home') && await p.evaluate(() => document.getElementById('clearOv').hidden), `9 ${k}: the top bar's ‹ works with the clear card up`);
  }
  // 10 (2026-12-05 COMMON) the rules course with real taps, every step: the example is handed over by a tap, the answer's lines tapped
  // one by one (touch at their middles), each step solved; the finish's 閉じる closes it
  await p.evaluate(() => SlitherApp.show('home')); await wait(300);
  await p.tap('#btnHelp'); await wait(1000);
  const rids = await p.evaluate(() => SlitherRules.pages);
  for (let i = 0; i < rids.length; i++) {
    const id = rids[i]; await wait(700);
    if (await p.evaluate(() => !!SlitherRules.board)) {
      const r = await (await p.$('.hfr-board')).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + 6); await wait(500);
      const cell = await p.evaluate(() => { const B = SlitherRules.board; return Math.hypot(...B.pointXY(1).map((v, k) => v - B.pointXY(0)[k])); });
      ok(cell >= 40, `10 rules ${id}: cells big enough to tap (${Math.round(cell)} px)`);
      const eds = await p.evaluate(() => { const B = SlitherRules.board, P = B.puzzle, sol = SlitherEngine.solution(P), G = P.G, o = []; sol.forEach((v, e) => { if (v && B.marks[e] !== 1) { const a = B.pointXY(G.edgeP[e * 2]), c = B.pointXY(G.edgeP[e * 2 + 1]); o.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, B.marks[e]]); } }); return o; });
      for (const [x, y, m] of eds) { const n = m === 2 ? 2 : 1; for (let j = 0; j < n; j++) { await p.touchscreen.tap(x, y); await wait(110); } }
      await wait(600); ok(await p.evaluate(id => !!SlitherRules.done[id], id), `10 rules ${id}: solved by taps`);
      await wait(2600); if (await p.evaluate(i => SlitherRules.page === i, i)) await p.tap('.hfr-next');
    } else if (id !== '_finish') await p.tap('.hfr-next');
  }
  await p.tap('.hfr-fin [data-act=close]'); await wait(500); ok(await p.evaluate(() => document.getElementById('rulesWrap').hidden), '10 the finish’s close closes the course');
  ok(!errs.length, 'no errors ' + errs.slice(0, 2));
  await b.close();
  console.log(`nav: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
