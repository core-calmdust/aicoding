#!/usr/bin/env node
/* ovback-gear — ヘッダーの⚙パネル（shared/headerbar.js .hbo-pop）とブラウザの戻るの検査（2026-12-05）。
   ユーザー指摘「歯車パネルを開いたままブラウザの戻る → パネルが閉じずにページごと前へ」の修正（shared/overlayback.js）を確かめ、
   入れ子のダイアログの閉じ方（1回目の戻るで上だけ、2回目で下）が壊れていないことも見る。
   使い方: node tools/ovback-gear.js [chess reversi checkers …]   （既定: chess reversi checkers。?skin=atlas の版も見る）
   iPhone 13 相当（390×844・DPR3・タッチ）と PC（1366×768）。サーバー不要（リポジトリのファイルを返す）。失敗があれば終了コード 1。 */
'use strict';
const path = require('path'), fs = require('fs');
const { fixUrl } = require('./gamedirs.js');   // (a page opened by the game's old folder → its folder now, board/chess/…)
const PW = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = path.join(__dirname, '..'), HOST = 'ovg.test', BASE = `http://${HOST}/`;
const games = process.argv.slice(2).length ? process.argv.slice(2) : ['chess', 'reversi', 'checkers'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const fails = [];
const bad = (w, m) => { fails.push(`${w}: ${m}`); console.log(`   NG ${w}: ${m}`); };

async function ctxFor(browser, phone) {
  const o = phone ? Object.assign({}, PW.devices['iPhone 13'], { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }) : { viewport: { width: 1366, height: 768 } };
  delete o.defaultBrowserType; o.locale = 'ja-JP';
  const ctx = await browser.newContext(o);
  await ctx.addInitScript(() => { try { localStorage.setItem('aicoding-lang', 'ja'); } catch (e) {} });
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.host !== HOST) return r.abort();
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  });
  return ctx;
}
const tap = async (page, phone, sel) => { const b = await page.$(sel).then(e => e && e.boundingBox()); if (!b) return false; const x = b.x + b.width / 2, y = b.y + b.height / 2; if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); return true; };
const popOn = page => page.evaluate(() => !!document.querySelector('.hbo-pop.on'));
const gearSel = page => page.evaluate(() => { const g = [...document.querySelectorAll('.hbo-gear')].find(e => e.getClientRects().length && !e.hidden && getComputedStyle(e).visibility !== 'hidden'); if (!g) return null; g.dataset.ovg = '1'; return '[data-ovg="1"]'; });
const shownDlg = page => page.evaluate(() => [...document.querySelectorAll('.overlay.show, .rsg-ov.show, [data-ovback].on')].map(e => e.id || e.className.split(' ')[0]));
const inGame = (page, g) => { try { return new URL(page.url()).pathname.split('/')[1] === g; } catch (e) { return false; } };

