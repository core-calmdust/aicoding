#!/usr/bin/env node
/* にょろろんアナゴン — layout check (playwright + Chrome; ひとふでライン's checker adapted). node nobiru/tools/layout.js [--shots dir] [--langs all]
   Screens: home, a level, play (a rule stage), the clear card, settings, rankings (?mock=1), the rules tour (pages 1, 4, 7).
   Sizes: PC 1920×1080, 1366×768, phone 390×844, 360×740, phone sideways 844×390; skins (the app's colours, light and dark): 6 on home and play.
   Finds: anything wider than the window (horizontal overflow), text cut by its box (scrollWidth > clientWidth on
   buttons / labels), buttons whose label wraps to two lines, text under 12 px (also the stage list's labels; a chapter's name broken inside a word; text cut with …), a cell under 40 css px on phones, the board not filling the height when held sideways, (body text under 14 px on phones / 15 px on PC),
   the play screen's bars overlapping the board, the board under 60 % of the free height, controls off screen. */
const path = require('path'), fs = require('fs');   // LAY_AQ=day|night: the aquarium's look
const W = require('./pw.js');
const args = process.argv.slice(2), base = W.BASE;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = process.env.LAY_L ? process.env.LAY_L.split(',') : args.includes('--langs') ? ALL : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]].filter(([w]) => !process.env.LAY_W || process.env.LAY_W.split(',').includes(String(w)));
const THEMES = ['nyoro-yellow', 'pyon-white', 'wafu-brown', 'hoshi-blue', 'kitsune-amber', 'niji-pink'];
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
  // (2026-12-04 review) the stage list's small labels, a chapter's name broken inside a word, a chapter's line cut short with …
  document.querySelectorAll('.stt .sno, .stt .sst, .stt .stm, .stjump b, .stjump small, .stgh b, .stgh span, .stgh small, .lvnm, .lvno, .ppal .prl').forEach(e => { if (!vis(e)) return; const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); if (fs < 12 - .01 && (e.textContent || '').trim()) out.push(`stage list text ${fs}px: .${String(e.className).split(' ')[0] || e.tagName}`); if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) out.push(`cut with …: ${(e.textContent || '').trim().slice(0, 16)}`); });
  document.querySelectorAll('.stjump b, .stgh b').forEach(e => { if (!vis(e)) return; const w = (e.textContent || '').trim(); if (!/[\u3000-\u9fff\uac00-\ud7af]/.test(w) && e.getClientRects().length && e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).lineHeight || 16) * 1.6) { const words = w.split(/\s+/), r = document.createRange(); let cut = words.length === 1; if (!cut) { /* a word whose letters sit on two lines */ let i = 0; for (const x of words) { const tn = e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild : null; if (!tn) break; const j = tn.data.indexOf(x, i); if (j < 0) break; r.setStart(tn, j); r.setEnd(tn, j + x.length); if (r.getClientRects().length > 1) { cut = true; break; } i = j + x.length; } } if (cut) out.push(`chapter name breaks inside a word: ${w}`); } });
  // body text sizes
  document.querySelectorAll('.rcard p, .hfr-body, .hfr-sec p, .cnote, .rmsg, .hfr-q').forEach(e => { if (!vis(e)) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < (phone ? 14 : 15) - .01) out.push(`body text ${fs}px: .${String(e.className).split(' ')[0]}`); });
  if (scr === 'play' && !document.querySelector('.mw:not([hidden])') && document.getElementById('clearOv').hidden) {
    const b = document.querySelector('.pbar').getBoundingClientRect(), c = document.querySelector('.pctl').getBoundingClientRect(), bd = document.getElementById('pBoardWrap').getBoundingClientRect();
    const hit0 = (A, B2) => A.left < B2.right - 1 && A.right > B2.left + 1 && A.top < B2.bottom - 1 && A.bottom > B2.top + 1, wideP = !!(document.getElementById('pSide') && document.getElementById('pSide').offsetParent);   /* (2026-12-05 wide windows: the bar is a plate at the board's left) */
    if (wideP || document.documentElement.dir === 'rtl' ? hit0(bd, b) : b.width > b.height ? bd.top < b.bottom - 1 : bd.left < b.right - 1) out.push('board under the top bar');   /* (held sideways the bar is a column at the left) */ const hit = (A, B2) => A.left < B2.right - 1 && A.right > B2.left + 1 && A.top < B2.bottom - 1 && A.bottom > B2.top + 1; if (hit(bd, c)) out.push('board under the controls');
    if (c.bottom > vh + 1) out.push(`controls below the screen (${c.bottom} > ${vh})`);
    const side = c.height > c.width, free = vh - b.height - (side ? 0 : c.height); if (Math.min(bd.height, bd.width) < Math.min(free, vw) * .6 && bd.height < free * .6) out.push(`board small: ${bd.width}×${bd.height}`);
    const B = window.NobiApp && NobiApp.board; if (B && B.puzzle && phone && B.metrics.cs < 40 - .01) out.push(`cell ${B.metrics.cs.toFixed(1)} css px (< 40)`);
    if (vw > vh && phone && B && B.puzzle) { const free = vh - (side ? 0 : c.height) - (b.height < vh * .5 ? b.height : 0); if (bd.height < free * .8) out.push(`sideways: board ${Math.round(bd.height)} of ${Math.round(free)} px high`); }
    if (B && B.puzzle) { for (let i = 0; i < B.puzzle.n; i++) { if (B.puzzle.wall[i]) continue; const [x0, y0] = B.cellXY(i), cr = document.getElementById('board').getBoundingClientRect(), x = cr.left + x0, y = cr.top + y0; if (x < bd.left + 4 || x > bd.right - 4 || y < bd.top + 4 || y > bd.bottom - 4) { out.push('a cell outside the board'); break; } } }
  }
  return out;
};
(async () => {
  const b = await W.browser();
  const problems = []; let checks = 0;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await W.context(b, { viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(([l, AQ]) => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); localStorage.setItem('aicoding-lang', l); if (AQ) localStorage.setItem('aicoding-nobiru-aq', AQ); localStorage.setItem('aicoding-nobiru', JSON.stringify({ seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, st: { '1-1': { s: 3, t: 4200 }, '1-2': { s: 2, t: 6100 } }, name: 'テスト' })); }, [lang, process.env.LAY_AQ || '']);
    await p.goto(base + 'nobiru/?mock=1', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const themes = lang === 'ja' ? THEMES : ['leaf'];
    const shot = async n => { if (SHOTS) try { await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`), timeout: 90000 }); } catch (e) { console.log(`  (no screenshot ${w}×${h} ${lang} ${n}: ${e.message.split('\n')[0]})`); } };   // (a loaded machine: a slow picture is not a layout problem)
    const run = async tag => { await p.waitForTimeout(450); const r = await p.evaluate(probe); checks++; r.forEach(x => { const m = `${w}×${h} ${lang} ${tag}: ${x}`; if (!problems.includes(m)) console.log('  ' + m); problems.push(m); }); await shot(tag); };
    for (const th of themes) {
      await p.evaluate(t => { const d = JSON.parse(localStorage.getItem('aicoding-nobiru')); d.hskin = t; d.hsk = { [t]: 1 }; localStorage.setItem('aicoding-nobiru', JSON.stringify(d)); }, th);
      await p.evaluate(() => { NobiApp.show('home'); }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
      await run('home-' + th);
      await p.evaluate(() => NobiApp.play(9, 10)); await run('play-' + th);
    }
    await p.evaluate(() => document.querySelector('#lvGrid .lv') ? document.querySelector('#lvGrid .lv').click() : null); await p.evaluate(() => { NobiApp.show('home'); document.querySelector('#lvGrid .lv').click(); }); await run('level');
    await p.evaluate(() => NobiApp.play(11, 29)); await run('play-big');
    // the clear card: finish a stage through the engine
    await p.evaluate(() => { NobiApp.play(0, 3); });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E, sol = P.sol, st = E.newState(P); for (let i = 1; i < sol.length - 1; i++) { if (st.path.length > i) continue; E.move(P, st, E.dirOf(P, st.path[st.path.length - 1], sol[i])); } B.load(P, st); NobiApp.G.running = true; NobiApp.G.t0 = performance.now() - 8400; });
    await p.waitForTimeout(200);
    await p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, st = B.state, E = NobiApp.E, d = E.legal(P, st)[0]; B.go(d); });
    await p.waitForTimeout(2300); await run('clear');
    await p.evaluate(() => NobiApp.closeClear());
    await p.evaluate(() => { NobiApp.show('home'); (document.getElementById('btnSet') || { click() {} }).click(); }); await run('settings');
    await p.evaluate(() => { (document.getElementById('sClose') || { click() {} }).click(); const rk = document.getElementById('btnRank') || document.querySelector('[data-open=rank], #pRank, .rankbtn'); if (rk) rk.click();   /* (2026-12-03) the rankings button left the header (#4542) */ }); await p.waitForTimeout(600); await run('rank');
    await p.evaluate(() => (document.getElementById('rClose') || { click() {} }).click());
    for (const pg of [0, 3, 6]) { await p.evaluate(n => { NobiApp.openRules(n); }, pg); await p.waitForTimeout(500); await run('rules' + pg); await p.evaluate(() => window.NobiRules && NobiRules.close()); }
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 60).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
