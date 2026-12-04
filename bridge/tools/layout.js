#!/usr/bin/env node
/* コントラクトブリッジ — レイアウト検査（playwright + Chrome）
   node bridge/tools/layout.js [baseURL] [--shots dir] [--langs all] [--felts all]
   画面：オークション（ビッドボックス）、プレイ中（ダミー表示）、ボード結果、新規ゲーム（3タブ）、設定、統計、ルール（課題ページ・用語集）、
         レッスン（一覧・説明・問題）、パズル（一覧・盤上）、チュートリアル（数ステップ）、スマホ下タブ（オークション・スコア・ログ）。
   サイズ：PC 1920×1080・1366×768、スマホ 390×844・360×740・横 844×390。フェルト：ja は全 8 色、他言語は既定色。
   検出：画面より広いページ、箱からはみ出す文字（scrollWidth > clientWidth）、ボタン文字の折り返し、12px 未満の文字、
         画面外のボタン、自分の手札・ビッドボックス・操作バーの重なり、手札が画面の外。 */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8805/').replace(/\/?$/, '/');
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ALL = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANGS = args.includes('--lang') ? args[args.indexOf('--lang') + 1].split(',') : args.includes('--langs') ? ALL : ['ja', 'en', 'de', 'ru', 'ar', 'hi'];
const FELTS = ['purple', 'blue', 'green', 'teal', 'charcoal', 'claret', 'mocha', 'wine'];
const SIZES0 = [[1920, 1080, 0], [1366, 768, 0], [390, 844, 1], [360, 740, 1], [844, 390, 1]];
const SIZES = args.includes('--size') ? SIZES0.filter(x => args[args.indexOf('--size') + 1].split(',').includes(x[0] + 'x' + x[1])) : SIZES0;
const probe = () => {
  const out = [], vw = innerWidth, vh = innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !e.closest('[hidden], .overlay:not(.show)'); };
  const nm = e => (e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : e.tagName) + ' “' + (e.textContent || '').trim().slice(0, 18) + '”';
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than window (${document.documentElement.scrollWidth} > ${vw})`);
  const ov = document.querySelector('.overlay.show');
  const scope = ov || document;
  scope.querySelectorAll('button, .abtn, .mbtn, .ab-msg, .seat-name, .br-chip, h2, h3, .tile small, .ck-h, .au-list li, .tut-box b, .ls-card b, .pb-tile, label, .side-h, th, td').forEach(e => {
    if (!vis(e)) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), f = parseFloat(cs.fontSize), txt = (e.textContent || '').trim();
    // 横にスクロールする入れ物（タブ列・ビッドの表など）の中は、はみ出しとみなさない
    let sc = e.parentElement, scroller = false; while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowX; if (o === 'auto' || o === 'scroll') { scroller = true; break; } sc = sc.parentElement; }
    if (!scroller && (r.right > vw + 1 || r.left < -1) && e.matches('button, .abtn, .mbtn')) out.push(`off screen sideways: ${nm(e)}`);
    if (e.matches('button, .abtn, .mbtn') && r.bottom > vh + 1 && !scroller && !e.closest('.modal, .stage, #side, .lc-body, .pb-body, .ov-body')) out.push(`button below screen: ${nm(e)}`);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && cs.overflowX !== 'auto' && cs.textOverflow !== 'ellipsis') out.push(`cut: ${nm(e)} (${e.scrollWidth}>${e.clientWidth})`);
    if (f < 11 && f > 0 && txt.length > 1 && !e.matches('kbd, sup') && !e.closest('.controls, #mTabs'))  /* ヘッダーと下タブは共通部品（HeaderBar）の寸法 */ out.push(`small text ${f}px: ${nm(e)}`);
    if (e.matches('button, .abtn, .mbtn') && txt && !e.matches('.tile, .pb-tile, .gcard, .pbh-card, .ls-card, [data-l], .ng-tabs button, .lt-top button')) {
      const lh = parseFloat(cs.lineHeight) || f * 1.3, inner = r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (inner > lh * 1.7 && e.getClientRects().length && !e.querySelector('small, br, .sub')) { const rs = []; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (!tn.textContent.trim() || tn.parentElement.closest('kbd, small, .sub')) continue; const rg = document.createRange(); rg.selectNodeContents(tn); rs.push(...[...rg.getClientRects()].filter(x => x.width > 2)); } const tops = rs.map(x => x.top); if (rs.length && Math.max(...tops) - Math.min(...tops) > lh * .8) out.push(`label wraps: ${nm(e)}`); }
    }
  });
  if (!ov) {
    const hand = document.querySelector('#brHand');
    const bar = document.querySelector('#actbar, .actbar');
    if (hand && vis(hand)) {
      const h = hand.getBoundingClientRect();
      const lands = vh < 520 && vw > vh, bw = document.querySelector('.board-wrap').getBoundingClientRect();   // 横向きのスマホはページをスクロールして卓を画面いっぱいに見る
      if (lands ? h.bottom - bw.top > vh + 2 : h.bottom > vh + 2) out.push(`hand below screen (${Math.round(h.bottom)} > ${vh})`);
      if (lands && bw.height > vh + 1) out.push(`board taller than the screen (${Math.round(bw.height)})`);
      [...hand.querySelectorAll('.cd')].forEach((c, i) => { const r = c.getBoundingClientRect(); if (r.right > vw + 2 || r.left < -2) out.push(`card ${i} off screen`); });
      if (bar && vis(bar)) { const b = bar.getBoundingClientRect(); const cards = [...hand.querySelectorAll('.cd')].map(c => c.getBoundingClientRect()); const top = Math.min(...cards.map(c => c.top)); const hl = Math.min(...cards.map(c => c.left)), hr = Math.max(...cards.map(c => c.right)); if (cards.length && b.bottom > top + 8 && b.top < top && b.right > hl + 4 && b.left < hr - 4) out.push('action bar covers the hand'); }
    }
  }
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }).catch(() => chromium.launch());
  const problems = []; let checks = 0;
  const felts = args.includes('--felts') ? FELTS : null;
  for (const [w, h, mob] of SIZES) for (const lang of LANGS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage();
    p.on('pageerror', e => { problems.push(`${w}×${h} ${lang}: JS ${e.message}`); console.log('JS', e.message); });
    await p.addInitScript(l => { if (sessionStorage.getItem('lay-init')) return; sessionStorage.setItem('lay-init', '1'); localStorage.clear(); localStorage.setItem('aicoding-lang', l); localStorage.setItem('aicoding-bridge-tut-hide', '1'); localStorage.setItem('aicoding-rulesoffer', JSON.stringify({ bridge: { seen: 1, hide: 1 } })); }, lang);
    for (let k = 0; k < 4; k++) { await p.goto(base + 'bridge/?notut', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {}); if (await p.waitForFunction(() => window.BrApp && window.BrLessons && window.BrPuzzles && window.BrTut, null, { timeout: 30000 }).then(() => true, () => false)) break; } await p.waitForTimeout(800);
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${lang}-${n}.png`), timeout: 180000 }); };
    const run = async (tag, wait) => { await p.waitForTimeout(wait || 450); const r = await p.evaluate(probe); checks++; r.forEach(x => problems.push(`${w}×${h} ${lang} ${tag}: ${x}`)); await shot(tag); };
    const closeAll = () => p.evaluate(() => document.querySelectorAll('.overlay.show').forEach(o => BrApp.closeOv('#' + o.id)));
    await closeAll();
    // オークション
    await p.evaluate(() => { BrApp.D.set.speed = 'fast'; BrApp.D.set.felt = 'purple'; document.documentElement.dataset.felt = 'purple'; BrApp.newGame({ mode: 'rubber', lvl: 1 }); });
    await p.waitForFunction(() => BrApp.S && BrApp.S.phase === 'auction' && BrApp.S.turn === 0, null, { timeout: 30000 }).catch(() => {});
    await p.evaluate(() => { const b = document.querySelector('#actbar [data-lv="1"]'); if (b) b.click(); });
    const fl = lang === 'ja' && (felts || mob === 0 && w === 1920) ? FELTS : ['purple'];
    for (const f of fl) { await p.evaluate(f => { BrApp.D.set.felt = f; document.documentElement.dataset.felt = f; BrApp.render(); }, f); await run('auction-' + f); }
    // プレイ：残りのビッドを方式どおりに進める
    await p.evaluate(() => { const BS = BrApp.BS, BR = BrApp.BR; for (let k = 0; k < 20; k++) { const S = BrApp.S; let n = 0; while (S.phase === 'auction' && n++ < 60) { BR.call(S, S.turn, BS.choose(S, S.turn, 10).c); } if (S.phase === 'play') break; BrApp.S = BR.deal(BrApp.G, Math.random); } BrApp.render(); BrApp.loop(); });
    await p.waitForFunction(() => { const S = BrApp.S; return S && (S.phase === 'end' || (S.phase === 'play' && S.log.length >= 1 && (S.turn === 0 || (S.contract && S.contract.decl % 2 === 0)))); }, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1500);
    await run('play');
    if (mob) {
      for (const tb of ['auc', 'score', 'log']) { await p.evaluate(tb => BrApp.showTab(tb), tb); await run('tab-' + tb, 250); }
      await p.evaluate(() => BrApp.showTab('coach'));
    }
    // 結果：最後の1枚まで内部で進め、最後の1枚だけ act で出す
    await p.evaluate(() => { BrApp.unsched(); const S = BrApp.S, BR = BrApp.BR; if (S.phase !== 'play') return; let n = 0; while (S.phase === 'play' && !(S.tn === 12 && S.trick.length === 3) && n++ < 60) { const s = S.turn; BR.play(S, s, BR.legal(S, s)[0]); } BrApp.render(); const s = S.turn; BrApp.act(s, BR.legal(S, s)[0]); });
    await p.waitForTimeout(2500);
    await run('result');
    await closeAll();
    // 新規ゲーム
    for (const tb of ['game', 'rules', 'design']) { await p.evaluate(tb => { if (!document.querySelector('#newOverlay.show')) document.getElementById('btnNew').click(); const b = document.querySelector(`#ngTabs [data-tab="${tb}"]`); if (b) b.click(); }, tb); await run('new-' + tb); }
    await closeAll();
    await p.evaluate(() => document.getElementById('btnSettings').click()); await run('settings'); await closeAll();
    await p.evaluate(() => document.getElementById('btnStats').click()); await run('stats'); await closeAll();
    // ルール
    for (const pg of [0, 4, 8]) { await p.evaluate(pg => BrRules.open(pg), pg); await run('rules' + pg, 600); }
    await p.evaluate(() => BrRules.open(0, 'gloss')); await run('gloss', 600); await closeAll();
    // レッスン
    await p.evaluate(() => BrLessons.open()); await run('lessons');
    for (const id of ['trick', 'open', 'finesse']) {
      await p.evaluate(id => { const b = document.querySelector(`[data-l="${id}"]`); if (b) b.click(); else { BrLessons.open(); } }, id); await run('ls-' + id + '-talk', 350);
      await p.evaluate(() => { for (let i = 0; i < 6; i++) { const n = document.querySelector('#lsNext'); if (n) n.click(); } });
      await run('ls-' + id + '-q', 400);
      await p.evaluate(() => BrLessons.open());
    }
    await closeAll();
    // パズル
    await p.evaluate(() => BrPuzzles.open()); await run('pz-home');
    await p.evaluate(() => BrPuzzles.open('end')); await run('pz-grid');
    await p.evaluate(() => BrPuzzles.play('end', 0)); await run('pz-play', 1500);
    await p.evaluate(() => BrApp.leavePuzzle()); await closeAll();
    // チュートリアル
    await p.evaluate(() => BrTut.start()); await run('tut-1', 900);
    for (let i = 0; i < 9; i++) await p.evaluate(() => { const n = document.querySelector('#tuNext'); if (n && !n.disabled) n.click(); });
    await run('tut-10', 900);
    await p.evaluate(() => { const q = document.getElementById("tuQuit"); if (q) q.click(); const y = document.querySelector("#confirmOverlay.show .go, #confirmOverlay.show [data-yes]"); if (y) y.click(); });
    await ctx.close();
  }
  await b.close();
  const uniq = [...new Set(problems)];
  console.log(`layout: ${checks} screens checked, ${uniq.length} problems`);
  uniq.slice(0, 80).forEach(x => console.log('  ' + x));
  process.exit(uniq.length ? 1 : 0);
})();
