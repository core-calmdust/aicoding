#!/usr/bin/env node
/* のびのびニョロロン — the touch, measured. node nobiru/tools/feel.js [--n 30]
   On a phone (390×844, touch), for stages spread over all chapters: drag the answer from the head with a human hand (the finger
   wobbles across the cell up to ±30 %, overshoots corners, sometimes moves fast in long strokes), then the same by swiping
   from anywhere (relative steps), then tap a body cell (rewind to it) and drag back along the neck (shrink). After every step the
   body must be exactly the answer so far (a wrong cell = a misjudged step; a missing cell = a dropped step). Also the frame
   times while the body moves and the input handler's time. */
'use strict';
const W = require('./pw.js');
const N = +(process.argv[process.argv.indexOf('--n') + 1]) || 30;
(async () => {
  const b = await W.browser(); const ctx = await W.context(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-nobiru', JSON.stringify({ seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, name: 'feel', auto: false })); });
  await pg.goto(W.BASE + 'nobiru/?mock=1'); await pg.waitForFunction(() => document.body.classList.contains('ready'));
  const tot = { steps: 0, wrong: 0, miss: 0, swipeSteps: 0, swipeBad: 0, rew: 0, rewBad: 0, shrink: 0, shrinkBad: 0, frames: [], input: [] };
  const L = await pg.evaluate(() => NobiApp.G == null && window.fetch ? 0 : 0);
  for (let k = 0; k < N; k++) {
    const LV = await pg.evaluate(() => NobiApp.levels.map((L, i) => L.s.length ? i : -1).filter(i => i >= 0)); const l = LV[k % LV.length], s = Math.floor(k / LV.length) * 7 % 30;
    await pg.evaluate(([l, s]) => { const D = NobiApp.DB; D.cur = null; NobiApp.play(l, s); }, [l, s]);
    await pg.waitForTimeout(450);
    const r = await pg.evaluate(async seed => {
      A0: { NobiApp.SND.on = false; } const A = NobiApp, B = A.board, P = B.puzzle, E = A.E, sol = P.sol, cv = document.getElementById('board'), cr = cv.getBoundingClientRect();
      let rs = seed; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
      const xy = c => { const [x, y] = B.cellXY(c); return [cr.left + x, cr.top + y]; }, cs = B.metrics.cs;
      const ev = (t, X, Y) => { const t0 = performance.now(); cv.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: X, clientY: Y, bubbles: true, pointerType: 'touch', isPrimary: true })); return performance.now() - t0; };
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const out = { steps: 0, wrong: 0, miss: 0, input: [], swipeSteps: 0, swipeBad: 0, rew: 0, rewBad: 0, shrink: 0, shrinkBad: 0, frames: [] };
      const same = n => { const p = B.state.path; for (let i = 0; i < Math.min(n, p.length); i++) if (p[i] !== sol[i]) return false; return true; };
      // the work of each frame drawn while moving (CPU time; wall-clock frame gaps depend on the machine's load)
      window.__nobiStat = out.frames; let on = true;
      // 1. drag from the head along the answer, a wobbly finger
      let [x, y] = xy(sol[0]); out.input.push(ev('pointerdown', x, y));
      for (let i = 1; i < sol.length; i++) {
        if (P.warp[sol[i - 1]] === sol[i] && !E.isAdj(P, sol[i - 1], sol[i])) { // through a pipe: lift, press the far end's head, go on
          out.input.push(ev('pointerup', x, y)); [x, y] = xy(sol[i]); await wait(60); out.input.push(ev('pointerdown', x, y)); continue; }
        const [tx, ty] = xy(sol[i]), steps = rnd() < .25 ? 2 : 5;
        for (let q = 1; q <= steps; q++) { const f = q / steps, wob = (rnd() - .5) * .6 * cs; const ax = Math.abs(tx - x) > Math.abs(ty - y); out.input.push(ev('pointermove', x + (tx - x) * f + (ax ? 0 : wob), y + (ty - y) * f + (ax ? wob : 0))); }
        x = tx; y = ty; if (i % 6 === 0) await wait(20);
        out.steps++; const p = B.state.path;
        if (p.length < i + 1 || (P.warp[sol[i]] >= 0 && p.length < i + 2 && sol[i + 1] === P.warp[sol[i]] && false)) out.miss++;
        else if (!same(i + 1)) { out.wrong++; break; }
      }
      out.input.push(ev('pointerup', x, y)); await wait(300);
      const solved = E.solved(P, B.state);
      // 2. tap a body cell: the body comes back to it
      if (!solved) return Object.assign(out, { solved });
      B.reset(); await wait(250);
      const half = Math.floor(sol.length / 2);
      for (let i = 1; i < half; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], sol[i])); }
      await wait(250);
      const k2 = Math.max(1, Math.floor(half / 2)); if (!(P.warp[sol[k2 - 1]] === sol[k2])) { const [px, py] = xy(sol[k2 - 1]); ev('pointerdown', px, py); ev('pointerup', px, py); await wait(250); out.rew++; if (B.state.path.length !== k2) out.rewBad++; }
      // 3. drag back along the neck: shrink one cell at a time
      { let len = B.state.path.length; if (len > 3 && P.warp[B.state.path[len - 2]] !== B.state.path[len - 1]) { let [hx, hy] = xy(B.state.path[len - 1]); ev('pointerdown', hx, hy); const [nx, ny] = xy(B.state.path[len - 2]); for (let q = 1; q <= 4; q++) ev('pointermove', hx + (nx - hx) * q / 4, hy + (ny - hy) * q / 4); ev('pointerup', nx, ny); await wait(200); out.shrink++; if (B.state.path.length !== len - 1) out.shrinkBad++; } }
      // 4. swipes from anywhere (relative steps), a cell's length each
      B.reset(); await wait(250);
      let sx = cr.left + cr.width / 2, sy = cr.bottom - 10; ev('pointerdown', sx, sy);
      const th = cs * .68;
      for (let i = 1; i < Math.min(sol.length, 12); i++) { if (P.warp[sol[i - 1]] === sol[i] && !E.isAdj(P, sol[i - 1], sol[i])) break; const d = E.dirOf(P, B.state.path[B.state.path.length - 1], sol[i]); const dx = [0, 1, 0, -1][d] * th, dy = [-1, 0, 1, 0][d] * th; for (let q = 1; q <= 3; q++) ev('pointermove', sx + dx * q / 3, sy + dy * q / 3); sx += dx; sy += dy; out.swipeSteps++; const pipe = P.warp[sol[i]] === sol[i + 1] && !E.isAdj(P, sol[i], sol[i + 1]); if (pipe && same(i + 2) && B.state.path.length === i + 2) break; if (!same(i + 1) || B.state.path.length !== i + 1) { out.swipeBad++; if (!out.dbg) out.dbg = 'i' + i + ' len' + B.state.path.length + ' d' + d + ' path' + B.state.path.join(',') + ' sol' + sol.slice(0, i + 2).join(','); break; } }
      ev('pointerup', sx, sy);
      on = false;
      return Object.assign(out, { solved });
    }, 1234 + k);
    for (const kk of ['steps', 'wrong', 'miss', 'swipeSteps', 'swipeBad', 'rew', 'rewBad', 'shrink', 'shrinkBad']) tot[kk] += r[kk] || 0;
    tot.frames.push(...(r.frames || [])); tot.input.push(...(r.input || []));
    if (process.env.V) console.log('  done', l + 1, s + 1, r.dbg || ''); if (!r.solved || r.wrong) console.log(`  stage ${l + 1}-${s + 1}: solved ${r.solved} wrong ${r.wrong} miss ${r.miss}`);
  }
  const p95 = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length * .95)] || 0; };
  console.log(`feel: ${N} stages, ${tot.steps} dragged steps — wrong ${tot.wrong}, dropped ${tot.miss} (${(tot.miss / Math.max(1, tot.steps) * 100).toFixed(2)} %)`);
  console.log(`  swipe ${tot.swipeSteps} steps, wrong ${tot.swipeBad} · tap-rewind ${tot.rew}, wrong ${tot.rewBad} · shrink ${tot.shrink}, wrong ${tot.shrinkBad}`);
  console.log(`  frame work p95 ${p95(tot.frames).toFixed(1)} ms (${tot.frames.length} frames) · input p95 ${p95(tot.input).toFixed(2)} ms · page errors ${errs.length}`);
  errs.slice(0, 5).forEach(e => console.log('  ERR ' + e));
  await b.close();
  process.exit(tot.wrong || tot.swipeBad || tot.rewBad || tot.shrinkBad || errs.length ? 1 : 0);
})();
