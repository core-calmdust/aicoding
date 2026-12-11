#!/usr/bin/env node
/* 結果のシェア — the seven puzzles that got すうじループ's share (2026-12-07 ユーザー「同じ形のシェアを付ける」; shared/sharecard.js):
   はちみつスイーパー (mines) · 橋をかけろ (hashi) · ヴォイドスコープ (blackhole) · プリズマティカ (neonmirror) · ひとふでライン (hitofude) · さんすうクロス (mathcross) · にょろろんアナゴン (nobiru) ·
   まいにち数独 (sudoku) · すぴーど数独 (speed-sudoku).
   node tools/share-puzzles.js [baseURL] [--only g1,g2] [--shots dir]
   On an iPhone-like page (390×844, touch) and a PC (1366×768), each game:
   - today's ふつう (すぴーど: the 30-second one) played to its result (the board finished by the game's own solution, the last move
     or the whole line by taps where the game takes taps) → the result has the share button (44 px or more, on top) and the other
     buttons keep their arrangement → a real tap opens the sheet: the 1200×630 card, the social sites (44 px or more), save · copy
     text, × closes it. The line is the game's (nothing of the answer: no run of the board's digits).
   - home: the solved card of today's puzzles has a round share button (44 px), the unsolved ones none; a tap opens the same sheet
     and does not start the puzzle.
   - a stage (where the game has stages) shares too. Arabic: the sheet right to left. No page errors.
   --shots: the sheets and the cards (…/<game>-card.png, the 1200×630 picture itself). */
const path = require('path'), fs = require('fs');
const { fixUrl } = require('./gamedirs.js');   // (games moved into category folders: open them where they are now)
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8811/').replace(/\/?$/, '/');
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
const md = (() => { const [, m, d] = today.split('-'); return (+m) + '/' + (+d); })();
const login = { last: today, n: 1 };

