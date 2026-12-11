#!/usr/bin/env node
/* サムクロス — layout check (playwright + Chrome). node sumcross/tools/layout.js [baseURL] [--shots dir] [--langs all]
   Screens: home, a level, play (a rule stage), the clear card, settings, rankings (?mock=1), the rules tour (pages 1, 4, 7).
   Sizes: PC 1920×1080, 1366×768, phone 390×844, 360×740, phone sideways 844×390; skins: none, a light one, a dark one (home, play).
   Finds: anything wider than the window (horizontal overflow), text cut by its box (scrollWidth > clientWidth on
   buttons / labels), buttons whose label wraps to two lines, text under 12 px (body text under 14 px on phones / 15 px on PC),
   the play screen's bars overlapping the board, the board under 60 % of the free height, controls off screen. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8802/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--langs') ? ALL : args.includes('--lang') ? args[args.indexOf('--lang') + 1].split(',') : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]].filter(([w]) => !args.includes('--sizes') || args[args.indexOf('--sizes') + 1].split(',').includes(String(w)));
const SKINS = ['', 'LIGHT', 'DARK'];
const probe = () => {
  const out = [], vw = innerWidth, vh = innerHeight, vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const scr = document.body.dataset.screen, phone = vw < 760 || matchMedia('(pointer: coarse)').matches;
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  document.querySelectorAll('button, .btn, a.ib, .lvnm, .lvno, .dlab, .dval, .rtag, .htext b, .htext small, h2, h3, .srow > span, .pinfo small, .pinfo b, .ptime, .ctitle, .cline, .th span, .lg, .rtabs button, .hfr-head h2, .hfr-nav button').forEach(e => {
    if (!vis(e) || e.closest('[hidden]')) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), name = (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' “' + (e.textContent || '').trim().slice(0, 18) + '”';
    if (e.closest('.mw, .clearov, #play, #home, #level') && (r.right > vw + 1 || r.left < -1)) out.push(`off screen sideways: ${name}`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && !e.matches('.ib, .cb, .pb')) out.push(`cut: ${name} (${e.scrollWidth}>${e.clientWidth})`);
    if (fs < 12 && (e.textContent || '').trim().length > 1 && !e.matches('sup') && !e.closest('.tabs')) out.push(`small text ${fs}px: ${name}`);
    if (e.matches('.btn, .rtabs button, .dt, .hfr-nav button') && (e.textContent || '').trim()) { const lh = parseFloat(cs.lineHeight) || fs * 1.3, inner = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); const sp = e.querySelector('span:not(.arw):not(.meter)'); const tr = (sp || e).getClientRects(); if (!e.matches('.dt') && tr.length && (sp ? sp.getBoundingClientRect().height : 0) > lh * 1.6) out.push(`label wraps: ${name}`); }
  });
  // body text sizes
  document.querySelectorAll('.rcard p, .hfr-body, .hfr-sec p, .cnote, .rmsg, .hfr-q').forEach(e => { if (!vis(e)) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < (phone ? 14 : 15) - .01) out.push(`body text ${fs}px: .${String(e.className).split(' ')[0]}`); });
  if (scr === 'play' && !document.querySelector('.mw:not([hidden])') && document.getElementById('clearOv').hidden) {
    const b = document.querySelector('.pbar').getBoundingClientRect(), c = document.querySelector('.pctl').getBoundingClientRect(), bd = document.getElementById('pBoardWrap').getBoundingClientRect();
    const hit = (A, B2) => A.left < B2.right - 1 && A.right > B2.left + 1 && A.top < B2.bottom - 1 && A.bottom > B2.top + 1; if (hit(bd, b)) out.push('board under the top bar'); if (hit(bd, c)) out.push('board under the controls');
    if (c.bottom > vh + 1) out.push(`controls below the screen (${c.bottom} > ${vh})`);
    const side = c.height > c.width, free = vh - b.height - (side ? 0 : c.height); if (Math.min(bd.height, bd.width) < Math.min(free, vw) * .6 && bd.height < free * .6) out.push(`board small: ${bd.width}×${bd.height}`);
    const B = window.SumApp && SumApp.board; if (B && B.puzzle) { const m = B.metrics, P = B.puzzle; for (let g = 0; g < P.W * P.H; g++) { const x = m.ox + (g % P.W) * m.cell, y = m.oy + Math.floor(g / P.W) * m.cell, r = bd.left, t = bd.top; if (r + x < bd.left - 1 || r + x + m.cell > bd.right + 1 || t + y < bd.top - 1 || t + y + m.cell > bd.bottom + 1) { out.push('a cell outside the board'); break; } } if (m.cell < (phone ? 30 : 34)) out.push(`cells small: ${m.cell.toFixed(1)}px`); }
  }
  return out;
};
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let checks = 0;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(l => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); localStorage.setItem('aicoding-lang', l);
      localStorage.setItem('aicoding-sumcross', JSON.stringify({ seenRule: { f: 1, u: 1, r: 1, k: 1, t: 1 }, st: { '1-1': { s: 3, t: 4200 }, '1-2': { s: 2, t: 6100 } }, name: 'テスト', gift: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); }, lang);
    await p.goto(base + 'sumcross/?mock=1', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); });
    const skins = lang === 'ja' ? SKINS : [''];
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`) }); };
    const run = async tag => { await p.waitForTimeout(450); const r = await p.evaluate(probe); checks++; r.forEach(x => { const m = `${w}×${h} ${lang} ${tag}: ${x}`; if (!problems.includes(m)) console.log('  ' + m); problems.push(m); }); await shot(tag); };
    for (const sk of skins) {
      // a skin worn: the first light / dark one of the shared skins (tried on, not saved)
      await p.evaluate(k => { const S = window.SharedSkins; if (!S) return; const ids = (typeof S.list === 'function' ? S.list() : S.list).map(x => x.id || x); const id = !k ? '' : ids.find(i => { const I = S.info(i); return I && (k === 'DARK' ? I.dark : !I.dark); }) || ''; SumApp.M.previewSkin(id); }, sk);
      await p.evaluate(() => { SumApp.show('home'); });
      await run('home' + (sk ? '-' + sk : ''));
      await p.evaluate(() => SumApp.play(11, 4)); await run('play' + (sk ? '-' + sk : ''));
    }
    await p.evaluate(() => { SumApp.show('home'); document.querySelector('#tabs button[data-t="stages"]').click(); }); await run('stages');
    await p.evaluate(() => { document.querySelector('#lvGrid .lv').click(); }); await run('level');
    await p.evaluate(() => SumApp.play(19, 49)); await run('play-big');
    await p.evaluate(() => SumApp.play(0, 0)); await run('play-small');
    // the clear card: all but one digit through the engine, the last by the pad
    await p.evaluate(() => SumApp.play(3, 2)); await p.waitForFunction(() => SumApp.board && SumApp.G && SumApp.board.puzzle); await p.waitForTimeout(300);
    await p.evaluate(() => { const B = SumApp.board, P = B.puzzle, s = P.ans; for (let i = 0; i < P.N - 1; i++) B.set(i, s[i]); SumApp.G.t0 = performance.now() - 8400; B.select(P.N - 1); });
    await p.waitForTimeout(200);
    await p.evaluate(() => { const B = SumApp.board, P = B.puzzle, k = document.querySelector(`#pNum .nk[data-d="${P.ans[P.N - 1]}"]`); if (k) k.click(); else B.input(P.ans[P.N - 1]); });
    await p.waitForTimeout(2300); await run('clear');
    await p.evaluate(() => SumApp.closeClear());
    await p.evaluate(() => { SumApp.show('home'); document.querySelector('#tabs button[data-t="var"]').click(); }); await p.waitForTimeout(500); await run('variants');
    await p.evaluate(() => { SumApp.show('home'); document.querySelector('#tabs button[data-t="rec"]').click(); }); await run('records');
    await p.evaluate(() => { SumApp.show('home'); (document.getElementById('btnSet') || { click() {} }).click(); }); await run('settings');
    await p.evaluate(() => { (document.getElementById('sClose') || { click() {} }).click(); }); await p.waitForTimeout(200);
    for (const pg of [0, 1, 5, 8]) { await p.evaluate(n => { SumApp.openRules(n); }, pg); await p.waitForTimeout(700); await run('rules' + pg); await p.evaluate(() => window.SumRules && SumRules.close()); }
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 80).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
