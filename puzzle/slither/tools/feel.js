#!/usr/bin/env node
/* すうじループ — input feel (playwright + Chrome). node slither/tools/feel.js [baseURL] [--n 6]
   PC (mouse) and phone (touch): solve real stages through the page —
     taps / clicks a little off the edge's middle (±30 % of the reach), right clicks for ×, the × mode,
     drags along runs of the answer (fast, in 3-point jumps), a drag back over its own last edge, a drag that starts on a line (erase)
   checks after every action that exactly the intended edges changed; measures frame gaps while dragging and the input handler time. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const args = process.argv.slice(2), base = (args.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:8801/').replace(/\/?$/, '/');
const N = args.includes('--n') ? +args[args.indexOf('--n') + 1] : 6;
const STAGES = [[0, 4], [3, 7], [6, 12], [9, 2], [13, 20], [19, 10], [16, 5], [11, 25]].slice(0, N);
(async () => {
  const b = await chromium.launch();
  const res = { wrong: 0, miss: 0, acts: 0, solved: 0, tries: 0, frames: [], handler: [] };
  const fails = [];
  for (const mob of [0, 1]) {
    const ctx = await b.newContext({ viewport: mob ? { width: 390, height: 844 } : { width: 1366, height: 768 }, isMobile: !!mob, hasTouch: !!mob, deviceScaleFactor: mob ? 2 : 1 });
    const p = await ctx.newPage(); p.on('pageerror', e => fails.push('JS ' + e.message));
    await p.addInitScript(() => { if (!sessionStorage.getItem('fi')) { sessionStorage.setItem('fi', 1); localStorage.setItem('aicoding-slither', JSON.stringify({ seenRule: { c: 1, t: 1 }, name: 'feel', op: 30, auto: false })); } });
    await p.goto(base + 'slither/?mock=1', { waitUntil: 'networkidle' }); await p.waitForFunction(() => document.body.classList.contains('ready'));
    const cdp = mob ? await ctx.newCDPSession(p) : null;
    const touch = async (pts) => { // pts: [[x,y]…] one finger down at pts[0], moves, up
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
      for (let i = 1; i < pts.length; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pts[i][0], y: pts[i][1] }] }); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    for (const [l, s] of STAGES) {
      res.tries++;
      await p.evaluate(([l, s]) => { SlitherApp.play(l, s); }, [l, s]); await p.waitForTimeout(1100);
      await p.evaluate(() => { const m = document.getElementById('mw'); if (m && !m.hidden) document.getElementById('mX').click(); }); await p.waitForTimeout(150);
      const info = await p.evaluate(() => { const B = SlitherApp.board, P = B.puzzle, G = P.G, sol = SlitherEngine.solution(P), order = [], used = new Uint8Array(sol.length);
        let e = sol.findIndex(v => v), q = G.edgeP[e * 2 + 1]; const pts = [G.edgeP[e * 2]];
        while (e >= 0 && !used[e]) { used[e] = 1; order.push(e); pts.push(q); let nx = -1; for (const f of G.ptList[q]) if (f !== e && sol[f] && !used[f]) { nx = f; break; } if (nx < 0) break; q = G.edgeP[nx * 2] === q ? G.edgeP[nx * 2 + 1] : G.edgeP[nx * 2]; e = nx; }
        const zero = []; for (let c = 0; c < G.nC; c++) if (P.clue[c] === 0) for (let j = 0; j < 4; j++) zero.push(G.cellE[c * 4 + j]);
        return { order, pts, u: B.unit, zero: [...new Set(zero)].slice(0, 6) }; });
      const marks = () => p.evaluate(() => Array.from(SlitherApp.board.marks));
      const exy = e => p.evaluate(e => SlitherApp.board.edgeXY(e), e), pxy = q => p.evaluate(q => SlitherApp.board.pointXY(q), q);
      const check = async (before, expect, what) => { res.acts++; const after = await marks(); for (let e = 0; e < after.length; e++) { const want = e in expect ? expect[e] : before[e]; if (after[e] !== want) { if (e in expect) res.miss++; else res.wrong++; fails.push(`${mob ? 'phone' : 'pc'} ${l + 1}-${s + 1} ${what}: edge ${e} is ${after[e]}, want ${want}`); } } return after; };
      let m = await marks();
      // × on some sides of a 0: right click (PC) / the × mode (phone)
      if (info.zero.length) {
        if (mob) await p.click('#cMode');
        for (const e of info.zero.slice(0, 3)) { const [x, y] = await exy(e); const j = info.u * .12; if (mob) await touch([[x + j, y - j]]); else await p.mouse.click(x + j, y - j, { button: 'right' }); await p.waitForTimeout(30); m = await check(m, { [e]: 2 }, '×'); }
        if (mob) await p.click('#cMode');
      }
      // the loop: first third by taps / clicks off centre, the rest by drags in runs of 4 points (fast moves), with one back-step
      const third = Math.floor(info.order.length / 3);
      for (let i = 0; i < third; i++) { const e = info.order[i]; const [x, y] = await exy(e); const j = (Math.random() - .5) * info.u * .3; if (mob) await touch([[x + j, y + j * .5]]); else await p.mouse.click(x + j, y - j * .5); await p.waitForTimeout(25); m = await check(m, { [e]: 1 }, 'tap'); }
      await p.evaluate(() => { const B = SlitherApp.board; B.__f0 = B.frames().length; });
      for (let i = third; i < info.order.length; i += 4) {
        const seg = info.pts.slice(i, Math.min(info.pts.length, i + 5)), es = info.order.slice(i, i + seg.length - 1);
        const xy = []; for (const q of seg) xy.push(await pxy(q));
        // finger path: start near the first point, jump straight to the following points (2 samples between)
        const path2 = [[xy[0][0] + 3, xy[0][1] - 2]]; for (let k = 1; k < xy.length; k++) for (const f of [.5, 1]) path2.push([xy[k - 1][0] + (xy[k][0] - xy[k - 1][0]) * f + 2, xy[k - 1][1] + (xy[k][1] - xy[k - 1][1]) * f - 2]);
        // one back-step on the first run: go one point too far and come back
        let extra = null;
        if (i === third && es.length >= 2) { path2.push([xy[xy.length - 2][0], xy[xy.length - 2][1]]); path2.push([xy[xy.length - 1][0], xy[xy.length - 1][1]]); }
        const exp = {}; es.forEach(e => { if (m[e] !== 1) exp[e] = 1; });
        const before = m.slice();
        if (mob) await touch(path2); else { await p.mouse.move(path2[0][0], path2[0][1]); await p.mouse.down(); for (const q of path2.slice(1)) await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.up(); }
        await p.waitForTimeout(30);
        // edges already drawn by taps are passed over: a drag that starts on a line erases, so runs start after the taps
        m = await check(before, exp, 'drag');
        if (await p.evaluate(() => SlitherApp.board.cleared)) break;
      }
      await p.waitForTimeout(600);
      const done = await p.evaluate(() => SlitherApp.board.cleared);
      if (done) res.solved++; else fails.push(`${mob ? 'phone' : 'pc'} ${l + 1}-${s + 1}: not solved`);
      const fr = await p.evaluate(() => { const B = SlitherApp.board; return { f: B.frames().slice(-80), d: B.drawTimes().slice(-80) }; }); res.frames.push(...fr.f); res.handler.push(...fr.d);
      await p.evaluate(() => SlitherApp.closeClear());
    }
    // undo after a drag takes the whole drag back; a drag that starts on a line erases the run
    await p.evaluate(() => SlitherApp.play(2, 0)); await p.waitForTimeout(500);
    const t2 = await p.evaluate(() => { const B = SlitherApp.board; return { a: B.pointXY(0), b: B.pointXY(1), c: B.pointXY(2) }; });
    const drag = async pts => { if (mob) await touch(pts); else { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(q[0], q[1], { steps: 3 }); await p.mouse.up(); } await p.waitForTimeout(40); };
    await drag([t2.a, t2.b, t2.c]);
    let n1 = await p.evaluate(() => SlitherApp.board.marks.filter(v => v === 1).length);
    await p.evaluate(() => SlitherApp.board.undo()); let n2 = await p.evaluate(() => SlitherApp.board.marks.filter(v => v === 1).length);
    await drag([t2.a, t2.b, t2.c]); await drag([t2.a, t2.b, t2.c]); let n3 = await p.evaluate(() => SlitherApp.board.marks.filter(v => v === 1).length);
    if (!(n1 === 2 && n2 === 0 && n3 === 0)) fails.push(`${mob ? 'phone' : 'pc'} drag/undo/erase: ${n1} ${n2} ${n3}`); else res.acts += 3;
    await ctx.close();
  }
  await b.close();
  const q95 = a => { const f = a.slice().sort((x, y) => x - y); return f.length ? f[Math.floor(f.length * .95)] : 0; };
  console.log(`feel: ${res.solved}/${res.tries} solved, ${res.acts} actions, wrong edges ${res.wrong}, missed ${res.miss}, frame gap p95 ${q95(res.frames).toFixed(1)} ms (${res.frames.length}), draw p95 ${q95(res.handler).toFixed(2)} ms`);
  fails.slice(0, 30).forEach(x => console.log('  ' + x));
  process.exit(fails.length ? 1 : 0);
})();
