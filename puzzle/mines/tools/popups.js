#!/usr/bin/env node
/* キノコスイーパー：ポップアップの巡回（実タップ。2026-12-05 ユーザー「ポップアップが出ない問題などを直して」）。
   node mines/tools/popups.js [_ tag] [phone|land|pc|pcl]   スクショは $OUT（既定 /tmp/mines-popups）/<tag>/。各ポップアップが「出る（見えていて最前面）」「閉じられる」「表示中に ‹ などが1回で効く」かを記録する。 */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const WT = process.argv[2] || '/home/claude/wt/mines', TAG = process.argv[3] || 'before', ONLY = process.argv[4];
const OUT = path.join(process.env.OUT || '/tmp/mines-popups', TAG); fs.mkdirSync(OUT, { recursive: true });
const VPS = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  land: { viewport: { width: 667, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  pc: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, pcl: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } };
(async () => {
  const srv = await require('./serve.js')(0), base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const rows = [];
  for (const [vk, vo] of Object.entries(VPS)) {
    if (ONLY && ONLY !== vk) continue;
    const touchDev = !!vo.hasTouch;
    const ctx = await b.newContext(vo);
    await ctx.route(u => !/localhost/.test(u.toString()), r => r.abort());
    const p = await ctx.newPage(); p.setDefaultTimeout(60000);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    const R = (name, ok, note) => { rows.push({ vp: vk, name, ok: ok ? 'OK' : 'NG', note: note || '' }); console.log(`[${vk}] ${ok ? 'OK' : 'NG'} ${name} ${note || ''}`); };
    const tapXY = async (x, y) => { if (touchDev) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(120); };
    const center = sel => p.evaluate(s => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; const q = e.getBoundingClientRect(); if (!q.width || !q.height) return null; return [q.left + q.width / 2, q.top + q.height / 2]; }, sel);
    const tap = async sel => { const c = await center(sel); if (!c) return false; await tapXY(c[0], c[1]); return true; };
    // visible, opaque enough and on top at its centre
    const shown = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.hidden || e.closest('[hidden]')) return 'none'; const q = e.getBoundingClientRect(); if (q.width < 4 || q.height < 4) return 'size0'; let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); o *= +cs.opacity; if (cs.visibility === 'hidden' || cs.display === 'none') return 'invisible'; }
      if (o < .5) return 'transparent'; const pe = e.style.pointerEvents; e.style.pointerEvents = 'auto'; const cx = Math.min(innerWidth - 2, Math.max(1, q.left + q.width / 2)), cy = Math.min(innerHeight - 2, Math.max(1, q.top + Math.min(q.height / 2, 40))); const t = document.elementFromPoint(cx, cy); e.style.pointerEvents = pe; if (!t || !(e.contains(t) || t.contains(e))) return 'covered:' + (t ? (t.id || t.className || t.tagName) + '[' + (t.textContent || '').trim().slice(0, 30) + ']' + (t.closest('[id]') || {}).id : 'null');
      if (q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth) return 'offscreen'; return 'ok'; }, sel);
    const waitShown = async (sel, ms = 6000) => { let s; const t0 = Date.now(); do { s = await shown(sel); if (s === 'ok') return s; await p.waitForTimeout(150); } while (Date.now() - t0 < ms); return s; };
    const scr = () => p.evaluate(() => document.body.dataset.screen);
    // (2026-12-05) nothing of the screen before may stay on: exactly one .screen shown, and no card / veil left over
    const leftovers = () => p.evaluate(() => { const vis = e => e && !e.hidden && !e.closest('[hidden]') && e.getBoundingClientRect().width > 0; const out = [];
      const shown = [...document.querySelectorAll('.screen')].filter(e => !e.hidden); if (shown.length !== 1) out.push('screens:' + shown.map(e => e.id).join('+'));
      if (document.body.dataset.screen !== 'play') { ['#clearOv', '#pFail', '#pauseOv', '#lvx'].forEach(sel => { if (vis(document.querySelector(sel))) out.push(sel); }); }
      return out.join(' '); });
    const centred = () => p.evaluate(() => { const c = document.querySelector('#clearOv .cbox'); if (!c) return 'none'; const q = c.getBoundingClientRect(), ov = getComputedStyle(document.getElementById('clearOv')); const top = parseFloat(ov.paddingTop), bot = parseFloat(ov.paddingBottom), mid = (top + innerHeight - bot) / 2, cm = (q.top + q.bottom) / 2; return Math.abs(cm - mid) <= Math.max(12, (innerHeight - top - bot) * .06) ? 'ok' : `off ${Math.round(cm)} vs ${Math.round(mid)}`; });
    const shot = n => p.screenshot({ path: path.join(OUT, `${vk}-${n}.png`) });
    const mwOpen = () => p.evaluate(() => !document.getElementById('mw').hidden);
    const closeX = async () => { if (await tap('#mX')) { await p.waitForTimeout(400); return !(await mwOpen()); } return false; };
    const home = async () => { await p.evaluate(() => { try { MinesApp.closeClear(); } catch (e) {} const mw = document.getElementById('mw'); if (!mw.hidden) document.getElementById('mX') && document.getElementById('mX').click(); const g = document.getElementById('greveal'); if (g && !g.hidden) g.querySelector('.grx') && g.querySelector('.grx').click(); const rw = document.getElementById('rulesWrap'); if (!rw.hidden) { const x = rw.querySelector('.hfr-x, .hfr-close, [data-close]'); x && x.click(); } MinesApp.show('home'); }); await p.waitForTimeout(500); };
    // a board with every safe cell but one opened: the last one is tapped for real
    const almost = async () => { await p.waitForFunction(() => MinesApp.board && MinesApp.board.puzzle && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P, null, { timeout: 30000 }); await p.waitForTimeout(400);
      return p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, E = MinesApp.E, st = E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if (!P.mines[i] && (!P.on || P.on[i])) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); return last; }); };
    const cellXY = i => p.evaluate(i => { const B = MinesApp.board, cv = document.getElementById('board'), h = cv.parentNode.getBoundingClientRect(), r = B.cellRect(i); return [h.left + r.x + r.s / 2, h.top + r.y + r.s / 2]; }, i);

    // ---------- A. first visit: a fresh browser (gift + stamp card), and an old まいにち数独 player (the book notice + stamp card)
    await p.goto(base + 'mines/?mock=1'); await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.waitForTimeout(1800);
    { const s = await waitShown('#modal', 1500); R('初回：スタンプカード', s === 'ok', s); await shot('A1-stamp'); if (s === 'ok') R('初回：スタンプカードを閉じる（✕）', await closeX()); }
    { const s = await p.evaluate(() => document.getElementById('homeToast').classList.contains('on') || /\+/.test(document.getElementById('homeToast').textContent)); R('初回：はじめてのプレゼントの通知', s); }
    // the book notice: an old player (shared book with mig) — simulated through SC.view
    await p.waitForTimeout(800);
    await p.evaluate(() => { /* replay boot's first-visit order with a book notice that has something to say */ const M = MinesApp.M, D = MinesApp.DB; D.migSeen = 0; D.login = { last: '2000-01-01', n: 1 }; const SC = window.SharedChars; if (SC && SC.view) { const v0 = SC.view; SC.view = () => Object.assign({}, v0.call(SC), { mig: { n: 3, coins: 900 } }); } MinesApp.closeModalForTest && 0; const mw = document.getElementById('mw'); if (!mw.hidden) document.getElementById('mX').click(); setTimeout(() => { M.migNote() || M.welcomeGift(); M.loginCheck(); }, 300); });
    await p.waitForTimeout(500);
    { const s = await waitShown('#modal', 800); const cls = await p.evaluate(() => document.getElementById('modal').className); R('引き継ぎのお知らせ（図鑑の移行）が出る', s === 'ok' && /migm/.test(cls), s + ' ' + cls); await shot('A2-mig'); }
    await p.waitForTimeout(1200);
    { const cls = await p.evaluate(() => document.getElementById('modal').className); R('引き継ぎのお知らせがスタンプカードに上書きされない', /migm/.test(cls), cls);
      if (await mwOpen()) await closeX(); await p.waitForTimeout(700); const s = await shown('#modal'); const cls2 = await p.evaluate(() => document.getElementById('modal').className); R('お知らせを閉じたあとスタンプカードが出る', s === 'ok' && /stampm/.test(cls2), s + ' ' + cls2); if (await mwOpen()) await closeX(); }

    // ---------- B. header buttons on home
    await home();
    for (const [id, name] of [['#btnAch', '実績'], ['#btnSet', '設定']]) {
      await tap(id); const s = await waitShown('#modal'); R(`ホーム：${name}が出る`, s === 'ok', s); await shot('B-' + id.slice(1));
      R(`ホーム：${name}を閉じる（✕）`, await closeX());
      await tap(id); await waitShown('#modal'); await p.evaluate(() => history.back()); await p.waitForTimeout(600); R(`ホーム：${name}を戻るで閉じる（画面はホームのまま）`, !(await mwOpen()) && (await scr()) === 'home');
    }
    // the backdrop tap
    await tap('#btnSet'); await waitShown('#modal'); await tapXY(8, (vo.viewport.height) - 8); await p.waitForTimeout(500); R('設定：背景タップで閉じる', !(await mwOpen()));
    // rules
    await tap('#btnHelp'); { const s = await waitShown('#rulesWrap .rmodal', 4000); R('ルールコースが出る', s === 'ok', s); await shot('B-rules');
      const closer = await p.evaluate(() => { const w = document.getElementById('rulesWrap'); const c = [...w.querySelectorAll('button')].find(x => /close|hfr-x|hfr-back|hfr-quit/.test(x.className + ' ' + x.id) && x.getBoundingClientRect().width); return c ? (c.id ? '#' + c.id : '.' + [...c.classList].join('.')) : null; });
      if (closer) { await tap('#rulesWrap ' + closer); await p.waitForTimeout(600); } R('ルールコースを閉じる', await p.evaluate(() => document.getElementById('rulesWrap').hidden), closer || '閉じるボタンなし'); }
    // profile: gacha, book, titles, ranking (phones: the profile is on マイページ, ranking from the daily card)
    if (touchDev) { await tap('#tabs button[data-t="me"]'); await p.waitForTimeout(500); }
    for (const [id, name, sel] of [['#pGa', 'ガチャ', '#modal'], ['#pZk', '図鑑・着せかえ', '#modal'], ['#pTitle', '称号', '#modal'], ['#pRk', 'ランキング', '#modal']]) {
      if (touchDev && id === '#pRk') continue;
      if (!(await tap(id))) { R(`ホーム：${name}のボタン`, false, 'ボタンが見えない'); continue; }
      const s = await waitShown(sel); R(`ホーム：${name}が出る`, s === 'ok', s); await shot('B-' + id.slice(1));
      if (id === '#pGa' && s === 'ok') {
        await p.evaluate(() => { const D = MinesApp.DB; D.coins = 99999; }); // coins live in the shared ledger; use the free ten if any
        const btn = await p.evaluate(() => { const b = [...document.querySelectorAll('#modal button')].find(x => /g1|pull1|gp1|one/.test(x.id + x.className) && !x.disabled) || [...document.querySelectorAll('#modal .gside button')].find(x => !x.disabled); return b ? (b.id ? '#' + b.id : null) : null; });
        if (btn) { await tap(btn); const s2 = await waitShown('#greveal', 5000); R('ガチャ：結果の演出が出る', s2 === 'ok', s2 + ' ' + btn); await p.waitForTimeout(2500); await shot('B-greveal');
          const x = await center('#greveal .grx'); if (x) { await tapXY(x[0], x[1]); await p.waitForTimeout(500); } R('ガチャ：結果を閉じる（✕）', await p.evaluate(() => { const g = document.getElementById('greveal'); return !g || g.hidden; })); }
        else R('ガチャ：引くボタン', false, 'ボタンなし/コイン不足');
      }
      if (await mwOpen()) R(`ホーム：${name}を閉じる（✕）`, await closeX());
    }
    // tabs
    for (const tk of ['stages', 'ta', 'les', touchDev ? 'me' : 'rec', 'daily']) { await tap(`#tabs button[data-t="${tk}"]`); await p.waitForTimeout(500); // (2026-12-06) マイページ（スマホ）は上のプロフィール（#prof、タブの外）から始まり、横向きでは中身の札がその下＝下タブの高さに来る：
      // 見えているかはプロフィールで、中身は出ていること（隠れていない・スクロールで下タブの上まで出る）で確かめる
      const s = tk === 'me' && touchDev ? ((await shown('#prof')) === 'ok' && (await p.evaluate(() => { const e = document.querySelector('.tabp[data-p="me"]'); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; })) ? 'ok' : 'prof:' + (await shown('#prof'))) : await shown(`.tabp[data-p="${tk}"]`); R(`ホームのタブ：${tk}`, s === 'ok', s); }

    // ---------- C. a daily: clear card, header ‹ while it shows
    await p.evaluate(() => MinesApp.playDaily('e')); await p.waitForTimeout(800);
    if ((await scr()) !== 'play') { await p.waitForTimeout(6000); await p.evaluate(() => MinesApp.playDaily('e')); await p.waitForTimeout(800); }
    { const last = await almost(); const [x, y] = await cellXY(last); await tapXY(x, y);
      const s = await waitShown('#clearOv .cbox', 5000); R('今日の問題：クリアの結果カードが出る', s === 'ok', s); await p.waitForTimeout(1200); await shot('C-dailyclear');
      { const c = await centred(); R('今日の問題：結果カードが画面の中央', c === 'ok', c); }
      await tap('#pBack'); await p.waitForTimeout(900); R('今日の問題：結果表示中に ‹ で1タップでホーム', (await scr()) === 'home', await scr());
      { const l = await leftovers(); R('画面切り替え：結果カードから ‹ で戻ったあと何も残らない', !l, l); } }
    if (!touchDev) { await p.evaluate(() => MinesApp.playDaily('e')); await p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P); await p.waitForTimeout(600); const last = await almost(); const [x, y] = await cellXY(last); await tapXY(x, y); await waitShown('#clearOv .cbox', 6000); await tap('#logo'); await p.waitForTimeout(900); R('PC：結果表示中にヘッダーのロゴで1クリックでホーム', (await scr()) === 'home', await scr()); }
    // stage 1-1: hint toast, pause, burst card + ‹, clear card + 次へ, reset confirm
    await p.evaluate(() => MinesApp.play(0, 0)); await p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P); await p.waitForTimeout(900);
    if (await mwOpen()) await closeX();
    if (!touchDev) { const hs = await shown('#home .top #btnSet'); R('PC：プレイ中も共通ヘッダーが見えて押せる', hs === 'ok' || hs === 'none' && await p.evaluate(() => { const e = document.querySelector('#home .top #btnSet'), q = e.getBoundingClientRect(); const t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.width > 0 && (e === t || e.contains(t)); }), hs); await tap('#btnSet'); const s = await waitShown('#modal'); R('PC：プレイ中にヘッダーの設定が開く', s === 'ok', s); await closeX(); await shot('C-pcplay'); }
    { const P = await p.evaluate(() => { const B = MinesApp.board; return B && B.puzzle ? B.puzzle.s : -1; }); const [x, y] = await cellXY(P); await tapXY(x, y); await p.waitForTimeout(700);
      await tap('#cHint'); await p.waitForTimeout(300); R('ヒントの吹き出し', (await shown('#pToast')) === 'ok' && await p.evaluate(() => document.getElementById('pToast').classList.contains('on')), await shown('#pToast')); await shot('C-hint');
      await tap('#cReset'); { const s = await waitShown('#modal'); R('最初から：確認ダイアログが出る', s === 'ok', s); await shot('C-resetq'); if (s === 'ok') { await tap('#rsNo'); await p.waitForTimeout(400); R('確認ダイアログ：いいえで閉じる', !(await mwOpen())); } }
      await tap('#pPause'); { const s = await waitShown('#pauseOv > div'); R('一時停止が出る', s === 'ok', s); await shot('C-pause'); await tap('#pauseGo'); await p.waitForTimeout(300); R('一時停止：つづける', await p.evaluate(() => document.getElementById('pauseOv').hidden)); }
      // paused, then ‹, then a new board: the veil must not come back over it
      { await tap('#pPause'); await p.waitForTimeout(300); await tap('#pBack'); await p.waitForTimeout(900); const l = await leftovers(); R('画面切り替え：一時停止のまま ‹ で戻ったあと何も残らない', !l, l);
        await p.evaluate(() => MinesApp.play(0, 0)); await p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P); await p.waitForTimeout(600); if (await mwOpen()) await closeX();
        R('画面切り替え：次の盤に一時停止の幕が残らない', await p.evaluate(() => document.getElementById('pauseOv').hidden));
        const P0 = await p.evaluate(() => MinesApp.board.puzzle.s); const [x0, y0] = await cellXY(P0); await tapXY(x0, y0); await p.waitForTimeout(700); }
      // burst
      await p.waitForTimeout(400); const m = await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle; for (let i = 0; i < P.N; i++) if (P.mines[i] && !B.state.flag[i]) return i; }); const [mx, my] = await cellXY(m); await tapXY(mx, my);
      const s = await waitShown('#pFail .pfc', 4000); R('キノコを開いた：失敗カードが出る', s === 'ok', s); await p.waitForTimeout(800); await shot('C-fail');
      await tap('#fUndo'); await p.waitForTimeout(500); R('失敗カード：ひとつ戻す', await p.evaluate(() => document.getElementById('pFail').hidden && !MinesApp.board.dead));
      await tapXY(mx, my); await waitShown('#pFail .pfc', 4000); await tap('#fGive'); await p.waitForTimeout(2200); { const s3 = await shown('#pFail .pfc'); R('答えを見る→答えのカードが出る', s3 === 'ok', s3); await shot('C-giveup'); }
      await tap('#pBack'); await p.waitForTimeout(900); R('答えのカード表示中に ‹ が1タップで効く', (await scr()) !== 'play', await scr());
    }
    await p.evaluate(() => { MinesApp.DB.auto = false; MinesApp.play(0, 1); }); await p.waitForTimeout(900); if (await mwOpen()) await closeX();
    { const last = await almost(); const [x, y] = await cellXY(last); await tapXY(x, y);
      const s = await waitShown('#clearOv .cbox', 5000); R('ステージ：クリアの結果カードが出る', s === 'ok', s); await p.waitForTimeout(1500); await shot('C-stageclear');
      { const c = await centred(); R('ステージ：結果カードが画面の中央', c === 'ok', c); }
      { const s2 = await shown('#cNext'); R('結果カード：次へボタンが押せる位置', s2 === 'ok', s2); }
      await tap('#cNext'); await p.waitForTimeout(1200); R('結果カード：次へで次の面', await p.evaluate(() => MinesApp.G && MinesApp.G.s === 2 && document.getElementById('clearOv').hidden)); }
    // a hive time attack board, a bee woken: the fail card, then ‹ home: nothing left
    await p.evaluate(() => MinesApp.playTA('hm')); await p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P); await p.waitForTimeout(600);
    { const P0 = await p.evaluate(() => MinesApp.board.puzzle.s); const [x0, y0] = await cellXY(P0); await tapXY(x0, y0); await p.waitForTimeout(800); const m = await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle; for (let i = 0; i < P.N; i++) if (P.mines[i]) return i; }); const [mx, my] = await cellXY(m); await tapXY(mx, my); const s = await waitShown('#pFail .pfc', 5000); R('巣の盤：ハチを開くと失敗カード', s === 'ok', s); await p.waitForTimeout(400); await shot('C-hivefail'); await tap('#pBack'); await p.waitForTimeout(900); const l = await leftovers(); R('画面切り替え：失敗カードから ‹ で戻ったあと何も残らない', !l && (await scr()) !== 'play', l || await scr()); }
    // first meeting of a technique: the tech card
    await p.evaluate(() => { MinesApp.DB.seenTech = {}; const L = 3; MinesApp.play(L, 0); }); { const s = await waitShown('#modal', 2500); R('新しい手筋のカード', s === 'ok', s); await shot('C-tech'); if (s === 'ok') R('手筋カードを閉じる', await closeX()); }
    // the tabs at the bottom (phone) while playing: does a tab tap leave the play screen in one tap?
    // chapter clear: last stage of chapter 1 with the 29 others cleared
    await p.evaluate(() => { const D = MinesApp.DB; for (let s = 0; s < 29; s++) D.st['1-' + (s + 1)] = D.st['1-' + (s + 1)] || { s: 3, t: 9000 }; delete D.st['1-30']; D.auto = false; MinesApp.play(0, 29); }); await p.waitForTimeout(900); if (await mwOpen()) await closeX();
    { const last = await almost(); const [x, y] = await cellXY(last); await tapXY(x, y); const s = await waitShown('#clearOv .cbox', 5000); R('章クリアの結果カード', s === 'ok', s); await p.waitForTimeout(2600); await shot('C-chapter');
      const cn = await shown('#cNext'); R('章クリア：次へボタンが画面内で押せる', cn === 'ok', cn);
      await tap('#cNext'); await p.waitForTimeout(500); { const s2 = await waitShown('#lvx', 1500); R('次の章への幕間（LEVEL n）が出る', s2 === 'ok', s2); await shot('C-lvx'); } await p.waitForTimeout(3500); R('幕間のあと次の章の面', await p.evaluate(() => MinesApp.G && MinesApp.G.l === 1 && (document.getElementById('lvx') || {}).hidden !== false)); }
    // time attack clear → rank button → ranking modal
    await p.evaluate(() => MinesApp.playTA('s')); await p.waitForTimeout(900);
    { const last = await almost(); const [x, y] = await cellXY(last); await tapXY(x, y); const s = await waitShown('#clearOv .cbox', 5000); R('タイムアタック：結果カード', s === 'ok', s); await p.waitForTimeout(1200); await shot('C-taclear');
      await tap('#cRank'); const s2 = await waitShown('#modal'); R('結果カード→ランキングが出る', s2 === 'ok', s2); await shot('C-rank'); if (s2 === 'ok') R('ランキングを閉じる', await closeX()); }
    // achievements: a reward waiting → the dot, and the list claim
    await home();
    // lessons tab → a lesson opens and closes
    await tap('#tabs button[data-t="les"]'); await p.waitForTimeout(500);
    { const card = await p.evaluate(() => { const c = document.querySelector('#lesSec button, #lesSec .lcard'); return c ? true : false; }); if (card) { const c = await p.evaluate(() => { const e = document.querySelector('#lesSec button, #lesSec .lcard'); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); await tapXY(c[0], c[1]); const s = await waitShown('#rulesWrap .rmodal', 4000); R('レッスンが開く', s === 'ok', s); await shot('D-lesson'); await p.evaluate(() => history.back()); await p.waitForTimeout(800); R('レッスン：戻るで閉じてホームのまま', await p.evaluate(() => document.getElementById('rulesWrap').hidden && document.body.dataset.screen === 'home')); } else R('レッスンの一覧', false, 'カードなし'); }
    // 遷移を通した戻る（2026-12-05 ユーザー「ステージ一覧で戻るが効かない」）：一覧で開き直す→戻るでホーム（ゲームの外へ出ない）、一覧→章→‹→戻る。全部の流れは tools/backflow.js
    { const at = () => p.evaluate(() => document.body.dataset.screen + ':' + (([...document.querySelectorAll('.tabp')].find(x => !x.hidden) || {}).dataset || {}).p + (location.pathname.includes('/puzzle/mines/') ? '' : ' left'));
      await home(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600);
      await p.goto(base + 'index.html', { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.goto(base + 'mines/?mock=1'); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(1200); if (await mwOpen()) await closeX();
      let w = await at(); R('戻る：一覧で開き直す→ホームで開く（起動時に履歴を積まない）', /^home:daily$/.test(w), w);
      await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600); await tap('#lvGrid .lv'); await p.waitForTimeout(900); await tap('#lvBack'); await p.waitForTimeout(1200); w = await at(); R('戻る：一覧→章→‹→一覧', /^home:stages$/.test(w), w);
      await p.goBack({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1200); w = await at(); R('戻る：一覧→戻る→ホーム', /^home:daily$/.test(w), w); }
    R('JSエラーなし', errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  fs.writeFileSync(path.join(OUT, `popups-${TAG}${ONLY ? '-' + ONLY : ''}.json`), JSON.stringify(rows, null, 1));
  console.log('NG:', rows.filter(r => r.ok === 'NG').length, '/', rows.length);
})();