// the four games built like すうじループ (home tabs, #dailyP cards, #clearOv)
const tabGame = (g, app, seed, solve, stage) => ({
  seed: { ['aicoding-' + g]: Object.assign({ gift: 1, migSeen: 1, login, auto: false, name: 'しぇあ' }, seed) },
  url: g + '/?nofreeze&mock=1', app,
  async daily(h) { await h.tapSel('#tabs button[data-t="daily"]'); await h.p.waitForTimeout(500);
    await h.p.waitForFunction(() => !document.querySelector('#dailyP .dcard[data-k="m"] .dart.wait'), null, { timeout: 60000 }).catch(() => {});
    await h.tapSel('#dailyP .dcard[data-k="m"]'); await h.p.waitForTimeout(1200); await h.closePops(); },
  solve, result: '#clearOv:not([hidden]) .cbox', share: '#clearOv .cshr .scbtn', row: '#clearOv .cact .btn',
  async home(h) { await h.p.evaluate(a => { window[a].closeClear(); window[a].show('home'); }, app); await h.p.waitForTimeout(300); await h.tapSel('#tabs button[data-t="daily"]'); await h.p.waitForTimeout(600); },
  homeBtn: '#dailyP .dshr[data-k="m"]', homeOther: '#dailyP .dshr[data-k="h"]',
  async stage(h) { await h.p.evaluate(a => window[a].closeClear && window[a].closeClear(), app); await h.p.evaluate(stage); await h.p.waitForTimeout(1200); await h.closePops(); },
  line: (T, D) => new RegExp('^' + T + ' ' + md + ' ' + D + ' ⏱'),
});
const GAMES = {
  hitofude: tabGame('hitofude', 'HitoApp', { seenRule: { o: 1, d: 1, c: 1 } }, async h => {
    await h.p.waitForFunction(() => HitoApp.board && HitoApp.G && HitoApp.board.puzzle === HitoApp.G.bp && !HitoApp.G.done, null, { timeout: 20000 }).catch(() => {}); await h.p.waitForTimeout(1200);
    await h.p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P), pts = [B.localXY(r.start)].concat(r.path.map(m => B.localXY(m.to)));
      B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); });
  }, () => HitoApp.play(0, 2)),   // (a stage of straight lines: the synthetic drag goes straight)
  mines: tabGame('mines', 'MinesApp', { st: {}, seenTech: { 2: 1, 3: 1, 4: 1 } }, async h => {
    await h.p.waitForFunction(() => MinesApp.board && MinesApp.board.puzzle && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P, null, { timeout: 30000 }); await h.p.waitForTimeout(400);
    const last = await h.p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, E = MinesApp.E, st = E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if (!P.mines[i] && (!P.on || P.on[i])) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); return last; });
    const [x, y] = await h.p.evaluate(i => { const B = MinesApp.board, cv = document.getElementById('board'), q = cv.parentNode.getBoundingClientRect(), r = B.cellRect(i); return [q.left + r.x + r.s / 2, q.top + r.y + r.s / 2]; }, last);
    await h.tap(x, y);
  }, () => MinesApp.play(1, 0)),
  nobiru: tabGame('nobiru', 'NobiApp', { seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, st: { '1-1': { s: 3, t: 4000 } } }, async h => {
    await h.p.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } });
  }, () => NobiApp.play(0, 1)),
  blackhole: Object.assign(tabGame('blackhole', 'BlackHoleApp', { seenRule: { h: 1, b: 1, r: 1, m: 1, k: 1 } }, async h => {
    await h.p.waitForTimeout(600);
    const q = await h.p.evaluate(() => { const B = BlackHoleApp.board, P = B.puzzle; return { lamp: B.portXY(0), cells: P.A.filter(c => B.state.marks[c] !== 1).map(c => B.cellXY(c)) }; });
    await h.tap(q.lamp[0], q.lamp[1]); await h.p.waitForTimeout(1300);
    for (const [x, y] of q.cells) { await h.tap(x, y); await h.p.waitForTimeout(160); }
    await h.p.waitForTimeout(200); await h.p.evaluate(() => document.getElementById('cCheck').click());
  }, () => BlackHoleApp.play(1, 0)), { line: (T, D) => new RegExp('^' + T + ' ' + md + ' ' + D + ' 🔦\\d+本 ⏱') }),
  neonmirror: Object.assign(tabGame('neonmirror', 'NeonMirrorApp', { seenRule: { m: 1, b: 1, s: 1, c: 1 } }, async h => {
    await h.p.waitForTimeout(600);
    const q = await h.p.evaluate(() => { const B = NeonMirrorApp.board; return B.portXY(0); });
    await h.tap(q[0], q[1]); await h.p.waitForTimeout(1500);
    await h.p.evaluate(() => { const B = NeonMirrorApp.board, P = B.puzzle; P.A.forEach(([c, v]) => B.mark(c, v, 'force')); });
    await h.p.waitForTimeout(200); await h.p.evaluate(() => document.getElementById('cCheck').click());
  }, () => NeonMirrorApp.play(1, 0)), { line: (T, D) => new RegExp('^' + T + ' ' + md + ' ' + D + ' ⚡\\d+本 ⏱') }),
  hashi: tabGame('hashi', 'HashiApp', { seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 } }, async h => {
    const mv = await h.p.evaluate(() => { const B = HashiApp.board, P = B.puzzle, m = []; for (let e = 0; e < P.E; e++) for (let v = B.state.br[e]; v < P.sol[e]; v++) m.push([B.nodeXY(P.edges[e].a), B.nodeXY(P.edges[e].b)]); return m; });
    for (const [a, c] of mv) { await h.tap(a[0], a[1]); await h.p.waitForTimeout(50); await h.tap(c[0], c[1]); await h.p.waitForTimeout(90); }
  }, () => HashiApp.play(1, 0)),
  mathcross: {
    seed: { 'aicoding-mathcross': { set: { skin: 'paper', input: 'key', slots: true }, login, gift: 1, name: 'さんすう' }, 'aicoding-mathcross-rules-seen': '1' },
    url: 'puzzle/mathcross/?lang=ja',
    async daily(h) { await h.p.waitForSelector('#dailyCard .lv[data-lv="m"]'); await h.tapSel('#dailyCard .lv[data-lv="m"]'); await h.p.waitForTimeout(1200); await h.closePops(); },
    async solve(h) {   // every blank but the last by the game's own hint chain (clicks), the last by real taps: the cell, then its digits
      const last = await h.p.evaluate(() => { const G = MathCross.G, E = MathCrossEngine, d = () => G.debug(); let n = 0;
        for (let guard = 0; guard < 300; guard++) { const st = d(); const left = st.blanks.filter(v => st.cur[v] !== st.P.ans[v]); if (left.length <= 1) return left[0]; const hh = E.hint(st.P, st.cur.map((x, v) => st.P.given[v] == null ? x : null)); if (!hh) return -1; const v = hh.v, x = st.P.ans[v];
          if (d().sel !== v) document.querySelector(`.c.num[data-v="${v}"]`).click(); for (const ch of String(x)) document.querySelector(`#pad .tile[data-k="${ch}"]`).click(); n++; }
        return -1; });
      const ans = await h.p.evaluate(v => String(MathCross.G.debug().P.ans[v]), last);
      await h.tapSel(`.c.num[data-v="${last}"]`); for (const ch of ans) { await h.p.waitForTimeout(60); await h.tapSel(`#pad .tile[data-k="${ch}"]`); }
    },
    result: '#dlg .res', share: '#dlg .cshr .scbtn', row: '#dlg .df .btn',
    async home(h) { await h.p.evaluate(() => { MathCross.showView('home'); }); await h.p.waitForTimeout(200); await h.p.evaluate(() => { const x = document.querySelector('#dlg .dx'); if (x && !document.getElementById('ov').hidden) x.click(); }); await h.p.waitForTimeout(500); },
    homeBtn: '#dailyCard .dshr[data-lv="m"]', homeOther: '#dailyCard .dshr[data-lv="h"]',
    async stage(h) { await h.p.evaluate(() => { const x = document.querySelector('#dlg .dx'); if (x) x.click(); }); await h.p.evaluate(() => MathCross.startStage(0, 0)); await h.p.waitForTimeout(1200); await h.closePops(); },
    line: (T, D) => new RegExp('^' + T + ' ' + md + ' ' + D + ' ⏱'),
  },
  sudoku: {
    seed: { 'mainichi-sudoku-v1': { prof: { name: 'Tester', icon: -1, ch: 3 }, pts: 5000, ptsAll: 9000, icons: {}, ch: { 3: 1 }, mig2: { at: 1, coins: 0, n: 0, rows: [], gift: -1, seen: 1 }, daily: {}, seenTut: 1, seenHelp: 1, gm: 'su', homeTab: 'daily', mt: 1, login, claim: {}, f10: 1, gift: 1 } },
    url: 'puzzle/sudoku/?debug=1',
    async daily(h) { await h.p.waitForSelector('#todayDiffs .dbtn[data-d="m"]'); await h.tapSel('#todayDiffs .dbtn[data-d="m"]'); await h.p.waitForTimeout(1500); await h.closePops(); },
    async solve(h) {   // every cell but the last set by the game, the last by real taps: the cell, then its digit on the pad
      const last = await h.p.evaluate(() => { const S = window.__sudoku, G = S.G; let last = -1; for (let i = 0; i < 81; i++) if (!G.grid[i]) { if (last < 0) { last = i; continue; } S.setValue(i, G.sol[i]); } return last; });
      const d = await h.p.evaluate(i => window.__sudoku.G.sol[i], last);
      await h.tapSel(`#board .cell[data-i="${last}"]`); await h.p.waitForTimeout(100); await h.tapSel(`#pad .key[data-d="${d}"]`);
    },
    result: '#mRes.on #resBody', share: '#resBody [data-a="share"]', row: '#resBody .ract .btn:not([data-a="share"])',
    async home(h) { await h.p.evaluate(() => { location.hash = ''; }); await h.p.waitForTimeout(900); await h.p.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); }); await h.p.waitForTimeout(300); },
    homeBtn: '#todayDiffs .dshr[data-dd="m"]', homeOther: '#todayDiffs .dshr[data-dd="h"]',
    line: T => new RegExp('^' + T + ' ' + md + ' 🥈中級 ⏱'),   // (the line it always shared: the medal and the tier's name)
  },
  'speed-sudoku': {
    seed: { 'mainichi-sudoku-v1': { prof: { name: 'Tester', icon: -1, ch: 3 }, pts: 5000, ptsAll: 9000, icons: {}, ch: { 3: 1 }, mig2: { at: 1, coins: 0, n: 0, rows: [], gift: -1, seen: 1 }, daily: {}, seenTut: 1, seenHelp: 1, gm: 'sp', homeTab: 'daily', mt: 1, login, claim: {}, f10: 1, gift: 1,
      sp: { d: { [today]: { 60: { c: 7, t: 52000, p: 1840, a: 1, m: 1 } } }, st: { gs: { std: 1 } }, tut: 1, seen: 1 } } },
    url: 'puzzle/speed-sudoku/?debug=1', speed: true,
    async daily(h) { await h.p.waitForSelector('.sdbtn[data-sd="30"]'); await h.tapSel('.sdbtn[data-sd="30"]'); await h.p.waitForTimeout(1200); await h.closePops(); },
    async solve(h) {   // a run, then pause → quit (the run's result, as a time-up would show it)
      h.p.once('dialog', d => d.accept()); await h.tapSel('#sGo'); await h.p.waitForTimeout(4200); await h.tapSel('#sPause'); await h.p.waitForTimeout(400); await h.tapSel('#sQuit'); },
    result: '#mRes.on #resBody', share: '#resBody [data-a="share"]', row: '#resBody .ract .btn:not([data-a="share"])',
    async home(h) { await h.p.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); location.hash = ''; }); await h.p.waitForTimeout(900); },
    homeBtn: '.dshr[data-sk="60"]', homeOther: '.dshr[data-sk="90"]',
    line: () => new RegExp('^すぴーど数独 ' + md + ' ⚡'),
  },
};

