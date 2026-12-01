#!/usr/bin/env node
/* ひとふでライン — the shared skins: the gacha tabs and pull buttons stay on screen (4 sizes × ja/de/ar × leaf/night), a skin from a
   ten-pull can be tried on and worn, it shows on the home only (not while playing), and the settings open the picker.
   node hitofude/tools/skins.js (local server on 8766; screenshots in /home/claude/research/hitofude-skin) */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const out = '/home/claude/research/hitofude-skin';
const SIZES = { pc1920: { viewport: { width: 1920, height: 1080 } }, pc1366: { viewport: { width: 1366, height: 768 } }, ph390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, ph360: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
const inView = (r, vw, vh) => r && r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= vw + 1 && r.bottom <= vh + 1;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const bad = []; let n = 0;
  for (const [nm, o] of Object.entries(SIZES)) for (const L of ['ja', 'de', 'ar']) for (const th of ['leaf', 'night']) {
    const ctx = await b.newContext(o), p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([L, th]) => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', L);
      localStorage.setItem('aicoding-hitofude', JSON.stringify({ theme: th, name: 'Test', gift: 1, migSeen: 1, login: { last: new Date(Date.now() - 0).toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } }));
      localStorage.setItem('mainichi-sudoku-v1', JSON.stringify({ pts: 30000, prof: { name: 'Test' } })); }, [L, th]);
    await p.goto('http://localhost:8766/hitofude/', { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    await p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) document.querySelector('#mw .btn.go') && document.querySelector('#mw .btn.go').click(); });
    await p.evaluate(() => document.getElementById('pGa').click()); await p.waitForTimeout(500);
    const vw = o.viewport.width, vh = o.viewport.height, R = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }; }, sel);
    // the chars gacha: the tab row and both pull buttons on screen (scrolled into view inside the modal if needed — a phone may scroll)
    for (const s of ['.gatabs', '#ga1', '#ga10']) { await p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'nearest' }); }, s); const r = await R(s); if (!inView(r, vw, vh)) bad.push(`${nm} ${L} ${th}: char gacha ${s} off screen ${JSON.stringify(r)}`); }
    const fits = await p.evaluate(() => { const g = document.querySelector('#ga1').getBoundingClientRect(), m = document.getElementById('modal'); return { top: g.top, mScroll: m.scrollTop }; });
    if (fits.mScroll > 0 && nm.startsWith('pc')) bad.push(`${nm} ${L} ${th}: PC gacha needs scrolling`);
    if (th === 'leaf') await p.screenshot({ path: `${out}/${nm}-${L}-1chars.png` });
    await p.evaluate(() => document.getElementById('gaSk').click()); await p.waitForTimeout(500);
    for (const s of ['.ssk-btn[data-n="1"]', '.ssk-btn[data-n="10"]']) { await p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'nearest' }); }, s); const r = await R(s); if (!inView(r, vw, vh)) bad.push(`${nm} ${L} ${th}: skin gacha ${s} off screen ${JSON.stringify(r)}`); }
    if (th === 'leaf') await p.screenshot({ path: `${out}/${nm}-${L}-2skins.png` });
    await p.evaluate(() => document.querySelector('.ssk-btn[data-n="10"]').click()); await p.waitForTimeout(900);
    if (th === 'leaf') await p.screenshot({ path: `${out}/${nm}-${L}-3result.png` });
    const tried = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-try]')].sort((x, y) => (y.closest('.ssk-card').className.includes('r-U') || y.closest('.ssk-card').className.includes('r-SS') ? 1 : 0) - 0)[0]; if (!b) return null; const id = b.dataset.try; b.click(); return id; });
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/${nm}-${L}-${th}-4try.png` });
    await p.evaluate(() => { const w = document.querySelector('.ssk-try [data-w]'); if (w) w.click(); }); await p.waitForTimeout(400);
    const worn = await p.evaluate(() => ({ skin: SharedChars.view().skin, on: document.body.classList.contains('sskon'), bg: !!document.querySelector('.bgscene .ssk-bg') }));
    if (!worn.skin || !worn.on || !worn.bg) bad.push(`${nm} ${L} ${th}: wearing failed ${JSON.stringify(worn)} tried ${tried}`);
    await p.screenshot({ path: `${out}/${nm}-${L}-${th}-5home.png` });
    // the play screen keeps its own background
    await p.evaluate(() => HitoApp.play(0, 0)); await p.waitForTimeout(700);
    const playBg = await p.evaluate(() => getComputedStyle(document.querySelector('.bgscene')).display);
    if (playBg !== 'none') bad.push(`${nm} ${L} ${th}: skin visible while playing`);
    await p.evaluate(() => document.getElementById('pBack').click()); await p.waitForTimeout(500);
    // settings → choose a skin
    await p.evaluate(() => document.getElementById('btnSet').click()); await p.waitForTimeout(400);
    const sb = await R('#sSkin'); if (!sb) bad.push(`${nm} ${L} ${th}: no skin row in settings`);
    else { await p.evaluate(() => document.getElementById('sSkin').click()); await p.waitForTimeout(500); if (th === 'leaf') await p.screenshot({ path: `${out}/${nm}-${L}-6picker.png` }); if (!(await R('.ssk-grid'))) bad.push(`${nm} ${L} ${th}: picker did not open`); }
    if (errs.length) bad.push(`${nm} ${L} ${th}: errors ${errs.slice(0, 2)}`);
    n++; await ctx.close();
  }
  await b.close(); bad.forEach(x => console.log('  ✗ ' + x)); console.log(`skins: ${n} runs, ${bad.length} problems`);
})();
