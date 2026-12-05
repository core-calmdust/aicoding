// iPhone 相当（390×844・DPR3・タッチ）で、ボットの判断を「実際のタップ」に置き換えて1階を最後まで遊ぶ。
// node tools/play.js [シード] [出力先フォルダ]
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const SEED = +process.argv[2] || 12345, OUT = process.argv[3] || '/tmp/abyss-play';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  let ok = false;
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'ja-JP' });
    const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
    await p.goto((process.env.BASE || 'http://localhost:8737/') + 'abyss/'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aicoding-lang', 'ja'); }); await p.reload(); await p.waitForTimeout(700);
    const shot = async n => p.screenshot({ path: `${OUT}/${n}.png` });
    await shot('00-title');
    const tapSel = async sel => { const el = await p.$(sel); if (!el) throw new Error('なし: ' + sel); await el.scrollIntoViewIfNeeded().catch(() => {}); const bb = await el.boundingBox(); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(120); };
    // 新しい冒険（シードを固定するため、ボタンのあとで差し替える）
    await tapSel('#tMenu [data-o="new"]'); await p.waitForTimeout(1200);
    await p.evaluate(s => { const A = ScrawlApp; A.S = ScrawlEngine.newRun(s, 'normal'); ScrawlEngine.roll(A.S); A.enterPlay(false); }, SEED); await p.waitForTimeout(600);
    await shot('01-start');
    const cellPt = (x, y) => p.evaluate(([x, y]) => { const svg = document.getElementById('sheet'); const m = svg.getScreenCTM(); const pt = svg.createSVGPoint(); pt.x = 18 + x * 34 + 17; pt.y = 82 + y * 34 + 17; const q = pt.matrixTransform(m); return [q.x, q.y]; }, [x, y]);
    const tapCell = async (x, y) => { const [cx, cy] = await cellPt(x, y); await p.touchscreen.tap(cx, cy); await p.waitForTimeout(150); };
    const shots = new Set(); let steps = 0, lastSig = '', same = 0;
    while (steps++ < 900) {
      await p.waitForFunction(() => !ScrawlApp.busy || ScrawlApp.modal, null, { timeout: 15000 }); await p.waitForTimeout(80);
      const st = await p.evaluate(() => { const S = ScrawlApp.S; return { over: S && S.over, modal: ScrawlApp.modal, pending: S && S.pending && S.pending.type, a: S && !S.pending && !S.over ? ScrawlAI.step(S, 'smart') : null, pa: S && S.pending ? ScrawlAI.pending(S, 'smart') : null, turn: S && S.turn }; });
      if (st.over && st.modal) { await p.waitForTimeout(500); await shot('99-result'); ok = true; break; }
      if (st.modal) {
        const has = async s => !!(await p.$('#mbox ' + s));
        if (await has('[data-r="1"]')) { await tapSel('#mbox [data-r="1"]'); continue; }
        if (st.pending && !shots.has(st.pending)) { shots.add(st.pending); await p.waitForTimeout(600); await shot('10-' + st.pending); }
        const pa = st.pa;
        if (pa) {
          if (pa.a === 'shop') { if (pa.op === 'buy') await tapSel(`#mbox [data-b="${pa.id}"]`); else if (pa.op === 'sell') await tapSel(`#mbox [data-s="${pa.i}"]`); else await tapSel('#mbox [data-o="close"]'); continue; }
          const sel = `[data-o="${pa.op}"]`;
          if (await has(sel)) { await tapSel('#mbox ' + sel); await p.waitForTimeout(450); continue; }
        }
        if (await has('[data-x]')) { await tapSel('#mbox [data-x]'); continue; }
        if (await has('[data-c]')) { if (!shots.has('foe')) { shots.add('foe'); await shot('11-foe'); } await tapSel('#mbox [data-c]'); continue; }
        if (await has('[data-o="close"]')) { await tapSel('#mbox [data-o="close"]'); continue; }
        if (await has('[data-o="title"]')) { await shot('99-result'); ok = true; break; }
        console.log('MODAL', st.pending, JSON.stringify(st.pa), (await p.evaluate(() => document.getElementById('mbox').innerText)).slice(0, 300)); await shot('97-modal'); throw new Error('ダイアログの扱いが分からない');
      }
      const a = st.a;
      const sig = JSON.stringify([st.turn, a]); if (sig === lastSig) { if (++same > 3) { console.log('進まない', sig); await shot('98-stuck'); break; } } else { same = 0; lastSig = sig; }
      if (steps % 10 === 0) console.log('step', steps, 'turn', st.turn, JSON.stringify(a));
      if (!a) { await tapSel('#endT'); await p.waitForTimeout(250); if (await p.$('#mbox [data-r="1"]')) await tapSel('#mbox [data-r="1"]'); await p.waitForTimeout(900); continue; }
      if (a.a === 'drink') { await tapSel('#bBag'); await tapSel(`#mbox [data-d="${a.i}"]`); await p.waitForTimeout(500); continue; }
      for (const i of a.dice) await tapSel(`#dice .die[data-i="${i}"]`);
      // 盤の対象をタップ（候補が複数ならメニューから）、対象がない行動は丸いボタン
      const plan = await p.evaluate(a => {
        const tg = ScrawlApp.targets(), S = ScrawlApp.S;
        const self = ['guard', 'sentinel'].includes(a.a) || (a.a === 'sym' && !a.tid);
        if (self) { const k = tg.self.findIndex(o => o.a === a.a); return { chip: k }; }
        let cell = null, idx = -1;
        if (a.a === 'move') cell = [a.x, a.y];
        else if (a.tid) { const f = S.foes.find(f => f.id === a.tid); cell = [f.x, f.y]; }
        else if (a.a === 'sweep') { const f = ScrawlEngine.adjFoes(S)[0]; cell = [f.x, f.y]; }
        else if (a.a === 'search') { const sc = ScrawlEngine.adjScratch(S)[0]; cell = sc || [S.x, S.y]; }
        else if (a.a === 'breach') { for (const k in tg.cells) if (tg.cells[k].some(o => o.a === 'breach')) cell = k.split(',').map(Number); }
        const list = (cell[0] === S.x && cell[1] === S.y) ? tg.self : (tg.cells[cell.join(',')] || []);
        idx = list.findIndex(o => o.a === a.a && (!a.tid || o.tid === a.tid));
        return { cell, idx, n: list.length };
      }, a);
      if (plan.chip != null) { if (plan.chip < 0) { await tapSel('#acts [data-k="x"]'); await tapSel('#endT'); continue; } await tapSel(`#acts [data-k="${plan.chip}"]`); }
      else {
        if (a.a === 'move' && !shots.has('plan')) { shots.add('plan'); await shot('05-range'); }
        await tapCell(...plan.cell);
        if (plan.n > 1) { await p.waitForTimeout(150); if (await p.$('#pop')) await tapSel(`#pop [data-i="${plan.idx}"]`); }
      }
      await p.waitForTimeout(700);
      const S = await p.evaluate(() => ({ secs: ScrawlApp.S.secs.filter(s => s.open).length, foes: ScrawlEngine.adjFoes(ScrawlApp.S).length, torch: ScrawlApp.S.torch, shadow: !!ScrawlApp.S.shadow }));
      if (S.secs >= 2 && !shots.has('sec2')) { shots.add('sec2'); await shot('06-unfold'); }
      if (S.foes && !shots.has('fight')) { shots.add('fight'); await shot('07-fight'); }
      if (S.secs >= 4 && !shots.has('sec4')) { shots.add('sec4'); await shot('08-allopen'); }
      if (S.shadow && !shots.has('shadow')) { shots.add('shadow'); await shot('09-shadow'); }
    }
    const fin = await p.evaluate(() => ({ over: ScrawlApp.S && ScrawlApp.S.over, turn: ScrawlApp.S && ScrawlApp.S.turn }));
    console.log(JSON.stringify(fin), 'steps', steps, errs.length ? 'ERR ' + errs.join(' | ') : 'エラーなし');
    // 結果画面からホームへ戻れるか（ヘッダーのホームはリンク）
    console.log('ホームのリンク:', await p.evaluate(() => document.getElementById('bHome').getAttribute('href')));
  } finally { await b.close(); }
  process.exit(ok ? 0 : 1);
})();
