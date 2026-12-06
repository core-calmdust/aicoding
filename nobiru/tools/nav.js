#!/usr/bin/env node
/* にょろろんアナゴン — every button answers (iPhone 390×844, DPR 3, touch taps). node nobiru/tools/nav.js
   The ways back: the ‹ of the stage list and of the play screen, the browser's back, from a stage reached through the list, the
   hero's ▶, today's puzzle, a ?stage= link. Then every button of the home, the play screen, the clear card and the dialogs:
   each must change something visible (a screen, a dialog, a tab, the body) and nothing may throw. Exit 1 on a failure. */
'use strict';
const W = require('./pw.js');
(async () => {
  const b = await W.browser(); let ok = 0; const bad = [];
  const ctx = await W.context(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { if (sessionStorage.getItem('nav-init')) return; sessionStorage.setItem('nav-init', '1'); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'nav', gift: 1, migSeen: 1, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, auto: false, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 }, st: { '1-1': { s: 3, t: 4000 } } })); });
  const T = (c, n) => { if (c) ok++; else { bad.push(n); console.log('  ✗ ' + n, '@', pg.url()); } };
  const scr = () => pg.evaluate(() => document.body.dataset.screen);
  const modal = async () => { const r = await pg.evaluate(() => { const m = document.getElementById('mw'), rw = document.getElementById('rulesWrap'); if (!m || !rw) return 'away:' + location.href; return (!m.hidden || !rw.hidden || !!document.querySelector('.ssk-ov, #greveal.on')) ? 1 : 0; }); if (typeof r === 'string') { console.log('  (left the page: ' + r + ')'); return false; } return !!r; };
  const tap = async sel => { await pg.evaluate(() => document.querySelectorAll('.atlas-ach').forEach(x => x.remove())).catch(() => {});   /* (the portal's achievement toast is a link over the header: shared code, not this game's button) */
    const e = await pg.$(sel); if (!e) return false; await e.evaluate(x => { const r = x.getBoundingClientRect(); if (r.bottom > innerHeight - 70 || r.top < 60) x.scrollIntoView({ block: 'center' }); }).catch(() => {}); await pg.waitForTimeout(120); const box = await e.boundingBox();   /* (the hero is taller now: a card below the fold is scrolled to, as a thumb would) */ if (!box) return false; await pg.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await pg.waitForTimeout(650); return true; };
  const closeAll = async () => { for (let i = 0; i < 4; i++) { if (!(await modal())) return; await pg.keyboard.press('Escape'); await pg.waitForTimeout(350); } };
  await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(800); await closeAll();
  console.log('section 1', await scr(), pg.url()); // 1. list → stage → ‹ → list → ‹ → home
  T(await tap('#tabs button[data-t="stages"]'), 'tab ステージ');
  T(await tap('#lvGrid .lv'), 'a chapter card'); T(await scr() === 'level', 'the chapter opens');
  T(await tap('#stGrid .stt[data-s="0"]'), 'a stage tile'); T(await scr() === 'play', 'the stage opens'); await closeAll();
  T(await tap('#pBack'), '‹ on the play screen'); T(await scr() === 'level', '‹ play → the stage list (got ' + await scr() + ')');
  T(await tap('#lvBack'), '‹ on the stage list'); T(await scr() === 'home', '‹ list → home (got ' + await scr() + ')');
  console.log('section 2', await scr(), pg.url()); // 2. the browser's back
  await tap('#tabs button[data-t="stages"]'); await tap('#lvGrid .lv'); await tap('#stGrid .stt[data-s="1"]'); await closeAll();
  T(await scr() === 'play', 'stage 2 opens');
  await pg.goBack(); await pg.waitForTimeout(700); T(await scr() === 'level', 'browser back: play → list (got ' + await scr() + ')');
  await pg.goBack(); await pg.waitForTimeout(700); T(await scr() === 'home', 'browser back: list → home (got ' + await scr() + ')');
  console.log('section 3', await scr(), pg.url()); // 3. the hero's ▶ → play → ‹ → home; again with the browser back
  await tap('#tabs button[data-t="daily"]');
  T(await tap('#heroGo'), 'hero ▶'); T(await scr() === 'play', 'hero ▶ opens a stage'); await closeAll();
  T(await tap('#pBack'), '‹ after hero'); T(['home', 'level'].includes(await scr()), '‹ after hero leaves the stage (got ' + await scr() + ')');
  if (await scr() === 'level') { await tap('#lvBack'); }
  console.log('section 4', await scr(), pg.url()); // 4. today's puzzle → ‹ → home
  await tap('#tabs button[data-t="daily"]'); await pg.waitForTimeout(500);
  T(await tap('#dailyP .dcard[data-k="e"]'), "today's easy"); await pg.waitForTimeout(900); T(await scr() === 'play', "today's puzzle opens (got " + await scr() + ')'); await closeAll();
  T(await tap('#pBack'), '‹ on today'); T(await scr() === 'home', "‹ today → home (got " + await scr() + ')');
  await tap('#dailyP .dcard[data-k="m"]'); await pg.waitForTimeout(900); await closeAll();
  await pg.goBack(); await pg.waitForTimeout(700); T(await scr() === 'home', "browser back: today → home (got " + await scr() + ')');
  console.log('section 5', await scr(), pg.url()); // 5. a ?stage= link → ‹
  await pg.goto(W.BASE + 'nobiru/?mock=1&stage=2-3'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(800); await closeAll();
  T(await scr() === 'play', 'a ?stage= link opens the stage');
  T(await tap('#pBack'), '‹ after a link'); T(await scr() !== 'play', '‹ after a link leaves the stage (got ' + await scr() + ')');
  if (await scr() === 'level') { await tap('#lvBack'); T(await scr() === 'home', '‹ list → home after a link'); }
  console.log('section 6', await scr(), pg.url()); // 6. every button of the home opens something
  await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(800); await closeAll();
  for (const sel of ['#btnAch', '#btnHelp', '#btnSet']) { T(await tap(sel), 'tap ' + sel); T(await modal(), sel + ' opens a dialog'); await closeAll(); T(!(await modal()), sel + ': the dialog closes'); }
  await tap('#tabs button[data-t="me"]'); await pg.waitForTimeout(500);
  const me = await pg.$$eval('#meP [data-me]', a => a.map(x => x.dataset.me));
  for (const k of me) { await tap('#tabs button[data-t="me"]'); T(await tap(`#meP [data-me="${k}"]`), 'マイページ ' + k); T(await modal(), 'マイページ ' + k + ' opens'); await closeAll(); }
  for (const t of ['daily', 'stages', 'rec', 'me']) { T(await tap(`#tabs button[data-t="${t}"]`), 'tab ' + t); T(await pg.evaluate(k => !document.querySelector(`.tabp[data-p="${k}"]`).hidden, t), 'tab ' + t + ' shows'); }
  console.log('section 7', await scr(), pg.url()); // 7. the play screen's buttons
  await pg.goto(W.BASE + 'nobiru/?mock=1&stage=1-5'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(900); await closeAll();
  const len = () => pg.evaluate(() => NobiApp.board.state.path.length);
  await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < 4; i++) B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); }); await pg.waitForTimeout(400);
  const L0 = await len(); T(await tap('#cUndo'), 'tap 戻す'); T(await len() === L0 - 1, '戻す shrinks the body');
  T(await tap('#cHint'), 'tap ヒント'); await pg.waitForTimeout(300); T(await pg.evaluate(() => NobiApp.G.hintUsed === 1), 'ヒント is used');
  T(await tap('#cReset'), 'tap やり直し'); T(await len() === 1, 'やり直し empties the room');
  T(await tap('#pPause'), 'tap 一時停止'); T(await pg.evaluate(() => !document.getElementById('pauseOv').hidden), 'pause shows'); T(await tap('#pauseGo'), 'tap つづける'); T(await pg.evaluate(() => document.getElementById('pauseOv').hidden), 'pause hides');
  // the clear card's buttons
  await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } }); await pg.waitForTimeout(2600);
  T(await pg.evaluate(() => !document.getElementById('clearOv').hidden), 'the clear card');
  T(await tap('#cList'), 'tap 一覧'); T(await scr() === 'level', '一覧 → the stage list (got ' + await scr() + ')');
  T(await tap('#lvBack'), '‹ list after clear'); T(await scr() === 'home', '‹ → home after clear (got ' + await scr() + ')');
  console.log('section 8', await scr(), pg.url()); // 8. the rules course: the browser's back (the iPhone's edge swipe) closes it and nothing else
  await pg.goto(W.BASE + 'nobiru/?mock=1&stage=1-6'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(900); await closeAll();
  await pg.evaluate(() => NobiApp.openRules(2)); await pg.waitForTimeout(500); T(await modal(), 'the rules course opens');
  await pg.goBack(); await pg.waitForTimeout(800); T(!(await modal()), 'browser back closes the rules'); T(await scr() === 'play', 'browser back over the rules keeps the play screen (got ' + await scr() + ')');
  await pg.evaluate(() => NobiApp.openRules(0)); await pg.waitForTimeout(500); await pg.keyboard.press('Escape'); await pg.waitForTimeout(900); T(!(await modal()) && await scr() === 'play', 'Esc closes the rules, the screen stays');
  T(await tap('#pBack'), '‹ after the rules'); T(await scr() !== 'play', '‹ after the rules leaves the stage (got ' + await scr() + ')');
  await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(800); await closeAll();
  const u0 = pg.url(); await pg.evaluate(() => NobiApp.openRules(0)); await pg.waitForTimeout(500); await pg.goBack(); await pg.waitForTimeout(800); T(pg.url() === u0 && !(await modal()) && await scr() === 'home', 'browser back over the rules at home stays in the game (at ' + pg.url() + ')');
  console.log('section 9', await scr(), pg.url()); // 9. (COMMON 2026-12-05) after a clear, the top bar's ‹ still works while the card is up
  await pg.goto(W.BASE + 'nobiru/?mock=1&stage=1-4'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(900); await closeAll();
  await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } }); await pg.waitForTimeout(3600);
  T(await pg.evaluate(() => !document.getElementById('clearOv').hidden), 'the clear card comes (1-4)');
  T(await tap('#pBack'), '‹ during the clear card'); await pg.waitForTimeout(600); T(await scr() !== 'play', '‹ during the clear card leaves the stage (got ' + await scr() + ')');
  console.log('section 10', await scr(), pg.url()); // 10. (COMMON 2026-12-05) the rules course with real taps, every step
  await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready')); await pg.waitForTimeout(800); await closeAll();
  await pg.evaluate(() => NobiApp.openRules(0)); await pg.waitForTimeout(700);
  const np = await pg.evaluate(() => document.querySelectorAll('#rulesWrap [data-go]').length); let steps = 0;
  for (let i = 0; i < np + 2; i++) { const cur = await pg.evaluate(() => { const b = document.querySelector('#rulesWrap [data-go].cur'); return b ? +b.dataset.go : -1; }); if (cur < 0 || !(await modal()) || cur === np - 1) break;   /* (the last step ends the course: its own buttons) */
    T(await tap('#rulesWrap .hfr-next'), 'rules: tap 次へ on step ' + (cur + 1)); await pg.waitForTimeout(500);
    const nx = await pg.evaluate(() => { const b = document.querySelector('#rulesWrap [data-go].cur'); return b ? +b.dataset.go : -1; }), open = await modal();
    T(!open || nx === cur + 1, `rules: step ${cur + 1} → ${nx + 1}`); steps++; if (!open) break; }
  T(steps >= np - 1, `rules: went through ${steps + 1} of ${np} steps by tapping`);
  console.log(`nav: ${ok} ok, ${bad.length} failed, page errors ${errs.length}`); bad.forEach(x => console.log('  ✗ ' + x)); errs.slice(0, 5).forEach(x => console.log('  ERR ' + x));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
