/* はちみつスイーパー — PC の 左右／上下 自動レイアウトの計測（2026-12-05、quality-bar.md の揃い ±2px）。
   6 サイズ × いくつかの盤の形で、選んだ向き・両方の向きのマスの大きさ・実際のマス・帯と枠の端の差・帯の大きさが面で変わらないか・
   ヘッダーの下／innerHeight の内に収まるか・結果カードが画面の中央かを測る。
   node mines/tools/pclayout.js [shotdir] [prod] */
const { chromium } = require('playwright');
const SIZES = [[1820, 1870], [1440, 900], [1920, 1080], [1456, 1533], [1024, 768], [1280, 1024]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE === w + 'x' + h);
const BOARDS = [['ch1-4', 'play(0,3)'], ['ch1-1', 'play(0,0)'], ['ch4-1', 'play(3,0)'], ['ch7-5', 'play(6,4)'], ['ch10-1', 'play(9,0)'], ['ch15-10', 'play(14,9)'], ['ch20-30', 'play(19,29)'], ['daily-h', "playDaily('h')"], ['classic-1-1', 'play(0,0)', 'classic'], ['classic-10-1', 'play(9,0)', 'classic'], ['classic-20-30', 'play(19,29)', 'classic']];
(async () => {
  const srv = await require('./serve.js')(0), PROD = process.argv[3] === 'prod';
  const base = PROD ? 'https://core-calmdust.github.io/aicoding/puzzle/mines/' : `http://localhost:${srv.address().port}/mines/?mock=1`, shots = process.argv[2] && process.argv[2] !== '_' ? process.argv[2] : null;
  const b = await chromium.launch(); const out = []; let ng = 0;
  const R = (n, ok, d) => { if (!ok) ng++; out.push(`${ok ? 'OK' : 'NG'} ${n}${d ? ' — ' + d : ''}`); };
  for (const [w, h] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base); await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await p.waitForTimeout(1000);
    await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); MinesApp.DB.auto = false; Object.keys(MinesApp.DB.seenTech || {}); for (let k = 1; k < 9; k++) MinesApp.DB.seenTech[k] = 1; });
    const bands = { v: null, h: null };
    for (const [name, call, set] of BOARDS) {
      await p.evaluate(set => { const k = set || 'hive'; if ((MinesApp.DB.set || 'hive') !== k) { MinesApp.show('home'); const b = document.querySelector(`.setsw button[data-set="${k}"]`); if (b) b.click(); } }, set); await p.waitForTimeout(300);
      await p.evaluate(call => { eval('MinesApp.' + call); }, call);
      const ld = t => p.waitForFunction(() => MinesApp.board && MinesApp.G && MinesApp.board.puzzle === MinesApp.G.P, null, { timeout: t }).then(() => true, () => false);
      let okL = await ld(8000); if (!okL) { await p.waitForTimeout(3000); await p.evaluate(call => { eval('MinesApp.' + call); }, call); okL = await ld(30000); }   // the first call can come before the stages are loaded
      if (!okL) { R(`${w}×${h} ${name} 開けない`, false, await p.evaluate(() => document.body.dataset.screen + ' G:' + !!MinesApp.G)); continue; }
      await p.waitForTimeout(700);
      await p.evaluate(() => { const x = document.getElementById('mX'); if (x && !document.getElementById('mw').hidden) x.click(); }); await p.waitForTimeout(200);
      await p.waitForFunction(() => !document.getElementById('play').getAnimations().length, null, { timeout: 5000 }).catch(() => {});   // the screen's entrance (10 px slide) has ended
      const m = await p.evaluate(() => {
        const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
        const B = MinesApp.board, P = B.puzzle, f = B.frame(), host = q('#pBoardWrap'), fr = { l: host.l + f.x, r: host.l + f.x + f.w, t: host.t + f.y, b: host.t + f.y + f.h };
        let i0 = 0; while (P.on && !P.on[i0]) i0++;
        const live = i => !P.on || P.on[i]; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (let i = 0; i < P.N; i++) { if (!live(i)) continue; const c = B.cellRect(i); bx0 = Math.min(bx0, c.x); by0 = Math.min(by0, c.y); bx1 = Math.max(bx1, c.x + c.s); by1 = Math.max(by1, c.y + c.s); }
        const use = Math.round((bx1 - bx0) * (by1 - by0) / (f.w * f.h) * 100), useW = Math.round((bx1 - bx0) / f.w * 100), useH = Math.round((by1 - by0) / f.h * 100);
        // the empty part of a band: from its last child to its bottom (less its padding)
        const empty = sel => { const e = document.querySelector(sel); if (!e || !e.getBoundingClientRect().height) return 0; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); let mb = r.top + parseFloat(cs.paddingTop); [...e.children].forEach(c => { const q = c.getBoundingClientRect(); if (q.height && getComputedStyle(c).display !== 'none') mb = Math.max(mb, q.bottom); }); return Math.max(0, Math.round(r.bottom - parseFloat(cs.paddingBottom) - mb)); };
        const emp = Math.max(empty('#play .pside'), empty('#play .pctl'), empty('#play .pleft'));
        const hb = document.querySelector('#home .top').getBoundingClientRect().bottom, win = Math.round((bx1 - bx0) * (by1 - by0) / (innerWidth * (innerHeight - hb)) * 100);   // the review's line: the comb ≥ 45% of the window under the header
        return { win, use, useW, useH, emp, lay: window.MinesPcLayout && MinesPcLayout(), cs: B.cellRect(i0).s, fr, pleft: q('#play .pleft'), pctl: q('#play .pctl'), top: q('#home .top'), vh: innerHeight, pv: document.body.classList.contains('pv'), shape: P.hex ? (P.g || 'c') + ' ' + P.w + '×' + P.h : 'sq ' + P.w + '×' + P.h };
      });
      const L = m.lay || {}, d = (a, b) => Math.round(Math.abs(a - b) * 10) / 10;
      const al = m.pv ? [d(m.pleft.l, m.fr.l), d(m.pleft.r, m.fr.r), d(m.pctl.l, m.fr.l), d(m.pctl.r, m.fr.r)] : [d(m.pleft.t, m.fr.t), d(m.pctl.t, m.fr.t)];   // 左右: the tops; 上下: the left and right edges
      const fit = Math.max(m.pleft.b, m.pctl.b, m.fr.b) <= m.vh + .5 && Math.min(m.pleft.t, m.pctl.t, m.fr.t) >= m.top.b - .5;
      const key = m.pv ? 'v' : 'h', sz = m.pv ? [Math.round(m.pleft.h), Math.round(m.pctl.h), Math.round(m.fr.r - m.fr.l), Math.round(m.fr.b - m.fr.t)] : [Math.round(m.pleft.w), Math.round(m.pctl.w), Math.round(m.fr.r - m.fr.l), Math.round(m.fr.b - m.fr.t)];
      
      const cs0 = (L.cH && L.cH.cs) || L.cH, csv = (L.cV && L.cV.cs) || L.cV;
      const okUse = Math.max(m.useW, m.useH) >= 85, okEmp = m.emp <= 24;
      R(`${w}×${h} ${name} (${m.shape})`, Math.max(...al) <= 2 && fit && okUse && okEmp && Math.round(m.cs) >= Math.round(m.pv ? csv : cs0) - 1 && (m.pv ? csv >= cs0 * .97 - .5 : csv <= cs0 * 1.01 + .5) && (h < w * .9 || m.win >= 45),
        `${m.pv ? '上下' : '左右'}（左右なら ${Math.round(cs0)}px・上下なら ${Math.round(csv)}px）実際 ${Math.round(m.cs)}px, 盤が窓に占める面積 ${m.win}%, 盤が枠を使う割合 面積 ${m.use}%（幅 ${m.useW}%・高さ ${m.useH}%）, 空っぽの帯 ${m.emp}px, 端の差 ${al.join('/')}px, 帯と枠 ${sz.join('×')}, 収まり ${fit}`);
      // the bands do not move between stages (左右: the columns' place; 上下: the column's left edge may follow the board's width, the top its height — reported)
      const pos = [Math.round(m.pleft.l), Math.round(m.pleft.t), Math.round(m.pctl.l), Math.round(m.pctl.t)];
      if (!bands[key]) bands[key] = pos; else if (!m.pv) R(`${w}×${h} ${name} 帯の位置が前の面と同じ（左右）`, bands[key].join() === pos.join(), `${bands[key].join(',')} → ${pos.join(',')}`);
      else out.push(`   （上下の帯の位置：最初の面 ${bands[key].join(',')} → ${pos.join(',')}）`);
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
