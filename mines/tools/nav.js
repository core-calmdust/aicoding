#!/usr/bin/env node
/* キノコスイーパー — the back test (COMMON 追記 2026-12-04「戻るボタン無反応」): on an iPhone-like page (390×844, DPR 3, touch) it walks
   home → stages → a chapter → a stage and back by every way there is (the header ‹, the browser's back = the edge swipe), opens the
   rules course and a lesson and closes them by the browser's back and by ✕, and presses every visible button of home, the chapter and
   the play screen once, checking that nothing throws, the page never leaves the game and each back lands where it should.
   node mines/tools/nav.js */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const srv = await require('./serve.js')(0), base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.route(u => !/localhost/.test(u.toString()), r => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(150000);
  const bad = [], errs = []; let n = 0; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (sessionStorage.getItem('nav')) return; sessionStorage.setItem('nav', 1); localStorage.setItem('aicoding-lang', 'ja');
    const d = new Date(), q = x => String(x).padStart(2, '0'); localStorage.setItem('aicoding-mines', JSON.stringify({ st: { '1-1': { s: 3, t: 4200 } }, seenTech: { 2: 1, 3: 1, 4: 1 }, login: { last: `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`, n: 1 }, gift: 1, migSeen: 1, auto: false })); });
  // the top page first, so a back that leaves the game would land there (and be caught)
  await p.goto(base + 'index.html', { waitUntil: 'commit' });
  await p.goto(base + 'mines/?mock=1', { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.body.classList.contains('ready'));
  const where = () => p.evaluate(() => ({ url: location.pathname, scr: document.body.dataset.screen, rules: !document.getElementById('rulesWrap').hidden, tab: (document.querySelector('#tabs button.on') || {}).dataset?.t }));
  const expect = async (tag, want) => { await p.waitForTimeout(700); const w = await where(); n++; const ok = /\/mines\//.test(w.url) && Object.keys(want).every(k => w[k] === want[k]); if (!ok) bad.push(`${tag}: ${JSON.stringify(w)} want ${JSON.stringify(want)}`); return w; };
  const back = () => p.evaluate(() => history.back());
  const click = sel => p.evaluate(s => document.querySelector(s).click(), sel);
  // 1. home → stages tab → chapter → stage, back by the browser's back
  await click('#tabs button[data-t="stages"]'); await expect('tab stages', { scr: 'home', tab: 'stages' });
  await click('#lvGrid .lv'); await expect('chapter', { scr: 'level' });
  await click('#stGrid .stt:not(.lock)'); await expect('stage', { scr: 'play' });
  await back(); await expect('back → chapter', { scr: 'level' });
  await back(); await expect('back → home', { scr: 'home' });
  // 2. the same by the header ‹
  await click('#lvGrid .lv'); await expect('chapter 2', { scr: 'level' });
  await click('#stGrid .stt:not(.lock)'); await expect('stage 2', { scr: 'play' });
  await click('#pBack'); await expect('‹ → chapter', { scr: 'level' });
  await click('#lvBack'); await expect('‹ → home', { scr: 'home' });
  // 3. the rules course: back closes it, ✕ closes it, neither leaves the screen
  await p.evaluate(() => MinesApp.openRules(0)); await p.waitForFunction(() => !document.getElementById('rulesWrap').hidden, null, { timeout: 20000 }).catch(() => {}); await expect('rules open', { rules: true });
  await back(); await expect('back closes rules', { rules: false, scr: 'home' });
  await p.evaluate(() => MinesApp.openRules(2)); await p.waitForFunction(() => !document.getElementById('rulesWrap').hidden, null, { timeout: 20000 }).catch(() => {}); await expect('rules open 2', { rules: true });
  await click('#rulesWrap .hfr-x, #rulesWrap [aria-label]'); await expect('✕ closes rules', { rules: false, scr: 'home' });
  await back(); await expect('back after ✕ stays in game', { scr: 'home' });
  // 4. a lesson from the lessons tab
  await click('#tabs button[data-t="les"]'); await p.waitForTimeout(400);
  await p.evaluate(() => MinesRules.lesson(MinesRules.LES_ORDER[0])); await p.waitForFunction(() => !document.getElementById('rulesWrap').hidden, null, { timeout: 20000 }).catch(() => {}); await expect('lesson open', { rules: true });
  await back(); await expect('back closes lesson', { rules: false, scr: 'home' });
  // 5. a lesson over a stage: back closes the lesson, then back leaves the stage
  await p.evaluate(() => MinesApp.play(0, 1)); await expect('play', { scr: 'play' });
  await p.evaluate(() => MinesRules.lesson(MinesRules.LES_ORDER[1])); await p.waitForFunction(() => !document.getElementById('rulesWrap').hidden, null, { timeout: 20000 }).catch(() => {}); await expect('lesson over play', { rules: true, scr: 'play' });
  await back(); await expect('back → play', { rules: false, scr: 'play' });
  // 6. every visible button once (no navigation away, nothing thrown); after each, the page is put back
  for (const scr of ['home', 'level', 'play']) {
    // (going home first and waiting: the app's history.go(-n) lands a moment later, as after a person's tap)
    const go = async () => { await p.evaluate(() => MinesApp.show('home')); await p.waitForTimeout(400);
      await p.evaluate(s => { if (s === 'level') { document.querySelector('#tabs button[data-t="stages"]').click(); document.querySelector('#lvGrid .lv').click(); } else if (s === 'play') MinesApp.play(0, 0); }, scr); await p.waitForTimeout(500); };
    await go();
    const tag = () => p.evaluate(() => { const out = []; [...document.querySelectorAll('button')].forEach((e, k) => { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && !e.closest('[hidden]') && !e.disabled && e.id !== 'homeLink') { e.dataset.navk = k; out.push(k); } }); return out; });
    const ids = await tag(); console.log(`  ${scr}: ${ids.length} buttons`);
    for (const k of ids) {
      let ok = false, what = '';
      try { [ok, what] = await p.evaluate(k => { const e = document.querySelector(`[data-navk="${k}"]`); if (!e) return [false, '']; const r = e.getBoundingClientRect(); if (!r.width) return [false, '']; const w = (e.id ? '#' + e.id : '') + ' ' + (e.className || '') + ' ' + (e.textContent || '').trim().slice(0, 16); e.click(); return [true, w]; }, k); } catch (er) { ok = true; }
      if (!ok) continue; await p.waitForTimeout(350); n++; if (process.env.NAVLOG) console.log("   ", scr, k, what, await p.evaluate(() => location.pathname + " " + history.length + " " + JSON.stringify(history.state)).catch(() => "?"));
      let w; try { w = await where(); } catch (er) { await p.waitForTimeout(1500); w = await where(); } if (!/\/mines\//.test(w.url)) { bad.push(`${scr} button ${k} (${what}) left the game: ${w.url}`); await p.goto(base + 'mines/?mock=1', { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.body.classList.contains('ready')); }
      await p.evaluate(() => { document.querySelectorAll('.hsk-try [data-b]').forEach(x => x.click()); document.querySelectorAll('.mw:not([hidden]) .x, .mw:not([hidden]) [data-close]').forEach(x => x.click()); if (window.MinesRules) MinesRules.close(); const c = document.getElementById('clearOv'); if (c && !c.hidden) MinesApp.closeClear(); });
      await p.waitForTimeout(150); await go();
      await tag();
    }
  }
  console.log(`nav: ${n} checks, ${bad.length} problems, ${errs.length} errors`); bad.forEach(x => console.log('  ' + x)); errs.slice(0, 10).forEach(x => console.log('  JS ' + x));
  await b.close(); srv.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
