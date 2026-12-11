#!/usr/bin/env node
/* ひとふでライン — the touch test (playwright + Chrome): plays real stages with touch events on a phone-sized page and checks
   the input judgement and the frame times.
     node hitofude/tools/feel.js [baseURL] [--n 40] [--shots dir]
   baseURL: a local server of the repository root (default http://localhost:8765/). Playwright is taken from the global
   node_modules (npm root -g).
   For each stage: the solver's answer is traced with a human-like hand — wobble across the line (±30 % of the snap radius),
   uneven speed, now and then a fast flick (40 px steps), an overshoot past a point — and after every line the drawn path must
   be exactly the lines meant so far (a misjudgement: a line too many, a wrong line, a missed one). Every 5th stage also
   drags back over the last line (it must rewind exactly one) and draws it again. Reports: misjudgements, cleared stages,
   frame intervals while drawing (p50 / p95 / worst), input → frame latency. --shots writes a strip of frames of one stage. */
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://localhost:8765/').replace(/\/?$/, '/');
const N = +(args[args.indexOf('--n') + 1] || 0) || 40, SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const W = +(process.env.FEEL_W || 390), H = +(process.env.FEEL_H || 844);
// --mode human (default) | cut (corners cut 70 % of the snap radius inside the turn) | jitter (±50 % wobble) | flick (60 px steps, no pauses)
//        | lift (lift the finger every 3rd line and press again a little off the pen) | offstart (first press 60 % of the start radius off the point)
const MODE = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : 'human';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: .5, id: 1 }] });
  await p.goto(base + 'hitofude/?nofreeze', { waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  const total = await p.evaluate(() => fetch('stages.json').then(r => r.json()).then(j => j.levels.map(l => l.s.length)));
  const picks = []; let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  // a spread over all levels, the first stage of each rule level included
  if (process.env.ONLY) process.env.ONLY.split(',').forEach(x => picks.push(x.split('-').map(Number)));
  else for (let i = 0; i < N; i++) { const l = i < 24 ? i : Math.floor(rnd() * 24), s = i < 24 ? (i % 2 ? total[l] - 1 : 0) : Math.floor(rnd() * total[l]); picks.push([l + 1, s + 1]); }
  let mis = 0, missed = 0, cleared = 0, lines = 0, backs = 0, backOk = 0; const fr = [], lat = [], hl = []; const bad = [];
  for (let k = 0; k < picks.length; k++) {
    const [l, s] = picks[k];
    await p.evaluate(([l, s]) => { document.getElementById('mw').hidden = true; HitoApp.play(l - 1, s - 1); }, [l, s]);
    await p.waitForTimeout(450);
    await p.evaluate(() => { const m = document.getElementById('mw'); if (!m.hidden) document.querySelector('#rcOk') && document.querySelector('#rcOk').click(); HitoApp.board.clearStats(); });
    await p.waitForTimeout(150);
    // the answer and the points on screen (curves sampled)
    const plan = await p.evaluate(() => {
      const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P); if (!r) return null;
      const xy = i => B.nodeXY(i), M = B.metrics;
      const seg = m => { const E = P.edges[m.e], a = xy(m.from), c = xy(m.to); if (!E.q) return [a, c]; const q = HitoApp.board.nodeXY(0); const cv = document.getElementById('board').getBoundingClientRect();
        // the control point on screen: map figure → screen through two known points
        const n0 = P.nodes[E.a], n1 = P.nodes[E.b], s0 = xy(E.a), s1 = xy(E.b); const sx = (s1[0] - s0[0]) / ((n1[0] - n0[0]) || 1e-9), sy = (s1[1] - s0[1]) / ((n1[1] - n0[1]) || 1e-9);
        let k = isFinite(sx) && Math.abs(n1[0] - n0[0]) > 1 ? sx : sy; const qx = s0[0] + (E.q[0] - n0[0]) * k, qy = s0[1] + (E.q[1] - n0[1]) * k; const out = []; for (let i = 0; i <= 16; i++) { const t = i / 16, f = m.from === E.a ? t : 1 - t; out.push([(1 - f) * (1 - f) * s0[0] + 2 * f * (1 - f) * qx + f * f * s1[0], (1 - f) * (1 - f) * s0[1] + 2 * f * (1 - f) * qy + f * f * s1[1]]); } return out; };
      return { start: xy(r.start), segs: r.path.map(seg), ids: r.path.map(m => m.e), snap: M.SNAP, startR: M.START_R };
    });
    if (!plan) { bad.push(`${l}-${s}: no solution`); continue; }
    const wob = plan.snap * (MODE === 'jitter' ? .5 : .3);
    if (MODE === 'cut') for (let i = 0; i < plan.segs.length - 1; i++) { const A = plan.segs[i], B = plan.segs[i + 1], b = A[A.length - 1], a = A[A.length - 2], c = B[1], ul = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, vl = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      let dx = (c[0] - b[0]) / vl - (b[0] - a[0]) / ul, dy = (c[1] - b[1]) / vl - (b[1] - a[1]) / ul; const dl = Math.hypot(dx, dy); if (dl < .3) continue; const q = [b[0] + dx / dl * plan.snap * .7, b[1] + dy / dl * plan.snap * .7]; A[A.length - 1] = q; B[0] = q; }
    let sx = plan.start[0], sy = plan.start[1]; if (MODE === 'offstart') { const a = rnd() * 6.283; sx += Math.cos(a) * plan.startR * .6; sy += Math.sin(a) * plan.startR * .6; }
    await touch('touchStart', sx, sy);
    let ok = true;
    for (let i = 0; i < plan.segs.length; i++) {
      const pts = plan.segs[i], flick = MODE === 'flick' || rnd() < .15, step = MODE === 'flick' ? 60 : flick ? 40 : 6 + rnd() * 8;
      for (let j = 1; j < pts.length; j++) {
        const [x0, y0] = pts[j - 1], [x1, y1] = pts[j], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / step)), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1);
        for (let q = 1; q <= n; q++) { const f = q / n, wv = Math.sin(f * Math.PI) * wob * (rnd() * 2 - 1); await touch('touchMove', x0 + (x1 - x0) * f + nx * wv, y0 + (y1 - y0) * f + ny * wv); if (!flick && rnd() < .5) await p.waitForTimeout(8); }
      }
      // overshoot a little past the point now and then (a real finger does)
      if (rnd() < .2 && i < plan.segs.length - 1) { const a = pts[pts.length - 2], c = pts[pts.length - 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; await touch('touchMove', c[0] + (c[0] - a[0]) / L * plan.snap * .5, c[1] + (c[1] - a[1]) / L * plan.snap * .5); await touch('touchMove', c[0], c[1]); }
      const got = await p.evaluate(() => HitoApp.board.state.path.map(m => m.e));
      lines++;
      const want = plan.ids.slice(0, i + 1);
      if (got.length !== want.length || got.some((e, j) => e !== want[j])) { const prefix = got.length < want.length && got.every((e, j) => e === want[j]); if (prefix) missed++; else mis++; ok = false; bad.push(`${l}-${s} line ${i + 1} ${prefix ? 'missed' : 'WRONG'}: want ${want.slice(-3)} got ${got.slice(-3)}`); break; }
      if (MODE === 'lift' && i % 3 === 2 && i < plan.segs.length - 1) { await touch('touchEnd', 0, 0); await p.waitForTimeout(60); const e = pts[pts.length - 1], a = rnd() * 6.283; await touch('touchStart', e[0] + Math.cos(a) * plan.startR * .4, e[1] + Math.sin(a) * plan.startR * .4); }
      // rewind test: back over the last line, then again forward
      if (k % 5 === 0 && i === 1 && plan.segs.length > 3 && plan.ids[0] !== plan.ids[1] && await p.evaluate(e => HitoApp.board.puzzle.edges[e].cnt === 1, plan.ids[1])) {
        backs++;
        const rv = pts.slice().reverse(); for (let j = 1; j < rv.length; j++) { const [x0, y0] = rv[j - 1], [x1, y1] = rv[j], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9)); for (let q = 1; q <= n; q++) await touch('touchMove', x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n); }
        const g2 = await p.evaluate(() => HitoApp.board.state.path.length); if (g2 === i) backOk++; else bad.push(`${l}-${s}: rewind left ${g2} lines (want ${i})`);
        for (let j = 1; j < pts.length; j++) { const [x0, y0] = pts[j - 1], [x1, y1] = pts[j], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9)); for (let q = 1; q <= n; q++) await touch('touchMove', x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n); }
      }
      if (SHOTS && k === 0 && (i % 2 === 0)) await p.screenshot({ path: path.join(SHOTS, `f${String(i).padStart(2, '0')}.png`) });
    }
    await touch('touchEnd', 0, 0);
    if (ok) { await p.waitForTimeout(150); if (await p.evaluate(() => HitoApp.board.cleared)) cleared++; else bad.push(`${l}-${s}: not cleared`); }
    if (SHOTS && k === 0) for (let f = 0; f < 6; f++) { await p.waitForTimeout(160); await p.screenshot({ path: path.join(SHOTS, `g${f}.png`) }); }
    const st = await p.evaluate(() => ({ f: HitoApp.board.frames(), l: HitoApp.board.latency(), h: HitoApp.board.handlerLatency() }));
    fr.push(...st.f); lat.push(...st.l); hl.push(...st.h);
    await p.waitForTimeout(2000); await p.evaluate(() => HitoApp.closeClear());
  }
  const q = (a, x) => { const s = a.slice().sort((u, v) => u - v); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * x))].toFixed(1) : null; };
  const out = { mode: MODE, stages: picks.length, lines, misjudged: mis, missed, cleared, rewinds: `${backOk}/${backs}`, frame: { p50: q(fr, .5), p95: q(fr, .95), worst: q(fr, 1) }, latency: { toFrame50: q(lat, .5), toFrame95: q(lat, .95), handler50: q(hl, .5), handler95: q(hl, .95) }, errors: errs.slice(0, 5), bad: bad.slice(0, 12) };
  console.log(JSON.stringify(out, null, 1));
  await b.close();
  process.exit(mis || missed || errs.length ? 1 : 0);
})();
