#!/usr/bin/env node
/* すうじループ — layout check (playwright + Chrome). node slither/tools/layout.js [baseURL] [--shots dir] [--langs all]
   Screens: home, a level, play (a rule stage), the clear card, settings, rankings (?mock=1), the rules tour (pages 1, 4, 7).
   Sizes: PC 1920×1080, 1366×768, phone 390×844, 360×740, phone sideways 844×390; themes: all 6 on home and play.
   Finds: anything wider than the window (horizontal overflow), text cut by its box (scrollWidth > clientWidth on
   buttons / labels), buttons whose label wraps to two lines, text under 12 px (body text under 14 px on phones / 15 px on PC),
   the play screen's bars overlapping the board, the board under 60 % of the free height, controls off screen. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--langs') ? ALL : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]].filter(s => !args.includes('--only') || args[args.indexOf('--only') + 1].split(',').includes(s[0] + 'x' + s[1]));   // --only 844x390,360x740: a part of the sizes (the machine is busy)
const THEMES = ['base-cyan', 'base-amber', 'base-pink', 'lite-amber'];   // skins (the page hue); every board is the night glass
const probe = () => {
  const out = [], vw = innerWidth, vh = innerHeight, vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const scr = document.body.dataset.screen, phone = vw < 760 || matchMedia('(pointer: coarse)').matches;
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  document.querySelectorAll('button, .btn, a.ib, .lvnm, .lvno, .dlab, .dval, .rtag, .htext b, .htext small, h2, h3, .srow > span, .pinfo small, .pinfo b, .ptime, .ctitle, .cline, .th span, .lg, .rtabs button, .hfr-head h2, .hfr-nav button').forEach(e => {
    if (!vis(e) || e.closest('[hidden]')) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), name = (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' “' + (e.textContent || '').trim().slice(0, 18) + '”';
    if (e.closest('.mw, .clearov, #play, #home, #level') && (r.right > vw + 1 || r.left < -1)) out.push(`off screen sideways: ${name}`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && !e.matches('.ib, .cb, .pb')) out.push(`cut: ${name} (${e.scrollWidth}>${e.clientWidth})`);
    if (fs < 12 && (e.textContent || '').trim().length > 1 && !e.matches('sup')) out.push(`small text ${fs}px: ${name}`);
    if (e.matches('.btn, .rtabs button, .dt, .hfr-nav button') && (e.textContent || '').trim()) { const lh = parseFloat(cs.lineHeight) || fs * 1.3, inner = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); const sp = e.querySelector('span:not(.arw):not(.meter)'); const tr = (sp || e).getClientRects(); if (!e.matches('.dt') && tr.length && (sp ? sp.getBoundingClientRect().height : 0) > lh * 1.6) out.push(`label wraps: ${name}`); }
  });
  // body text sizes
  document.querySelectorAll('.rcard p, .hfr-body, .hfr-sec p, .cnote, .rmsg, .hfr-q').forEach(e => { if (!vis(e)) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < (phone ? 14 : 15) - .01) out.push(`body text ${fs}px: .${String(e.className).split(' ')[0]}`); });
  if (scr === 'play' && !document.querySelector('.mw:not([hidden])') && document.getElementById('clearOv').hidden) {
    const b = document.querySelector('.pbar').getBoundingClientRect(), c = document.querySelector('.pctl').getBoundingClientRect(), bd = document.getElementById('pBoardWrap').getBoundingClientRect();
    const hit = (A, B2) => A.left < B2.right - 1 && A.right > B2.left + 1 && A.top < B2.bottom - 1 && A.bottom > B2.top + 1; if (hit(bd, b)) out.push('board under the top bar'); if (hit(bd, c)) out.push('board under the controls');
    if (c.bottom > vh + 1) out.push(`controls below the screen (${c.bottom} > ${vh})`);
    const side = c.height > c.width, free = vh - (b.height > b.width ? 0 : b.height) - (side ? 0 : c.height); if (Math.min(bd.height, bd.width) < Math.min(free, vw) * .6 && bd.height < free * .6) out.push(`board small: ${bd.width}×${bd.height}`);
    const B = window.SlitherApp && SlitherApp.board; if (B && B.puzzle) { if (B.unit < (vh < vw ? 36 : vw < 400 ? 31.5 : 30)) out.push(`cells small: ${B.unit.toFixed(1)}px`); for (let i = 0; i < B.puzzle.G.nP; i++) { const [x, y] = B.pointXY(i); if (x < bd.left + 4 || x > bd.right - 4 || y < bd.top + 4 || y > bd.bottom - 4) { out.push('a point outside the board'); break; } } }
  }
  return out;
};
(async () => {
  const b = await chromium.launch();
  const problems = []; let checks = 0;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(l => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); localStorage.setItem('aicoding-lang', l); localStorage.setItem('aicoding-slither', JSON.stringify({ seenRule: { c: 1, t: 1 }, st: { '1-1': { s: 3, t: 4200 }, '1-2': { s: 2, t: 6100 } }, name: 'テスト', giftSeen: 1, gift: 1 })); }, lang);
    await p.goto(base + 'slither/?mock=1', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const themes = lang === 'ja' ? THEMES : ['leaf'];
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`) }); };
    const run = async tag => { await p.waitForTimeout(450); const r = await p.evaluate(probe); checks++; r.forEach(x => problems.push(`${w}×${h} ${lang} ${tag}: ${x}`)); await shot(tag); };
    for (const th of themes) {
      await p.evaluate(t => { const d = JSON.parse(localStorage.getItem('aicoding-slither')); d.hskin = t; d.hsk = { [t]: 1 }; localStorage.setItem('aicoding-slither', JSON.stringify(d)); }, th);
      await p.evaluate(() => { SlitherApp.show('home'); }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
      await p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) { const x = document.getElementById('mX'); if (x) x.click(); } }); await p.waitForTimeout(200);
      await run('home-' + th);
      await p.evaluate(() => SlitherApp.play(9, 0)); await run('play-' + th);
    }
    await p.evaluate(() => document.querySelector('#lvGrid .lv') ? document.querySelector('#lvGrid .lv').click() : null); await p.evaluate(() => { SlitherApp.show('home'); document.querySelector('#lvGrid .lv').click(); }); await run('level');
    await p.evaluate(() => SlitherApp.play(19, 29)); await run('play-big');
    // the clear card: finish a stage through the engine
    await p.evaluate(() => { SlitherApp.play(0, 3); });
    await p.waitForTimeout(400);
    await p.evaluate(() => { const B = SlitherApp.board, P = B.puzzle, sol = SlitherEngine.solution(P), es = []; sol.forEach((v, e) => { if (v) es.push(e); }); const last = es.pop(); B.set(es.map(e => [e, 1])); SlitherApp.G.acc = 8400; const [x, y] = B.edgeXY(last), cv = document.getElementById('board');
      const ev = t => cv.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', button: 0 })); ev('pointerdown'); ev('pointerup'); });
    await p.waitForTimeout(2300); await run('clear');
    await p.evaluate(() => SlitherApp.closeClear());
    await p.evaluate(() => { SlitherApp.show('home'); (document.getElementById('btnSet') || { click() {} }).click(); }); await run('settings');
    await p.evaluate(() => { (document.getElementById('sClose') || { click() {} }).click(); const rk = document.getElementById('btnRank') || document.querySelector('[data-open=rank], #pRank, .rankbtn'); if (rk) rk.click();   /* (2026-12-03) the rankings button left the header (#4542) */ }); await p.waitForTimeout(600); await run('rank');
    await p.evaluate(() => (document.getElementById('rClose') || { click() {} }).click());
    for (const pg of [0, 3, 5, 6]) { await p.evaluate(n => { SlitherApp.openRules(n); }, pg); await p.waitForTimeout(500); await run('rules' + pg); await p.evaluate(() => window.SlitherRules && SlitherRules.close()); }
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 60).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
