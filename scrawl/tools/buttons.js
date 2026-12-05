#!/usr/bin/env node
/* SCRAWL — every button answers, and back always works. node scrawl/tools/buttons.js [baseURL]
   iPhone-like (390×844, DPR 3, touch) and PC (1366×768). On each screen, every visible enabled button is pressed in a fresh copy of
   that screen; a press must change something (screen, sheet, page content or a sound/message line) and throw nothing.
   Back: the header ‹ on setup/lists, the browser back (= iPhone edge swipe) from setup, lists, play, a sheet, a rules page. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.find(a => /^https?:/.test(a)) || 'http://localhost:8808/').replace(/\/?$/, '/');
const SCREENS = {
  title: "ScrawlApp.showTitle()",
  setup: "ScrawlApp.openSetup('quick')",
  daily: "ScrawlApp.openSetup('daily')",
  chapters: "ScrawlApp.openList('chapters')",
  records: "ScrawlApp.openList('records')",
  playRoll: "ScrawlApp.openSetup('quick');document.querySelector('#suGo').click()",
  rules: "ScrawlApp.openRules(2)",
  settings: "ScrawlApp.openSettings()",
};
const snap = () => { const c = document.body.cloneNode(true); ['#fly', '#tip'].forEach(q => { const e = c.querySelector(q); if (e) e.innerHTML = ''; }); let h = 0; const s = c.innerHTML + document.body.dataset.screen + document.body.dataset.skin + document.documentElement.lang + (window.ScrawlSound && ScrawlSound.ctx ? ScrawlSound.ctx.currentTime > 0 : ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
const LIST = `(() => { const m = document.getElementById('modal'), root = m.hidden ? document : document.getElementById('mbox'); return Array.from(root.querySelectorAll('button, a.ib')).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden' && !(document.body.dataset.screen === 'title' && e.id === 'bLogo'); }); })()`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let presses = 0;
  for (const [w, h, mob, dpr] of [[390, 844, 1, 3], [1366, 768, 0, 1]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: !!mob, hasTouch: !!mob });
    await ctx.route(/fonts\.(gstatic|googleapis)\.com/, r => r.abort()); const p = await ctx.newPage(); p.setDefaultTimeout(90000); p.setDefaultNavigationTimeout(90000); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (sessionStorage.getItem('b')) return; sessionStorage.setItem('b', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('scrawl-pref-v1', JSON.stringify({ speed: 'fast', sfx: 0 })); localStorage.setItem('scrawl-meta-v1', JSON.stringify({ tutorial: 1 })); });
    let loaded = false;
    const fresh = async (scr, hard) => { if (hard || !loaded || !(await p.evaluate(() => !!window.ScrawlApp).catch(() => false))) { await p.goto(base + 'scrawl/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready')); loaded = true; } await p.evaluate(() => { const m = document.getElementById('modal'); m.hidden = true; document.getElementById('mbox').innerHTML = ''; document.getElementById('coach').hidden = true; }); await p.evaluate(scr); await p.waitForTimeout(scr.includes('suGo') ? 1300 : 250); };
    for (const [name, scr] of Object.entries(process.env.ONLYBACK ? {} : SCREENS)) { console.error(w + ' ' + name);
      await fresh(scr);
      const n = await p.evaluate(LIST + '.length');
      for (let k = 0; k < n; k++) {
        await fresh(scr);
        const info = await p.evaluate(([k, LIST]) => { const L = eval(LIST); const e = L[k]; if (!e) return null; return { id: e.id || e.className, txt: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), href: e.getAttribute('href') }; }, [k, LIST]);
        if (!info || info.href || / on( |$)|^on$/.test(info.id)) continue;   // links leave the page; the option already chosen re-renders the same
        const before = await p.evaluate(snap); errs.length = 0;
        await p.evaluate(([k, LIST]) => { eval(LIST)[k].click(); }, [k, LIST]);
        await p.waitForTimeout(550); presses++;
        const after = await p.evaluate(snap);
        if (errs.length) problems.push(`${w}×${h} ${name} “${info.txt}” (${info.id}): error ${errs[0]}`);
        else if (after === before) problems.push(`${w}×${h} ${name} “${info.txt}” (${info.id}): nothing happened`);
      }
    }
    // back: header ‹ and browser back
    const back = async (label, scr, want) => { await fresh("ScrawlApp.showTitle()", true); await p.evaluate(scr); await p.waitForTimeout(scr.includes('suGo') ? 1300 : 400); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(500); const got = await p.evaluate(() => [document.body.dataset.screen, document.getElementById('modal').hidden, location.pathname]); if (!got[2].includes('/scrawl/')) problems.push(`${w}×${h} back from ${label}: left the game`); else if (got[0] !== want[0] || got[1] !== want[1]) problems.push(`${w}×${h} back from ${label}: got ${got[0]}${got[1] ? '' : '+sheet'}, want ${want[0]}${want[1] ? '' : '+sheet'}`); };
    await back('setup', "ScrawlApp.openSetup('quick')", ['title', true]);
    await back('chapter setup', "ScrawlApp.openList('chapters');document.querySelector('.chc').click()", ['list', true]);
    await back('records', "ScrawlApp.openList('records')", ['title', true]);
    await back('play', "ScrawlApp.openSetup('quick');document.querySelector('#suGo').click()", ['title', true]);
    await back('rules sheet on title', "ScrawlApp.openRules(1)", ['title', true]);
    await back('settings in play', "ScrawlApp.openSetup('quick');document.querySelector('#suGo').click();setTimeout(()=>ScrawlApp.openSettings(),900)", ['play', true]);
    // header back buttons
    for (const [scr, btn, want] of [["ScrawlApp.openSetup('quick')", '#suBack', 'title'], ["ScrawlApp.openList('records')", '#lsBack', 'title'], ["ScrawlApp.openSetup('quick')", '#suCancel', 'title']]) { await fresh(scr); await p.click(btn); await p.waitForTimeout(400); const got = await p.evaluate(() => document.body.dataset.screen); if (got !== want) problems.push(`${w}×${h} ${btn} → ${got}, want ${want}`); }
    // two backs in a row from play end on the title without leaving the page
    await fresh("ScrawlApp.openSetup('quick');document.querySelector('#suGo').click()"); await p.waitForTimeout(800); await p.evaluate(() => ScrawlApp.openRules(0)); await p.waitForTimeout(300); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(400); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(400);
    const g2 = await p.evaluate(() => [document.body.dataset.screen, location.pathname]); if (g2[0] !== 'title' || !g2[1].includes('/scrawl/')) problems.push(`${w}×${h} two backs from a sheet in play: ${g2.join(' ')}`);
    // no dead back: after going somewhere and coming back to the title by the page's own buttons (×, OK, ‹, logo),
    // one browser back must leave the game (no left-over history entry that does nothing)
    const tapSel = async sel => { await p.waitForSelector(sel, { state: 'visible' }); const r = await p.evaluate(sel => { const e = document.querySelector(sel).getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }, sel); if (mob) await p.touchscreen.tap(r[0], r[1]); else await p.mouse.click(r[0], r[1]); await p.waitForTimeout(500); };
    for (const [label, steps] of [['rules ×', ['#bRules', '#ruX']], ['settings OK', ['#bOpt', '#stOk']], ['setup ‹', ['[data-m=new]', '#suBack']], ['setup → logo', ['[data-m=new]', '#bLogo']], ['records ‹', ['[data-m=records]', '#lsBack']], ['rules × twice', ['#bRules', '#ruX', '#bRules', '#ruX']], ['play → logo', ['[data-m=new]', '#suGo', '#bLogo']]]) {
      await p.goto(base, { waitUntil: 'domcontentloaded' }); await p.goto(base + 'scrawl/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(300); loaded = true;
      try { for (const st of steps) { await tapSel(st); if (st === '#suGo') await p.waitForTimeout(1200); } } catch (e) { problems.push(`${w}×${h} no-dead-back ${label}: ${e.message.split('\n')[0]}`); continue; }
      await p.waitForTimeout(400); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(800);
      const path2 = await p.evaluate(() => location.pathname).catch(() => '?'); presses++;
      if (path2.includes('/scrawl/')) problems.push(`${w}×${h} back did nothing after “${label}” (still ${path2}, screen ${await p.evaluate(() => document.body.dataset.screen).catch(() => '?')})`);
    }
    // after a win or a loss (results card open): header logo, header home, browser back and the card's own buttons all work
    const toResults = async win => { await p.goto(base + 'scrawl/', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready')); loaded = true; await tapSel('[data-m=new]'); await tapSel('#suGo'); await p.waitForTimeout(1200); await p.evaluate(w => { const S = ScrawlApp.S; S.over = w ? 'win' : 'lose'; if (!w) S.heroes.forEach(h => h.hp = 0); ScrawlApp.showResults(); }, win); await p.waitForTimeout(900); };
    for (const win of [true, false]) {
      const tag = win ? 'clear' : 'game over';
      try {
        await toResults(win); await tapSel('#bLogo'); let g = await p.evaluate(() => [document.body.dataset.screen, document.getElementById('modal').hidden]); presses++; if (g[0] !== 'title' || !g[1]) problems.push(`${w}×${h} ${tag}: header logo → ${g}`);
        await toResults(win); await p.goBack({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(800); g = await p.evaluate(() => [document.body.dataset.screen, document.getElementById('modal').hidden, location.pathname]).catch(() => ['left']); presses++; if (!(g[0] === 'title' && g[1]) && g[0] !== 'left' && g[2] && g[2].includes('/scrawl/')) problems.push(`${w}×${h} ${tag}: browser back → ${g}`);
        await toResults(win); await tapSel('#rsT'); g = await p.evaluate(() => [document.body.dataset.screen, document.getElementById('modal').hidden]); presses++; if (g[0] !== 'title' || !g[1]) problems.push(`${w}×${h} ${tag}: card “title” → ${g}`);
        await toResults(win); await tapSel('#rsA'); g = await p.evaluate(() => document.body.dataset.screen); presses++; if (g !== 'setup' && g !== 'play') problems.push(`${w}×${h} ${tag}: card “again” → ${g}`);
        await toResults(win); const hr = await p.evaluate(() => { const e = document.getElementById('bHome').getBoundingClientRect(); const t = document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2); return t && t.closest('#bHome') ? 1 : (t ? t.id || t.className : 'none'); }); presses++; if (hr !== 1) problems.push(`${w}×${h} ${tag}: header home is covered by ${hr}`);
        else { await tapSel('#bHome'); await p.waitForTimeout(800); const pth = await p.evaluate(() => location.pathname).catch(() => '?'); if (pth.includes('/scrawl/')) problems.push(`${w}×${h} ${tag}: header home did not leave (${pth})`); }
      } catch (e) { problems.push(`${w}×${h} ${tag}: ${e.message.split('\n')[0]}`); }
    }
    await ctx.close();
  }
  await b.close();
  console.log(`${presses} presses, ${problems.length} problems`); problems.forEach(x => console.log(' - ' + x));
  process.exit(problems.length ? 1 : 0);
})();
