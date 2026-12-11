#!/usr/bin/env node
/* まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン — header check (playwright + Chrome).
   node sudoku/tools/header-check.js [baseURL] [--shots dir] [--pages sudoku,speed-sudoku,mathcross,hitofude]
   For every page × width (phones 320/360/375/390/414/430 and PC 1366/1920) × 14 languages, on the home screen:
   - the title logo (its drawn text and mark, measured with a Range so text spilling out of its box counts) and the series link
     must not cross any header button (getBoundingClientRect, 1 px tolerance), and must stay inside the window;
   - every header button keeps a tap area 44 px tall and as wide as the button itself (icons sit side by side with no gap since 2026-12-11, ユーザー「右側のアイコンの間隔を詰めて」): points across that box around its centre (1 px tolerance for pixel snapping; inside the
     window) must all hit that button (document.elementFromPoint), so a padded hit area counts and a neighbour stealing taps fails;
   - the header itself does not spill sideways, and the page is not wider than the window. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const PAGES = args.includes('--pages') ? args[args.indexOf('--pages') + 1].split(',') : ['sudoku', 'speed-sudoku', 'mathcross', 'hitofude'];
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const SIZES = [[320, 640, 1], [360, 740, 1], [375, 667, 1], [390, 844, 1], [414, 896, 1], [430, 932, 1], [1366, 768, 0], [1920, 1080, 0]];
const probe = () => {
  const out = [], vw = innerWidth, top = document.querySelector('header.top'); if (!top) return ['no header'];
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const hit = (A, B) => A.left < B.right - 1 && A.right > B.left + 1 && A.top < B.bottom - 1 && A.bottom > B.top + 1;
  const drawn = e => { const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter(r => r.width > 0 && r.height > 0); if (!rs.length) return e.getBoundingClientRect(); return rs.reduce((a, r) => ({ left: Math.min(a.left, r.left), right: Math.max(a.right, r.right), top: Math.min(a.top, r.top), bottom: Math.max(a.bottom, r.bottom) }), { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 }); };
  const btns = [...top.querySelectorAll('.ib, .alpha, select, .snd')].filter(e => vis(e) && !e.closest('.brand')); // a badge inside the brand block belongs to the title side
  if (top.getBoundingClientRect().height > 54 + (parseFloat(getComputedStyle(top).paddingTop) || 0) + 8) out.push(`header taller than the 54 px band (${Math.round(top.getBoundingClientRect().height)} px)`);
  const logo = top.querySelector('.logo'), series = top.querySelector('.series');
  const items = [['logo', logo], ['series', series]].filter(([, e]) => e && vis(e));
  for (const [n, e] of items) {
    let r = drawn(e); if (getComputedStyle(e).overflow !== 'visible') { const c = e.getBoundingClientRect(); r = { left: Math.max(r.left, c.left), right: Math.min(r.right, c.right), top: Math.max(r.top, c.top), bottom: Math.min(r.bottom, c.bottom) }; } // text clipped by its own box (an ellipsis) only shows inside it
    if (r.left < -1 || r.right > vw + 1) out.push(`${n} outside the window (${Math.round(r.left)}–${Math.round(r.right)} of ${vw})`);
    for (const b of btns) if (hit(r, b.getBoundingClientRect())) out.push(`${n} crosses ${b.id ? '#' + b.id : '.' + b.className.split(' ').join('.')} (${n} ${Math.round(r.left)}–${Math.round(r.right)} × ${Math.round(r.top)}–${Math.round(r.bottom)}, button ${Math.round(b.getBoundingClientRect().left)}–${Math.round(b.getBoundingClientRect().right)})`);
  }
  // series above the title: their boxes (a text Range would include the font's tall ascent, e.g. Arabic)
  if (logo && vis(logo) && series && vis(series)) { const a = logo.getBoundingClientRect(), c = series.getBoundingClientRect(); if (hit(a, c)) out.push('logo crosses the series link'); }
  // the title must be shown whole (no ellipsis / clipping)
  if (logo && vis(logo)) logo.querySelectorAll('b, small, span').forEach(e => { if (vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push(`title cut: “${e.textContent.trim().slice(0, 24)}” (${e.scrollWidth}>${e.clientWidth})`); });
  for (const b of btns.filter(b => b.matches('.ib'))) {
    const r = b.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; let miss = 0;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const hw = Math.min(44, r.width) / 2 - 1, x = cx - hw + i * hw / 3, y = cy - 21 + j * 7; if (x < 0 || x >= vw || y < 0) continue; const el = document.elementFromPoint(x, y); if (!el || el.closest('.ib') !== b) miss++; }
    if (miss) out.push(`tap area under 44 px: ${b.id ? '#' + b.id : '.' + b.className.split(' ').join('.')} (${Math.round(r.width)}×${Math.round(r.height)}, ${miss} of 49 points miss)`);
  }
  const tr = top.getBoundingClientRect(); if (top.scrollWidth > top.clientWidth + 1) out.push(`header spills sideways (${top.scrollWidth} > ${top.clientWidth})`);
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  return out;
};
(async () => {
  const srv = base;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let checks = 0;
  for (const pg of PAGES) for (const [w, h, mob] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    await ctx.route(/googleapis|firebase|gstatic\.com\/firebasejs/, r => r.abort());
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('hc')) { sessionStorage.setItem('hc', 1); localStorage.setItem('sudoku-gmtip', new Date().toISOString()); } } catch (e) {} });
    const p = await ctx.newPage();
    for (const lang of LANGS) {
      if (!p.url().startsWith(srv)) await p.goto(`${srv}${pg}/`, { waitUntil: 'load' });
      await p.evaluate(l => { try { localStorage.setItem('aicoding-lang', l); } catch (e) {} }, lang);   // ひとふでライン reads the site language only
      await p.goto(`${srv}${pg}/?lang=${lang}`, { waitUntil: 'load' }); await p.waitForTimeout(700);
      // close a first-run tutorial / dialog if one covers the page (it does not change the header)
      await p.evaluate(() => { // the welcome sheet / daily stamp dialog may cover the header on a first visit: set aside whatever sits on top of the header buttons
        for (let k = 0; k < 8; k++) { let moved = false; document.querySelectorAll('header.top .ib').forEach(b => { const r = b.getBoundingClientRect(); let e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || e.closest('header.top')) return; while (e.parentElement && e.parentElement !== document.body && !/fixed|absolute/.test(getComputedStyle(e).position)) e = e.parentElement; e.style.setProperty('display', 'none', 'important'); moved = true; }); if (!moved) break; }
      });
      const r = await p.evaluate(probe); checks++;
      r.forEach(x => problems.push(`${pg} ${w}px ${lang}: ${x}`));
      if (SHOTS && (mob || lang === 'ja' || lang === 'ar')) { const hh = await p.evaluate(() => { const t = document.querySelector('header.top'); return t ? Math.ceil(t.getBoundingClientRect().bottom) + 8 : 120; }); await p.screenshot({ path: path.join(SHOTS, `${pg}-${w}-${lang}.png`), clip: { x: 0, y: 0, width: w, height: Math.min(h, mob ? Math.max(hh, 160) : 260) } }); }
    }
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`header: ${checks} screens checked (${PAGES.join(', ')}), ${uniq.length} problems`);
  uniq.slice(0, 3000).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