(async () => {
  const b = await chromium.launch();
  for (const [g, G] of Object.entries(GAMES)) {
    if (only && !only.includes(g)) continue;
    console.log('— ' + g);
    for (const [name, phone] of [['iPhone', true], ['PC', false]]) {
      const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } });
      const p = await ctx.newPage(), errs = []; p.on('pageerror', e => { if (!/Cloudflare Turnstile|turnstile/i.test(e.message)) errs.push(e.message); });
      await p.addInitScript(seed => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja'); for (const k in seed) localStorage.setItem(k, typeof seed[k] === 'string' ? seed[k] : JSON.stringify(seed[k])); }, G.seed);
      await p.goto(fixUrl(base + G.url), { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
      const tap = async (x, y) => { if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); };
      const tapSel = async s => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, s); if (!r) { console.log('    (no ' + s + ')'); return false; } await tap(r[0], r[1]); return true; };
      const closePops = async () => { for (let i = 0; i < 4; i++) { const s = await p.evaluate(() => { const v = e => e && !e.hidden && e.offsetParent !== null; for (const q of ['#mw #mX', '#mX', '.hfr-x', '#rulesWrap .hfr-x', '#lgClose', '.modal.on [data-close]', '#ov:not([hidden]) .dx']) { const e = document.querySelector(q); if (v(e) && !document.querySelector('#clearOv:not([hidden]) .cbox, #mRes.on')) { e.click(); return q; } } return null; }); if (!s) break; await p.waitForTimeout(400); } };
      const h = { p, tap, tapSel, closePops };
      const sheet = async tag => {
        await p.waitForSelector('.shcv.on .scimg img', { timeout: 10000 }).catch(() => {});
        const s = await p.evaluate(() => { const ov = document.querySelector('.shcv.on'); if (!ov) return null; const im = ov.querySelector('.scimg img');
          return { img: im ? [im.naturalWidth, im.naturalHeight] : null, src: im ? im.src : '', sns: [...ov.querySelectorAll('.scsn')].map(a => Math.round(a.getBoundingClientRect().width)), btns: [...ov.querySelectorAll('.sca button')].map(b => [b.dataset.k, Math.round(b.getBoundingClientRect().height)]), close: Math.round(ov.querySelector('.scx').getBoundingClientRect().height), text: ShareCard.isOpen && ShareCard.link ? '' : '', xtext: (() => { const x = ov.querySelector('.scsn[data-s="x"]'); try { return x ? new URL(x.href).searchParams.get('text') || '' : ''; } catch (e) { return ''; } })() }; });
        ok(s && s.img && s.img[0] === 1200 && s.img[1] === 630, `${g} ${name} ${tag}: the sheet shows the 1200×630 card (${JSON.stringify(s && s.img)})`);
        ok(s && s.sns.length >= 5 && s.sns.every(w => w >= 44), `${g} ${name} ${tag}: the social sites, 44 px or more (${s && s.sns})`);
        ok(s && s.btns.some(b => b[0] === 'save') && s.btns.some(b => b[0] === 'copyT') && s.btns.every(b => b[1] >= 44) && s.close >= 44, `${g} ${name} ${tag}: save · copy text, 44 px or more (${JSON.stringify(s && s.btns)})`);
        if (shots) { await p.screenshot({ path: path.join(shots, `${g}-${name}-${tag}-sheet.png`) });
          if (phone && s && s.src) { const png = await p.evaluate(async src => { const r = await fetch(src); const bl = await r.blob(); return await new Promise(z => { const fr = new FileReader(); fr.onload = () => z(fr.result); fr.readAsDataURL(bl); }); }, s.src); fs.writeFileSync(path.join(shots, `${g}-${tag}-card.png`), Buffer.from(png.split(',')[1], 'base64')); } }
        await tapSel('.shcv.on .scx'); await p.waitForTimeout(400); ok(!(await p.evaluate(() => !!document.querySelector('.shcv.on'))), `${g} ${name} ${tag}: × closes the sheet`);
        return s;
      };
      const TT = await p.evaluate(sp => { try { const ja = { mines: 'はちみつスイーパー' }; return [document.title, sp]; } catch (e) { return ['', sp]; } }, !!G.speed);
      // today's
      await closePops(); await G.daily(h); await G.solve(h);
      const shown = await p.waitForSelector(G.result, { timeout: 20000 }).then(() => true).catch(() => false); ok(shown, `${g} ${name}: the result appears`);
      await p.waitForTimeout(1600);
      const card = await p.evaluate(([S, RW]) => { const sb = document.querySelector(S); if (!sb) return { h: 0 }; sb.scrollIntoView({ block: 'center' }); const r = sb.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const lay = () => { const q = [...document.querySelectorAll(RW)].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()); return q.map(x => [Math.round(x.width), Math.round(x.left - q[0].left), Math.round(x.top - q[0].top)].join(',')).join(' '); };
        const row = sb.closest('.cshr') || sb; const withS = lay(); let same = true; if (row.classList.contains('cshr')) { row.style.display = 'none'; same = lay() === withS; row.style.display = ''; }
        const lbl = sb.textContent.trim(); return { h: Math.round(r.height), w: Math.round(r.width), top: !!(e && sb.contains(e)), row: same, lay: withS, lbl, one: r.height < 60 }; }, [G.share, G.row]);
      ok(card.h >= 44 && card.top, `${g} ${name}: the result's share button (${card.h} px, on top: ${card.top})`);
      ok(card.row && card.one, `${g} ${name}: the result's buttons keep their arrangement, the share label on one line (${card.lay}; ${card.lbl})`);
      ok(/結果をシェア/.test(card.lbl || ''), `${g} ${name}: the label is 結果をシェア (${card.lbl})`);
      if (shots) await p.screenshot({ path: path.join(shots, `${g}-${name}-result.png`) });
      // the label in the 14 languages, in its place: one line, nothing cut off (each language's word put in the button)
      const fit = await p.evaluate(S => { const sb = document.querySelector(S), tn = [...sb.childNodes].reverse().find(n => n.nodeType === 3 || (n.nodeType === 1 && n.tagName !== 'svg' && !n.querySelector('svg'))), keep = tn.textContent, bad = [];
        for (const lg of ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar']) { tn.textContent = (ShareCard.TX[lg] || {}).btn || '?'; const r = sb.getBoundingClientRect(); if (r.height > 58 || sb.scrollWidth > sb.clientWidth + 1 || r.right > innerWidth || r.left < 0) bad.push(lg + ':' + Math.round(r.height) + '/' + sb.scrollWidth + '>' + sb.clientWidth); }
        tn.textContent = keep; return bad; }, G.share);
      ok(!fit.length, `${g} ${name}: the share label fits in 14 languages (${fit.join(' ')})`);
      await tapSel(G.share); const s1 = await sheet('daily');
      const T = await p.evaluate(sp => { const a = window.HitoApp || window.MinesApp || window.NobiApp || window.HashiApp || window.BlackHoleApp; if (a) return [a.t('title'), a.t('d.m')]; if (window.MathCrossApp) return [MathCrossApp.t('title'), MathCrossApp.t('lv.m')]; return [sp ? 'すぴーど数独' : 'まいにち数独', 'ふつう']; }, !!G.speed);
      ok(s1 && G.line(T[0], T[1]).test(s1.xtext) && !/\d{6}/.test(s1.xtext.replace(/https?:\S+/g, '')), `${g} ${name}: the daily line (${s1 && s1.xtext.split('\n')[0]})`);
      // home: the solved card's round button
      await G.home(h); await closePops(); await p.waitForTimeout(400);
      const hb = await p.evaluate(([A, O]) => { const e = document.querySelector(A); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [Math.round(r.width), Math.round(r.height), !!document.querySelector(O), !!(x && e.contains(x))]; }, [G.homeBtn, G.homeOther]);
      ok(hb && hb[0] >= 44 && hb[1] >= 44 && !hb[2] && hb[3], `${g} ${name}: home — the solved card has a round share button (44 px, on top), the unsolved one none (${JSON.stringify(hb)})`);
      if (shots) await p.screenshot({ path: path.join(shots, `${g}-${name}-home.png`) });
      const before = await p.evaluate(() => location.hash + '|' + (document.body.dataset.screen || ''));
      await tapSel(G.homeBtn); await p.waitForTimeout(300);
      ok(await p.evaluate(b => location.hash + '|' + (document.body.dataset.screen || '') === b && !!document.querySelector('.shcv.on'), before), `${g} ${name}: the home button opens the sheet, not the puzzle`);
      const s2 = await sheet('home');
      ok(s2 && G.line(T[0], T[1]).test(s2.xtext), `${g} ${name}: home — the same line (${s2 && s2.xtext.split('\n')[0]})`);
      // a stage
      if (G.stage) { await G.stage(h); await G.solve(h); await p.waitForSelector(G.result, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1600); if (shots) await p.screenshot({ path: path.join(shots, `${g}-${name}-stage.png`) }); await tapSel(G.share); const s3 = await sheet('stage');
        ok(s3 && s3.xtext.startsWith(T[0] + ' ') && /⏱/.test(s3.xtext), `${g} ${name}: the stage line (${s3 && s3.xtext.split('\n')[0]})`); }
      // Arabic (phone)
      if (phone) { await p.evaluate(() => localStorage.setItem('aicoding-lang', 'ar')); await p.goto(fixUrl(base + G.url.replace('lang=ja', 'lang=ar')), { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); await closePops();
        await p.evaluate(([A]) => { const e = document.querySelector(A); if (e) e.scrollIntoView({ block: 'center' }); }, [G.homeBtn.replace(/\[data-[a-z]+="[^"]*"\]/, '')]);
        if (G.home && !G.speed && !/sudoku/.test(g)) { if (G.url.startsWith('mathcross')) {} else { await tapSel('#tabs button[data-t="daily"]'); await p.waitForTimeout(500); } }
        await tapSel(G.homeBtn); await p.waitForSelector('.shcv.on .scimg img', { timeout: 10000 }).catch(() => {});
        ok(await p.evaluate(() => { const o = document.querySelector('.shcv.on'); return !!o && o.dir === 'rtl' && /مشاركة|شارك/.test(o.textContent); }), `${g} ${name}: Arabic sheet, right to left`);
        if (shots) await p.screenshot({ path: path.join(shots, `${g}-${name}-ar-sheet.png`) }); }
      ok(!errs.length, `${g} ${name}: no page errors (${errs.slice(0, 2).join(' / ')})`);
      await ctx.close();
    }
  }
  await b.close();
  console.log(`share-puzzles.js: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
