/* さんすうクロス — layout / input / readability measurement (2026-12-01, claude/mathcross-quality.md 4・5・7)
   node tools/mathcross-layout.js [--shots DIR]
   Serves the repo from disk through Playwright's request routing (no server), then for
     4 screens (1920×1080, 1366×768 PC · 390×844, 360×740 touch) × 2 looks (paper, night) × languages (ja, de, ar; ru/tr/id on phones)
   checks
     home   : no sideways scrolling, no clipped one-line labels
     play   : the biggest board (HARD "four", 13×13 cells) — board inside the screen and not under the input panel,
              digit size on the board, tap targets (tiles, keypad keys, tools ≥ 44 px), on phones every input control in the
              lower 45 % of the screen, contrast of given / entered digits and operators (WCAG ratio ≥ 4.5)
     rules  : the tour fits (no inner scrolling of the page body, footer buttons on screen)
     input  : tile mode (cell → tile, auto-advance), keypad mode, notes, undo, hint (2 presses), red marks on/off
   Exit 1 if anything fails. */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.resolve(__dirname, '..'), HOST = 'http://local.test';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : null; })();
const SCREENS = [['pc1920', 1920, 1080, false], ['pc1366', 1366, 768, false], ['sp390', 390, 844, true], ['sp360', 360, 740, true]];
const fails = [], rows = [];
const fail = (where, what) => { fails.push(where + ': ' + what); };
(async () => {
  const browser = await chromium.launch();
  const ONLY = process.env.ONLY; for (const [tag, w, h, mob] of SCREENS.filter(x => !ONLY || x[0] === ONLY)) for (const skin of ['paper', 'night']) for (const lang of mob ? ['ja', 'de', 'ar', 'ru', 'tr', 'id'] : ['ja', 'de', 'ar']) {
    if (skin === 'night' && lang !== 'ja') continue;
    const where = `${tag}/${skin}/${lang}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, serviceWorkers: 'block' });
    await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(sk => { try { localStorage.setItem('aicoding-mathcross', JSON.stringify({ set: { skin: sk }, login: { last: new Date().toLocaleDateString('sv'), n: 1 } })); localStorage.setItem('atlas-profile-asked', '1'); } catch (e) {} }, skin);
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (/debug/.test(m.text())) console.log(m.text()); });
    await page.goto(HOST + '/puzzle/mathcross/?lang=' + lang); await page.waitForTimeout(700);
    // ---- home
    const home = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth, clipped = [];
      // a corner badge (the red dot / count, position:absolute, sticking out on purpose) widens scrollWidth without cutting any text:
      // set such badges aside while measuring (2026-12-02: 「ガチャ」 was reported as clipped only because of its red dot)
      const badges = [...document.querySelectorAll('.gdot, .achn, .badge, .achdot')].filter(b => getComputedStyle(b).position === 'absolute'); badges.forEach(b => { b.dataset.lt = b.style.display; b.style.display = 'none'; });
      document.querySelectorAll('button, .chip, .lv b, .lv small, h2').forEach(el => { const cs = getComputedStyle(el); if (el.offsetParent && cs.whiteSpace === 'nowrap' && el.scrollWidth > el.clientWidth + 1) clipped.push((el.id || el.className) + ':' + el.textContent.trim().slice(0, 20)); });
      badges.forEach(b => { b.style.display = b.dataset.lt; delete b.dataset.lt; });
      return { sw: document.documentElement.scrollWidth, vw, clipped };
    });
    if (home.sw > home.vw) fail(where, `home scrolls sideways (${home.sw} > ${home.vw})`);
    home.clipped.forEach(c => fail(where, 'home clipped ' + c));
    if (SHOTS && lang === 'ja') await page.screenshot({ path: path.join(SHOTS, `home-${tag}-${skin}.png`), fullPage: true });
    // ---- play: the biggest board
    await page.evaluate(() => { const P = MathCrossEngine.generate({ diff: 'hard', shape: 'four', seed: 'layout-test' }); MathCross.testPlay(P); });
    await page.waitForTimeout(900);
    const m = await page.evaluate(mob => {
      const r = e => e.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      const board = r(document.querySelector('#board')), side = r(document.querySelector('#side'));
      const num = document.querySelector('.c.num'), fs = parseFloat(getComputedStyle(num).fontSize), cell = r(num);
      const small = [...document.querySelectorAll('#pad .tile, #tools .tl')].filter(b => { const q = r(b); return q.width < 44 || q.height < 44; }).map(b => b.id || b.textContent.trim());
      const low = [...document.querySelectorAll('#pad .tile, #tools .tl')].filter(b => r(b).top < vh * .55).length;
      const ovl = !(board.bottom <= side.top + 1 || board.right <= side.left + 1 || side.right <= board.left + 1);
      const L = c => { const f = /^color\(/.test(c), v = c.replace(/^color\(srgb/, '').match(/[\d.]+/g).map(Number).slice(0, 3).map(x => { x = f ? x : x / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const CR = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
      const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/, 0\)$/.test(c)) return c; } return 'rgb(255,255,255)'; };
      const given = document.querySelector('.c.num:not(.bl)'), blank = document.querySelector('.c.num.bl'), op = document.querySelector('.c.op:not(.eq)');
      blank.textContent = '88';
      const crs = { given: CR(getComputedStyle(given).color, bgOf(given)), entered: CR(getComputedStyle(blank).color, bgOf(blank)), op: CR(getComputedStyle(op).color, bgOf(op)) };
      blank.textContent = '';
      return { board: [board.left, board.top, board.right, board.bottom].map(Math.round), vw, vh, fs, cell: Math.round(cell.width), small, low, ntl: document.querySelectorAll('#pad .tile, #tools .tl').length, ovl, crs };
    }, mob);
    if (m.board[0] < 0 || m.board[1] < 0 || m.board[2] > m.vw || m.board[3] > m.vh) fail(where, 'board outside the screen ' + m.board);
    if (m.ovl) fail(where, 'board overlaps the input panel');
    if (m.fs < (mob ? 15 : 24)) fail(where, `board digits ${m.fs}px`);
    if (m.cell < 26) fail(where, `board cell ${m.cell}px`);
    m.small.forEach(s => fail(where, 'tap target < 44px: ' + s));
    if (mob && m.low) fail(where, `${m.low} input controls above the lower 45%`);
    for (const k in m.crs) if (m.crs[k] < 4.5) fail(where, `contrast ${k} ${m.crs[k].toFixed(2)}`);
    rows.push({ where, fs: m.fs, cell: m.cell, crs: Object.fromEntries(Object.entries(m.crs).map(([k, v]) => [k, +v.toFixed(1)])) });
    if (SHOTS && lang === 'ja') await page.screenshot({ path: path.join(SHOTS, `play-${tag}-${skin}.png`) });
    // number-tile mode (a setting since v7): same checks for the tiles
    await page.evaluate(() => { MathCross.S.set.input = 'tile'; MathCross.G.redraw(); }); await page.waitForTimeout(300);
    const k = await page.evaluate(() => { const r = e => e.getBoundingClientRect(); const b = r(document.querySelector('#board')), s = r(document.querySelector('#side')); return { small: [...document.querySelectorAll('#pad .tile')].filter(x => r(x).width < 44 || r(x).height < 44).length, low: [...document.querySelectorAll('#pad .tile')].filter(x => r(x).top < innerHeight * .55).length, ovl: !(b.bottom <= s.top + 1 || b.right <= s.left + 1 || s.right <= b.left + 1) }; });
    if (k.small) fail(where, `tiles: ${k.small} tiles < 44px`); if (mob && k.low) fail(where, 'tiles above the lower 45%'); if (k.ovl) fail(where, 'tiles: board overlaps');
    await page.evaluate(() => { MathCross.S.set.input = 'key'; MathCross.G.redraw(); });
    // ---- rules tour
    await page.evaluate(() => MathCross.showView('home')); await page.evaluate(() => MathCross.openRules()); await page.waitForTimeout(500);
    for (let p = 0; p < 7; p++) {
      const t = await page.evaluate(() => { const d = document.querySelector('#dlg').getBoundingClientRect(), f = document.querySelector('#dlg .df').getBoundingClientRect(), tp = document.querySelector('#tPage'); const btn = [...document.querySelectorAll('#dlg .df .btn')].filter(b => !b.hidden && b.scrollWidth > b.clientWidth + 1).length; return { fit: d.top >= -1 && d.bottom <= innerHeight + 1 && f.bottom <= innerHeight + 1 && d.right <= innerWidth + 1, over: tp.scrollHeight > tp.clientHeight + 2, btn }; });
      if (!t.fit) fail(where, `rules page ${p + 1}: dialog off screen`);
      if (t.over) fail(where, `rules page ${p + 1}: text does not fit`);
      if (t.btn) fail(where, `rules page ${p + 1}: footer label clipped`);
      if (SHOTS && lang === 'ja' && skin === 'paper') await page.screenshot({ path: path.join(SHOTS, `rules${p + 1}-${tag}.png`) });
      await page.evaluate(() => { const b = document.querySelector('#tNext'); if (b && !b.hidden) b.click(); }); await page.waitForTimeout(420);
    }
    await page.evaluate(() => { document.querySelector('#ov').hidden = true; });
    // ---- input behaviour (once per screen)
    if (lang === 'ja' && skin === 'paper') {
      const r = await page.evaluate(async () => {
        const out = {};
        await MathCross.startStage(0, 0); await new Promise(z => setTimeout(z, 400));
        const G = MathCross.G, d = () => G.debug(), cell = v => document.querySelector(`.c.num[data-v="${v}"]`), key = ch => document.querySelector(`#pad .tile[data-k="${ch}"]`).click();
        const sel = v => { cell(v).click(); if (d().sel !== v) cell(v).click(); };
        const v0 = d().blanks[0], x0 = d().P.ans[v0];
        sel(v0); out.slots = cell(v0).querySelectorAll('.slot').length === String(x0).length;
        String(x0).split('').forEach(key); out.typed = d().cur[v0] === x0; out.advanced = d().sel !== v0 || d().blanks.length === 1;
        document.querySelector('#tUndo').click(); out.undo = d().cur[v0] == null;
        sel(v0); document.querySelector('#tMemo').click(); String(x0).split('').forEach(key); out.memo = !!cell(v0).querySelector('.mm'); document.querySelector('#tMemo').click();
        sel(v0); String(x0).split('').forEach(key); sel(v0); key('bs'); out.backspace = d().cur[v0] == null;
        const m0 = d().mist, wrong = String(x0 + 1).length === String(x0).length ? x0 + 1 : x0 - 1; sel(v0); String(wrong).split('').forEach(key);
        out.mistake = d().mist === m0 + 1; out.redOn = cell(v0).classList.contains('bad');
        MathCross.S.set.mist = false; G.redraw(); out.redOff = !cell(v0).classList.contains('bad'); document.querySelector('#tCheck').click(); out.check = cell(v0).classList.contains('bad'); MathCross.S.set.mist = true; G.redraw();
        sel(v0); document.querySelector('#tErase').click(); out.erase = d().cur[v0] == null;
        MathCross.S.set.input = 'tile'; G.redraw(); sel(v0); const tile = [...document.querySelectorAll('#pad .tile')].find(b => +b.dataset.x === x0); tile.click(); out.tilePut = d().cur[v0] === x0; document.querySelector('#tUndo').click(); MathCross.S.set.input = 'key'; G.redraw();
        const h0 = d().hints; document.querySelector('#tHint').click(); out.hint1 = !!document.querySelector('.hintc') && d().hints === h0 + 1;
        const hv = d().sel; document.querySelector('#tHint').click(); out.hint2 = d().cur[hv] === d().P.ans[hv];
        return out;
      });
      // the PC keyboard: digits, Tab, arrows, Backspace, Ctrl+Z
      const kb = await (async () => {
        const o = {}; const d = () => page.evaluate(() => MathCross.G.debug());
        await page.evaluate(() => { const P = MathCrossEngine.generate({ diff: 'hard', shape: 'four', seed: 'kb-test' }); MathCross.testPlay(P); }); await page.waitForTimeout(500);
        let s0 = await d(); const v = s0.blanks.find(b => s0.cur[b] == null); await page.evaluate(v => { const c = document.querySelector(`.c.num[data-v="${v}"]`); c.click(); if (MathCross.G.debug().sel !== v) c.click(); }, v);
        for (const ch of String(s0.P.ans[v])) await page.keyboard.press(ch);
        let s1 = await d(); o.kbType = s1.cur[v] === s0.P.ans[v];
        await page.keyboard.press('Control+z'); s1 = await d(); o.kbUndo = s1.cur[v] == null;
        const a = s1.sel; await page.keyboard.press('Tab'); s1 = await d(); o.kbTab = s1.sel !== a;
        const b2 = s1.sel; for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) await page.keyboard.press(k); s1 = await d(); o.kbArrows = s1.sel != null;
        return o;
      })();
      Object.assign(r, kb);
      r.result = await page.evaluate(async () => { await MathCross.startStage(0, 1).catch(() => {}); await new Promise(z => setTimeout(z, 300)); MathCross.G.solveAll(); await new Promise(z => setTimeout(z, 2600)); return !document.querySelector('#ov').hidden; });
      for (const kk in r) if (!r[kk]) fail(where, 'input check failed: ' + kk);
      rows.push({ where: where + ' input', ...r });
    }
    // ---- pinch zoom (touch screens): two fingers zoom the board only (the page stays at scale 1), the cell being filled stays
    // visible, a tap after the pinch still lands on the cell under the finger, a double tap resets
    if (mob && lang === 'ja' && skin === 'paper') {
      await page.evaluate(() => { document.querySelector('#ov').hidden = true; const P = MathCrossEngine.generate({ diff: 'hard', shape: 'four', seed: 'pinch' }); MathCross.testPlay(P); });
      await page.waitForTimeout(700);
      const cdp = await ctx.newCDPSession(page);
      // pinch around a blank cell (the board centre may hold only givens)
      const r = await page.evaluate(() => { const w = document.querySelector('#bwrap').getBoundingClientRect(), cx = w.left + w.width / 2, cy = w.top + w.height / 2; const bs = [...document.querySelectorAll('.c.num.bl')].map(e => e.getBoundingClientRect()).sort((a, b) => Math.hypot(a.left + a.width / 2 - cx, a.top + a.height / 2 - cy) - Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy)); const b = bs[0]; return { x: Math.min(Math.max(b.left + b.width / 2, w.left + 70), w.right - 70), y: b.top + b.height / 2 }; });
      const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
      await T('touchStart', [[r.x - 30, r.y], [r.x + 30, r.y]]);
      for (let k = 1; k <= 8; k++) await T('touchMove', [[r.x - 30 - k * 5, r.y], [r.x + 30 + k * 5, r.y]]);
      await T('touchEnd', []); await page.waitForTimeout(450);
      const z = await page.evaluate(() => ({ s: MathCross.G.debug().zoom.s, vv: visualViewport.scale }));
      if (!(z.s > 1.5)) fail(where, 'pinch did not zoom the board (' + z.s + ')');
      if (Math.abs(z.vv - 1) > .01) fail(where, 'the page itself zoomed (' + z.vv + ')');
      // tap a visible blank cell after the pinch: it gets selected (no lost / stray tap)
      const tgt = await page.evaluate(() => { const w = document.querySelector('#bwrap').getBoundingClientRect(); const c = [...document.querySelectorAll('.c.num.bl')].find(e => { const b = e.getBoundingClientRect(); return b.left > w.left + 10 && b.right < w.right - 10 && b.top > w.top + 10 && b.bottom < w.bottom - 10; }); if (!c) return null; const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, v: +c.dataset.v }; });
      if (tgt) { await page.waitForTimeout(450); await page.touchscreen.tap(tgt.x, tgt.y); await page.waitForTimeout(250); const sel = await page.evaluate(() => MathCross.G.debug().sel); if (sel !== tgt.v) fail(where, `tap after pinch selected ${sel}, expected ${tgt.v}`); }
      else fail(where, 'no blank visible after pinch');
      // fill it from the tray: the cell stays inside the board area (not under the tray)
      await page.evaluate(() => { const d = MathCross.G.debug(); if (d.sel == null) return; const x = d.P.ans[d.sel]; const b = [...document.querySelectorAll('#pad .tile')].find(b => +b.dataset.x === x); if (b) b.click(); });
      await page.waitForTimeout(500);
      const vis = await page.evaluate(() => { const d = MathCross.G.debug(); if (d.sel == null) return true; const c = document.querySelector(`.c.num[data-v="${d.sel}"]`).getBoundingClientRect(), w = document.querySelector('#bwrap').getBoundingClientRect(); return c.top >= w.top - 1 && c.bottom <= w.bottom + 1 && c.left >= w.left - 1 && c.right <= w.right + 1; });
      if (!vis) fail(where, 'the next cell is hidden while zoomed');
      // double tap on an empty part of the board resets
      const pt = await page.evaluate(() => { const w = document.querySelector('#bwrap').getBoundingClientRect(); return { x: w.left + 6, y: w.top + 6 }; });
      await page.waitForTimeout(500); await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(60); await page.touchscreen.tap(pt.x, pt.y); await page.waitForTimeout(400);
      const z2 = await page.evaluate(() => MathCross.G.debug().zoom.s); if (z2 !== 1) fail(where, 'double tap did not reset the zoom (' + z2 + ')');
      rows.push({ where: where + ' pinch', zoom: +z.s.toFixed(2), page: z.vv, afterDoubleTap: z2 });
    }
    if (!mob && lang === 'ja' && skin === 'paper') {   // PC: wheel and buttons
      await page.evaluate(() => { document.querySelector('#ov').hidden = true; MathCross.testPlay(MathCrossEngine.generate({ diff: 'hard', shape: 'four', seed: 'wheel' })); });
      await page.waitForTimeout(600);
      const c = await page.evaluate(() => { const b = document.querySelector('#bwrap').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await page.mouse.move(c.x, c.y); await page.mouse.wheel(0, -400); await page.waitForTimeout(300);
      const z1 = await page.evaluate(() => MathCross.G.debug().zoom.s);
      await page.evaluate(() => document.querySelector('#zFit').click()); await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('#zIn').click()); await page.waitForTimeout(300);
      const z2 = await page.evaluate(() => MathCross.G.debug().zoom.s);
      if (!(z1 > 1.3)) fail(where, 'wheel did not zoom'); if (!(z2 > 1.2)) fail(where, 'zoom button did not zoom');
      rows.push({ where: where + ' wheel', wheel: +z1.toFixed(2), button: +z2.toFixed(2) });
    }
    if (errs.length) fail(where, 'page errors: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
  rows.forEach(r => console.log(JSON.stringify(r)));
  console.log(fails.length ? '\nFAIL ' + fails.length + '\n' + fails.join('\n') : '\nALL PASS');
  process.exit(fails.length ? 1 : 0);
})();
