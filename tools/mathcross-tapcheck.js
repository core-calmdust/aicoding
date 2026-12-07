/* さんすうクロス — マスのタップの反応と初手のフォーカスの検査（2026-12-07、ユーザー「箱をタップしてもすぐ切り替わらない、初手のボックスのフォーカスが無い」）
   node tools/mathcross-tapcheck.js [--base URL] [--click-delay MS]
   iPhone 相当（390×844・deviceScaleFactor 3・タッチ）と PC（1366×768・マウス）で
     focus : 今日の問題・ステージ・変わり種の盤を開いた時点で、最初の空きマス（読む順）が選ばれているか。
             2マス選んで中断 → 開き直すと、最後に選んでいたマスが選ばれているか。クリア済みの盤では選ばれていないか。
     tap   : 空きマスを指でタップしてから、そのマスが選ばれた見た目（.sel）になるまでの時間（指を離した瞬間から）。
             --click-delay を付けると（タッチのときだけ）、iPhone の Safari のように click が遅れて届く場合をまねる（click を MS ミリ秒遅らせる）。
     rapid : 別々のマスを 60ms おきに4回タップして、最後のマスが選ばれ、途中の選択も取りこぼさないか。
     back  : 盤 → ブラウザの戻る でホームへ戻り、もう一度開くと選択が戻るか。
   既定ではリポジトリをディスクから配る（route）。 */
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.resolve(__dirname, '..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = arg('--base'), URL0 = BASE ? BASE.replace(/\/?$/, '/') : 'http://local.test/mathcross/', DELAY = +(arg('--click-delay') || 0);
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const fails = [], rows = [];
(async () => {
  const browser = await chromium.launch();
  for (const [tag, vp, mob] of [['iphone', { width: 390, height: 844 }, true], ['pc', { width: 1366, height: 768 }, false]]) {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, deviceScaleFactor: mob ? 3 : 1, serviceWorkers: 'block' });
    if (!BASE) await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'local.test') return r.abort(); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('tc')) { sessionStorage.setItem('tc', '1'); localStorage.clear(); localStorage.setItem('aicoding-mathcross', JSON.stringify({ set: { skin: 'paper' }, login: { last: new Date().toLocaleDateString('sv'), n: 1 }, gift: 1, name: 'Test' })); localStorage.setItem('aicoding-mathcross-rules-seen', '1'); localStorage.setItem('atlas-profile-asked', '1'); } } catch (e) {} });
    if (DELAY && mob) await ctx.addInitScript(ms => { addEventListener('click', e => { if (e.isTrusted && e.target.closest && e.target.closest('#board')) { e.stopImmediatePropagation(); e.preventDefault(); const t = e.target; setTimeout(() => t.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: e.clientX, clientY: e.clientY })), ms); } }, true); }, DELAY);
    const page = await ctx.newPage(); page.setDefaultTimeout(15000);
    await page.goto(URL0 + '?nofreeze&lang=ja'); await page.waitForTimeout(1200);
    const first = () => page.evaluate(() => { const d = MathCross.G.debug(), B = MathCross.G; const order = d.blanks.slice(); return { sel: d.sel, done: d.done, blanks: order, firstEmpty: (() => { const els = [...document.querySelectorAll('#board .c.num.bl')]; const e = els.filter(x => !x.textContent.trim()).sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return Math.round(ra.top) - Math.round(rb.top) || ra.left - rb.left; })[0]; return e ? +e.dataset.v : null; })(), shown: document.querySelectorAll('#board .c.num.bl.sel').length }; });
    // ---- focus on open
    for (const [scr, fn] of [['daily', () => MathCross.startDaily(new Date().toLocaleDateString('sv'), 'e')], ['stage', () => MathCross.startDaily(new Date().toLocaleDateString('sv'), 'm')], ['var', async () => { document.querySelector('#htabs button[data-p="var"]').click(); const v = document.querySelector('#varCard [data-v]'); MathCross.S.vseen = Object.assign({}, MathCross.S.vseen, { [v.dataset.v]: 1 }); v.click(); for (let k = 0; k < 40 && !document.querySelector('#vBody .stb'); k++) await new Promise(r => setTimeout(r, 100)); document.querySelector('#vBody .stb').click(); }]]) {
      await page.evaluate(() => { MathCross.showView('home'); }); await page.waitForTimeout(300);
      await page.evaluate(fn); await page.waitForTimeout(1200);
      const f = await first();
      const ok = f.sel != null && f.sel === f.firstEmpty && f.shown === 1;
      rows.push([tag, 'focus-' + scr, ok ? 'OK' : 'NG', `sel=${f.sel} 最初の空き=${f.firstEmpty} 表示=${f.shown}`]); if (!ok) fails.push(`${tag} focus ${scr}`);
    }
    // ---- ⌫ key: the × in the middle of the square part, the icon in the middle of the key
    { const g = await page.evaluate(() => { const b = document.querySelector('#pad [data-k="bs"]'), sv = b.querySelector('svg'), [o, x] = sv.querySelectorAll('path'), M = sv.getScreenCTM();
        const box = el => { const q = el.getBBox(); const p = (px, py) => ({ x: M.a * px + M.c * py + M.e, y: M.b * px + M.d * py + M.f }); const a = p(q.x, q.y), c = p(q.x + q.width, q.y + q.height); return { l: a.x, t: a.y, r: c.x, b: c.y }; };
        const ob = box(o), xb = box(x), kb = b.getBoundingClientRect(), u = M.a;
        // the square part of the outline starts where the point ends: x 8.5 of the 24 grid
        const sqL = M.e + 8.5 * u, sqR = ob.r, sqC = (sqL + sqR) / 2, sqM = (ob.t + ob.b) / 2;
        return { dxX: (xb.l + xb.r) / 2 - sqC, dyX: (xb.t + xb.b) / 2 - sqM, dxK: (ob.l + ob.r) / 2 - (kb.left + kb.width / 2), dyK: (ob.t + ob.b) / 2 - (kb.top + kb.height / 2), u }; });
      const ok = [g.dxX, g.dyX, g.dxK, g.dyK].every(v => Math.abs(v) <= 1);
      rows.push([tag, 'bs-icon', ok ? 'OK' : 'NG', `×と四角い部分の中心のずれ x${g.dxX.toFixed(2)} y${g.dyX.toFixed(2)}px、外形とキーの中心のずれ x${g.dxK.toFixed(2)} y${g.dyK.toFixed(2)}px`]); if (!ok) fails.push(`${tag} bs-icon`);
      if (arg('--shots')) { const el = await page.$('#pad [data-k="bs"]'); await el.screenshot({ path: path.join(arg('--shots'), `bs-${tag}.png`) }); } }
    // ---- tap latency (stage 1-1, opened again)
    await page.evaluate(() => MathCross.showView('home')); await page.evaluate(() => MathCross.startDaily(new Date().toLocaleDateString('sv'), 'm')); await page.waitForTimeout(1400);
    await page.evaluate(() => { window.__lat = []; let t0 = 0; addEventListener(matchMedia('(pointer:coarse)').matches ? 'pointerup' : 'mouseup', () => { t0 = performance.now(); }, true);
      new MutationObserver(ms => { for (const m of ms) if (m.target.classList.contains('sel') && !m.oldValue?.includes('sel') && t0) { window.__lat.push(performance.now() - t0); t0 = 0; } }).observe(document.querySelector('#board'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
    const cells = await page.evaluate(() => [...document.querySelectorAll('#board .c.num.bl')].map(c => { const r = c.getBoundingClientRect(); return { v: +c.dataset.v, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
    const lat = [];
    for (let k = 0; k < 6; k++) { const c = cells[(k + 1) % cells.length]; const cur = await page.evaluate(() => MathCross.G.debug().sel); if (cur === c.v) continue;
      if (mob) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await page.waitForTimeout(DELAY + 250); const sel = await page.evaluate(() => MathCross.G.debug().sel); if (sel !== c.v) fails.push(`${tag} tap ${k} → sel ${sel} (want ${c.v})`);
    }
    lat.push(...await page.evaluate(() => window.__lat));
    const avg = lat.length ? lat.reduce((a, b) => a + b, 0) / lat.length : NaN, mx = lat.length ? Math.max(...lat) : NaN;
    rows.push([tag, 'tap', mx <= 50 ? 'OK' : 'NG', `${lat.length}回 平均 ${avg.toFixed(1)}ms 最大 ${mx.toFixed(1)}ms${DELAY ? `（click を ${DELAY}ms 遅らせた）` : ''}`]); if (!(mx <= 50)) fails.push(`${tag} tap latency ${mx}`);
    // ---- rapid taps
    if (mob && cells.length >= 4) {
      const seen = []; await page.evaluate(() => { window.__seen = []; new MutationObserver(ms => { for (const m of ms) if (m.target.classList.contains('sel')) window.__seen.push(+m.target.dataset.v); }).observe(document.querySelector('#board'), { subtree: true, attributes: true, attributeFilter: ['class'] }); });
      const seq = [cells[0], cells[2], cells[1], cells[3]];
      for (const c of seq) { await page.touchscreen.tap(c.x, c.y); await page.waitForTimeout(60); }
      await page.waitForTimeout(DELAY + 400);
      const r = await page.evaluate(() => ({ sel: MathCross.G.debug().sel, seen: [...new Set(window.__seen)] }));
      const ok = r.sel === seq[3].v && seq.every(c => r.seen.includes(c.v));
      rows.push([tag, 'rapid', ok ? 'OK' : 'NG', `最後=${r.sel}（期待 ${seq[3].v}）、途中で選ばれたマス ${r.seen.join(',')}`]); if (!ok) fails.push(`${tag} rapid`);
    }
    // ---- resume: pick a cell, leave with the browser back, come back
    const pick = cells[cells.length - 1];
    if (mob) await page.touchscreen.tap(pick.x, pick.y); else await page.mouse.click(pick.x, pick.y);
    await page.waitForTimeout(300); await page.goBack(); await page.waitForTimeout(700);
    const home = await page.evaluate(() => !document.querySelector('#home').hidden);
    await page.evaluate(() => MathCross.startDaily(new Date().toLocaleDateString('sv'), 'm')); await page.waitForTimeout(1200);
    const rs = await page.evaluate(() => MathCross.G.debug().sel);
    rows.push([tag, 'resume', home && rs === pick.v ? 'OK' : 'NG', `戻るでホーム=${home}、再開時の選択=${rs}（最後に選んだ ${pick.v}）`]); if (!(home && rs === pick.v)) fails.push(`${tag} resume`);
    // ---- solved board: no focus
    await page.evaluate(() => MathCross.G.solveAll()); await page.waitForTimeout(800);
    const sv = await page.evaluate(() => ({ sel: MathCross.G.debug().sel, n: document.querySelectorAll('#board .c.num.bl.sel').length }));
    rows.push([tag, 'solved', sv.sel == null && !sv.n ? 'OK' : 'NG', `クリア後の選択=${sv.sel}、表示=${sv.n}`]); if (!(sv.sel == null && !sv.n)) fails.push(`${tag} solved`);
    await ctx.close();
  }
  await browser.close();
  rows.forEach(r => console.log(r.join('\t')));
  console.log(fails.length ? 'FAIL ' + fails.join(' / ') : 'ALL PASS');
  process.exit(fails.length ? 1 : 0);
})();
