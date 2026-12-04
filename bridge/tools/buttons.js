#!/usr/bin/env node
/* コントラクトブリッジ — すべてのボタンが反応するか（品質表 H1・H2）
   node bridge/tools/buttons.js [baseURL]
   iPhone 相当（390×844・deviceScaleFactor 3・タッチ）と PC 1366×768 で：
   - 主画面（オークション・プレイ）と各オーバーレイ（新規・設定・統計・ルール・レッスン・パズル）の見えているボタンを1つずつ押し、
     画面（DOM）が変わったか、オーバーレイが開閉したかを調べる。変わらないものを「反応なし」として出す（無効のボタンは除く）。
   - 戻る系：レッスンの「一覧へ」、パズル盤の「一覧」、ルールの「前へ」、Esc、ブラウザの戻る（トップ → ブリッジ → 戻る）。 */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://localhost:8805/').replace(/\/?$/, '/');
const snap = () => { const ov = [...document.querySelectorAll('.show, .toast, [class*=toast]')].map(o => o.id || o.className).join(','); return ov + '|' + document.body.className + '|' + document.body.innerHTML.length + '|' + (document.querySelector('.overlay.show .modal, .overlay.show') || document.body).innerHTML.replace(/\s+/g, '').length + '|' + location.href + '|' + (document.querySelector('#tutLayer') ? 1 : 0); };
const list = scope => {
  const root = scope ? document.querySelector(scope) : document;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]') && !e.disabled && e.getAttribute('aria-disabled') !== 'true'; };
  return [...root.querySelectorAll('button, [role=button], a.ib, a[href]')].filter(vis).filter(e => !e.matches('.sel, [aria-selected=true], [aria-pressed=true], #btnFull, [data-full]') && !/フルスクリーン|fullscreen/i.test(e.title || e.getAttribute('aria-label') || '')).filter(e => !scope ? !e.closest('.overlay') : true).map((e, i) => { e.dataset.bt = (scope || 'main') + i; return { k: e.dataset.bt, n: (e.id ? '#' + e.id + ' ' : '') + (e.textContent || e.title || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24), href: e.tagName === 'A' ? e.getAttribute('href') : null }; });
};
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const problems = []; let pressed = 0;
  for (const [w, h, mob, dpr] of [[390, 844, 1, 3], [1366, 768, 0, 1]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); const tag = `${w}×${h}`;
    p.on('pageerror', e => problems.push(`${tag}: JS ${e.message}`));
    await p.addInitScript(() => { if (sessionStorage.getItem('bt-init')) return; sessionStorage.setItem('bt-init', '1'); localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-bridge-tut-hide', '1'); });
    const load = async () => { for (let k = 0; k < 4; k++) { await p.goto(base + 'bridge/?notut', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {}); if (await p.waitForFunction(() => window.BrApp && window.BrTut && window.BrPuzzles && window.BrLessons, null, { timeout: 30000 }).then(() => true, () => false)) return; } };
    await load();
    const closeAll = () => p.evaluate(() => { document.querySelectorAll('.overlay.show').forEach(o => BrApp.closeOv('#' + o.id)); document.querySelectorAll('.grc-ov.show').forEach(o => o.classList.remove('show')); });   // the record panel (shared/record.js) is not an .overlay
    const setup = async phase => {
      await closeAll();
      await p.evaluate(ph => { BrApp.unsched(); if (BrApp.D.cur && BrApp.D.cur.tut) BrTut.drop && BrTut.drop(); BrApp.newGame({ mode: 'rubber', lvl: 1 }); BrApp.unsched();
        if (ph === 'play') { const BR = BrApp.BR, BS = BrApp.BS; for (let k = 0; k < 20; k++) { const S = BrApp.S; let n = 0; while (S.phase === 'auction' && n++ < 60) BR.call(S, S.turn, BS.choose(S, S.turn, 10).c); if (S.phase === 'play' && S.contract.decl % 2 === 0) break; BrApp.S = BR.deal(BrApp.G, Math.random); } BrApp.render(); }
        else { const S = BrApp.S, BR = BrApp.BR; let n = 0; while (S.turn !== 0 && n++ < 4) BR.call(S, S.turn, BR.PASS); BrApp.render(); } }, phase);
      if (phase === 'play') { await p.evaluate(() => BrApp.loop()); await p.waitForFunction(() => { const S = BrApp.S; return S.phase !== 'play' || S.turn === 0 || (S.contract.decl % 2 === 0 && S.turn === 2); }, null, { timeout: 60000 }).catch(() => {}); await p.evaluate(() => BrApp.unsched()); }
      await p.waitForTimeout(400);
    };
    // 押すと別のページへ行くもの（ホーム・トップ）は href だけ確かめる
    const press = async (scope, phase, skip) => {
      const items = await p.evaluate(list, scope);
      for (const it of items) {
        if (skip && skip.test(it.n)) continue;
        if (it.href) { if (!/^(\.\.\/|\/|https?:|#|index)/.test(it.href) && !it.href.startsWith('?')) problems.push(`${tag} ${scope || phase}: 変なリンク ${it.n} → ${it.href}`); continue; }
        const before = await p.evaluate(snap);
        const ok = await p.evaluate(k => { const e = document.querySelector(`[data-bt="${k}"]`); if (!e) return false; e.click(); return true; }, it.k);
        if (!ok) continue;
        pressed++;
        await p.waitForTimeout(260);
        const after = await p.evaluate(snap);
        if (after === before) problems.push(`${tag} ${scope || phase}: 反応なし ${it.n}`);
        // もとに戻す：開いた確認は取り消す、オーバーレイの外なら閉じる
        await p.evaluate(() => { const c = document.querySelector('#confirmOverlay.show'); if (c) { const n = c.querySelector('.mbtn:not(.go), [data-no], #cfNo'); if (n) n.click(); else BrApp.closeOv('#confirmOverlay'); } });
        if (!scope) { await closeAll(); if (await p.evaluate(() => !!(BrApp.D.cur && BrApp.D.cur.tut))) { await p.evaluate(() => { const q = document.getElementById('tuQuit'); if (q) q.click(); }); await p.waitForTimeout(150); await p.evaluate(() => { const y = document.querySelector('#confirmOverlay.show .go'); if (y) y.click(); }); } await setup(phase); }
        else if (!(await p.evaluate(s => !!document.querySelector(s + '.show'), scope))) { return; }   // 閉じるボタン：オーバーレイが閉じたので次へ
      }
    };
    const ONLY_BACKS = process.argv.includes('--backs');
    if (!ONLY_BACKS) for (const ph of ['auction', 'play']) { await setup(ph); await press(null, ph, /投了|^#btnResign/); }
    // オーバーレイの中（タブ・切り替え。閉じるは最後に押されて閉じる）
    const opens = { '#newOverlay': () => document.getElementById('btnNew').click(), '#setOverlay': () => document.getElementById('btnSettings').click(), '#statsOverlay': () => document.getElementById('btnStats').click(), '#rulesOverlay': () => BrRules.open(0), '#lessonOverlay': () => BrLessons.open(), '#pzOverlay': () => BrPuzzles.open() };
    if (!ONLY_BACKS) for (const [sel, fn] of Object.entries(opens)) {
      await setup('auction'); await p.evaluate(fn); await p.waitForTimeout(400);
      if (!(await p.evaluate(s => !!document.querySelector(s + '.show'), sel))) { problems.push(`${tag}: ${sel} が開かない`); continue; }
      await press(sel, sel, /対局開始|^#btnStart|リセット|Reset|実戦チュートリアル|data-l|^#btnStatsReset/);
      await closeAll();
    }
    // 戻る系
    await setup('auction');
    const backs = await p.evaluate(async () => {
      const out = [], wait = ms => new Promise(r => setTimeout(r, ms));
      BrLessons.open({ cat: 'play' }); await wait(200); const l = document.querySelector('[data-l="finesse"]'); if (l) l.click(); await wait(200);
      const lb = document.getElementById('lsList') || document.getElementById('lsBack') || document.getElementById('lsQuit'); if (!lb) out.push('レッスン：一覧へ戻るボタンがない'); else { lb.click(); await wait(250); if (!document.querySelector('#lessonOverlay.show [data-l]')) out.push('レッスン：一覧へ戻らない'); }
      BrApp.closeOv('#lessonOverlay');
      BrPuzzles.play('nt', 0); await wait(600); const pl = document.getElementById('pzList'); if (!pl) out.push('パズル：一覧ボタンがない'); else { pl.click(); await wait(300); if (!document.querySelector('#pzOverlay.show')) out.push('パズル：一覧が開かない'); }
      BrApp.closeOv('#pzOverlay'); const q = document.getElementById('pzQuit'); if (q && q.offsetParent) { q.click(); await wait(300); if (document.body.classList.contains('pz-on') || (document.getElementById('puzzleCard') && !document.getElementById('puzzleCard').hidden)) out.push('パズル：やめても盤が戻らない'); }
      BrRules.open(3); await wait(400); const before = document.querySelector('#rulesOverlay').innerHTML.length; const prev = [...document.querySelectorAll('#rulesOverlay button')].find(b => /前へ/.test(b.textContent)); if (!prev) out.push('ルール：前へがない'); else { prev.click(); await wait(300); if (document.querySelector('#rulesOverlay').innerHTML.length === before) out.push('ルール：前へが反応しない'); }
      for (let k = 0; k < 2 && document.querySelector('#rulesOverlay.show'); k++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await wait(300); }   // 1回目は開いたままのメニュー（ヘッダー）が先に閉じることがある if (document.querySelector('#rulesOverlay.show')) out.push('Esc でルールが閉じない（表示中：' + [...document.querySelectorAll('.show')].map(e => e.id || e.className).join(',') + '）');
      return out;
    });
    backs.forEach(x => problems.push(`${tag}: ${x}`));
    // ブラウザの戻る：トップ → ブリッジ → 戻る
    await p.goto(base + 'index.html', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await p.goto(base + 'bridge/?notut', { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(1200);
    await p.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(600);
    if (!/\/index\.html$|\/$/.test(p.url())) problems.push(`${tag}: ブラウザの戻るでトップに戻らない（${p.url()}）`);
    await p.goForward({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(1500);
    if (!(await p.waitForFunction(() => !!window.BrApp && !!window.BrLessons, null, { timeout: 60000 }).then(() => true, () => false))) problems.push(`${tag}: 進む で戻ったブリッジが動かない`);
    await ctx.close();
  }
  await b.close();
  const u = [...new Set(problems)];
  console.log(`buttons: ${pressed} presses, ${u.length} problems`); u.forEach(x => console.log('  ' + x));
  process.exit(u.length ? 1 : 0);
})();
