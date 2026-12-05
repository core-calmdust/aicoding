/* はちみつスイーパー — 戻るの遷移検査（2026-12-05 ユーザー「ステージ一覧で戻るが効かない」、何度も再発）。実タップ（iPhone 相当のタッチ・PCのクリック）で、
   ホーム→ステージ一覧→戻る、ステージ一覧→章→‹→戻る、章→戻る×2、巣↔クラシック切り替え→戻る、一覧→章→面→クリア→一覧→戻る、章→下タブ、
   ヒーロー→プレイ→‹→‹、一覧→章→面→‹→‹→戻る、タブを替えたあとの戻る を通す。
   node mines/tools/backflow.js            … ローカル（このリポジトリ）
   node mines/tools/backflow.js _ prod     … 公開版（https://core-calmdust.github.io/aicoding/） */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const ROOT = require('path').join(__dirname, '..', '..'), PROD = process.argv[3] === 'prod';
(async () => {
  let srv = null, base;
  if (PROD) base = 'https://core-calmdust.github.io/aicoding/'; else { srv = await require('./serve.js')(0); base = 'http://localhost:' + srv.address().port + '/'; }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const res = [];
  for (const [nm, vo] of [['iphone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ['pc', { viewport: { width: 1440, height: 900 } }]]) {
    const ctx = await b.newContext(vo); if (!PROD) await ctx.route(u => !/localhost/.test(u.toString()), r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); const d = new Date(), q = x => String(x).padStart(2, '0'); if (!localStorage.getItem('aicoding-mines')) localStorage.setItem('aicoding-mines', JSON.stringify({ st: { 'h1-1': { s: 3, t: 9000 } }, seenTech: { 2: 1, 3: 1, 4: 1 }, login: { last: `${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())}`, n: 1 }, gift: 1, migSeen: 1, auto: false })); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const tap = async sel => { const c = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return q.width ? [q.left + q.width / 2, q.top + q.height / 2] : null; }, sel); if (!c) return false; await p.waitForTimeout(150); if (vo.hasTouch) await p.touchscreen.tap(c[0], c[1]); else await p.mouse.click(c[0], c[1]); return true; };
    const where = () => p.evaluate(() => { const ac = document.querySelector('#tabs button.on, #tabs button[aria-selected="true"]'); return document.body.dataset.screen + (document.body.dataset.screen === 'home' ? ':' + ([...document.querySelectorAll('.tabp')].find(x => !x.hidden) || {}).dataset?.p : '') + (location.pathname.includes('/mines/') ? '' : ' (left mines: ' + location.pathname + ')'); });
    const R = (name, ok, got) => { res.push(`[${nm}] ${ok ? 'OK' : 'NG'} ${name} → ${got}`); console.log(res[res.length - 1]); };
    const back = () => p.goBack({ timeout: 4000 }).catch(() => {});
    const start = async () => { await p.goto(base + 'index.html', { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.goto(base + 'mines/' + (PROD ? '' : '?mock=1')); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1500); const mx = await p.$('#mX'); if (mx && await mx.isVisible()) { await tap('#mX'); await p.waitForTimeout(500); } };
    // 1 home → stages tab → browser back → home (daily)
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); let w0 = await where();
    await back(); await p.waitForTimeout(1000); let w = await where(); R('ステージ一覧 → ブラウザの戻る → ホーム', /home:daily/.test(w), w0 + ' → ' + w);
    // 2 stages → chapter → header ‹ → stages → back → home
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('#lvGrid .lv'); await p.waitForTimeout(1000); w0 = await where();
    await tap('#lvBack'); await p.waitForTimeout(1000); w = await where(); R('章 → ‹ → ステージ一覧', /home:stages/.test(w), w0 + ' → ' + w);
    await back(); await p.waitForTimeout(1000); w = await where(); R('…さらにブラウザの戻る → ホーム', /home:daily/.test(w), w);
    // 3 stages → chapter → browser back ×2
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('#lvGrid .lv'); await p.waitForTimeout(1000);
    await back(); await p.waitForTimeout(1000); w = await where(); R('章 → ブラウザの戻る → ステージ一覧', /home:stages/.test(w), w);
    await back(); await p.waitForTimeout(1000); w = await where(); R('…さらにブラウザの戻る → ホーム', /home:daily/.test(w), w);
    // 4 stages → set switch → back
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('.setsw button[data-set="classic"]'); await p.waitForTimeout(900); w0 = await where();
    await back(); await p.waitForTimeout(1000); w = await where(); R('巣→クラシック切り替え → ブラウザの戻る → ホーム', /home:daily/.test(w), w0 + ' → ' + w);
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('.setsw button[data-set="hive"]'); await p.waitForTimeout(900);
    // 5 stages → chapter → stage → clear → 一覧 → back
    await tap('#lvGrid .lv'); await p.waitForTimeout(900); await tap('#stGrid .stt'); await p.waitForTimeout(1200);
    const last = await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, st = MinesApp.E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if ((!P.on || P.on[i]) && !P.mines[i]) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); return last; });
    const xy = await p.evaluate(i => { const B = MinesApp.board, h = document.getElementById('board').parentNode.getBoundingClientRect(), r = B.cellRect(i); return [h.left + r.x + r.s / 2, h.top + r.y + r.s / 2]; }, last);
    if (vo.hasTouch) await p.touchscreen.tap(xy[0], xy[1]); else await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(4200);
    await tap('#cList'); await p.waitForTimeout(1000); w0 = await where();
    await back(); await p.waitForTimeout(1000); w = await where(); R('面クリア → 一覧 → ブラウザの戻る', /home:stages|home:daily/.test(w), w0 + ' → ' + w);
    await tap('#lvBack').catch(() => {}); await p.waitForTimeout(1000); w = await where(); R('…さらに戻るとホーム側', /home/.test(w), w);
    // 6 phone: stages tab → bottom tab ホーム
    if (vo.hasTouch) { await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('#lvGrid .lv'); await p.waitForTimeout(900); await tap('#tabs button[data-t="daily"]'); await p.waitForTimeout(900); w = await where(); R('章 → 下タブのホーム', /home:daily/.test(w), w); }

    // ヒーロー → プレイ → ‹ → ‹
    await start(); await tap('#tabs button[data-t="daily"]'); await p.waitForTimeout(600); await tap('#heroGo'); await p.waitForTimeout(1500); w = await where(); R('ヒーロー → プレイ', /play/.test(w), w);
    await tap('#pBack'); await p.waitForTimeout(1200); w = await where(); R('プレイ ‹ → 章かホーム', /level|home/.test(w), w);
    if (/level/.test(w)) { await tap('#lvBack'); await p.waitForTimeout(1200); w = await where(); R('章 ‹ → ホーム', /home/.test(w), w); }
    // 一覧 → 章 → 面 → ‹ → ‹ → 戻る
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(800); await tap('#lvGrid .lv'); await p.waitForTimeout(1000); await tap('#stGrid .stt'); await p.waitForTimeout(1500);
    await tap('#pBack'); await p.waitForTimeout(1200); w = await where(); R('一覧→章→面 ‹ → 章', /level/.test(w), w);
    await tap('#lvBack'); await p.waitForTimeout(1200); w = await where(); R('章 ‹ → ステージ一覧', /home:stages/.test(w), w);
    await back(); await p.waitForTimeout(1200); w = await where(); R('ステージ一覧 戻る → ホーム', /home:daily/.test(w), w);
    // タブを何度か替えたあと戻る
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600); await tap('#tabs button[data-t="ta"]'); await p.waitForTimeout(600); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600);
    await back(); await p.waitForTimeout(1200); w = await where(); R('タブを替えたあと戻る → ホーム', /home:daily/.test(w), w);
    // ステージ一覧を開いたまま読み込み直す（保存したタブで開く）→ 戻る → ホーム
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600);
    await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1500);
    w = await where(); R('読み込み直し → ステージ一覧のまま', /home:stages/.test(w), w);
    await back(); await p.waitForTimeout(1200); w = await where(); R('読み込み直したステージ一覧 戻る → ホーム', /home:daily/.test(w), w);
    await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600); await back(); await p.waitForTimeout(1200); w = await where(); R('…もう一度一覧 → 戻る → ホーム', /home:daily/.test(w), w);
    // ステージ一覧を開いたまま一度出て、ポータルから開き直す（保存したタブで開く）→ 戻る → ホーム（ゲームの外へ出ない）
    await start(); await tap('#tabs button[data-t="stages"]'); await p.waitForTimeout(600); await start();
    w = await where(); R('開き直し → ステージ一覧のまま', /home:stages/.test(w), w);
    await back(); await p.waitForTimeout(1200); w = await where(); R('開き直したステージ一覧 戻る → ホーム', /home:daily/.test(w), w);
    if (errs.length) R('JSエラー', false, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  console.log('NG:', res.filter(x => / NG /.test(x)).length, '/', res.length);
  await b.close(); if (srv) srv.close();
})();
