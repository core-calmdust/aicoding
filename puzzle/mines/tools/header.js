/* はちみつスイーパー — 共通ヘッダーが PC・タブレットのすべての画面で上に出ているかの検査（2026-12-05 ユーザー「上のメニューバー（共通ヘッダー）は常に出ているように」）。
   ホーム（下までスクロールしても）・ステージ一覧（章）・プレイ・結果カード・設定・ルールで、ヘッダーが上端 0px にあり、真ん中のロゴがほかに隠れず押せ、
   画面の中身（章の ‹ 帯・盤・左右の列・ダイアログ）がヘッダーの下から始まり、innerHeight をはみ出さないことを測る。スマホ（390×844）はヘッダーがホームだけ（従来どおり）。
   node mines/tools/header.js [shotdir] [prod]   （prod：公開版 https://core-calmdust.github.io/aicoding/puzzle/mines/） */
const { chromium } = require('playwright');
const SIZES = [[1920, 1080], [1440, 900], [1280, 1024], [1820, 1870], [1456, 1533], [1024, 768], [820, 1180], [1180, 820], [390, 844]];
(async () => {
  const srv = await require('./serve.js')(0), base = process.argv[3] === 'prod' ? 'https://core-calmdust.github.io/aicoding/puzzle/mines/' : `http://localhost:${srv.address().port}/mines/?mock=1`, shots = process.argv[2] && process.argv[2] !== '_' ? process.argv[2] : null;
  const b = await chromium.launch(); const res = []; let ng = 0;
  const R = (n, ok, d) => { if (!ok) ng++; res.push(`${ok ? 'OK' : 'NG'} ${n}${d ? ' — ' + d : ''}`); };
  for (const [w, h] of SIZES.filter(([w, h]) => !process.env.SIZE || process.env.SIZE === w + 'x' + h)) {
    const phone = w < 761;
    const c = await b.newContext({ viewport: { width: w, height: h }, ...(phone ? { deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) }), p = await c.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); });
    await p.waitForTimeout(400);
    const probe = (under) => p.evaluate(under => {
      const t = document.querySelector('#home .top'), r = t.getBoundingClientRect(), vis = r.height > 0 && getComputedStyle(t).visibility !== 'hidden';
      const lg = document.getElementById('logo').getBoundingClientRect(), hit = document.elementFromPoint(lg.left + lg.width / 2, lg.top + lg.height / 2);
      const logoHit = !!(hit && hit.closest('#logo'));
      let below = null; if (under) { const els = [...document.querySelectorAll(under)].filter(e => e.getBoundingClientRect().height > 0); if (els.length) below = Math.min(...els.map(e => Math.round(e.getBoundingClientRect().top))); }
      const ov = Math.max(0, ...[...document.querySelectorAll('#play .pboard, #play .pleft, #play .pctl, #play .pbar')].filter(e => e.getBoundingClientRect().height && document.body.dataset.screen === 'play').map(e => Math.round(e.getBoundingClientRect().bottom - innerHeight)));
      return { top: Math.round(r.top), bot: Math.round(r.bottom), vis, logoHit, below, ov };
    }, under);
    const chk = async (name, under, expect = !phone) => {
      const q = await probe(under);
      if (expect) R(`${w}×${h} ${name}`, q.vis && q.top === 0 && q.logoHit && (q.below == null || q.below >= q.bot - 1) && q.ov <= 0, `ヘッダー top ${q.top} 下端 ${q.bot}, ロゴ押せる ${q.logoHit}, 中身の上端 ${q.below}, はみ出し ${q.ov}px`);
      else R(`${w}×${h} ${name}（スマホ：ヘッダーは出ても隠れてもよい、2026-12-05 ユーザー「スマホは消えても良い」）`, true, `logoHit ${q.logoHit}`);
      if (shots) await p.screenshot({ path: `${shots}/${w}x${h}-${name}.png` });
    };
    await chk('ホーム', '#prof, .hwrap>.tabs', true);
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
    await chk('ホーム（下までスクロール）', null, !phone);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.evaluate(() => { document.querySelector('#tabs button[data-t="stages"]').click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('#lvGrid .lv').click()); await p.waitForTimeout(900);
    await chk('ステージ一覧（章）', '#level .lbar');
    await p.evaluate(() => { MinesApp.DB.auto = false; MinesApp.play(0, 0); }); await p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P); await p.waitForTimeout(900);
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); }); await p.waitForTimeout(300);
    await chk('プレイ', '#play .pbar, #play .pboard');
    await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, st = MinesApp.E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if (!P.mines[i] && (!P.on || P.on[i])) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); window.__last = last; });
    { const [x, y] = await p.evaluate(() => { const B = MinesApp.board, cv = document.getElementById('board'), hh = cv.parentNode.getBoundingClientRect(), r = B.cellRect(window.__last); return [hh.left + r.x + r.s / 2, hh.top + r.y + r.s / 2]; }); if (phone) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); }
    await p.waitForSelector('#clearOv .cbox', { state: 'visible', timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1500);
    await chk('結果カード', '#clearOv .cbox');
    await p.evaluate(() => { MinesApp.closeClear(); MinesApp.show('home'); }); await p.waitForTimeout(500);
    await p.evaluate(() => document.getElementById('btnSet').click()); await p.waitForFunction(() => { const m = document.getElementById('mw'); return !m.hidden && getComputedStyle(m).opacity > .95; }, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(300);
    R(`${w}×${h} 設定が開いた`, await p.evaluate(() => !document.getElementById('mw').hidden));
    await chk('設定', '#mw .modal', !phone);
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x) x.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => MinesApp.openRules(0)); await p.waitForFunction(() => { const r = document.querySelector('#rulesWrap'); return r && !r.hidden && r.querySelector('.modal').getBoundingClientRect().height > 100 && getComputedStyle(r).opacity > .95; }, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400);
    R(`${w}×${h} ルールが開いた`, await p.evaluate(() => !document.getElementById('rulesWrap').hidden));
    await chk('ルール', '#rulesWrap .modal', !phone);
    if (errs.length) R(`${w}×${h} JSエラー`, false, errs.slice(0, 3).join(' / '));
    await c.close();
  }
  await b.close(); srv.close();
  console.log(res.join('\n')); console.log('NG:', ng, '/', res.length); process.exit(ng ? 1 : 0);
})();
