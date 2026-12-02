#!/usr/bin/env node
/* ひとふでライン — the 変わり種 by touch (playwright + Chrome, phone 390×844): for every rule, a few puzzles of its set are traced with
   touch events along a solution (a warp: the finger lifts and presses again at the twin; ふたふで: the finger lifts and presses the
   next stroke's point). After every step the drawn path must be exactly the steps meant so far, and the puzzle must end cleared.
   node hitofude/tools/vfeel.js [baseURL] [--n 6] */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const N = +(args[args.indexOf('--n') + 1] || 0) || 6;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: .5, id: 1 }] });
  await p.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hitofude', JSON.stringify({ gift: 1, migSeen: 1, vseen: { ord: 1, two: 1, mir: 1, warp: 1, gate: 1, str: 1, hid: 1, time: 1 }, login: { last: '2099-01-01' } })); });
  await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  const sets = await p.evaluate(() => fetch('variants.json').then(r => r.json()).then(j => j.sets.map(s => [s.k, s.s.length])));
  let steps = 0, bad = [], cleared = 0, tried = 0;
  for (const [k, n] of sets) {
    for (let j = 0; j < N; j++) {
      const s = Math.floor(j * (n - 1) / Math.max(1, N - 1));
      await p.evaluate(() => { const m = document.getElementById('mw'); m.hidden = true; m.classList.remove('on'); });
      await p.evaluate(([k, s]) => HitoApp.playVar(k, s), [k, s]);
      await p.waitForTimeout(500);
      const plan = await p.evaluate(() => {
        const B = HitoApp.board, P = B.puzzle, HE = HitofudeEngine, r = HE.solve(P); if (!r) return null;
        const cv = document.getElementById('board').getBoundingClientRect(), pg = q => [cv.left + q[0], cv.top + q[1]];
        const st = HE.newState(P); HE.startAt(P, st, r.start);
        const out = [];
        for (const m of r.path) {
          if (m.lift != null) { out.push({ press: B.nodeXY(m.lift), lift: true }); HE.lift(P, st, m.lift); continue; }
          const head = st.head; HE.take(P, st, m.e); const mm = st.path[st.path.length - 1];
          out.push({ pts: B.lanePts(m.e, m.from).map(pg), e: m.e });
          if (mm.at !== mm.to) out.push({ press: B.nodeXY(mm.at), warp: true });
        }
        return { start: B.nodeXY(r.start), steps: out, want: r.path.filter(m => m.lift == null).map(m => m.e) };
      });
      tried++;
      if (!plan) { bad.push(`${k}-${s + 1}: no plan`); continue; }
      await touch('touchStart', ...plan.start);
      let ok = true, done = 0;
      for (const st of plan.steps) {
        if (st.press) { await touch('touchEnd', 0, 0); await p.waitForTimeout(40); await touch('touchStart', ...st.press); await p.waitForTimeout(30); continue; }
        const pts = st.pts;
        for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), nn = Math.max(1, Math.ceil(L / 9)); for (let q = 1; q <= nn; q++) await touch('touchMove', x0 + (x1 - x0) * q / nn, y0 + (y1 - y0) * q / nn); }
        done++; steps++;
        const got = await p.evaluate(() => HitoApp.board.state.path.map(m => m.e));
        const want = plan.want.slice(0, done);
        if (got.length !== want.length || got.some((e, i) => e !== want[i])) { ok = false; bad.push(`${k}-${s + 1}: step ${done} got [${got.join(',')}] want [${want.join(',')}]`); break; }
      }
      await touch('touchEnd', 0, 0);
      if (ok) { await p.waitForTimeout(200); if (await p.evaluate(() => HitoApp.board.cleared)) cleared++; else bad.push(`${k}-${s + 1}: not cleared`); }
      await p.evaluate(() => { const c = document.getElementById('clearOv'); if (c && !c.hidden && window.HitoApp.closeClear) HitoApp.closeClear(); });
      await p.waitForTimeout(150);
    }
  }
  console.log(JSON.stringify({ puzzles: tried, steps, cleared, errors: errs, bad }, null, 1));
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})();
