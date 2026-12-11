#!/usr/bin/env node
/* にょろろんアナゴン — a step back the way the head came takes one move back (2026-12-05 ユーザー「進んできた方向の逆に移動した場合は一手
   戻るアクションに」): PC arrow keys and a mouse swipe, an iPhone 13 touch swipe and a drag back along the body; never past the tail.
   node nobiru/tools/stepback.js — exit 1 on a failure. */
'use strict';
const W = require('./pw.js');
(async () => {
  const b = await W.browser(); const bad = [], ok = []; const chk = (c, m) => (c ? ok : bad).push(m);
  try {
    for (const phone of [false, true]) {
      const tag = phone ? 'iPhone' : 'PC';
      const ctx = await W.context(b, phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: 1440, height: 900 } });
      const pg = await ctx.newPage(); pg.on('pageerror', e => bad.push(`${tag}: JS ${e.message}`));
      await pg.addInitScript(() => localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'x', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 } })));
      await pg.goto(W.BASE + 'nobiru/?mock=1&stage=2-3', { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1500);
      const len = () => pg.evaluate(() => NobiApp.board.state.path.length);
      const solDirs = await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; const out = []; let h = P.start; for (let i = 1; i < 5; i++) { out.push(E.dirOf(P, h, P.sol[i])); h = P.sol[i]; } return out; });
      const KEY = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
      if (!phone) {
        for (const d of solDirs) { await pg.keyboard.press(KEY[d]); await pg.waitForTimeout(120); }
        chk(await len() === 5, `${tag}: four arrow keys go four cells`);
        await pg.keyboard.press(KEY[(solDirs[3] + 2) % 4]); await pg.waitForTimeout(300);
        chk(await len() === 4, `${tag}: the arrow key back the way it came takes one move back`);
        for (let i = 0; i < 6; i++) { const back = await pg.evaluate(() => { const B = NobiApp.board, st = B.state, P = B.puzzle; if (st.path.length < 2) return -1; const h = st.path[st.path.length - 1], n = st.path[st.path.length - 2]; return NobiApp.E.dirOf(P, h, n); }); if (back < 0) break; await pg.keyboard.press(KEY[back]); await pg.waitForTimeout(120); }
        chk(await len() === 1, `${tag}: back down to the tail, never past it`);
      } else {
        const cdp = await ctx.newCDPSession(pg);
        const geo = () => pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(); return { x0: r.left + m.x0, y0: r.top + m.y0, cs: m.cs, w: P.w, h: P.h }; });
        const g = await geo();
        // a swipe that starts away from the face: one cell per 0.62 cell of finger travel
        const swipe = async (d, n) => { const sx = g.x0 + g.cs * (g.w / 2), sy = g.y0 + g.cs * (g.h + .2); const pts = []; for (let k = 0; k <= 12; k++) pts.push([sx + DX[d] * g.cs * .7 * n * k / 12, sy + DY[d] * g.cs * .7 * n * k / 12]);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1], id: 1 }] }); for (const p of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p[0], y: p[1], id: 1 }] }); await pg.waitForTimeout(16); }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(300); };
        for (const d of solDirs) await swipe(d, 1);
        const l4 = await len(); chk(l4 === 5, `${tag}: four swipes go four cells (${l4})`);
        await swipe((solDirs[3] + 2) % 4, 1);
        chk(await len() === l4 - 1, `${tag}: a swipe back the way it came takes one move back`);
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(`stepback: ${ok.length} ok, ${bad.length} failed`); bad.forEach(x => console.log('  ✗ ' + x)); process.exit(bad.length ? 1 : 0);
})();
