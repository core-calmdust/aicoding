#!/usr/bin/env node
/* ひとふでライン — the rules course solved with real touches (2026-12-08 ユーザー「ルールコース、スマホだと盤面が小さくて触りにくい」).
   node hitofude/tools/rulestap.js  (server on 127.0.0.1:8801; 375×635, 390×844, 844×390): on every board page the example is stopped
   by a tap, then the answer is drawn along the lines with touch moves; the step must turn ✓. */
const path = require('path');
const { chromium } = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright'));
(async () => {
  const b = await chromium.launch(); let res = [];
  for (const [W, H] of [[375, 635], [390, 844], [844, 390]]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('aicoding-lang', 'ja'); localStorage.setItem('aicoding-hitofude', JSON.stringify({ gift: 1, migSeen: 1, auto: false, seenRule: { o: 1, d: 1, c: 1 } })); });
  await p.goto('http://127.0.0.1:8801/puzzle/hitofude/?mock=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  await p.evaluate(() => { const B = HitoApp.B, c = B.create; B.create = (cv, o) => { const x = c(cv, o); window.__rb = x; return x; }; HitoRules.open(); });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  for (let i = 1; i < 7; i++) {
    await p.evaluate(i => document.querySelector(`.hfr-prog [data-go="${i}"]`).click(), i); await p.waitForTimeout(700);
    const sh = await p.evaluate(() => { const s = document.querySelector('.hfr-shield'); if (s.hidden) return null; const r = s.getBoundingClientRect(); return [r.x + 8, r.y + 8]; });
    if (sh) { await touch('touchStart', ...sh); await touch('touchEnd'); await p.waitForTimeout(400); }
    // the answer through the engine, drawn with real touches along each lane
    const strokes = await p.evaluate(() => { const B = window.__rb, P = B.puzzle, E = HitofudeEngine, s = E.solve(P), cr = document.querySelector('.hfr-board canvas').getBoundingClientRect();
      const pts = []; const [sx, sy] = B.localXY(s.start); pts.push([sx, sy]); s.path.forEach(m => B.lanePts(m.e, m.from).slice(1).forEach(q => pts.push(q))); return pts.map(([x, y]) => [x + cr.x, y + cr.y]); });
    await touch('touchStart', ...strokes[0]);
    for (let k = 1; k < strokes.length; k++) { const [a, c] = [strokes[k - 1], strokes[k]]; for (let t = 1; t <= 4; t++) { await touch("touchMove", a[0] + (c[0] - a[0]) * t / 4, a[1] + (c[1] - a[1]) * t / 4); await p.waitForTimeout(16); } }
    await touch('touchEnd'); await p.waitForTimeout(1600);
    const ok = await p.evaluate(i => document.querySelector(`.hfr-prog [data-go="${i}"]`).classList.contains('ok'), i);
    res.push(`${W}x${H} p${i + 1} ${ok ? 'ok' : 'NG'}`);
  }
  if (errs.length) res.push('ERR ' + errs.join(' | '));
  await ctx.close(); }
  console.log(res.join("\n")); await b.close(); process.exit(res.some(r => /NG|ERR/.test(r)) ? 1 : 0);
})();
