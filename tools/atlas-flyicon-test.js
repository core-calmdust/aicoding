// 大百科（atlas/）の「飛ぶアイコン」が盤のカードの上に残らないかの検査（2026-12-07、ユーザー「アイコンがでっぱなしになる事が多々ある」）
//   node tools/atlas-flyicon-test.js <base URL> [phone|pc] [icons|cycle] [from] [count]
//     base URL 例: http://localhost:8731/atlas/  公開版: https://core-calmdust.github.io/aicoding/atlas/
//   icons: ホームのアイコンを1つずつ実際にタップ（PCはクリック）して開き、
//          「カードが開いているのに、まだはじけていないアイコン（app.js flyOpen の複製）が見えている時間」の最大値（0 が合格）と、
//          アイコンが消えるまでの時間（10秒以内が合格）を測る。開いたら Esc で閉じて次へ。
//   cycle: 1つ開いてから › を全ゲームの数だけ実際に押し、押すたびに見えているアイコンが 0 か（画面中央の要素がアイコンでないか）を見る。
// iPhone 相当は playwright の 'iPhone 13'（タッチ・DPR3）。ブラウザは1つだけ使う。
const path = require('path'), { execSync } = require('child_process');
const { chromium, devices } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const [base, dev = 'phone', mode = 'icons', from = '0', count = '999'] = process.argv.slice(2);
if (!base) { console.log('usage: node tools/atlas-flyicon-test.js <base URL> [phone|pc] [icons|cycle] [from] [count]'); process.exit(1); }
// a flying icon: the fixed <div> (z-index 90) with the icon's <img> that flyOpen adds to <body>; "un-popped" = before finish (perspective still on)
const VIS = `n => n.style && n.style.zIndex === '90' && n.style.display !== 'none' && n.querySelector('img') && +getComputedStyle(n).opacity > 0.05`;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(dev === 'phone' ? { ...devices['iPhone 13'], locale: 'ja-JP' } : { viewport: { width: 1280, height: 720 }, locale: 'ja-JP' });
  await ctx.addInitScript(VIS => {
    try { localStorage.setItem('atlas-profile-asked', 'portal'); } catch (e) {}
    const vis = eval(VIS); window.__ovMax = 0; let st = 0;
    setInterval(() => { if (!document.body) return; const bv = document.getElementById('bv');
      const on = bv && bv.classList.contains('on') && [...document.body.children].some(n => vis(n) && n.style.perspective !== 'none');
      if (on) { if (!st) st = performance.now(); window.__ovMax = Math.max(window.__ovMax, performance.now() - st); } else st = 0; }, 30);
  }, VIS);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const press = sel => dev === 'phone' ? p.tap(sel, { timeout: 30000 }) : p.click(sel, { timeout: 30000, noWaitAfter: true });   // (a board built on a slow machine holds the page for seconds)
  const state = () => p.evaluate(VIS => { const vis = eval(VIS), ws = [...document.body.children].filter(vis), c = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return { n: ws.length, atC: !!(c && ws.some(w => w.contains(c))), on: document.getElementById('bv').classList.contains('on'), id: location.hash.split('/')[1] || '' }; }, VIS);
  await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(5000);
  await p.evaluate(() => { const o = document.getElementById('ov'); if (o) { o.classList.remove('on'); o.style.display = 'none'; } });   // (the first visit's login bonus)
  let bad = 0, rows = 0;
  if (mode === 'icons') {
    const ids = (await p.$$eval('#iconGrid [data-g]', a => a.map(x => x.dataset.g))).slice(+from, +from + +count);
    for (const id of ids) {
      errs.length = 0; await p.evaluate(() => { window.__ovMax = 0; }); const t0 = Date.now();
      try { await press(`#iconGrid [data-g="${id}"]`); } catch (e) { console.log(id, 'タップできない'); bad++; continue; }
      let gone = -1; for (let i = 0; i < 150; i++) { await p.waitForTimeout(100); const s = await state(); if (!s.n && s.on) { gone = Date.now() - t0; break; } }
      const ov = Math.round(await p.evaluate(() => window.__ovMax)); rows++;
      const ng = gone < 0 || gone > 10000 || ov > 0; if (ng) bad++;
      console.log(`${ng ? 'NG' : 'ok'} ${id} アイコンが消えるまで ${gone}ms / カードの上にはじけていないアイコン ${ov}ms`);
      await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(700);
      if ((await state()).on) { await p.keyboard.press('Escape'); await p.waitForTimeout(700); }
    }
  } else {
    const first = await p.$eval('#iconGrid [data-g]', x => x.dataset.g); await press(`#iconGrid [data-g="${first}"]`);
    await p.waitForFunction(() => document.getElementById('bv').classList.contains('on'), null, { timeout: 30000 }); await p.waitForTimeout(2000);
    const n = await p.evaluate(() => Atlas.byUpdate().length), seen = new Set();
    for (let i = 0; i < n; i++) { try { await press('#bvNext'); } catch (e) { console.log('› を押せない', i); bad++; continue; } await p.waitForTimeout(600); const s = await state(); seen.add(s.id); rows++; if (s.n || s.atC) { bad++; console.log('NG', s.id, 'アイコンが残っている'); } }
    console.log('巡ったゲーム', seen.size);
  }
  console.log(`${dev} ${mode}: ${rows}件中 NG ${bad}件${errs.length ? '（ページのエラーあり: ' + [...new Set(errs)].slice(0, 2).join(' | ') + '）' : ''}`);
  await browser.close(); process.exit(bad ? 1 : 0);
})();
