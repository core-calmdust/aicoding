/* ひと通り開けるかの確認（2026-12-01）: ポータル（atlas/）と主なゲームのページをヘッドレスの Chrome で開き、
   ページのエラー（捕まらなかった例外）が出ないこと、ポータルのゲーム一覧が並ぶことを見る。
   使い方: サイトのルートを http で出してから  node tools/smoke.mjs http://localhost:8000/
   要るもの: puppeteer-core と Chrome（CHROME=実行ファイル。GitHub の ubuntu-latest には google-chrome がある）。
   外のサイト（Google Fonts の残り・Firebase など）への通信は止めて見る（CI では届かない・遅いことがあるため）。 */
import puppeteer from 'puppeteer-core';
const ROOT = (process.argv[2] || 'http://localhost:8000/').replace(/\/?$/, '/');
const PAGES = ['', 'atlas/', 'atlas/#games', 'atlas/#museum', 'board/shogi/', 'board/chess/', 'board/reversi/', 'board/go/', 'puzzle/sudoku/', 'card/riichi/', 'puzzle/zeroone/'];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const host = new URL(ROOT).host;
let fail = 0;
for (const pg of PAGES) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  await p.setRequestInterception(true);
  p.on('request', r => { const u = new URL(r.url()); if (u.host === host || /^(data|blob):/.test(r.url())) r.continue(); else r.abort(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 300)));
  try {
    await p.goto(ROOT + pg, { waitUntil: 'load', timeout: 90000 });
    await new Promise(r => setTimeout(r, 4000));
    if (pg.startsWith('atlas/')) {
      const n = await p.evaluate(() => document.querySelectorAll('#iconGrid .ic[data-g], #allGames [data-g]').length);
      if (pg === 'atlas/' && n < 10) errs.push(`ゲーム一覧が ${n} 件しか出ていない`);
    }
  } catch (e) { errs.push('開けない: ' + e.message); }
  if (errs.length) { fail++; console.log(`::error::${pg || '/'}: ${errs.join(' | ')}`); } else console.log(`ok  ${pg || '/'}`);
  await p.close();
}
// (2026-12-04) ウィンドウを離れている間（フォーカスなし・凍結→復帰）にポータルが描き直されても、画面の絵が空のまま残らないこと。
// shared/focusgate.js が requestAnimationFrame と performance.now() を止めている間も、atlas/vis.js の遅延画像は読み込まれる。
{
  const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await p.setRequestInterception(true);
  p.on('request', r => { const u = new URL(r.url()); if (u.host === host || /^(data|blob):/.test(r.url())) r.continue(); else r.abort(); });
  const errs = [];
  try {
    await p.goto(ROOT + 'atlas/#home', { waitUntil: 'load', timeout: 90000 });
    await new Promise(r => setTimeout(r, 4000));
    const cdp = await p.target().createCDPSession();
    await p.evaluate(() => { Document.prototype.hasFocus = function () { return false; }; dispatchEvent(new Event('blur')); });
    await new Promise(r => setTimeout(r, 800));
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await new Promise(r => setTimeout(r, 1000)); await cdp.send('Page.setWebLifecycleState', { state: 'active' });
    // the home redrawn while the window is behind (as a cloud sync does), and a new lazy picture put on the screen
    await p.evaluate(() => { localStorage.setItem('smoke-refocus', String(Date.now())); dispatchEvent(new Event('atlas-synced'));
      const i = document.createElement('img'); i.id = 'smokeLz'; i.loading = 'lazy'; i.alt = ''; i.width = 40; i.height = 40; i.src = '../images/atlas/reversi.webp?smoke=' + Date.now();
      i.style.cssText = 'position:fixed;left:10px;top:120px;z-index:9'; document.body.appendChild(i); });
    await new Promise(r => setTimeout(r, 4000));
    const r = await p.evaluate(() => { const i = document.getElementById('smokeLz'); const frozen = !!(window.__focusGate && __focusGate.frozen);
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < innerHeight; };
      const blank = [...document.querySelectorAll('#pg-home img')].filter(vis).filter(e => !(e.complete && e.naturalWidth)).map(e => e.className || e.parentElement.className);
      return { frozen, lz: !!(i && i.complete && i.naturalWidth), blank }; });
    if (!r.frozen) errs.push('フォーカスを外した状態にできなかった（テストの前提）');
    if (!r.lz) errs.push('フォーカスがないあいだに置いた遅延画像が読み込まれない');
    if (r.blank.length) errs.push('画面の絵が空のまま: ' + r.blank.slice(0, 5).join(', '));
  } catch (e) { errs.push('確認できない: ' + e.message); }
  if (errs.length) { fail++; console.log(`::error::atlas/（フォーカスなしで描き直し）: ${errs.join(' | ')}`); } else console.log('ok  atlas/（フォーカスなしで描き直し）');
  await p.close();
}
// (2026-12-11) ゼロイチならべ: ステージ・今日の問題・変わり種を開き、答えを置くとクリアのカードが出ること（PC とスマホの大きさ）。
for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const p = await b.newPage(); await p.setViewport(vp);
  await p.setRequestInterception(true);
  p.on('request', r => { const u = new URL(r.url()); if (u.host === host || /^(data|blob):/.test(r.url())) r.continue(); else r.abort(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 300)));
  const tag = vp.isMobile ? 'スマホ' : 'PC';
  try {
    await p.goto(ROOT + 'puzzle/zeroone/', { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(() => document.body.classList.contains('ready') && window.ZeroApp, { timeout: 30000 });
    const solve = async what => {
      await p.waitForFunction(() => { const A = ZeroApp; return A.G && A.board && A.board.puzzle && A.board.puzzle === A.G.bp && !A.G.done; }, { timeout: 20000 }).catch(() => {});
      await new Promise(r => setTimeout(r, 800));
      const r = await p.evaluate(() => { const A = ZeroApp, B = A.board, P = B && B.puzzle; if (!P) return 'no board';
        const c = A.E.countSolutions(P, 1, 2000000); if (!c.sol) return 'no answer';
        for (let i = 0; i < P.N; i++) if (B.state.v[i] < 0) B.set(i, c.sol[i]); return ''; });
      if (r) { errs.push(what + ': ' + r); return; }
      // (the card goes on to the next stage by itself 3 s after a ★3 clear, so it is looked for while it shows)
      const ok = await p.waitForFunction(() => { const o = document.getElementById('clearOv'); return !!(ZeroApp.G && ZeroApp.G.done && o && !o.hidden && o.offsetHeight); }, { timeout: 8000, polling: 100 }).then(() => true, () => false);
      if (!ok) errs.push(what + ': クリアのカードが出ない');
      await p.evaluate(() => { ZeroApp.closeClear(); ZeroApp.show('home'); });
    };
    await p.evaluate(() => ZeroApp.play(0, 0)); await solve('LEVEL 1-1');
    await p.evaluate(() => ZeroApp.play(20, 7)); await solve('LEVEL 21-8');
    await p.evaluate(() => ZeroApp.playDaily('m')); await solve('今日の問題 ふつう');
    for (const k of ['eq', 'bx', 'rg', 'mix']) { await p.evaluate(k => ZeroApp.playVar(k, 0), k); await solve('変わり種 ' + k); }
  } catch (e) { errs.push('確認できない: ' + e.message); }
  if (errs.length) { fail++; console.log(`::error::zeroone/（${tag}）: ${errs.join(' | ')}`); } else console.log(`ok  puzzle/zeroone/（${tag}：クリアまで）`);
  await p.close();
}
await b.close();
process.exit(fail ? 1 : 0);
