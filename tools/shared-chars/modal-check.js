/* ガチャ・図鑑のモーダルのはみ出し確認（4作 × 320/360/375/390 幅 × 14言語、2026-12-02）。
   見る所：閉じる×（44px 以上・画面内・スクロールしても見える・14言語の aria-label）、「無料」リボン（切れない）、10連の説明（括弧だけ次の行に落ちない）、
   確率チップ（チップの中で折り返さない）、図鑑のタブ（等幅・文字が収まる）、横にはみ出さない、Esc と戻るで閉じる。
   node tools/shared-chars/modal-check.js [OUTDIR]（ローカルの小さなサーバーを内側で立てる。画像は OUTDIR、一覧は claude/shared-modal-check/） */
const fs = require('fs'), path = require('path');
const { fixUrl } = require('../gamedirs.js');   // (games moved into category folders: open them where they are now)
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2] || '/tmp/modal-check', SHEETS = process.env.MW || process.env.ML ? path.join(OUT, 'sheets') : path.join(ROOT, 'claude', 'shared-modal-check');   // a partial run (MW / ML) leaves the kept sheets alone
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const LANGS = process.env.ML ? process.env.ML.split(',') : ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const WIDTHS = process.env.MW ? process.env.MW.split(',').map(Number) : [320, 360, 375, 390], SHOT = ['ja', 'de', 'ru', 'fr', 'hi', 'ar'];
const GAMES = { sudoku: 'puzzle/sudoku/?debug', speed: 'puzzle/speed-sudoku/?debug', mathcross: 'puzzle/mathcross/', hitofude: 'puzzle/hitofude/' };
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHEETS, { recursive: true });
const bad = []; let runs = 0;
const shots = {};   // game-screen-width → [file, lang]
(async () => {
  const browser = await chromium.launch();
  for (const w of WIDTHS) for (const L of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ja-JP' });
    await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.host !== 'local.test') return route.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
    await ctx.addInitScript(L => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.clear(); localStorage.setItem('aicoding-lang', L);
      localStorage.setItem('mainichi-sudoku-v1', JSON.stringify({ pts: 200000, ch: { 0: 1, 12: 1 }, sk: { spring: 1 }, prof: { name: 'Test', ch: 12 }, mig2: { at: 1, n: 0, coins: 0, rows: {}, gift: -1, seen: 1 }, set: {}, seenHelp: 1, seenTut: 1 }));
      localStorage.setItem('aicoding-mathcross', JSON.stringify({ name: 'Test', gift: 1, migSeen: 1, mxcMoved: 1, set: { lang: L }, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); localStorage.setItem('aicoding-mathcross-rules-seen', '1');
      localStorage.setItem('aicoding-hitofude', JSON.stringify({ name: 'Test', gift: 1, migSeen: 1, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); }, L);
    for (const [g, url] of Object.entries(GAMES)) {
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
      await page.goto(fixUrl('http://local.test/' + url + (url.includes('?') ? '&' : '?') + 'lang=' + L)); await page.waitForTimeout(1300);
      const tag = `${g} ${w} ${L}`;
      // clear whatever greets on the first visit
      await page.evaluate(() => { document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); const mw = document.getElementById('mw'); if (mw && !mw.hidden) { mw.hidden = true; } const ov = document.getElementById('ov'); if (ov && !ov.hidden) { ov.hidden = true; } });
      const open = async which => page.evaluate(([g, which]) => {
        const fn = g === 'mathcross' ? window.MathCross.M : g === 'hitofude' ? window.HitoApp.M : window.__sudokuCore;
        if (g === 'sudoku' || g === 'speed') fn.closeModals();
        fn[which === 'gacha' ? 'openGacha' : 'openZukan']();
      }, [g, which]);
      for (const which of ['gacha', 'book']) {
        await open(which); await page.waitForTimeout(450);
        if (which === 'book') { await page.evaluate(() => { const b = document.querySelector('#zkTabs [data-k=mine]'); if (b) b.click(); }); await page.waitForTimeout(250); }
        const m = await page.evaluate(([w, which]) => {
          const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); };
          const box = document.querySelector('.modal.on .sheet') || document.querySelector('#modal') || document.querySelector('#dlg');
          const xs = [...document.querySelectorAll('.modal.on [data-close], #mX, #dlg .dx')].filter(e => e.getBoundingClientRect().width);
          const x = xs[0], xr = x && x.getBoundingClientRect();
          const o = { xWhy: x ? [xr.width, xr.height, xr.left, xr.right, vis(x), (document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2) || {}).className] : 'none', x: !!x && vis(x) && xr.width >= 43.5 && xr.height >= 43.5 && xr.left >= 0 && xr.right <= w, xLabel: x ? (x.getAttribute('aria-label') || x.title || '') : '', over: box ? box.scrollWidth - box.clientWidth : 0 };
          // the close button stays visible after scrolling the sheet
          const sc = document.querySelector('.modal.on .sb') || document.querySelector('#modal') || document.querySelector('#dlg .db');
          if (sc && x) { sc.scrollTop = 600; o.xAfter = vis(x); sc.scrollTop = 0; }
          // the free ribbon
          const tag = document.querySelector('.gfree, .ftag');
          if (tag) { tag.scrollIntoView({ block: 'center' }); const r = tag.getBoundingClientRect(); const qx = r.width * .22, qy = r.height * .28, cs = [[r.left + qx, r.top + qy], [r.right - qx, r.top + qy], [r.left + qx, r.bottom - qy], [r.right - qx, r.bottom - qy]]; o.tag = cs.every(([px, py]) => { const h = document.elementFromPoint(px, py); return h && (h === tag || tag.contains(h)); }) && r.right <= w && r.left >= 0; o.tagW = tag.scrollWidth <= tag.clientWidth + 1; }
          // the ten-pull note: how many characters sit on its last line
          const note = [...document.querySelectorAll('.modal.on .note, #modal .anote, #dlg .note')].find(e => /10|SR/.test(e.textContent));
          if (note) { const tops = []; const walk = n => { if (n.nodeType === 3) { for (let i = 0; i < n.length; i++) { const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (r.width) tops.push([Math.round(r.top), n.data[i]]); } } else n.childNodes.forEach(walk); }; walk(note); const last = Math.max(...tops.map(t => t[0])); o.noteTail = tops.filter(t => Math.abs(t[0] - last) < 4).map(t => t[1]).join('').trim(); o.noteLines = new Set(tops.map(t => t[0])).size; }
          // rate chips do not wrap inside
          o.chips = [...document.querySelectorAll('.rates span, .rates > *')].filter(e => e.getBoundingClientRect().width && e.tagName !== 'B').every(e => { const r = e.getClientRects(); return r.length <= 1 && e.scrollWidth <= e.clientWidth + 1; });
          // the book's tabs: same widths, text inside
          const tabs = [...document.querySelectorAll('#zkTabs > *')];
          if (tabs.length) { const ws = tabs.map(t => t.getBoundingClientRect().width); o.tabsEq = Math.max(...ws) - Math.min(...ws) < 3; o.tabsFit = tabs.every(t => t.scrollWidth <= t.clientWidth + 1); o.tabsN = tabs.length; }
          return o;
        }, [w, which]);
        const t2 = `${tag} ${which}`;
        if (!m.x) bad.push(`${t2}: close button missing / small / off screen ${JSON.stringify(m.xWhy)}`);
        if (m.x && (!m.xLabel || /^(x|×|close)$/i.test(m.xLabel) && L !== 'en')) bad.push(`${t2}: close label "${m.xLabel}"`);
        if (m.xAfter === false) bad.push(`${t2}: close button scrolls away`);
        if (m.over > 1) bad.push(`${t2}: sideways overflow ${m.over}px`);
        if (which === 'gacha') {
          if (m.tag === false || m.tagW === false) bad.push(`${t2}: the free ribbon is cut`);
          if (m.noteTail !== undefined && m.noteLines > 1 && m.noteTail.replace(/[\s()（）.。]/g, '').length < 2) bad.push(`${t2}: note leaves "${m.noteTail}" alone on its last line`);
          if (!m.chips) bad.push(`${t2}: a rate chip wraps`);
        } else {
          if (m.tabsN && (!m.tabsEq || !m.tabsFit)) bad.push(`${t2}: book tabs uneven or cut (${JSON.stringify(m)})`);
        }
        if (SHOT.includes(L) && (w === 320 || w === 390)) {
          await page.evaluate(() => { const sc = document.querySelector('.modal.on .sb') || document.querySelector('#modal') || document.querySelector('#dlg .db'); if (sc) sc.scrollTop = 0; });
          const f = path.join(OUT, `${g}-${which}-${w}-${L}.png`); await page.screenshot({ path: f });
          (shots[`${g}-${which}-${w}`] = shots[`${g}-${which}-${w}`] || []).push([f, L]);
        }
        // Esc closes it, and the back button closes it
        await page.keyboard.press('Escape'); await page.waitForTimeout(250);
        const openAfterEsc = await page.evaluate(() => !!document.querySelector('.modal.on') || (document.getElementById('mw') && !document.getElementById('mw').hidden) || (document.getElementById('ov') && !document.getElementById('ov').hidden));
        if (openAfterEsc) bad.push(`${t2}: Esc did not close`);
        await open(which); await page.waitForTimeout(350);
        await page.goBack().catch(() => {}); await page.waitForTimeout(350);
        const st = await page.evaluate(() => ({ open: !!document.querySelector('.modal.on') || (document.getElementById('mw') && !document.getElementById('mw').hidden) || (document.getElementById('ov') && !document.getElementById('ov').hidden), url: location.href }));
        if (st.open) bad.push(`${t2}: back did not close`);
        if (!st.url.includes('local.test/' + url.split('?')[0])) bad.push(`${t2}: back left the page (${st.url})`);
      }
      if (errs.length) bad.push(`${tag}: page errors ${errs.slice(0, 2).join(' | ')}`);
      runs++; await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  // contact sheets: one per game × screen × width, the six long/RTL languages side by side
  for (const [k, list] of Object.entries(shots)) {
    const cw = 320, comps = [];
    for (let i = 0; i < list.length; i++) { const img = await sharp(list[i][0]).resize({ width: cw }).toBuffer(); const meta = await sharp(img).metadata(); comps.push({ input: img, left: i * (cw + 10) + 10, top: 34, h: meta.height }); comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="30"><text x="${cw / 2}" y="22" font-size="18" font-family="sans-serif" font-weight="700" text-anchor="middle">${list[i][1]}</text></svg>`), left: i * (cw + 10) + 10, top: 2 }); }
    const H = Math.max(...comps.filter(c => c.h).map(c => c.h)) + 44;
    await sharp({ create: { width: list.length * (cw + 10) + 10, height: H, channels: 3, background: '#ffffff' } }).composite(comps.map(({ input, left, top }) => ({ input, left, top }))).webp({ quality: 70 }).toFile(path.join(SHEETS, k + '.webp'));
  }
  bad.forEach(b => console.log('  ✗ ' + b));
  console.log(`modal check: ${runs} pages, ${bad.length} problems`);
  process.exit(bad.length ? 1 : 0);
})();
