// 画面の切り替えで前の画面が残らないか、結果ポップアップが画面中央か。PC と iPhone 相当。
// node abyss/tools/screens.js
const path = require('path'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
(async () => { const b = await chromium.launch(); let ng = 0; const ok = (c, m) => { console.log(c ? 'OK' : 'NG', m); if (!c) ng++; };
  try { for (const [w, h, m] of [[1600, 1000, 0], [390, 844, 1]]) {
    const tag = w + 'x' + h; const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: !!m, isMobile: !!m });
    await p.goto('http://localhost:8737/abyss/?nofreeze'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
    // 見えている画面と残りもの
    const state = () => p.evaluate(() => {
      const vis = el => { if (!el) return false; const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && !el.hidden && r.width > 0 && r.height > 0; };
      return { title: vis(document.getElementById('sTitle')), play: vis(document.getElementById('sPlay')), modal: vis(document.getElementById('modal')), coach: !!document.getElementById('coach'), ring: vis(document.getElementById('cring')), pop: !!document.getElementById('pop'), drag: !!document.querySelector('.die.drag'), toast: document.getElementById('toast').classList.contains('show') };
    });
    let s = await state(); ok(s.title && !s.play && !s.modal, `${tag} 起動：タイトルだけ`);
    await p.evaluate(() => ScrawlApp.startRun()); await p.waitForTimeout(1500); s = await state(); ok(!s.title && s.play, `${tag} 冒険：プレイ画面だけ（タイトルが残らない）`);
    await p.evaluate(() => { ScrawlApp.tapDie(0); }); await p.waitForTimeout(200);
    await p.evaluate(() => ScrawlApp.goBack()); await p.waitForTimeout(200); await p.evaluate(() => ScrawlApp.goBack()); await p.waitForTimeout(400);
    s = await state(); ok(s.title && !s.play && !s.pop && !s.modal, `${tag} 戻る2回：タイトルだけ（メニュー・選択が残らない）`);
    await p.evaluate(() => ScrawlApp.startTutorial()); await p.waitForTimeout(800); s = await state(); ok(s.play && s.coach, `${tag} チュートリアル開始`);
    await p.evaluate(() => ScrawlApp.goBack()); await p.waitForTimeout(400); s = await state(); ok(s.title && !s.coach && !s.ring, `${tag} チュートリアル中の戻る：付箋と輪が残らない`);
    // 結果ポップアップ
    await p.evaluate(() => { const S = ScrawlEngine.newRun(5, 'normal'); ScrawlEngine.roll(S); S.pending = null; ScrawlApp.S = S; ScrawlApp.enterPlay(false); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const S = ScrawlApp.S; S.over = 'dead'; S.score = 1; }); await p.evaluate(() => ScrawlApp.drawAll());
    await p.evaluate(() => window.__res = 1); await p.evaluate(() => { const S = ScrawlApp.S; S.over = null; S.hp = 1; S.torch = 0; S.shadow = { x: S.x, y: S.y, trail: [[S.x, S.y]] }; S.dice.forEach(d => d.used = 1); });
    await p.evaluate(() => ScrawlApp.endTurn()); await p.waitForTimeout(2600);
    const c = await p.evaluate(() => { const r = document.getElementById('mbox').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, innerWidth, innerHeight]; });
    ok(Math.abs(c[0] - c[2] / 2) < 8 && Math.abs(c[1] - (c[3] + 44) / 2) < c[3] * .08, `${tag} 結果ポップアップが画面中央 (${c.map(Math.round).join(',')})`);
    await p.screenshot({ path: `/tmp/abyss-result-${tag}.png` });
    await p.evaluate(() => document.querySelector('#mbox [data-o="title"]').click()); await p.waitForTimeout(500); s = await state(); ok(s.title && !s.play && !s.modal, `${tag} 結果→タイトル：結果とプレイ画面が残らない`);
    await p.close(); } } finally { await b.close(); } process.exit(ng ? 1 : 0); })();
