#!/usr/bin/env node
/* 橋をかけろ — every way back, and every button answers (node hashi/tools/back.js [baseURL]).
   On an iPhone-like screen (390×844, DPR 3, touch): home → stages → a level → a stage and back again by the screen's ‹ buttons,
   the browser's back, and the left-edge swipe; dialogs (settings, achievements, rankings, gacha, book) close by their ×, by back,
   by Esc; the clear card's buttons (again, list, next); every button of the home's header and tab bar is pressed once and must
   change something (a dialog, a screen, a tab) without a script error. The rules course's back is checked and reported. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://localhost:8802/').replace(/\/?$/, '/');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (sessionStorage.getItem('bk')) return; sessionStorage.setItem('bk', '1'); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hashi', JSON.stringify({ seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 }, gift: 1, auto: false, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); });
  await p.goto(base + 'hashi/', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
  let n = 0, bad = 0; const res = [];
  const scr = () => p.evaluate(() => document.body.dataset.screen);
  const modal = () => p.evaluate(() => !document.getElementById('mw').hidden || !!document.querySelector('.ssk-ov, [data-hmodal], .greveal.on'));
  const expect = async (what, fn) => { n++; let r = false; for (let i = 0; i < 8 && !r; i++) { await p.waitForTimeout(450); r = await fn(); }   // up to 3.6 s (the machine may be loaded)
    if (!r) { bad++; res.push('NG ' + what); } else res.push('ok ' + what); };
  const tap = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  // screens
  await tap('#tabs button[data-t="stages"]'); await expect('stages tab', async () => (await p.evaluate(() => !document.querySelector('.tabp[data-p="stages"]').hidden)));
  await tap('#lvGrid .lv'); await expect('a level opens', async () => (await scr()) === 'level');
  await tap('#lvBack'); await expect('level ‹ → home', async () => (await scr()) === 'home');
  await tap('#lvGrid .lv'); await p.waitForTimeout(300); await tap('#stGrid .stt'); await expect('a stage opens', async () => (await scr()) === 'play');
  await tap('#pBack'); await expect('play ‹ → level', async () => (await scr()) === 'level');
  await tap('#stGrid .stt'); await p.waitForTimeout(300); await p.goBack(); await expect('browser back from play → level', async () => (await scr()) === 'level');
  await p.goBack(); await expect('browser back from level → home', async () => (await scr()) === 'home');
  // the left-edge swipe on the level screen
  await tap('#lvGrid .lv'); await p.waitForTimeout(400);
  { const cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 6, y: 400 }] });
    for (let x = 20; x <= 260; x += 20) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 402 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
  await expect('edge swipe on level → home', async () => (await scr()) === 'home');
  // dialogs: open, then close by ×, by back, by Esc
  for (const [sel, name] of [['#btnSet', 'settings'], ['#btnAch', 'achievements']]) {
    await tap(sel); await expect(name + ' opens', modal);
    await tap('#mX'); await expect(name + ' × closes', async () => !(await modal()));
    await tap(sel); await p.waitForTimeout(300); await p.goBack(); await expect(name + ' back closes (screen stays)', async () => !(await modal()) && (await scr()) === 'home');
    await tap(sel); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await expect(name + ' Esc closes', async () => !(await modal()));
  }
  await tap('#tabs button[data-t="me"]'); await p.waitForTimeout(300);
  for (const k of ['ga', 'zk', 'rk']) { await tap(`#meP [data-me="${k}"]`); await expect(`my page ${k} opens`, modal); await p.goBack(); await expect(`my page ${k} back closes`, async () => !(await modal())); }
  // the rules course
  await tap('#btnHelp'); await expect('rules open', async () => p.evaluate(() => !document.getElementById('rulesWrap').hidden));
  await p.goBack(); await p.waitForTimeout(400);
  const rulesBack = await p.evaluate(() => document.getElementById('rulesWrap').hidden && document.body.dataset.screen === 'home');
  n++; if (!rulesBack) bad++; res.push((rulesBack ? 'ok' : 'NG') + ' rules back closes (screen stays)');
  await p.evaluate(() => window.HashiRules && HashiRules.close());
  await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(300); await tap('#btnHelp'); await p.waitForTimeout(400); await p.goBack();
  await expect('rules opened on the stages tab: back closes it, the tab stays', async () => p.evaluate(() => document.getElementById('rulesWrap').hidden && !document.querySelector('.tabp[data-p="stages"]').hidden));
  await tap('#btnHelp'); await p.waitForTimeout(400); await tap('.hfr-x'); await p.waitForTimeout(400); await p.goBack();
  await expect('rules closed by ×, then back: goes to home tab, the page stays', async () => p.evaluate(() => document.getElementById('rulesWrap').hidden && document.body.dataset.screen === 'home'));
  // every tab
  for (const t of ['daily', 'stages', 'var', 'rec', 'me']) { await tap(`#tabs button[data-t="${t}"]`); await expect('tab ' + t, async () => p.evaluate(t => !document.querySelector(`.tabp[data-p="${t}"]`).hidden, t)); }
  // the clear card's buttons
  const solve = () => p.evaluate(() => { const B = HashiApp.board, P = B.puzzle; for (let e = 0; e < P.E; e++) if (P.sol[e] && B.state.br[e] < P.sol[e]) { B.state.br[e] = P.sol[e] - 1; B.set(e, P.sol[e]); } });
  await p.evaluate(() => HashiApp.play(0, 0)); await p.waitForTimeout(600); await solve(); await p.waitForTimeout(1500);
  await expect('clear card', async () => p.evaluate(() => !document.getElementById('clearOv').hidden));
  await tap('#cAgain'); await expect('clear: again', async () => (await scr()) === 'play' && p.evaluate(() => document.getElementById('clearOv').hidden));
  await p.waitForTimeout(400); await solve(); await p.waitForTimeout(1500); await tap('#cNext'); await expect('clear: next', async () => p.evaluate(() => HashiApp.G && HashiApp.G.s === 1));
  await p.waitForTimeout(400); await solve(); await p.waitForTimeout(1500); await tap('#cList'); await expect('clear: list', async () => (await scr()) === 'level');
  await ctx.close(); await b.close();
  res.forEach(x => console.log('  ' + x));
  errs.forEach(e => console.log('  JS ' + e));
  console.log(`back: ${n} checks, ${bad} failed, ${errs.length} script errors`);
  process.exit(bad || errs.length ? 1 : 0);
})();
