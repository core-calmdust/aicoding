#!/usr/bin/env node
/* キノコスイーパー — layout check (playwright + Chrome, its own little server). node mines/tools/layout.js [--shots dir] [--langs all] [--skins all]
   Screens: home (each tab), a chapter's map, play (small and the biggest board), the burst card, the clear card, settings,
   rankings (?mock=1), the rules course (pages 1, 2, 6), a lesson, the time attack tab, the lessons tab.
   Sizes: PC 1920×1080, 1366×768, phone 390×844, 360×740, phone sideways 844×390; skins (light / dark materials): moss, snow, autumn, cave.
   Finds: anything wider than the window, text cut by its box, a button whose label wraps, text under 12 px (body text under 14 px on
   phones / 15 px on PC), the board under the bars, controls off screen, a cell under 30 px on a phone, board cells outside the board. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--langs') ? ALL : args.includes('--lang') ? [args[args.indexOf('--lang') + 1]] : ['ja', 'en', 'de', 'ru', 'ar'];
const SIZES0 = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]], SIZES = args.includes('--size') ? SIZES0.filter(s => s[0] === +args[args.indexOf('--size') + 1]) : SIZES0;
// --skins all: six of different materials; --skins every: all 35 (read from skins.js)
const SKINS = args.includes('--skins') ? (args[args.indexOf('--skins') + 1] === 'every' ? (() => { global.window = {}; require('../skins.js'); return window.MineSkins.list; })() : ['moss', 'snow', 'autumn', 'cave', 'pet-sakura', 'glow-vio']) : ['moss', 'snow'];
const probe = () => {
  const out = [], vw = innerWidth, vh = innerHeight, vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const scr = document.body.dataset.screen, phone = vw < 760 || matchMedia('(pointer: coarse)').matches;
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  document.querySelectorAll('button, .btn, a.ib, .lvnm, .lvno, .dlab, .dval, .rtag, .htext b, .htext small, h2, h3, .srow > span, .pinfo small, .pinfo b, .ptime, .ctitle, .cline, .rtabs button, .hfr-head h2, .hfr-nav button, .vnm, .lestx b, .tabest b, .pfc b').forEach(e => {
    if (!vis(e) || e.closest('[hidden]')) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), name = (e.id ? '#' + e.id : e.className ? '.' + String(e.className).split(' ')[0] : e.tagName) + ' “' + (e.textContent || '').trim().slice(0, 18) + '”';
    if (e.closest('.mw, .clearov, #play, #home, #level') && (r.right > vw + 1 || r.left < -1)) out.push(`off screen sideways: ${name}`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && !e.matches('.ib, .cb, .pb')) out.push(`cut: ${name} (${e.scrollWidth}>${e.clientWidth})`);
    if (fs < (e.closest('.tabs') ? 11 : 12) && (e.textContent || '').trim().length > 1 && !e.matches('sup')) out.push(`small text ${fs}px: ${name}`);
    if (e.matches('.btn, .rtabs button') && (e.textContent || '').trim()) { const tops = new Set(); const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest('small,sup,.arw,.gfree,i')) continue; const rg = document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(q => { if (q.width > 1) tops.add(Math.round(q.top / 4)); }); } if (tops.size > 1) out.push(`label wraps: ${name}`); }
  });
  document.querySelectorAll('.rcard p, .hfr-body, .hfr-sec p, .cnote, .rmsg, .pfc p, .lesd').forEach(e => { if (!vis(e)) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < (phone ? 14 : 15) - .01) out.push(`body text ${fs}px: .${String(e.className).split(' ')[0]}`); });
  if (scr === 'play' && !document.querySelector('.mw:not([hidden])') && document.getElementById('clearOv').hidden) {
    const b = document.querySelector('.pbar').getBoundingClientRect(), c = document.querySelector('.pctl').getBoundingClientRect(), bd = document.getElementById('pBoardWrap').getBoundingClientRect();
    const hit = (A, B2) => A.left < B2.right - 1 && A.right > B2.left + 1 && A.top < B2.bottom - 1 && A.bottom > B2.top + 1;   // (PC: the bar may stand beside the board, 左右)
    if (hit(bd, b)) out.push('board under the top bar'); if (hit(bd, c)) out.push('board under the controls');
    if (c.bottom > vh + 1) out.push(`controls below the screen (${c.bottom} > ${vh})`);
    const B = window.MinesApp && MinesApp.board; if (B && B.puzzle && B.layout) { const L = B.layout; if (phone && L.cs < 30) out.push(`cells small: ${L.cs.toFixed(1)} px`);
      const P = B.puzzle, live = i => !P.on || P.on[i]; let i0 = 0, i1 = P.N - 1; while (i0 < P.N - 1 && !live(i0)) i0++; while (i1 > 0 && !live(i1)) i1--;   // (hive) the first and last real cells: a void cell has no place
      const r0 = B.cellRect(i0), r1 = B.cellRect(i1), lab = { bottom: bd.top };
      [r0, r1].forEach(r => { if (r.x < -1 || r.y < -1 || r.x + r.s > bd.width + 1 || r.y + r.s > bd.height + 1) out.push('a cell outside the board'); });
      const top = Math.min(r0.y, r1.y) + bd.top; if (top < lab.bottom - 1) out.push('the label over the board'); }
  }
  return out;
};
(async () => {
  const srv = await require('./serve.js')(0), base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const problems = []; let checks = 0;
  const jobs = []; for (const sz of SIZES) for (const lang of LANGS) jobs.push([...sz, lang]);
  const one = async ([w, h, mob, lang]) => { const tj = Date.now();
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => problems.push(`${w}×${h} ${lang}: JS ${e.message}`));
    await p.addInitScript(l => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); const d = new Date(), q = n => String(n).padStart(2, '0'); localStorage.setItem('aicoding-lang', l);
      localStorage.setItem('aicoding-mines', JSON.stringify({ seenTech: { 2: 1, 3: 1, 4: 1 }, st: { '1-1': { s: 3, t: 4200 }, '1-2': { s: 2, t: 6100 } }, name: 'テスト', login: { last: `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`, n: 1 }, gift: 1, migSeen: 1, auto: false, hsk: { 'pet-sakura': 1, 'glow-vio': 1 } })); }, lang);
    await p.goto(base + 'mines/?mock=1', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`) }); };
    const run = async tag => { await p.waitForTimeout(350); const r = await p.evaluate(probe); checks++; r.forEach(x => { const m = `${w}×${h} ${lang} ${tag}: ${x}`; if (!problems.includes(m)) { problems.push(m); console.log('  ' + m); } }); await shot(tag); };
    const skins = lang === 'ja' ? SKINS : ['moss'];
    for (const sk of skins) {
      await p.evaluate(id => { const d = JSON.parse(localStorage.getItem('aicoding-mines')); d.hskin = id; d.hsk = Object.assign(d.hsk || {}, { [id]: 1 }); localStorage.setItem('aicoding-mines', JSON.stringify(d)); }, sk);
      await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
      for (const tab of ['daily', 'stages', 'ta', 'les', mob ? 'me' : 'rec']) { await p.evaluate(t => { MinesApp.show('home'); document.querySelector(`#tabs button[data-t="${t}"]`).click(); }, tab); await run(`home-${tab}-${sk}`); if (sk !== 'moss' && tab === 'daily') break; }
      await p.evaluate(() => MinesApp.play(4, 2)); await run('play-' + sk);
    }
    await p.evaluate(() => { MinesApp.show('home'); document.querySelector('#tabs button[data-t="stages"]').click(); document.querySelector('#lvGrid .lv').click(); }); await run('level');
    await p.evaluate(() => MinesApp.play(19, 29)); await run('play-big');
    // open the start and set a mushroom off: the burst card
    await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle; B.act('open', P.s); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle; for (let i = P.N - 1; i >= 0; i--) if (P.mines[i] && !B.state.open[i]) { B.act('open', i); break; } }); await p.waitForTimeout(1500); await run('burst');
    // the clear card: a small stage solved through the engine
    await p.evaluate(async () => { MinesApp.play(0, 3); await new Promise(r => setTimeout(r, 200)); const B = MinesApp.board, P = B.puzzle, E = MinesApp.E; B.act('open', P.s); for (let k = 0; k < 200 && !B.cleared; k++) { const st = B.state, K = E.knowFrom(P, st.open); for (let i = 0; i < P.N; i++) if (st.flag[i]) K[i] = 2; const s = E.step(P, K); if (!s) break; s.mines.forEach(i => { if (!st.flag[i]) B.act('flag', i); }); s.safe.forEach(i => { if (!st.open[i]) B.act('open', i); }); } });
    await p.waitForTimeout(2600); await run('clear');
    await p.evaluate(() => MinesApp.closeClear());
    await p.evaluate(() => { MinesApp.show('home'); document.getElementById('btnSet').click(); }); await run('settings');
    await p.evaluate(() => { (document.getElementById('sClose') || { click() {} }).click(); const rk = document.getElementById('pRk'); if (rk) rk.click(); }); await p.waitForTimeout(700); await run('rank');
    await p.evaluate(() => (document.getElementById('rClose') || { click() {} }).click());
    for (const pg of [0, 1, 6]) { await p.evaluate(n => MinesApp.openRules(n), pg); await p.waitForTimeout(900); await run('rules' + pg); await p.evaluate(() => window.MinesRules && MinesRules.close()); }
    await p.evaluate(() => MinesRules.lesson('p2')); await p.waitForTimeout(1000); await run('lesson'); await p.evaluate(() => MinesRules.close());
    await ctx.close(); console.log(`  · ${w}×${h} ${lang} ${((Date.now() - tj) / 1000).toFixed(0)} s`);
  };
  const PAR = +(process.env.PAR || 2); let at = 0; await Promise.all([...Array(PAR)].map(async () => { while (at < jobs.length) { const j = jobs[at++]; try { await one(j); } catch (e) { problems.push(`${j.slice(0, 2).join('×')} ${j[3]}: ${e.message.split('\n')[0]}`); } } }));
  await b.close(); srv.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 80).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
