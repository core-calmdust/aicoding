/* ガチャ・図鑑の重なり検査（2026-12-02、ひとふでの図鑑のグリッドが崩れて一覧がフィルタに重なった件を受けて）。
   4作 × 図鑑の全タブ（キャラ・図鑑・スキン）・ガチャ・結果（10連）× 1920/1366/390/360 で、モーダルの中の部品の矩形が交差していないかを見る。
   部品：見出し・ボタン・タブ・チップ・図鑑の格子のマス・報酬・確率・コイン・結果のカード。親子・飾り（NEW・かぶり・番号・無料リボン・閉じる×）は除く。
   ついでに格子のマスが1列に潰れていないか（幅のある画面で1行に2マス以上）。画像は OUTDIR。
   node tools/shared-chars/overlap-check.js [OUTDIR]（MW=390 / MG=hitofude で一部だけ） */
const fs = require('fs'), path = require('path');
const { fixUrl } = require('../gamedirs.js');   // (games moved into category folders: open them where they are now)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2] || '/tmp/overlap-check';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const SIZES = (process.env.MW ? process.env.MW.split(',').map(Number) : [1920, 1366, 390, 360]).map(w => [w, w >= 1000 ? (w === 1920 ? 1080 : 768) : (w === 390 ? 844 : 740)]);
const GAMES = Object.entries({ sudoku: 'puzzle/sudoku/?debug', speed: 'puzzle/speed-sudoku/?debug', mathcross: 'puzzle/mathcross/', hitofude: 'puzzle/hitofude/' }).filter(([g]) => !process.env.MG || process.env.MG.split(',').includes(g));
fs.mkdirSync(OUT, { recursive: true });
const bad = []; let screens = 0;
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of SIZES) {
    const phone = w < 500, ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, locale: 'ja-JP' });
    await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja');
      const ch = {}; for (let i = 0; i < 60; i++) ch[i * 7] = 1;
      localStorage.setItem('mainichi-sudoku-v1', JSON.stringify({ pts: 300000, ch, sk: { spring: 1, grid: 1 }, prof: { name: 'Test', ch: 0 }, mig2: { at: 1, n: 0, coins: 0, rows: {}, gift: -1, seen: 1 }, set: {}, seenHelp: 1, seenTut: 1, f10: { id: '2026-12', at: 1 } }));
      localStorage.setItem('aicoding-mathcross', JSON.stringify({ name: 'Test', gift: 1, migSeen: 1, mxcMoved: 1, set: {}, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1');
      localStorage.setItem('aicoding-hitofude', JSON.stringify({ name: 'Test', gift: 1, migSeen: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, f10: { id: '2026-12', at: 1 } })); });
    for (const [g, url] of GAMES) {
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
      await page.goto(fixUrl('http://local.test/' + url)); await page.waitForTimeout(1300);
      await page.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const mw = document.getElementById('mw'); if (mw && !mw.hidden) mw.hidden = true; const ov = document.getElementById('ov'); if (ov && !ov.hidden) ov.hidden = true; });
      const call = which => page.evaluate(([g, which]) => { const fn = g === 'mathcross' ? window.MathCross.M : g === 'hitofude' ? window.HitoApp.M : window.__sudokuCore; if (fn.closeModals) fn.closeModals(); fn[which](); }, [g, which]);
      const inspect = (name, root) => page.evaluate(([root, name]) => {
        const R = document.querySelector(root); if (!R) return { missing: true };
        const DECOR = '.new,.dup,.no,.gfree,.ftag,.gdot,.dot,.tape,.pen,.mxbar,.mclose,.dx,.x,.grx,[data-close],.coin,svg,.chimg,img,.sci';
        const sel = 'h3,button,.chips>*,.zk>*,.zrew>span,.rates>span,.coinpill,.gcard,.zdet,.zk-top,p,.ssk-pick,.tabs>*,.atabs>*';
        const els = [...R.querySelectorAll(sel)].filter(e => { if (e.closest(DECOR) && !e.matches('.zk>*')) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.opacity !== '0'; });
        // the part of each one that can be seen: cut by every scrolling / clipping box around it (a cell scrolled under the header is not on top of it)
        const clip = e => { let r = e.getBoundingClientRect(), a = { l: r.left, t: r.top, r: r.right, b: r.bottom }; let p = e.parentElement; while (p && p !== document.documentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflow + cs.overflowX + cs.overflowY)) { const q = p.getBoundingClientRect(); a = { l: Math.max(a.l, q.left), t: Math.max(a.t, q.top), r: Math.min(a.r, q.right), b: Math.min(a.b, q.bottom) }; } p = p.parentElement; } return a.r - a.l > 1 && a.b - a.t > 1 ? { left: a.l, top: a.t, right: a.r, bottom: a.b } : null; };
        const box = els.map(e => [e, clip(e)]).filter(x => x[1]);
        const hits = [];
        for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
          const [a, ra] = box[i], [b, rb] = box[j]; if (a.contains(b) || b.contains(a)) continue;
          const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (x > 3 && y > 3) { const d = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')) + ' "' + (e.textContent || '').trim().slice(0, 14) + '"'; hits.push(d(a) + ' × ' + d(b)); if (hits.length > 4) break; }
        }
        // the grid: at least two cells on a row when the screen is wide enough
        const zk = R.querySelector('.zk'); let col = null;
        if (zk) { const c = [...zk.children].filter(e => e.getBoundingClientRect().width).slice(0, 6).map(e => Math.round(e.getBoundingClientRect().top)); col = new Set(c).size === c.length && c.length > 2; }
        return { hits, col };
      }, [root, name]);
      const ROOT_SEL = g === 'hitofude' ? '#modal' : g === 'mathcross' ? '#dlg' : '.modal.on .sheet';
      const shot = async n => { await page.screenshot({ path: path.join(OUT, `${g}-${n}-${w}.png`) }); screens++; };
      const report = (n, m) => { if (m.missing) bad.push(`${g} ${w} ${n}: not open`); else { if (m.hits.length) bad.push(`${g} ${w} ${n}: overlap ${m.hits.join(' | ')}`); if (m.col) bad.push(`${g} ${w} ${n}: the grid fell into one column`); } };
      // the book: every tab
      for (const tab of ['mine', 'book', 'skin']) {
        await call('openZukan'); await page.waitForTimeout(350);
        await page.evaluate(k => { const b = document.querySelector(`#zkTabs [data-k=${k}]`); if (b) b.click(); }, tab); await page.waitForTimeout(400);
        report('book-' + tab, await inspect('book-' + tab, ROOT_SEL)); await shot('book-' + tab);
        // scrolled down too (the grid under the filters)
        await page.evaluate(r => { const s = document.querySelector('.modal.on .sb') || document.querySelector('#modal') || document.querySelector('#dlg .db'); if (s) s.scrollTop = 400; }, ROOT_SEL); await page.waitForTimeout(150);
        report('book-' + tab + '-scrolled', await inspect('', ROOT_SEL));
      }
      // the gacha, then a ten-pull's result
      await call('openGacha'); await page.waitForTimeout(400);
      report('gacha', await inspect('gacha', ROOT_SEL)); await shot('gacha');
      await page.evaluate(() => { const b = document.querySelector('#ga10'); if (b) b.click(); }); await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelector('#greveal').click()); await page.waitForTimeout(1300);
      report('result', await inspect('result', '#greveal')); await shot('result');
      if (errs.length) bad.push(`${g} ${w}: page errors ${errs.slice(0, 2).join(' | ')}`);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  bad.forEach(b => console.log('  ✗ ' + b));
  console.log(`overlap check: ${screens} screens, ${bad.length} problems`);
  process.exit(bad.length ? 1 : 0);
})();
