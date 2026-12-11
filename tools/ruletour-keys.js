// ルールコースのキーボード巡回検査（2026-12-05、ユーザー「ルールコース：キーボードが効かない」）：node tools/ruletour-keys.js [--games a,b]
// PC 1366×768（マウス・キーボード）で各ゲームのルールコース（shared/ruletour.js）を開き、次を確かめる（RT_BASE 既定 http://localhost:8822）：
//   → で次のページ／← で前のページ／Enter（フォーカスなし）で次へ／PageUp・PageDown／Tab でルールの中のボタンにフォーカスが入る／
//   ステップ帯（1つの操作部品）にフォーカスして End・←・Home でページを移り、フォーカスがステップ帯に残る／Esc でルールが閉じる。1件でも失敗があれば exit 1。
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const BASE = process.env.RT_BASE || 'http://localhost:8822', ROOT = path.join(__dirname, '..');
const ALL = require('./gamedirs.js')(ROOT).filter(d => !/(^|\/)(dots|peg)$/.test(d) && (() => { try { return /ruletour\.js/.test(fs.readFileSync(path.join(ROOT, d, 'index.html'), 'utf8')); } catch (e) { return false; } })()).sort();
const GAMES = arg('--games') ? arg('--games').split(',') : ALL;
const HOOK = `(() => { let _rt; Object.defineProperty(window, 'RuleTour', { configurable: true, get() { return _rt; }, set(v) {
  if (v && v.create && !v.create.__hooked) { const c = v.create; v.create = function (o) { const t = c.call(this, o); (window.__rtT = window.__rtT || []).push({ t, o }); return t; }; v.create.__hooked = 1; } _rt = v; } });
  window.__rtVis = () => (window.__rtT || []).find(x => { const m = typeof x.o.mount === 'string' ? document.querySelector(x.o.mount) : x.o.mount; const r = m && m.querySelector('.rt'); return r && r.getClientRects().length && r.getBoundingClientRect().width > 0 && x.t.visible(); }); })();`;
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fails = [];
  for (const g of GAMES) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route('**/*', r => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
    const p = await ctx.newPage();
    await p.addInitScript(HOOK + `try{localStorage.setItem('aicoding-lang','ja');localStorage.setItem('aicoding-${g}-rules-seen','1');localStorage.setItem('aicoding-${g}-tut','seen');localStorage.setItem('atlas-profile-asked','1');}catch(e){}`);
    const bad = [];
    try {
      await p.goto(`${BASE}/${g}/?lang=ja`, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(2500);
      const openIt = () => p.evaluate(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms));
        document.querySelectorAll('.overlay.show, .overlay.on').forEach(o => { if (/land|tip|prof|tuOffer/i.test(o.id)) o.classList.remove('show', 'on'); });
        for (const id of ['btnRules', 'btnLearn']) { if (window.__rtVis()) break; const el = document.getElementById(id); if (el) { el.click(); for (let k = 0; k < 30 && !window.__rtVis(); k++) await sleep(200); } }
        if (!window.__rtVis()) { const t = document.querySelector('[data-v=rules]'); if (t) { t.click(); await sleep(800); } }
        if (!window.__rtVis()) { const t = [...document.querySelectorAll('button,[role=menuitem]')].find(x => /^\s*(ルール|ルールを見る)\s*$/.test(x.textContent) && x.offsetParent); if (t) { t.click(); await sleep(1000); } }
        if (!window.__rtVis() && typeof window.openRules === 'function') { try { window.openRules(); } catch (e) {} await sleep(1000); }
        const v = window.__rtVis(); if (v) { v.t.open(0); if (document.activeElement) document.activeElement.blur(); } return v ? v.t.pages.length : 0; });
      let n; try { n = await openIt(); } catch (e) { await p.waitForLoadState('load').catch(() => {}); await p.waitForTimeout(2500); n = await openIt(); }   // (a page that reloads itself once after loading)
      if (!n) { fails.push({ g, bad: ['ルールが開かない'] }); console.log(g, 'ルールが開かない'); await ctx.close(); continue; }
      const pg = () => p.evaluate(() => { const v = window.__rtVis(); return v ? v.t.page : -1; });
      const key = async (k, w = 350) => { await p.keyboard.press(k); await p.waitForTimeout(w); if (process.env.KDBG) console.log('  ', k, p.url(), await p.evaluate(() => { const v = window.__rtVis(); return v ? v.t.page : -1; }).catch(() => 'x')); };
      await p.waitForTimeout(400);
      await key('ArrowRight'); if (await pg() !== 1) bad.push('→ で次へ進まない');
      await key('ArrowLeft'); if (await pg() !== 0) bad.push('← で前へ戻らない');
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await key('Enter'); if (await pg() !== 1) bad.push('Enter で次へ進まない');
      await key('PageDown'); if (await pg() !== 2) bad.push('PageDown で次へ進まない');
      await key('PageUp'); if (await pg() !== 1) bad.push('PageUp で前へ戻らない');
      // Tab into the tour, then a step button + Enter jumps to that page
      let inTour = false;
      for (let k = 0; k < 80 && !inTour; k++) { await key('Tab', 40); if (process.env.KDBG) console.log('   focus', await p.evaluate(() => { const a = document.activeElement; return a ? a.tagName + '.' + String(a.className).slice(0, 30) + '#' + a.id : '-'; })); inTour = await p.evaluate(() => { const v = window.__rtVis(), m = typeof v.o.mount === 'string' ? document.querySelector(v.o.mount) : v.o.mount; const a = document.activeElement; return !!(a && m.contains(a) && a.classList.contains('rt-seg')); }); }
      if (!inTour) bad.push('Tab でステップ帯にフォーカスが入らない');
      else { const n = await p.evaluate(() => window.__rtVis().t.pages.length); await key('End', 500); if (await pg() !== n - 1) bad.push('ステップ帯で End を押しても最後のページへ行かない');
        await key('ArrowLeft', 500); const fk = await p.evaluate(() => !!(document.activeElement && document.activeElement.classList.contains('rt-seg')));
        if (await pg() !== n - 2) bad.push('ステップ帯で ← を押しても前へ戻らない'); if (!fk) bad.push('ページを移るとステップ帯のフォーカスが外れる'); await key('Home', 500); if (await pg() !== 0) bad.push('ステップ帯で Home を押しても最初のページへ行かない'); }
      await key('Escape', 700); if (await p.evaluate(() => !!window.__rtVis())) bad.push('Esc で閉じない');
    } catch (e) { bad.push('エラー ' + String(e).slice(0, 80)); }
    if (bad.length) fails.push({ g, bad });
    console.log(g, bad.length ? bad.join(' / ') : 'OK');
    await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify({ games: GAMES.length, fails: fails.length }));
  process.exit(fails.length ? 1 : 0);
})();
