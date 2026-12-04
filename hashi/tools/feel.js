#!/usr/bin/env node
/* 橋をかけろ — the touch and the mouse (node hashi/tools/feel.js [baseURL] [--n stages]).
   On a phone (390×844, touch) and a PC (1366×768, mouse) it solves stages by hand, every bridge by one of the ways a person lays it:
   a drag from island to island with the angle off by up to ±30° and the finger stopping short or going past, a short flick (just past
   the threshold), a drag that starts at the island's edge, two taps (island, then island), a tap on the water between them; now and
   then a wrong bridge laid and taken off again by a long press (phone) / right click (PC). After every gesture the board must hold
   exactly the bridges meant (a wrong count anywhere = a misread). The stage must end on the clear card. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8802/').replace(/\/?$/, '/');
const N = args.includes('--n') ? +args[args.indexOf('--n') + 1] : 4;
const STAGES = [[0, 6], [3, 10], [7, 20], [12, 30], [16, 12], [19, 40]].slice(0, N);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let gestures = 0, misreads = 0, cleared = 0; const log = [];
  for (const [w, h, mob] of [[390, 844, 1], [1366, 768, 0]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !!mob, hasTouch: !!mob });
    const p = await ctx.newPage(); p.on('pageerror', e => log.push('JS ' + e.message));
    await p.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hashi', JSON.stringify({ seenRule: { f: 1, l: 1, i: 1, c: 1, t: 1 }, gift: 1, auto: false, login: { last: new Date().toISOString().slice(0, 10), n: 1 } })); });
    await p.goto(base + 'hashi/', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    for (const [l, s] of STAGES) {
      await p.evaluate(([l, s]) => { HashiApp.closeClear(); HashiApp.play(l, s); }, [l, s]);
      await p.waitForFunction(() => HashiApp.board && HashiApp.G && HashiApp.board.puzzle === HashiApp.G.bp && HashiApp.board.state); await p.waitForTimeout(250);
      const info = await p.evaluate(() => { const B = HashiApp.board, P = B.puzzle, m = B.metrics; return { sol: Array.from(P.sol), E: P.edges.map(e => [e.a, e.b]), isl: P.I.map((_, k) => B.nodeXY(k)), r: m.r, cell: m.cell }; });
      const want = new Array(info.sol.length).fill(0);
      const state = () => p.evaluate(() => Array.from(HashiApp.board.state.br));
      const check = async (what) => { gestures++; await p.waitForTimeout(40); const st = await state(); if (st.join() !== want.join()) { misreads++; log.push(`${mob ? 'phone' : 'pc'} ${l + 1}-${s + 1} ${what}: board ${st.join('')} ≠ meant ${want.join('')}`); for (let i = 0; i < st.length; i++) want[i] = st[i]; } };
      const R = (() => { let x = (l * 31 + s * 7 + mob) | 1; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; })();
      const touchDrag = async (pts) => { if (mob) { const c = await p.$('#board'); const cdp = await ctx.newCDPSession(p);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
          for (const q of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q[0], y: q[1] }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); void c; }
        else { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(q[0], q[1]); await p.mouse.up(); } };
      const tap = async (x, y) => touchDrag([[x, y]]);
      const lay = async (e, how) => {
        const [a, bb] = info.E[e], A = info.isl[a], B = info.isl[bb], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        if (how === 'drag') { const ang = (R() - .5) * 1.0, f = .55 + R() * .7, c = Math.cos(ang), sn = Math.sin(ang), vx = ux * c - uy * sn, vy = ux * sn + uy * c, sx = A[0] + (R() - .5) * info.r, sy = A[1] + (R() - .5) * info.r;
          const pts = []; for (let i = 0; i <= 6; i++) pts.push([sx + vx * L * f * i / 6, sy + vy * L * f * i / 6]); await touchDrag(pts); }
        else if (how === 'flick') { const pts = [[A[0], A[1]]]; for (let i = 1; i <= 3; i++) pts.push([A[0] + ux * info.r * 1.1 * i / 3, A[1] + uy * info.r * 1.1 * i / 3]); await touchDrag(pts); }
        else if (how === 'edge') { const ex = A[0] - uy * info.r * .8, ey = A[1] + ux * info.r * .8, pts = []; for (let i = 0; i <= 5; i++) pts.push([ex + dx * i / 5, ey + dy * i / 5]); await touchDrag(pts); }
        else if (how === 'taps') { await tap(A[0], A[1]); await p.waitForTimeout(30); await tap(B[0], B[1]); }
        else { await tap(A[0] + dx * (.4 + R() * .2) + (R() - .5) * info.cell * .3 * -uy, A[1] + dy * (.4 + R() * .2) + (R() - .5) * info.cell * .3 * ux); }
      };
      const HOW = ['drag', 'drag', 'flick', 'edge', 'taps', 'water'];
      for (let e = 0; e < info.sol.length; e++) {
        // now and then a wrong bridge first (an edge the answer leaves empty), taken off by a long press / right click
        if (!info.sol[e] && R() < .25) {
          const [a, bb] = info.E[e]; const blocked = await p.evaluate(e => HashiEngine.blocker(HashiApp.board.puzzle, HashiApp.board.state, e) >= 0, e); if (blocked) continue;
          await lay(e, 'drag'); want[e] = 1; await check('wrong drag');
          const m = await p.evaluate(e => HashiApp.board.edgeXY(e), e);
          if (mob) { const cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: m[0], y: m[1] }] }); await p.waitForTimeout(650); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
          else await p.mouse.click(m[0], m[1], { button: 'right' });
          want[e] = 0; await check(mob ? 'long press' : 'right click'); void a; void bb;
        }
        for (let v = 1; v <= info.sol[e]; v++) { const how = HOW[Math.floor(R() * HOW.length)]; await lay(e, how); want[e] = v; await check(how); }
      }
      await p.waitForTimeout(1600);
      const ok = await p.evaluate(() => !document.getElementById('clearOv').hidden);
      if (ok) cleared++; else log.push(`${mob ? 'phone' : 'pc'} ${l + 1}-${s + 1}: no clear card`);
      process.stdout.write(`\r${mob ? 'phone' : 'pc'} ${l + 1}-${s + 1} done, gestures ${gestures}, misreads ${misreads}   `);
    }
    await ctx.close();
  }
  await b.close();
  console.log(`\nfeel: ${gestures} gestures, ${misreads} misreads, ${cleared}/${STAGES.length * 2} stages cleared`);
  log.slice(0, 40).forEach(x => console.log('  ' + x));
  process.exit(misreads || cleared < STAGES.length * 2 ? 1 : 0);
})();
