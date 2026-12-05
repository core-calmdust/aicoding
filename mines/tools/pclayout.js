/* はちみつスイーパー — PC の 左右／上下 自動レイアウトの計測（2026-12-05、quality-bar.md の揃い ±2px）。
   6 サイズ × いくつかの盤の形で、選んだ向き・両方の向きのマスの大きさ・実際のマス・帯と枠の端の差・帯の大きさが面で変わらないか・
   ヘッダーの下／innerHeight の内に収まるか・結果カードが画面の中央かを測る。
   node mines/tools/pclayout.js [shotdir] [prod] */
const { chromium } = require('playwright');
const SIZES = [[1920, 1080], [1440, 900], [1280, 1024], [1820, 1870], [1456, 1533], [1024, 768]];
const BOARDS = [['ch1-1', 'play(0,0)'], ['ch4-1', 'play(3,0)'], ['ch7-5', 'play(6,4)'], ['ch10-1', 'play(9,0)'], ['ch15-10', 'play(14,9)'], ['ch20-30', 'play(19,29)'], ['daily-h', "playDaily('h')"]];
(async () => {
  const srv = await require('./serve.js')(0), PROD = process.argv[3] === 'prod';
  const base = PROD ? 'https://core-calmdust.github.io/aicoding/mines/' : `http://localhost:${srv.address().port}/mines/?mock=1`, shots = process.argv[2] && process.argv[2] !== '_' ? process.argv[2] : null;
  const b = await chromium.launch(); const out = []; let ng = 0;
  const R = (n, ok, d) => { if (!ok) ng++; out.push(`${ok ? 'OK' : 'NG'} ${n}${d ? ' — ' + d : ''}`); };
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); MinesApp.DB.auto = false; Object.keys(MinesApp.DB.seenTech || {}); for (let k = 1; k < 9; k++) MinesApp.DB.seenTech[k] = 1; });
    const bands = { v: null, h: null };
    for (const [name, call] of BOARDS) {
      await p.evaluate(call => { eval('MinesApp.' + call); }, call);
      const ld = t => p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P, null, { timeout: t }).then(() => true, () => false);
      let okL = await ld(8000); if (!okL) { await p.waitForTimeout(3000); await p.evaluate(call => { eval('MinesApp.' + call); }, call); okL = await ld(30000); }   // the first call can come before the stages are loaded
      if (!okL) { R(`${w}×${h} ${name} 開けない`, false, await p.evaluate(() => document.body.dataset.screen + ' G:' + !!MinesApp.G)); continue; }
      await p.waitForTimeout(700);
      await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); }); await p.waitForTimeout(200);
      const m = await p.evaluate(() => {
        const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
        const B = MinesApp.board, P = B.puzzle, f = B.frame(), host = q('#pBoardWrap'), fr = { l: host.l + f.x, r: host.l + f.x + f.w, t: host.t + f.y, b: host.t + f.y + f.h };
        let i0 = 0; while (P.on && !P.on[i0]) i0++;
        return { lay: window.MinesPcLayout && MinesPcLayout(), cs: B.cellRect(i0).s, fr, pleft: q('#play .pleft'), pctl: q('#play .pctl'), top: q('#home .top'), vh: innerHeight, pv: document.body.classList.contains('pv'), shape: P.hex ? (P.g || 'c') + ' ' + P.w + '×' + P.h : 'sq ' + P.w + '×' + P.h };
      });
      const L = m.lay || {}, d = (a, b) => Math.round(Math.abs(a - b) * 10) / 10;
      const al = m.pv ? [d(m.pleft.l, m.fr.l), d(m.pleft.r, m.fr.r), d(m.pctl.l, m.fr.l), d(m.pctl.r, m.fr.r)] : [d(m.pleft.t, m.fr.t), d(m.pleft.b, m.fr.b), d(m.pctl.t, m.fr.t), d(m.pctl.b, m.fr.b)];
      const fit = Math.max(m.pleft.b, m.pctl.b, m.fr.b) <= m.vh + .5 && Math.min(m.pleft.t, m.pctl.t, m.fr.t) >= m.top.b - .5;
      const key = m.pv ? 'v' : 'h', sz = m.pv ? [Math.round(m.pleft.h), Math.round(m.pctl.h), Math.round(m.fr.r - m.fr.l), Math.round(m.fr.b - m.fr.t)] : [Math.round(m.pleft.w), Math.round(m.pctl.w), Math.round(m.fr.r - m.fr.l), Math.round(m.fr.b - m.fr.t)];
      const same = !bands[key] || bands[key].join() === sz.join(); if (!bands[key]) bands[key] = sz;
      R(`${w}×${h} ${name} (${m.shape})`, Math.max(...al) <= 2 && fit && same && Math.round(m.cs) >= Math.round(m.pv ? L.cV : L.cH) - 1 && (m.pv ? L.cV > L.cH : L.cV <= L.cH * 1.01 + .5),
        `${m.pv ? '上下' : '左右'}（左右なら ${L.cH}px・上下なら ${L.cV}px）実際 ${Math.round(m.cs)}px, 端の差 ${al.join('/')}px, 帯と枠 ${sz.join('×')}${same ? '' : ' ※面で変わった'}, 収まり ${fit}`);
      if (shots) await p.screenshot({ path: `${shots}/${w}x${h}-${name}.png` });
    }
    // result card centred
    await p.evaluate(() => { const B = MinesApp.board, P = B.puzzle, st = MinesApp.E.newState(P); let last = -1; for (let i = 0; i < P.N; i++) if (!P.mines[i] && (!P.on || P.on[i])) { if (last < 0 && i !== P.s) { last = i; continue; } st.open[i] = 1; st.opened++; } B.load(P, st); window.__l = last; });
    { const [x, y] = await p.evaluate(() => { const B = MinesApp.board, hh = document.getElementById('board').parentNode.getBoundingClientRect(), r = B.cellRect(window.__l); return [hh.left + r.x + r.s / 2, hh.top + r.y + r.s / 2]; }); await p.mouse.click(x, y); }
    await p.waitForSelector('#clearOv .cbox', { state: 'visible', timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1500);
    const cc = await p.evaluate(() => { const r = document.querySelector('#clearOv .cbox').getBoundingClientRect(), t = document.querySelector('#home .top').getBoundingClientRect(); return { dx: Math.round(r.left + r.width / 2 - innerWidth / 2), dy: Math.round(r.top + r.height / 2 - (t.bottom + innerHeight) / 2), b: r.bottom <= innerHeight }; });
    R(`${w}×${h} 結果カードが中央`, Math.abs(cc.dx) <= 2 && Math.abs(cc.dy) <= 24 && cc.b, `横 ${cc.dx}px・縦 ${cc.dy}px（ヘッダーの下の中央から）`);
    if (shots) await p.screenshot({ path: `${shots}/${w}x${h}-result.png` });
    if (errs.length) R(`${w}×${h} JSエラー`, false, errs.slice(0, 2).join(' / '));
    await c.close();
  }
  await b.close(); srv.close(); console.log(out.join('\n')); console.log('NG:', ng, '/', out.length);
})();
