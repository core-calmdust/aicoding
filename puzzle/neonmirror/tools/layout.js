#!/usr/bin/env node
/* プリズマティカ — layout check (playwright). node neonmirror/tools/layout.js [baseURL] [--shots dir] [--langs all]
   Screens: home, a level, play (a rule stage), the clear card, settings, rankings (?mock=1), the rules tour (pages 1, 4, 7).
   Sizes: PC 1920×1080, 1366×768, 1280×720, 1024×768, phone 390×844, 360×740, phone sideways 844×390; skins: none, a light one, a dark one (home, play).
   Finds: anything wider than the window (horizontal overflow), text cut by its box (scrollWidth > clientWidth on
   buttons / labels), buttons whose label wraps to two lines, text under 12 px (body text under 14 px on phones / 15 px on PC),
   the play screen's bars overlapping the board, the information card needing a scroll (720 px and taller), the board under 60 % of the free height, controls off screen. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = ((u => u && u.replace(/\/?$/, '/'))(args.find(a => /^https?:/.test(a)))) || null;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--langs') ? ALL : args.includes('--lang') ? args[args.indexOf('--lang') + 1].split(',') : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES = [[1920, 1080, 0], [1366, 768, 0], [1280, 720, 0], [1024, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]].filter(([w]) => !args.includes('--sizes') || args[args.indexOf('--sizes') + 1].split(',').includes(String(w)));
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
    const ps = document.getElementById('pSide'); if (ps && vis(ps) && vh >= 720 && ps.scrollHeight > ps.clientHeight + 2) out.push(`the information card scrolls (${ps.scrollHeight} > ${ps.clientHeight})`);
    const B = window.NeonMirrorApp && NeonMirrorApp.board; if (B && B.puzzle) { const m = B.metrics, P = B.puzzle, pts = []; for (let k = 0; k < P.NP; k++) pts.push(B.portXY(k)); pts.push(B.cellXY(0), B.cellXY(P.W * P.H - 1)); const cr = document.getElementById('board').getBoundingClientRect(); if (pts.some(([x, y]) => x - m.lr < cr.left - 1 || x + m.lr > cr.right + 1 || y - m.lr < cr.top - 1 || y + m.lr > cr.bottom + 1)) out.push('a lamp outside the board'); if (m.cell < 26) out.push(`cells small: ${m.cell.toFixed(1)}px`); }
  }
  return out;
};
(async () => {
  const b = await chromium.launch(); const ROOT = path.join(__dirname, '..', '..', '..'), BASE = base || 'http://layout.test/';
  const MT = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
  const serve = ctx => base ? null : ctx.route(/^http:\/\/layout\.test\//, r => { let u = decodeURIComponent(new URL(r.request().url()).pathname); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MT[path.extname(f)] || 'application/octet-stream' }); });
  const problems = []; let checks = 0;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    await serve(ctx); const p = await ctx.newPage(); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(l => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); localStorage.setItem('aicoding-lang', l);
      localStorage.setItem('aicoding-neonmirror', JSON.stringify({ seenRule: { m: 1, b: 1, s: 1, c: 1 }, st: { '1-1': { s: 3, t: 4200 }, '1-2': { s: 2, t: 6100 } }, name: 'テスト', gift: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); }, lang);
    await p.goto(BASE + 'neonmirror/?mock=1', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); });
    const skins = lang === 'ja' ? SKINS : [''];
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`) }); };
    const run = async tag => { await p.waitForTimeout(450); const r = await p.evaluate(probe); checks++; r.forEach(x => { const m = `${w}×${h} ${lang} ${tag}: ${x}`; if (!problems.includes(m)) console.log('  ' + m); problems.push(m); }); await shot(tag); };
    for (const sk of skins) {
      // a skin worn: the first light / dark one of the shared skins (tried on, not saved)
      await p.evaluate(k => { const S = window.SharedSkins; if (!S) return; const ids = (typeof S.list === 'function' ? S.list() : S.list).map(x => x.id || x); const id = !k ? '' : ids.find(i => { const I = S.info(i); return I && (k === 'DARK' ? I.dark : !I.dark); }) || ''; NeonMirrorApp.M.previewSkin(id); }, sk);
      await p.evaluate(() => { NeonMirrorApp.show('home'); });
      await run('home' + (sk ? '-' + sk : ''));
      await p.evaluate(() => NeonMirrorApp.play(11, 4)); await run('play' + (sk ? '-' + sk : ''));
    }
    await p.evaluate(() => { NeonMirrorApp.show('home'); document.querySelector('#tabs button[data-t="stages"]').click(); }); await run('stages');
    await p.evaluate(() => { document.querySelector('#lvGrid .lv').click(); }); await run('level');
    await p.evaluate(() => NeonMirrorApp.play(19, 29)); await run('play-big');
    await p.evaluate(() => NeonMirrorApp.play(0, 0)); await run('play-small');
    // the clear card: a ray, every hole marked, then 「答え合わせ」 — by real taps
    await p.evaluate(() => NeonMirrorApp.play(3, 2)); await p.waitForFunction(() => NeonMirrorApp.board && NeonMirrorApp.G && NeonMirrorApp.board.puzzle === NeonMirrorApp.G.bp); await p.waitForTimeout(500);
    { const q = await p.evaluate(() => { const B = NeonMirrorApp.board, P = B.puzzle; NeonMirrorApp.G.t0 = performance.now() - 8400; return { lamp: B.portXY(0) }; });
      const tap = (x, y) => mob ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
      await tap(q.lamp[0], q.lamp[1]); await p.waitForTimeout(1300); await p.evaluate(() => { const B = NeonMirrorApp.board; B.puzzle.A.forEach(([c, v]) => B.mark(c, v, 'force')); });
      await p.evaluate(() => document.getElementById('cCheck').click()); }
    await p.waitForTimeout(2300); await run('clear');
    await p.evaluate(() => NeonMirrorApp.closeClear());
    await p.evaluate(() => { NeonMirrorApp.show('home'); document.querySelector('#tabs button[data-t="rec"]').click(); }); await run('records');
    await p.evaluate(() => { NeonMirrorApp.show('home'); (document.getElementById('btnSet') || { click() {} }).click(); }); await run('settings');
    await p.evaluate(() => { (document.getElementById('sClose') || { click() {} }).click(); }); await p.waitForTimeout(200);
    for (const pg of [0, 1, 5, 8]) { await p.evaluate(n => { NeonMirrorApp.openRules(n); }, pg); await p.waitForTimeout(700); await run('rules' + pg); await p.evaluate(() => window.NeonMirrorRules && NeonMirrorRules.close()); }
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 80).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