async function one(browser, g, skin, phone) {
  const tag = `${g}${skin ? '?skin=atlas' : ''} ${phone ? 'スマホ' : 'PC'}`;
  const ctx = await ctxFor(browser, phone), page = await ctx.newPage();
  page.on('dialog', d => d.dismiss().catch(() => {}));
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });   // (a page before the game: the back that leaves lands here)
    await page.goto(fixUrl(BASE + g + '/' + (skin ? '?skin=atlas' : '')), { waitUntil: 'load', timeout: 120000 }); await page.waitForTimeout(3000);
    // first-run dialogs out of the way (by their own close buttons)
    for (let k = 0; k < 3; k++) { const c = await page.evaluate(() => { const o = document.querySelector('.overlay.show'); if (!o) return 0; const b = o.querySelector('[data-close], .close, #pfLater, .later, .x, [aria-label="閉じる"]'); if (b) b.click(); else o.classList.remove('show'); return 1; }); if (!c) break; await page.waitForTimeout(700); }
    const gs = await gearSel(page); if (!gs) { bad(tag, '歯車が見つからない'); return; }
    // 1. open → back: only the panel closes, the page stays
    await tap(page, phone, gs); await page.waitForTimeout(500);
    if (!await popOn(page)) { bad(tag, '歯車を押してもパネルが開かない'); return; }
    await page.goBack({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(900);
    if (!inGame(page, g)) { bad(tag, `パネルを開いたまま戻る → ページの外へ（${page.url()}）`); return; }
    if (await popOn(page)) bad(tag, '戻るでパネルが閉じない');
    if (await page.evaluate(s => document.querySelector(s).getAttribute('aria-expanded'), gs) !== 'false') bad(tag, '戻るのあと歯車が開いた状態のまま');
    // 2. the gear opens again with one tap (its state followed the back)
    await tap(page, phone, gs); await page.waitForTimeout(500);
    if (!await popOn(page)) bad(tag, '戻るで閉じたあと、歯車1回でパネルが開かない');
    // 3. closed by a tap outside: no dead back left (the next back leaves the game)
    // a plain spot outside the panel (not a link / button: a tap there must do nothing but close the panel)
    const pt = await page.evaluate(() => { const pop = document.querySelector('.hbo-pop.on'); for (let y = innerHeight - 30; y > 60; y -= 23) for (let x = 12; x < innerWidth - 12; x += 29) { const e = document.elementFromPoint(x, y); if (!e || (pop && pop.contains(e)) || e.closest('a, button, input, select, label, [role=button], [onclick], canvas, svg, .board, #board')) continue; return { x, y }; } return null; });
    if (!pt) { bad(tag, 'パネルの外の押せる空き場所が見つからない'); return; }
    if (phone) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(700);
    if (await popOn(page)) bad(tag, '外を押してもパネルが閉じない');
    const dl0 = await shownDlg(page);
    if (!dl0.length) {
      await page.goBack({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(1200);
      if (inGame(page, g)) bad(tag, 'パネルを外のタップで閉じたあと、戻るが1回空振りする（履歴が残った）');
      await page.goForward({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(3000);
      if (!inGame(page, g)) { await page.goto(fixUrl(BASE + g + '/' + (skin ? '?skin=atlas' : '')), { waitUntil: 'load' }); await page.waitForTimeout(3000); }
    }
    // 4. nested: a dialog, then the panel can't stack over it in a harmful way — open a dialog from the page (新規対局 / ルール),
    //    the back closes it and the game stays; a second back leaves
    const opener = await page.evaluate(() => { const l = ['#btnNew', '#btnRules', '#btnRule', '#btnHelp'].map(q => document.querySelector(q)).filter(e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); if (!l.length) return null; l[0].dataset.ovo = '1'; return '[data-ovo="1"]'; });
    if (opener) {
      // through the panel when the button lives in it (phones), else directly
      const inPop = await page.evaluate(s => !!document.querySelector(s).closest('.hbo-pop'), opener);
      if (inPop) { const gs2 = await gearSel(page); await tap(page, phone, gs2); await page.waitForTimeout(500); }
      await tap(page, phone, opener); await page.waitForTimeout(1200);
      const dl = await shownDlg(page);
      if (dl.length) {
        // inside the dialog, a nested sheet when there is one (a select's list / a second dialog): opened by its first such button
        await page.goBack({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(1200);
        if (!inGame(page, g)) bad(tag, `ダイアログ（${dl.join(',')}）を開いたまま戻る → ページの外へ`);
        else if ((await shownDlg(page)).length) bad(tag, `戻るでダイアログ（${dl.join(',')}）が閉じない`);
        else if (await popOn(page)) bad(tag, 'ダイアログを戻るで閉じたあとパネルが開いている');
        else {
          await page.goBack({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(1200);
          if (inGame(page, g)) bad(tag, `ダイアログ（${dl.join(',')}${inPop ? '・パネル経由' : ''}）を戻るで閉じたあと、次の戻るが空振り`);
        }
      } else console.log(`   (${tag}: ${opener} でダイアログが開かない — 入れ子は省略)`);
    }
    console.log(`   ok ${tag}`);
  } catch (e) { bad(tag, 'エラー ' + e.message.slice(0, 120)); }
  finally { await ctx.close(); }
}

(async () => {
  const browser = await PW.chromium.launch();
  try { for (const g of games) for (const skin of [false, true]) for (const phone of [true, false]) await one(browser, g, skin, phone); }
  finally { await browser.close(); }
  console.log(fails.length ? `\n失敗 ${fails.length}` : '\n失敗 0'); process.exit(fails.length ? 1 : 0);
})();
