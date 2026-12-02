#!/usr/bin/env node
/* ひとふでライン — history and the edge swipe (2026-12-02 ユーザー「スワイプで前の画面に戻りたい」).
   node hitofude/tools/nav.js [baseURL]  (phone 390×844, touch)
   1 home → level → stage, then history back twice: level, home · 2 today's puzzle → back → home
   3 a stage half drawn → back → the same stage again: the lines are back (and gone after the clear)
   4 the clear → Next (the next stage replaces the entry) → back → the level
   5 an open dialog: back closes it, the screen stays · 6 the edge swipe (from x = 4) on a stage → the level; a short one springs back
   7 a stroke that starts near the left edge on a point is never taken for the swipe: the line is drawn, the screen stays
   8 (2026-12-03 ユーザー「直して」) the clear card's automatic Next is waiting — back / Stages / home / a dialog: 4 s later the
     screen has not changed and no stage has started */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
const base = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'http://localhost:8766/').replace(/\/?$/, '/');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await p.addInitScript(() => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', 1); localStorage.setItem('aicoding-lang', 'ja');
    localStorage.setItem('aicoding-hitofude', JSON.stringify({ gift: 1, migSeen: 1, login: { last: (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 }, auto: false, seenRule: { o: 1, d: 1, c: 1 } })); });
  await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
  const scr = () => p.evaluate(() => document.body.dataset.screen), wait = ms => p.waitForTimeout(ms);
  const back = async () => { await p.evaluate(() => history.back()); await wait(450); };
  // (2026-12-03) the home opens on today's puzzle now (#4542): the stages tab first, then LEVEL 1 (a phone shows one group of levels)
  const lv0 = async () => { await p.evaluate(() => { const b = document.querySelector('#tabs button[data-t="stages"]'); if (b && !b.classList.contains('on')) b.click(); }); await wait(350);
    await p.evaluate(() => { const e = document.querySelector('#lvGrid .lv[data-l="0"]'); if (e && !e.getBoundingClientRect().height) { const c = [...document.querySelectorAll('[data-sg], .sgc button, .sgchips button')].find(x => /^0$|^b|^basic|きほん/.test(x.dataset.sg || x.dataset.g || x.textContent.trim())); if (c) c.click(); } }); await wait(300);
    await p.tap('#lvGrid .lv[data-l="0"]'); };
  // 1
  await lv0(); await wait(400); ok(await scr() === 'level', '1 the level opens');
  await p.tap('#stGrid .stt[data-s="1"]'); await wait(600); ok(await scr() === 'play', '1 the stage opens');
  await back(); ok(await scr() === 'level', '1 back → the level'); await back(); ok(await scr() === 'home', '1 back → home');
  // 2
  await p.tap('#tabs button[data-t="daily"]'); await wait(300); await p.tap('#dailyP .dcard[data-k="e"]'); await wait(600); ok(await scr() === 'play', '2 today’s puzzle'); await back(); ok(await scr() === 'home', '2 back → home');
  // 3
  await p.tap('#tabs button[data-t="stages"]'); await wait(300);
  await lv0(); await wait(400);
  await p.tap('#stGrid .stt[data-s="1"]'); await wait(700);
  const two = await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P), pts = [B.localXY(r.start)].concat(r.path.slice(0, 2).map(m => B.localXY(m.to)));
    B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); return B.state.path.length; });
  ok(two === 2, '3 two lines drawn');
  await back(); ok(await scr() === 'level', '3 back → the level');
  await p.tap('#stGrid .stt[data-s="1"]'); await wait(800);
  ok(await p.evaluate(() => HitoApp.board.state.path.length) === 2, '3 the two lines are back');
  // 4 finish it, Next, back
  await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, st = B.state, r = HitofudeEngine.solve(P, { from: st }) || HitofudeEngine.solve(P); });
  await p.evaluate(() => { const B = HitoApp.board; B.reset(); });
  await wait(300);
  await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P), pts = [B.localXY(r.start)].concat(r.path.map(m => B.localXY(m.to)));
    B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); });
  await p.waitForSelector('#clearOv.on'); await wait(400);
  ok(await p.evaluate(() => !JSON.parse(localStorage.getItem('aicoding-hitofude')).cur), '3 the kept lines are gone after the clear');
  await p.tap('#cNext'); await wait(800);
  ok(await p.evaluate(() => HitoApp.G && HitoApp.G.s) === 2, "4 Next → stage 3"); await back(); ok(await scr() === 'level', '4 back → the level (the next stage replaced the entry)');
  // 5 a dialog
  await back(); ok(await scr() === 'home', '5 back → home');
  await p.tap('#btnSet'); await wait(400); ok(await p.evaluate(() => !document.getElementById('mw').hidden), '5 settings open');
  await back(); ok(await p.evaluate(() => document.getElementById('mw').hidden), '5 back closes the dialog'); ok(await scr() === 'home', '5 …and the screen stays');
  // 6 the edge swipe
  await lv0(); await wait(400);
  await p.tap('#stGrid .stt[data-s="0"]'); await wait(700);
  await touch('touchStart', 4, 420); for (let x = 20; x <= 60; x += 20) { await touch('touchMove', x, 422); await wait(16); } await touch('touchEnd', 0, 0); await wait(500);
  ok(await scr() === 'play', '6 a short swipe springs back');
  await touch('touchStart', 4, 420); for (let x = 30; x <= 300; x += 30) { await touch('touchMove', x, 424); await wait(16); } await touch('touchEnd', 0, 0); await wait(800);
  ok(await scr() === 'level', '6 a long swipe → the level');
  // 8 the automatic Next cancelled by leaving the clear card
  {
    const solveNow = () => p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, r = HitofudeEngine.solve(P), pts = [B.localXY(r.start)].concat(r.path.map(m => B.localXY(m.to)));
      B.synth('down', pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) B.synth('move', pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4); B.synth('up'); });
    const cases = [['back', () => back()], ['stages', () => p.tap('#cList')], ['home', () => p.evaluate(() => HitoApp.show('home'))], ['dialog', () => p.evaluate(() => { const b = document.getElementById('btnSet'); if (b && b.offsetParent) b.click(); else history.back(); })]];
    for (const [name, act] of cases) {
      await p.goto(base + 'hitofude/', { waitUntil: 'networkidle' }); await wait(600);
      await p.evaluate(() => { HitoApp.DB.auto = true; }); await p.tap('#tabs button[data-t="stages"]').catch(() => {}); await wait(300);
      await p.evaluate(() => HitoApp.play(0, 2)); await wait(700);
      await solveNow(); await p.waitForSelector('#clearOv.on', { timeout: 6000 }).catch(() => {}); await wait(300);
      const armed = await p.evaluate(() => { const b = document.getElementById('cNext'); return !!(b && b.classList.contains('run')); });
      const before = await p.evaluate(() => HitoApp.G && HitoApp.G.s);
      await act(); await wait(400); const where = await scr();
      await wait(4000);
      const after = await p.evaluate(() => ({ scr: document.body.dataset.screen, s: HitoApp.G && HitoApp.G.s, ov: !document.getElementById('clearOv').hidden}));
      ok(armed, `8 ${name}: the automatic Next was waiting`);
      ok(after.scr === where, `8 ${name}: the screen stays (${where} → ${after.scr})`);
      ok(!(after.scr === 'play' && after.s !== before), `8 ${name}: no stage started on its own (stage ${before} → ${after.s})`);
    }
  }
  // 7 a stroke from near the left edge
  await p.goto(base + 'hitofude/?stage=8-20', { waitUntil: 'networkidle' }); await wait(1000);   // a wide figure: a point close to the left edge
  const plan = await p.evaluate(() => { const B = HitoApp.board, P = B.puzzle, R = B.metrics.START_R; let best = -1, bx = 1e9; for (let v = 0; v < P.N; v++) { if (!P.deg[v]) continue; const [x] = B.nodeXY(v); if (x < bx) { bx = x; best = v; } }
    const k = P.adj[best][0], E = P.edges[k], to = E.a === best ? E.b : E.a; return { from: B.nodeXY(best), to: B.nodeXY(to), R }; });
  const sx = Math.max(2, Math.min(18, plan.from[0] - plan.R * .85)); console.log('  (7: point at x=' + plan.from[0].toFixed(0) + ', reach ' + plan.R.toFixed(0) + ', touch at x=' + sx.toFixed(0) + ')');
  if (plan.from[0] - sx < plan.R) {
    await touch('touchStart', sx, plan.from[1]);
    for (let k = 1; k <= 10; k++) { await touch('touchMove', sx + (plan.to[0] - sx) * k / 10, plan.from[1] + (plan.to[1] - plan.from[1]) * k / 10); await wait(16); }
    await touch('touchEnd', 0, 0); await wait(500);
    ok(await scr() === 'play', '7 the stroke stays on the stage'); ok(await p.evaluate(() => HitoApp.board.state.path.length) >= 1, '7 …and the line is drawn');
  } else console.log('  (7 skipped: no point within reach of the edge on this stage)');
  ok(!errs.length, 'no errors ' + errs.slice(0, 2));
  await b.close();
  console.log(`nav: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
