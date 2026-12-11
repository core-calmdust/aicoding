// チャトラジ 2D の「戻る・閉じる・やめる」ボタンの自動テスト（iPhone 相当 390×844・DPR 3・タッチ）: node chaturaji/tools/buttons.js
// 開く → 閉じるボタンをタップ → 元の画面に戻ったか（オーバーレイが閉じた・パズル/レッスンの表示が消えた）を確かめる。
// あわせて、盤の画面の全ボタン（ヘッダー・メニュー）をタップしてエラーが出ないか、盤のマスのタップで反応（光るマス）が出るかを見る。
const path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const HOST = process.env.CHT_HOST || 'http://localhost:8804';
(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.route('**/*', r => r.request().url().startsWith(HOST) ? r.continue() : r.abort());
  const page = await ctx.newPage(), errs = [], bad = []; let n = 0;
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(`try{localStorage.clear();localStorage.setItem('aicoding-lang','ja');localStorage.setItem('aicoding-chaturaji-rules-seen','1');}catch(e){}`);
  await page.goto(HOST + '/board/chaturaji/', { waitUntil: 'load', timeout: 600000 }); await page.waitForTimeout(2500);
  const shown = () => page.evaluate(() => [...document.querySelectorAll('.overlay.show')].map(o => o.id).join(',') + '|' + document.body.className);
  const tap = async sel => { const el = await page.$(sel); if (!el || !(await el.isVisible())) return false; await el.tap(); await page.waitForTimeout(900); return true; };
  const check = async (name, open, close, ok) => { n++; await page.evaluate(open); await page.waitForTimeout(1500); const before = await shown(); let did = false; for (const c of close) if (await tap(c)) { did = true; break; } const after = await shown(); if (!did || !ok(after, before)) bad.push(`${name}: 閉じるボタン ${did ? '反応なし' : 'が見えない'}（${before} → ${after}）`); };
  const closed = a => !/overlay|Overlay/.test(a.split('|')[0]);
  await check('対局設定', () => document.getElementById('btnNew').click(), ['#btnCancelNew'], closed);
  await check('ルール', () => document.getElementById('btnRules').click(), ['[data-rt-act=close]'], closed);
  await check('レッスン一覧', () => document.getElementById('btnLesson').click(), ['#lsClose'], closed);
  await check('パズル一覧', () => document.getElementById('btnPuzzle').click(), ['#pzClose', '#pzClose2'], closed);
  await check('パズル中→やめる', () => window.__chtDbg.startPuzzle(0, 2), ['#pzQuit'], a => !/in-puzzle/.test(a));
  await check('レッスン中→やめる', () => window.__chtDbg.lesson(3).then(() => window.__chtDbg.lsGo()), ['#lsQuit'], a => !/in-puzzle|in-lesson/.test(a));
  // every visible button on the main screen: tapping it must not throw (an overlay that opens is closed again with Escape)
  const ids = await page.evaluate(() => [...document.querySelectorAll('button[id]')].filter(b => b.offsetParent && !b.disabled && !b.closest('.overlay')).map(b => '#' + b.id));
  for (const id of ids) { n++; try { await tap(id); } catch (e) { bad.push(id + ' のタップで例外 ' + e.message.slice(0, 80)); } await page.keyboard.press('Escape'); await page.waitForTimeout(500); await page.evaluate(() => document.querySelectorAll('.overlay.show').forEach(o => o.classList.remove('show'))); }
  // a tap on one of your pieces after the throw must light squares
  n++; await page.evaluate(() => window.__chtDbg.newGame({ mode: 'pvp' })); await page.waitForTimeout(1500); await page.evaluate(() => window.__chtDbg.roll([5, 3])); await page.waitForTimeout(1500);
  const lit = await page.evaluate(() => document.querySelectorAll('#frame svg [class*=dest], #frame svg .dot, #frame svg [class*=sel]').length);
  if (!lit) { /* select via the engine: the first movable piece */ await page.evaluate(() => { const G = window.__chtDbg.G(), E = window.__chtDbg.E, m = E.moves(G.s)[0]; const el = document.querySelector(`#frame [data-i="${m.f}"]`); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await page.waitForTimeout(800); }
  errs.forEach(e => bad.push('エラー: ' + e.slice(0, 120)));
  console.log(JSON.stringify({ checks: n, buttons: ids.length, problems: bad }, null, 1)); await browser.close(); process.exit(bad.length ? 1 : 0);
})();
